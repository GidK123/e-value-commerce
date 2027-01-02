import { Timestamp } from 'firebase-admin/firestore';

import type { Coupon } from '../shared/types.js';
import { getAdminDb } from './firebase-admin.js';

type StoredCoupon = Omit<Coupon, 'expiresAt'> & {
  expiresAt: Timestamp | string | Date;
};

export async function getCouponDiscount(
  code: string,
  subtotal: number,
) {
  const normalizedCode = code.trim().toUpperCase();
  const couponSnapshot = await getAdminDb()
    .collection('coupons')
    .doc(normalizedCode)
    .get();

  if (!couponSnapshot.exists) {
    throw new Error('Coupon code is invalid.');
  }

  const coupon = couponSnapshot.data() as StoredCoupon;
  const expiresAt =
    coupon.expiresAt instanceof Timestamp
      ? coupon.expiresAt.toDate()
      : new Date(coupon.expiresAt);

  if (
    !coupon.active ||
    Number.isNaN(expiresAt.getTime()) ||
    expiresAt.getTime() <= Date.now()
  ) {
    throw new Error('Coupon code has expired.');
  }

  if (subtotal < coupon.minOrderAmount) {
    throw new Error(
      `A minimum subtotal of GH₵${coupon.minOrderAmount.toFixed(2)} is required.`,
    );
  }

  if (
    !Number.isFinite(coupon.discountPercent) ||
    coupon.discountPercent <= 0 ||
    coupon.discountPercent > 100
  ) {
    throw new Error('Coupon configuration is invalid.');
  }

  return coupon.discountPercent;
}
