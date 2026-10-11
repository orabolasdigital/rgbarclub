import React, { useEffect, useState } from 'react';
import { StarFour, Lightning, Ticket, Cake, HandFist, Link as LinkIcon, Crown, CalendarCheck, TShirt, Coins, Tag, Sparkle } from '@phosphor-icons/react';
import { Button } from '../components/ui/Button';
import { collection, getDocs, doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';

const renderBlockIcon = (iconName: string, color: string) => {
  switch ((iconName || '').toLowerCase()) {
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
    case 'tag': return <Tag size={32} weight="fill" color={color} />;
    default:
      return <Sparkle size={32} weight="fill" color={color} />;
  }
};

interface PromoItem {
  id: string;
  nome: string;
  tag?: string;
  descricao: string;
  valor?: number;
  tipo?: string;
  status?: string;
  icon?: string;
  color?: string;
  buttonText?: string;
  buttonLink?: string;
}

export function Promocoes() {
  const { config: wppConfig } = useWhatsApp();
  const wppNum = (wppConfig?.centralNumber || '5511926596659').replace(/\D/g, '');

  const [promos, setPromos] = useState<PromoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [seoConfig, setSeoConfig] = useState<any>(null);

  useEffect(() => {
    // Escuta em tempo real da coleção 'promocoes' do Firestore
    // Assim, qualquer alteração feita no Balcão PDV reflete imediatamente aqui no site
    const unsubPromos = onSnapshot(collection(db, 'promocoes'), (snapshot) => {
      const dbPromos: PromoItem[] = [];

      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.status === 'Inativa') return;

        // Mapear propriedades vindas do PDV / Admin
        let icon = data.icon;
        let color = data.color || data.cor;
        let tag = data.tag;
        let buttonText = data.buttonText;
        let buttonLink = data.buttonLink;

        const nomeUpper = (data.nome || '').toUpperCase();

        if (nomeUpper.includes('1ª HORA') || nomeUpper.includes('PRIMEIRA HORA')) {
          icon = icon || 'lightning';
          color = color || '#ff4d00';
          tag = tag || '🔥 1ª HORA';
          buttonText = buttonText || 'Ver Agenda';
          buttonLink = buttonLink || '/agenda';
        } else if (nomeUpper.includes('INTERATIVO')) {
          icon = icon || 'ticket';
          color = color || '#22c55e';
          tag = tag || '⚡ CRÉDITO BALCÃO';
          buttonText = buttonText || 'Emitir Voucher';
          buttonLink = buttonLink || '/voucher';
        } else if (nomeUpper.includes('FIST')) {
          icon = icon || 'fist';
          color = color || '#e00000';
          tag = tag || '👊 FISTERS';
          buttonText = buttonText || 'Próximos Encontros';
          buttonLink = buttonLink || '/agenda';
        } else if (nomeUpper.includes('LEATHER')) {
          icon = icon || 't-shirt';
          color = color || '#a855f7';
          tag = tag || '🖤 DRESS CODE';
          buttonText = buttonText || 'Próximos Encontros';
          buttonLink = buttonLink || '/agenda';
        } else if (nomeUpper.includes('JUNTE') || nomeUpper.includes('PONTOS')) {
          icon = icon || 'coins';
          color = color || '#38bdf8';
          tag = tag || '💎 PONTOS VIP';
          buttonText = buttonText || 'Área de Membros';
          buttonLink = buttonLink || '/membros';
        } else if (nomeUpper.includes('SEMANAL') || nomeUpper.includes('FREQUÊNCIA')) {
          icon = icon || 'calendar-check';
          color = color || '#f43f5e';
          tag = tag || '🎟️ FREQUÊNCIA';
          buttonText = buttonText || 'Painel de Membros';
          buttonLink = buttonLink || '/membros';
        } else {
          icon = icon || 'tag';
          color = color || '#ff4d00';
          tag = tag || `⭐ ${data.nome || 'PROMOÇÃO'}`;
          buttonText = buttonText || 'Saiba Mais';
          buttonLink = buttonLink || '/agenda';
        }

        dbPromos.push({
          id: docSnap.id,
          nome: data.nome || 'Promoção',
          tag,
          descricao: data.descricao || '',
          valor: data.valor,
          tipo: data.tipo,
          status: data.status,
          icon,
          color,
          buttonText,
          buttonLink
        });
      });

      // Se o banco estiver vazio ou faltarem as promoções institucionais padrão, adiciona fallbacks
      if (dbPromos.length === 0) {
        dbPromos.push(
          {
            id: 'promo_primeira_hora',
            nome: '1ª Hora',
            tag: '🔥 1ª HORA',
            descricao: 'Nas quartas e domingos, a entrada das 18h às 19h é <strong class="text-white">R$ 40</strong>. Passou desse horário, é cobrado o valor cheio de balcão.<br/><br/><span class="text-gray-400 text-xs italic">*Promoção não cumulativa e sujeita a alteração.</span>',
            icon: 'lightning',
            color: '#ff4d00',
            buttonText: 'Ver Agenda',
            buttonLink: '/agenda'
          },
          {
            id: 'promo_consuma',
            nome: 'Primeira Vez?',
            tag: '⚡ VOUCHER CONSUMA',
            descricao: 'Para cliente novo, ao se cadastrar pelo site você ganha um <strong class="text-[#22c55e]">voucher de R$ 30</strong> de consumação para usar nas quartas, quintas, sextas e domingos.',
            icon: 'ticket',
            color: '#22c55e',
            buttonText: 'Emitir meu Voucher',
            buttonLink: '/voucher'
          },
          {
            id: 'promo_niver',
            nome: 'Aniversariante',
            tag: '🎂 VIP NIVER',
            descricao: 'Na semana do seu aniversário, você garante uma <strong class="text-white">entrada VIP</strong> exclusiva. Basta apresentar seu RG original (versão física ou app oficial).<br/><br/><span class="text-gray-400 text-xs italic">Válido 3 dias antes ou 3 dias após a data oficial do seu aniversário.</span>',
            icon: 'cake',
            color: '#ffffff',
            buttonText: 'Consultar WhatsApp',
            buttonLink: `https://wa.me/${wppNum}?text=Oi%20sou%20aniversariante%20como%20fa%C3%A7o`
          },
          {
            id: 'promo_club_fist',
            nome: 'Membros FIST',
            tag: '👊 FISTERS',
            descricao: 'Quem faz parte do grupo de WhatsApp dos frequentadores de Fist paga <strong class="text-white">R$ 50 na entrada</strong> nos eventos Full Fisters (1ª sexta) e Fist Night (3º sábado).',
            icon: 'fist',
            color: '#e00000',
            buttonText: 'Próximos Encontros',
            buttonLink: '/agenda'
          },
          {
            id: 'promo_all_leather',
            nome: 'Membros LEATHER',
            tag: '🖤 DRESS CODE',
            descricao: 'Nos eventos All Leather (3ª sexta) e The Hunters (1º sábado), vá com dress code <strong class="text-[#a855f7]">total de couro</strong> (look completo) e a sua entrada é cortesia da casa.',
            icon: 't-shirt',
            color: '#a855f7',
            buttonText: 'Próximos Encontros',
            buttonLink: '/agenda'
          },
          {
            id: 'promo_desafio',
            nome: 'Desafio VIP',
            tag: '⭐ DESAFIO VIP',
            descricao: 'Nos eventos semanais com desafios, os frequentadores selecionados recebem <strong class="text-[#eab308]">entrada cortesia + kit drink + kit banho</strong> para participar da experiência.',
            icon: 'crown',
            color: '#eab308',
            buttonText: 'Consultar WhatsApp',
            buttonLink: `https://wa.me/${wppNum}?text=Oi%20gostaria%20de%20saber%20sobre%20o%20Desafio%20VIP`
          },
          {
            id: 'promo_junte_ganhe',
            nome: 'Juntou Ganhou',
            tag: '💎 PONTOS VIP',
            descricao: 'Comprando ingressos pelo site ou no balcão você acumula pontos. Juntando <strong class="text-[#38bdf8]">100 pontos</strong> você ganha <strong class="text-white">1 entrada VIP</strong> para sábado válida para o mês.',
            icon: 'coins',
            color: '#38bdf8',
            buttonText: 'Painel de Membros',
            buttonLink: '/membros'
          },
          {
            id: 'promo_vip_semanal',
            nome: 'VIP Semanal',
            tag: '🎟️ FREQUÊNCIA',
            descricao: 'Comprando <strong class="text-white">duas entradas na mesma semana</strong> (site ou balcão) você ganha <strong class="text-[#f43f5e]">1 entrada cortesia</strong> para usar em até 15 dias.',
            icon: 'calendar-check',
            color: '#f43f5e',
            buttonText: 'Painel de Membros',
            buttonLink: '/membros'
          }
        );
      }

      setPromos(dbPromos);
      setLoading(false);
    }, (error) => {
      console.error("Erro ao carregar promoções:", error);
      setLoading(false);
    });

    // Carregar configurações de SEO
    getDoc(doc(db, 'settings', 'promocoes_config')).then(snap => {
      if (snap.exists()) setSeoConfig(snap.data());
    }).catch(() => {});

    return () => unsubPromos();
  }, [wppNum]);

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      <SEO 
        title={seoConfig?.seoTitle || "Promoções Vigentes | RG Bar Club"} 
        description={seoConfig?.seoDescription || "Confira todas as promoções, benefícios e vantagens ativas no RG Bar Club. Entrada facilitada, vouchers e cortesias."} 
        keywords={seoConfig?.seoKeywords || "promoções rg bar club, voucher de consumo, vip aniversariante, desconto entrada"}
        image={seoConfig?.seoImage}
        ogTitle={seoConfig?.ogTitle || "Promoções Vigentes | RG Bar Club"}
        ogDescription={seoConfig?.ogDescription}
      />

      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-16 flex flex-col items-center">
        <PromoBannerRenderer page="promocoes" position="top" />

        {/* CABEÇALHO DA PÁGINA */}
        <div className="text-center max-w-3xl mb-12 animate-in fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ff4d00]/10 border border-[#ff4d00]/30 text-[#ff4d00] font-oswald text-xs uppercase tracking-widest mb-4">
            <Tag size={16} weight="bold" />
            <span>Condições Especiais &amp; Vantagens Ativas</span>
          </div>
          <h1 className="font-oswald md:font-alfa text-3xl md:text-5xl text-white uppercase tracking-wider mb-4">
            PROMOÇÕES <span className="text-[#ff4d00]">VIGENTES</span>
          </h1>
          <p className="font-barlow text-gray-300 text-sm md:text-base leading-relaxed">
            Aproveite as vantagens do clube, entradas promocionais da primeira hora, cortesias de aniversário, vouchers de consumo e pontuações exclusivas.
          </p>
        </div>

        {/* GRADE DE PROMOÇÕES */}
        {loading ? (
          <div className="min-h-[30vh] flex items-center justify-center">
            <div className="text-[#ff4d00] animate-pulse font-oswald text-lg uppercase tracking-widest">
              Carregando promoções...
            </div>
          </div>
        ) : (
          <section className="w-full mb-16">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 w-full">
              {promos.map((p, idx) => {
                const hex = p.color || '#ff4d00';

                return (
                  <div 
                    key={p.id || idx} 
                    className="bg-[#0A0A0A] p-6 md:p-8 flex flex-col justify-between transition-all duration-300 rounded-lg group hover:translate-y-[-2px] shadow-lg"
                    style={{ border: `1px solid ${hex}33` }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = hex; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = `${hex}33`; }}
                  >
                    <div>
                      <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center shrink-0">
                          {renderBlockIcon(p.icon || 'tag', hex)}
                        </div>
                        {p.tag && (
                          <span 
                            className="font-oswald text-[10px] md:text-xs px-3 py-1 tracking-widest uppercase rounded ml-auto font-bold" 
                            style={{ backgroundColor: `${hex}1a`, color: hex, border: `1px solid ${hex}4d` }}
                          >
                            {p.tag}
                          </span>
                        )}
                      </div>

                      <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl mb-3 uppercase tracking-wide" style={{ color: hex }}>
                        {p.nome}
                      </h2>

                      <div 
                        className="font-barlow text-gray-300 text-sm md:text-base leading-relaxed mb-6 space-y-2"
                        dangerouslySetInnerHTML={{ __html: p.descricao }}
                      />
                    </div>

                    {p.buttonText && p.buttonLink && (
                      <div className="mt-auto pt-4 border-t border-white/5">
                        <Button 
                          href={p.buttonLink} 
                          className="w-full tracking-widest uppercase text-xs font-oswald font-bold py-3 transition-colors"
                          style={{ color: hex, borderColor: hex, backgroundColor: 'transparent' }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = hex; e.currentTarget.style.color = 'black'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = hex; }}
                        >
                          {p.buttonText}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <PromoBannerRenderer page="promocoes" position="bottom" />
      </div>
    </div>
  );
}
