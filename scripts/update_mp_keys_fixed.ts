import * as admin from 'firebase-admin';
import * as dotenv from 'dotenv';
dotenv.config();

const app = admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
  })
});

const db = admin.firestore();

async function updateKeys() {
  await db.collection('admin_config').doc('mercadopago').set({
    publicKey: "APP_USR-c24fbe65-5685-40e5-bea2-6eaa5764aee4",
    accessToken: "APP_USR-2033980147017059-070514-358af2b29d0859a27fcdfd5437b5a5aa-3515597919",
    clientId: "2033980147017059",
    clientSecret: "exrimvAJhCyoboKfDYNYqzP7oempM7F3"
  }, { merge: true });
  console.log("admin_config/mercadopago updated");
  
  await db.collection('settings').doc('store_config').set({
    mpPublicKey: "APP_USR-c24fbe65-5685-40e5-bea2-6eaa5764aee4"
  }, { merge: true });
  console.log("settings/store_config updated");
  
  process.exit(0);
}
updateKeys().catch(e => { console.error(e); process.exit(1); });
