import 'dotenv/config';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

if (!projectId || !clientEmail || !privateKey) {
  console.log("Missing variables");
  process.exit(1);
}

initializeApp({
  credential: cert({
    projectId: projectId as string,
    clientEmail: clientEmail as string,
    privateKey: privateKey as string,
  })
});

const db = getFirestore();

async function run() {
  try {
    const dataFechamentoIso = new Date().toISOString();
    await db.collection('admin_config').doc('pdv_caixa_atual').update({
      aberto: false,
      dataFechamento: dataFechamentoIso
    });
    console.log("Fechou DB");
    process.exit(0);
  } catch(e) {
    console.log(e);
    process.exit(1);
  }
}
run();
