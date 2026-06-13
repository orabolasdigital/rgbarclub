import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [membrosDropdownOpen, setMembrosDropdownOpen] = useState(false);
  const [painelDropdownOpen, setPainelDropdownOpen] = useState(false);

  const membrosRef = useRef<HTMLDivElement>(null);
  const painelRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const w = window as any;
  const logoUrl = typeof w !== 'undefined' && w.HOME_CONFIG && w.HOME_CONFIG.footerLogo 
    ? w.HOME_CONFIG.footerLogo 
    : 'https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png';

    useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    const handleClickOutside = (event: MouseEvent) => {
      if (membrosRef.current && !membrosRef.current.contains(event.target as Node)) {
        setMembrosDropdownOpen(false);
      }
      if (painelRef.current && !painelRef.current.contains(event.target as Node)) {
        setPainelDropdownOpen(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const toggleMenu = () => setMobileMenuOpen(!mobileMenuOpen);
  
  const handleMembroGoogle = () => {
    setMembrosDropdownOpen(false);
    navigate('/clientes?login=google');
  };

  const handleMembroCode = () => {
    setMembrosDropdownOpen(false);
    navigate('/clientes?login=code');
  };
  
  const handlePainelLogin = () => {
    setPainelDropdownOpen(false);
    navigate('/painel');
  };

  return (
    <>
      <header className={`rg-header ${isScrolled ? 'scrolled' : ''}`} id="main-header">
          <Link to="/" className="rg-logo">
              <img src={logoUrl} alt="RG Logo"  />
          </Link>

          <nav className="rg-nav-desktop">
              <Link to="/sobre" className="nav-item">
                  <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>
                  <span>Sobre</span>
              </Link>
              <Link to="/galeria" className="nav-item">
                  <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 14l4-4 5 5 3-3 5 5"/></svg>
                  <span>Galeria</span>
              </Link>
              <Link to="/agenda" className="nav-item">
                  <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                  <span>Agenda</span>
              </Link>
              <Link to="/locacao" className="nav-item">
                  <svg viewBox="0 0 24 24"><path d="M16 3H8L6 7h12l-2-4zM3 7h18v11a3 3 0 01-3 3H6a3 3 0 01-3-3V7z"/></svg>
                  <span>Locação</span>
              </Link>
              <Link to="/guias" className="nav-item">
                  <svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>
                  <span>Guias</span>
              </Link>
              <Link to="/regras" className="nav-item">
                  <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                  <span>Regras</span>
              </Link>
              <Link to="/cardapio" className="nav-item">
                  <svg viewBox="0 0 24 24"><path d="M18 8v12M15 20h6M5 4h5v12H5zm13 0h3"/></svg>
                  <span>Cardápio</span>
              </Link>
              <Link to="/loja" className="nav-item">
                  <svg viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4H6zM3 6h18M16 10a4 4 0 01-8 0"/></svg>
                  <span>Loja</span>
              </Link>
          </nav>

          <div className="flex items-center gap-4">
              <div className="relative hidden lg:block" ref={membrosRef}>
                  <button onClick={() => setMembrosDropdownOpen(!membrosDropdownOpen)} className="flex items-center gap-2 text-gray-400 hover:text-[#ff4d00] transition-colors" title="Área do Cliente">
                      <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                      <span className="font-oswald uppercase tracking-widest text-xs">Membros</span>
                  </button>
                  {membrosDropdownOpen && (
                      <div className="absolute top-full right-0 mt-4 w-48 bg-[#0a0a0a] border border-[#ff4d00]/30 shadow-[0_0_15px_rgba(255,77,0,0.1)] py-2 z-50 flex flex-col">
                          <button onClick={handleMembroGoogle} className="text-left px-4 py-3 text-sm text-gray-300 hover:text-white hover:bg-white/5 font-barlow tracking-wide flex items-center justify-between group">
                              Logar com Google
                              <i className="ph ph-arrow-right text-[#ff4d00] opacity-0 group-hover:opacity-100 transition-opacity"></i>
                          </button>
                          <button onClick={handleMembroCode} className="text-left px-4 py-3 text-sm text-gray-300 hover:text-white hover:bg-white/5 font-barlow tracking-wide border-t border-white/5 flex items-center justify-between group">
                              Logar com E-mail
                              <i className="ph ph-arrow-right text-[#ff4d00] opacity-0 group-hover:opacity-100 transition-opacity"></i>
                          </button>
                      </div>
                  )}
              </div>
              
              <div className="relative hidden lg:block" ref={painelRef}>
                  <button onClick={() => setPainelDropdownOpen(!painelDropdownOpen)} className="flex items-center gap-2 text-gray-400 hover:text-[#ff4d00] transition-colors" title="Painel Interno">
                      <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                      <span className="font-oswald uppercase tracking-widest text-xs">Painel</span>
                  </button>
                  {painelDropdownOpen && (
                      <div className="absolute top-full right-0 mt-4 w-40 bg-[#0a0a0a] border border-[#ff4d00]/30 shadow-[0_0_15px_rgba(255,77,0,0.1)] py-2 z-50 flex flex-col">
                          <button onClick={handlePainelLogin} className="text-left px-4 py-3 text-sm text-gray-300 hover:text-white hover:bg-white/5 font-barlow tracking-wide flex items-center justify-between group">
                              Acessar Painel
                              <i className="ph ph-arrow-right text-[#ff4d00] opacity-0 group-hover:opacity-100 transition-opacity"></i>
                          </button>
                      </div>
                  )}
              </div>
              <div className={`menu-toggle ${mobileMenuOpen ? 'active' : ''}`} id="mobile-toggle" onClick={toggleMenu}>
                  <span></span><span></span><span></span>
              </div>
          </div>
      </header>

      <div className={`overlay ${mobileMenuOpen ? 'active' : 'hidden'}`} id="overlay" onClick={toggleMenu}></div>
      
      <nav className={`rg-nav-mobile ${mobileMenuOpen ? 'active' : ''}`} id="mobile-menu">
          <button onClick={toggleMenu} className="absolute top-5 right-5 text-gray-400 hover:text-[#ff4d00] transition-colors p-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"></path></svg>
          </button>
          <div className="flex gap-6 mb-4 items-center justify-end w-full relative">
              <div className="relative">
                 <button onClick={() => setMembrosDropdownOpen(!membrosDropdownOpen)} className="flex items-center justify-center p-2 rounded-full bg-white/5 text-gray-300 hover:text-[#ff4d00] hover:bg-[#ff4d00]/10 transition-all" title="Membros">
                     <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                 </button>
                 {membrosDropdownOpen && (
                     <div className="absolute top-full right-0 mt-2 w-48 bg-[#0a0a0a] border border-[#ff4d00]/30 shadow-[0_0_15px_rgba(255,77,0,0.1)] py-2 z-50 flex flex-col">
                         <button onClick={handleMembroGoogle} className="text-left px-4 py-3 text-sm text-gray-300 hover:text-white hover:bg-white/5 font-barlow tracking-wide flex items-center justify-between group">
                             Logar com Google
                             <i className="ph ph-arrow-right text-[#ff4d00] opacity-0 group-hover:opacity-100 transition-opacity"></i>
                         </button>
                         <button onClick={handleMembroCode} className="text-left px-4 py-3 text-sm text-gray-300 hover:text-white hover:bg-white/5 font-barlow tracking-wide border-t border-white/5 flex items-center justify-between group">
                             Logar com E-mail
                             <i className="ph ph-arrow-right text-[#ff4d00] opacity-0 group-hover:opacity-100 transition-opacity"></i>
                         </button>
                     </div>
                 )}
              </div>
              <div className="relative">
                 <button onClick={() => setPainelDropdownOpen(!painelDropdownOpen)} className="flex items-center justify-center p-2 rounded-full bg-white/5 text-gray-500 hover:text-[#ff4d00] hover:bg-[#ff4d00]/10 transition-all" title="Painel Adm">
                     <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                 </button>
                 {painelDropdownOpen && (
                     <div className="absolute top-full right-0 mt-2 w-40 bg-[#0a0a0a] border border-[#ff4d00]/30 shadow-[0_0_15px_rgba(255,77,0,0.1)] py-2 z-50 flex flex-col">
                         <button onClick={handlePainelLogin} className="text-left px-4 py-3 text-sm text-gray-300 hover:text-white hover:bg-white/5 font-barlow tracking-wide flex items-center justify-between group">
                             Acessar Painel
                             <i className="ph ph-arrow-right text-[#ff4d00] opacity-0 group-hover:opacity-100 transition-opacity"></i>
                         </button>
                     </div>
                 )}
              </div>
          </div>
          <Link to="/sobre" className="nav-item text-right justify-end w-full" onClick={toggleMenu}>Sobre</Link>
          <Link to="/galeria" className="nav-item text-right justify-end w-full" onClick={toggleMenu}>Galeria</Link>
          <Link to="/agenda" className="nav-item text-right justify-end w-full" onClick={toggleMenu}>Agenda</Link>
          <Link to="/locacao" className="nav-item text-right justify-end w-full" onClick={toggleMenu}>Locação</Link>
          <Link to="/guias" className="nav-item text-right justify-end w-full" onClick={toggleMenu}>Guias</Link>
          <Link to="/regras" className="nav-item text-right justify-end w-full" onClick={toggleMenu}>Regras</Link>
          <Link to="/cardapio" className="nav-item text-right justify-end w-full" onClick={toggleMenu}>Cardápio</Link>
          <Link to="/loja" className="nav-item text-right justify-end w-full" onClick={toggleMenu}>Loja</Link>
      </nav>
    </>
  );
}
