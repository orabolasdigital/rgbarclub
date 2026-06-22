import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

async function test() {
  try {
    let dbId = "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6";
    
    initializeApp({
      projectId: "gen-lang-client-0089905952"
    });
    
    console.log("Success initializing. Fetching from Firestore databaseId:", dbId);
    const db = getFirestore(dbId);
    console.log("Got Firestore reference. Fetching events...");
    const snap = await db.collection("events").get();
    
    console.log("=== DB EVENTS ===");
    console.log("Total events:", snap.size);
    snap.forEach((doc: any) => {
      console.log(`[EVENT] ID: ${doc.id} | Title: ${doc.data().title} | Type: ${doc.data().frequencyType}`);
    });
    
    process.exit(0);
  } catch (e: any) {
    console.error("FAILED to connect via admin SDK:", e.message, e.stack);
    process.exit(1);
  }
}
test();
