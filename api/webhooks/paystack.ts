import type { VercelRequest, VercelResponse } from '@vercel/node';

import { createOrderFromTransaction } from '../lib/orders.js';
import {
  PaystackError,
  verifyPaystackSignature,
  verifyPaystackTransaction,
} from '../lib/paystack.js';

function isWebhookPayload(
  value: unknown,
): value is { event: string; data: { reference: string } } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'event' in value &&
    typeof value.event === 'string' &&
    'data' in value &&
    typeof value.data === 'object' &&
    value.data !== null &&
    'reference' in value.data &&
    typeof value.data.reference === 'string'
  );
}

function getRawBody(request: VercelRequest) {
  const rawBody = (
    request as VercelRequest & { rawBody?: Buffer | string }
  ).rawBody;

  if (rawBody) {
    return Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody;
  }

  if (typeof request.body === 'string') {
    return request.body;
  }

  return JSON.stringify(request.body);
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
    const rawBody = getRawBody(request);
    const signature = request.headers['x-paystack-signature'];

    if (typeof signature !== 'string') {
      return response.status(401).json({ error: 'Missing Paystack signature.' });
    }

    if (!verifyPaystackSignature(rawBody, signature)) {
      return response.status(401).json({ error: 'Invalid Paystack signature.' });
    }

    const payload: unknown = JSON.parse(rawBody);

    if (!isWebhookPayload(payload)) {
      throw new Error('Paystack webhook payload is invalid.');
    }

    if (payload.event !== 'charge.success') {
      return response.status(200).json({ received: true });
    }

    const transaction = await verifyPaystackTransaction(
      payload.data.reference,
    );
    await createOrderFromTransaction(transaction);

    return response.status(200).json({ received: true });
  } catch (error: unknown) {
    if (error instanceof PaystackError) {
      return response.status(502).json({ error: error.message });
    }

    return response.status(400).json({
      error:
        error instanceof Error ? error.message : 'Webhook processing failed.',
    });
  }
}
