import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, writeBatch } from 'firebase/firestore';

const app = initializeApp({
  projectId: "gen-lang-client-0089905952",
  appId: "1:458369863669:web:08a366eab59b2cc7dcdabc",
  apiKey: "AIzaSyDHgiGXN8VyQEvGzleTgK6KDhxT8Gd6Z7A",
  authDomain: "gen-lang-client-0089905952.firebaseapp.com",
  storageBucket: "gen-lang-client-0089905952.firebasestorage.app",
  messagingSenderId: "458369863669"
});
const db = getFirestore(app, "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6");

async function seed() {
  const batch = writeBatch(db);

  // Tributação (Tax Configurations in PDV)
  batch.set(doc(db, 'system_settings', 'pdv'), {
    categorias: ["Cervejas", "Refrigerantes", "Loja", "Barbearia", "Massagem"],
    tributacao: {
      "Loja": { ncm: "61091000", cest: "2803800", cfop: "5102", cstIcms: "00", csosn: "102", cstPis: "01", cstCofins: "01", cstIpi: "99", cor: "#f22288" },
      "Cervejas": { ncm: "22030000", cest: "0200400", cfop: "5102", cstIcms: "60", csosn: "500", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#00FF00" }
    }
  }, { merge: true });

  await batch.commit();
  console.log("Configs 2 seeded successfully!");
  process.exit(0);
}

seed();
