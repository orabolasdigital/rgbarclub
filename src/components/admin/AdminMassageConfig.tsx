import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { Plus, Trash, FloppyDisk, Sparkles, Drop, Star } from '@phosphor-icons/react';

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
        active,
        categories
      });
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

  const updateArrayField = (cIndex: number, iIndex: number, field: 'incluso' | 'regras', arrayContent: string) => {
    const updated = [...categories];
    updated[cIndex].items[iIndex][field] = arrayContent.split('\n').filter(Boolean);
    setCategories(updated);
  };

  if (loading) return <div className="p-8 text-white">Carregando...</div>;

  return (
    <div className="bg-[#0a0a0a] p-6 lg:p-10 text-white min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 pb-4 border-b border-white/10 gap-4">
        <div className="flex flex-wrap items-center gap-4">
           <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
           <div>
              <h2 className="font-oswald text-3xl uppercase tracking-widest text-white">Configuração de Massagem</h2>
              <p className="text-gray-400 font-barlow mt-1 text-sm">Configure os textos e modalidades de massagem do clube.</p>
           </div>
        </div>
        <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
          <div className="flex items-center gap-2 bg-[#111] px-4 py-2 border border-white/10">
            <span className="text-sm font-oswald text-gray-400 uppercase">Status da Página:</span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={active} 
                onChange={(e) => setActive(e.target.checked)} 
                className="sr-only peer" 
              />
              <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#ff4d00]"></div>
              <span className="ml-2 text-xs font-oswald uppercase tracking-wider text-white">
                {active ? 'ATIVA' : 'INATIVA'}
              </span>
            </label>
          </div>
          <Button onClick={handleSave} disabled={saving} className="flex items-center gap-2 bg-[#ff4d00] text-black font-oswald uppercase tracking-widest transition-colors hover:bg-white hover:text-black rounded-none">
            <FloppyDisk size={20} />
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </Button>
        </div>
      </div>

      <div className="space-y-8">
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

                <div className="space-y-6">
                  {cat.items.map((item: any, iIndex: number) => (
                    <div key={item.id} className="bg-[#111] border border-white/10 p-5 pl-4 ml-4 relative">
                       <button onClick={() => removeItem(cIndex, iIndex)} className="absolute top-4 right-4 text-gray-500 hover:text-red-500 transition-colors">
                          <Trash size={18} />
                       </button>

                       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-4">
                          <div className="flex flex-col gap-2">
                             <label className="text-xs uppercase tracking-widest text-[#ff4d00] font-oswald">Nome da Modalidade</label>
                             <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow" value={item.name} onChange={(e) => updateItem(cIndex, iIndex, 'name', e.target.value)} />
                          </div>
                          <div className="flex flex-col gap-2">
                             <label className="text-xs uppercase tracking-widest text-[#ff4d00] font-oswald">Ícone (Nome Phosphor)</label>
                             <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow" placeholder="Ex: Sparkles, Drop, Star, Info" value={item.icon || 'Sparkles'} onChange={(e) => updateItem(cIndex, iIndex, 'icon', e.target.value)} />
                          </div>
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
                          <div className="flex flex-col gap-2">
                             <label className="text-xs uppercase tracking-widest text-[#ff4d00] font-oswald">Valor</label>
                             <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow" placeholder="Ex: R$ 150,00" value={item.valor} onChange={(e) => updateItem(cIndex, iIndex, 'valor', e.target.value)} />
                          </div>
                          <div className="flex flex-col gap-2">
                             <label className="text-xs uppercase tracking-widest text-[#ff4d00] font-oswald">Duração</label>
                             <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow" placeholder="Ex: 1 hora" value={item.duracao} onChange={(e) => updateItem(cIndex, iIndex, 'duracao', e.target.value)} />
                          </div>
                          <div className="flex flex-col gap-2">
                             <label className="text-xs uppercase tracking-widest text-[#ff4d00] font-oswald">Capacidade</label>
                             <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow" placeholder="Ex: Individual" value={item.capacidade} onChange={(e) => updateItem(cIndex, iIndex, 'capacidade', e.target.value)} />
                          </div>
                       </div>

                       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                          <div className="flex flex-col gap-2">
                             <label className="text-xs uppercase tracking-widest text-[#ff4d00] font-oswald">Incluso (Um por linha)</label>
                             <textarea className="bg-black border border-white/20 p-2 text-white font-barlow h-32" value={(item.incluso || []).join('\n')} onChange={(e) => updateArrayField(cIndex, iIndex, 'incluso', e.target.value)} />
                          </div>
                          <div className="flex flex-col gap-2">
                             <label className="text-xs uppercase tracking-widest text-[#ff4d00] font-oswald">Regras Gerais (Uma por linha)</label>
                             <textarea className="bg-black border border-white/20 p-2 text-white font-barlow h-32" value={(item.regras || []).join('\n')} onChange={(e) => updateArrayField(cIndex, iIndex, 'regras', e.target.value)} />
                          </div>
                       </div>
                    </div>
                  ))}

                  <button onClick={() => addItem(cIndex)} className="flex items-center gap-2 text-[#ff4d00] hover:text-white border border-[#ff4d00]/50 hover:bg-[#ff4d00]/20 px-4 py-2 font-barlow text-sm transition-colors ml-4">
                    <Plus weight="bold" /> Adicionar Serviço
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
