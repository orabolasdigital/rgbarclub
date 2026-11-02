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
    // Apresenta as 8 promoções oficiais vigentes de forma prática, resumida e padronizada
    const unsubPromos = onSnapshot(collection(db, 'promocoes'), (snapshot) => {
      const dbDocsMap = new Map<string, any>();

      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        const nomeUpper = (data.nome || '').toUpperCase();
        dbDocsMap.set(docSnap.id, data);
        dbDocsMap.set(nomeUpper, data);
      });

      // Definição das 8 promoções oficiais padronizadas em laranja oficial RG:
      const orderedBeneficios: PromoItem[] = [
        // 1. VOUCHER CONSUMA
        {
          id: 'promo_voucher_consuma',
          key: 'voucher_consuma',
          nome: 'Voucher Consuma',
          tag: '🎟️ R$ 30 CONSUMAÇÃO',
          descricao: 'Clientes que ainda não possuem cadastro no RG ganham um voucher de R$ 30 em consumação ao realizar o primeiro cadastro, pelo site ou balcão. Limitado a um por CPF.',
          icon: 'ticket',
          color: '#ff4d00',
          buttonText: 'Quero meu voucher',
          buttonLink: '/voucher'
        },

        // 2. FIRST TIME
        {
          id: 'promo_first_time',
          key: 'first_time',
          nome: 'First Time',
          tag: '⚡ ENTRADA R$ 45',
          descricao: 'Chegue mais cedo e comece a noite com economia: entrada promocional de R$ 45 às quartas-feiras (das 18h às 19h) e aos domingos (das 16h às 17h).',
          icon: 'lightning',
          color: '#ff4d00',
          buttonText: 'Consultar promoção',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, gostaria de consultar a promoção First Time hoje.')}`
        },

        // 3. NOVATOS
        {
          id: 'promo_novatos',
          key: 'novatos',
          nome: 'Novatos',
          tag: '🆕 ENTRADA R$ 50',
          descricao: 'Entrada promocional de R$ 50 nas sextas-feiras e nos eventos especiais THE HUNTERS: GANGBANG e VALE TUDO: NOVATOS. Exclusivo para quem nunca se cadastrou no RG.',
          icon: 'user-plus',
          color: '#ff4d00',
          buttonText: 'Consultar no WhatsApp',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, gostaria de mais informações sobre o benefício de Novatos.')}`
        },

        // 4. VIP NIVER
        {
          id: 'promo_vip_niver',
          key: 'vip_niver',
          nome: 'VIP Niver',
          tag: '🎂 ENTRADA CORTESIA',
          descricao: 'Comemore seu aniversário no RG com 1 entrada cortesia! Válido no dia do aniversário, até 3 dias antes ou até 3 dias depois. Apresente documento original com foto na recepção.',
          icon: 'cake',
          color: '#ff4d00',
          buttonText: 'Ver benefício',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, sou aniversariante e gostaria de confirmar meu benefício VIP Niver!')}`
        },

        // 5. SEMANADA
        {
          id: 'promo_semanada',
          key: 'semanada',
          nome: 'Semanada',
          tag: '📅 COMPRE 2, GANHE 1 VIP',
          descricao: 'Compre 2 ingressos na mesma semana (quarta a domingo) e ganhe 1 entrada cortesia para curtir mais uma noite no clube dentro da mesma semana.',
          icon: 'calendar-check',
          color: '#ff4d00',
          buttonText: 'CONSULTAR BENEFÍCIO',
          buttonLink: '/membros'
        },

        // 6. JUNTE E GANHE
        {
          id: 'promo_junte_ganhe',
          key: 'junte_ganhe',
          nome: 'Junte e Ganhe',
          tag: '💎 100 PONTOS = 1 VIP',
          descricao: 'Acumule pontos em compras e troque por 1 ingresso VIP de sábado ao completar 100 pontos. Os pontos ficam vinculados ao seu CPF com validade de 90 dias.',
          destaqueHtml: `
            <div class="mt-4 p-3 rounded-lg bg-white/5 border border-white/10 space-y-1.5 text-xs font-barlow">
              <div class="flex items-center justify-between">
                <span class="font-bold text-[#ff4d00]">20 pontos</span>
                <span class="text-gray-300 font-normal">— Compra antecipada</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="font-bold text-[#ff4d00]">10 pontos</span>
                <span class="text-gray-300 font-normal">— Compra no balcão</span>
              </div>
              <div class="pt-1.5 mt-1 border-t border-white/10 flex items-center justify-between">
                <span class="font-bold text-white uppercase tracking-wider">100 pontos</span>
                <span class="text-green-400 font-bold uppercase">= 1 VIP de Sábado</span>
              </div>
            </div>
          `,
          icon: 'coins',
          color: '#ff4d00',
          buttonText: 'Consultar meus pontos',
          buttonLink: '/membros'
        },

        // 7. DESAFIO DA NOITE
        {
          id: 'promo_desafio_noite',
          key: 'desafio_noite',
          nome: 'Desafio da Noite',
          tag: '👑 EXPERIÊNCIA EXCLUSIVA',
          descricao: 'Exclusivo para frequentadores já cadastrados! Participe dos desafios temáticos e ganhe Entrada Cortesia + Kit Consumação (água + cerveja ou refrigerante) + Kit Banho (toalha e chinelo inclusos).',
          icon: 'crown',
          color: '#ff4d00',
          buttonText: 'Participar do desafio',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, gostaria de me candidatar para o Desafio da Noite.')}`
        },

        // 8. TOP MEMBRO
        {
          id: 'promo_top_membro',
          key: 'top_membro',
          nome: 'Top Membro',
          tag: '🖤 TOP 10 CONSUMO (90 DIAS)',
          descricao: 'Os 10 maiores consumidores do clube nos últimos 90 dias recebem automaticamente 1 entrada cortesia para aproveitar a edição especial do último sábado do mês.',
          icon: 'star',
          color: '#ff4d00',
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
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#ff4d00]/10 border border-[#ff4d00]/30 text-[#ff4d00] font-oswald text-xs uppercase tracking-widest mb-4">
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
                const orange = '#ff4d00';

                return (
                  <div 
                    key={p.id || idx} 
                    className="bg-[#0A0A0A] p-6 md:p-8 flex flex-col justify-between transition-all duration-300 rounded-xl group hover:translate-y-[-2px] shadow-lg border border-[#ff4d00]/20 hover:border-[#ff4d00] hover:shadow-[0_4px_25px_rgba(255,77,0,0.15)]"
                  >
                    <div>
                      {/* Ícone e Tag */}
                      <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center shrink-0">
                          {renderBlockIcon(p.icon || 'tag', orange)}
                        </div>
                        {p.tag && (
                          <span 
                            className="font-oswald text-[10px] md:text-xs px-3 py-1 tracking-widest uppercase rounded ml-auto font-bold bg-[#ff4d00]/10 text-[#ff4d00] border border-[#ff4d00]/30"
                          >
                            {p.tag}
                          </span>
                        )}
                      </div>

                      {/* Título do Benefício (Alpha Slab na cor laranja) */}
                      <h2 
                        className="font-alfa text-xl md:text-2xl mb-3 uppercase tracking-wide text-[#ff4d00]"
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

                    {/* Botão de Ação Padronizado em Laranja */}
                    {p.buttonText && p.buttonLink && (
                      <div className="mt-auto pt-4 border-t border-white/5">
                        <Button 
                          href={p.buttonLink} 
                          className="w-full tracking-widest uppercase text-xs font-oswald font-bold py-3 transition-all border border-[#ff4d00] text-[#ff4d00] bg-transparent hover:bg-[#ff4d00] hover:text-black hover:shadow-[0_0_15px_rgba(255,77,0,0.4)]"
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
