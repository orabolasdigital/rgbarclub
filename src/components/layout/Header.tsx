import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../../lib/firebase';

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [config, setConfig] = useState<any>(null);
  const navigate = useNavigate();

  const [visibility, setVisibility] = useState<any>(null);

  useEffect(() => {
    async function loadConfig() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'home_config'));
        if (snap.exists()) {
          setConfig(snap.data());
        }
      } catch (e) {
        console.error("Erro ao carregar header config:", e);
      }
    }
    
    async function loadVisibility() {
      try {
        const visSnap = await getDoc(doc(db, 'system_settings', 'page_visibility'));
        if (visSnap.exists()) {
          setVisibility(visSnap.data());
        } else {
          setVisibility({
            Home: true,
            Sobre: true,
            Galeria: true,
            Agenda: true,
            Locacao: true,
            Guias: true,
            Regras: true,
            Cardapio: true,
            Loja: true,
            Massagem: false,
            Barbearia: false,
            Voucher: true,
            Combo: true,
            Toy: true,
            Membro: true,
            Politicas: true,
            Privacidade: true,
          });
        }
      } catch (e) {
        console.error("Erro ao carregar visibilidade:", e);
      }
    }

    loadConfig();
    loadVisibility();

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      unsub();
    };
  }, []);

  const logoUrl = config?.footerLogo || "https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png";


  const toggleMenu = () => setMobileMenuOpen(!mobileMenuOpen);

  const renderMembrosLink = (isMobile = false) => {
    if (user) {
      const firstName = user.displayName 
        ? user.displayName.split(' ')[0] 
        : (user.email ? user.email.split('@')[0] : 'Membro');
      const photo = user.photoURL;

      if (isMobile) {
        return (
          <div className="flex flex-col gap-1 w-full items-start">
            <Link 
              to="/membros" 
              className="nav-item text-left justify-start w-full flex items-center gap-3 py-2.5 px-3 rounded-lg bg-white/5 hover:bg-white/10" 
              onClick={toggleMenu}
            >
              {photo ? (
                <img 
                  src={photo} 
                  alt={firstName} 
                  className="w-7 h-7 rounded-full object-cover border border-[#ff4d00]/50 shadow-sm" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <svg viewBox="0 0 24 24" className="w-6 h-6 text-[#ff4d00]" stroke="currentColor" strokeWidth="2" fill="none"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              )}
              <span className="font-oswald text-base tracking-wide text-white">{firstName}</span>
            </Link>
            <button 
              onClick={() => {
                signOut(auth);
                toggleMenu();
                navigate('/');
              }} 
              className="text-xs font-oswald text-gray-400 hover:text-[#ff4d00] uppercase transition-colors px-3 py-2 flex items-center gap-2 min-h-[40px]"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>
              <span>Sair da Conta</span>
            </button>
          </div>
        );
      }

      return (
        <div className="flex items-center gap-2 font-oswald text-sm">
          <Link 
            to="/membros" 
            className="nav-item flex items-center gap-2" 
          >
            {photo ? (
              <img 
                src={photo} 
                alt={firstName} 
                className="w-5 h-5 rounded-full object-cover border border-[#ff4d00]/30 shadow-sm" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <svg viewBox="0 0 24 24" className="w-5 h-5" stroke="currentColor" strokeWidth="2" fill="none"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            )}
            <span>{firstName}</span>
          </Link>
          <span className="text-gray-600">|</span>
          <button 
            onClick={() => {
              signOut(auth);
              navigate('/');
            }} 
            className="text-xs font-oswald text-gray-500 hover:text-[#ff4d00] uppercase transition-colors px-1.5 py-1 flex items-center gap-1"
            title="Sair da Conta"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>
            <span>Sair</span>
          </button>
        </div>
      );
    }

    return (
      <Link 
        to="/membros" 
        className={
          isMobile 
            ? "nav-item text-right justify-end w-full flex items-center gap-2 border border-[#ff4d00]/40 bg-[#ff4d00]/10 px-3 py-1.5 rounded shadow-[0_0_10px_rgba(255,77,0,0.25)] animate-pulse transition-all hover:border-[#ff4d00] hover:bg-[#ff4d00]/20" 
            : "nav-item flex items-center gap-2 border border-[#ff4d00]/40 bg-[#ff4d00]/10 px-3 py-1 rounded shadow-[0_0_10px_rgba(255,77,0,0.25)] animate-pulse transition-all hover:border-[#ff4d00] hover:bg-[#ff4d00]/20"
        } 
        onClick={isMobile ? toggleMenu : undefined}
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#ff4d00]" stroke="currentColor" strokeWidth="2" fill="none"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        <span className="font-oswald tracking-widest uppercase text-xs text-white">Membros</span>
        <span className="bg-[#ff4d00] text-black font-oswald font-black text-[9px] uppercase px-1.5 py-0.5 rounded tracking-wider leading-none shadow-sm ml-1">NEW</span>
      </Link>
    );
  };

  const isProductionMainDomain = typeof window !== 'undefined' && (
    window.location.hostname === 'rgbarclub.com' || window.location.hostname === 'www.rgbarclub.com'
  );

  return (
    <>
      <header className={`rg-header ${isScrolled ? 'scrolled' : ''}`} id="main-header">
          <Link to="/" className="rg-logo flex items-center" aria-label="RG Bar Club Início">
              <img src={logoUrl || "https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png"} alt="RG Bar Club Logo" className="h-10 md:h-12 w-auto object-contain" decoding="async" fetchPriority="high" />
          </Link>

          <nav className="rg-nav-desktop">
              {(!visibility || visibility.Sobre) && (
                <Link to="/sobre" className="nav-item">
                    <svg viewBox="0 0 24 24" className="w-5 h-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>
                    <span>Sobre</span>
                </Link>
              )}
              {(!visibility || visibility.Galeria) && (
                <Link to="/galeria" className="nav-item">
                    <svg viewBox="0 0 24 24" className="w-5 h-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 14l4-4 5 5 3-3 5 5"/></svg>
                    <span>Galeria</span>
                </Link>
              )}
              {(!visibility || visibility.Agenda) && (
                <Link to="/agenda" className="nav-item">
                    <svg viewBox="0 0 24 24" className="w-5 h-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                    <span>Agenda</span>
                </Link>
              )}
              {(!visibility || visibility.Locacao) && (
                <Link to="/locacao" className="nav-item">
                    <svg viewBox="0 0 24 24" className="w-5 h-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M16 3H8L6 7h12l-2-4zM3 7h18v11a3 3 0 01-3 3H6a3 3 0 01-3-3V7z"/></svg>
                    <span>Locação</span>
                </Link>
              )}
              {(!visibility || visibility.Massagem) && (
                <Link to="/massagem" className="nav-item">
                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/></svg>
                    <span>Massagem</span>
                </Link>
              )}
              {(!visibility || visibility.Barbearia) && (
                <Link to="/barbearia" className="nav-item">
                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                    <span>Barbearia</span>
                </Link>
              )}
              {(!visibility || visibility.Guias) && (
                <Link to="/guias" className="nav-item">
                    <svg viewBox="0 0 24 24" className="w-5 h-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>
                    <span>Guias</span>
                </Link>
              )}
              {(!visibility || visibility.Regras) && (
                <Link to="/regras" className="nav-item">
                    <svg viewBox="0 0 24 24" className="w-5 h-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                    <span>Regras</span>
                </Link>
              )}
              {(!visibility || visibility.Cardapio) && (
                <Link to="/cardapio" className="nav-item">
                    <svg viewBox="0 0 24 24" className="w-5 h-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8v12M15 20h6M5 4h5v12H5zm13 0h3"/></svg>
                    <span>Cardápio</span>
                </Link>
              )}
              {(!visibility || visibility.Loja) && (
                <Link to="/loja" className="nav-item">
                    <svg viewBox="0 0 24 24" className="w-5 h-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4H6zM3 6h18M16 10a4 4 0 01-8 0"/></svg>
                    <span>Loja</span>
                </Link>
              )}
              {(!visibility || visibility.Promocoes !== false) && (
                <Link to="/promocoes" className="nav-item">
                    <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#ff4d00]" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
                    <span className="text-[#ff4d00] font-bold">Promoções</span>
                </Link>
              )}
          </nav>

          <div className="flex items-center gap-4">
              <div className="hidden lg:block">
                  {renderMembrosLink(false)}
              </div>
              <div className="hidden lg:block">
                  {isProductionMainDomain ? (
                    <a href="https://painel.rgbarclub.com/" className="nav-item flex items-center justify-center p-2 text-gray-300 hover:text-[#ff4d00] transition-colors" title="Painel de Controle" aria-label="Painel de Controle">
                        <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                    </a>
                  ) : (
                    <Link to="/painel" className="nav-item flex items-center justify-center p-2 text-gray-300 hover:text-[#ff4d00] transition-colors" title="Painel de Controle" aria-label="Painel de Controle">
                        <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                    </Link>
                  )}
              </div>

              <div className={`menu-toggle ${mobileMenuOpen ? 'active' : ''}`} id="mobile-toggle" onClick={toggleMenu}>
                  <span></span><span></span><span></span>
              </div>
          </div>
      </header>

      <nav className={`rg-nav-mobile ${mobileMenuOpen ? 'active' : ''}`} id="mobile-menu">
          <button 
            onClick={toggleMenu} 
            className="absolute top-5 right-5 text-gray-400 hover:text-[#ff4d00] transition-colors p-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg active:scale-95"
            aria-label="Fechar menu"
          >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"></path></svg>
          </button>
          
          <div className="flex flex-col gap-2 mt-12 w-full px-2 items-start">
              {renderMembrosLink(true)}
              
              <hr className="border-white/10 w-full my-2" />
              
              {(!visibility || visibility.Sobre) && (
                <Link to="/sobre" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>
                    <span>Sobre o Clube</span>
                </Link>
              )}
              {(!visibility || visibility.Galeria) && (
                <Link to="/galeria" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 14l4-4 5 5 3-3 5 5"/></svg>
                    <span>Galeria</span>
                </Link>
              )}
              {(!visibility || visibility.Agenda) && (
                <Link to="/agenda" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                    <span>Agenda de Festas</span>
                </Link>
              )}
              {(!visibility || visibility.Locacao) && (
                <Link to="/locacao" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0"><path d="M16 3H8L6 7h12l-2-4zM3 7h18v11a3 3 0 01-3 3H6a3 3 0 01-3-3V7z"/></svg>
                    <span>Locação</span>
                </Link>
              )}
              {(!visibility || visibility.Massagem) && (
                <Link to="/massagem" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/></svg>
                    <span>Massagem</span>
                </Link>
              )}
              {(!visibility || visibility.Barbearia) && (
                <Link to="/barbearia" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                    <span>Barbearia</span>
                </Link>
              )}
              {(!visibility || visibility.Guias) && (
                <Link to="/guias" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0"><path d="M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>
                    <span>Guias & Blog</span>
                </Link>
              )}
              {(!visibility || visibility.Regras) && (
                <Link to="/regras" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                    <span>Regras da Casa</span>
                </Link>
              )}
              {(!visibility || visibility.Cardapio) && (
                <Link to="/cardapio" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0"><path d="M18 8v12M15 20h6M5 4h5v12H5zm13 0h3"/></svg>
                    <span>Cardápio do Bar</span>
                </Link>
              )}
              {(!visibility || visibility.Loja) && (
                <Link to="/loja" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4H6zM3 6h18M16 10a4 4 0 01-8 0"/></svg>
                    <span>Loja Oficial</span>
                </Link>
              )}
              {(!visibility || visibility.Promocoes !== false) && (
                <Link to="/promocoes" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 text-[#ff4d00]" stroke="currentColor" strokeWidth="2" fill="none"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
                    <span className="text-[#ff4d00] font-bold">Promoções Vigentes</span>
                </Link>
              )}
              
              <hr className="border-white/10 w-full my-2" />
              
              {isProductionMainDomain ? (
                <a href="https://painel.rgbarclub.com/" className="nav-item text-left justify-start w-full flex items-center gap-3.5 text-gray-400 hover:text-[#ff4d00]" onClick={toggleMenu} title="Painel de Controle" aria-label="Painel de Controle">
                    <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" className="shrink-0"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                    <span>Acesso ao Painel</span>
                </a>
              ) : (
                <Link to="/painel" className="nav-item text-left justify-start w-full flex items-center gap-3.5 text-gray-400 hover:text-[#ff4d00]" onClick={toggleMenu} title="Painel de Controle" aria-label="Painel de Controle">
                    <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" className="shrink-0"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                    <span>Acesso ao Painel</span>
                </Link>
              )}
          </div>
      </nav>
    </>
  );
}
