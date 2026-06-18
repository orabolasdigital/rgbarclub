import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

async function test() {
  try {
    console.log("Initializing firebase-admin with correct target projectId...");
    let dbId = "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6";
    
    initializeApp({
      projectId: "gen-lang-client-0089905952"
    });
    
    console.log("Success initializing. Fetching from Firestore databaseId:", dbId);
    const db = getFirestore(dbId);
    console.log("Got Firestore reference. Fetching crm_contatos...");
    const snap = await db.collection("crm_contatos").get();
    
    console.log("=== DB CONNECTION RESULTS ===");
    console.log("Total unique contacts currently in Firestore:", snap.size);
    
    const channels: Record<string, number> = {};
    const tagsMap: Record<string, number> = {};
    const sources: Record<string, number> = {};

    snap.forEach((doc: any) => {
      const data = doc.data();
      const canais = data.canais || [];
      const tags = data.tags || [];
      const sf = data.sourceFile || "undefined";

      canais.forEach((c: string) => {
        channels[c] = (channels[c] || 0) + 1;
      });
      tags.forEach((t: string) => {
        tagsMap[t] = (tagsMap[t] || 0) + 1;
      });
      sources[sf] = (sources[sf] || 0) + 1;
    });

    console.log("Channels in DB:", channels);
    console.log("Tags in DB:", tagsMap);
    console.log("Sources in DB:", sources);
    
    process.exit(0);
  } catch (e: any) {
    console.error("FAILED to connect via admin SDK:", e.message, e.stack);
    process.exit(1);
  }
}
test();
