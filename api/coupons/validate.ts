import type { VercelRequest, VercelResponse } from '@vercel/node';

import { getCouponDiscount } from '../../lib/coupons.js';

function isCouponRequest(
  value: unknown,
): value is { code: string; subtotal: number } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    typeof value.code === 'string' &&
    'subtotal' in value &&
    typeof value.subtotal === 'number' &&
    Number.isFinite(value.subtotal)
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
    if (!isCouponRequest(request.body)) {
      throw new Error('Coupon payload is invalid.');
    }

    const discountPercent = await getCouponDiscount(
      request.body.code,
      request.body.subtotal,
    );
    const discountAmount =
      request.body.subtotal * (discountPercent / 100);

    return response.status(200).json({
      valid: true,
      discountPercent,
      discountAmount,
    });
  } catch (error: unknown) {
    return response.status(400).json({
      error:
        error instanceof Error ? error.message : 'Coupon validation failed.',
    });
  }
}
