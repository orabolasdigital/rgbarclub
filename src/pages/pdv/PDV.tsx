import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Monitor,
  Wallet,
  Door,
  Wine,
  Receipt,
  Package,
  ChartLineUp,
  Gear,
  ArrowLeft,
  List,
  CaretLeft,
  CaretRight,
  Calculator,
  Ticket,
  ShoppingCart,
  Desktop,
  ArrowSquareOut,
  CornersOut,
  ChartBar,
  Money,
} from "@phosphor-icons/react";
import { Link } from "react-router-dom";

// Import Tabs
import { PDVDashboard } from "./tabs/PDVDashboard";
import { PDVCaixa } from "./tabs/PDVCaixa";
import { PDVEntrada } from "./tabs/PDVEntrada";
import { PDVConsumo } from "./tabs/PDVConsumo";
import { PDVEspelhamento } from "./tabs/PDVEspelhamento";
import { PDVFechamento } from "./tabs/PDVFechamento";
import { PDVProdutosConsolidado } from "./tabs/PDVProdutosConsolidado";
import { PDVCustos } from "./tabs/PDVCustos";
import { PDVConfiguracoes } from "./tabs/PDVConfiguracoes";

export function PDV() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [caixaAberto, setCaixaAberto] = useState(false);
  const [horaAbertura, setHoraAbertura] = useState<Date | null>(null);
  const [activeComandaId, setActiveComandaId] = useState<string | null>(() => {
    return localStorage.getItem("activeComandaId") || null;
  });
  const [modules, setModules] = useState<any>(null);
  const [modulesLoaded, setModulesLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/public/checkout-config")
      .then((res) => res.json())
      .then((data) => {
        if (data && data.modules) setModules(data.modules);
        setModulesLoaded(true);
      })
      .catch((e) => {
        console.error(e);
        setModulesLoaded(true);
      });
  }, []);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "activeComandaId") {
        setActiveComandaId(e.newValue);
      }
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  const handleSetActiveComandaId = (id: string | null) => {
    setActiveComandaId(id);
    if (id) {
      localStorage.setItem("activeComandaId", id);
    } else {
      localStorage.removeItem("activeComandaId");
    }
  };
  const [isMenuOpen, setIsMenuOpen] = useState(true);

  // Caixa Details
  const [funcionarioCaixa, setFuncionarioCaixa] = useState("");
  const [eventoCaixa, setEventoCaixa] = useState<any>(null);
  const [valorInicialCaixa, setValorInicialCaixa] = useState(0);
  const [passouDaHora, setPassouDaHora] = useState(false);
  const [avisoFechamento, setAvisoFechamento] = useState(false);
  const [tempoRestanteFechamento, setTempoRestanteFechamento] = useState("");
  const [horarioEncerramentoEvento, setHorarioEncerramentoEvento] = useState("23:00");
  const [tempoLimiteHoras, setTempoLimiteHoras] = useState(6);

  useEffect(() => {
    document.title = "PDV | Frente de Caixa | RG Bar Club";
  }, []);

  // Sincronização em tempo real do Caixa Global (admin_config/pdv_caixa_atual)
  useEffect(() => {
    let unsubscribe: () => void;
    (async () => {
      try {
        const { doc, onSnapshot } = await import("firebase/firestore");
        const { db } = await import("../../lib/firebase");
        unsubscribe = onSnapshot(doc(db, "admin_config", "pdv_caixa_atual"), (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            if (data?.aberto) {
              setCaixaAberto(true);
              const dt = data.horaAbertura?.toDate
                ? data.horaAbertura.toDate()
                : (data.horaAbertura ? new Date(data.horaAbertura) : new Date());
              setHoraAbertura(dt);
              setFuncionarioCaixa(data.funcionario || "");
              setEventoCaixa(data.evento || null);
              setValorInicialCaixa(Number(data.valorInicial || 0));
              if (data.funcionario) {
                localStorage.setItem("pdv_funcionarioCaixa", data.funcionario);
              }
            } else {
              setCaixaAberto(false);
              setHoraAbertura(null);
              setFuncionarioCaixa("");
              setEventoCaixa(null);
              setValorInicialCaixa(0);
            }
          } else {
            setCaixaAberto(false);
            setHoraAbertura(null);
            setFuncionarioCaixa("");
            setEventoCaixa(null);
            setValorInicialCaixa(0);
          }
        });
      } catch (e) {
        console.error("Erro ao sincronizar status global do caixa:", e);
      }
    })();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const isAutoClosingRef = useRef(false);

  const executeAutoFechamentoCaixa = async (limiteHorasVal: number) => {
    if (isAutoClosingRef.current) return;
    isAutoClosingRef.current = true;

    try {
      const { doc, getDoc, setDoc, getDocs, collection, query, where, updateDoc } = await import('firebase/firestore');
      const { db } = await import('../../lib/firebase');
      
      const obsTexto = "Fechamento automático executado pelo SISTEMA. O prazo para fechamento de caixa é de até 6h após o horário de fechamento estipulado para o evento, não sendo permitido o fechamento em dia posterior.";
      const dataFechamentoIso = new Date().toISOString();
      const horaAberturaIso = horaAbertura ? new Date(horaAbertura).toISOString() : dataFechamentoIso;

      // Trava atômica no documento do caixa atual
      const caixaAtualRef = doc(db, "admin_config", "pdv_caixa_atual");
      const caixaAtualSnap = await getDoc(caixaAtualRef);
      if (!caixaAtualSnap.exists() || !caixaAtualSnap.data()?.aberto) {
        console.log("[AUTO-FECHAMENTO PDV] Caixa já se encontra encerrado.");
        isAutoClosingRef.current = false;
        return;
      }
      if (caixaAtualSnap.data()?.fechamentoEmAndamento) {
        console.log("[AUTO-FECHAMENTO PDV] Encerramento já está em andamento por outro processo.");
        return;
      }

      await setDoc(caixaAtualRef, { fechamentoEmAndamento: true }, { merge: true });

      // ID determinístico baseado no instante de abertura: impede relatórios duplicados
      const deterministicCaixaId = `cx_${horaAberturaIso.replace(/[^0-9]/g, '').slice(0, 14)}`;
      const reportDocRef = doc(db, "caixas_fechados", deterministicCaixaId);
      const reportSnap = await getDoc(reportDocRef);
      if (reportSnap.exists()) {
        console.log(`[AUTO-FECHAMENTO PDV] Relatório determinístico ${deterministicCaixaId} já existe. Finalizando caixa sem duplicar.`);
        await setDoc(caixaAtualRef, {
          aberto: false,
          dataFechamento: dataFechamentoIso,
          funcionarioFechamento: "SISTEMA",
          autoFechado: true,
          fechamentoEmAndamento: false
        }, { merge: true });
        setCaixaAberto(false);
        setHoraAbertura(null);
        setAvisoFechamento(false);
        setPassouDaHora(false);
        isAutoClosingRef.current = false;
        return;
      }

      // 1. Carregar TODAS as comandas pendentes (aberta, reservado, reserva) e fechá-las como Débito
      const qPendentes = query(collection(db, "comandas"), where("status", "in", ["aberta", "reservado", "reserva"]));
      const snapPendentes = await getDocs(qPendentes);
      let autoFechadasDebito = 0;
      let totDebitoAuto = 0;

      for (const cDoc of snapPendentes.docs) {
        const cData = cDoc.data() as any;
        const vEntrada = Number(cData?.ingresso?.tipo === 'site' ? 0 : cData?.ingresso?.valor || 0) || 0;
        const cSubtotal = Number(cData?.itens?.reduce((acc: number, it: any) => acc + (Number(it.preco || 0) * Number(it.qtd || 1)), 0)) || 0;
        const descSafe = Number(cData?.desconto || 0);
        const creditoVoucher = Number(cData?.creditoVoucher || 0);
        const totalLiquido = Math.max(0, cSubtotal + vEntrada - descSafe - creditoVoucher);

        await updateDoc(cDoc.ref, {
          status: "paga",
          formaPagamento: "Débito",
          desconto: descSafe,
          totalPago: totalLiquido,
          horaSaida: dataFechamentoIso,
          observacaoFechamento: "Fechada automaticamente no encerramento do caixa (SISTEMA) como Débito"
        });

        totDebitoAuto += totalLiquido;
        autoFechadasDebito++;
      }

      // 2. Carregar comandas pagas do turno para apuração financeira do relatório
      let totDinheiro = 0;
      let totMaquininha = totDebitoAuto;
      let countComandas = autoFechadasDebito;
      try {
        const qPagas = query(collection(db, "comandas"), where("status", "==", "paga"));
        const snapComandas = await getDocs(qPagas);
        const refDate = horaAbertura ? new Date(horaAbertura) : new Date(0);
        snapComandas.docs.forEach(d => {
          const c = d.data() as any;
          const hSaida = c.horaSaida ? new Date(c.horaSaida) : new Date(0);
          if (hSaida >= refDate && c.observacaoFechamento !== "Fechada automaticamente no encerramento do caixa (SISTEMA) como Débito") {
            countComandas++;
            if (c.formaPagamento === "Dividido" && Array.isArray(c.divisaoPagamento)) {
              c.divisaoPagamento.forEach((dp: any) => {
                const dV = Number(dp.valor || 0);
                if (dp.forma === "Dinheiro") totDinheiro += dV;
                else totMaquininha += dV;
              });
            } else {
              if (c.formaPagamento === "Dinheiro") {
                totDinheiro += Number(c.totalPago || 0);
              } else if (c.formaPagamento !== "Cortesia" && c.formaPagamento) {
                totMaquininha += Number(c.totalPago || 0);
              }
            }
          }
        });
      } catch (errCom) {
        console.error("[AUTO-FECHAMENTO] Erro ao carregar comandas pagas do turno:", errCom);
      }

      let totAntecipado = 0;
      try {
        snapComandas.forEach((d) => {
          const c = d.data();
          if (c.status === "paga" || c.status === "fechada") {
            const tEnt = String(c.tipoEntrada || c.ingresso?.tipo || "").toLowerCase();
            if (tEnt.includes("site") || tEnt.includes("antecipado") || c.codigoSite) {
              totAntecipado += Number(c.ingresso?.valor || c.valorEntrada || 0);
            }
          }
        });

        // Buscar compras aprovadas para este evento/data no Firestore
        const snapCompras = await getDocs(collection(db, "compras"));
        const evNome = String(eventoCaixa?.title || eventoCaixa?.titulo || "").toLowerCase().trim();
        const evDateBR = horaAbertura ? new Date(horaAbertura).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR');
        const evDateISO = horaAbertura ? new Date(horaAbertura).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
        const countedCodigos = new Set(snapComandas.docs.map(d => d.data().codigoSite || d.data().ingresso?.codigoSite).filter(Boolean));

        snapCompras.forEach(docSnap => {
          const comp = docSnap.data();
          const st = (comp.statusPagamento || comp.status || "").toLowerCase();
          const isApproved = st === "approved" || st === "aprovado" || st === "pago" || comp.usado === true;
          if (!isApproved) return;

          const cDate = String(comp.eventDate || comp.dateStr || comp.dataEvento || comp.date || "");
          const cEvName = String(comp.nomeEvento || comp.title || comp.ingresso?.eventoNome || comp.eventoId || "").toLowerCase();

          const dateMatches = cDate.includes(evDateBR) || cDate.includes(evDateISO);
          const nameMatches = evNome && (cEvName.includes(evNome) || evNome.includes(cEvName.replace(/^antecipado:\s*/i, '').trim()));

          if ((dateMatches && nameMatches) || (nameMatches && comp.usado === true && dateMatches)) {
            const cod = comp.codigoIngresso || comp.ingresso?.codigoSite;
            if (cod && countedCodigos.has(cod)) return;
            if (cod) countedCodigos.add(cod);

            const v = Number(comp.ingresso?.valor || comp.total || comp.valor || comp.price || 0);
            if (v > 0) totAntecipado += v;
          }
        });
      } catch (errAnt) {
        console.warn("[AUTO-FECHAMENTO] Erro ao consolidar antecipados:", errAnt);
      }

      const faturamentoTotal = totDinheiro + totMaquininha + totAntecipado;

      // 3. Registrar o relatório oficial em caixas_fechados de forma determinística (setDoc)
      const relatorioObj = {
        id: deterministicCaixaId,
        dataAbertura: horaAberturaIso,
        dataFechamento: dataFechamentoIso,
        funcionarioAbertura: funcionarioCaixa || "Operador",
        funcionarioFechamento: "SISTEMA",
        evento: eventoCaixa?.title || eventoCaixa?.titulo || "Sem Evento",
        valorInicialCaixa: Number(valorInicialCaixa || 0),
        totalAntecipado: totAntecipado,
        recebidoAntecipado: totAntecipado,
        faturamentoTotal: faturamentoTotal,
        faturamentoLiquido: faturamentoTotal,
        totalDinheiroSistema: totDinheiro,
        totalMaquininhaSistema: totMaquininha,
        valorInformadoDinheiro: totDinheiro,
        valorInformadoMaquininha: totMaquininha,
        diffDinheiro: 0,
        diffMaquininha: 0,
        observacao: obsTexto,
        justificativaDivergencia: obsTexto,
        motivoFechamento: `Auto-fechado pelo SISTEMA após expiração do prazo de ${limiteHorasVal}h após o término do evento.`,
        autoFechado: true,
        comandas: countComandas,
        hasDivergence: false,
        createdAt: dataFechamentoIso
      };

      await setDoc(reportDocRef, relatorioObj);

      // 4. Atualizar o caixa no Firestore como fechado pelo SISTEMA
      await setDoc(caixaAtualRef, {
        aberto: false,
        dataFechamento: dataFechamentoIso,
        funcionarioFechamento: "SISTEMA",
        autoFechado: true,
        fechamentoEmAndamento: false,
        motivoFechamento: `Auto-fechado pelo SISTEMA por ultrapassar o limite de ${limiteHorasVal}h após o término do evento.`,
        observacao: obsTexto
      }, { merge: true });

      // 5. Dar baixa nas compras online associadas e liberar TODOS os armários (ocupados e reservados)
      const snapArmarios = await getDocs(collection(db, 'pdv_armarios'));
      let liberadosCount = 0;
      for (const d of snapArmarios.docs) {
        const armData = d.data();
        if (armData.status !== 'livre') {
          if (armData.codigoSite) {
            try {
              const compDocRef = doc(db, 'compras', armData.codigoSite);
              const compSnap = await getDoc(compDocRef);
              let targetRef = null;
              if (compSnap.exists()) {
                targetRef = compDocRef;
              } else {
                const qVoucher = query(collection(db, 'compras'), where('codigoIngresso', '==', armData.codigoSite));
                const snapVoucher = await getDocs(qVoucher);
                if (!snapVoucher.empty) {
                  targetRef = snapVoucher.docs[0].ref;
                }
              }

              if (targetRef) {
                await updateDoc(targetRef, {
                  usado: true,
                  dataUso: dataFechamentoIso,
                  motivoBaixa: "Baixa automática no fechamento do caixa (SISTEMA) - no-show considerado utilizado",
                  armarioAlocado: null
                });
                console.log(`[AUTO-FECHAMENTO PDV] Compra ${armData.codigoSite} baixada automaticamente.`);
              }
            } catch (errCompra) {
              console.error(`[AUTO-FECHAMENTO PDV] Erro ao dar baixa na compra ${armData.codigoSite}:`, errCompra);
            }
          }

          await updateDoc(d.ref, {
            status: 'livre',
            clienteNome: '',
            clienteEmail: '',
            clienteWhatsapp: '',
            clienteCpf: '',
            codigoSite: '',
            comandaAtualId: '',
            horaEntrada: null,
            eventDate: null,
            reservadoEm: null
          });
          liberadosCount++;
        }
      }

      console.log(`[AUTO-FECHAMENTO PDV] Caixa fechado automaticamente pelo SISTEMA. ${autoFechadasDebito} comandas baixadas como Débito e ${liberadosCount} armários liberados.`);

      // 6. Enviar relatório completo por e-mail para o clube
      try {
        const { generateFechamentoHTML } = await import('../../lib/fechamentoExport');
        const htmlBody = await generateFechamentoHTML(relatorioObj, true);
        await fetch('/api/pdv/enviar-fechamento-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            relatorio: relatorioObj,
            htmlBody,
            subject: `[RG BAR CLUB] Relatório de Fechamento SISTEMA - ${new Date().toLocaleDateString('pt-BR')} (${relatorioObj.evento})`
          })
        });
      } catch (errEmail) {
        console.error("Erro ao enviar email de auto-fechamento:", errEmail);
      }

      setCaixaAberto(false);
      setHoraAbertura(null);
      setAvisoFechamento(false);
      setPassouDaHora(false);
      
      alert(`⚠️ O tempo limite de ${limiteHorasVal}h após o término do evento expirou. O caixa foi fechado automaticamente pelo SISTEMA e o relatório oficial foi gerado.\n\nObservação: ${obsTexto}`);
    } catch (err) {
      console.error("Erro ao executar auto-fechamento do caixa:", err);
    } finally {
      isAutoClosingRef.current = false;
    }
  };

  useEffect(() => {
    let timerId: any = null;

    const checkClosingRule = async () => {
      if (!caixaAberto) {
        setAvisoFechamento(false);
        setPassouDaHora(false);
        setTempoRestanteFechamento("");
        return;
      }

      try {
        const { doc, getDoc } = await import('firebase/firestore');
        const { db } = await import('../../lib/firebase');

        let limiteHoras = 6;
        let closingTimeStr = '00:00';

        try {
          const sysDoc = await getDoc(doc(db, 'system_settings', 'pdv'));
          if (sysDoc.exists() && sysDoc.data().sistema) {
            const sysData = sysDoc.data().sistema;
            if (sysData.tempoLimiteFechamentoHoras !== undefined && !isNaN(Number(sysData.tempoLimiteFechamentoHoras))) {
              limiteHoras = Number(sysData.tempoLimiteFechamentoHoras);
            }
            // Obter horário do dia da semana (0 = Domingo, 1 = Segunda, etc.)
            const refDate = horaAbertura ? new Date(horaAbertura) : new Date();
            const diaSemanaKey = String(refDate.getDay());
            if (sysData.horariosFechamentoSemana && sysData.horariosFechamentoSemana[diaSemanaKey]) {
              closingTimeStr = sysData.horariosFechamentoSemana[diaSemanaKey];
            } else if (sysData.horarioFechamentoPadrao) {
              closingTimeStr = sysData.horarioFechamentoPadrao;
            } else if (eventoCaixa?.closingTime || eventoCaixa?.endTime) {
              closingTimeStr = eventoCaixa.closingTime || eventoCaixa.endTime;
            }
          } else if (eventoCaixa?.closingTime || eventoCaixa?.endTime) {
            closingTimeStr = eventoCaixa.closingTime || eventoCaixa.endTime;
          }
        } catch(eConfig) {
          if (eventoCaixa?.closingTime || eventoCaixa?.endTime) {
            closingTimeStr = eventoCaixa.closingTime || eventoCaixa.endTime;
          }
        }

        setTempoLimiteHoras(limiteHoras);
        setHorarioEncerramentoEvento(closingTimeStr);

        const [clH, clM] = closingTimeStr.split(":").map(Number);
        if (isNaN(clH) || isNaN(clM)) return;

        const now = new Date();
        const refDate = horaAbertura ? new Date(horaAbertura) : new Date();
        const eventEndDate = new Date(refDate);
        eventEndDate.setHours(clH, clM, 0, 0);

        // Se o horário estipulado for 00:00 ou de madrugada e a abertura tiver sido no mesmo dia antes da meia-noite
        if (clH === 0 && clM === 0) {
          eventEndDate.setDate(eventEndDate.getDate() + 1);
        } else if (clH < 12 && refDate.getHours() >= 12) {
          eventEndDate.setDate(eventEndDate.getDate() + 1);
        }

        // A contagem regressiva inicia logo após o horário de fechamento estipulado
        const limiteTimestamp = eventEndDate.getTime() + (limiteHoras * 60 * 60 * 1000);

        if (now.getTime() >= limiteTimestamp) {
          // Limite de 6h expirou -> Auto-fechamento único
          if (!isAutoClosingRef.current) {
            executeAutoFechamentoCaixa(limiteHoras);
          }
        } else if (now.getTime() >= eventEndDate.getTime()) {
          // Após o horário estipulado -> Exibir aviso com contagem regressiva de até 6h
          setAvisoFechamento(true);
          setPassouDaHora(true);
          const diffMs = Math.max(0, limiteTimestamp - now.getTime());
          const totalSeconds = Math.floor(diffMs / 1000);
          const h = Math.floor(totalSeconds / 3600);
          const m = Math.floor((totalSeconds % 3600) / 60);
          const s = totalSeconds % 60;
          setTempoRestanteFechamento(
            `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`
          );
        } else {
          setAvisoFechamento(false);
          setPassouDaHora(false);
          setTempoRestanteFechamento("");
        }
      } catch (err) {
        console.error("Erro ao verificar regras de fechamento:", err);
      }
    };

    checkClosingRule();
    timerId = setInterval(checkClosingRule, 3000);

    return () => {
      if (timerId) clearInterval(timerId);
    };
  }, [caixaAberto, horaAbertura, eventoCaixa]);

  const handleAbrirCaixa = (valor: number, func: string, evt: any) => {
    setCaixaAberto(true);
    setHoraAbertura(new Date());
    setFuncionarioCaixa(func);
    setEventoCaixa(evt);
    setValorInicialCaixa(valor);
    setActiveTab("entrada");
    localStorage.setItem("pdv_funcionarioCaixa", func);
  };

  const handleFecharCaixa = () => {
    setCaixaAberto(false);
    setHoraAbertura(null);
    setFuncionarioCaixa("");
    setEventoCaixa(null);
    setValorInicialCaixa(0);
    localStorage.removeItem("pdv_funcionarioCaixa");
  };

  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: Monitor },
    { id: "caixa", label: "Caixa", icon: Calculator },
    { id: "entrada", label: "Armário", icon: Ticket },
    { id: "consumo", label: "Comanda", icon: Receipt },
    { id: "fechamento", label: "Fechamento", icon: ShoppingCart },
    { id: "custos", label: "Custos", icon: Money },
    { id: "espelhamento", label: "Exibição", icon: Desktop },
    { id: "configuracoes", label: "Configurações", icon: Gear },
  ];

  const renderTab = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <PDVDashboard
            caixaAberto={caixaAberto}
            horaAbertura={horaAbertura}
            setActiveTab={setActiveTab}
          />
        );
      case "caixa":
        return (
          <PDVCaixa
            caixaAberto={caixaAberto}
            onFecharCaixa={handleFecharCaixa}
            onAbrirCaixa={handleAbrirCaixa}
            horaAbertura={horaAbertura}
            funcionarioAbertura={funcionarioCaixa}
            eventoCaixa={eventoCaixa}
            valorInicialCaixa={valorInicialCaixa}
            setActiveTab={setActiveTab}
          />
        );
      case "entrada":
        return (
          <PDVEntrada
            setActiveTab={setActiveTab}
            setActiveComandaId={handleSetActiveComandaId}
            eventoCaixa={eventoCaixa}
            caixaAberto={caixaAberto}
          />
        );
      case "consumo":
        return (
          <PDVConsumo
            activeComandaId={activeComandaId}
            setActiveComandaId={handleSetActiveComandaId}
            setActiveTab={setActiveTab}
            eventoCaixa={eventoCaixa}
            caixaAberto={caixaAberto}
          />
        );
      case "fechamento":
        return (
          <PDVFechamento
            activeComandaId={activeComandaId}
            setActiveComandaId={handleSetActiveComandaId}
            setActiveTab={setActiveTab}
            caixaAberto={caixaAberto}
            horaAbertura={horaAbertura}
            funcionarioCaixa={funcionarioCaixa}
            eventoCaixa={eventoCaixa}
            valorInicialCaixa={valorInicialCaixa}
            onFecharCaixa={handleFecharCaixa}
          />
        );
      case "custos":
        return <PDVCustos />;
      case "espelhamento":
        return (
          <PDVEspelhamento
            activeComandaId={activeComandaId}
            caixaAberto={caixaAberto}
            eventoCaixa={eventoCaixa}
            funcionarioCaixa={funcionarioCaixa}
          />
        );
      case "configuracoes":
        return <PDVConfiguracoes />;
      default:
        return (
          <PDVDashboard
            caixaAberto={caixaAberto}
            horaAbertura={horaAbertura}
            setActiveTab={setActiveTab}
          />
        );
    }
  };

  if (!modulesLoaded)
    return (
      <div className="h-screen bg-black w-full fixed top-0 left-0 z-[99999]"></div>
    );

  const isSuporte =
    sessionStorage.getItem("adminUsername")?.toLowerCase() === "orabolasdigital" ||
    sessionStorage.getItem("adminUsername")?.toLowerCase() === "suporte";
  if (!modules?.operacoes && !isSuporte) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center bg-[#0A0A0A] h-screen w-full relative z-[99999] fixed top-0 left-0">
        <i className="ph-fill ph-lock-key text-6xl text-rg-orange mb-6"></i>
        <h2 className="font-oswald text-3xl text-white uppercase tracking-widest mb-4">
          Módulo não contratado
        </h2>
        <p className="text-gray-400 font-barlow max-w-md mx-auto mb-8">
          Esta funcionalidade faz parte de um módulo adicional que não está
          ativo no seu plano atual.
        </p>
        <div className="flex gap-4">
          <Link
            to="/painel"
            className="border border-white/20 text-white font-oswald uppercase tracking-widest font-bold px-8 py-3 hover:bg-white hover:text-black transition-colors"
          >
            RETORNAR
          </Link>
          <button
            onClick={() =>
              alert("Entre em contato com o suporte para assinar este módulo.")
            }
            className="bg-rg-orange text-black font-oswald uppercase tracking-widest font-bold px-8 py-3 hover:bg-white transition-colors"
          >
            Fazer Upgrade do PDV
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full bg-black text-white overflow-hidden font-roboto relative z-[99999] fixed top-0 left-0 right-0 bottom-0 painel-controle">
      {/* HEADER PADRÃO CADASTROS */}
      <div className="flex-none bg-[#050505] p-6 lg:p-8 border-b border-white/10 w-full animate-in fade-in slide-in-from-top-2">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-4">
            <Link
              to="/painel"
              className="w-10 h-10 bg-white/5 hover:bg-white/10 text-white flex items-center justify-center rounded-full transition-colors"
            >
              <ArrowLeft className="text-xl" />
            </Link>
            <div>
              <h2 className="font-oswald md:font-alfa text-2xl text-rg-orange uppercase tracking-widest leading-none">
                BALCÃO PDV
              </h2>
              <p className="font-barlow text-gray-400 text-sm mt-1">
                {caixaAberto ? (
                  <span className="text-rg-orange font-bold">
                    ● CAIXA ABERTO
                  </span>
                ) : (
                  <span className="text-red-500 font-bold">
                    ● CAIXA FECHADO
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                window.open("/pdv/espelho", "_blank");
              }}
              className="text-gray-400 hover:text-rg-orange p-2 rounded hover:bg-white/5 transition-colors flex items-center gap-2 text-sm uppercase font-oswald tracking-widest"
              title="Abrir Exibição Espelhada"
            >
              <ArrowSquareOut size={20} /> ESPELHAR
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (!document.fullscreenElement) {
                  document.documentElement.requestFullscreen().catch((err) => {
                    console.error(
                      `Erro ao alternar tela cheia: ${err.message}`,
                    );
                  });
                } else {
                  document.exitFullscreen();
                }
              }}
              className="text-gray-400 hover:text-rg-orange p-2 rounded hover:bg-white/5 transition-colors flex items-center gap-2 text-sm uppercase font-oswald tracking-widest"
              title="Alternar Tela Cheia"
            >
              <CornersOut size={20} /> TELA CHEIA
            </button>
          </div>
        </div>

        <div className="shrink-0 custom-scrollbar overflow-x-auto pb-2 -mx-2 md:mx-0 px-2 md:px-0">
          <div className="flex gap-2 min-w-max">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const IconComponent = tab.icon;
              const isLockedTab = !caixaAberto && (tab.id === 'entrada' || tab.id === 'consumo');
              
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                     setActiveTab(tab.id);
                  }}
                  className={`flex items-center gap-2 font-oswald text-sm md:text-base uppercase tracking-widest px-4 md:px-6 py-2 md:py-3 transition-colors relative ${
                    isActive
                      ? "border-b-2 border-rg-orange text-rg-orange bg-white/5"
                      : "text-gray-400 hover:text-white hover:bg-white/5 border-b-2 border-transparent"
                  } ${isLockedTab ? "opacity-80 text-gray-400" : ""}`}
                >
                  <IconComponent
                    size={20}
                    className="hidden md:block"
                    weight={isActive ? "fill" : "regular"}
                  />
                  {tab.label}
                  {isLockedTab && (
                    <span className="text-[10px] bg-red-500/20 text-red-400 border border-red-500/40 px-1.5 py-0.5 rounded font-oswald flex items-center gap-1 ml-1" title="Caixa Fechado">
                       🔒 Fechado
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {!caixaAberto && (activeTab === 'entrada' || activeTab === 'consumo') && (
          <div className="bg-red-950/80 border border-red-500/50 text-white font-oswald tracking-widest text-xs md:text-sm text-center py-2.5 px-4 shadow-md uppercase mt-3 rounded flex items-center justify-between flex-wrap gap-2 animate-pulse">
            <div className="flex items-center gap-2">
              <span className="text-red-400 font-bold text-base">⚠️ CAIXA FECHADO</span>
              <span className="font-barlow text-gray-300 normal-case text-xs md:text-sm">
                As movimentações em armários e comandas estão bloqueadas até que o caixa seja aberto.
              </span>
            </div>
            <button
              onClick={() => setActiveTab('caixa')}
              className="bg-red-600 hover:bg-red-500 text-white px-4 py-1.5 rounded text-xs font-oswald uppercase tracking-widest transition-colors font-bold shrink-0"
            >
              Abrir Caixa Agora →
            </button>
          </div>
        )}

        {avisoFechamento && (
          <div className="bg-gradient-to-r from-red-950 via-red-900 to-orange-950 border border-red-500/60 text-white font-barlow py-3 px-4 shadow-2xl mt-3 rounded flex items-center justify-between flex-wrap gap-3 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400 shrink-0 text-xl font-bold">
                ⏰
              </div>
              <div>
                <div className="font-oswald uppercase tracking-wider text-sm md:text-base font-bold flex items-center gap-2 flex-wrap">
                  <span className="text-white">ATENÇÃO: O EVENTO ENCERROU ÀS {horarioEncerramentoEvento}</span>
                  <span className="bg-red-500 text-white text-[11px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                    FECHAMENTO PENDENTE
                  </span>
                </div>
                <div className="text-xs md:text-sm text-gray-300 mt-0.5">
                  O caixa deve ser fechado. Tempo restante para auto-fechamento e liberação de armários:{" "}
                  <strong className="text-yellow-400 font-mono text-sm md:text-base bg-black/40 px-2 py-0.5 rounded border border-yellow-400/30 inline-block mt-0.5">
                    {tempoRestanteFechamento || `até ${tempoLimiteHoras}h`}
                  </strong>
                </div>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('fechamento')}
              className="bg-[#ff4d00] hover:bg-[#ff6a2a] text-white px-5 py-2.5 rounded text-xs md:text-sm font-oswald uppercase tracking-widest font-bold transition-all shadow-lg shrink-0 flex items-center gap-2"
            >
              Ir para Fechamento de Caixa →
            </button>
          </div>
        )}
      </div>

      {/* ÁREA PRINCIPAL */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#0A0A0A]">
        {/* Dynamic content rendering based on active tab */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              {renderTab()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
