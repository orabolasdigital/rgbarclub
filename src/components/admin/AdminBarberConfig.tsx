import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { Plus, Trash, FloppyDisk, Scissors, Star, CheckCircle, MagnifyingGlass, Funnel } from '@phosphor-icons/react';
import { AdminHeader } from './ui/AdminHeader';

const DEFAULT_CATEGORIES = [
  {
    id: 'barbearia-clube',
    name: 'Barbearia do Clube',
    items: [
      {
        id: 'corte-cabelo',
        name: 'Corte de Cabelo',
        icon: 'Scissors',
        valor: 'R$ 60,00',
        duracao: '40 minutos',
        capacidade: 'Atendimento Individual',
        incluso: [
          'Lavagem completa com shampoo especial',
          'Styling profissional no final',
          'Uma cerveja ou drink especial cortesia durante o corte'
        ],
        regras: [
          'Agendamento através do site com antecedência mínima de 1 hora.',
          'Sujeito a confirmação do profissional responsável.'
        ]
      },
      {
        id: 'barba-completa',
        name: 'Barba Completa',
        icon: 'Star',
        valor: 'R$ 40,00',
        duracao: '30 minutos',
        capacidade: 'Atendimento Individual',
        incluso: [
          'Procedimento clássico com toalha quente e espuma de barbear premium',
          'Aplicação de óleo pós-barba hidratante',
          'Uma cerveja ou drink especial cortesia em nosso bar'
        ],
        regras: [
          'Sujeito a confirmação imediata ou disponibilidade do profissional.'
        ]
      }
    ]
  }
];

const DOC_ID = 'barber';

export function AdminBarberConfig({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [active, setActive] = useState<boolean>(false);

  // Search & Filter state
  const [busca, setBusca] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [showTagDropdown, setShowTagDropdown] = useState(false);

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
      alert('Configurações de Barbearia salvas com sucesso!');
    } catch (error) {
      console.error(error);
      alert('Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const addCategory = () => {
    const name = prompt('Nome da categoria da barbearia:');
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
    if (confirm('Tem certeza que deseja remover esta categoria de barbearia?')) {
      const updated = [...categories];
      updated.splice(cIndex, 1);
      setCategories(updated);
    }
  };

  const addItem = (cIndex: number) => {
    const updated = [...categories];
    updated[cIndex].items.push({
      id: Date.now().toString(),
      name: 'Novo Serviço',
      icon: 'Scissors',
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
    if (confirm('Remover esta modalidade de serviço?')) {
      const updated = [...categories];
      updated[cIndex].items.splice(iIndex, 1);
      setCategories(updated);
    }
  };

  const [editingItem, setEditingItem] = useState<{ cIndex: number; iIndex: number; data: any } | null>(null);

  const duplicateItem = (cIndex: number, iIndex: number, item: any) => {
    const duplicated = JSON.parse(JSON.stringify(item));
    duplicated.id = `item-${Date.now()}`;
    duplicated.name = `${duplicated.name} (Cópia)`;
    const updated = [...categories];
    updated[cIndex].items.splice(iIndex + 1, 0, duplicated);
    setCategories(updated);
  };

  const handleSaveItemEdit = () => {
    if (!editingItem) return;
    const { cIndex, iIndex, data } = editingItem;
    const updated = [...categories];
    if (iIndex >= 0) {
      updated[cIndex].items[iIndex] = data;
    } else {
      updated[cIndex].items.push(data);
    }
    setCategories(updated);
    setEditingItem(null);
  };

  const addItemToEdit = (cIndex: number) => {
    const newItem = {
      id: `item-${Date.now()}`,
      name: 'Novo Serviço',
      icon: 'Scissors',
      valor: '',
      duracao: '',
      capacidade: '',
      incluso: [],
      regras: []
    };
    setEditingItem({ cIndex, iIndex: -1, data: newItem });
  };

  const updateArrayField = (cIndex: number, iIndex: number, field: 'incluso' | 'regras', arrayContent: string) => {
    const updated = [...categories];
    updated[cIndex].items[iIndex][field] = arrayContent.split('\n').filter(Boolean);
    setCategories(updated);
  };

  // Search/Filter computation
  const filteredCategories = categories.filter(cat => {
    if (filterCategory && cat.id !== filterCategory) return false;
    return true;
  }).map(cat => {
    if (!busca) return cat;
    const searchLower = busca.toLowerCase();
    const filteredItems = cat.items.filter((item: any) => 
       (item.name || '').toLowerCase().includes(searchLower) ||
       (item.valor || '').toLowerCase().includes(searchLower) ||
       (item.incluso || []).some((inc: string) => inc.toLowerCase().includes(searchLower))
    );
    return { ...cat, items: filteredItems };
  }).filter(cat => cat.items.length > 0 || !busca);

  if (loading) return <div className="p-8 text-white">Carregando...</div>;

  const activeCategoryName = categories.find(c => c.id === filterCategory)?.name;

  return (
    <div className="bg-[#050505] min-h-screen relative">
      <AdminHeader title="Configuração de Barbearia" onBack={onBack} onSave={handleSave} saving={saving} />

      <div className="p-6 md:p-10 space-y-6">
         {/* ACTIONS HEADER BAR */}
         <div className="flex flex-col gap-4 bg-white/5 p-4 rounded border border-white/10 shrink-0">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
               {/* SEARCH BAR (Buscar) */}
               <div className="w-full lg:w-80 relative">
                  <input 
                     type="text" 
                     placeholder="Buscar serviços, preços..." 
                     value={busca} 
                     onChange={(e) => setBusca(e.target.value)}
                     className="w-full bg-[#111] border border-white/10 p-3 pl-10 rounded outline-none text-white focus:border-[#ff4d00] font-barlow text-sm"
                  />
                  <MagnifyingGlass size={20} className="absolute left-3 top-3.5 text-gray-400" />
               </div>

               {/* REPOSITIONED ACTIONS: Adicionar | Filtrar Tag | Salvar */}
               <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                  <button onClick={addCategory} className="flex items-center gap-2 bg-black text-[#ff4d00] border border-[#ff4d00] hover:bg-[#ff4d00] hover:text-black px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer font-bold">
                     <Plus size={16} /> Nova Categoria
                  </button>

                  <div className="relative">
                     <button
                        onClick={() => setShowTagDropdown(!showTagDropdown)}
                        className={`flex items-center gap-2 border px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer font-bold ${filterCategory ? 'bg-[#ff4d00]/20 text-[#ff4d00] border-[#ff4d00]' : 'bg-[#111] text-gray-400 border-white/10 hover:text-white hover:border-white'}`}
                     >
                        <Funnel size={16} /> {activeCategoryName || 'Filtrar Categoria'}
                     </button>
                     
                     {showTagDropdown && (
                        <div className="absolute top-full right-0 mt-2 w-[220px] bg-[#111] border border-white/10 rounded shadow-xl z-50 p-4">
                           <div className="flex justify-between items-center mb-4">
                              <span className="font-oswald text-white uppercase tracking-widest text-xs">Categorias</span>
                              <button onClick={() => setShowTagDropdown(false)} className="text-gray-400 hover:text-white"><i className="ph ph-x"></i></button>
                           </div>

                           <div className="space-y-1 max-h-[250px] overflow-y-auto pr-1 custom-scrollbar">
                              <button 
                                 onClick={() => { setFilterCategory(''); setShowTagDropdown(false); }}
                                 className={`w-full text-left px-3 py-1.5 text-xs font-oswald tracking-widest uppercase rounded transition-colors ${!filterCategory ? 'bg-[#ff4d00]/20 text-[#ff4d00]' : 'text-gray-300 hover:bg-white/5'}`}
                              >
                                 Todas
                              </button>
                              {categories.map(cat => (
                                 <button 
                                    key={cat.id}
                                    onClick={() => { setFilterCategory(cat.id); setShowTagDropdown(false); }}
                                    className={`w-full text-left px-3 py-1.5 text-xs font-oswald tracking-widest uppercase rounded transition-colors ${filterCategory === cat.id ? 'bg-[#ff4d00]/20 text-[#ff4d00]' : 'text-gray-300 hover:bg-white/5'}`}
                                 >
                                    {cat.name}
                                 </button>
                              ))}
                           </div>
                        </div>
                     )}
                  </div>

                  <button 
                     onClick={handleSave} 
                     disabled={saving} 
                     className={`flex items-center gap-2 px-6 py-2 font-oswald font-bold tracking-widest uppercase text-xs transition-colors shadow-lg cursor-pointer ${saving ? 'opacity-50' : 'text-black bg-[#ff4d00] hover:bg-white'}`}
                  >
                     <FloppyDisk size={16} /> {saving ? 'Salvando...' : 'Salvar Alterações'}
                  </button>
               </div>
            </div>
         </div>

         {/* CONTENT LIST */}
         <div className="bg-[#111] p-6 border border-white/5 shadow-md">
           <div className="space-y-12">
             {filteredCategories.map((cat, cIndex) => {
               // Must find original index in categories state to update correctly
               const originalIndex = categories.findIndex(c => c.id === cat.id);
               return (
                 <div key={cat.id} className="border border-[#ff4d00]/30 bg-black/50 p-6 relative">
                   <div className="flex items-center gap-4 mb-6">
                     <input 
                       type="text"
                       className="bg-transparent border-b border-white/20 text-2xl font-oswald uppercase text-white outline-none focus:border-[#ff4d00] px-1 py-1 w-full max-w-md font-bold"
                       value={cat.name}
                       onChange={(e) => updateCategoryName(originalIndex, e.target.value)}
                     />
                     <button onClick={() => removeCategory(originalIndex)} className="text-red-500 hover:text-red-400 p-2 bg-[#222] border border-white/5" title="Remover Categoria">
                       <Trash size={20} />
                     </button>
                   </div>

                   <div className="space-y-4">
                     {cat.items.map((item: any, iIndex: number) => (
                       <div key={item.id} onClick={() => setEditingItem({ cIndex: originalIndex, iIndex, data: { ...item } })} className="bg-[#0A0A0A] border border-white/10 p-4 md:p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-white/30 transition-colors cursor-pointer ml-4">
                          <div className="flex-1">
                             <h3 className="font-oswald md:font-alfa font-bold text-xl text-white uppercase">{item.name || 'Sem título'}</h3>
                             <p className="font-oswald text-gray-500 text-sm tracking-widest uppercase mt-1">
                                {item.valor && `R$ ${item.valor}`} {item.duracao && `| ${item.duracao}`}
                             </p>
                          </div>
                          <div className="flex items-center gap-3 w-full md:w-auto">
                             <Button onClick={(e) => { e.stopPropagation(); duplicateItem(originalIndex, iIndex, item); }} variant="outline" className="flex-1 md:flex-none" title="Duplicar">
                                <i className="ph ph-copy text-lg"></i>
                             </Button>
                             <Button onClick={(e) => { e.stopPropagation(); removeItem(originalIndex, iIndex); }} variant="danger" className="flex-1 md:flex-none" title="Excluir">
                                <i className="ph ph-trash text-lg"></i>
                             </Button>
                          </div>
                       </div>
                     ))}

                     <button onClick={() => addItemToEdit(originalIndex)} className="flex items-center gap-2 text-[#ff4d00] hover:text-white border border-[#ff4d00]/50 hover:bg-[#ff4d00]/20 px-4 py-2 font-barlow text-sm transition-colors ml-4 mt-4 font-bold">
                       <Plus weight="bold" /> Adicionar Serviço
                     </button>
                   </div>
                 </div>
               );
             })}
             
             {filteredCategories.length === 0 && (
                <div className="p-12 text-center text-gray-500 font-barlow">
                   Nenhum serviço ou categoria encontrado com a pesquisa "{busca}".
                </div>
             )}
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
                  <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#ff4d00]" placeholder="Ex: Scissors, Star, CheckCircle, Info" value={editingItem.data.icon || 'Scissors'} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, icon: e.target.value}})} />
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex flex-col gap-2">
                     <label className="text-sm uppercase tracking-widest text-[#ff4d00] font-oswald">Valor</label>
                     <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#ff4d00]" placeholder="Ex: R$ 60,00" value={editingItem.data.valor} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, valor: e.target.value}})} />
                  </div>
                  <div className="flex flex-col gap-2">
                     <label className="text-sm uppercase tracking-widest text-[#ff4d00] font-oswald">Duração</label>
                     <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#ff4d00]" placeholder="Ex: 40 minutos" value={editingItem.data.duracao} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, duracao: e.target.value}})} />
                  </div>
               </div>
               <div className="flex flex-col gap-2">
                  <label className="text-sm uppercase tracking-widest text-[#ff4d00] font-oswald">Capacidade</label>
                  <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#ff4d00]" placeholder="Ex: Atendimento Individual" value={editingItem.data.capacidade} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, capacidade: e.target.value}})} />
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
