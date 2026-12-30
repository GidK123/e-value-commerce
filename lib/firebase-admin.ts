import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
let raw = process.env.FIREBASE_PRIVATE_KEY || "";
let privateKey = raw.trim();
// Strip surrounding quotes if present
if ((privateKey.startsWith('"') && privateKey.endsWith('"')) || (privateKey.startsWith("'") && privateKey.endsWith("'"))) privateKey = privateKey.slice(1, -1);
// If it looks like Base64 (no BEGIN header), decode it
if (!privateKey.includes("BEGIN PRIVATE KEY")) {
  try { privateKey = Buffer.from(privateKey, "base64").toString("utf-8"); } catch {}
}
// Normalize all escaping: \\n -> \n, \n -> real newline
privateKey = privateKey.replace(/\\\\n/g, "\n").replace(/\\n/g, "\n").trim();
if (!privateKey.includes("BEGIN PRIVATE KEY") || !privateKey.includes("END PRIVATE KEY")) {
  throw new Error("FIREBASE_PRIVATE_KEY malformed: missing BEGIN/END header. Length=" + privateKey.length);
}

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

export const adminAuth = getAuth(app);
export const adminDb = getFirestore(app);
