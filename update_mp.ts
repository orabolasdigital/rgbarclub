import 'dotenv/config';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

initializeApp({
  credential: cert({
    projectId: projectId as string,
    clientEmail: clientEmail as string,
    privateKey: privateKey as string,
  })
});

const db = getFirestore();

async function run() {
  const docRef = db.collection('admin_config').doc('mercadopago');
  await docRef.set({
    publicKey: "APP_USR-4cc3a26f-8a2f-4f99-b4f4-6d7c8120eda1",
    accessToken: "APP_USR-4792573173504312-032408-d308254532b5ca96722ad2b55ba1d75b-62245601",
    clientId: "4792573173504312",
    clientSecret: "K4dhAQmG17luYbWUWjpRJ98sKEx6HOLv"
  }, { merge: true });
  console.log("Credentials updated!");
  process.exit(0);
}
run();
