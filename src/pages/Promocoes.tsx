import React, { useEffect, useState } from 'react';
import { Lightning, Ticket, Cake, Crown, CalendarCheck, Coins, Tag, Sparkle, Star, UserPlus } from '@phosphor-icons/react';
import { Button } from '../components/ui/Button';
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';

const renderBlockIcon = (iconName: string, color: string = '#ff4d00') => {
  switch ((iconName || '').toLowerCase()) {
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
    case 'tag': return <Tag size={32} weight="fill" color={color} />;
    default:
      return <Sparkle size={32} weight="fill" color={color} />;
  }
};

interface PromoItem {
  id: string;
  key: string;
  nome: string;
  tag?: string;
  descricao: string;
  destaqueHtml?: string;
  valor?: number;
  tipo?: string;
  status?: string;
  icon?: string;
  color: string;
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
    // Apresenta as 8 promoções oficiais vigentes com cores exclusivas e personalizadas por benefício
    const unsubPromos = onSnapshot(collection(db, 'promocoes'), (snapshot) => {
      const dbDocsMap = new Map<string, any>();

      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        const nomeUpper = (data.nome || '').toUpperCase();
        dbDocsMap.set(docSnap.id, data);
        dbDocsMap.set(nomeUpper, data);
      });

      // Definição das 8 promoções oficiais com cores exclusivas (título, ícone, borda e tag diferenciados):
      const orderedBeneficios: PromoItem[] = [
        // 1. VOUCHER CONSUMA - Verde Esmeralda (Crédito / Consumo)
        {
          id: 'promo_voucher_consuma',
          key: 'voucher_consuma',
          nome: 'Voucher Consuma',
          tag: '🎟️ R$ 30 CONSUMAÇÃO',
          descricao: 'Clientes que ainda não possuem cadastro no RG ganham um voucher de R$ 30 em consumação ao realizar o primeiro cadastro, pelo site ou balcão com entrada regular. Não cumulativo com ingressos promocionais (First Time, Novatos). Limitado a um por CPF.',
          icon: 'ticket',
          color: '#22C55E',
          buttonText: 'Quero meu voucher',
          buttonLink: '/voucher'
        },

        // 2. FIRST TIME - Âmbar Dourado (Relâmpago / Entrada Rápida)
        {
          id: 'promo_first_time',
          key: 'first_time',
          nome: 'First Time',
          tag: '⚡ ENTRADA R$ 45',
          descricao: 'Chegue mais cedo e comece a noite com economia: entrada promocional de R$ 45 às quartas (18h às 19h) e domingos (16h às 17h). Por ser ingresso promocional reduzido, anula automaticamente o voucher de consumação e outras promoções cumulativas.',
          icon: 'lightning',
          color: '#F59E0B',
          buttonText: 'Consultar promoção',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, gostaria de consultar a promoção First Time hoje.')}`
        },

        // 3. NOVATOS - Azul Royal (Novo Integrante / Boas-Vindas)
        {
          id: 'promo_novatos',
          key: 'novatos',
          nome: 'Novatos',
          tag: '🆕 ENTRADA R$ 50',
          descricao: 'Entrada promocional de R$ 50 nas sextas-feiras e nos eventos especiais THE HUNTERS: GANGBANG e VALE TUDO: NOVATOS. Exclusivo para quem nunca se cadastrou no RG.',
          icon: 'user-plus',
          color: '#3B82F6',
          buttonText: 'Consultar no WhatsApp',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, gostaria de mais informações sobre o benefício de Novatos.')}`
        },

        // 4. VIP NIVER - Rosa Magenta (Celebração / Aniversário)
        {
          id: 'promo_vip_niver',
          key: 'vip_niver',
          nome: 'VIP Niver',
          tag: '🎂 ENTRADA CORTESIA',
          descricao: 'Comemore seu aniversário no RG com 1 entrada cortesia! Válido no dia do aniversário, até 3 dias antes ou até 3 dias depois. Apresente documento original com foto na recepção.',
          icon: 'cake',
          color: '#EC4899',
          buttonText: 'Ver benefício',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, sou aniversariante e gostaria de confirmar meu benefício VIP Niver!')}`
        },

        // 5. SEMANADA - Laranja Oficial RG (Frequência Semanal no Clube)
        {
          id: 'promo_semanada',
          key: 'semanada',
          nome: 'Semanada',
          tag: '📅 COMPRE 2, GANHE 1 VIP',
          descricao: 'Compre 2 ingressos na mesma semana (quarta a domingo) e ganhe 1 entrada cortesia para curtir mais uma noite no clube dentro da mesma semana.',
          icon: 'calendar-check',
          color: '#FF4D00',
          buttonText: 'CONSULTAR BENEFÍCIO',
          buttonLink: '/membros'
        },

        // 6. JUNTE E GANHE - Ciano Diamante (Pontos / Troca Valiosa)
        {
          id: 'promo_junte_ganhe',
          key: 'junte_ganhe',
          nome: 'Junte e Ganhe',
          tag: '💎 100 PONTOS = 1 VIP',
          descricao: 'Acumule pontos em compras e troque por 1 ingresso VIP de sábado ao completar 100 pontos. Os pontos ficam vinculados ao seu CPF com validade de 90 dias.',
          destaqueHtml: `
            <div class="mt-4 p-3 rounded-lg bg-white/5 border border-white/10 space-y-1.5 text-xs font-barlow">
              <div class="flex items-center justify-between">
                <span class="font-bold text-[#06B6D4]">20 pontos</span>
                <span class="text-gray-300 font-normal">— Compra antecipada</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="font-bold text-[#06B6D4]">10 pontos</span>
                <span class="text-gray-300 font-normal">— Compra no balcão</span>
              </div>
              <div class="pt-1.5 mt-1 border-t border-white/10 flex items-center justify-between">
                <span class="font-bold text-white uppercase tracking-wider">100 pontos</span>
                <span class="text-[#06B6D4] font-bold uppercase">= 1 VIP de Sábado</span>
              </div>
            </div>
          `,
          icon: 'coins',
          color: '#06B6D4',
          buttonText: 'Consultar meus pontos',
          buttonLink: '/membros'
        },

        // 7. DESAFIO DA NOITE - Púrpura Nobre (Experiência Kink Exclusiva)
        {
          id: 'promo_desafio_noite',
          key: 'desafio_noite',
          nome: 'Desafio da Noite',
          tag: '👑 EXPERIÊNCIA EXCLUSIVA',
          descricao: 'Exclusivo para frequentadores já cadastrados! Participe dos desafios temáticos e ganhe Entrada Cortesia + Kit Consumação (água + cerveja ou refrigerante) + Kit Banho (toalha e chinelo inclusos).',
          icon: 'crown',
          color: '#A855F7',
          buttonText: 'Participar do desafio',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, gostaria de me candidatar para o Desafio da Noite.')}`
        },

        // 8. TOP MEMBRO - Dourado Ouro (Top 10 do Ranking de Consumo)
        {
          id: 'promo_top_membro',
          key: 'top_membro',
          nome: 'Top Membro',
          tag: '🖤 TOP 10 CONSUMO (90 DIAS)',
          descricao: 'Os 10 maiores consumidores do clube nos últimos 90 dias recebem automaticamente 1 entrada cortesia para aproveitar a edição especial do último sábado do mês.',
          icon: 'star',
          color: '#FACC15',
          buttonText: 'Ver meu ranking',
          buttonLink: '/membros'
        }
      ];

      setPromos(orderedBeneficios);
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
        title={seoConfig?.seoTitle || "Promoções e Vantagens para Membros | RG Bar Club"} 
        description={seoConfig?.seoDescription || "Conheça as 8 promoções vigentes do RG Bar Club: Voucher Consuma, First Time, Novatos, VIP Niver, Semanada, Junte e Ganhe, Desafio da Noite e Top Membro."} 
        keywords={seoConfig?.seoKeywords || "promoções rg bar club, vantagens membros, voucher consumo, first time, novatos, aniversariante vip niver, semanada, junte e ganhe, desafio da noite, top membro"}
        image={seoConfig?.seoImage}
        ogTitle={seoConfig?.ogTitle || "Promoções Vigentes | RG Bar Club"}
        ogDescription={seoConfig?.ogDescription}
      />

      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-16 flex flex-col items-center">
        <PromoBannerRenderer page="promocoes" position="top" />

        {/* 1. CABEÇALHO DA PÁGINA */}
        <div className="text-center max-w-3xl mb-12 animate-in fade-in">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-[#ff4d00] font-oswald text-xs uppercase tracking-widest mb-4">
            <Tag size={16} weight="bold" />
            <span>Promoções Vigentes</span>
          </div>
          <h1 className="font-alfa text-3xl sm:text-4xl md:text-5xl text-white uppercase tracking-wider mb-4">
            Vantagens para Membros
          </h1>
          <p className="font-barlow font-normal text-gray-300 text-sm md:text-base leading-relaxed">
            Quem frequenta o RG tem ainda mais vantagens! Conheça os 8 benefícios exclusivos para membros e aproveite tudo o que o clube oferece.
          </p>
        </div>

        {/* 2. GRADE DE PROMOÇÕES (3 COLUNAS NO DESKTOP, RESPONSIVA PARA TABLET E CELULAR) */}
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
                const cardColor = p.color || '#ff4d00';

                return (
                  <div 
                    key={p.id || idx} 
                    className="bg-[#0A0A0A] p-6 md:p-8 flex flex-col justify-between transition-all duration-300 rounded-xl group hover:translate-y-[-3px] shadow-lg"
                    style={{
                      border: `1px solid ${cardColor}40`,
                      boxShadow: `0 4px 20px ${cardColor}10`
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = cardColor;
                      e.currentTarget.style.boxShadow = `0 6px 28px ${cardColor}30`;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = `${cardColor}40`;
                      e.currentTarget.style.boxShadow = `0 4px 20px ${cardColor}10`;
                    }}
                  >
                    <div>
                      {/* Ícone e Tag */}
                      <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center shrink-0">
                          {renderBlockIcon(p.icon || 'tag', cardColor)}
                        </div>
                        {p.tag && (
                          <span 
                            className="font-oswald text-[10px] md:text-xs px-3 py-1 tracking-widest uppercase rounded ml-auto font-bold"
                            style={{
                              backgroundColor: `${cardColor}18`,
                              color: cardColor,
                              border: `1px solid ${cardColor}50`
                            }}
                          >
                            {p.tag}
                          </span>
                        )}
                      </div>

                      {/* Título do Benefício (Alpha Slab com a cor temática exclusiva) */}
                      <h2 
                        className="font-alfa text-xl md:text-2xl mb-3 uppercase tracking-wide"
                        style={{ color: cardColor }}
                      >
                        {p.nome}
                      </h2>

                      {/* Descrição em Peso Regular Sem Bold */}
                      <div className="font-barlow font-normal text-gray-300 text-sm md:text-base leading-relaxed mb-4">
                        {p.descricao}
                      </div>

                      {/* Bloco Destaque (ex: Pontos do Junte e Ganhe) */}
                      {p.destaqueHtml && (
                        <div 
                          className="mb-6"
                          dangerouslySetInnerHTML={{ __html: p.destaqueHtml }} 
                        />
                      )}
                    </div>

                    {/* Botão de Ação Temático na cor do benefício */}
                    {p.buttonText && p.buttonLink && (
                      <div className="mt-auto pt-4 border-t border-white/5">
                        <Button 
                          href={p.buttonLink} 
                          className="w-full tracking-widest uppercase text-xs font-oswald font-bold py-3 transition-all"
                          style={{
                            border: `1px solid ${cardColor}`,
                            color: cardColor,
                            backgroundColor: 'transparent'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = cardColor;
                            e.currentTarget.style.color = '#000000';
                            e.currentTarget.style.boxShadow = `0 0 15px ${cardColor}60`;
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.color = cardColor;
                            e.currentTarget.style.boxShadow = 'none';
                          }}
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
