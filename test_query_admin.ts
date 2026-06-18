import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as fs from 'fs';

async function diagnose() {
  console.log("=== INICIANDO DIAGNÓSTICO DO DB VIA ADMIN SDK (MODULAR) ===");

  // Carrega configuração oficial para validar IDs
  const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
  const dbId = config.firestoreDatabaseId || "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6";
  const projId = config.projectId || "gen-lang-client-0089905952";

  console.log("Configurações oficiais:", { projId, dbId });

  // Inicializa admin app
  if (getApps().length === 0) {
    initializeApp({
      projectId: projId
    });
  }

  // Tenta conectar ao Firestore especificando o databaseId
  process.env.FIRESTORE_DATABASE_ID = dbId;
  const db = getFirestore();
  
  const crmColl = db.collection('crm_contatos');

  // Obter total geral
  const snapshot = await crmColl.get();
  console.log(`\nContagem Total via Admin SDK: ${snapshot.size}`);

  const channelCounts: Record<string, number> = {};
  const tagCounts: Record<string, number> = {};
  const sourceFileCounts: Record<string, number> = {};
  let withSourceFile = 0;
  let withHistory = 0;
  let withVoucherCode = 0;
  let withEventInfo = 0;
  let withDocumento = 0;

  snapshot.docs.forEach((d, index) => {
    const data = d.data();
    
    // Contar canais
    const canais = data.canais || [];
    canais.forEach((c: string) => {
      channelCounts[c] = (channelCounts[c] || 0) + 1;
    });

    // Contar tags
    const tags = data.tags || [];
    tags.forEach((t: string) => {
      tagCounts[t] = (tagCounts[t] || 0) + 1;
    });

    // Verificar sourceFile
    if (data.sourceFile) {
      withSourceFile++;
      const sf = String(data.sourceFile);
      sourceFileCounts[sf] = (sourceFileCounts[sf] || 0) + 1;
    }

    if (data.historico && data.historico.length > 0) {
      withHistory++;
    }

    if (data.codigoVoucher) {
      withVoucherCode++;
    }

    if (data.eventoNome) {
      withEventInfo++;
    }

    if (data.documento || data.cpf) {
      withDocumento++;
    }

    // Print primeiramente os primeiros 5 registros em detalhe
    if (index < 5) {
      console.log(`\n--- Registro de Exemplo #${index + 1} ---`);
      console.log(`ID: ${d.id}`);
      console.log(`Nome: ${data.nome} ${data.sobrenome}`);
      console.log(`WhatsApp: ${data.whatsapp}`);
      console.log(`Email: ${data.email}`);
      console.log(`Documento: ${data.documento || data.cpf || 'nenhum'}`);
      console.log(`Canais:`, data.canais);
      console.log(`Tags:`, data.tags);
      console.log(`SourceFile:`, data.sourceFile);
      console.log(`Voucher: ${data.codigoVoucher} / Status: ${data.voucherStatus}`);
      console.log(`EventoNome: ${data.eventoNome}`);
      console.log(`Historico (len: ${data.historico ? data.historico.length : 0}):`, (data.historico || []).slice(0, 2));
    }
  });

  console.log("\n=== CONTAGEM POR CANAL ===");
  console.log(JSON.stringify(channelCounts, null, 2));

  console.log("\n=== CONTAGEM POR TAGS PRINCIPAIS (Top 15) ===");
  const sortedTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15);
  console.log(JSON.stringify(sortedTags, null, 2));

  console.log("\n=== PRESENÇA DE METADADOS ===");
  console.log(`Com sourceFile: ${withSourceFile}`);
  console.log(`Com historico: ${withHistory}`);
  console.log(`Com código de voucher: ${withVoucherCode}`);
  console.log(`Com nome de evento: ${withEventInfo}`);
  console.log(`Com documento (CPF): ${withDocumento}`);

  console.log("\n=== CONTAGEM POR SOURCE FILE ===");
  console.log(JSON.stringify(sourceFileCounts, null, 2));
}

diagnose().catch(console.error);
