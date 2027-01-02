import { createHmac, timingSafeEqual } from 'node:crypto';

export type PaystackTransaction = {
  status: string;
  reference: string;
  amount: number;
  currency: string;
  metadata: unknown;
};

export class PaystackError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PaystackError';
  }
}

function getSecret() {
  const secret = process.env.PAYSTACK_SECRET_KEY;

  if (!secret) {
    throw new PaystackError('PAYSTACK_SECRET_KEY is not configured.');
  }

  return secret;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function paystackRequest(
  path: string,
  init: RequestInit,
): Promise<Record<string, unknown>> {
  const response = await fetch(`https://api.paystack.co${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${getSecret()}`,
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
  const payload: unknown = await response.json();

  if (!response.ok || !isRecord(payload) || payload.status !== true) {
    const message =
      isRecord(payload) && typeof payload.message === 'string'
        ? payload.message
        : 'Paystack request failed.';
    throw new PaystackError(message);
  }

  return payload;
}

export async function initializePaystackTransaction(input: {
  email: string;
  amount: number;
  currency: 'GHS';
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
}) {
  const payload = await paystackRequest('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({
      email: input.email,
      amount: input.amount,
      currency: input.currency,
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
  });
  const data = payload.data;

  if (
    !isRecord(data) ||
    typeof data.authorization_url !== 'string' ||
    typeof data.access_code !== 'string' ||
    typeof data.reference !== 'string'
  ) {
    throw new PaystackError('Paystack returned an invalid initialization response.');
  }

  return {
    authorizationUrl: data.authorization_url,
    accessCode: data.access_code,
    reference: data.reference,
  };
}

export async function verifyPaystackTransaction(reference: string) {
  const payload = await paystackRequest(
    `/transaction/verify/${encodeURIComponent(reference)}`,
    { method: 'GET' },
  );
  const data = payload.data;

  if (
    !isRecord(data) ||
    typeof data.status !== 'string' ||
    typeof data.reference !== 'string' ||
    typeof data.amount !== 'number' ||
    typeof data.currency !== 'string'
  ) {
    throw new PaystackError('Paystack returned an invalid verification response.');
  }

  return {
    status: data.status,
    reference: data.reference,
    amount: data.amount,
    currency: data.currency,
    metadata: data.metadata,
  } satisfies PaystackTransaction;
}

export function verifyPaystackSignature(
  rawBody: string,
  signature: string,
) {
  const secret =
    process.env.PAYSTACK_WEBHOOK_SECRET ?? process.env.PAYSTACK_SECRET_KEY;

  if (!secret) {
    throw new PaystackError('Paystack webhook secret is not configured.');
  }

  const expected = createHmac('sha512', secret)
    .update(rawBody)
    .digest('hex');
  const actual = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return (
    actual.length === expectedBuffer.length &&
    timingSafeEqual(actual, expectedBuffer)
  );
}
