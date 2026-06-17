import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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
  ArrowSquareOut
} from '@phosphor-icons/react';
import { Link } from 'react-router-dom';

// Import Tabs
import { PDVDashboard } from './tabs/PDVDashboard';
import { PDVCaixa } from './tabs/PDVCaixa';
import { PDVEntrada } from './tabs/PDVEntrada';
import { PDVConsumo } from './tabs/PDVConsumo';
import { PDVEspelhamento } from './tabs/PDVEspelhamento';
import { PDVFechamento } from './tabs/PDVFechamento';
import { PDVProdutosConsolidado } from './tabs/PDVProdutosConsolidado';
import { PDVRelatorios } from './tabs/PDVRelatorios';
import { PDVConfiguracoes } from './tabs/PDVConfiguracoes';

export function PDV() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [caixaAberto, setCaixaAberto] = useState(false);
  const [horaAbertura, setHoraAbertura] = useState<Date | null>(null);
  const [activeComandaId, setActiveComandaId] = useState<string | null>(() => {
    return localStorage.getItem('activeComandaId') || null;
  });
  const [modules, setModules] = useState<any>(null);
  const [modulesLoaded, setModulesLoaded] = useState(false);

  useEffect(() => {
    fetch('/api/public/checkout-config')
      .then(res => res.json())
      .then(data => {
        if (data && data.modules) setModules(data.modules);
        setModulesLoaded(true);
      })
      .catch(e => {
        console.error(e);
        setModulesLoaded(true);
      });
  }, []);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'activeComandaId') {
        setActiveComandaId(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleSetActiveComandaId = (id: string | null) => {
    setActiveComandaId(id);
    if (id) {
      localStorage.setItem('activeComandaId', id);
    } else {
      localStorage.removeItem('activeComandaId');
    }
  };
  const [isMenuOpen, setIsMenuOpen] = useState(true);
  
  // Caixa Details
  const [funcionarioCaixa, setFuncionarioCaixa] = useState('');
  const [eventoCaixa, setEventoCaixa] = useState<any>(null);
  const [valorInicialCaixa, setValorInicialCaixa] = useState(0);

  useEffect(() => {
    document.title = "PDV | Frente de Caixa | RG Bar Club";
  }, []);

  const handleAbrirCaixa = (valor: number, func: string, evt: any) => {
    setCaixaAberto(true);
    setHoraAbertura(new Date());
    setFuncionarioCaixa(func);
    setEventoCaixa(evt);
    setValorInicialCaixa(valor);
    setActiveTab('entrada');
    localStorage.setItem('pdv_funcionarioCaixa', func);
  };

  const handleFecharCaixa = () => {
    setCaixaAberto(false);
    setHoraAbertura(null);
    setFuncionarioCaixa('');
    setEventoCaixa(null);
    setValorInicialCaixa(0);
    localStorage.removeItem('pdv_funcionarioCaixa');
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: Monitor },
    { id: 'caixa', label: 'Caixa', icon: Calculator },
    { id: 'entrada', label: 'Entrada', icon: Ticket },
    { id: 'consumo', label: 'Comanda', icon: Receipt },
    { id: 'fechamento', label: 'Fechamento', icon: ShoppingCart },
    { id: 'espelhamento', label: 'Exibição', icon: Desktop },
    { id: 'configuracoes', label: 'Configurações', icon: Gear }
  ];

  const renderTab = () => {
    switch (activeTab) {
      case 'dashboard': return <PDVDashboard caixaAberto={caixaAberto} horaAbertura={horaAbertura} />;
      case 'caixa': return <PDVCaixa caixaAberto={caixaAberto} onFecharCaixa={handleFecharCaixa} onAbrirCaixa={handleAbrirCaixa} horaAbertura={horaAbertura} funcionarioAbertura={funcionarioCaixa} eventoCaixa={eventoCaixa} valorInicialCaixa={valorInicialCaixa} />;
      case 'entrada': return <PDVEntrada setActiveTab={setActiveTab} setActiveComandaId={handleSetActiveComandaId} eventoCaixa={eventoCaixa} />;
      case 'consumo': return <PDVConsumo activeComandaId={activeComandaId} setActiveComandaId={handleSetActiveComandaId} setActiveTab={setActiveTab} eventoCaixa={eventoCaixa} />;
      case 'espelhamento': return <PDVEspelhamento activeComandaId={activeComandaId} caixaAberto={caixaAberto} eventoCaixa={eventoCaixa} funcionarioCaixa={funcionarioCaixa} />;
      case 'fechamento': return <PDVFechamento activeComandaId={activeComandaId} setActiveComandaId={handleSetActiveComandaId} setActiveTab={setActiveTab} caixaAberto={caixaAberto} horaAbertura={horaAbertura} funcionarioCaixa={funcionarioCaixa} eventoCaixa={eventoCaixa} onFecharCaixa={handleFecharCaixa} />;
      case 'configuracoes': return <PDVConfiguracoes />;
      default: return <PDVDashboard />;
    }
  };

  if (!modulesLoaded) return <div className="h-screen bg-black w-full fixed top-0 left-0 z-[99999]"></div>;

  const isSuporte = sessionStorage.getItem("adminUsername") === "orabolasdigital";
  if (!modules?.pdv && !isSuporte) {
    return (
       <div className="flex flex-col items-center justify-center p-12 text-center bg-[#0A0A0A] h-screen w-full relative z-[99999] fixed top-0 left-0">
          <i className="ph-fill ph-lock-key text-6xl text-[#ff4d00] mb-6"></i>
          <h2 className="font-oswald text-3xl text-white uppercase tracking-widest mb-4">Módulo não contratado</h2>
          <p className="text-gray-400 font-barlow max-w-md mx-auto mb-8">Esta funcionalidade faz parte de um módulo adicional que não está ativo no seu plano atual.</p>
          <div className="flex gap-4">
            <Link to="/painel" className="border border-white/20 text-white font-oswald uppercase tracking-widest font-bold px-8 py-3 hover:bg-white hover:text-black transition-colors">
              VOLTAR AO PAINEL
            </Link>
            <button onClick={() => alert('Entre em contato com o suporte para assinar este módulo.')} className="bg-[#ff4d00] text-black font-oswald uppercase tracking-widest font-bold px-8 py-3 hover:bg-white transition-colors">
              Fazer Upgrade do PDV
            </button>
          </div>
       </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-[#050505] text-white overflow-hidden font-barlow relative z-[99999] fixed top-0 left-0 right-0 bottom-0">
      {/* SIDEBAR LATERAL MENU */}
      <aside className={`${isMenuOpen ? 'w-64' : 'w-20'} transition-all duration-300 bg-black border-r border-white/10 flex flex-col pt-4 overflow-y-auto`}>
        <div className="px-4 mb-6 flex flex-col items-center">
           <div className={`flex w-full ${isMenuOpen ? 'justify-between' : 'justify-center'} items-center mb-4`}>
             {isMenuOpen && (
                <Link to="/painel" className="flex items-center gap-2 text-gray-400 hover:text-[#ff4d00] text-sm font-oswald uppercase group">
                  <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 duration-200" /> Sair
                </Link>
             )}
             {!isMenuOpen && (
                <Link to="/painel" className="text-gray-400 hover:text-[#ff4d00]" title="Sair do PDV">
                   <ArrowLeft className="w-5 h-5" />
                </Link>
             )}
             <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-gray-400 hover:text-white transition-colors" title="Alternar Menu">
                {isMenuOpen ? <CaretLeft size={24} weight="bold" /> : <List size={24} weight="bold" />}
             </button>
           </div>
           
           {isMenuOpen && (
             <div className="w-full">
               <h1 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-[#ff4d00] uppercase tracking-widest text-glow leading-none">
                 PDV
               </h1>
               <p className="font-oswald text-xs uppercase text-gray-400 mt-1 tracking-widest">
                 {caixaAberto ? (
                   <span className="text-[#ff4d00] font-bold tracking-widest">● CAIXA ABERTO</span>
                 ) : (
                   <span className="text-[#ff4d00] font-bold tracking-widest">● CAIXA FECHADO</span>
                 )}
               </p>
             </div>
           )}
           {!isMenuOpen && (
               <div className="mt-4" title={caixaAberto ? "CAIXA ABERTO" : "CAIXA FECHADO"}>
                  <div className={`w-3 h-3 rounded-full ${caixaAberto ? 'bg-green-500' : 'bg-red-500'}`}></div>
               </div>
           )}
        </div>

        <nav className="flex-1 px-3 space-y-2 flex flex-col items-center">
          {tabs.map(tab => {
            const IconComponent = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <div key={tab.id} className="w-full relative flex items-center">
                <button
                  onClick={() => setActiveTab(tab.id)}
                  title={!isMenuOpen ? tab.label : ''}
                  className={`w-full flex items-center ${isMenuOpen ? 'gap-3 px-3 py-3' : 'justify-center p-3'} rounded text-sm uppercase tracking-wider font-oswald transition-colors ${
                    isActive 
                      ? 'bg-[#ff4d00]/10 border border-rg-orange/30 text-[#ff4d00] font-bold' 
                      : 'text-gray-400 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <IconComponent size={24} weight={isActive ? "fill" : "regular"} className={`${isActive ? 'text-[#ff4d00]' : ''} shrink-0`} />
                  {isMenuOpen && <span className="flex-1 text-left">{tab.label}</span>}
                </button>
                {tab.id === 'espelhamento' && isMenuOpen && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); window.open('/pdv/espelho', '_blank'); }}
                    className="absolute right-3 text-gray-400 hover:text-[#ff4d00] p-1 rounded hover:bg-white/5 transition-colors"
                    title="Abrir em nova aba"
                  >
                    <ArrowSquareOut size={20} />
                  </button>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-[#0A0A0A]">
        {/* Dynamic content rendering based on active tab */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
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
