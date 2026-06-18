import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

async function diagnose() {
  console.log("=== DIAGNÓSTICO DO DB VIA ADMIN SDK COM CREDENCIAIS DEFAULT ===");

  if (getApps().length === 0) {
    initializeApp();
  }

  const dbId = "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6";
  const db = getFirestore(dbId);
  const crmColl = db.collection('crm_contatos');

  const snapshot = await crmColl.limit(5).get();
  console.log(`Conexão bem sucedida! Lidos ${snapshot.size} contatos.`);
  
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

  // Obter contagem total
  const totalSnap = await crmColl.count().get();
  console.log(`\nTotal Geral de Contatos: ${totalSnap.data().count}`);
}

diagnose().catch(console.error);
