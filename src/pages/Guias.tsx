import React, { useEffect, useState } from 'react';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';
import { collection, query, getDocs, orderBy, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Link } from 'react-router-dom';
import { useTranslation } from '../contexts/LanguageContext';
import { DEFAULT_CLIPPING_ITEMS } from '../data/defaultClipping';

interface Guide {
  id: string;
  title: string;
  excerpt?: string;
  content: string;
  imageUrl?: string;
  createdAt: number;
  dataPublicacaoOriginal?: number;
  slug?: string;
  type: 'guide';
  category?: string;
  status?: string;
  visible?: boolean;
}

interface NewsItem {
  id: string;
  title: string;
  source: string;
  link: string;
  imageUrl: string;
  desc?: string;
  createdAt: number; // To sort with guides
  type: 'news';
}

const MEDIA_FALLBACK_IMAGES = [
  'https://static.wixstatic.com/media/02c8e0_8ae87e6a29f241dd8404b42d4bea499f~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_22d67b31907e4feea645409b7d37dfad~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_721825a8629b47ab9605890832545426~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_1c69752008da4d7881259c144517fb82~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_2fb0db76e43c4895a48a66a2f3b5aa6e~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_49fb861ba6f14c17a791add252e8fdf8~mv2.jpg'
];

export function Guias() {
  const [activeTab, setActiveTab] = useState<'guias'|'clipping'|'midias'|'grupos'>('guias');
  const [guides, setGuides] = useState<Guide[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [midias, setMidias] = useState<any[]>([]);
  const [grupos, setGrupos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const { translateList, t } = useTranslation();
  const translatedGuides = translateList(guides, ['title', 'excerpt', 'category']);
  
  const [midiaCatsState, setMidiaCatsState] = useState<string[]>(['XVIDEOS', 'TWITTER / X', 'INSTAGRAM', 'OUTRO']);
  const [grupoCatsState, setGrupoCatsState] = useState<string[]>(['Comunidades Oficiais RG', 'Grupos Facebook', 'Outros']);

  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch Guides
        const q = query(collection(db, 'guides')); // removing orderBy from query to sort manually in memory
        const querySnapshot = await getDocs(q);
        const REMOVED_GUIDE_IDS = ['EvYkmZM2gsLSPEIAwRtG', 'jrZZ2F3SBwG1pB4q4HJi', 'Pn4LRVQlrHObQQVBnXsN'];
        const fetchedGuides = querySnapshot.docs.map(d => ({
          id: d.id,
          ...(d.data() as Omit<Guide, 'id' | 'type'>),
          type: 'guide' as const
        })).filter(g => {
          if (g.visible === false || g.status === 'draft') return false;
          if (REMOVED_GUIDE_IDS.includes(g.id)) return false;
          const t = (g.title || '').toUpperCase();
          if (t.includes('TOYS E ACESSÓRIOS') || t.includes('BENEFÍCIOS MEMBROS') || t.includes('O BDSM E A CLASSIFICAÇÃO')) return false;
          return true;
        })
        .sort((a, b) => {
          const timeA = new Date(a.dataPublicacaoOriginal || a.createdAt).getTime();
          const timeB = new Date(b.dataPublicacaoOriginal || b.createdAt).getTime();
          return timeB - timeA;
        }) as Guide[];

        // Fetch Clipping & Grupos (home_config)
        const homeDoc = await getDoc(doc(db, 'settings', 'home_config'));
        let fetchedNews: NewsItem[] = [];
        let fetchedGrupos: any[] = [];
        if (homeDoc.exists()) {
           const data = homeDoc.data();
           if (data.news || data.mediaLinks) {
              const rawNews = (data.mediaLinks && Array.isArray(data.mediaLinks) && data.mediaLinks.length > 0) ? data.mediaLinks.filter((n: any) => n.status !== 'Inativo') : (data.news || []);
              fetchedNews = rawNews.map((n: any, idx: number) => ({
                 id: `news_${idx}`,
                 title: n.title,
                 source: n.portal || n.source || '',
                 link: n.url || n.link || '',
                 imageUrl: n.img || n.image || '',
                 desc: n.desc || '',
                 createdAt: n.date ? new Date(n.date).getTime() : (n.createdAt || (Date.now() - idx * 1000)),
                 type: 'news'
              }));
           }
           if (data.allCommunities && Array.isArray(data.allCommunities)) {
              fetchedGrupos = data.allCommunities.filter((c: any) => c.status === 'ativo' || !c.status);
           } else if (data.communities) {
              fetchedGrupos = data.communities.filter((c: any) => c.status === 'ativo' || !c.status);
           }
           if (data.grupoCategories && Array.isArray(data.grupoCategories)) {
              setGrupoCatsState(data.grupoCategories);
           }
        }
        if (fetchedNews.length === 0) {
           fetchedNews = DEFAULT_CLIPPING_ITEMS.map((n, idx) => ({
              id: `news_${idx}`,
              title: n.title,
              source: n.portal,
              link: n.url,
              imageUrl: n.img,
              desc: n.desc,
              createdAt: n.date ? new Date(n.date).getTime() : (Date.now() - idx * 1000),
              type: 'news'
           }));
        }

        // Split Guides and News
        setGuides(fetchedGuides.sort((a, b) => b.createdAt - a.createdAt));
        setNews(fetchedNews.sort((a, b) => b.createdAt - a.createdAt));

        // Fetch Midias
        const midiasDoc = await getDoc(doc(db, 'settings', 'midias_config'));
        let loadedMidias: any[] = [];
        if (midiasDoc.exists()) {
           const md = midiasDoc.data();
           if (md.mediaItems) {
               loadedMidias = md.mediaItems.filter((m: any) => m.status === 'ativo');
           }
           if (md.midiaCategories && Array.isArray(md.midiaCategories)) {
               setMidiaCatsState(md.midiaCategories);
           }
        }

        setMidias(loadedMidias);
        
        // Fallback robusto para Grupos de Facebook caso não carregue do DB
        const fallbackFbGroups = [
          { title: "Leathermen Brazil", link: "https://www.facebook.com/groups/8131269283626765/about", category: "Grupos Facebook", icon: "facebook", desc: "Comunidade nacional voltada para homens do couro, gear e fetiches masculinos no Brasil." },
          { title: "Fetish Men Brasil", link: "https://www.facebook.com/groups/302930847165568/", category: "Grupos Facebook", icon: "facebook", desc: "Grupo brasileiro para troca de experiências, encontros e debate sobre fetiches." },
          { title: "Leathermen UK", link: "https://www.facebook.com/groups/leathermenuk/", category: "Grupos Facebook", icon: "facebook", desc: "Comunidade internacional de homens leathermen e entusiastas do estilo gear." },
          { title: "Gear & Leather Community", link: "https://www.facebook.com/groups/396901008486916/", category: "Grupos Facebook", icon: "facebook", desc: "Grupo dedicado a uniformes, botas, couro, neoprene e borracha." },
          { title: "BDSM & Fetish Brotherhood", link: "https://www.facebook.com/groups/2447778192127069/", category: "Grupos Facebook", icon: "facebook", desc: "Irmandade fetichista para praticantes e admiradores do universo BDSM." },
          { title: "Rubber & Latex Men", link: "https://www.facebook.com/groups/715728099613094/", category: "Grupos Facebook", icon: "facebook", desc: "Espaço para entusiastas de roupas, máscaras e sensações em látex e borracha." },
          { title: "Fisting Enthusiasts", link: "https://www.facebook.com/groups/192205472676849/", category: "Grupos Facebook", icon: "facebook", desc: "Comunidade para praticantes de fisting com foco em técnica, segurança e encontros." },
          { title: "Kink & Bondage Brazil", link: "https://www.facebook.com/groups/1562482770728560/", category: "Grupos Facebook", icon: "facebook", desc: "Grupo focado em amarras, cordas, imobilização e dominação." },
          { title: "Piss & Watersports Network", link: "https://www.facebook.com/groups/1921491971324140/", category: "Grupos Facebook", icon: "facebook", desc: "Rede de admiradores e praticantes de urolagnia e jogos com fluidos corporais." },
          { title: "Heavy Leather & Cigar Club", link: "https://www.facebook.com/groups/3984654381577256/", category: "Grupos Facebook", icon: "facebook", desc: "Apreciação de fumo de charuto associado ao universo de fetiche masculino pesado." },
          { title: "Master & Slave Community", link: "https://www.facebook.com/groups/620059424860805/", category: "Grupos Facebook", icon: "facebook", desc: "Dinâmicas de poder, relações D/s, mestres e submissos." },
          { title: "Pup & Handlers Club", link: "https://www.facebook.com/groups/262138460921968/", category: "Grupos Facebook", icon: "facebook", desc: "Comunidade dedicada à cultura puppy play, máscaras de cachorro e handlers." },
          { title: "Fetish World Global", link: "https://www.facebook.com/groups/330991030605486/", category: "Grupos Facebook", icon: "facebook", desc: "Grupo internacional com membros do mundo todo sobre eventos e clubes fetichistas." }
        ];

        let loadedGrupos = fetchedGrupos;
        if (!loadedGrupos.some((g: any) => g.category === 'Grupos Facebook')) {
           loadedGrupos = [...loadedGrupos, ...fallbackFbGroups];
        }
        
        // Strict deduplication of groups by link
        const seenLinks = new Set();
        const deduplicatedGrupos = loadedGrupos.filter((g: any) => {
            const l = (g.link || '').trim();
            if (l && l !== '#' && l !== '/') {
                if (seenLinks.has(l)) return false;
                seenLinks.add(l);
            }
            return true;
        });
        setGrupos(deduplicatedGrupos);

      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const getSlug = (guide: Guide) => {
      if (guide.slug) return guide.slug;
      if (!guide.title) return guide.id || "";
      return guide.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  };

  const getIconForMedia = (title: string, platform: string) => {
      const t = (platform || title || "").toLowerCase();
      if (t.includes('x videos') || t.includes('xvideos')) return <i className="ph ph-video-camera"></i>;
      if (t.includes('instagram')) return <i className="ph ph-instagram-logo"></i>;
      if (t.includes('twitter') || t.includes(' do x ') || t.includes(' x e ')) return <i className="ph ph-twitter-logo"></i>;
      if (t.includes('facebook')) return <i className="ph ph-facebook-logo"></i>;
      return <i className="ph ph-link"></i>;
  };

  const getIconForGroup = (icon: string) => {
      if (icon === 'whatsapp') return <i className="ph ph-whatsapp-logo"></i>;
      if (icon === 'calendar') return <i className="ph ph-calendar-blank"></i>;
      if (icon === 'chat') return <i className="ph ph-chat-circle-dots"></i>;
      if (icon === 'pig') return <i className="ph ph-piggy-bank"></i>;
      if (icon === 'fist') return <i className="ph ph-hand-fist"></i>;
      if (icon === 'poop') return <i className="ph ph-toilet"></i>;
      if (icon === 'telegram') return <i className="ph ph-paper-plane"></i>;
      if (icon === 'instagram') return <i className="ph ph-instagram-logo"></i>;
      if (icon === 'twitter') return <i className="ph ph-twitter-logo"></i>;
      if (icon === 'facebook') return <i className="ph ph-facebook-logo"></i>;
      return <i className="ph ph-users-three"></i>;
  };

  return (
    <div className="w-full flex-grow flex flex-col items-center bg-black min-h-screen text-white">
      <SEO 
         title="Guias, Curiosidades e Mídias" 
         description="Tudo o que você precisa saber sobre o RG Bar Club. Guias, curiosidades, mídias e muito mais." 
      />
      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col items-center">
          <PromoBannerRenderer page="guias" position="top" />

          {/* TABS */}
          <div className="flex gap-4 mb-10 overflow-x-auto w-full justify-start md:justify-center border-b border-white/10 pb-2">
             <button onClick={() => setActiveTab('guias')} className={`uppercase font-oswald tracking-widest px-4 py-2 transition-colors whitespace-nowrap ${activeTab === 'guias' ? 'text-[#ff4d00] border-b-2 border-[#ff4d00]' : 'text-gray-400 hover:text-white'}`}>Curiosidades</button>
             <button onClick={() => setActiveTab('clipping')} className={`uppercase font-oswald tracking-widest px-4 py-2 transition-colors whitespace-nowrap ${activeTab === 'clipping' ? 'text-[#ff4d00] border-b-2 border-[#ff4d00]' : 'text-gray-400 hover:text-white'}`}>Clipping</button>
             <button onClick={() => setActiveTab('midias')} className={`uppercase font-oswald tracking-widest px-4 py-2 transition-colors whitespace-nowrap ${activeTab === 'midias' ? 'text-[#ff4d00] border-b-2 border-[#ff4d00]' : 'text-gray-400 hover:text-white'}`}>Mídias</button>
             <button onClick={() => setActiveTab('grupos')} className={`uppercase font-oswald tracking-widest px-4 py-2 transition-colors whitespace-nowrap ${activeTab === 'grupos' ? 'text-[#ff4d00] border-b-2 border-[#ff4d00]' : 'text-gray-400 hover:text-white'}`}>Grupos</button>
          </div>
          
          {loading ? (
            <div className="font-alfa text-[#ff4d00] animate-pulse">CARREGANDO...</div>
          ) : (
            <div className="w-full">
              {activeTab === 'guias' && (
                  translatedGuides.length === 0 ? (
                    <div className="font-barlow text-gray-400 text-center py-10">{t("Nenhum guia publicado ainda.")}</div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full">
                      {translatedGuides.map(item => (
                        <div key={item.id} className="bg-[#0A0A0A] border border-white/10 group hover:border-[#ff4d00]/50 transition-colors flex flex-col">
                          <div className="w-full h-48 bg-black overflow-hidden relative">
                              {item.imageUrl ? (
                                <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-[#050505]">
                                  <i className="ph ph-article text-4xl text-[#ff4d00]/30"></i>
                                </div>
                              )}
                          </div>
                          <div className="p-6 flex flex-col flex-grow">
                            <div className="font-oswald text-xs text-gray-500 mb-2 uppercase tracking-widest flex justify-between items-center">
                              <div className="flex gap-2 items-center">
                                 <span>Rick Guerra</span>
                                 <span className="w-1 h-1 rounded-full bg-gray-500"></span>
                                 <span>{Math.max(1, Math.ceil(((item as Guide).content || '').length / 1000))} {t("min de leitura") || "min de leitura"}</span>
                              </div>
                              <span className="text-[#00ff00] font-bold">{item.category || 'CURIOSIDADES'}</span>
                            </div>
                            <h2 className="font-oswald font-bold text-2xl uppercase mb-3 text-[#ff4d00] group-hover:text-[#00ff00] transition-colors">{item.title}</h2>
                            <p className="font-barlow text-sm text-gray-400 line-clamp-3 mb-6 flex-grow">
                               {(item as Guide).excerpt || (item as Guide).content.replace(/<[^>]*>?/gm, '')}
                            </p>
                            <Link to={`/guias/${getSlug(item as Guide)}`} className="text-[#ff4d00] font-oswald text-sm uppercase tracking-widest text-left flex items-center gap-2 hover:text-white transition-colors mt-auto">
                              {t("LER MAIS")} <i className="ph ph-arrow-right"></i>
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
              )}

              {activeTab === 'clipping' && (
                  news.length === 0 ? (
                    <div className="font-barlow text-gray-400 text-center py-10">Nenhuma matéria de clipping publicada ainda.</div>
                  ) : (
                    <div className="flex flex-col gap-4 w-full">
                      {news.map(item => (
                        <div 
                          key={item.id} 
                          className="bg-[#0A0A0A] border border-white/10 hover:border-[#ff4d00] transition-all duration-300 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 group shadow-lg hover:shadow-[0_0_20px_rgba(255,77,0,0.15)]"
                        >
                          <div className="flex flex-col gap-2 flex-grow">
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="inline-flex items-center gap-1.5 font-oswald text-xs font-black tracking-widest px-3 py-1 uppercase bg-[#ff4d00] text-white shadow-[0_0_10px_rgba(255,77,0,0.4)]">
                                <i className="ph ph-newspaper-clipping text-sm"></i>
                                {item.source || 'Clipping'}
                              </span>
                              <span className="font-oswald text-xs text-gray-400 tracking-wider uppercase">
                                {new Date(item.createdAt).toLocaleDateString('pt-BR')}
                              </span>
                              <span className="text-[11px] font-oswald tracking-widest uppercase text-gray-500">
                                • CLIPPING OFICIAL DA IMPRENSA
                              </span>
                            </div>
                            <h2 className="font-oswald font-bold text-xl md:text-2xl uppercase text-white group-hover:text-[#ff4d00] transition-colors leading-tight">
                              &ldquo;{item.title}&rdquo;
                            </h2>
                            {item.desc && (
                              <p className="font-barlow text-sm text-gray-300 leading-relaxed max-w-4xl">
                                {item.desc}
                              </p>
                            )}
                          </div>
                          <div className="shrink-0 flex items-center">
                            <a 
                              href={(item as NewsItem).link} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="w-full md:w-auto text-[#ff4d00] font-oswald text-xs md:text-sm uppercase tracking-widest flex items-center justify-center gap-2 hover:text-black hover:bg-[#ff4d00] border border-[#ff4d00] px-6 py-3 transition-all duration-300 whitespace-nowrap bg-black/60 shadow-sm"
                            >
                              LER NO PORTAL <i className="ph ph-arrow-square-out text-base"></i>
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
              )}

              {activeTab === 'midias' && (() => {
                 if (midias.length === 0) return <div className="font-barlow text-gray-400 text-center py-10">Nenhuma mídia cadastrada ainda.</div>;

                 const cats = midiaCatsState.map(c => c.trim()).filter(Boolean);
                 if (cats.length === 0) cats.push('OUTROS');

                 const midiasByPlatform = cats.map(cat => ({
                    platform: cat,
                    items: midias.filter(m => {
                       const mCat = m.platform?.trim() || cats[0];
                       return mCat === cat || mCat.toUpperCase().includes(cat.split(' ')[0].toUpperCase()) || (!cats.includes(mCat) && cat === cats[cats.length - 1]);
                    })
                 })).filter(g => g.items.length > 0);

                 return (
                    <div className="flex flex-col gap-12 w-full">
                       {midiasByPlatform.map((group, gIdx) => (
                          <div key={gIdx}>
                             <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-6">
                               <h2 className="font-oswald text-2xl uppercase tracking-widest text-white flex items-center gap-3">
                                 <span className="text-[#ff4d00]">{getIconForMedia(group.platform, group.platform)}</span>
                                 {group.platform}
                               </h2>
                               <span className="font-oswald text-xs text-gray-500 uppercase tracking-widest">
                                 {group.items.length} {group.items.length === 1 ? 'item' : 'itens'}
                               </span>
                             </div>

                             {/* 5 ITENS POR LINHA EM TELAS DESKTOP */}
                             <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 w-full">
                                {group.items.map((m, idx) => (
                                   <a 
                                      key={idx} 
                                      href={m.link || m.url} 
                                      target="_blank" 
                                      rel="noopener noreferrer" 
                                      className="bg-[#0A0A0A] border border-white/10 flex flex-col group hover:border-[#ff4d00] transition-all overflow-hidden h-full shadow hover:shadow-[0_0_15px_rgba(255,77,0,0.2)]"
                                   >
                                      {/* Thumbnail area com aspect-video */}
                                      <div className="w-full aspect-video bg-black border-b border-white/10 relative overflow-hidden flex items-center justify-center">
                                         {(() => {
                                            const thumbSrc = (m.img && m.img.trim()) ? m.img : MEDIA_FALLBACK_IMAGES[idx % MEDIA_FALLBACK_IMAGES.length];
                                            return (
                                               <>
                                                  <img 
                                                    src={thumbSrc} 
                                                    alt={m.title} 
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-85 group-hover:opacity-100" 
                                                    referrerPolicy="no-referrer" 
                                                    crossOrigin="anonymous"
                                                    onError={(e) => { 
                                                      (e.target as HTMLImageElement).src = MEDIA_FALLBACK_IMAGES[idx % MEDIA_FALLBACK_IMAGES.length]; 
                                                    }} 
                                                  />
                                                  <div className="absolute inset-0 bg-black/25 group-hover:bg-transparent transition-colors flex items-center justify-center">
                                                     <div className="w-9 h-9 rounded-full bg-black/70 group-hover:bg-[#ff4d00] text-[#ff4d00] group-hover:text-black flex items-center justify-center transition-all shadow-[0_0_15px_rgba(0,0,0,0.8)] group-hover:scale-110">
                                                        <i className="ph ph-play-fill text-base ml-0.5"></i>
                                                     </div>
                                                  </div>
                                               </>
                                            );
                                         })()}
                                         <div className="absolute top-1.5 right-1.5 bg-black/80 px-2 py-0.5 rounded text-[#ff4d00] backdrop-blur-sm border border-white/10 text-xs flex items-center gap-1 font-oswald uppercase">
                                             {getIconForMedia(m.title, m.platform)}
                                         </div>
                                      </div>
                                      
                                      <div className="p-3.5 flex-grow flex flex-col justify-between">
                                         <div>
                                            <h3 className="font-oswald text-white uppercase tracking-wider text-xs md:text-sm line-clamp-2 leading-snug group-hover:text-[#ff4d00] transition-colors mb-2">
                                              {m.title}
                                            </h3>
                                         </div>
                                         <div className="mt-2 flex items-center gap-1.5 text-[#ff4d00] font-oswald text-[11px] uppercase tracking-widest pt-2 border-t border-white/5">
                                             <span>Acessar</span> <i className="ph ph-arrow-square-out"></i>
                                         </div>
                                      </div>
                                   </a>
                                ))}
                             </div>
                          </div>
                       ))}
                    </div>
                 );
              })()}

              {activeTab === 'grupos' && (() => {
                 if (grupos.length === 0) return <div className="font-barlow text-gray-400 text-center py-10">Nenhum grupo cadastrado ainda.</div>;

                 const groupCats = grupoCatsState.map(c => c.trim()).filter(Boolean);
                 if (groupCats.length === 0) groupCats.push('Outros Grupos');

                 const gruposByCat = groupCats.map(cat => ({
                    category: cat,
                    items: grupos.filter(g => {
                       const cCat = g.category?.trim() || groupCats[0];
                       return cCat === cat || (!groupCats.includes(cCat) && cat === groupCats[groupCats.length - 1]);
                    })
                 })).filter(g => g.items.length > 0);

                 return (
                    <div className="flex flex-col gap-12 w-full">
                       {gruposByCat.map((group, idx) => (
                          <div key={idx}>
                             <h2 className="font-oswald text-2xl uppercase tracking-widest text-white mb-6 border-b border-white/10 pb-2 flex items-center gap-3">
                               {group.category.toLowerCase().includes('facebook') ? (
                                  <i className="ph ph-facebook-logo text-[#1877F2]"></i>
                               ) : (
                                  <i className="ph ph-users-three text-[#ff4d00]"></i>
                               )}
                               {group.category}
                             </h2>

                             {/* SE FOR GRUPOS FACEBOOK: LISTA VERTICAL (UMA POR LINHA) */}
                             {group.category.toLowerCase().includes('facebook') ? (
                                <div className="flex flex-col divide-y divide-white/10 border border-white/10 bg-[#0A0A0A] w-full shadow-lg">
                                  {group.items.map((g: any, itemIdx: number) => (
                                     <div 
                                        key={itemIdx} 
                                        className="p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-white/5 transition-colors group"
                                     >
                                        <div className="flex items-center gap-4">
                                          <div className="w-11 h-11 rounded-full bg-[#1877F2]/10 border border-[#1877F2]/30 flex items-center justify-center text-[#1877F2] text-2xl shrink-0 group-hover:bg-[#1877F2] group-hover:text-white transition-colors">
                                             <i className="ph ph-facebook-logo"></i>
                                          </div>
                                          <div>
                                             <h4 className="font-oswald font-bold uppercase tracking-wider text-white text-base md:text-lg group-hover:text-[#ff4d00] transition-colors">
                                                {g.title}
                                             </h4>
                                             {g.desc && (
                                                <p className="font-barlow text-xs md:text-sm text-gray-400 line-clamp-1 mt-0.5">
                                                   {g.desc}
                                                </p>
                                             )}
                                          </div>
                                        </div>
                                        <a 
                                           href={g.link} 
                                           target="_blank" 
                                           rel="noopener noreferrer" 
                                           className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 border border-[#1877F2]/40 hover:border-[#1877F2] bg-[#1877F2]/20 hover:bg-[#1877F2] text-white font-oswald text-xs uppercase tracking-widest transition-all self-start md:self-auto"
                                        >
                                           ENTRAR NO GRUPO <i className="ph ph-arrow-square-out text-sm"></i>
                                        </a>
                                     </div>
                                  ))}
                                </div>
                             ) : (
                                /* COMUNIDADES OFICIAIS: CARDS COMUNIDADES */
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                                   {group.items.map((g: any, itemIdx: number) => (
                                      <a key={itemIdx} href={g.link} target="_blank" rel="noopener noreferrer" className="bg-[#0A0A0A] border border-[#ff4d00]/30 p-6 flex flex-col items-center justify-between hover:border-[#ff4d00] transition-all group rounded-none shadow-[0_0_15px_rgba(255,77,0,0.05)] hover:shadow-[0_0_20px_rgba(255,77,0,0.15)] hover:-translate-y-1 h-full gap-4 text-center">
                                         <div className="w-16 h-16 rounded-full bg-black border border-[#ff4d00]/30 flex items-center justify-center text-[#ff4d00] text-3xl shrink-0 group-hover:bg-[#ff4d00] group-hover:text-black transition-colors">
                                            {getIconForGroup(g.icon)}
                                         </div>
                                         <div className="flex flex-col items-center flex-grow">
                                             <h4 className="font-oswald font-bold uppercase tracking-wider text-white text-lg line-clamp-2">{g.title}</h4>
                                             {g.desc && (
                                                <p className="font-barlow text-xs text-gray-400 mt-2 line-clamp-3 leading-relaxed">{g.desc}</p>
                                             )}
                                          </div>
                                         <span className="bg-[#050505] border border-[#ff4d00]/50 px-6 py-2.5 font-oswald text-sm uppercase tracking-widest text-white group-hover:bg-[#ff4d00] group-hover:text-black shrink-0 transition-colors w-full mt-auto">
                                           PARTICIPAR AGORA
                                         </span>
                                      </a>
                                   ))}
                                </div>
                             )}
                          </div>
                       ))}
                    </div>
                 );
              })()}
            </div>
          )}

      <PromoBannerRenderer page="guias" position="bottom" />
      </div>
    </div>
  );
}
