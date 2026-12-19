import type { VercelRequest, VercelResponse } from '@vercel/node';

import { adminDb } from '../lib/firebase-admin.js';

export default async function handler(
  request: VercelRequest,
  response: VercelResponse,
) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const snapshot = await adminDb.collection('products').get();
    const products = snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data(),
    }));

    return response.status(200).json(products);
  } catch (error: unknown) {
    return response.status(500).json({
      error:
        error instanceof Error
          ? error.message
          : 'Unable to load products.',
    });
  }
}
