import crypto from "crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import admin from "firebase-admin";

function getFirebaseDb() {
  if (!process.env.FIREBASE_PRIVATE_KEY) {
    console.log('MISSING FIREBASE_PRIVATE_KEY');
    throw new Error('FIREBASE_PRIVATE_KEY is missing');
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

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: pk,
      }),
    });
  }

  admin.firestore().settings({ ignoreUndefinedProperties: true });
  return admin.firestore();
}

export const config = {
  api: { bodyParser: false },
};

async function getRawBody(req: VercelRequest): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req as any) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const rawBody = await getRawBody(req);
  const hash = crypto
    .createHmac("sha512", process.env.PAYSTACK_SECRET_KEY as string)
    .update(rawBody)
    .digest("hex");

  if (hash !== req.headers["x-paystack-signature"]) {
    return res.status(401).json({ error: "Invalid signature" });
  }

  const event = JSON.parse(rawBody.toString());

  if (event.event === "charge.success") {
    const db = getFirebaseDb();
    const reference = event.data.reference;
    const orderRef = db.collection("orders").doc(reference);
    const snap = await orderRef.get();

    if (snap.exists && snap.data()?.paymentStatus !== "paid") {
      await orderRef.update({
        paymentStatus: "paid",
        status: "paid",
        paidAt: admin.firestore.FieldValue.serverTimestamp(),
        paystackData: event.data,
      });
    }
  }

  return res.status(200).json({ received: true });
}