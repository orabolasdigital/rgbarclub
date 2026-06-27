import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as fs from 'fs';
import * as dotenv from 'dotenv';
dotenv.config();

const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
initializeApp({
    credential: cert(JSON.parse(process.env.FIREBASE_PRIVATE_KEY || '{}')),
    projectId: process.env.FIREBASE_PROJECT_ID || config.projectId
});
const db = getFirestore();

async function run() {
    console.log("Checking orders...");
    const orders = await db.collection("orders").get();
    console.log("Orders count:", orders.size);
    orders.forEach(d => console.log(d.id, d.data().createdAt, d.data().status));

    console.log("Checking compras...");
    const compras = await db.collection("compras").get();
    console.log("Compras count:", compras.size);
    compras.forEach(d => console.log(d.id, d.data().createdAt, d.data().status));
}
run().catch(console.error);
