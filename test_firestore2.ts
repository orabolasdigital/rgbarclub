import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as dotenv from 'dotenv';
dotenv.config();

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    })
  });
}

const db = getFirestore();

async function run() {
    console.log("Checking orders...");
    const orders = await db.collection("orders").get();
    console.log("Orders count:", orders.size);
    orders.forEach(d => console.log(d.id, d.data().createdAt, d.data().status, d.data().items?.title || d.data().title));

    console.log("Checking compras...");
    const compras = await db.collection("compras").get();
    console.log("Compras count:", compras.size);
    compras.forEach(d => console.log(d.id, d.data().createdAt, d.data().status, d.data().items?.title || d.data().title));
}
run().catch(console.error);
