import { useState, useEffect } from 'react';
import { getDocs, query, collection, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../../../lib/firebase';

export function useDashboardData(caixaAberto: boolean, horaAbertura: Date | null) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  const refreshData = async () => {
    setLoading(true);
    try {
      const now = new Date();
      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(now.getMonth() - 12);
      
      const yesterdayStart = new Date(now);
      yesterdayStart.setDate(now.getDate() - 1);
      yesterdayStart.setHours(0,0,0,0);
      const yesterdayEnd = new Date(yesterdayStart);
      yesterdayEnd.setHours(23,59,59,999);

      const todayStart = new Date(now);
      todayStart.setHours(0,0,0,0);

      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay());
      weekStart.setHours(0,0,0,0);

      // --- CONFIG & ESTIMATES ---
      const sysDoc = await getDoc(doc(db, 'system_settings', 'pdv'));
      const settings = sysDoc.exists() ? sysDoc.data() : {};
      const estimativas = settings.estimativas || {};
      const dayOfWeek = now.getDay().toString();
      const currentEstimates = estimativas[dayOfWeek] || {};

      // --- FETCH COMANDAS (HISTORY & CURRENT) ---
      const comandasSnap = await getDocs(collection(db, 'comandas'));
      let histReceitaEntrada = 0;
      let histReceitaConsumo = 0;
      let histTotalClientes = 0;
      
      let currentReceitaEntrada = 0;
      let currentReceitaConsumo = 0;
      let currentTotalClientes = 0;
      let currentClientesCadastrados = 0;
      let currentClientesNovos = 0;

      let yesterdayClientesCadastrados = 0;
      let yesterdayClientesNovos = 0;
      
      let currentEntradasBalcao = 0;
      let currentEntradasPromo = 0;
      let currentEntradasVIP = 0;
      let currentEntradasSite = 0;
      
      let yesterdayEntradasBalcao = 0;
      let yesterdayEntradasPromo = 0;
      let yesterdayEntradasVIP = 0;
      let yesterdayEntradasSite = 0;

      const eventsStats: Record<string, any> = {};
      const monthsStats: Record<string, number> = {};
      const daysStats: Record<string, number> = {};
      const hoursStats: Record<string, number> = {};

      const crmSnap = await getDocs(collection(db, 'crm_contatos'));
      const crmMap = new Map();
      crmSnap.docs.forEach(d => {
         const crmData = d.data();
         crmMap.set(d.id, crmData);
         if (crmData.whatsapp) crmMap.set(crmData.whatsapp, crmData);
      });

      comandasSnap.docs.forEach(d => {
         const c = d.data();
         if (!c.horaEntrada) return;
         const comandaDate = new Date(c.horaEntrada);
         
         if (c.status === 'cancelada') return;

         const isToday = comandaDate >= todayStart;
         const isYesterday = comandaDate >= yesterdayStart && comandaDate <= yesterdayEnd;
         const isLast12Months = comandaDate >= twelveMonthsAgo;

         const itemsTotal = c.itens ? c.itens.reduce((acc: number, cur: any) => acc + ((cur.preco || 0) * (cur.qtd||1)), 0) : 0;
         const entradaTotal = c.ingresso?.tipo === 'site' ? 0 : Number(c.ingresso?.valor || 0);
         const total = itemsTotal + entradaTotal;

         // Determine if new or existing client
         // We consider new if created today or not in CRM
         let isNewClient = false;
         if (c.clienteWhatsapp) {
            const crmRef = crmMap.get(c.clienteWhatsapp);
            if (crmRef && crmRef.createdAt) {
               const createdDate = new Date(crmRef.createdAt);
               if (createdDate >= todayStart && isToday) isNewClient = true;
               if (createdDate >= yesterdayStart && createdDate <= yesterdayEnd && isYesterday) isNewClient = true;
            } else if (!crmRef) {
               isNewClient = true;
            }
         } else {
            isNewClient = true; // Without identity, assume new or generic
         }

         const tipoIngresso = c.ingresso?.tipo?.toLowerCase() || 'balcão';

         if (isLast12Months) {
            histReceitaEntrada += entradaTotal;
            histReceitaConsumo += itemsTotal;
            histTotalClientes += 1;

            // Events aggregation
            const eventName = c.eventoNome || 'Sem Evento';
            if (!eventsStats[eventName]) {
               eventsStats[eventName] = { name: eventName, clientes: 0, entrada: 0, consumo: 0, total: 0 };
            }
            eventsStats[eventName].clientes += 1;
            eventsStats[eventName].entrada += entradaTotal;
            eventsStats[eventName].consumo += itemsTotal;
            eventsStats[eventName].total += total;

            // Months aggregation
            const monthKey = `${comandaDate.getFullYear()}-${(comandaDate.getMonth() + 1).toString().padStart(2, '0')}`;
            monthsStats[monthKey] = (monthsStats[monthKey] || 0) + total;

            // Days aggregation
            const diasSemana = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
            const dayKey = diasSemana[comandaDate.getDay()];
            daysStats[dayKey] = (daysStats[dayKey] || 0) + 1;

            // Hours aggregation
            const hourKey = `${comandaDate.getHours().toString().padStart(2, '0')}h`;
            hoursStats[hourKey] = (hoursStats[hourKey] || 0) + 1;
         }

         if (isToday && (c.status === 'aberta' || c.status === 'reservado' || c.status === 'paga')) {
            currentReceitaEntrada += entradaTotal;
            currentReceitaConsumo += itemsTotal;
            currentTotalClientes += 1;

            if (isNewClient) currentClientesNovos++; else currentClientesCadastrados++;
            
            if (tipoIngresso.includes('balcão') || tipoIngresso.includes('balcao')) currentEntradasBalcao++;
            else if (tipoIngresso.includes('promo')) currentEntradasPromo++;
            else if (tipoIngresso.includes('vip') || tipoIngresso.includes('cortesia')) currentEntradasVIP++;
            else if (tipoIngresso.includes('site') || tipoIngresso.includes('antecipado')) currentEntradasSite++;
            else currentEntradasBalcao++;
         }

         if (isYesterday && (c.status === 'aberta' || c.status === 'reservado' || c.status === 'paga')) {
            if (isNewClient) yesterdayClientesNovos++; else yesterdayClientesCadastrados++;
            
            if (tipoIngresso.includes('balcão') || tipoIngresso.includes('balcao')) yesterdayEntradasBalcao++;
            else if (tipoIngresso.includes('promo')) yesterdayEntradasPromo++;
            else if (tipoIngresso.includes('vip') || tipoIngresso.includes('cortesia')) yesterdayEntradasVIP++;
            else if (tipoIngresso.includes('site') || tipoIngresso.includes('antecipado')) yesterdayEntradasSite++;
            else yesterdayEntradasBalcao++;
         }
      });

      // --- CALCULATE FINANCEIRO ---
      const numDaysIn12Months = 365;
      const calcTicketEntrada = histTotalClientes > 0 ? (histReceitaEntrada / histTotalClientes) : 0;
      const calcTicketConsumo = histTotalClientes > 0 ? (histReceitaConsumo / histTotalClientes) : 0;
      
      const hasHistory = histTotalClientes > 50; // Arbitrary threshold to use history

      const ticketMedioEntrada = hasHistory ? calcTicketEntrada : (currentEstimates.ticketEntrada || 0);
      const ticketMedioConsumo = hasHistory ? calcTicketConsumo : (currentEstimates.ticketConsumo || 0);
      const ticketMedioGeral = ticketMedioEntrada + ticketMedioConsumo;

      const growth = 1 + ((currentEstimates.crescimento || 0) / 100);
      
      const histAverageDailyRevenue = hasHistory ? ((histReceitaEntrada + histReceitaConsumo) / numDaysIn12Months) : 0;
      const metaFinanceira = hasHistory ? (histAverageDailyRevenue * growth) : (currentEstimates.metaFinanceira || 0);

      const histAverageDailyClients = hasHistory ? (histTotalClientes / numDaysIn12Months) : 0;
      const metaClientes = hasHistory ? (histAverageDailyClients * growth) : (currentEstimates.metaClientes || 0);

      let faturamentoTurno = currentReceitaEntrada + currentReceitaConsumo;

      // --- FETCH ENTRADAS SITE (COMPRAS) ---
      const comprasSnap = await getDocs(collection(db, 'compras'));
      const entradasSite: any[] = [];
      comprasSnap.docs.forEach(d => {
         const c = d.data();
         if (!c.dataHora) return;
         const compraDate = new Date(c.dataHora);
         
         let eventDate = compraDate;
         if (c.dataEvento) {
             const parts = c.dataEvento.split("-");
             if (parts.length === 3) {
                 eventDate = new Date(Number(parts[0]), Number(parts[1])-1, Number(parts[2]), 12, 0, 0);
             }
         }
         
         const isToday = eventDate >= todayStart && eventDate < new Date(todayStart.getTime() + 86400000);
         const isYesterday = eventDate >= yesterdayStart && eventDate <= yesterdayEnd;

         if (isToday) {
             currentTotalClientes++;
             currentReceitaEntrada += Number(c.valorTotal || c.valor || 0);
             faturamentoTurno += Number(c.valorTotal || c.valor || 0);
             
             let isNewClient = false;
             if (c.telefone || c.whatsapp) {
                const phone = c.telefone || c.whatsapp;
                const crmRef = crmMap.get(phone);
                if (!crmRef) isNewClient = true;
             } else {
                isNewClient = true;
             }
             if (isNewClient) currentClientesNovos++; else currentClientesCadastrados++;
         }
         
         if (isYesterday) {
             let isNewClient = false;
             if (c.telefone || c.whatsapp) {
                const phone = c.telefone || c.whatsapp;
                const crmRef = crmMap.get(phone);
                if (!crmRef) isNewClient = true;
             } else {
                isNewClient = true;
             }
             if (isNewClient) yesterdayClientesNovos++; else yesterdayClientesCadastrados++;
         }

         if (compraDate >= weekStart) {
             entradasSite.push({
                 id: d.id,
                 dataCompra: c.dataHora,
                 dataEvento: c.dataEvento || 'N/A',
                 eventoNome: c.nomeEvento || 'Ingresso Site',
                 clienteNome: c.nome || c.clienteNome || 'Desconhecido',
                 valor: c.valorTotal || 0,
                 codigo: c.codigoIngresso || 'N/A',
                 status: c.validadoNoPDV ? 'usado' : 'vigente'
             });
         }
      });

      // --- FETCH ESTOQUE ---
      const prodSnap = await getDocs(collection(db, 'pdv_produtos'));
      const estoqueBaixo: any[] = [];
      prodSnap.docs.forEach(d => {
         const p = { id: d.id, ...d.data() } as any;
         const atual = Number(p.estoqueAtual || 0);
         const min = Number(p.estoqueMinimo || 0);
         if (atual <= min) {
            estoqueBaixo.push({ ...p, novoEstoque: atual });
         }
      });

      // --- FETCH FECHAMENTOS ---
      const fechamentosSnap = await getDocs(collection(db, 'caixas_fechados'));
      const fechamentos = fechamentosSnap.docs.map(d => ({ id: d.id, ...d.data() }) as any)
         .sort((a,b) => new Date(b.dataFechamento || 0).getTime() - new Date(a.dataFechamento || 0).getTime())
         .slice(0, 10);

      // --- PROCESS EVENTS GRAPHS ---
      const sortedEvents = Object.values(eventsStats).sort((a:any, b:any) => b.total - a.total);
      const top5Mais = sortedEvents.slice(0, 5);
      const top5Menos = [...sortedEvents].sort((a:any, b:any) => a.total - b.total).slice(0, 5);

      const chartMeses = Object.keys(monthsStats).sort().map(k => ({ mes: k, receita: monthsStats[k] }));
      const diasSemana = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
      const chartDias = diasSemana.map(d => ({ dia: d, clientes: daysStats[d] || 0 }));
      const chartHorarios = Object.keys(hoursStats).sort().map(k => ({ hora: k, clientes: hoursStats[k] }));

      setData({
         financeiro: {
            metaFinanceira,
            faturamentoTurno,
            ticketMedioEntrada,
            ticketMedioConsumo,
            ticketMedioGeral,
            progressoMeta: metaFinanceira > 0 ? Math.min(100, (faturamentoTurno / metaFinanceira) * 100) : 0
         },
         movimento: {
            metaClientes,
            currentTotalClientes,
            progressoClientes: metaClientes > 0 ? Math.min(100, (currentTotalClientes / metaClientes) * 100) : 0,
            
            currentClientesNovos,
            currentClientesCadastrados,
            yesterdayClientesNovos,
            yesterdayClientesCadastrados,
            
            currentEntradasBalcao,
            currentEntradasPromo,
            currentEntradasVIP,
            currentEntradasSite,
            yesterdayEntradasBalcao,
            yesterdayEntradasPromo,
            yesterdayEntradasVIP,
            yesterdayEntradasSite,

            entradasSite: entradasSite.sort((a,b) => new Date(b.dataCompra).getTime() - new Date(a.dataCompra).getTime())
         },
         operacao: {
            estoqueBaixo,
            fechamentos
         },
         eventos: {
            top5Mais,
            top5Menos,
            chartMeses,
            chartDias,
            chartHorarios
         }
      });
    } catch(e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    refreshData();
    // Refresh interval every 3 minutes
    const t = setInterval(refreshData, 3 * 60 * 1000);
    return () => clearInterval(t);
  }, [caixaAberto, horaAbertura]);

  return { loading, data, refreshData };
}
