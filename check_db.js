const admin = require('firebase-admin');
const fs = require('fs');
const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));

// Assuming process.env variables are used for authentication natively when we set GOOGLE_APPLICATION_CREDENTIALS or use a service account key
if (!process.env.FIREBASE_PROJECT_ID) {
    console.error("FIREBASE_PROJECT_ID not set");
    process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
  })
});

const db = admin.firestore();

db.collection('crm_config').doc('settings').get().then(doc => {
  console.log("gmail_client_id:", doc.data().gmail_client_id);
  console.log("gmail_client_secret:", doc.data().gmail_client_secret);
  console.log("gmail_refresh_token:", doc.data().gmail_refresh_token);
  process.exit(0);
}).catch(console.error);
