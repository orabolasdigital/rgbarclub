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
const db = getFirestore(app, "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6");

async function count() {
  const crmColl = collection(db, 'crm_contatos');
  const snapshot = await getDocs(crmColl);
  console.log(`TOTAL CONTATOS: ${snapshot.size}`);

  const counts: Record<string, number> = {
    'Todos': 0, 'WhatsApp': 0, 'Voucher': 0, 'Ingressos': 0, 'PDV': 0
  };

  snapshot.docs.forEach(d => {
    const data = d.data();
    const canais = data.canais || [];
    canais.forEach((c: string) => {
      if (c in counts) counts[c]++;
    });
    counts['Todos']++;
  });

  console.log("\nCounts por canal:", JSON.stringify(counts, null, 2));
}

count().catch(console.error);
