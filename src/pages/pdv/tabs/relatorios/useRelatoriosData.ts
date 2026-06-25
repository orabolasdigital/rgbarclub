import { useState, useEffect } from 'react';
import { collection, query, getDocs } from 'firebase/firestore';
import { db } from '../../../../lib/firebase';

export type DateFilterType = 
  | 'hoje'
  | 'ontem'
  | 'esta_semana'
  | 'ultimos_7'
  | 'este_mes'
  | 'ultimos_30'
  | 'ultimos_90'
  | 'ultimos_12m'
  | 'personalizado';

export function useRelatoriosData() {
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState<DateFilterType>('este_mes');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  // All collections
  const [comandas, setComandas] = useState<any[]>([]);
  const [caixas, setCaixas] = useState<any[]>([]);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [clientes, setClientes] = useState<any[]>([]);
  const [eventos, setEventos] = useState<any[]>([]);
  const [compras, setCompras] = useState<any[]>([]); // Site ingressos
  const [contasPagar, setContasPagar] = useState<any[]>([]);
  const [contasReceber, setContasReceber] = useState<any[]>([]);
  const [config, setConfig] = useState<any>({});

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sCom, sCx, sProd, sCli, sEvt, sComp, sConfig, sContasPagar, sContasReceber] = await Promise.all([
        getDocs(collection(db, 'comandas')),
        getDocs(collection(db, 'caixas_fechados')),
        getDocs(collection(db, 'pdv_produtos')),
        getDocs(collection(db, 'leads')),
        getDocs(collection(db, 'events')),
        getDocs(collection(db, 'compras')),
        getDocs(collection(db, 'system_settings')),
        getDocs(collection(db, 'contas_pagar')).catch(() => ({ docs: [] })),
        getDocs(collection(db, 'contas_receber')).catch(() => ({ docs: [] }))
      ]);

      setComandas(sCom.docs.map(d => ({ id: d.id, ...d.data() })));
      setCaixas(sCx.docs.map(d => ({ id: d.id, ...d.data() })));
      setProdutos(sProd.docs.map(d => ({ id: d.id, ...d.data() })));
      setClientes(sCli.docs.map(d => ({ id: d.id, ...d.data() })));
      setEventos(sEvt.docs.map(d => ({ id: d.id, ...d.data() })));
      setCompras(sComp.docs.map(d => ({ id: d.id, ...d.data() })));
      setContasPagar(sContasPagar.docs.map((d: any) => ({ id: d.id, ...d.data() })));
      setContasReceber(sContasReceber.docs.map((d: any) => ({ id: d.id, ...d.data() })));
      
      const conf = sConfig.docs.find(d => d.id === 'pdv')?.data() || {};
      setConfig(conf);
      
      // Additional standard collections for DRE / Financeiro
      // We store them on a ref or state if needed, but since we are not persisting them in states yet, 
      // wait, I need to add state variables for them.
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getDateRange = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    let start = new Date(today);
    let end = new Date(today);
    end.setHours(23, 59, 59, 999);

    switch (dateFilter) {
      case 'hoje':
        break;
      case 'ontem':
        start.setDate(start.getDate() - 1);
        end.setDate(end.getDate() - 1);
        break;
      case 'esta_semana':
        start.setDate(start.getDate() - start.getDay());
        break;
      case 'ultimos_7':
        start.setDate(start.getDate() - 6); // today + 6 prev = 7 days
        break;
      case 'este_mes':
        start.setDate(1);
        break;
      case 'ultimos_30':
        start.setDate(start.getDate() - 29);
        break;
      case 'ultimos_90':
        start.setDate(start.getDate() - 89);
        break;
      case 'ultimos_12m':
        start.setFullYear(start.getFullYear() - 1);
        break;
      case 'personalizado':
        if (customStart) start = new Date(customStart + 'T00:00:00');
        if (customEnd) end = new Date(customEnd + 'T23:59:59');
        break;
    }
    return { start, end };
  };

  const isBetween = (dateStr: string, start: Date, end: Date) => {
    if (!dateStr) return false;
    const t = new Date(dateStr).getTime();
    return t >= start.getTime() && t <= end.getTime();
  };

  const getPeriodData = () => {
    const { start, end } = getDateRange();
    
    // Also calculate previous period for comparison
    const diffTime = end.getTime() - start.getTime();
    const prevEnd = new Date(start.getTime() - 1);
    const prevStart = new Date(prevEnd.getTime() - diffTime);

    return {
      start, end,
      prevStart, prevEnd,
      comandas: comandas.filter(c => c.dataPagamento && isBetween(c.dataPagamento, start, end)),
      prevComandas: comandas.filter(c => c.dataPagamento && isBetween(c.dataPagamento, prevStart, prevEnd)),
      caixas: caixas.filter(c => c.dataFechamento && isBetween(c.dataFechamento, start, end)),
      compras: compras.filter(c => c.dataHora && isBetween(c.dataHora, start, end)),
      clientesCriados: clientes.filter(c => c.createdAt && isBetween(c.createdAt, start, end)),
      
      allComandas: comandas,
      allCaixas: caixas,
      allProdutos: produtos,
      allClientes: clientes,
      allEventos: eventos,
      allCompras: compras,
      allContasPagar: contasPagar,
      allContasReceber: contasReceber,
      config
    };
  };

  return {
    loading,
    dateFilter,
    setDateFilter,
    customStart,
    setCustomStart,
    customEnd,
    setCustomEnd,
    getPeriodData,
    refresh: fetchData
  };
}
