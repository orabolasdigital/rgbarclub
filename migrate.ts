import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, setDoc, doc } from 'firebase/firestore';

const oldConfig = {
  projectId: "gen-lang-client-0089905952",
  appId: "1:458369863669:web:08a366eab59b2cc7dcdabc",
  apiKey: "AIzaSyDHgiGXN8VyQEvGzleTgK6KDhxT8Gd6Z7A",
  authDomain: "gen-lang-client-0089905952.firebaseapp.com",
};

const newConfig = {
  apiKey: "AIzaSyCrzfRygY84DSdz9uGM2OSpgxJYRsDGyrI",
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:714023951034:web:90fd7f32d3fc148f0dc083"
};

const oldApp = initializeApp(oldConfig, 'old');
const oldDb = getFirestore(oldApp, "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6");

const newApp = initializeApp(newConfig, 'new');
const newDb = getFirestore(newApp);

const collectionsToMigrate = ['settings', 'events', 'store', 'orders', 'contacts', 'posts', 'products', 'users', 'banners', 'content'];

async function migrate() {
  console.log("Starting migration...");
  try {
    for (const colName of collectionsToMigrate) {
      console.log(`Migrating collection: ${colName}`);
      let snap;
      try {
        snap = await getDocs(collection(oldDb, colName));
      } catch (e) {
         console.log(`Failed to read collection ${colName}:`, e);
         continue;
      }
      console.log(`Found ${snap.docs.length} documents in ${colName}.`);
      
      for (const d of snap.docs) {
        try {
            await setDoc(doc(newDb, colName, d.id), d.data());
            console.log(` - Migrated document ${d.id} in ${colName}`);
        } catch (e: any) {
            console.log(` - Failed to migrate document ${d.id}:`, e.message);
        }
      }
    }
    console.log("Migration complete!");
    process.exit(0);
  } catch (err: any) {
    console.error("Error during migration:", err.message, err.code);
    process.exit(1);
  }
}

migrate();
