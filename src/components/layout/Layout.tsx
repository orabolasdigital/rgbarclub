import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { WhatsAppWidget } from '../WhatsAppWidget';
import { Headset } from '@phosphor-icons/react';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [showConsent, setShowConsent] = useState(true);
  const location = useLocation();
  const isPDV = location.pathname.startsWith('/pdv');
  const isAdmin = location.pathname.startsWith('/painel');

  useEffect(() => {
    if (localStorage.getItem('rg_maior_idade') === 'true') {
      setShowConsent(false);
      document.body.classList.remove('locked');
    } else {
      document.body.classList.add('locked');
    }
  }, []);

  const concederAcesso = () => {
    try {
      localStorage.setItem('rg_maior_idade', 'true');
    } catch (e) {
      console.warn("Acesso ao localStorage restrito", e);
    }
    
    // Animate out
    const overlay = document.getElementById('consent-overlay');
    if (overlay) {
      overlay.style.opacity = '0';
      setTimeout(() => {
        setShowConsent(false);
        document.body.classList.remove('locked');

        // Timer 5 minutes to revert
        setTimeout(() => {
          setShowConsent(true);
          document.body.classList.add('locked');
          try {
            localStorage.removeItem('rg_maior_idade'); 
          } catch(ex){}
        }, 300000);
      }, 500);
    }
  };

  const closePopup = () => {
    document.getElementById('lojaPopup')?.classList.remove('active');
  };

  const closePrivateModal = () => {
    document.getElementById('private-modal')?.classList.remove('active');
  };

  const w = window as any;
  const logoUrl = typeof w !== 'undefined' && w.HOME_CONFIG && w.HOME_CONFIG.footerLogo 
    ? w.HOME_CONFIG.footerLogo 
    : 'https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png';

    return (
    <div className={`flex flex-col min-h-screen relative ${isPDV ? 'bg-[#050505]' : 'pt-20'}`}>
      
      {showConsent && (
        <div id="consent-overlay" className="absolute inset-0 z-[100000] bg-black/98 backdrop-blur-md transition-opacity duration-500 block" style={{ position: 'fixed' }}>
            <div className="w-full h-full px-4 relative pb-20 pt-12 md:pt-16">
                <main className="card-consent sticky top-12 md:top-16 mx-auto w-full max-w-lg p-8 md:p-10 text-center z-10">
                    <img src={logoUrl} alt="Logotipo RG Bar Club" className="h-16 md:h-24 mx-auto mb-6 drop-shadow-lg"  />
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <svg className="icon-outline w-6 h-6 md:w-8 md:h-8" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <h1 className="font-alfa text-[#ff4d00] text-xl md:text-3xl uppercase tracking-widest leading-none mt-1">Conteúdo Adulto</h1>
                    </div>
                    <p className="font-barlow italic text-gray-300 text-base md:text-xl mb-8 leading-relaxed">
                        Este site é restrito a conteúdo adulto voltado exclusivamente ao público masculino (HSH). 
                        Para acessar, você deve confirmar legalmente que possui 18 anos ou mais.
                    </p>
                    <div className="space-y-4">
                        <button onClick={concederAcesso} className="btn-rg w-full py-3 md:py-4 px-6 rounded-none transition-all duration-300">
                            Confirmo que sou maior de idade
                        </button>
                        <div className="flex justify-center gap-4 text-[11px] md:text-xs font-oswald tracking-widest text-gray-500 mt-4 uppercase">
                            <a href="/regras" className="hover:text-[#ff4d00] transition-colors">Regras do Clube</a>
                            <span>•</span>
                            <a href="/privacidade" className="hover:text-[#ff4d00] transition-colors">Privacidade e Sigilo</a>
                        </div>
                    </div>
                </main>
            </div>
        </div>
      )}

      {/* Popups globais */}
      <div id="lojaPopup" className="popup-overlay" onClick={closePopup}>
          <div className="popup-content" onClick={(e) => e.stopPropagation()}>
              <button className="popup-close" onClick={closePopup} aria-label="Fechar popup">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"></path></svg>
              </button>
              <h3 className="font-alfa text-rg-orange text-2xl mt-4">Em Breve!</h3>
              <p className="mt-4 font-barlow text-gray-300 text-lg">Nós vamos inaugurar a nossa loja oficial muito em breve. Aguarde as novidades!</p>
          </div>
      </div>
      
      <div id="private-modal" className="popup-overlay" onClick={closePrivateModal}>
          <div className="popup-content" onClick={(e) => e.stopPropagation()}>
              <button className="popup-close" onClick={closePrivateModal} aria-label="Fechar popup">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"></path></svg>
              </button>
              <h3 className="font-alfa text-[#ff4d00] text-2xl mb-4 uppercase tracking-tighter mt-4">Grupo Privado</h3>
              <p className="font-barlow text-white text-lg mb-8 italic leading-relaxed">Para entrar nestes grupos é necessário realizar o seu cadastro presencialmente no Clube. O acesso é restrito e validado.</p>
          </div>
      </div>

      {!isPDV && <Header />}
      
      <main className="flex-grow flex flex-col relative z-20 overflow-x-hidden">
        {children}
      </main>
      
      {!isPDV && <Footer />}
      {!isPDV && !isAdmin && <WhatsAppWidget />}
      {isAdmin && (
         <>
           <a href="https://wa.me/5511980295452?text=Olá, desejo solicitar suporte para o sistema." target="_blank" rel="noopener noreferrer" className="hidden md:flex fixed top-1/2 -translate-y-1/2 right-0 bg-black border-2 border-r-0 border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black transition-all duration-300 z-[100] items-center justify-end p-3 gap-3 overflow-hidden group max-w-[52px] hover:max-w-[200px] rounded-l-lg shadow-[0_0_15px_rgba(255,77,0,0.3)]">
              <span className="font-barlow tracking-widest uppercase font-bold text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300">SUPORTE</span>
              <Headset size={24} weight="duotone" className="shrink-0" />
           </a>
           <div className="md:hidden fixed bottom-0 left-0 right-0 z-[100] bg-[#0a0a0a] pb-4 pt-1 flex justify-center">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#ff4d00] to-transparent bg-[length:200%_100%] animate-[gradient_2s_linear_infinite]"></div>
              <div className="px-4 w-full mt-2">
                <a 
                  href="https://wa.me/5511980295452?text=Olá, desejo solicitar suporte para o sistema." target="_blank" rel="noopener noreferrer"
                  className="w-full bg-black border border-white/5 text-[#ff4d00] font-barlow font-bold text-sm uppercase tracking-[0.1em] py-3 flex items-center justify-center gap-2 rounded-md shadow-[0_0_15px_rgba(255,77,0,0.15)]"
                >
                  <Headset size={20} weight="fill" />
                  SUPORTE
                </a>
              </div>
           </div>
         </>
      )}
      {isPDV && (
         <a href="https://wa.me/5511980295452?text=Olá, desejo solicitar suporte para o PDV." target="_blank" rel="noopener noreferrer" className="fixed top-1/2 -translate-y-1/2 right-0 bg-black border-2 border-r-0 border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black transition-all duration-300 z-50 flex items-center justify-end p-3 gap-3 overflow-hidden group max-w-[52px] hover:max-w-[200px] rounded-l-lg shadow-[0_0_15px_rgba(255,77,0,0.3)]">
            <span className="font-barlow tracking-widest uppercase font-bold text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300">SUPORTE</span>
            <Headset size={24} weight="duotone" className="shrink-0" />
         </a>
      )}
    </div>
  );
}
