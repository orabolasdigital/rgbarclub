import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';

async function check() {
  if (!getApps().length) {
    const credsPath = '/app/firebase-admin-creds.json';
    if (fs.existsSync(credsPath)) {
        initializeApp({ credential: cert(require(credsPath)) });
    } else {
        initializeApp({ projectId: "gen-lang-client-0089905952" });
    }
  }
  const db = getFirestore(undefined, "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6");
  
  const snap = await db.collection("comandas").get();
  console.log("Total comandas:", snap.size);
  let pagaCount = 0;
  let datesCount = 0;
  let hasDataPagamento = 0;
  snap.forEach(doc => {
    const data = doc.data();
    if (data.status === 'paga' || data.status === 'fechada') {
       pagaCount++;
       const dp = data.dataPagamento || data.dataFechamento || data.dataHora || data.createdAt || data.updatedAt;
       if (dp) datesCount++;
       if (data.dataPagamento) hasDataPagamento++;
       
       if (pagaCount <= 10) {
         console.log(doc.id, "dp:", dp, "dataPagamento:", data.dataPagamento, "dataHora:", data.dataHora, "createdAt:", data.createdAt);
       }
    }
  });
  console.log({ pagaCount, datesCount, hasDataPagamento });
}
check().catch(console.error);
