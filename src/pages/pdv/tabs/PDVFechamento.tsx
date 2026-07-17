import React, { useState, useEffect, useMemo } from "react";
import {
  Receipt,
  CreditCard,
  Bank,
  Money,
  Minus,
  MagnifyingGlass,
  Trash,
  CheckSquare,
  Square,
  MonitorPlay,
  Pencil,
} from "@phosphor-icons/react";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";

import { generateFechamentoPDF } from "../../../lib/fechamentoExport";

export function PDVFechamento({
  activeComandaId,
  setActiveComandaId,
  setActiveTab,
  caixaAberto,
  horaAbertura,
  funcionarioCaixa,
  eventoCaixa,
  valorInicialCaixa,
  onFecharCaixa,
}: any) {
  const [comanda, setComanda] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [comandasAbertas, setComandasAbertas] = useState<any[]>([]);
  const [comandasPagas, setComandasPagas] = useState<any[]>([]);
  const [armariosOcupados, setArmariosOcupados] = useState<any[]>([]);
  const [tempoDecorrido, setTempoDecorrido] = useState("");
  const [tempoFaltante, setTempoFaltante] = useState("");
  const [alertaEvento, setAlertaEvento] = useState("");
  const [showRelatorio, setShowRelatorio] = useState(false);
  const [show24hAlert, setShow24hAlert] = useState(false);
  const [selectedClosedComanda, setSelectedClosedComanda] = useState<any | null>(null);

  useEffect(() => {
    if (caixaAberto && horaAbertura) {
      const diffMs = new Date().getTime() - new Date(horaAbertura).getTime();
      const openMoreThan24h = diffMs >= 24 * 60 * 60 * 1000;
      if (openMoreThan24h && !sessionStorage.getItem("dismissed24hAlert")) {
        setShow24hAlert(true);
      }
    }
  }, [caixaAberto, horaAbertura, comandasAbertas]);
  const [showFechamentoCaixaModal, setShowFechamentoCaixaModal] =
    useState(false);
  const [valorEspecieModal, setValorEspecieModal] = useState("");

  useEffect(() => {
    if (caixaAberto && valorInicialCaixa && !valorEspecieModal) {
       setValorEspecieModal(valorInicialCaixa.toString());
    }
  }, [caixaAberto, valorInicialCaixa]);

  const [valorMaquininhaModal, setValorMaquininhaModal] = useState("");
  const [justificativaDivergencia, setJustificativaDivergencia] = useState("");
  const [historicoFechamentos, setHistoricoFechamentos] = useState<any[]>([]);
  const [editableValorInicialCaixa, setEditableValorInicialCaixa] = useState(0);
  const [editingTroco, setEditingTroco] = useState(false);

  useEffect(() => {
    if (caixaAberto && valorInicialCaixa !== undefined && editableValorInicialCaixa === 0) {
      setEditableValorInicialCaixa(Number(valorInicialCaixa));
    }
  }, [caixaAberto, valorInicialCaixa]);

  useEffect(() => {
    if (!caixaAberto) {
      const fetchHistorico = async () => {
        try {
          const q = query(collection(db, "caixas_fechados"));
          const snap = await getDocs(q);
          const data = snap.docs
            .map((doc) => ({ id: doc.id, ...doc.data() }))
            .sort(
              (a: any, b: any) =>
                new Date(b.dataFechamento).getTime() -
                new Date(a.dataFechamento).getTime(),
            );
          setHistoricoFechamentos(data);
        } catch (e) {
          console.error("Failed to load historico: ", e);
        }
      };
      fetchHistorico();
    }
  }, [caixaAberto]);

  const totaisCaixa = useMemo(() => {
    let totDinheiro = Number(editableValorInicialCaixa || 0);
    let totMaquininha = 0;
    comandasPagas.forEach((c) => {
      const isDivPg = c.formaPagamento === "Dividido";
      if (isDivPg && c.divisaoPagamento) {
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
    });
    return { totDinheiro, totMaquininha };
  }, [comandasPagas, editableValorInicialCaixa]);

  const diffDinheiro = Number(valorEspecieModal || 0) - totaisCaixa.totDinheiro;
  const diffMaq = Number(valorMaquininhaModal || 0) - totaisCaixa.totMaquininha;

  const hasDivergence =
    Math.abs(diffDinheiro) > 0.01 || Math.abs(diffMaq) > 0.01;

  const trocoEditado = editableValorInicialCaixa !== Number(valorInicialCaixa || 0);
  const needsJustification = hasDivergence || trocoEditado;

  useEffect(() => {
    if (hasDivergence && valorEspecieModal && !justificativaDivergencia) {
       setJustificativaDivergencia("");
    }
  }, [valorEspecieModal, valorMaquininhaModal, hasDivergence]);

  const comandasRealmenteAbertas = useMemo(() => {
    return comandasAbertas.filter(c => c.status === "aberta" || c.status === "reservado");
  }, [comandasAbertas]);

  const armariosRealmenteOcupados = useMemo(() => {
    return armariosOcupados.filter(a => a.status === "ocupado");
  }, [armariosOcupados]);

  const armariosReservadosNoShow = useMemo(() => {
    return armariosOcupados.filter(a => a.status === "reservado");
  }, [armariosOcupados]);

  const handleGerarRelatorio = async () => {
    let finalJustificativa = justificativaDivergencia;
    if (trocoEditado) {
       const trocoMsg = `Dinheiro Abertura alterado de R$ ${Number(valorInicialCaixa||0).toFixed(2)} para R$ ${editableValorInicialCaixa.toFixed(2)}.`;
       if (!finalJustificativa.includes(trocoMsg)) {
          finalJustificativa = trocoMsg + (finalJustificativa.trim() ? " | " + finalJustificativa.trim() : "");
       }
    }

    if (hasDivergence && !justificativaDivergencia.trim()) {
      alert(
        "Por favor, informe uma justificativa para a divergência de caixa.",
      );
      return;
    }

    try {
      const dataFechamentoIso = new Date().toISOString();
      const relatorioObj = {
        dataAbertura: horaAbertura?.toISOString(),
        dataFechamento: dataFechamentoIso,
        funcionarioAbertura: funcionarioCaixa,
        funcionarioFechamento: funcionarioCaixa,
        evento: eventoCaixa?.title || eventoCaixa?.titulo || "Sem Evento",
        valorInicialCaixa: editableValorInicialCaixa, // updated
        faturamentoTotal: totaisCaixa.totDinheiro + totaisCaixa.totMaquininha,
        faturamentoLiquido: totaisCaixa.totDinheiro + totaisCaixa.totMaquininha,
        totalDinheiroSistema: totaisCaixa.totDinheiro,
        totalMaquininhaSistema: totaisCaixa.totMaquininha,
        valorInformadoDinheiro: Number(valorEspecieModal),
        valorInformadoMaquininha: Number(valorMaquininhaModal),
        diffDinheiro,
        diffMaquininha: diffMaq,
        justificativaDivergencia: finalJustificativa,
        comandas: comandasPagas.length,
        hasDivergence,
      };

      await setDoc(doc(collection(db, "caixas_fechados")), relatorioObj);

      // Reagendar reservas não utilizadas (no-show)
      const reservados = armariosOcupados.filter((a: any) => a.status === "reservado");
      for (const arm of reservados) {
        if (arm.codigoSite) {
          try {
            let compraRef = doc(db, "compras", arm.codigoSite);
            let compraSnap = await getDoc(compraRef);
            
            let docToUpdate = null;
            if (compraSnap.exists()) {
              docToUpdate = compraRef;
            } else {
              const qCode = query(
                collection(db, "compras"),
                where("codigoIngresso", "==", arm.codigoSite)
              );
              const qSnap = await getDocs(qCode);
              if (!qSnap.empty) {
                docToUpdate = qSnap.docs[0].ref;
              }
            }
            
            if (docToUpdate) {
              const dataCompra = (await getDoc(docToUpdate)).data() as any;
              const currentReschedules = Number(dataCompra?.adiamentosCount || 0);
              
              if (currentReschedules < 7) {
                const tomorrow = new Date();
                tomorrow.setDate(tomorrow.getDate() + 1);
                const tomorrowISO = tomorrow.toISOString().split("T")[0];
                const tomorrowBR = tomorrowISO.split("-").reverse().join("/");
                
                await updateDoc(docToUpdate, {
                  dateStr: tomorrowBR,
                  eventDate: tomorrowBR,
                  date: tomorrowBR,
                  adiamentosCount: currentReschedules + 1
                  // MANTÉM O ARMÁRIO ALOCADO (ativo por 7 dias)
                });
                
                // MANTÉM O ARMÁRIO RESERVADO (atualizando a eventDate para não ser limpo no boot)
                await updateDoc(doc(db, "pdv_armarios", arm.id), {
                  eventDate: tomorrowBR
                });
                
                console.log(`Reserva ${arm.codigoSite} (Armário ${arm.id}) adiada para amanhã (${currentReschedules + 1}/7). Armário mantido reservado.`);
                continue; // NÃO LIBERA O ARMÁRIO!
              } else {
                await updateDoc(docToUpdate, {
                  expirado: true,
                  usado: true,
                  observacao: "Expirado após 7 adiamentos por no-show",
                  armarioAlocado: null
                });
                console.log(`Reserva ${arm.codigoSite} expirada após 7 adiamentos.`);
              }
            }
          } catch (errReschedule) {
            console.error("Erro ao reagendar compra:", arm.codigoSite, errReschedule);
          }
        }
        
        try {
          await updateDoc(doc(db, "pdv_armarios", arm.id), {
            status: "livre",
            clienteNome: "",
            clienteEmail: "",
            clienteWhatsapp: "",
            codigoSite: "",
            comandaAtualId: "",
            eventDate: null,
            reservadoEm: null
          });
        } catch (errArmario) {
          console.error("Erro ao liberar armário no fechamento:", arm.id, errArmario);
        }
      }

      // REGISTER IN DB THAT CAIXA IS CLOSED GLOBALLY
      await setDoc(
        doc(db, "admin_config", "pdv_caixa_atual"),
        {
          aberto: false,
          dataFechamento: dataFechamentoIso,
        },
        { merge: true },
      );

      alert("Relatório de caixa gerado com sucesso! O PDF será gerado agora.");
      setShowFechamentoCaixaModal(false);
      onFecharCaixa?.();

      // Gera o PDF logo após fechar
      generateFechamentoPDF(relatorioObj, true);

      setActiveTab("dashboard");
    } catch (e: any) {
      alert("Erro ao salvar relatório: " + e.message);
    }
  };

  useEffect(() => {
    if (!caixaAberto || !horaAbertura) return;
    const t = setInterval(() => {
      const now = new Date();
      const diffMs = now.getTime() - horaAbertura.getTime();
      const h = Math.floor(diffMs / 3600000);
      const m = Math.floor((diffMs % 3600000) / 60000);
      setTempoDecorrido(`${h}h ${m}m`);

      if (eventoCaixa?.closingTime) {
        const [clH, clM] = eventoCaixa.closingTime.split(":").map(Number);
        const closeDate = new Date(now);
        closeDate.setHours(clH, clM, 0, 0);
        if (clH < 12 && now.getHours() >= 12) {
          closeDate.setDate(closeDate.getDate() + 1);
        }
        const remMs = closeDate.getTime() - now.getTime();
        if (remMs < 0) {
          setTempoFaltante("Passou do horário do evento");
          setAlertaEvento("passou");
        } else {
          const rh = Math.floor(remMs / 3600000);
          if (rh === 0) setAlertaEvento("1hora");
          else setAlertaEvento("");
          const rm = Math.floor((remMs % 3600000) / 60000);
          setTempoFaltante(`Faltam ${rh}h ${rm}m`);
        }
      }
    }, 60000);
    return () => clearInterval(t);
  }, [caixaAberto, horaAbertura, eventoCaixa]);


  const loadComandasShift = async () => {
    setLoading(true);
    const q1 = query(
      collection(db, "comandas"),
      where("status", "==", "aberta"),
    );
    const q2 = query(
      collection(db, "comandas"),
      where("status", "==", "reservado"),
    );
    // Query by horaSaida range (single-field query) to avoid compound index requirement in Firestore
    const q3 = horaAbertura
      ? query(
          collection(db, "comandas"),
          where("horaSaida", ">=", horaAbertura.toISOString())
        )
      : query(collection(db, "comandas"), where("status", "==", "paga"));

    const qArmarios = query(
      collection(db, "pdv_armarios"),
      where("status", "in", ["ocupado", "reservado"]),
    );

    Promise.all([
      getDocs(q1),
      getDocs(q2),
      getDocs(q3),
      getDocs(qArmarios),
    ]).then(([s1, s2, s3, sArmarios]) => {
      const abertas = [...s1.docs, ...s2.docs].map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setComandasAbertas(abertas);

      const pagas = s3.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((c: any) => {
          if (c.status !== "paga") return false;
          if (horaAbertura) {
            const hSaida = new Date(c.horaSaida);
            const hAberturaDate = new Date(horaAbertura);
            return hSaida >= hAberturaDate;
          }
          return true;
        });
      setComandasPagas(pagas);

      const occupied = sArmarios.docs.map((d) => ({ id: d.id, ...d.data() }));
      setArmariosOcupados(occupied);

      setLoading(false);
    }).catch(err => {
      console.error("Erro ao carregar as comandas do turno:", err);
      setLoading(false);
    });
  };

  const [desconto, setDesconto] = useState<number>(0);
  const [formaPgto, setFormaPgto] = useState<string>("");
  const [finished, setFinished] = useState(false);
  const [pagamentosAceitos, setPagamentosAceitos] = useState<string[]>([
    "Dinheiro",
    "Pix",
    "Débito",
    "Crédito",
  ]);

  const [checkoutStep, setCheckoutStep] = useState<
    "initial" | "payment_method" | "discount" | "ready"
  >("initial");
  const [askDiscount, setAskDiscount] = useState<boolean | null>(false);
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});

  const [clientPoints, setClientPoints] = useState<number>(0);
  const [pointsLoading, setPointsLoading] = useState<boolean>(false);

  useEffect(() => {
    if (comanda) {
      const fetchPoints = async () => {
        setPointsLoading(true);
        try {
          const { calculateAndSyncPoints } = await import("../../../utils/crm");
          const pts = await calculateAndSyncPoints(
            comanda.clienteEmail || "",
            comanda.clienteWhatsapp || "",
            comanda.clienteNome || "",
          );
          setClientPoints(pts);
        } catch (e) {
          console.error("Erro ao buscar pontos do cliente:", e);
        } finally {
          setPointsLoading(false);
        }
      };
      fetchPoints();
    } else {
      setClientPoints(0);
    }
  }, [
    comanda?.id,
    comanda?.clienteNome,
    comanda?.clienteWhatsapp,
    comanda?.clienteEmail,
  ]);

  useEffect(() => {
    if (activeComandaId) {
      localStorage.setItem(
        "checkoutStateMirror",
        JSON.stringify({
          desconto,
          metodoPagamento: formaPgto,
          pago: finished,
          checkedItems,
          checkoutStep,
        }),
      );
    } else {
      localStorage.removeItem("checkoutStateMirror");
    }
  }, [
    desconto,
    formaPgto,
    finished,
    activeComandaId,
    checkedItems,
    checkoutStep,
  ]);

  useEffect(() => {
    const loadConfig = async () => {
      const docRef = await getDoc(doc(db, "system_settings", "pdv"));
      if (docRef.exists() && docRef.data().pagamentos) {
        const pgs = docRef.data().pagamentos;
        setPagamentosAceitos(
          pgs.map((p: any) => (typeof p === "string" ? p : p?.categoria || "")),
        );
      }
    };
    loadConfig();

    if (activeComandaId) {
      loadComanda(activeComandaId);
      setCheckoutStep("initial");
      setFormaPgto("");
      setAskDiscount(false);
      setDesconto(0);
      setCheckedItems({});
    } else {
      loadComandasShift();
    }
  }, [activeComandaId]);

  const loadComanda = async (id: string) => {
    setLoading(true);
    const docRef = await getDoc(doc(db, "comandas", id));
    if (docRef.exists()) {
      const data: any = { id: docRef.id, ...docRef.data() };
      setComanda(data);
      if (data.clienteWhatsapp) {
        setWhatsappMsg(data.clienteWhatsapp);
      }

      const initialChecks: Record<number, boolean> = {};
      (data.itens || []).forEach(
        (_: any, i: number) => (initialChecks[i] = false),
      );
      setCheckedItems(initialChecks);
    }
    setLoading(false);
  };

  const [whatsappMsg, setWhatsappMsg] = useState("");

  const sendWhatsapp = () => {
    if (!whatsappMsg) {
      alert("Por favor, informe ou verifique o número do WhatsApp.");
      return;
    }
    const cleanNumber = whatsappMsg.replace(/\D/g, "");
    const url = `https://wa.me/${cleanNumber}?text=Olá!%20Obrigado%20por%20sua%20visita.%20Aqui%20está%20o%20comprovante%20da%20sua%20comanda%20finalizada.`;
    window.open(url, "_blank");
  };

  const toggleCheck = (idx: number) => {
    setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleRemoveItem = async (idx: number) => {
    if (!comanda) return;
    const novas = [...comanda.itens];
    novas.splice(idx, 1);
    const updated = { ...comanda, itens: novas };
    setComanda(updated);

    const newChecks = { ...checkedItems };
    delete newChecks[idx];
    for (let i = idx; i < novas.length; i++) {
      newChecks[i] = checkedItems[i + 1] || false;
    }
    delete newChecks[novas.length];
    setCheckedItems(newChecks);

    await updateDoc(doc(db, "comandas", comanda.id), { itens: novas });
  };

  const handleFinalizar = async () => {
    if (!comanda) return;
    if (!formaPgto) {
      alert("Selecione a forma de pagamento.");
      return;
    }

    setLoading(true);
    try {
      const vEntrada =
        Number(
          comanda?.ingresso?.tipo === "site"
            ? 0
            : comanda?.ingresso?.valor || 0,
        ) || 0;
      const cSubtotal =
        Number(
          comanda?.itens?.reduce((acc: number, item: any, idx: number) => {
            if (!checkedItems[idx]) return acc;
            return acc + Number(item.preco || 0) * Number(item.qtd || 1);
          }, 0),
        ) || 0;

      const descSafe = Number(desconto) || 0;
      const creditoVoucher = Number(comanda?.creditoVoucher || 0);
      const finalLiquido = Math.max(
        0,
        cSubtotal + vEntrada - descSafe - creditoVoucher,
      );

      const batch = writeBatch(db);

      const comandaRef = doc(db, "comandas", comanda.id);
      batch.set(
        comandaRef,
        {
          status: "paga",
          formaPagamento: formaPgto,
          desconto: descSafe,
          totalPago: finalLiquido,
          horaSaida: new Date().toISOString(),
          clienteWhatsapp: whatsappMsg || comanda.clienteWhatsapp, // ensure comanda itself is synced too
        },
        { merge: true },
      );

      // Rule: Se whatsappMsg foi alterado e atualizar o consumo
      if (comanda.clienteId && comanda.clienteId.length > 5) {
        try {
          const { increment } = await import("firebase/firestore");
          const updates: any = {};
          if (cSubtotal > 0) updates.valorTotalConsumo = increment(cSubtotal);
          if (whatsappMsg && whatsappMsg !== comanda.clienteWhatsapp)
            updates.whatsapp = whatsappMsg;
          if (Object.keys(updates).length > 0) {
            const crmRef = doc(db, "crm_contatos", comanda.clienteId);
            // Verify if document exists before updating to prevent batch commit crashes
            const crmSnap = await getDoc(crmRef);
            if (crmSnap.exists()) {
              batch.update(crmRef, updates);
              console.log("Cadastro do cliente atualizado no lote:", updates);
            } else {
              console.warn(`Cliente ${comanda.clienteId} nao encontrado no CRM. Pulando atualizacao.`);
            }
          }
        } catch (eOnCRM) {
          console.error(
            "Erro ao tentar preparar atualizacao do cliente no CRM:",
            eOnCRM,
          );
        }
      }

      if (comanda.armarioId || comanda.armarioNumero) {
        const targetArmarioStr = String(
          comanda.armarioId || comanda.armarioNumero,
        ).padStart(3, "0");
        const armRef = doc(db, "pdv_armarios", targetArmarioStr);
        batch.set(
          armRef,
          {
            status: "livre",
            clienteNome: "",
            comandaAtualId: "",
          },
          { merge: true },
        );
      }

      await batch.commit();

      setFinished(true);
    } catch (err: any) {
      console.error(err);
      alert(
        "Erro ao finalizar comanda: " + (err.message || "Verifique a conexão."),
      );
    } finally {
      setLoading(false);
    }
  };

  if (!activeComandaId) {
    return (
      <div className="flex flex-col gap-6 w-full h-full pb-20 overflow-y-auto">
        {/* Cabeçalho do Caixa Aberto */}
        <div className="bg-black border border-white/10 rounded p-6 shadow-md">
          <div className="flex flex-wrap justify-between items-center mb-4 pb-4 border-b border-white/10 gap-4">
            <div>
              <h2 className="font-oswald md:font-alfa font-bold text-3xl text-white uppercase tracking-wider mb-2">
                Fechamento de Caixa
              </h2>
              <p className="font-barlow text-gray-400 text-sm">
                Gerencie o acerto das comandas e o fechamento do turno.
              </p>
            </div>
            {caixaAberto ? (
              <div className="text-right">
                <span
                  className={`text-sm font-oswald uppercase tracking-widest ${alertaEvento === "passou" ? "text-red-500" : alertaEvento === "1hora" ? "text-orange-500" : "text-green-500"}`}
                >
                  {tempoFaltante}
                </span>
              </div>
            ) : (
              <span className="bg-red-500/20 text-red-500 border border-red-500/50 px-4 py-2 rounded font-oswald text-sm uppercase tracking-widest">
                Caixa Fechado
              </span>
            )}
          </div>

          {caixaAberto && (
            <div className="flex flex-wrap gap-6 font-barlow text-sm text-gray-300">
              <div className="flex flex-col">
                <span className="font-oswald text-xs uppercase tracking-widest text-gray-500">
                  Data de Abertura
                </span>
                <strong className="text-white text-lg">
                  {horaAbertura?.toLocaleString("pt-BR")}
                </strong>
              </div>
              <div className="flex flex-col">
                <span className="font-oswald text-xs uppercase tracking-widest text-gray-500">
                  Responsável
                </span>
                <strong className="text-white text-lg uppercase">
                  {funcionarioCaixa}
                </strong>
              </div>
              <div className="flex flex-col">
                <span className="font-oswald text-xs uppercase tracking-widest text-gray-500">
                  Tempo Aberto
                </span>
                <strong className="text-white text-lg">{tempoDecorrido}</strong>
              </div>
            </div>
          )}
        </div>

        {caixaAberto ? (
          <>
            <div className="flex justify-between items-center flex-wrap gap-4 mt-2">
              <h3 className="font-oswald text-xl uppercase tracking-widest text-white">
                Comandas do Turno
              </h3>
              <div className="relative">
                <MagnifyingGlass
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  size={20}
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar Cliente ou Armário..."
                  className="bg-black border border-white/10 p-3 pl-12 text-white outline-none w-80 rounded focus:border-[#ff4d00]"
                />
              </div>
            </div>

            {/* Comandas Abertas */}
            <div className="mt-6">
              <h4 className="font-oswald text-xs uppercase tracking-widest text-[#ff4d00] mb-4 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse"></span>
                Comandas Abertas ({comandasAbertas.filter(c => c.clienteNome?.toLowerCase().includes(searchTerm.toLowerCase()) || String(c.armarioNumero).includes(searchTerm)).length})
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
                {comandasAbertas
                  .filter(
                    (c) =>
                      c.clienteNome
                        ?.toLowerCase()
                        .includes(searchTerm.toLowerCase()) ||
                      String(c.armarioNumero).includes(searchTerm),
                  )
                  .map((c) => {
                    const cSubtotal =
                      Number(
                        c.itens?.reduce(
                          (acc: number, item: any) =>
                            acc +
                            Number(item.preco || 0) * Number(item.qtd || 1),
                          0,
                        ),
                      ) || 0;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setActiveComandaId(c.id)}
                        className="bg-black border border-white/10 p-4 rounded-lg flex flex-col items-center justify-center gap-2 hover:border-[#ff4d00] hover:bg-[#ff4d00]/5 transition-all text-center aspect-square shadow-md group relative overflow-hidden"
                      >
                        <Receipt size={24} className="text-[#ff4d00] opacity-80 group-hover:scale-110 transition-transform" />
                        <h3 className="font-alfa font-bold text-3xl text-white leading-none">
                          {c.armarioNumero}
                        </h3>
                        <p className="font-barlow text-xs text-gray-300 font-bold uppercase truncate w-full px-1">
                          {c.clienteNome || "S/N"}
                        </p>
                        <span className="font-oswald text-[10px] text-gray-500 uppercase tracking-wider mt-auto">
                          Consumo: R$ {cSubtotal.toFixed(2).replace(".", ",")}
                        </span>
                      </button>
                    );
                  })}
                {comandasAbertas.filter(c => c.clienteNome?.toLowerCase().includes(searchTerm.toLowerCase()) || String(c.armarioNumero).includes(searchTerm)).length === 0 && (
                  <p className="text-gray-500 font-barlow text-sm col-span-full py-4">
                    Nenhuma comanda aberta localizada.
                  </p>
                )}
              </div>
            </div>

            {/* Comandas Fechadas / Pagas */}
            <div className="mt-10">
              <h4 className="font-oswald text-xs uppercase tracking-widest text-green-500 mb-4 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>
                Comandas Fechadas / Pagas ({comandasPagas.filter(c => c.clienteNome?.toLowerCase().includes(searchTerm.toLowerCase()) || String(c.armarioNumero).includes(searchTerm)).length})
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4 opacity-75">
                {comandasPagas
                  .filter(
                    (c) =>
                      c.clienteNome
                        ?.toLowerCase()
                        .includes(searchTerm.toLowerCase()) ||
                      String(c.armarioNumero).includes(searchTerm),
                  )
                  .map((c) => {
                    const cSubtotal =
                      Number(
                        c.itens?.reduce(
                          (acc: number, item: any) =>
                            acc +
                            Number(item.preco || 0) * Number(item.qtd || 1),
                          0,
                        ),
                      ) || 0;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setSelectedClosedComanda(c)}
                        className="bg-neutral-900/45 border border-green-500/20 p-4 rounded-lg flex flex-col items-center justify-center gap-2 text-center aspect-square shadow-sm relative overflow-hidden hover:border-green-500 hover:bg-green-500/5 transition-all group cursor-pointer"
                      >
                        <i className="ph ph-check-circle text-green-500 text-2xl group-hover:scale-110 transition-transform" />
                        <h3 className="font-alfa font-bold text-3xl text-gray-500 line-through leading-none">
                          {c.armarioNumero}
                        </h3>
                        <p className="font-barlow text-xs text-gray-400 font-bold uppercase truncate w-full px-1">
                          {c.clienteNome || "S/N"}
                        </p>
                        <span className="font-oswald text-[10px] text-green-600 uppercase tracking-wider mt-auto">
                          Pago: R$ {cSubtotal.toFixed(2).replace(".", ",")}
                        </span>
                      </button>
                    );
                  })}
                {comandasPagas.filter(c => c.clienteNome?.toLowerCase().includes(searchTerm.toLowerCase()) || String(c.armarioNumero).includes(searchTerm)).length === 0 && (
                  <p className="text-gray-500 font-barlow text-sm col-span-full py-4">
                    Nenhuma comanda fechada localizada.
                  </p>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="mt-6 flex flex-col gap-4">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-white">
              Histórico de Fechamentos
            </h3>
            <div className="bg-[#111] border border-white/10 rounded overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-gray-500 font-oswald text-xs uppercase tracking-widest bg-black">
                    <th className="py-3 px-4">Data Fechamento</th>
                    <th className="py-3 px-4">Abertura</th>
                    <th className="py-3 px-4">Evento</th>
                    <th className="py-3 px-4">Faturamento</th>
                    <th className="py-3 px-4">Responsável</th>
                    <th className="py-3 px-4">Ação</th>
                  </tr>
                </thead>
                <tbody className="font-barlow text-sm text-gray-300">
                  {historicoFechamentos.length > 0 ? (
                    historicoFechamentos.map((f) => (
                      <tr
                        key={f.id}
                        className="border-b border-white/5 hover:bg-white/5 transition-colors"
                      >
                        <td className="py-3 px-4">
                          {new Date(f.dataFechamento).toLocaleDateString(
                            "pt-BR",
                          )}{" "}
                          {new Date(f.dataFechamento).toLocaleTimeString(
                            "pt-BR",
                            { hour: "2-digit", minute: "2-digit" },
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {new Date(f.dataAbertura).toLocaleDateString("pt-BR")}{" "}
                          {new Date(f.dataAbertura).toLocaleTimeString(
                            "pt-BR",
                            { hour: "2-digit", minute: "2-digit" },
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {f.evento || "Sem Evento"}
                        </td>
                        <td className="py-3 px-4 text-green-500 font-bold">
                          R${" "}
                          {Number(f.faturamentoTotal || 0)
                            .toFixed(2)
                            .replace(".", ",")}
                        </td>
                        <td className="py-3 px-4">
                          {f.funcionarioFechamento || f.funcionarioAbertura}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => generateFechamentoPDF(f)}
                            className="text-[#ff4d00] hover:text-white underline font-oswald tracking-widest text-xs uppercase"
                          >
                            Baixar PDF
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-gray-500"
                      >
                        Nenhum fechamento registrado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {caixaAberto && !loading && (
          <div className="mt-8 pt-8 border-t border-white/10 flex flex-col items-end">
            {comandasRealmenteAbertas.length === 0 && armariosRealmenteOcupados.length === 0 ? (
              <div className="flex flex-col items-end">
                {armariosReservadosNoShow.length > 0 && (
                  <div className="w-full max-w-xl mb-4 bg-orange-500/10 border border-orange-500/30 text-orange-400 p-4 rounded text-left font-barlow text-sm">
                    <p className="font-bold uppercase tracking-wider mb-1">📢 Reservas não utilizadas hoje (No-Show): {armariosReservadosNoShow.length}</p>
                    <p className="text-gray-300">
                      Estas reservas online não compareceram no evento. Ao fechar o caixa, elas serão <strong>automaticamente reagendadas</strong> para o próximo dia/evento e os armários correspondentes serão liberados.
                    </p>
                  </div>
                )}
                <button
                  onClick={() => setShowFechamentoCaixaModal(true)}
                  className="bg-red-600 hover:bg-red-500 text-white px-8 py-4 font-alfa uppercase tracking-widest rounded shadow-[0_0_20px_rgba(220,38,38,0.4)] text-2xl transition-all"
                >
                  Fechar o Caixa
                </button>
              </div>
            ) : (
              <div className="text-right flex flex-col items-end">
                <button
                  disabled
                  className="bg-gray-800 text-gray-500 px-8 py-4 font-alfa uppercase tracking-widest rounded shadow-md text-2xl cursor-not-allowed opacity-50"
                >
                  Fechar o Caixa
                </button>
                <p className="font-barlow text-red-500 text-sm mt-3 font-bold">
                  Existem comandas ou armários em aberto. Finalize todas as
                  comandas antes de fechar o caixa.
                </p>
                <div className="flex gap-4 mt-2">
                  <button
                    onClick={() => setActiveTab("entrada")}
                    className="font-oswald uppercase text-[#ff4d00] underline hover:text-white transition-colors text-xs"
                  >
                    Ir para Armários
                  </button>
                  <button
                    onClick={() => setActiveTab("consumo")}
                    className="font-oswald uppercase text-[#ff4d00] underline hover:text-white transition-colors text-xs"
                  >
                    Ir para Comandas
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {showFechamentoCaixaModal && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100000] p-4 font-barlow backdrop-blur-sm">
            <div className="bg-[#111] border border-white/10 p-8 rounded-xl max-w-2xl w-full shadow-2xl">
              <h3 className="font-alfa text-2xl text-[#ff4d00] uppercase tracking-wider mb-2">
                Conferência de Caixa
              </h3>
              <p className="text-gray-400 mb-6 text-sm">
                Informe os valores contados fisicamente (dinheiro na gaveta e
                comprovantes da maquininha) para batermos com o sistema.
              </p>

              <div className="space-y-4 mb-8">
                {/* Gaveta */}
                <div>
                   <h4 className="font-oswald text-[#ff4d00] uppercase tracking-widest text-sm mb-3">Dinheiro em Espécie (Gaveta)</h4>
                   <div className="grid grid-cols-2 gap-4">
                      {/* Left Column: System */}
                      <div className="flex flex-col gap-2 p-4 bg-black border border-white/10 rounded">
                        <label className="block text-gray-500 text-[10px] uppercase tracking-widest font-oswald flex justify-between items-center">
                          <span>Dinheiro Abertura</span>
                          <button onClick={() => setEditingTroco(true)} className="text-gray-400 hover:text-white transition-colors" title="Editar Dinheiro Abertura"><Pencil size={14}/></button>
                        </label>
                        {editingTroco ? (
                            <div className="relative">
                               <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">R$</span>
                               <input 
                                  type="number"
                                  value={editableValorInicialCaixa || ""}
                                  onChange={e => setEditableValorInicialCaixa(Number(e.target.value))}
                                  onBlur={() => setEditingTroco(false)}
                                  autoFocus
                                  className="w-full bg-[#111] border border-[#ff4d00] rounded p-2 pl-8 text-white font-bold outline-none"
                               />
                            </div>
                        ) : (
                            <div className="font-barlow text-white font-bold text-lg">
                              R$ {Number(editableValorInicialCaixa).toFixed(2).replace(".", ",")}
                            </div>
                        )}
                      </div>

                      {/* Right Column: Physical */}
                      <div className="flex flex-col justify-end p-4 bg-white/5 border border-white/10 rounded">
                        <label className="block text-white text-[10px] uppercase tracking-widest font-oswald mb-2">
                          Dinheiro Fechamento
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">
                            R$
                          </span>
                          <input
                            type="number"
                            value={valorEspecieModal}
                            onChange={(e) => setValorEspecieModal(e.target.value)}
                            placeholder="0,00"
                            className="w-full bg-black border border-white/20 rounded p-3 pl-10 text-white outline-none focus:border-[#ff4d00] text-lg font-bold font-barlow"
                          />
                        </div>
                        {valorEspecieModal && (
                          <div
                            className={
                              "text-[10px] mt-2 font-oswald tracking-widest uppercase " +
                              (Math.abs(diffDinheiro) < 0.01
                                ? "text-green-500"
                                : diffDinheiro > 0
                                  ? "text-blue-400"
                                  : "text-red-500")
                            }
                          >
                            Diferença: R$ {diffDinheiro.toFixed(2).replace(".", ",")}
                          </div>
                        )}
                      </div>
                   </div>
                </div>

                {/* Maquininhas */}
                <div>
                   <h4 className="font-oswald text-[#ff4d00] uppercase tracking-widest text-sm mb-3">Faturamento Maquininhas (Cartão/Pix)</h4>
                   <div className="grid grid-cols-2 gap-4">
                      {/* Left Column: System */}
                      <div className="flex flex-col gap-2 p-4 bg-black border border-white/10 rounded">
                        <label className="block text-gray-500 text-[10px] uppercase tracking-widest font-oswald flex items-center gap-1">
                          Valor no Sistema
                        </label>
                        <div className="font-barlow text-white font-bold text-xl">
                          R$ {totaisCaixa.totMaquininha.toFixed(2).replace(".", ",")}
                        </div>
                      </div>

                      {/* Right Column: Physical */}
                      <div className="flex flex-col justify-end p-4 bg-white/5 border border-white/10 rounded">
                        <label className="block text-white text-[10px] uppercase tracking-widest font-oswald mb-2">
                          Valor Registrado nas Maquininhas
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">
                            R$
                          </span>
                          <input
                            type="number"
                            value={valorMaquininhaModal}
                            onChange={(e) => setValorMaquininhaModal(e.target.value)}
                            placeholder="0,00"
                            className="w-full bg-black border border-white/20 rounded p-3 pl-10 text-white outline-none focus:border-[#ff4d00] text-lg font-bold font-barlow"
                          />
                        </div>
                        {valorMaquininhaModal && (
                          <div
                            className={
                              "text-[10px] mt-2 font-oswald tracking-widest uppercase " +
                              (Math.abs(diffMaq) < 0.01
                                ? "text-green-500"
                                : diffMaq > 0
                                  ? "text-blue-400"
                                  : "text-red-500")
                            }
                          >
                            Diferença: R$ {diffMaq.toFixed(2).replace(".", ",")}
                          </div>
                        )}
                      </div>
                   </div>
                </div>
              </div>

              <div className="mb-8">
                {!needsJustification ? (
                  <div className="bg-green-500/10 border border-green-500/30 p-4 rounded text-center">
                    <p className="font-oswald text-green-500 tracking-widest uppercase text-sm">
                      Caixa conciliado sem divergência.
                    </p>
                  </div>
                ) : (
                  <div className="bg-red-500/10 border border-red-500/30 p-4 rounded">
                    <p className="font-oswald font-bold text-red-500 tracking-widest uppercase text-sm mb-3">
                      Atenção: Existe divergência ou alteração no dinheiro de abertura.
                    </p>
                    
                    {trocoEditado && (
                       <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded text-sm text-red-200 font-barlow">
                         Dinheiro Abertura alterado de R$ {Number(valorInicialCaixa||0).toFixed(2).replace('.',',')} para R$ {editableValorInicialCaixa.toFixed(2).replace('.',',')}.
                       </div>
                    )}

                    {hasDivergence && (
                       <>
                          <label className="block text-gray-400 text-xs uppercase tracking-widest font-oswald mb-1">
                            Justificativa (Obrigatória)
                          </label>
                          <textarea
                            value={justificativaDivergencia}
                            onChange={(e) =>
                              setJustificativaDivergencia(e.target.value)
                            }
                            className="w-full bg-black border border-white/10 rounded p-3 text-white outline-none focus:border-[#ff4d00] min-h-[80px]"
                            placeholder="Explique o motivo da diferença..."
                          />
                       </>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setShowFechamentoCaixaModal(false)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-white px-4 py-3 rounded uppercase font-oswald tracking-widest text-sm transition-colors border border-white/10"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleGerarRelatorio}
                  disabled={!valorEspecieModal || !valorMaquininhaModal}
                  className="flex-1 bg-[#ff4d00] hover:bg-white text-black font-oswald uppercase tracking-widest text-sm px-4 py-3 rounded transition-colors disabled:opacity-50 font-bold"
                >
                  Conferir e Gerar Relatório
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const ms = comanda?.horaEntrada
    ? new Date().getTime() - new Date(comanda.horaEntrada).getTime()
    : 0;
  const hrs = Math.floor(ms / 3600000);
  const mins = Math.floor((ms % 3600000) / 60000);
  const elapsed = `${hrs > 0 ? hrs + "h " : ""}${mins}m`;

  const valorEntrada =
    comanda?.ingresso?.tipo === "site" ? 0 : comanda?.ingresso?.valor || 0;

  const comandaAtualSubtotal =
    comanda?.itens?.reduce((acc: number, item: any, idx: number) => {
      if (!checkedItems[idx]) return acc;
      return acc + item.preco * item.qtd;
    }, 0) || 0;
  const totalBruto = comandaAtualSubtotal + valorEntrada;
  const creditoVoucher = comanda?.creditoVoucher
    ? Number(comanda.creditoVoucher)
    : 0;
  const totalLiquido = Math.max(0, totalBruto - desconto - creditoVoucher);

  return (
    <div className="relative flex h-full w-full gap-6 pb-20 justify-center">
      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-6 h-fit bg-black border border-white/10 rounded overflow-hidden">
        <div className="bg-[#0a0a0a] p-6 border-r border-white/10 flex flex-col h-[70vh]">
          <div className="flex justify-between items-start mb-4 pb-4 border-b border-white/10">
            <h2 className="font-oswald md:font-alfa font-bold text-2xl text-white uppercase tracking-wider">
              Fechamento
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const current = localStorage.getItem("activeEspelhoId");
                  if (current === comanda.id) {
                    localStorage.removeItem("activeEspelhoId");
                    window.dispatchEvent(
                      new StorageEvent("storage", {
                        key: "activeEspelhoId",
                        newValue: null,
                      }),
                    );
                  } else {
                    localStorage.setItem("activeEspelhoId", comanda.id);
                    window.dispatchEvent(
                      new StorageEvent("storage", {
                        key: "activeEspelhoId",
                        newValue: comanda.id,
                      }),
                    );
                  }
                }}
                className={`flex items-center gap-2 px-4 py-2 font-oswald uppercase text-xs tracking-widest rounded transition-colors border ${localStorage.getItem("activeEspelhoId") === comanda?.id ? "bg-green-500/20 text-green-500 border-green-500/50" : "bg-transparent text-gray-400 border-white/20 hover:text-white"}`}
              >
                <MonitorPlay size={16} /> Espelhar
              </button>
              <button
                onClick={() => setActiveComandaId(null)}
                className="bg-[#ff4d00] hover:bg-white text-black px-4 py-2 font-oswald uppercase text-xs tracking-widest rounded transition-colors shadow-[0_0_15px_rgba(255,77,0,0.3)]"
              >
                Voltar para o caixa
              </button>
            </div>
          </div>

          <div className="flex flex-wrap justify-between items-center bg-white/5 p-3 rounded border border-white/10 mb-6 gap-2 text-xs font-barlow text-gray-400">
            <div className="flex flex-col">
              <span className="uppercase text-gray-500">Cliente</span>
              <span
                className="text-white text-sm truncate max-w-[120px]"
                title={comanda?.clienteNome}
              >
                {comanda?.clienteNome}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="uppercase text-gray-500">Pontos</span>
              <span className="text-pink-500 text-sm font-bold font-mono">
                {pointsLoading ? "..." : `${clientPoints} pts`}
              </span>
            </div>
            <div className="flex flex-col text-right">
              <span className="uppercase text-gray-500">Armário</span>
              <span className="text-[#ff4d00] text-sm relative">
                {comanda?.armarioNumero}
              </span>
            </div>
            <div className="flex flex-col text-right hidden sm:flex">
              <span className="uppercase text-gray-500">Entrada</span>
              <span className="text-white text-sm">
                {new Date(
                  comanda?.horaEntrada || Date.now(),
                ).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <div className="flex flex-col text-right">
              <span className="uppercase text-gray-500">Permanência</span>
              <span className="text-white text-sm">{elapsed}</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto mb-6 pr-2">
            <div className="flex justify-between items-center mb-2 pb-2 border-b border-white/10">
              <span className="font-oswald uppercase tracking-widest text-xs text-gray-500">
                Itens Consumidos
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const all: any = {};
                    comanda?.itens?.forEach(
                      (_: any, i: number) => (all[i] = true),
                    );
                    setCheckedItems(all);
                  }}
                  className="text-xs font-barlow text-green-500 hover:underline"
                >
                  Marcar Todos
                </button>
              </div>
            </div>
            <table className="w-full text-left font-barlow text-sm text-gray-300">
              <thead className="text-gray-500 font-oswald uppercase tracking-widest border-b border-white/10 hidden">
                <tr>
                  <th className="pb-2 w-8"></th>
                  <th className="pb-2">Qtd</th>
                  <th className="pb-2">Item</th>
                  <th className="pb-2 text-right">R$ Un</th>
                  <th className="pb-2 text-right">R$ Tot</th>
                  <th className="pb-2 w-8"></th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-white/5 bg-white/5">
                  <td className="py-3 px-2 text-center text-green-500">
                    <CheckSquare
                      size={16}
                      weight="fill"
                      className="opacity-50"
                    />
                  </td>
                  <td className="py-3 px-2 rounded-l">1</td>
                  <td className="py-3 text-[#ff4d00] uppercase font-bold text-xs sm:text-sm">
                    Ingresso {comanda?.ingresso?.tipo}{" "}
                    {comanda?.ingresso?.subTipo
                      ? `- ${comanda?.ingresso?.subTipo}`
                      : ""}
                    {comanda?.ingresso?.tipo === "site" && (
                      <span className="block text-[10px] sm:text-xs font-barlow text-green-500 font-normal mt-1">
                        (Pago antecipadamente)
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-right hidden sm:table-cell">
                    {(comanda?.ingresso?.valor || 0)
                      .toFixed(2)
                      .replace(".", ",")}
                  </td>
                  <td className="py-3 text-right pr-2 rounded-r">
                    {valorEntrada.toFixed(2).replace(".", ",")}
                  </td>
                  <td className="py-3 text-center"></td>
                </tr>
                {comanda?.itens?.map((item: any, idx: number) => (
                  <tr
                    key={idx}
                    className={`border-b border-white/5 transition-colors ${checkedItems[idx] ? "bg-white/5" : ""}`}
                  >
                    <td
                      className="py-3 px-2 cursor-pointer w-8"
                      onClick={() => toggleCheck(idx)}
                    >
                      {checkedItems[idx] ? (
                        <CheckSquare
                          size={16}
                          weight="fill"
                          className="text-[#ff4d00]"
                        />
                      ) : (
                        <Square
                          size={16}
                          className="text-gray-500 hover:text-white"
                        />
                      )}
                    </td>
                    <td
                      className={`py-3 ${!checkedItems[idx] && "text-gray-600 line-through"}`}
                    >
                      {item.qtd}
                    </td>
                    <td
                      className={`py-3 text-xs sm:text-sm ${!checkedItems[idx] && "text-gray-600 line-through"}`}
                    >
                      {item.nome}
                    </td>
                    <td
                      className={`py-3 text-right hidden sm:table-cell ${!checkedItems[idx] && "text-gray-600 line-through"}`}
                    >
                      {item.preco.toFixed(2).replace(".", ",")}
                    </td>
                    <td
                      className={`py-3 text-right ${!checkedItems[idx] && "text-gray-600 line-through"}`}
                    >
                      {(item.preco * item.qtd).toFixed(2).replace(".", ",")}
                    </td>
                    <td className="py-3 w-8 text-center">
                      <button
                        onClick={() => handleRemoveItem(idx)}
                        className="text-red-500 hover:text-red-400 p-1 rounded-full hover:bg-white/10 transition-colors"
                      >
                        <Trash size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-auto space-y-2 border-t border-white/10 pt-4 font-barlow">
            <div className="flex justify-between text-gray-400">
              <span>Subtotal Bruto Conferido:</span>
              <span>R$ {totalBruto.toFixed(2).replace(".", ",")}</span>
            </div>
            {desconto > 0 && (
              <div className="flex justify-between font-barlow items-center text-[#ff4d00]">
                <span>Desconto Aplicado (R$):</span>
                <span>- R$ {desconto.toFixed(2).replace(".", ",")}</span>
              </div>
            )}
            {creditoVoucher > 0 && (
              <div className="flex justify-between font-barlow items-center text-pink-500">
                <span>
                  Crédito de Voucher (
                  {comanda?.codigoVoucherAplicado || "Voucher"}):
                </span>
                <span>- R$ {creditoVoucher.toFixed(2).replace(".", ",")}</span>
              </div>
            )}
            <div className="flex justify-between font-oswald md:font-alfa font-bold text-3xl text-white mt-4 border-t border-white/10 pt-4">
              <span>Total:</span>
              <span className="text-green-500">
                R$ {totalLiquido.toFixed(2).replace(".", ",")}
              </span>
            </div>
          </div>
        </div>

        <div className="p-6 flex flex-col h-[70vh] bg-[#111]">
          {checkoutStep === "initial" && (
            <div className="flex-1 flex flex-col items-center justify-center">
              <h3 className="font-oswald md:font-alfa font-bold text-4xl text-white uppercase tracking-wider mb-2">
                A Pagar: R$ {totalLiquido.toFixed(2).replace(".", ",")}
              </h3>
              <p className="font-barlow text-gray-400 mb-8 max-w-sm text-center">
                Inicie o fluxo de pagamento para conferir os métodos e finalizar
                a comanda.
              </p>
              <button
                onClick={() => setCheckoutStep("payment_method")}
                disabled={
                  !(comanda?.itens
                    ? comanda.itens.every(
                        (_: any, idx: number) => checkedItems[idx],
                      )
                    : true)
                }
                className={`w-full font-oswald font-bold text-2xl uppercase py-6 rounded tracking-widest transition-colors ${
                  !(comanda?.itens
                    ? comanda.itens.every(
                        (_: any, idx: number) => checkedItems[idx],
                      )
                    : true)
                    ? "bg-white/10 text-white/30 cursor-not-allowed"
                    : "bg-[#ff4d00] text-black hover:bg-white shadow-[0_0_20px_rgba(255,77,0,0.3)]"
                }`}
              >
                PAGAR AGORA
              </button>
            </div>
          )}

          {checkoutStep === "payment_method" && (
            <div className="flex-1 flex flex-col">
              <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-6 text-center">
                Selecione a Forma de Pagamento
              </h3>
              <div className="grid grid-cols-2 gap-4 mb-auto">
                {pagamentosAceitos.map((pg) => {
                  let IconComponent = Bank;
                  let activeColor = "border-white text-white bg-white/10";
                  const pgLow = (pg || "").toString().toLowerCase();

                  if (pgLow.includes("dinheiro")) {
                    IconComponent = Money;
                    activeColor =
                      "border-green-500 text-green-500 bg-green-500/10";
                  } else if (pgLow.includes("pix")) {
                    activeColor =
                      "border-[#00bdae] text-[#00bdae] bg-[#00bdae]/10";
                  } else if (
                    pgLow.includes("débito") ||
                    pgLow.includes("debito")
                  ) {
                    IconComponent = CreditCard;
                    activeColor =
                      "border-blue-500 text-blue-500 bg-blue-500/10";
                  } else if (
                    pgLow.includes("crédito") ||
                    pgLow.includes("credito")
                  ) {
                    IconComponent = CreditCard;
                    activeColor =
                      "border-purple-500 text-purple-500 bg-purple-500/10";
                  } else {
                    IconComponent = CreditCard;
                    activeColor =
                      "border-[#ff4d00] text-[#ff4d00] bg-[#ff4d00]/10";
                  }

                  return (
                    <button
                      key={String(pg)}
                      onClick={() => {
                        setFormaPgto(String(pg));
                        setAskDiscount(false);
                        setDesconto(0);
                        setCheckoutStep("ready");
                      }}
                      className={`bg-black border p-4 rounded flex flex-col items-center justify-center gap-2 transition-colors ${formaPgto === String(pg) ? activeColor : "border-white/10 text-white hover:border-gray-300"}`}
                    >
                      <IconComponent
                        size={32}
                        weight={
                          pgLow.includes("crédito") || pgLow.includes("credito")
                            ? "fill"
                            : "regular"
                        }
                      />
                      <span className="font-oswald uppercase tracking-widest">
                        {String(pg)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <button
                className="w-full border border-white/20 text-white uppercase font-oswald text-sm mt-6 py-4 rounded hover:bg-white/5"
                onClick={() => {
                  setCheckoutStep("initial");
                  setFormaPgto("");
                }}
              >
                Voltar
              </button>
            </div>
          )}

          {checkoutStep === "discount" && (
            <div className="flex-1 flex flex-col items-center justify-center">
              <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-6 text-center">
                Aplicar Desconto?
              </h3>
              {askDiscount === null && (
                <div className="flex gap-4 w-full">
                  <button
                    onClick={() => setAskDiscount(true)}
                    className="flex-1 border border-white/20 hover:border-[#ff4d00] hover:bg-[#ff4d00]/10 p-6 rounded text-white font-oswald text-lg uppercase transition-colors"
                  >
                    Sim
                  </button>
                  <button
                    onClick={() => {
                      setAskDiscount(false);
                      setDesconto(0);
                      setCheckoutStep("ready");
                    }}
                    className="flex-1 bg-black border border-white/20 hover:border-[#ff4d00] hover:bg-[#ff4d00]/10 p-6 rounded text-white font-oswald text-lg uppercase transition-colors"
                  >
                    Não
                  </button>
                </div>
              )}

              {askDiscount === true && (
                <div className="w-full animate-fade-in">
                  <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">
                    Valor do Desconto (R$)
                  </label>
                  <input
                    type="number"
                    value={desconto === 0 ? "" : desconto}
                    onChange={(e) => setDesconto(Number(e.target.value) || 0)}
                    className="w-full bg-black border border-white/20 p-4 font-oswald md:font-alfa font-bold text-2xl text-white outline-none rounded mb-6 focus:border-[#ff4d00]"
                    placeholder="0.00"
                  />
                  <button
                    onClick={() => setCheckoutStep("ready")}
                    className="w-full bg-[#ff4d00] text-black font-oswald font-bold text-xl uppercase py-4 rounded hover:bg-white transition-colors"
                  >
                    Confirmar Desconto
                  </button>
                </div>
              )}

              <button
                className="w-full border border-white/20 text-white uppercase font-oswald text-sm mt-8 py-4 rounded hover:bg-white/5"
                onClick={() => {
                  setAskDiscount(null);
                  setDesconto(0);
                  setCheckoutStep("payment_method");
                }}
              >
                Voltar
              </button>
            </div>
          )}

          {checkoutStep === "ready" && (
            <div className="flex-1 flex flex-col">
              <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-6 text-center">
                Resumo do Pagamento
              </h3>
              <div className="flex-1 bg-black border border-white/10 rounded p-6">
                <div className="flex justify-between items-center mb-4 pb-4 border-b border-white/10">
                  <span className="font-barlow text-gray-400">
                    Total Bruto Conferido:
                  </span>
                  <span className="font-barlow text-white">
                    R$ {totalBruto.toFixed(2).replace(".", ",")}
                  </span>
                </div>
                {desconto > 0 && (
                  <div className="flex justify-between items-center mb-4 pb-4 border-b border-white/10">
                    <span className="font-barlow text-[#ff4d00]">
                      Desconto Aplicado:
                    </span>
                    <span className="font-barlow text-[#ff4d00]">
                      - R$ {desconto.toFixed(2).replace(".", ",")}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center mb-4 pb-4 border-b border-white/10">
                  <span className="font-barlow text-gray-400">
                    Forma de Pgto:
                  </span>
                  <span className="font-oswald uppercase text-white tracking-widest">
                    {formaPgto}
                  </span>
                </div>

                <div className="mb-4 pb-4 border-b border-white/10">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-barlow text-gray-400">
                      Aplicar desconto?
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAskDiscount(false);
                          setDesconto(0);
                        }}
                        className={`px-3 py-1 rounded font-oswald text-[11px] uppercase tracking-wider border transition-colors ${!askDiscount ? "bg-red-500/20 text-red-400 border-red-500/50" : "bg-transparent border-white/15 text-gray-400 font-normal hover:bg-white/5"}`}
                      >
                        Não
                      </button>
                      <button
                        type="button"
                        onClick={() => setAskDiscount(true)}
                        className={`px-3 py-1 rounded font-oswald text-[11px] uppercase tracking-wider border transition-colors ${askDiscount ? "bg-green-500/20 text-green-400 border-green-500/50" : "bg-transparent border-white/15 text-gray-400 font-normal hover:bg-white/5"}`}
                      >
                        Sim
                      </button>
                    </div>
                  </div>

                  {askDiscount && (
                    <div className="mt-2 flex gap-3 items-center justify-end">
                      <span className="text-xs text-gray-400 font-barlow">
                        Valor Desconto (R$):
                      </span>
                      <input
                        type="number"
                        value={desconto === 0 ? "" : desconto}
                        onChange={(e) =>
                          setDesconto(Math.max(0, Number(e.target.value) || 0))
                        }
                        className="bg-black border border-white/20 px-3 py-1.5 font-oswald text-sm text-white outline-none rounded focus:border-[#ff4d00] max-w-[120px] text-right"
                        placeholder="0,00"
                        min="0"
                      />
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center">
                  <span className="font-oswald md:font-alfa font-bold text-xl text-white">
                    Total a Pagar:
                  </span>
                  <span className="font-oswald md:font-alfa font-bold text-3xl text-green-500">
                    R$ {totalLiquido.toFixed(2).replace(".", ",")}
                  </span>
                </div>
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  className="border border-white/20 text-white hover:bg-white/5 px-6 rounded font-oswald uppercase text-sm w-32"
                  onClick={() => {
                    setCheckoutStep("payment_method");
                  }}
                >
                  Voltar
                </button>
                <button
                  onClick={handleFinalizar}
                  className="flex-1 bg-green-500 text-black font-oswald font-bold text-xl uppercase py-5 rounded hover:bg-white transition-colors shadow-[0_0_20px_rgba(34,197,94,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={loading || !formaPgto}
                >
                  {loading ? "Processando..." : "PAGAR E FINALIZAR"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {finished && (
        <div className="fixed inset-0 z-50 bg-black/80 flex flex-col items-center justify-center p-4">
          <div className="bg-[#111] border border-white/10 rounded-lg p-8 w-full max-w-md flex flex-col items-center shadow-2xl relative">
            <div className="w-20 h-20 rounded-full bg-green-500/20 text-green-500 flex items-center justify-center mb-6">
              <Receipt size={40} weight="fill" />
            </div>
            <h2 className="font-oswald md:font-alfa font-bold text-3xl text-green-500 uppercase tracking-wider mb-2 text-center text-shadow-glow">
              Finalizado!
            </h2>
            <p className="font-barlow text-gray-400 mb-6 text-center">
              O armário <strong>{comanda?.armarioNumero}</strong> já está livre
              novamente.
            </p>

            <div className="w-full bg-black border border-white/10 p-4 rounded mb-6">
              <label className="font-oswald text-xs uppercase text-gray-500 tracking-widest block mb-2">
                WhatsApp do Cliente
              </label>
              <input
                type="text"
                value={whatsappMsg}
                onChange={(e) => setWhatsappMsg(e.target.value)}
                placeholder="Ex: 11999999999"
                className="w-full bg-[#111] border border-white/20 p-3 text-white rounded outline-none focus:border-green-500 font-barlow"
              />
              <button
                onClick={sendWhatsapp}
                className="w-full mt-3 flex items-center justify-center gap-2 bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-black font-oswald uppercase tracking-widest py-3 rounded transition-colors border border-green-500/50"
              >
                Enviar Comprovante
              </button>
            </div>

            <button
              onClick={() => {
                setActiveComandaId(null);
                setFinished(false);
                setActiveTab("entrada");
              }}
              className="w-full bg-[#ff4d00] text-black font-oswald font-bold text-xl uppercase py-4 rounded hover:bg-white transition-colors"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {show24hAlert && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#0f0f0f] border border-red-500/30 rounded-lg p-6 w-full max-w-2xl flex flex-col shadow-2xl relative">
            <div className="flex items-center gap-4 border-b border-white/10 pb-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center animate-pulse shrink-0">
                <Receipt size={24} className="text-red-500" />
              </div>
              <div>
                <h2 className="font-oswald font-bold text-xl text-red-500 uppercase tracking-wider">
                  Caixa Aberto por mais de 24 horas!
                </h2>
                <p className="font-barlow text-gray-400 text-xs">
                  Este caixa de fechamento está pendente e ultrapassou o limite operacional de 24 horas.
                </p>
              </div>
            </div>

            <div className="bg-red-500/5 border border-red-500/10 p-3 rounded font-barlow text-xs mb-4 text-gray-300">
              <p className="mb-1">
                Para fechar o caixa corretamente, todas as comandas pendentes (incluindo comandas de reserva do dia) precisam ser encerradas ou zeradas.
              </p>
              <p className="text-gray-400">
                Selecione uma comanda na lista abaixo para finalizar ou resolver o saldo pendente.
              </p>
            </div>
            <h3 className="font-oswald text-xs uppercase tracking-widest text-[#ff4d00] mb-2">
              Comandas Pendentes ({comandasAbertas.length})
            </h3>
            
            <div className="flex-1 overflow-y-auto max-h-[30vh] border border-white/10 rounded bg-black/50 p-2 custom-scrollbar mb-4">
              {comandasAbertas.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {comandasAbertas.map((c) => {
                    const cSubtotal =
                      Number(
                        c.itens?.reduce(
                          (acc: number, item: any) =>
                            acc +
                            Number(item.preco || 0) * Number(item.qtd || 1),
                          0,
                        ),
                      ) || 0;
                    const isReserved = c.status === "reservado";
                    
                    return (
                      <div
                        key={c.id}
                        className="flex justify-between items-center bg-white/5 border border-white/5 p-3 rounded hover:border-[#ff4d00]/30 transition-colors gap-4 text-left"
                      >
                        <div className="flex items-center gap-3">
                          <Receipt size={18} className={isReserved ? "text-blue-400 animate-pulse" : "text-[#ff4d00]"} />
                          <div>
                            <span className="font-oswald font-bold text-white text-sm">
                              Armário {c.armarioNumero}
                            </span>
                            <span className="font-barlow text-xs text-gray-400 block uppercase truncate max-w-[150px]">
                              {c.clienteNome || "Sem Nome"}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <span className="font-mono text-sm text-gray-300 font-bold block">
                              R$ {cSubtotal.toFixed(2).replace(".", ",")}
                            </span>
                            <span className={`text-[9px] font-oswald uppercase tracking-widest px-1.5 py-0.5 rounded ${isReserved ? "bg-blue-500/10 text-blue-400" : "bg-orange-500/10 text-orange-400"}`}>
                              {isReserved ? "Reserva" : "Aberta"}
                            </span>
                          </div>
                          <button
                            onClick={() => {
                              setActiveComandaId(c.id);
                              setShow24hAlert(false);
                            }}
                            className="bg-[#ff4d00] hover:bg-white text-black font-oswald text-[10px] uppercase px-3 py-1.5 rounded font-bold transition-colors"
                          >
                            Resolver
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-6 text-gray-500 font-barlow text-sm">
                  Nenhuma comanda pendente! O caixa já pode ser fechado.
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 border-t border-white/10 pt-4 mt-auto">
              <button
                onClick={() => {
                  setShow24hAlert(false);
                  sessionStorage.setItem("dismissed24hAlert", "true");
                }}
                className="border border-white/20 hover:bg-white/5 text-white font-oswald uppercase text-xs tracking-widest px-6 py-3 rounded transition-colors"
              >
                Ignorar Alerta
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedClosedComanda && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setSelectedClosedComanda(null)}>
          <div 
            className="w-full max-w-md bg-[#0a0a0a] border-l border-white/10 h-full p-6 flex flex-col shadow-2xl animate-in slide-in-from-right duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-4 border-b border-white/10 mb-6 shrink-0">
              <div>
                <h3 className="font-oswald font-bold text-2xl text-green-500 uppercase tracking-wider">
                  Comanda {selectedClosedComanda.armarioNumero}
                </h3>
                <p className="font-barlow text-gray-400 text-xs uppercase tracking-widest mt-1">
                  Histórico de Consumo
                </p>
              </div>
              <button 
                onClick={() => setSelectedClosedComanda(null)}
                className="bg-white/5 hover:bg-white/10 text-white rounded-full w-8 h-8 flex items-center justify-center transition-colors"
              >
                <i className="ph ph-x text-lg" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-6 pr-1 custom-scrollbar">
              {/* Cliente Details */}
              <div className="bg-[#111] border border-white/5 p-4 rounded space-y-2">
                <p className="font-oswald text-xs text-gray-500 uppercase tracking-widest">
                  Informações do Cliente
                </p>
                <p className="font-barlow font-bold text-white uppercase text-base">
                  {selectedClosedComanda.clienteNome || "Cliente Não Identificado"}
                </p>
                {selectedClosedComanda.clienteEmail && (
                  <p className="font-barlow text-sm text-gray-400">
                    📧 {selectedClosedComanda.clienteEmail}
                  </p>
                )}
                {selectedClosedComanda.clienteWhatsapp && (
                  <p className="font-barlow text-sm text-gray-400">
                    📱 {selectedClosedComanda.clienteWhatsapp}
                  </p>
                )}
              </div>

              {/* Tempos de Permanência */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#111] border border-white/5 p-3 rounded">
                  <p className="font-oswald text-[10px] text-gray-500 uppercase tracking-widest mb-1">Entrada</p>
                  <p className="font-barlow text-sm text-white font-bold">
                    {new Date(selectedClosedComanda.horaEntrada).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                  <p className="font-barlow text-[10px] text-gray-400 mt-0.5">
                    {new Date(selectedClosedComanda.horaEntrada).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                <div className="bg-[#111] border border-white/5 p-3 rounded">
                  <p className="font-oswald text-[10px] text-gray-500 uppercase tracking-widest mb-1">Saída</p>
                  <p className="font-barlow text-sm text-white font-bold">
                    {selectedClosedComanda.horaSaida ? new Date(selectedClosedComanda.horaSaida).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "-"}
                  </p>
                  <p className="font-barlow text-[10px] text-gray-400 mt-0.5">
                    {selectedClosedComanda.horaSaida ? new Date(selectedClosedComanda.horaSaida).toLocaleDateString("pt-BR") : "-"}
                  </p>
                </div>
              </div>

              {/* Itens Consumidos */}
              <div className="space-y-3">
                <p className="font-oswald text-xs text-gray-500 uppercase tracking-widest border-b border-white/10 pb-1">
                  Itens Consumidos
                </p>
                <div className="space-y-2">
                  {/* Entrada Ingresso */}
                  <div className="flex justify-between items-center bg-[#111] border border-white/5 p-3 rounded text-sm font-barlow text-gray-300">
                    <div>
                      <p className="text-white uppercase font-bold text-xs text-[#ff4d00]">
                        Ingresso {selectedClosedComanda.ingresso?.tipo} {selectedClosedComanda.ingresso?.subTipo ? `- ${selectedClosedComanda.ingresso.subTipo}` : ""}
                      </p>
                      {selectedClosedComanda.ingresso?.tipo === "site" && (
                        <span className="text-[10px] text-green-500">(Pago antecipadamente)</span>
                      )}
                    </div>
                    <span className="font-bold text-white">
                      R$ {Number(selectedClosedComanda.ingresso?.tipo === "site" ? 0 : selectedClosedComanda.ingresso?.valor || 0).toFixed(2).replace(".", ",")}
                    </span>
                  </div>

                  {selectedClosedComanda.itens && selectedClosedComanda.itens.length > 0 ? (
                    selectedClosedComanda.itens.map((item: any, idx: number) => (
                      <div key={idx} className="flex justify-between items-center bg-[#111] border border-white/5 p-3 rounded text-sm font-barlow text-gray-300">
                        <div>
                          <p className="text-white font-medium">{item.nome}</p>
                          <span className="text-xs text-gray-400">Qtd: {item.qtd} × R$ {item.preco.toFixed(2).replace(".", ",")}</span>
                        </div>
                        <span className="font-bold text-white">
                          R$ {(item.preco * item.qtd).toFixed(2).replace(".", ",")}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 text-gray-500 font-barlow text-xs">
                      Nenhum produto de consumo adicionado.
                    </div>
                  )}
                </div>
              </div>

              {/* Resumo Financeiro */}
              <div className="bg-[#111] border border-white/5 p-4 rounded space-y-3 font-barlow text-sm">
                <p className="font-oswald text-xs text-gray-500 uppercase tracking-widest border-b border-white/5 pb-1">
                  Resumo Financeiro
                </p>
                <div className="flex justify-between text-gray-400">
                  <span>Subtotal Bruto:</span>
                  <span>R$ {Number(
                    (selectedClosedComanda.itens?.reduce((acc: number, item: any) => acc + item.preco * item.qtd, 0) || 0) + 
                    (selectedClosedComanda.ingresso?.tipo === "site" ? 0 : selectedClosedComanda.ingresso?.valor || 0)
                  ).toFixed(2).replace(".", ",")}</span>
                </div>
                {selectedClosedComanda.desconto > 0 && (
                  <div className="flex justify-between text-[#ff4d00]">
                    <span>Desconto Aplicado:</span>
                    <span>- R$ {Number(selectedClosedComanda.desconto).toFixed(2).replace(".", ",")}</span>
                  </div>
                )}
                {selectedClosedComanda.creditoVoucher > 0 && (
                  <div className="flex justify-between text-pink-500">
                    <span>Desconto Voucher:</span>
                    <span>- R$ {Number(selectedClosedComanda.creditoVoucher).toFixed(2).replace(".", ",")}</span>
                  </div>
                )}
                <div className="flex justify-between text-white border-t border-white/10 pt-2 font-bold">
                  <span>Forma de Pgto:</span>
                  <span className="uppercase text-[#ff4d00] tracking-wider font-oswald text-xs bg-[#ff4d00]/10 px-2 py-0.5 rounded">
                    {selectedClosedComanda.formaPagamento || "Não Informada"}
                  </span>
                </div>
                <div className="flex justify-between font-oswald text-lg text-green-500 pt-1 font-bold border-t border-white/5">
                  <span>Total Pago:</span>
                  <span>R$ {Number(selectedClosedComanda.totalPago || 0).toFixed(2).replace(".", ",")}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 mt-auto shrink-0 flex gap-3">
              <button 
                onClick={() => setSelectedClosedComanda(null)}
                className="flex-1 bg-white/5 hover:bg-white/10 text-white font-oswald uppercase text-xs tracking-widest py-3 rounded transition-colors"
              >
                Fechar Painel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
