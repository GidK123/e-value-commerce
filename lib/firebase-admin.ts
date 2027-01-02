import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

console.log('BACKEND FIREBASE_PROJECT_ID:', process.env.FIREBASE_PROJECT_ID);

let firestoreSettingsConfigured = false;

function normalizePrivateKey(): string {
  if (!process.env.FIREBASE_PRIVATE_KEY) {
    console.log('MISSING FIREBASE_PRIVATE_KEY');
    return '';
  }

  let pkRaw = (process.env.FIREBASE_PRIVATE_KEY || '')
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
  if (!chunks) {
    throw new Error('FIREBASE_PRIVATE_KEY malformed: decoded key body is empty.');
  }
  const lines = chunks.join('\n');
  const pk = `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----\n`;

  console.log(
    'PK rebuilt, has newline:',
    pk.includes('\n'),
    'body len:',
    body.length,
  );
  return pk;
}

export function getAdminApp() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = normalizePrivateKey();

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      'Missing Firebase Admin configuration. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.',
    );
  }

  const app =
    getApps()[0] ??
    initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      projectId,
    });

  if (!firestoreSettingsConfigured) {
    getFirestore(app).settings({ ignoreUndefinedProperties: true });
    firestoreSettingsConfigured = true;
  }

  return app;
}

export function getAdminAuth() {
  return getAuth(getAdminApp());
}

export function getAdminDb() {
  return getFirestore(getAdminApp());
}
