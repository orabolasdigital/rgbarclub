import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Brandy, Martini, Ticket, Package, BookOpen, ArrowRight, CheckCircle, Star, StarHalf, Fire, Check } from '@phosphor-icons/react';
import { db } from '../lib/firebase';
import { doc, getDoc, getDocs, collection, setDoc, updateDoc } from 'firebase/firestore';
import { DEFAULT_DRINKS_DATA, DEFAULT_COMBOS_DATA } from '../data/defaultCombos';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';

export function Combos() {
    const [drinks, setDrinks] = useState<any[]>(DEFAULT_DRINKS_DATA);
    const [combos, setCombos] = useState<any[]>(DEFAULT_COMBOS_DATA);
    const [avaliados, setAvaliados] = useState<string[]>([]);
    const [ratingItemId, setRatingItemId] = useState<string | null>(null);
    const [hoveredStar, setHoveredStar] = useState<number>(0);
    const [showToast, setShowToast] = useState(false);

    useEffect(() => {
        fetchCombosData();
    }, []);

    const fetchCombosData = async () => {
        try {
            const snap = await getDocs(collection(db, 'pdv_produtos'));
            let allProds = snap.docs.map(d => ({ id: d.id, ...d.data() } as any));
            
            let foundDrinks = allProds.filter(p => p.categoria === 'Autorais' || p.tags?.includes('autorais') || p.grupo === 'Drinks Autorais');
            let foundCombos = allProds.filter(p => p.categoria === 'Combos' || p.tags?.includes('combo') || p.grupo === 'Combos');
            
            if (foundDrinks.length === 0 || foundCombos.length === 0) {
                // Auto-seed missing ones based on default
                const newProds = [];
                const genericFields = {
                    categoria: 'Drinks',
                    tributacao: '01 - Tributada Integralmente (0%)',
                    custo: 0,
                    estoqueMinimo: 0,
                    estoqueMaximo: 100,
                    estoqueAtual: 50
                };
                
                const findItemsByType = (keywords: string[]) => allProds.filter(p => keywords.some(k => p.nome?.toLowerCase().includes(k) || p.categoria?.toLowerCase().includes(k)));
                
                const populateCombo = (comboNome: string) => {
                    if (comboNome.includes('PISS')) {
                        const cervejas = findItemsByType(['cerveja', 'heineken', 'spaten', 'amstel', 'corona']);
                        if (cervejas.length) return [{ produtoId: cervejas[0].id, nome: cervejas[0].nome, quantidade: 6, precoOriginal: cervejas[0].venda || 0 }];
                    }
                    if (comboNome.includes('HOT')) {
                        const refri = findItemsByType(['refri', 'coca', 'guarana']);
                        const smirnoff = findItemsByType(['smirnoff ice', 'ice']);
                        const snack = findItemsByType(['amendoim', 'snack', 'porção']);
                        const i = [];
                        if (refri.length) i.push({ produtoId: refri[0].id, nome: refri[0].nome, quantidade: 2, precoOriginal: refri[0].venda || 0 });
                        if (smirnoff.length) i.push({ produtoId: smirnoff[0].id, nome: smirnoff[0].nome, quantidade: 1, precoOriginal: smirnoff[0].venda || 0 });
                        if (snack.length) i.push({ produtoId: snack[0].id, nome: snack[0].nome, quantidade: 1, precoOriginal: snack[0].venda || 0 });
                        return i;
                    }
                    if (comboNome.includes('FIST')) {
                        const ab = findItemsByType(['absolut', 'vodka absolut']);
                        const rb = findItemsByType(['red bull', 'energético', 'redbull']);
                        const i = [];
                        if (ab.length) i.push({ produtoId: ab[0].id, nome: ab[0].nome, quantidade: 2, precoOriginal: ab[0].venda || 0 });
                        if (rb.length) i.push({ produtoId: rb[0].id, nome: rb[0].nome, quantidade: 1, precoOriginal: rb[0].venda || 0 });
                        return i;
                    }
                    if (comboNome.includes('HARD')) {
                        const ta = findItemsByType(['tanqueray', 'gin']);
                        const xm = findItemsByType(['xeque mate', 'xequemate', 'xeque-mate']);
                        const i = [];
                        if (ta.length) i.push({ produtoId: ta[0].id, nome: ta[0].nome, quantidade: 2, precoOriginal: ta[0].venda || 0 });
                        if (xm.length) i.push({ produtoId: xm[0].id, nome: xm[0].nome, quantidade: 1, precoOriginal: xm[0].venda || 0 });
                        return i;
                    }
                    if (comboNome.includes('DOM')) {
                        const pi = findItemsByType(['pinga', 'cachaça', 'limão']);
                        const sc = findItemsByType(['schweppes', 'citrus']);
                        const i = [];
                        if (pi.length) i.push({ produtoId: pi[0].id, nome: pi[0].nome, quantidade: 2, precoOriginal: pi[0].venda || 0 });
                        if (sc.length) i.push({ produtoId: sc[0].id, nome: sc[0].nome, quantidade: 1, precoOriginal: sc[0].venda || 0 });
                        return i;
                    }
                    if (comboNome.includes('SUB')) {
                        const ca = findItemsByType(['caipiroska', 'caipirinha', 'smirnoff']);
                        const h2 = findItemsByType(['h2oh', 'h2o']);
                        const i = [];
                        if (ca.length) i.push({ produtoId: ca[0].id, nome: ca[0].nome, quantidade: 2, precoOriginal: ca[0].venda || 0 });
                        if (h2.length) i.push({ produtoId: h2[0].id, nome: h2[0].nome, quantidade: 1, precoOriginal: h2[0].venda || 0 });
                        return i;
                    }
                    return [];
                };

                // Seed Autorais
                if (foundDrinks.length === 0) {
                    for (const aut of DEFAULT_DRINKS_DATA) {
                        const existing = allProds.find(p => p.nome === aut.nome);
                        const data = {
                            ...genericFields,
                            categoria: 'Autorais',
                            nome: aut.nome,
                            imagem: aut.img,
                            venda: existing?.venda || Number(aut.preco?.replace(/\D/g, '')) || 30,
                            descricao: existing?.descricao || aut.desc,
                            rating: existing?.rating || aut.rating || 5,
                            bestseller: aut.bestseller || false,
                            tags: Array.from(new Set([...(existing?.tags || []), 'autorais'])),
                            grupo: 'Drinks Autorais'
                        };
                        
                        if (existing) {
                            await updateDoc(doc(db, 'pdv_produtos', existing.id), data);
                            newProds.push({ id: existing.id, ...data });
                        } else {
                            const dr = doc(collection(db, 'pdv_produtos'));
                            await setDoc(dr, data);
                            newProds.push({ id: dr.id, ...data });
                        }
                    }
                }
                
                // Seed Combos
                if (foundCombos.length === 0) {
                    for (const c of DEFAULT_COMBOS_DATA) {
                        const existing = allProds.find(p => p.nome === c.nome);
                        const data = {
                            ...genericFields,
                            categoria: 'Combos',
                            nome: c.nome,
                            imagem: c.img,
                            venda: existing?.venda || Number(c.preco?.replace(/\D/g, '')) || 70,
                            descricao: existing?.descricao || c.desc,
                            itensComboDesc: existing?.itensComboDesc || c.itens,
                            rating: existing?.rating || c.rating || 5,
                            bestseller: c.bestseller || false,
                            tags: Array.from(new Set([...(existing?.tags || []), 'combo'])),
                            grupo: 'Combos',
                            comboItems: existing?.comboItems || populateCombo(c.nome)
                        };

                        if (existing) {
                            await updateDoc(doc(db, 'pdv_produtos', existing.id), data);
                            newProds.push({ id: existing.id, ...data });
                        } else {
                            const dr = doc(collection(db, 'pdv_produtos'));
                            await setDoc(dr, data);
                            newProds.push({ id: dr.id, ...data });
                        }
                    }
                }

                allProds = [...allProds, ...newProds];
                foundDrinks = allProds.filter(p => p.categoria === 'Autorais' || p.tags?.includes('autorais') || p.grupo === 'Drinks Autorais');
                foundCombos = allProds.filter(p => p.categoria === 'Combos' || p.tags?.includes('combo') || p.grupo === 'Combos');
            }
            
            // Format for display
            const formatForDisplay = (p: any) => ({
                id: p.id,
                nome: p.nome,
                img: p.imagem,
                emoji: p.emoji || '',
                preco: `R$ ${Number(p.venda || 0).toFixed(2).replace('.', ',')}`,
                desc: p.descricao,
                rating: p.rating || 5,
                bestseller: p.bestseller,
                itens: p.itensComboDesc || ''
            });

            if (foundCombos.length > 0) setCombos(foundCombos.map(formatForDisplay));
            if (foundDrinks.length > 0) setDrinks(foundDrinks.map(formatForDisplay));
            
        } catch (error) {
            console.error('Error fetching combos from pdv_produtos:', error);
        }
    };

    const handleAvaliarClick = (id: string) => {
        if (!avaliados.includes(id)) {
            setRatingItemId(id);
        }
    };

    const submitRating = async (id: string, stars: number) => {
        if (!avaliados.includes(id)) {
            try {
                // Determine if it starts with 'prod_' which means it's a PDV item.
                // Wait, all retrieved items now have their DB ID in item.id
                const prodRef = doc(db, 'pdv_produtos', id);
                const prodSnap = await getDoc(prodRef);
                
                let newRating = stars;
                if (prodSnap.exists()) {
                    const data = prodSnap.data();
                    const currentRating = data.rating || 5;
                    const count = data.ratingCount || 1;
                    newRating = ((currentRating * count) + stars) / (count + 1);
                    
                    await updateDoc(prodRef, {
                        rating: newRating,
                        ratingCount: count + 1
                    });
                }
                
                // Update local UI
                const updateLocal = (list: any[]) => list.map(i => i.id === id ? { ...i, rating: newRating } : i);
                setDrinks(updateLocal(drinks));
                setCombos(updateLocal(combos));
                
            } catch (err) {
                console.error("Error saving rating", err);
            }

            setAvaliados([...avaliados, id]);
            setRatingItemId(null);
            setShowToast(true);
            setTimeout(() => setShowToast(false), 3000);
        }
    };

    const renderStars = (item: any) => {
        const id = item.id;
        const rating = item.rating;
        const isAvaliado = avaliados.includes(id);
        const isActive = ratingItemId === id;

        if (isActive) {
            // Interactive mode
            return (
                <div 
                    className="flex text-rg-orange text-sm md:text-base gap-1 cursor-pointer"
                    onMouseLeave={() => setHoveredStar(0)}
                >
                    {[1, 2, 3, 4, 5].map((star) => (
                        <Star 
                            key={star} 
                            weight={(hoveredStar || 0) >= star ? "fill" : "regular"} 
                            onMouseEnter={() => setHoveredStar(star)}
                            onClick={() => submitRating(id, star)}
                            className="hover:scale-125 transition-transform"
                        />
                    ))}
                </div>
            );
        }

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
                <div className="relative w-full aspect-square overflow-hidden bg-[#111111] border-b border-rg-orange/20 flex flex-col items-center justify-center">
                    {item.bestseller && (
                        <div 
                            className="absolute top-2 left-2 md:top-3 md:left-3 bg-black/80 backdrop-blur-md border border-[#ff4d00]/30 font-oswald text-[#ff4d00] text-[9px] md:text-[11px] px-2 py-0.5 md:px-3 md:py-1 flex items-center gap-1 uppercase tracking-widest z-10"
                        >
                            <Fire weight="fill" /> {item.tagLabel || 'Mais Pedido'}
                        </div>
                    )}
                    {item.emoji ? (
                        <span className="text-6xl md:text-8xl filter brightness-[0.9] group-hover:brightness-[1.1] group-hover:scale-110 transition-all duration-500 z-0 relative z-0">{item.emoji}</span>
                    ) : (
                        <img 
                            src={item.img} 
                            alt={item.nome} 
                            className="w-full h-full object-cover object-top filter contrast-[1.1] brightness-[0.9] group-hover:brightness-[1.1] transition-all duration-500" 
                        />
                    )}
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
                        <div className="flex flex-col items-center md:items-start w-full md:w-auto h-8 justify-center">
                            <span className="font-oswald text-[9px] md:text-[10px] text-gray-500 uppercase tracking-widest mb-1 hidden md:block">Avaliação</span>
                            {renderStars(item)}
                        </div>
                        {ratingItemId !== item.id && (
                            <button 
                                onClick={() => handleAvaliarClick(item.id)}
                                disabled={isAvaliado}
                                className={`w-full md:w-auto font-oswald text-[10px] md:text-xs px-2 py-1.5 md:px-3 md:py-2 uppercase transition-colors flex items-center justify-center gap-1 border
                                    ${isAvaliado 
                                        ? 'border-rg-orange text-rg-orange cursor-default' 
                                        : 'border-white/10 hover:border-rg-orange text-white hover:text-rg-orange'}`}
                            >
                                {isAvaliado ? <><Check weight="bold" className="text-rg-orange" /> OK</> : <><Star /> Avaliar</>}
                            </button>
                        )}
                        {ratingItemId === item.id && (
                            <span className="text-xs text-rg-orange/70 animate-pulse font-oswald uppercase hidden md:block">
                                Selecione as estrelas...
                            </span>
                        )}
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

