const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const appConfig = require('./firebase-applet-config.json');

const app = initializeApp({
  projectId: appConfig.projectId,
  databaseId: appConfig.firestoreDatabaseId
});
const db = getFirestore(app);

async function run() {
  try {
    const crms = await db.collection('crm_contatos').get();
    console.log("Firestore crm_contatos =", crms.size);
    const leads = await db.collection('leads').get();
    console.log("Firestore leads =", leads.size);
  } catch(e) {
    console.error(e);
  }
}
run();
