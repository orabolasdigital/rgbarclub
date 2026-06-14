import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Brandy, Martini, Ticket, Package, BookOpen, ArrowRight, CheckCircle, Star, StarHalf, Fire, Check } from '@phosphor-icons/react';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { DEFAULT_DRINKS_DATA, DEFAULT_COMBOS_DATA } from '../data/defaultCombos';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';

export function Combos() {
    const [drinks, setDrinks] = useState<any[]>(DEFAULT_DRINKS_DATA);
    const [combos, setCombos] = useState<any[]>(DEFAULT_COMBOS_DATA);
    const [avaliados, setAvaliados] = useState<string[]>([]);
    const [showToast, setShowToast] = useState(false);

    useEffect(() => {
        fetchCombosData();
    }, []);

    const fetchCombosData = async () => {
        try {
            const docRef = doc(db, 'system_settings', 'menu');
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                const data = docSnap.data();
                if (data.categories && Array.isArray(data.categories)) {
                    const foundCombos = data.categories.find((c: any) => c.title.toLowerCase().includes('combo'));
                    const foundDrinks = data.categories.find((c: any) => c.title.toLowerCase().includes('autorai'));
                    
                    if (foundCombos && foundCombos.items.length > 0) {
                        setCombos(foundCombos.items);
                    }
                    if (foundDrinks && foundDrinks.items.length > 0) {
                        setDrinks(foundDrinks.items);
                    }
                }
            }
        } catch (error) {
            console.error('Error fetching combos config from menu:', error);
        }
    };

    const handleAvaliar = (id: string) => {
        if (!avaliados.includes(id)) {
            setAvaliados([...avaliados, id]);
            setShowToast(true);
            setTimeout(() => setShowToast(false), 3000);
        }
    };

    const renderStars = (rating: number, isAvaliado: boolean) => {
        if (isAvaliado) {
            return (
                <div className="flex text-rg-orange text-sm md:text-base gap-0.5 shadow-[0_0_10px_rgba(255,77,0,0.5)] bg-black/50 rounded-full px-1">
                    {[1, 2, 3, 4, 5].map((_, i) => (
                        <Star key={i} weight="fill" className="animate-pulse" />
                    ))}
                </div>
            );
        }

        const stars = [];
        for (let i = 1; i <= 5; i++) {
            if (i <= rating) {
                stars.push(<Star key={i} weight="fill" />);
            } else if (i - 0.5 === rating) {
                stars.push(<StarHalf key={i} weight="fill" />);
            } else {
                stars.push(<Star key={i} />);
            }
        }
        return <div className="flex text-rg-orange text-sm md:text-base gap-0.5">{stars}</div>;
    };

    const ProductCard: React.FC<{item: any}> = ({ item }) => {
        const isAvaliado = avaliados.includes(item.id);

        return (
            <article className="bg-[#050505] border border-rg-orange/20 hover:border-rg-orange hover:shadow-[0_0_20px_rgba(255,77,0,0.2)] hover:-translate-y-1 transition-all duration-300 group flex flex-col w-full h-full">
                <div className="relative w-full aspect-square overflow-hidden bg-[#111111] border-b border-rg-orange/20">
                    {item.bestseller && (
                        <div 
                            className="absolute top-2 left-2 md:top-3 md:left-3 bg-black/80 backdrop-blur-md border border-[#ff4d00]/30 font-oswald text-[#ff4d00] text-[9px] md:text-[11px] px-2 py-0.5 md:px-3 md:py-1 flex items-center gap-1 uppercase tracking-widest z-10"
                        >
                            <Fire weight="fill" /> {item.tagLabel || 'Mais Pedido'}
                        </div>
                    )}
                    <img 
                        src={item.img} 
                        alt={item.nome} 
                        className="w-full h-full object-cover object-top filter contrast-[1.1] brightness-[0.9] group-hover:brightness-[1.1] transition-all duration-500" 
                    />
                </div>
                <div className="p-3 md:p-6 flex-1 flex flex-col justify-between">
                    <div>
                        <div className="w-full flex justify-between items-start gap-2 mb-2">
                            <h3 className="font-oswald text-sm md:text-2xl uppercase text-left text-white leading-tight">
                                {item.nome}
                            </h3>
                            <span className="font-oswald text-xs md:text-xl text-rg-orange font-bold whitespace-nowrap mt-0.5 md:mt-1">
                                {item.preco}
                            </span>
                        </div>
                        {item.itens && (
                            <p className="font-oswald text-rg-orange text-[9px] md:text-xs tracking-widest uppercase mb-2 md:mb-4 mobile-center text-center md:text-left">
                                {item.itens}
                            </p>
                        )}
                        <p className="text-gray-400 text-xs md:text-base mobile-text mb-4 md:mb-6">
                            {item.desc}
                        </p>
                    </div>

                    <div className="mt-auto pt-3 border-t border-white/5 w-full flex flex-col md:flex-row justify-between items-center gap-3 md:gap-0">
                        <div className="flex flex-col items-center md:items-start w-full md:w-auto">
                            <span className="font-oswald text-[9px] md:text-[10px] text-gray-500 uppercase tracking-widest mb-1 hidden md:block">Avaliação</span>
                            {renderStars(item.rating, isAvaliado)}
                        </div>
                        <button 
                            onClick={() => handleAvaliar(item.id)}
                            className={`w-full md:w-auto font-oswald text-[10px] md:text-xs px-2 py-1.5 md:px-3 md:py-2 uppercase transition-colors flex items-center justify-center gap-1 border
                                ${isAvaliado 
                                    ? 'border-rg-orange text-rg-orange' 
                                    : 'border-white/10 hover:border-rg-orange text-white hover:text-rg-orange'}`}
                        >
                            {isAvaliado ? <><Check weight="bold" className="text-rg-orange" /> OK</> : <><Star /> Avaliar</>}
                        </button>
                    </div>
                </div>
            </article>
        );
    };

    return (
        <div className="w-full flex-grow flex flex-col items-center pb-24 pt-32 selection:bg-rg-orange selection:text-black">
            <Helmet>
                <title>Combos e Drinks Autorais | RG Bar Club</title>
                <meta name="description" content="Conheça os nossos combos e drinks autorais." />
            </Helmet>

            <main className="w-full max-w-[1200px] mx-auto px-4 md:px-8">
                <PromoBannerRenderer page="combos" position="top" />
                
                {/* DRINKS AUTORAIS */}
                <section className="mt-8 mb-16 md:mb-24">
                    <div className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-4 border-b border-rg-orange/20 pb-4 mb-8">
                        <div className="hidden md:block">
                            <Martini size={32} weight="duotone" className="text-rg-orange" />
                        </div>
                        <h2 className="text-[#ff4d00] text-3xl font-oswald font-bold tracking-wide uppercase text-center md:text-left">Drinks Autorais</h2>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 w-full">
                        {drinks.map((drink) => (
                            <ProductCard key={drink.id} item={drink} />
                        ))}
                    </div>
                </section>

                {/* BANNER CLIENTE NOVO */}
                <section className="w-full mb-16 md:mb-24 mt-8">
                  <div 
                    className="relative group overflow-hidden border border-rg-orange/20 bg-gradient-to-b from-[#151515] to-[#0a0a0a] hover:border-rg-orange/60 transition-all duration-700 cursor-pointer shadow-[0_10px_40px_rgba(0,0,0,0.8)] hover:shadow-[0_0_60px_rgba(255,77,0,0.15)] flex flex-col items-center justify-center p-6 md:p-8 min-h-[140px]"
                    onClick={() => window.location.href = '/novo'}
                  >
                    <img src="https://static.wixstatic.com/media/02c8e0_315abb343fa74b1dae3922ea8364d6af~mv2.png" alt="Background" className="absolute inset-0 w-full h-full object-cover opacity-30 group-hover:opacity-40 transition-opacity duration-700 grayscale-[0.5]" />
                    <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-rg-orange/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-rg-orange/10 via-[#111]/10 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-1000 scale-150 group-hover:scale-100 pointer-events-none"></div>

                    <div className="relative z-10 flex flex-col lg:flex-row items-center gap-6 lg:gap-12 w-full max-w-6xl justify-between">

                      <div className="flex-grow flex flex-col text-center lg:text-left gap-3 md:gap-4">
                         <div className="flex items-center justify-center lg:justify-start gap-4">
                           <div className="flex-shrink-0 relative">
                              <div className="absolute inset-0 bg-rg-orange/20 blur-xl rounded-full scale-150 group-hover:bg-rg-orange/40 transition-colors duration-700"></div>
                              <Ticket 
                                size={44} 
                                weight="duotone" 
                                className="relative text-rg-orange drop-shadow-[0_0_10px_rgba(255,77,0,0.6)] group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-700 ease-out" 
                              />
                           </div>
                           <h2 className="text-2xl md:text-3xl font-oswald uppercase text-rg-orange drop-shadow-lg tracking-wider transition-colors duration-500 leading-tight" style={{ textShadow: '0 4px 10px rgba(0,0,0,0.8)' }}>
                              GANHE R$ 30 DE CONSUMAÇÃO
                           </h2>
                         </div>
                         <p className="text-xs md:text-sm text-gray-300 font-barlow leading-relaxed uppercase tracking-widest max-w-3xl">
                            Primeira vez no RG Bar Club? Faça seu cadastro no site e garanta um voucher de R$ 30 para gastar no bar (Válido: Qua, Qui, Sex e Dom). Entre no clima com vantagem.
                         </p>
                      </div>

                      <div className="flex-shrink-0 origin-center group-hover:scale-105 transition-transform duration-500 mt-4 lg:mt-0">
                         <button className="pointer-events-none bg-red-600 text-white font-oswald font-medium px-6 py-4 md:px-10 md:py-5 text-sm md:text-lg tracking-widest shadow-[0_0_30px_rgba(255,0,0,0.4)] rounded-none transition-all uppercase whitespace-nowrap group-hover:bg-[#ff4d00] group-hover:shadow-[0_0_30px_rgba(255,77,0,0.6)]">
                            RESGATAR VOUCHER
                         </button>
                      </div>
                    </div>
                  </div>
                </section>

                {/* COMBOS */}
                <section className="mb-16 md:mb-24">
                    <div className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-4 border-b border-rg-orange/20 pb-4 mb-8">
                        <div className="hidden md:block">
                            <Package size={32} weight="duotone" className="text-rg-orange" />
                        </div>
                        <h2 className="text-[#ff4d00] text-3xl font-oswald font-bold tracking-wide uppercase text-center md:text-left">Combos do Clube</h2>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6 w-full">
                        {combos.map((combo) => (
                            <ProductCard key={combo.id} item={combo} />
                        ))}
                    </div>
                </section>

                {/* BANNER MENU COMPLETO */}
                <section className="w-full mb-16 md:mb-24 mt-8">
                  <div 
                    className="relative group overflow-hidden border border-rg-orange/20 bg-gradient-to-b from-[#151515] to-[#0a0a0a] hover:border-rg-orange/60 transition-all duration-700 cursor-pointer shadow-[0_10px_40px_rgba(0,0,0,0.8)] hover:shadow-[0_0_60px_rgba(255,77,0,0.15)] flex flex-col items-center justify-center p-6 md:p-8 min-h-[140px]"
                    onClick={() => window.location.href = '/menu'}
                  >
                    <img src="https://static.wixstatic.com/media/02c8e0_2fb0db76e43c4895a48a66a2f3b5aa6e~mv2.png" alt="Background" className="absolute inset-0 w-full h-full object-cover opacity-20 group-hover:opacity-30 transition-opacity duration-700 grayscale-[0.8]" />
                    <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-rg-orange/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-rg-orange/10 via-[#111]/10 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-1000 scale-150 group-hover:scale-100 pointer-events-none"></div>

                    <div className="relative z-10 flex flex-col lg:flex-row items-center gap-6 lg:gap-12 w-full max-w-6xl justify-between">

                      <div className="flex-grow flex flex-col text-center lg:text-left gap-3 md:gap-4">
                         <div className="flex items-center justify-center lg:justify-start gap-4">
                           <div className="flex-shrink-0 relative">
                              <div className="absolute inset-0 bg-rg-orange/20 blur-xl rounded-full scale-150 group-hover:bg-rg-orange/40 transition-colors duration-700"></div>
                              <BookOpen 
                                size={44} 
                                weight="duotone" 
                                className="relative text-rg-orange drop-shadow-[0_0_10px_rgba(255,77,0,0.6)] group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-700 ease-out" 
                              />
                           </div>
                           <h2 className="text-2xl md:text-3xl font-oswald uppercase text-rg-orange drop-shadow-lg tracking-wider transition-colors duration-500" style={{ textShadow: '0 4px 10px rgba(0,0,0,0.8)' }}>
                              CARDÁPIO COMPLETO
                           </h2>
                         </div>
                         <p className="text-xs md:text-sm text-gray-300 font-barlow leading-relaxed uppercase tracking-widest max-w-3xl">
                            Descubra todas as nossas opções de cervejas, doses, não alcoólicos e porções. Acesse o menu completo do RG Bar Club e saiba tudo o que servimos para acompanhar a sua noite.
                         </p>
                      </div>

                      <div className="flex-shrink-0 origin-center group-hover:scale-105 transition-transform duration-500 mt-4 lg:mt-0">
                         <button className="pointer-events-none bg-red-600 text-white font-oswald font-medium px-6 py-4 md:px-10 md:py-5 text-sm md:text-lg tracking-widest shadow-[0_0_30px_rgba(255,0,0,0.4)] rounded-none transition-all uppercase whitespace-nowrap group-hover:bg-[#ff4d00] group-hover:shadow-[0_0_30px_rgba(255,77,0,0.6)] flex items-center gap-2">
                            ACESSAR MENU <ArrowRight weight="bold" />
                         </button>
                      </div>
                    </div>
                  </div>
                </section>
                <PromoBannerRenderer page="combos" position="bottom" />
            </main>

            {/* TOAST MSG */}
            <div className={`fixed bottom-5 lg:bottom-10 left-1/2 -translate-x-1/2 bg-black border-2 border-rg-orange text-white font-oswald px-6 py-3 flex items-center gap-3 shadow-[0_0_20px_rgba(255,77,0,0.5)] transition-all duration-500 z-50 pointer-events-none ${showToast ? 'translate-y-0 opacity-100' : 'translate-y-24 opacity-0'}`}>
                <CheckCircle className="text-rg-orange text-xl" />
                <span className="uppercase tracking-widest text-sm">Avaliação registrada!</span>
            </div>
        </div>
    );
}

