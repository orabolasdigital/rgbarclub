import fs from 'fs';

async function test() {
  try {
    const config = JSON.parse(fs.readFileSync('firebase-applet-config.json', 'utf8'));
    const url = `https://firestore.googleapis.com/v1/projects/${config.projectId}/databases/${config.firestoreDatabaseId || '(default)'}/documents/crm_contatos?key=${config.apiKey}&pageSize=100`;
    
    console.log("Fetching from Firestore REST API:");
    console.log(url.replace(config.apiKey, "AIzaSy..."));
    
    const res = await fetch(url);
    const data = await res.json();
    
    if (data.error) {
      console.error("Rest API Error:", JSON.stringify(data.error, null, 2));
      process.exit(1);
    }
    
    const docs = data.documents || [];
    console.log("=== REST CONNECTION SUCCESS ===");
    console.log("Total records fetched (limited by pageSize 100):", docs.length);
    
    if (docs.length > 0) {
      console.log("First record fields:", JSON.stringify(docs[0].fields, null, 2));
    }
    process.exit(0);
  } catch (e: any) {
    console.error("Fetch Exception:", e.message);
    process.exit(1);
  }
}
test();
