import { getFirestore, collection, doc, setDoc, getDocs } from 'firebase/firestore';
import { initializeApp } from 'firebase/app';
import fs from 'fs';

const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
const db = getFirestore(app);

async function seed() {
    const users = [
      { id: "suporte", name: "SUPORTE", email: "orabolasdigital", password: "2000&Trinta5", role: "admin", accessLevels: ['operacoes', 'servicos', 'configuracoes', 'paginas', 'crm', 'pdv', 'fluxos', 'site'] },
      { id: "anderson", name: "Anderson", email: "Anderson", password: "anderson", role: "custom", accessLevels: ['operacoes', 'servicos', 'fluxos', 'paginas'] },
      { id: "marcelo", name: "Marcelo", email: "Marcelo", password: "marcelo", role: "custom", accessLevels: ['operacoes'] },
      { id: "freela", name: "Freela", email: "Freela", password: "freela", role: "custom", accessLevels: ['operacoes'] }
    ];
    
    for (const u of users) {
        await setDoc(doc(db, "admin_users", u.id), u);
        console.log("Seeded:", u.name);
    }
}

seed().then(() => {
    console.log("Done");
    process.exit(0);
}).catch(console.error);
