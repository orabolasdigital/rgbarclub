import React, { useEffect, useState } from 'react';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { collection, query, getDocs, orderBy } from 'firebase/firestore';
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
}

export function Guias() {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Guias | RG Bar Club";
    async function fetchGuides() {
      try {
        const q = query(collection(db, 'guides'), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const fetched = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Guide[];
        setGuides(fetched);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchGuides();
  }, []);

  const getSlug = (guide: Guide) => {
      if (guide.slug) return guide.slug;
      return guide.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  };

  return (
    <>
      <div className="w-full flex-grow flex flex-col items-center bg-black min-h-screen text-white">
        <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col items-center">
            <PromoBannerRenderer page="guias" position="top" />
            
            {loading ? (
              <div className="font-alfa text-[#ff4d00] animate-pulse">CARREGANDO...</div>
            ) : guides.length === 0 ? (
              <div className="font-barlow text-gray-400">Nenhum guia publicado ainda.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full">
                {guides.map(guide => (
                  <div key={guide.id} className="bg-[#0A0A0A] border border-white/10 group hover:border-[#ff4d00]/50 transition-colors flex flex-col">
                    <div className="w-full h-48 bg-black overflow-hidden relative">
                        {guide.imageUrl ? (
                          <img src={guide.imageUrl} alt={guide.title} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-[#050505]">
                            <i className="ph ph-article text-4xl text-[#ff4d00]/30"></i>
                          </div>
                        )}
                    </div>
                    <div className="p-6 flex flex-col flex-grow">
                      <div className="font-oswald text-xs text-gray-500 mb-2 uppercase tracking-widest">
                        {new Date(guide.createdAt).toLocaleDateString('pt-BR')}
                      </div>
                      <h2 className="font-oswald text-xl uppercase mb-3 text-white">{guide.title}</h2>
                      <p className="font-barlow text-sm text-gray-400 line-clamp-3 mb-6 flex-grow">
                         {guide.excerpt || guide.content.replace(/<[^>]*>?/gm, '')}
                      </p>
                      <Link to={`/guias/${getSlug(guide)}`} className="text-[#ff4d00] font-oswald text-sm uppercase tracking-widest text-left flex items-center gap-2 hover:text-white transition-colors">
                        LER MAIS <i className="ph ph-arrow-right"></i>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
        <PromoBannerRenderer page="guias" position="bottom" />
        </div>
      </div>
    </>
  );
}
