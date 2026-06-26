const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const serviceAccount = require('./firebase-applet-config.json');

initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore();

async function run() {
  const comandas = await db.collection('comandas').get();
  console.log("Comandas:", comandas.docs.length);
  const compras = await db.collection('compras').get();
  console.log("Compras:", compras.docs.length);
  const caixas = await db.collection('caixas_fechados').get();
  
  let countStank = 0;
  compras.docs.forEach(d => {
    console.log("Compra ID:", d.id, d.data());
  });

  comandas.docs.forEach(d => {
    if (d.data().eventoNome === 'Stank Gear' || (d.data().evento && d.data().evento.nome === 'Stank Gear')) {
      countStank++;
      console.log("Comanda Stank:", d.id, d.data());
    }
  });

  caixas.docs.forEach(d => {
    console.log("Caixa:", d.id, d.data().evento, d.data().dataFechamento);
  });
  
}
run();
