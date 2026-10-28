import React, { useEffect, useState } from 'react';
import { StarFour, Lightning, Ticket, Cake, HandFist, Link as LinkIcon, Crown, CalendarCheck, Globe, ChatCircleDots, TShirt, Coins } from '@phosphor-icons/react';
import { Button } from '../components/ui/Button';
import { motion } from 'motion/react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';

const renderBlockIcon = (iconName: string, color: string) => {
  switch (iconName) {
    case 'lightning': return <Lightning size={32} weight="fill" color={color} />;
    case 'ticket': return <Ticket size={32} weight="fill" color={color} />;
    case 'cake': return <Cake size={32} weight="fill" color={color} />;
    case 'fist':
    case 'hand-fist': return <HandFist size={32} weight="fill" color={color} />;
    case 'link': return <LinkIcon size={32} weight="fill" color={color} />;
    case 'crown': return <Crown size={32} weight="fill" color={color} />;
    case 't-shirt': return <TShirt size={32} weight="fill" color={color} />;
    case 'coins': return <Coins size={32} weight="fill" color={color} />;
    case 'calendar':
    case 'calendar-check': return <CalendarCheck size={32} weight="fill" color={color} />;
    default:
      return <StarFour size={32} weight="fill" color={color} />;
  }
};

const fallbackCommunities = [
    { title: '[RG] AGENDA (Comunidade)', link: 'https://chat.whatsapp.com/JJJ69o2yeVmDHljtbNDQD5', icon: 'calendar', desc: 'Canal de divulgação semanal dos eventos e recados do RG Bar Club, aberto a todos, só os administradores podem postar!' },
    { title: '[RG] CLUBE SP', link: 'https://chat.whatsapp.com/LYo4R3jOCdFAKgmAjTuaha', icon: 'chat', desc: '' },
    { title: '[RG] MEMBROS', link: 'https://chat.whatsapp.com/Kl21PU5wDqI8FNmAJw350n', icon: 'chat', desc: 'Apenas frequentadores e membros de São Paulo. Grupo destinado a conversas quentes entre homens e que curtem todos os tipos de fetiche e que frequentam o RG. Qualquer compartilhamento inadequado ou ofensa resulta em remoção e bloqueio imediato.' },
    { title: '[RG] PIG & PISS', link: 'https://chat.whatsapp.com/Hc5bOpMLbjJ16pNXp1qlT1', icon: 'pig', desc: 'Apenas frequentadores e membros que residem em São Paulo. Grupo destinado para quem curte pig, piss, spit e fluidos corporais. Qualquer compartilhamento inadequado ou ofensa resulta em remoção e bloqueio imediato.' },
    { title: '[RG] FIST CLUB', link: 'https://chat.whatsapp.com/L4L0YjackAr1kC3PX4xJmJ', icon: 'fist', desc: 'Apenas frequentadores e membros das noites de Fisting do clube. Grupo destinado para quem é praticante e frequentador de fist. Saiu por qualquer motivo, só entra fazendo cadastro presencialmente no evento de fisting' },
    { title: '[RG] SCAT CLUB', link: 'https://chat.whatsapp.com/IWvYLyrrG7nAxCGauh0Rr6', icon: 'poop', desc: 'Apenas frequentadores e membros do evento Scat Raw do clube. Grupo destinado para quem é praticante de scat e praticas extremas. Saiu por qualquer motivo, só entra com o próximo voucher de compra do evento.' },
    { title: '[RG] BRASIL', link: 'https://www.rgbarclub.com/guias/gruposwhatsapprgbarclub', icon: 'whatsapp', desc: 'Lista de links de grupos de whatsapp do Brasil todo' }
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
  const wppNum = (wppConfig?.centralNumber || '5511926596659').replace(/\D/g, '');

  const fadeUpVariant = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.175, 0.885, 0.32, 1.275] } }
  };
  
  const [config, setConfig] = useState<any>(null);
  const [membersConfig, setMembersConfig] = useState<any>(null);

  useEffect(() => {
    async function loadConfig() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'home_config'));
        if (snap.exists()) {
          setConfig(snap.data());
        }
        
        const membersSnap = await getDoc(doc(db, 'settings', 'members_config'));
        if (membersSnap.exists()) {
           setMembersConfig(membersSnap.data());
        } else {
           // Provide fallback for initial render if no config exists yet in firestore
           setMembersConfig({
             title: 'Benefícios para quem é membro ou frequentador do clube',
             blocks: [
               { title: '1ª Hora', tag: '🔥 1ª HORA', description: 'Nas quartas, sextas e domingos, a entrada das 18h às 19h é <strong className="text-white">R$ 40</strong>. Passou desse horário, é cobrado o valor cheio de balcão.<br/><br/><span className="text-rg-gray text-xs italic">*Essa promoção não é cumulativa e pode sofrer alteração.</span>', icon: 'lightning', color: '#ff4d00', buttonText: 'Agenda', buttonLink: '/agenda' },
               { title: 'Primeira Vez?', tag: '⚡ VOUCHER CONSUMA', description: 'Para cliente novo, se você fizer o cadastro aqui pelo site, você ganha um <strong className="text-[#22c55e]">voucher de R$ 30</strong> de consumação para usar nas quartas, quintas, sextas e domingos.', icon: 'ticket', color: '#22c55e', buttonText: 'Emitir meu Voucher', buttonLink: '/voucher' },
               { title: 'Aniversariante', tag: '🎂 VIP NIVER', description: 'Na semana do seu aniversário, você garante uma <strong className="text-white">entrada VIP</strong> para você. Basta levar o seu RG original, na versão física ou no aplicativo oficial.<br/><br/><span className="text-rg-gray text-xs italic">Lembrando que consideramos a semana como 3 dias antes ou 3 dias após a data do seu aniversário.</span>', icon: 'cake', color: '#ffffff', buttonText: 'Consultar Whatsapp', buttonLink: `https://wa.me/${wppNum}?text=Oi%20sou%20aniversariante%20como%20fa%C3%A7o` },
               { title: 'Membros FIST', tag: '⏳ ENCERRA EM 2027', description: 'Quem faz parte do grupo de WhatsApp dos frequentadores de Fist, paga <strong className="text-white">R$ 50 na entrada</strong> nos eventos Full Fisters (1ª sexta do mês) e Fist Night (3º sábado).<br/><br/><span className="text-rg-gray text-xs italic">Para se cadastrar e entrar no grupo, o cadastro é feito presencialmente no dia desses eventos.<br/><span class="text-amber-400 text-xs font-semibold">⚠️ Válida até 31/12/2026. A partir de 2027 deixará de existir.</span></span>', icon: 'fist', color: '#e00000', buttonText: 'Próximos Encontros', buttonLink: '/agenda' },
               { title: 'Membros LEATHER', tag: '⏳ ENCERRA EM 2027', description: 'Nos eventos destinados ao couro (All Leather na 3ª sexta e <strong className="text-white">The Hunters</strong> no 1º sábado do mês), se você for com o dress code <strong className="text-[#a855f7]">total de couro</strong> (look completo: jaqueta, calça, cap, luvas, óculos), você não paga a entrada.<br/><span class="text-amber-400 text-xs font-semibold">⚠️ Válida até 31/12/2026. A partir de 2027 deixará de existir.</span>', icon: 't-shirt', color: '#a855f7', buttonText: 'Próximos Encontros', buttonLink: '/agenda' },
               { title: 'Desafio VIP', tag: '⭐ DESAFIO VIP', description: 'Em alguns eventos semanais teremos desafios para os frequentadores se candidatarem. Os selecionados ganharão <strong className="text-[#eab308]">entrada cortesia + kit drink + kit banho</strong> para participar da experiência do desafio.<br/><br/><span className="text-rg-gray text-xs italic">*Consulte os eventos com desafios e fale com o staff para se candidatar.</span>', icon: 'crown', color: '#eab308', buttonText: 'Consultar Whatsapp', buttonLink: `https://wa.me/${wppNum}?text=Oi%20gostaria%20de%20saber%20sobre%20o%20Desafio%20VIP` },
               { title: 'Juntou Ganhou', tag: '💎 PONTOS VIP', description: 'Comprando ingresso antecipado pelo site ou no balcão você acumula pontos para trocar por entradas VIPs no sábado. Juntando <strong className="text-[#38bdf8]">100 pontos</strong> ganha <strong className="text-white">1 entrada VIP</strong> para o sábado válida para o mês.<br/><br/><span className="text-rg-gray text-xs italic">*Não é cumulativo. Para ver sua pontuação, acesse a área de clientes.</span>', icon: 'coins', color: '#38bdf8', buttonText: 'Área do Cliente', buttonLink: '/clientes' },
               { title: 'VIP Semanal', tag: '🎟️ FREQUÊNCIA', description: 'Comprando <strong className="text-white">duas entradas na mesma semana</strong> (seja antecipado pelo site ou no balcão) você ganha <strong className="text-[#f43f5e]">1 entrada cortesia</strong> para usar em até 15 dias.<br/><br/><span className="text-rg-gray text-xs italic">*Não é cumulativo. Acompanhe pela área de membros.</span>', icon: 'calendar', color: '#f43f5e', buttonText: 'Área de Membros', buttonLink: '/clientes' }
             ]
           });
        }
      } catch (e) {
        console.error(e);
      }
    }
    loadConfig();
  }, [wppNum]);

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
      <SEO 
         title={membersConfig?.seoTitle || "Membros"} 
         description={membersConfig?.seoDescription || "Benefícios e vantagens para membros do RG Bar Club."} 
         keywords={membersConfig?.seoKeywords}
         image={membersConfig?.seoImage}
         ogTitle={membersConfig?.ogTitle}
         noindex={membersConfig?.seoNoindex || false}
         ogDescription={membersConfig?.ogDescription}
      />
      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col items-center">
        <PromoBannerRenderer page="membros" position="top" />



      {/* BENEFÍCIOS */}
      <section className="w-full mb-24 mt-8">
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full hide-scrollbar">
            
            {(membersConfig?.blocks || []).map((b: any, i: number) => {
               // Render helper for colors and icons
               const hex = b.color || '#ffffff';
               
               return (
                  <div key={b.id || i} className="bg-rg-card p-6 md:p-8 flex flex-col justify-between transition-colors shadow-sm group" style={{ border: `1px solid ${hex}33` }} onMouseEnter={(e) => { e.currentTarget.style.borderColor = hex; }} onMouseLeave={(e) => { e.currentTarget.style.borderColor = `${hex}33`; }}>
                     <div>
                        <div className="flex justify-between items-center mb-6">
                           <div className="flex items-center shrink-0">
                              {renderBlockIcon(b.icon, hex)}
                           </div>
                           <span className="font-oswald text-[10px] md:text-xs px-3 py-1 tracking-widest uppercase ml-auto" style={{ backgroundColor: `${hex}1a`, color: hex, border: `1px solid ${hex}4d` }}>{b.tag}</span>
                        </div>
                        <h3 className="font-alfa text-xl mb-4 uppercase" style={{ color: hex }}>{b.title}</h3>
                        <p className="font-barlow text-rg-muted mb-6" dangerouslySetInnerHTML={{ __html: (b.description || '').replace(/\r?\n/g, '<br/>') }}></p>
                     </div>
                     
                     {b.buttonText && b.buttonLink && (
                        <div className="mt-auto">
                           <Button href={b.buttonLink} className="w-full tracking-widest uppercase text-xs hover:text-black" style={{ color: hex, borderColor: hex, backgroundColor: 'transparent' }} onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = hex; e.currentTarget.style.color = 'black'; }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = hex; }}>
                               {b.buttonText}
                           </Button>
                        </div>
                     )}
                  </div>
               );
            })}

         </div>
      </section>
      </div>
        <PromoBannerRenderer page="membros" position="bottom" />
    </div>
  );
}
