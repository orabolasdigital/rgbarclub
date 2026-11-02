import React, { useState, useEffect } from 'react';
import { Plus, Trash, FloppyDisk, Pencil, Copy, Eye, EyeSlash } from '@phosphor-icons/react';
import { db } from '../../../lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';

export function PDVPromocoesManager() {
  const [promocoes, setPromocoes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPromo, setEditingPromo] = useState<any>(null);
  
  useEffect(() => {
    fetchPromos();
  }, []);

  const fetchPromos = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'promocoes'));
      const defaultPromos = [
        {
          id: 'promo_voucher_consuma',
          nome: 'VOUCHER CONSUMA',
          descricao: 'R$ 30 em consumação no primeiro cadastro. Limitado a um por CPF.',
          status: 'Ativa',
          tipo: 'Voucher',
          valor: 30,
          creditoConcedido: 30,
          diasDisponiveis: ['Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'],
          eventosDisponiveis: [],
          horarioInicio: '',
          horarioFim: '',
          itensAutomaticos: [],
          tipoDesconto: 'Credito',
          observacoes: 'Exclusivo para novos clientes sem cadastro anterior.',
          updatedAt: new Date().toISOString()
        },
        {
          id: 'promo_first_time',
          nome: 'FIRST TIME',
          descricao: 'Entrada promocional de R$ 45 às quartas (18h-19h) e domingos (16h-17h).',
          status: 'Ativa',
          tipo: 'Balcao',
          valor: 45,
          creditoConcedido: 0,
          diasDisponiveis: ['Quarta', 'Domingo'],
          eventosDisponiveis: [],
          horarioInicio: '00:00',
          horarioFim: '19:00',
          itensAutomaticos: [],
          tipoDesconto: 'ValorFixo',
          observacoes: 'Válida apenas nas quartas (18h às 19h) e domingos (16h às 17h).',
          updatedAt: new Date().toISOString()
        },
        {
          id: 'promo_novatos',
          nome: 'NOVATOS',
          descricao: 'Entrada promocional de R$ 50 nas sextas-feiras e eventos Hunters / Novatos.',
          status: 'Ativa',
          tipo: 'Balcao',
          valor: 50,
          creditoConcedido: 0,
          diasDisponiveis: ['Sexta'],
          eventosDisponiveis: ['THE HUNTERS: GANGBANG', 'VALE TUDO: NOVATOS'],
          horarioInicio: '',
          horarioFim: '',
          itensAutomaticos: [],
          tipoDesconto: 'ValorFixo',
          observacoes: 'Exclusivo para clientes na 1ª visita sem cadastro prévio.',
          updatedAt: new Date().toISOString()
        },
        {
          id: 'promo_vip_niver',
          nome: 'VIP NIVER',
          descricao: 'Entrada cortesia para aniversariante no dia, 3 dias antes ou 3 dias depois.',
          status: 'Ativa',
          tipo: 'Cortesia',
          valor: 0,
          creditoConcedido: 0,
          diasDisponiveis: ['Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'],
          eventosDisponiveis: [],
          horarioInicio: '',
          horarioFim: '',
          itensAutomaticos: [],
          tipoDesconto: 'Isencao',
          observacoes: 'Apresentar documento de identificação original com foto.',
          updatedAt: new Date().toISOString()
        },
        {
          id: 'promo_semanada',
          nome: 'SEMANADA',
          descricao: 'Compre 2 ingressos na mesma semana e ganhe 1 VIP.',
          status: 'Ativa',
          tipo: 'Recorrencia',
          valor: 0,
          creditoConcedido: 0,
          diasDisponiveis: ['Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'],
          eventosDisponiveis: [],
          horarioInicio: '',
          horarioFim: '',
          itensAutomaticos: [],
          tipoDesconto: 'Isencao',
          observacoes: 'Compre 2 entradas na semana e ganhe 1 VIP na mesma semana.',
          updatedAt: new Date().toISOString()
        },
        {
          id: 'promo_junte_ganhe',
          nome: 'JUNTE E GANHE',
          descricao: '20 pts no antecipado, 10 pts no balcão. 100 pontos = 1 VIP de sábado.',
          status: 'Ativa',
          tipo: 'Pontos',
          valor: 0,
          creditoConcedido: 0,
          diasDisponiveis: ['Sábado'],
          eventosDisponiveis: [],
          horarioInicio: '',
          horarioFim: '',
          itensAutomaticos: [],
          tipoDesconto: 'Isencao',
          observacoes: 'Pontos válidos por 90 dias.',
          updatedAt: new Date().toISOString()
        },
        {
          id: 'promo_desafio_noite',
          nome: 'DESAFIO DA NOITE',
          descricao: 'Entrada Cortesia + Kit Consumação + Toalha e Chinelo inclusos.',
          status: 'Ativa',
          tipo: 'Balcao',
          valor: 0,
          creditoConcedido: 120,
          diasDisponiveis: ['Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'],
          eventosDisponiveis: [],
          horarioInicio: '',
          horarioFim: '',
          itensAutomaticos: ['Toalha', 'Chinelo', 'Kit Bebida'],
          tipoDesconto: 'Experiencia',
          observacoes: 'Apenas membros cadastrados inscritos pelo WhatsApp.',
          updatedAt: new Date().toISOString()
        },
        {
          id: 'promo_top_membro',
          nome: 'TOP MEMBRO',
          descricao: 'Top 10 consumidores dos últimos 90 dias ganham 1 VIP no último sábado do mês.',
          status: 'Ativa',
          tipo: 'Cortesia',
          valor: 0,
          creditoConcedido: 0,
          diasDisponiveis: ['Sábado'],
          eventosDisponiveis: [],
          horarioInicio: '',
          horarioFim: '',
          itensAutomaticos: [],
          tipoDesconto: 'Isencao',
          observacoes: 'Válido para o último sábado do mês.',
          updatedAt: new Date().toISOString()
        }
      ];

      if (snap.empty) {
        for (const p of defaultPromos) {
          await setDoc(doc(db, 'promocoes', p.id), p);
        }
        setPromocoes(defaultPromos);
      } else {
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        // Filtra para não exibir antigas descontinuadas
        const filtered = data.filter((p: any) => p.id !== 'promo_club_fist' && p.id !== 'promo_all_leather' && p.nome !== 'CLUB FIST' && p.nome !== 'ALL LEATHER');
        setPromocoes(filtered);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleCreateNew = () => {
    setEditingPromo({
      nome: 'NOVA PROMOÇÃO',
      descricao: '',
      status: 'Ativa',
      tipo: 'Balcao',
      valor: 0,
      creditoConcedido: 0,
      diasDisponiveis: ['Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'],
      eventosDisponiveis: [],
      horarioInicio: '',
      horarioFim: '',
      itensAutomaticos: [],
      tipoDesconto: 'ValorFixo',
      observacoes: '',
      regras: {},
      beneficio: {}
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPromo) return;
    try {
      const id = editingPromo.id || `promo_${Date.now()}`;
      await setDoc(doc(db, 'promocoes', id), {
        ...editingPromo,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      alert("Promoção salva!");
      setEditingPromo(null);
      fetchPromos();
    } catch (err) {
      console.error(err);
      alert("Erro ao salvar.");
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Deseja realmente excluir esta promoção?")) {
      await deleteDoc(doc(db, 'promocoes', id));
      fetchPromos();
    }
  };

  const handleDuplicate = async (promo: any) => {
    const newPromo = { ...promo };
    delete newPromo.id;
    newPromo.nome = `${promo.nome} (Cópia)`;
    newPromo.status = 'Inativa';
    try {
      const id = `promo_${Date.now()}`;
      await setDoc(doc(db, 'promocoes', id), {
        ...newPromo,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      fetchPromos();
    } catch (err) {
      console.error(err);
      alert("Erro ao duplicar.");
    }
  };

  const toggleStatus = async (promo: any) => {
    const newStatus = promo.status === 'Ativa' ? 'Inativa' : 'Ativa';
    await setDoc(doc(db, 'promocoes', promo.id), { status: newStatus }, { merge: true });
    fetchPromos();
  };

  if (loading) return <div className="p-8 text-center text-gray-400">Carregando promoções...</div>;

  return (
    <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
      {!editingPromo ? (
        <>
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#ff4d00]">Promoções do Balcão PDV</h3>
              <p className="text-gray-400 text-sm">Gerencie todas as promoções, regras de horário, eventos e crédito promocional centralizados no painel.</p>
            </div>
            <button onClick={handleCreateNew} className="bg-[#ff4d00] text-black font-oswald font-bold px-4 py-2 uppercase rounded hover:bg-white transition-colors flex items-center gap-2">
              <Plus /> Nova Promoção
            </button>
          </div>

          <div className="space-y-4">
            {promocoes.map(p => (
              <div key={p.id} className="bg-white/5 border border-white/10 rounded p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <h4 className="font-oswald text-lg font-bold uppercase tracking-widest text-white">{p.nome}</h4>
                    <span className={`text-[10px] font-oswald px-2 py-0.5 rounded uppercase tracking-widest ${p.status === 'Ativa' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                      {p.status}
                    </span>
                    {p.valor !== undefined && (
                      <span className="text-xs font-oswald text-[#ff4d00] font-bold">
                        R$ {Number(p.valor || 0).toFixed(2)}
                      </span>
                    )}
                    {p.creditoConcedido > 0 && (
                      <span className="text-[10px] font-oswald bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded uppercase tracking-widest font-bold">
                        Crédito R$ {p.creditoConcedido}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-400">{p.descricao || p.observacoes || 'Sem descrição'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => toggleStatus(p)} title={p.status === 'Ativa' ? 'Desativar' : 'Ativar'} className="p-2 text-gray-400 hover:text-white transition-colors">
                    {p.status === 'Ativa' ? <EyeSlash size={20} /> : <Eye size={20} />}
                  </button>
                  <button onClick={() => handleDuplicate(p)} title="Duplicar" className="p-2 text-gray-400 hover:text-white transition-colors">
                    <Copy size={20} />
                  </button>
                  <button onClick={() => setEditingPromo(p)} title="Editar" className="p-2 text-blue-400 hover:text-blue-300 transition-colors">
                    <Pencil size={20} />
                  </button>
                  <button onClick={() => handleDelete(p.id)} title="Excluir" className="p-2 text-red-500 hover:text-red-400 transition-colors">
                    <Trash size={20} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-4">
            <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#ff4d00]">Editar Promoção: {editingPromo.nome}</h3>
            <button type="button" onClick={() => setEditingPromo(null)} className="text-gray-400 hover:text-white font-oswald uppercase text-sm">Voltar</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Nome da Promoção *</label>
              <input type="text" value={editingPromo.nome || ''} onChange={e=>setEditingPromo({...editingPromo, nome: e.target.value})} className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#ff4d00] text-white font-bold" required />
            </div>
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Valor do Ingresso (R$)</label>
              <input type="number" step="0.01" value={editingPromo.valor || 0} onChange={e=>setEditingPromo({...editingPromo, valor: Number(e.target.value)})} className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#ff4d00] text-white" />
            </div>
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Crédito Concedido (R$)</label>
              <input type="number" step="0.01" value={editingPromo.creditoConcedido || 0} onChange={e=>setEditingPromo({...editingPromo, creditoConcedido: Number(e.target.value)})} className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#ff4d00] text-white" placeholder="Ex: 120" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Status</label>
              <select value={editingPromo.status || 'Ativa'} onChange={e=>setEditingPromo({...editingPromo, status: e.target.value})} className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#ff4d00] text-white">
                <option value="Ativa">Ativa</option>
                <option value="Inativa">Inativa</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Horário Inicial (HH:MM)</label>
              <input type="time" value={editingPromo.horarioInicio || ''} onChange={e=>setEditingPromo({...editingPromo, horarioInicio: e.target.value})} className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#ff4d00] text-white" />
            </div>
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Horário Final / Limite (HH:MM)</label>
              <input type="time" value={editingPromo.horarioFim || ''} onChange={e=>setEditingPromo({...editingPromo, horarioFim: e.target.value})} className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#ff4d00] text-white" placeholder="Ex: 19:00" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Dias Disponíveis</label>
              <div className="flex flex-wrap gap-4 bg-[#111] p-3 border border-white/10 rounded">
                {['Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'].map(dia => (
                  <label key={dia} className="flex items-center gap-2 text-sm text-gray-300 font-barlow cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={Array.isArray(editingPromo.diasDisponiveis) && editingPromo.diasDisponiveis.includes(dia)} 
                      onChange={(e) => {
                        const current = Array.isArray(editingPromo.diasDisponiveis) ? editingPromo.diasDisponiveis : [];
                        if (e.target.checked) {
                          setEditingPromo({ ...editingPromo, diasDisponiveis: [...current, dia] });
                        } else {
                          setEditingPromo({ ...editingPromo, diasDisponiveis: current.filter((d: string) => d !== dia) });
                        }
                      }} 
                    />
                    {dia}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Eventos Específicos Exigidos (Vírgula para múltiplos)</label>
              <input 
                type="text" 
                value={Array.isArray(editingPromo.eventosDisponiveis) ? editingPromo.eventosDisponiveis.join(', ') : (editingPromo.eventosDisponiveis || '')} 
                onChange={e => setEditingPromo({ ...editingPromo, eventosDisponiveis: e.target.value.split(',').map((s: string) => s.trim().toUpperCase()).filter(Boolean) })} 
                className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#ff4d00] text-white" 
                placeholder="Ex: FISTING NIGHT, FULL FISTERS" 
              />
            </div>
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Itens Automáticos ao Abrir Comanda (Vírgula para múltiplos)</label>
              <input 
                type="text" 
                value={Array.isArray(editingPromo.itensAutomaticos) ? editingPromo.itensAutomaticos.join(', ') : (editingPromo.itensAutomaticos || '')} 
                onChange={e => setEditingPromo({ ...editingPromo, itensAutomaticos: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })} 
                className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#ff4d00] text-white" 
                placeholder="Ex: Toalha, Chinelo" 
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Observações / Instruções Operacionais</label>
            <textarea 
              value={editingPromo.observacoes || ''} 
              onChange={e=>setEditingPromo({...editingPromo, observacoes: e.target.value})} 
              className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#ff4d00] text-white font-barlow" 
              rows={3} 
            />
          </div>

          <div className="flex justify-end pt-6 border-t border-white/10 gap-3">
            <button type="button" onClick={() => setEditingPromo(null)} className="px-6 py-3 bg-white/10 text-white font-oswald uppercase text-sm rounded hover:bg-white/20">Cancelar</button>
            <button type="submit" className="bg-[#ff4d00] text-black font-oswald font-bold px-8 py-3 uppercase tracking-widest rounded hover:bg-white transition-colors flex items-center gap-2">
              <FloppyDisk size={20} /> Salvar Promoção
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
