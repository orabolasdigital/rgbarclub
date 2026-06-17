import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, setDoc, doc } from 'firebase/firestore';
import fs from 'fs';

const raw = fs.readFileSync('firebase-applet-config.json', 'utf8');
const config = JSON.parse(raw);

const app = initializeApp(config);
const db = getFirestore(app);

const TOYS = [
    { category: 'dominacao', name: 'Chicotes, Floggers e Cordas', price: 20 },
    { category: 'brinquedos', name: 'Dildos Médios e Plugs', price: 30 },
    { category: 'brinquedos', name: 'Dildos Grandes (Vários Calibres)', price: 40 },
    { category: 'vestuario', name: 'Quepes, Luvas e Vendas', price: 20 },
    { category: 'vestuario', name: 'Coletes de Couro', price: 30 },
    { category: 'vestuario', name: 'Harness ou Jockstrap', price: 30 },
    { category: 'vestuario', name: 'Botas de Couro e Militar', price: 30 },
    { category: 'vestuario', name: 'Calças de Couro', price: 40 },
    { category: 'vestuario', name: 'Jaquetas de Couro', price: 40 }
];

async function run() {
  const snap = await getDocs(collection(db, 'pdv_produtos'));
  const existing = new Set(snap.docs.map(d => d.data().nome?.toLowerCase()));
  
  let maxCode = snap.docs.map(d => parseInt(d.data().codigo||'0')).filter(n=>!isNaN(n)).reduce((a,b)=>Math.max(a,b),0);
  let nextCod = maxCode > 0 ? maxCode + 1 : 1000;

  for (let t of TOYS) {
    if (!existing.has(t.name.toLowerCase())) {
       await setDoc(doc(collection(db, 'pdv_produtos')), {
          nome: t.name, venda: t.price, custo: t.price*0.5,
          categoria: 'Toys', grupo: '/cardápio, /toys',
          codigo: nextCod.toString().padStart(4,'0'),
          showOnSite: true, hideFromSite: false
       });
       nextCod++;
       console.log('Added', t.name);
    }
  }
  console.log('done');
  process.exit(0);
}
run();
