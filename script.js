const admin = require("firebase-admin");
const fs = require("fs");
admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n")
  })
});
const db = admin.firestore();
async function run() {
  const compras = await db.collection("compras").get();
  console.log("=== COMPRAS ===");
  compras.docs.forEach(d => console.log(d.id, d.data().dataHora, d.data().nomeEvento, d.data().nome));
  const comandas = await db.collection("comandas").get();
  console.log("=== COMANDAS STANK GEAR ===");
  comandas.docs.forEach(d => {
    if (d.data().eventoNome === "Stank Gear" || (d.data().evento && d.data().evento.nome === "Stank Gear")) {
      console.log(d.id, d.data().clienteNome);
    }
  });
}
run();
