import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

const fireConfig = {
    apiKey: "AIzaSyCrzfRygY84DSdz9uGM2OSpgxJYRsDGyrI",
    authDomain: "rgbarclub.firebaseapp.com",
    projectId: "rgbarclub",
    storageBucket: "rgbarclub.firebasestorage.app",
    messagingSenderId: "714023951034",
    appId: "1:714023951034:web:90fd7f32d3fc148f0dc083"
};

const app = initializeApp(fireConfig);
const db = getFirestore(app);

async function run() {
  console.log("Conectando ao rgbarclub diretamente...");
  try {
    const crmSnap = await getDocs(collection(db, "crm_contatos"));
    console.log("Firestore crm_contatos =", crmSnap.size);
  } catch (e) {
    console.log("Firestore crm_contatos =", e.message);
  }

  try {
    const leadsSnap = await getDocs(collection(db, "leads"));
    console.log("Firestore leads =", leadsSnap.size);
  } catch (e) {
    console.log("Firestore leads =", e.message);
  }
}

run();
