import type { VercelRequest, VercelResponse } from '@vercel/node';

import {
  AuthenticationError,
  requireFirebaseUser,
} from '../lib/auth.js';
import { getAdminDb } from '../lib/firebase-admin.js';

export default async function handler(
  request: VercelRequest,
  response: VercelResponse,
) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await requireFirebaseUser(request);
    const adminDb = getAdminDb();
    const requestedUserId =
      typeof request.query.userId === 'string'
        ? request.query.userId
        : undefined;

    let snapshot;
    if (requestedUserId) {
      if (requestedUserId !== user.uid) {
        const userSnapshot = await adminDb.collection('users').doc(user.uid).get();
        if (userSnapshot.data()?.role !== 'admin') {
          return response.status(403).json({ error: 'FORBIDDEN' });
        }
      }
      snapshot = await adminDb
        .collection('orders')
        .where('userId', '==', requestedUserId)
        .get();
    } else {
      const userSnapshot = await adminDb.collection('users').doc(user.uid).get();
      if (userSnapshot.data()?.role !== 'admin') {
        return response.status(403).json({ error: 'FORBIDDEN' });
      }
      snapshot = await adminDb.collection('orders').get();
    }

    const orders = snapshot.docs
      .map((document) => {
        const data = document.data() as Record<string, unknown>;
        return {
          id: document.id,
          ...data,
        };
      })
      .sort((first, second) => {
        const firstData = first as Record<string, unknown>;
        const secondData = second as Record<string, unknown>;
        const firstDate =
          typeof (firstData.createdAt as { seconds?: number })?.seconds === 'number'
            ? (firstData.createdAt as { seconds: number }).seconds
            : 0;
        const secondDate =
          typeof (secondData.createdAt as { seconds?: number })?.seconds === 'number'
            ? (secondData.createdAt as { seconds: number }).seconds
            : 0;
        return secondDate - firstDate;
      });

    console.log('ADMIN ORDERS count:', orders.length);
    return response.status(200).json({ orders });
  } catch (error: unknown) {
    if (error instanceof AuthenticationError) {
      return response.status(401).json({ error: error.message });
    }
    return response.status(400).json({
      error: error instanceof Error ? error.message : 'Orders fetch failed.',
    });
  }
}
