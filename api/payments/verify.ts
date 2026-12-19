import type { VercelRequest, VercelResponse } from '@vercel/node';

import {
  AuthenticationError,
  requireFirebaseUser,
} from '../../lib/auth.js';
import { createOrderFromTransaction } from '../../lib/orders.js';
import {
  PaystackError,
  verifyPaystackTransaction,
} from '../../lib/paystack.js';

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

    const transaction = await verifyPaystackTransaction(
      request.body.reference,
    );
    const orderId = await createOrderFromTransaction(
      transaction,
      user.uid,
    );

    return response.status(200).json({ orderId });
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
