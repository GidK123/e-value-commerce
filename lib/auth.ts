import type { DecodedIdToken } from 'firebase-admin/auth';
import type { VercelRequest } from '@vercel/node';

import { getAdminAuth } from './firebase-admin.js';

export class AuthenticationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthenticationError';
  }
}

export async function requireFirebaseUser(
  request: VercelRequest,
): Promise<DecodedIdToken> {
  const header = request.headers.authorization;

  if (typeof header !== 'string' || !header.startsWith('Bearer ')) {
    throw new AuthenticationError('A Firebase bearer token is required.');
  }

  const token = header.slice('Bearer '.length).trim();

  if (!token) {
    throw new AuthenticationError('A Firebase bearer token is required.');
  }

  try {
    const payloadPart = token.split('.')[1];
    if (payloadPart) {
      const payload = JSON.parse(
        Buffer.from(payloadPart, 'base64').toString('utf8'),
      ) as { aud?: string; uid?: string; sub?: string; exp?: number };
      const backendProjectId = process.env.FIREBASE_PROJECT_ID;
      console.log(
        'PAY TOKEN aud:',
        payload.aud,
        'uid:',
        payload.uid ?? payload.sub,
        'exp:',
        payload.exp,
        'backend project:',
        backendProjectId,
        'project mismatch:',
        payload.aud !== backendProjectId,
      );
      if (payload.aud !== backendProjectId) {
        throw new AuthenticationError(
          'Firebase project mismatch between the app and backend.',
        );
      }
    }
    return await getAdminAuth().verifyIdToken(token);
  } catch (error: unknown) {
    if (error instanceof AuthenticationError) {
      throw error;
    }
    throw new AuthenticationError('The Firebase bearer token is invalid.');
  }
}
