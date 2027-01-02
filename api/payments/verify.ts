import type { VercelRequest, VercelResponse } from '@vercel/node';

import {
  AuthenticationError,
  requireFirebaseUser,
} from '../../lib/auth.js';
import {
  PaystackError,
  verifyPaystackTransaction,
} from '../../lib/paystack.js';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '../../lib/firebase-admin.js';

function isReference(value: unknown): value is { reference: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'reference' in value &&
    typeof value.reference === 'string'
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

    if (!isReference(request.body)) {
      throw new Error('A Paystack transaction reference is required.');
    }

    const reference = request.body.reference;
    const adminDb = getAdminDb();
    const orderReference = adminDb.collection('orders').doc(reference);
    const orderSnapshot = await orderReference.get();
    console.log(
      'VERIFY reference:',
      reference,
      'dbFound:',
      orderSnapshot.exists,
    );

    if (!orderSnapshot.exists) {
      return response.status(404).json({ error: 'ORDER_NOT_FOUND' });
    }

    const order = orderSnapshot.data();
    if (!order || order.userId !== user.uid) {
      return response.status(403).json({ error: 'ORDER_NOT_FOUND' });
    }

    const transaction = await verifyPaystackTransaction(reference);
    console.log(
      'VERIFY reference:',
      reference,
      'paystackStatus:',
      transaction.status,
    );

    if (transaction.status !== 'success') {
      return response.status(400).json({
        success: false,
        error: 'PAYMENT_NOT_SUCCESSFUL',
      });
    }

    if (
      transaction.currency !== 'GHS' ||
      transaction.amount !== order.totalPesewas
    ) {
      return response.status(400).json({
        success: false,
        error: 'PAYMENT_AMOUNT_MISMATCH',
      });
    }

    await adminDb.runTransaction(async (firestoreTransaction) => {
      const currentOrder = await firestoreTransaction.get(orderReference);
      if (!currentOrder.exists) return;

      if (order.paymentStatus !== 'paid') {
        for (const item of order.items as Array<{ productId: string; quantity: number; variant?: { id: string } }>) {
          const productReference = adminDb.collection('products').doc(item.productId);
          const productSnapshot = await firestoreTransaction.get(productReference);
          const product = productSnapshot.data();
          if (!productSnapshot.exists || !product) continue;

          const nextVariants = item.variant
            ? (product.variants as Array<{ id: string; stock: number }>).map((variant) =>
                variant.id === item.variant?.id
                  ? { ...variant, stock: Math.max(0, variant.stock - item.quantity) }
                  : variant,
              )
            : product.variants;

          firestoreTransaction.update(productReference, {
            stock: Math.max(0, Number(product.stock ?? 0) - item.quantity),
            soldCount: Number(product.soldCount ?? 0) + item.quantity,
            variants: nextVariants,
          });
        }
      }

      firestoreTransaction.update(orderReference, {
        status: 'Processing',
        paymentStatus: 'paid',
        paidAt: FieldValue.serverTimestamp(),
      });
    });

    return response.status(200).json({ success: true, orderId: reference });
  } catch (error: unknown) {
    if (error instanceof AuthenticationError) {
      return response.status(401).json({ error: error.message });
    }

    if (error instanceof PaystackError) {
      return response.status(502).json({ error: error.message });
    }

    return response.status(400).json({
      error:
        error instanceof Error ? error.message : 'Payment verification failed.',
    });
  }
}
