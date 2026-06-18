import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, limit, getCountFromServer } from 'firebase/firestore';
import * as fs from 'fs';

async function diagnose() {
  console.log("=== INICIANDO DIAGNÓSTICO DO DB (RÁPIDO) ===");
  
  // Carrega configuração oficial
  const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
  console.log("Configuração carregada:", {
    projectId: config.projectId,
    databaseId: config.firestoreDatabaseId
  });

  const app = initializeApp(config);
  const db = getFirestore(app, config.firestoreDatabaseId);
  const crmColl = collection(db, 'crm_contatos');

  // Obter total geral usando getCountFromServer (muito rápido)
  const totalCountSnap = await getCountFromServer(crmColl);
  console.log(`\nContagem Total via Servidor: ${totalCountSnap.data().count}`);

  // Fetch de apenas 15 registros para inspecionar campos de origem e histórico
  console.log("\nBuscando amostra de contatos...");
  const qSample = query(crmColl, limit(15));
  const snapshot = await getDocs(qSample);
  
  snapshot.docs.forEach((d, index) => {
    const data = d.data();
    console.log(`\n--- Amostra #${index + 1} (ID: ${d.id}) ---`);
    console.log(`Nome: ${data.nome} ${data.sobrenome}`);
    console.log(`WhatsApp: ${data.whatsapp}`);
    console.log(`Email: ${data.email}`);
    console.log(`Canais:`, data.canais);
    console.log(`Tags:`, data.tags);
    console.log(`SourceFile:`, data.sourceFile);
    console.log(`Voucher: ${data.codigoVoucher} / Validade: ${data.validadeVoucher}`);
    console.log(`EventoNome: ${data.eventoNome} / EventoData: ${data.eventoData}`);
    console.log(`Historico (Tamanho: ${data.historico ? data.historico.length : 0}):`, (data.historico || []).slice(0, 3));
  });
}

diagnose().catch(console.error);
