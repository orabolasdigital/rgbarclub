import React, { useState } from 'react';
import { Target, Wallet, TrendUp, Receipt, Users, Monitor, UserPlus, Star, CaretUp, CaretDown, CheckCircle, Warning, Clock, Ticket, BeerBottle, Money, Tag, MagnifyingGlass, X, WhatsappLogo, Phone, Envelope, Printer, Article, UserCircle } from '@phosphor-icons/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { useDashboardData } from './dashboard/useDashboardData';

export function PDVDashboard({ caixaAberto, horaAbertura, setActiveTab }: any) {
  const { loading, data, refreshData } = useDashboardData(caixaAberto, horaAbertura);
  const [updatingStock, setUpdatingStock] = useState(false);
  const [localStock, setLocalStock] = useState<any[]>([]);

  // State for Entradas Antecipadas search, sort & contact profile modal
  const [entradasSearch, setEntradasSearch] = useState('');
  const [entradasSortField, setEntradasSortField] = useState<'dataCompra' | 'clienteNome' | 'dataEvento' | 'eventoNome' | 'valor' | 'codigo' | 'validade' | 'status'>('dataCompra');
  const [entradasSortDirection, setEntradasSortDirection] = useState<'asc' | 'desc'>('desc');
  const [selectedContact, setSelectedContact] = useState<any>(null);
  const [loadingContact, setLoadingContact] = useState(false);
  const [processingBaixa, setProcessingBaixa] = useState(false);

  const getValidadeDate = (dataEventoStr: string, dataCompraStr?: string) => {
    let baseDate: Date | null = null;
    if (dataEventoStr && dataEventoStr !== 'N/A') {
      if (dataEventoStr.includes('-')) {
        const parts = dataEventoStr.split('T')[0].split('-');
        if (parts.length === 3) {
          baseDate = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 12, 0, 0);
        }
      } else if (dataEventoStr.includes('/')) {
        const parts = dataEventoStr.split(' ')[0].split('/');
        if (parts.length === 3) {
          baseDate = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10), 12, 0, 0);
        }
      }
    }
    if (!baseDate && dataCompraStr) {
      baseDate = new Date(dataCompraStr);
    }
    if (!baseDate || isNaN(baseDate.getTime())) return '-';
    const validadeDate = new Date(baseDate);
    validadeDate.setDate(validadeDate.getDate() + 7);
    const dd = String(validadeDate.getDate()).padStart(2, '0');
    const mm = String(validadeDate.getMonth() + 1).padStart(2, '0');
    const yyyy = validadeDate.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const handleOpenContactProfile = async (ing: any) => {
    setLoadingContact(true);
    try {
      const { collection, query, where, getDocs, limit } = await import('firebase/firestore');
      const termName = (ing.clienteNome || '').trim();
      const termEmail = (ing.clienteEmail || ing.email || '').trim().toLowerCase();
      const termPhone = (ing.clienteWhatsapp || ing.whatsapp || ing.telefone || '').replace(/\D/g, '');

      const termDoc = (ing.clienteDocumento || ing.documento || ing.cpf || '').replace(/\D/g, '');

      let contactMatch: any = null;

      if (termEmail) {
        const qEmail = query(collection(db, 'crm_contatos'), where('email', '==', termEmail), limit(1));
        const sEmail = await getDocs(qEmail);
        if (!sEmail.empty) contactMatch = { id: sEmail.docs[0].id, ...sEmail.docs[0].data() };
      }

      if (!contactMatch && termPhone) {
        const qPhone = query(collection(db, 'crm_contatos'), where('whatsapp', '==', termPhone), limit(1));
        const sPhone = await getDocs(qPhone);
        if (!sPhone.empty) contactMatch = { id: sPhone.docs[0].id, ...sPhone.docs[0].data() };
      }

      if (!contactMatch && termDoc) {
        const qDoc = query(collection(db, 'crm_contatos'), where('documento', '==', termDoc), limit(1));
        const sDoc = await getDocs(qDoc);
        if (!sDoc.empty) contactMatch = { id: sDoc.docs[0].id, ...sDoc.docs[0].data() };
      }

      if (!contactMatch && termName) {
        const parts = termName.split(' ');
        const firstName = parts[0];
        const qName = query(collection(db, 'crm_contatos'), where('nome', '==', firstName), limit(50));
        const sName = await getDocs(qName);
        if (!sName.empty) {
          const match = sName.docs.find(d => {
            const dData = d.data();
            const fullName = `${dData.nome || ''} ${dData.sobrenome || ''}`.trim().toLowerCase();
            return fullName.includes(termName.toLowerCase()) || termName.toLowerCase().includes(fullName);
          });
          if (match) {
            contactMatch = { id: match.id, ...match.data() };
          }
        }
      }

      if (contactMatch) {
        if (!contactMatch.email && ing.clienteEmail) contactMatch.email = ing.clienteEmail;
        if (!contactMatch.whatsapp && ing.clienteWhatsapp) contactMatch.whatsapp = ing.clienteWhatsapp;
        if (!contactMatch.documento && ing.clienteDocumento) contactMatch.documento = ing.clienteDocumento;
      } else {
        contactMatch = {
          id: ing.id || 'temp_' + Date.now(),
          nome: ing.clienteNome || 'Cliente',
          sobrenome: '',
          email: ing.clienteEmail || '',
          whatsapp: ing.clienteWhatsapp || '',
          documento: ing.clienteDocumento || '',
          status: 'ATIVO',
          canais: ['INGRESSOS', 'SITE'],
          tags: ['SITE', 'CLIENTE', 'INGRESSOS'],
          valorTotalGasto: ing.valor || 0,
          createdAt: ing.dataCompra,
          updatedAt: ing.dataCompra,
          historico: [
            {
              date: ing.dataCompra,
              description: `Compra Ingresso Antecipado: ${ing.eventoNome?.replace(/^Antecipado:\s*/i, '')} (${ing.codigo})`,
              canal: 'Ingressos'
            }
          ]
        };
      }

      setSelectedContact(contactMatch);
    } catch (e) {
      console.error('Erro ao buscar contato no CRM:', e);
    } finally {
      setLoadingContact(false);
    }
  };

  const handleBaixarExpirados7Dias = async () => {
    const confirm = window.confirm("Deseja dar baixa automática em todas as entradas antecipadas com mais de 7 dias de validade?");
    if (!confirm) return;

    setProcessingBaixa(true);
    try {
      const res = await fetch('/api/admin/pdv/baixar-antecipados-expirados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const resData = await res.json();
      if (resData.success) {
        alert(resData.message || 'Baixa realizada com sucesso!');
        refreshData();
      } else {
        alert(resData.error || 'Erro ao dar baixa em entradas expiradas.');
      }
    } catch (e: any) {
      alert('Erro de comunicação com o servidor: ' + e.message);
    } finally {
      setProcessingBaixa(false);
    }
  };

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
      } else if (entradasSortField === 'validade') {
        valA = getValidadeDate(a.dataEvento, a.dataCompra);
        valB = getValidadeDate(b.dataEvento, b.dataCompra);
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
         </div>           {/* ENTRADAS SITE */}
          <div className="bg-white/5 border border-white/10 rounded p-4 flex flex-col gap-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-3">
                 <div className="flex flex-col gap-2">
                    <h4 className="font-barlow font-bold text-sm text-gray-300 uppercase tracking-widest flex items-center gap-2">
                       <Ticket size={18} className="text-[#ff4d00]" />
                       Entradas Antecipadas - {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).toUpperCase()}
                    </h4>
                    <div className="flex items-center gap-2 flex-wrap text-xs font-oswald tracking-widest">
                       <span className="bg-white/10 border border-white/20 px-2.5 py-0.5 rounded text-white font-bold">
                          COMPRADOS NO MÊS: <span className="text-[#ff4d00] font-black">{movimento.resumoEntradasMes?.totalVendidos || movimento.entradasSite?.length || 0}</span>
                       </span>
                       <span className="bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded text-emerald-400 font-bold">
                          ATIVOS: <span className="text-emerald-400 font-black">{movimento.resumoEntradasMes?.totalAtivos || 0}</span>
                       </span>
                       <span className="bg-red-500/15 border border-red-500/30 px-2.5 py-0.5 rounded text-red-400 font-bold">
                          USADOS: <span className="text-red-400 font-black">{movimento.resumoEntradasMes?.totalUsados || 0}</span>
                       </span>
                       <span className="bg-[#ff4d00]/15 border border-[#ff4d00]/30 px-2.5 py-0.5 rounded text-[#ff4d00] font-bold">
                          VALOR TOTAL: R$ {(movimento.resumoEntradasMes?.valorTotal || 0).toFixed(2).replace('.', ',')}
                       </span>
                    </div>
                 </div>
                 
                 <div className="relative w-full md:w-80 self-end">
                    <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input
                       type="text"
                       placeholder="Pesquisar cliente, evento, código, valor..."
                       value={entradasSearch}
                       onChange={(e) => setEntradasSearch(e.target.value)}
                       className="w-full bg-black/80 border border-white/15 focus:border-[#ff4d00] rounded pl-9 pr-8 py-2 text-xs text-white placeholder-gray-500 outline-none transition-colors"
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
                          <th className="py-2.5 px-2 cursor-pointer hover:text-[#ff4d00] transition-colors" onClick={() => handleEntradasSort('dataEvento')} title="Clique para ordenar por data do evento">
                             <div className="flex items-center gap-1">
                                <span>Data do Evento</span>
                                {entradasSortField === 'dataEvento' ? (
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
                          <th className="py-2.5 px-2 cursor-pointer hover:text-[#ff4d00] transition-colors" onClick={() => handleEntradasSort('validade' as any)} title="Clique para ordenar por data de validade (Data do evento + 7 dias)">
                             <div className="flex items-center gap-1">
                                <span>Validade</span>
                                {entradasSortField === 'validade' ? (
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
                             <td className="py-2 px-2 whitespace-nowrap">{new Date(ing.dataCompra).toLocaleString('pt-BR')}</td>
                             <td className="py-2 px-2 font-medium">
                                <button
                                   onClick={() => handleOpenContactProfile(ing)}
                                   className="text-left text-white hover:text-[#ff4d00] underline underline-offset-2 decoration-[#ff4d00]/50 font-bold transition-colors cursor-pointer flex items-center gap-1.5 group/btn"
                                   title="Clique para abrir perfil completo e histórico do cliente"
                                >
                                   <span>{ing.clienteNome}</span>
                                   <Users size={14} className="text-gray-400 group-hover/btn:text-[#ff4d00] shrink-0" />
                                </button>
                             </td>
                             <td className="py-2 px-2 text-gray-300 font-medium whitespace-nowrap">
                                {(ing.dataEvento && ing.dataEvento !== 'N/A') ? (ing.dataEvento.includes('-') ? ing.dataEvento.split('-').reverse().join('/') : ing.dataEvento) : '-'}
                             </td>
                             <td className="py-2 px-2">{ing.eventoNome?.replace(/^Antecipado:\s*/i, '')}</td>
                             <td className="py-2 px-2 text-[#ff4d00] font-semibold whitespace-nowrap">R$ {Number(ing.valor).toFixed(2).replace('.',',')}</td>
                             <td className="py-2 px-2 font-mono text-xs whitespace-nowrap">{ing.codigo}</td>
                             <td className="py-2 px-2 text-gray-400 text-xs font-semibold whitespace-nowrap">
                                {getValidadeDate(ing.dataEvento, ing.dataCompra)}
                             </td>
                             <td className="py-2 px-2 whitespace-nowrap">
                                {ing.status === 'usado' ? (
                                   <span className="text-red-400 uppercase text-xs font-oswald bg-red-500/15 border border-red-500/30 px-2.5 py-0.5 rounded font-bold">Usado</span>
                                ) : (
                                   <span className="text-emerald-400 uppercase text-xs font-oswald bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded font-bold">Ativo</span>
                                )}
                             </td>
                          </tr>
                       ))}
                       {filteredAndSortedEntradas.length === 0 && (
                          <tr><td colSpan={8} className="py-6 text-center text-gray-500">{entradasSearch ? 'Nenhuma entrada antecipada encontrada para esta pesquisa.' : 'Nenhum ingresso antecipado aprovado.'}</td></tr>
                       )}
                    </tbody>
                 </table>
                 </div>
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

      {/* POPUP / SIDEBAR DO PERFIL COMPLETO DO CONTATO */}
      {selectedContact && (
        <>
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[140] transition-opacity" onClick={() => setSelectedContact(null)}></div>
          <div className="fixed top-0 right-0 h-full w-[500px] max-w-full z-[150] bg-[#0A0A0A] border-l border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.9)] p-6 flex flex-col gap-6 font-barlow">
            <div className="flex justify-between items-center border-b border-white/10 pb-4 shrink-0">
              <h3 className="font-oswald text-2xl text-white uppercase tracking-wider flex items-center gap-2">
                 <UserCircle className="text-[#ff4d00]" size={28} /> Perfil Completo do Cliente
              </h3>
              <button onClick={() => setSelectedContact(null)} className="text-gray-400 hover:text-white p-1 transition-colors">
                <X size={24} />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-6 custom-scrollbar">
               {/* Status & Gasto */}
               <div className="flex gap-2 items-center shrink-0">
                 <span className="px-2.5 py-1 text-xs font-oswald uppercase tracking-widest rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold flex items-center gap-1.5">
                   <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                   {selectedContact.status || 'ATIVO'}
                 </span>
                 <span className="px-2.5 py-1 text-xs font-oswald uppercase tracking-widest rounded bg-[#ff4d00]/20 text-[#ff4d00] border border-[#ff4d00]/30 font-bold">
                   Gasto Total: R$ {Number(selectedContact.valorTotalGasto || 0).toFixed(2).replace('.', ',')}
                 </span>
                </div>

                {/* Alerta de Contato Incompleto / Sem E-mail e WhatsApp */}
                {(!selectedContact.email || !selectedContact.whatsapp || selectedContact.email === 'andergomes.sp@gmail.com' || (selectedContact.whatsapp && selectedContact.whatsapp.includes('983353793'))) && (
                   <div className="bg-amber-950/80 border border-amber-500/60 p-3.5 rounded text-amber-200 text-xs font-barlow flex flex-col gap-1">
                      <div className="font-bold font-oswald text-xs text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                         ⚠️ ATENÇÃO: Cadastro de Contato Incompleto / Incorreto
                      </div>
                      <p className="text-gray-300 text-[11px] leading-relaxed">
                         Este perfil não possui e-mail ou WhatsApp cadastrado (ou continha dados da equipe). Por favor, solicite os dados reais ao cliente e atualize no CRM.
                      </p>
                   </div>
                )}

               {/* Grid de Informações Rápidas */}
               <div className="grid grid-cols-2 gap-4 bg-white/5 p-4 rounded border border-white/10">
                  <div>
                    <label className="block text-[11px] font-oswald text-gray-400 uppercase mb-1">Nome</label>
                    <div className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow rounded text-sm font-semibold">
                      {selectedContact.nome || '-'} {selectedContact.sobrenome || ''}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-oswald text-gray-400 uppercase mb-1">CPF / Documento</label>
                    <div className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow rounded text-sm">
                      {selectedContact.documento || '-'}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-oswald text-gray-400 uppercase mb-1 flex justify-between items-center">
                      <span>WhatsApp</span>
                      {selectedContact.whatsapp && (
                        <a 
                          href={(() => {
                            const cleanPhone = selectedContact.whatsapp.replace(/\D/g, '');
                            return cleanPhone.startsWith('55') ? `https://wa.me/${cleanPhone}` : `https://wa.me/55${cleanPhone}`;
                          })()}
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded flex items-center gap-1 transition-colors uppercase tracking-widest text-[10px]"
                        >
                          <WhatsappLogo size={12} weight="fill" /> Chamar no WhatsApp
                        </a>
                      )}
                    </label>
                    <div className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow rounded text-sm">
                      {selectedContact.whatsapp || '-'}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-oswald text-gray-400 uppercase mb-1">E-mail</label>
                    <div className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow rounded text-sm">
                      {selectedContact.email || '-'}
                    </div>
                  </div>
               </div>

               {/* TAGS */}
               {selectedContact.tags && selectedContact.tags.length > 0 && (
                  <div className="pt-2 border-t border-white/10">
                     <label className="block text-xs font-oswald text-gray-400 uppercase tracking-widest mb-2">Tags & Classificação</label>
                     <div className="flex gap-1.5 flex-wrap">
                        {selectedContact.tags.map((t: string) => (
                           <span key={t} className="px-2 py-0.5 text-[10px] font-oswald uppercase tracking-widest rounded bg-[#ff4d00]/15 border border-[#ff4d00]/30 text-[#ff4d00] font-bold">
                              {t}
                           </span>
                        ))}
                     </div>
                  </div>
               )}

               {/* CANAIS / ORIGEM */}
               {selectedContact.canais && selectedContact.canais.length > 0 && (
                  <div className="pt-2 border-t border-white/10">
                     <label className="block text-xs font-oswald text-gray-400 uppercase tracking-widest mb-2">Origens / Canais</label>
                     <div className="flex gap-1.5 flex-wrap">
                        {selectedContact.canais.map((c: string) => (
                           <span key={c} className="px-2 py-0.5 text-[10px] font-oswald uppercase tracking-widest rounded bg-white/5 border border-white/20 text-gray-300">
                              {c}
                           </span>
                        ))}
                     </div>
                  </div>
               )}

               {/* HISTÓRICO COMPLETO */}
               <div className="pt-2 border-t border-white/10">
                  <label className="block text-xs font-oswald text-gray-300 uppercase tracking-widest mb-3 flex items-center justify-between">
                     <span>Histórico Completo do Cliente</span>
                     <span className="text-[10px] text-gray-500">{(selectedContact.historico || []).length} registros</span>
                  </label>
                  
                  <div className="space-y-3">
                     {(!selectedContact.historico || selectedContact.historico.length === 0) ? (
                        <p className="text-xs text-gray-500 italic">Nenhum histórico registrado no CRM para este contato.</p>
                     ) : (
                        selectedContact.historico.map((h: any, idx: number) => (
                           <div key={idx} className="flex gap-3 items-start bg-[#111] border border-white/5 p-3 rounded hover:border-white/15 transition-colors">
                              <div className="w-7 h-7 rounded-full bg-[#ff4d00]/10 border border-[#ff4d00]/30 flex items-center justify-center shrink-0 mt-0.5 text-[#ff4d00]">
                                 <Article size={14} />
                              </div>
                              <div className="flex-1 min-w-0">
                                 <div className="flex justify-between items-start mb-1 gap-2">
                                    <span className="text-xs font-oswald uppercase tracking-wider text-white font-bold">
                                       {h.canal || 'Registro'}
                                    </span>
                                    <span className="text-gray-500 text-[10px] font-barlow shrink-0">
                                       {h.date ? new Date(h.date).toLocaleString('pt-BR') : '-'}
                                    </span>
                                 </div>
                                 <p className="text-xs text-gray-300 font-barlow leading-relaxed break-words">
                                    {h.description || h.descricao || 'Atividade registrada'}
                                 </p>
                              </div>
                           </div>
                        ))
                     )}
                  </div>
               </div>

            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-white/10 flex justify-end gap-3 shrink-0 mt-auto">
               <button onClick={() => setSelectedContact(null)} className="px-5 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded text-white font-oswald text-xs uppercase tracking-widest font-bold transition-colors">
                 FECHAR PERFIL
               </button>
            </div>
          </div>
        </>
      )}

    </div>
  );
}
