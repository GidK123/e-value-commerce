import type { VercelRequest, VercelResponse } from '@vercel/node';

export default function handler(
  request: VercelRequest,
  response: VercelResponse,
) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  const mobileCallbackUrl = process.env.MOBILE_PAYSTACK_CALLBACK_URL;
  const reference =
    typeof request.query.reference === 'string'
      ? request.query.reference
      : typeof request.query.trxref === 'string'
        ? request.query.trxref
        : '';

  if (!mobileCallbackUrl || !reference) {
    return response.status(400).json({
      error: 'Payment callback is missing required values.',
    });
  }

  const separator = mobileCallbackUrl.includes('?') ? '&' : '?';
  response.setHeader(
    'Location',
    `${mobileCallbackUrl}${separator}reference=${encodeURIComponent(reference)}`,
  );
  return response.status(302).end();
}
