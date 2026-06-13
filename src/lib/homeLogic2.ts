import { initHomeLogic } from './homeLogic';

export function runHomeLogic() {
  const w = window as any;
  initHomeLogic();

  const NOTICIAS_DB = [
      { 
          title: "Guia da Primeira Vez", 
          url: "/guias", 
          img: "https://static.wixstatic.com/media/02c8e0_315abb343fa74b1dae3922ea8364d6af~mv2.png", 
          excerpt: "Tudo o que você precisa saber antes de visitar o clube pela primeira vez. Dicas práticas, regras de convivência e como aproveitar ao máximo.",
          portalLogo: "https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png",
          date: "GUIA OFICIAL",
          portalName: "RG Bar Club",
          portalColor: "#ff4d00"
      },
      { 
          title: "Código de Conduta e Sigilo", 
          url: "/guias", 
          img: "https://static.wixstatic.com/media/02c8e0_22d67b31907e4feea645409b7d37dfad~mv2.png", 
          excerpt: "O que acontece aqui, fica aqui. Conheça as regras essenciais de respeito, sigilo e consentimento obrigatórios dentro do nosso espaço.",
          portalLogo: "https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png",
          date: "LEITURA OBRIGATÓRIA",
          portalName: "RG Bar Club",
          portalColor: "#ff4d00"
      },
      { 
          title: "Dicionário de Fetiches", 
          url: "/guias", 
          img: "https://static.wixstatic.com/media/02c8e0_8ae87e6a29f241dd8404b42d4bea499f~mv2.png", 
          excerpt: "Leather, Gear, Scat, Piss, Pig e muito mais. Entenda os termos, códigos e dinâmicas das nossas noites temáticas para escolher a sua.",
          portalLogo: "https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png",
          date: "GUIA TEMÁTICO",
          portalName: "RG Bar Club",
          portalColor: "#ff4d00"
      },
      { 
          title: "RG Bar Club Quinta", 
          url: "https://www.guiagaysaopaulo.com.br/agenda/hot/rg-bar-club-quinta", 
          img: "https://static.wixstatic.com/media/02c8e0_569ca6e10a9a426e9514fc8035ce7fae~mv2.png", 
          excerpt: "Confira a programação imperdível das quintas-feiras no RG Bar Club. Uma noite pensada para quem busca conexões reais e muita intensidade.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "12 MAR 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Fist Club", 
          url: "https://www.guiagaysaopaulo.com.br/agenda/hot/fist-club", 
          img: "https://static.wixstatic.com/media/02c8e0_e7eb3078b2d041faba89daa0d351651a~mv2.png", 
          excerpt: "A noite exclusiva para os amantes e curiosos da prática. Saiba tudo sobre o encontro oficial da comunidade fisting no RG Bar.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "05 MAR 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Petplay", 
          url: "https://www.guiagaysaopaulo.com.br/agenda/hot/petplay", 
          img: "https://static.wixstatic.com/media/02c8e0_f70e5063e9574623809c17e7a49c4e92~mv2.png", 
          excerpt: "Liberdade e instinto: conheça a festa dedicada ao universo petplay que está a agitar a cena underground paulistana.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "28 FEV 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Encontro BZR Pig Fetish", 
          url: "https://www.guiagaysaopaulo.com.br/agenda/hot/encontro-bzr-pig-fetish", 
          img: "https://static.wixstatic.com/media/02c8e0_92e66290349d407f8d4ba326b0c5e04e~mv2.png", 
          excerpt: "O lema é prazer sem discriminação. Explore o fetiche pig no ambiente mais seguro e preparado de São Paulo.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "15 FEV 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Clube de sexo de São Paulo aluga consolos", 
          url: "https://www.guiagaysaopaulo.com.br/noticias/acontece/clube-de-sexo-de-sao-paulo-aluga-consolos.-tem-ate-de-40-cm", 
          img: "https://static.wixstatic.com/media/02c8e0_1c69752008da4d7881259c144517fb82~mv2.png", 
          excerpt: "Inovação no prazer: o clube inova ao oferecer um acervo impressionante para os frequentadores mais exigentes.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "02 FEV 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Prazer pig: clube de sexo tem festa de scat", 
          url: "https://www.guiagaysaopaulo.com.br/noticias/acontece/prazer-pig-clube-de-sexo-de-sao-paulo-tem-festa-de-scat", 
          img: "https://static.wixstatic.com/media/02c8e0_2fb0db76e43c4895a48a66a2f3b5aa6e~mv2.png", 
          excerpt: "Atendendo a pedidos, o clube oficializa a sua noite dedicada a práticas extremas, garantindo infraestrutura e sigilo total.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "20 JAN 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Cena Leather de São Paulo é avaliada como positiva", 
          url: "https://www.guiagaysaopaulo.com.br/noticias//mesmo-restrita-cena-leather-de-sao-paulo-e-avaliada-como-positiva", 
          img: "https://static.wixstatic.com/media/02c8e0_315abb343fa74b1dae3922ea8364d6af~mv2.png", 
          excerpt: "Uma análise aprofundada sobre a força e resistência da cultura do couro na noite e nos clubes fetichistas da capital.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "10 JAN 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Leitores escolhem os melhores de 2014", 
          url: "https://www.guiagaysaopaulo.com.br/noticias//leitores-do-guia-gay-sao-paulo-escolhem-os-melhores-de-2014", 
          img: "https://static.wixstatic.com/media/02c8e0_721825a8629b47ab9605890832545426~mv2.png", 
          excerpt: "Relembre os destaques e os nomes que marcaram época na cena arco-íris, segundo a votação exclusiva do público.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "DEZ 2014",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Veja os melhores locais e eventos de 2015", 
          url: "https://www.guiagaysaopaulo.com.br/noticias//veja-os-melhores-locais-eventos-e-obras-lgbt-de-sao-paulo-em-2015", 
          img: "https://static.wixstatic.com/media/02c8e0_22d67b31907e4feea645409b7d37dfad~mv2.png", 
          excerpt: "O roteiro definitivo com os clubes, bares e eventos que dominaram a cena paulistana num ano inesquecível.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "DEZ 2015",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Vote no prêmio Melhores do Guia Gay", 
          url: "https://www.guiagaysaopaulo.com.br/noticias/acontece/vote-no-premio-melhores-2025-do-guia-gay-sao-paulo", 
          img: "https://static.wixstatic.com/media/02c8e0_8ae87e6a29f241dd8404b42d4bea499f~mv2.png", 
          excerpt: "Participe e decida que nomes fizeram por merecer estar no topo de um dos maiores roteiros arco-íris do mundo.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "NOV 2025",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      }
  ];

  w.renderNoticias = function() {
      const container = document.getElementById('noticiasScroll');
      if(!container) return;

      const defaultImg = "https://static.wixstatic.com/media/02c8e0_a4090525057640618db8853369efec4f~mv2.jpg";

      container.innerHTML = NOTICIAS_DB.map(noticia => {
          const img = noticia.img || defaultImg;
          const pName = noticia.portalName || "Guia Gay São Paulo";
          const pColor = noticia.portalColor || "#e81e85";
          const target = noticia.url.startsWith('/') ? '' : 'target="_blank"';
          
          return `
              <a href="${noticia.url}" ${target} class="relative min-w-[85vw] md:min-w-[340px] h-[360px] snap-center flex flex-col bg-[#0a0a0a] border border-[#ff4d00]/20 hover:border-[#ff4d00] transition-colors duration-300 rounded-none overflow-hidden group">
                  <div class="absolute inset-0 w-full h-full bg-black">
                      <img src="${img}" class="w-full h-full object-cover grayscale opacity-50 group-hover:grayscale-0 group-hover:opacity-80 group-hover:scale-105 transition-all duration-700" alt="Capa da Matéria">
                      <div class="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent opacity-90"></div>
                  </div>
                  <div class="relative z-10 p-6 flex flex-col h-full justify-end">
                      <div class="mt-auto text-left">
                          <div class="flex items-center gap-3 mb-4">
                              <div class="w-10 h-10 md:w-11 md:h-11 rounded-full bg-gradient-to-tr from-[#ff9b0d] to-[#86007D] p-[2px] flex-shrink-0 shadow-lg" style="background-image: linear-gradient(to top right, #ff9b0d, ${pColor}, #86007D)">
                                  <img src="${noticia.portalLogo}" class="w-full h-full rounded-full border-2 border-black object-cover bg-black" alt="Logo Portal">
                              </div>
                              <div class="flex flex-col">
                                  <span class="text-white font-oswald text-[11px] md:text-[13px] font-bold uppercase tracking-widest leading-none mb-1">${pName}</span>
                                  <span class="text-gray-400 font-barlow text-[10px] md:text-[11px] uppercase tracking-wider leading-none">${noticia.date}</span>
                              </div>
                          </div>
                          <h3 class="font-oswald font-medium text-[1.3rem] md:text-[1.5rem] text-white uppercase tracking-wide mb-3 leading-tight line-clamp-3 group-hover:text-[#ff4d00] transition-colors duration-300">${noticia.title}</h3>
                          <p class="font-barlow text-gray-300 text-[13px] md:text-[15px] mb-2 line-clamp-3 leading-relaxed">${noticia.excerpt}</p>
                      </div>
                  </div>
              </a>
          `;
      }).join('');
  };

  w.criarCarrosselInfinito = function(containerId: string, hideOnDesktop = false) {
      const container = document.getElementById(containerId);
      if (!container) return;
      const items = Array.from(container.children);
      if (items.length === 0) return;
      for (let i = 0; i < 4; i++) {
          items.forEach(item => {
              let clone = item.cloneNode(true) as HTMLElement;
              clone.removeAttribute('id');
              if (hideOnDesktop) clone.classList.add('lg:hidden');
              container.appendChild(clone);
          });
      }
  };

  w.appLogicStart = function() {
    if(w.updateRadarUI) w.updateRadarUI();
    if(w.loadBannerData) w.loadBannerData();
    if(w.renderCarousel) w.renderCarousel();
    if(w.renderNoticias) w.renderNoticias();
    if(w.renderGradePromos) w.renderGradePromos();

    const diaAtual = new Date().getDay();
    document.querySelectorAll('#gradeScroll .dia-card').forEach(card => {
        if (parseInt(card.getAttribute('data-dia') || '-1') === diaAtual) {
            card.classList.add('card-hoje');
        }
    });

    if (new Date() >= new Date('2026-04-01T00:00:00-03:00')) {
        document.querySelectorAll('.bloco-promo').forEach(b => b.classList.remove('hidden'));
    }

    w.criarCarrosselInfinito('gradeScroll', true);
    // w.criarCarrosselInfinito('comunidadesScroll', false); // Removido conforme pedido do usuario
    // w.criarCarrosselInfinito('noticiasScroll', false); // Removido para usar grid fixo de 4 noticias

    setTimeout(() => {
        const gradeScroll = document.getElementById('gradeScroll');
        if (gradeScroll) {
            const hojes = gradeScroll.querySelectorAll('.card-hoje');
            if (hojes.length > 0) {
                const meio = hojes[Math.floor(hojes.length / 2)] as HTMLElement;
                gradeScroll.scrollTo({ left: meio.offsetLeft - (gradeScroll.clientWidth / 2) + (meio.clientWidth / 2), behavior: 'auto' });
            }
        }
    }, 300);

    w.carouselCurrentAt = {};
            
    const runTimerLogic = () => {
        if(!w.carouselEventsData) return;
        const now = new Date();
        
        w.updateRadarUI && w.updateRadarUI();
        
        w.carouselEventsData.forEach((event: any) => {
            const targetDate = new Date(event.dateISO);
            const diff = targetDate.getTime() - now.getTime();
            let timeStr = "AGORA";
            if (diff > 0) {
                const days = Math.floor(diff / 86400000);
                const hours = Math.floor((diff % 86400000) / 3600000).toString().padStart(2, '0');
                const mins = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
                const secs = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
                const isToday = targetDate.getDate() === now.getDate() && targetDate.getMonth() === now.getMonth() && targetDate.getFullYear() === now.getFullYear();
                if (isToday) timeStr = `É HOJE DAQUI A ${hours}:${mins}:${secs}`;
                else timeStr = `FALTAM ${days.toString().padStart(2, '0')} DIAS ${hours}:${mins}:${secs}`;
            }
            document.querySelectorAll(`[id="countdown-car-${event.id}"]`).forEach(el => (el as any).innerText = timeStr);
            
            const targetTime = targetDate.getTime();
            const dayOfWeek = targetDate.getDay();
            
            const maxAt = event.estimatedAudience ? Number(event.estimatedAudience) : (w.HOME_CONFIG?.socialProofConfig?.[dayOfWeek] ?? (dayOfWeek === 6 ? 60 : 30));
            const startProof = targetTime - ((dayOfWeek === 6 ? 4 : 2) * 86400000);
            const endProof = targetTime + 7200000;
            
            if (now.getTime() > startProof) {
                const progress = (now.getTime() - startProof) / (endProof - startProof);
                const at = now.getTime() >= endProof ? maxAt : Math.floor(maxAt * Math.pow(progress, 1.5));
                
                document.querySelectorAll(`[id="proof-tag-car-${event.id}"]`).forEach(proofTag => (proofTag as any).style.display = 'flex');
                const prevAt = w.carouselCurrentAt[event.id] || -1;
                
                if (at > 0 && prevAt < at) {
                    document.querySelectorAll(`[id="p-num-car-${event.id}"]`).forEach(n => {
                        (n as any).style.transform = 'translateY(-10px)'; (n as any).style.opacity = '0';
                        setTimeout(() => { 
                            (n as any).innerText = at; (n as any).style.transform = 'translateY(10px)'; 
                            void (n as any).offsetWidth; 
                            (n as any).style.transform = 'translateY(0)'; (n as any).style.opacity = '1'; 
                        }, 500);
                    });
                    w.carouselCurrentAt[event.id] = at;
                }
            }
        });

        if (w.bannerEventDateISO && w.bannerEventData) {
            const targetDateBanner = new Date(w.bannerEventDateISO);
            
            const diffB = targetDateBanner.getTime() - now.getTime();
            let timeStrB = 'ENCERRADO';
            if (diffB > 0) {
                const daysB = Math.floor(diffB / 86400000);
                const hoursB = Math.floor((diffB % 86400000) / 3600000).toString().padStart(2, '0');
                const minsB = Math.floor((diffB % 3600000) / 60000).toString().padStart(2, '0');
                const secsB = Math.floor((diffB % 60000) / 1000).toString().padStart(2, '0');
                timeStrB = daysB > 0 ? `${daysB.toString().padStart(2, '0')}D ${hoursB}:${minsB}:${secsB}` : `${hoursB}:${minsB}:${secsB}`;
            }
            const updateEl = (id: string) => {
                const el = document.getElementById(id);
                if(el) {
                    if (diffB < -18000000) { // 5 hours after start
                        el.innerText = 'ENCERRADO';
                    } else if (diffB < 0) {
                        el.innerText = w.currentRadarVibeText ? w.currentRadarVibeText.toUpperCase() : 'EVENTO EM ANDAMENTO';
                    } else {
                        el.innerText = timeStrB;
                    }
                }
            };
            updateEl('countdownBanner');
            updateEl('countdownBannerMobile');

            const dayOfWeekB = targetDateBanner.getDay();
            
            const maxAtB = w.bannerEventData.estimatedAudience ? Number(w.bannerEventData.estimatedAudience) : (w.HOME_CONFIG?.socialProofConfig?.[dayOfWeekB] ?? (dayOfWeekB === 6 ? 60 : (dayOfWeekB === 3 || dayOfWeekB === 4 ? 20 : 30)));
            const startProofB = targetDateBanner.getTime() - ((dayOfWeekB === 6 ? 4 : 2) * 86400000);
            const endProofB = targetDateBanner.getTime() + 7200000;
            if (now.getTime() > startProofB) {
                let progressB = Math.min(1, Math.max(0, (now.getTime() - startProofB) / (endProofB - startProofB)));
                let atB = now.getTime() >= endProofB ? maxAtB : Math.floor(maxAtB * Math.pow(progressB, 1.5));
                if (atB > 0) {
                    const pTag = document.getElementById('proofTagBannerWrapper');
                    if(pTag) pTag.style.display = 'flex';
                    if(!w.currentBannerAt) {
                        const pText = document.getElementById('proofTextBanner');
                        if(pText) pText.innerHTML = `<span id="p-num-banner" style="display:inline-block; transition: transform 0.5s ease, opacity 0.5s ease;">${atB}</span> INTERESSADOS`;
                        w.currentBannerAt = atB;
                    } else if(w.currentBannerAt < atB) {
                        const n = document.getElementById('p-num-banner');
                        if(n) { n.style.transform = 'translateY(-10px)'; n.style.opacity = '0'; setTimeout(() => { n.innerText = atB.toString(); n.style.transform = 'translateY(10px)'; void n.offsetWidth; n.style.transform = 'translateY(0)'; n.style.opacity = '1'; w.currentBannerAt = atB; }, 500); }
                    }
                }
            }
        }
    };
    
    runTimerLogic();
    setInterval(runTimerLogic, 1000);
  }
}
