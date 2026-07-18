import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as PhosphorIcons from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { Button } from '../components/ui/Button';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DEFAULT_RULES_DATA } from '../data/defaultRules';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';

export function Rules() {
  const [blocks, setBlocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<any>({});

  useEffect(() => {
    const fetchRules = async () => {
      try {
        const docRef = doc(db, 'system_settings', 'rules');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.blocks && data.blocks.length > 0) {
            setBlocks(data.blocks);
          } else {
            setBlocks(DEFAULT_RULES_DATA);
          }
          setConfig(data);
        } else {
          // Fallback if no custom rules
          setBlocks(DEFAULT_RULES_DATA);
        }
      } catch (error) {
        console.error('Error fetching rules:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchRules();
  }, []);

  const fadeUpVariant = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.175, 0.885, 0.32, 1.275] } }
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center text-[#ff4d00] font-alfa uppercase tracking-widest text-xl animate-pulse">
        Carregando Regras...
      </div>
    );
  }

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      <SEO 
         title={config.seoTitle || "Regras"} 
         description={config.seoDescription || "Conheça as regras e normas de convivência do RG Bar Club."} 
         keywords={config.seoKeywords}
         image={config.seoImage}
         ogTitle={config.ogTitle}
         noindex={config?.seoNoindex || false}
         ogDescription={config.ogDescription}
      />
      <section className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col gap-8">
         <PromoBannerRenderer page="regras" position="top" />
        
        {blocks.length === 0 ? (
          <div className="text-center font-barlow text-gray-500 py-20">Nenhuma regra configurada no momento.</div>
        ) : (
          blocks.map((block) => {
            const IconComponent = (PhosphorIcons as any)[block.icon] || PhosphorIcons.Info;
            return (
              <article 
                key={block.id}
                className="bg-[#0a0a0a] border border-white/10 hover:border-[#ff4d00]/50 shadow-inner hover:shadow-[0_0_20px_rgba(255,77,0,0.15)] transition-all duration-300 p-8 flex flex-col gap-6 rounded-md"
              >
                  <div className="flex flex-row items-center gap-3 border-b border-white/10 pb-4 w-full justify-start">
                      <div className="flex items-center justify-center shrink-0 text-[#ff4d00]">
                        <IconComponent className="w-6 h-6 md:w-8 md:h-8" weight="duotone" />
                      </div>
                      <h2 className="text-xl md:text-2xl font-barlow font-bold text-white uppercase leading-none tracking-wide">
                          {block.title}
                      </h2>
                  </div>
                  
                  <div className="text-gray-300 font-barlow text-base md:text-lg leading-relaxed flex flex-col w-full html-content text-justify" dangerouslySetInnerHTML={{ __html: block.content }} />
                  
                  {block.buttonText && block.buttonLink && (
                    <div className="mt-4 pt-4 flex justify-start">
                      <Button 
                        href={block.buttonLink} 
                        className="w-full md:w-auto !py-4 !text-base !bg-black !text-[#ff4d00] border border-[#ff4d00] hover:!bg-[#ff4d00] hover:!text-black transition-colors duration-300 whitespace-nowrap"
                      >
                        {block.buttonText}
                      </Button>
                    </div>
                  )}
              </article>
            );
          })
        )}

         <PromoBannerRenderer page="regras" position="bottom" />
      </section>
    </div>
  );
}
