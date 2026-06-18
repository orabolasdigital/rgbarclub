const admin = require('firebase-admin');

// Setup firebase admin using environment variables
const projectId = process.env.FIREBASE_PROJECT_ID || "rgbarclub";
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') : undefined;

let app;
if (admin.apps.length === 0) {
  if (projectId && clientEmail && privateKey) {
    app = admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey
      })
    });
  } else {
    // try default credentials in cloud run
    app = admin.initializeApp();
  }
} else {
  app = admin.apps[0];
}

const dbId = process.env.FIREBASE_DATABASE_ID || process.env.FIRESTORE_DATABASE_ID || "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6";
const db = admin.firestore(app);
// Support multi-database if needed
const crmColl = db.collection('crm_contatos');

async function run() {
  console.log("Reading documents using firebase-admin...");
  const snapshot = await crmColl.get();
  console.log(`TOTAL DOCUMENTS IN CRM_CONTATOS: ${snapshot.size}`);
  
  const counts = {
    'Todos': 0, 'WhatsApp': 0, 'Voucher': 0, 'Ingressos': 0, 'PDV': 0
  };
  
  snapshot.docs.forEach(doc => {
    const data = doc.data();
    const canais = data.canais || [];
    canais.forEach(c => {
      if (c in counts) counts[c]++;
    });
    counts['Todos']++;
  });
  
  console.log("Counts per channel:", counts);
}

run().catch(console.error);
