import React, { useEffect, useState } from 'react';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { collection, query, getDocs, orderBy, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Link } from 'react-router-dom';

interface Guide {
  id: string;
  title: string;
  excerpt?: string;
  content: string;
  imageUrl?: string;
  createdAt: number;
  slug?: string;
  type: 'guide';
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
  const [activeTab, setActiveTab] = useState<'guias'|'midias'|'grupos'>('guias');
  const [guides, setGuides] = useState<(Guide | NewsItem)[]>([]);
  const [midias, setMidias] = useState<any[]>([]);
  const [grupos, setGrupos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Guias | RG Bar Club";
    async function fetchData() {
      try {
        // Fetch Guides
        const q = query(collection(db, 'guides'), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const fetchedGuides = querySnapshot.docs.map(d => ({
          id: d.id,
          ...d.data(),
          type: 'guide'
        })) as Guide[];

        // Fetch Clipping & Grupos (home_config)
        const homeDoc = await getDoc(doc(db, 'settings', 'home_config'));
        let fetchedNews: NewsItem[] = [];
        let fetchedGrupos: any[] = [];
        if (homeDoc.exists()) {
           const data = homeDoc.data();
           if (data.news) {
              fetchedNews = data.news.map((n: any, idx: number) => ({
                 id: `news_${idx}`,
                 title: n.title,
                 source: n.source,
                 link: n.link,
                 imageUrl: n.image,
                 createdAt: n.date ? new Date(n.date).getTime() : Date.now(),
                 type: 'news'
              }));
           }
           if (data.communities) {
              fetchedGrupos = data.communities.filter((c: any) => c.status === 'ativo' || !c.status);
           }
        }

        // Mix and Sort Guides + News
        const mixed = [...fetchedGuides, ...fetchedNews].sort((a, b) => b.createdAt - a.createdAt);
        setGuides(mixed);

        // Fetch Midias
        const midiasDoc = await getDoc(doc(db, 'settings', 'midias_config'));
        let loadedMidias: any[] = [];
        if (midiasDoc.exists() && midiasDoc.data().mediaItems) {
           loadedMidias = midiasDoc.data().mediaItems.filter((m: any) => m.status === 'ativo');
        }

        // Fetch Gallery Config to extract social media that shouldn't be in Gallery
        const galleryDoc = await getDoc(doc(db, 'settings', 'gallery_config'));
        let loadedGrupos = fetchedGrupos;
        if (galleryDoc.exists() && galleryDoc.data().categories) {
            const catArr = galleryDoc.data().categories as any[];
            const fbTerms = ["facebook"];
            const midiaTerms = ["xvideos", "x vídeos", "x videos", "twitter", "instagram", "do x", "rg no x", "x e "];
            
            catArr.forEach(cat => {
               const titleLow = cat.title.toLowerCase();
               if (fbTerms.some(t => titleLow.includes(t))) {
                  // Add to grupos
                  cat.items.forEach((item: any) => {
                     if (item.link) {
                         loadedGrupos.push({
                            title: item.label || cat.title,
                            link: item.link,
                            icon: 'facebook',
                            status: 'ativo'
                         });
                     }
                  });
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
        setGrupos(loadedGrupos);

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
      if (icon === 'telegram') return <i className="ph ph-paper-plane"></i>;
      if (icon === 'instagram') return <i className="ph ph-instagram-logo"></i>;
      if (icon === 'twitter') return <i className="ph ph-twitter-logo"></i>;
      if (icon === 'facebook') return <i className="ph ph-facebook-logo"></i>;
      return <i className="ph ph-users-three"></i>;
  };

  return (
    <div className="w-full flex-grow flex flex-col items-center bg-black min-h-screen text-white">
      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col items-center">
          <PromoBannerRenderer page="guias" position="top" />

          {/* TABS */}
          <div className="flex gap-4 mb-10 overflow-x-auto w-full justify-start md:justify-center border-b border-white/10 pb-2">
             <button onClick={() => setActiveTab('guias')} className={`uppercase font-oswald tracking-widest px-4 py-2 transition-colors whitespace-nowrap ${activeTab === 'guias' ? 'text-[#ff4d00] border-b-2 border-[#ff4d00]' : 'text-gray-400 hover:text-white'}`}>Guias</button>
             <button onClick={() => setActiveTab('midias')} className={`uppercase font-oswald tracking-widest px-4 py-2 transition-colors whitespace-nowrap ${activeTab === 'midias' ? 'text-[#ff4d00] border-b-2 border-[#ff4d00]' : 'text-gray-400 hover:text-white'}`}>Mídias</button>
             <button onClick={() => setActiveTab('grupos')} className={`uppercase font-oswald tracking-widest px-4 py-2 transition-colors whitespace-nowrap ${activeTab === 'grupos' ? 'text-[#ff4d00] border-b-2 border-[#ff4d00]' : 'text-gray-400 hover:text-white'}`}>Grupos</button>
          </div>
          
          {loading ? (
            <div className="font-alfa text-[#ff4d00] animate-pulse">CARREGANDO...</div>
          ) : (
            <div className="w-full">
              {activeTab === 'guias' && (
                  guides.length === 0 ? (
                    <div className="font-barlow text-gray-400 text-center py-10">Nenhum guia ou matéria publicado ainda.</div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full">
                      {guides.map(item => (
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
                            <div className="font-oswald text-xs text-gray-500 mb-2 uppercase tracking-widest flex justify-between">
                              <span>{new Date(item.createdAt).toLocaleDateString('pt-BR')}</span>
                              <span className="text-[#ff4d00]">{item.type === 'guide' ? 'GUIA' : 'NOTÍCIA'}</span>
                            </div>
                            <h2 className="font-oswald text-xl uppercase mb-3 text-white">{item.title}</h2>
                            <p className="font-barlow text-sm text-gray-400 line-clamp-3 mb-6 flex-grow">
                               {item.type === 'guide' ? (item as Guide).excerpt || (item as Guide).content.replace(/<[^>]*>?/gm, '') : (item as NewsItem).source}
                            </p>
                            {item.type === 'guide' ? (
                                <Link to={`/guias/${getSlug(item as Guide)}`} className="text-[#ff4d00] font-oswald text-sm uppercase tracking-widest text-left flex items-center gap-2 hover:text-white transition-colors mt-auto">
                                  LER MAIS <i className="ph ph-arrow-right"></i>
                                </Link>
                            ) : (
                                <a href={(item as NewsItem).link} target="_blank" rel="noopener noreferrer" className="text-[#ff4d00] font-oswald text-sm uppercase tracking-widest text-left flex items-center gap-2 hover:text-white transition-colors mt-auto">
                                  ACESSAR MATÉRIA <i className="ph ph-arrow-square-out"></i>
                                </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )
              )}

              {activeTab === 'midias' && (
                 midias.length === 0 ? (
                  <div className="font-barlow text-gray-400 text-center py-10">Nenhuma mídia cadastrada ainda.</div>
                 ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full">
                     {midias.map((m, idx) => (
                        <a key={idx} href={m.link} target="_blank" rel="noopener noreferrer" className="bg-[#0A0A0A] border border-white/10 p-6 flex items-center gap-4 hover:border-[#ff4d00] hover:bg-[#111] transition-all group">
                           <div className="text-3xl text-gray-500 group-hover:text-[#ff4d00] transition-colors">
                              {getIconForMedia(m.title, m.platform)}
                           </div>
                           <div className="flex-grow">
                              <h3 className="font-oswald text-white uppercase tracking-wider">{m.title}</h3>
                           </div>
                           <i className="ph ph-caret-right text-gray-600 group-hover:text-[#ff4d00]"></i>
                        </a>
                     ))}
                  </div>
                 )
              )}

              {activeTab === 'grupos' && (
                 grupos.length === 0 ? (
                  <div className="font-barlow text-gray-400 text-center py-10">Nenhum grupo cadastrado ainda.</div>
                 ) : (
                  <div className="flex flex-col gap-4 max-w-3xl mx-auto w-full">
                     {grupos.map((g, idx) => (
                        <a key={idx} href={g.link} target="_blank" rel="noopener noreferrer" className="bg-[#0A0A0A] border border-[#ff4d00]/30 p-4 md:p-6 flex items-center justify-between hover:border-[#ff4d00] transition-all group rounded-sm shadow-[0_0_15px_rgba(255,77,0,0.05)] hover:shadow-[0_0_20px_rgba(255,77,0,0.15)] hover:-translate-y-1">
                           <div className="flex items-center gap-4 max-w-[80%]">
                              <div className="w-12 h-12 rounded-full bg-black border border-[#ff4d00]/30 flex items-center justify-center text-[#ff4d00] text-2xl shrink-0 group-hover:bg-[#ff4d00] group-hover:text-black transition-colors">
                                 {getIconForGroup(g.icon)}
                              </div>
                              <div className="flex flex-col overflow-hidden">
                                 <h4 className="font-oswald font-bold uppercase tracking-wider text-white text-base md:text-lg truncate">{g.title}</h4>
                                 <span className="font-oswald text-[#ff4d00] text-xs uppercase tracking-widest hidden sm:block">PARTICIPAR AGORA</span>
                              </div>
                           </div>
                           <span className="bg-[#050505] border border-white/10 px-4 py-2 font-oswald text-xs md:text-sm uppercase tracking-widest text-white group-hover:bg-white group-hover:text-black shrink-0 transition-colors">
                             ENTRAR
                           </span>
                        </a>
                     ))}
                  </div>
                 )
              )}
            </div>
          )}

      <PromoBannerRenderer page="guias" position="bottom" />
      </div>
    </div>
  );
}
