import React, { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Button } from '../ui/Button';
import { adminSave } from '../../utils/adminApi';

export function AdminEventDetailsConfig({ 
  onBack, 
  onRegisterSave, 
  onRegisterSaving 
}: { 
  onBack: () => void; 
  onRegisterSave?: (saveFn: () => Promise<void>) => void; 
  onRegisterSaving?: (saving: boolean) => void; 
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    includedList: 'Armário individual com chave\nBanho quente com sabonete\nPreservativos e gel lubrificante',
    notIncludedList: 'Aluguel de Toalha e Chinelo\nBebidas e Combos no Bar\nToys e acessórios na loja',
    structureList: 'Bar e Área Social\nLounge Privê (Escuro)\nArena Sling & Cruz\nCorredor Piss & Gaiolas\nArena Arquibancada\nVestiário (100 Armários)',
    noticesList: 'As datas podem ser ajustadas conforme pontos facultativos e feriados.\nDependendo da movimentação, o clube pode fechar ou abrir mais cedo.',
    restrictionsList: 'Apenas para homens que se relacionam com homens maiores de 18 anos.\nProibido o uso de celulares e câmeras nas dependências.\nAqui todos ficam de cuecas, pelados ou acessórios fetichistas. Camisetas e bermudas ficam no armário.',
    ticketBlockTitle: 'Entrada Antecipada',
    ticketBlockText: 'Tipo de ingresso',
    ticketRulesList: 'Compra antecipada with desconto\nIngresso não é reembolsável\nVálido por até 7 dias após a data do evento\nUso pessoal e intransferível',
    ticketAuxText: ''
  });

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'event_details'));
        if (snap.exists()) {
          const data = snap.data();
          setFormData(prev => ({
            ...prev,
            ...data,
            ticketBlockTitle: data.ticketBlockTitle || prev.ticketBlockTitle,
            ticketBlockText: data.ticketBlockText || prev.ticketBlockText,
            ticketRulesList: data.ticketRulesList || prev.ticketRulesList,
            ticketAuxText: data.ticketAuxText !== undefined ? data.ticketAuxText : prev.ticketAuxText
          }));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    if (onRegisterSaving) onRegisterSaving(true);
    try {
      const res = await adminSave('settings', 'event_details', formData);
      if (!res.success) {
        throw new Error(res.error || 'Erro na resposta do backend');
      }
      alert('Configurações salvas!');
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar: ' + (e as any).message);
    } finally {
      setSaving(false);
      if (onRegisterSaving) onRegisterSaving(false);
    }
  };

  useEffect(() => {
    if (onRegisterSave) {
      onRegisterSave(handleSave);
    }
  }, [formData, onRegisterSave]);

  if (loading) return <div className="text-white p-8">Carregando...</div>;

  return (
    <div>
      <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6">
        <p className="text-gray-400 font-barlow text-sm">Insira um item por linha.</p>
        
        <div>
          <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Incluso no Valor (1 por linha)</label>
          <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#ff4d00]"
            value={formData.includedList} onChange={e => setFormData({...formData, includedList: e.target.value})} />
        </div>

        <div>
          <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Pago à Parte (1 por linha)</label>
          <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#ff4d00]"
            value={formData.notIncludedList} onChange={e => setFormData({...formData, notIncludedList: e.target.value})} />
        </div>

        <div>
          <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Estrutura do Clube (1 por linha)</label>
          <textarea rows={6} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#ff4d00]"
            value={formData.structureList} onChange={e => setFormData({...formData, structureList: e.target.value})} />
        </div>

        <div>
          <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Avisos Importantes (1 por linha)</label>
          <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#ff4d00]"
            value={formData.noticesList} onChange={e => setFormData({...formData, noticesList: e.target.value})} />
        </div>

        <div>
           <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Restrições do Clube (1 por linha)</label>
           <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#ff4d00]"
             value={formData.restrictionsList} onChange={e => setFormData({...formData, restrictionsList: e.target.value})} />
        </div>

        <div className="border-t border-white/10 pt-6">
           <h3 className="font-oswald text-xl text-[#ff4d00] uppercase tracking-wider mb-4">Configurações do Bloco de Ingresso</h3>
           
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
             <div>
               <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Título do Bloco de Ingresso</label>
               <input type="text" className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#ff4d00]"
                 value={formData.ticketBlockTitle} onChange={e => setFormData({...formData, ticketBlockTitle: e.target.value})} />
             </div>
             
             <div>
               <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Texto/Descrição do Bloco</label>
               <input type="text" className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#ff4d00]"
                 value={formData.ticketBlockText} onChange={e => setFormData({...formData, ticketBlockText: e.target.value})} />
             </div>
           </div>

           <div className="mb-4">
             <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Lista de Regras do Ingresso (1 por linha)</label>
             <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#ff4d00]"
               value={formData.ticketRulesList} onChange={e => setFormData({...formData, ticketRulesList: e.target.value})} />
           </div>

           <div>
             <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Texto Auxiliar Opcional</label>
             <input type="text" className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#ff4d00]"
               value={formData.ticketAuxText || ''} onChange={e => setFormData({...formData, ticketAuxText: e.target.value})} placeholder="Ex: Entrada permitida para maiores de 18 anos" />
           </div>
        </div>
      </div>
    </div>
  );
}
