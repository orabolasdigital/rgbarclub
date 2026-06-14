import React, { useState, useEffect } from 'react';
import { BeerBottle, Brandy, Drop, Lightning, Martini, Wine, Bell, ListDashes, Fire } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { DEFAULT_MENU_DATA } from '../data/defaultMenu';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';

export function Menu() {
  const [menuCategories, setMenuCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [combosBanner, setCombosBanner] = useState<any>(null);

  useEffect(() => {
    document.title = "Cardápio | RG Bar Club";
    
    const fetchBanners = async () => {
      try {
        const docRef = doc(db, 'settings', 'page_banners');
        const snap = await getDoc(docRef);
        if (snap.exists() && snap.data().cardapio) {
          setCombosBanner(snap.data().cardapio);
        }
      } catch (e) {
        console.error("Erro ao carregar banner do cardapio", e);
      }
    };

    const fetchMenu = async () => {
      try {
        const docRef = doc(db, 'system_settings', 'menu');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists() && docSnap.data().categories && docSnap.data().categories.length > 0) {
          setMenuCategories(docSnap.data().categories);
        } else {
          setMenuCategories(DEFAULT_MENU_DATA);
        }
      } catch (error) {
        console.error("Error fetching menu:", error);
        setMenuCategories(DEFAULT_MENU_DATA);
      } finally {
        setLoading(false);
      }
    };
    fetchBanners();
    fetchMenu();
  }, []);

  const ICONS_MAP: Record<string, React.ElementType> = {
    BeerBottle: BeerBottle,
    Wine: Wine,
    Lightning: Lightning,
    Drop: Drop,
    Fire: Fire,
    Martini: Martini,
    Brandy: Brandy,
    Bell: Bell,
    ListDashes: ListDashes
  };

  const renderCombosBanner = () => {
    if (combosBanner && combosBanner.enabled === false) return null;

    const bTitle = combosBanner?.title || 'COMBOS E DRINKS AUTORAIS';
    const bText = combosBanner?.text || 'Experimente as exclusividades da nossa carta. Combos perfeitos para a sua noite e coquetéis autorais criados pelo Mestre do Bar.';
    const bButton = combosBanner?.buttonText || 'VEJA OS COMBOS';
    const bLink = combosBanner?.buttonLink || '/combos';
    const bImg = combosBanner?.bgImage || 'https://static.wixstatic.com/media/02c8e0_569ca6e10a9a426e9514fc8035ce7fae~mv2.png';

    return (
      <section className="w-full mt-16 md:mt-24">
        <div 
          className="relative group overflow-hidden border border-rg-orange/20 bg-gradient-to-b from-[#151515] to-[#0a0a0a] hover:border-rg-orange/60 transition-all duration-700 cursor-pointer shadow-[0_10px_40px_rgba(0,0,0,0.8)] hover:shadow-[0_0_60px_rgba(255,77,0,0.15)] flex flex-col items-center justify-center p-6 md:p-8 min-h-[140px]"
          onClick={() => window.location.href = bLink}
        >
          <img src={bImg} alt="Background" className="absolute inset-0 w-full h-full object-cover opacity-20 group-hover:opacity-30 transition-opacity duration-700" />
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-rg-orange/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-rg-orange/10 via-[#111]/10 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-1000 scale-150 group-hover:scale-100 pointer-events-none"></div>

          <div className="relative z-10 flex flex-col lg:flex-row items-center gap-6 lg:gap-12 w-full max-w-6xl justify-between">

            <div className="flex-grow flex flex-col text-center lg:text-left gap-3 md:gap-4">
               <div className="flex items-center justify-center lg:justify-start gap-4">
                 <div className="flex-shrink-0 relative">
                    <div className="absolute inset-0 bg-rg-orange/20 blur-xl rounded-full scale-150 group-hover:bg-rg-orange/40 transition-colors duration-700"></div>
                    <Martini 
                      size={44} 
                      weight="duotone" 
                      className="relative text-rg-orange drop-shadow-[0_0_10px_rgba(255,77,0,0.6)] group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-700 ease-out" 
                    />
                 </div>
                 <h2 className="text-2xl md:text-3xl font-oswald uppercase text-rg-orange drop-shadow-lg tracking-wider transition-colors duration-500" style={{ textShadow: '0 4px 10px rgba(0,0,0,0.8)' }}>
                    {bTitle}
                 </h2>
               </div>
               <p className="text-xs md:text-sm text-gray-300 font-barlow leading-relaxed uppercase tracking-widest max-w-3xl">
                  {bText}
               </p>
            </div>

            <div className="flex-shrink-0 origin-center group-hover:scale-105 transition-transform duration-500 mt-4 lg:mt-0">
               <button className="pointer-events-none bg-black border border-rg-orange text-rg-orange font-alfa font-medium px-8 py-5 md:px-12 md:py-6 text-sm sm:text-lg md:text-xl tracking-widest shadow-[0_0_30px_rgba(255,77,0,0.1)] rounded-none transition-all uppercase whitespace-nowrap group-hover:bg-[#ff4d00] group-hover:text-black group-hover:shadow-[0_0_30px_rgba(255,77,0,0.6)]">
                  {bButton}
               </button>
            </div>
          </div>
        </div>
      </section>
    );
  };

  return (
    <div className="w-full flex-grow flex flex-col items-center">
       
      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col items-center">
         <PromoBannerRenderer page="cardapio" position="top" />
        
        {renderCombosBanner()}
           
        {loading ? (
          <div className="w-full text-center mt-24 text-rg-orange font-barlow uppercase tracking-widest">
             Carregando cardápio...
          </div>
        ) : (
          <div className="columns-1 md:columns-2 gap-12 w-full max-w-7xl mt-16 md:mt-24">
            {menuCategories.map((cat, idx) => {
              const IconComponent = ICONS_MAP[cat.icon] || Martini;
              return (
                <div key={idx} className="w-full break-inside-avoid mb-12">
                  <div className="flex justify-center md:justify-start items-center gap-3 mb-6 border-b border-rg-orange/20 pb-4">
                     <IconComponent size={32} weight="duotone" className="text-rg-orange" />
                     <h2 className="font-barlow font-bold text-2xl md:text-3xl text-rg-orange uppercase tracking-wide">{cat.title}</h2>
                  </div>
                  <div className="flex flex-col gap-0 border border-white/5 bg-[#0a0a0a] rounded-sm overflow-hidden">
                    {cat.items && cat.items.map((item: any, itemIdx: number) => (
                      <div key={itemIdx} className="group flex flex-col p-4 border-b border-white/5 last:border-b-0 hover:bg-[#1a1a1a] transition-colors duration-300">
                        <div className="w-full flex justify-between items-baseline gap-4">
                          <h3 className="font-oswald text-base md:text-lg text-white uppercase tracking-wide group-hover:text-rg-orange transition-colors">
                            {item.name}
                          </h3>
                          <div className="flex-grow border-b border-dashed border-white/20 relative -top-1 opacity-50"></div>
                          <span className="font-oswald text-lg text-rg-orange font-bold whitespace-nowrap">
                            R$ {item.price}
                          </span>
                        </div>
                        {item.desc && (
                          <p className="font-barlow text-gray-500 text-sm mt-1 uppercase">
                            {item.desc}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <PromoBannerRenderer page="cardapio" position="bottom" />
      </div>
    </div>
  );
}
