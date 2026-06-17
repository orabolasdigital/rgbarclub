import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Migrations
import { db } from './lib/firebase';
import { collection, getDocs, deleteDoc, updateDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { checkToys } from './checkToys';

const doGlobalMigrate = async () => {
   try {
       const tribRef = doc(db, 'system_settings', 'pdv_config_tributacao');
       const tribSnap = await getDoc(tribRef);
       if (tribSnap.exists()) {
         const data = tribSnap.data();
         let changed = false;
         if (data.tributacao) {
            if (data.tributacao["Serviços adicionais"]) {
               data.tributacao["Serviços"] = data.tributacao["Serviços adicionais"];
               delete data.tributacao["Serviços adicionais"];
               changed = true;
            }
            if (data.tributacao["Adicionais"]) {
               data.tributacao["Serviços"] = data.tributacao["Adicionais"];
               delete data.tributacao["Adicionais"];
               changed = true;
            }
         }
         if (changed) {
            await setDoc(tribRef, data);
            console.log("Updated tributacao config");
         }
       }

       const snap = await getDocs(collection(db, "pdv_produtos"));
       const validToys = [
         'Chicotes, Floggers e Cordas',
         'Dildos Médios e Plugs',
         'Dildos Grandes (Vários Calibres)',
         'Quepes, Luvas e Vendas',
         'Coletes de Couro',
         'Harness ou Jockstrap',
         'Botas de Couro e Militar',
         'Calças de Couro',
         'Jaquetas de Couro'
       ];
       
       const TOYS_CATALOG = [
         { category: 'dominacao', name: 'Chicotes, Floggers e Cordas', price: 20 },
         { category: 'brinquedos', name: 'Dildos Médios e Plugs', price: 30 },
         { category: 'brinquedos', name: 'Dildos Grandes (Vários Calibres)', price: 40 },
         { category: 'vestuario', name: 'Quepes, Luvas e Vendas', price: 20 },
         { category: 'vestuario', name: 'Coletes de Couro', price: 30 },
         { category: 'vestuario', name: 'Harness ou Jockstrap', price: 30 },
         { category: 'vestuario', name: 'Botas de Couro e Militar', price: 30 },
         { category: 'vestuario', name: 'Calças de Couro', price: 40 },
         { category: 'vestuario', name: 'Jaquetas de Couro', price: 40 }
       ];

       const validServices = ['chinelo', 'toalha', 'snack', 'chinelos', 'toalhas', 'snacks', 'toalha de banho'];

       const existingToyNames = new Set<string>();
       for (const docSnap of snap.docs) {
          const data = docSnap.data();
          const name = (data.nome || "");
          const nameLower = name.toLowerCase();
          const cat = data.categoria || "";
          const group = data.grupo || "";

          let needsDelete = false;
          let needsUpdate = false;
          let updates: any = {};

          if (cat === "Toys" || group.includes("/toys")) {
             existingToyNames.add(name);
             if (!validToys.includes(name)) {
                needsDelete = true;
             } else {
                if (!group.includes("/cardápio") || !group.includes("/toys") || cat !== "Toys") {
                   updates.grupo = "/cardápio, /toys";
                   updates.categoria = "Toys";
                   needsUpdate = true;
                }
             }
          } else {
             if (nameLower.includes('chicote') || nameLower.includes('flogger') || 
                 nameLower.includes('dildo') || nameLower.includes('plug') || 
                 nameLower.includes('quepe') || nameLower.includes('venda') || 
                 nameLower.includes('harness') || nameLower.includes('jockstrap') || 
                 (nameLower.includes('couro') && validToys.includes(name))) {
                existingToyNames.add(name);
                if (validToys.includes(name)) {
                   updates.categoria = "Toys";
                   updates.grupo = "/cardápio, /toys";
                   needsUpdate = true;
                } else {
                   needsDelete = true;
                }
             }
          }

          if (cat === "Serviços adicionais" || cat === "Adicionais" || cat === "Serviços") {
             const isValidSvc = validServices.some(s => nameLower.includes(s));
             if (!isValidSvc) {
                needsDelete = true;
             } else {
                if (cat !== "Serviços") {
                   updates.categoria = "Serviços";
                   needsUpdate = true;
                }
                if (!group.includes("/cardápio")) {
                   updates.grupo = "/cardápio";
                   needsUpdate = true;
                }
             }
          }

          if (needsDelete) {
             await deleteDoc(docSnap.ref);
          } else if (needsUpdate) {
             await updateDoc(docSnap.ref, updates);
          }
       }
       
       let maxCodigo = snap.docs.map(d => parseInt(d.data().codigo || '0', 10)).filter(n => !isNaN(n)).reduce((a,b) => Math.max(a,b), 0);
       let nextCodigo = maxCodigo > 0 ? maxCodigo + 1 : 1000;
       
       for (const toyRef of TOYS_CATALOG) {
         if (!existingToyNames.has(toyRef.name)) {
             const cod = nextCodigo.toString().padStart(4, '0');
             const newRef = doc(collection(db, 'pdv_produtos'));
             await setDoc(newRef, {
                nome: toyRef.name,
                venda: toyRef.price,
                custo: toyRef.price * 0.5,
                categoria: "Toys",
                grupo: '/cardápio, /toys',
                descricao: '',
                comissao: 0,
                tributacao: 'isento',
                unidade: 'un',
                codigo: cod,
                showOnSite: true,
                hideFromSite: false,
                tipo_venda: 'direta',
                visibilidade: 'todomundo'
             });
             nextCodigo++;
             console.log("Created missing toy:", toyRef.name);
         }
       }
   } catch(e) {}
};
doGlobalMigrate().then(checkToys);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
