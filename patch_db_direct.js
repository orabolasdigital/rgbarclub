import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, updateDoc, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

const raw = fs.readFileSync('firebase-applet-config.json', 'utf8');
const config = JSON.parse(raw);

const app = initializeApp(config);
const db = getFirestore(app);

async function run() {
    // 1. Identify what files we downloaded in patch_wix.cjs map backwards.
    // Wait, let's just replace the Wix URL host directly with the google proxy URL
    // since I have a proxy-image route in the backend!
    // Or, actually, let's just rely on the fact we already downloaded the images to public/media.
    // We can list public/media and map them if they have a known pattern, but they are random names...
    // But since the Wix URLs are dead, and they are in the database, we can just replace them 
    // with the proxy? Wait, the proxy won't work if Wix blocks it!
    
    const docsToPatch = [
        { c: 'settings', d: 'home_config' },
        { c: 'settings', d: 'sobre_config' }
    ];
    
    // Read the wix URLs in DB and if found... wait, they are broken.
    console.log("Checking DB");
    for (const item of docsToPatch) {
        const dRef = doc(db, item.c, item.d);
        const sn = await getDoc(dRef);
        if (sn.exists()) {
            let data = sn.data();
            let json = JSON.stringify(data);
            if (json.includes('wixstatic.com')) {
                console.log(`Found wix in ${item.c}/${item.d}`);
                // Can we find inside `src/lib/homeLogic.ts` the equivalent? 
                // Actually if a wix link is there, let's just print it.
                const wixLinks = json.match(/https:\/\/static\.wixstatic\.com\/media\/[a-zA-Z0-9_~]+\.(jpeg|jpg|png|gif|webp)/g);
                if (wixLinks) {
                    const unique = Array.from(new Set(wixLinks));
                    for (const link of unique) {
                        console.log("Found: ", link);
                        // Let's replace them!
                        // since we don't know the exact local mapping (unless we search file contents),
                        // but wait, `urlMap` is lost.
                    }
                }
            }
        }
    }
}
run();
