import React, { useEffect, useState } from 'react';
import { Wallet, Users, Receipt, Wine, Monitor, TrendUp, Clock, Flag, Target, Ticket } from '@phosphor-icons/react';
import { getDocs, query, collection, doc, getDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

export function PDVDashboard({ caixaAberto, horaAbertura }: any) {
  const [tempoDecorrido, setTempoDecorrido] = useState('00:00:00');
  const [systemConfig, setSystemConfig] = useState<any>({ metaValor: 40000, metaPeriodo: 'Mensal' });
  
  const [metrics, setMetrics] = useState({
     // Shift current metrics
     faturamentoTurno: 0,
     clientesAtivos: 0,
     comandasAbertas: 0,
     itensVendidos: 0,
     
     // Top ranking current shift
     topClientes: [] as any[],
     topProdutos: [] as any[],
     topIngressos: [] as any[],

     // Month/Period historical aggregation
     faturamentoPeriodoHist: 0,
     clientesPeriodoHist: 0,
  });

  useEffect(() => {
    // Clock
    let t: any;
    if (caixaAberto && horaAbertura) {
      t = setInterval(() => {
        const agora = new Date();
        const diff = Math.floor((agora.getTime() - horaAbertura.getTime()) / 1000);
        const h = Math.floor(diff / 3600).toString().padStart(2, '0');
        const m = Math.floor((diff % 3600) / 60).toString().padStart(2, '0');
        const s = Math.floor(diff % 60).toString().padStart(2, '0');
        setTempoDecorrido(`${h}:${m}:${s}`);
      }, 1000);
    } else {
      setTempoDecorrido('00:00:00');
    }
    return () => clearInterval(t);
  }, [caixaAberto, horaAbertura]);

  const isDateInCurrentPeriod = (dateStr: string, periodType: string) => {
      if (!dateStr) return false;
      const date = new Date(dateStr);
      const now = new Date();
      
      if (periodType === 'Diária') {
          return date.toDateString() === now.toDateString();
      } else if (periodType === 'Semanal') {
          const first = now.getDate() - now.getDay();
          const startOfWeek = new Date(new Date().setDate(first));
          startOfWeek.setHours(0,0,0,0);
          return date >= startOfWeek;
      } else if (periodType === 'Trimestral') {
          const currentQuarter = Math.floor(now.getMonth() / 3);
          const dateQuarter = Math.floor(date.getMonth() / 3);
          return currentQuarter === dateQuarter && date.getFullYear() === now.getFullYear();
      } else if (periodType === 'Semestral') {
          const currentHalf = Math.floor(now.getMonth() / 6);
          const dateHalf = Math.floor(date.getMonth() / 6);
          return currentHalf === dateHalf && date.getFullYear() === now.getFullYear();
      } else if (periodType === 'Anual') {
          return date.getFullYear() === now.getFullYear();
      }
      // Mensal (Default)
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  };

  useEffect(() => {
     const fetchData = async () => {
         try {
            // Load config
            let curMetaValor = 40000;
            let curMetaPeriodo = 'Mensal';
            const sysDoc = await getDoc(doc(db, 'system_settings', 'pdv'));
            if (sysDoc.exists() && sysDoc.data().sistema) {
                const s = sysDoc.data().sistema;
                if (s.metaValor !== undefined) curMetaValor = Number(s.metaValor);
                if (s.metaPeriodo) curMetaPeriodo = s.metaPeriodo;
                setSystemConfig({ metaValor: curMetaValor, metaPeriodo: curMetaPeriodo });
            }

            // Fetch caixas fechados history
            const cxSnap = await getDocs(collection(db, 'caixas_fechados'));
            let faturamentoPeriodoHist = 0;
            let clientesPeriodoHist = 0;

            cxSnap.docs.forEach(d => {
               const cx = d.data();
               const cxDate = cx.dataFechamento || cx.dataAbertura;
               if (cxDate && isDateInCurrentPeriod(cxDate, curMetaPeriodo)) {
                  faturamentoPeriodoHist += Number(cx.faturamentoLiquido || cx.faturamentoTotal || cx.faturamentoBruto || 0);
                  clientesPeriodoHist += Number(cx.comandasFechadas || cx.qtComandas || 0);
               }
            });

            // If caixa is open, fetch current shift active and paid comandas
            let faturamentoTurno = 0;
            let clientesAtivos = 0;
            let comandasAbertas = 0;
            let itensVendidos = 0;

            const clientTotals: Record<string, number> = {};
            const productCounts: Record<string, number> = {};
            const ingressosCounts: Record<string, number> = {};

            if (caixaAberto) {
               const qs = await getDocs(collection(db, 'comandas'));
               // Filter to only those opened today / during this shift
               const shiftDateStart = horaAbertura ? new Date(horaAbertura).getTime() : new Date().setHours(0,0,0,0);
               
               qs.docs.forEach(d => {
                  const c = d.data();
                  const cEntrada = new Date(c.horaEntrada || Date.now()).getTime();
                  // We consider comandas inside the current shift
                  if (cEntrada >= shiftDateStart - 3600000) { // allow a small margin
                     const itemsCount = c.itens ? c.itens.reduce((acc: number, cur: any) => acc + (cur.qtd||1), 0) : 0;
                     const valEntrada = c.ingresso?.tipo === 'site' ? 0 : Number(c.ingresso?.valor || 0);
                     const subTotalItens = c.itens ? c.itens.reduce((acc: number, cur: any) => acc + ((cur.preco || 0) * (cur.qtd||1)), 0) : 0;
                     const comandaVal = subTotalItens + valEntrada;

                     if (c.status === 'aberta' || c.status === 'reservado') {
                         clientesAtivos++;
                         comandasAbertas++;
                         faturamentoTurno += comandaVal;
                     } else if (c.status === 'paga') {
                         faturamentoTurno += Number(c.totalPago || comandaVal);
                     }

                     if (c.status !== 'cancelada') {
                         // Items ranking
                         if (c.itens) {
                            c.itens.forEach((it: any) => {
                               const qt = Number(it.qtd || 1);
                               productCounts[it.nome] = (productCounts[it.nome] || 0) + qt;
                               itensVendidos += qt;
                            });
                         }

                         // Top clientes
                         if (c.clienteNome) {
                            clientTotals[c.clienteNome] = (clientTotals[c.clienteNome] || 0) + comandaVal;
                         }

                         // Tipos de ingresso
                         const tipoIng = c.ingresso?.tipo || 'Balcão';
                         ingressosCounts[tipoIng] = (ingressosCounts[tipoIng] || 0) + 1;
                     }
                  }
               });
            }

            // Sort rankings
            const topClientes = Object.entries(clientTotals).map(([nome, val]) => ({ nome, val })).sort((a,b) => b.val - a.val).slice(0, 10);
            const topProdutos = Object.entries(productCounts).map(([nome, qt]) => ({ nome, qt })).sort((a,b) => b.qt - a.qt).slice(0, 10);
            const topIngressos = Object.entries(ingressosCounts).map(([nome, qt]) => ({ nome, qt })).sort((a,b) => b.qt - a.qt).slice(0, 10);

            setMetrics({
               faturamentoTurno,
               clientesAtivos,
               comandasAbertas,
               itensVendidos,
               faturamentoPeriodoHist,
               clientesPeriodoHist,
               topClientes,
               topProdutos,
               topIngressos
            });
         } catch(e) {
            console.error(e);
         }
     };

     fetchData();
  }, [caixaAberto, horaAbertura]);

  const faturamentoTotalPeriodo = metrics.faturamentoPeriodoHist + (caixaAberto ? metrics.faturamentoTurno : 0);
  const progressoMeta = systemConfig.metaValor > 0 ? (faturamentoTotalPeriodo / systemConfig.metaValor) * 100 : 0;
  const progressoNormalizado = Math.min(100, Math.max(0, progressoMeta));
  
  const faltamParaMeta = systemConfig.metaValor - faturamentoTotalPeriodo;

  return (
    <div className="flex flex-col gap-6 w-full h-full pb-20 p-2">
      <div className="flex justify-between items-center bg-black p-6 rounded border border-white/5 shadow-md flex-wrap gap-4">
        <div>
          <h2 className="font-oswald md:font-alfa font-bold text-3xl text-white uppercase tracking-wider mb-2">Visão Geral</h2>
          <p className="font-barlow text-gray-400 text-sm">Resumo operacional e acompanhamento de metas ({systemConfig.metaPeriodo}).</p>
        </div>
        {caixaAberto && (
          <div className="flex items-center gap-3 bg-white/5 border border-white/10 px-6 py-3 rounded text-rg-orange">
             <Clock size={24} />
             <div>
                <p className="font-oswald text-[10px] uppercase tracking-widest text-gray-400">Tempo Aberto</p>
                <h3 className="font-oswald md:font-alfa font-bold text-xl">{tempoDecorrido}</h3>
             </div>
          </div>
        )}
      </div>

      {/* METAS BAR */}
      <div className="bg-black p-6 rounded border border-white/10 flex flex-col gap-4">
         <div className="flex justify-between items-end">
            <div>
               <h3 className="font-oswald text-xl uppercase tracking-widest text-[#ff4d00] flex items-center gap-2 mb-1">
                  <Target size={24} /> 
                  Meta {systemConfig.metaPeriodo}
               </h3>
               <p className="font-barlow text-sm text-gray-400">
                  {faltamParaMeta > 0 
                    ? `Faltam R$ ${faltamParaMeta.toFixed(2).replace('.', ',')} para atingir a meta.` 
                    : `Meta atingida! Parabéns!`}
               </p>
            </div>
            <div className="text-right">
               <h2 className="font-oswald md:font-alfa font-bold text-3xl text-white">
                  R$ {faturamentoTotalPeriodo.toFixed(2).replace('.', ',')}
               </h2>
               <p className="font-oswald tracking-widest text-xs text-gray-500 uppercase mt-1">
                  De R$ {systemConfig.metaValor.toFixed(2).replace('.', ',')}
               </p>
            </div>
         </div>
         
         <div className="w-full h-4 bg-white/5 rounded-full overflow-hidden mt-2 relative border border-white/10">
            <div 
               className={`h-full transition-all duration-1000 ${progressoNormalizado >= 100 ? 'bg-green-500' : 'bg-gradient-to-r from-[#ff4d00] to-[#ff4d00]'}`}
               style={{ width: `${progressoNormalizado}%` }}
            ></div>
         </div>
         <div className="flex justify-between font-barlow text-xs text-gray-500 font-bold mt-1">
            <span>0%</span>
            <span>{progressoMeta.toFixed(1)}%</span>
            <span>100%</span>
         </div>
      </div>

      {/* TOP CARDS METRICS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-black border border-white/10 rounded p-6 flex flex-col justify-center gap-2 hover:border-rg-orange/50 transition-colors relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5"><Wallet size={80} /></div>
          <div className="flex items-center gap-3 text-rg-orange relative z-10">
            <Wallet size={24} weight="duotone" />
            <p className="font-oswald text-xs uppercase tracking-widest text-gray-400">Fat. Total ({systemConfig.metaPeriodo})</p>
          </div>
          <h3 className="font-oswald md:font-alfa font-bold text-2xl text-white relative z-10">R$ {faturamentoTotalPeriodo.toFixed(2).replace('.', ',')}</h3>
        </div>

        <div className="bg-black border border-white/10 rounded p-6 flex flex-col justify-center gap-2 hover:border-blue-500/50 transition-colors relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5"><Users size={80} /></div>
          <div className="flex items-center gap-3 text-[#ff4d00] relative z-10">
             <Users size={24} weight="duotone" />
             <p className="font-oswald text-xs uppercase tracking-widest text-gray-400">Total Clientes ({systemConfig.metaPeriodo})</p>
          </div>
          <h3 className="font-oswald md:font-alfa font-bold text-2xl text-white relative z-10">{metrics.clientesPeriodoHist + metrics.clientesAtivos}</h3>
        </div>

        <div className="bg-black border border-white/10 rounded p-6 flex flex-col justify-center gap-2 hover:border-yellow-500/50 transition-colors relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5"><TrendUp size={80} /></div>
          <div className="flex items-center gap-3 text-[#ff4d00] relative z-10">
            <TrendUp size={24} weight="duotone" />
            <p className="font-oswald text-xs uppercase tracking-widest text-gray-400">Ticket Médio ({systemConfig.metaPeriodo})</p>
          </div>
          <h3 className="font-oswald md:font-alfa font-bold text-2xl text-white relative z-10">
            R$ {((metrics.clientesPeriodoHist + metrics.clientesAtivos) > 0 
                  ? (faturamentoTotalPeriodo / (metrics.clientesPeriodoHist + metrics.clientesAtivos)) 
                  : 0).toFixed(2).replace('.', ',')}
          </h3>
        </div>

        <div className="bg-black border border-white/10 rounded p-6 flex flex-col justify-center gap-2 hover:border-green-500/50 transition-colors relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5"><Receipt size={80} /></div>
          <div className="flex items-center gap-3 text-[#ff4d00] relative z-10">
            <Receipt size={24} weight="duotone" />
            <p className="font-oswald text-xs uppercase tracking-widest text-gray-400">Fat. Hoje (Turno Atual)</p>
          </div>
          <h3 className="font-oswald md:font-alfa font-bold text-2xl text-white relative z-10">R$ {metrics.faturamentoTurno.toFixed(2).replace('.', ',')}</h3>
        </div>
      </div>
      
      {!caixaAberto ? (
        <div className="flex-1 bg-black rounded p-6 border border-white/5 flex flex-col items-center justify-center text-gray-500 min-h-[300px]">
           <Monitor size={64} className="mb-4 opacity-50" />
           <p className="font-oswald uppercase tracking-widest text-lg">Caixa Fechado</p>
           <p className="font-barlow text-sm mt-2 text-center max-w-sm">
             Acompanhe o balanço de metas acima. <br/> Abra o caixa para iniciar as operações do dia e visualizar o desempenho em tempo real.
           </p>
        </div>
      ) : (
        <div className="bg-black border border-white/10 rounded p-6 flex flex-col overflow-hidden mt-2">
           <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
              <h3 className="font-oswald text-xl uppercase tracking-widest text-[#ff4d00] flex items-center gap-2">
                 <Flag size={24} /> Desempenho (Turno Atual)
              </h3>
              <div className="flex items-center gap-4 text-sm font-oswald tracking-widest uppercase">
                 <div className="text-gray-400"><strong className="text-white">Abertas:</strong> {metrics.comandasAbertas}</div>
                 <div className="text-gray-400"><strong className="text-white">Itens Vendidos:</strong> {metrics.itensVendidos}</div>
              </div>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Tipos de Ingresso Mais Vendidos */}
              <div>
                 <h4 className="font-oswald md:font-alfa font-bold text-sm text-white uppercase mb-4 tracking-wider flex items-center gap-2"><Ticket size={18} className="text-[#ff4d00]" />Ingressos Mais Vendidos</h4>
                 {metrics.topIngressos.length === 0 ? (
                    <p className="font-barlow text-gray-500 text-sm">Nenhuma venda registrada.</p>
                 ) : (
                    <ul className="space-y-3 font-barlow text-sm">
                       {metrics.topIngressos.map((ing, idx) => (
                          <li key={idx} className="flex justify-between items-center border-b border-white/5 pb-2">
                             <span className="text-gray-300 capitalize">{ing.nome}</span>
                             <strong className="text-[#ff4d00]">{ing.qt} u</strong>
                          </li>
                       ))}
                    </ul>
                 )}
              </div>

              {/* Top 10 Clientes */}
              <div>
                 <h4 className="font-oswald md:font-alfa font-bold text-sm text-white uppercase mb-4 tracking-wider">Top Clientes</h4>
                 {metrics.topClientes.length === 0 ? (
                    <p className="font-barlow text-gray-500 text-sm">Nenhuma venda registrada.</p>
                 ) : (
                    <ul className="space-y-3 font-barlow text-sm">
                       {metrics.topClientes.map((cl, idx) => (
                          <li key={idx} className="flex justify-between items-center border-b border-white/5 pb-2">
                             <span className="text-gray-300">{cl.nome}</span>
                             <strong className="text-rg-orange">R$ {cl.val.toFixed(2).replace('.',',')}</strong>
                          </li>
                       ))}
                    </ul>
                 )}
              </div>

              {/* Top 10 Produtos */}
              <div>
                 <h4 className="font-oswald md:font-alfa font-bold text-sm text-white uppercase mb-4 tracking-wider">Top Produtos</h4>
                 {metrics.topProdutos.length === 0 ? (
                    <p className="font-barlow text-gray-500 text-sm">Nenhuma venda registrada.</p>
                 ) : (
                    <ul className="space-y-3 font-barlow text-sm">
                       {metrics.topProdutos.map((pr, idx) => (
                          <li key={idx} className="flex justify-between items-center border-b border-white/5 pb-2">
                             <span className="text-gray-300">{pr.nome}</span>
                             <span className="text-gray-500">{pr.qt} u</span>
                          </li>
                       ))}
                    </ul>
                 )}
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
