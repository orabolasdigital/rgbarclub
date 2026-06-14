import React, { useState, useEffect, useMemo } from 'react';
import { 
  ChartBar, DownloadSimple, Users, Money, Receipt, 
  Funnel, ChartLineUp, Package, CalendarBlank, FilePdf, FileCsv,
  MagnifyingGlass, CheckSquareOffset
} from '@phosphor-icons/react';
import { collection, query, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { generateFechamentoPDF, generateFechamentoExcel } from '../../../lib/fechamentoExport';
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, ResponsiveContainer 
} from 'recharts';

export function PDVRelatorios() {
  const [activeReport, setActiveReport] = useState<string>('faturamentos');
  
  // Data States
  const [loading, setLoading] = useState(true);
  const [comandas, setComandas] = useState<any[]>([]);
  const [caixas, setCaixas] = useState<any[]>([]);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [clientes, setClientes] = useState<any[]>([]);
  const [eventos, setEventos] = useState<any[]>([]);

  // Faturamentos
  const [fatDataInicio, setFatDataInicio] = useState('');
  const [fatDataFim, setFatDataFim] = useState('');
  const [fatComparativo, setFatComparativo] = useState('none');
  const [fatChartType, setFatChartType] = useState('line');

  // Vendas
  const [vdDataInicio, setVdDataInicio] = useState('');
  const [vdDataFim, setVdDataFim] = useState('');
  const [vdItems, setVdItems] = useState<string[]>([]);
  const [vdCategorias, setVdCategorias] = useState<string[]>([]);
  const [vdClientes, setVdClientes] = useState<string[]>([]);
  const [vdBusca, setVdBusca] = useState('');
  const [vdView, setVdView] = useState('produto'); // produto, categoria, cliente, evento

  // Ranking
  const [rkDataInicio, setRkDataInicio] = useState('');
  const [rkDataFim, setRkDataFim] = useState('');
  const [rkType, setRkType] = useState('clientes'); // clientes, produtos, dias, horarios, ingressos, eventos

  const reportTypes = [
    { id: 'faturamentos', label: '1. Faturamentos', icon: Money },
    { id: 'fechamentos', label: '2. Fechamentos', icon: Receipt },
    { id: 'vendas', label: '3. Vendas', icon: Package },
    { id: 'ranking', label: '4. Ranking', icon: ChartLineUp },
  ];

  useEffect(() => {
    const defaultDataFim = new Date().toISOString().split('T')[0];
    const d30 = new Date();
    d30.setDate(d30.getDate() - 30);
    const defaultDataInicio = d30.toISOString().split('T')[0];

    setFatDataInicio(defaultDataInicio);
    setFatDataFim(defaultDataFim);
    setVdDataInicio(defaultDataInicio);
    setVdDataFim(defaultDataFim);
    setRkDataInicio(defaultDataInicio);
    setRkDataFim(defaultDataFim);

    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sCom, sCx, sProd, sCli, sEvt] = await Promise.all([
        getDocs(collection(db, 'comandas')),
        getDocs(collection(db, 'caixas_fechados')),
        getDocs(collection(db, 'pdv_produtos')),
        getDocs(collection(db, 'leads')),
        getDocs(collection(db, 'events'))
      ]);

      setComandas(sCom.docs.map(d => ({ id: d.id, ...d.data() })));
      setCaixas(sCx.docs.map(d => ({ id: d.id, ...d.data() })));
      setProdutos(sProd.docs.map(d => ({ id: d.id, ...d.data() })));
      setClientes(sCli.docs.map(d => ({ id: d.id, ...d.data() })));
      setEventos(sEvt.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const isBetweenDates = (dateStr: string, start: string, end: string) => {
    if (!dateStr || !start || !end) return false;
    const d = new Date(dateStr).getTime();
    const s = new Date(start).getTime();
    const e = new Date(end).setHours(23, 59, 59, 999);
    return d >= s && d <= e;
  };

  const renderFaturamentos = () => {
    // Filtrar comandas do periodo
    const currentPeriodComandas = comandas.filter(c => 
      c.status === 'paga' && c.dataPagamento && isBetweenDates(c.dataPagamento, fatDataInicio, fatDataFim)
    );

    let compPeriodComandas: any[] = [];
    let compStart = '';
    let compEnd = '';

    if (fatComparativo !== 'none') {
       const startD = new Date(fatDataInicio);
       const endD = new Date(fatDataFim);
       if (fatComparativo === 'anterior') {
          const diff = endD.getTime() - startD.getTime();
          const pEnd = new Date(startD.getTime() - 86400000);
          const pStart = new Date(pEnd.getTime() - diff);
          compStart = pStart.toISOString().split('T')[0];
          compEnd = pEnd.toISOString().split('T')[0];
       } else if (fatComparativo === 'ano_anterior') {
          const pStart = new Date(startD); pStart.setFullYear(pStart.getFullYear() - 1);
          const pEnd = new Date(endD); pEnd.setFullYear(pEnd.getFullYear() - 1);
          compStart = pStart.toISOString().split('T')[0];
          compEnd = pEnd.toISOString().split('T')[0];
       }
       compPeriodComandas = comandas.filter(c => 
          c.status === 'paga' && c.dataPagamento && isBetweenDates(c.dataPagamento, compStart, compEnd)
       );
    }

    const calcMetrics = (cmds: any[]) => {
       const total = cmds.reduce((acc, c) => acc + (c.totalPago || c.total || 0), 0);
       const qtdClientes = new Set(cmds.map(c => c.clienteNome || c.codigoCliente || c.id)).size;
       const ticketTotal = qtdClientes > 0 ? (total / qtdClientes) : 0;
       
       let tIngresso = 0;
       let tBar = 0;
       cmds.forEach(c => {
          if (c.formaPagamento && c.isIngresso) {
             tIngresso += (c.totalPago || c.total || 0);
          } else {
             tBar += (c.totalPago || c.total || 0);
          }
       });
       
       let qClientesIngresso = new Set(cmds.filter(c => c.isIngresso).map(c => c.clienteNome || c.codigoCliente || c.id)).size || 1;
       let qClientesBar = new Set(cmds.filter(c => !c.isIngresso).map(c => c.clienteNome || c.codigoCliente || c.id)).size || 1;

       return {
         total, ticketTotal,
         tIngresso, ticketIngresso: tIngresso / qClientesIngresso,
         tBar, ticketBar: tBar / qClientesBar
       };
    };

    const currentM = calcMetrics(currentPeriodComandas);
    const compM = calcMetrics(compPeriodComandas);

    // Chart Data Config
    const chartDataMap: { [key: string]: any } = {};
    const extractDate = (d: string) => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });

    currentPeriodComandas.forEach(c => {
       const dt = extractDate(c.dataPagamento);
       if (!chartDataMap[dt]) chartDataMap[dt] = { date: dt, Atual: 0, Comparativo: 0 };
       chartDataMap[dt].Atual += (c.totalPago || c.total || 0);
    });

    if (fatComparativo !== 'none') {
       // A bit tricky to align dates of different periods, we just align by index here for simplicity
       const compSorted = compPeriodComandas.sort((a,b) => new Date(a.dataPagamento).getTime() - new Date(b.dataPagamento).getTime());
       const dates = Object.keys(chartDataMap);
       
       compSorted.forEach((c, i) => {
           let dtIndex = Math.floor((i / compSorted.length) * dates.length);
           let dt = dates[dtIndex] || 'N/A';
           if (chartDataMap[dt]) {
              chartDataMap[dt].Comparativo += (c.totalPago || c.total || 0);
           }
       });
    }

    const chartData = Object.values(chartDataMap);

    return (
       <div className="flex flex-col gap-6">
          <div className="flex gap-4 items-center bg-[#111] p-4 rounded border border-white/10 flex-wrap">
             <div className="flex gap-2 items-center">
                 <input type="date" value={fatDataInicio} onChange={e => setFatDataInicio(e.target.value)} className="bg-black border border-white/20 p-2 text-white font-barlow text-sm outline-none rounded" />
                 <span className="text-gray-500 font-barlow">até</span>
                 <input type="date" value={fatDataFim} onChange={e => setFatDataFim(e.target.value)} className="bg-black border border-white/20 p-2 text-white font-barlow text-sm outline-none rounded" />
             </div>
             <select value={fatComparativo} onChange={e => setFatComparativo(e.target.value)} className="bg-black border border-white/20 p-2 text-white font-barlow text-sm outline-none rounded">
                <option value="none">Não Comparar</option>
                <option value="anterior">Comparar: Último período</option>
                <option value="ano_anterior">Comparar: Mesmo período último ano</option>
             </select>
             <select value={fatChartType} onChange={e => setFatChartType(e.target.value)} className="bg-black border border-white/20 p-2 text-white font-barlow text-sm outline-none rounded">
                <option value="line">Gráfico Linhas</option>
                <option value="bar">Gráfico Barras</option>
             </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
             {[
               { label: 'Faturamento Total', value: currentM.total, comp: compM.total },
               { label: 'Ticket Médio (Geral)', value: currentM.ticketTotal, comp: compM.ticketTotal },
               { label: 'Ticket Médio (Bar)', value: currentM.ticketBar, comp: compM.ticketBar },
               { label: 'Ticket Médio (Ingresso)', value: currentM.ticketIngresso, comp: compM.ticketIngresso }
             ].map((item, idx) => (
               <div key={idx} className="bg-[#111] p-6 rounded border border-white/10 relative overflow-hidden">
                  <p className="text-gray-400 font-oswald tracking-widest uppercase text-xs mb-2">{item.label}</p>
                  <p className="text-3xl font-oswald md:font-alfa font-bold text-white">R$ {item.value.toFixed(2).replace('.',',')}</p>
                  {fatComparativo !== 'none' && (
                     <div className="mt-2 text-sm font-barlow">
                        <span className="text-gray-500">Ant: R$ {item.comp.toFixed(2).replace('.',',')}</span>
                        {item.value > item.comp ? (
                           <span className="ml-2 text-green-500">+{(((item.value - item.comp)/ (item.comp || 1)) * 100).toFixed(1)}%</span>
                        ) : (
                           <span className="ml-2 text-red-500">{(((item.value - item.comp)/ (item.comp || 1)) * 100).toFixed(1)}%</span>
                        )}
                     </div>
                  )}
                  <ChartBar size={64} weight="duotone" className="absolute -right-4 -bottom-4 text-white/5" />
               </div>
             ))}
          </div>

          <div className="bg-[#111] border border-white/10 rounded p-6 h-[400px]">
             <ResponsiveContainer width="100%" height="100%">
               {fatChartType === 'line' ? (
                 <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                    <XAxis dataKey="date" stroke="#ffffff50" />
                    <YAxis stroke="#ffffff50" />
                    <Tooltip contentStyle={{ backgroundColor: '#000', borderColor: '#ffffff20' }} />
                    <Legend />
                    <Line type="monotone" dataKey="Atual" stroke="#ff4d00" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 8 }} />
                    {fatComparativo !== 'none' && <Line type="monotone" dataKey="Comparativo" stroke="#00bdae" strokeWidth={3} strokeDasharray="5 5" />}
                 </LineChart>
               ) : (
                 <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                    <XAxis dataKey="date" stroke="#ffffff50" />
                    <YAxis stroke="#ffffff50" />
                    <Tooltip contentStyle={{ backgroundColor: '#000', borderColor: '#ffffff20' }} />
                    <Legend />
                    <Bar dataKey="Atual" fill="#ff4d00" radius={[4, 4, 0, 0]} />
                    {fatComparativo !== 'none' && <Bar dataKey="Comparativo" fill="#00bdae" radius={[4, 4, 0, 0]} />}
                 </BarChart>
               )}
             </ResponsiveContainer>
          </div>
       </div>
    );
  };

  const renderFechamentos = () => {
    const formatDuracao = (start: string, end: string) => {
       if (!start || !end) return '-';
       const s = new Date(start).getTime();
       const e = new Date(end).getTime();
       const diffMs = e - s;
       const diffHrs = Math.floor(diffMs / 3600000);
       const diffMins = Math.floor((diffMs % 3600000) / 60000);
       return `${diffHrs}h ${diffMins}m`;
    };

    return (
       <div className="flex flex-col gap-6">
          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-oswald md:font-alfa font-bold text-xl text-white uppercase tracking-wider mb-6">Histórico de Fechamentos de Caixa</h3>
             
             {caixas.length === 0 ? (
                <div className="text-gray-500 font-barlow text-center py-10">Nenhum fechamento de caixa registrado.</div>
             ) : (
                <div className="w-full overflow-x-auto">
                   <table className="w-full text-left font-barlow text-sm whitespace-nowrap">
                      <thead>
                         <tr className="border-b border-white/10 text-rg-orange uppercase font-oswald tracking-widest">
                            <th className="p-3">Abertura</th>
                            <th className="p-3">Duração</th>
                            <th className="p-3">Responsável</th>
                            <th className="p-3">Evento</th>
                            <th className="p-3">Faturamento</th>
                            <th className="p-3 text-right">Download</th>
                         </tr>
                      </thead>
                      <tbody>
                         {caixas.sort((a,b) => new Date(b.dataFechamento).getTime() - new Date(a.dataFechamento).getTime()).map(cx => (
                            <tr key={cx.id} className="border-b border-white/5 hover:bg-white/5 text-gray-300">
                               <td className="p-3">{new Date(cx.dataAbertura || cx.dataFechamento).toLocaleString('pt-BR')}</td>
                               <td className="p-3">{formatDuracao(cx.dataAbertura, cx.dataFechamento)}</td>
                               <td className="p-3">{cx.funcionario}</td>
                               <td className="p-3">{cx.evento}</td>
                               <td className="p-3 font-oswald md:font-alfa font-bold text-[#00bdae]">R$ {(cx.faturamentoTotal || 0).toFixed(2).replace('.',',')}</td>
                               <td className="p-3 text-right flex gap-2 justify-end">
                                  <button onClick={() => generateFechamentoPDF(cx)} title="Baixar PDF" className="text-white hover:text-[#ff4d00] transition-colors p-2 bg-white/10 hover:bg-white/20 rounded">
                                     <FilePdf size={18} />
                                  </button>
                                  <button onClick={() => generateFechamentoExcel(cx)} title="Baixar Planilha" className="text-white hover:text-green-500 transition-colors p-2 bg-white/10 hover:bg-white/20 rounded">
                                     <FileCsv size={18} />
                                  </button>
                               </td>
                            </tr>
                         ))}
                      </tbody>
                   </table>
                </div>
             )}
          </div>
       </div>
    );
  };

  const renderVendas = () => {
     const todasCategorias: string[] = [...new Set(produtos.map(p => (p as any).categoria || 'Geral').filter(Boolean))] as string[];

     let cmdPeriod = comandas.filter(c => 
        c.status === 'paga' && c.dataPagamento && isBetweenDates(c.dataPagamento, vdDataInicio, vdDataFim)
     );

     // Search/Filters
     if (vdBusca) {
        cmdPeriod = cmdPeriod.filter(c => 
           (c.clienteNome || '').toLowerCase().includes(vdBusca.toLowerCase()) || 
           (c.codigoCliente || '').toLowerCase().includes(vdBusca.toLowerCase())
        );
     }

     const toggleItem = (arr: string[], setArr: any, item: string) => {
        if (arr.includes(item)) setArr(arr.filter(i => i !== item));
        else setArr([...arr, item]);
     };

     // Aggregate Data based on View
     const aggMap: { [key: string]: { name: string, total: number, qtd: number } } = {};

     cmdPeriod.forEach(c => {
         // Se view for cliente ou evento, agrupa por comanda
         if (vdView === 'cliente') {
            const key = c.clienteNome || c.codigoCliente || 'Cliente N/A';
            if (vdClientes.length > 0 && !vdClientes.includes(key)) return;
            if (!aggMap[key]) aggMap[key] = { name: key, total: 0, qtd: 0 };
            aggMap[key].total += (c.totalPago || c.total || 0);
            aggMap[key].qtd += 1;
         } else if (vdView === 'evento') {
            const key = 'Evento Padrão'; // Para expandir no futuro
            if (!aggMap[key]) aggMap[key] = { name: key, total: 0, qtd: 0 };
            aggMap[key].total += (c.totalPago || c.total || 0);
            aggMap[key].qtd += 1;
         } else {
            // Conta os itens da comanda (produtos ou categorias)
            (c.items || []).forEach((it: any) => {
                const prod = produtos.find(p => p.nome === it.name || p.id === it.id);
                if (vdView === 'produto') {
                   const key = it.name || 'Produto N/A';
                   if (vdItems.length > 0 && !vdItems.includes(key)) return;
                   if (!aggMap[key]) aggMap[key] = { name: key, total: 0, qtd: 0 };
                   aggMap[key].total += (it.price * it.quantity);
                   aggMap[key].qtd += it.quantity;
                } else if (vdView === 'categoria') {
                   const key = prod?.categoria || it.category || 'Geral';
                   if (vdCategorias.length > 0 && !vdCategorias.includes(key)) return;
                   if (!aggMap[key]) aggMap[key] = { name: key, total: 0, qtd: 0 };
                   aggMap[key].total += (it.price * it.quantity);
                   aggMap[key].qtd += it.quantity;
                }
            });
         }
     });

     const aggList = Object.values(aggMap).sort((a,b) => b.total - a.total);

     return (
        <div className="flex flex-col gap-6">
          <div className="bg-[#111] p-4 rounded border border-white/10 flex flex-col gap-4">
             <div className="flex gap-4 items-center flex-wrap">
                 <div className="flex gap-2 items-center">
                     <input type="date" value={vdDataInicio} onChange={e => setVdDataInicio(e.target.value)} className="bg-black border border-white/20 p-2 text-white font-barlow text-sm outline-none rounded" />
                     <span className="text-gray-500 font-barlow">até</span>
                     <input type="date" value={vdDataFim} onChange={e => setVdDataFim(e.target.value)} className="bg-black border border-white/20 p-2 text-white font-barlow text-sm outline-none rounded" />
                 </div>
                 <div className="flex bg-black rounded border border-white/20 p-1">
                    {['produto', 'categoria', 'cliente', 'evento'].map(v => (
                       <button 
                         key={v}
                         onClick={() => setVdView(v)}
                         className={`px-4 py-1 font-oswald uppercase text-xs rounded transition-colors ${vdView === v ? 'bg-rg-orange text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                       >
                         {v}
                       </button>
                    ))}
                 </div>
                 <div className="flex-1 min-w-[200px] relative">
                    <input 
                      type="text" 
                      value={vdBusca}
                      onChange={e => setVdBusca(e.target.value)}
                      placeholder="Pesquisar..." 
                      className="w-full bg-black border border-white/20 py-2 pl-10 pr-4 text-white font-barlow text-sm outline-none rounded focus:border-[#00bdae]" 
                    />
                    <MagnifyingGlass className="absolute left-3 top-2.5 text-gray-400" size={18} />
                 </div>
             </div>

             {/* Dynamic Multiple Selectors Based on View */}
             {vdView === 'categoria' && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/5">
                   <p className="w-full text-xs font-oswald text-gray-500 uppercase">Filtrar Categorias (Multi-seleção)</p>
                   {todasCategorias.map(c => (
                      <button key={c} onClick={() => toggleItem(vdCategorias, setVdCategorias, c)}
                         className={`px-3 py-1 rounded text-xs transition-colors border ${vdCategorias.includes(c) ? 'bg-[#ff4d00]/20 border-[#ff4d00] text-white' : 'bg-black border-white/10 text-gray-400 hover:bg-white/10'}`}>
                         {c}
                      </button>
                   ))}
                </div>
             )}
          </div>

          <div className="bg-[#111] border border-white/10 rounded h-[500px] p-6 pb-20">
             <ResponsiveContainer width="100%" height="100%">
               <BarChart data={aggList} maxBarSize={60} margin={{ top: 20, right: 30, left: 20, bottom: 50 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                  <XAxis dataKey="name" stroke="#ffffff50" tick={{fill: '#ffffff50', fontSize: 12}} angle={-45} textAnchor="end" />
                  <YAxis stroke="#ffffff50" />
                  <Tooltip contentStyle={{ backgroundColor: '#000', borderColor: '#ffffff20' }} formatter={(v: number) => `R$ ${v.toFixed(2)}`} />
                  <Legend verticalAlign="top" height={36} />
                  <Bar dataKey="total" name="Faturamento (R$)" fill="#00bdae" radius={[4, 4, 0, 0]} />
               </BarChart>
             </ResponsiveContainer>
          </div>
        </div>
     );
  };

  const renderRanking = () => {
     let cmdPeriod = comandas.filter(c => 
        c.status === 'paga' && c.dataPagamento && isBetweenDates(c.dataPagamento, rkDataInicio, rkDataFim)
     );

     const aggMap: { [key: string]: { name: string, score: number, sub: string } } = {};

     cmdPeriod.forEach(c => {
         if (rkType === 'clientes') {
            const key = c.clienteNome || c.codigoCliente || 'Desconhecido';
            if (!aggMap[key]) aggMap[key] = { name: key, score: 0, sub: 'Gasto' };
            aggMap[key].score += (c.totalPago || c.total || 0);
         } else if (rkType === 'produtos' || rkType === 'ingressos') {
            (c.items || []).forEach((it: any) => {
               const prod = produtos.find(p => p.nome === it.name || p.id === it.id);
               const isIngresso = prod?.grupo?.includes('PDV') === false; // Simplificado
               
               if (rkType === 'ingressos' && !c.isIngresso) return;
               
               const key = it.name || 'Desconhecido';
               if (!aggMap[key]) aggMap[key] = { name: key, score: 0, sub: 'Vendidos' };
               aggMap[key].score += it.quantity;
            });
         } else if (rkType === 'dias') {
            const dt = new Date(c.dataPagamento);
            const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
            const key = days[dt.getDay()];
            if (!aggMap[key]) aggMap[key] = { name: key, score: 0, sub: 'Valores' };
            aggMap[key].score += (c.totalPago || c.total || 0);
         } else if (rkType === 'horarios') {
            const dt = new Date(c.dataPagamento);
            const key = `${dt.getHours().toString().padStart(2, '0')}:00`;
            if (!aggMap[key]) aggMap[key] = { name: key, score: 0, sub: 'Valores' };
            aggMap[key].score += (c.totalPago || c.total || 0);
         }
     });

     const aggList = Object.values(aggMap).sort((a,b) => b.score - a.score).slice(0, 30);

     return (
        <div className="flex flex-col gap-6">
          <div className="flex gap-4 items-center bg-[#111] p-4 rounded border border-white/10 flex-wrap">
             <div className="flex gap-2 items-center">
                 <input type="date" value={rkDataInicio} onChange={e => setRkDataInicio(e.target.value)} className="bg-black border border-white/20 p-2 text-white font-barlow text-sm outline-none rounded" />
                 <span className="text-gray-500 font-barlow">até</span>
                 <input type="date" value={rkDataFim} onChange={e => setRkDataFim(e.target.value)} className="bg-black border border-white/20 p-2 text-white font-barlow text-sm outline-none rounded" />
             </div>
             
             <div className="flex gap-2 flex-wrap ml-auto">
                {[
                   { id: 'clientes', label: 'Clientes (+Gastaram)' },
                   { id: 'produtos', label: 'Produtos (+Vendidos)' },
                   { id: 'dias', label: 'Dias Semana' },
                   { id: 'horarios', label: 'Horários VIP' },
                   { id: 'ingressos', label: 'Ingressos' },
                ].map(b => (
                   <button 
                     key={b.id}
                     onClick={() => setRkType(b.id)}
                     className={`px-3 py-2 rounded text-xs uppercase font-oswald transition-colors border ${rkType === b.id ? 'bg-[#00bdae] text-black font-bold border-[#00bdae]' : 'bg-black text-gray-400 border-white/20 hover:text-white'}`}
                   >
                      {b.label}
                   </button>
                ))}
             </div>
          </div>

          <div className="grid grid-cols-1 gap-2">
             {aggList.map((item, idx) => (
                <div key={idx} className="flex items-center gap-4 bg-[#111] p-4 rounded border border-white/5 hover:border-white/20 transition-colors">
                   <div className="w-10 h-10 rounded-full bg-black border border-white/10 flex items-center justify-center font-oswald md:font-alfa font-bold text-xl text-white">
                      {idx + 1}
                   </div>
                   <div className="flex-1">
                      <p className="font-oswald md:font-alfa font-bold text-lg text-rg-orange uppercase tracking-wider">{item.name}</p>
                      <p className="text-sm font-barlow text-gray-500">{item.sub}</p>
                   </div>
                   <div className="font-oswald md:font-alfa font-bold text-2xl text-[#00bdae]">
                      {rkType === 'clientes' || rkType === 'dias' || rkType === 'horarios' ? `R$ ${item.score.toFixed(2).replace('.',',')}` : item.score}
                   </div>
                </div>
             ))}
             {aggList.length === 0 && (
                <div className="p-10 text-center font-barlow text-gray-500 text-lg">
                   Nenhum dado encontrado para o período selecionado.
                </div>
             )}
          </div>
        </div>
     );
  };

  return (
    <div className="flex flex-col gap-6 w-full h-full pb-20 overflow-y-auto">
      <div className="flex justify-between items-center bg-black p-6 rounded border border-white/5 shadow-md shrink-0">
        <div>
          <h2 className="font-oswald md:font-alfa font-bold text-3xl text-white uppercase tracking-wider mb-2">Painel de Relatórios</h2>
          <p className="font-barlow text-gray-400 text-sm">Visualizações detalhadas cruzando transações, clientes e produtos com base no banco consolidado da plataforma.</p>
        </div>
        {!loading && (
           <div className="text-right">
              <span className="bg-green-500/10 text-green-500 border border-green-500/20 px-3 py-1 rounded text-xs font-oswald uppercase tracking-widest flex items-center gap-2">
                 <CheckSquareOffset size={14} /> Bancos Sincronizados
              </span>
           </div>
        )}
      </div>

      <div className="flex flex-col gap-6 shrink-0 min-h-[600px]">
         <div className="w-full shrink-0 flex gap-2 overflow-x-auto border-b border-white/10 pb-2">
            {reportTypes.map(r => {
               const Icon = r.icon;
               return (
                  <button 
                     key={r.id}
                     onClick={() => setActiveReport(r.id)}
                     className={`flex items-center gap-2 px-6 py-3 rounded-md transition-all font-oswald uppercase tracking-widest text-sm border-b-2 whitespace-nowrap ${
                        activeReport === r.id 
                           ? 'bg-[#ff4d00]/10 border-[#ff4d00] text-[#ff4d00]' 
                           : 'bg-transparent border-transparent text-gray-500 hover:text-white hover:bg-white/5'
                     }`}
                  >
                     <Icon size={20} weight={activeReport === r.id ? 'duotone' : 'regular'} />
                     {r.label.replace(/^\d+\.\s/, '')}
                  </button>
               );
            })}
         </div>
         
         <div className="w-full bg-black border border-white/5 shadow-lg rounded p-6 overflow-hidden">
            {loading ? (
               <div className="flex items-center justify-center h-full text-white font-oswald">Gerando visualizações...</div>
            ) : (
               <>
                  <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
                     <h3 className="font-oswald md:font-alfa font-bold text-2xl text-white uppercase tracking-wider">
                        {reportTypes.find(r => r.id === activeReport)?.label.substring(3)}
                     </h3>
                     <button className="text-rg-orange hover:text-white transition-colors flex items-center gap-2 font-oswald uppercase tracking-widest text-sm border border-rg-orange/50 px-4 py-2 rounded">
                        <DownloadSimple size={18} /> Exportar {activeReport === 'fechamentos' ? 'PDF' : 'CSV'}
                     </button>
                  </div>
                  
                  {activeReport === 'faturamentos' && renderFaturamentos()}
                  {activeReport === 'fechamentos' && renderFechamentos()}
                  {activeReport === 'vendas' && renderVendas()}
                  {activeReport === 'ranking' && renderRanking()}
               </>
            )}
         </div>
      </div>
    </div>
  );
}
