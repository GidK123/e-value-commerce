import type { VercelRequest, VercelResponse } from '@vercel/node';

import type { Address, Product } from '../../shared/types.js';
import { FieldValue } from 'firebase-admin/firestore';
import {
  AuthenticationError,
  requireFirebaseUser,
} from '../../lib/auth.js';
import { getCouponDiscount } from '../../lib/coupons.js';
import { getAdminDb } from '../../lib/firebase-admin.js';
import { isAddress } from '../../lib/orders.js';
import {
  initializePaystackTransaction,
  PaystackError,
} from '../../lib/paystack.js';

type CheckoutItemInput = {
  productId: string;
  quantity: number;
  variantId?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCheckoutItem(value: unknown): value is CheckoutItemInput {
  return (
    isRecord(value) &&
    typeof value.productId === 'string' &&
    typeof value.quantity === 'number' &&
    Number.isInteger(value.quantity) &&
    value.quantity > 0 &&
    (value.variantId === undefined ||
      typeof value.variantId === 'string')
  );
}

function isInitializeBody(
  value: unknown,
): value is {
  items: CheckoutItemInput[];
  shippingAddress: Address;
  couponCode?: string;
} {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isCheckoutItem) &&
    isAddress(value.shippingAddress) &&
    (value.couponCode === undefined ||
      typeof value.couponCode === 'string')
  );
}

export default async function handler(
  request: VercelRequest,
  response: VercelResponse,
) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await requireFirebaseUser(request);
    const adminDb = getAdminDb();

    if (!user.email) {
      throw new Error('The Firebase account has no email address.');
    }

    if (!isInitializeBody(request.body)) {
      throw new Error('Payment initialization payload is invalid.');
    }

    const callbackUrl = process.env.PAYSTACK_CALLBACK_URL;

    if (!callbackUrl) {
      throw new Error('PAYSTACK_CALLBACK_URL is not configured.');
    }

    const resolvedItems = await Promise.all(
      request.body.items.map(async (input) => {
        if (!input.productId?.trim()) {
          return null;
        }

        const productSnapshot = await adminDb
          .collection('products')
          .doc(input.productId)
          .get();

        if (!productSnapshot.exists) {
          throw new Error(`Product ${input.productId} was not found.`);
        }

        const product = productSnapshot.data() as Product;
        const variant = input.variantId
          ? product.variants.find(
              (candidate) => candidate.id === input.variantId,
            )
          : undefined;

        if (input.variantId && !variant) {
          throw new Error('Selected product variant was not found.');
        }

        if (
          product.stock < input.quantity ||
          (variant && variant.stock < input.quantity)
        ) {
          throw new Error(`Insufficient stock for ${product.title}.`);
        }

        const safeVariant = variant
          ? {
              id: variant.id || '',
              type: variant.type || 'size',
              label: variant.label || '',
              value: variant.value || '',
              stock: Number.isFinite(variant.stock) ? variant.stock : 0,
            }
          : null;

        return {
          productId: input.productId,
          title: product.title || 'Untitled product',
          image: product.images?.[0] || product.imageUrl || '',
          quantity: input.quantity,
          price: Number.isFinite(product.price) ? product.price : 0,
          variant: safeVariant,
        };
      }),
    );
    const orderItems = resolvedItems.filter(
      (item): item is NonNullable<typeof item> => item !== null,
    );

    if (orderItems.length === 0) {
      throw new Error('At least one valid cart item is required.');
    }

    const subtotal = orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
    const couponCode = request.body.couponCode?.trim().toUpperCase();
    const discountPercent = couponCode
      ? await getCouponDiscount(couponCode, subtotal)
      : 0;
    const discount = subtotal * (discountPercent / 100);
    const total = Number((subtotal - discount).toFixed(2));
    const amount = Math.round(total * 100);
    const currency = 'GHS';
    const reference = `EV-${Date.now()}`;
    console.log(
      'INIT reference:',
      reference,
      'userId:',
      user.uid,
      'totalPesewas:',
      amount,
    );

    await adminDb.collection('orders').doc(reference).set({
      id: reference,
      userId: user.uid,
      items: orderItems,
      subtotal,
      discount,
      totalGHS: total,
      totalPesewas: amount,
      total,
      status: 'Pending',
      paymentStatus: 'pending',
      inventoryDeducted: false,
      shippingAddress: request.body.shippingAddress,
      couponCode: couponCode ?? null,
      createdAt: FieldValue.serverTimestamp(),
    });

    const transaction = await initializePaystackTransaction({
      email: user.email,
      amount,
      currency,
      reference,
      callbackUrl,
      metadata: {
        userId: user.uid,
        orderId: reference,
        custom_fields: [
          { display_name: 'User ID', variable_name: 'userId', value: user.uid },
          { display_name: 'Order ID', variable_name: 'orderId', value: reference },
        ],
      },
    });

    return response.status(200).json({
      authorizationUrl: transaction.authorizationUrl,
      accessCode: transaction.accessCode,
      reference: transaction.reference,
    });
  } catch (error: unknown) {
    if (error instanceof AuthenticationError) {
      return response.status(401).json({ error: error.message });
    }

    if (error instanceof PaystackError) {
      return response.status(502).json({ error: error.message });
    }

    return response.status(400).json({
      error:
        error instanceof Error ? error.message : 'Payment initialization failed.',
    });
  }
}
