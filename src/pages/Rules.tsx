import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as PhosphorIcons from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { Button } from '../components/ui/Button';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DEFAULT_RULES_DATA } from '../data/defaultRules';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';

export function Rules() {
  const [blocks, setBlocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRules = async () => {
      try {
        const docRef = doc(db, 'system_settings', 'rules');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists() && docSnap.data().blocks && docSnap.data().blocks.length > 0) {
          setBlocks(docSnap.data().blocks);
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
      <div className="min-h-[80vh] flex flex-col items-center justify-center text-rg-orange font-alfa uppercase tracking-widest text-xl animate-pulse">
        Carregando Regras...
      </div>
    );
  }

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      
      <section className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col gap-8">
         <PromoBannerRenderer page="regras" position="top" />
        
        {blocks.length === 0 ? (
          <div className="text-center font-barlow text-gray-500 py-20">Nenhuma regra configurada no momento.</div>
        ) : (
          blocks.map((block) => {
            const IconComponent = (PhosphorIcons as any)[block.icon] || PhosphorIcons.Info;
            return (
              <motion.article 
                key={block.id}
                initial="hidden" 
                whileInView="visible" 
                viewport={{ once: true, margin: "-50px" }} 
                variants={fadeUpVariant} 
                className="bg-rg-card border border-white/10 hover:border-rg-orange/50 shadow-inner hover:shadow-[0_0_20px_rgba(255,77,0,0.15)] transition-all duration-300 p-8 flex flex-col gap-6 rounded-md"
              >
                  <div className="flex flex-row items-center gap-3 border-b border-white/10 pb-4 w-full justify-start">
                      <div className="flex items-center justify-center shrink-0 text-rg-orange">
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
                        className="w-full md:w-auto !py-4 !text-base !bg-black !text-rg-orange border border-rg-orange hover:!bg-rg-orange hover:!text-black transition-colors duration-300 whitespace-nowrap"
                      >
                        {block.buttonText}
                      </Button>
                    </div>
                  )}
              </motion.article>
            );
          })
        )}

         <PromoBannerRenderer page="regras" position="bottom" />
      </section>
    </div>
  );
}
