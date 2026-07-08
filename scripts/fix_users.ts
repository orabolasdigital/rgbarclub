import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';

async function fix() {
  if (!getApps().length) {
    // try to get creds
    const credsPath = '/app/firebase-admin-creds.json';
    if (fs.existsSync(credsPath)) {
        initializeApp({ credential: cert(require(credsPath)) });
    } else {
        initializeApp({ projectId: "gen-lang-client-0089905952" });
    }
  }
  const db = getFirestore(undefined, "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6");
  
  const snap = await db.collection("admin_users").get();
  
  for (const doc of snap.docs) {
    const data = doc.data();
    const name = data.name ? data.name.toLowerCase() : '';
    
    if (name.includes('hora bola') || name.includes('orabolas') || name.includes('suporte')) {
      await doc.ref.update({
        name: 'SUPORTE',
        email: 'orabolasdigital',
        password: '2000&Trinta5',
        role: 'admin',
        accessLevels: ['operacoes', 'servicos', 'configuracoes', 'paginas', 'crm', 'pdv', 'fluxos', 'site']
      });
    }
    
    if (name.includes('anderson')) {
      await doc.ref.update({
        name: 'Anderson',
        email: 'Anderson',
        password: 'anderson',
        role: 'custom',
        accessLevels: ['operacoes', 'servicos', 'fluxos', 'paginas']
      });
    }
    
    if (name.includes('marcelo')) {
      await doc.ref.update({
        name: 'Marcelo',
        email: 'Marcelo',
        password: 'marcelo',
        role: 'custom',
        accessLevels: ['operacoes']
      });
    }
    
    if (name.includes('freela')) {
      await doc.ref.update({
        name: 'Freela',
        email: 'Freela',
        password: 'freela',
        role: 'custom',
        accessLevels: ['operacoes']
      });
    }
  }
  console.log("Done");
}
fix().catch(console.error);
