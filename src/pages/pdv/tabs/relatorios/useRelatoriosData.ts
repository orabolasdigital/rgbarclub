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

import { parseDateAny } from '../../../../utils/dateUtils';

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
  const [custos, setCustos] = useState<any[]>([]);
  const [config, setConfig] = useState<any>({});

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sCom, sCx, sProd, sCli, sEvt, sComp, sConfig, sContasPagar, sContasReceber, sCustos] = await Promise.all([
        getDocs(collection(db, 'comandas')),
        getDocs(collection(db, 'caixas_fechados')),
        getDocs(collection(db, 'pdv_produtos')),
        getDocs(collection(db, 'leads')),
        getDocs(collection(db, 'events')),
        getDocs(collection(db, 'compras')),
        getDocs(collection(db, 'system_settings')),
        getDocs(collection(db, 'contas_pagar')).catch(() => ({ docs: [] })),
        getDocs(collection(db, 'contas_receber')).catch(() => ({ docs: [] })),
        getDocs(collection(db, 'custos')).catch(() => ({ docs: [] }))
      ]);

      const rawComandas = sCom.docs.map(d => ({ id: d.id, ...d.data() }));
      const normalizedComandas = rawComandas.map((c: any) => {
        const totalVal = c.valorTotal ?? c.totalPago ?? c.total ?? 0;
        const dateVal = c.horaSaida ?? c.horaEntrada ?? c.dataPagamento ?? c.dataFechamento ?? c.dataHora ?? c.createdAt ?? c.updatedAt;
        const rawItems = c.itens ?? c.items ?? [];
        const normalizedItems = rawItems.map((it: any) => ({
          ...it,
          name: it.name ?? it.nome ?? 'Item',
          quantity: it.quantity ?? it.qtd ?? 1,
          price: it.price ?? it.preco ?? 0
        }));
        return {
          ...c,
          totalPago: totalVal,
          total: totalVal,
          valorTotal: totalVal,
          dataPagamento: dateVal,
          dataFechamento: dateVal,
          dataHora: dateVal,
          items: normalizedItems,
          itens: normalizedItems
        };
      });

      const rawCompras = sComp.docs.map(d => ({ id: d.id, ...d.data() }));
      const normalizedCompras = rawCompras.map((c: any) => {
        const val = c.ingresso?.valor ?? c.totalAmount ?? c.total ?? c.price ?? c.valor ?? 0;
        const dateVal = c.dataCompra ?? c.dataHora ?? c.createdAt ?? c.timestamp;
        return {
          ...c,
          totalAmount: val,
          total: val,
          price: val,
          valor: val,
          dataCompra: dateVal,
          dataHora: dateVal
        };
      });

      setComandas(normalizedComandas);
      setCaixas(sCx.docs.map(d => ({ id: d.id, ...d.data() })));
      setProdutos(sProd.docs.map(d => ({ id: d.id, ...d.data() })));
      setClientes(sCli.docs.map(d => ({ id: d.id, ...d.data() })));
      setEventos(sEvt.docs.map(d => ({ id: d.id, ...d.data() })));
      setCompras(normalizedCompras);
      setContasPagar(sContasPagar.docs.map((d: any) => ({ id: d.id, ...d.data() })));
      setContasReceber(sContasReceber.docs.map((d: any) => ({ id: d.id, ...d.data() })));
      setCustos(sCustos.docs.map((d: any) => ({ id: d.id, ...d.data() })));
      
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
    const t = parseDateAny(dateStr).getTime();
    if (isNaN(t)) return false;
    return t >= start.getTime() && t <= end.getTime();
  };

  const getComandaDate = (c: any) => c.dataPagamento || c.dataFechamento || c.dataHora || c.createdAt || c.updatedAt;
  const getCompraDate = (c: any) => c.dataHora || c.dataCompra || c.createdAt || c.timestamp;

  const getPeriodData = () => {
    const { start, end } = getDateRange();
    
    // Also calculate previous period for comparison
    const diffTime = end.getTime() - start.getTime();
    const prevEnd = new Date(start.getTime() - 1);
    const prevStart = new Date(prevEnd.getTime() - diffTime);

    return {
      start, end,
      prevStart, prevEnd,
      comandas: comandas.filter(c => getComandaDate(c) && isBetween(getComandaDate(c), start, end)),
      prevComandas: comandas.filter(c => getComandaDate(c) && isBetween(getComandaDate(c), prevStart, prevEnd)),
      caixas: caixas.filter(c => c.dataFechamento && isBetween(c.dataFechamento, start, end)),
      compras: compras.filter(c => getCompraDate(c) && isBetween(getCompraDate(c), start, end)),
      clientesCriados: clientes.filter(c => c.createdAt && isBetween(c.createdAt, start, end)),
      
      allComandas: comandas,
      allCaixas: caixas,
      allProdutos: produtos,
      allClientes: clientes,
      allEventos: eventos,
      allCompras: compras,
      allContasPagar: contasPagar,
      allContasReceber: contasReceber,
      allCustos: custos,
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
