import React, { useState, useEffect } from 'react';
import { Brandy, Martini, Ticket, Package, BookOpen, ArrowRight, CheckCircle, Star, StarHalf, Fire, Check } from '@phosphor-icons/react';
import { db } from '../lib/firebase';
import { doc, getDoc, getDocs, collection, setDoc, updateDoc } from 'firebase/firestore';
import { DEFAULT_DRINKS_DATA, DEFAULT_COMBOS_DATA } from '../data/defaultCombos';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';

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
            
            const isAtivo = (p: any) => p.ativo !== false && !p.oculto && p.status !== 'inativo' && !p.hideFromSite && p.showOnSite !== false;
            let foundDrinks = allProds.filter(p => isAtivo(p) && (p.categoria === 'Autorais' || p.tags?.includes('autorais') || p.grupo === 'Drinks Autorais'));
            let foundCombos = allProds.filter(p => isAtivo(p) && (p.categoria === 'Combos' || p.tags?.includes('combo')) && p.categoria !== 'Autorais' && !p.tags?.includes('autorais'));
            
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
                foundDrinks = allProds.filter(p => p.categoria === 'Autorais' || p.tags?.includes('autorais') || p.grupo === 'Drinks Autorais' || (p.grupo || '').includes('Autorais'));
                foundCombos = allProds.filter(p => (p.categoria === 'Combos' || p.tags?.includes('combo') || p.grupo === 'Combos' || (p.grupo || '').includes('/combos')) && p.categoria !== 'Autorais' && !p.tags?.includes('autorais'));
            }
            
            // Format for display
            const formatForDisplay = (p: any) => {
                let finalImg = p.imagem;
                const nomeLower = (p.nome || '').toLowerCase();
                
                if (nomeLower.includes('kiwir')) finalImg = 'https://static.wixstatic.com/media/02c8e0_6b432159620c47b0bd7ae48457fae42a~mv2.png';
                else if (nomeLower.includes('semew')) finalImg = 'https://static.wixstatic.com/media/02c8e0_ee15f3ef427a46449b5bdafdbc4a96a0~mv2.png';
                else if (nomeLower.includes('dogão') || nomeLower.includes('dogao')) finalImg = 'https://static.wixstatic.com/media/02c8e0_08a16f3d2aa54bc895968b8c9b9f3c90~mv2.png';
                else if (nomeLower.includes('monte')) finalImg = 'https://static.wixstatic.com/media/02c8e0_96a5f3a26eca42e49905a9d2000b9ffc~mv2.png';
                else if (nomeLower.includes('piss')) finalImg = 'https://static.wixstatic.com/media/02c8e0_c1ff552d8bb9443dbe3691148376ee05~mv2.png';
                else if (nomeLower.includes('hot')) finalImg = 'https://static.wixstatic.com/media/02c8e0_1fecd3b8757b418fbee50f42bde7a601~mv2.png';
                else if (nomeLower.includes('fist')) finalImg = 'https://static.wixstatic.com/media/02c8e0_381dbae36aaf416fb4b854bb7c955182~mv2.png';
                else if (nomeLower.includes('hard')) finalImg = 'https://static.wixstatic.com/media/02c8e0_0bbffe34d5bd48979e5bf25986c1b0bd~mv2.png';
                else if (nomeLower.includes('dom')) finalImg = 'https://static.wixstatic.com/media/02c8e0_1f4eb550d742439dac829bac02492b83~mv2.png';
                else if (nomeLower.includes('sub')) finalImg = 'https://static.wixstatic.com/media/02c8e0_2015fccdc39d4f01aa413e7dafc84140~mv2.png';

                return {
                    id: p.id,
                    nome: p.nome,
                    img: finalImg,
                    emoji: p.emoji || '',
                    preco: `R$ ${Number(p.venda || 0).toFixed(2).replace('.', ',')}`,
                    desc: p.descricao,
                    rating: p.rating || 5,
                    bestseller: p.bestseller,
                    itens: p.itensComboDesc || ''
                };
            };

            if (foundCombos.length > 0) {
                const uniqueMap = new Map();
                foundCombos.forEach(c => {
                    const cNome = (c.nome || '').toUpperCase();
                    if (c.categoria === 'Autorais' || cNome.startsWith('RG ') || (c.tags || []).includes('autorais')) {
                        return;
                    }
                    // Tenta agrupar pelos nomes base para remover duplicados tipo "COMBO HOT" e "Combo 2 - HOT"
                    let baseName = cNome
                        .replace('COMBO ', '')
                        .replace(/[0-9\-]/g, '')
                        .trim();
                    if (baseName.includes('HOT')) baseName = 'HOT';
                    if (baseName.includes('FIST')) baseName = 'FIST';
                    if (baseName.includes('HARD')) baseName = 'HARD';
                    if (baseName.includes('PISS')) baseName = 'PISS';
                    if (baseName.includes('DOM')) baseName = 'DOM';
                    if (baseName.includes('SUB')) baseName = 'SUB';
                    
                    const key = baseName || c.id;
                    if (!uniqueMap.has(key)) {
                        uniqueMap.set(key, c);
                    } else {
                        // Prefira aquele com imagem ou com ID mais longo
                        const existing = uniqueMap.get(key);
                        if (!existing.imagem && c.imagem) {
                           uniqueMap.set(key, c);
                        } else if (c.rating && !existing.rating) {
                           uniqueMap.set(key, c);
                        }
                    }
                });
                setCombos(Array.from(uniqueMap.values()).map(formatForDisplay));
            }
            if (foundDrinks.length > 0) {
                const uniqueDrinks = Array.from(new Map(foundDrinks.map(c => [c.nome?.trim().toLowerCase() || c.id, c])).values());
                setDrinks(uniqueDrinks.map(formatForDisplay));
            }
            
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
                    className="flex text-[#ff4d00] text-sm md:text-base gap-1 cursor-pointer"
                    onMouseLeave={() => setHoveredStar(0)}
                >
                    {[1, 2, 3, 4, 5].map((star) => (
                        <Star 
                            key={star} 
                            weight={(hoveredStar || 5) >= star ? "fill" : "regular"} 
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
                <div className="flex text-[#ff4d00] text-sm md:text-base gap-0.5 shadow-[0_0_10px_rgba(255,77,0,0.5)] bg-black/50 rounded-full px-1">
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
        return <div className="flex text-[#ff4d00] text-sm md:text-base gap-0.5">{stars}</div>;
    };

    const ProductCard: React.FC<{item: any}> = ({ item }) => {
        const isAvaliado = avaliados.includes(item.id);

        return (
            <article className="bg-[#050505] border border-[#ff4d00]/20 hover:border-[#ff4d00] hover:shadow-[0_0_20px_rgba(255,77,0,0.2)] hover:-translate-y-1 transition-all duration-300 group flex flex-col w-full h-full">
                <div className="relative w-full aspect-square overflow-hidden bg-[#111111] border-b border-[#ff4d00]/20 flex flex-col items-center justify-center">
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
                            src={item.img || null} 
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
                            <span className="font-oswald text-xs md:text-xl text-[#ff4d00] font-bold whitespace-nowrap mt-0.5 md:mt-1">
                                {item.preco}
                            </span>
                        </div>
                        {item.itens && (
                            <p className="font-oswald text-[#ff4d00] text-[9px] md:text-xs tracking-widest uppercase mb-2 md:mb-4 mobile-center text-center md:text-left">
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
                                        ? 'border-[#ff4d00] text-[#ff4d00] cursor-default' 
                                        : 'border-white/10 hover:border-[#ff4d00] text-white hover:text-[#ff4d00]'}`}
                            >
                                {isAvaliado ? <><Check weight="bold" className="text-[#ff4d00]" /> OK</> : <><Star /> Avaliar</>}
                            </button>
                        )}
                        {ratingItemId === item.id && (
                            <span className="text-xs text-[#ff4d00]/70 animate-pulse font-oswald uppercase hidden md:block">
                                Selecione as estrelas...
                            </span>
                        )}
                    </div>
                </div>
            </article>
        );
    };

    return (
        <div className="w-full min-h-screen flex-grow flex flex-col items-center pb-24 pt-32 bg-[#050505] text-white" style={{ backgroundColor: '#050505' }}>
            <SEO 
               title="Combos e Drinks Autorais" 
               description="Conheça os nossos combos exclusivos e drinks autorais no RG Bar Club." 
            />

            <main className="w-full max-w-[1200px] mx-auto px-4 md:px-8">
                <PromoBannerRenderer page="combos" position="top" />
                
                {/* DRINKS AUTORAIS */}
                <section className="mt-8 mb-16 md:mb-24">
                    <div className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-4 border-b border-[#ff4d00]/20 pb-4 mb-8">
                        <div className="hidden md:block">
                            <Martini size={32} weight="duotone" className="text-[#ff4d00]" />
                        </div>
                        <h2 className="text-[#ff4d00] text-3xl font-oswald font-bold tracking-wide uppercase text-center md:text-left">Drinks Autorais</h2>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 w-full">
                        {drinks.map((drink) => (
                            <ProductCard key={drink.id} item={drink} />
                        ))}
                    </div>
                </section>

                <PromoBannerRenderer page="combos" position="bottom" />

                {/* COMBOS */}
                <section className="mb-16 md:mb-24">
                    <div className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-4 border-b border-[#ff4d00]/20 pb-4 mb-8">
                        <div className="hidden md:block">
                            <Package size={32} weight="duotone" className="text-[#ff4d00]" />
                        </div>
                        <h2 className="text-[#ff4d00] text-3xl font-oswald font-bold tracking-wide uppercase text-center md:text-left">Combos do Clube</h2>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6 w-full">
                        {combos.map((combo) => (
                            <ProductCard key={combo.id} item={combo} />
                        ))}
                    </div>
                </section>

                <PromoBannerRenderer page="combos" position="bottom" />
            </main>

            {/* TOAST MSG */}
            <div className={`fixed bottom-5 lg:bottom-10 left-1/2 -translate-x-1/2 bg-black border-2 border-[#ff4d00] text-white font-oswald px-6 py-3 flex items-center gap-3 shadow-[0_0_20px_rgba(255,77,0,0.5)] transition-all duration-500 z-50 pointer-events-none ${showToast ? 'translate-y-0 opacity-100' : 'translate-y-24 opacity-0'}`}>
                <CheckCircle className="text-[#ff4d00] text-xl" />
                <span className="uppercase tracking-widest text-sm">Avaliação registrada!</span>
            </div>
        </div>
    );
}

