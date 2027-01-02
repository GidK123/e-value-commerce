import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

console.log('BACKEND FIREBASE_PROJECT_ID:', process.env.FIREBASE_PROJECT_ID);

function normalizePrivateKey(): string {
  if (!process.env.FIREBASE_PRIVATE_KEY) {
    console.log('MISSING FIREBASE_PRIVATE_KEY');
    return '';
  }

  const pkRaw = process.env.FIREBASE_PRIVATE_KEY
    .trim()
    .replace(/^"|"$/g, '');
  let pk: string;

  if (
    pkRaw.startsWith('LS0t') ||
    (/^[A-Za-z0-9+/=]+$/.test(pkRaw) && !pkRaw.includes('-----'))
  ) {
    pk = Buffer.from(pkRaw, 'base64').toString('utf-8');
  } else {
    pk = pkRaw.replace(/\\n/g, '\n');
  }

  console.log(
    'PK decoded, has newline:',
    pk.includes('\n'),
    'starts:',
    pk.slice(0, 27),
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

  return (
    getApps()[0] ??
    initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      projectId,
    })
  );
}

export function getAdminAuth() {
  return getAuth(getAdminApp());
}

export function getAdminDb() {
  return getFirestore(getAdminApp());
}
