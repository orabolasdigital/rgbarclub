import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import * as fs from 'fs';

async function verifyRef() {
  console.log("=== DIAGNÓSTICO DE DOCUMENTO INICIAL ===");
  const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
  const app = initializeApp(config);
  const db = getFirestore(app, config.firestoreDatabaseId);

  const refId = 'f6sguvPyUKDVzQ5iPJLO';

  console.log(`Verificando se ID '${refId}' existe em 'orders'...`);
  const orderRef = doc(db, 'orders', refId);
  const orderSnap = await getDoc(orderRef);
  if (orderSnap.exists()) {
    console.log("ENCONTRADO em 'orders'!", orderSnap.data());
  } else {
    console.log("NÃO encontrado em 'orders'.");
  }

  console.log(`Verificando se ID '${refId}' existe em 'orders_store'...`);
  const storeRef = doc(db, 'orders_store', refId);
  const storeSnap = await getDoc(storeRef);
  if (storeSnap.exists()) {
    console.log("ENCONTRADO em 'orders_store'!", storeSnap.data());
  } else {
    console.log("NÃO encontrado em 'orders_store'.");
  }
}

verifyRef().catch(console.error);
