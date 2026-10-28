import React, { useEffect, useState } from 'react';
import { Lightning, Ticket, Cake, HandFist, Crown, CalendarCheck, TShirt, Coins, Tag, Sparkle } from '@phosphor-icons/react';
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
    case 'fist':
    case 'hand-fist': return <HandFist size={32} weight="fill" color={color} />;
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
    // Integração com o Balcão PDV e garantia da exibição dos 9 benefícios obrigatórios
    const unsubPromos = onSnapshot(collection(db, 'promocoes'), (snapshot) => {
      const dbDocsMap = new Map<string, any>();

      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        const nomeUpper = (data.nome || '').toUpperCase();
        dbDocsMap.set(docSnap.id, data);
        dbDocsMap.set(nomeUpper, data);
      });

      // Cálculo dinâmico da contagem regressiva para encerramento das promoções Clube Fisting e All Leather em 2027
      const target2027 = new Date('2027-01-01T00:00:00');
      const daysRemaining2027 = Math.max(0, Math.ceil((target2027.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
      const tag2027 = daysRemaining2027 > 0
        ? `⏳ ENCERRA EM 2027 • RESTAM ${daysRemaining2027} DIAS`
        : '❌ ENCERRADA EM 2027';

      // Definição dos 9 cards padronizados em laranja oficial e ordenados:
      // Linha 1: 1. Primeira Vez | 2. Primeira Hora | 3. Aniversariante
      // Linha 2: 4. Clube Fisting | 5. All Leather | 6. Bazar Leather
      // Linha 3: 7. VIP Semanal | 8. Junte e Ganhe | 9. Desafio do Dia
      const orderedBeneficios: PromoItem[] = [
        // 1. PRIMEIRA VEZ
        {
          id: 'promo_primeira_vez',
          key: 'primeira_vez',
          nome: 'Primeira Vez',
          tag: '⚡ VOUCHER CONSUMA',
          descricao: 'Vai conhecer o RG pela primeira vez? Ganhe R$ 30 em consumação! Cadastre-se e aproveite o benefício.',
          icon: 'ticket',
          color: '#ff4d00',
          buttonText: 'Quero meu voucher',
          buttonLink: '/voucher'
        },

        // 2. PRIMEIRA HORA
        {
          id: 'promo_primeira_hora',
          key: 'primeira_hora',
          nome: 'Primeira Hora',
          tag: '🔥 1ª HORA',
          descricao: 'Entrada promocional de R$ 40, das 18h às 19h, às quartas-feiras, sextas-feiras e domingos.',
          icon: 'lightning',
          color: '#ff4d00',
          buttonText: 'Consultar promoção',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, tá valendo a entrada promocional hoje?')}`
        },

        // 3. ANIVERSARIANTE
        {
          id: 'promo_aniversariante',
          key: 'aniversariante',
          nome: 'Aniversariante',
          tag: '🎂 VIP NIVER',
          descricao: 'Entrada cortesia na semana do seu aniversário: até 3 dias antes ou depois da data. Apresente seu documento original.',
          icon: 'cake',
          color: '#ff4d00',
          buttonText: 'Ver benefício',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, sou aniversariante, como faço para garantir meu benefício?')}`
        },

        // 4. CLUBE FISTING
        {
          id: 'promo_clube_fisting',
          key: 'clube_fisting',
          nome: 'Clube Fisting',
          tag: tag2027,
          descricao: 'Participa do grupo oficial Clube Fisting? Apresente sua participação na recepção e pague apenas R$ 50 nos eventos Fisting Night e Fisters.',
          destaqueHtml: `
            <div class="mt-3 p-2.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-barlow">
              <span class="font-bold uppercase tracking-wider block mb-0.5">⚠️ Válida até 31/12/2026</span>
              A partir de 1º de janeiro de 2027 esta promoção deixará de existir.
            </div>
          `,
          icon: 'fist',
          color: '#ff4d00',
          buttonText: 'Participar do grupo',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, eu gostaria de participar do Clube Fisting.')}`
        },

        // 5. ALL LEATHER
        {
          id: 'promo_all_leather',
          key: 'all_leather',
          nome: 'All Leather',
          tag: tag2027,
          descricao: 'Entrada promocional de R$ 50 nos eventos All Leather e The Hunters.',
          destaqueHtml: `
            <div class="mt-3 p-2.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-barlow">
              <span class="font-bold uppercase tracking-wider block mb-0.5">⚠️ Válida até 31/12/2026</span>
              A partir de 1º de janeiro de 2027 esta promoção deixará de existir.
            </div>
          `,
          icon: 't-shirt',
          color: '#ff4d00',
          buttonText: 'Consultar no WhatsApp',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, gostaria de saber mais sobre a entrada promocional do All Leather e The Hunters.')}`
        },

        // 6. BAZAR LEATHER (Logo após All Leather)
        {
          id: 'promo_bazar_leather',
          key: 'bazar_leather',
          nome: 'Bazar Leather',
          tag: '🛍️ BAZAR LEATHER',
          descricao: 'Participe do Bazar Leather e ganhe entrada cortesia para o All Leather, realizado toda terceira sexta-feira do mês.',
          icon: 'tag',
          color: '#ff4d00',
          buttonText: 'Como participar?',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, como participar do Bazar Leather?')}`
        },

        // 7. VIP SEMANAL
        {
          id: 'promo_vip_semanal',
          key: 'vip_semanal',
          nome: 'VIP Semanal',
          tag: '🎟️ FREQUÊNCIA',
          descricao: 'Compre 2 ingressos antecipadamente no balcão, na mesma semana, e ganhe 1 ingresso VIP para utilizar nessa semana.',
          icon: 'calendar-check',
          color: '#ff4d00',
          buttonText: 'Acessar meus benefícios',
          buttonLink: '/membros'
        },

        // 8. JUNTE E GANHE
        {
          id: 'promo_junte_ganhe',
          key: 'junte_ganhe',
          nome: 'Junte e Ganhe',
          tag: '💎 PONTOS VIP',
          descricao: 'Acumule pontos a cada compra e troque por um ingresso VIP!',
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
            </div>
          `,
          icon: 'coins',
          color: '#ff4d00',
          buttonText: 'Consultar meus pontos',
          buttonLink: '/membros'
        },

        // 9. DESAFIO DO DIA (Último card da grade)
        {
          id: 'promo_desafio_do_dia',
          key: 'desafio_do_dia',
          nome: 'Desafio do Dia',
          tag: '⭐ DESAFIO DO DIA',
          descricao: 'Exclusivo para frequentadores! Participe do desafio do dia e ganhe entrada cortesia, kit consumação (água, cerveja ou refrigerante) e kit banho (toalhas e chinelo).',
          icon: 'crown',
          color: '#ff4d00',
          buttonText: 'Participar do desafio',
          buttonLink: `https://wa.me/${wppNum}?text=${encodeURIComponent('Oi, gostaria de saber sobre o desafio do dia.')}`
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
        title={seoConfig?.seoTitle || "Vantagens para Membros | Promoções Vigentes 2026 | RG Bar Club"} 
        description={seoConfig?.seoDescription || "Quem frequenta o RG tem ainda mais vantagens! Conheça os benefícios exclusivos para membros e aproveite tudo o que o clube oferece."} 
        keywords={seoConfig?.seoKeywords || "vantagens para membros, promoções rg bar club, voucher de consumo, primeira hora, aniversariante, clube fisting, all leather, bazar leather, vip semanal, junte e ganhe, desafio do dia"}
        image={seoConfig?.seoImage}
        ogTitle={seoConfig?.ogTitle || "Vantagens para Membros | RG Bar Club"}
        ogDescription={seoConfig?.ogDescription}
      />

      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-16 flex flex-col items-center">
        <PromoBannerRenderer page="promocoes" position="top" />

        {/* 1. CABEÇALHO DA PÁGINA */}
        <div className="text-center max-w-3xl mb-12 animate-in fade-in">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#ff4d00]/10 border border-[#ff4d00]/30 text-[#ff4d00] font-oswald text-xs uppercase tracking-widest mb-4">
            <Tag size={16} weight="bold" />
            <span>Promoções Vigentes 2026</span>
          </div>
          <h1 className="font-alfa text-3xl sm:text-4xl md:text-5xl text-white uppercase tracking-wider mb-4">
            Vantagens para Membros
          </h1>
          <p className="font-barlow font-normal text-gray-300 text-sm md:text-base leading-relaxed">
            Quem frequenta o RG tem ainda mais vantagens! Conheça os benefícios exclusivos para membros e aproveite tudo o que o clube oferece.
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
