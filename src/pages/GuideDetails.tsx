import React, { useEffect, useState } from 'react';
import { useParams, Navigate, Link } from 'react-router-dom';
import { collection, query, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Helmet } from 'react-helmet-async';
import { CaretLeft } from '@phosphor-icons/react';

interface Guide {
  id: string;
  title: string;
  excerpt?: string;
  content: string;
  imageUrl?: string;
  createdAt: number;
  slug?: string;
  slugHistory?: string[];
}

export function GuideDetails() {
  const { slug } = useParams<{ slug: string }>();
  const [guide, setGuide] = useState<Guide | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    async function fetchGuide() {
      try {
        if (!slug) return;
        
        let guidesData: Guide[] = [];
        const cached = localStorage.getItem('RAW_GUIDES');
        if (cached) {
            guidesData = JSON.parse(cached);
        } else {
            const q = query(collection(db, 'guides'));
            const querySnapshot = await getDocs(q);
            guidesData = querySnapshot.docs.map(doc => ({
              id: doc.id,
              ...doc.data()
            })) as Guide[];
            localStorage.setItem('RAW_GUIDES', JSON.stringify(guidesData));
        }

        // Find the guide by slug, or slugHistory, or generated slug
        const found = guidesData.find(g => {
            if (g.slug === slug) return true;
            if (g.slugHistory && g.slugHistory.includes(slug)) return true;
            const generated = g.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
            return generated === slug;
        });

        if (found) {
            setGuide(found);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchGuide();
  }, [slug]);

  if (loading) {
    return (
      <div className="w-full min-h-screen bg-black flex items-center justify-center">
        <div className="font-alfa text-[#ff4d00] animate-pulse">CARREGANDO GUIA...</div>
      </div>
    );
  }

  if (!guide) {
    return <Navigate to="/guias" replace />;
  }

  // Se o slug acessado é do history e não o atual, poderíamos fazer um replace na URL, mas vamos apenas exibir.
  
  return (
    <>
      <Helmet>
        <title>{guide.title} | RG Bar Club</title>
        <meta name="description" content={guide.excerpt || guide.title} />
      </Helmet>

      <div className="w-full flex-grow flex flex-col items-center bg-black min-h-screen text-white pb-20">
        
        {/* Banner Hero */}
        <div className="w-full h-[40vh] md:h-[50vh] xl:h-[60vh] relative border-b border-[#ff4d00]/20">
          {guide.imageUrl ? (
            <img src={guide.imageUrl} alt={guide.title} className="w-full h-full object-cover opacity-60" />
          ) : (
            <div className="w-full h-full bg-[#050505] flex items-center justify-center">
               <i className="ph ph-article text-6xl text-[#ff4d00]/30"></i>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent"></div>
          
          <div className="absolute inset-x-0 bottom-0 p-6 md:p-12 w-full max-w-5xl mx-auto flex flex-col items-center text-center">
            <h1 className="font-alfa text-3xl md:text-5xl lg:text-6xl text-[#ff4d00] uppercase tracking-tighter drop-shadow-lg leading-none mb-4">
               {guide.title}
            </h1>
            <div className="font-oswald text-xs md:text-sm text-gray-300 uppercase tracking-widest flex items-center gap-3">
               <span>{new Date(guide.createdAt).toLocaleDateString('pt-BR')}</span>
               <span className="w-1 h-1 rounded-full bg-[#ff4d00]"></span>
               <span>EQUIPE RG</span>
            </div>
          </div>
        </div>

        {/* Barra de Voltar */}
        <div className="w-full border-b border-white/5 bg-[#050505]">
           <div className="max-w-4xl mx-auto px-4 py-3">
              <Link to="/guias" className="flex items-center gap-2 text-gray-400 hover:text-[#ff4d00] font-oswald text-sm uppercase tracking-widest transition-colors w-fit">
                 <CaretLeft size={16} />
                 VOLTAR PARA GUIAS
              </Link>
           </div>
        </div>

        {/* Texto do Guia */}
        <div className="w-full max-w-4xl mx-auto px-4 lg:px-8 py-10 md:py-16">
            <div 
               className="prose prose-invert prose-p:font-barlow prose-p:text-gray-300 prose-p:text-lg prose-p:leading-relaxed prose-headings:font-alfa prose-headings:text-[#ff4d00] prose-a:text-[#ff4d00] max-w-none prose-img:rounded-md prose-img:border prose-img:border-white/10 mt-4 custom-wysiwyg-content"
               dangerouslySetInnerHTML={{ __html: guide.content }} 
            />
        </div>

      </div>
    </>
  );
}
