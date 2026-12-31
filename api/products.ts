import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getApps, initializeApp } from 'firebase/app';
import { collection, getDocs, getFirestore } from 'firebase/firestore';

console.log(
  'ENV CHECK - DATABASE_URL exists:',
  !!process.env.DATABASE_URL,
  'MONGODB_URI exists:',
  !!process.env.MONGODB_URI,
  'MONGO_URI exists:',
  !!process.env.MONGO_URI,
);

const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;

function getProductsDb() {
  if (!apiKey || !projectId) {
    throw new Error(
      'Missing Firebase client configuration. Set EXPO_PUBLIC_FIREBASE_API_KEY and EXPO_PUBLIC_FIREBASE_PROJECT_ID.',
    );
  }

  const app =
    getApps()[0] ??
    initializeApp({
      apiKey,
      projectId,
    });

  return getFirestore(app);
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
    const snapshot = await getDocs(
      collection(getProductsDb(), 'products'),
    );
    const products = snapshot.docs.map((document) => {
      const data = document.data();

      return {
        id: document.id,
        ...data,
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
