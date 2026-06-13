import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { Plus, Trash, FloppyDisk, PencilSimple } from '@phosphor-icons/react';

const DEFAULT_CATEGORIES = [
  {
    id: 'locacoes-privadas',
    name: 'Locações Privadas',
    items: [
      {
        id: 'gravacao-conteudo',
        name: 'Gravação de Conteúdo',
        icon: 'VideoCamera',
        valor: 'R$ 100,00/Pessoa (Equipe ou Ator)',
        duracao: '2 horas',
        capacidade: 'Até 6 pessoas',
        incluso: [
          'Acesso completo a todas as dependências do clube e acessórios.',
          'Serviço de limpeza após o evento.'
        ],
        regras: [
          'Pagamento de 50% no ato da reserva e 50% ao final do evento.',
          'Envio de uma lista com nome e contato dos participantes para controle do clube.',
          'Cancelamento com até 3 dias de antecedência: reembolso integral.',
          'Cancelamento um dia antes do evento: reembolso de 60% do valor pago.'
        ]
      },
      {
        id: 'locacao-prive',
        name: 'Locação Privê',
        icon: 'LockKey',
        valor: 'R$ 900,00',
        duracao: '4 horas',
        capacidade: 'Até 10 pessoas (R$ 80,00 por participante adicional)',
        incluso: [
          'Acesso completo a todas as dependências do clube e acessórios.',
          'Serviço de bar com um barman exclusivo.',
          'Serviço de limpeza após o evento.'
        ],
        regras: [
          'Pagamento de 50% no ato da reserva e 50% ao final do evento.',
          'Cancelamento com até 3 dias de antecedência: reembolso integral.',
          'Cancelamento um dia antes do evento: reembolso de 60% do valor pago.'
        ]
      }
    ]
  },
  {
    id: 'festas-colabs',
    name: 'Festas e Collabs',
    items: [
      {
        id: 'festa-grupal',
        name: 'Festa Grupal',
        icon: 'UsersThree',
        valor: 'R$10 OFF no ingresso do clube',
        duracao: '6 horas',
        capacidade: 'Mínimo de 15 participantes (pagantes)',
        incluso: [
          'Acesso completo a todas as dependências do clube e acessórios.',
          'Serviço de bar com um barman exclusivo.',
          'Bebidas e drinks não inclusos; consumo livre no bar.',
          'Possibilidade de desenvolver um drink exclusivo para seu grupo.'
        ],
        regras: [
          'Envio de uma lista com nome e contato dos participantes para controle do clube.',
          'Desconto válido apenas para compra antecipada pelo site.'
        ]
      },
      {
        id: 'eventos-parceria',
        name: 'Eventos Parceria',
        icon: 'Handshake',
        valor: 'R$20 OFF no ingresso do clube',
        duracao: '6 horas',
        capacidade: 'Mínimo de 20 participantes na lista (pagantes)',
        incluso: [
          'Criação de identidade e divulgação do evento em nosso mailing e redes sociais.',
          'Acesso completo a todas as dependências do clube e acessórios.',
          'Serviço de bar com um barman exclusivo.',
          'Bebidas e drinks não inclusos; consumo livre no bar.',
          'Possibilidade de desenvolver um drink exclusivo para seu grupo.'
        ],
        regras: [
          'Envio de uma lista com nome e contato dos participantes para controle do clube.',
          'Participação na bilheteria: 40% da bilheteria para o organizador, desde que a lista tenha ao menos 20 participantes pagantes. Caso o mínimo não seja atingido, o percentual será calculado apenas sobre os participantes da lista.'
        ]
      }
    ]
  }
];

const DOC_ID = 'location';

export function AdminLocationConfig({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [whatsapp, setWhatsapp] = useState('');
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const docRef = doc(db, 'site-content', DOC_ID);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setWhatsapp(data.whatsapp || '');
          setCategories(data.categories?.length > 0 ? data.categories : DEFAULT_CATEGORIES);
        } else {
          // Default data
          setCategories(DEFAULT_CATEGORIES);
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
        whatsapp,
        categories
      });
      alert('Configurações salvas com sucesso!');
    } catch (error) {
      console.error(error);
      alert('Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const addCategory = () => {
    const name = prompt('Nome da categoria:');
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
    if (confirm('Tem certeza que deseja remover esta categoria?')) {
      const updated = [...categories];
      updated.splice(cIndex, 1);
      setCategories(updated);
    }
  };

  const addItem = (cIndex: number) => {
    const updated = [...categories];
    updated[cIndex].items.push({
      id: Date.now().toString(),
      name: 'Novo Item',
      icon: 'Star',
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
    if (confirm('Remover este item?')) {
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
      <div className="flex justify-between items-center mb-8 pb-4 border-b border-white/10 gap-4">
        <div className="flex items-center gap-4">
           <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
           <div>
             <h2 className="font-oswald text-3xl uppercase tracking-widest text-white">Configuração de Locações</h2>
             <p className="text-gray-400 font-barlow mt-1 text-sm">Configure os textos, modalides de reserva e o WhatsApp.</p>
           </div>
        </div>
        <Button onClick={handleSave} disabled={saving} className="flex items-center gap-2 bg-rg-orange text-black font-oswald uppercase tracking-widest transition-colors hover:bg-white hover:text-black rounded-none">
          <FloppyDisk size={20} />
          {saving ? 'Salvando...' : 'Salvar Alterações'}
        </Button>
      </div>

      <div className="space-y-8">
        {/* WhatsApp Config */}
        <div className="bg-[#111] p-6 border border-white/5 shadow-md">
          <h3 className="text-xl font-oswald uppercase text-white mb-4">Configuração Geral</h3>
          <div className="flex flex-col gap-2 max-w-sm">
            <label className="text-xs uppercase tracking-widest text-[#ff4d00] font-oswald">WhatsApp para Reservas</label>
            <input 
              type="text" 
              className="bg-black border border-white/20 p-3 text-white font-barlow focus:border-[#ff4d00] outline-none"
              placeholder="Ex: 11999999999"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
            />
            <span className="text-xs text-gray-500 font-barlow">Apenas números. O cliente será redirecionado para este número após preencher o formulário.</span>
          </div>
        </div>

        {/* Categories Config */}
        <div className="bg-[#111] p-6 border border-white/5 shadow-md">
          <div className="flex justify-between items-center pb-4 mb-6 border-b border-white/10">
            <h3 className="text-xl font-oswald uppercase text-white">Categorias e Modalidades</h3>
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
                            <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow" placeholder="Ex: VideoCamera, UsersThree, Handshake" value={item.icon} onChange={(e) => updateItem(cIndex, iIndex, 'icon', e.target.value)} />
                         </div>
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
                         <div className="flex flex-col gap-2">
                            <label className="text-xs uppercase tracking-widest text-[#ff4d00] font-oswald">Valor</label>
                            <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow" placeholder="Ex: R$ 100,00/Pessoa" value={item.valor} onChange={(e) => updateItem(cIndex, iIndex, 'valor', e.target.value)} />
                         </div>
                         <div className="flex flex-col gap-2">
                            <label className="text-xs uppercase tracking-widest text-[#ff4d00] font-oswald">Duração</label>
                            <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow" placeholder="Ex: 2 horas" value={item.duracao} onChange={(e) => updateItem(cIndex, iIndex, 'duracao', e.target.value)} />
                         </div>
                         <div className="flex flex-col gap-2">
                            <label className="text-xs uppercase tracking-widest text-[#ff4d00] font-oswald">Capacidade</label>
                            <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow" placeholder="Ex: Até 6 pessoas" value={item.capacidade} onChange={(e) => updateItem(cIndex, iIndex, 'capacidade', e.target.value)} />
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
                    <Plus weight="bold" /> Adicionar Modalidade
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
