export function initHomeLogic() {
  // CÉREBRO DE EVENTOS
  const w = window as any;

  w.SPECIAL_TAGS = { 
      '3-3': { text: '✝️ SEXTA-FEIRA SANTA', anim: null }, 
      '3-5': { text: '🐰 PÁSCOA', anim: 'confetti' }, 
      '3-25': { text: '🎂 NIVER RG 27', anim: 'confetti' }, 
      '4-1': { text: '🪖 NOVATOS' }, 
      '4-23': { text: '🎂 RG 27 ANOS!', anim: 'confetti' },
      '5-7': { text: '🏳️‍🌈 PARADA DO ORGULHO', anim: 'pride' }, 
      '5-12': { text: '💘 DIA DOS NAMORADOS', anim: 'hearts' } 
  };

  w.EDITION_TAGS = { 
      '3-8': 'Executivos', '4-7': 'Malhados',
      '4-2': 'Malhados',
      '4-8': 'Executivos',
      '4-17': 'Bazar Leather',
      '4-23': 'Feet',
      '4-26': 'Dominadores',
      '5-7': 'Malhados',
      '5-13': 'Executivos',
      '5-17': 'Spank',
      '5-22': 'Bazar Leather',
      '5-28': 'Feet',
      '6-4': 'Malhados',
      '6-10': 'Executivos',
      '6-14': 'Gang Bang',
      '6-19': 'Bazar Leather',
      '6-25': 'Feet'
  };

  w.EVENTS_DB = {
      'Hot Men': { emoji: '🔥', freq: 'Toda quarta-feira', entry: '22h', color: '#50b8e9', price: 'R$50 | R$60', time: '18h às 23h', img: '/media/wix_1781725028133_zyw44i.jpeg', highlight: 'Combos de bebidas para compartilhar.', audience: 'Executivos, maduros, discretos.', desc: 'Uma noite pensada para executivos, engravatados e homens discretos que procuram uma pausa reservada.' },
      'Stank Gear': { emoji: '💪', freq: 'Toda quinta-feira', entry: '22h', color: '#44cd14', price: 'R$50 | R$60', time: '18h às 23h', img: '/media/wix_1781725028333_8b056b.png', highlight: 'O famoso troca troca de cuecas.', audience: 'Admiradores de cheiro natural.', desc: 'Uma noite voltada para quem curte o universo gear, o contato físico e a energia bruta de uma vibe mais viril.' },
      'Full Fisters': { emoji: '👊', freq: '1ª Sexta do Mês', entry: '22h', color: '#e00000', price: 'R$60 | R$70', time: '18h às 23h', img: '/media/wix_1781725028395_57t14l.jpg', highlight: 'Os 15 primeiros pagam R$50.', audience: 'Fisters, fist lovers e curiosos.', desc: 'Para quem se identifica com o universo do fisting e quer começar a sexta com mais intensidade.' },
      'Blind Control': { emoji: '🍑', freq: '2ª Sexta do Mês', entry: '22h', color: '#e81e85', price: 'R$60 | R$70', time: '18h às 23h', img: '/media/wix_1781725028433_j6f2ka.jpeg', highlight: 'Dinâmica vendada.', audience: 'Submissos, dominadores e voyeurs.', desc: 'Uma noite voltada para fetiches de dominação, entrega, controle e voyeurismo.' },
      'All Leather': { emoji: '🖤', freq: '3ª Sexta do Mês', entry: '22h', color: '#a855f7', price: 'R$60 | R$70', time: '18h às 23h', img: '/media/wix_1781725028457_0pxwef.jpeg', highlight: 'Bazar Leather.', audience: 'Leather lovers.', desc: 'A noite ideal para quem vive ou admira o universo leather e a cultura do couro.' },
      'Truck Beer': { emoji: '🍺', freq: '4ª Sexta do Mês', entry: '22h', color: '#ff9b0d', price: 'R$60 | R$70', time: '18h às 23h', img: '/images/@rgbarclub-agenda-truckbeer.webp', highlight: 'Combos especiais de bebidas.', audience: 'Bears, maduros e admiradores.', desc: 'Uma noite para quem curte homens corpulentos e a energia da comunidade ursina.' },
      'The Hunters': { emoji: '😈', freq: '1º Sábado do Mês', entry: '01h', color: '#3d0094', price: 'R$60 | R$70', time: '18h às 02h', img: '/media/wix_1781725028538_z1cclj.jpeg', highlight: 'Bondage e disciplina.', audience: 'Dominadores, submissos e BDSM.', desc: 'Uma noite inspirada em dinâmicas de poder, caça e provocação.' },
      'Piss Party': { emoji: '💦', freq: '2º Sábado do Mês', entry: '01h', color: '#ddbe17', price: 'R$60 | R$70', time: '18h às 02h', img: '/media/wix_1781725028565_18wkhd.jpeg', highlight: 'Corredor piss.', audience: 'Pigs, piss lovers, mijadores.', desc: 'Voltada para quem se identifica com o universo piss watersports.' },
      'Fisting Night': { emoji: '👊', freq: '3º Sábado do Mês', entry: '01h', color: '#e00000', price: 'R$60 | R$70', time: '18h às 02h', img: '/media/wix_1781725028582_erz4vv.jpeg', highlight: 'O encontro oficial da comunidade.', audience: 'Fisters e curiosos.', desc: 'Uma noite voltada para quem já frequenta esse universo e busca imersão total.' },
      'Pig Rush': { emoji: '🐽', freq: '4º Sábado', entry: '01h', color: '#925300', price: 'R$60 | R$70', time: '18h às 02h', img: '/media/wix_1781725028624_u8h2lj.jpeg', highlight: 'Indicada também para iniciantes.', audience: 'Pigs, voyeurs e submissos.', desc: 'Voltada para quem curte o universo pig, sujeira consentida e liberdade absoluta.' },
      'Scat Raw': { emoji: '💩', freq: 'Evento Bimestral', entry: '01h', color: '#d97706', price: 'R$90 | R$100', time: '18h às 02h', img: '/media/wix_1781725028642_kxtg73.jpg', highlight: 'Limite estrito de participantes.', audience: 'Praticantes de fetiches extremos.', desc: 'Evento exclusivo e restrito, voltado para praticantes de fetiches extremos.' },
      'Hard Play': { emoji: '⛓️', freq: 'Todos os domingos', entry: '22h', color: '#a114b8', price: 'R$50 | R$60', time: '18h às 23h', img: '/media/wix_1781725028692_2z4obl.jpg', highlight: 'Vale tudo com consentimento.', audience: 'Fetichistas diversos.', desc: 'Uma noite para explorar diferentes fetiches num ambiente totalmente sigiloso.' },
      'NOVATOS': { emoji: '🪖', freq: 'Especial', entry: '22h', color: '#00e5ff', price: 'R$60 | R$70', time: '18h às 02h', img: '/media/wix_1781725028708_bq58zr.jpeg', highlight: 'Interação sem limites.', audience: 'Novatos e curiosos.', desc: 'A Noite do Recruta. Para quem quer ter a sua primeira vez e experiência no clube.' }
  };

  if (!w.getEventForDate) {
      w.getEventForDate = function(day: number, month: number, year: number) {
          const date = new Date(year, month, day); const wd = date.getDay();
          if (wd === 1 || wd === 2) return null;
          let occ = 0; for(let i = 1; i <= day; i++) if(new Date(year, month, i).getDay() === wd) occ++;
          
          let key = null;
          if (wd === 0) key = 'Hard Play'; 
          if (wd === 3) key = 'Hot Men'; 
          if (wd === 4) key = 'Stank Gear';
          if (wd === 5) { if (occ === 1) key = 'Full Fisters'; else if (occ === 2) key = 'Blind Control'; else if (occ === 3) key = 'All Leather'; else key = 'Truck Beer'; }
          if (wd === 6) { if (occ === 1) key = 'The Hunters'; else if (occ === 2) key = 'Piss Party'; else if (occ === 3) key = 'Fisting Night'; else key = (month % 2 !== 0) ? 'Pig Rush' : 'Scat Raw'; }
          if (month === 2 && day === 27) key = 'Truck Beer'; 
          if (month === 2 && day === 28) key = 'Scat Raw';
          if (month === 4 && day === 1) key = 'NOVATOS';
          
          if (year === 2026 && month === 4) {
              if (day === 8) key = 'Full Fisters';
              if (day === 9) key = 'The Hunters';
              if (day === 15) key = 'Blind Control';
              if (day === 16) key = 'Piss Party';
              if (day === 22) key = 'All Leather';
              if (day === 23) key = 'Fisting Night';
              if (day === 29) key = 'Truck Beer';
              if (day === 30) key = 'Scat Raw';
          }
          
          if(key && w.EVENTS_DB[key]) {
              let eventInfo = { title: key, y: year, m: month, d: day, ...w.EVENTS_DB[key] };
              if (year === 2026 && month === 4 && day === 23) {
                  eventInfo.img = '/media/wix_1781725028756_ghba6q.png';
              }
              const m_one = month + 1;
              const dateStrPadded = `${year}-${String(m_one).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
              const dateStrNoPad = `${year}-${m_one}-${day}`;
              const mdPadded = `${String(m_one).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
              const mdNoPad = `${m_one}-${day}`;

              // 1. Check specific date image (dateImages)
              let dateSpecificImg = undefined;
              let matchingRaw = undefined;
              if (w.RAW_EVENTS && Array.isArray(w.RAW_EVENTS)) {
                  matchingRaw = w.RAW_EVENTS.find((e: any) => (e.title || '').toLowerCase() === key.toLowerCase() || (e.id && String(e.id).toLowerCase() === key.toLowerCase()));
                  if (matchingRaw && matchingRaw.dateImages) {
                      dateSpecificImg = matchingRaw.dateImages[dateStrPadded] || 
                                        matchingRaw.dateImages[dateStrNoPad] || 
                                        matchingRaw.dateImages[mdPadded] || 
                                        matchingRaw.dateImages[mdNoPad];
                  }
              }

              if (dateSpecificImg) {
                  eventInfo.img = dateSpecificImg;
              } else if (matchingRaw && (matchingRaw.imageUrl || matchingRaw.image || matchingRaw.img || matchingRaw.socialShareImage)) {
                  // 2. CONFIGURED IMAGE FROM ADMIN
                  eventInfo.img = matchingRaw.imageUrl || matchingRaw.image || matchingRaw.img || matchingRaw.socialShareImage;
              } else {
                  // 3. Resolve tag
                  let editionTag = w.EDITION_TAGS ? (w.EDITION_TAGS[mdNoPad] || w.EDITION_TAGS[mdPadded]) : undefined;
                  if (!editionTag && matchingRaw) {
                      if (matchingRaw.dateTags) {
                          editionTag = matchingRaw.dateTags[dateStrPadded] || 
                                       matchingRaw.dateTags[dateStrNoPad] || 
                                       matchingRaw.dateTags[mdPadded] || 
                                       matchingRaw.dateTags[mdNoPad];
                      }
                      if (!editionTag && matchingRaw.editionTag) editionTag = matchingRaw.editionTag;
                      if (!editionTag && Array.isArray(matchingRaw.tags) && matchingRaw.tags.length > 0) editionTag = matchingRaw.tags.join(' ');
                      if (!editionTag && typeof matchingRaw.tags === 'string') editionTag = matchingRaw.tags;
                  }

                  if (editionTag) {
                      const tagLower = editionTag.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                      if (tagLower.includes('malhado') || tagLower.includes('hardplay') || tagLower.includes('musculo') || tagLower.includes('fit')) {
                          eventInfo.img = '/images/@rgbarclub-agenda-hardplay.webp';
                      } else if (tagLower.includes('executivo') || tagLower.includes('hunter')) {
                          eventInfo.img = '/images/@rgbarclub-agenda-thehunters.webp';
                      } else if (tagLower.includes('feet') || tagLower.includes('pes') || tagLower.includes('foot') || tagLower.includes('piss')) {
                          eventInfo.img = '/images/@rgbarclub-agenda-pissparty.webp';
                      } else if (tagLower.includes('gang')) {
                          eventInfo.img = '/images/@rgbarclub-agenda-gangbang.webp';
                      } else if (tagLower.includes('blind')) {
                          eventInfo.img = '/images/@rgbarclub-agenda-blindcontrol.webp';
                      } else if (tagLower.includes('truck') || tagLower.includes('bear') || tagLower.includes('urso')) {
                          eventInfo.img = '/images/@rgbarclub-agenda-truckbeer.webp';
                      } else if (tagLower.includes('leather')) {
                          eventInfo.img = '/images/@rgbarclub-agenda-allleather.webp';
                      }
                  }
              }

              eventInfo.imageUrl = eventInfo.img;
              eventInfo.image = eventInfo.img;
              return eventInfo;
          }
          return null;
      };
  }

  w.generateWixEventUrl = function(ev: any, dateObj: Date) {
      if (!ev || !ev.title) return '/agenda';
      const pad = (n: number) => n.toString().padStart(2, '0');
      const weekDays = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
      const dow = weekDays[dateObj.getDay()];
      const day = dateObj.getDate();
      const month = dateObj.getMonth();
      const year = dateObj.getFullYear();
      const yearStr = year.toString();
      const monthStr = pad(month+1);
      const dayStr = pad(day);
      const cleanTitle = ev.title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
      const slug = `${cleanTitle}${dow}${yearStr}${monthStr}${dayStr}`;
      return `/agenda/evento/${slug}`;
  };

  const radarStates = {
      MAINTENANCE: { icon: 'gear', title: 'FECHADO PARA MANUTENÇÃO', sub: '', color: '#666' },
      PREPARING: { icon: 'gear', title: 'ESTAMOS NOS PREPARANDO', sub: 'ORGANIZANDO O CLUBE PARA MAIS TARDE', color: '#ff4d00' },
      OPENING: { icon: 'gear', title: 'DAQUI A POUCO ABRIMOS!', sub: 'QUASE TUDO PRONTO PARA RECEBER VOCÊ', color: '#ff9b0d' },
      OPERATING: { icon: 'graph', title: 'CLUBE EM OPERAÇÃO', sub: 'O CLIMA ESTÁ PEGANDO FOGO', color: '#ff4d00' },
      CLOSING: { icon: 'sleep', title: 'ORGANIZANDO PARA AMANHÃ', sub: 'ATÉ BREVE! ESTAMOS ORGANIZANDO A CASA', color: '#e67e22' },
      RESTING: { icon: 'battery', title: 'ESTAMOS DESCANSANDO', sub: 'RECARREGANDO AS ENERGIAS', color: '#333' }
  };

  const radarSvgs = {
      gear: `<svg class="svg-icon rotate" viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>`,
      worker: `<svg class="svg-icon pulse-icon" viewBox="0 0 24 24"><path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.5 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z"/></svg>`,
      battery: `<svg class="svg-icon float" viewBox="0 0 24 24"><path d="M16.67 4H7.33C6.04 4 5 5.04 5 6.33v11.34C5 18.96 6.04 20 7.33 20h9.34C17.96 20 19 18.96 19 17.67V6.33C19 5.04 17.96 4 16.67 4zM11 16v-4.5H9L13 8v4.5h2L11 16z"/></svg>`,
      sleep: `<svg class="svg-icon float" viewBox="0 0 24 24"><path d="M20.32 17.53A10.02 10.02 0 0 1 5.38 5.48a9.98 9.98 0 0 0 14.94 12.05Z"/></svg>`,
      graph: `<svg class="svg-icon pulse-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><path d="M7 17v-4"></path><path d="M12 17v-8"></path><path d="M17 17v-12"></path></svg>`
  };

  w.updateRadarUI = function() {
      // REGRA: Quando houver comunicado especial na seção Evento do Dia, o radar fica 100% oculto e nenhuma mensagem é exibida
      if (w.HOME_CONFIG?.maintenanceNotice?.enabled) {
          const radarSec = document.getElementById('radar-section');
          if (radarSec) radarSec.style.display = 'none';
          const main = document.getElementById('main-content-radar');
          if (main) main.innerHTML = '';
          return;
      }

      const now = new Date();
      let day = now.getDay();
      let decimalTime = now.getHours() + (now.getMinutes() / 60);

      // Nightlife adjustment: Hours before 06:00 belong to the previous day's schedule
      if (decimalTime < 6) {
          day = day === 0 ? 6 : day - 1;
      }

      const timeEl = document.getElementById('time-display');
      if(timeEl) timeEl.innerText = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

      const dateEl = document.getElementById('date-display');
      if(dateEl) dateEl.innerText = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

      const main = document.getElementById('main-content-radar');
      const tag = document.getElementById('live-status-tag');
      const dot = document.getElementById('live-dot');

      const radarTextCfg = w.HOME_CONFIG?.radarText || 'ESTAMOS NOS PREPARANDO';
      const maintenanceTextCfg = w.HOME_CONFIG?.maintenanceText || 'FECHADOS PARA MANUTENÇÃO';

      const restingTextCfg = w.HOME_CONFIG?.radarResting?.text || 'ESTAMOS DESCANSANDO';
      const restingIconCfg = w.HOME_CONFIG?.radarResting?.icon || 'battery';

      const radarStates = {
          MAINTENANCE: { icon: 'gear', title: maintenanceTextCfg, sub: 'VOLTAMOS EM BREVE!', color: '#666' },
          PREPARING: { icon: 'gear', title: radarTextCfg, sub: 'ORGANIZANDO O CLUBE PARA MAIS TARDE', color: '#ff4d00' },
          OPENING: { icon: 'gear', title: 'DAQUI A POUCO ABRIMOS!', sub: 'QUASE TUDO PRONTO PARA RECEBER VOCÊ', color: '#ff9b0d' },
          OPERATING: { icon: 'graph', title: 'CLUBE EM OPERAÇÃO', sub: 'O CLIMA ESTÁ PEGANDO FOGO', color: '#ff4d00' },
          CLOSING: { icon: 'sleep', title: 'ORGANIZANDO PARA AMANHÃ', sub: 'ATÉ BREVE! ESTAMOS ORGANIZANDO A CASA', color: '#e67e22' },
          RESTING: { icon: restingIconCfg, title: restingTextCfg, sub: 'RECARREGANDO AS ENERGIAS', color: '#333' }
      };

      const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      let customRadarParamsRaw = (w.HOME_CONFIG?.radarMonthlySchedule && w.HOME_CONFIG.radarMonthlySchedule[currentMonthKey] && w.HOME_CONFIG.radarMonthlySchedule[currentMonthKey][day]) ||
          (w.HOME_CONFIG?.radarWeeklySchedule && w.HOME_CONFIG.radarWeeklySchedule[day]) || 
          (w.HOME_CONFIG?.radarScheduleData) || 
          [
           { time: "18h", val: 18.0, pct: 15, vibe: "🔥 Começou a animação" }, { time: "19h", val: 19.0, pct: 30, vibe: "🌡️ Temperatura aumentou" },
           { time: "20h", val: 20.0, pct: 55, vibe: "🥵 Tá quente o negócio" }, { time: "21h", val: 21.0, pct: 85, vibe: "💥 Pegando fogo" },
           { time: "22h", val: 22.0, pct: 95, vibe: "🌋 Tá fervendo" }, { time: "23h", val: 23.0, pct: 40, vibe: "👋 Despedidas" }
          ];

      const todayEvent = w.getEventForDate && w.getEventForDate(now.getDate(), now.getMonth(), now.getFullYear());

      const customRadarParams = customRadarParamsRaw.map((p: any) => {
          let val = p.val;
          let time = p.time || p.start_time;
          if (val === undefined && p.start_time) {
             const parts = p.start_time.split(':');
             val = parseInt(parts[0], 10) + parseInt(parts[1]||'0', 10)/60;
          }
          let sortVal = val < 6 ? val + 24 : val;
          return { ...p, val, time, sortVal };
      }).sort((a: any, b: any) => a.sortVal - b.sortVal);

      let currentState = radarStates.RESTING;
      let showGraph = false;
      let showBar = false;
      let barConfig: any = {};

      const isClosed = w.HOME_CONFIG?.radarClosedDays ? w.HOME_CONFIG.radarClosedDays[day] : (day === 1 || day === 2);

      const parseTimeString = (tString: string) => {
          if (!tString) return 0;
          const parts = tString.split(':');
          return parseInt(parts[0], 10) + parseInt(parts[1]||'0', 10)/60;
      };

      if (isClosed) {
          currentState = radarStates.MAINTENANCE;
      } else {
          const startT = customRadarParams.length > 0 ? customRadarParams[0].val : 18;
          let endT = 23;
          if (customRadarParams.length > 0) {
             const lastP = customRadarParams[customRadarParams.length-1];
             if (lastP.end_time) {
                 endT = parseTimeString(lastP.end_time);
                 if (endT === 0 && startT >= 12) endT = 24;
             } else {
                 endT = lastP.val + 1; // fallback
             }
          }

          let isOperating = false;
          if (startT <= endT) {
             isOperating = decimalTime >= startT && decimalTime < endT;
          } else {
             isOperating = decimalTime >= startT || decimalTime < endT;
          }

          if (isOperating) {
              currentState = radarStates.OPERATING;
              showGraph = true;
          } else {
              showGraph = false;
              
              // Validate timeframe for Preparing (Before Open)
              let isPreparing = false;
              const preCfg = w.HOME_CONFIG?.radarBeforeOpen;
              if (preCfg && preCfg.startTime && preCfg.endTime) {
                  const s = parseTimeString(preCfg.startTime);
                  const e = parseTimeString(preCfg.endTime);
                  if (s <= e) {
                      isPreparing = decimalTime >= s && decimalTime < e;
                  } else {
                      isPreparing = decimalTime >= s || decimalTime < e;
                  }
                  radarStates.PREPARING.title = preCfg.text || radarStates.PREPARING.title;
                  radarStates.PREPARING.icon = preCfg.icon || radarStates.PREPARING.icon;
              }

              // Validate timeframe for Closing (After Close)
              let isClosing = false;
              const postCfg = w.HOME_CONFIG?.radarAfterClose;
              if (postCfg && postCfg.startTime && postCfg.endTime) {
                  const s = parseTimeString(postCfg.startTime);
                  const e = parseTimeString(postCfg.endTime);
                  if (s <= e) {
                      isClosing = decimalTime >= s && decimalTime < e;
                  } else {
                      isClosing = decimalTime >= s || decimalTime < e;
                  }
                  radarStates.CLOSING.title = postCfg.text || radarStates.CLOSING.title;
                  radarStates.CLOSING.icon = postCfg.icon || radarStates.CLOSING.icon;
              }

              if (isPreparing) {
                  currentState = radarStates.PREPARING;
              } else if (isClosing) {
                  currentState = radarStates.CLOSING;
              } else {
                  currentState = radarStates.RESTING;
                  showBar = true;
                  barConfig = { start: endT, end: startT, emoji: '😴', gradient: 'linear-gradient(90deg, #ff0000, #800080)' };
              }
          }
      }

      if (!main) return;

      // Ensure we re-render the graph if data changed dynamically or on load
      if (showGraph) {
          if(tag) tag.classList.remove('static-radar'); 
          if(dot) dot.style.display = 'block';
          
          if (!document.getElementById('chart-bars-radar')) {
              main.innerHTML = `<div class="radar-chart-area w-full" id="chart-bars-radar"><div class="radar-inner" id="radar-inner-container" style="position: relative; display: flex; align-items: stretch; gap: inherit; height: 100%; width: max-content; margin: 0 auto; min-width: 100%;"><div class="timeline-container" style="bottom: 0px;"><div class="timeline-fill" id="timeline-fill-radar"><span class="timeline-fire">🔥</span></div></div></div></div>`;
              const area = document.getElementById('radar-inner-container');
              if (area) {
                  customRadarParams.forEach((p: any, index: number) => {
                      const web = document.createElement('div');
                      web.className = 'radar-bar-wrapper'; web.id = `radar-wrap-${index}`;
                      web.innerHTML = `<div class="radar-bar-group" style="height:${parseFloat(p.pct) || 20}%"><div class="radar-tooltip"><div class="tooltip-text">${p.vibe || 'Sem info'}</div></div><div class="radar-bar" style="min-height: 10px;"></div></div><div class="radar-time-label">${p.time}</div>`;
                      area.appendChild(web);
                  });
              }
              w._lastRadarActiveIndex = -1;
          }
          
          let activeIndex = -1;
          for (let i = 0; i < customRadarParams.length; i++) {
              if (decimalTime >= customRadarParams[i].val && (i === customRadarParams.length - 1 || decimalTime < customRadarParams[i+1].val)) {
                  activeIndex = i; 
                  break;
              }
          }

          document.querySelectorAll('.radar-bar-wrapper').forEach((el, index) => {
              if (index === activeIndex) {
                 el.classList.add('current-time');
                 // Smoothly scroll the active item into the center of the mobile chart area
                 if (w._lastRadarActiveIndex !== activeIndex) {
                     w._lastRadarActiveIndex = activeIndex;
                     setTimeout(() => {
                        const areaInner = document.getElementById('chart-bars-radar');
                        if (areaInner && window.innerWidth <= 768) {
                            const offsetLeft = (el as HTMLElement).offsetLeft;
                            areaInner.scrollTo({ left: offsetLeft - (areaInner.clientWidth / 2) + (el.clientWidth / 2), behavior: 'smooth' });
                        }
                     }, 300); // Wait for DOM layout
                 }
              } else {
                 el.classList.remove('current-time');
              }
          });

          const timelineFill = document.getElementById('timeline-fill-radar');
          if (timelineFill && activeIndex !== -1) {
              const bars = document.querySelectorAll('.radar-bar-wrapper');
              if (bars.length > 0 && activeIndex < bars.length) {
                  const currentBar = bars[activeIndex] as HTMLElement;
                  const container = document.getElementById('radar-inner-container');
                  if (container) {
                      const containerWidth = container.clientWidth;
                      let targetPx = 0;
                      
                      const val1 = customRadarParams[activeIndex].val;
                      let val2 = val1 + 1; // default 1 hr
                      let nextBar = null;
                      
                      if (activeIndex + 1 < customRadarParams.length) {
                          val2 = customRadarParams[activeIndex + 1].val;
                          nextBar = bars[activeIndex + 1] as HTMLElement;
                      } else if (customRadarParams[activeIndex].end_time) {
                          const parts = customRadarParams[activeIndex].end_time.split(':');
                          val2 = parseInt(parts[0], 10) + parseInt(parts[1]||'0', 10)/60;
                      }
                      
                      let duration = val2 - val1;
                      if (duration < 0) duration += 24;
                      let elapsed = decimalTime - val1;
                      if (elapsed < 0) elapsed += 24;
                      
                      let fraction = Math.max(0, Math.min(1, elapsed / duration));
                      
                      const center1 = currentBar.offsetLeft + currentBar.clientWidth / 2;
                      if (nextBar) {
                          const center2 = nextBar.offsetLeft + nextBar.clientWidth / 2;
                          targetPx = center1 + fraction * (center2 - center1);
                      } else {
                          // Last bar
                          targetPx = center1 + fraction * (currentBar.clientWidth / 2);
                      }
                      
                      const progress = targetPx / containerWidth;
                      timelineFill.style.width = `${Math.max(0, Math.min(1, progress)) * 100}%`;
                  }
              }
          }
          if(tag) tag.innerText = activeIndex !== -1 ? customRadarParams[activeIndex].vibe : currentState.title;
          w.currentRadarVibeText = activeIndex !== -1 ? customRadarParams[activeIndex].vibe : currentState.title;
      } else {
          if(tag) { tag.classList.add('static-radar'); tag.innerText = currentState.title; }
          w.currentRadarVibeText = currentState.title;
          let emojiLine = radarSvgs.gear;
          if (currentState.icon === 'battery') emojiLine = radarSvgs.battery;
          else if (currentState.icon === 'sleep') emojiLine = radarSvgs.sleep;
          else if (currentState.icon === 'graph') emojiLine = radarSvgs.graph;
          let timelineHtml = '';
          if (showBar) {
              let adjustedTime = decimalTime; if (adjustedTime > 18) adjustedTime -= 24;
              let adjustedStart = barConfig.start; if (adjustedStart > 18) adjustedStart -= 24;
              const progress = Math.max(0, Math.min(1, (adjustedTime - adjustedStart) / (barConfig.end - adjustedStart)));
              timelineHtml = `<div style="width: 100%; max-width: 400px; height: 6px; background: rgba(255,255,255,0.08); border-radius: 8px; position: relative; margin-top: 15px; margin-bottom: 15px;"><div style="height: 100%; background: ${barConfig.gradient}; border-radius: 8px; width: ${(progress * 100).toFixed(1)}%; position: absolute; left: 0; box-shadow: 0 0 15px rgba(255, 77, 0, ${Math.max(0.4, progress)}); transition: width 1s ease;"><span style="position: absolute; right: -12px; top: -15px; font-size: 1.6rem; animation: pulseIcon 1.5s infinite alternate; filter: drop-shadow(0 0 5px rgba(255,155,13,0.8)); text-shadow: 0 0 10px rgba(0,0,0,0.8);">${barConfig.emoji}</span></div></div>`;
          }

          if (currentState === radarStates.MAINTENANCE) {
              main.innerHTML = `<div class="state-content flex flex-col items-center justify-center w-full max-w-lg mx-auto"><div style="font-size: 3.5rem; margin-bottom: 20px;">🛠️</div><div class="font-alfa text-2xl md:text-3xl text-[#ff4d00]" style="line-height: 1.1;">${currentState.title}</div><div><span class="font-barlow text-[#ff9b0d] uppercase tracking-[0.15em] text-sm md:text-lg mt-3 block">${currentState.sub}</span></div></div>`;
          } else {
              const titleHtml = showBar ? '' : `<div class="font-alfa text-2xl md:text-3xl mt-4" style="color: ${currentState.color};">${currentState.title}</div>`;
              main.innerHTML = `<div class="state-content flex flex-col items-center justify-center w-full max-w-lg mx-auto py-4">
                  <div style="transform: scale(1.3); margin-bottom: 25px; filter: drop-shadow(0 0 10px ${currentState.color}40);">
                      ${emojiLine}
                  </div>
                  ${timelineHtml}
                  ${titleHtml}
                  <div class="font-oswald uppercase text-sm md:text-lg mt-6" style="color: ${currentState.color}; opacity: 0.9; letter-spacing: 2px; font-weight: 300;">
                      ${currentState.sub}
                  </div>
              </div>`;
          }
      }
      if(tag) tag.style.setProperty('--status-color', currentState.color);
      if(dot) dot.style.backgroundColor = currentState.color;
  };

  w.loadBannerData = function() {
      const today = new Date();
      let targetDate = new Date(today);
      let ev = null; let diasAvanco = 0;

      while (diasAvanco < 7) {
          ev = w.getEventForDate(targetDate.getDate(), targetDate.getMonth(), targetDate.getFullYear());
          if (ev) break;
          targetDate.setDate(targetDate.getDate() + 1); diasAvanco++;
      }

      if (!ev) return;

      const m = targetDate.getMonth(); const d = targetDate.getDate();
      const dateKey = `${m}-${d}`;
      const dStr = `${targetDate.getFullYear()}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const special = (ev.dateTags && (ev.dateTags[dStr] || ev.dateTags[`${targetDate.getFullYear()}-${m+1}-${d}`])) ? { text: ev.dateTags[dStr] || ev.dateTags[`${targetDate.getFullYear()}-${m+1}-${d}`], anim: null } : w.SPECIAL_TAGS[dateKey];
      const edition = w.EDITION_TAGS[`${m+1}-${d}`];

      const diasNomes = ["DOMINGO", "SEGUNDA-FEIRA", "TERÇA-FEIRA", "QUARTA-FEIRA", "QUINTA-FEIRA", "SEXTA-FEIRA", "SÁBADO"];
      let textoDia = diasNomes[targetDate.getDay()];

      document.documentElement.style.setProperty('--evento-cor-atual', ev.color);

      const imgEv = document.getElementById('imgEvento') as HTMLImageElement; if(imgEv) imgEv.src = ev.img;
      const imgEvRev = document.getElementById('imgEventoReveal') as HTMLImageElement; if(imgEvRev) imgEvRev.src = ev.img;
      if (typeof w.setHomeBannerData === 'function') {
          w.setHomeBannerData(ev);
      }
      const tagHtml = special ? `<span class="px-2 py-0.5 border bg-black/60 font-oswald text-[10px] tracking-widest uppercase" style="border-color: ${ev.color}; color: white; border-width: 0.5px;">${special.text}</span>` : '';
      const proximoBadge = diasAvanco > 0 ? `<span class="px-2 py-0.5 border border-[#ff4d00]/60 bg-[#ff4d00]/15 text-[#ff4d00] font-oswald text-[11px] font-bold tracking-wider uppercase shadow-[0_0_10px_rgba(255,77,0,0.25)]">PRÓXIMO EVENTO</span>` : '';
      const txtDia = document.getElementById('txtDia'); if(txtDia) txtDia.innerHTML = `<div class="flex items-center flex-wrap gap-x-3 gap-y-1 w-full"><span class="bg-transparent text-[#ff4d00] text-[15px] md:text-[16px] font-bold tracking-wider shrink-0">${String(d).padStart(2,'0')}/${String(m+1).padStart(2,'0')}</span><span class="text-white tracking-widest text-[15px] md:text-[16px] shrink-0 uppercase">${textoDia}</span>${proximoBadge}${tagHtml}</div>`;
      const txtTit = document.getElementById('txtTitulo'); if(txtTit) txtTit.innerText = ev.title;
      const txtDesc = document.getElementById('txtDescricao'); if(txtDesc) txtDesc.innerText = ev.desc;
      
      const txtHor = document.getElementById('txtHorario'); if(txtHor) {
          let limitTimeStr = '';
          if (ev.endTime) {
              const parts = ev.endTime.split(':');
              if (parts.length === 2) {
                  let limitH = parseInt(parts[0], 10) - 1;
                  if (limitH < 0) limitH += 24;
                  limitTimeStr = `${String(limitH).padStart(2,'0')}:${parts[1]}`;
              }
          }
          txtHor.innerHTML = `
              ${ev.time}
              ${limitTimeStr ? `<br><span class="text-gray-500 font-oswald text-[10px] md:text-[11px] uppercase tracking-wider font-normal mt-1 block leading-tight">ENTRADA PERMITIDA ATÉ AS ${limitTimeStr}</span>` : ''}
          `;
      }
      
      const prices = ev.price.split(' | ');
      const txtVS = document.getElementById('txtValorSite'); if(txtVS) txtVS.innerText = `${prices[0]} - ANTECIPADO`;
      const txtVB = document.getElementById('txtValorBalcao'); if(txtVB) txtVB.innerText = `${prices[1]} - NO BALCÃO`;

      const txtDest = document.getElementById('txtDestaque'); if(txtDest) txtDest.innerText = ev.highlight || '--';
      const txtPub = document.getElementById('txtPublico'); if(txtPub) txtPub.innerText = ev.audience || '--';
      
      const txtDesafio = document.getElementById('txtDesafio');
      if (txtDesafio) {
          txtDesafio.innerText = ev.desafio || '--';
      }

      const promoInfoWrap = document.getElementById('promo-info-wrapper');
      const txtPromo = document.getElementById('txtPromo');
      if (promoInfoWrap && txtPromo) {
          promoInfoWrap.style.display = 'block';
          txtPromo.innerText = ev.promo || '--';
      }
      
      const promoWrapper = document.getElementById('containerPromoWrapper');
      let promoHTML = "";
      const day = targetDate.getDay();

      const tagTop = document.getElementById('tagTop');
      if (special && special.text) {
          if (tagTop) {
              tagTop.innerText = special.text;
              tagTop.style.display = 'inline-flex';
          }
      } else {
          if (tagTop) tagTop.style.display = 'none';
      }

      function makePromoItem(iconClass: string, label: string, text: string, labelColor: string) {
          return `<div class="flex items-start gap-3">
              <i class="${iconClass} text-lg md:text-xl flex-shrink-0 mt-0.5"></i>
              <span class="font-barlow text-[13px] md:text-[15px] text-gray-200 leading-snug text-left"><strong class="${labelColor} font-oswald uppercase tracking-wide font-normal text-[12px] md:text-[14px] mr-1">${label}:</strong> ${text}</span>
          </div>`;
      }

      if (day === 3) {
          promoHTML += makePromoItem('ph ph-star text-[#ff9b0d]', 'Entrada Promocional', 'R$40 das 18h às 19h', 'text-[#ff9b0d]');
          promoHTML += makePromoItem('ph ph-gift text-gray-300', 'Aniversariante', 'Entrada VIP (Mediante apresentação de RG original)', 'text-white');
      } else if (day === 5) {
          if (ev.title === 'Full Fisters') {
              promoHTML += makePromoItem('ph ph-star text-[#ff9b0d]', 'Entrada Promocional', 'R$50 Grupo FIST RG', 'text-[#ff9b0d]');
          } else if (ev.title === 'All Leather') {
              promoHTML += makePromoItem('ph ph-star text-[#ff9b0d]', 'Entrada Promocional', 'VIP Dress Code Total Leather', 'text-[#ff9b0d]');
          }
      } else if (day === 6) {
          if (ev.title === 'Fisting Night') {
              promoHTML += makePromoItem('ph ph-star text-[#ff9b0d]', 'Entrada Promocional', 'R$50 Grupo FIST RG', 'text-[#ff9b0d]');
          }
      }

      if (promoHTML !== "") {
          if (promoWrapper) {
              promoWrapper.innerHTML = promoHTML;
              promoWrapper.style.display = 'flex';
          }
      } else {
          if (promoWrapper) promoWrapper.style.display = 'none';
      }
      
      const btnBanner = document.getElementById('btnBannerLink') as HTMLAnchorElement;
      if (btnBanner) {
          const generatedUrl = w.generateWixEventUrl(ev, targetDate);
          btnBanner.href = generatedUrl;
          w.CURRENT_EVENT_URL = generatedUrl;
      }

      const animContainer = document.getElementById('animacao-container');
      if (animContainer) {
          animContainer.style.display = 'none'; animContainer.innerHTML = '';
          if (special && special.anim) {
              animContainer.style.display = 'block';
              if (special.anim === 'confetti' || special.anim === 'pride') {
                  const cores = special.anim === 'pride' ? ['#FF0018', '#FFA52C', '#FFFF41', '#008018', '#0000F9', '#86007D'] : ['#ff4d00', '#ff9b0d', '#39b54a', '#e81e85', '#50b8e9'];
                  for (let i = 0; i < 70; i++) {
                      const el = document.createElement('div'); el.classList.add('banner-confetti');
                      el.style.left = Math.random() * 100 + '%'; el.style.backgroundColor = cores[Math.floor(Math.random() * cores.length)];
                      el.style.animationDuration = (Math.random() * 3 + 2) + 's'; el.style.animationDelay = (Math.random() * 3) + 's';
                      animContainer.appendChild(el);
                  }
              } else if (special.anim === 'hearts') {
                  const cores = ['#e81e85', '#ff4d00', '#ffffff'];
                  for (let i = 0; i < 40; i++) {
                      const el = document.createElement('div'); el.classList.add('banner-heart');
                      el.innerHTML = '❤'; el.style.left = Math.random() * 100 + '%'; el.style.color = cores[Math.floor(Math.random() * cores.length)];
                      el.style.animationDuration = (Math.random() * 3 + 3) + 's'; el.style.animationDelay = (Math.random() * 3) + 's';
                      el.style.fontSize = (Math.random() * 15 + 15) + 'px';
                      animContainer.appendChild(el);
                  }
              }
          }
      }
      w.bannerEventDateISO = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 18, 0, 0).toISOString();
      w.bannerEventData = ev;
  };

  w.renderCarousel = function() {
      const container = document.getElementById('carousel-container');
      if(!container) return;
      
      let carouselEvents = [];
      let checkDate = w.bannerEventDateISO ? new Date(w.bannerEventDateISO) : new Date();
      checkDate.setDate(checkDate.getDate() + 1);
      
      let advanceLimit = 0;
      const cfg = w.HOME_CONFIG || {};
      
      // Apenas uma linha com 4 eventos: apenas eventos de sexta e sábado que são eventos mensais/bimestrais
      const targetLimit = 4;
      while (carouselEvents.length < targetLimit && advanceLimit < 90) {
          const dow = checkDate.getDay();
          // Apenas sexta-feira (5) e sábado (6)
          if (dow === 5 || dow === 6) {
              const ev = w.getEventForDate(checkDate.getDate(), checkDate.getMonth(), checkDate.getFullYear());
              if (ev) {
                  const freq = ev.rawEvent?.frequencyType?.toLowerCase() || '';
                  const infoF = (ev.rawEvent?.infoFrequencia || '').toLowerCase();
                  const isBimestral = freq === 'bimestral' || infoF.includes('bimestral') || (ev.title && ev.title.toLowerCase().includes('scat'));
                  const isMensal = freq === 'mensal' || infoF.includes('mensal') || (Array.isArray(ev.rawEvent?.selectedDates) && ev.rawEvent.selectedDates.length > 0);

                  if ((isMensal || isBimestral) && !carouselEvents.find((existing: any) => existing.id === ev.id)) {
                      ev.dateISO = new Date(checkDate.getFullYear(), checkDate.getMonth(), checkDate.getDate(), 18, 0, 0).toISOString();
                      const m = checkDate.getMonth(); const d = checkDate.getDate();
                      const dStr = `${checkDate.getFullYear()}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
                      ev.specialTag = (ev.dateTags && (ev.dateTags[dStr] || ev.dateTags[`${checkDate.getFullYear()}-${m+1}-${d}`])) ? { text: (ev.dateTags[dStr] || ev.dateTags[`${checkDate.getFullYear()}-${m+1}-${d}`]) } : w.SPECIAL_TAGS[`${m}-${d}`];
                      ev.editionTag = w.EDITION_TAGS[`${m+1}-${d}`];
                      ev.dateStr = `${String(d).padStart(2, '0')} DE ${["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"][m]}`;
                      ev.isBimestral = isBimestral;
                      // Evita ids duplicados que possam quebrar seletores
                      ev.id = `${ev.id}_${checkDate.getTime()}`;
                      carouselEvents.push(ev);
                  }
              }
          }
          checkDate.setDate(checkDate.getDate() + 1);
          advanceLimit++;
      }
      
      w.carouselEventsData = carouselEvents;

      container.innerHTML = carouselEvents.map((event: any) => {
          const special = event.editionTag ? `EDIÇÃO ${event.editionTag}` : null;
          const eventUrl = w.generateWixEventUrl(event, new Date(event.dateISO));
          
          let freqStr = event.freq;
          if (event.rawEvent) {
              const r = event.rawEvent;
              const dateObj = new Date(event.dateISO);
              const day = dateObj.getDay();
              const weekNum = Math.ceil(dateObj.getDate() / 7);
              const titleL = r.title ? r.title.toLowerCase() : '';
              const isScatRaw = titleL.includes('scat raw') || titleL.includes('pig rush');
              
              if (r.infoFrequencia && r.infoFrequencia.trim() !== '') {
                  freqStr = r.infoFrequencia;
              } else if (r.tags && r.tags.trim() !== '') {
                  freqStr = r.tags;
              } else if (r.frequencyType === 'especial') {
                  freqStr = 'EVENTO ESPECIAL';
              } else if (r.frequencyType === 'semanal') {
                  if (day === 0) freqStr = 'Todo Domingo';
                  else if (day === 1) freqStr = 'Toda Segunda - Feira';
                  else if (day === 2) freqStr = 'Toda Terça - Feira';
                  else if (day === 3) freqStr = 'Toda Quarta - Feira';
                  else if (day === 4) freqStr = 'Toda Quinta - Feira';
                  else if (day === 5) freqStr = 'Toda Sexta - Feira';
                  else if (day === 6) freqStr = 'Todo Sábado';
              } else if (r.frequencyType === 'mensal' || r.frequencyType === 'bimestral') {
                  if (isScatRaw && day === 6 && weekNum === 4) {
                      freqStr = 'Todo 4º Sábado Bimestral';
                  } else if (day === 5) {
                      freqStr = `Toda ${weekNum}ª Sexta do Mês`;
                  } else if (day === 6) {
                      freqStr = `Todo ${weekNum}º Sábado do Mês`;
                  } else if (day === 0) {
                      freqStr = `Todo ${weekNum}º Domingo do Mês`;
                  } else {
                      const diasW = ["Domingo", "Segunda-Feira", "Terça-Feira", "Quarta-Feira", "Quinta-Feira", "Sexta-Feira", "Sábado"];
                      freqStr = `Toda ${weekNum}ª ${diasW[day]}`;
                  }
              }
              freqStr = freqStr.replace('Toda 4º Sábado Bimestral', 'Todo 4º Sábado Bimestral');
          }

          const specialTagText = event.specialTag?.text ? String(event.specialTag.text).trim() : '';
          const isPeriodic = specialTagText.toUpperCase() === 'MENSAL' || specialTagText.toUpperCase() === 'BIMESTRAL';
          const validSpecialTag = specialTagText && !isPeriodic ? specialTagText : null;
          const cardImg = event.img || event.rawEvent?.imageUrl || event.rawEvent?.image || event.rawEvent?.img || event.rawEvent?.socialShareImage || '/images/@rgbarclub-geral-logo.webp';

          return `
              <div class="group relative min-w-[80vw] w-[80vw] shrink-0 md:min-w-0 md:w-auto h-[380px] md:h-[420px] snap-center flex flex-col bg-[#000] border border-[#ff4d00] rounded-none overflow-hidden transition-all duration-300 hover:shadow-[0_0_15px_rgba(255,77,0,0.5)]">
                  <div class="absolute inset-0 w-full h-[45%] md:h-[55%] overflow-hidden bg-black flex-1">
                      <img src="${cardImg}" onError="this.src='/images/@rgbarclub-geral-logo.webp'" class="w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-105" />
                      <div class="absolute inset-0 pointer-events-none mix-blend-color" style="background-color: ${event.color}; opacity: 0.15;"></div>
                      <div class="absolute inset-0 pointer-events-none" style="background: linear-gradient(to bottom, ${event.color}20 0%, #000000 90%);"></div>
                      
                      <div class="absolute top-3 left-0 right-3 flex justify-between gap-2 z-20 pointer-events-none">
                          <div id="proof-tag-car-${event.id}" class="bg-[#0c0c0c]/90 backdrop-blur-sm border border-white/5 px-2.5 py-1.5 flex items-center gap-2 shadow-xl ml-3" style="display: none">
                              <span class="w-1.5 h-1.5 rounded-full bg-[#39b54a] drop-shadow-[0_0_5px_rgba(57,181,74,0.8)] animate-pulse"></span>
                              <span class="font-oswald text-[9px] text-white tracking-wider uppercase mt-[1px]"><span id="p-num-car-${event.id}" class="carousel-num-roll" style="display:inline-block; transition: transform 0.5s ease, opacity 0.5s ease;">0</span> INTERESSADOS</span>
                          </div>
                          <div class="bg-[#0c0c0c]/90 backdrop-blur-sm border border-white/5 px-2.5 py-1.5 flex items-center gap-2 shadow-xl ml-auto">
                              <span class="w-1.5 h-1.5 rounded-full bg-[#ff4d00] animate-pulse drop-shadow-[0_0_5px_rgba(255,77,0,0.8)]"></span>
                              <span id="countdown-car-${event.id}" class="font-oswald text-[9px] text-white tracking-wider uppercase mt-[1px]">--</span>
                          </div>
                      </div>
                      ${special ? `<div class="absolute bottom-6 md:bottom-10 left-1/2 -translate-x-1/2 border-2 px-3 py-1 font-alfa text-[10px] uppercase z-20 whitespace-nowrap rounded-none" style="border-color: ${event.color}; color: ${event.color}">${special}</div>` : ''}
                  </div>
                  
                  <div class="flex flex-col h-full relative z-20 justify-end pb-5 pt-[100px] md:pt-[140px]">
                      <div class="flex flex-col items-center w-full px-5 pb-0">
                          ${validSpecialTag ? `
                              <div class="flex items-center gap-1.5 mb-1.5 flex-wrap justify-center">
                                  <span class="px-2 py-0.5 bg-black/60 font-oswald text-[9px] tracking-widest uppercase border inline-block whitespace-nowrap" style="border-color: ${event.color}; color: white; border-width: 0.5px;">${validSpecialTag}</span>
                              </div>
                          ` : ''}
                          <span class="font-oswald text-gray-400 text-[10px] uppercase tracking-[0.15em] mb-1">${event.dateStr} • ${event.time}</span>
                          <h3 class="font-alfa text-[1.4rem] md:text-[1.6rem] tracking-tighter text-center leading-none uppercase mb-1 drop-shadow-md" style="color: ${event.color}">${event.title}</h3>
                          <span class="font-oswald text-[9px] md:text-[10px] uppercase tracking-wider text-[#ff4d00] text-center drop-shadow-sm mb-1">${freqStr}</span>
                          
                          ${(() => {
                              if (event.rawEvent && event.rawEvent.hashtags) {
                                  let rawTags = event.rawEvent.hashtags.replace(/,/g, ' ');
                                  const tags = rawTags.split(' ').filter((h: any) => h.trim());
                                  if (tags.length > 0) {
                                      return `<div class="flex flex-wrap items-center justify-center gap-1.5 mt-3 mb-2">
                                          ${tags.slice(0, 4).map((t: any) => `<span class="font-oswald text-[10px] px-2 py-0.5 uppercase tracking-wide border border-transparent transition-opacity" style="background-color: ${event.color}20; color: ${event.color}b0; border-color: ${event.color}10;">${t.startsWith('#') ? t : '#' + t}</span>`).join('')}
                                      </div>`;
                                  }
                              }
                              return '';
                          })()}
                      </div>
                      <div class="mt-4 px-5 flex flex-col gap-2 relative z-30">
                          <a href="${eventUrl}" class="w-full btn-ingresso-hover text-center py-4 font-oswald text-[14px] md:text-[15px] font-bold uppercase tracking-widest rounded-none flex items-center justify-center gap-2" style="border-width: 1px;">
                              COMPRAR INGRESSO &rarr;
                          </a>
                      </div>
                  </div>
              </div>
          `;
      }).join('');
  };

  w.renderGradePromos = function() {
      const today = new Date();
      for(let i=0; i<7; i++) {
          let targetDate = new Date(today);
          targetDate.setDate(today.getDate() + i);
          const wd = targetDate.getDay();
          const ev = w.getEventForDate(targetDate.getDate(), targetDate.getMonth(), targetDate.getFullYear());
          
          if (wd === 5 && ev) { 
              const promoSexta = document.getElementById('promo-sexta');
              if (promoSexta) {
                  if (ev.title === 'Full Fisters') {
                      promoSexta.innerHTML = `<div class="flex items-start gap-2"><i class="ph ph-star text-[#ff9b0d] mt-0.5"></i><p class="font-barlow text-gray-300 text-xs leading-tight"><strong class="text-[#ff9b0d] uppercase tracking-wider">Entrada Promocional:</strong><br>R$ 50 Grupo FIST RG</p></div>`;
                  } else if (ev.title === 'All Leather') {
                      promoSexta.innerHTML = `<div class="flex items-start gap-2"><i class="ph ph-star text-[#ff9b0d] mt-0.5"></i><p class="font-barlow text-gray-300 text-xs leading-tight"><strong class="text-[#ff9b0d] uppercase tracking-wider">Entrada Promocional:</strong><br>VIP Dress Code Total Leather</p></div>`;
                  } else {
                      promoSexta.innerHTML = '';
                  }
              }
          } else if (wd === 6 && ev) { 
              const promoSabado = document.getElementById('promo-sabado');
              if (promoSabado) {
                  if (ev.title === 'Fisting Night') {
                      promoSabado.innerHTML = `<div class="flex items-start gap-2"><i class="ph ph-star text-[#ff9b0d] mt-0.5"></i><p class="font-barlow text-gray-300 text-xs leading-tight"><strong class="text-[#ff9b0d] uppercase tracking-wider">Entrada Promocional:</strong><br>R$ 50 Grupo FIST RG</p></div>`;
                  } else {
                      promoSabado.innerHTML = '';
                  }
              }
          }
      }
  };

  w.scrollCarousel = function(id: string, dir: number) {
      const el = document.getElementById(id);
      if (el) {
          const scrollAmount = el.clientWidth * 0.8;
          el.scrollBy({ left: dir * scrollAmount, behavior: 'smooth' });
      }
  };
}
