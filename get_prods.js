import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import fs from 'fs';

const raw = fs.readFileSync('src/lib/firebase.ts', 'utf8');
const configMatch = raw.match(/const firebaseConfig = ({[\s\S]+?});/);
if (configMatch) {
  const config = eval("(" + configMatch[1] + ")");
  const app = initializeApp(config);
  const db = getFirestore(app);
  getDoc(doc(db, 'system_settings', 'store_products')).then(snap => {
     console.log(JSON.stringify(snap.data(), null, 2));
     process.exit(0);
  });
}
