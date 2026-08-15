import React, { useState } from 'react';
import { Target, Wallet, TrendUp, Receipt, Users, Monitor, UserPlus, Star, CaretUp, CaretDown, CheckCircle, Warning, Clock, Ticket, BeerBottle, Money, Tag, MagnifyingGlass } from '@phosphor-icons/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { useDashboardData } from './dashboard/useDashboardData';

export function PDVDashboard({ caixaAberto, horaAbertura, setActiveTab }: any) {
  const { loading, data, refreshData } = useDashboardData(caixaAberto, horaAbertura);
  const [updatingStock, setUpdatingStock] = useState(false);
  const [localStock, setLocalStock] = useState<any[]>([]);

  // State for Entradas Antecipadas search & sort
  const [entradasSearch, setEntradasSearch] = useState('');
  const [entradasSortField, setEntradasSortField] = useState<'dataCompra' | 'clienteNome' | 'eventoNome' | 'valor' | 'codigo' | 'dataEvento' | 'status'>('dataCompra');
  const [entradasSortDirection, setEntradasSortDirection] = useState<'asc' | 'desc'>('desc');

  const handleEntradasSort = (field: 'dataCompra' | 'clienteNome' | 'eventoNome' | 'valor' | 'codigo' | 'dataEvento' | 'status') => {
    if (entradasSortField === field) {
      setEntradasSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setEntradasSortField(field);
      setEntradasSortDirection(field === 'dataCompra' ? 'desc' : 'asc');
    }
  };

  React.useEffect(() => {
     if (data?.operacao?.estoqueBaixo) {
        setLocalStock(data.operacao.estoqueBaixo);
     }
  }, [data]);

  const { financeiro, movimento, operacao, eventos } = data || {};

  const filteredAndSortedEntradas = React.useMemo(() => {
    const rawList = movimento?.entradasSite || [];
    let list = [...rawList];

    if (entradasSearch.trim()) {
      const q = entradasSearch.toLowerCase().trim();
      list = list.filter((ing: any) => {
        const cliente = (ing.clienteNome || '').toLowerCase();
        const evento = (ing.eventoNome || '').replace(/^Antecipado:\s*/i, '').toLowerCase();
        const codigo = (ing.codigo || '').toLowerCase();
        const valor = String(ing.valor || '').toLowerCase();
        const dataEv = (ing.dataEvento || '').toLowerCase();
        const dataComp = (ing.dataCompra ? new Date(ing.dataCompra).toLocaleString('pt-BR') : '').toLowerCase();
        const statusStr = (ing.status === 'usado' ? 'usado' : 'aprovado').toLowerCase();

        return cliente.includes(q) ||
               evento.includes(q) ||
               codigo.includes(q) ||
               valor.includes(q) ||
               dataEv.includes(q) ||
               dataComp.includes(q) ||
               statusStr.includes(q);
      });
    }

    list.sort((a: any, b: any) => {
      let valA: any = a[entradasSortField];
      let valB: any = b[entradasSortField];

      if (entradasSortField === 'dataCompra') {
        valA = new Date(a.dataCompra || 0).getTime();
        valB = new Date(b.dataCompra || 0).getTime();
      } else if (entradasSortField === 'valor') {
        valA = Number(a.valor || 0);
        valB = Number(b.valor || 0);
      } else if (entradasSortField === 'eventoNome') {
        valA = (a.eventoNome || '').replace(/^Antecipado:\s*/i, '').toLowerCase();
        valB = (b.eventoNome || '').replace(/^Antecipado:\s*/i, '').toLowerCase();
      } else if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB || '').toString().toLowerCase();
      }

      if (valA < valB) return entradasSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return entradasSortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [movimento?.entradasSite, entradasSearch, entradasSortField, entradasSortDirection]);

  if (loading || !data) {
     return <div className="p-10 text-white font-barlow text-center">Calculando métricas e histórico em tempo real...</div>;
  }

  const handleUpdateStock = async (idx: number) => {
     const p = localStock[idx];
     if (p.novoEstoque === p.estoqueAtual) return;
     setUpdatingStock(true);
     try {
        await updateDoc(doc(db, 'pdv_produtos', p.id), { estoqueAtual: Number(p.novoEstoque) });
        await refreshData();
     } catch(e) {
        alert("Erro ao atualizar estoque.");
     }
     setUpdatingStock(false);
  };

  const hasCriticalStock = localStock.some(p => Number(p.novoEstoque || 0) <= 0);

  const getMetaIndicator = (real: number, target: number) => {
    if (target === undefined) return null;
    const superou = real >= target;
    return superou ? (
      <CaretUp className="text-green-500 inline-block align-middle ml-1" size={14} weight="bold" />
    ) : (
      <CaretDown className="text-red-500 inline-block align-middle ml-1" size={14} weight="bold" />
    );
  };

  return (
    <div className="flex flex-col gap-6 w-full h-full pb-20 p-2 animate-in slide-in-from-bottom-4">
      
      {/* 1. FINANCEIRO */}
      <section className="bg-black p-6 rounded border border-white/5 shadow-md flex flex-col gap-6">
         <h2 className="font-oswald md:font-alfa font-bold text-2xl text-[#ff4d00] uppercase tracking-wider">Financeiro</h2>
         
         {/* META DO DIA / FATURAMENTO DO MÊS */}
         <div className="bg-white/5 p-6 rounded border border-white/10 flex flex-col gap-4">
            <div className="flex justify-between items-end">
               <div>
                  <h3 className="font-barlow font-bold text-xl uppercase tracking-widest text-[#ff4d00] flex items-center gap-2 mb-1">
                     <Target size={24} /> {caixaAberto ? 'Meta do Dia (Real vs Estimado)' : 'Faturamento do Mês'}
                  </h3>
                  <p className="font-barlow text-sm text-gray-400">
                     {caixaAberto 
                       ? (financeiro.faturamentoTurno < financeiro.metaFinanceira 
                         ? `Faltam R$ ${(financeiro.metaFinanceira - financeiro.faturamentoTurno).toFixed(2).replace('.', ',')} para atingir a meta.` 
                         : `Meta atingida! Parabéns!`)
                       : `Faturamento consolidado do mês vigente.`}
                  </p>
               </div>
               <div className="text-right">
                  <h2 className="font-oswald md:font-alfa font-bold text-3xl text-white">
                     R$ {financeiro.faturamentoTurno.toFixed(2).replace('.', ',')}
                  </h2>
                  {caixaAberto && (
                     <p className="font-barlow font-bold tracking-widest text-xs text-gray-500 uppercase mt-1">
                        Meta: R$ {financeiro.metaFinanceira.toFixed(2).replace('.', ',')}
                     </p>
                  )}
               </div>
            </div>
            {caixaAberto && (
               <>
                  <div className="w-full h-4 bg-white/5 rounded-full overflow-hidden mt-2 border border-white/10 flex">
                     <div className="h-full transition-all duration-1000 bg-gradient-to-r from-[#ff4d00] to-[#ff6a2a]" style={{ width: `${financeiro.progressoFechadas}%` }}></div>
                     <div className="h-full transition-all duration-1000 bg-[#b33000]" title={`Antecipado: R$ ${(financeiro.receitaAntecipada||0).toFixed(2).replace('.',',')}`} style={{ width: `${financeiro.progressoAntecipado ?? 0}%` }}></div>
                     <div className="h-full transition-all duration-1000 bg-white/15 animate-pulse" style={{ width: `${financeiro.progressoAbertas}%` }}></div>
                  </div>
                  <div className="flex justify-between font-barlow text-xs text-gray-500 font-bold mt-1">
                     <div className="flex gap-4">
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#ff4d00]"></div> Confirmado</span>
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#b33000]"></div> Antecipado (R$ {(financeiro.receitaAntecipada||0).toFixed(2).replace('.',',')})</span>
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-white/20 animate-pulse"></div> Pendente</span>
                     </div>
                     <span>{financeiro.progressoMeta.toFixed(1)}%</span>
                  </div>
               </>
            )}
         </div>

         {/* TICKETS MÉDIOS */}
         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white/5 border border-white/10 rounded p-4 flex flex-col items-center text-center gap-2">
               <Ticket size={32} className="text-[#ff4d00]" weight="duotone" />
               <p className="font-barlow font-bold text-xs uppercase tracking-widest text-gray-400">T.M. Entrada</p>
               <h3 className="font-oswald text-2xl text-white">R$ {financeiro.ticketMedioEntrada.toFixed(2).replace('.', ',')}</h3>
            </div>
            <div className="bg-white/5 border border-white/10 rounded p-4 flex flex-col items-center text-center gap-2">
               <BeerBottle size={32} className="text-[#ff4d00]" weight="duotone" />
               <p className="font-barlow font-bold text-xs uppercase tracking-widest text-gray-400">T.M. Consumo</p>
               <h3 className="font-oswald text-2xl text-white">R$ {financeiro.ticketMedioConsumo.toFixed(2).replace('.', ',')}</h3>
            </div>
            <div className="bg-white/5 border border-[#ff4d00]/30 rounded p-4 flex flex-col items-center text-center gap-2">
               <Money size={32} className="text-[#ff4d00]" weight="duotone" />
               <p className="font-barlow font-bold text-xs uppercase tracking-widest text-[#ff4d00]">T.M. Geral</p>
               <h3 className="font-oswald text-2xl text-[#ff4d00]">R$ {financeiro.ticketMedioGeral.toFixed(2).replace('.', ',')}</h3>
            </div>
         </div>
      </section>

      {/* 2. MOVIMENTO */}
      <section className="bg-black p-6 rounded border border-white/5 shadow-md flex flex-col gap-6">
         <h2 className="font-oswald md:font-alfa font-bold text-2xl text-[#ff4d00] uppercase tracking-wider">Movimento</h2>
         
         {/* META CLIENTES / CLIENTES DO MÊS */}
         <div className="bg-white/5 p-6 rounded border border-white/10 flex flex-col gap-4">
            <div className="flex justify-between items-end">
               <div>
                  <h3 className="font-barlow font-bold text-xl uppercase tracking-widest text-[#ff4d00] flex items-center gap-2 mb-1">
                     <Users size={24} /> {caixaAberto ? 'Meta de Clientes' : 'Clientes no Mês'}
                  </h3>
               </div>
               <div className="text-right">
                  <h2 className="font-oswald font-bold text-3xl text-white">
                     {movimento.currentTotalClientes} 
                     {caixaAberto && <span className="text-sm text-gray-500">/ {Math.round(movimento.metaClientes)}</span>}
                  </h2>
               </div>
            </div>
            {caixaAberto && (
               <>
                  <div className="w-full h-4 bg-white/5 rounded-full overflow-hidden mt-2 border border-white/10 flex">
                     <div className="h-full transition-all duration-1000 bg-gradient-to-r from-[#ff4d00] to-[#ff6a2a]" style={{ width: `${movimento.progressoClientesFechados}%` }}></div>
                     <div className="h-full transition-all duration-1000 bg-white/15 animate-pulse" style={{ width: `${movimento.progressoClientesAbertos}%` }}></div>
                  </div>
                  <div className="flex justify-between font-barlow text-xs text-gray-500 font-bold mt-1">
                     <div className="flex gap-4">
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#ff4d00]"></div> Confirmado</span>
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-white/20 animate-pulse"></div> Pendente</span>
                     </div>
                     <span>{movimento.progressoClientes.toFixed(1)}%</span>
                  </div>
               </>
            )}
                 {/* TIPOS DE CLIENTES & ENTRADAS */}
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* TIPOS DE CLIENTES */}
            <div className="bg-white/5 border border-white/10 rounded p-4">
               <div className="flex justify-between items-center mb-4 border-b border-white/5 pb-2">
                  <h4 className="font-barlow font-bold text-sm text-gray-400 uppercase tracking-widest flex items-center gap-2">
                     Tipos de Clientes
                     {movimento.useHistoricalAverage && (
                        <span className="text-[9px] bg-green-500/10 text-green-400 border border-green-500/20 px-2 py-0.5 rounded font-bold uppercase">
                           Média 90 dias
                        </span>
                     )}
                  </h4>
               </div>
               <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm font-barlow">
                     <thead>
                        <tr className="border-b border-white/10 text-gray-500">
                           <th className="py-2">Perfil</th>
                           {movimento.last6Days?.map((d: any, idx: number) => (
                              <th key={idx} className="py-2 text-center">{d.dateStr}</th>
                           ))}
                        </tr>
                     </thead>
                     <tbody>
                        <tr className="border-b border-white/5 text-white">
                           <td className="py-2 flex items-center gap-2 whitespace-nowrap"><UserPlus className="text-[#ff4d00]"/> Novos</td>
                           {movimento.last6Days?.map((d: any, idx: number) => {
                              const dayOfWeekIndex = d.dateObj ? new Date(d.dateObj).getDay() : 0;
                              const metaDoDia = movimento.metasDiaSemana?.[dayOfWeekIndex.toString()] || {};
                              const target = metaDoDia.novos || 0;
                              return (
                                 <td key={idx} className="py-2 text-center text-[#ff4d00] font-bold font-oswald text-lg">
                                    <div className="flex flex-col items-center">
                                       <div className="flex items-center justify-center">
                                          <span>{d.novos}</span>
                                          {getMetaIndicator(d.novos, target)}
                                       </div>
                                       <span className="text-[10px] text-gray-500 font-medium">Meta: {target}</span>
                                    </div>
                                 </td>
                              );
                           })}
                        </tr>
                        <tr className="border-b border-white/5 text-white">
                           <td className="py-2 flex items-center gap-2 whitespace-nowrap"><Users className="text-[#ff4d00]"/> Cadastrados</td>
                           {movimento.last6Days?.map((d: any, idx: number) => {
                              const dayOfWeekIndex = d.dateObj ? new Date(d.dateObj).getDay() : 0;
                              const metaDoDia = movimento.metasDiaSemana?.[dayOfWeekIndex.toString()] || {};
                              const target = metaDoDia.cadastrados || 0;
                              return (
                                 <td key={idx} className="py-2 text-center text-gray-400 font-bold font-oswald text-lg">
                                    <div className="flex flex-col items-center">
                                       <div className="flex items-center justify-center">
                                          <span>{d.cadastrados}</span>
                                          {getMetaIndicator(d.cadastrados, target)}
                                       </div>
                                       <span className="text-[10px] text-gray-500 font-medium">Meta: {target}</span>
                                    </div>
                                 </td>
                              );
                           })}
                        </tr>

                     </tbody>
                  </table>
               </div>
            </div>

            {/* TIPOS DE ENTRADAS */}
            <div className="bg-white/5 border border-white/10 rounded p-4">
               <div className="flex justify-between items-center mb-4 border-b border-white/5 pb-2">
                  <h4 className="font-barlow font-bold text-sm text-gray-400 uppercase tracking-widest flex items-center gap-2">
                     Tipos de Entrada
                     {movimento.useHistoricalAverage && (
                        <span className="text-[9px] bg-green-500/10 text-green-400 border border-green-500/20 px-2 py-0.5 rounded font-bold uppercase">
                           Média 90 dias
                        </span>
                     )}
                  </h4>
               </div>
               <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm font-barlow">
                     <thead>
                        <tr className="border-b border-white/10 text-gray-500">
                           <th className="py-2">Tipo</th>
                           {movimento.last6Days?.map((d: any, idx: number) => (
                              <th key={idx} className="py-2 text-center">{d.dateStr}</th>
                           ))}
                        </tr>
                     </thead>
                     <tbody>
                        <tr className="border-b border-white/5 text-white">
                           <td className="py-2 flex items-center gap-2 whitespace-nowrap"><Ticket className="text-[#ff4d00]"/> Balcão</td>
                           {movimento.last6Days?.map((d: any, idx: number) => {
                              const dayOfWeekIndex = d.dateObj ? new Date(d.dateObj).getDay() : 0;
                              const metaDoDia = movimento.metasDiaSemana?.[dayOfWeekIndex.toString()] || {};
                              const target = metaDoDia.balcao || 0;
                              return (
                                 <td key={idx} className="py-2 text-center text-gray-400 font-bold font-oswald text-lg">
                                    <div className="flex flex-col items-center">
                                       <div className="flex items-center justify-center">
                                          <span>{d.balcao}</span>
                                          {getMetaIndicator(d.balcao, target)}
                                       </div>
                                       <span className="text-[10px] text-gray-500 font-medium">Meta: {target}</span>
                                    </div>
                                 </td>
                              );
                           })}
                        </tr>
                        <tr className="border-b border-white/5 text-white">
                           <td className="py-2 flex items-center gap-2 whitespace-nowrap"><Tag className="text-[#ff4d00]"/> Promo</td>
                           {movimento.last6Days?.map((d: any, idx: number) => {
                              const dayOfWeekIndex = d.dateObj ? new Date(d.dateObj).getDay() : 0;
                              const metaDoDia = movimento.metasDiaSemana?.[dayOfWeekIndex.toString()] || {};
                              const target = metaDoDia.promo || 0;
                              return (
                                 <td key={idx} className="py-2 text-center text-gray-400 font-bold font-oswald text-lg">
                                    <div className="flex flex-col items-center">
                                       <div className="flex items-center justify-center">
                                          <span>{d.promo}</span>
                                          {getMetaIndicator(d.promo, target)}
                                       </div>
                                       <span className="text-[10px] text-gray-500 font-medium">Meta: {target}</span>
                                    </div>
                                 </td>
                              );
                           })}
                        </tr>
                        <tr className="border-b border-white/5 text-white">
                           <td className="py-2 flex items-center gap-2 whitespace-nowrap"><Star className="text-[#ff4d00]"/> VIP</td>
                           {movimento.last6Days?.map((d: any, idx: number) => {
                              const dayOfWeekIndex = d.dateObj ? new Date(d.dateObj).getDay() : 0;
                              const metaDoDia = movimento.metasDiaSemana?.[dayOfWeekIndex.toString()] || {};
                              const target = metaDoDia.vip || 0;
                              return (
                                 <td key={idx} className="py-2 text-center text-gray-400 font-bold font-oswald text-lg">
                                    <div className="flex flex-col items-center">
                                       <div className="flex items-center justify-center">
                                          <span>{d.vip}</span>
                                          {getMetaIndicator(d.vip, target)}
                                       </div>
                                       <span className="text-[10px] text-gray-500 font-medium">Meta: {target}</span>
                                    </div>
                                 </td>
                              );
                           })}
                        </tr>
                        <tr className="border-b border-white/5 text-white">
                           <td className="py-2 flex items-center gap-2 whitespace-nowrap"><Monitor className="text-[#ff4d00]"/> Site</td>
                           {movimento.last6Days?.map((d: any, idx: number) => {
                              const dayOfWeekIndex = d.dateObj ? new Date(d.dateObj).getDay() : 0;
                              const metaDoDia = movimento.metasDiaSemana?.[dayOfWeekIndex.toString()] || {};
                              const target = metaDoDia.site || 0;
                              const valSite = d.site || 0;
                              return (
                                 <td key={idx} className="py-2 text-center text-gray-400 font-bold font-oswald text-lg">
                                    <div className="flex flex-col items-center">
                                       <div className="flex items-center justify-center">
                                          <span>{valSite}</span>
                                          {getMetaIndicator(valSite, target)}
                                       </div>
                                       <span className="text-[10px] text-gray-500 font-medium">Meta: {target}</span>
                                    </div>
                                 </td>
                              );
                           })}
                        </tr>
                     </tbody>
                  </table>
               </div>
            </div>
         </div>      </div>

         {/* ENTRADAS SITE */}
          <div className="bg-white/5 border border-white/10 rounded p-4 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                 <h4 className="font-barlow font-bold text-sm text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    Entradas Antecipadas ({filteredAndSortedEntradas.length} {entradasSearch ? `de ${movimento.entradasSite?.length || 0}` : ''} aprovados)
                 </h4>
                 
                 <div className="relative w-full sm:w-80">
                    <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input
                       type="text"
                       placeholder="Pesquisar cliente, evento, código, valor..."
                       value={entradasSearch}
                       onChange={(e) => setEntradasSearch(e.target.value)}
                       className="w-full bg-black/80 border border-white/15 focus:border-[#ff4d00] rounded pl-9 pr-8 py-1.5 text-xs text-white placeholder-gray-500 outline-none transition-colors"
                    />
                    {entradasSearch && (
                       <button
                          onClick={() => setEntradasSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white text-xs px-1"
                          title="Limpar pesquisa"
                       >
                          ✕
                       </button>
                    )}
                 </div>
              </div>

              <div className="overflow-x-auto">
                 <div style={{ maxHeight: '420px', overflowY: 'auto' }}>
                 <table className="w-full text-left border-collapse text-sm font-barlow">
                    <thead className="sticky top-0 bg-black z-10">
                       <tr className="border-b border-white/10 text-gray-400 uppercase text-xs tracking-wider select-none">
                          <th className="py-2.5 px-2 cursor-pointer hover:text-[#ff4d00] transition-colors" onClick={() => handleEntradasSort('dataCompra')} title="Clique para ordenar por data de cadastro">
                             <div className="flex items-center gap-1">
                                <span>Cadastro</span>
                                {entradasSortField === 'dataCompra' ? (
                                   entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#ff4d00]" weight="bold" /> : <CaretDown size={14} className="text-[#ff4d00]" weight="bold" />
                                ) : (
                                   <span className="text-gray-600 text-[10px]">↕</span>
                                )}
                             </div>
                          </th>
                          <th className="py-2.5 px-2 cursor-pointer hover:text-[#ff4d00] transition-colors" onClick={() => handleEntradasSort('clienteNome')} title="Clique para ordenar por cliente">
                             <div className="flex items-center gap-1">
                                <span>Cliente</span>
                                {entradasSortField === 'clienteNome' ? (
                                   entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#ff4d00]" weight="bold" /> : <CaretDown size={14} className="text-[#ff4d00]" weight="bold" />
                                ) : (
                                   <span className="text-gray-600 text-[10px]">↕</span>
                                )}
                             </div>
                          </th>
                          <th className="py-2.5 px-2 cursor-pointer hover:text-[#ff4d00] transition-colors" onClick={() => handleEntradasSort('eventoNome')} title="Clique para ordenar por evento">
                             <div className="flex items-center gap-1">
                                <span>Evento</span>
                                {entradasSortField === 'eventoNome' ? (
                                   entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#ff4d00]" weight="bold" /> : <CaretDown size={14} className="text-[#ff4d00]" weight="bold" />
                                ) : (
                                   <span className="text-gray-600 text-[10px]">↕</span>
                                )}
                             </div>
                          </th>
                          <th className="py-2.5 px-2 cursor-pointer hover:text-[#ff4d00] transition-colors" onClick={() => handleEntradasSort('valor')} title="Clique para ordenar por valor">
                             <div className="flex items-center gap-1">
                                <span>Valor</span>
                                {entradasSortField === 'valor' ? (
                                   entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#ff4d00]" weight="bold" /> : <CaretDown size={14} className="text-[#ff4d00]" weight="bold" />
                                ) : (
                                   <span className="text-gray-600 text-[10px]">↕</span>
                                )}
                             </div>
                          </th>
                          <th className="py-2.5 px-2 cursor-pointer hover:text-[#ff4d00] transition-colors" onClick={() => handleEntradasSort('codigo')} title="Clique para ordenar por código">
                             <div className="flex items-center gap-1">
                                <span>Código</span>
                                {entradasSortField === 'codigo' ? (
                                   entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#ff4d00]" weight="bold" /> : <CaretDown size={14} className="text-[#ff4d00]" weight="bold" />
                                ) : (
                                   <span className="text-gray-600 text-[10px]">↕</span>
                                )}
                             </div>
                          </th>
                          <th className="py-2.5 px-2 cursor-pointer hover:text-[#ff4d00] transition-colors" onClick={() => handleEntradasSort('dataEvento')} title="Clique para ordenar por data do evento">
                             <div className="flex items-center gap-1">
                                <span>Data</span>
                                {entradasSortField === 'dataEvento' ? (
                                   entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#ff4d00]" weight="bold" /> : <CaretDown size={14} className="text-[#ff4d00]" weight="bold" />
                                ) : (
                                   <span className="text-gray-600 text-[10px]">↕</span>
                                )}
                             </div>
                          </th>
                          <th className="py-2.5 px-2 cursor-pointer hover:text-[#ff4d00] transition-colors" onClick={() => handleEntradasSort('status')} title="Clique para ordenar por status">
                             <div className="flex items-center gap-1">
                                <span>Status</span>
                                {entradasSortField === 'status' ? (
                                   entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#ff4d00]" weight="bold" /> : <CaretDown size={14} className="text-[#ff4d00]" weight="bold" />
                                ) : (
                                   <span className="text-gray-600 text-[10px]">↕</span>
                                )}
                             </div>
                          </th>
                       </tr>
                    </thead>
                    <tbody>
                       {filteredAndSortedEntradas.map((ing: any) => (
                          <tr key={ing.id} className={`border-b border-white/5 hover:bg-white/5 transition-colors ${ing.status === 'usado' ? 'opacity-50' : 'text-white'}`}>
                             <td className="py-2 px-2">{new Date(ing.dataCompra).toLocaleString('pt-BR')}</td>
                             <td className="py-2 px-2 font-medium">{ing.clienteNome}</td>
                             <td className="py-2 px-2">{ing.eventoNome?.replace(/^Antecipado:\s*/i, '')}</td>
                             <td className="py-2 px-2 text-[#ff4d00] font-semibold">R$ {Number(ing.valor).toFixed(2).replace('.',',')}</td>
                             <td className="py-2 px-2 font-mono text-xs">{ing.codigo}</td>
                             <td className="py-2 px-2 text-gray-400">
                                {(ing.dataEvento && ing.dataEvento !== 'N/A') ? (ing.dataEvento.includes('-') ? ing.dataEvento.split('-').reverse().join('/') : ing.dataEvento) : '-'}
                             </td>
                             <td className="py-2 px-2">
                                {ing.status === 'usado' ? <span className="text-red-400 uppercase text-xs font-oswald bg-red-500/10 px-2 py-0.5 rounded">Usado</span> : <span className="text-green-400 uppercase text-xs font-oswald bg-green-500/10 px-2 py-0.5 rounded">Aprovado</span>}
                             </td>
                          </tr>
                       ))}
                       {filteredAndSortedEntradas.length === 0 && (
                          <tr><td colSpan={7} className="py-6 text-center text-gray-500">{entradasSearch ? 'Nenhuma entrada antecipada encontrada para esta pesquisa.' : 'Nenhum ingresso antecipado aprovado.'}</td></tr>
                       )}
                    </tbody>
                 </table>
                 </div>
              </div>
          </div>
      </section>

      {/* 3. OPERAÇÃO */}
      <section className="bg-black p-6 rounded border border-white/5 shadow-md flex flex-col gap-6">
         <h2 className="font-oswald md:font-alfa font-bold text-2xl text-[#ff4d00] uppercase tracking-wider">Operação</h2>
         
         <div className="bg-white/5 border border-white/10 rounded p-4 flex flex-col gap-4">
             <div className="flex justify-between items-center border-b border-white/5 pb-2">
                 <h4 className="font-barlow font-bold text-sm text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <Warning className="text-red-500"/> Produtos em Estoque Crítico
                 </h4>
             </div>
             
             {localStock.length === 0 ? (
                <div className="flex items-center gap-2 text-green-500 font-barlow text-sm py-4">
                   <CheckCircle size={24} /> Nenhum produto com estoque crítico. Estoque está operando normalmente.
                </div>
             ) : (
                <div className="overflow-x-auto">
                   <table className="w-full text-left border-collapse text-sm font-barlow">
                      <thead>
                         <tr className="border-b border-white/10 text-gray-500 uppercase font-oswald text-[10px] tracking-wider">
                            <th className="py-2">Produto</th>
                            <th className="py-2">Categoria</th>
                            <th className="py-2 text-center">Atual</th>
                            <th className="py-2 text-center">Mínimo</th>
                            <th className="py-2 text-center">Nova Qtd</th>
                            <th className="py-2 text-center">Status</th>
                            <th className="py-2 text-center">Ação</th>
                         </tr>
                      </thead>
                      <tbody>
                         {localStock.map((p, idx) => (
                            <tr key={p.id} className="border-b border-white/5 text-white">
                               <td className="py-2">{p.nome}</td>
                               <td className="py-2">{p.categoria || 'N/A'}</td>
                               <td className="py-2 text-center text-red-400 font-bold">{p.estoqueAtual}</td>
                               <td className="py-2 text-center text-gray-500">{p.estoqueMinimo}</td>
                               <td className="py-2 text-center">
                                  <input type="number" className="w-16 bg-[#111] border border-white/20 p-1 text-center rounded outline-none" value={p.novoEstoque} onChange={e => { const n = [...localStock]; n[idx].novoEstoque = Number(e.target.value); setLocalStock(n); }} />
                               </td>
                               <td className="py-2 text-center font-oswald text-xs uppercase tracking-wider text-red-500">
                                  {Number(p.novoEstoque) <= 0 ? 'Zerado' : 'Baixo'}
                               </td>
                               <td className="py-2 text-center">
                                  <button onClick={() => handleUpdateStock(idx)} disabled={updatingStock} className="bg-[#ff4d00] text-black px-3 py-1 font-oswald text-xs uppercase rounded hover:bg-white transition-colors">Salvar</button>
                               </td>
                            </tr>
                         ))}
                      </tbody>
                   </table>
                </div>
             )}


         </div>

         <div className="bg-white/5 border border-white/10 rounded p-4">
             <div className="flex justify-between items-center mb-4 border-b border-white/5 pb-2">
                <h4 className="font-barlow font-bold text-sm text-gray-400 uppercase tracking-widest">Fechamentos (Últimos 10)</h4>
             </div>
             <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm font-barlow">
                   <thead>
                      <tr className="border-b border-white/10 text-gray-500">
                         <th className="py-2">Evento</th>
                         <th className="py-2">Data</th>
                         <th className="py-2">Operador</th>
                         <th className="py-2">V. Sistema</th>
                         <th className="py-2">V. Informado</th>
                         <th className="py-2">Diferença</th>
                         <th className="py-2">Status</th>
                      </tr>
                   </thead>
                   <tbody>
                      {operacao.fechamentos.map((f: any) => {
                         const sist = f.faturamentoLiquido !== undefined ? Number(f.faturamentoLiquido) : ((f.totalDinheiroSistema || 0) + (f.totalMaquininhaSistema || 0) || 0);
                         const inf = f.valorInformado !== undefined ? Number(f.valorInformado) : ((f.totalDinheiroInformado || 0) + (f.totalMaquininhaInformado || 0) || sist || 0);
                         const diff = f.diferenca !== undefined ? Number(f.diferenca) : ((f.diffDinheiro || 0) + (f.diffMaquininha || 0) || (inf - sist) || 0);
                         let status = f.hasDivergence ? 'divergente' : 'correto';
                         if (f.status === 'pendente') status = 'pendente';
                         if (f.status === 'nulo') status = 'nulo';

                         return (
                            <tr key={f.id} className="border-b border-white/5 text-white">
                               <td className="py-2">{f.evento || '-'}</td>
                               <td className="py-2">{new Date(f.dataFechamento || f.dataAbertura).toLocaleString('pt-BR')}</td>
                               <td className="py-2">{f.operadorResponsavel || f.funcionarioFechamento || f.usuarioNome || 'Sistema'}</td>
                               <td className="py-2">R$ {sist.toFixed(2).replace('.',',')}</td>
                               <td className="py-2">R$ {inf.toFixed(2).replace('.',',')}</td>
                               <td className={`py-2 ${diff < -1 ? 'text-red-400' : diff > 1 ? 'text-yellow-400' : 'text-green-400'}`}>
                                  R$ {diff.toFixed(2).replace('.',',')}
                               </td>
                               <td className="py-2">
                                  {status === 'correto' && <span className="text-green-500 font-oswald text-xs uppercase">Correto</span>}
                                  {status === 'pendente' && <span className="text-yellow-500 font-oswald text-xs uppercase">Pendente</span>}
                                  {status === 'divergente' && <span className="text-red-500 font-oswald text-xs uppercase">Divergente</span>}
                                  {status === 'nulo' && <span className="text-gray-500 font-oswald text-xs uppercase">Nulo</span>}
                               </td>
                               
                            </tr>
                         );
                      })}
                      {operacao.fechamentos.length === 0 && (
                         <tr><td colSpan={7} className="py-4 text-center text-gray-500">Nenhum fechamento registrado.</td></tr>
                      )}
                   </tbody>
                </table>
             </div>
         </div>
      </section>

      {/* 4. EVENTOS */}
      <section className="bg-black p-6 rounded border border-white/5 shadow-md flex flex-col gap-6">
         <h2 className="font-oswald md:font-alfa font-bold text-2xl text-[#ff4d00] uppercase tracking-wider">Eventos</h2>
         
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white/5 border border-white/10 rounded p-4">
               <h4 className="font-barlow font-bold text-sm text-gray-400 uppercase tracking-widest mb-4 border-b border-white/5 pb-2">Mais Lucrativos</h4>
               <table className="w-full text-left text-sm font-barlow">
                  <thead><tr className="text-gray-500 border-b border-white/10"><th className="py-2">Evt</th><th className="py-2">Clientes</th><th className="py-2 text-right">Total (R$)</th></tr></thead>
                  <tbody>
                     {eventos.top5Mais.map((e:any, i:number) => (
                        <tr key={i} className="border-b border-white/5 text-white">
                           <td className="py-2">{i+1}. {e.name}</td>
                           <td className="py-2">{e.clientes}</td>
                           <td className="py-2 text-right text-green-400">{(e.total).toFixed(2).replace('.',',')}</td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
            
            <div className="bg-white/5 border border-white/10 rounded p-4">
               <h4 className="font-barlow font-bold text-sm text-gray-400 uppercase tracking-widest mb-4 border-b border-white/5 pb-2">Menos Lucrativos</h4>
               <table className="w-full text-left text-sm font-barlow">
                  <thead><tr className="text-gray-500 border-b border-white/10"><th className="py-2">Evt</th><th className="py-2">Clientes</th><th className="py-2 text-right">Total (R$)</th></tr></thead>
                  <tbody>
                     {eventos.top5Menos.map((e:any, i:number) => (
                        <tr key={i} className="border-b border-white/5 text-white">
                           <td className="py-2">{i+1}. {e.name}</td>
                           <td className="py-2">{e.clientes}</td>
                           <td className="py-2 text-right text-red-400">{(e.total).toFixed(2).replace('.',',')}</td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white/5 border border-white/10 rounded p-4 h-64 flex flex-col">
               <h4 className="font-barlow font-bold text-sm text-gray-400 uppercase tracking-widest mb-4 text-center">Meses (Receita)</h4>
               <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={eventos.chartMeses}>
                     <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                     <XAxis dataKey="mes" stroke="#666" tick={{fill: '#666', fontSize: 10}} />
                     <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{backgroundColor: '#111', borderColor: '#333'}} />
                     <Bar dataKey="receita" fill="#ff4d00" radius={[4,4,0,0]} />
                  </BarChart>
               </ResponsiveContainer>
            </div>
            <div className="bg-white/5 border border-white/10 rounded p-4 h-64 flex flex-col">
               <h4 className="font-barlow font-bold text-sm text-gray-400 uppercase tracking-widest mb-4 text-center">Dias (Faturamento)</h4>
               <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={eventos.chartDias}>
                     <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                     <XAxis dataKey="dia" stroke="#666" tick={{fill: '#666', fontSize: 10}} />
                     <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{backgroundColor: '#111', borderColor: '#333'}} />
                     <Bar dataKey="faturamento" fill="#ff4d00" radius={[4,4,0,0]} />
                  </BarChart>
               </ResponsiveContainer>
            </div>
            <div className="bg-white/5 border border-white/10 rounded p-4 h-64 flex flex-col">
               <h4 className="font-barlow font-bold text-sm text-gray-400 uppercase tracking-widest mb-4 text-center">Horários (Clientes)</h4>
               <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={eventos.chartHorarios}>
                     <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                     <XAxis dataKey="hora" stroke="#666" tick={{fill: '#666', fontSize: 10}} />
                     <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{backgroundColor: '#111', borderColor: '#333'}} />
                     <Bar dataKey="clientes" fill="#ff4d00" radius={[4,4,0,0]} />
                  </BarChart>
               </ResponsiveContainer>
            </div>
         </div>
      </section>

    </div>
  );
}
