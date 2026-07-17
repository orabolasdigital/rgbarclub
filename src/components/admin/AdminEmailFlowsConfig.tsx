import React, { useState } from 'react';
import { AutomationsDashboard } from './automations/AutomationsDashboard';
import { AutomationsSettings } from './automations/AutomationsSettings';
import { AutomationsFlowEditor } from './automations/AutomationsFlowEditor';
import { Tabs } from '../ui/Tabs';
import { AdminHeader } from './ui/AdminHeader';

const TABS = [
  'Dashboard', 'Notificações', 'Eventos', 'Agendamentos', 'Loja', 'Balcão', 
  'Membros', 'Modelos', 'Configurações'
];

type FlowItem = { id: string, name: string, desc: string, icon: string, active: boolean };

export const FLOWS_MOCK: Record<string, FlowItem[]> = {
  Eventos: [
    { id: 'ev_interesse', name: 'Compra Pendente', desc: 'Gatilho: Cliente não conclui o pagamento | Título: [RG] Pendente - {evento}', icon: 'cursor-click', active: true },
    { id: 'ev_aprovada', name: 'Compra Aprovada', desc: 'Gatilho: Pagamento aprovado | Título: [RG] Aprovado - {evento}', icon: 'check-circle', active: true },
    { id: 'ev_abertura', name: 'Abertura Evento', desc: 'Gatilho: 1 hora antes | Título: [RG] Preparado? - {evento}', icon: 'door-open', active: true },
    { id: 'ev_mudanca', name: 'Mudança Evento', desc: 'Gatilho: Edição de informação | Título: [RG] Atenção - {evento}', icon: 'warning', active: true },
    { id: 'ev_avaliacao', name: 'Avaliação Evento', desc: 'Gatilho: 12 horas depois | Título: [RG] Curtiu? - {evento}', icon: 'star', active: true },
  ],
  Agendamentos: [
    { id: 'age_solicita', name: 'Solicitação', desc: 'Gatilho: Preenche formulário | Título: [RG] Solicitação - {serviço}', icon: 'envelope', active: true },
    { id: 'age_confirma', name: 'Confirmação', desc: 'Gatilho: 1 hora antes | Título: [RG] Confirmação - {serviço}', icon: 'calendar-check', active: true },
    { id: 'age_avaliacao', name: 'Avaliação', desc: 'Gatilho: 1 dia depois | Título: [RG] Avaliação - {serviço}', icon: 'star', active: true },
  ],
  Loja: [
    { id: 'loj_abandono', name: 'Interesse', desc: 'Gatilho: Não conclui a compra | Título: [RG] Pendente - {produto}', icon: 'shopping-cart', active: true },
    { id: 'loj_aprovada', name: 'Compra Aprovada', desc: 'Gatilho: Pagamento aprovado | Título: [RG] Aprovado - {produto}', icon: 'shopping-bag', active: true },
    { id: 'loj_preparado', name: 'Preparado?', desc: 'Gatilho: Em separação / Enviado | Título: [RG] Preparado? - {produto}', icon: 'package', active: true },
    { id: 'loj_avaliacao', name: 'Avaliação', desc: 'Gatilho: 1 dia depois da estimativa | Título: [RG] Curtiu? - {produto}', icon: 'star', active: true },
  ],
  Balcão: [
    { id: 'pdv_cadastro', name: 'Cadastro Cliente', desc: 'Gatilho: Cadastrado pela primeira vez no pdv | Título: [RG] Bem Vindo! - {nome cliente}', icon: 'user-plus', active: true },
    { id: 'pdv_fechamento', name: 'Fechamento Cliente', desc: 'Gatilho: Comanda fechada | Título: [RG] Curtiu? - {nome cliente}', icon: 'receipt', active: true },
  ],
  Membros: [
    { id: 'mem_inscricao', name: 'Inscrição', desc: 'Gatilho: Login no site | Título: [RG] Bem Vindo! - {nome cliente}', icon: 'users', active: true },
    { id: 'mem_bonus', name: 'Pontos Atualização', desc: 'Gatilho: Compra aprovada | Título: [RG] Junte e Ganhe - Você Ganhou Pontos!', icon: 'medal', active: true },
    { id: 'not_resgate_vip', name: 'Pontos Resgate', desc: 'Gatilho: Meta atingida | Título: [RG] Junte e Ganhe - Resgate!', icon: 'star', active: true },
    { id: 'vou_cadastro', name: 'Voucher Cadastro', desc: 'Gatilho: Cadastro 1ª vez aprovado | Título: [RG] Voucher - Primeira Vez', icon: 'ticket', active: true },
    { id: 'vou_existente', name: 'Voucher Existente', desc: 'Gatilho: Cadastro não aprovado | Título: [RG] Voucher - Safadinho!', icon: 'prohibit', active: true },
    { id: 'vou_vence', name: 'Voucher Vencimento', desc: 'Gatilho: 1 dia antes | Título: [RG] Voucher - Última Chance!', icon: 'clock', active: true },
    { id: 'vou_resgate', name: 'Voucher Resgate', desc: 'Gatilho: 90 dias após | Título: [RG] Voucher - Liberado!', icon: 'ticket', active: true },
    { id: 'not_news', name: 'Newsletter', desc: 'Gatilho: Seg/Ter p/ 800 clientes | Título: [RG] Programação da Semana {data}', icon: 'newspaper', active: true },
    { id: 'not_blog', name: 'Blog', desc: 'Gatilho: Mensal 1ª quarta | Título: [RG] Você viu isso?', icon: 'article', active: true },
  ],
  Notificações: [
    { id: 'n_ingresso', name: 'Ingresso Comprado', desc: 'Gatilho: Pagamento aprovado | Título: [RG] Novo Ingresso - {evento} - {nome cliente}', icon: 'ticket', active: true },
    { id: 'n_agendamento', name: 'Novo Agendamento', desc: 'Gatilho: Feito agendamento | Título: [RG] Novo Agendamento - {serviço} - {nome cliente}', icon: 'calendar-plus', active: true },
    { id: 'n_whatsapp', name: 'Novo Whatsapp', desc: 'Gatilho: Preenche formulário | Título: [RG] Novo Whatsapp - {assunto} - {nome cliente}', icon: 'whatsapp-logo', active: true },
    { id: 'n_loja', name: 'Nova Compra', desc: 'Gatilho: Pagamento aprovado | Título: [RG] Nova Compra - {produto} - {nome cliente}', icon: 'shopping-bag', active: true },
    { id: 'pdv_fatura', name: 'Relatório fechamento', desc: 'Gatilho: Caixa fechado | Título: [RG] Relatório fechamento - {data}', icon: 'chart-bar', active: true },
    { id: 'pdv_estoque', name: 'Estoque Diário', desc: 'Gatilho: Caixa fechado e atualizado | Título: [RG] Estoque Diário - {data}', icon: 'warning-octagon', active: true },
  ]
};

export function AdminEmailFlowsConfig({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<string>('Dashboard');
  const [editingFlow, setEditingFlow] = useState<{id: string, name: string} | null>(null);

  if (editingFlow) {
    return <AutomationsFlowEditor flowId={editingFlow.id} flowName={editingFlow.name} onBack={() => setEditingFlow(null)} />;
  }

  return (
    <div>
      <AdminHeader title="Automações" onBack={onBack} />

      {/* Tabs */}
      <div className="shrink-0 custom-scrollbar pb-2 mb-6">
         <Tabs 
            activeTab={activeTab} 
            onChange={(val) => setActiveTab(val)} 
            tabs={TABS.map(t => ({ id: t, label: t.toUpperCase() }))}
         />
      </div>

      {/* Content Rendering */}
      <div>

         {activeTab === 'Dashboard' && <AutomationsDashboard />}
         
         {activeTab === 'Configurações' && <AutomationsSettings />}
         
         {(activeTab === 'Eventos' || activeTab === 'Agendamentos' || activeTab === 'Loja' || activeTab === 'Balcão' || activeTab === 'Membros' || activeTab === 'Notificações') && (
            <FlowCategoryList category={activeTab} flows={FLOWS_MOCK[activeTab]} onEdit={(id, name) => setEditingFlow({id, name})} />
         )}

         {activeTab === 'Modelos' && (
            <div className="space-y-6">
               <div className="bg-[#0A0A0A] border border-white/10 p-6 flex items-center justify-between">
                  <div>
                    <h3 className="font-oswald uppercase text-white tracking-widest text-xl mb-1">Biblioteca de Modelos</h3>
                    <p className="text-gray-400 font-barlow text-sm">Modelos padrão gerados pela Inteligência Artificial. Edite o visual aqui para refletir em todos os envios.</p>
                  </div>
                  <div className="w-12 h-12 rounded bg-white/5 flex items-center justify-center text-[#ff4d00]">
                     <i className="ph ph-paint-brush-broad text-2xl"></i>
                  </div>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.entries(FLOWS_MOCK).flatMap(([category, flows]) => 
                     flows.map(f => (
                        <div key={`model_${f.id}`} className="bg-black/50 border border-white/10 p-5 hover:border-[#ff4d00] group transition-colors">
                           <div className="flex items-center gap-3 mb-4">
                              <i className={`ph ph-${f.icon} text-2xl text-gray-400 group-hover:text-[#ff4d00] transition-colors`}></i>
                              <div>
                                 <h4 className="font-oswald text-white uppercase tracking-widest text-sm">{f.name}</h4>
                                 <p className="font-barlow text-[10px] text-gray-500 uppercase">{category}</p>
                              </div>
                           </div>
                           <div className="h-24 bg-[#111] border border-white/5 rounded relative overflow-hidden mb-4 opacity-50 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2">
                              {/* Miniature preview */}
                              <div className="w-8 h-2 bg-white/20 mb-2"></div>
                              <div className="w-16 h-2 bg-[#ff4d00]/50 mb-1"></div>
                              <div className="w-20 h-1 bg-white/10 mb-1"></div>
                              <div className="w-20 h-1 bg-white/10 mb-2"></div>
                              <div className="w-12 h-3 bg-[#ff4d00] mt-1"></div>
                           </div>
                           <button onClick={() => setEditingFlow({id: f.id, name: `${category} > ${f.name} (Modelo)`})} className="w-full py-2 bg-white/5 hover:bg-[#ff4d00] hover:text-black transition-colors font-oswald uppercase tracking-widest text-xs border border-white/10 hover:border-[#ff4d00] flex items-center justify-center gap-2">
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
    <div>
       {!hideTitle && <h3 className="font-oswald text-[#ff4d00] uppercase tracking-widest text-xl mb-4 border-b border-white/10 pb-2">{category}</h3>}
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {flows.map(f => (
             <div key={f.id} className="bg-[#0A0A0A] border border-white/10 p-5 hover:border-[#ff4d00] group transition-colors flex flex-col justify-between">
                <div>
                   <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded bg-white/5 flex items-center justify-center text-white group-hover:text-[#ff4d00] transition-colors">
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
                   <button onClick={() => onEdit(f.id, `${category} > ${f.name}`)} className="text-xs font-oswald uppercase tracking-widest text-gray-400 hover:text-[#ff4d00] transition-colors flex items-center gap-1">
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