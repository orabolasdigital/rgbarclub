import React, { useState, useEffect, useRef } from 'react';
import { CaretLeft, CaretRight, Images, ArrowSquareOut } from '@phosphor-icons/react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Link } from 'react-router-dom';

interface GallerySlide {
  image: string;
  title: string;
  category: string;
}

const FALLBACK_CLUB_IMAGES: GallerySlide[] = [
  { image: 'https://static.wixstatic.com/media/02c8e0_569ca6e10a9a426e9514fc8035ce7fae~mv2.png', title: 'Bar Social & Lounge', category: 'Bar' },
  { image: 'https://static.wixstatic.com/media/02c8e0_315abb343fa74b1dae3922ea8364d6af~mv2.png', title: 'Bar & Balcão de Bebidas', category: 'Bar' },
  { image: 'https://static.wixstatic.com/media/02c8e0_fb337c9f2d8b43b1a06fddf27a3f6fc6~mv2.png', title: 'Vestiário & Armários com Chave', category: 'Vestiário' },
  { image: 'https://static.wixstatic.com/media/02c8e0_c1dc31f8a5cd48d49a97aaac728d32ee~mv2.png', title: 'Lockers Individuais Numerados', category: 'Vestiário' },
  { image: 'https://static.wixstatic.com/media/02c8e0_0e82c4232b4d48bc998c61ba880452a1~mv2.png', title: 'Arena Hard & BDSM', category: 'Arena Hard' },
  { image: 'https://static.wixstatic.com/media/02c8e0_3011c3c7d9b8473382dd70ca4d031d9e~mv2.png', title: 'Cruzes de Santo André & Imobilização', category: 'Arena Hard' },
  { image: 'https://static.wixstatic.com/media/02c8e0_aab9a0ac7cee49f9871f231f7d1963c0~mv2.png', title: 'Arena Sling & Darkroom', category: 'Arena Sling' },
  { image: 'https://static.wixstatic.com/media/02c8e0_46ccb5b37e894dfcb2fe3780c4e89daf~mv2.png', title: 'Estrutura Suspensa do Sling', category: 'Arena Sling' },
  { image: 'https://static.wixstatic.com/media/02c8e0_e6ce056eb2e4436ebc1e75ce08a02cd3~mv2.png', title: 'Corredor PIS & Duchas', category: 'Corredor PIS' },
  { image: 'https://static.wixstatic.com/media/02c8e0_d9ef7ebad6824d78aa37470068e725db~mv2.png', title: 'Corredor GRIDE & Cabines', category: 'Corredor GRIDE' },
  { image: 'https://static.wixstatic.com/media/02c8e0_baec63469d9944b18e3b186e895a8355~mv2.png', title: 'Lounge Privê', category: 'Lounge Privê' },
  { image: 'https://static.wixstatic.com/media/02c8e0_1c69752008da4d7881259c144517fb82~mv2.png', title: 'Recepção Discreta', category: 'Recepção' },
  { image: 'https://static.wixstatic.com/media/02c8e0_8ae87e6a29f241dd8404b42d4bea499f~mv2.png', title: 'Entrada na Vila Mariana', category: 'Entrada' }
];

export function ClubGalleryCarousel() {
  const [slides, setSlides] = useState<GallerySlide[]>(FALLBACK_CLUB_IMAGES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const thumbnailScrollRef = useRef<HTMLDivElement>(null);

  // Carregar imagens oficiais da Galeria via Firestore
  useEffect(() => {
    let isMounted = true;
    async function fetchGalleryImages() {
      try {
        const docRef = doc(db, 'settings', 'gallery_config');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists() && isMounted) {
          const data = docSnap.data();
          const excludeTerms = ["xvideos", "x vídeos", "x videos", "twitter", "instagram", "facebook", "do x", "rg no x", "x e "];
          const filteredCategories = (data.categories || []).filter((cat: any) => {
            const titleLow = (cat.title || '').toLowerCase();
            return !excludeTerms.some(term => titleLow.includes(term));
          });

          const items: GallerySlide[] = filteredCategories.flatMap((cat: any) =>
            (cat.items || [])
              .filter((i: any) => i.image && !i.link)
              .map((i: any) => ({
                image: i.image,
                title: i.title || cat.title || 'Estrutura RG Bar Club',
                category: cat.title || 'Espaço'
              }))
          );

          if (items.length > 0) {
            setSlides(items);
          }
        }
      } catch (err) {
        console.warn("Usando fotos padrão da galeria para o carrossel:", err);
      }
    }
    fetchGalleryImages();
    return () => { isMounted = false; };
  }, []);

  // Avanço automático a cada 5 segundos quando não estiver com o mouse em cima
  useEffect(() => {
    if (isHovered || slides.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [isHovered, slides.length]);

  // Centralizar o thumbnail ativo no scroll horizontal (SEM rolar a página principal)
  useEffect(() => {
    if (!thumbnailScrollRef.current) return;
    const container = thumbnailScrollRef.current;
    const activeThumb = container.children[currentIndex] as HTMLElement | undefined;
    if (activeThumb) {
      const targetLeft = activeThumb.offsetLeft - (container.clientWidth / 2) + (activeThumb.clientWidth / 2);
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }, [currentIndex]);

  const handlePrev = () => {
    setCurrentIndex(prev => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex(prev => (prev + 1) % slides.length);
  };

  // Suporte a swipe no mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 50) {
      handleNext();
    } else if (diff < -50) {
      handlePrev();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  if (slides.length === 0) return null;

  const current = slides[currentIndex];

  return (
    <div 
      className="w-full my-10 rounded-2xl bg-[#090909] border border-[#ff4d00]/30 shadow-[0_4px_30px_rgba(255,77,0,0.18)] overflow-hidden"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Cabeçalho do Carrossel */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10 bg-black/60">
        <div className="flex items-center gap-2">
          <Images size={22} className="text-[#ff4d00]" weight="duotone" />
          <span className="font-alfa text-base sm:text-lg text-white uppercase tracking-wide">
            Fotos Oficiais da Estrutura
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-oswald text-xs uppercase tracking-widest text-gray-400 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
            {currentIndex + 1} de {slides.length} fotos
          </span>
          <Link 
            to="/galeria" 
            className="flex items-center gap-1.5 text-xs font-oswald uppercase tracking-wider text-[#ff4d00] hover:text-white transition-colors"
          >
            <span>Galeria Completa</span>
            <ArrowSquareOut size={14} />
          </Link>
        </div>
      </div>

      {/* Slide Principal */}
      <div 
        className="relative w-full aspect-[16/9] sm:aspect-[21/10] bg-black flex items-center justify-center overflow-hidden select-none cursor-pointer group"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={handleNext}
      >
        <img 
          src={current.image} 
          alt={current.title} 
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />

        {/* Gradiente Inferior e Superior para Legibilidade */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent pointer-events-none" />

        {/* Rótulo e Título da Foto */}
        <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 pointer-events-none flex flex-col gap-1.5">
          <span className="inline-block w-fit font-oswald text-xs uppercase tracking-widest px-2.5 py-1 rounded bg-[#ff4d00] text-black font-bold">
            {current.category}
          </span>
          <h3 className="font-alfa text-xl sm:text-2xl text-white uppercase tracking-tight drop-shadow-md">
            {current.title}
          </h3>
        </div>

        {/* Botão Anterior */}
        <button 
          type="button"
          onClick={(e) => { e.stopPropagation(); handlePrev(); }}
          className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/70 hover:bg-[#ff4d00] text-white hover:text-black border border-white/20 hover:border-[#ff4d00] flex items-center justify-center transition-all duration-200 shadow-lg active:scale-95"
          title="Foto anterior"
        >
          <CaretLeft size={22} weight="bold" />
        </button>

        {/* Botão Próximo */}
        <button 
          type="button"
          onClick={(e) => { e.stopPropagation(); handleNext(); }}
          className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/70 hover:bg-[#ff4d00] text-white hover:text-black border border-white/20 hover:border-[#ff4d00] flex items-center justify-center transition-all duration-200 shadow-lg active:scale-95"
          title="Próxima foto"
        >
          <CaretRight size={22} weight="bold" />
        </button>
      </div>

      {/* Faixa de Miniaturas (Thumbnails Strip) */}
      <div 
        ref={thumbnailScrollRef}
        className="flex items-center gap-2 p-3 overflow-x-auto bg-[#050505] border-t border-white/10 custom-scrollbar scroll-smooth"
      >
        {slides.map((slide, idx) => {
          const isActive = idx === currentIndex;
          return (
            <button
              key={`${slide.image}-${idx}`}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`relative flex-shrink-0 w-16 h-12 sm:w-20 sm:h-14 rounded-lg overflow-hidden border-2 transition-all duration-200 ${
                isActive 
                  ? 'border-[#ff4d00] shadow-[0_0_12px_#ff4d00] scale-105 opacity-100' 
                  : 'border-white/10 opacity-50 hover:opacity-100 hover:border-white/40'
              }`}
              title={slide.title}
            >
              <img 
                src={slide.image} 
                alt={slide.title} 
                className="w-full h-full object-cover" 
                loading="lazy"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
