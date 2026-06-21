import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCrzfRygY84DSdz9uGM2OSpgxJYRsDGyrI",
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:714023951034:web:90fd7f32d3fc148f0dc083",
  measurementId: "G-5MN6Q706MV"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function run() {
  const crmSnap = await getDocs(collection(db, 'crm_contatos'));
  console.log('CRM count:', crmSnap.size);

  const leadsSnap = await getDocs(collection(db, 'leads'));
  console.log('Leads count:', leadsSnap.size);

  const combined = crmSnap.size + leadsSnap.size;
  console.log('Total:', combined);
}
run().catch(console.error);
