import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface PageBannerConfig {
  enabled: boolean;
  title: string;
  text: string;
  icon: string;
  bgImage: string;
  borderColor: string;
  buttonText: string;
  buttonLink: string;
  position: 'top' | 'bottom';
}

interface PromoBannerRendererProps {
  page: string;
  position: 'top' | 'bottom';
}

export function PromoBannerRenderer({ page, position }: PromoBannerRendererProps) {
  const [banner, setBanner] = useState<PageBannerConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBanner() {
      try {
        const docRef = doc(db, 'settings', 'page_banners');
        const snap = await getDoc(docRef);
        let config: PageBannerConfig | null = null;
        
        if (snap.exists() && snap.data()[page]) {
          config = snap.data()[page] as PageBannerConfig;
        } else if (page === 'toys') {
          config = {
            enabled: true,
            title: 'Tradicional Bazar Leather',
            text: 'Venda, troca e garimpo de peças exclusivas, vestuários fetiche e acessórios de couro em nosso clube. Ocorre toda 3ª sexta-feira do mês no evento All Leather.',
            icon: '🖤',
            bgImage: '',
            borderColor: '#a855f7',
            buttonText: 'VER AGENDA COMPLETA',
            buttonLink: '/agenda',
            position: 'top'
          };
        }
        
        setBanner(config);
      } catch (e) {
        console.error('Erro ao carregar banner para página ' + page, e);
      } finally {
        setLoading(false);
      }
    }
    loadBanner();
  }, [page]);

  if (loading || !banner || !banner.enabled) return null;
  
  // Se a posição não bater, não exibe nesta chamada
  if (banner.position !== position) return null;

  const bgStyle = banner.bgImage 
    ? { backgroundImage: `url(${banner.bgImage})` } 
    : {};

  const borderStyle = banner.borderColor 
    ? { borderColor: banner.borderColor } 
    : { borderColor: 'rgba(255, 77, 0, 0.2)' };

  return (
    <section className="w-full mb-12 mt-6">
      <div 
        className="relative group overflow-hidden border bg-gradient-to-b from-[#151515] to-[#0a0a0a] transition-all duration-700 cursor-pointer shadow-[0_10px_40px_rgba(0,0,0,0.8)] flex flex-col items-center justify-center p-6 md:p-8 min-h-[140px]"
        style={{ ...borderStyle }}
        onClick={() => {
          if (banner.buttonLink) {
            window.location.href = banner.buttonLink;
          }
        }}
      >
        {/* Background Image with Overlay */}
        {banner.bgImage && (
          <>
            <div 
              className="absolute inset-0 bg-cover bg-center opacity-30 group-hover:opacity-40 transition-opacity duration-700"
              style={bgStyle}
            />
            <div className="absolute inset-0 bg-black/40 z-0 pointer-events-none" />
          </>
        )}

        {/* Glow Effects */}
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>

        <div className="relative z-10 flex flex-col lg:flex-row items-center gap-6 lg:gap-12 w-full max-w-6xl justify-between">
          <div className="flex-grow flex flex-col text-center lg:text-left gap-3 md:gap-4">
            <div className="flex flex-col md:flex-row items-center justify-center lg:justify-start gap-4">
              {banner.icon && (
                <div className="flex-shrink-0 relative">
                  <div className="absolute inset-0 bg-white/5 blur-xl rounded-full scale-150 group-hover:bg-white/10 transition-colors duration-700"></div>
                  <span className="relative text-3xl md:text-4xl select-none filter drop-shadow-[0_0_8px_rgba(255,255,255,0.3)] group-hover:scale-110 transition-transform duration-700 ease-out inline-block">
                    {banner.icon}
                  </span>
                </div>
              )}
              <h2 className="text-xl md:text-2xl font-oswald uppercase text-white tracking-wider transition-colors duration-500" style={{ textShadow: '0 4px 10px rgba(0,0,0,0.8)' }}>
                {banner.title}
              </h2>
            </div>
            
            {banner.text && (
              <p className="text-xs md:text-sm text-gray-400 font-barlow leading-relaxed uppercase tracking-widest max-w-3xl">
                {banner.text}
              </p>
            )}
          </div>

          {banner.buttonText && (
            <div className="flex-shrink-0 origin-center group-hover:scale-105 transition-transform duration-500 mt-4 lg:mt-0">
              <button 
                className="pointer-events-none bg-[#f22288] hover:bg-[#ff4d00] text-white font-oswald font-medium px-6 py-4 md:px-10 md:py-5 text-sm md:text-base tracking-widest shadow-[0_0_30px_rgba(242,34,136,0.25)] rounded-none transition-all uppercase whitespace-nowrap"
                style={{
                  background: 'linear-gradient(90deg, #f22288 0%, #ff5e00 100%)'
                }}
              >
                {banner.buttonText}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
