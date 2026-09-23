import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useWhatsApp } from '../../hooks/useWhatsApp';
import { 
  ShieldCheck, 
  Spiral, 
  Shield, 
  WhatsappLogo, 
  EnvelopeSimple, 
  MapPin, 
  User, 
  Star, 
  InstagramLogo, 
  FacebookLogo, 
  TwitterLogo 
} from '@phosphor-icons/react';

export function Footer() {
  const [config, setConfig] = useState<any>(null);
  const { config: wppConfig } = useWhatsApp();
  const centralNumber = wppConfig?.centralNumber || '5511926596659';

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

  const descText = config?.footerText || "Referência internacional em São Paulo como bar naturista e clube fetichista masculino para homens maiores de 18 anos que se relacionam com homens. Ambiente seguro, climatizado e com discrição absoluta.";

  const cnpj = config?.cnpj || "42.817.678/0001-01";
  const razaoSocial = config?.razaoSocial || "RG Bar Club Entretenimento Ltda.";

  const address = "Rua Rio Grande, 33 - Vila Mariana | SP (Próximo Metrô Ana Rosa)";
  const email = config?.footerEmail || "rgbarclubleather@gmail.com";
  const phoneFormatted = "(11) 92659-6659";
  const googleReviewUrl = "https://g.page/r/Cb9UOnX4uUusEAE/review";

  const handleOpenCookiePreferences = (e: React.MouseEvent) => {
    e.preventDefault();
    window.dispatchEvent(new CustomEvent('openCookiePreferences'));
  };

  const schemaOrg = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": "RG Bar Club",
    "image": "https://static.wixstatic.com/media/02c8e0_c90f85f3ee824087b9ceecf8f898c700~mv2.png",
    "@id": "https://rgbarclub.com.br",
    "url": "https://rgbarclub.com.br",
    "telephone": "+5511926596659",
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
    <footer className="relative bg-[#070707] text-gray-300 font-barlow border-t border-white/10 pb-20 md:pb-0 overflow-hidden">
      <script type="application/ld+json">
        {JSON.stringify(schemaOrg)}
      </script>

      {/* Linha de brilho superior suave */}
      <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#ff4d00] to-transparent opacity-40 shadow-[0_0_12px_rgba(255,77,0,0.4)]" />

      {/* Container Principal dos Módulos */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8">
          
          {/* ================= MÓDULO 1: MARCA, DESCRIÇÃO, CNPJ E REDES SOCIAIS (COL 1-4) ================= */}
          <div className="lg:col-span-4 flex flex-col space-y-4">
            <Link to="/" aria-label="Página Inicial RG Bar Club" className="inline-block">
              <img 
                src={logoUrl} 
                alt="RG Bar Club Logo" 
                className="h-12 md:h-14 object-contain" 
                loading="lazy" 
                decoding="async" 
              />
            </Link>

            <p className="text-gray-400 text-xs md:text-sm leading-relaxed pr-2">
              {descText}
            </p>

            {/* Card CNPJ */}
            <div className="bg-white/[0.03] border border-white/10 rounded-lg p-3.5 max-w-sm">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block">CNPJ</span>
              <span className="font-mono text-sm text-white font-bold tracking-tight block mt-0.5">{cnpj}</span>
              <span className="text-[11px] text-gray-400 block mt-0.5">{razaoSocial}</span>
            </div>

            {/* Badges de Redes Sociais em Pills com Ícones e Textos Laranjas */}
            <div className="flex flex-wrap gap-2 pt-1">
              <a 
                href="https://www.facebook.com/rgbarclubleatherss" 
                target="_blank" 
                rel="noreferrer" 
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#ff4d00]/5 border border-[#ff4d00]/30 text-xs text-rg-orange hover:bg-[#ff4d00]/15 hover:border-rg-orange transition-all duration-300 font-medium"
                aria-label="Facebook do RG Bar Club"
              >
                <FacebookLogo size={15} weight="regular" className="text-rg-orange shrink-0" />
                <span>/rgbarclubleatherss</span>
              </a>

              <a 
                href="https://www.instagram.com/rgbarclubleathers" 
                target="_blank" 
                rel="noreferrer" 
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#ff4d00]/5 border border-[#ff4d00]/30 text-xs text-rg-orange hover:bg-[#ff4d00]/15 hover:border-rg-orange transition-all duration-300 font-medium"
                aria-label="Instagram do RG Bar Club"
              >
                <InstagramLogo size={15} weight="regular" className="text-rg-orange shrink-0" />
                <span>@rgbarclubleathers</span>
              </a>

              <a 
                href="https://x.com/rgbarclub" 
                target="_blank" 
                rel="noreferrer" 
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#ff4d00]/5 border border-[#ff4d00]/30 text-xs text-rg-orange hover:bg-[#ff4d00]/15 hover:border-rg-orange transition-all duration-300 font-medium"
                aria-label="Twitter / X do RG Bar Club"
              >
                <TwitterLogo size={15} weight="regular" className="text-rg-orange shrink-0" />
                <span>@rgbarclub</span>
              </a>
            </div>
          </div>

          {/* ================= MÓDULO CENTRAL: NAVEGAÇÃO + SERVIÇOS + BOX LGPD LARGURA TOTAL (COL 5-9) ================= */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              {/* Sub-coluna NAVEGAÇÃO */}
              <div className="flex flex-col">
                <h4 className="font-oswald text-xs md:text-sm uppercase font-bold text-white tracking-widest mb-4">
                  NAVEGAÇÃO
                </h4>
                <ul className="space-y-2 text-xs md:text-sm">
                  <li>
                    <Link to="/" className="flex items-center text-gray-400 hover:text-rg-orange transition-colors group">
                      <span className="text-gray-500 mr-1.5 group-hover:text-rg-orange transition-colors font-mono">&gt;</span>
                      <span>Início</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/sobre" className="flex items-center text-gray-400 hover:text-rg-orange transition-colors group">
                      <span className="text-gray-500 mr-1.5 group-hover:text-rg-orange transition-colors font-mono">&gt;</span>
                      <span>O Clube</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/agenda" className="flex items-center text-gray-400 hover:text-rg-orange transition-colors group">
                      <span className="text-gray-500 mr-1.5 group-hover:text-rg-orange transition-colors font-mono">&gt;</span>
                      <span>Agenda</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/galeria" className="flex items-center text-gray-400 hover:text-rg-orange transition-colors group">
                      <span className="text-gray-500 mr-1.5 group-hover:text-rg-orange transition-colors font-mono">&gt;</span>
                      <span>Galeria</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/regras" className="flex items-center text-gray-400 hover:text-rg-orange transition-colors group">
                      <span className="text-gray-500 mr-1.5 group-hover:text-rg-orange transition-colors font-mono">&gt;</span>
                      <span>Regras &amp; Conduta</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/voucher" className="flex items-center text-gray-400 hover:text-rg-orange transition-colors group">
                      <span className="text-gray-500 mr-1.5 group-hover:text-rg-orange transition-colors font-mono">&gt;</span>
                      <span>Comprar Voucher</span>
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Sub-coluna SERVIÇOS */}
              <div className="flex flex-col">
                <h4 className="font-oswald text-xs md:text-sm uppercase font-bold text-white tracking-widest mb-4">
                  SERVIÇOS
                </h4>
                <ul className="space-y-2 text-xs md:text-sm">
                  <li>
                    <Link to="/cardapio" className="flex items-center text-gray-400 hover:text-rg-orange transition-colors group">
                      <span className="text-gray-500 mr-1.5 group-hover:text-rg-orange transition-colors font-mono">&gt;</span>
                      <span>Cardápio</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/toys" className="flex items-center text-gray-400 hover:text-rg-orange transition-colors group">
                      <span className="text-gray-500 mr-1.5 group-hover:text-rg-orange transition-colors font-mono">&gt;</span>
                      <span>Toys</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/combos" className="flex items-center text-gray-400 hover:text-rg-orange transition-colors group">
                      <span className="text-gray-500 mr-1.5 group-hover:text-rg-orange transition-colors font-mono">&gt;</span>
                      <span>Combos</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/locacao" className="flex items-center text-gray-400 hover:text-rg-orange transition-colors group">
                      <span className="text-gray-500 mr-1.5 group-hover:text-rg-orange transition-colors font-mono">&gt;</span>
                      <span>Locação</span>
                    </Link>
                  </li>
                </ul>
              </div>

            </div>

            {/* Box Privacidade & LGPD ocupando a largura total das duas colunas */}
            <div className="mt-6 p-3.5 rounded-lg bg-white/[0.02] border border-white/10 w-full">
              <div className="flex items-center gap-2 text-rg-orange text-xs font-semibold mb-1">
                <Shield size={16} weight="regular" className="shrink-0 text-rg-orange" />
                <span>Privacidade &amp; LGPD</span>
              </div>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                Seus dados cadastrais e de acesso são tratados exclusivamente sob sigilo comercial e discrição.
              </p>
            </div>
          </div>

          {/* ================= MÓDULO 3: CANAIS DE ATENDIMENTO (COL 10-12) ================= */}
          <div className="lg:col-span-3 flex flex-col space-y-3.5">
            <h4 className="font-oswald text-xs md:text-sm uppercase font-bold text-white tracking-widest mb-1">
              CANAIS DE ATENDIMENTO
            </h4>

            {/* 1. Número de WhatsApp */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                <WhatsappLogo size={18} weight="regular" className="text-rg-orange" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider leading-tight">
                  NÚMERO DE WHATSAPP
                </span>
                <a 
                  href={`https://wa.me/${centralNumber.replace(/\D/g, '')}`} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="text-white text-xs md:text-sm font-semibold hover:text-rg-orange transition-colors"
                >
                  {phoneFormatted}
                </a>
              </div>
            </div>

            {/* 2. E-mail */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                <EnvelopeSimple size={18} weight="regular" className="text-rg-orange" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider leading-tight">
                  E-MAIL
                </span>
                <a 
                  href={`mailto:${email}`} 
                  className="text-white text-xs md:text-sm font-semibold hover:text-rg-orange transition-colors lowercase"
                >
                  {email}
                </a>
              </div>
            </div>

            {/* 3. Endereço */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                <MapPin size={18} weight="regular" className="text-rg-orange" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider leading-tight">
                  ENDEREÇO
                </span>
                <span className="text-gray-300 text-xs leading-relaxed">
                  {address}
                </span>
              </div>
            </div>

            {/* 4. Área de Membro */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                <User size={18} weight="regular" className="text-rg-orange" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider leading-tight">
                  ÁREA DE MEMBRO
                </span>
                <Link 
                  to="/membros" 
                  className="text-white text-xs md:text-sm font-semibold hover:text-rg-orange transition-colors"
                >
                  Acessar Clube VIP
                </Link>
              </div>
            </div>

            {/* 5. Avaliação */}
            <div className="flex items-start gap-3 pt-0.5">
              <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                <Star size={18} weight="regular" className="text-rg-orange" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider leading-tight">
                  AVALIAÇÃO
                </span>
                <a 
                  href={googleReviewUrl} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="text-white text-xs md:text-sm font-semibold hover:text-rg-orange transition-colors"
                >
                  Deixe sua avaliação
                </a>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* ================= BARRA DE COPYRIGHT E TERMOS (INTERMEDIÁRIA) ================= */}
      <div className="border-t border-white/10 py-4 px-4 bg-black/30">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-gray-400 font-barlow text-center md:text-left">
          <div>
            <span>© {new Date().getFullYear()} RG BAR CLUB – {razaoSocial} (CNPJ: {cnpj}). Atendimento exclusivo para maiores de 18 anos.</span>
          </div>
          <div className="flex items-center gap-3 text-gray-400 text-xs flex-wrap justify-center">
            <button 
              type="button"
              onClick={handleOpenCookiePreferences}
              className="hover:text-white transition-colors cursor-pointer underline underline-offset-2"
            >
              Preferências de cookies
            </button>
            <span className="text-gray-600">•</span>
            <Link to="/privacidade" className="hover:text-white transition-colors">
              Privacidade &amp; LGPD
            </Link>
            <span className="text-gray-600">•</span>
            <Link to="/politicas" className="hover:text-white transition-colors">
              Políticas do Clube
            </Link>
          </div>
        </div>
      </div>

      {/* ================= BARRA FINAL: PROTEÇÃO ANTICÓPIA E DESENVOLVEDOR (ÍCONES COLORIDOS) ================= */}
      <div className="border-t border-white/5 py-3 px-4 bg-black/60">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-gray-400 text-[11px] md:text-xs font-barlow tracking-wider">
          <div className="flex items-center gap-2 text-center md:text-left">
            <ShieldCheck size={16} weight="bold" className="text-emerald-400 shrink-0" />
            <span>Site protegido contra cópia e uso indevido de conteúdo. Reprodução proibida (Lei Federal nº 9.610/1998).</span>
          </div>
          <div className="flex items-center gap-2 text-center md:text-right">
            <Spiral size={16} weight="bold" className="text-sky-400 shrink-0" />
            <span>
              Desenvolvido por{' '}
              <a 
                href="https://www.orabolasdigital.com" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-gray-300 hover:text-rg-orange underline underline-offset-2 transition-colors inline font-medium"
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
