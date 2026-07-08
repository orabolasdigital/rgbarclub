import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';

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
const db = getFirestore(app, "rgbarclub");

async function main() {
  const docRef = doc(db, "admin_config", "pdv_caixa_atual");
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    console.log("Current document state:", snap.data());
    await updateDoc(docRef, { abierto: false });
    console.log("Updated 'aberto' to false successfully!");
  } else {
    console.log("Document 'admin_config/pdv_caixa_atual' does not exist.");
  }
}

main().catch(err => {
  console.error("Error resetting caixa:", err);
});
