import type { VercelRequest, VercelResponse } from '@vercel/node';
import { FieldValue } from 'firebase-admin/firestore';

import {
  AuthenticationError,
  requireFirebaseUser,
} from '../lib/auth.js';
import { getAdminDb } from '../lib/firebase-admin.js';

export default async function handler(
  request: VercelRequest,
  response: VercelResponse,
) {
  if (request.method !== 'GET' && request.method !== 'POST') {
    response.setHeader('Allow', 'GET, POST');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await requireFirebaseUser(request);
    const adminDb = getAdminDb();
    const userSnapshot = await adminDb.collection('users').doc(user.uid).get();
    const isAdmin = userSnapshot.data()?.role === 'admin';

    if (request.method === 'POST') {
      const body =
        typeof request.body === 'object' && request.body !== null
          ? request.body as Record<string, unknown>
          : {};
      const text =
        typeof body.text === 'string' ? body.text.trim() : '';
      if (!text) {
        return response.status(400).json({ error: 'MESSAGE_REQUIRED' });
      }

      let recipientUid: string | null = null;
      let recipientName = '';

      if (isAdmin) {
        recipientUid =
          typeof body.recipientUid === 'string' && body.recipientUid.trim()
            ? body.recipientUid.trim()
            : null;
        recipientName =
          typeof body.recipientName === 'string'
            ? body.recipientName.trim()
            : '';
      }

      await adminDb.collection('messages').add({
        text,
        senderUid: user.uid,
        senderName:
          typeof (user as typeof user & { name?: string }).name === 'string'
            ? (user as typeof user & { name?: string }).name
            : user.email || (isAdmin ? 'Admin' : 'Customer'),
        senderRole: isAdmin ? 'admin' : 'customer',
        recipientUid,
        recipientName,
        read: false,
        createdAt: FieldValue.serverTimestamp(),
      });

      return response.status(200).json({ success: true });
    }

    const messageSnapshot = await adminDb
      .collection('messages')
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get();

    const allMessages = messageSnapshot.docs.map((document) => {
      const data = document.data() as Record<string, unknown>;
      return {
        id: document.id,
        ...data,
      } as Record<string, unknown> & { id: string };
    });
    const messages = isAdmin
      ? allMessages
      : allMessages.filter((message) => {
          const recipientUid = message.recipientUid as string | null | undefined;
          return recipientUid == null || recipientUid === user.uid;
        });

    let users: Array<{
      uid: string;
      displayName: string;
      email: string;
    }> = [];

    if (isAdmin) {
      const userSnapshotCollection = await adminDb.collection('users').limit(200).get();
      users = userSnapshotCollection.docs.map((document) => {
        const data = document.data();
        return {
          uid: document.id,
          displayName:
            typeof data.displayName === 'string'
              ? data.displayName
              : typeof data.name === 'string'
                ? data.name
                : 'Customer',
          email: typeof data.email === 'string' ? data.email : '',
        };
      });
    }

    return response.status(200).json({ messages, users });
  } catch (error: unknown) {
    if (error instanceof AuthenticationError) {
      return response.status(401).json({ error: error.message });
    }
    return response.status(400).json({
      error: error instanceof Error ? error.message : 'Messages request failed.',
    });
  }
}
