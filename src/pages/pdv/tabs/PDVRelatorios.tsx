import React, { useState, useEffect, useMemo } from 'react';
import { 
  ChartBar, DownloadSimple, Users, Money, Receipt, 
  Funnel, ChartLineUp, Package, CalendarBlank, FilePdf, FileCsv,
  MagnifyingGlass, CheckSquareOffset, Export, Warning, BookBookmark, Info, CheckCircle
} from '@phosphor-icons/react';
import { collection, query, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { generateFechamentoPDF, generateFechamentoExcel } from '../../../lib/fechamentoExport';
import { Tabs } from '../../../components/ui/Tabs';
import { AdminHeader } from '../../../components/admin/ui/AdminHeader';
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { PDVAnalyticsDashboard } from './PDVAnalyticsDashboard';

export function PDVRelatorios({ onBack }: { onBack?: () => void }) {
  const [activeReport, setActiveReport] = useState<string>('analytics');
  
  // Data States
  const [loading, setLoading] = useState(true);
  const [comandas, setComandas] = useState<any[]>([]);
  const [caixas, setCaixas] = useState<any[]>([]);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [clientes, setClientes] = useState<any[]>([]);
  const [eventos, setEventos] = useState<any[]>([]);

  // Faturamentos Data
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');

  // Faturamentos Antigos (Graficos)
  const [fatDataInicio, setFatDataInicio] = useState('');
  const [fatDataFim, setFatDataFim] = useState('');
  const [fatChartType, setFatChartType] = useState('line');

  // Vendas de Produtos
  const [vdDataInicio, setVdDataInicio] = useState('');
  const [vdDataFim, setVdDataFim] = useState('');

  // Ranking
  const [rkDataInicio, setRkDataInicio] = useState('');
  const [rkDataFim, setRkDataFim] = useState('');
  const [rkType, setRkType] = useState('produto');
  const [rkLimit, setRkLimit] = useState(10);

  // Contador
  const [cntDataInicio, setCntDataInicio] = useState('');
  const [cntDataFim, setCntDataFim] = useState('');
  const [cntTipo, setCntTipo] = useState('resumido');

  const [gpBy, setGpBy] = useState('produto');
  const [fatGroupBy, setFatGroupBy] = useState('day');

  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);

  const requestSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const reportTypes = [
    { id: 'analytics', label: 'Dashboard', icon: ChartBar },
    { id: 'dashboard', label: 'Financeiro', icon: Money },
    { id: 'ranking', label: 'Ranking', icon: ChartLineUp },
    { id: 'vendas', label: 'Vendas', icon: Package },
    { id: 'fechamento', label: 'Fechamento', icon: Receipt },
    { id: 'faturamento', label: 'Faturamento', icon: CalendarBlank },
    { id: 'divergencias', label: 'Divergências', icon: Warning },
  ];

  useEffect(() => {
    const defaultDataFim = new Date().toISOString().split('T')[0];
    const d30 = new Date();
    d30.setDate(d30.getDate() - 30);
    const defaultDataInicio = d30.toISOString().split('T')[0];

    setDataInicio(defaultDataInicio);
    setDataFim(defaultDataFim);
    setCntDataInicio(defaultDataInicio);
    setCntDataFim(defaultDataFim);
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

  const getFilteredComandas = (start: string, end: string) => {
    return comandas.filter(c => 
      c.status === 'paga' && c.dataPagamento && isBetweenDates(c.dataPagamento, start, end)
    );
  };

  const calcMetrics = (cmds: any[]) => {
    const total = cmds.reduce((acc, c) => acc + (c.totalPago || c.total || 0), 0);
    const qtdClientes = new Set(cmds.map(c => c.clienteNome || c.codigoCliente || c.id)).size || 1;
    const ticketTotal = cmds.length > 0 ? (total / cmds.length) : 0;
    
    // items calculations
    const catMap: Record<string, number> = {};
    const prodMap: Record<string, number> = {};
    const formsMap: Record<string, number> = {};

    cmds.forEach(c => {
       if (c.formaPagamento) formsMap[c.formaPagamento] = (formsMap[c.formaPagamento]||0) + (c.totalPago || c.total || 0);
       (c.items || []).forEach((it: any) => {
           prodMap[it.name] = (prodMap[it.name]||0) + (it.price * it.quantity);
           const p = produtos.find((pr: any) => pr.nome === it.name);
           const cat = p?.categoria || it.category || 'Geral';
           catMap[cat] = (catMap[cat]||0) + (it.price * it.quantity);
       });
    });

    const topProd = Object.entries(prodMap).sort((a,b)=>b[1]-a[1])[0] || ['Nenhum', 0];
    const topCat = Object.entries(catMap).sort((a,b)=>b[1]-a[1])[0] || ['Nenhuma', 0];

    return { total, ticketTotal, topProd, topCat, formsMap, prodMap, catMap };
  };

  const renderDashboard = () => {
    // BRAND NEW DESIGN WITH REAL-TIME PERIOD FILTER CALENDAR INDICATORS
    const m = calcMetrics(getFilteredComandas(dataInicio, dataFim));

    return (
       <div className="flex flex-col gap-6">
          <div className="flex gap-4 items-center bg-[#111] p-4 rounded border border-white/10 flex-wrap">
             <div className="flex flex-row flex-nowrap items-center whitespace-nowrap gap-2">
                <span className="font-oswald text-xs uppercase text-gray-400">Período:</span>
                <input type="date" value={dataInicio} onChange={e=>setDataInicio(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white text-sm focus:border-[#ff4d00] outline-none" style={{ colorScheme: 'dark' }} />
                <span className="text-gray-500">até</span>
                <input type="date" value={dataFim} onChange={e=>setDataFim(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white text-sm focus:border-[#ff4d00] outline-none" style={{ colorScheme: 'dark' }} />
             </div>
             <div className="ml-auto flex gap-2">
                 <button onClick={() => window.print()} className="bg-white/10 hover:bg-white/20 text-white font-oswald p-2 rounded flex items-center gap-2"><FilePdf size={18} /> IMPRIMIR TELA</button>
                 <button onClick={() => {
                     let csv="METRICA;VALOR\n";
                     csv+=`Faturamento Período;R$ ${m.total.toFixed(2)}\n`;
                     csv+=`Ticket Médio;R$ ${m.ticketTotal.toFixed(2)}\n`;
                     csv+=`Produto Mais Vendido;${m.topProd[0]} (R$ ${Number(m.topProd[1]).toFixed(2)})\n`;
                     csv+=`Divergências na Base;${caixas.filter(c => c.hasDivergence).length}\n`;
                     const blob = new Blob([csv], {type: 'text/csv'});
                     const url = window.URL.createObjectURL(blob);
                     const a = document.createElement('a'); a.href = url; a.download = 'financeiro.csv'; a.click();
                 }} className="bg-white/10 hover:bg-white/20 text-white font-oswald p-2 rounded flex items-center gap-2"><FileCsv size={18} /> CSV</button>
             </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
             <div className="bg-[#111] p-6 rounded border border-white/10">
                <p className="text-gray-400 font-oswald text-xs mb-2 uppercase tracking-widest">Faturamento do Período</p>
                <p className="text-3xl font-alfa text-white">R$ {m.total.toFixed(2).replace('.', ',')}</p>
             </div>
             <div className="bg-[#111] p-6 rounded border border-white/10">
                <p className="text-gray-400 font-oswald text-xs mb-2 uppercase tracking-widest">Ticket Médio</p>
                <p className="text-3xl font-alfa text-[#00bdae]">R$ {m.ticketTotal.toFixed(2).replace('.', ',')}</p>
             </div>
             <div className="bg-[#111] p-6 rounded border border-white/10">
                <p className="text-gray-400 font-oswald text-xs mb-2 uppercase tracking-widest">Produto (+ Vendido)</p>
                <p className="text-xl font-alfa text-rg-orange leading-tight">{m.topProd[0]}</p>
                <p className="text-xs text-gray-500 uppercase mt-1 tracking-widest">R$ {Number(m.topProd[1]).toFixed(2).replace('.',',')}</p>
             </div>
             <div className="bg-[#111] p-6 rounded border border-white/10 cursor-pointer hover:border-red-500/50 transition-all" onClick={() => setActiveReport('historico_divergencias')}>
                <p className="text-gray-400 font-oswald text-xs mb-2 uppercase tracking-widest">Divergências na Base</p>
                <p className="text-3xl font-alfa text-red-500">{caixas.filter(c => c.hasDivergence).length}</p>
                <p className="text-xs text-red-500/50 uppercase mt-1 tracking-widest">Requer Auditoria</p>
             </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="bg-[#111] p-6 rounded border border-white/10 h-64 overflow-y-auto">
                 <p className="text-white font-oswald uppercase text-xs tracking-widest mb-4">Vendas por Categoria</p>
                 {Object.entries(m.catMap).sort((a,b)=>b[1]-a[1]).map(([c, v]) => (
                    <div key={c} className="flex justify-between border-b border-white/5 py-2 font-barlow text-sm">
                       <span className="text-gray-300">{c}</span>
                       <span className="text-[#00bdae] font-bold">R$ {v.toFixed(2).replace('.',',')}</span>
                    </div>
                 ))}
             </div>
             <div className="bg-[#111] p-6 rounded border border-white/10 h-64 overflow-y-auto">
                 <p className="text-white font-oswald uppercase text-xs tracking-widest mb-4">Vendas por Pagamento</p>
                 {Object.entries(m.formsMap).sort((a,b)=>b[1]-a[1]).map(([f, v]) => (
                    <div key={f} className="flex justify-between border-b border-white/5 py-2 font-barlow text-sm">
                       <span className="text-gray-300">{f}</span>
                       <span className="text-rg-orange font-bold">R$ {v.toFixed(2).replace('.',',')}</span>
                    </div>
                 ))}
             </div>
          </div>
       </div>
    );
  };

  const renderFechamentoCaixa = () => {
    let list = caixas.filter(cx => isBetweenDates(cx.dataFechamento, dataInicio, dataFim));
    
    list.sort((a,b) => {
        if (!sortConfig) return new Date(b.dataFechamento).getTime() - new Date(a.dataFechamento).getTime();
        
        const { key, direction } = sortConfig;
        let aVal = a[key];
        let bVal = b[key];
        
        if (key === 'diff') {
            aVal = (a.diffDinheiro || 0) + (a.diffMaquininha || 0);
            bVal = (b.diffDinheiro || 0) + (b.diffMaquininha || 0);
        } else if (key === 'totalVendas') {
            aVal = (a.totalDinheiroSistema || 0) + (a.totalMaquininhaSistema || 0);
            bVal = (b.totalDinheiroSistema || 0) + (b.totalMaquininhaSistema || 0);
        } else if (key === 'dataAbertura') {
            aVal = new Date(a.dataAbertura || a.dataFechamento).getTime();
            bVal = new Date(b.dataAbertura || b.dataFechamento).getTime();
        } else if (key === 'dataFechamento') {
            aVal = new Date(a.dataFechamento).getTime();
            bVal = new Date(b.dataFechamento).getTime();
        } else if (key === 'responsavel') {
            aVal = (a.funcionario || a.usuarioNome || 'N/A').toLowerCase();
            bVal = (b.funcionario || b.usuarioNome || 'N/A').toLowerCase();
        }

        if (aVal < bVal) return direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return direction === 'asc' ? 1 : -1;
        return 0;
    });

    return (
       <div className="flex flex-col gap-6 w-full font-barlow text-sm text-gray-300">
        {/* PERIOD DESIGN CONVERTED APPROVED */}
          <div className="bg-[#111] p-4 rounded border border-white/10 flex items-center gap-4 flex-wrap">
             <div className="flex flex-row flex-nowrap items-center whitespace-nowrap gap-2">
                <span className="font-oswald text-xs uppercase text-gray-400">Período:</span>
                <input type="date" value={dataInicio} onChange={e=>setDataInicio(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white text-sm focus:border-[#ff4d00] outline-none" style={{ colorScheme: 'dark' }} />
                <span className="text-gray-500">até</span>
                <input type="date" value={dataFim} onChange={e=>setDataFim(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white text-sm focus:border-[#ff4d00] outline-none" style={{ colorScheme: 'dark' }} />
             </div>
             <div className="ml-auto flex gap-2">
                 <button onClick={() => window.print()} className="bg-white/10 hover:bg-white/20 text-white font-oswald p-2 rounded flex items-center gap-2"><FilePdf size={18} /> IMPRIMIR TELA</button>
             </div>
          </div>
          <div className="bg-[#111] p-6 rounded border border-white/10 overflow-x-auto overflow-y-auto max-h-[70vh]">
             <table className="w-full text-left whitespace-nowrap">
                <thead className="bg-[#111] sticky top-0 z-10 shadow-md">
                   <tr className="border-b border-white/10 text-rg-orange font-oswald uppercase tracking-widest text-xs">
                      <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('dataAbertura')}>
                         Data Abertura <span className={sortConfig?.key === 'dataAbertura' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'dataAbertura' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('dataFechamento')}>
                         Data Fechamento <span className={sortConfig?.key === 'dataFechamento' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'dataFechamento' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('responsavel')}>
                         Responsável <span className={sortConfig?.key === 'responsavel' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'responsavel' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('totalVendas')}>
                         Total Vendas (PDV) <span className={sortConfig?.key === 'totalVendas' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'totalVendas' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('diff')}>
                         Diferença / Status <span className={sortConfig?.key === 'diff' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'diff' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-3 sticky top-0 bg-[#111] z-10">Ações</th>
                   </tr>
                </thead>
                <tbody>
                   {list.map(cx => (
                      <tr key={cx.id} className="border-b border-white/5 hover:bg-white/5">
                         <td className="p-3">{new Date(cx.dataAbertura || cx.dataFechamento).toLocaleString('pt-BR')}</td>
                         <td className="p-3">{new Date(cx.dataFechamento).toLocaleString('pt-BR')}</td>
                         <td className="p-3">{cx.funcionario || cx.usuarioNome || 'N/A'}</td>
                         <td className="p-3">R$ {((cx.totalDinheiroSistema || 0) + (cx.totalMaquininhaSistema || 0)).toFixed(2).replace('.',',')}</td>
                         <td className="p-3">
                            <div className="flex items-center gap-2">
                               <span>R$ {((cx.diffDinheiro || 0) + (cx.diffMaquininha || 0)).toFixed(2).replace('.',',')}</span>
                               {cx.hasDivergence ? <span className="text-red-500 bg-red-500/20 px-2 py-0.5 rounded text-xs font-bold uppercase">Divergência</span> : <span className="text-green-500 bg-green-500/20 px-2 py-0.5 rounded text-xs font-bold uppercase"><CheckCircle size={14} className="inline mr-1" />Conciliado</span>}
                            </div>
                         </td>
                         <td className="p-3 flex items-center gap-2">
                             <button onClick={() => generateFechamentoPDF(cx)} className="bg-red-600/30 hover:bg-red-600 text-white font-oswald text-xs px-3 py-1 rounded flex items-center gap-1 transition-colors"><FilePdf size={14}/> PDF</button>
                             <button onClick={() => generateFechamentoExcel(cx)} className="bg-green-600/30 hover:bg-green-600 text-white font-oswald text-xs px-3 py-1 rounded flex items-center gap-1 transition-colors"><FileCsv size={14}/> CSV</button>
                         </td>
                      </tr>
                   ))}
                </tbody>
             </table>
             {caixas.length === 0 && <p className="text-center py-6 text-gray-500 font-barlow">Nenhum fechamento registrado.</p>}
          </div>
       </div>
    );
  };

  const renderDiaOuMes = () => {
    const list = getFilteredComandas(cntDataInicio, cntDataFim);
    const aggr: Record<string, any> = {};
    
    list.forEach(c => {
       const dt = new Date(c.dataPagamento);
       const key = fatGroupBy === 'day' 
          ? dt.toLocaleDateString('pt-BR')
          : dt.toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'}) 
       
       if(!aggr[key]) aggr[key] = { fat: 0, count: 0 };
       aggr[key].fat += (c.totalPago || c.total || 0);
       aggr[key].count += 1;
    });

    let aggrList = Object.entries(aggr).map(([k, v]) => ({ periodo: k, ...v }));
    aggrList.sort((a,b) => {
        if (!sortConfig) return 0;
        const { key, direction } = sortConfig;
        let aVal = a[key as keyof typeof a];
        let bVal = b[key as keyof typeof b];

        if (key === 'periodo') {
           aVal = aVal.toLowerCase();
           bVal = bVal.toLowerCase();
        }

        if (aVal < bVal) return direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return direction === 'asc' ? 1 : -1;
        return 0;
    });

    return (
       <div className="flex flex-col gap-6 font-barlow text-gray-300">
          <div className="flex gap-4 items-center bg-[#111] p-4 rounded border border-white/10 flex-wrap">
             <input type="date" value={cntDataInicio} onChange={e=>setCntDataInicio(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white" />
             <input type="date" value={cntDataFim} onChange={e=>setCntDataFim(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white" />
             <select value={fatGroupBy} onChange={e=>setFatGroupBy(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white outline-none">
                <option value="day">Por Dia</option>
                <option value="month">Por Mês</option>
             </select>
             <div className="ml-auto flex gap-2">
                <button onClick={() => window.print()} className="bg-white/10 hover:bg-white/20 text-white font-oswald p-2 rounded flex items-center gap-2"><FilePdf size={18} /> IMPRIMIR TELA</button>
                <button onClick={() => {
                    let csv="PERIODO;QTD COMANDAS;FATURAMENTO\n";
                    aggrList.forEach((s: any) => csv+=`${s.periodo};${s.count};${s.fat}\n`);
                    const blob = new Blob([csv], {type: 'text/csv'});
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a'); a.href = url; a.download = 'faturamento.csv'; a.click();
                }} className="bg-white/10 hover:bg-white/20 text-white font-oswald p-2 rounded flex items-center gap-2"><FileCsv size={18} /> CSV</button>
             </div>
          </div>
          <div className="bg-[#111] p-4 rounded border border-white/10 overflow-x-auto overflow-y-auto max-h-[70vh]">
             <table className="w-full text-left">
                <thead className="bg-[#111] border-b border-white/10 text-xs font-oswald tracking-widest uppercase text-rg-orange sticky top-0 z-10 shadow-md">
                   <tr>
                      <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('periodo')}>
                         Período <span className={sortConfig?.key === 'periodo' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'periodo' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('count')}>
                         Comandas (Qtd) <span className={sortConfig?.key === 'count' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'count' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('fat')}>
                         Faturamento Bruto <span className={sortConfig?.key === 'fat' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'fat' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                   </tr>
                </thead>
                <tbody>
                   {aggrList.map((item) => (
                      <tr key={item.periodo} className="border-b border-white/5 hover:bg-white/5">
                         <td className="p-3 font-bold capitalize">{item.periodo}</td>
                         <td className="p-3">{item.count}</td>
                         <td className="p-3 text-[#00bdae] font-bold">R$ {item.fat.toFixed(2).replace('.',',')}</td>
                      </tr>
                   ))}
                   {aggrList.length === 0 && <tr><td colSpan={3} className="text-center p-4">Nenhuma venda encontrada.</td></tr>}
                </tbody>
             </table>
          </div>
       </div>
    );
  };

  const renderRelatorioContabilidade = () => {
     let byDayArray: any[] = [];
     let detailedArray: any[] = [];
     
     if (cntTipo === 'resumido') {
         const cmds = getFilteredComandas(cntDataInicio, cntDataFim);
         const byDay: Record<string, {total: number, count: number}> = {};
         cmds.forEach(c => {
            const d = new Date(c.dataPagamento).toLocaleDateString('pt-BR');
            if(!byDay[d]) byDay[d] = {total: 0, count: 0};
            byDay[d].total += (c.totalPago || c.total || 0);
            byDay[d].count += 1;
         });
         byDayArray = Object.entries(byDay).map(([day, v]) => ({ day, ...v }));
         byDayArray.sort((a,b) => {
            if (!sortConfig) return 0;
            const { key, direction } = sortConfig;
            let aVal = a[key as keyof typeof a];
            let bVal = b[key as keyof typeof b];

            if (key === 'tm') {
               aVal = a.total / a.count;
               bVal = b.total / b.count;
            } else if (key === 'day') {
               aVal = a.day.split('/').reverse().join('-');
               bVal = b.day.split('/').reverse().join('-');
            }

            if (aVal < bVal) return direction === 'asc' ? -1 : 1;
            if (aVal > bVal) return direction === 'asc' ? 1 : -1;
            return 0;
         });
     } else {
         detailedArray = getFilteredComandas(cntDataInicio, cntDataFim);
         detailedArray.sort((a,b) => {
            if (!sortConfig) return new Date(b.dataPagamento).getTime() - new Date(a.dataPagamento).getTime();
            const { key, direction } = sortConfig;
            let aVal = a[key];
            let bVal = b[key];
            
            if (key === 'dataPagamento') {
                aVal = new Date(a.dataPagamento).getTime();
                bVal = new Date(b.dataPagamento).getTime();
            } else if (key === 'totalBruto') {
                aVal = a.totalPago || a.total || 0;
                bVal = b.totalPago || b.total || 0;
            } else if (key === 'formaPagamento') {
                aVal = (a.formaPagamento || '').toLowerCase();
                bVal = (b.formaPagamento || '').toLowerCase();
            } else if (key === 'id') {
                aVal = a.id;
                bVal = b.id;
            }

            if (aVal < bVal) return direction === 'asc' ? -1 : 1;
            if (aVal > bVal) return direction === 'asc' ? 1 : -1;
            return 0;
         });
     }

     return (
        <div className="flex flex-col gap-6">
           <div className="flex gap-4 bg-[#111] p-4 rounded border border-white/10">
              <input type="date" value={cntDataInicio} onChange={e=>setCntDataInicio(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white" />
              <input type="date" value={cntDataFim} onChange={e=>setCntDataFim(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white" />
              <select value={cntTipo} onChange={e=>setCntTipo(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white outline-none">
                 <option value="resumido">Modelo Resumido</option>
                 <option value="detalhado">Modelo Detalhado</option>
              </select>
              <button 
                onClick={() => {
                   let csv = "DATA_VENDA;ID_VENDA;PRODUTOS;PAGAMENTO;VALOR\n";
                   getFilteredComandas(cntDataInicio, cntDataFim).forEach(c => {
                      csv += `${new Date(c.dataPagamento).toLocaleDateString('pt-BR')};${c.id};"${(c.items||[]).map((i:any)=>i.name).join(', ')}";${c.formaPagamento};${(c.totalPago || c.total || 0)}\n`;
                   });
                   const blob = new Blob([csv], { type: 'text/csv' });
                   const url = window.URL.createObjectURL(blob);
                   const a = document.createElement('a'); a.href = url; a.download = 'contabilidade.csv'; a.click();
                }}
                className="bg-rg-orange hover:bg-white text-black font-oswald tracking-widest text-sm px-6 py-2 rounded uppercase font-bold transition-colors ml-auto">
                Exportar CSV
              </button>
           </div>
           
           <div className="bg-[#111] p-6 rounded border border-white/10 overflow-x-auto overflow-y-auto max-h-[70vh] text-sm text-gray-300 font-barlow relative">
              <h4 className="font-oswald text-rg-orange mb-4 uppercase tracking-widest">Base Padrão para Apuração Contábil</h4>
              {cntTipo === 'resumido' ? (
                 <table className="w-full text-left whitespace-nowrap">
                    <thead className="bg-[#111] sticky top-0 z-10 shadow-md">
                       <tr className="border-b border-white/10 text-rg-orange uppercase font-oswald text-xs">
                           <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('day')}>
                              Data <span className={sortConfig?.key === 'day' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'day' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                           </th>
                           <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('count')}>
                              Qtd Vendas <span className={sortConfig?.key === 'count' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'count' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                           </th>
                           <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('total')}>
                              Faturamento Bruto <span className={sortConfig?.key === 'total' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'total' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                           </th>
                           <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('tm')}>
                              Ticket Médio <span className={sortConfig?.key === 'tm' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'tm' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                           </th>
                       </tr>
                    </thead>
                    <tbody>
                       {byDayArray.map((v) => (
                          <tr key={v.day} className="border-b border-white/5 hover:bg-white/5"><td className="p-3">{v.day}</td><td className="p-3">{v.count}</td><td className="p-3 text-[#00bdae]">R$ {v.total.toFixed(2).replace('.',',')}</td><td className="p-3 text-white">R$ {(v.total/v.count).toFixed(2).replace('.',',')}</td></tr>
                       ))}
                       {byDayArray.length === 0 && <tr><td colSpan={4} className="text-center p-4">Nenhuma venda.</td></tr>}
                    </tbody>
                 </table>
              ) : (
                 <table className="w-full text-left whitespace-nowrap">
                    <thead className="bg-[#111] sticky top-0 z-10 shadow-md">
                       <tr className="border-b border-white/10 text-rg-orange uppercase font-oswald text-xs">
                          <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('dataPagamento')}>
                             Data/Hora <span className={sortConfig?.key === 'dataPagamento' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'dataPagamento' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                          </th>
                          <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('id')}>
                             ID Venda <span className={sortConfig?.key === 'id' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'id' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                          </th>
                          <th className="p-3 sticky top-0 bg-[#111] z-10">Produtos</th>
                          <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('formaPagamento')}>
                             Forma Pgto. <span className={sortConfig?.key === 'formaPagamento' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'formaPagamento' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                          </th>
                          <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('totalBruto')}>
                             Total Bruto <span className={sortConfig?.key === 'totalBruto' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'totalBruto' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                          </th>
                       </tr>
                    </thead>
                    <tbody>
                       {detailedArray.map(c => (
                          <tr key={c.id} className="border-b border-white/5 hover:bg-white/5">
                             <td className="p-3">{new Date(c.dataPagamento).toLocaleString('pt-BR')}</td>
                             <td className="p-3 font-mono text-xs">{c.id.substring(0,8)}</td>
                             <td className="p-3 max-w-[200px] truncate" title={(c.items||[]).map((i:any)=>i.name).join(', ')}>{(c.items||[]).map((i:any)=>i.name).join(', ')}</td>
                             <td className="p-3 text-white">{c.formaPagamento}</td>
                             <td className="p-3 text-[#00bdae]">R$ {(c.totalPago || c.total || 0).toFixed(2).replace('.',',')}</td>
                          </tr>
                       ))}
                       {detailedArray.length === 0 && <tr><td colSpan={5} className="text-center p-4">Nenhuma venda.</td></tr>}
                    </tbody>
                 </table>
              )}
           </div>
        </div>
     )
  };

  const renderExportacoes = () => (
     <div className="flex flex-col gap-6">
        <div className="bg-[#111] p-6 rounded border border-white/10 flex flex-col items-center justify-center text-center py-20 relative overflow-hidden">
           <DownloadSimple size={120} className="text-[#00bdae] mb-4 opacity-10" />
           <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent pointer-events-none" />
           <div className="relative z-10 w-full flex flex-col items-center">
              <h3 className="text-2xl font-alfa text-white mb-2 uppercase tracking-wider">Exportações Consolidadas</h3>
              <p className="text-gray-400 font-barlow max-w-lg mb-8">
                 Exporte seus dados estruturados com cabeçalho (Nome, CNPJ, Período, Data/Hora da Geração). Clique abaixo para baixar ou imprimir as competências.
              </p>
              <div className="flex gap-4">
                 <button onClick={() => window.print()} className="bg-red-600 hover:bg-red-500 text-white font-oswald tracking-widest text-sm px-6 py-4 rounded uppercase font-bold flex items-center gap-2 transition-colors">
                    <FilePdf size={20} /> Imprimir / PDF
                 </button>
                 <button 
                  onClick={() => {
                     const cnt = getFilteredComandas(cntDataInicio, cntDataFim);
                     let str = `EMPRESA: RG BAR CLUB\nCNPJ: --\nPERIODO: ${cntDataInicio} a ${cntDataFim}\nDATA DE GERACAO: ${new Date().toLocaleString('pt-BR')}\n\n`;
                     str += "DATA;VALOR;TIPO;ITENS\n" + cnt.map(c => `${new Date(c.dataPagamento).toLocaleString('pt-BR')};${c.totalPago||0};${c.formaPagamento};${(c.items||[]).length}`).join('\n');
                     const blob = new Blob([str], { type: 'text/csv' });
                     const url = window.URL.createObjectURL(blob);
                     const a = document.createElement('a'); a.href = url; a.download = 'Fechamento.csv'; a.click();
                  }}
                  className="bg-green-600 hover:bg-green-500 text-white font-oswald tracking-widest text-sm px-6 py-4 rounded uppercase font-bold flex items-center gap-2 transition-colors">
                    <FileCsv size={20} /> Exportar Excel / CSV
                 </button>
              </div>
           </div>
        </div>

        <div className="bg-[#111] p-6 rounded border border-white/10 flex gap-6 items-center">
           <Info size={40} className="text-rg-orange shrink-0" />
           <div className="flex flex-col gap-1">
              <h4 className="font-oswald uppercase tracking-widest text-white text-sm">Exportações Fiscais Oficiais (SPED)</h4>
              <p className="text-sm text-gray-400 font-barlow leading-relaxed">
                 O sistema atualmente gera relatórios gerenciais para apoio contábil e apuração de tributos (ex.: Simples Nacional). A geração de SPED, NFC-e ou arquivos fiscais de homologação da SEFAZ deve ser feita pelo seu contador utilizando os relatórios desta base ou através de sistema fiscal externo dedicado.
              </p>
           </div>
        </div>
     </div>
  );

  const renderDivergencias = () => {
     let filteredCaixas = caixas.filter(c => c.hasDivergence).filter(cx => isBetweenDates(cx.dataFechamento, dataInicio, dataFim));
     
     filteredCaixas.sort((a,b) => {
        if (!sortConfig) return new Date(b.dataFechamento).getTime() - new Date(a.dataFechamento).getTime();
        
        const { key, direction } = sortConfig;
        let aVal = a[key as keyof typeof a];
        let bVal = b[key as keyof typeof b];

        if (key === 'dataFechamento') {
             aVal = new Date(a.dataFechamento).getTime();
             bVal = new Date(b.dataFechamento).getTime();
        } else if (key === 'operador') {
             aVal = (a.funcionario || a.usuarioNome || '').toLowerCase();
             bVal = (b.funcionario || b.usuarioNome || '').toLowerCase();
        } else if (key === 'diff') {
             aVal = (a.diffDinheiro || 0) + (a.diffMaquininha || 0);
             bVal = (b.diffDinheiro || 0) + (b.diffMaquininha || 0);
        } else if (key === 'just') {
             aVal = (a.justificativaDivergencia || '').toLowerCase();
             bVal = (b.justificativaDivergencia || '').toLowerCase();
        }

        if (aVal < bVal) return direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return direction === 'asc' ? 1 : -1;
        return 0;
     });

     return (
         <div className="flex flex-col gap-6">
            <div className="flex gap-4 items-center bg-[#111] p-4 rounded border border-white/10 flex-wrap">
                 <div className="flex items-center gap-2">

                 <span className="font-oswald text-xs uppercase text-gray-400">Período:</span>
                 <input type="date" value={dataInicio} onChange={e=>setDataInicio(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white text-sm focus:border-[#ff4d00] outline-none" style={{ colorScheme: 'dark' }} />
                 <span className="text-gray-500">até</span>
                 <input type="date" value={dataFim} onChange={e=>setDataFim(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white text-sm focus:border-[#ff4d00]" style={{ colorScheme: 'dark' }} />
                  </div>
                 <div className="ml-auto flex gap-2">
                     <button onClick={() => window.print()} className="bg-white/10 hover:bg-white/20 text-white font-oswald p-2 rounded flex items-center gap-2"><FilePdf size={18} /> IMPRIMIR TELA</button>
                     <button onClick={() => {
                         let csv="DATA;OPERADOR;DIFERENCA;JUSTIFICATIVA\n";
                         filteredCaixas.forEach(c => {
                             const diff = ((c.diffDinheiro || 0) + (c.diffMaquininha || 0)).toFixed(2);
                             csv+=`${new Date(c.dataFechamento).toLocaleString('pt-BR')};${c.funcionario || c.usuarioNome};R$ ${diff};${c.justificativaDivergencia || 'Sem observações'}\n`;
                         });
                         const blob = new Blob([csv], {type: 'text/csv'});
                         const url = window.URL.createObjectURL(blob);
                         const a = document.createElement('a'); a.href = url; a.download = 'divergencias.csv'; a.click();
                     }} className="bg-white/10 hover:bg-white/20 text-white font-oswald p-2 rounded flex items-center gap-2"><FileCsv size={18} /> CSV</button>
                 </div>
            </div>
            <div className="bg-[#111] p-6 rounded border border-white/10 overflow-x-auto overflow-y-auto max-h-[70vh]">
               <table className="w-full text-left whitespace-nowrap font-barlow text-sm text-gray-300">
                  <thead className="bg-[#111] sticky top-0 z-10 shadow-md">
                     <tr className="border-b border-white/10 text-xs font-oswald uppercase text-rg-orange tracking-widest">
                        <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('dataFechamento')}>
                           Data / Fechamento <span className={sortConfig?.key === 'dataFechamento' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'dataFechamento' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                        </th>
                        <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('operador')}>
                           Operador(a) <span className={sortConfig?.key === 'operador' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'operador' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                        </th>
                        <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('diff')}>
                           Diferença Registrada <span className={sortConfig?.key === 'diff' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'diff' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                        </th>
                        <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('just')}>
                           Justificativa Observada <span className={sortConfig?.key === 'just' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'just' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                        </th>
                     </tr>
                  </thead>
                  <tbody>
                     {filteredCaixas.map(c => (
                        <tr key={c.id} className="border-b border-white/5 hover:bg-white/5">
                           <td className="p-3">{new Date(c.dataFechamento).toLocaleString('pt-BR')}</td>
                           <td className="p-3">{c.funcionario || c.usuarioNome}</td>
                           <td className="p-3 text-red-500 font-bold tracking-wider">R$ {((c.diffDinheiro || 0) + (c.diffMaquininha || 0)).toFixed(2).replace('.',',')}</td>
                           <td className="p-3 text-white italic whitespace-normal max-w-sm">{c.justificativaDivergencia || 'Sem observações'}</td>
                        </tr>
                     ))}
                     {filteredCaixas.length === 0 && (
                        <tr><td colSpan={4} className="p-10 text-center text-gray-500">Nenhuma divergência de caixa registrada na base de dados.</td></tr>
                     )}
                  </tbody>
               </table>
            </div>
         </div>
      );
  };

  const renderFaturamentosGraficos = () => {
    const list = getFilteredComandas(fatDataInicio, fatDataFim);
    
    const byDay: any = {};
    list.forEach(c => {
       const d = new Date(c.dataPagamento).toLocaleDateString('pt-BR');
       if(!byDay[d]) byDay[d] = { name: d, total: 0 };
       byDay[d].total += (c.totalPago || c.total || 0);
    });
    const chartData = Object.values(byDay);

    return (
      <div className="flex flex-col gap-6 font-barlow text-gray-300">
         <div className="flex gap-4">
            <input type="date" value={fatDataInicio} onChange={e=>setFatDataInicio(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white" />
            <input type="date" value={fatDataFim} onChange={e=>setFatDataFim(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white" />
            <select value={fatChartType} onChange={e=>setFatChartType(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white outline-none">
               <option value="line">Gráfico de Linha</option>
               <option value="bar">Gráfico de Barras</option>
            </select>
         </div>
         <div className="bg-[#111] p-6 rounded border border-white/10 h-[400px]">
             {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                   {fatChartType === 'line' ? (
                     <LineChart data={chartData}>
                       <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                       <XAxis dataKey="name" stroke="#888" />
                       <YAxis stroke="#888" />
                       <Tooltip contentStyle={{backgroundColor: '#111', border: '1px solid #333'}} />
                       <Legend />
                       <Line type="monotone" dataKey="total" name="Faturamento (R$)" stroke="#00bdae" strokeWidth={2} />
                     </LineChart>
                   ) : (
                     <BarChart data={chartData}>
                       <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                       <XAxis dataKey="name" stroke="#888" />
                       <YAxis stroke="#888" />
                       <Tooltip contentStyle={{backgroundColor: '#111', border: '1px solid #333'}} />
                       <Legend />
                       <Bar dataKey="total" name="Faturamento (R$)" fill="#00bdae" />
                     </BarChart>
                   )}
                </ResponsiveContainer>
             ) : (
                <div className="flex w-full h-full items-center justify-center text-gray-500">
                   Nenhum dado encontrado para gerar gráfico no período.
                </div>
             )}
         </div>
      </div>
    );
  };

  const renderVendasGerais = () => {
    const list = getFilteredComandas(vdDataInicio, vdDataFim);
    const grouped: any = {};
    list.forEach(c => {
       if (gpBy === 'cliente') {
           const n = c.clienteNome || c.codigoCliente || 'Cliente Balcão';
           if (!grouped[n]) grouped[n] = { qty: 1, total: 0 };
           grouped[n].total += (c.totalPago || c.total || 0);
       } else {
           (c.items||[]).forEach((it: any) => {
               const p = produtos.find((pr: any) => pr.nome === it.name);
               const key = gpBy === 'produto' ? it.name : (p?.categoria || it.category || 'Geral');
               if (!grouped[key]) grouped[key] = { qty: 0, total: 0 };
               grouped[key].qty += it.quantity;
               grouped[key].total += (it.price * it.quantity);
           });
       }
    });

    let sorted = Object.entries(grouped);
    sorted.sort((a:any, b:any) => {
        if (!sortConfig) return b[1].total - a[1].total;
        
        const { key, direction } = sortConfig;
        let aVal, bVal;

        if (key === 'ref') {
            aVal = a[0].toLowerCase();
            bVal = b[0].toLowerCase();
        } else if (key === 'qty') {
            aVal = a[1].qty;
            bVal = b[1].qty;
        } else if (key === 'total') {
            aVal = a[1].total;
            bVal = b[1].total;
        } else {
            aVal = a[1].total;
            bVal = b[1].total;
        }

        if (aVal < bVal) return direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return direction === 'asc' ? 1 : -1;
        return 0;
    });

    return (
      <div className="flex flex-col gap-6 font-barlow text-gray-300">
         <div className="flex gap-4 items-center bg-[#111] p-4 rounded border border-white/10 flex-wrap">
            <input type="date" value={vdDataInicio} onChange={e=>setVdDataInicio(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white" />
            <input type="date" value={vdDataFim} onChange={e=>setVdDataFim(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white" />
            <select value={gpBy} onChange={e=>setGpBy(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white outline-none">
               <option value="produto">Por Produto</option>
               <option value="categoria">Por Categoria</option>
               <option value="cliente">Por Cliente</option>
            </select>
            <div className="ml-auto flex gap-2">
               <button onClick={() => window.print()} className="bg-white/10 hover:bg-white/20 text-white font-oswald p-2 rounded flex items-center gap-2"><FilePdf size={18} /> IMPRIMIR TELA</button>
               <button onClick={() => {
                   let csv="REFERENCIA;QTD;VALOR\n";
                   sorted.forEach((s: any) => csv+=`${s[0]};${s[1].qty};${s[1].total}\n`);
                   const blob = new Blob([csv], {type: 'text/csv'});
                   const url = window.URL.createObjectURL(blob);
                   const a = document.createElement('a'); a.href = url; a.download = 'vendas.csv'; a.click();
               }} className="bg-white/10 hover:bg-white/20 text-white font-oswald p-2 rounded flex items-center gap-2"><FileCsv size={18} /> CSV</button>
            </div>
         </div>
         <div className="bg-[#111] p-6 rounded border border-white/10 overflow-x-auto overflow-y-auto max-h-[70vh]">
             <table className="w-full text-left whitespace-nowrap">
                <thead className="bg-[#111] sticky top-0 z-10 shadow-md">
                   <tr className="border-b border-white/10 text-rg-orange uppercase font-oswald tracking-widest text-xs">
                      <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('ref')}>
                         Referência <span className={sortConfig?.key === 'ref' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'ref' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('qty')}>
                         Qtd / Entradas <span className={sortConfig?.key === 'qty' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'qty' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('total')}>
                         Valor Total <span className={sortConfig?.key === 'total' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'total' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                   </tr>
                </thead>
                <tbody>
                   {sorted.map(([name, v]: any) => (
                      <tr key={name} className="border-b border-white/5 hover:bg-white/5">
                         <td className="p-3">{name}</td>
                         <td className="p-3 font-mono">{v.qty}</td>
                         <td className="p-3 text-[#00bdae] font-bold">R$ {v.total.toFixed(2).replace('.',',')}</td>
                      </tr>
                   ))}
                   {sorted.length === 0 && <tr><td colSpan={3} className="p-4 text-center">Nenhum dado no período.</td></tr>}
                </tbody>
             </table>
         </div>
      </div>
    );
  };

  const renderRanking = () => {
    const list = getFilteredComandas(rkDataInicio, rkDataFim);
    const aggr: any = {};
    list.forEach(c => {
       if (rkType === 'cliente') {
           const cliName = c.clienteNome || c.codigoCliente || 'Cliente Balcão';
           if (!aggr[cliName]) aggr[cliName] = 0;
           aggr[cliName] += (c.totalPago || c.total || 0);
       } else if (rkType === 'pagamento') {
           const pg = c.formaPagamento || 'Outros';
           if (!aggr[pg]) aggr[pg] = 0;
           aggr[pg] += (c.totalPago || c.total || 0);
       } else if (rkType === 'horario') {
           const h = new Date(c.dataPagamento).getHours();
           const key = `${h}:00 - ${h}:59`;
           if (!aggr[key]) aggr[key] = 0;
           aggr[key] += (c.totalPago || c.total || 0);
       } else {
           (c.items||[]).forEach((it: any) => {
               const p = produtos.find((pr: any) => pr.nome === it.name);
               const key = rkType === 'produto' ? it.name : (p?.categoria || it.category || 'Geral');
               if (!aggr[key]) aggr[key] = 0;
               aggr[key] += (it.price * it.quantity);
           });
       }
    });

    let sorted = Object.entries(aggr).sort((a:any, b:any) => b[1] - a[1]);
    sorted = sorted.slice(0, rkLimit);

    sorted.sort((a:any, b:any) => {
        if (!sortConfig) return 0;
        const { key, direction } = sortConfig;
        let aVal, bVal;

        if (key === 'nome') {
            aVal = a[0].toLowerCase();
            bVal = b[0].toLowerCase();
        } else if (key === 'total') {
            aVal = a[1];
            bVal = b[1];
        } else {
            aVal = a[1];
            bVal = b[1];
        }

        if (aVal < bVal) return direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return direction === 'asc' ? 1 : -1;
        return 0;
    });

    const chartData = sorted.map((s:any) => ({ name: s[0], total: s[1] }));

    return (
      <div className="flex flex-col gap-6 font-barlow text-gray-300">
         <div className="flex gap-4 items-center bg-[#111] p-4 rounded border border-white/10 flex-wrap">
            <input type="date" value={rkDataInicio} onChange={e=>setRkDataInicio(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white" />
            <input type="date" value={rkDataFim} onChange={e=>setRkDataFim(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white" />
            <select value={rkType} onChange={e=>setRkType(e.target.value)} className="bg-black border border-white/20 p-2 rounded text-white outline-none">
               <option value="produto">Por Produto</option>
               <option value="categoria">Por Categoria</option>
               <option value="cliente">Por Cliente</option>
               <option value="pagamento">Por Forma de Pgto</option>
               <option value="horario">Por Horário</option>
            </select>
            <select value={rkLimit} onChange={e=>setRkLimit(Number(e.target.value))} className="bg-black border border-white/20 p-2 rounded text-white outline-none">
               <option value={5}>Top 5</option>
               <option value={10}>Top 10</option>
               <option value={15}>Top 15</option>
               <option value={30}>Top 30</option>
            </select>
            <div className="ml-auto flex gap-2">
               <button onClick={() => window.print()} className="bg-white/10 hover:bg-white/20 text-white font-oswald p-2 rounded flex items-center gap-2"><FilePdf size={18} /> IMPRIMIR TELA</button>
               <button onClick={() => {
                   let csv="RANKING;NOME;VALOR\n";
                   sorted.forEach((s: any, i) => csv+=`${i+1};${s[0]};${s[1]}\n`);
                   const blob = new Blob([csv], {type: 'text/csv'});
                   const url = window.URL.createObjectURL(blob);
                   const a = document.createElement('a'); a.href = url; a.download = 'ranking.csv'; a.click();
               }} className="bg-white/10 hover:bg-white/20 text-white font-oswald p-2 rounded flex items-center gap-2"><FileCsv size={18} /> CSV</button>
            </div>
         </div>

         {chartData.length > 0 && (
             <div className="bg-[#111] p-6 rounded border border-white/10 h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={chartData}>
                     <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                     <XAxis dataKey="name" stroke="#888" />
                     <YAxis stroke="#888" />
                     <Tooltip contentStyle={{backgroundColor: '#111', border: '1px solid #333'}} />
                     <Bar dataKey="total" name="Faturamento (R$)" fill="#00bdae" />
                   </BarChart>
                </ResponsiveContainer>
             </div>
         )}

         <div className="bg-[#111] p-6 rounded border border-white/10 overflow-x-auto overflow-y-auto max-h-[70vh]">
             <table className="w-full text-left whitespace-nowrap">
                <thead className="bg-[#111] sticky top-0 z-10 shadow-md">
                   <tr className="border-b border-white/10 text-rg-orange uppercase font-oswald tracking-widest text-xs">
                      <th className="p-3 w-16 sticky top-0 bg-[#111] z-10">Pos</th>
                      <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('nome')}>
                         Referência <span className={sortConfig?.key === 'nome' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'nome' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-3 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('total')}>
                         Faturamento Total <span className={sortConfig?.key === 'total' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'total' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                   </tr>
                </thead>
                <tbody>
                   {sorted.map(([name, total]: any, i: number) => (
                      <tr key={name} className="border-b border-white/5 hover:bg-white/5">
                         <td className="p-3 text-white font-mono">#{i+1}</td>
                         <td className="p-3 font-bold">{name}</td>
                         <td className="p-3 text-[#00bdae] font-bold">R$ {total.toFixed(2).replace('.',',')}</td>
                      </tr>
                   ))}
                   {sorted.length === 0 && <tr><td colSpan={3} className="p-4 text-center">Nenhum dado encontrado no período.</td></tr>}
                </tbody>
             </table>
         </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6 w-full h-full pb-20 overflow-y-auto">
      <AdminHeader title="Relatórios" onBack={onBack} />

      <div className="flex flex-col min-h-[600px] shrink-0 custom-scrollbar pb-2">
         <div className="mb-6">
           <Tabs 
              activeTab={activeReport} 
              onChange={(val) => setActiveReport(val as any)} 
              tabs={[
                { id: 'analytics', label: 'DASHBOARD' },
                { id: 'dashboard', label: 'FINANCEIRO' },
                { id: 'ranking', label: 'RANKING' },
                { id: 'vendas', label: 'VENDAS' },
                { id: 'fechamento', label: 'FECHAMENTO' },
                { id: 'faturamento', label: 'FATURAMENTO' },
                { id: 'divergencias', label: 'DIVERGÊNCIAS' }
              ]}
           />
         </div>
         
         <div className="w-full bg-black border border-white/5 shadow-lg rounded p-6 overflow-hidden min-h-[500px]">
            {activeReport === 'analytics' && <PDVAnalyticsDashboard />}
            {activeReport === 'dashboard' && renderDashboard()}
            {activeReport === 'ranking' && renderRanking()}
            {activeReport === 'vendas' && renderVendasGerais()}
            {activeReport === 'fechamento' && renderFechamentoCaixa()}
            {activeReport === 'faturamento' && renderDiaOuMes()}
            {activeReport === 'divergencias' && renderDivergencias()}
         </div>
      </div>
    </div>
  );
}
