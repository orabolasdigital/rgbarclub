import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useWhatsApp } from '../../hooks/useWhatsApp';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck, Spiral } from '@phosphor-icons/react';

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
      { id: '2', type: 'instagram', link: 'https://www.instagram.com/rgbarclubleathers' },
      { id: '3', type: 'twitter', link: 'https://x.com/rgbarclub' },
      { id: '4', type: 'facebook', link: 'https://www.facebook.com/rgbarclubleatherss' },
      { id: '5', type: 'google', link: 'https://g.page/r/Cb9UOnX4uUusEAE/review' }
  ];

  const socials = rawSocials.map((s: any) => {
    if (s.type === 'whatsapp') {
      return { ...s, link: 'https://wa.me/5511925256659' };
    }
    if (s.type === 'instagram') {
      return { ...s, link: 'https://www.instagram.com/rgbarclubleathers' };
    }
    if (s.type === 'twitter' || s.type === 'x') {
      return { ...s, link: 'https://x.com/rgbarclub' };
    }
    if (s.type === 'facebook') {
      return { ...s, link: 'https://www.facebook.com/rgbarclubleatherss' };
    }
    if (s.type === 'google') {
      return { ...s, link: 'https://g.page/r/Cb9UOnX4uUusEAE/review' };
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

  const NEW_HOURS = 'Segunda-feira: Fechado\nTerça-feira: Fechado\nQuarta-feira: 18:00–23:00\nQuinta-feira: 18:00–23:00\nSexta-feira: 18:00–23:00\nSábado: 18:00–02:00\nDomingo: 18:00–23:00';
  const NEW_ADDRESS = 'RG Bar Club\nR. Rio Grande, 33 - Vila Mariana, São Paulo - SP, 04018-000\n(11) 92525-6659';
  const NEW_EMAIL = 'rgbarclubleather@gmail.com';

  const isOldHours = (h: string) => !h || h.includes('FECHADO - SEG. TER.') || h.includes('SEG / TER: FECHADO');
  const isOldAddress = (a: string) => !a || a.includes('RUA RIO GRANDE, 33') || a.includes('PRÓXIMO METRÔ');
  const isOldEmail = (e: string) => !e || e.includes('rgbarclub33@gmail.com') || e.includes('rgbarclubx@gmail.com');

  const hoursText = isOldHours(config?.footerHoursText) ? NEW_HOURS : config.footerHoursText;
  const hoursWarning = config?.footerHoursWarning || '*Entrada permitida até 1h antes do fechamento.';
  const email = isOldEmail(config?.footerEmail) ? NEW_EMAIL : config.footerEmail;
  const address = isOldAddress(config?.footerAddress) ? NEW_ADDRESS : config.footerAddress;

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

  const schemaOrg = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": "RG Bar Club",
    "image": "https://static.wixstatic.com/media/02c8e0_c90f85f3ee824087b9ceecf8f898c700~mv2.png",
    "@id": "https://rgbarclub.com.br",
    "url": "https://rgbarclub.com.br",
    "telephone": "+5511925256659",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "R. Rio Grande, 33",
      "addressLocality": "São Paulo",
      "addressRegion": "SP",
      "postalCode": "04018-000",
      "addressCountry": "BR"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": -23.5855018,
      "longitude": -46.6397223
    },
    "openingHoursSpecification": [
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Wednesday", "Thursday", "Friday", "Sunday"],
        "opens": "18:00",
        "closes": "23:00"
      },
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": "Saturday",
        "opens": "18:00",
        "closes": "02:00"
      }
    ],
    "sameAs": [
      "https://www.instagram.com/rgbarclubleathers",
      "https://www.facebook.com/rgbarclubleatherss",
      "https://x.com/rgbarclub"
    ]
  };

  return (
    <footer className="relative pt-1 border-t-0 pb-20 md:pb-0">
        <script type="application/ld+json">
          {JSON.stringify(schemaOrg)}
        </script>
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-[#ff4d00] to-[#ff9b0d] opacity-50 shadow-[0_0_10px_rgba(255,77,0,0.5)]"></div>
        <div className="footer-top flex flex-col items-center text-center pb-2 md:pb-8 border-b border-white/5 w-full gap-4 md:gap-6 mt-2 md:mt-0">
            <div className="footer-brand-area flex flex-col items-center gap-4 w-full pt-4 md:pt-0">
                <Link to="/" aria-label="Página Inicial RG Bar Club">
                    <img src={logoUrl} alt="RG Bar Club Logo" className="footer-logo max-w-[80px]" width="80" height="80" loading="lazy" decoding="async" />
                </Link>
                <p className="disclaimer-text max-w-lg mx-auto text-center text-gray-300 text-xs md:text-sm whitespace-pre-line px-4">
                    {descText}
                </p>
            </div>

            <div className="social-icons flex gap-4 justify-center w-full mt-1 md:mt-2 flex-wrap">
                {socials.map((s: any, idx: number) => (
                    <a key={idx} href={s.link} target="_blank" rel="noreferrer" className="social-icon" aria-label={`Rede social ${s.type}`}>
                        {renderSocialIcon(s.type)}
                    </a>
                ))}
            </div>
        </div>

        <div className="w-full max-w-7xl mx-auto flex flex-col md:grid md:grid-cols-5 gap-4 md:gap-6 mb-8 md:mb-10 text-center md:text-left pt-2 md:pt-6">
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

            <div className="flex flex-col col-politicas justify-center items-center md:items-start text-center md:text-left border-b border-white/5 md:border-none pb-4 md:pb-0">
                <h4 className="font-barlow text-gray-500 uppercase flex items-center justify-center md:justify-start gap-2 tracking-widest font-bold border-b border-white/5 md:border-b-0 pb-2 mb-3 md:mb-4"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg> {col3Title}</h4>
                <ul className="list-none space-y-2">
                    {renderLinks(col3Links)}
                </ul>
            </div>

            <div className="flex flex-col col-horarios justify-center items-center md:items-start text-center md:text-left border-b border-white/5 md:border-none pb-4 md:pb-0">
                <h4 className="font-barlow text-gray-500 uppercase flex items-center justify-center md:justify-start gap-2 tracking-widest font-bold border-b border-white/5 md:border-b-0 pb-2 mb-3 md:mb-4"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg> Horários</h4>
                <div className="text-gray-300 leading-relaxed uppercase space-y-1">
                    {hoursText.split('\n').map((line: string, i: number) => <React.Fragment key={i}><span className="block">{line}</span></React.Fragment>)}
                    {hoursWarning && (
                        <strong className="mt-3 block text-rg-orange text-[11px] leading-tight">{hoursWarning}</strong>
                    )}
                </div>
            </div>

            <div className="flex flex-col col-onde-estamos justify-center items-center md:items-start text-center md:text-left pt-2 md:pt-0">
                <h4 className="font-barlow text-gray-500 uppercase flex items-center justify-center md:justify-start gap-2 tracking-widest font-bold border-b border-white/5 md:border-b-0 pb-2 mb-3 md:mb-4"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg> Onde Estamos</h4>
                <div className="mb-4">
                    <a href={`mailto:${email}`} className="text-gray-300 hover:text-rg-orange transition-colors lowercase">{email}</a>
                </div>
                <div className="text-gray-300 leading-relaxed space-y-1 text-sm md:text-base">
                    {address.split('\n').map((line: string, i: number) => <React.Fragment key={i}><span className="block">{line}</span></React.Fragment>)}
                </div>
            </div>
        </div>

        <div className="copyright text-center py-4 md:py-6 flex flex-col items-center border-t border-white/5">
            <p className="font-barlow text-gray-400 text-xs md:text-sm px-2 font-medium">TODOS OS DIREITOS RESERVADOS PARA RG BAR CLUB © {new Date().getFullYear()}</p>
            <p className="font-barlow text-gray-500 text-[10px] md:text-xs max-w-2xl px-4 mt-1">
               Este site e seu conteúdo são protegidos por direitos autorais e mecanismos de segurança. Reprodução não autorizada sujeita-se às medidas legais aplicáveis.
            </p>
            <a href="https://www.orabolasdigital.com" target="_blank" rel="noreferrer" className="mt-4 flex opacity-40 hover:opacity-100 transition-all duration-500 grayscale hover:grayscale-0">
                   <img src="/images/@rgbarclub-geral-c854629dfb254da99b483fbb44330349.webp" alt="Orabolas Digital" className="h-[20px] object-contain" />
            </a>
        </div>

        <div className="border-t border-white/5 py-3.5 px-4 bg-black/40">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-gray-500 text-[11px] md:text-xs font-barlow tracking-wider">
                <div className="flex items-center gap-2 text-center md:text-left">
                    <ShieldCheck size={16} weight="bold" className="text-gray-400 shrink-0" />
                    <span>Site protegido contra cópia e uso indevido de conteúdo. Reprodução proibida (Lei Federal nº 9.610/1998).</span>
                </div>
                <div className="flex items-center gap-2 text-center md:text-right">
                    <Spiral size={16} weight="bold" className="text-gray-400 shrink-0" />
                    <span>
                        Desenvolvido por{' '}
                        <a 
                            href="https://www.orabolasdigital.com" 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="text-gray-400 hover:text-rg-orange underline underline-offset-2 transition-colors inline"
                        >
                            @orabolasdigital
                        </a>{' '}
                        com estratégia humana e IA. Propriedade intelectual protegida.
                    </span>
                </div>
            </div>
        </div>
    </footer>
  );
}

