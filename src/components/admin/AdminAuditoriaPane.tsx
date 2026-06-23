import React, { useState, useMemo } from 'react';
import { db } from '../../lib/firebase';
import { doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { 
  CRMContact, 
  standardizeNameAndSurname, 
  standardizeWhatsApp, 
  standardizeEmail, 
  isBasicEmailValid 
} from '../../utils/crm';
import Papa from 'papaparse';

interface AdminAuditoriaPaneProps {
  contacts: CRMContact[];
  refreshContacts: () => Promise<void>;
}

type BaseType = 'WHATSAPP' | 'VOUCHER' | 'INGRESSOS' | 'PDV';

export function AdminAuditoriaPane({ contacts, refreshContacts }: AdminAuditoriaPaneProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const [whatsappFile, setWhatsappFile] = useState<File | null>(null);
  const [voucherFile, setVoucherFile] = useState<File | null>(null);
  const [ingressosFile, setIngressosFile] = useState<File | null>(null);
  const [pdvFile, setPdvFile] = useState<File | null>(null);

  const [parsedData, setParsedData] = useState<any[]>([]);
  const [report, setReport] = useState<any>(null);

  const [localPreview, setLocalPreview] = useState<{type: BaseType, data: any[]} | null>(null);

  const isCpfValido = (cpf: string) => {
    const c = cpf.replace(/\D/g, '');
    if (c.length !== 11) return false;
    if (/^(\d)\1+$/.test(c)) return false;
    return true;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: BaseType) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (type === 'WHATSAPP') setWhatsappFile(file);
    if (type === 'VOUCHER') setVoucherFile(file);
    if (type === 'INGRESSOS') setIngressosFile(file);
    if (type === 'PDV') setPdvFile(file);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const data = results.data as any[];
        setParsedData(prev => [...prev.filter(p => p.type !== type), { type, data }]);
        setLocalPreview({ type, data: data.slice(0, 10) });
      }
    });
  };

  const mapRow = (row: any, type: BaseType): any => {
    const findValue = (keys: string[]) => {
      for (const key of Object.keys(row)) {
        const k = key.toLowerCase().trim();
        if (keys.some(match => k.includes(match))) {
          return row[key];
        }
      }
      return '';
    };

    const rawNome = findValue(['nome', 'first']);
    const rawSobrenome = findValue(['sobrenome', 'last']);
    const rawWpp = findValue(['whatsapp', 'telefone', 'celular', 'phone', 'cel']);
    const rawEmail = findValue(['email', 'e-mail']);
    const rawCpf = findValue(['cpf', 'documento', 'doc']);
    const rawData = findValue(['cadastro', 'data_cadastro', 'created', 'data', 'date']);

    let rawEvento = '', rawValor = 0, rawClassificacao = '', rawVoucher = '', rawValidade = '', rawObs = '';

    if (type === 'WHATSAPP') {
        rawClassificacao = findValue(['classificação', 'assunto']);
    }
    if (type === 'VOUCHER') {
        rawVoucher = findValue(['voucher', 'código']);
        rawValidade = findValue(['validade', 'vencimento']);
    }
    if (type === 'INGRESSOS') {
        rawEvento = findValue(['evento', 'festa', 'ticket']);
        let v = String(findValue(['valor', 'preço', 'price', 'total']));
        if(v) {
            v = v.replace('R$', '').trim();
            v = v.replace(/\./g, '');
            v = v.replace(',', '.');
            rawValor = parseFloat(v) || 0;
        }
        rawClassificacao = findValue(['classificação']);
    }
    if (type === 'PDV') {
        rawObs = findValue(['observações', 'obs', 'notas']);
    }

    return { rawNome, rawSobrenome, rawWpp, rawEmail, rawCpf, rawData, rawEvento, rawValor, rawClassificacao, rawVoucher, rawValidade, rawObs, type };
  };

  const executeMappingAndMerge = () => {
    setIsProcessing(true);
    setStatusMessage('Iniciando mesclagem e higienização global...');

    setTimeout(() => {
      const contactsMap = new Map<string, any>();
      const wppIndex = new Map<string, string>();
      const cpfIndex = new Map<string, string>();
      const emailIndex = new Map<string, string>();

      // Start completely clean (discard old DB as requested)
      // contacts.forEach(...) is removed so the Map starts empty.


      const repStats = {
        whatsappLido: 0,
        voucherLido: 0,
        ingressosLido: 0,
        pdvLido: 0,
        criados: 0,
        atualizados: 0,
        mesclados: 0,
        duplicidadesEvitadas: 0,
        tagsAplicadas: 0,
        canaisCorrigidos: 0,
        emailsInvalidos: 0,
        cpfsInvalidos: 0,
        whatsappInvalidos: 0
      };

      // Ensure stable priorities by processing in order
      const orderedTypes: BaseType[] = ['WHATSAPP', 'VOUCHER', 'INGRESSOS', 'PDV'];

      for (const t of orderedTypes) {
        const fileObj = parsedData.find(p => p.type === t);
        if (!fileObj) continue;

        for (const row of fileObj.data) {
          if (t === 'WHATSAPP') repStats.whatsappLido++;
          if (t === 'VOUCHER') repStats.voucherLido++;
          if (t === 'INGRESSOS') repStats.ingressosLido++;
          if (t === 'PDV') repStats.pdvLido++;

          const mapped = mapRow(row, t);

          // Standardize Name/Surname
          let { nome, sobrenome } = standardizeNameAndSurname(`${mapped.rawNome} ${mapped.rawSobrenome}`);
          if (!nome && mapped.rawNome) nome = mapped.rawNome; // Fallback gringos/weird formatting

          // WhatsApp
          let wpp = standardizeWhatsApp(mapped.rawWpp);
          let wppValido = true;
          if (mapped.rawWpp && !wpp) {
            wpp = mapped.rawWpp.replace(/[^\d+]/g, ''); // International fallback
            wppValido = false;
            repStats.whatsappInvalidos++;
          }

          // Email
          let email = standardizeEmail(mapped.rawEmail);
          let emailValido = true;
          if (email && !isBasicEmailValid(email)) {
            emailValido = false;
            repStats.emailsInvalidos++;
          }

          // CPF
          let cpf = mapped.rawCpf ? mapped.rawCpf.replace(/\D/g, '') : '';
          let cpfValido = true;
          if (cpf && !isCpfValido(cpf)) {
            cpfValido = false;
            repStats.cpfsInvalidos++;
          }

          // Search duplications
          let matchedId = null;
          if (wpp && wppIndex.has(wpp)) matchedId = wppIndex.get(wpp)!;
          else if (cpf && cpfIndex.has(cpf)) matchedId = cpfIndex.get(cpf)!;
          else if (email && emailIndex.has(email)) matchedId = emailIndex.get(email)!;

          let contactObj: any;

          if (matchedId) {
            contactObj = contactsMap.get(matchedId);
            repStats.duplicidadesEvitadas++;
            if (contactObj.isNew) repStats.mesclados++;
            else repStats.atualizados++;
          } else {
            const newId = `new_${Math.random().toString(36).substr(2, 12)}`;
            contactObj = {
              id: newId,
              isNew: true,
              nome,
              sobrenome,
              whatsapp: wpp,
              email: email,
              documento: cpf,
              canais: [],
              tags: [],
              status: 'Ativo',
              historico: [],
              valorTotalGasto: 0,
              dataCadastro: mapped.rawData || new Date().toISOString(),
              dataCadastroAusente: !mapped.rawData
            };
            contactsMap.set(newId, contactObj);

            if (wpp) wppIndex.set(wpp, newId);
            if (cpf) cpfIndex.set(cpf, newId);
            if (email) emailIndex.set(email, newId);

            repStats.criados++;
          }

          // UPDATE FILEDS - Enrich
          if (!contactObj.nome) contactObj.nome = nome;
          if (!contactObj.sobrenome) contactObj.sobrenome = sobrenome;
          if (!contactObj.whatsapp && wpp) contactObj.whatsapp = wpp;
          if (!contactObj.email && email) contactObj.email = email;
          if (!contactObj.documento && cpf) contactObj.documento = cpf;

          contactObj.whatsappValido = contactObj.whatsappValido !== false ? wppValido : false;
          contactObj.emailValido = contactObj.emailValido !== false ? emailValido : false;
          contactObj.cpfValido = contactObj.cpfValido !== false ? cpfValido : false;

          if (!Array.isArray(contactObj.canais)) contactObj.canais = [];
          if (!Array.isArray(contactObj.tags)) contactObj.tags = [];
          if (!Array.isArray(contactObj.historico)) contactObj.historico = [];
          if (typeof contactObj.valorTotalGasto !== 'number') contactObj.valorTotalGasto = 0;

          const addTag = (tg: string) => { if (tg && !contactObj.tags.includes(tg)) { contactObj.tags.push(tg); repStats.tagsAplicadas++; } };
          const addCanal = (c: string) => { if (c && !contactObj.canais.includes(c)) { contactObj.canais.push(c); repStats.canaisCorrigidos++; } };

          if (mapped.rawClassificacao) {
              const classes = mapped.rawClassificacao.split(',').map((c: string) => c.trim().toUpperCase());
              classes.forEach((c: string) => {
                  if (['FRQ','FIST','BDSM','LEATHER','BEAR','PISS','PIG','SCAT','VIP'].includes(c)) {
                      addTag(c);
                  } else {
                     // Try partial match to apply rules if any class looks like an event pattern
                     const title = c.toLowerCase();
                     if (title.includes('hot men') || title.includes('stank gear') || title.includes('novatos') || title.includes('red room') || title.includes('red night')) addTag('FRQ');
                     if (title.includes('full fisters') || title.includes('fisting night')) addTag('FIST');
                     if (title.includes('blind control') || title.includes('hard play')) addTag('BDSM');
                     if (title.includes('all leather') || title.includes('the hunters')) addTag('LEATHER');
                     if (title.includes('truck beers')) addTag('BEAR');
                     if (title.includes('piss party')) addTag('PISS');
                     if (title.includes('pig rush')) addTag('PIG');
                     if (title.includes('scat raw')) addTag('SCAT');
                     if (title.includes('vip')) addTag('VIP');
                  }
              });
          }

          if (t === 'WHATSAPP') {
              addTag('ZAP');
              addCanal('WhatsApp');
              if (!contactObj.origem) contactObj.origem = 'WhatsApp';
          }
          else if (t === 'VOUCHER') {
              addTag('NEW');
              addCanal('Voucher');
              if (!contactObj.origem) contactObj.origem = 'Voucher';
              contactObj.codigoVoucher = mapped.rawVoucher || contactObj.codigoVoucher || `VCH-${Math.floor(Math.random()*100000)}`;
              contactObj.validadeVoucher = mapped.rawValidade || contactObj.validadeVoucher || '';
              contactObj.voucherStatus = 'Ativo';
              if (mapped.rawValidade) {
                  try {
                      // DD/MM/YYYY Check
                      const parts = mapped.rawValidade.split('/');
                      if (parts.length === 3) {
                          const d = new Date(parseInt(parts[2]), parseInt(parts[1])-1, parseInt(parts[0]));
                          if (d.getTime() < Date.now()) {
                              contactObj.voucherStatus = 'Inativo';
                          }
                      }
                  } catch(e) {}
              }
          }
          else if (t === 'INGRESSOS') {
              addCanal('Ingressos');
              if (!contactObj.origem) contactObj.origem = 'Ingressos';
              if (mapped.rawValor) {
                  contactObj.valorTotalGasto += mapped.rawValor;
              }
              if (mapped.rawEvento) {
                  contactObj.historico.push({
                      date: mapped.rawData || new Date().toISOString(),
                      description: `Compra Evento: ${mapped.rawEvento} (R$ ${mapped.rawValor})`,
                      canal: 'Ingressos'
                  });
                  const title = mapped.rawEvento.toLowerCase();
                  if (title.includes('hot men')) addTag('FRQ');
                  if (title.includes('stank gear')) addTag('FRQ');
                  if (title.includes('novatos')) addTag('FRQ');
                  if (title.includes('red room')) addTag('FRQ');
                  if (title.includes('red night')) addTag('FRQ');
                  if (title.includes('full fisters')) addTag('FIST');
                  if (title.includes('blind control')) addTag('BDSM');
                  if (title.includes('all leather')) addTag('LEATHER');
                  if (title.includes('truck beers')) addTag('BEAR');
                  if (title.includes('the hunters')) addTag('LEATHER');
                  if (title.includes('piss party')) addTag('PISS');
                  if (title.includes('fisting night')) addTag('FIST');
                  if (title.includes('pig rush')) addTag('PIG');
                  if (title.includes('scat raw')) addTag('SCAT');
                  if (title.includes('hard play')) addTag('BDSM');
              }
          }
          else if (t === 'PDV') {
              addCanal('PDV');
              if (!contactObj.origem) contactObj.origem = 'PDV';
              if (mapped.rawObs) {
                  const obs = mapped.rawObs.toLowerCase();
                  if (obs.includes('balcão cadastro') || obs.includes('balcao cadastro')) addTag('PDV');
                  if (obs.includes('bkp sistema')) addTag('BKP');
                  if (obs.includes('whatsapp')) addTag('ZAP');
                  if (obs.includes('site voucher')) addTag('NEW');
                  if (obs.includes('site cadastro')) addTag('MEMBROS');
              }
          }
        }
      }

      // Prepare final array
      const finalContactsArr = Array.from(contactsMap.values()).map(c => {
         if (c.voucherStatus === 'Utilizado') {
             if (c.tags.includes('NEW')) c.tags = c.tags.filter((t: string) => t !== 'NEW');
             if (!c.tags.includes('MEMBROS')) {
                 c.tags.push('MEMBROS');
                 repStats.tagsAplicadas++;
             }
         }

         Object.keys(c).forEach(k => {
             if (c[k] === undefined) c[k] = '';
             if (typeof c[k] === 'number' && isNaN(c[k])) c[k] = 0;
         });
         return c;
      });

      setReport({ stats: repStats, finalContacts: finalContactsArr });
      setStep(3);
      setIsProcessing(false);
    }, 500); // UI delay for transition
  };

  const handleSaveToDatabase = async () => {
    if (!report || !report.finalContacts) return;
    const confirm = window.confirm('⚠ ATENÇÃO EXTREMA: Deseja EFETIVAR A SUBSTITUIÇÃO do banco de dados Firebase?\n\nIsso apagará TODOS os contatos existentes atualmente e regravará APENAS os dados padronizados destas planilhas importadas.\n\nEsta ação é IRREVERSÍVEL. Clique OK apenas se você tiver certeza absoluta de que tem o backup atualizado destas 4 bases de dados combinadas.');
    if (!confirm) return;

    setIsProcessing(true);
    setStatusMessage('Gravando contatos no Firebase...');

    try {
      setStatusMessage('Apagando base legada...');
      // 1. Delete all existing contacts to ensure replacement
      let deleteBatch = writeBatch(db);
      let deleteCount = 0;
      for (const curr of contacts) {
        if (!curr.id) continue;
        deleteBatch.delete(doc(db, 'crm_contatos', curr.id));
        deleteCount++;
        if (deleteCount >= 400) {
          await deleteBatch.commit();
          deleteBatch = writeBatch(db);
          deleteCount = 0;
        }
      }
      if (deleteCount > 0) {
        await deleteBatch.commit();
      }

      setStatusMessage('Gravando nova base padronizada...');
      // 2. Insert new contacts
      let batch = writeBatch(db);
      let count = 0;
      let totalGravados = 0;

      for (const contact of report.finalContacts) {
        const contactId = contact.isNew ? contact.id.replace('new_', '') : contact.id;
        const ref = doc(db, 'crm_contatos', contactId);
        
        const saveData = { ...contact };
        delete saveData.id;
        delete saveData.isNew;
        saveData.updatedAt = serverTimestamp();
        if (!saveData.sourceType) saveData.sourceType = 'ImportacaoMassa';

        // Do not use merge: true so it sets exact values
        batch.set(ref, saveData);
        count++;
        totalGravados++;

        if (count >= 400) {
          await batch.commit();
          batch = writeBatch(db);
          count = 0;
        }
      }

      if (count > 0) {
        await batch.commit();
      }

      setReport((prev: any) => ({ ...prev, totalGravados }));
      setStatusMessage('Gravação Finalizada com Sucesso!');
      setStep(4);
      await refreshContacts();
    } catch(err: any) {
      console.error(err);
      alert('Erro ao gravar: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 p-6 rounded-lg bg-[#0e0c1a] border border-white/5 text-white animate-in flex-1">
      {/* SEVERE WARNING BANNER */}
      <div className="bg-red-500/20 border-l-4 border-red-500 p-4 rounded-r flex items-start gap-4">
        <span className="text-3xl select-none" role="img" aria-label="Atenção">☢️</span>
        <div>
          <h3 className="font-sans font-bold text-red-500 text-lg uppercase tracking-wider">Atenção: Módulo de Substituição Global</h3>
          <p className="font-barlow text-sm text-red-200 mt-1 max-w-4xl">
            Este painel foi projetado para uso <strong className="text-white">único</strong> de higienização do banco. A importação e gravação neste módulo <strong>APAGARÁ COMPLETAMENTE todos os clientes atualmente em banco</strong> e os substituirá unicamente pelos contatos consolidados destas 4 novas planilhas. Este módulo está visível apenas para a administração principal.
          </p>
        </div>
      </div>

      {/* Header Wizard Steps */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <h2 className="font-sans font-extrabold text-2xl tracking-tight text-white flex items-center gap-2">
          Auditoria & Importador Universal
        </h2>
        <div className="flex space-x-2">
          {[1, 2, 3, 4].map(s => (
            <div key={s} className={`w-8 h-8 rounded-full flex items-center justify-center font-bold font-mono text-xs ${step === s ? 'bg-[#ff4d00] text-white shadow-[0_0_10px_rgba(255,77,0,0.5)]' : step > s ? 'bg-green-500 text-white' : 'bg-[#1b1736] text-gray-400'}`}>
              {s}
            </div>
          ))}
        </div>
      </div>

      {statusMessage && (
        <div className="bg-[#ff4d00]/10 border border-[#ff4d00]/30 px-4 py-3 rounded text-sm text-gray-200 font-barlow flex items-center gap-2">
           {isProcessing ? <span className="animate-spin">🔄</span> : <span>✨</span>}
           {statusMessage}
        </div>
      )}

      {/* STEP 1 & 2: Upload Files */}
      {step < 3 && (
        <div className="space-y-6">
          <p className="font-barlow text-gray-400 text-sm max-w-3xl">
            Bem vindo ao módulo de importação e higienização. Envie simultaneamente as 4 bases de exportação para que o sistema realize o cruzamento semântico, mescle os dados duplicados sem perda de histórico e prepare o banco consolidado do RG Bar Club.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {(['WHATSAPP', 'VOUCHER', 'INGRESSOS', 'PDV'] as BaseType[]).map(type => {
               const pData = parsedData.find(p => p.type === type);
               return (
                 <div key={type} className="bg-[#141226] border border-white/5 p-4 rounded-lg flex flex-col justify-between">
                    <div>
                      <h3 className="font-oswald uppercase text-[#ff4d00] font-bold tracking-widest mb-2">{type}</h3>
                      <input 
                        type="file" 
                        accept=".csv,.txt,.tsv" 
                        onChange={(e) => handleFileUpload(e, type)}
                        className="text-xs text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-[#1b1736] file:text-gray-300 hover:file:bg-white/10 file:cursor-pointer w-full"
                      />
                    </div>
                    {pData && (
                      <div className="mt-4 pt-4 border-t border-white/5 font-mono text-xs">
                        <span className="text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">
                          {pData.data.length} Linhas
                        </span>
                        <button 
                          onClick={() => setLocalPreview(pData)}
                          className="ml-2 text-gray-400 hover:text-white underline"
                        >
                          Top 10 Prev
                        </button>
                      </div>
                    )}
                 </div>
               )
            })}
          </div>

          {localPreview && (
            <div className="bg-[#1b1736]/30 border border-white/5 p-4 rounded-lg overflow-x-auto">
               <h4 className="font-sans font-bold text-sm text-[#ff4d00] mb-2 uppercase">Prévia de Leitura: {localPreview.type}</h4>
               <table className="w-full text-left text-xs font-mono">
                 <thead>
                   <tr className="text-gray-500 border-b border-white/10 uppercase">
                     {Object.keys(localPreview.data[0] || {}).map((k, i) => <th key={i} className="pb-2 pr-4">{k}</th>)}
                   </tr>
                 </thead>
                 <tbody>
                   {localPreview.data.slice(0, 5).map((row, i) => (
                     <tr key={i} className="border-b border-white/5 text-gray-300 hover:bg-white/5">
                       {Object.values(row).map((val: any, j) => <td key={j} className="py-2 pr-4 min-w-[100px] truncate max-w-[200px]">{String(val)}</td>)}
                     </tr>
                   ))}
                 </tbody>
               </table>
            </div>
          )}

          <div className="flex justify-end pt-4">
             <button
               disabled={parsedData.length === 0 || isProcessing}
               onClick={executeMappingAndMerge}
               className="bg-[#ff4d00] hover:bg-[#cc3e00] text-white px-8 py-3 rounded font-oswald uppercase tracking-widest font-bold disabled:opacity-50 transition-colors"
             >
               Processar Contatos e Visualizar Relatório
             </button>
          </div>
        </div>
      )}

      {/* STEP 3 & 4: Relatório Final */}
      {step >= 3 && report && (
        <div className="flex flex-col flex-1 h-full min-h-[500px]">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
             <div className="bg-[#141226] p-3 rounded border border-white/5 text-center">
                <div className="text-xs text-gray-500 uppercase font-barlow tracking-widest leading-tight">ZAP Lido</div>
                <div className="text-xl font-bold text-white">{report.stats.whatsappLido}</div>
             </div>
             <div className="bg-[#141226] p-3 rounded border border-white/5 text-center">
                <div className="text-xs text-gray-500 uppercase font-barlow tracking-widest leading-tight">Voucher Lido</div>
                <div className="text-xl font-bold text-white">{report.stats.voucherLido}</div>
             </div>
             <div className="bg-[#141226] p-3 rounded border border-white/5 text-center">
                <div className="text-xs text-gray-500 uppercase font-barlow tracking-widest leading-tight">Ingressos Lido</div>
                <div className="text-xl font-bold text-white">{report.stats.ingressosLido}</div>
             </div>
             <div className="bg-[#141226] p-3 rounded border border-white/5 text-center">
                <div className="text-xs text-gray-500 uppercase font-barlow tracking-widest leading-tight">PDV Lido</div>
                <div className="text-xl font-bold text-white">{report.stats.pdvLido}</div>
             </div>
             
             <div className="bg-emerald-500/10 p-3 rounded border border-emerald-500/30 text-center">
                <div className="text-xs text-emerald-500 uppercase font-barlow tracking-widest leading-tight">Mesclados</div>
                <div className="text-xl font-bold text-emerald-400">{report.stats.mesclados + report.stats.atualizados}</div>
             </div>
             <div className="bg-[#ff4d00]/10 p-3 rounded border border-[#ff4d00]/30 text-center">
                <div className="text-xs text-[#ff4d00] uppercase font-barlow tracking-widest leading-tight">Criados</div>
                <div className="text-xl font-bold text-[#ff4d00]">{report.stats.criados}</div>
             </div>
          </div>

          <div className="bg-[#1b1736]/30 border border-[#594aa1]/30 p-4 rounded text-sm text-gray-300 font-barlow space-y-2 mb-6">
            <h4 className="font-oswald text-[#ff4d00] uppercase tracking-widest font-bold">Relatório da Higienização Global</h4>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
              <li><strong className="text-emerald-400">Duplicidades Evitadas:</strong> {report.stats.duplicidadesEvitadas} contatos interconectados.</li>
              <li><strong className="text-emerald-400">Total Tags Aplicadas:</strong> {report.stats.tagsAplicadas}</li>
              <li><strong className="text-amber-400">CPFs Inválidos Mantidos (Sinalizados):</strong> {report.stats.cpfsInvalidos}</li>
              <li><strong className="text-amber-400">E-mails Inválidos Mantidos:</strong> {report.stats.emailsInvalidos}</li>
              <li><strong className="text-emerald-400">Consolidado Total a ser Gravado:</strong> {report.finalContacts.length}</li>
            </ul>
          </div>

          {step === 3 && (
            <div className="flex justify-end gap-4 mt-auto border-t border-white/10 pt-4">
              <button
                onClick={() => setStep(1)}
                className="bg-transparent border border-white/20 text-gray-300 px-6 py-3 rounded font-oswald uppercase tracking-widest font-bold hover:bg-white/5 transition-colors"
                disabled={isProcessing}
              >
                Voltar e Reconfigurar
              </button>
              <button
                onClick={handleSaveToDatabase}
                className="bg-[#22c55e] hover:bg-green-600 text-white px-8 py-3 rounded font-oswald uppercase tracking-widest font-bold flex items-center gap-2 shadow-[0_0_15px_rgba(34,197,94,0.4)] disabled:opacity-50 transition-colors"
                disabled={isProcessing}
              >
                💾 Confirmar Gravação Total ({report.finalContacts.length})
              </button>
            </div>
          )}

          {step === 4 && (
             <div className="bg-green-500/10 border border-green-500/30 p-8 rounded-lg text-center mt-8">
                <div className="text-5xl mb-4">✔️</div>
                <h3 className="text-2xl font-oswald uppercase font-bold text-green-400 mb-2">Higienização e Gravação Concluídas!</h3>
                <p className="text-gray-300 font-barlow text-sm">
                  {report.totalGravados} contatos foram inseridos/atualizados com sucesso no CRM Contatos (`crm_contatos`). Todas as abas refletirão automaticamente a higienização dos canais e histórico.
                </p>
             </div>
          )}
        </div>
      )}
    </div>
  );
}
