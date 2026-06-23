import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { collection, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import confetti from 'canvas-confetti';

interface Space {
  name: string;
  description: string;
  image: string;
}

interface TeamMember {
  name: string;
  role: string;
  description: string;
  image: string;
}

interface SobreConfig {
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  introText1: string;
  introText2: string;
  historyTitle: string;
  historyText: string;
  historyImage: string;
  discreteTitle: string;
  discreteText: string;
  discreteImage: string;
  legacyTitle: string;
  legacyText: string;
  impactPhrase: string;
  impactSubtitle?: string;
  impactBgImage?: string;
  impactAnimate?: boolean;
  openingDate: string;
  spacesTitle: string;
  spaces: Space[];
  teamTitle: string;
  teamSubtitle: string;
  team: TeamMember[];
}

const DEFAULT_CONFIG: SobreConfig = {
  seoTitle: 'Sobre | RG Bar Club',
  seoDescription: 'Conheça o RG Bar Club, reconhecido por unir liberdade, discrição e uma cena fetichista consolidada em São Paulo.',
  seoKeywords: 'clube masculino, rg bar club, fetiche',
  introText1: 'O RG Bar Club é um clube masculino voltado a homens cis e homens trans que se relacionam com homens, reconhecido por unir LIBERDADE, DESCRIÇÃO E UMA CENA FETICHISTA consolidada em São Paulo.',
  introText2: 'Mais do que um endereço, construímos ao longo do tempo uma trajetória marcada por fraternidade, respeito aos limites de cada um e um compromisso permanente com o CONSENTIMENTO.',
  historyTitle: 'NOSSA HISTÓRIA',
  historyText: 'Sua história começou nos anos 90, quando encontros privados reuniam homens em busca de um ambiente reservado, sem julgamentos e com liberdade para viver a noite do próprio jeito. O que nasceu de forma discreta cresceu com força entre frequentadores que buscavam um espaço masculino, naturista e seguro.\n\nEm ABRIL DE 1999, o RG deu um passo definitivo e passou a ocupar seu primeiro espaço físico oficial, na Rua Rio Grande (por isso RG), na Vila Mariana. Funcionava no número 31 e, entre 2002 e 2003, transferiu-se para o prédio ao lado, no número 33, endereço que se tornou sua sede definitiva.',
  historyImage: 'https://images.unsplash.com/photo-1544254881-224422204cc1?q=80&w=800&auto=format&fit=crop',
  discreteTitle: 'DISCRETO POR FORA, MARCANTE POR DENTRO',
  discreteText: 'A sede funciona em um prédio amarelo discreto, com porta preta e identificação sutil pelo número. O nome do clube não aparece de forma ostensiva na fachada, preservando a proposta de sigilo. Quem conhece o RG sabe exatamente onde fica. Quem chega pela primeira vez entende logo na entrada que ali a DISCRIÇÃO NÃO É DETALHE, É PARTE DA CULTURA.',
  discreteImage: 'https://static.wixstatic.com/media/02c8e0_5db20ea4bfff41b38e0f6c2dc28abac9~mv2.jpg',
  legacyTitle: 'COMUNIDADE E LEGADO',
  legacyText: 'Ao longo dos anos, o RG formou uma comunidade que combina veteranos, curiosos e novos frequentadores. O ambiente é conhecido por sua fraternidade e pelo senso de pertencimento construído entre quem frequenta a casa com regularidade.\n\nO RG Bar Club segue sua trajetória como um ESPAÇO SINGULAR EM SÃO PAULO, unindo história, discrição, estrutura e identidade. É um clube construído por homens e para homens.',
  impactPhrase: 'O que se faz aqui, \nfica aqui',
  impactSubtitle: '',
  impactBgImage: '',
  impactAnimate: true,
  openingDate: '1999-04-25',
  spacesTitle: 'OS ESPAÇOS',
  spaces: [
      { name: 'BAR E ÁREA SOCIAL', description: 'No 1º andar, funciona como ponto de encontro e acolhimento. É o espaço ideal para tomar uma cerveja e entrar no clima antes de circular.', image: 'https://static.wixstatic.com/media/02c8e0_677eb9d13e004cc79fb2beec9df2252a~mv2.jpg' },
      { name: 'LOUNGE PRIVÊ', description: 'Ainda no primeiro piso, oferece uma atmosfera mais escura e intimista, com TV, pufes de couro e uma propostas versátil.', image: 'https://static.wixstatic.com/media/02c8e0_60a3bb31eaf847cb8f0b784aa94e82d7~mv2.jpg' },
      { name: 'ARENA SLING', description: 'No 2º andar, concentra o sling principal e a cruz de Santo André, compondo o ambiente associado às noites temáticas mais conhecidas.', image: 'https://static.wixstatic.com/media/02c8e0_b026ae462d7c48f8aa4fa4bed0123cb1~mv2.jpg' },
      { name: 'ARENA HARD', description: 'Também no segundo piso, reúne pequena arquibancada e mobiliários criando um espaço dinâmico com circulação fluida e interação.', image: 'https://static.wixstatic.com/media/02c8e0_8eec7bf2db9645f78cde727c087961b7~mv2.jpg' },
  ],
  teamTitle: 'QUEM FAZ O RG',
  teamSubtitle: 'Parte da força do RG está nas pessoas que sustentam sua história no dia a dia.',
  team: [
      { name: 'ANDERSON GOMES', role: 'PROPRIETÁRIO', description: 'Um dos frequentadores que ajudaram a transformar o antigo ponto de encontro em uma casa reconhecida nacional e internacionalmente.', image: 'https://static.wixstatic.com/media/02c8e0_cdfe50de4ee8490a880ab02a11b66802~mv2.jpg' },
      { name: 'MARCELO (DOGÃO)', role: 'BAR E ROTINA', description: 'Nome essencial nessa trajetória. À frente do bar, tornou-se figura querida, representando o lado acolhedor e humano do clube.', image: 'https://static.wixstatic.com/media/02c8e0_611eaf9ea33e4f71a74d754b2fc5d5d8~mv2.png' },
      { name: 'RICK GUERRA', role: 'ATENDIMENTO DIGITAL', description: 'Papel fundamental na gestão das comunidades, aproximando o clube de quem acompanha a programação antes mesmo de cruzar a porta.', image: 'https://static.wixstatic.com/media/02c8e0_5d5b7a1dfa0b41c69c6ac9041a0e9805~mv2.jpg' }
  ]
};

// Constante da Idade
const calculateAge = (openingDate?: string) => {
    const today = new Date();
    const birthDate = openingDate ? new Date(openingDate) : new Date('1999-04-25');
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
};

// Componente para a Frase de Impacto
const ImpactPhrase = ({ 
  text, 
  subtitle, 
  bgImage, 
  animate = true 
}: { 
  text: string; 
  subtitle?: string; 
  bgImage?: string; 
  animate?: boolean; 
}) => {
  const parts = text.split('\n');

  return (
    <div className="relative w-full py-24 md:py-36 border-y border-white/10 flex items-center justify-center px-4 overflow-hidden bg-[#020202]">
       {/* Background Image with elegant overlay */}
       {bgImage && (
         <div className="absolute inset-0 z-0">
           <img 
             src={bgImage} 
             alt="" 
             className="w-full h-full object-cover opacity-30" 
           />
           <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-black z-10" />
         </div>
       )}

       {/* Background animado que se move */}
       {animate && (
         <motion.div
           className="absolute inset-0 opacity-20 z-10 pointer-events-none"
           animate={{
             backgroundPosition: ['0% 0%', '100% 100%', '0% 0%'],
             scale: [1, 1.05, 1],
           }}
           transition={{
             duration: 20,
             ease: "linear",
             repeat: Infinity
           }}
           style={{
             backgroundImage: 'radial-gradient(circle at center, #ff4d00 0%, transparent 60%), radial-gradient(circle at 100% 100%, #1a0800 0%, transparent 60%)',
             backgroundSize: '200% 200%'
           }}
         />
       )}
       
       <motion.div
         className="text-center max-w-5xl mx-auto relative z-20 flex flex-col items-center gap-3"
         initial={{ scale: 0.95, opacity: 0 }}
         whileInView={{ scale: 1, opacity: 1 }}
         transition={{ duration: 1.0, ease: "easeOut" }}
         viewport={{ once: true }}
       >
          <motion.h2 
            initial={{ y: 30, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            viewport={{ once: true }}
            className="font-alfa font-bold text-4xl md:text-6xl lg:text-8xl text-white tracking-tighter drop-shadow-[0_0_20px_rgba(255,255,255,0.1)] cursor-default leading-none uppercase"
          >
             {parts[0]}
          </motion.h2>
          {parts.length > 1 && (
            <motion.h2 
              initial={{ y: 30, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              viewport={{ once: true }}
              className="font-alfa font-bold text-4xl md:text-6xl lg:text-8xl text-[#ff4d00] tracking-tighter title-glow-hover cursor-default mt-2 drop-shadow-[0_0_25px_rgba(255,77,0,0.6)] leading-none uppercase"
            >
               {parts[1]}
            </motion.h2>
          )}

          {subtitle && (
            <motion.p
              initial={{ y: 20, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              viewport={{ once: true }}
              className="font-oswald text-gray-400 text-sm md:text-base lg:text-lg uppercase tracking-[0.25em] mt-6 max-w-xl text-center"
            >
              {subtitle}
            </motion.p>
          )}
       </motion.div>
    </div>
  );
};

export function Sobre() {
  const [config, setConfig] = useState<SobreConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);

  const age = calculateAge(config.openingDate);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const duration = 2000;
    let startTime: number | null = null;
    const animate = (time: number) => {
      if (!startTime) startTime = time;
      const progress = time - startTime;
      const current = Math.min(Math.floor((progress / duration) * age), age);
      setCount(current);
      if (progress < duration) {
        requestAnimationFrame(animate);
      } else {
        setCount(age);
      }
    };
    requestAnimationFrame(animate);
  }, [age]);

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchData = async () => {
      try {
        const docRef = doc(db, 'settings', 'sobre_config');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setConfig({ ...DEFAULT_CONFIG, ...docSnap.data() as SobreConfig });
        }
      } catch (error) {
        console.error("Erro ao carregar configurações da página sobre:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    const today = new Date();
    // 3 = Abril (0-indexado)
    if (today.getMonth() === 3 && today.getDate() === 25) {
        const duration = 5 * 1000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 1000, colors: ['#ff4d00', '#ffffff', '#eab308'] };

        const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

        const interval: any = setInterval(function() {
            const timeLeft = animationEnd - Date.now();

            if (timeLeft <= 0) {
                return clearInterval(interval);
            }

            const particleCount = 50 * (timeLeft / duration);
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
        }, 250);
    }
  }, []);

  if (loading) {
     return (
        <div className="min-h-screen bg-black flex items-center justify-center text-[#ff4d00] font-oswald uppercase tracking-widest">
           Carregando...
        </div>
     );
  }

  // Helper para preservar as quebras de linha do texto (Markdown simplificado)
  const formatText = (text: string) => {
      if (!text) return null;
      return text.split('\n').map((item, key) => {
          return <span key={key}>{item}<br/></span>
      });
  };

  return (
    <>
      <Helmet>
        <title>{config.seoTitle || "Sobre | RG Bar Club"}</title>
        <meta name="description" content={config.seoDescription} />
        <meta name="keywords" content={config.seoKeywords} />
      </Helmet>

      <div className="w-full bg-[#050505] min-h-screen text-white overflow-hidden">
        
        {/* HEADER ESPAÇO */}
        <div className="pt-10 md:pt-20"></div>

        {/* LOGO TITLE - INSPIRADO NO DESIGN */}
        <div
          className="w-full flex justify-center mb-10 mt-10 md:mt-0"
        >
            <h1 className="font-alfa text-4xl md:text-6xl text-[#ff4d00] uppercase tracking-tighter text-center max-w-4xl px-4 drop-shadow-[0_0_20px_rgba(255,77,0,0.3)] flex flex-col items-center">
                RG BAR CLUB
                <span className="text-white mt-1">{count} ANOS</span>
            </h1>
        </div>

        {/* INTRO TEXTS */}
        <div className="w-full max-w-[900px] mx-auto px-4 md:px-8 mb-24 md:mb-32 text-center flex flex-col gap-6">
            <p
              className="font-oswald text-gray-200 text-lg md:text-xl font-light tracking-wide uppercase leading-relaxed"
            >
                {config.introText1}
            </p>
            <p
              className="font-barlow text-gray-400 text-base md:text-lg italic"
            >
                {config.introText2}
            </p>
        </div>

        {/* HISTÓRIA (IMAGEM ESQUERDA, TEXTO DIREITA) */}
        <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 mb-24 md:mb-32">
            <div className="flex flex-col lg:flex-row gap-10 lg:gap-16 items-center">
                <div
                   className="w-full lg:w-1/2 p-2 border border-white/10 bg-black"
                >
                    <div className="relative aspect-[4/3] overflow-hidden group">
                       <img src={config.historyImage || null} alt="História do RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 grayscale group-hover:grayscale-0" />
                       <div className="absolute inset-0 bg-black/30 group-hover:bg-transparent transition-colors duration-500"></div>
                    </div>
                </div>
                
                <div
                   className="w-full lg:w-1/2 flex flex-col text-left"
                >
                    <div className="flex items-center gap-3 mb-6">
                        <i className="ph ph-clock-counter-clockwise text-3xl text-[#ff4d00]"></i>
                        <h2 className="font-oswald font-bold text-3xl md:text-4xl text-[#ff4d00] uppercase tracking-wide">{config.historyTitle}</h2>
                    </div>
                    <p className="font-barlow text-gray-300 text-base md:text-lg leading-relaxed text-justify">
                        {formatText(config.historyText)}
                    </p>
                </div>
            </div>
        </div>

        {/* DISCRETO (TEXTO ESQUERDA, IMAGEM DIREITA) */}
        <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 mb-24 md:mb-32">
            <div className="flex flex-col-reverse lg:flex-row gap-10 lg:gap-16 items-center">
                <div
                   className="w-full lg:w-1/2 flex flex-col text-left"
                >
                    <div className="flex items-center gap-3 mb-6">
                        <i className="ph ph-shield-check text-3xl text-[#ff4d00]"></i>
                        <h2 className="font-oswald font-bold text-3xl md:text-4xl text-[#ff4d00] uppercase tracking-wide">{config.discreteTitle}</h2>
                    </div>
                    <p className="font-barlow text-gray-300 text-base md:text-lg leading-relaxed text-justify">
                        {formatText(config.discreteText)}
                    </p>
                </div>

                <div
                   className="w-full lg:w-1/2 p-2 border border-[#ff4d00]/30 bg-black"
                >
                    <div className="relative aspect-[4/3] overflow-hidden group">
                       <img src={config.discreteImage || null} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 grayscale group-hover:grayscale-0" />
                       <div className="absolute inset-0 bg-[#ff4d00]/10 group-hover:bg-transparent transition-colors duration-500"></div>
                    </div>
                </div>
            </div>
        </div>

        {/* COMUNIDADE E LEGADO */}
        <div
            className="w-full max-w-[900px] mx-auto px-4 md:px-8 mb-24 md:mb-32 text-center"
        >
            <div className="flex justify-center items-center gap-3 mb-8">
                <i className="ph ph-globe-hemisphere-west text-4xl text-[#ff4d00]"></i>
                <h2 className="font-oswald font-bold text-4xl md:text-5xl text-[#ff4d00] uppercase tracking-wide">{config.legacyTitle}</h2>
            </div>
            <p className="font-barlow text-gray-300 text-base md:text-lg leading-relaxed text-center sm:text-justify max-w-[800px] mx-auto">
                {formatText(config.legacyText)}
            </p>
        </div>

        {/* FRASE DE IMPACTO */}
        {config.impactPhrase && (
            <ImpactPhrase 
              text={config.impactPhrase} 
              subtitle={config.impactSubtitle}
              bgImage={config.impactBgImage}
              animate={config.impactAnimate !== false}
            />
        )}

        {/* QUEM FAZ O RG */}
        {config.team && config.team.length > 0 && (
          <div className="w-full bg-[#0A0A0A] border-t border-white/5 py-24 md:py-32">
            <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 text-center">
                <div className="flex justify-center items-center gap-3 mb-6">
                    <i className="ph ph-users-three text-4xl text-[#ff4d00]"></i>
                    <h2 className="font-oswald font-bold text-4xl md:text-5xl text-[#ff4d00] uppercase tracking-wide">{config.teamTitle}</h2>
                </div>
                {config.teamSubtitle && (
                   <p className="font-barlow text-gray-400 text-lg max-w-3xl mx-auto mb-16 italic">
                      {config.teamSubtitle}
                   </p>
                )}

                <div className="relative group w-full flex justify-center">
                    <div className="flex xl:grid xl:grid-cols-3 gap-8 md:gap-12 overflow-x-auto snap-x snap-mandatory hide-scrollbar justify-start xl:justify-center w-[100vw] xl:w-full px-4 md:px-0 ml-[calc(-50vw+50%)] xl:ml-0" id="teamScroll">
                       {config.team.map((member, idx) => (
                          <div 
                             key={idx}
                             className="flex flex-col items-center min-w-[280px] w-[280px] md:min-w-[300px] shrink-0 snap-center pb-8"
                          >
                             <div className="w-56 h-56 md:w-64 md:h-64 rounded-sm overflow-hidden mb-6 border-4 border-[#111] group relative">
                                {member.image ? (
                                   <img src={member.image} alt={member.name} className="w-full h-full object-cover grayscale transition-all duration-500 group-hover:grayscale-0 group-hover:scale-105" />
                                ) : (
                                   <div className="w-full h-full bg-[#111] flex items-center justify-center text-gray-700">
                                       <i className="ph ph-user text-5xl"></i>
                                   </div>
                                )}
                                <div className="absolute inset-0 ring-2 ring-[#ff4d00] scale-[1.02] opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                             </div>
                             
                             <h3 className="font-oswald font-bold text-2xl text-white uppercase tracking-wider mb-2">{member.name}</h3>
                             <span className="font-oswald text-[#ff4d00] text-sm tracking-widest uppercase mb-4">{member.role}</span>
                             <p className="font-barlow text-gray-400 text-sm leading-relaxed text-center">
                                 {member.description}
                             </p>
                          </div>
                       ))}
                    </div>
                </div>
            </div>
          </div>
        )}

      </div>
    </>
  );
}
