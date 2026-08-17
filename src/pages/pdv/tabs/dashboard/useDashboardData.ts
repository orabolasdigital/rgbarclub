import { useState, useEffect } from 'react';
import { getDocs, query, collection, doc, getDoc, updateDoc, where, limit } from 'firebase/firestore';
import { db } from '../../../../lib/firebase';

const parseAnyDate = (dateVal: any): number => {
  if (!dateVal) return 0;
  
  if (dateVal instanceof Date) {
    return dateVal.getTime();
  }
  
  if (typeof dateVal === 'object') {
    if (typeof dateVal.toDate === 'function') {
      return dateVal.toDate().getTime();
    }
    if (typeof dateVal.seconds === 'number') {
      return dateVal.seconds * 1000;
    }
  }
  
  if (typeof dateVal === 'number') {
    return dateVal;
  }
  
  if (typeof dateVal === 'string') {
    const trimmed = dateVal.trim();
    
    // Check DD/MM/YYYY or DD/MM/YYYY HH:mm:ss first
    if (trimmed.includes('/')) {
      const parts = trimmed.split(/[\s,]+/);
      const datePart = parts[0];
      const timePart = parts[1] || '00:00:00';
      
      const dateSubparts = datePart.split('/');
      const timeSubparts = timePart.split(':');
      
      if (dateSubparts.length === 3) {
        const day = parseInt(dateSubparts[0], 10);
        const month = parseInt(dateSubparts[1], 10) - 1;
        const year = parseInt(dateSubparts[2], 10);
        
        let hour = 0;
        let minute = 0;
        let second = 0;
        if (timeSubparts.length >= 2) {
          hour = parseInt(timeSubparts[0], 10);
          minute = parseInt(timeSubparts[1], 10);
          if (timeSubparts.length >= 3) {
            second = parseInt(timeSubparts[2], 10);
          }
        }
        
        return new Date(year, month, day, hour, minute, second).getTime();
      }
    }

    // Check YYYY-MM-DD
    if (trimmed.includes('-')) {
      const parts = trimmed.split(/[\s,T]+/);
      const datePart = parts[0];
      const timePart = parts[1] || '00:00:00';
      const dateSubparts = datePart.split('-');
      const timeSubparts = timePart.split(':');

      if (dateSubparts.length === 3) {
        const year = parseInt(dateSubparts[0], 10);
        const month = parseInt(dateSubparts[1], 10) - 1;
        const day = parseInt(dateSubparts[2], 10);

        let hour = 0;
        let minute = 0;
        let second = 0;
        if (timeSubparts.length >= 2) {
          hour = parseInt(timeSubparts[0], 10);
          minute = parseInt(timeSubparts[1], 10);
          if (timeSubparts.length >= 3) {
            second = parseInt(timeSubparts[2], 10);
          }
        }

        return new Date(year, month, day, hour, minute, second).getTime();
      }
    }
    
    const parsed = Date.parse(trimmed);
    if (!isNaN(parsed)) {
      return parsed;
    }
  }
  
  return 0;
};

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
      const comandasSnap = await getDocs(query(collection(db, 'comandas'), where('horaEntrada', '>=', twelveMonthsAgo.toISOString()), limit(2000)));
      let histReceitaEntrada = 0;
      let histReceitaConsumo = 0;
      let histTotalClientes = 0;
      
      let currentReceitaEntrada = 0;
      let currentReceitaConsumo = 0;
      let currentTotalClientes = 0;
      let clientesAbertos = 0;
      let clientesFechados = 0;
      let faturamentoAbertas = 0;
      let faturamentoFechadas = 0;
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

      const [crmSnap, allEventsSnap] = await Promise.all([
        getDocs(query(collection(db, 'crm_contatos'), where('createdAt', '>=', twelveMonthsAgo.toISOString()), limit(2000))),
        getDocs(query(collection(db, 'events'), limit(100)))
      ]);
      
      const eventsDict = allEventsSnap.docs.reduce((acc, d) => {
         const data = d.data();
         if (data.title) {
            let dt = data.date;
            if (!dt && Array.isArray(data.selectedDates) && data.selectedDates.length > 0) {
               const sorted = [...data.selectedDates].sort();
               const today = new Date().toISOString().split('T')[0];
               const upcoming = sorted.find((d: string) => d >= today);
               dt = upcoming || sorted[0];
            }
            acc[data.title.toLowerCase().trim()] = dt || '';
         }
         return acc;
      }, {} as Record<string, string>);

      const crmMap = new Map();
      crmSnap.docs.forEach(d => {
         const crmData = d.data();
         crmMap.set(d.id, crmData);
         if (crmData.whatsapp) crmMap.set(crmData.whatsapp, crmData);
      });

      const dailyData: Record<string, {
         dayOfWeek: number;
         novos: number;
         cadastrados: number;
         balcao: number;
         promo: number;
         vip: number;
         site: number;
      }> = {};

      const addDataToDay = (date: Date, isNew: boolean, type: string) => {
         const dateKey = date.toISOString().split('T')[0];
         if (!dailyData[dateKey]) {
            dailyData[dateKey] = {
               dayOfWeek: date.getDay(),
               novos: 0,
               cadastrados: 0,
               balcao: 0,
               promo: 0,
               vip: 0,
               site: 0
            };
         }
         const day = dailyData[dateKey];
         if (isNew) day.novos++; else day.cadastrados++;

         if (type === 'balcao') day.balcao++;
         else if (type === 'promo') day.promo++;
         else if (type === 'vip') day.vip++;
         else if (type === 'site') day.site++;
      };

      const last6Days = Array.from({length: 6}, (_, i) => {
          const d = new Date(now);
          d.setDate(d.getDate() - i);
          return { dateObj: d, dateStr: d.toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'}), novos: 0, cadastrados: 0, balcao: 0, promo: 0, vip: 0, site: 0 };
      }).reverse();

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

         // Check if has consumption voucher in balcao, or no crm -> novo. Else if has crm before today -> cadastrado
         let isNewClient = false;
         if (c.creditoVoucher > 0) { // All who have consumption voucher
             isNewClient = true;
         } else if (c.clienteWhatsapp) {
            const crmRef = crmMap.get(c.clienteWhatsapp);
            if (crmRef && crmRef.createdAt) {
               const createdDate = new Date(crmRef.createdAt);
               const startOfComandaDay = new Date(comandaDate);
               startOfComandaDay.setHours(0,0,0,0);
               if (createdDate >= startOfComandaDay) isNewClient = true;
            } else if (!crmRef) {
               isNewClient = true;
            }
         } else {
            isNewClient = true; 
         }

         const tipoIngresso = c.ingresso?.tipo?.toLowerCase() || 'balcão';

         // Group by last 6 days if closed/paid/open
         if (c.status === 'aberta' || c.status === 'paga' || c.status === 'fechada') {
             const cDateStr = comandaDate.toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'});
             const dayObj = last6Days.find(x => x.dateStr === cDateStr);
             if (dayObj) {
                 if (isNewClient) dayObj.novos++; else dayObj.cadastrados++;
                 
                 if (tipoIngresso === 'balcão' || tipoIngresso === 'balcao') dayObj.balcao++;
                 else if (tipoIngresso === 'promo') dayObj.promo++;
                 else if (tipoIngresso === 'vip') dayObj.vip++;
                 else if (tipoIngresso === 'site' || tipoIngresso === 'antecipado') dayObj.site++;
             }

             // Adicionar dados para dailyData para cálculo de médias
             let cleanTipo = 'balcao';
             if (tipoIngresso === 'balcão' || tipoIngresso === 'balcao') cleanTipo = 'balcao';
             else if (tipoIngresso === 'promo') cleanTipo = 'promo';
             else if (tipoIngresso === 'vip') cleanTipo = 'vip';
             else if (tipoIngresso === 'site' || tipoIngresso === 'antecipado') cleanTipo = 'site';
             addDataToDay(comandaDate, isNewClient, cleanTipo);
         }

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

         if (isToday && (c.status === 'aberta' || c.status === 'reservado' || c.status === 'paga' || c.status === 'fechada')) {
            currentReceitaEntrada += entradaTotal;
            currentReceitaConsumo += itemsTotal;
            currentTotalClientes += 1;

            if (c.status === 'paga' || c.status === 'fechada') {
               faturamentoFechadas += total;
               clientesFechados += 1;
            } else {
               faturamentoAbertas += total;
               clientesAbertos += 1;
            }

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
      const ticketMedioEntrada = histTotalClientes > 0 ? (histReceitaEntrada / histTotalClientes) : 0;
      const ticketMedioConsumo = histTotalClientes > 0 ? (histReceitaConsumo / histTotalClientes) : 0;
      const ticketMedioGeral = ticketMedioEntrada + ticketMedioConsumo;

      const growth = 1 + ((currentEstimates.crescimento || 0) / 100);
      
      const histAverageDailyRevenue = ((histReceitaEntrada + histReceitaConsumo) / numDaysIn12Months);
      const metaFinanceira = Number(currentEstimates.metaFinanceira) > 0 
        ? Number(currentEstimates.metaFinanceira) 
        : (histAverageDailyRevenue > 0 ? (histAverageDailyRevenue * growth) : 0);

      const histAverageDailyClients = (histTotalClientes / numDaysIn12Months);
      const metaClientes = Number(currentEstimates.metaClientes) > 0 
        ? Number(currentEstimates.metaClientes) 
        : (histAverageDailyClients > 0 ? (histAverageDailyClients * growth) : 0);

      let faturamentoTurno = currentReceitaEntrada + currentReceitaConsumo;

      // --- FETCH ENTRADAS SITE (COMPRAS & ORDERS) ---
      const entradasSite: any[] = [];
      const orderIds = new Set<string>(); // to avoid duplicates if mirrored

      const [comprasSnap, ordersSnap] = await Promise.all([
         getDocs(collection(db, 'compras')),
         getDocs(collection(db, 'orders'))
      ]);

      console.log("comprasSnap size:", comprasSnap.size);
      comprasSnap.docs.forEach(d => console.log("COMPRA:", d.id, d.data()));
      console.log("ordersSnap size:", ordersSnap.size);
      ordersSnap.docs.forEach(d => console.log("ORDER:", d.id, d.data()));

      const processTicket = (c: any, dId: string, isOrder: boolean) => {
         const dataHora = c.dataHora || c.dataCompra || c.createdAt;
         if (!dataHora) return;

         const compraDate = new Date(parseAnyDate(dataHora));
         const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
         
         // Exibir todos os comprados no período do mês
         if (compraDate < monthStart) return;

         // if it's an order, make sure it's an event or ticket
         if (isOrder && c.type !== 'evento' && !c.items?.title?.toLowerCase()?.includes('ingresso') && !c.ingresso) return;

         let eventDate = compraDate;
         const rawEvtDate = c.dateStr || c.eventDate || c.dataEvento || c.date || c.ingresso?.dateStr || c.ingresso?.eventDate || c.ingresso?.dataEvento;
         if (rawEvtDate) {
             const dtEvt = rawEvtDate;
             if (typeof dtEvt === 'string') {
                 if (dtEvt.includes('-')) {
                     const parts = dtEvt.split("-");
                     if (parts.length === 3) {
                         eventDate = new Date(Number(parts[0]), Number(parts[1])-1, Number(parts[2]), 12, 0, 0);
                     }
                 } else if (dtEvt.includes('/')) {
                     const parts = dtEvt.split("/");
                     if (parts.length === 3) {
                         eventDate = new Date(Number(parts[2]), Number(parts[1])-1, Number(parts[0]), 12, 0, 0);
                     }
                 }
             }
         }
         
         const isToday = eventDate >= todayStart && eventDate < new Date(todayStart.getTime() + 86400000);
         const isYesterday = eventDate >= yesterdayStart && eventDate <= yesterdayEnd;

         let isNewClient = false;
         const phone = c.telefone || c.whatsapp || c.customer?.phone || c.customerDetails?.phone;
         if (phone) {
            const crmRef = crmMap.get(phone);
            if (!crmRef) isNewClient = true;
         } else {
            isNewClient = true;
         }

         // Vincular vendas de site ao last6Days
         const evDateStr = eventDate.toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'});
         const dayObj = last6Days.find(x => x.dateStr === evDateStr);
         if (dayObj) {
            dayObj.site = (dayObj.site || 0) + 1;
            if (isNewClient) dayObj.novos++; else dayObj.cadastrados++;
         }

         // Adicionar no dailyData para cálculo de médias
         addDataToDay(eventDate, isNewClient, 'site');

         if (isToday) {
             currentTotalClientes++;
             currentReceitaEntrada += Number(c.valorTotal || c.price || c.valor || c.totalAmount || c.total || 0);
             faturamentoTurno += Number(c.valorTotal || c.price || c.valor || c.totalAmount || c.total || 0);
             faturamentoFechadas += Number(c.valorTotal || c.price || c.valor || c.totalAmount || c.total || 0);
             clientesFechados += 1;
             
             let isNewClient = false;
             const phone = c.telefone || c.whatsapp || c.customer?.phone || c.customerDetails?.phone;
             if (phone) {
                const crmRef = crmMap.get(phone);
                if (!crmRef) isNewClient = true;
             } else {
                isNewClient = true;
             }
             if (isNewClient) currentClientesNovos++; else currentClientesCadastrados++;
         }
         
         if (isYesterday) {
             let isNewClient = false;
             const phone = c.telefone || c.whatsapp || c.customer?.phone || c.customerDetails?.phone;
             if (phone) {
                const crmRef = crmMap.get(phone);
                if (!crmRef) isNewClient = true;
             } else {
                isNewClient = true;
             }
             if (isNewClient) yesterdayClientesNovos++; else yesterdayClientesCadastrados++;
         }

         const orderId = c.orderId || (isOrder ? dId : null);
         if (orderId) {
             if (orderIds.has(orderId)) return;
             orderIds.add(orderId);
         }

         const eventNameRaw = c.nomeEvento || c.title || (Array.isArray(c.items) ? c.items[0]?.title : c.items?.title) || c.ingresso?.eventoNome || c.ingresso?.title || 'Ingresso Site';
         const cleanEventName = eventNameRaw.replace(/^Antecipado:\s*/i, '').toLowerCase().trim();
         const correctEventDate = c.dateStr || c.eventDate || c.dataEvento || c.date || c.ingresso?.dateStr || c.ingresso?.eventDate || c.ingresso?.dataEvento || eventsDict[cleanEventName] || 'N/A';

         let isEventPastCutoff = false;
         if (correctEventDate && correctEventDate !== 'N/A') {
           let evDateObj: Date | null = null;
           if (correctEventDate.includes('-')) {
             const parts = correctEventDate.split('T')[0].split('-');
             if (parts.length === 3) {
               evDateObj = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 23, 59, 59);
             }
           } else if (correctEventDate.includes('/')) {
             const parts = correctEventDate.split(' ')[0].split('/');
             if (parts.length === 3) {
               evDateObj = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10), 23, 59, 59);
             }
           }
           const cutoffDate = new Date(2026, 7, 15, 23, 59, 59);
           if (evDateObj && evDateObj.getTime() <= cutoffDate.getTime()) {
             isEventPastCutoff = true;
           }
         }

         // Only include approved payments — filter out rejected/pending payment status
         const paymentStatus = (c.statusPagamento || c.status || '').toLowerCase();
         const isApproved = paymentStatus === 'approved' || paymentStatus === 'aprovado' || paymentStatus === 'pago' || 
                            c.usado === true || c.validadoNoPDV === true;
         if (!isApproved) return; // skip rejected/pending

         // Extract contact details for profile drawer
         const clienteEmail = c.clienteEmail || c.email || c.customerDetails?.email || c.customer?.email || '';
         const clienteWhatsapp = c.clienteWhatsapp || c.whatsapp || c.telefone || c.customerDetails?.phone || c.customer?.phone || '';
         const clienteDocumento = c.clienteDocumento || c.documento || c.cpf || c.customerDetails?.document || c.customerDetails?.cpf || '';

         entradasSite.push({
             id: dId,
             dataCompra: dataHora,
             dataEvento: correctEventDate,
             eventoNome: eventNameRaw,
             clienteNome: c.nome || c.clienteNome || (c.customerDetails?.firstName ? `${c.customerDetails.firstName} ${c.customerDetails.lastName || ''}`.trim() : c.customer?.firstName) || 'Desconhecido',
             clienteEmail,
             clienteWhatsapp,
             clienteDocumento,
             valor: c.valorTotal || c.price || c.valor || c.total || c.totalAmount || c.ingresso?.valor || 0,
             codigo: c.codigoIngresso || c.voucherCode || c.orderId || c.ingresso?.codigoSite || dId || 'N/A',
             status: (c.status === 'usado' || c.usado === true || c.validadoNoPDV || isEventPastCutoff) ? 'usado' : 'ativo'
         });
      };

      comprasSnap.docs.forEach(d => processTicket(d.data(), d.id, false));
      ordersSnap.docs.forEach(d => processTicket(d.data(), d.id, true));

      // Sort by purchase date descending (newest first) by default
      entradasSite.sort((a, b) => new Date(b.dataCompra || 0).getTime() - new Date(a.dataCompra || 0).getTime());

      // --- DETERMINE 90 DAYS AND COMPUTE DETAILED WEEKDAY GOALS ---
      const dates = Object.keys(dailyData).sort();
      let useHistoricalAverage = false;
      let totalPeriodDays = 0;
      if (dates.length > 0) {
         const firstDate = new Date(dates[0]);
         const lastDate = new Date();
         const diffTime = Math.abs(lastDate.getTime() - firstDate.getTime());
         totalPeriodDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
         if (totalPeriodDays >= 90) {
            useHistoricalAverage = true;
         }
      }

      const METAS_PADRAO: Record<string, any> = {
         '1': { novos: 0, cadastrados: 0, balcao: 0, promo: 0, vip: 0, site: 0 }, // Segunda
         '2': { novos: 0, cadastrados: 0, balcao: 0, promo: 0, vip: 0, site: 0 }, // Terça
         '3': { novos: 3, cadastrados: 7, balcao: 4, promo: 3, vip: 1, site: 3 }, // Quarta
         '4': { novos: 3, cadastrados: 12, balcao: 7, promo: 3, vip: 2, site: 3 }, // Quinta
         '5': { novos: 3, cadastrados: 12, balcao: 7, promo: 3, vip: 2, site: 3 }, // Sexta
         '6': { novos: 3, cadastrados: 22, balcao: 14, promo: 5, vip: 3, site: 3 }, // Sábado
         '0': { novos: 3, cadastrados: 12, balcao: 7, promo: 3, vip: 2, site: 3 }  // Domingo
      };

      const metasDiaSemana: Record<string, any> = {};
      const todayStrYYYYMMDD = now.toISOString().split('T')[0];

      for (let i = 0; i <= 6; i++) {
         const est = estimativas[i.toString()] || {};
         const padrao = METAS_PADRAO[i.toString()];

         if (useHistoricalAverage) {
            const historicalDays = Object.keys(dailyData)
               .filter(k => k !== todayStrYYYYMMDD && dailyData[k].dayOfWeek === i)
               .map(k => dailyData[k]);

            const qty = historicalDays.length;

            if (qty > 0) {
               const sumNovos = historicalDays.reduce((acc, curr) => acc + curr.novos, 0);
               const sumCadastrados = historicalDays.reduce((acc, curr) => acc + curr.cadastrados, 0);
               const sumBalcao = historicalDays.reduce((acc, curr) => acc + curr.balcao, 0);
               const sumPromo = historicalDays.reduce((acc, curr) => acc + curr.promo, 0);
               const sumVip = historicalDays.reduce((acc, curr) => acc + curr.vip, 0);
               const sumSite = historicalDays.reduce((acc, curr) => acc + curr.site, 0);

               metasDiaSemana[i.toString()] = {
                  novos: Math.round(sumNovos / qty),
                  cadastrados: Math.round(sumCadastrados / qty),
                  balcao: Math.round(sumBalcao / qty),
                  promo: Math.round(sumPromo / qty),
                  vip: Math.round(sumVip / qty),
                  site: Math.round(sumSite / qty),
                  totalClientes: Math.round((sumNovos + sumCadastrados) / qty),
                  totalEntradas: Math.round((sumBalcao + sumPromo + sumVip) / qty),
                  isAverage: true
               };
            } else {
               metasDiaSemana[i.toString()] = {
                  novos: est.metaClientesNovos !== undefined ? est.metaClientesNovos : padrao.novos,
                  cadastrados: est.metaClientesCadastrados !== undefined ? est.metaClientesCadastrados : padrao.cadastrados,
                  balcao: est.metaEntradaBalcao !== undefined ? est.metaEntradaBalcao : padrao.balcao,
                  promo: est.metaEntradaPromo !== undefined ? est.metaEntradaPromo : padrao.promo,
                  vip: est.metaEntradaVip !== undefined ? est.metaEntradaVip : padrao.vip,
                  site: est.metaEntradaSite !== undefined ? est.metaEntradaSite : padrao.site,
                  totalClientes: est.metaClientes !== undefined ? est.metaClientes : (padrao.novos + padrao.cadastrados),
                  totalEntradas: est.metaClientes !== undefined ? est.metaClientes : (padrao.balcao + padrao.promo + padrao.vip),
                  isAverage: false
               };
            }
         } else {
            metasDiaSemana[i.toString()] = {
               novos: est.metaClientesNovos !== undefined ? est.metaClientesNovos : padrao.novos,
               cadastrados: est.metaClientesCadastrados !== undefined ? est.metaClientesCadastrados : padrao.cadastrados,
               balcao: est.metaEntradaBalcao !== undefined ? est.metaEntradaBalcao : padrao.balcao,
               promo: est.metaEntradaPromo !== undefined ? est.metaEntradaPromo : padrao.promo,
               vip: est.metaEntradaVip !== undefined ? est.metaEntradaVip : padrao.vip,
               site: est.metaEntradaSite !== undefined ? est.metaEntradaSite : padrao.site,
               totalClientes: est.metaClientes !== undefined ? est.metaClientes : (padrao.novos + padrao.cadastrados),
               totalEntradas: est.metaClientes !== undefined ? est.metaClientes : (padrao.balcao + padrao.promo + padrao.vip),
               isAverage: false
            };
         }
      }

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
      const fechamentosFull = fechamentosSnap.docs.map(d => ({ id: d.id, ...d.data() }) as any)
         .sort((a,b) => new Date(b.dataFechamento || 0).getTime() - new Date(a.dataFechamento || 0).getTime());
      
      const fechamentos = fechamentosFull.slice(0, 10);

      // --- PROCESS EVENTS GRAPHS FROM FECHAMENTOS ---
      const faturamentosEventos: Record<string, { name: string; clientes: number; total: number }> = {};
      const faturamentosMensal: Record<string, number> = {};
      const clientesPorDiaSemana: Record<string, number> = {};
      const clientesPorHora: Record<string, number> = {}; // We might not have hour of entrance in fechamento, but we can use horaAbertura or we keep comandas logic for hours

      fechamentosFull.forEach(f => {
         const date = new Date(f.dataFechamento || f.dataAbertura || new Date());
         const total = f.faturamentoLiquido || (f.totalDinheiroSistema + f.totalMaquininhaSistema) || 0;
         const clientes = f.qtdClientes || f.totalClientes || 0;
         
         const evtName = f.evento || 'Sem Evento';
         if (!faturamentosEventos[evtName]) {
             faturamentosEventos[evtName] = { name: evtName, clientes: 0, total: 0 };
         }
         faturamentosEventos[evtName].clientes += clientes;
         faturamentosEventos[evtName].total += total;

         const monthKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
         faturamentosMensal[monthKey] = (faturamentosMensal[monthKey] || 0) + total;

         const diasSemanaList = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
         const dayKey = diasSemanaList[date.getDay()];
         clientesPorDiaSemana[dayKey] = (clientesPorDiaSemana[dayKey] || 0) + total; // Alterando para faturamento (Dias Maior Faturamento)
      });

      const sortedEvents = Object.values(faturamentosEventos).sort((a, b) => b.total - a.total);
      const top5Mais = sortedEvents.slice(0, 5);
      const top5Menos = [...sortedEvents].sort((a, b) => a.total - b.total).slice(0, 5);

      const chartMeses = Object.keys(faturamentosMensal).sort().map(k => ({ mes: k, receita: faturamentosMensal[k] }));
      const diasSemana = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
      const chartDias = diasSemana.map(d => ({ dia: d, faturamento: clientesPorDiaSemana[d] || 0 }));
      const chartHorarios = Object.keys(hoursStats).sort().map(k => ({ hora: k, clientes: hoursStats[k] }));

      // Faturamento do mês atual se caixa fechado
      let faturamentoMesAtual = 0;
      const currentMonthKey = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;
      if (faturamentosMensal[currentMonthKey]) {
          faturamentoMesAtual = faturamentosMensal[currentMonthKey];
      }
      
      let clientesMesAtual = 0;
      comandasSnap.docs.forEach(d => {
         const c = d.data();
         if (!c.horaEntrada) return;
         if (c.status === 'cancelada') return;
         const comandaDate = new Date(c.horaEntrada);
         const mKey = `${comandaDate.getFullYear()}-${(comandaDate.getMonth() + 1).toString().padStart(2, '0')}`;
         if (mKey === currentMonthKey) {
             clientesMesAtual++;
         }
      });

      // Calculate pre-paid antecipated value (today's event)
      const todayStr = now.toISOString().split('T')[0];
      const todayStrBR = `${String(now.getDate()).padStart(2,'0')}/${String(now.getMonth()+1).padStart(2,'0')}/${now.getFullYear()}`;
      const receitaAntecipada = entradasSite
         .filter((ing: any) => {
            const dateEv = ing.dataEvento || '';
            return dateEv === todayStr || dateEv === todayStrBR || dateEv.includes(todayStr.split('-').reverse().join('/').slice(0,5));
         })
         .reduce((acc: number, ing: any) => acc + Number(ing.valor || 0), 0);

      const progressoAntecipado = metaFinanceira > 0 ? Math.min(100, (receitaAntecipada / metaFinanceira) * 100) : 0;
      const progressoFechadasSemAntec = caixaAberto ? (metaFinanceira > 0 ? Math.min(100, ((faturamentoFechadas - receitaAntecipada) / metaFinanceira) * 100) : 0) : 100;

      setData({
         financeiro: {
            metaFinanceira,
            faturamentoTurno: caixaAberto ? faturamentoTurno : faturamentoMesAtual,
            faturamentoFechadas: caixaAberto ? faturamentoFechadas : faturamentoMesAtual,
            faturamentoAbertas: caixaAberto ? faturamentoAbertas : 0,
            receitaAntecipada,
            progressoFechadas: progressoFechadasSemAntec,
            progressoAntecipado: caixaAberto ? progressoAntecipado : 0,
            progressoAbertas: caixaAberto ? (metaFinanceira > 0 ? Math.min(100, (faturamentoAbertas / metaFinanceira) * 100) : 0) : 0,
            ticketMedioEntrada,
            ticketMedioConsumo,
            ticketMedioGeral,
            progressoMeta: caixaAberto ? (metaFinanceira > 0 ? Math.min(100, (faturamentoTurno / metaFinanceira) * 100) : 0) : 100 // Exibir total se caixa fechado
         },
          movimento: {
             metaClientes: metasDiaSemana[now.getDay().toString()].totalClientes || metaClientes,
             currentTotalClientes: caixaAberto ? currentTotalClientes : clientesMesAtual,
             progressoClientes: caixaAberto ? ((metasDiaSemana[now.getDay().toString()].totalClientes || metaClientes) > 0 ? Math.min(100, (currentTotalClientes / (metasDiaSemana[now.getDay().toString()].totalClientes || metaClientes)) * 100) : 0) : 100,
             progressoClientesFechados: caixaAberto ? ((metasDiaSemana[now.getDay().toString()].totalClientes || metaClientes) > 0 ? Math.min(100, (clientesFechados / (metasDiaSemana[now.getDay().toString()].totalClientes || metaClientes)) * 100) : 0) : 100,
             progressoClientesAbertos: caixaAberto ? ((metasDiaSemana[now.getDay().toString()].totalClientes || metaClientes) > 0 ? Math.min(100, (clientesAbertos / (metasDiaSemana[now.getDay().toString()].totalClientes || metaClientes)) * 100) : 0) : 0,
             
             estimativaClientesHoje: metasDiaSemana[now.getDay().toString()].totalClientes,
             estimativaFinanceiraHoje: currentEstimates.metaFinanceira || 0,
             dayOfWeekName: ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'][now.getDay()],
             estimativas,
             metasDiaSemana,
             useHistoricalAverage,
             totalPeriodDays,
 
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
 
             entradasSite: entradasSite
                .sort((a, b) => {
                   const pA = parseAnyDate(a.dataCompra);
                   const pB = parseAnyDate(b.dataCompra);
                   return pB - pA; // Compra mais recente primeiro
                }),
             resumoEntradasMes: {
                totalVendidos: entradasSite.length,
                totalAtivos: entradasSite.filter((ing: any) => ing.status === 'ativo' || ing.status === 'aprovado').length,
                totalUsados: entradasSite.filter((ing: any) => ing.status === 'usado').length,
                valorTotal: entradasSite.reduce((acc: number, ing: any) => acc + Number(ing.valor || 0), 0)
             },
             last6Days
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
    // Refresh interval every 30 seconds
    const t = setInterval(refreshData, 30 * 1000);
    return () => clearInterval(t);
  }, [caixaAberto, horaAbertura]);

  return { loading, data, refreshData };
}
