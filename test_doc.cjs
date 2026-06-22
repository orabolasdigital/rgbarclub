const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc } = require('firebase/firestore');
const fs = require('fs');

async function checkDoc() {
  const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
  const app = initializeApp(config);
  const db = getFirestore(app, config.firestoreDatabaseId);

  const refId = 'tbI5J7OIdEL2lAY5jmlg';

  console.log(`Verificando se ID '${refId}' existe em 'orders'...`);
  const orderRef = doc(db, 'orders', refId);
  const orderSnap = await getDoc(orderRef);
  if (orderSnap.exists()) {
    console.log("ENCONTRADO em 'orders'!", JSON.stringify(orderSnap.data(), null, 2));
  } else {
    console.log("NÃO encontrado em 'orders'.");
  }

  console.log(`Verificando se ID '${refId}' existe em 'orders_store'...`);
  const storeRef = doc(db, 'orders_store', refId);
  const storeSnap = await getDoc(storeRef);
  if (storeSnap.exists()) {
    console.log("ENCONTRADO em 'orders_store'!", JSON.stringify(storeSnap.data(), null, 2));
  } else {
    console.log("NÃO encontrado em 'orders_store'.");
  }
}

checkDoc().catch(console.error);
