const admin = require("firebase-admin");
const fs = require("fs");
const dotenv = require("dotenv");

dotenv.config();

function init() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    console.error("Missing environment variables!");
    process.exit(1);
  }

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    })
  });

  return admin.firestore();
}

async function run() {
  const db = init();
  const refId = 'tbI5J7OIdEL2lAY5jmlg';

  console.log(`Buscando orders/${refId}...`);
  const orderDoc = await db.collection("orders").doc(refId).get();
  if (orderDoc.exists) {
    console.log("ENCONTRADO na collection 'orders'!", orderDoc.data());
  } else {
    console.log("NÃO encontrado na collection 'orders'.");
    
    // Let's do a search for any document containing this paymentId or external_reference in orders or orders_store
    console.log("Procurando por docs com correspondencias...");
    const ordersSnap = await db.collection("orders").get();
    console.log(`Total docs em orders: ${ordersSnap.size}`);
    ordersSnap.forEach(doc => {
      const data = doc.data();
      if (doc.id.includes(refId) || JSON.stringify(data).includes(refId) || data.paymentId === "165299941440") {
        console.log(`- MATCH em orders como ID: ${doc.id}`, data);
      }
    });
  }

  console.log(`Buscando orders_store/${refId}...`);
  const storeDoc = await db.collection("orders_store").doc(refId).get();
  if (storeDoc.exists) {
    console.log("ENCONTRADO na collection 'orders_store'!", storeDoc.data());
  } else {
    console.log("NÃO encontrado na collection 'orders_store'.");
    
    const storeSnap = await db.collection("orders_store").get();
    console.log(`Total docs em orders_store: ${storeSnap.size}`);
    storeSnap.forEach(doc => {
      const data = doc.data();
      if (doc.id.includes(refId) || JSON.stringify(data).includes(refId) || data.paymentId === "165299941440") {
        console.log(`- MATCH em orders_store como ID: ${doc.id}`, data);
      }
    });
  }

  // Compras
  console.log(`Buscando em compras...`);
  const comprasSnap = await db.collection("compras").get();
  console.log(`Total docs em compras: ${comprasSnap.size}`);
  comprasSnap.forEach(doc => {
    const data = doc.data();
    if (doc.id.includes(refId) || JSON.stringify(data).includes(refId) || data.paymentId === "165299941440") {
      console.log(`- MATCH em compras como ID: ${doc.id}`, data);
    }
  });

  process.exit(0);
}

run().catch(console.error);
