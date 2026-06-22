import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { Plus, Trash, FloppyDisk, Sparkle, Drop, Star } from '@phosphor-icons/react';
import { AdminHeader } from './ui/AdminHeader';

const DEFAULT_CATEGORIES = [
  {
    id: 'massagens-clube',
    name: 'Massagens do Clube',
    items: [
      {
        id: 'massagem-tantrica',
        name: 'Massagem Tântrica',
        icon: 'Sparkles',
        valor: 'R$ 150,00',
        duracao: '1 hora',
        capacidade: 'Atendente Individual',
        incluso: [
          'Massoterapeuta especializado(a)',
          'Sala temática climatizada e aquecida',
          'Óleos essenciais, aromaterapia e trilha sonora'
        ],
        regras: [
          'Agendamento através do site com antecedência mínima de 2 horas.',
          'Cancelamento ou reagendamento permitido em até 12 horas antes.',
          'Opcional ducha morna antes do atendimento.'
        ]
      },
      {
        id: 'massagem-relaxante',
        name: 'Massagem Relaxante',
        icon: 'Drop',
        valor: 'R$ 120,00',
        duracao: '50 minutos',
        capacidade: 'Individual',
        incluso: [
          'Massagem corporal com óleos essenciais relaxantes',
          'Sala aquecida com isolamento acústico',
          'Uso da ducha incluso pós atendimento'
        ],
        regras: [
          'Sujeito a disponibilidade de horários dos profissionais do dia.'
        ]
      }
    ]
  }
];

const DOC_ID = 'massage';

export function AdminMassageConfig({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [active, setActive] = useState<boolean>(false);

  useEffect(() => {
    async function loadData() {
      try {
        const docRef = doc(db, 'site-content', DOC_ID);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setCategories(data.categories?.length > 0 ? data.categories : DEFAULT_CATEGORIES);
          setActive(data.active ?? false);
        } else {
          setCategories(DEFAULT_CATEGORIES);
          setActive(false);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'site-content', DOC_ID), {
        categories
      }, { merge: true });
      alert('Configurações de Massagem salvas com sucesso!');
    } catch (error) {
      console.error(error);
      alert('Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const addCategory = () => {
    const name = prompt('Nome da categoria de massagem:');
    if (name) {
      setCategories([...categories, { id: Date.now().toString(), name, items: [] }]);
    }
  };

  const updateCategoryName = (cIndex: number, newName: string) => {
    const updated = [...categories];
    updated[cIndex].name = newName;
    setCategories(updated);
  };

  const removeCategory = (cIndex: number) => {
    if (confirm('Tem certeza que deseja remover esta categoria de massagem?')) {
      const updated = [...categories];
      updated.splice(cIndex, 1);
      setCategories(updated);
    }
  };

  const addItem = (cIndex: number) => {
    const updated = [...categories];
    updated[cIndex].items.push({
      id: Date.now().toString(),
      name: 'Nova Massagem',
      icon: 'Sparkles',
      valor: '',
      duracao: '',
      capacidade: '',
      incluso: [],
      regras: []
    });
    setCategories(updated);
  };

  const updateItem = (cIndex: number, iIndex: number, field: string, value: any) => {
    const updated = [...categories];
    updated[cIndex].items[iIndex][field] = value;
    setCategories(updated);
  };

  const removeItem = (cIndex: number, iIndex: number) => {
    if (confirm('Remover esta modalidade de massagem?')) {
      const updated = [...categories];
      updated[cIndex].items.splice(iIndex, 1);
      setCategories(updated);
    }
  };

  const [editingItem, setEditingItem] = useState<{ cIndex: number; iIndex: number; data: any } | null>(null);

  const updateArrayField = (cIndex: number, iIndex: number, field: 'incluso' | 'regras', arrayContent: string) => {
    const updated = [...categories];
    updated[cIndex].items[iIndex][field] = arrayContent.split('\n').filter(Boolean);
    setCategories(updated);
  };

  const duplicateItem = (cIndex: number, iIndex: number, item: any) => {
    const duplicated = JSON.parse(JSON.stringify(item));
    duplicated.id = `item-${Date.now()}`;
    duplicated.name = `${duplicated.name} (Cópia)`;
    const newCats = [...categories];
    newCats[cIndex].items.splice(iIndex + 1, 0, duplicated);
    setCategories(newCats);
  };

  const handleSaveItemEdit = () => {
    if (!editingItem) return;
    const { cIndex, iIndex, data } = editingItem;
    const newCats = [...categories];
    if (iIndex >= 0) {
      newCats[cIndex].items[iIndex] = data;
    } else {
      newCats[cIndex].items.push(data);
    }
    setCategories(newCats);
    setEditingItem(null);
  };

  const addItemToEdit = (cIndex: number) => {
    const newItem = {
      id: `item-${Date.now()}`,
      name: 'Novo Serviço',
      icon: 'Sparkles',
      valor: 'R$ 0,00',
      duracao: '',
      capacidade: 'Individual',
      incluso: [],
      regras: []
    };
    setEditingItem({ cIndex, iIndex: -1, data: newItem });
  };

  if (loading) return <div className="p-8 text-white">Carregando...</div>;

  return (
    <div className="bg-[#050505] min-h-screen relative">
      <AdminHeader title="Configuração de Massagem" onBack={onBack} onSave={handleSave} saving={saving} />
      
      <div className="p-6 md:p-10 space-y-8">
        <div className="bg-[#111] p-6 border border-white/5 shadow-md">
          <div className="flex justify-between items-center pb-4 mb-6 border-b border-white/10">
            <h3 className="text-xl font-oswald uppercase text-white">Categorias e Serviços</h3>
            <button onClick={addCategory} className="flex items-center gap-2 text-[#fff] bg-[#222] hover:bg-[#333] px-3 py-1.5 font-barlow text-sm transition-colors border border-white/10">
              <Plus weight="bold" /> Nova Categoria
            </button>
          </div>

          <div className="space-y-12">
            {categories.map((cat, cIndex) => (
              <div key={cat.id} className="border border-[#ff4d00]/30 bg-black/50 p-6 relative">
                <div className="flex items-center gap-4 mb-6">
                  <input 
                    type="text"
                    className="bg-transparent border-b border-white/20 text-2xl font-oswald uppercase text-white outline-none focus:border-[#ff4d00] px-1 py-1 w-full max-w-md"
                    value={cat.name}
                    onChange={(e) => updateCategoryName(cIndex, e.target.value)}
                  />
                  <button onClick={() => removeCategory(cIndex)} className="text-red-500 hover:text-red-400 p-2 bg-[#222] border border-white/5" title="Remover Categoria">
                    <Trash size={20} />
                  </button>
                </div>

                <div className="space-y-4">
                  {cat.items.map((item: any, iIndex: number) => (
                    <div key={item.id} onClick={() => setEditingItem({ cIndex, iIndex, data: { ...item } })} className="bg-[#0A0A0A] border border-white/10 p-4 md:p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-white/30 transition-colors cursor-pointer ml-4">
                       <div className="flex-1">
                          <h3 className="font-oswald md:font-alfa font-bold text-xl text-white uppercase">{item.name || 'Sem título'}</h3>
                          <p className="font-oswald text-gray-500 text-sm tracking-widest uppercase mt-1">
                             {item.valor && `R$ ${item.valor}`} {item.duracao && `| ${item.duracao}`}
                          </p>
                       </div>
                       <div className="flex items-center gap-3 w-full md:w-auto">
                          <Button onClick={(e) => { e.stopPropagation(); duplicateItem(cIndex, iIndex, item); }} variant="outline" className="flex-1 md:flex-none" title="Duplicar">
                             <i className="ph ph-copy text-lg"></i>
                          </Button>
                          <Button onClick={(e) => { e.stopPropagation(); removeItem(cIndex, iIndex); }} variant="danger" className="flex-1 md:flex-none" title="Excluir">
                             <i className="ph ph-trash text-lg"></i>
                          </Button>
                       </div>
                    </div>
                  ))}

                  <button onClick={() => addItemToEdit(cIndex)} className="flex items-center gap-2 text-[#ff4d00] hover:text-white border border-[#ff4d00]/50 hover:bg-[#ff4d00]/20 px-4 py-2 font-barlow text-sm transition-colors ml-4 mt-4">
                    <Plus weight="bold" /> Adicionar Serviço
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {editingItem && (
        <div className="fixed inset-0 z-[150] flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="w-[100%] md:w-[600px] h-full bg-[#0A0A0A] border-l border-white/10 shadow-2xl flex flex-col animate-[slideInRight_0.3s_ease-out]">
            <div className="p-6 border-b border-white/10 flex items-center justify-between sticky top-0 bg-[#0A0A0A] z-10">
               <h2 className="font-oswald text-2xl text-white uppercase">{editingItem.iIndex >= 0 ? "Editar Serviço" : "Novo Serviço"}</h2>
               <div className="flex gap-2">
                  <button 
                     onClick={() => setEditingItem(null)} 
                     className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded transition-colors font-oswald text-sm uppercase tracking-widest animate-fade-in"
                  >
                     Fechar
                  </button>
                  <button 
                     onClick={handleSaveItemEdit} 
                     className="px-3 py-1 bg-[#ff4d00] hover:bg-[#ff4d00]/80 text-black font-bold rounded transition-colors font-oswald text-sm uppercase tracking-widest shadow-[0_0_15px_rgba(255,77,0,0.3)] animate-fade-in"
                  >
                     Salvar
                  </button>
               </div>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 custom-scrollbar flex flex-col gap-6">
               <div className="flex flex-col gap-2">
                  <label className="text-sm uppercase tracking-widest text-[#ff4d00] font-oswald">Nome da Modalidade</label>
                  <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#ff4d00]" value={editingItem.data.name} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, name: e.target.value}})} />
               </div>
               <div className="flex flex-col gap-2">
                  <label className="text-sm uppercase tracking-widest text-[#ff4d00] font-oswald">Ícone (Nome Phosphor)</label>
                  <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#ff4d00]" placeholder="Ex: Sparkles, Drop, Star, Info" value={editingItem.data.icon || 'Sparkles'} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, icon: e.target.value}})} />
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex flex-col gap-2">
                     <label className="text-sm uppercase tracking-widest text-[#ff4d00] font-oswald">Valor</label>
                     <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#ff4d00]" placeholder="Ex: R$ 150,00" value={editingItem.data.valor} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, valor: e.target.value}})} />
                  </div>
                  <div className="flex flex-col gap-2">
                     <label className="text-sm uppercase tracking-widest text-[#ff4d00] font-oswald">Duração</label>
                     <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#ff4d00]" placeholder="Ex: 1 hora" value={editingItem.data.duracao} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, duracao: e.target.value}})} />
                  </div>
               </div>
               <div className="flex flex-col gap-2">
                  <label className="text-sm uppercase tracking-widest text-[#ff4d00] font-oswald">Capacidade</label>
                  <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#ff4d00]" placeholder="Ex: Individual" value={editingItem.data.capacidade} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, capacidade: e.target.value}})} />
               </div>
               <div className="flex flex-col gap-2">
                  <label className="text-sm uppercase tracking-widest text-[#ff4d00] font-oswald">Incluso (Um por linha)</label>
                  <textarea className="bg-black border border-white/20 p-3 text-white font-barlow h-32 outline-none focus:border-[#ff4d00]" value={(editingItem.data.incluso || []).join('\n')} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, incluso: e.target.value.split('\n')}})} />
               </div>
               <div className="flex flex-col gap-2">
                  <label className="text-sm uppercase tracking-widest text-[#ff4d00] font-oswald">Regras Gerais (Uma por linha)</label>
                  <textarea className="bg-black border border-white/20 p-3 text-white font-barlow h-32 outline-none focus:border-[#ff4d00]" value={(editingItem.data.regras || []).join('\n')} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, regras: e.target.value.split('\n')}})} />
               </div>
            </div>
            
            <div className="p-6 border-t border-white/10 bg-[#0A0A0A] flex gap-4 sticky bottom-0 z-10">
                <button 
                  type="button" 
                  onClick={() => setEditingItem(null)} 
                  className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-oswald uppercase py-3 rounded transition-colors text-sm"
                >
                   Fechar
                </button>
                <button 
                   type="button" 
                   onClick={handleSaveItemEdit} 
                   className="flex-1 bg-[#ff4d00] hover:bg-[#ff4d00]/80 text-black font-bold font-oswald uppercase py-3 rounded transition-colors text-sm shadow-[0_0_15px_rgba(255,77,0,0.3)]"
                >
                   Salvar
                </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
