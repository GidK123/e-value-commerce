import type { VercelRequest, VercelResponse } from '@vercel/node';
import admin from 'firebase-admin';

console.log(
  'ENV CHECK - DATABASE_URL exists:',
  !!process.env.DATABASE_URL,
  'MONGODB_URI exists:',
  !!process.env.MONGODB_URI,
  'MONGO_URI exists:',
  !!process.env.MONGO_URI,
);

function getProductsDb() {
  let privateKey = '';

  if (process.env.FIREBASE_PRIVATE_KEY_BASE64) {
    privateKey = Buffer.from(
      process.env.FIREBASE_PRIVATE_KEY_BASE64,
      'base64',
    ).toString('utf-8');
  } else {
    let k = (process.env.FIREBASE_PRIVATE_KEY || '').trim();
    if (
      (k.startsWith('"') && k.endsWith('"')) ||
      (k.startsWith("'") && k.endsWith("'"))
    ) {
      k = k.slice(1, -1);
    }
    if (k.includes('\\n')) {
      k = k.replace(/\\n/g, '\n');
    }
    privateKey = k;
  }

  console.log(
    'Private key length:',
    privateKey.length,
    'startsWith BEGIN:',
    privateKey.startsWith('-----BEGIN'),
  );

  if (
    !process.env.FIREBASE_PROJECT_ID ||
    !process.env.FIREBASE_CLIENT_EMAIL ||
    !privateKey
  ) {
    throw new Error(
      'Missing Firebase Admin configuration. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY or FIREBASE_PRIVATE_KEY_BASE64.',
    );
  }

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey,
      }),
    });
  }

  return admin.firestore();
}

export default async function handler(
  request: VercelRequest,
  response: VercelResponse,
) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const snapshot = await getProductsDb().collection('products').get();
    const products = snapshot.docs.map((document) => {
      return {
        id: document.id,
        ...document.data(),
      };
    });

    return response.status(200).json(products);
  } catch (error: unknown) {
    const err =
      error instanceof Error
        ? error
        : new Error(
            typeof error === 'string'
              ? error
              : 'Unable to load products.',
          );
    console.error('GET /api/products FAILED:', err);
    return response.status(500).json({
      error: err.message,
      stack: err.stack,
    });
  }
}
