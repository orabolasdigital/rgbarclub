import React, { useState, useEffect } from 'react';
import { db } from '../../../lib/firebase';
import { doc, getDoc, setDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { FLOWS_MOCK, FlowItem } from '../AdminEmailFlowsConfig';

type AutomationsFlowEditorProps = {
  flowId: string;
  flowName: string;
  onBack: () => void;
};

export function AutomationsFlowEditor({ flowId, flowName, onBack }: AutomationsFlowEditorProps) {
  const [activeTab, setActiveTab] = useState<'config' | 'editor'>('config');
  const [tagOptions, setTagOptions] = useState<string[]>([]);
  const [triggerType, setTriggerType] = useState<string>('default');
  const [triggerTag, setTriggerTag] = useState<string>('');
  const [waitTime, setWaitTime] = useState<string>('Imediatamente');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [customHtml, setCustomHtml] = useState<string>('');
  
  // Real logs and metrics state
  const [disparoCount, setDisparoCount] = useState<number>(0);
  const [ultimoDisparo, setUltimoDisparo] = useState<string>('Nunca disparado');
  const [ultimoErro, setUltimoErro] = useState<string | null>(null);

  // Identify current flow metadata
  let currentFlow: FlowItem | undefined;
  let currentCategory = '';
  for (const category in FLOWS_MOCK) {
    const found = FLOWS_MOCK[category].find(f => f.id === flowId);
    if (found) {
      currentFlow = found;
      currentCategory = category;
      break;
    }
  }

  const isAdministrative = currentCategory === 'Notificações' || flowId === 'pdv_fatura' || flowId === 'pdv_estoque';

  useEffect(() => {
    // Determine default subject from FLOWS_MOCK or flow ID
    let defaultSubject = getDefaultSubject(flowId, currentFlow?.name || flowName);
    setEmailSubject(defaultSubject);
    if (currentFlow?.time) {
      setWaitTime(currentFlow.time);
    }

    const fetchFlowData = async () => {
      try {
        const { adminGet } = await import('../../../utils/adminApi');
        const data = await adminGet('email_flows', flowId);
        if (data) {
          if (data.emailSubject) setEmailSubject(data.emailSubject);
          if (data.triggerType) setTriggerType(data.triggerType);
          if (data.triggerTag) setTriggerTag(data.triggerTag);
          if (data.waitTime) setWaitTime(data.waitTime);
          if (data.active !== undefined) setIsActive(data.active);
          if (data.customHtml) setCustomHtml(data.customHtml);
        }
      } catch (e) {
        console.error('Error fetching flow config:', e);
      }
    };

    const fetchMetrics = async () => {
      try {
        const snap = await getDocs(collection(db, 'automation_logs'));
        let count = 0;
        let latestTime = '';
        let lastErr: string | null = null;

        snap.docs.forEach(d => {
          const lData = d.data();
          const fId = lData.flowId || lData.automationId;
          if (fId === flowId) {
            count++;
            const t = lData.timestamp || lData.createdAt || lData.dataHora;
            if (t && (!latestTime || new Date(t) > new Date(latestTime))) {
              latestTime = t;
            }
            if (lData.status === 'failed' || lData.error || lData.erro) {
              lastErr = lData.error || lData.erro || 'Falha no disparo';
            }
          }
        });

        setDisparoCount(count);
        if (latestTime) setUltimoDisparo(new Date(latestTime).toLocaleString('pt-BR'));
        setUltimoErro(lastErr);
      } catch (err) {
        console.error('Erro ao buscar métricas do fluxo:', err);
      }
    };

    fetchFlowData();
    fetchMetrics();
  }, [flowId]);

  useEffect(() => {
    fetchTags();
  }, []);

  const fetchTags = async () => {
    try {
      const { adminGet } = await import('../../../utils/adminApi');
      const data = await adminGet('crm_config', 'settings');
      if (data && data.tags) {
        setTagOptions(data.tags);
      }
    } catch(e) { console.error('Erro ao buscar tags no CRM', e); }
  };

  const handleSave = async () => {
    try {
      const { adminSave } = await import('../../../utils/adminApi');
      const result = await adminSave('email_flows', flowId, {
        triggerType,
        triggerTag,
        waitTime,
        emailSubject,
        active: isActive,
        customHtml: customHtml || null,
        updatedAt: new Date().toISOString()
      });
      if (!result.success) throw new Error(result.error);
      alert('Automação salva com sucesso!');
      onBack();
    } catch (e: any) {
      console.error(e);
      alert('Erro ao salvar fluxo: ' + (e.message || String(e)));
    }
  };

  const [testingEmail, setTestingEmail] = useState(false);

  const handleTestEmail = async () => {
    const defaultRecipient = isAdministrative ? "rgbarclubleather@gmail.com" : "ocristianogarcia@gmail.com";
    const target = prompt(`Digite o e-mail para envio de teste do fluxo "${currentFlow?.name || flowName}":`, defaultRecipient);
    if (!target) return;
    
    setTestingEmail(true);
    try {
      const adminUsername = sessionStorage.getItem("adminUsername") || "";
      const adminPassword = sessionStorage.getItem("adminPassword") || "";
      
      const template = getTemplateContent(flowId);
      
      const res = await fetch("/api/admin/automations/send-test-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Basic " + btoa(`${adminUsername}:${adminPassword}`)
        },
        body: JSON.stringify({
          to: target,
          subject: emailSubject || template.subject,
          htmlContent: generatePreviewHtml(template, flowId),
          flowId
        })
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Erro no envio.");
      
      alert(`E-mail de teste enviado com sucesso para ${target}!`);
    } catch (err: any) {
      console.error(err);
      alert("Falha ao enviar e-mail de teste: " + err.message);
    } finally {
      setTestingEmail(false);
    }
  };

  const templateContent = getTemplateContent(flowId);

  return (
    <div className="bg-[#0A0A0A] border border-white/10 flex flex-col h-[850px] animate-in slide-in-from-bottom-8 rounded-lg overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="flex justify-between items-center p-4 border-b border-white/10 shrink-0 bg-black/70">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="btn-admin-secondary flex items-center gap-1.5 text-xs font-oswald tracking-widest uppercase">
            <i className="ph ph-arrow-left text-lg"></i> Retornar
          </button>
          <div>
            <h3 className="font-oswald text-lg text-white uppercase tracking-wider leading-tight font-bold">{currentFlow?.name || flowName}</h3>
            <span className="text-xs text-[#ff4d00] font-barlow">Automação #{flowId} | Categoria: {currentCategory}</span>
          </div>
        </div>

        <div className="flex bg-black border border-white/10 p-1 rounded">
          <button 
            onClick={() => setActiveTab('config')}
            className={`px-4 py-1.5 text-xs font-oswald uppercase tracking-widest rounded transition-colors ${activeTab === 'config' ? 'bg-[#ff4d00] text-black font-bold' : 'text-gray-400 hover:text-white'}`}
          >
            1. Regras & Configurações
          </button>
          <button 
            onClick={() => setActiveTab('editor')}
            className={`px-4 py-1.5 text-xs font-oswald uppercase tracking-widest rounded transition-colors ${activeTab === 'editor' ? 'bg-[#ff4d00] text-black font-bold' : 'text-gray-400 hover:text-white'}`}
          >
            2. Visual & Template
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={handleTestEmail}
            disabled={testingEmail}
            className="border border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black transition-colors px-4 py-2 font-barlow tracking-widest text-xs uppercase font-bold disabled:opacity-50 flex items-center gap-1.5"
          >
            <i className="ph ph-paper-plane-tilt"></i>
            {testingEmail ? 'Enviando...' : 'Testar Envio'}
          </button>
          <button onClick={handleSave} className="bg-[#ff4d00] text-black hover:bg-[#ff6a2a] transition-colors px-5 py-2 font-barlow tracking-widest text-xs uppercase font-bold flex items-center gap-1.5">
            <i className="ph ph-check"></i> Salvar e Ativar
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        
        {activeTab === 'config' ? (
           <div className="flex-1 p-8 overflow-y-auto max-w-4xl mx-auto w-full space-y-6 custom-scrollbar">
               {/* 10 Campos de Visualização e Configuração */}
               <div className="bg-[#111] border border-white/10 p-6 rounded-lg space-y-4">
                  <div className="flex justify-between items-center border-b border-white/10 pb-3">
                     <div>
                        <h2 className="font-oswald font-bold text-xl text-white uppercase tracking-wider">{currentFlow?.name || flowName}</h2>
                        <p className="text-gray-400 font-barlow text-xs">Visão geral dos 10 parâmetros de configuração e auditoria desta automação.</p>
                     </div>
                     <div className="flex items-center gap-3">
                        <span className={`text-xs font-oswald uppercase tracking-widest font-bold ${isActive ? 'text-green-400' : 'text-gray-500'}`}>
                           {isActive ? 'Status: Ativo' : 'Status: Inativo'}
                        </span>
                        <div 
                           onClick={() => setIsActive(!isActive)}
                           className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors ${isActive ? 'bg-green-500/30' : 'bg-gray-700'}`}
                        >
                           <div className={`w-5 h-5 rounded-full absolute transition-all ${isActive ? 'bg-green-500 right-0' : 'bg-gray-400 left-0'}`}></div>
                        </div>
                     </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-barlow text-xs text-gray-300 pt-2">
                     <div className="bg-black/50 p-3 rounded border border-white/5">
                        <span className="font-oswald text-gray-500 uppercase text-[10px] tracking-wider block">Gatilho Oficial:</span>
                        <strong className="text-white">{currentFlow?.trigger || 'Definido no sistema'}</strong>
                     </div>
                     <div className="bg-black/50 p-3 rounded border border-white/5">
                        <span className="font-oswald text-gray-500 uppercase text-[10px] tracking-wider block">Tempo Previsto:</span>
                        <strong className="text-white">{waitTime || currentFlow?.time || 'Imediato'}</strong>
                     </div>
                     <div className="bg-black/50 p-3 rounded border border-white/5">
                        <span className="font-oswald text-gray-500 uppercase text-[10px] tracking-wider block">Destinatário:</span>
                        <strong className="text-[#ff4d00]">{currentFlow?.recipient || 'E-mail do Cliente'}</strong>
                     </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-barlow text-xs text-gray-300 pt-2 border-t border-white/5">
                     <div className="bg-black/50 p-3 rounded border border-white/5">
                        <span className="font-oswald text-gray-500 uppercase text-[10px] tracking-wider block">Total de Disparos:</span>
                        <strong className="text-white text-base font-bold">{disparoCount}</strong>
                     </div>
                     <div className="bg-black/50 p-3 rounded border border-white/5">
                        <span className="font-oswald text-gray-500 uppercase text-[10px] tracking-wider block">Último Disparo:</span>
                        <strong className="text-white">{ultimoDisparo}</strong>
                     </div>
                     <div className="bg-black/50 p-3 rounded border border-white/5">
                        <span className="font-oswald text-gray-500 uppercase text-[10px] tracking-wider block">Último Erro:</span>
                        <strong className={ultimoErro ? "text-red-400" : "text-green-400"}>
                           {ultimoErro ? `⚠️ ${ultimoErro}` : 'Nenhum erro registrado'}
                        </strong>
                     </div>
                  </div>
               </div>

               {/* Configurações Editáveis */}
               <div className="space-y-6 bg-[#111] border border-white/10 p-6 rounded-lg">
                  <h3 className="font-oswald text-sm uppercase text-[#ff4d00] tracking-widest border-b border-white/10 pb-2 font-bold">Ajustes de Disparo</h3>

                  <div>
                    <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Assunto do E-mail</label>
                    <input 
                      type="text" 
                      value={emailSubject}
                      onChange={e => setEmailSubject(e.target.value)}
                      className="w-full bg-black border border-white/20 p-3.5 text-white focus:border-[#ff4d00] outline-none font-barlow rounded text-sm" 
                      placeholder="Assunto padrão do e-mail..." 
                    />
                    <p className="text-[11px] text-gray-500 mt-1.5 font-barlow">
                      Variáveis aceitas: {"{evento}"}, {"{nome}"}, {"{codigo}"}, {"{data}"}, {"{horario}"}, {"{total}"}, {"{servico}"}, {"{produto}"}.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div>
                       <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Tempo de Espera</label>
                       <select 
                         value={waitTime}
                         onChange={e => setWaitTime(e.target.value)}
                         className="w-full bg-black border border-white/20 p-3.5 text-white focus:border-[#ff4d00] outline-none font-barlow rounded text-sm"
                       >
                          <option value="Imediato">Imediato</option>
                          <option value="1 hora">1 hora após abandono / gatilho</option>
                          <option value="1 hora antes">1 hora antes do evento / agendamento</option>
                          <option value="10 horas após">10 horas após encerramento</option>
                          <option value="No último dia">No último dia de validade</option>
                          <option value="Terça 09:00">Toda terça-feira às 09:00</option>
                       </select>
                     </div>

                     <div>
                       <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Condição de Disparo (CRM)</label>
                       <select 
                         value={triggerType} 
                         onChange={(e) => setTriggerType(e.target.value)}
                         className="w-full bg-black border border-white/20 p-3.5 text-white focus:border-[#ff4d00] outline-none font-barlow rounded text-sm"
                       >
                          <option value="default">Padrão do Sistema (Gatilho Oficial)</option>
                          <option value="tag_added">Adicional: Quando Tag for adicionada no CRM</option>
                          <option value="tag_removed">Adicional: Quando Tag for removida no CRM</option>
                       </select>
                     </div>
                  </div>

                  {triggerType !== 'default' && (
                    <div className="p-4 border border-white/10 bg-black rounded">
                       <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest text-[#ff4d00]">Tag no CRM</label>
                       <select 
                         value={triggerTag} 
                         onChange={(e) => setTriggerTag(e.target.value)}
                         className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm rounded"
                       >
                          <option value="">-- Selecione uma Tag --</option>
                          {tagOptions.map(tag => (
                            <option key={tag} value={tag}>{tag}</option>
                          ))}
                       </select>
                    </div>
                  )}

                  {isAdministrative && (
                    <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded text-xs font-barlow text-amber-200">
                      ℹ️ <strong>Destinatário Administrativo:</strong> Este e-mail é entregue para o e-mail oficial do clube (<code>rgbarclubleather@gmail.com</code>){flowId === 'pdv_fatura' ? ' com cópia para o Anderson (andergomes.sp@gmail.com)' : ''}.
                    </div>
                  )}
               </div>
           </div>
        ) : (
           <div className="flex-1 flex overflow-hidden">
               {/* Sidebar Components */}
               <div className="w-64 bg-black/80 border-r border-white/10 flex flex-col p-4 overflow-y-auto shrink-0 custom-scrollbar">
                  <h4 className="font-oswald text-xs uppercase tracking-widest text-gray-400 mb-3 font-bold">Variáveis Disponíveis</h4>
                  <div className="space-y-2">
                     <VarItem label="Cliente" vars={["{nome}", "{sobrenome}", "{email}", "{whatsapp}", "{documento}"]} />
                     <VarItem label="Evento / Agenda" vars={["{evento}", "{data}", "{horario}", "{local}", "{descricao}", "{link}"]} />
                     <VarItem label="Compra / PDV" vars={["{codigo}", "{valor}", "{total}", "{forma_pagamento}", "{itens}", "{desconto}"]} />
                     <VarItem label="Voucher / Fidelidade" vars={["{codigo}", "{validade}", "{pontos}", "{meta}", "{beneficio}"]} />
                  </div>

                  <h4 className="font-oswald text-xs uppercase tracking-widest text-gray-400 mb-3 mt-6 pt-4 border-t border-white/10 font-bold">Informações do Clube</h4>
                  <div className="text-[11px] font-barlow text-gray-500 space-y-1">
                     <p>• Logo oficial responsivo</p>
                     <p>• Endereço Vila Mariana - SP</p>
                     <p>• Botões oficiais Google Business</p>
                     <p>• Link direto de descadastro</p>
                  </div>
               </div>

               {/* Canvas Editor Preview */}
               <div className="flex-1 bg-[#151515] p-8 overflow-y-auto flex justify-center custom-scrollbar">
                <div className="bg-[#0A0A0A] border border-white/10 w-full max-w-[600px] shadow-2xl relative pb-10 rounded-lg">
                   <div className="bg-[#ff4d00] text-black px-4 py-1.5 text-center font-oswald text-xs uppercase tracking-widest font-bold">
                      Pré-visualização Oficial — RG Bar Club
                   </div>
                   
                   <div className="p-8 text-white font-sans space-y-6">
                      {/* Logo Header */}
                      <div className="text-center pb-4 border-b border-white/10">
                         <img src="/images/@rgbarclub-geral-logo.webp" alt="RG Bar Club" className="h-14 mx-auto mb-2" />
                      </div>

                      <div className="text-center">
                         <h1 className="text-xl font-bold font-oswald text-[#ff4d00] uppercase tracking-wider">{templateContent.title}</h1>
                         {emailSubject && <p className="text-xs text-gray-400 font-mono mt-1">Assunto: {emailSubject}</p>}
                      </div>

                      {/* Text Box */}
                      <div className="space-y-3 text-gray-300 leading-relaxed text-sm bg-black/40 p-4 rounded border border-white/5 font-barlow">
                         <p dangerouslySetInnerHTML={{ __html: templateContent.text1 }}></p>
                         <p className="whitespace-pre-line">{templateContent.text2}</p>
                      </div>

                      {/* Detail Box */}
                      {templateContent.details && templateContent.details.length > 0 && (
                        <div className="bg-[#111111] p-5 rounded border border-white/5">
                           <ul className="space-y-2.5 text-xs text-gray-400 font-barlow">
                             {templateContent.details.map((detail, idx) => (
                               <li key={idx} className={`flex justify-between ${idx !== templateContent.details.length - 1 ? 'border-b border-white/5 pb-2' : ''}`}>
                                  <span>{detail[0]}</span> <strong className="text-white">{detail[1]}</strong>
                               </li>
                             ))}
                           </ul>
                        </div>
                      )}

                      {/* Button */}
                      {templateContent.buttonText && (
                        <div className="text-center pt-2">
                           <a href="#" className="inline-block bg-[#ff4d00] text-black px-8 py-2.5 font-oswald font-bold uppercase tracking-widest text-xs rounded hover:bg-[#ff6a2a]">
                              {templateContent.buttonText}
                           </a>
                        </div>
                      )}
                      
                      {/* Standard Footer */}
                      <div className="border-t border-white/10 pt-6 mt-8 text-center text-xs text-gray-500 font-barlow space-y-1.5">
                         <p className="uppercase font-oswald text-gray-400 tracking-widest">RG Bar Club — O Único Foco em Fetiches e Naturismo</p>
                         <p>Rua Rio Grande, 33 - Vila Mariana | São Paulo - SP</p>
                         <p>rgbarclubleather@gmail.com | rgbarclub.com.br</p>
                      </div>
                   </div>
                </div>
             </div>
           </div>
        )}
      </div>
    </div>
  );
}

function VarItem({ label, vars }: { label: string, vars: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white/5 border border-white/10 rounded overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full text-left p-2 flex justify-between items-center text-xs font-oswald uppercase tracking-widest text-gray-300 hover:bg-white/5 font-semibold">
        {label} <i className={`ph ph-caret-${open ? 'up' : 'down'}`}></i>
      </button>
      {open && (
        <div className="p-2 bg-black/50 space-y-1">
          {vars.map(v => (
            <div key={v} className="bg-black border border-white/5 p-1 text-[10px] font-mono text-[#ff4d00]">
               {v}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function getDefaultSubject(flowId: string, flowName: string): string {
  switch (flowId) {
    case 'n_ingresso': return '[ADMIN] NOVO INGRESSO COMPRADO! - {evento}';
    case 'n_agendamento': return '[ADMIN] NOVO AGENDAMENTO! - {servico}';
    case 'n_whatsapp': return '[ADMIN] NOVO WHATSAPP! - {assunto}';
    case 'ev_interesse': return '[RG] Não perca seu lugar no evento {evento}!';
    case 'ev_aprovada': return '[RG] INGRESSO COMPRADO | {evento}';
    case 'ev_abertura': return '[RG] O RG abre em 1 hora! Prepare-se para {evento}';
    case 'ev_mudanca': return '[RG] AVISO IMPORTANTE: Mudança no evento {evento}';
    case 'ev_avaliacao': return '[RG] Como foi sua experiência no evento {evento}?';
    case 'age_solicita': return '[RG] Solicitação de Agendamento Recebida - {servico}';
    case 'age_confirma': return '[RG] Confirmação de Agendamento - {servico}';
    case 'age_avaliacao': return '[RG] Como foi seu atendimento de {servico}?';
    case 'loj_abandono': return '[RG] Não perca seus itens da Loja RG Bar Club!';
    case 'loj_aprovada': return '[RG] Compra Aprovada na Loja Oficial! Pedido #{codigo}';
    case 'loj_avaliacao': return '[RG] O que achou da sua compra na Loja RG?';
    case 'pdv_cadastro': return '[RG] Bem-vindo à Área de Membros do RG Bar Club!';
    case 'pdv_fechamento': return '[RG] Resumo do seu consumo - {evento}';
    case 'pdv_fatura': return '[RG] Fechamento de Caixa e Relatório Diário - {data}';
    case 'pdv_estoque': return '[RG] Fechamento e Conferência de Estoque - {data}';
    case 'mem_inscricao': return '[RG] Bem-vindo ao Clube! Conheça seus benefícios de Membro';
    case 'vou_cadastro': return '[RG] Seu Voucher de R$30 está liberado!';
    case 'vou_vence': return '[RG] ÚLTIMO DIA: Seu Voucher de R$30 vence hoje!';
    case 'mem_bonus': return '[RG] Atualização de Pontos e Fidelidade RG';
    case 'not_resgate_vip': return '[RG] PARABÉNS! Você conquistou um benefício VIP resgatável!';
    case 'not_news': return '[RG] PROGRAMAÇÃO DA SEMANA | {data_inicio} a {data_fim}';
    default: return `[RG] ${flowName}`;
  }
}

function getTemplateContent(flowId: string) {
  let title = '';
  let text1 = `Olá <strong>{nome}</strong>,`;
  let text2 = '';
  let details: string[][] = [];
  let buttonText = 'Acessar';
  let subject = getDefaultSubject(flowId, '');

  switch (flowId) {
    case 'n_ingresso':
      title = 'NOVO INGRESSO COMPRADO!';
      text1 = 'Notificação administrativa oficial do RG Bar Club.';
      text2 = 'Um novo ingresso antecipado foi comprado e aprovado com sucesso.';
      details = [
        ['Cliente:', '{nome} {sobrenome}'],
        ['E-mail:', '{email}'],
        ['WhatsApp:', '{whatsapp}'],
        ['Código do Ingresso:', '{codigo}'],
        ['Evento:', '{evento}'],
        ['Data do Evento:', '{data}'],
        ['Valor Pago:', 'R$ {valor}'],
        ['Forma de Pagamento:', '{forma_pagamento}'],
        ['Payment ID:', '{payment_id}']
      ];
      buttonText = 'Ver no Painel Admin';
      break;

    case 'n_agendamento':
      title = 'NOVO AGENDAMENTO RECEBIDO!';
      text1 = 'Notificação administrativa oficial de agendamento.';
      text2 = 'Uma nova solicitação de agendamento foi enviada pelo site.';
      details = [
        ['Solicitante:', '{nome} {sobrenome}'],
        ['WhatsApp:', '{whatsapp}'],
        ['E-mail:', '{email}'],
        ['Serviço:', '{servico}'],
        ['Data Solicitada:', '{data}'],
        ['Horário:', '{horario}'],
        ['Observações:', '{observacoes}'],
        ['Código/ID:', '{id}']
      ];
      buttonText = 'Gerenciar Agendamento';
      break;

    case 'n_whatsapp':
      title = 'NOVO FORMULÁRIO DE WHATSAPP!';
      text1 = 'Notificação administrativa de contato via WhatsApp.';
      text2 = 'O formulário de WhatsApp do site foi preenchido por um visitante.';
      details = [
        ['Nome:', '{nome}'],
        ['WhatsApp:', '{whatsapp}'],
        ['E-mail:', '{email}'],
        ['Assunto Selecionado:', '{assunto}'],
        ['Tipo:', '{tipo_cliente}'],
        ['Data e Hora:', '{data} {horario}'],
        ['Página de Origem:', '{origem}']
      ];
      buttonText = 'Abrir no WhatsApp';
      break;

    case 'ev_interesse':
      title = 'Não perca seu ingresso antecipado!';
      text2 = 'Notamos que você demonstrou interesse no evento <strong>{evento}</strong>. Esse evento está despertando bastante procura! Garanta seu ingresso antecipado antes que esgote.';
      details = [
        ['Evento:', '{evento}'],
        ['Data e Hora:', '{data} às {horario}'],
        ['Descrição:', '{descricao}']
      ];
      buttonText = 'Garantir Ingresso Agora';
      break;

    case 'ev_aprovada':
      title = 'Ingresso Comprado com Sucesso!';
      text2 = 'Seu pagamento foi confirmado! Apresente este e-mail ou o código abaixo na recepção do clube junto com um documento original com foto.\n\n⚠️ Evento exclusivo para o público masculino adulto (maiores de 18 anos).';
      details = [
        ['Código do Ingresso:', '{codigo}'],
        ['Evento:', '{evento}'],
        ['Data e Horário:', '{data} às {horario}'],
        ['Valor Pago:', 'R$ {valor}']
      ];
      buttonText = 'Ver Meus Ingressos';
      break;

    case 'ev_abertura':
      title = 'O RG abre em 1 hora!';
      text2 = 'O RG Bar Club abre suas portas em 1 hora! Já pode ir se preparando para curtir a noite do evento <strong>{evento}</strong>.\n\n{descricao}';
      details = [
        ['Evento:', '{evento}'],
        ['Horário de Abertura:', '{horario}'],
        ['Local:', 'Rua Rio Grande, 33 - Vila Mariana | SP']
      ];
      buttonText = 'Ver Informações do Evento';
      break;

    case 'ev_mudanca':
      title = 'Informação Importante sobre o Evento';
      text2 = 'Houve uma atualização relevante sobre o evento <strong>{evento}</strong>. Confira as informações atualizadas para planejar sua visita.';
      details = [
        ['Evento:', '{evento}'],
        ['Informação Anterior:', '{info_anterior}'],
        ['Nova Informação:', '{info_nova}'],
        ['Data / Horário:', '{data} às {horario}']
      ];
      buttonText = 'Acessar Link Atualizado';
      break;

    case 'ev_avaliacao':
      title = 'Como foi sua experiência no RG?';
      text2 = 'Agradecemos sua presença no evento <strong>{evento}</strong>! Sua opinião é fundamental para mantermos o melhor ambiente fetiche e naturista de São Paulo. Deixe sua avaliação rápida no Google!';
      details = [
        ['Evento:', '{evento}'],
        ['Tempo estimado:', 'Menos de 1 minuto']
      ];
      buttonText = 'Avaliar no Google';
      break;

    case 'age_solicita':
      title = 'Solicitação de Agendamento Recebida';
      text2 = 'Recebemos sua solicitação para o serviço <strong>{servico}</strong>. Nossa equipe entrará em contato para confirmar a disponibilidade do horário.';
      details = [
        ['Serviço:', '{servico}'],
        ['Data Solicitada:', '{data}'],
        ['Horário:', '{horario}'],
        ['Código da Solicitação:', '{id}']
      ];
      buttonText = 'Acompanhar Solicitação';
      break;

    case 'age_confirma':
      title = 'Agendamento Confirmado!';
      text2 = 'Seu agendamento para <strong>{servico}</strong> está confirmado! Este é também um lembrete para sua comodidade.';
      details = [
        ['Serviço:', '{servico}'],
        ['Data e Horário:', '{data} às {horario}'],
        ['Endereço:', 'Rua Rio Grande, 33 - Vila Mariana | SP'],
        ['Orientações:', '{orientacoes}']
      ];
      buttonText = 'Ver Detalhes';
      break;

    case 'age_avaliacao':
      title = 'Como foi seu atendimento?';
      text2 = 'Esperamos que seu atendimento de <strong>{servico}</strong> tenha sido excelente! Avalie nosso profissional e a estrutura no Google.';
      details = [
        ['Serviço:', '{servico}'],
        ['Data:', '{data}']
      ];
      buttonText = 'Avaliar no Google';
      break;

    case 'loj_abandono':
      title = 'Seus produtos continuam no carrinho!';
      text2 = 'Você iniciou uma compra na Loja Oficial RG Bar Club mas não concluiu o pagamento. Seus itens continuam reservados temporariamente!';
      details = [
        ['Produto:', '{produto}'],
        ['Valor:', 'R$ {valor}']
      ];
      buttonText = 'Concluir Minha Compra';
      break;

    case 'loj_aprovada':
      title = 'Compra Confirmada na Loja Oficial!';
      text2 = 'Seu pedido foi confirmado com sucesso e já está sendo preparado pela nossa equipe.';
      details = [
        ['Pedido:', '#{codigo}'],
        ['Itens:', '{itens}'],
        ['Valor Total:', 'R$ {total}'],
        ['Forma de Pagamento:', '{forma_pagamento}'],
        ['Tipo de Envio / Retirada:', '{frete_tipo}']
      ];
      buttonText = 'Acompanhar Pedido';
      break;

    case 'loj_avaliacao':
      title = 'O que achou dos seus produtos?';
      text2 = 'Sua compra foi entregue/retirada! Conte-nos o que achou da qualidade dos produtos e da experiência na Loja RG.';
      details = [
        ['Pedido:', '#{codigo}']
      ];
      buttonText = 'Avaliar Compra';
      break;

    case 'pdv_cadastro':
      title = 'Bem-vindo ao RG Bar Club!';
      text2 = 'Seu cadastro de membro foi realizado com sucesso em nosso balcão! Você agora pode acessar a área exclusiva de Membros para consultar seus ingressos, vouchers, pontuação e histórico.';
      details = [
        ['Acesso:', 'E-mail + CPF no portal'],
        ['Benefícios:', 'Ingressos, vouchers, fidelidade e premiações']
      ];
      buttonText = 'Acessar Área de Membros';
      break;

    case 'pdv_fechamento':
      title = 'Resumo da sua noite no RG Bar Club';
      text2 = 'Agradecemos sua visita! Abaixo está o comprovante detalhado e discreto de encerramento da sua comanda.';
      details = [
        ['Evento:', '{evento}'],
        ['Horário Entrada / Saída:', '{entrada} às {saida}'],
        ['Consumo e Itens:', '{itens}'],
        ['Total Pago:', 'R$ {total}'],
        ['Forma(s) de Pagamento:', '{forma_pagamento}']
      ];
      buttonText = 'Ver Meus Extratos';
      break;

    case 'pdv_fatura':
      title = 'Fechamento Oficial de Caixa / Evento';
      text1 = 'Relatório executivo oficial de fechamento de caixa.';
      text2 = 'O caixa do evento foi encerrado com sucesso. Confira o resumo operacional abaixo.';
      details = [
        ['Evento:', '{evento}'],
        ['Data:', '{data}'],
        ['Operador Responsável:', '{operador}'],
        ['Abertura / Fechamento:', '{abertura} / {fechamento}'],
        ['Total de Clientes:', '{clientes}'],
        ['Faturamento Total:', 'R$ {faturamento}'],
        ['Divergências:', '{divergencia}'],
        ['Status:', '{status}']
      ];
      buttonText = 'Acessar Painel Financeiro';
      break;

    case 'pdv_estoque':
      title = 'Fechamento e Conferência de Estoque';
      text1 = 'Relatório administrativo de controle de estoque.';
      text2 = 'A conferência periódica de estoque foi concluída. Resumo das movimentações:';
      details = [
        ['Data e Evento:', '{data} - {evento}'],
        ['Itens Vendidos:', '{itens_vendidos}'],
        ['Estoque Final:', '{estoque_final}'],
        ['Produtos em Baixa:', '{produtos_baixos}'],
        ['Produtos Zerados:', '{produtos_zerados}'],
        ['Responsável:', '{responsavel}']
      ];
      buttonText = 'Ver Relatório Completo';
      break;

    case 'mem_inscricao':
      title = 'Você agora é Membro do RG Bar Club!';
      text2 = 'Bem-vindo ao clube! Como membro cadastrado, você tem acesso exclusivo a benefícios reais:\n\n• Acompanhar ingressos e vouchers antecipados\n• Consultar pontuação do programa de fidelidade\n• Premiações e promoções exclusivas\n• Reservas de armários e agendamentos';
      details = [
        ['Acesso:', 'E-mail + CPF ou Google'],
        ['Status:', 'Membro Ativo']
      ];
      buttonText = 'Entrar na Área de Membros';
      break;

    case 'vou_cadastro':
      title = 'Seu Voucher de R$ 30 foi gerado!';
      text2 = 'Apresente seu código na recepção em sua primeira visita. Você tem <strong>7 dias</strong> para utilizar o benefício de consumo!';
      details = [
        ['Código do Voucher:', '{codigo}'],
        ['Valor de Consumo:', 'R$ 30,00'],
        ['Data de Emissão:', '{data_emissao}'],
        ['Válido até:', '{validade}']
      ];
      buttonText = 'Ver Meu Voucher';
      break;

    case 'vou_vence':
      title = 'Último dia para usar seu Voucher de R$ 30!';
      text2 = 'Atenção: seu voucher de consumo expira <strong>HOJE</strong>! Não perca a oportunidade de curtir a noite no RG Bar Club com este benefício.';
      details = [
        ['Código:', '{codigo}'],
        ['Valor:', 'R$ 30,00'],
        ['Expiração:', 'Hoje às 23:59']
      ];
      buttonText = 'Usar Meu Voucher Hoje';
      break;

    case 'mem_bonus':
      title = 'Atualização de Pontos e Fidelidade';
      text2 = 'Você acumulou novos pontos em sua conta! Confira seu progresso atualizado nas promoções de fidelidade ativas do clube.';
      details = [
        ['Promoção:', '{promocao}'],
        ['Pontos Atuais:', '{pontos}'],
        ['Meta Necessária:', '{meta}'],
        ['Falta para o Benefício:', '{restante}'],
        ['Prêmio:', '{beneficio}']
      ];
      buttonText = 'Consultar Meus Pontos';
      break;

    case 'not_resgate_vip':
      title = 'Você conquistou um benefício VIP!';
      text2 = 'Parabéns! Sua pontuação atingiu a meta da promoção de fidelidade. Seu benefício VIP está liberado para resgate.';
      details = [
        ['Promoção Conquistada:', '{promocao}'],
        ['Benefício:', '{beneficio}'],
        ['Código de Resgate:', '{codigo}'],
        ['Válido até:', '{validade}']
      ];
      buttonText = 'Resgatar Benefício VIP';
      break;

    case 'not_news':
      title = 'Programação Semanal do RG Bar Club';
      text2 = 'Confira os destaques da nossa programação desta semana! Garanta seu ingresso antecipado com desconto e evite filas.';
      details = [
        ['Período:', '{data_inicio} a {data_fim}'],
        ['Destaques:', 'Eventos Fetiche, Naturismo e Cruising'],
        ['Local:', 'Rua Rio Grande, 33 - Vila Mariana | SP']
      ];
      buttonText = 'Ver Programação Completa';
      break;

    default:
      title = 'Comunicado RG Bar Club';
      text2 = 'Mensagem automática do sistema.';
      buttonText = 'Acessar Site';
  }

  return { title, text1, text2, details, buttonText, subject };
}

function generatePreviewHtml(t: ReturnType<typeof getTemplateContent>, flowId: string): string {
  const detailsHtml = t.details.map(d => `
    <tr style="border-bottom: 1px solid #222;">
      <td style="padding: 8px 0; color: #888; font-size: 13px;">${d[0]}</td>
      <td style="padding: 8px 0; color: #fff; font-weight: bold; text-align: right; font-size: 13px;">${d[1]}</td>
    </tr>
  `).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"/></head>
    <body style="margin: 0; padding: 0; background-color: #000000; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #0a0a0a; border: 1px solid #222222; border-radius: 8px; overflow: hidden; color: #ffffff;">
        <div style="background-color: #000000; padding: 25px 20px; text-align: center; border-bottom: 2px solid #ff4d00;">
          <h2 style="color: #ff4d00; margin: 0; font-size: 24px; text-transform: uppercase; letter-spacing: 2px;">RG BAR CLUB</h2>
          <p style="color: #888888; font-size: 11px; margin: 5px 0 0 0; text-transform: uppercase; letter-spacing: 1px;">Leather, Rubber, Naturism & Cruising</p>
        </div>
        <div style="padding: 30px 25px;">
          <h1 style="color: #ffffff; font-size: 20px; margin-top: 0; text-transform: uppercase; letter-spacing: 1px; border-left: 3px solid #ff4d00; padding-left: 12px;">${t.title}</h1>
          <p style="color: #cccccc; font-size: 14px; line-height: 1.6;">${t.text1}</p>
          <p style="color: #cccccc; font-size: 14px; line-height: 1.6; white-space: pre-line;">${t.text2}</p>
          ${t.details.length > 0 ? `
          <div style="background-color: #111111; border: 1px solid #222222; border-radius: 6px; padding: 15px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              ${detailsHtml}
            </table>
          </div>` : ''}
          <div style="text-align: center; margin-top: 30px;">
            <a href="https://rgbarclub.com.br" style="background-color: #ff4d00; color: #000000; padding: 12px 28px; text-decoration: none; font-weight: bold; text-transform: uppercase; font-size: 13px; letter-spacing: 1px; border-radius: 4px; display: inline-block;">${t.buttonText}</a>
          </div>
        </div>
        <div style="background-color: #050505; padding: 20px; text-align: center; border-top: 1px solid #1a1a1a; font-size: 11px; color: #666666; line-height: 1.5;">
          <p style="margin: 0 0 5px 0; color: #888888; font-weight: bold;">RG BAR CLUB</p>
          <p style="margin: 0 0 5px 0;">Rua Rio Grande, 33 - Vila Mariana | São Paulo - SP</p>
          <p style="margin: 0;">WhatsApp: (11) 92525-6659 | rgbarclubleather@gmail.com</p>
        </div>
      </div>
    </body>
    </html>
  `;
}
