import { FieldValue } from 'firebase-admin/firestore';

import type {
  Address,
  OrderItem,
  Product,
  ProductVariant,
} from '../shared/types.js';
import { getAdminDb } from './firebase-admin.js';
import type { PaystackTransaction } from './paystack.js';

type OrderMetadata = {
  userId: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  shippingAddress: Address;
  couponCode?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function isAddress(value: unknown): value is Address {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    typeof value.label === 'string' &&
    typeof value.recipientName === 'string' &&
    typeof value.phone === 'string' &&
    typeof value.line1 === 'string' &&
    typeof value.city === 'string' &&
    typeof value.state === 'string' &&
    typeof value.postalCode === 'string' &&
    typeof value.country === 'string' &&
    typeof value.isDefault === 'boolean'
  );
}

function isVariant(value: unknown): value is ProductVariant {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    (value.type === 'color' || value.type === 'size') &&
    typeof value.label === 'string' &&
    typeof value.value === 'string' &&
    typeof value.stock === 'number'
  );
}

function isOrderItem(value: unknown): value is OrderItem {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.productId === 'string' &&
    typeof value.title === 'string' &&
    typeof value.image === 'string' &&
    typeof value.quantity === 'number' &&
    Number.isInteger(value.quantity) &&
    value.quantity > 0 &&
    isFiniteNumber(value.price) &&
    (value.variant === undefined || isVariant(value.variant))
  );
}

function isOrderMetadata(value: unknown): value is OrderMetadata {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.userId === 'string' &&
    Array.isArray(value.items) &&
    value.items.every(isOrderItem) &&
    isFiniteNumber(value.subtotal) &&
    isFiniteNumber(value.discount) &&
    isFiniteNumber(value.total) &&
    isAddress(value.shippingAddress) &&
    (value.couponCode === undefined ||
      typeof value.couponCode === 'string')
  );
}

function parseMetadata(transaction: PaystackTransaction) {
  const metadata =
    typeof transaction.metadata === 'string'
      ? JSON.parse(transaction.metadata)
      : transaction.metadata;

  if (!isOrderMetadata(metadata)) {
    throw new Error('Paystack transaction metadata is invalid.');
  }

  return metadata;
}

function getInventoryUpdate(
  product: Product,
  items: OrderItem[],
) {
  const quantity = items.reduce((sum, item) => sum + item.quantity, 0);

  if (product.stock < quantity) {
    throw new Error(`Insufficient stock for ${product.title}.`);
  }

  const variantQuantities = new Map<string, number>();

  items.forEach((item) => {
    if (item.variant) {
      variantQuantities.set(
        item.variant.id,
        (variantQuantities.get(item.variant.id) ?? 0) + item.quantity,
      );
    }
  });

  const variants = product.variants.map((variant) => {
    const requestedQuantity = variantQuantities.get(variant.id);

    if (requestedQuantity === undefined) {
      return variant;
    }

    if (variant.stock < requestedQuantity) {
      throw new Error(`Insufficient stock for ${product.title}.`);
    }

    return {
      ...variant,
      stock: variant.stock - requestedQuantity,
    };
  });

  variantQuantities.forEach((_requestedQuantity, variantId) => {
    if (!variants.some((variant) => variant.id === variantId)) {
      throw new Error(`Selected variant was not found for ${product.title}.`);
    }
  });

  return {
    stock: FieldValue.increment(-quantity),
    soldCount: FieldValue.increment(quantity),
    ...(variantQuantities.size > 0 ? { variants } : {}),
  };
}

export async function createOrderFromTransaction(
  transaction: PaystackTransaction,
  expectedUserId?: string,
) {
  const adminDb = getAdminDb();

  if (transaction.status !== 'success') {
    throw new Error('Paystack transaction was not successful.');
  }

  const metadata = parseMetadata(transaction);

  if (expectedUserId && metadata.userId !== expectedUserId) {
    throw new Error('Paystack transaction belongs to another user.');
  }

  if (
    transaction.currency !== 'GHS' ||
    transaction.amount !== Math.round(metadata.total * 100)
  ) {
    throw new Error('Paystack transaction amount does not match the order.');
  }

  const orderReference = adminDb
    .collection('orders')
    .doc(transaction.reference);

  await adminDb.runTransaction(async (firestoreTransaction) => {
    const orderSnapshot = await firestoreTransaction.get(orderReference);

    if (orderSnapshot.exists) {
      return;
    }

    const itemsByProduct = new Map<string, OrderItem[]>();

    metadata.items.forEach((item) => {
      const items = itemsByProduct.get(item.productId) ?? [];
      items.push(item);
      itemsByProduct.set(item.productId, items);
    });

    const productSnapshots = await Promise.all(
      Array.from(itemsByProduct.keys()).map((productId) =>
        firestoreTransaction.get(
          adminDb.collection('products').doc(productId),
        ),
      ),
    );

    const inventoryUpdates = productSnapshots.map((snapshot, index) => {
      const productId = Array.from(itemsByProduct.keys())[index];
      const product = snapshot.data() as Product | undefined;

      if (!snapshot.exists || !product) {
        throw new Error(`Product ${productId} was not found.`);
      }

      return {
        productId,
        update: getInventoryUpdate(
          product,
          itemsByProduct.get(productId) ?? [],
        ),
      };
    });

    firestoreTransaction.set(orderReference, {
      id: transaction.reference,
      userId: metadata.userId,
      items: metadata.items,
      subtotal: metadata.subtotal,
      discount: metadata.discount,
      total: metadata.total,
      status: 'Processing',
      shippingAddress: metadata.shippingAddress,
      paymentIntentId: transaction.reference,
      createdAt: FieldValue.serverTimestamp(),
    });

    inventoryUpdates.forEach(({ productId, update }) => {
      firestoreTransaction.update(
        adminDb.collection('products').doc(productId),
        update,
      );
    });
  });

  return transaction.reference;
}
