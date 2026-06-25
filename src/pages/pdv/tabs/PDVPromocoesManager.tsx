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
      if (snap.empty) {
        // Seed default promotions
        const defaultPromo1 = {
          nome: '⭐ JUNTE E GANHE',
          descricao: 'Acumule pontos em compras e troque por ingressos VIP.',
          status: 'Ativa',
          dataInicio: new Date().toISOString().split('T')[0],
          dataFim: '',
          tipo: 'Pontos',
          regras: {
            pontosAntecipado: 10,
            pontosBalcao: 10,
            pontosPromo: 0,
            pontosVip: 0,
            pontosLoja: 1,
            pontosBar: 1,
            pontosResgate: 100,
          },
          beneficio: {
            tipo: 'Ingresso VIP',
            diasValidos: ['Sábado'],
            validadeDias: 30,
          },
          updatedAt: new Date().toISOString()
        };
        const defaultPromo2 = {
          nome: '⭐ VIP SEMANAL',
          descricao: 'Venha 2 vezes na mesma semana e ganhe 1 VIP.',
          status: 'Ativa',
          dataInicio: new Date().toISOString().split('T')[0],
          dataFim: '',
          tipo: 'Recorrencia',
          regras: {
            entradasNecessarias: 2,
          },
          beneficio: {
            tipo: 'Ingresso VIP',
            diasValidos: ['Quarta', 'Quinta', 'Sexta', 'Domingo'],
            validadeDias: 21,
          },
          updatedAt: new Date().toISOString()
        };
        await setDoc(doc(db, 'promocoes', 'promo_junte_ganhe'), defaultPromo1);
        await setDoc(doc(db, 'promocoes', 'promo_vip_semanal'), defaultPromo2);
        setPromocoes([{ id: 'promo_junte_ganhe', ...defaultPromo1 }, { id: 'promo_vip_semanal', ...defaultPromo2 }]);
      } else {
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setPromocoes(data);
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
      status: 'Inativa',
      dataInicio: '',
      dataFim: '',
      tipo: 'Pontos', // Pontos, Recorrencia
      regras: {
        pontosAntecipado: 0,
        pontosBalcao: 0,
        pontosPromo: 0,
        pontosVip: 0,
        pontosLoja: 0,
        pontosBar: 0,
        pontosResgate: 100,
        entradasNecessarias: 2, // VIP Semanal
      },
      beneficio: {
        tipo: 'Ingresso VIP',
        diasValidos: ['Sábado'], // Ex: ['Quarta', 'Quinta', 'Sexta', 'Domingo']
        validadeDias: 30, // Ex: 21 dias VIP Semanal
      }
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
              <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#ff4d00]">Promoções</h3>
              <p className="text-gray-400 text-sm">Gerencie todas as promoções, regras e benefícios em um único lugar.</p>
            </div>
            <button onClick={handleCreateNew} className="bg-rg-orange text-black font-oswald font-bold px-4 py-2 uppercase rounded hover:bg-white transition-colors flex items-center gap-2">
              <Plus /> Nova Promoção
            </button>
          </div>

          <div className="space-y-4">
            {promocoes.map(p => (
              <div key={p.id} className="bg-white/5 border border-white/10 rounded p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <h4 className="font-oswald text-lg font-bold uppercase tracking-widest">{p.nome}</h4>
                    <span className={`text-[10px] font-oswald px-2 py-0.5 rounded uppercase tracking-widest ${p.status === 'Ativa' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                      {p.status}
                    </span>
                    <span className="text-[10px] font-oswald bg-white/10 text-gray-300 px-2 py-0.5 rounded uppercase tracking-widest">
                      {p.tipo}
                    </span>
                  </div>
                  <p className="text-sm text-gray-400">{p.descricao || 'Sem descrição'}</p>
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
            {promocoes.length === 0 && (
              <div className="text-center text-gray-500 p-8 border border-white/5 border-dashed rounded">
                Nenhuma promoção cadastrada.
              </div>
            )}
          </div>
        </>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#ff4d00]">Editar Promoção</h3>
            <button type="button" onClick={() => setEditingPromo(null)} className="text-gray-400 hover:text-white font-oswald uppercase text-sm">Voltar</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-500 mb-1">Nome da Promoção *</label>
              <input type="text" value={editingPromo.nome} onChange={e=>setEditingPromo({...editingPromo, nome: e.target.value})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white" required />
            </div>
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-500 mb-1">Tipo *</label>
              <select value={editingPromo.tipo} onChange={e=>setEditingPromo({...editingPromo, tipo: e.target.value})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white" required>
                <option value="Pontos">Pontos (Ex: Junte e Ganhe)</option>
                <option value="Recorrencia">Recorrência (Ex: VIP Semanal)</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-oswald uppercase text-gray-500 mb-1">Descrição</label>
              <textarea value={editingPromo.descricao} onChange={e=>setEditingPromo({...editingPromo, descricao: e.target.value})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white" rows={2} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-500 mb-1">Status</label>
              <select value={editingPromo.status} onChange={e=>setEditingPromo({...editingPromo, status: e.target.value})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white">
                <option value="Ativa">Ativa</option>
                <option value="Inativa">Inativa</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-500 mb-1">Data de Início</label>
              <input type="date" value={editingPromo.dataInicio} onChange={e=>setEditingPromo({...editingPromo, dataInicio: e.target.value})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white" />
            </div>
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-500 mb-1">Data Final (Opcional)</label>
              <input type="date" value={editingPromo.dataFim} onChange={e=>setEditingPromo({...editingPromo, dataFim: e.target.value})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white" />
            </div>
          </div>

          <div className="border-t border-white/10 pt-6">
            <h4 className="font-oswald uppercase text-[#ff4d00] tracking-widest mb-4">Regras da Promoção</h4>
            {editingPromo.tipo === 'Pontos' ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[10px] font-oswald uppercase text-gray-500 mb-1">Pontos Ingresso Antecipado</label>
                  <input type="number" value={editingPromo.regras?.pontosAntecipado} onChange={e=>setEditingPromo({...editingPromo, regras: {...editingPromo.regras, pontosAntecipado: Number(e.target.value)}})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white text-center" />
                </div>
                <div>
                  <label className="block text-[10px] font-oswald uppercase text-gray-500 mb-1">Pontos Ingresso Balcão</label>
                  <input type="number" value={editingPromo.regras?.pontosBalcao} onChange={e=>setEditingPromo({...editingPromo, regras: {...editingPromo.regras, pontosBalcao: Number(e.target.value)}})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white text-center" />
                </div>
                <div>
                  <label className="block text-[10px] font-oswald uppercase text-gray-500 mb-1">Pontos Ingresso Promo</label>
                  <input type="number" value={editingPromo.regras?.pontosPromo} onChange={e=>setEditingPromo({...editingPromo, regras: {...editingPromo.regras, pontosPromo: Number(e.target.value)}})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white text-center" />
                </div>
                <div>
                  <label className="block text-[10px] font-oswald uppercase text-gray-500 mb-1">Pontos Ingresso VIP</label>
                  <input type="number" value={editingPromo.regras?.pontosVip} onChange={e=>setEditingPromo({...editingPromo, regras: {...editingPromo.regras, pontosVip: Number(e.target.value)}})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white text-center" />
                </div>
                <div>
                  <label className="block text-[10px] font-oswald uppercase text-gray-500 mb-1">Pontos Loja (por R$)</label>
                  <input type="number" value={editingPromo.regras?.pontosLoja} onChange={e=>setEditingPromo({...editingPromo, regras: {...editingPromo.regras, pontosLoja: Number(e.target.value)}})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white text-center" />
                </div>
                <div>
                  <label className="block text-[10px] font-oswald uppercase text-gray-500 mb-1">Pontos Bar (por R$)</label>
                  <input type="number" value={editingPromo.regras?.pontosBar} onChange={e=>setEditingPromo({...editingPromo, regras: {...editingPromo.regras, pontosBar: Number(e.target.value)}})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white text-center" />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-oswald uppercase text-[#ff4d00] mb-1">Pontos Necessários p/ Resgate</label>
                  <input type="number" value={editingPromo.regras?.pontosResgate} onChange={e=>setEditingPromo({...editingPromo, regras: {...editingPromo.regras, pontosResgate: Number(e.target.value)}})} className="w-full bg-[#111] border border-[#ff4d00] p-2 text-sm rounded outline-none focus:border-white text-white text-center font-bold" />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-oswald uppercase text-gray-500 mb-1">Entradas Necessárias (na Mesma Semana)</label>
                  <input type="number" value={editingPromo.regras?.entradasNecessarias} onChange={e=>setEditingPromo({...editingPromo, regras: {...editingPromo.regras, entradasNecessarias: Number(e.target.value)}})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white" />
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-white/10 pt-6">
            <h4 className="font-oswald uppercase text-[#ff4d00] tracking-widest mb-4">Benefício / Voucher</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-oswald uppercase text-gray-500 mb-1">Tipo de Benefício</label>
                <input type="text" value={editingPromo.beneficio?.tipo} onChange={e=>setEditingPromo({...editingPromo, beneficio: {...editingPromo.beneficio, tipo: e.target.value}})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white" placeholder="Ex: Ingresso VIP" />
              </div>
              <div>
                <label className="block text-xs font-oswald uppercase text-gray-500 mb-1">Validade do Voucher (em dias)</label>
                <input type="number" value={editingPromo.beneficio?.validadeDias} onChange={e=>setEditingPromo({...editingPromo, beneficio: {...editingPromo.beneficio, validadeDias: Number(e.target.value)}})} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00] text-white" />
              </div>
              <div>
                <label className="block text-xs font-oswald uppercase text-gray-500 mb-1">Dias da Semana Válidos</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'].map(dia => (
                    <label key={dia} className="flex items-center gap-1 text-xs text-gray-300">
                      <input type="checkbox" checked={editingPromo.beneficio?.diasValidos?.includes(dia)} onChange={(e) => {
                        const dias = editingPromo.beneficio?.diasValidos || [];
                        if (e.target.checked) {
                          setEditingPromo({...editingPromo, beneficio: {...editingPromo.beneficio, diasValidos: [...dias, dia]}});
                        } else {
                          setEditingPromo({...editingPromo, beneficio: {...editingPromo.beneficio, diasValidos: dias.filter((d: string) => d !== dia)}});
                        }
                      }} /> {dia}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-6 border-t border-white/10">
            <button type="submit" className="bg-rg-orange text-black font-oswald font-bold px-8 py-3 uppercase tracking-widest rounded hover:bg-white transition-colors flex items-center gap-2">
              <FloppyDisk size={20} /> Salvar Promoção
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
