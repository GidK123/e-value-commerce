import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

console.log('BACKEND FIREBASE_PROJECT_ID:', process.env.FIREBASE_PROJECT_ID);

function normalizePrivateKey(): string {
  if (!process.env.FIREBASE_PRIVATE_KEY) {
    console.log('MISSING FIREBASE_PRIVATE_KEY');
    return '';
  }

  let pk = process.env.FIREBASE_PRIVATE_KEY;
  pk = pk.trim().replace(/^"|"$/g, '').replace(/\\n/g, '\n');
  if (!pk.includes('\n') && pk.includes('\\n')) {
    pk = pk.replace(/\\n/g, '\n');
  }
  console.log('PK starts:', pk.slice(0, 30), 'has newline:', pk.includes('\n'));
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
