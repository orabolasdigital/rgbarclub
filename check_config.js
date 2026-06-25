const admin = require('firebase-admin');

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') : undefined;

admin.initializeApp({
  credential: admin.credential.cert({
    projectId,
    clientEmail,
    privateKey
  })
});

const db = admin.firestore();

db.collection("crm_config").doc("settings").get()
  .then(doc => {
    if (doc.exists) {
      console.log("gmail_authenticated_email:", doc.data().gmail_authenticated_email);
      console.log("emailSenderAddress:", doc.data().emailSenderAddress);
    }
    process.exit(0);
  });
