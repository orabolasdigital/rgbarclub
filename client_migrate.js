import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, writeBatch } from 'firebase/firestore';
import * as fs from 'fs';

async function executeMigration() {
  console.log("=== INICIANDO REAL MIGRAÇÃO CRM (ES MODULE FAST COM AUTO-SEEDED) ===");
  
  // 1. Carregar configuração
  const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
  console.log("Configuração carregada para banco:", config.firestoreDatabaseId);

  const app = initializeApp(config);
  const db = getFirestore(app, config.firestoreDatabaseId);
  const crmColl = collection(db, 'crm_contatos');

  // 2. Buscar contatos e auto-seeder se estiver vazio
  console.log("Lendo todos os contatos do firestore...");
  let snapshot = await getDocs(crmColl);
  console.log(`Documentos iniciais encontrados no Firestore: ${snapshot.size}`);

  if (snapshot.size === 0) {
    console.log("Firestore 'crm_contatos' está vazio! Semeando a partir de backup_crm_contatos.json primeiro...");
    const rawBackup = JSON.parse(fs.readFileSync('./backup_crm_contatos.json', 'utf8'));
    console.log(`Carregados ${rawBackup.length} registros do backup de contatos.`);

    // Escrever em lote de no máximo 400 registros por transação
    let seedBatch = writeBatch(db);
    let count = 0;
    for (const item of rawBackup) {
      const ref = doc(db, 'crm_contatos', item.id);
      seedBatch.set(ref, item);
      count++;
      if (count % 400 === 0) {
        await seedBatch.commit();
        console.log(`Semeados ${count} registros...`);
        seedBatch = writeBatch(db);
      }
    }
    if (count % 400 !== 0) {
      await seedBatch.commit();
    }
    console.log(`Auto-seeding finalizado com sucesso! Total semeados: ${count}`);
    
    // Recarregar os contatos após semeadura
    snapshot = await getDocs(crmColl);
    console.log(`Documentos totais recarregados do Firestore: ${snapshot.size}`);
  }

  const list = [];
  snapshot.forEach(d => {
    list.push({ id: d.id, ...d.data() });
  });

  const normalizeString = (str) => {
    if (!str) return '';
    return String(str).toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\W/g, "");
  };

  const sanitizePhone = (str) => {
    if (!str) return '';
    return String(str).replace(/\D/g, '');
  };

  // Funções de formatação estritas
  const cleanSuffixesAndStandardizeName = (rawName) => {
    if (!rawName) return { nome: 'Contato', sobrenome: 'Sem Nome' };
    
    let text = String(rawName).trim().replace(/\s+/g, ' ');
    
    // Remoção de sufixos de planilha (ex: FRQ, BKP)
    const suffixes = ['FRQ', 'BKP', 'SEC', 'NOV', 'DKP', 'VIP', 'CLI'];
    for (const suff of suffixes) {
      const regex = new RegExp(`\\b${suff}\\b$`, 'gi');
      text = text.replace(regex, '').trim();
    }
    
    // Conectores de nomes
    const connectors = new Set(['de', 'da', 'do', 'das', 'dos', 'des']);
    
    const words = text.split(' ');
    const filteredWords = words
      .map(w => w.toLowerCase())
      .filter(w => !connectors.has(w))
      .map(w => {
        if (w.length === 0) return '';
        return w.charAt(0).toUpperCase() + w.slice(1);
      })
      .filter(Boolean);
      
    if (filteredWords.length === 0) {
      return { nome: 'Contato', sobrenome: 'Sem Nome' };
    }
    
    const nome = filteredWords[0] || '';
    const sobrenome = filteredWords.slice(1).join(' ') || '';
    
    return { nome, sobrenome };
  };

  const standardWpp = (phone) => {
    if (!phone) return '';
    let cleaned = String(phone).replace(/\D/g, '');
    if (!cleaned) return '';
    if (cleaned.length === 10 || cleaned.length === 11) {
      if (!cleaned.startsWith('55')) {
        cleaned = '55' + cleaned;
      }
    }
    return cleaned;
  };

  const standardEmail = (email) => {
    if (!email) return '';
    return String(email).trim().toLowerCase();
  };

  const isBasicEmailValid = (email) => {
    if (!email) return false;
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  // 3. Mesclar contatos duplicados em memória primeiro
  console.log("Analisando duplicados para mesclagem...");
  const uniques = [];
  const deleteListIds = [];

  for (const c of list) {
    const currentWpp = sanitizePhone(c.whatsapp);
    const currentDoc = sanitizePhone(c.documento || c.cpf || '');
    const currentEmail = String(c.email || '').toLowerCase().trim();
    const currentNome = normalizeString(c.nome);

    let matchedUnique = null;
    for (const u of uniques) {
      const uWpp = sanitizePhone(u.whatsapp);
      const uDoc = sanitizePhone(u.documento || u.cpf || '');
      const uEmail = String(u.email || '').toLowerCase().trim();
      const uNome = normalizeString(u.nome);

      if (currentWpp && uWpp && currentWpp === uWpp) { matchedUnique = u; break; }
      if (currentDoc && uDoc && currentDoc === uDoc) { matchedUnique = u; break; }
      if (currentEmail && uEmail && currentEmail === uEmail) { matchedUnique = u; break; }
      if (currentNome && currentWpp && uNome === currentNome && uWpp === currentWpp) { matchedUnique = u; break; }
    }

    if (matchedUnique) {
      deleteListIds.push(c.id);

      matchedUnique.tags = Array.from(new Set([...(matchedUnique.tags || []), ...(c.tags || [])]));
      matchedUnique.canais = Array.from(new Set([...(matchedUnique.canais || []), ...(c.canais || [])]));
      matchedUnique.valorTotalGasto = (Number(matchedUnique.valorTotalGasto) || 0) + (Number(c.valorTotalGasto) || 0);

      if (!matchedUnique.nome && c.nome) matchedUnique.nome = c.nome;
      if (!matchedUnique.sobrenome && c.sobrenome) matchedUnique.sobrenome = c.sobrenome;
      if (!matchedUnique.whatsapp && c.whatsapp) matchedUnique.whatsapp = c.whatsapp;
      if (!matchedUnique.email && c.email) matchedUnique.email = c.email;
      if (!matchedUnique.documento && (c.documento || c.cpf)) matchedUnique.documento = c.documento || c.cpf;
      if (!matchedUnique.assuntoWhatsApp && c.assuntoWhatsApp) matchedUnique.assuntoWhatsApp = c.assuntoWhatsApp;
      if (!matchedUnique.codigoVoucher && c.codigoVoucher) matchedUnique.codigoVoucher = c.codigoVoucher;
      if (!matchedUnique.validadeVoucher && c.validadeVoucher) matchedUnique.validadeVoucher = c.validadeVoucher;
      if (!matchedUnique.eventoNome && c.eventoNome) matchedUnique.eventoNome = c.eventoNome;
      if (!matchedUnique.eventoData && c.eventoData) matchedUnique.eventoData = c.eventoData;

      const combinedHistory = [...(matchedUnique.historico || []), ...(c.historico || [])];
      const seenHist = new Set();
      matchedUnique.historico = combinedHistory.filter(h => {
        if (!h) return false;
        const key = `${h.date}_${h.description}`;
        if (seenHist.has(key)) return false;
        seenHist.add(key);
        return true;
      });
    } else {
      uniques.push({ ...c });
    }
  }

  // 4. Padronizar a base de contatos únicos
  console.log("Padronizando campos...");
  const updateRecords = [];

  for (const c of uniques) {
    let changed = false;

    // Valores originais
    const origNome = c.nome || '';
    const origSobrenome = c.sobrenome || '';
    const origWhatsapp = c.whatsapp || '';
    const origEmail = c.email || '';
    const origDocumento = c.documento || c.cpf || '';
    const origCreatedAt = c.createdAt || null;

    // Padronização e divisão de nomes com limpeza de conectores de e sfxs
    const rawFullName = `${c.nome || ''} ${c.sobrenome || ''}`.trim() || 'Contato Sem Nome';
    const { nome, sobrenome } = cleanSuffixesAndStandardizeName(rawFullName);
    const whatsapp = standardWpp(c.whatsapp);
    const email = standardEmail(c.email);
    const documento = String(c.documento || c.cpf || '').trim().replace(/\D/g, '');

    // Data de criação resiliente
    let resolvedCreatedAt = c.createdAt || null;
    if (!resolvedCreatedAt) {
      if (Array.isArray(c.historico) && c.historico.length > 0) {
        let earliestStr = '';
        for (const h of c.historico) {
          if (h?.date) {
            if (!earliestStr || h.date < earliestStr) earliestStr = h.date;
          }
        }
        if (earliestStr) {
          resolvedCreatedAt = earliestStr;
        }
      }
      if (!resolvedCreatedAt) {
        resolvedCreatedAt = c.importDate || new Date().toISOString();
      }
    }

    if (
      origNome !== nome ||
      origSobrenome !== sobrenome ||
      origWhatsapp !== whatsapp ||
      origEmail !== email ||
      origDocumento !== documento ||
      origCreatedAt !== resolvedCreatedAt
    ) {
      c.nome = nome;
      c.sobrenome = sobrenome;
      c.whatsapp = whatsapp;
      c.email = email;
      c.documento = documento;
      c.createdAt = resolvedCreatedAt;
      changed = true;
    }

    const origTags = [...(c.tags || [])];
    const origCanais = [...(c.canais || [])];

    if (!Array.isArray(c.tags)) c.tags = [];
    if (!Array.isArray(c.canais)) c.canais = [];
    if (!Array.isArray(c.historico)) c.historico = [];

    let currentStatus = c.status || 'Ativo';
    const uppercaseTags = c.tags.map((t) => String(t).toUpperCase().trim());
    if (uppercaseTags.includes('ATIVO')) currentStatus = 'Ativo';
    if (uppercaseTags.includes('INATIVO')) currentStatus = 'Inativo';
    if (uppercaseTags.includes('BLOCK')) currentStatus = 'Block';

    const finalCanais = [];
    const finalTags = [];

    const sfLower = String(c.sourceFile || '').toLowerCase();
    const assuntoLower = String(c.assuntoWhatsApp || '').toLowerCase();

    const isBkpSistema = assuntoLower.includes('bkp sistema') || assuntoLower.includes('bkpsistema') || sfLower.includes('bkp') || uppercaseTags.includes('BACKUP') || uppercaseTags.includes('BKP');
    const isBalcaoCadastro = assuntoLower.includes('balcao') || assuntoLower.includes('balcão') || sfLower.includes('pdv') || uppercaseTags.includes('BALCÃO') || uppercaseTags.includes('BALCAO') || uppercaseTags.includes('PDV');
    const isSiteVoucher = assuntoLower.includes('site voucher') || assuntoLower.includes('site_voucher') || sfLower.includes('voucher') || sfLower.includes('contacts_new') || sfLower.includes('contacts_tsv') || uppercaseTags.includes('VOUCHER') || uppercaseTags.includes('NEW') || !!c.codigoVoucher;
    const isSiteIngresso = assuntoLower.includes('site ingresso') || assuntoLower.includes('site_ingresso') || sfLower.includes('ingresso') || uppercaseTags.includes('SITE') || uppercaseTags.includes('INGRESSOS') || uppercaseTags.includes('INGRESSO') || !!c.eventoNome;
    const isLocacao = assuntoLower.includes('locac') || assuntoLower.includes('locaç') || assuntoLower.includes('gravac') || assuntoLower.includes('gravaç') || sfLower.includes('locac') || sfLower.includes('locaç') || uppercaseTags.includes('LOC') || uppercaseTags.includes('LOCAÇÃO');

    if (isBkpSistema || isBalcaoCadastro) {
      if (!finalCanais.includes('BALCÃO PDV')) finalCanais.push('BALCÃO PDV');
      if (!finalTags.includes('PDV')) finalTags.push('PDV');
    }
    if (isSiteVoucher) {
      if (!finalCanais.includes('VOUCHERS')) finalCanais.push('VOUCHERS');
      if (!finalTags.includes('NEW')) finalTags.push('NEW');
    }
    if (isSiteIngresso) {
      if (!finalCanais.includes('INGRESSOS')) finalCanais.push('INGRESSOS');
      if (!finalTags.includes('SITE')) finalTags.push('SITE');
    }
    if (isLocacao) {
      if (!finalCanais.includes('LOCAÇÃO')) finalCanais.push('LOCAÇÃO');
      if (!finalTags.includes('LOC')) finalTags.push('LOC');
    }

    const hasTransactional = finalCanais.some(ch => ['BALCÃO PDV', 'VOUCHERS', 'INGRESSOS', 'LOCAÇÃO'].includes(ch));
    if (assuntoLower === 'whatsapp' || sfLower.includes('whatsapp') || (!hasTransactional && !!whatsapp)) {
      if (!finalCanais.includes('WHATSAPP')) finalCanais.push('WHATSAPP');
      if (!finalTags.includes('ZAP')) finalTags.push('ZAP');
    }

    uppercaseTags.forEach(t => {
      const excluded = ['CLIENTE', 'VIP', 'NOVA', 'VOUCHER CLIENTE NOVO', 'MEMBRO SITE', 'CLIENTE NOVO', 'BACKUP', 'BKP', 'ATIVO', 'INATIVO', 'BLOCK', 'PASSAPORTE', 'BALCÃO', 'BALCAO', 'NOVO', 'DASHBOARD'];
      if (!excluded.includes(t) && !finalTags.includes(t)) {
        finalTags.push(t);
      }
    });

    if (finalCanais.length === 0) finalCanais.push('TODOS');
    c.tags = finalTags;
    c.status = currentStatus;
    c.canais = finalCanais;

    const tagsChanged = JSON.stringify(origTags.sort()) !== JSON.stringify(c.tags.sort());
    const canaisChanged = JSON.stringify(origCanais.sort()) !== JSON.stringify(c.canais.sort());
    if (tagsChanged || canaisChanged) {
      changed = true;
    }

    if (changed) {
      updateRecords.push(c);
    }
  }

  // 5. Aplicar gravação no banco de dados via batches
  console.log(`Aplicando gravação: ${updateRecords.length} atualizações, ${deleteListIds.length} exclusões de duplicados...`);

  let batch = writeBatch(db);
  let batchCount = 0;

  for (const item of updateRecords) {
    const ref = doc(db, 'crm_contatos', item.id);
    const cleaned = {};
    for (const [key, val] of Object.entries(item)) {
      if (val !== undefined && val !== null) cleaned[key] = val;
    }
    batch.update(ref, cleaned);
    batchCount++;
    if (batchCount >= 400) {
      await batch.commit();
      console.log(`Comitados ${batchCount} atualizações...`);
      batch = writeBatch(db);
      batchCount = 0;
    }
  }

  for (const delId of deleteListIds) {
    const ref = doc(db, 'crm_contatos', delId);
    batch.delete(ref);
    batchCount++;
    if (batchCount >= 400) {
      await batch.commit();
      console.log(`Comitados ${batchCount} exclusões...`);
      batch = writeBatch(db);
      batchCount = 0;
    }
  }

  if (batchCount > 0) {
    await batch.commit();
    console.log(`Finalizados últimos ${batchCount} registros do lote.`);
  }

  // 6. Monitorar e calcular divergências finais
  let remainingDivergences = 0;
  for (const c of uniques) {
    const name = (c.nome || '').trim();
    const surname = (c.sobrenome || '').trim();
    const totalWords = `${name} ${surname}`.trim().split(/\s+/).filter(Boolean).length;
    if (!name || name === 'Contato' || !surname || surname === 'Sem Nome' || totalWords < 2) {
      remainingDivergences++;
    } else if (c.email && !isBasicEmailValid(c.email)) {
      remainingDivergences++;
    } else if (!c.createdAt) {
      remainingDivergences++;
    }
  }

  console.log("\n=== CONSOLIDAÇÃO CONCLUÍDA COM TOTAL SUCESSO COERENTE ===");
  console.log(`1. Quantidade de registros lidos: ${list.length}`);
  console.log(`2. Quantidade de registros mesclados: ${deleteListIds.length}`);
  console.log(`3. Quantidade de registros atualizados/alterados: ${updateRecords.length}`);
  console.log(`4. Quantidade de contatos únicos remanescentes: ${uniques.length}`);
  console.log(`5. Quantidade de divergências restantes: ${remainingDivergences}`);
}

executeMigration().catch(console.error);
