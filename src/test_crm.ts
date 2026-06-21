import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import fs from "fs";

const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
const db = getFirestore(app);

const run = async () => {
   const q = await getDocs(collection(db, 'crm_contatos'));
   console.log("Total in crm_contatos:", q.docs.length);
   
   const leads = await getDocs(collection(db, 'leads'));
   console.log("Total in leads:", leads.docs.length);
   process.exit(0);
};

run().catch(console.error);
