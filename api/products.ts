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
    let pkRaw = process.env.FIREBASE_PRIVATE_KEY_BASE64
      .trim()
      .replace(/^"|"$/g, '');
    let decoded = pkRaw.includes('-----')
      ? pkRaw
      : Buffer.from(pkRaw, 'base64').toString('utf-8');
    let body = decoded
      .replace(/-----BEGIN PRIVATE KEY-----/g, '')
      .replace(/-----END PRIVATE KEY-----/g, '')
      .replace(/\\n/g, '')
      .replace(/\s/g, '');
    const chunks = body.match(/.{1,64}/g);
    if (chunks) {
      privateKey = `-----BEGIN PRIVATE KEY-----\n${chunks.join('\n')}\n-----END PRIVATE KEY-----\n`;
      console.log(
        'PK rebuilt, has newline:',
        privateKey.includes('\n'),
        'body len:',
        body.length,
      );
    }
  } else {
    if (!process.env.FIREBASE_PRIVATE_KEY) {
      console.log('MISSING FIREBASE_PRIVATE_KEY');
    } else {
      let pkRaw = process.env.FIREBASE_PRIVATE_KEY
        .trim()
        .replace(/^"|"$/g, '');
      let decoded = pkRaw.includes('-----')
        ? pkRaw
        : Buffer.from(pkRaw, 'base64').toString('utf-8');
      let body = decoded
        .replace(/-----BEGIN PRIVATE KEY-----/g, '')
        .replace(/-----END PRIVATE KEY-----/g, '')
        .replace(/\\n/g, '')
        .replace(/\s/g, '');
      const chunks = body.match(/.{1,64}/g);
      if (chunks) {
        privateKey = `-----BEGIN PRIVATE KEY-----\n${chunks.join('\n')}\n-----END PRIVATE KEY-----\n`;
        console.log(
          'PK rebuilt, has newline:',
          privateKey.includes('\n'),
          'body len:',
          body.length,
        );
      }
    }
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

  admin.firestore().settings({ ignoreUndefinedProperties: true });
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
