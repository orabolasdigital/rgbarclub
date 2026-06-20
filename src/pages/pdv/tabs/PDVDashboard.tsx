import React, { useEffect, useState } from 'react';
import { Wallet, Users, Receipt, Wine, Monitor, TrendUp, Clock, Flag, Target, Ticket, FolderNotchOpen, DownloadSimple, WhatsappLogo, Check, WarningCircle, ShieldWarning } from '@phosphor-icons/react';
import { getDocs, query, collection, doc, getDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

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

     // NOVOS KPIs DO CRM/MES
     totalClientesMes: 0,
     novosClientesMes: 0,

     // ESTOQUE
     produtosAbaixoMinimo: [] as any[],
     produtosZerados: [] as any[],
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
            const now = new Date();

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

            // 1. NOVOS CLIENTES DO MÊS VIGENTE (CRIADOS NO CRM VIGENTE)
            const crmSnap = await getDocs(collection(db, 'crm_contatos'));
            let novosClientesMes = 0;
            crmSnap.docs.forEach(d => {
               const dataCrm = d.data();
               const cAt = dataCrm.createdAt;
               if (cAt) {
                  let dateCrm: Date;
                  if (typeof cAt.toDate === 'function') {
                     dateCrm = cAt.toDate();
                  } else {
                     dateCrm = new Date(cAt);
                  }
                  if (dateCrm.getMonth() === now.getMonth() && dateCrm.getFullYear() === now.getFullYear()) {
                     novosClientesMes++;
                  }
               }
            });

            // 2. TOTAL DE CLIENTES DO MÊS (CLIENTES DISTINTOS NAS COMANDAS NO MÊS VIGENTE)
            const comandasMesSnap = await getDocs(collection(db, 'comandas'));
            const distinctClientesMes = new Set<string>();
            comandasMesSnap.docs.forEach(d => {
               const c = d.data();
               const hEntrada = c.horaEntrada;
               if (hEntrada) {
                  const dateCom = new Date(hEntrada);
                  if (dateCom.getMonth() === now.getMonth() && dateCom.getFullYear() === now.getFullYear()) {
                     const ident = c.clienteNome || c.clienteWhatsapp || c.clienteEmail || d.id;
                     distinctClientesMes.add(ident);
                  }
               }
            });
            const totalClientesMes = distinctClientesMes.size;

            // 3. PRODUTOS DO ESTOQUE (Zinados e Abaixo do Mínimo)
            const prodPDVSnap = await getDocs(collection(db, 'pdv_produtos'));
            const listProds = prodPDVSnap.docs.map(d => ({ id: d.id, ...d.data() as any }));
            const produtosZerados = listProds.filter(p => (p.estoqueAtual || 0) <= 0);
            const produtosAbaixoMinimo = listProds.filter(p => !produtosZerados.some(pz => pz.id === p.id) && (p.estoqueAtual || 0) <= (p.estoqueMinimo || 0));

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
               topIngressos,
               totalClientesMes,
               novosClientesMes,
               produtosZerados,
               produtosAbaixoMinimo,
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

  const handleDownloadPDFReposicao = async () => {
     try {
        // static import used
        // static jspdf-autotable used
        const doc = new jsPDF() as any;
        const pw = doc.internal.pageSize.getWidth();
        
        // Estilo RG
        doc.setFillColor(10, 10, 10); // Preto RG
        doc.rect(0, 0, pw, 35, 'F');
        
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.text("RG BAR CLUB", 14, 15);
        
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text("LISTA DE REPOSICAO DIÁRIA DE ESTOQUE", 14, 25);
        doc.text(`Data: ${new Date().toLocaleString('pt-BR')}`, pw - 14, 25, { align: 'right' });
        
        let y = 45;
        
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Itens para Aquisição / Reposição Recomendada:", 14, y);
        y += 8;
        
        const reporItems = [...metrics.produtosZerados, ...metrics.produtosAbaixoMinimo].map(p => {
           const max = p.estoqueMaximo || (p.estoqueMinimo * 2) || 12;
           const atual = p.estoqueAtual || 0;
           const repor = Math.max(0, max - atual);
           return [
              p.nome || 'Produto sem nome',
              p.categoria || 'Geral',
              atual.toString(),
              (p.estoqueMinimo || 0).toString(),
              repor.toString() + ' u'
           ];
        });
        
        if (reporItems.length === 0) {
           doc.setFont("helvetica", "italic");
           doc.setFontSize(10);
           doc.text("Parabéns! Todo o estoque está em dia e em níveis seguros de armazenamento.", 14, y + 5);
        } else {
           (doc as any).autoTable({
              startY: y,
              head: [['Produto', 'Categoria', 'Estoque Atual', 'Estoque Mínmo', 'Quant. Recomendada']],
              body: reporItems,
              theme: 'striped',
              headStyles: { fillColor: [255, 77, 0] }, // RG Orange
              styles: { fontSize: 10, cellPadding: 3 }
           });
        }
        
        doc.save(`Lista_Reposicao_RG_${new Date().toISOString().slice(0, 10)}.pdf`);
     } catch (err) {
        console.error("Erro ao gerar PDF de reposicão", err);
     }
  };

  const handleShareWhatsAppReposicao = () => {
     const today = new Date().toLocaleDateString('pt-BR');
     let msg = `*🚀 RG BAR CLUB - REPOSIÇÃO DE ESTOQUE*\n📅 data: ${today}\n\n`;
     
     if (metrics.produtosZerados.length > 0) {
        msg += `❌ *PRODUTOS ZERADOS (REPOSIÇÃO URGENTE):*\n`;
        metrics.produtosZerados.forEach(p => {
           const max = p.estoqueMaximo || (p.estoqueMinimo * 2) || 12;
           const repor = Math.max(0, max - (p.estoqueAtual || 0));
           msg += `- *${p.nome}* | Repor: *${repor} u* (Estoque: 0)\n`;
        });
        msg += `\n`;
     }
     
     if (metrics.produtosAbaixoMinimo.length > 0) {
        msg += `⚠️ *PRODUTOS ABAIXO DO MÍNIMO:*\n`;
        metrics.produtosAbaixoMinimo.forEach(p => {
           const max = p.estoqueMaximo || (p.estoqueMinimo * 2) || 12;
           const repor = Math.max(0, max - (p.estoqueAtual || 0));
           msg += `- *${p.nome}* | Repor: *${repor} u* (Estoque: ${p.estoqueAtual} | Mín: ${p.estoqueMinimo})\n`;
        });
     }
     
     if (metrics.produtosZerados.length === 0 && metrics.produtosAbaixoMinimo.length === 0) {
        msg += `✅ Estoque 100% abastecido e operacional no RG Bar Club!`;
     }
     
     const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
     window.open(url, '_blank');
  };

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
               className={`h-full transition-all duration-1000 bg-gradient-to-r from-[#ff4d00] to-[#ff4d00]`}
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

        <div className="bg-black border border-white/10 rounded p-6 flex flex-col justify-center gap-2 hover:border-[#ff4d00]/40 transition-colors relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5"><Users size={80} /></div>
          <div className="flex items-center gap-3 text-[#ff4d00] relative z-10">
             <Users size={24} weight="duotone" />
             <p className="font-oswald text-xs uppercase tracking-widest text-gray-400">Total Clientes ({systemConfig.metaPeriodo})</p>
          </div>
          <h3 className="font-oswald md:font-alfa font-bold text-2xl text-white relative z-10">{metrics.clientesPeriodoHist + metrics.clientesAtivos}</h3>
        </div>

        <div className="bg-black border border-white/10 rounded p-6 flex flex-col justify-center gap-2 hover:border-[#ff4d00]/40 transition-colors relative overflow-hidden">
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

        <div className="bg-black border border-white/10 rounded p-6 flex flex-col justify-center gap-2 hover:border-[#ff4d00]/40 transition-colors relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5"><Receipt size={80} /></div>
          <div className="flex items-center gap-3 text-[#ff4d00] relative z-10">
            <Receipt size={24} weight="duotone" />
            <p className="font-oswald text-xs uppercase tracking-widest text-gray-400">Fat. Hoje (Turno Atual)</p>
          </div>
          <h3 className="font-oswald md:font-alfa font-bold text-2xl text-white relative z-10">R$ {metrics.faturamentoTurno.toFixed(2).replace('.', ',')}</h3>
        </div>
      </div>
      
      {/* SEÇÃO NOVOS CARDS CRM (MÉTRICAS DO MÊS) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-black border border-white/10 rounded p-6 flex flex-col justify-center gap-2 hover:border-[#ff4d00]/40 transition-colors relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5"><Users size={80} /></div>
          <div className="flex items-center gap-3 text-[#ff4d00] relative z-10">
            <Users size={24} />
            <p className="font-oswald text-xs uppercase tracking-widest text-gray-400">Clientes Atendidos no Mês (Distintos)</p>
          </div>
          <h3 className="font-oswald md:font-alfa font-bold text-3xl text-white relative z-10 mb-1">
            {metrics.totalClientesMes}
          </h3>
          <p className="text-xs text-gray-400 font-barlow">Clientes únicos que consumiram ou transacionaram no mês vigente.</p>
        </div>

        <div className="bg-black border border-white/10 rounded p-6 flex flex-col justify-center gap-2 hover:border-white/20 transition-colors relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5"><Users size={80} /></div>
          <div className="flex items-center gap-3 text-[#ff4d00] relative z-10">
            <Users size={24} />
            <p className="font-oswald text-xs uppercase tracking-widest text-gray-400">Novos Clientes Cadastrados (Mês Vigente)</p>
          </div>
          <h3 className="font-oswald md:font-alfa font-bold text-3xl text-white relative z-10 mb-1">
            +{metrics.novosClientesMes}
          </h3>
          <p className="text-xs text-gray-400 font-barlow">Novos contatos inseridos no CRM durante o mês corrente.</p>
        </div>
      </div>

      {/* PAINEL VISUAL DE REPOSIÇÃO DIÁRIA E CONTROLE DE ESTOQUE */}
      <div className="bg-black border border-white/10 rounded p-6 flex flex-col gap-6">
         <div className="flex justify-between items-center border-b border-white/10 pb-4 flex-wrap gap-4">
            <div>
               <h3 className="font-oswald text-xl uppercase tracking-widest text-[#ff4d00] flex items-center gap-2">
                  <ShieldWarning size={26} className="text-[#ff4d00]" /> Painel de Reposição Diária
               </h3>
               <p className="font-barlow text-gray-400 text-sm">Controle de reabastecimento inteligente com base em estoque mínimo e máximo.</p>
            </div>
            
            <div className="flex items-center gap-3">
               <button 
                  onClick={handleDownloadPDFReposicao}
                  className="bg-[#ff4d00] hover:bg-black hover:text-[#ff4d00] border border-[#ff4d00] text-black font-oswald font-bold px-4 py-2 rounded text-sm uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
               >
                  <DownloadSimple size={18} /> Baixar PDF
               </button>
               <button 
                  onClick={handleShareWhatsAppReposicao}
                  className="bg-black hover:bg-[#ff4d00]/10 border border-[#ff4d00] text-[#ff4d00] px-4 py-2 rounded text-sm font-oswald font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
               >
                  <WhatsappLogo size={18} /> WhatsApp
               </button>
            </div>
         </div>

         {/* LISTAS LADO A LADO: ABSOLUTAMENTE ZERADOS VS ABAIXO DO MÍNIMO */}
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* PRODUTOS ZERADOS */}
            <div className="bg-black border border-[#ff4d00]/30 rounded p-5 flex flex-col gap-4">
               <div className="flex justify-between items-center">
                  <h4 className="font-oswald text-[#ff4d00] uppercase font-bold tracking-wider flex items-center gap-2">
                     🚫 Zerados ou Esgotados ({metrics.produtosZerados.length})
                  </h4>
                  {metrics.produtosZerados.length > 0 && (
                     <span className="bg-[#ff4d00]/10 text-[#ff4d00] text-[10px] uppercase font-bold px-2 py-0.5 rounded">Crítico</span>
                  )}
               </div>
               
               {metrics.produtosZerados.length === 0 ? (
                  <div className="flex items-center gap-2 text-gray-500 font-barlow text-sm py-4">
                     <Check size={18} className="text-gray-400" />
                     Nenhum produto está zerado no estoque.
                  </div>
               ) : (
                  <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                     {metrics.produtosZerados.map((p, idx) => {
                        const max = p.estoqueMaximo || (p.estoqueMinimo * 2) || 12;
                        const repor = Math.max(0, max - (p.estoqueAtual || 0));
                        return (
                           <div key={idx} className="bg-white/5 border border-white/5 p-3 rounded flex justify-between items-center">
                              <div>
                                 <p className="font-barlow text-white text-sm font-bold">{p.nome}</p>
                                 <p className="font-oswald text-[10px] text-gray-400 uppercase tracking-widest">{p.categoria || 'Sem Categoria'}</p>
                              </div>
                              <div className="text-right">
                                 <span className="text-xs font-barlow text-gray-400">Estoque: 0</span>
                                 <p className="font-oswald text-xs text-[#ff4d00] font-bold uppercase tracking-wider">Repor {repor} u</p>
                              </div>
                           </div>
                        );
                     })}
                  </div>
               )}
            </div>

            {/* PRODUTOS ABAIXO DO MÍNIMO */}
            <div className="bg-black border border-white/10 hover:border-[#ff4d00]/30 rounded p-5 flex flex-col gap-4">
               <div className="flex justify-between items-center">
                  <h4 className="font-oswald text-[#ff4d00] uppercase font-bold tracking-wider flex items-center gap-2">
                     ⚠️ Abaixo do Mínimo ({metrics.produtosAbaixoMinimo.length})
                  </h4>
                  {metrics.produtosAbaixoMinimo.length > 0 && (
                     <span className="bg-[#ff4d00]/10 text-[#ff4d00] text-[10px] uppercase font-bold px-2 py-0.5 rounded">Atenção</span>
                  )}
               </div>
               
               {metrics.produtosAbaixoMinimo.length === 0 ? (
                  <div className="flex items-center gap-2 text-gray-500 font-barlow text-sm py-4">
                     <Check size={18} className="text-gray-400" />
                     Nenhum produto abaixo do nível mínimo.
                  </div>
               ) : (
                  <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                     {metrics.produtosAbaixoMinimo.map((p, idx) => {
                        const max = p.estoqueMaximo || (p.estoqueMinimo * 2) || 12;
                        const repor = Math.max(0, max - (p.estoqueAtual || 0));
                        return (
                           <div key={idx} className="bg-white/5 border border-white/5 p-3 rounded flex justify-between items-center">
                              <div>
                                 <p className="font-barlow text-white text-sm font-bold">{p.nome}</p>
                                 <p className="font-oswald text-[10px] text-gray-400 uppercase tracking-widest">{p.categoria || 'Sem Categoria'}</p>
                              </div>
                              <div className="text-right">
                                 <span className="text-xs font-barlow text-gray-400">Atual: {p.estoqueAtual} | Mín: {p.estoqueMinimo}</span>
                                 <p className="font-oswald text-xs text-[#ff4d00] font-bold uppercase tracking-wider">Repor {repor} u</p>
                              </div>
                           </div>
                        );
                     })}
                  </div>
               )}
            </div>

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
