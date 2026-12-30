import crypto from "crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import admin from "firebase-admin";

if (!admin.apps.length) {
  let raw = process.env.FIREBASE_PRIVATE_KEY || "";
  let privateKey = raw.trim();
  if ((privateKey.startsWith('"') && privateKey.endsWith('"')) || (privateKey.startsWith("'") && privateKey.endsWith("'"))) privateKey = privateKey.slice(1, -1);
  if (!privateKey.includes("BEGIN PRIVATE KEY")) {
    try { privateKey = Buffer.from(privateKey, "base64").toString("utf-8"); } catch {}
  }
  privateKey = privateKey.replace(/\\\\n/g, "\n").replace(/\\n/g, "\n").trim();
  if (!privateKey.includes("BEGIN PRIVATE KEY") || !privateKey.includes("END PRIVATE KEY")) {
    throw new Error("FIREBASE_PRIVATE_KEY malformed: missing BEGIN/END header. Length=" + privateKey.length);
  }

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey,
    }),
  });
}

const db = admin.firestore();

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