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
    return await getAdminAuth().verifyIdToken(token);
  } catch {
    throw new AuthenticationError('The Firebase bearer token is invalid.');
  }
}
