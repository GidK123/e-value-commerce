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
  if (request.method !== 'GET' && request.method !== 'PATCH') {
    response.setHeader('Allow', 'GET, PATCH');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await requireFirebaseUser(request);
    const adminDb = getAdminDb();

    if (request.method === 'PATCH') {
      const body =
        typeof request.body === 'object' && request.body !== null
          ? request.body as Record<string, unknown>
          : {};
      const orderId = typeof body.orderId === 'string' ? body.orderId : '';
      const status = typeof body.status === 'string' ? body.status : '';
      const allowedStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered'];

      if (!orderId || !allowedStatuses.includes(status)) {
        return response.status(400).json({ error: 'Invalid order status update.' });
      }

      const userSnapshot = await adminDb.collection('users').doc(user.uid).get();
      if (userSnapshot.data()?.role !== 'admin') {
        return response.status(403).json({ error: 'FORBIDDEN' });
      }

      const orderReference = adminDb.collection('orders').doc(orderId);
      const orderSnapshot = await orderReference.get();
      if (!orderSnapshot.exists) {
        return response.status(404).json({ error: 'ORDER_NOT_FOUND' });
      }

      await orderReference.update({ status });
      console.log('ORDER STATUS updated:', orderId, '->', status);
      return response.status(200).json({ success: true, orderId, status });
    }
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
