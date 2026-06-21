import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useWhatsApp } from '../../hooks/useWhatsApp';

export function Footer() {
  const [config, setConfig] = useState<any>(null);
  const { config: wppConfig } = useWhatsApp();
  const centralNumber = wppConfig?.centralNumber || '5511925256659';

  useEffect(() => {
    async function loadConfig() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'home_config'));
        if (snap.exists()) {
          setConfig(snap.data());
        }
      } catch (e) {
        console.error("Erro ao carregar footer:", e);
      }
    }
    loadConfig();
  }, []);

  const logoUrl = config?.footerLogo || "https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png";

  const descText = config?.footerText || "🔥 RG Bar Club | Referência internacional em São Paulo como bar naturista e clube fetichista masculino para homens maiores de 18 anos que se relacionam com homens.";
  
  const rawSocials = config?.footerSocials || [
      { id: '1', type: 'whatsapp', link: 'https://wa.me/5511925256659' },
      { id: '2', type: 'instagram', link: 'https://www.instagram.com/rgbarclubx' },
      { id: '3', type: 'twitter', link: 'https://x.com/rgbarclub' },
      { id: '4', type: 'facebook', link: 'https://www.facebook.com/rgbarclubx' },
      { id: '5', type: 'google', link: 'https://g.page/r/Cb9UOnX4uUusEAE/review' }
  ];

  const socials = rawSocials.map((s: any) => {
    if (s.type === 'whatsapp' && centralNumber) {
      const cleanNum = centralNumber.replace(/\D/g, '');
      return { ...s, link: `https://wa.me/${cleanNum}` };
    }
    return s;
  });

  const col1Title = config?.footerCol1Title || 'Institucional';
  const col1Links = config?.footerCol1Links || [
      { id: '1', name: 'Sobre', url: '/sobre' },
      { id: '2', name: 'Galeria', url: '/galeria' },
      { id: '3', name: 'Agenda', url: '/agenda' },
      { id: '4', name: 'Locação', url: '/locacao' },
      { id: '5', name: 'Regras', url: '/regras' }
  ];

  const col2Title = config?.footerCol2Title || 'Conteúdo';
  const col2Links = config?.footerCol2Links || [
      { id: '1', name: 'Guias / FAQ', url: '/guias' },
      { id: '2', name: 'Cardápio', url: '/cardapio' },
      { id: '3', name: 'Combos', url: '/cardapio' },
      { id: '4', name: 'Loja', url: '/loja' },
      { id: '5', name: 'Toys', url: '/toys' }
  ];

  const col3Title = config?.footerCol3Title || 'Políticas';
  const col3Links = config?.footerCol3Links || [
      { id: '1', name: 'Primeira Vez', url: '/voucher' },
      { id: '2', name: 'Membros', url: '/membros' },
      { id: '3', name: 'Compras e Reservas', url: '/politicas' },
      { id: '4', name: 'Termos e Privacidade', url: '/privacidade' }
  ];

  const hoursText = config?.footerHoursText || 'SEG / TER: FECHADO\nQUA / QUI / SEX / DOM: 18H - 23H\nSÁBADO: 18H - 02H';
  const hoursWarning = config?.footerHoursWarning || '*Entrada permitida até 1h antes do fechamento.';
  const email = config?.footerEmail || 'rgbarclubx@gmail.com';
  const address = config?.footerAddress || 'RUA RIO GRANDE, 33\nVILA MARIANA | SP\n(PRÓXIMO METRÔ ANA ROSA)';

  const renderSocialIcon = (type: string) => {
      const lower = type.toLowerCase();
      if (lower === 'whatsapp') return <i className="ph ph-whatsapp-logo" style={{ fontSize: "22px" }}></i>;
      if (lower === 'instagram') return <i className="ph ph-instagram-logo" style={{ fontSize: "22px" }}></i>;
      if (lower === 'twitter' || lower === 'x') return <i className="ph ph-twitter-logo" style={{ fontSize: "22px" }}></i>;
      if (lower === 'facebook') return <i className="ph ph-facebook-logo" style={{ fontSize: "22px" }}></i>;
      if (lower === 'youtube') return <i className="ph ph-youtube-logo" style={{ fontSize: "22px" }}></i>;
      if (lower === 'tiktok') return <i className="ph ph-tiktok-logo" style={{ fontSize: "22px" }}></i>;
      if (lower === 'google') return <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.945 11a9 9 0 1 1 -3.284 -5.997l-2.655 2.392a5.5 5.5 0 1 0 2.119 3.605h-4.125v-3h7.945z"></path></svg>;
      return <i className="ph ph-link" style={{ fontSize: "22px" }}></i>;
  };

  const renderLinks = (links: any[]) => {
      return links.map((link: any, i: number) => {
          const isExternal = link.url.startsWith('http');
          if (isExternal) {
              return <li key={i}><a href={link.url} target="_blank" rel="noreferrer">{link.name}</a></li>;
          }
          return <li key={i}><Link to={link.url}>{link.name}</Link></li>;
      });
  };

    return (
    <footer className="relative pt-1 border-t-0">
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-[#ff4d00] to-[#ff9b0d] opacity-50 shadow-[0_0_10px_rgba(255,77,0,0.5)]"></div>
        <div className="footer-top flex flex-col items-center text-center pb-4 md:pb-8 border-b border-white/5 w-full gap-4 md:gap-6">
            <div className="footer-brand-area flex flex-col items-center gap-4 w-full">
                <Link to="/" aria-label="Página Inicial">
                    <img src={logoUrl} alt="RG Bar Club Logo" className="footer-logo max-w-[80px]"  />
                </Link>
                <p className="disclaimer-text max-w-lg mx-auto text-center text-gray-300 text-xs md:text-sm whitespace-pre-line px-4">
                    {descText}
                </p>
            </div>

            <div className="social-icons flex gap-4 justify-center w-full mt-2 flex-wrap">
                {socials.map((s: any, idx: number) => (
                    <a key={idx} href={s.link} target="_blank" rel="noreferrer" className="social-icon" aria-label={s.type}>
                        {renderSocialIcon(s.type)}
                    </a>
                ))}
            </div>
        </div>

        <div className="w-full max-w-7xl mx-auto flex flex-col md:grid md:grid-cols-5 gap-4 md:gap-6 mb-10 text-center md:text-left pt-4 md:pt-6">
            <div className="hidden md:flex flex-col col-institucional">
                <h4 className="font-barlow text-gray-500 uppercase flex items-center justify-start gap-2 tracking-widest font-bold border-b border-white/5 pb-2 mb-4"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg> {col1Title}</h4>
                <ul className="list-none space-y-2">
                    {renderLinks(col1Links)}
                </ul>
            </div>

            <div className="hidden md:flex flex-col col-conteudo">
                <h4 className="font-barlow text-gray-500 uppercase flex items-center justify-start gap-2 tracking-widest font-bold border-b border-white/5 pb-2 mb-4"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg> {col2Title}</h4>
                <ul className="list-none space-y-2">
                    {renderLinks(col2Links)}
                </ul>
            </div>

            <div className="flex flex-col col-politicas justify-center items-center md:items-start text-center md:text-left border-b border-white/5 md:border-none pb-6 md:pb-0">
                <h4 className="font-barlow text-gray-500 uppercase flex items-center justify-center md:justify-start gap-2 tracking-widest font-bold border-b border-white/5 md:border-b-0 pb-2 mb-4"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg> {col3Title}</h4>
                <ul className="list-none space-y-2">
                    {renderLinks(col3Links)}
                </ul>
            </div>

            <div className="flex flex-col col-horarios justify-center items-center md:items-start text-center md:text-left border-b border-white/5 md:border-none pb-6 md:pb-0">
                <h4 className="font-barlow text-gray-500 uppercase flex items-center justify-center md:justify-start gap-2 tracking-widest font-bold border-b border-white/5 md:border-b-0 pb-2 mb-4"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg> Horários</h4>
                <div className="text-gray-300 leading-relaxed uppercase space-y-1">
                    {hoursText.split('\n').map((line: string, i: number) => <React.Fragment key={i}><span className="block">{line}</span></React.Fragment>)}
                    {hoursWarning && (
                        <strong className="mt-3 block text-[#ff4d00] text-[11px] leading-tight">{hoursWarning}</strong>
                    )}
                </div>
            </div>

            <div className="flex flex-col col-onde-estamos justify-center items-center md:items-start text-center md:text-left pt-2 md:pt-0">
                <h4 className="font-barlow text-gray-500 uppercase flex items-center justify-center md:justify-start gap-2 tracking-widest font-bold border-b border-white/5 md:border-b-0 pb-2 mb-4"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg> Onde Estamos</h4>
                <div className="mb-4">
                    <a href={`mailto:${email}`} className="text-gray-300 hover:text-[#ff4d00] transition-colors lowercase">{email}</a>
                </div>
                <div className="text-gray-300 uppercase leading-relaxed space-y-1">
                    {address.split('\n').map((line: string, i: number) => <React.Fragment key={i}><span className="block">{line}</span></React.Fragment>)}
                </div>
            </div>
        </div>

        <div className="copyright text-center py-6">
            <p className="font-barlow text-gray-400 text-sm">TODOS OS DIREITOS RESERVADOS PARA RG BAR CLUB © 2024</p>
            <a href="https://www.orabolasdigital.com" target="_blank" rel="noreferrer" className="mt-4 flex flex-col md:flex-row gap-2 items-center justify-center text-[10px] md:text-[11px] uppercase font-oswald tracking-widest opacity-30 hover:opacity-100 transition-all duration-500 group grayscale hover:grayscale-0">
               <span className="text-white group-hover:text-[#FFB800] transition-colors">DESENVOLVIDO E GERENCIADO POR:</span>
               <div className="flex items-center gap-2">
                   <img src="https://static.wixstatic.com/media/02c8e0_c854629dfb254da99b483fbb44330349~mv2.png/v1/fill/w_320,h_100,al_c,q_90/orabolasdigital-logo-sem-fundo.png" alt="Logo Orabolas" className="h-[16px] object-contain group-hover:brightness-110" />
                   <span className="text-white group-hover:text-[#FFB800] transition-colors font-bold">Orabolas Digital</span>
               </div>
            </a>
        </div>
    </footer>
  );
}
