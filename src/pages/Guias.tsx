import React, { useEffect, useState } from 'react';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';
import { collection, query, getDocs, orderBy, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Link } from 'react-router-dom';
import { useTranslation } from '../contexts/LanguageContext';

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
  createdAt: number; // To sort with guides
  type: 'news';
}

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
        const fetchedGuides = querySnapshot.docs.map(d => ({
          id: d.id,
          ...(d.data() as Omit<Guide, 'id' | 'type'>),
          type: 'guide' as const
        })).filter(g => g.visible !== false && g.status !== 'draft')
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
                 createdAt: n.createdAt || (n.date ? new Date(n.date).getTime() : Date.now() - idx * 1000),
                 type: 'news'
              }));
           }
           if (data.communities) {
              fetchedGrupos = data.communities.filter((c: any) => c.status === 'ativo' || !c.status);
           }
           if (data.grupoCategories && Array.isArray(data.grupoCategories)) {
              setGrupoCatsState(data.grupoCategories);
           }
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

        // Fetch Gallery Config to extract social media that shouldn't be in Gallery
        const galleryDoc = await getDoc(doc(db, 'settings', 'gallery_config'));
        let loadedGrupos = fetchedGrupos;
        if (galleryDoc.exists() && galleryDoc.data().categories) {
            const catArr = galleryDoc.data().categories as any[];
            const fbTerms = ["facebook"];
            const midiaTerms = ["xvideos", "x vídeos", "x videos", "twitter", "instagram", "do x", "rg no x", "x e "];
            
            // Check if we already have Facebook groups in fetchedGrupos to avoid duplicates
            const alreadyHasFB = fetchedGrupos.some((g: any) => {
               const catLow = (g.category || '').toLowerCase();
               return catLow.includes('facebook') || g.icon === 'facebook';
            });

            catArr.forEach(cat => {
               const titleLow = cat.title.toLowerCase();
               if (fbTerms.some(t => titleLow.includes(t))) {
                  // Add to grupos if not already present in the unified config
                  if (!alreadyHasFB) {
                     cat.items.forEach((item: any) => {
                        if (item.link) {
                            loadedGrupos.push({
                               title: item.label || cat.title,
                               link: item.link,
                               icon: 'facebook',
                               status: 'ativo',
                               category: 'Grupos Facebook'
                            });
                        }
                     });
                  }
               } else if (midiaTerms.some(t => titleLow.includes(t))) {
                  // Add to midias
                  cat.items.forEach((item: any) => {
                     if (item.link) {
                         loadedMidias.push({
                            title: item.label || cat.title,
                            link: item.link,
                            platform: cat.title,
                            status: 'ativo'
                         });
                     }
                  });
               }
            });
        }
        
        setMidias(loadedMidias);
        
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
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full">
                      {news.map(item => (
                        <div key={item.id} className="bg-[#0A0A0A] border border-white/10 group hover:border-[#ff4d00]/50 transition-colors flex flex-col">
                          <div className="w-full h-48 bg-black overflow-hidden relative">
                              {item.imageUrl ? (
                                <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-[#050505]">
                                  <i className="ph ph-newspaper text-4xl text-[#ff4d00]/30"></i>
                                </div>
                              )}
                          </div>
                          <div className="p-6 flex flex-col flex-grow">
                            <div className="font-oswald text-xs text-gray-500 mb-2 uppercase tracking-widest flex justify-between">
                              <span>{new Date(item.createdAt).toLocaleDateString('pt-BR')}</span>
                              <span className="text-[#ff4d00]">CLIPPING</span>
                            </div>
                            <h2 className="font-oswald font-bold text-2xl uppercase mb-3 text-white group-hover:text-[#ff4d00] transition-colors">{item.title}</h2>
                            <p className="font-barlow text-sm text-gray-400 line-clamp-3 mb-6 flex-grow">
                               {(item as NewsItem).source}
                            </p>
                            <a href={(item as NewsItem).link} target="_blank" rel="noopener noreferrer" className="text-[#ff4d00] font-oswald text-sm uppercase tracking-widest text-left flex items-center gap-2 hover:text-white transition-colors mt-auto">
                              ACESSAR MATÉRIA <i className="ph ph-arrow-square-out"></i>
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
                       // exact match OR substring match for platforms like "XVIDEOS" where user might enter "XVIDEOS 1"
                       return mCat === cat || mCat.toUpperCase().includes(cat.split(' ')[0].toUpperCase()) || (!cats.includes(mCat) && cat === cats[cats.length - 1]);
                    })
                 })).filter(g => g.items.length > 0);

                 return (
                    <div className="flex flex-col gap-12 w-full">
                       {midiasByPlatform.map((group, gIdx) => (
                          <div key={gIdx}>
                             <h2 className="font-oswald text-2xl uppercase tracking-widest text-white mb-6 border-b border-white/10 pb-2">
                               {group.platform}
                             </h2>
                             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                                {group.items.map((m, idx) => (
                                   <a key={idx} href={m.link} target="_blank" rel="noopener noreferrer" className="bg-[#0A0A0A] border border-white/10 flex flex-col group hover:border-[#ff4d00] transition-all overflow-hidden h-full">
                                      {/* Thumbnail area */}
                                      <div className="w-full h-48 bg-black border-b border-white/10 relative overflow-hidden flex items-center justify-center">
                                         {m.img ? (
                                             <img src={m.img} alt={m.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-80 group-hover:opacity-100" referrerPolicy="no-referrer" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                         ) : (
                                             <div className="text-4xl text-gray-700 group-hover:text-[#ff4d00]/50 transition-colors">
                                                 {getIconForMedia(m.title, m.platform)}
                                             </div>
                                         )}
                                         <div className="absolute top-2 right-2 bg-black/80 p-2 rounded text-[#ff4d00] backdrop-blur-sm border border-white/10 text-xl">
                                             {getIconForMedia(m.title, m.platform)}
                                         </div>
                                      </div>
                                      
                                      <div className="p-5 flex-grow flex flex-col justify-between">
                                         <div>
                                            <h3 className="font-oswald text-white uppercase tracking-wider mb-2 line-clamp-2">{m.title}</h3>
                                         </div>
                                         <div className="mt-4 flex items-center gap-2 text-[#ff4d00] font-oswald text-xs uppercase tracking-widest">
                                             Assistir <i className="ph ph-arrow-square-out"></i>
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
                             <h2 className="font-oswald text-2xl uppercase tracking-widest text-white mb-6 border-b border-white/10 pb-2">
                               {group.category}
                             </h2>
                             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                                {group.items.map((g: any, itemIdx: number) => (
                                   <a key={itemIdx} href={g.link} target="_blank" rel="noopener noreferrer" className="bg-[#0A0A0A] border border-[#ff4d00]/30 p-6 flex flex-col items-center justify-between hover:border-[#ff4d00] transition-all group rounded shadow-[0_0_15px_rgba(255,77,0,0.05)] hover:shadow-[0_0_20px_rgba(255,77,0,0.15)] hover:-translate-y-1 h-full gap-4 text-center">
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
