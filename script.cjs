const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const dotenv = require("dotenv");
dotenv.config();
initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n")
  })
});
const db = getFirestore();
async function run() {
  const compras = await db.collection("compras").get();
  console.log("=== COMPRAS ===");
  compras.docs.forEach(d => console.log(d.id, d.data().dataHora, d.data().nomeEvento, d.data().nome, d.data().valorTotal));
  
  const fechamentos = await db.collection("caixas_fechados").get();
  console.log("=== CAIXAS FECHADOS ===");
  fechamentos.docs.forEach(d => console.log(d.id, d.data().evento));
}
run();
