import React, { useEffect, useState } from 'react';
import { StarFour, Lightning, Ticket, Cake, Crown, CalendarCheck, Coins, Star, UserPlus } from '@phosphor-icons/react';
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
    case 'crown': return <Crown size={32} weight="fill" color={color} />;
    case 'coins': return <Coins size={32} weight="fill" color={color} />;
    case 'calendar':
    case 'calendar-check': return <CalendarCheck size={32} weight="fill" color={color} />;
    case 'star': return <Star size={32} weight="fill" color={color} />;
    case 'user-plus':
    case 'novatos': return <UserPlus size={32} weight="fill" color={color} />;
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

export function Members() {
  const { config: wppConfig } = useWhatsApp();
  const wppNum = (wppConfig?.centralNumber || '5511926596659').replace(/\D/g, '');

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
           setMembersConfig({
             title: 'VANTAGENS EXCLUSIVAS PARA QUEM FREQUENTA O CLUBE',
             blocks: [
               { title: 'Voucher Consuma', tag: '🎟️ R$ 30 CONSUMAÇÃO', description: 'Clientes que ainda não possuem cadastro no RG ganham um voucher de R$ 30 em consumação ao realizar o primeiro cadastro pelo site ou balcão com entrada regular. Não cumulativo com ingressos promocionais (First Time, Novatos). Limitado a um por CPF.', icon: 'ticket', color: '#22C55E', buttonText: 'Quero meu voucher', buttonLink: '/voucher' },
               { title: 'First Time', tag: '⚡ ENTRADA R$ 45', description: 'Chegue mais cedo e comece a noite com economia: entrada promocional de R$ 45 às quartas (18h às 19h) e domingos (16h às 17h). Por ser ingresso promocional reduzido, anula automaticamente o voucher de consumação e outras promoções cumulativas.', icon: 'lightning', color: '#F59E0B', buttonText: 'Consultar WhatsApp', buttonLink: `https://wa.me/${wppNum}` },
               { title: 'Novatos', tag: '🆕 ENTRADA R$ 50', description: 'Entrada promocional de R$ 50 nas sextas-feiras e nos eventos especiais THE HUNTERS: GANGBANG e VALE TUDO: NOVATOS. Exclusivo para quem nunca se cadastrou no RG.', icon: 'novatos', color: '#3B82F6', buttonText: 'Consultar WhatsApp', buttonLink: `https://wa.me/${wppNum}` },
               { title: 'VIP Niver', tag: '🎂 ENTRADA CORTESIA', description: 'Comemore seu aniversário no RG com 1 entrada cortesia! Válido no dia do aniversário, até 3 dias antes ou até 3 dias depois. Apresente documento original com foto.', icon: 'cake', color: '#EC4899', buttonText: 'Ver benefício', buttonLink: `https://wa.me/${wppNum}` },
               { title: 'Semanada', tag: '📅 COMPRE 2, GANHE 1 VIP', description: 'Compre 2 ingressos na mesma semana (quarta a domingo) e ganhe 1 entrada cortesia para curtir mais uma noite no clube dentro da mesma semana.', icon: 'calendar', color: '#FF4D00', buttonText: 'CONSULTAR BENEFÍCIO', buttonLink: '/membros' },
               { title: 'Junte e Ganhe', tag: '💎 100 PONTOS = 1 VIP', description: '20 pontos por compra antecipada e 10 pontos no balcão. Ao somar 100 pontos, troque por 1 ingresso VIP de sábado! Pontos válidos por 90 dias.', icon: 'coins', color: '#06B6D4', buttonText: 'Consultar meus pontos', buttonLink: '/membros' },
               { title: 'Desafio da Noite', tag: '👑 EXPERIÊNCIA EXCLUSIVA', description: 'Participe dos desafios temáticos e ganhe Entrada Cortesia + Kit Consumação (água + cerveja ou refri) + Kit Banho (toalha e chinelo inclusos). Apenas frequentadores cadastrados.', icon: 'crown', color: '#A855F7', buttonText: 'Participar do desafio', buttonLink: `https://wa.me/${wppNum}` },
               { title: 'Top Membro', tag: '🖤 TOP 10 CONSUMO (90 DIAS)', description: 'Os 10 maiores consumidores do clube nos últimos 90 dias ganham 1 entrada cortesia para a edição especial do último sábado do mês.', icon: 'star', color: '#FACC15', buttonText: 'Ver meu ranking', buttonLink: '/membros' }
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
         title={membersConfig?.seoTitle || "Vantagens para Membros | RG Bar Club"} 
         description={membersConfig?.seoDescription || "Benefícios e vantagens exclusivas para membros e frequentadores do RG Bar Club."} 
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
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h1 className="font-alfa text-2xl md:text-4xl text-white uppercase tracking-wider mb-4">
              {membersConfig?.title || 'VANTAGENS EXCLUSIVAS PARA QUEM FREQUENTA O CLUBE'}
            </h1>
            <p className="font-barlow text-gray-300 text-sm md:text-base">
              Aproveite os 8 benefícios e programas de vantagens oficiais do RG Bar Club.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full hide-scrollbar">
            {(membersConfig?.blocks || []).map((b: any, i: number) => {
              const hex = b.color || '#ff4d00';
              
              return (
                <div 
                  key={b.id || i} 
                  className="bg-rg-card p-6 md:p-8 flex flex-col justify-between transition-all duration-300 rounded-xl group hover:translate-y-[-3px] shadow-lg"
                  style={{
                    border: `1px solid ${hex}40`,
                    boxShadow: `0 4px 20px ${hex}10`
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = hex;
                    e.currentTarget.style.boxShadow = `0 6px 28px ${hex}30`;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = `${hex}40`;
                    e.currentTarget.style.boxShadow = `0 4px 20px ${hex}10`;
                  }}
                >
                  <div>
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center shrink-0">
                        {renderBlockIcon(b.icon, hex)}
                      </div>
                      <span 
                        className="font-oswald text-[10px] md:text-xs px-3 py-1 tracking-widest uppercase ml-auto rounded font-bold"
                        style={{
                          backgroundColor: `${hex}18`,
                          color: hex,
                          border: `1px solid ${hex}50`
                        }}
                      >
                        {b.tag}
                      </span>
                    </div>
                    <h2 
                      className="font-alfa text-xl mb-4 uppercase"
                      style={{ color: hex }}
                    >
                      {b.title}
                    </h2>
                    <p className="font-barlow text-gray-300 text-sm leading-relaxed mb-6" dangerouslySetInnerHTML={{ __html: (b.description || '').replace(/\r?\n/g, '<br/>') }}></p>
                  </div>
                  
                  {b.buttonText && b.buttonLink && (
                    <div className="mt-auto">
                      <Button 
                        href={b.buttonLink} 
                        className="w-full tracking-widest uppercase text-xs font-oswald font-bold py-3 transition-all"
                        style={{
                          border: `1px solid ${hex}`,
                          color: hex,
                          backgroundColor: 'transparent'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = hex;
                          e.currentTarget.style.color = '#000000';
                          e.currentTarget.style.boxShadow = `0 0 15px ${hex}60`;
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = hex;
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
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
