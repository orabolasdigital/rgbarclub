import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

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
  await setDoc(doc(db, 'settings', 'store_config'), {
    mpPublicKey: 'APP_USR-4cc3a26f-8a2f-4f99-b4f4-6d7c8120eda1',
    mpAdminFee: 3
  }, { merge: true });
  console.log('Seeded store_config mp settings');
  process.exit(0);
}
seed();
