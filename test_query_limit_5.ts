import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, limit } from 'firebase/firestore';
import * as fs from 'fs';

async function diagnose() {
  console.log("=== DIAGNÓSTICO DO DB COM LIMIT 5 ===");
  
  const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
  console.log("Configuração carregada:", {
    projectId: config.projectId,
    databaseId: config.firestoreDatabaseId
  });

  const app = initializeApp(config);
  const db = getFirestore(app, config.firestoreDatabaseId);
  const crmColl = collection(db, 'crm_contatos');

  console.log("Buscando amostra de 4 contatos (limite sustentado pelas regras)...");
  const qSample = query(crmColl, limit(4));
  const snapshot = await getDocs(qSample);
  
  console.log(`Contatos retornados: ${snapshot.size}`);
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
