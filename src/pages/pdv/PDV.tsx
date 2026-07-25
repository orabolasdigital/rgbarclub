import React, { useState, useEffect } from "react";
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

  useEffect(() => {
    document.title = "PDV | Frente de Caixa | RG Bar Club";
  }, []);

  useEffect(() => {
    let unsub: any = null;
    let isMounted = true;

    Promise.all([
      import('firebase/firestore'),
      import('../../lib/firebase')
    ]).then(([{ doc, onSnapshot }, { db }]) => {
      if (!isMounted) return;
      unsub = onSnapshot(doc(db, "admin_config", "pdv_caixa_atual"), (snap) => {
        if (snap.exists() && snap.data().aberto) {
           const data = snap.data();
           setCaixaAberto(true);
           setFuncionarioCaixa(data.funcionario || "");
           setEventoCaixa(data.evento || null);
           setValorInicialCaixa(data.valorInicial || 0);
           
           if (data.horaAbertura && data.horaAbertura.toDate) {
             setHoraAbertura(data.horaAbertura.toDate());
           } else if (data.horaAbertura) {
             setHoraAbertura(new Date(data.horaAbertura));
           } else {
             setHoraAbertura(new Date());
           }
        } else {
           setCaixaAberto(false);
           setFuncionarioCaixa("");
           setEventoCaixa(null);
           setValorInicialCaixa(0);
           setHoraAbertura(null);
        }
      });
    });

    return () => {
      isMounted = false;
      if (unsub) unsub();
    };
  }, []);

  useEffect(() => {
     if (!caixaAberto || !eventoCaixa?.closingTime) return;
     const t = setInterval(() => {
         const now = new Date();
         const [clH, clM] = eventoCaixa.closingTime.split(":").map(Number);
         const closeDate = new Date(now);
         closeDate.setHours(clH, clM, 0, 0);
         if (clH < 12 && now.getHours() >= 12) {
             closeDate.setDate(closeDate.getDate() + 1);
         }
         // Check if 1 hour has passed since the closing time (1h = 3600000ms)
         const limitTime = closeDate.getTime() + 3600000;
         if (now.getTime() >= limitTime) {
             setPassouDaHora(true);
         } else {
             setPassouDaHora(false);
         }
     }, 60000);
     // run immediately once
     const now = new Date();
     const [clH, clM] = eventoCaixa.closingTime.split(":").map(Number);
     const closeDate = new Date(now);
     closeDate.setHours(clH, clM, 0, 0);
     if (clH < 12 && now.getHours() >= 12) closeDate.setDate(closeDate.getDate() + 1);
     if (now.getTime() >= closeDate.getTime() + 3600000) {
         setPassouDaHora(true);
         setActiveTab("fechamento");
     }

     return () => clearInterval(t);
  }, [caixaAberto, eventoCaixa, activeTab]);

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
    <div className="flex flex-col h-screen w-full bg-black text-white overflow-hidden font-barlow relative z-[99999] fixed top-0 left-0 right-0 bottom-0">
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

        {passouDaHora && (
          <div className="bg-red-500 text-white font-oswald tracking-widest text-sm text-center py-2 px-4 shadow-md uppercase mt-2">
            Atenção: O caixa está pendente de fechamento. Você pode continuar gerenciando as comandas para concluir o encerramento do turno.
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
