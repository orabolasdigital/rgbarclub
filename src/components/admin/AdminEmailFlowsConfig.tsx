import React, { useState } from 'react';
import { AutomationsDashboard } from './automations/AutomationsDashboard';
import { AutomationsSettings } from './automations/AutomationsSettings';
import { AutomationsFlowEditor } from './automations/AutomationsFlowEditor';

const TABS = [
  'Dashboard', 'Fluxos', 'Eventos', 'Locação', 'Massagem', 'Barbearia', 'Loja', 'PDV', 
  'Voucher', 'Membros', 'Notificações', 'Modelos', 'Histórico', 'Configurações'
];

type FlowItem = { id: string, name: string, desc: string, icon: string, active: boolean };

const FLOWS_MOCK: Record<string, FlowItem[]> = {
  Eventos: [
    { id: 'ev_interesse', name: 'Interesse', desc: 'Iniciou compra, mas não finalizou.', icon: 'cursor-click', active: true },
    { id: 'ev_aprovada', name: 'Compra Aprovada', desc: 'Pagamento aprovado / voucher emitido.', icon: 'check-circle', active: true },
    { id: 'ev_abertura', name: 'Abertura', desc: 'Evento começa em breve.', icon: 'door-open', active: true },
    { id: 'ev_mudanca', name: 'Mudança', desc: 'Evento alterado ou cancelado.', icon: 'warning', active: true },
    { id: 'ev_avaliacao', name: 'Avaliação', desc: 'Fim do evento. Pedir review.', icon: 'star', active: true },
  ],
  Locação: [
    { id: 'loc_solicita', name: 'Solicitação', desc: 'Recebimento de solicitação no site.', icon: 'envelope', active: true },
    { id: 'loc_confirma', name: 'Confirmação', desc: '1 hora antes do agendamento.', icon: 'calendar-check', active: true },
    { id: 'loc_avaliacao', name: 'Avaliação', desc: 'Fim do evento/locação.', icon: 'star', active: true },
  ],
  Massagem: [
    { id: 'mas_solicita', name: 'Solicitação', desc: 'Recebimento de solicitação de massagem no site.', icon: 'envelope', active: true },
    { id: 'mas_confirma', name: 'Confirmação', desc: '1 hora antes do agendamento.', icon: 'calendar-check', active: true },
    { id: 'mas_avaliacao', name: 'Avaliação', desc: 'Feedback pós-atendimento.', icon: 'star', active: true },
  ],
  Barbearia: [
    { id: 'bar_solicita', name: 'Solicitação', desc: 'Recebimento de solicitação de barbearia no site.', icon: 'envelope', active: true },
    { id: 'bar_confirma', name: 'Confirmação', desc: '1 hora antes do agendamento.', icon: 'calendar-check', active: true },
    { id: 'bar_avaliacao', name: 'Avaliação', desc: 'Feedback pós-atendimento.', icon: 'star', active: true },
  ],
  Loja: [
    { id: 'loj_aprovada', name: 'Compra Aprovada', desc: 'Confirmação e prazo de entrega.', icon: 'shopping-bag', active: true },
    { id: 'loj_abandono', name: 'Carrinho Abandonado', desc: 'Lembrar 2h depois.', icon: 'shopping-cart', active: true },
    { id: 'loj_avaliacao', name: 'Avaliação', desc: 'Após prazo de entrega.', icon: 'star', active: true },
  ],
  PDV: [
    { id: 'pdv_cadastro', name: 'Cadastro Cliente', desc: 'Bem-vindo via entrada/balcão.', icon: 'user-plus', active: true },
    { id: 'pdv_fechamento', name: 'Fechamento Cliente', desc: 'Resumo da consumação na saída.', icon: 'receipt', active: true },
    { id: 'pdv_fatura', name: 'Faturamento Diário', desc: 'Fechamento do caixa para Admin.', icon: 'chart-bar', active: true },
    { id: 'pdv_estoque', name: 'Estoque Baixo', desc: 'Alerta diário de estoque.', icon: 'warning-octagon', active: true },
  ],
  Voucher: [
    { id: 'vou_cadastro', name: 'Cadastro', desc: 'Emissão de voucher R$30.', icon: 'ticket', active: true },
    { id: 'vou_existente', name: 'Cliente Existente', desc: 'Tentativa s/ direito ao benefício.', icon: 'prohibit', active: true },
    { id: 'vou_vence', name: 'Vencimento', desc: 'Aviso no dia do vencimento.', icon: 'clock', active: true },
  ],
  Membros: [
    { id: 'mem_inscricao', name: 'Inscrição', desc: 'Adesão ao CRM por qualquer via.', icon: 'users', active: true },
    { id: 'mem_bonus', name: 'Bônus', desc: 'Atualização de pontuação/milhas.', icon: 'medal', active: true },
  ],
  Notificações: [
    { id: 'not_resgate_vip', name: 'Resgate VIP', desc: 'Mensagem de Resgate do Voucher VIP (Fidelidade).', icon: 'star', active: true },
    { id: 'not_wpp', name: 'WhatsApp', desc: 'Entrada via WhatsApp.', icon: 'whatsapp-logo', active: true },
    { id: 'not_news', name: 'Newsletter', desc: 'Toda Terça p/ 500 mais ativos.', icon: 'newspaper', active: true },
    { id: 'not_blog', name: 'Blog', desc: 'Novo post publicado.', icon: 'article', active: true },
  ]
};

export function AdminEmailFlowsConfig({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<string>('Dashboard');
  const [editingFlow, setEditingFlow] = useState<{id: string, name: string} | null>(null);

  if (editingFlow) {
    return <AutomationsFlowEditor flowId={editingFlow.id} flowName={editingFlow.name} onBack={() => setEditingFlow(null)} />;
  }

  return (
    <div className="animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/10">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
            <h2 className="font-oswald text-3xl text-white uppercase tracking-wide">Automações</h2>
          </div>
          <p className="text-gray-400 font-barlow text-sm mt-2 max-w-3xl">
            Crie, edite e monitore fluxos automáticos de e-mail e marketing baseados no comportamento do cliente.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto gap-1 mb-8 hide-scrollbar bg-[#0A0A0A] p-1 border border-white/10 rounded">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 font-oswald uppercase tracking-widest text-xs whitespace-nowrap transition-colors rounded ${activeTab === tab ? 'bg-rg-orange text-black' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content Rendering */}
      <div>
         {activeTab === 'Dashboard' && <AutomationsDashboard />}
         
         {activeTab === 'Configurações' && <AutomationsSettings />}
         
         {(activeTab === 'Eventos' || activeTab === 'Locação' || activeTab === 'Massagem' || activeTab === 'Barbearia' || activeTab === 'Loja' || activeTab === 'PDV' || activeTab === 'Voucher' || activeTab === 'Membros' || activeTab === 'Notificações') && (
            <FlowCategoryList category={activeTab} flows={FLOWS_MOCK[activeTab]} onEdit={(id, name) => setEditingFlow({id, name})} />
         )}

         {activeTab === 'Fluxos' && (
            <div className="space-y-8 animate-in slide-in-from-bottom-4">
               {Object.keys(FLOWS_MOCK).map(cat => (
                 <div key={cat} className="space-y-4">
                    <h3 className="font-oswald text-white uppercase tracking-widest text-xl border-b border-white/10 pb-2">{cat}</h3>
                    <FlowCategoryList category={cat} flows={FLOWS_MOCK[cat]} onEdit={(id, name) => setEditingFlow({id, name})} hideTitle />
                 </div>
               ))}
            </div>
         )}

         {activeTab === 'Histórico' && (
            <div className="bg-[#0A0A0A] border border-white/10 p-6 animate-in slide-in-from-bottom-4">
               <h3 className="font-oswald uppercase text-white tracking-widest mb-6">Histórico Global de Envios</h3>
               <table className="w-full text-left border-collapse">
                 <thead>
                   <tr className="border-b border-white/10 text-xs font-oswald tracking-widest text-gray-500 uppercase">
                     <th className="py-3 px-2">Data/Hora</th>
                     <th className="py-3 px-2">Fluxo Origem</th>
                     <th className="py-3 px-2">Destinatário</th>
                     <th className="py-3 px-2">Assunto</th>
                     <th className="py-3 px-2">Status</th>
                   </tr>
                 </thead>
                 <tbody className="text-sm font-barlow text-gray-300">
                    {[1,2,3,4,5,6].map(i => (
                       <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="py-3 px-2 whitespace-nowrap text-xs text-gray-500">11/06/2026 14:0{i}</td>
                          <td className="py-3 px-2">PDV &gt; Faturamento</td>
                          <td className="py-3 px-2">admin@rgbarclub.com</td>
                          <td className="py-3 px-2">Fechamento Caixa #442</td>
                          <td className="py-3 px-2"><span className="text-[#ff4d00] text-xs uppercase font-oswald">Enviado</span></td>
                       </tr>
                    ))}
                 </tbody>
               </table>
               <div className="mt-4 flex justify-between items-center text-xs text-gray-500 font-oswald uppercase tracking-widest">
                  <span>Página 1 de 42</span>
                  <div className="flex gap-2">
                     <button className="px-3 py-1 border border-white/10 hover:text-white transition-colors">Anterior</button>
                     <button className="px-3 py-1 border border-white/10 hover:text-white transition-colors">Próxima</button>
                  </div>
               </div>
            </div>
         )}

         {activeTab === 'Modelos' && (
            <div className="space-y-6 animate-in slide-in-from-bottom-4">
               <div className="bg-[#0A0A0A] border border-white/10 p-6 flex items-center justify-between">
                  <div>
                    <h3 className="font-oswald uppercase text-white tracking-widest text-xl mb-1">Biblioteca de Modelos</h3>
                    <p className="text-gray-400 font-barlow text-sm">Modelos padrão gerados pela Inteligência Artificial. Edite o visual aqui para refletir em todos os envios.</p>
                  </div>
                  <div className="w-12 h-12 rounded bg-white/5 flex items-center justify-center text-rg-orange">
                     <i className="ph ph-paint-brush-broad text-2xl"></i>
                  </div>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.entries(FLOWS_MOCK).flatMap(([category, flows]) => 
                     flows.map(f => (
                        <div key={`model_${f.id}`} className="bg-black/50 border border-white/10 p-5 hover:border-rg-orange group transition-colors">
                           <div className="flex items-center gap-3 mb-4">
                              <i className={`ph ph-${f.icon} text-2xl text-gray-400 group-hover:text-rg-orange transition-colors`}></i>
                              <div>
                                 <h4 className="font-oswald text-white uppercase tracking-widest text-sm">{f.name}</h4>
                                 <p className="font-barlow text-[10px] text-gray-500 uppercase">{category}</p>
                              </div>
                           </div>
                           <div className="h-24 bg-[#111] border border-white/5 rounded relative overflow-hidden mb-4 opacity-50 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2">
                              {/* Miniature preview */}
                              <div className="w-8 h-2 bg-white/20 mb-2"></div>
                              <div className="w-16 h-2 bg-rg-orange/50 mb-1"></div>
                              <div className="w-20 h-1 bg-white/10 mb-1"></div>
                              <div className="w-20 h-1 bg-white/10 mb-2"></div>
                              <div className="w-12 h-3 bg-rg-orange mt-1"></div>
                           </div>
                           <button onClick={() => setEditingFlow({id: f.id, name: `${category} > ${f.name} (Modelo)`})} className="w-full py-2 bg-white/5 hover:bg-rg-orange hover:text-black transition-colors font-oswald uppercase tracking-widest text-xs border border-white/10 hover:border-rg-orange flex items-center justify-center gap-2">
                              <i className="ph ph-paint-brush"></i> Editar Visual Padrão
                           </button>
                        </div>
                     ))
                  )}
               </div>
            </div>
         )}
      </div>

    </div>
  );
}

function FlowCategoryList({ category, flows = [], hideTitle = false, onEdit }: { category: string, flows: FlowItem[], hideTitle?: boolean, onEdit: (id: string, name: string) => void }) {
  if (!flows.length) return null;
  return (
    <div className="animate-in slide-in-from-bottom-4">
       {!hideTitle && <h3 className="font-oswald text-rg-orange uppercase tracking-widest text-xl mb-4 border-b border-white/10 pb-2">{category}</h3>}
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {flows.map(f => (
             <div key={f.id} className="bg-[#0A0A0A] border border-white/10 p-5 hover:border-rg-orange group transition-colors flex flex-col justify-between">
                <div>
                   <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded bg-white/5 flex items-center justify-center text-white group-hover:text-rg-orange transition-colors">
                        <i className={`ph ph-${f.icon} text-xl`}></i>
                      </div>
                      <div className="flex items-center gap-2">
                         <span className="text-[10px] font-oswald uppercase text-[#ff4d00] tracking-widest">Ativo</span>
                         <div className="w-8 h-4 bg-green-500/20 rounded-full relative cursor-pointer">
                            <div className="w-4 h-4 bg-green-500 rounded-full absolute right-0"></div>
                         </div>
                      </div>
                   </div>
                   <h4 className="font-oswald text-white uppercase tracking-widest text-base mb-1">{f.name}</h4>
                   <p className="font-barlow text-gray-500 text-xs min-h-[32px]">{f.desc}</p>
                </div>
                <div className="mt-4 pt-4 border-t border-white/5 flex justify-between items-center">
                   <button onClick={() => onEdit(f.id, `${category} > ${f.name}`)} className="text-xs font-oswald uppercase tracking-widest text-gray-400 hover:text-rg-orange transition-colors flex items-center gap-1">
                      <i className="ph ph-sliders"></i> Configurar
                   </button>
                   <button onClick={() => onEdit(f.id, `${category} > ${f.name}`)} className="text-xs font-oswald uppercase tracking-widest text-gray-400 hover:text-[#ff4d00] transition-colors flex items-center gap-1">
                      <i className="ph ph-paint-brush"></i> Editar Visual
                   </button>
                </div>
             </div>
          ))}
       </div>
    </div>
  );
}