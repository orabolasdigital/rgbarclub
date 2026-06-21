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

interface AdminAuditoriaPaneProps {
  contacts: CRMContact[];
  refreshContacts: () => Promise<void>;
}

export function AdminAuditoriaPane({ contacts, refreshContacts }: AdminAuditoriaPaneProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'NOMES' | 'WHATSAPP' | 'EMAIL' | 'DATAS' | 'SUMMARY'>('SUMMARY');
  const [statusMessage, setStatusMessage] = useState('');

  // 1. Audit / Divergences Calculations
  const auditReport = useMemo(() => {
    const report = {
      total: contacts.length,
      incompleteNames: [] as CRMContact[],
      duplicatedWhatsApp: {} as Record<string, CRMContact[]>,
      duplicatedEmail: {} as Record<string, CRMContact[]>,
      missingDates: [] as CRMContact[],
      invalidEmails: [] as CRMContact[],
      totalDivergences: 0
    };

    // Helper map to track phone and email counts for duplicates
    const phoneGroups: Record<string, CRMContact[]> = {};
    const emailGroups: Record<string, CRMContact[]> = {};

    contacts.forEach(c => {
      // Name validation:
      const name = (c.nome || '').trim();
      const surname = (c.sobrenome || '').trim();
      const totalWords = `${name} ${surname}`.trim().split(/\s+/).filter(Boolean).length;
      if (!name || !surname || totalWords < 2) {
        report.incompleteNames.push(c);
      }

      // WhatsApp normalization and duplicate tracking
      if (c.whatsapp) {
        const stdWpp = standardizeWhatsApp(c.whatsapp);
        if (stdWpp) {
          if (!phoneGroups[stdWpp]) phoneGroups[stdWpp] = [];
          phoneGroups[stdWpp].push(c);
        }
      }

      // Email normalization and duplicate tracking
      if (c.email) {
        const stdEmail = standardizeEmail(c.email);
        if (stdEmail) {
          if (!emailGroups[stdEmail]) emailGroups[stdEmail] = [];
          emailGroups[stdEmail].push(c);

          // Invalid structure check
          if (!isBasicEmailValid(stdEmail)) {
            report.invalidEmails.push(c);
          }
        }
      }

      // Missing Dates check
      if (!c.createdAt) {
        report.missingDates.push(c);
      }
    });

    // Filter duplicates
    Object.entries(phoneGroups).forEach(([phone, list]) => {
      if (list.length > 1) {
        report.duplicatedWhatsApp[phone] = list;
      }
    });

    Object.entries(emailGroups).forEach(([email, list]) => {
      if (list.length > 1) {
        report.duplicatedEmail[email] = list;
      }
    });

    // Sum total warnings
    report.totalDivergences = 
      report.incompleteNames.length +
      Object.keys(report.duplicatedWhatsApp).length +
      Object.keys(report.duplicatedEmail).length +
      report.missingDates.length +
      report.invalidEmails.length;

    return report;
  }, [contacts]);

  // 2. Perform Automatic Database-wide Standardization
  const handleAutoStandardize = async () => {
    if (contacts.length === 0) return;
    const confirm = window.confirm(
      `Deseja iniciar a padronização automática de todos os ${contacts.length} contatos?\n\nEste processo irá:\n- Corrigir e capitalizar nomes e sobrenomes de forma limpa.\n- Remover conectores (de, da, do, des, dos).\n- Formatar e padronizar WhatsApp para formato nacional.\n- Colocar e-mails em caixa baixa.\n- Resolver datas de cadastro com base no histórico.\n\nNenhum contato será apagado.`
    );
    if (!confirm) return;

    setIsProcessing(true);
    setStatusMessage('Iniciando processamento...');

    try {
      let batch = writeBatch(db);
      let count = 0;
      let updatedCount = 0;

      for (const contact of contacts) {
        if (!contact.id) continue;

        // Standardize Name & Surname
        let originalFullName = `${contact.nome || ''} ${contact.sobrenome || ''}`.trim();
        if (!originalFullName) {
          originalFullName = 'Contato Sem Nome';
        }
        const { nome, sobrenome } = standardizeNameAndSurname(originalFullName);

        // Standardize WhatsApp
        const whatsapp = standardizeWhatsApp(contact.whatsapp);

        // Standardize Email
        const email = standardizeEmail(contact.email);

        // Standardize Documento
        const documento = contact.documento ? contact.documento.trim().replace(/\D/g, '') : '';

        // Resolve CreatedAt Date
        let resolvedCreatedAt = contact.createdAt || null;
        if (!resolvedCreatedAt) {
          // Look in history
          if (contact.historico && contact.historico.length > 0) {
            let earliestStr = '';
            for (const h of contact.historico) {
              if (h.date) {
                if (!earliestStr || h.date < earliestStr) {
                  earliestStr = h.date;
                }
              }
            }
            if (earliestStr) {
              resolvedCreatedAt = new Date(earliestStr);
            }
          }
          // If still null, try alternative fields or use imports fallback date
          if (!resolvedCreatedAt) {
            resolvedCreatedAt = contact.importDate ? new Date(contact.importDate) : new Date();
          }
        }

        // Prepare updates block
        const updates: Record<string, any> = {
          nome,
          sobrenome,
          whatsapp,
          email,
          documento,
          updatedAt: serverTimestamp()
        };

        if (resolvedCreatedAt) {
          updates.createdAt = resolvedCreatedAt;
        }

        // Apply to Firestore update batch
        const contactRef = doc(db, 'crm_contatos', contact.id);
        batch.update(contactRef, updates);

        count++;
        updatedCount++;

        // Commit in chunks of 300 to bypass Firestore limits safely
        if (count >= 300) {
          setStatusMessage(`Processando lote: ${updatedCount} contatos atualizados...`);
          await batch.commit();
          batch = writeBatch(db);
          count = 0;
        }
      }

      if (count > 0) {
        await batch.commit();
      }

      setStatusMessage(`Sucesso! Todos os ${updatedCount} contatos da base foram perfeitamente padronizados.`);
      await refreshContacts();
      setTimeout(() => setStatusMessage(''), 5000);
    } catch (error: any) {
      console.error('Error standardizing data:', error);
      alert('Erro durante a padronização da base: ' + (error.message || String(error)));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-6 p-6 rounded-lg bg-[#0e0c1a] border border-white/5 text-white animate-in fade-in duration-300" id="admin-auditoria-panel">
      {/* 3D Giant Emoji Cover Banner */}
      <div className="flex flex-col md:flex-row items-center gap-6 justify-between bg-[#0e0c1a] rounded-lg p-6 border border-[#f22288]/20 shadow-[0_4px_20px_rgba(242,34,136,0.15)]">
        <div className="flex items-center gap-4">
          <span className="text-5xl select-none" role="img" aria-label="Auditoria">🔍</span>
          <div>
            <h2 className="font-sans font-extrabold text-2xl tracking-tight text-white flex items-center gap-2">
              Auditoria de Dados <span className="text-xs bg-[#f22288]/20 text-[#f22288] border border-[#f22288]/40 px-2 py-0.5 rounded font-mono font-bold">V1.0</span>
            </h2>
            <p className="font-barlow text-sm text-gray-400 mt-1 max-w-xl">
              Monitore a consistência de contatos do CRM. Identifique instantaneamente telefones duplicados, e-mails incorretos, nomes sem sobrenome e datas nulas. Corrija tudo em lote com um único clique.
            </p>
          </div>
        </div>

        <button
          disabled={isProcessing || contacts.length === 0}
          onClick={handleAutoStandardize}
          className="relative px-6 py-3 font-sans font-bold bg-[#f22288] hover:bg-[#f22288]/80 select-none text-white rounded-md cursor-pointer transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-sm uppercase tracking-wider flex items-center gap-2 shadow-[0_4px_15px_rgba(255,77,0,0.3)] hover:scale-[1.02]"
        >
          {isProcessing ? (
            <>
              <span className="animate-spin text-sm">🔄</span>
              Processando...
            </>
          ) : (
            <>
              🚀 Aplicar Padronização Automática
            </>
          )}
        </button>
      </div>

      {statusMessage && (
        <div className="bg-[#f22288]/10 border border-[#f22288]/30 px-4 py-3 rounded text-sm text-white font-barlow animate-bounce flex items-center gap-2 select-none">
          <span className="text-base">✨</span>
          {statusMessage}
        </div>
      )}

      {/* Analytics Bento Grid Card Indicators */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div 
          onClick={() => setActiveSubTab('SUMMARY')}
          className={`cursor-pointer group flex flex-col justify-between p-4 rounded-lg border transition-all duration-300 ${activeSubTab === 'SUMMARY' ? 'bg-[#594aa1]/35 border-[#f22288] shadow-[0_0_15px_rgba(255,77,0,0.1)]' : 'bg-[#141226] border-white/5 hover:border-white/20'}`}
        >
          <div className="flex justify-between items-center">
            <span className="text-2xl select-none" role="img" aria-label="Registros">📊</span>
            <span className="font-sans font-bold text-xs text-gray-400 group-hover:text-white transition-colors">GERAL</span>
          </div>
          <div className="mt-4">
            <h4 className="font-barlow text-xs text-gray-400 uppercase tracking-wider">Total Analisado</h4>
            <p className="font-sans font-extrabold text-2xl text-white mt-1">{auditReport.total}</p>
          </div>
        </div>

        <div 
          onClick={() => setActiveSubTab('NOMES')}
          className={`cursor-pointer group flex flex-col justify-between p-4 rounded-lg border transition-all duration-300 ${activeSubTab === 'NOMES' ? 'bg-[#0e0c1a] border-[#f22288] shadow-[0_0_15px_rgba(255,77,0,0.1)]' : 'bg-[#0e0c1a]/50 border-white/5 hover:border-white/20'}`}
        >
          <div className="flex justify-between items-center">
            <span className="text-2xl select-none" role="img" aria-label="Nomes">👤</span>
            <span className={`font-sans font-bold text-xs px-2 py-0.5 rounded ${auditReport.incompleteNames.length > 0 ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
              {auditReport.incompleteNames.length > 0 ? 'ALERTA' : 'OK'}
            </span>
          </div>
          <div className="mt-4">
            <h4 className="font-barlow text-xs text-gray-400 uppercase tracking-wider">Nome Incompleto</h4>
            <p className="font-sans font-extrabold text-2xl text-amber-400 mt-1">{auditReport.incompleteNames.length}</p>
          </div>
        </div>

        <div 
          onClick={() => setActiveSubTab('WHATSAPP')}
          className={`cursor-pointer group flex flex-col justify-between p-4 rounded-lg border transition-all duration-300 ${activeSubTab === 'WHATSAPP' ? 'bg-[#0e0c1a] border-[#f22288] shadow-[0_0_15px_rgba(255,77,0,0.1)]' : 'bg-[#0e0c1a]/50 border-white/5 hover:border-white/20'}`}
        >
          <div className="flex justify-between items-center">
            <span className="text-2xl select-none" role="img" aria-label="WhatsApp">📱</span>
            <span className={`font-sans font-bold text-xs px-2 py-0.5 rounded ${Object.keys(auditReport.duplicatedWhatsApp).length > 0 ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
              {Object.keys(auditReport.duplicatedWhatsApp).length > 0 ? 'DUPLICADOS' : 'OK'}
            </span>
          </div>
          <div className="mt-4">
            <h4 className="font-barlow text-xs text-gray-400 uppercase tracking-wider">Whats Duplicados</h4>
            <p className="font-sans font-extrabold text-2xl text-amber-400 mt-1">{Object.keys(auditReport.duplicatedWhatsApp).length}</p>
          </div>
        </div>

        <div 
          onClick={() => setActiveSubTab('EMAIL')}
          className={`cursor-pointer group flex flex-col justify-between p-4 rounded-lg border transition-all duration-300 ${activeSubTab === 'EMAIL' ? 'bg-[#0e0c1a] border-[#f22288] shadow-[0_0_15px_rgba(255,77,0,0.1)]' : 'bg-[#0e0c1a]/50 border-white/5 hover:border-white/20'}`}
        >
          <div className="flex justify-between items-center">
            <span className="text-2xl select-none" role="img" aria-label="Email">✉️</span>
            <span className={`font-sans font-bold text-xs px-2 py-0.5 rounded ${Object.keys(auditReport.duplicatedEmail).length > 0 || auditReport.invalidEmails.length > 0 ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
              {Object.keys(auditReport.duplicatedEmail).length > 0 || auditReport.invalidEmails.length > 0 ? 'ALERTA' : 'OK'}
            </span>
          </div>
          <div className="mt-4">
            <h4 className="font-barlow text-xs text-gray-400 uppercase tracking-wider">Divergências E-mail</h4>
            <p className="font-sans font-extrabold text-2xl text-amber-400 mt-1">
              {Object.keys(auditReport.duplicatedEmail).length + auditReport.invalidEmails.length}
            </p>
          </div>
        </div>

        <div 
          onClick={() => setActiveSubTab('DATAS')}
          className={`cursor-pointer group flex flex-col justify-between p-4 rounded-lg border transition-all duration-300 ${activeSubTab === 'DATAS' ? 'bg-[#0e0c1a] border-[#f22288] shadow-[0_0_15px_rgba(255,77,0,0.1)]' : 'bg-[#0e0c1a]/50 border-white/5 hover:border-white/20'}`}
        >
          <div className="flex justify-between items-center">
            <span className="text-2xl select-none" role="img" aria-label="Datas">📅</span>
            <span className={`font-sans font-bold text-xs px-2 py-0.5 rounded ${auditReport.missingDates.length > 0 ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
              {auditReport.missingDates.length > 0 ? 'IMPACTADO' : 'OK'}
            </span>
          </div>
          <div className="mt-4">
            <h4 className="font-barlow text-xs text-gray-400 uppercase tracking-wider">Data Ausente</h4>
            <p className="font-sans font-extrabold text-2xl text-amber-400 mt-1">{auditReport.missingDates.length}</p>
          </div>
        </div>
      </div>

      {/* Report Tables Section */}
      <div className="flex-1 bg-[#0e0c1a]/60 border border-white/5 p-5 rounded-lg flex flex-col min-h-[400px]">
        {/* Sub-tab Info Title */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
          <h3 className="font-sans font-bold text-lg text-white flex items-center gap-2 select-none">
            {activeSubTab === 'SUMMARY' && <>📊 Diagnóstico Geral de Qualidade</>}
            {activeSubTab === 'NOMES' && <>👤 Alertas de Nome Incompleto ({auditReport.incompleteNames.length})</>}
            {activeSubTab === 'WHATSAPP' && <>📱 Telefones Duplicados ({Object.keys(auditReport.duplicatedWhatsApp).length})</>}
            {activeSubTab === 'EMAIL' && <>✉️ E-mails Duplicados e Inválidos ({Object.keys(auditReport.duplicatedEmail).length + auditReport.invalidEmails.length})</>}
            {activeSubTab === 'DATAS' && <>📅 Cadastros Sem Data de Registro ({auditReport.missingDates.length})</>}
          </h3>
          <span className="text-xs text-gray-400 font-mono tracking-wider">Não excluímos registros. Somente sinalização e padronização.</span>
        </div>

        {/* Content list body */}
        <div className="flex-1 overflow-y-auto max-h-[500px] pr-2 custom-scrollbar">
          {activeSubTab === 'SUMMARY' && (
            <div className="space-y-6">
              <div className="p-4 rounded-lg bg-[#ffffff]/5 border border-white/10 flex flex-col gap-4 font-barlow text-gray-300">
                <p className="text-sm">
                  A auditoria de dados analisa toda a integridade da base de contatos unificada do ecossistema Orabolas (CRM, WhatsApp, Ingressos, Vouchers, e PDV).
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                  <div className="bg-[#050505]/40 p-4 rounded border border-white/5">
                    <h5 className="font-sans font-bold text-white text-sm mb-2 select-none">📊 Saúde da Base</h5>
                    <ul className="space-y-2 text-xs">
                      <li className="flex justify-between border-b border-white/5 pb-1">
                        <span>Total de Contatos:</span>
                        <strong className="text-white">{auditReport.total}</strong>
                      </li>
                      <li className="flex justify-between border-b border-white/5 pb-1">
                        <span>Nome e Sobrenome Corretos:</span>
                        <strong className="text-emerald-400">
                          {auditReport.total - auditReport.incompleteNames.length}
                        </strong>
                      </li>
                      <li className="flex justify-between border-b border-white/5 pb-1">
                        <span>Contatos sem duplicidade de Whats:</span>
                        <strong className="text-emerald-400">
                          {auditReport.total - Number(Object.values(auditReport.duplicatedWhatsApp).reduce((acc: number, curr: any) => acc + (curr?.length || 0), 0))}
                        </strong>
                      </li>
                    </ul>
                  </div>

                  <div className="bg-[#050505]/40 p-4 rounded border border-white/5">
                    <h5 className="font-sans font-bold text-white text-sm mb-2 select-none">⚠️ Pendências Encontradas</h5>
                    <ul className="space-y-2 text-xs">
                      <li className="flex justify-between border-b border-white/5 pb-1">
                        <span>Nomes sem Sobrenome:</span>
                        <strong className="text-amber-400">{auditReport.incompleteNames.length}</strong>
                      </li>
                      <li className="flex justify-between border-b border-white/5 pb-1">
                        <span>Conflitos de WhatsApp Repetido:</span>
                        <strong className="text-amber-400">{Object.keys(auditReport.duplicatedWhatsApp).length} grupos</strong>
                      </li>
                      <li className="flex justify-between border-b border-white/5 pb-1">
                        <span>Conflitos de E-mail Repetido:</span>
                        <strong className="text-amber-400">{Object.keys(auditReport.duplicatedEmail).length} grupos</strong>
                      </li>
                      <li className="flex justify-between border-b border-white/5 pb-1">
                        <span>E-mails con formato inválido:</span>
                        <strong className="text-amber-400">{auditReport.invalidEmails.length}</strong>
                      </li>
                      <li className="flex justify-between border-b border-white/5 pb-1">
                        <span>Cadastros sem Data:</span>
                        <strong className="text-amber-400">{auditReport.missingDates.length}</strong>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="bg-[#0e0c1a]/40 p-4 border border-[#f22288]/30 rounded-lg flex items-start gap-3">
                <span className="text-2xl select-none">💡</span>
                <div className="font-barlow text-xs text-gray-300">
                  <h4 className="font-sans font-bold text-[#f22288] mb-1 uppercase tracking-wider select-none">Dica Importante</h4>
                  Os canais de aquisição sincronizam em tempo real. Novos contatos capturados pelo formulário de WhatsApp, site, PDV ou Voucher já passam pelo filtro de normalização automático do sistema. Use o botão no topo para corrigir registros legados ou importados de planilhas.
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'NOMES' && (
            <div className="space-y-3">
              {auditReport.incompleteNames.length === 0 ? (
                <p className="text-emerald-400 text-sm font-barlow text-center py-8 select-none">✨ Nenhum nome incompleto ou sem sobrenome identificado!</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-gray-400 font-sans uppercase tracking-wider">
                        <th className="py-2 px-3">Nome Atual</th>
                        <th className="py-2 px-3">Sobrenome Atual</th>
                        <th className="py-2 px-3">Canais</th>
                        <th className="py-2 px-3">Formatado Automático Sugerido</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditReport.incompleteNames.map((c, i) => {
                        const original = `${c.nome || ''} ${c.sobrenome || ''}`.trim();
                        const sdt = standardizeNameAndSurname(original);
                        return (
                          <tr key={c.id || i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                            <td className="py-2.5 px-3 font-mono text-gray-200">{c.nome || <span className="text-red-500 italic">Vazio</span>}</td>
                            <td className="py-2.5 px-3 font-mono text-gray-200">{c.sobrenome || <span className="text-red-500 italic">Vacio</span>}</td>
                            <td className="py-2.5 px-3 text-gray-400">{(c.canais || []).join(', ')}</td>
                            <td className="py-2.5 px-3 text-emerald-400 font-bold">{sdt.nome} {sdt.sobrenome}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeSubTab === 'WHATSAPP' && (
            <div className="space-y-6">
              {Object.keys(auditReport.duplicatedWhatsApp).length === 0 ? (
                <p className="text-emerald-400 text-sm font-barlow text-center py-8 select-none">✨ Nenhum celular duplicado encontrado na base ativa!</p>
              ) : (
                Object.entries(auditReport.duplicatedWhatsApp).map(([phone, list], idx) => {
                  const itemsList = list as any[];
                  return (
                    <div key={phone + idx} className="bg-[#050505]/30 border border-white/10 rounded p-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-mono text-sm font-bold text-[#f22288]">📱 WhatsApp: {phone}</span>
                        <span className="text-[10px] bg-amber-500/20 text-amber-500 font-bold font-mono px-2 py-0.5 rounded uppercase select-none">
                          {itemsList.length} Contatos Compartilham
                        </span>
                      </div>
                      <div className="space-y-1 pl-4 border-l border-[#f22288]/40">
                        {itemsList.map((c, subI) => (
                          <p key={c.id || subI} className="text-xs font-barlow text-gray-300">
                            - <strong className="text-white">{c.nome} {c.sobrenome || ''}</strong> ({c.email || 'sem e-mail'}) 
                            <span className="text-gray-500 ml-2">[{ (c.canais || []).join(', ') }]</span>
                          </p>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeSubTab === 'EMAIL' && (
            <div className="space-y-6">
              {Object.keys(auditReport.duplicatedEmail).length === 0 && auditReport.invalidEmails.length === 0 ? (
                <p className="text-emerald-400 text-sm font-barlow text-center py-8 select-none">✨ Nenhum e-mail duplicado ou formato inválido identificado!</p>
              ) : (
                <>
                  {/* Duplicated block */}
                  {Object.keys(auditReport.duplicatedEmail).length > 0 && (
                    <div className="space-y-4">
                      <h4 className="font-sans font-bold text-sm text-[#f22288] uppercase tracking-wider select-none">Emails Repetidos</h4>
                      {Object.entries(auditReport.duplicatedEmail).map(([email, list], idx) => {
                        const itemsList = list as any[];
                        return (
                          <div key={email + idx} className="bg-[#050505]/30 border border-white/10 rounded p-4">
                            <div className="flex justify-between items-center mb-2">
                              <span className="font-mono text-sm font-bold text-[#f22288]">✉️ Email: {email}</span>
                              <span className="text-[10px] bg-amber-500/20 text-amber-500 font-bold font-mono px-2 py-0.5 rounded uppercase select-none">
                                {itemsList.length} Contatos Compartilham
                              </span>
                            </div>
                            <div className="space-y-1 pl-4 border-l border-[#f22288]/40">
                              {itemsList.map((c, subI) => (
                                <p key={c.id || subI} className="text-xs font-barlow text-gray-300">
                                  - <strong className="text-white">{c.nome} {c.sobrenome || ''}</strong> ({c.whatsapp || 'sem whats'})
                                  <span className="text-gray-500 ml-2">[{ (c.canais || []).join(', ') }]</span>
                                </p>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Invalid formats */}
                  {auditReport.invalidEmails.length > 0 && (
                    <div className="space-y-4 pt-4 border-t border-white/10">
                      <h4 className="font-sans font-bold text-sm text-[#f22288] uppercase tracking-wider select-none">Emails com Erro de Estrutura</h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-white/10 text-gray-400 font-sans uppercase tracking-wider">
                              <th className="py-2 px-3">Contato</th>
                              <th className="py-2 px-3">E-mail Regitado</th>
                              <th className="py-2 px-3">Diagnóstico</th>
                            </tr>
                          </thead>
                          <tbody>
                            {auditReport.invalidEmails.map((c, i) => (
                              <tr key={c.id || i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                                <td className="py-2 px-3 font-medium text-white">{c.nome} {c.sobrenome || ''}</td>
                                <td className="py-2 px-3 font-mono text-red-400">{c.email}</td>
                                <td className="py-2 px-3 text-gray-400 italic">Formato inválido (falta @ ou extensão .com/etc)</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeSubTab === 'DATAS' && (
            <div className="space-y-3">
              {auditReport.missingDates.length === 0 ? (
                <p className="text-emerald-400 text-sm font-barlow text-center py-8 select-none">✨ Todos os contatos possuem data de cadastro configurada!</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-gray-400 font-sans uppercase tracking-wider">
                        <th className="py-2 px-3">Contato</th>
                        <th className="py-2 px-3">WhatsApp</th>
                        <th className="py-2 px-3">Email</th>
                        <th className="py-2 px-3">Canais</th>
                        <th className="py-2 px-3">Data Recomendada Resolvida</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditReport.missingDates.map((c, i) => {
                        let suggestedDate = 'Data Importação / Now';
                        if (c.historico && c.historico.length > 0 && c.historico[0].date) {
                          suggestedDate = new Date(c.historico[0].date).toLocaleDateString();
                        } else if (c.importDate) {
                          suggestedDate = new Date(c.importDate).toLocaleDateString();
                        }
                        return (
                          <tr key={c.id || i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                            <td className="py-2.5 px-3 font-medium text-white">{c.nome} {c.sobrenome || ''}</td>
                            <td className="py-2.5 px-3 font-mono text-gray-300">{c.whatsapp || '-'}</td>
                            <td className="py-2.5 px-3 font-mono text-gray-300">{c.email || '-'}</td>
                            <td className="py-2.5 px-3 text-gray-400">{(c.canais || []).join(', ')}</td>
                            <td className="py-2.5 px-3 text-amber-400 font-bold">{suggestedDate}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
