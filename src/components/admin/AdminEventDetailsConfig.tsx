import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Button } from '../ui/Button';

export function AdminEventDetailsConfig({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    includedList: 'Armário individual com chave\nBanho quente com sabonete\nPreservativos e gel lubrificante',
    notIncludedList: 'Aluguel de Toalha e Chinelo\nBebidas e Combos no Bar\nToys e acessórios na loja',
    structureList: 'Bar e Área Social\nLounge Privê (Escuro)\nArena Sling & Cruz\nCorredor Piss & Gaiolas\nArena Arquibancada\nVestiário (100 Armários)',
    noticesList: 'As datas podem ser ajustadas conforme pontos facultativos e feriados.\nDependendo da movimentação, o clube pode fechar ou abrir mais cedo.',
    restrictionsList: 'Apenas para homens que se relacionam com homens maiores de 18 anos.\nProibido o uso de celulares e câmeras nas dependências.\nAqui todos ficam de cuecas, pelados ou acessórios fetichistas. Camisetas e bermudas ficam no armário.'
  });

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'event_details'));
        if (snap.exists()) {
          setFormData({ ...formData, ...snap.data() });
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
    try {
      await setDoc(doc(db, 'settings', 'event_details'), formData);
      alert('Configurações salvas!');
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-white p-8">Carregando...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-8 pb-4 border-b border-white/10 gap-4">
        <div className="flex items-center gap-4">
           <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
           <h2 className="font-oswald text-3xl text-white uppercase tracking-wide">
             Página de Evento
           </h2>
        </div>
        <Button onClick={handleSave} disabled={saving} className="bg-rg-orange text-black font-oswald uppercase tracking-widest transition-colors hover:bg-white rounded-none">
          {saving ? 'SALVANDO...' : 'SALVAR ALTERAÇÕES'}
        </Button>
      </div>

      <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6">
        <p className="text-gray-400 font-barlow text-sm">Insira um item por linha.</p>
        
        <div>
          <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Incluso no Valor (1 por linha)</label>
          <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-rg-orange"
            value={formData.includedList} onChange={e => setFormData({...formData, includedList: e.target.value})} />
        </div>

        <div>
          <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Pago à Parte (1 por linha)</label>
          <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-rg-orange"
            value={formData.notIncludedList} onChange={e => setFormData({...formData, notIncludedList: e.target.value})} />
        </div>

        <div>
          <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Estrutura do Clube (1 por linha)</label>
          <textarea rows={6} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-rg-orange"
            value={formData.structureList} onChange={e => setFormData({...formData, structureList: e.target.value})} />
        </div>

        <div>
          <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Avisos Importantes (1 por linha)</label>
          <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-rg-orange"
            value={formData.noticesList} onChange={e => setFormData({...formData, noticesList: e.target.value})} />
        </div>

        <div>
           <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Restrições do Clube (1 por linha)</label>
           <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-rg-orange"
             value={formData.restrictionsList} onChange={e => setFormData({...formData, restrictionsList: e.target.value})} />
        </div>
      </div>
    </div>
  );
}
