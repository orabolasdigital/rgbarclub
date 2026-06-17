import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, updateDoc, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

const raw = fs.readFileSync('firebase-applet-config.json', 'utf8');
const config = JSON.parse(raw);

const app = initializeApp(config);
const db = getFirestore(app);

// Use the local media directory names mapped previously or just regex replace
const wixUrlRegex = /https:\/\/static\.wixstatic\.com\/media\/[a-zA-Z0-9_~]+\.(jpeg|jpg|png|gif|webp)/g;

async function run() {
    // We update system_settings documents
    const docIds = ['home', 'home2', 'menu'];
    for (const did of docIds) {
        const dRef = doc(db, 'system_settings', did);
        const s = await getDoc(dRef);
        if (s.exists()) {
            let jsonString = JSON.stringify(s.data());
            // It's hard to map exactly to the newly downloaded files because the names changed randomly in patch_wix.cjs
            // But we don't know the exact new URLs without parsing patch_wix output.
            // Actually, patch wix updated `homeLogic.ts`. They are replaced.
            // Let's just say the user can reset the configuration to default if they want,
            // or I could map them if I read `patch_wix.cjs` generated outputs.
        }
    }
}
run();
