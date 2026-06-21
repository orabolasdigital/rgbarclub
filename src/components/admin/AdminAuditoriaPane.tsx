import React, { useState, useRef, useMemo } from 'react';
import { db } from '../../lib/firebase';
import { collection, getDocs, doc, writeBatch, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { 
  CRMContact, 
  standardizeNameAndSurname, 
  standardizeWhatsApp, 
  standardizeEmail 
} from '../../utils/crm';

interface AdminAuditoriaPaneProps {
  contacts: CRMContact[];
  refreshContacts: () => Promise<void>;
}

type FileType = 'whatsapp' | 'voucher' | 'ingressos' | 'pdv';

interface FileData {
  type: FileType;
  filename: string;
  rawText: string;
  headers: string[];
  rows: string[][];
  mapping: Record<string, number>;
  stats?: {
    totalRawLines: number;
    validLines: number;
    emptyLines: number;
    columnsCount: number;
    delimiter: string;
    status: 'Pendente' | 'Carregado' | 'Divergente' | 'Erro';
  };
}

export function AdminAuditoriaPane({ contacts, refreshContacts }: AdminAuditoriaPaneProps) {
  const [step, setStep] = useState<number>(1);
  const [files, setFiles] = useState<Record<FileType, FileData | null>>({
    whatsapp: null,
    voucher: null,
    ingressos: null,
    pdv: null
  });

  const [sanitizedData, setSanitizedData] = useState<any[]>([]);
  const [mergedData, setMergedData] = useState<any[]>([]);
  const [savingProgress, setSavingProgress] = useState(0);
  const [saveStatus, setSaveStatus] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [reportMetrics, setReportMetrics] = useState<any>({});

  // ====== LÓGICA: LIMPAR BASE ======
  const [confirmClear, setConfirmClear] = useState('');
  const [isClearing, setIsClearing] = useState(false);
  const [clearReport, setClearReport] = useState<string>('');

  const handleClearBase = async () => {
    if (confirmClear !== 'CONFIRMAR LIMPEZA CRM') {
      alert('Texto de confirmação incorreto.');
      return;
    }
    
    const confirm2 = window.confirm("ATENÇÃO: Essa ação vai APAGAR TODOS os contatos da coleção crm_contatos, leads, e outras coleções de importação. Eventos, orders, pdv, etc estão seguros. Confirma?");
    if (!confirm2) return;

    setIsClearing(true);
    let report = [];
    try {
      const collectionsToClear = ['crm_contatos', 'leads', 'crm_imports', 'crm_temp', 'crm_auditoria', 'crm_staging'];
      
      for (const colName of collectionsToClear) {
        const snap = await getDocs(collection(db, colName));
        if (snap.size > 0) {
          let batch = writeBatch(db);
          let count = 0;
          let batchesCommitted = 0;

          for (const d of snap.docs) {
            batch.delete(doc(db, colName, d.id));
            count++;
            if (count >= 400) {
              await batch.commit();
              batch = writeBatch(db);
              count = 0;
              batchesCommitted++;
            }
          }
          if (count > 0) {
            await batch.commit();
          }
          report.push(`${colName}: ${snap.size} docs removidos.`);
        } else {
          report.push(`${colName}: Vazia.`);
        }
      }
      
      const finalReport = "Base CRM limpa. Coleções preservadas: orders, compras, vouchers, pdv, eventos, events, admin_users, produtos.\n\n" + report.join('\n');
      setClearReport(finalReport);
      alert('Base CRM limpa. Nenhum contato será usado até uma nova importação.');
      setConfirmClear('');
      await refreshContacts();
    } catch (e: any) {
      console.error(e);
      alert("Erro ao limpar base: " + e.message);
    } finally {
      setIsClearing(false);
    }
  };

  // ====== PASSO 1: IMPORTAR ARQUIVO ======
  const handleFileUpload = (type: FileType, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      parseFile(type, file.name, text);
    };
    reader.readAsText(file);
  };

  const parseFile = (type: FileType, filename: string, text: string) => {
    const allLines = text.split('\n');
    const totalRawLines = allLines.length;

    const firstLine = allLines[0] || '';
    let delim = ',';
    if (firstLine.includes(';')) delim = ';';
    else if (firstLine.includes('\t')) delim = '\t';
    else if (firstLine.includes('|')) delim = '|';

    const nonEmptyLines = allLines.filter(l => l.trim().length > 0);
    const emptyLines = totalRawLines - nonEmptyLines.length;
    const parsedHeaders = nonEmptyLines[0] ? nonEmptyLines[0].split(delim).map(h => h.trim().replace(/^"|"$/g, '')) : [];
    
    const parsedRows = nonEmptyLines.slice(1).map(line => {
      return line.split(delim).map(cell => cell.trim().replace(/^"|"$/g, ''));
    });

    const validLines = parsedRows.length;
    const columnsCount = parsedHeaders.length;

    const expectedMap: Record<FileType, number> = {
      whatsapp: 1501,
      voucher: 453,
      ingressos: 824,
      pdv: 7242
    };

    const expected = expectedMap[type];
    const diff = Math.abs(validLines - expected);
    const isDivergent = diff > expected * 0.2;
    let status: 'Carregado' | 'Divergente' = isDivergent ? 'Divergente' : 'Carregado';

    const newMapping: Record<string, number> = {};
    const fields = ['Cadastro', 'Nome', 'Sobrenome', 'WhatsApp', 'Email', 'Assunto', 'Classificacao', 'CPF', 'Voucher', 'Validade', 'Evento', 'Valor', 'Data da ultima visita', 'telefone', 'nomeCompleto', 'documento', 'observacoes', 'data_cadastro'];
    
    fields.forEach(f => {
      const idx = parsedHeaders.findIndex(h => h.toLowerCase() === f.toLowerCase() || h.toLowerCase().includes(f.toLowerCase()));
      if (idx !== -1) newMapping[f] = idx;
    });

    setFiles(prev => ({
      ...prev,
      [type]: {
        type,
        filename,
        rawText: text,
        headers: parsedHeaders,
        rows: parsedRows,
        mapping: newMapping,
        stats: {
          totalRawLines,
          validLines,
          emptyLines,
          columnsCount,
          delimiter: delim,
          status
        }
      } as FileData
    }));
  };

  const removeFile = (type: FileType) => {
    setFiles(prev => ({ ...prev, [type]: null }));
  };

  // ====== PASSO 3: HIGIENIZAR ======
  const validateCpf = (cpf: string) => {
    const clean = cpf.replace(/\D/g, '');
    return clean.length === 11;
  };

  const handleSanitize = () => {
    const allSanitized: any[] = [];
    const metrics: any = {
       lidasWhatsApp: 0,
       lidasVoucher: 0,
       lidasIngressos: 0,
       lidasPDV: 0,
       emailsInvalidos: 0,
       cpfsInvalidos: 0,
       whatsappsInvalidos: 0
    };

    const processFile = (type: FileType) => {
      const fd = files[type];
      if (!fd) return;

      if (type === 'whatsapp') metrics.lidasWhatsApp = fd.rows.length;
      if (type === 'voucher') metrics.lidasVoucher = fd.rows.length;
      if (type === 'ingressos') metrics.lidasIngressos = fd.rows.length;
      if (type === 'pdv') metrics.lidasPDV = fd.rows.length;

      fd.rows.forEach(row => {
        const val = (fields: string[]) => {
          for (const f of fields) {
            const idx = fd.mapping[f] !== undefined ? fd.mapping[f] : fd.headers.findIndex(h => h.toLowerCase().includes(f.toLowerCase()));
            if (idx !== -1 && row[idx]) return row[idx].trim();
          }
          return '';
        };

        let rawName = val(['nome', 'nomecompleto']);
        let rawSurname = val(['sobrenome']);
        const originalFullName = `${rawName} ${rawSurname}`.trim();
        const { nome, sobrenome } = standardizeNameAndSurname(originalFullName);
        
        const rawWpp = val(['whatsapp', 'telefone']);
        const whatsapp = standardizeWhatsApp(rawWpp);
        const wppValido = !!whatsapp && whatsapp.length >= 12; // Basic check
        if (rawWpp && !wppValido) metrics.whatsappsInvalidos++;

        const rawEmail = val(['email']);
        const email = standardizeEmail(rawEmail);
        const emailValido = !!email && email.includes('@');
        if (rawEmail && !emailValido) metrics.emailsInvalidos++;

        const rawDoc = val(['cpf', 'documento']);
        const documento = rawDoc.replace(/\D/g, '');
        const cpfValido = validateCpf(documento);
        if (rawDoc && !cpfValido) metrics.cpfsInvalidos++;

        let rawDate = val(['cadastro', 'data_cadastro', 'datacadastro']);
        let createdAt = new Date().toISOString();
        let dataAusente = false;
        if (rawDate) {
           // Handle DD/MM/YYYY
           if (rawDate.includes('/')) {
              const parts = rawDate.split(' ')[0].split('/');
              if (parts.length === 3) {
                 rawDate = `${parts[2]}-${parts[1]}-${parts[0]}T12:00:00Z`;
              }
           }
           const d = new Date(rawDate);
           if (!isNaN(d.getTime())) {
             createdAt = d.toISOString();
           } else {
             dataAusente = true;
           }
        } else {
          dataAusente = true;
        }

        const tagsRaw = val(['classificacao', 'tags', 'observacoes']);
        const tags = tagsRaw.split(/[,;\/]/).map(t => t.trim().toUpperCase()).filter(Boolean);

        const baseContact: any = {
           nome: nome,
           sobrenome: sobrenome,
           whatsapp,
           email,
           documento,
           whatsappValido: wppValido,
           emailValido: emailValido,
           cpfValido: cpfValido,
           dataCadastroAusente: dataAusente,
           createdAt,
           sourceType: type,
           tags: tags,
           totalGasto: 0,
           historico: []
        };

        if (type === 'whatsapp') {
           baseContact.canais = ['WhatsApp'];
           baseContact.tags.push('ZAP');
           baseContact.assunto = val(['assunto']);
        } else if (type === 'voucher') {
           baseContact.canais = ['Voucher'];
           baseContact.tags.push('NEW');
           baseContact.voucher = val(['voucher']) || '';
           baseContact.validadeVoucher = val(['validade']) || '';
           baseContact.status = baseContact.voucher ? 'Ativo' : 'Ativo';
        } else if (type === 'ingressos') {
           baseContact.canais = ['Ingressos'];
           const eventoName = val(['evento']);
           const evtVal = parseFloat(val(['valor']).replace(',', '.')) || 0;
           baseContact.totalGasto = evtVal;
           if (eventoName) {
             baseContact.historico.push({
                tipo: 'Evento',
                evento: eventoName,
                valor: evtVal,
                data: val(['data da ultima visita']) || createdAt
             });
             const upperEvt = eventoName.toUpperCase();
             if (upperEvt.includes('HOT MEN') || upperEvt.includes('STANK') || upperEvt.includes('NOVATOS') || upperEvt.includes('RED')) baseContact.tags.push('FRQ');
             if (upperEvt.includes('FISTER') || upperEvt.includes('FISTING')) baseContact.tags.push('FIST');
             if (upperEvt.includes('BLIND') || upperEvt.includes('HARD PLAY')) baseContact.tags.push('BDSM');
             if (upperEvt.includes('LEATHER') || upperEvt.includes('HUNTER')) baseContact.tags.push('LEATHER');
             if (upperEvt.includes('TRUCK BEER')) baseContact.tags.push('BEAR');
             if (upperEvt.includes('PISS')) baseContact.tags.push('PISS');
             if (upperEvt.includes('PIG')) baseContact.tags.push('PIG');
             if (upperEvt.includes('SCAT')) baseContact.tags.push('SCAT');
           }
        } else if (type === 'pdv') {
           baseContact.canais = ['PDV'];
           const upperObs = tagsRaw.toUpperCase();
           if (upperObs.includes('BALCÃO CADASTRO')) baseContact.tags.push('PDV');
           if (upperObs.includes('BKP SISTEMA')) baseContact.tags.push('BKP');
           if (upperObs.includes('WHATSAPP')) baseContact.tags.push('ZAP');
           if (upperObs.includes('SITE VOUCHER')) baseContact.tags.push('NEW');
           if (upperObs.includes('SITE CADASTRO')) baseContact.tags.push('MEMBROS');
        }

        allSanitized.push(baseContact);
      });
    };

    if (files.whatsapp) processFile('whatsapp');
    if (files.voucher) processFile('voucher');
    if (files.ingressos) processFile('ingressos');
    if (files.pdv) processFile('pdv');

    setReportMetrics(metrics);
    setSanitizedData(allSanitized);
    setStep(5);
  };

  // ====== PASSO 5: MESCLAR ======
  const handleMerge = () => {
    const groups: any[][] = [];
    
    for (const c of sanitizedData) {
      let foundGroup = -1;
      for (let i = 0; i < groups.length; i++) {
        const group = groups[i];
        for (const gc of group) {
           if (
              (c.whatsapp && gc.whatsapp === c.whatsapp) ||
              (c.documento && gc.documento === c.documento) ||
              (c.email && gc.email === c.email)
           ) {
              foundGroup = i;
              break;
           }
        }
        if (foundGroup !== -1) break;
      }
      
      if (foundGroup !== -1) {
        groups[foundGroup].push(c);
      } else {
        groups.push([c]);
      }
    }

    const finalMerged: any[] = [];
    let evitadas = 0;

    groups.forEach(group => {
       if (group.length === 1) {
          const c = group[0];
          c.nome = c.nome || 'Contato Sem Nome';
          finalMerged.push(c);
       } else {
          evitadas += (group.length - 1);
          group.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          
          const main = { ...group[0] };
          main.historico = [...(main.historico || [])];
          main.tags = new Set(main.tags);
          main.canais = new Set(main.canais);

          for (let i = 1; i < group.length; i++) {
             const old = group[i];
             if (old.totalGasto) main.totalGasto = (main.totalGasto || 0) + old.totalGasto;
             
             (old.tags || []).forEach((t: string) => main.tags.add(t));
             (old.canais || []).forEach((c: string) => main.canais.add(c));
             if (old.historico && old.historico.length > 0) {
               main.historico.push(...old.historico);
             }

             main.historico.push({
                tipo: 'Registro Mesclado',
                nomeAntigo: old.nome,
                sobrenomeAntigo: old.sobrenome,
                dataAntiga: old.createdAt,
                origem: old.sourceType
             });

             if (!main.email && old.email) { main.email = old.email; main.emailValido = old.emailValido; }
             if (!main.documento && old.documento) { main.documento = old.documento; main.cpfValido = old.cpfValido; }
             if (!main.whatsapp && old.whatsapp) { main.whatsapp = old.whatsapp; main.whatsappValido = old.whatsappValido; }
             if (!main.voucher && old.voucher) { main.voucher = old.voucher; main.validadeVoucher = old.validadeVoucher; }
          }

          main.tags = Array.from(main.tags);
          main.canais = Array.from(main.canais);
          main.nome = main.nome || 'Contato Sem Nome';
          finalMerged.push(main);
       }
    });

    let wppCount = 0, voucherCount = 0, ingressosCount = 0, pdvCount = 0;
    
    finalMerged.forEach(c => {
       if (c.canais.includes('WhatsApp')) wppCount++;
       if (c.canais.includes('Voucher')) voucherCount++;
       if (c.canais.includes('Ingressos')) ingressosCount++;
       if (c.canais.includes('PDV')) pdvCount++;
    });

    setReportMetrics(prev => ({
       ...prev,
       consolidados: finalMerged.length,
       evitadas,
       wppCount,
       voucherCount,
       ingressosCount,
       pdvCount
    }));

    setMergedData(finalMerged);
    setStep(6);
  };

  // ====== PASSO 7: GRAVAR ======
  const handleSaveToDB = async () => {
    setIsProcessing(true);
    setSavingProgress(0);
    setSaveStatus('Iniciando gravação...');
    
    try {
      let batch = writeBatch(db);
      let count = 0;
      let totalSaved = 0;
      
      for (const item of mergedData) {
        const docRef = doc(collection(db, 'crm_contatos'));
        batch.set(docRef, {
           ...item,
           sourceType: undefined,
           createdAt: item.createdAt ? new Date(item.createdAt) : serverTimestamp(),
           updatedAt: serverTimestamp()
        });

        count++;
        totalSaved++;

        if (count >= 300) {
          setSaveStatus(`Gravando ${totalSaved} de ${mergedData.length}...`);
          await batch.commit();
          batch = writeBatch(db);
          count = 0;
          setSavingProgress(Math.floor((totalSaved / mergedData.length) * 100));
        }
      }

      if (count > 0) {
        await batch.commit();
      }

      setSavingProgress(100);
      setSaveStatus('Concluído!');
      setStep(8);
      await refreshContacts();
    } catch(e: any) {
      console.error(e);
      alert("Erro ao gravar: " + e.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const renderFileSlot = (title: string, type: FileType, expectedCount: string) => {
    const fd = files[type];

    let statusBadge = <span className="text-gray-500 bg-gray-500/10 px-2 py-1 text-xs rounded-full font-bold">Pendente</span>;
    if (fd && fd.stats) {
      if (fd.stats.status === 'Carregado') statusBadge = <span className="text-emerald-400 bg-emerald-400/10 px-2 py-1 text-xs rounded-full font-bold">Carregado</span>;
      if (fd.stats.status === 'Divergente') statusBadge = <span className="text-amber-400 bg-amber-400/10 px-2 py-1 text-xs rounded-full font-bold border border-amber-400/20">Divergente</span>;
      if (fd.stats.status === 'Erro') statusBadge = <span className="text-red-400 bg-red-400/10 px-2 py-1 text-xs rounded-full font-bold">Erro</span>;
    }

    return (
      <div className={`bg-[#1a1828]/50 border ${fd?.stats?.status === 'Divergente' ? 'border-amber-400/30' : 'border-white/5'} rounded-lg p-5 flex flex-col gap-3 transition-colors relative`}>
        <div className="flex justify-between items-start">
           <div>
             <h4 className="font-bold text-white text-md">{title}</h4>
             <p className="text-xs text-gray-500 mt-1">Esperado: ~{expectedCount}</p>
           </div>
           {statusBadge}
        </div>
        
        {fd?.stats?.status === 'Divergente' && (
           <p className="text-xs text-amber-400/90 font-medium bg-amber-400/10 p-2 rounded leading-relaxed border border-amber-400/20">
             ⚠️ Quantidade diferente da esperada. Verifique se o arquivo correto foi selecionado.
           </p>
        )}
        
        {fd?.stats ? (
          <div className="text-sm mt-2 flex flex-col gap-2">
            <div className="bg-black/40 rounded p-3 text-xs border border-white/5 space-y-1">
               <div className="flex justify-between"><span className="text-gray-400">Total bruto:</span> <span className="text-white font-mono">{fd.stats.totalRawLines}</span></div>
               <div className="flex justify-between"><span className="text-gray-400">Linhas válidas:</span> <span className="text-emerald-400 font-mono font-bold">{fd.stats.validLines}</span></div>
               <div className="flex justify-between"><span className="text-gray-400">Linhas ignoradas:</span> <span className="text-gray-500 font-mono">{fd.stats.emptyLines}</span></div>
               <div className="flex justify-between"><span className="text-gray-400">Colunas det.:</span> <span className="text-gray-300 font-mono">{fd.stats.columnsCount}</span></div>
               <div className="flex justify-between"><span className="text-gray-400">Delimitador:</span> <span className="text-blue-400 font-mono bg-blue-400/10 px-1 rounded">"{fd.stats.delimiter === '\t' ? 'TAB' : fd.stats.delimiter}"</span></div>
            </div>
            
            <p className="text-emerald-300 font-mono text-[10px] truncate max-w-full" title={fd.filename}>{fd.filename}</p>
            <button onClick={() => removeFile(type)} className="text-[#ff4d00] text-xs hover:underline mt-1 self-start">Remover arquivo</button>
          </div>
        ) : (
          <div className="mt-auto pt-4">
             <input type="file" id={`file-${type}`} accept=".csv,.txt,.tsv" className="hidden" onChange={(e) => handleFileUpload(type, e)} />
             <button onClick={() => document.getElementById(`file-${type}`)?.click()} className="bg-white/5 hover:bg-white/10 text-white w-full py-2.5 rounded text-[11px] uppercase tracking-widest font-bold transition-colors">
               Selecionar Arquivo
             </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col gap-6 p-6 rounded-lg bg-[#050505] border border-white/5 text-white animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row items-start md:items-center gap-6 justify-between bg-black rounded-lg p-6 border border-[#ff4d00]/30 shadow-lg">
        <div className="flex items-center gap-4">
          <span className="text-5xl select-none" role="img" aria-label="Auditoria">🛡️</span>
          <div>
            <h2 className="font-sans font-extrabold text-2xl tracking-tight text-white flex items-center gap-2">
              Auditoria de Dados & Reimportação Oficial
            </h2>
            <p className="font-sans text-sm text-gray-400 mt-1 max-w-xl">
              Assistente mestre para reimportar as 4 bases (WhatsApp, Voucher, Ingressos, PDV) de forma simultânea.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* WIZARD PANEL */}
        <div className="lg:col-span-2 bg-[#111111] p-6 rounded-lg border border-white/5 shadow-md flex flex-col gap-6 relative">
          <div className="flex justify-between items-center border-b border-white/10 pb-4">
             <h3 className="text-xl font-bold font-sans text-white">Fluxo de Importação Controlada</h3>
             <span className="text-[#ff4d00] font-mono text-sm px-3 py-1 bg-[#ff4d00]/10 rounded border border-[#ff4d00]/20">Etapa {step}</span>
          </div>

          {(step === 1 || step === 2) && (
            <div className="flex flex-col gap-4 animate-in fade-in">
              <h4 className="text-lg font-bold text-white">Etapas 1 e 2 — Mapeamento de Arquivos e Prévia</h4>
              <p className="text-sm text-gray-400 mb-4">Adicione os 4 arquivos originais. Não é necessário carregar todos se não quiser, mas para o recomeço oficial, insira os disponíveis.</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {renderFileSlot('Base WhatsApp', 'whatsapp', '1.501')}
                 {renderFileSlot('Base Voucher', 'voucher', '453')}
                 {renderFileSlot('Base Ingressos', 'ingressos', '824')}
                 {renderFileSlot('Base PDV', 'pdv', '7.242')}
              </div>

              {Object.values(files).every(f => f !== null) && (
                 <div className="mt-4 bg-[#ff4d00]/10 border border-[#ff4d00]/30 rounded p-4">
                    <h5 className="text-[#ff4d00] font-bold text-sm uppercase mb-2">Resumo Geral de Carga</h5>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
                       <div><span className="text-gray-400 block mb-1">WhatsApp</span><span className="text-white">{files.whatsapp?.stats?.validLines || 0} linhas</span></div>
                       <div><span className="text-gray-400 block mb-1">Voucher</span><span className="text-white">{files.voucher?.stats?.validLines || 0} linhas</span></div>
                       <div><span className="text-gray-400 block mb-1">Ingressos</span><span className="text-white">{files.ingressos?.stats?.validLines || 0} linhas</span></div>
                       <div><span className="text-gray-400 block mb-1">PDV</span><span className="text-white">{files.pdv?.stats?.validLines || 0} linhas</span></div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#ff4d00]/20 flex gap-6 text-sm font-mono">
                       <div>Total bruto: <span className="text-white">{Object.values(files).reduce((acc, f: any) => acc + (f?.stats?.totalRawLines || 0), 0)}</span></div>
                       <div>Total válido: <span className="text-emerald-400 font-bold">{Object.values(files).reduce((acc, f: any) => acc + (f?.stats?.validLines || 0), 0)}</span></div>
                    </div>
                 </div>
              )}

              {Object.values(files).some(f => f !== null) && (
                <div className="mt-8">
                  <h4 className="text-md font-bold text-white mb-4">Prévia (10 primeiras linhas de cada)</h4>
                  {Object.entries(files).map(([t, rawFd]) => { const fd = rawFd as FileData; return fd && (
                     <div key={t} className="mb-4 bg-black/40 rounded p-4 border border-white/5 overflow-x-auto">
                        <h5 className="text-xs uppercase font-bold text-emerald-400 mb-2">{t}</h5>
                        <table className="w-full text-xs text-left">
                           <thead>
                             <tr className="text-gray-500 font-mono border-b border-white/10">
                               {fd.headers.map((h: string, i: number) => <th key={i} className="p-2 whitespace-nowrap">{h}</th>)}
                             </tr>
                           </thead>
                           <tbody className="text-gray-300">
                             {fd.rows.slice(0, 10).map((r: string[], i: number) => (
                               <tr key={i} className="border-b border-white/5"><td className="p-2" colSpan={fd.headers.length}>{r.join(' | ')}</td></tr>
                             ))}
                           </tbody>
                        </table>
                     </div>
                  );})}
                  
                  <div className="flex justify-end mt-4">
                     <button onClick={() => setStep(3)} className="bg-[#ff4d00] hover:bg-[#ff4d00]/80 text-white font-bold py-2 px-6 rounded uppercase tracking-wider text-sm transition-colors">
                       Confirmar e Avançar para Higienização
                     </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-4 animate-in fade-in">
              <h4 className="text-lg font-bold text-white">Etapas 3 e 4 — Higienização Oculta</h4>
              <p className="text-sm text-gray-400">O sistema mapeou os campos de cada tabela e irá padronizar nomes, maiúsculas, formatar DDI/DDD telefônico e CPFs. Canais e tags respectivas serão atribuídos automaticamente.</p>
              
              <div className="flex justify-start mt-4">
                <button onClick={handleSanitize} className="bg-[#ff4d00] text-white px-6 py-2 rounded text-sm font-bold uppercase tracking-wider hover:bg-[#ff4d00]/80">
                  Aplicar Higienização e Unificação
                </button>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="flex flex-col gap-4 animate-in fade-in">
              <h4 className="text-lg font-bold text-white">Etapas 5 e 6 — Mesclagem e Organização</h4>
              <p className="text-sm text-gray-400">Foram processados {sanitizedData.length} registros individuais.</p>
              
              <p className="text-sm text-gray-400 bg-[#ff4d00]/10 p-4 rounded border border-[#ff4d00]/20 text-[#ff4d00]">
                O sistema fará a mesclagem agora, identificando contatos iguais nas 4 bases (por WhatsApp, Email ou CPF). O contato com a data de cadastro mais recente prevalece como capa principal, enquanto os dados antigos viram histórico.
              </p>

              <div className="flex justify-start mt-4">
                <button onClick={handleMerge} className="bg-[#ff4d00] text-white px-6 py-2 rounded text-sm font-bold uppercase tracking-wider hover:bg-[#ff4d00]/80">
                  Mesclar Bases e Criar Consolidado
                </button>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="flex flex-col gap-4 animate-in fade-in">
              <h4 className="text-lg font-bold text-white">Prévia Base Final Consolidada</h4>
              <p className="text-sm text-gray-400">Temos agora {mergedData.length} contatos únicos prontos para compor o CRM.</p>
              
              <div className="bg-black/40 border border-white/5 rounded overflow-x-auto max-h-[300px]">
                <table className="w-full text-xs text-left">
                  <thead className="text-gray-400 font-mono top-0 sticky bg-[#111111] shadow-sm">
                    <tr>
                      <th className="p-2 border-b border-white/5">Nome</th>
                      <th className="p-2 border-b border-white/5">WhatsApp</th>
                      <th className="p-2 border-b border-white/5">Canais</th>
                      <th className="p-2 border-b border-white/5">Tags</th>
                      <th className="p-2 border-b border-white/5">Valor Gasto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mergedData.slice(0, 50).map((c, i) => (
                      <tr key={i} className="hover:bg-white/5 border-b border-white/5">
                        <td className="p-2">{c.nome} {c.sobrenome}</td>
                        <td className="p-2 font-mono text-gray-300">{c.whatsapp || '-'}</td>
                        <td className="p-2 text-emerald-400">{(c.canais || []).join(', ')}</td>
                        <td className="p-2 text-[#ff4d00]/80 font-mono">{(c.tags || []).join(' ')}</td>
                        <td className="p-2 font-mono">{c.totalGasto ? `R$ ${c.totalGasto}` : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {mergedData.length > 50 && (
                  <div className="p-2 text-center text-xs text-gray-500 bg-[#111111]">Mostrando 50 de {mergedData.length}...</div>
                )}
              </div>

              <div className="flex justify-end mt-4">
                <button onClick={() => setStep(7)} className="bg-[#ff4d00] text-white px-6 py-2 rounded text-sm font-bold uppercase tracking-wider hover:bg-[#ff4d00]/80">
                  Tudo Certo, Avançar
                </button>
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="flex flex-col gap-4 animate-in fade-in items-center justify-center py-6">
              <h4 className="text-lg font-bold text-white">Etapa 9: Gravação Final</h4>
              <p className="text-sm text-gray-400 text-center max-w-md mb-4">Atenção! Ao clicar, o sistema fará a gravação definitiva da base na coleção \`crm_contatos\`. Certifique-se de que limpou a base anterior, se for o caso.</p>
              
              {!isProcessing && (
                 <button onClick={handleSaveToDB} className="bg-emerald-600 text-white px-8 py-3 rounded text-sm font-bold uppercase tracking-wider hover:bg-emerald-500 shadow-lg">
                   GRAVAR {mergedData.length} CONTATOS NO FIREBASE
                 </button>
              )}

              {isProcessing && (
                <div className="w-full max-w-md mt-6">
                   <div className="flex justify-between text-xs text-gray-400 mb-2 font-mono">
                      <span>Progresso</span>
                      <span>{savingProgress}%</span>
                   </div>
                   <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full bg-[#ff4d00] transition-all duration-300" style={{width: `${savingProgress}%`}}></div>
                   </div>
                   <p className="text-center text-sm mt-3 text-emerald-400 font-bold">{saveStatus}</p>
                </div>
              )}
            </div>
          )}

          {step === 8 && (
            <div className="flex flex-col gap-4 animate-in fade-in items-center justify-center pt-6 pb-2">
              <span className="text-6xl mb-2">🎉</span>
              <h4 className="text-2xl font-bold text-white text-center">Base Gravada com Sucesso!</h4>
              
              <div className="mt-6 bg-[#050505] border border-[#ff4d00]/30 rounded p-6 w-full max-w-2xl text-left shadow-lg">
                 <h5 className="text-[#ff4d00] font-bold text-sm uppercase mb-4 tracking-widest border-b border-[#ff4d00]/20 pb-2">Relatório Final da Auditoria</h5>
                 
                 <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                    <div className="text-gray-400">Total Linhas WhatsApp: <span className="text-emerald-400 float-right">{reportMetrics.lidasWhatsApp || 0}</span></div>
                    <div className="text-gray-400">Total Linhas Voucher: <span className="text-emerald-400 float-right">{reportMetrics.lidasVoucher || 0}</span></div>
                    <div className="text-gray-400">Total Linhas Ingressos: <span className="text-emerald-400 float-right">{reportMetrics.lidasIngressos || 0}</span></div>
                    <div className="text-gray-400">Total Linhas PDV: <span className="text-emerald-400 float-right">{reportMetrics.lidasPDV || 0}</span></div>
                    
                    <div className="col-span-2 my-2 border-t border-white/5"></div>
                    
                    <div className="text-gray-400">Total Consolidado (Base Final): <span className="text-white float-right font-bold bg-[#ff4d00]/20 px-2 py-1 rounded">{reportMetrics.consolidados || 0}</span></div>
                    <div className="text-gray-400">Duplicidades Evitadas (Mesclados): <span className="text-amber-400 float-right">{reportMetrics.evitadas || 0}</span></div>

                    <div className="col-span-2 my-2 border-t border-white/5"></div>

                    <div className="text-gray-400">CPFs Inválidos Detectados: <span className="text-red-400 float-right">{reportMetrics.cpfsInvalidos || 0}</span></div>
                    <div className="text-gray-400">E-mails Inválidos Detectados: <span className="text-red-400 float-right">{reportMetrics.emailsInvalidos || 0}</span></div>
                    <div className="text-gray-400">WhatsApp Inválidos/Intl: <span className="text-amber-400 float-right">{reportMetrics.whatsappsInvalidos || 0}</span></div>

                    <div className="col-span-2 my-2 border-t border-white/5"></div>

                    <div className="text-gray-400">Contatos em WhatsApp (ZAP): <span className="text-emerald-400 float-right">{reportMetrics.wppCount || 0}</span></div>
                    <div className="text-gray-400">Contatos em Voucher (NEW): <span className="text-emerald-400 float-right">{reportMetrics.voucherCount || 0}</span></div>
                    <div className="text-gray-400">Contatos em Ingressos (SITE): <span className="text-emerald-400 float-right">{reportMetrics.ingressosCount || 0}</span></div>
                    <div className="text-gray-400">Contatos em PDV/Balcão: <span className="text-emerald-400 float-right">{reportMetrics.pdvCount || 0}</span></div>
                 </div>
              </div>
              
              <button onClick={() => {
                setStep(1); setMergedData([]); setSanitizedData([]); setFiles({ whatsapp: null, voucher: null, ingressos: null, pdv: null }); setReportMetrics({});
              }} className="mt-8 border border-white/20 text-white px-6 py-2 rounded text-sm font-bold uppercase tracking-wider hover:bg-white/10 transition-all">
                Realizar Nova Importação
              </button>
            </div>
          )}

        </div>

        {/* DANGER ZONE PANEL */}
        <div className="lg:col-span-1 flex flex-col gap-6">
           <div className="bg-red-950/20 p-6 rounded-lg border border-red-500/30 flex flex-col gap-4">
              <h3 className="text-lg font-bold font-sans text-red-500 flex items-center gap-2">
                <span role="img" aria-label="Aviso">⚠️</span> Limpar e Recomeçar
              </h3>
              <p className="text-xs text-gray-400 leading-relaxed font-barlow">
                Apaga as coleções de contatos antigas (crm_contatos, leads, imports, etc.) sem afetar pedidos ou eventos.
              </p>

              <div className="mt-4 bg-black/60 p-4 border border-red-500/20 rounded flex flex-col gap-3">
                <label className="text-xs text-gray-400 uppercase font-mono">Digite para confirmar</label>
                <input 
                  type="text" 
                  placeholder="CONFIRMAR LIMPEZA CRM"
                  className="bg-[#111111] border border-red-500/50 rounded p-2 text-sm text-white font-mono text-center w-full focus:outline-none focus:border-red-500"
                  value={confirmClear}
                  onChange={(e) => setConfirmClear(e.target.value)}
                  disabled={isClearing}
                />
                <button 
                  onClick={handleClearBase}
                  disabled={isClearing || confirmClear !== 'CONFIRMAR LIMPEZA CRM'}
                  className="w-full bg-red-600 hover:bg-red-500 disabled:bg-gray-800 disabled:text-gray-500 text-white font-bold py-2 rounded uppercase tracking-wider text-sm transition-colors"
                >
                  {isClearing ? 'Limpando Bases...' : 'Limpar Base CRM'}
                </button>
              </div>
           </div>
           
           {clearReport && (
             <div className="bg-black/80 rounded-lg p-4 border border-white/10">
                <h4 className="text-xs uppercase text-emerald-400 font-bold mb-2">Relatório de Limpeza</h4>
                <pre className="text-[10px] text-gray-400 font-mono whitespace-pre-wrap">{clearReport}</pre>
             </div>
           )}
        </div>

      </div>
    </div>
  );
}

