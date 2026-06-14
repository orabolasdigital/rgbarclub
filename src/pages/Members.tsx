import React, { useEffect, useState } from 'react';
import { StarFour, Lightning, Ticket, Cake, HandFist, Link as LinkIcon, Crown, CalendarCheck, Globe, ChatCircleDots } from '@phosphor-icons/react';
import { Button } from '../components/ui/Button';
import { motion } from 'motion/react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';

const fallbackCommunities = [
    { title: 'RG AGENDA', link: 'https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX', icon: 'calendar' },
    { title: 'RG MEMBROS SP', link: 'https://chat.whatsapp.com/J0A7i3Gos013Jd50fYUVc7', icon: 'chat' },
    { title: 'RG PIG & PISS', link: 'https://chat.whatsapp.com/Hc5bOpMLbjJ16pNXp1qlT1', icon: 'pig' },
    { title: 'RG FIST CLUB', link: 'https://chat.whatsapp.com/L4L0YjackAr1kC3PX4xJmJ', icon: 'fist' },
    { title: 'RG SCAT CLUB', link: 'https://chat.whatsapp.com/IWvYLyrrG7nAxCGauh0Rr6', icon: 'poop' },
    { title: 'GRUPOS ZAP BR', link: 'https://www.rgbarclub.com/post/grupos-de-whatsapp-do-brasil', icon: 'whatsapp' }
];

const renderIcon = (c: any, className: string) => {
    switch(c.icon) {
        case 'calendar': return <i className={`ph ph-calendar-blank ${className}`}></i>;
        case 'chat': return <i className={`ph ph-chat-circle-dots ${className}`}></i>;
        case 'pig': return <i className={`ph ph-piggy-bank ${className}`}></i>;
        case 'poop': return <i className={`ph ph-toilet ${className}`}></i>;
        case 'fist': return <i className={`ph ph-hand-fist ${className}`}></i>;
        case 'whatsapp': return <i className={`ph ph-whatsapp-logo ${className}`}></i>;
        default: return <i className={`ph ph-users-three ${className}`}></i>;
    }
};

export function Members() {
  const { config: wppConfig } = useWhatsApp();
  const wppNum = (wppConfig?.centralNumber || '5511925256659').replace(/\D/g, '');

  const fadeUpVariant = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.175, 0.885, 0.32, 1.275] } }
  };
  
  const [config, setConfig] = useState<any>(null);

  useEffect(() => {
    async function loadConfig() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'home_config'));
        if (snap.exists()) {
          setConfig(snap.data());
        }
      } catch (e) {
        console.error(e);
      }
    }
    loadConfig();
  }, []);

  let communities = fallbackCommunities;
  if (config?.communities && config.communities.length > 0) {
      if (config.communities.length === 3 && config.communities[0].title === '[RG] AGENDA') {
          communities = fallbackCommunities;
      } else {
          const seen = new Set();
          communities = config.communities.filter((c: any) => {
              const url = c.link?.trim() || '';
              if (url && url !== '#' && url !== '/') {
                  if (seen.has(url)) return false;
                  seen.add(url);
              }
              return true;
          });
      }
  }

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      
      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col items-center">
        <PromoBannerRenderer page="membros" position="top" />

      {/* BENEFÍCIOS */}
      <section className="w-full mb-24 mt-12 md:mt-24">
         <div className="flex flex-col items-center gap-3 mb-12 text-center">
            <div className="flex items-center justify-center gap-3 flex-wrap">
               <StarFour size={32} weight="fill" className="text-rg-orange" />
               <h2 className="text-2xl md:text-4xl font-oswald text-rg-orange uppercase mobile-title tracking-widest text-glow">
                 Benefícios para quem é membro ou frequentador do clube
               </h2>
            </div>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full hide-scrollbar" style={{overflowX: 'auto'}}>
            
            {/* Cliente Fiel */}
            <div className="bg-rg-card border border-rg-orange/20 hover:border-rg-orange p-6 md:p-8 flex flex-col justify-between transition-colors shadow-sm group">
               <div>
                  <div className="flex justify-between items-center mb-6">
                     <Lightning size={32} weight="fill" className="text-rg-orange" />
                     <span className="font-oswald text-[10px] md:text-xs bg-rg-orange/10 text-rg-orange px-3 py-1 border border-rg-orange/30 tracking-widest uppercase">🔥 FIDELIDADE</span>
                  </div>
                  <h3 className="font-alfa text-xl mb-4 text-rg-orange uppercase">Cliente Fiel</h3>
                  <p className="font-barlow text-rg-muted mb-6">
                     Você paga <strong className="text-white">R$ 40</strong> entrando na <strong className="text-white">quarta ou na sexta-feira</strong>, das <strong className="text-white">18 às 19h</strong>.<br/><br/><span className="text-rg-gray text-xs italic">*Essa promoção não é válida para os outros dias e não é cumulativa.</span>
                  </p>
               </div>
            </div>

            {/* Cliente Novo */}
            <div className="bg-rg-card border border-rg-green/20 hover:border-rg-green p-6 md:p-8 flex flex-col justify-between transition-colors shadow-sm group">
               <div>
                  <div className="flex justify-between items-center mb-6">
                     <Ticket size={32} weight="fill" className="text-rg-green" />
                     <span className="font-oswald text-[10px] md:text-xs bg-rg-green/10 text-rg-green px-3 py-1 border border-rg-green/30 tracking-widest uppercase">⚡ VOUCHER CONSUMA</span>
                  </div>
                  <h3 className="font-alfa text-xl mb-4 text-rg-green uppercase">Cliente Novo</h3>
                  <p className="font-barlow text-rg-muted mb-6">Para cliente novo, se você fizer o cadastro aqui pelo site, você ganha um <strong className="text-rg-green">voucher de R$ 30</strong> de consumação para usar nas quartas, quintas, sextas e domingos.</p>
               </div>
               <div className="mt-auto">
                  <Button href="/voucher" className="w-full text-rg-green border-rg-green hover:bg-rg-green hover:text-black">Emitir meu Voucher</Button>
               </div>
            </div>

            {/* Aniversariante */}
            <div className="bg-rg-card border border-white/20 hover:border-white p-6 md:p-8 flex flex-col justify-between transition-colors shadow-sm group">
               <div>
                  <div className="flex justify-between items-center mb-6">
                     <Cake size={32} weight="fill" className="text-white" />
                     <span className="font-oswald text-[10px] md:text-xs bg-white/10 text-white px-3 py-1 border border-white/30 tracking-widest uppercase">🎂 VIP NIVER</span>
                  </div>
                  <h3 className="font-alfa text-xl mb-4 text-white uppercase">Aniversariante</h3>
                  <p className="font-barlow text-rg-muted mb-6">Na semana do seu aniversário, você garante uma <strong className="text-white">entrada VIP</strong> para você. Basta levar o seu RG original, na versão física ou no aplicativo oficial.<br/><br/><span className="text-rg-gray text-xs italic">Lembrando que consideramos a semana como 3 dias antes ou 3 dias após a data do seu aniversário.</span></p>
               </div>
               <div className="mt-auto">
                  <Button href={`https://wa.me/${wppNum}?text=Oi%20sou%20aniversariante%20como%20fa%C3%A7o`} className="w-full text-white border-white hover:bg-white hover:text-black tracking-widest uppercase text-xs">Consultar Whatsapp</Button>
               </div>
            </div>

            {/* Membros FIST */}
            <div className="bg-rg-card border border-[#e00000]/20 hover:border-[#e00000] p-6 md:p-8 flex flex-col justify-between transition-colors shadow-sm group">
               <div>
                  <div className="flex justify-between items-center mb-6">
                     <HandFist size={32} weight="fill" className="text-[#e00000]" />
                     <span className="font-oswald text-[10px] md:text-xs bg-[#e00000]/10 text-[#e00000] px-3 py-1 border border-[#e00000]/30 tracking-widest uppercase">👊 FISTERS</span>
                  </div>
                  <h3 className="font-alfa text-xl mb-4 text-[#e00000] uppercase">Membros FIST</h3>
                  <p className="font-barlow text-rg-muted mb-6">Quem faz parte do grupo de WhatsApp dos frequentadores de Fist, paga <strong className="text-white">R$ 50 na entrada</strong> nos eventos Full Fisters (1ª sexta do mês) e Fist Night (3º sábado).<br/><br/><span className="text-rg-gray text-xs italic">Para se cadastrar e entrar no grupo, o cadastro é feito presencialmente no dia desses eventos.</span></p>
               </div>
            </div>

            {/* Membros LEATHER */}
            <div className="bg-rg-card border border-[#a855f7]/20 hover:border-[#a855f7] p-6 md:p-8 flex flex-col justify-between transition-colors shadow-sm group">
               <div>
                  <div className="flex justify-between items-center mb-6">
                     <LinkIcon size={32} weight="fill" className="text-[#a855f7]" />
                     <span className="font-oswald text-[10px] md:text-xs bg-[#a855f7]/10 text-[#a855f7] px-3 py-1 border border-[#a855f7]/30 tracking-widest uppercase">🖤 DRESSCODE</span>
                  </div>
                  <h3 className="font-alfa text-xl mb-4 text-[#a855f7] uppercase">Membros LEATHER</h3>
                  <p className="font-barlow text-rg-muted mb-6">Nos eventos destinados ao couro (All Leather na 3ª sexta e De Hunters no 1º sábado do mês), se você for com o dress code <strong className="text-[#a855f7]">total de couro</strong> (look completo: jaqueta, calça, cap, luvas, óculos), você não paga a entrada.</p>
               </div>
            </div>

            {/* VIP Experience */}
            <div className="bg-rg-card border border-[#eab308]/20 hover:border-[#eab308] p-6 md:p-8 flex flex-col justify-between transition-colors shadow-sm group">
               <div>
                  <div className="flex justify-between items-center mb-6">
                     <Crown size={32} weight="fill" className="text-[#eab308]" />
                     <span className="font-oswald text-[10px] md:text-xs bg-[#eab308]/10 text-[#eab308] px-3 py-1 border border-[#eab308]/30 tracking-widest uppercase">⭐ STAFF</span>
                  </div>
                  <h3 className="font-alfa text-xl mb-4 text-[#eab308] uppercase">VIP Experience</h3>
                  <p className="font-barlow text-rg-muted mb-6">Se você quiser participar de alguma dinâmica dos eventos temáticos, ser um interativo, a gente te dá um <strong className="text-[#eab308]">VIP para você viver essa experiência</strong>.<br/><br/><span className="text-rg-gray text-xs italic">*Não pode ser cliente novo. Basta falar com o staff para eles te orientarem melhor.</span></p>
               </div>
               <div className="mt-auto">
                  <Button href={`https://wa.me/${wppNum}?text=Oi%20gostaria%20de%20saber%20sobre%20ser%20interativo`} className="w-full text-[#eab308] border-[#eab308] hover:bg-[#eab308] hover:text-black uppercase text-xs tracking-widest">Consultar Whatsapp</Button>
               </div>
            </div>

         </div>
      </section>
      </div>

        {/* COMUNIDADES OFICIAIS IDENTICO A HOME */}
        <div className="w-full py-16 md:py-24 px-4 md:px-8 bg-black relative flex flex-col items-center border-t border-transparent z-20" style={{ backgroundImage: 'linear-gradient(to top, rgba(255,77,0,0.03) 0%, transparent 100%)' }}>
            <h2 className="font-alfa text-5xl md:text-6xl text-[#ff4d00] uppercase tracking-tighter leading-none mb-12 md:mb-16 text-center">{config?.communitiesTitle || 'COMUNIDADES OFICIAIS'}</h2>

            <div className="relative group w-full max-w-[1400px] flex justify-center mt-4">
                <div className="flex xl:grid xl:grid-cols-3 gap-4 md:gap-5 overflow-x-auto snap-x snap-mandatory hide-scrollbar justify-start w-full px-4 md:px-0" id="comunidadesScroll">
                    {communities.map((c: any, i: number) => {
                        return (
                            <div key={i} className="min-w-[280px] md:min-w-[320px] xl:min-w-0 border border-white/10 bg-[#060606] flex flex-col items-center p-7 text-center hover:border-[#ff4d00]/50 transition-all relative h-full snap-center group">
                                {renderIcon(c, "text-[44px] md:text-[50px] text-[#ff4d00] mb-5 group-hover:scale-110 transition-transform duration-300 drop-shadow-[0_0_8px_rgba(255,77,0,0.3)]")}
                                <h3 className="font-oswald text-xl md:text-2xl text-[#ff4d00] uppercase tracking-widest leading-tight mb-3 text-center">{c.title}</h3>
                                <div className="font-oswald text-[10px] md:text-[11px] text-[#ff9b0d] border border-[#ff9b0d]/30 px-3 py-1.5 rounded-full uppercase tracking-widest bg-black mb-5 w-fit flex items-center justify-center">
                                    <span className="w-2 h-2 inline-block bg-[#ff9b0d] rounded-full mr-2 animate-pulse"></span> OFICIAL RG
                                </div>
                                <a href={c.link} target="_blank" rel="noreferrer" className="w-full text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black border border-[#ff4d00] transition-colors text-center py-4 font-oswald text-[14px] md:text-[15px] font-bold uppercase tracking-widest rounded-none flex items-center justify-center gap-2 mt-auto">
                                    ACESSAR
                                </a>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
        
        <PromoBannerRenderer page="membros" position="bottom" />
    </div>
  );
}
