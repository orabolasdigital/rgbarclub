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
      'HOT ROUND': { emoji: '🔥', freq: 'Toda Quarta-Feira', entry: '22h', color: '#2563EB', price: 'R$50 | R$60', time: '18h às 23h', img: 'https://static.wixstatic.com/media/02c8e0_a35f0f3c7bd1492a92dab100c70adff1~mv2.jpeg', highlight: 'COMBOS DE BEBIDAS E A PROPOSTA AFTER-WORK QUE CARACTERIZA O HOT ROUND.', audience: 'HOMENS DE DIFERENTES IDADES E PERFIS, FREQUENTADORES APÓS O EXPEDIENTE E ADMIRADORES DE ENCONTROS CASUAIS.', desc: 'UMA NOITE PENSADA PARA EXECUTIVOS, ENGRAVATADOS, TRABALHADORES, HOMENS CASADOS E DISCRETOS QUE PROCURAM UMA PAUSA RESERVADA DEPOIS DO EXPEDIENTE. O CLIMA É MASCULINO, SIGILOSO E DIRETO, IDEAL PARA QUEM QUER RELAXAR, SOCIALIZAR E APROVEITAR UMA EXPERIÊNCIA MAIS INTENSA EM UM AMBIENTE FETICHISTA E SEM JULGAMENTOS.' },
      'STANK GEAR': { emoji: '💪', freq: 'Quintas-Feiras (exceto 4ª do mês)', entry: '22h', color: '#44CD14', price: 'R$50 | R$60', time: '18h às 23h', img: 'https://static.wixstatic.com/media/02c8e0_09615810492c4fffa7f8223ccd89dde3~mv2.jpeg', highlight: 'O FAMOSO TROCA-TROCA DE CUECAS ENTRE OS FREQUENTADORES DURANTE O EVENTO.', audience: 'ADMIRADORES DE SUOR, AROMAS CORPORAIS, ROUPAS ESPORTIVAS E PÚBLICO PIG.', desc: 'UMA NOITE VOLTADA PARA QUEM CURTE O UNIVERSO GEAR, O CONTATO FÍSICO E A ENERGIA BRUTA DE UMA VIBE MAIS VIRIL. A PROPOSTA REÚNE HOMENS QUE GOSTAM DE SUOR, PRESENÇA, INTENSIDADE E DO VISUAL DE QUEM VEM DO TREINO, DO TRABALHO OU DE UMA ROTINA MAIS PESADA. O CLIMA É GRUPAL, MÁSCULO E CHEIO DE ATITUDE.' },
      'FEET SNIFFER': { emoji: '🦶', freq: '4ª Quinta do Mês', entry: '22h', color: '#A5EB55', price: 'R$50 | R$60', time: '18h às 23h', img: '/images/@rgbarclub-agenda-pissparty.webp', highlight: 'ENCONTRO TEMÁTICO DEDICADO À CULTURA FOOT FETISH, COM DESTAQUE PARA CALÇADOS E ACESSÓRIOS.', audience: 'FOOT LOVERS, ADMIRADORES DE MEIAS, TÊNIS, BOTAS E CURIOSOS.', desc: 'UMA EDIÇÃO ESPECIAL DEDICADA AOS ADMIRADORES DE PÉS, MEIAS, TÊNIS, BOTAS E CALÇADOS MASCULINOS. UMA NOITE PARA QUEM APRECIA ESSE UNIVERSO E DESEJA ENCONTRAR OUTROS HOMENS QUE COMPARTILHAM OS MESMOS INTERESSES, EM UM AMBIENTE DESCONTRAÍDO E SEM JULGAMENTOS.' },
      'FULL FISTERS': { emoji: '👊', freq: '1ª Sexta-Feira do Mês', entry: '22h', color: '#CE2501', price: 'R$60 | R$70', time: '18h às 23h', img: 'https://static.wixstatic.com/media/02c8e0_5a84ee6cfa6c4cb1b7ba286eb792ff48~mv2.jpg', highlight: 'ENCONTRO DA COMUNIDADE DO FISTING DO RG BAR CLUB, PARA ENTRAR NO GRUPO O CADASTRO SER FEITO NO BALCÃO', audience: 'FISTERS, FIST LOVERS, PRATICANTES EXPERIENTES E CURIOSOS.', desc: 'PARA QUEM SE IDENTIFICA COM O UNIVERSO DO FISTING E QUER COMEÇAR A SEXTA COM MAIS INTENSIDADE. A NOITE FOI PENSADA TANTO PARA CURIOSOS QUANTO PARA FREQUENTADORES EXPERIENTES, SEMPRE EM UM AMBIENTE RESERVADO, SEGURO E SEM JULGAMENTOS.' },
      'BLIND CONTROL': { emoji: '🍑', freq: '2ª Sexta-Feira do Mês', entry: '22h', color: '#A020B8', price: 'R$60 | R$70', time: '18h às 23h', img: 'https://static.wixstatic.com/media/02c8e0_0f142ffee2444f7f965df7fca76b71d3~mv2.jpeg', highlight: 'INTERATIVO CONVIDADO PARA FICAR VENDADO.', audience: 'ADMIRADORES DE BDSM, CONTROLE, SUBMISSÃO E EXPERIÊNCIAS SENSORIAIS.', desc: 'UMA EXPERIÊNCIA INTERATIVA DEDICADA AOS ADMIRADORES DO CONTROLE, DA ENTREGA E DAS SENSAÇÕES DO UNIVERSO BDSM. O BLIND CONTROL CONVIDA OS PARTICIPANTES A EXPLORAR O MISTÉRIO E A CONFIANÇA EM UM AMBIENTE RESERVADO, COM REGRAS PREVIAMENTE ESTABELECIDAS E RESPEITO AOS LIMITES INDIVIDUAIS.' },
      'LEATHER CODE': { emoji: '🖤', freq: '3ª Sexta-Feira do Mês', entry: '22h', color: '#4547B8', price: 'R$60 | R$70', time: '18h às 23h', img: 'https://static.wixstatic.com/media/02c8e0_4b6ceef1140349a8b32d6275d2dcbc25~mv2.jpeg', highlight: 'PRESENÇA DE GRUPOS LEATHERS, E O TRADICIONAL BAZAR LEATHER COM VENDA, TROCA E GARIMPO DE PEÇAS.', audience: 'LEATHER LOVERS, ADMIRADORES DE VESTUÁRIO FETICHISTA E INTERESSADOS NA CULTURA LEATHER.', desc: 'UMA NOITE DEDICADA À CULTURA LEATHER E AOS ADMIRADORES DE COURO, LÁTEX, BOTAS, ARREIOS, MÁSCARAS E ACESSÓRIOS. REÚNE DESDE VETERANOS DA CENA ATÉ INICIANTES CURIOSOS. UM ENCONTRO PARA QUEM CURTE ESTILO, PRESENÇA E FETICHE VISUAL EM UM AMBIENTE UNDERGROUND E MASCULINO.' },
      'BIG BEARS': { emoji: '🐻', freq: '4ª Sexta-Feira do Mês', entry: '22h', color: '#D97816', price: 'R$60 | R$70', time: '18h às 23h', img: '/images/@rgbarclub-agenda-truckbeer.webp', highlight: 'ENCONTRO DA COMUNIDADE BEAR, COM AMBIENTE DE CONFRATERNIZAÇÃO E VALORIZAÇÃO DA DIVERSIDADE DE CORPOS MASCULINOS.', audience: 'BEARS, CUBS, CHUBS, HOMENS PELUDOS, BARBUDOS E ADMIRADORES.', desc: 'UMA NOITE DEDICADA AOS HOMENS GRANDES, PELUDOS, BARBUDOS E AOS ADMIRADORES DA COMUNIDADE BEAR. A NOITE REÚNE DIFERENTES PERFIS EM UM AMBIENTE DESCONTRAÍDO, COM CERVEJA PARA QUEM GOSTA DE URSÕES DE VERDADE.' },
      'THE HUNTERS: GANGBANG': { emoji: '😈', freq: '5ª Sexta do Mês (Especial)', entry: '22h', color: '#8C236E', price: 'R$60 | R$70', time: '18h às 23h', img: 'https://static.wixstatic.com/media/02c8e0_b80a4b15c87048089d9ac4a5b031c94d~mv2.jpeg', highlight: 'INTERATIVO CONVIDADO PARA GANGBANG', audience: 'ADMIRADORES DE SEXO GRUPAL, GANGBANG E ENCONTROS COM MÚLTIPLOS PARTICIPANTES.', desc: 'A NOITE É PARA QUEM QUER CAÇAR E REÚNE HOMENS INTERESSADOS EM EXPERIÊNCIAS COMPARTILHADAS, INTERAÇÃO EM GRUPO E NA ATMOSFERA DE MUITA PEGAÇÃO, COM DESTAQUE PARA A PARTICIPAÇÃO DE CONVIDADOS E FREQUENTADORES QUE APRECIAM ESSE UNIVERSO.' },
      'HARD PLAY': { emoji: '⛓️', freq: '1º Sábado do Mês', entry: '01h', color: '#B45BE8', price: 'R$60 | R$70', time: '18h às 02h', img: 'https://static.wixstatic.com/media/02c8e0_68a62aa018cc4b1fa6a65442b4043639~mv2.jpeg', highlight: 'EDIÇÃO PARA QUEM CURTE DOMINAÇÃO, SUBMISSÃO, DISCIPLINA E IMOBILIZAÇÃO.', audience: 'DOMINADORES, SUBMISSOS, LEATHER LOVERS E ADMIRADORES DE PRÁTICAS BDSM.', desc: 'UMA NOITE DEDICADA AOS ADMIRADORES DAS EXPERIÊNCIAS INTENSAS DO UNIVERSO BDSM E DA CULTURA FETICHISTA. A NOITE REÚNE HOMENS INTERESSADOS EM DOMINAÇÃO, ACESSÓRIOS, EQUIPAMENTOS E DIFERENTES FORMAS DE EXPLORAÇÃO CONSENSUAL, EM UM AMBIENTE RESERVADO E SEM JULGAMENTOS.' },
      'PISS PARTY': { emoji: '💦', freq: '2º Sábado do Mês', entry: '01h', color: '#E5C316', price: 'R$60 | R$70', time: '18h às 02h', img: 'https://static.wixstatic.com/media/02c8e0_7d8df224e8ab4d4a896ca6b81b9b6a23~mv2.jpeg', highlight: 'CORREDOR PISS, DRINK KIWIR E AÇÃO GARRAFA RECICLADA.', audience: 'PISS LOVERS, ADMIRADORES DE WATERSPORTS E MIJADORES.', desc: 'UMA DAS NOITES MAIS CONHECIDAS DO CLUBE, VOLTADA PARA ADMIRADORES DE WATERSPORTS, PRATICANTES OU VOYEUR. O AMBIENTE É RESERVADO, CONTROLADO E PENSADO PARA QUEM QUER VIVER ESSE FETICHE COM PISSIMG COM LIBERDADE E SEM JULGAMENTOS.' },
      'FISTING NIGHT': { emoji: '👊', freq: '3º Sábado do Mês', entry: '01h', color: '#CE2501', price: 'R$60 | R$70', time: '18h às 02h', img: 'https://static.wixstatic.com/media/02c8e0_9576a965f6384942802f0b0205e961f5~mv2.jpeg', highlight: 'ENCONTRO DA COMUNIDADE DO FISTING DO RG BAR CLUB, PARA ENTRAR NO GRUPO O CADASTRO SER FEITO NO BALCÃO', audience: 'FISTERS, FIST LOVERS, PRATICANTES EXPERIENTES E CURIOSOS.', desc: 'O ENCONTRO OFICIAL DA COMUNIDADE DE FISTING DO RG. UMA NOITE VOLTADA PARA QUEM JÁ FREQUENTA ESSE UNIVERSO E BUSCA UMA EXPERIÊNCIA IMERSIVA, SEGURA, RESERVADA E SEM JULGAMENTOS, COM FOCO EM CONEXÃO ENTRE PRATICANTES E COMUNIDADE.' },
      'PIG RUSH': { emoji: '🐽', freq: '4º Sábado do Mês', entry: '01h', color: '#A96A17', price: 'R$60 | R$70', time: '18h às 02h', img: 'https://static.wixstatic.com/media/02c8e0_0fec8ce8eb9d45f89d3eaf93178ecdfd~mv2.jpeg', highlight: 'DEDICADA À COMUNIDADE PIG, COM AMBIENTAÇÃO TEMÁTICA E ESPAÇOS DE BANHO E HIGIENE DISPONÍVEIS.', audience: 'PIGS, PIG LOVERS, ADMIRADORES DE PRÁTICAS ALTERNATIVAS E EXPERIÊNCIAS COLETIVAS.', desc: 'VOLTADA PARA QUEM CURTE O UNIVERSO PIG, SUJEIRA CONSENTIDA, INTENSIDADE E LIBERDADE DE EXPRESSÃO FETICHISTA. A NOITE TEM CLIMA UNDERGROUND, ENERGIA BRUTA E ESPAÇO PARA INICIANTES E VETERANOS VIVEREM ESSA PROPOSTA EM UM AMBIENTE RESERVADO E SEM JULGAMENTOS.' },
      'VALE TUDO: NOVATOS': { emoji: '⚔️', freq: '5º Sábado do Mês (Especial)', entry: '01h', color: '#E83E70', price: 'R$60 | R$70', time: '18h às 02h', img: 'https://static.wixstatic.com/media/02c8e0_ecaa628ca6a74aa883f5e23204a9a24b~mv2.jpeg', highlight: 'PROMOÇÃO ESPECIAL DE ENTRADA PARA NOVOS CLIENTES.', audience: 'VISITANTES DE PRIMEIRA VIAGEM, CURIOSOS E FREQUENTADORES HABITUAIS INTERESSADOS EM RECEBER NOVOS INTEGRANTES DA COMUNIDADE.', desc: 'UMA EDIÇÃO PARA QUEM QUER CONHECER O UNIVERSO DO FETICHE, HOJE VALE TUDO, UM CONVITE PARA DESCOBRIR O AMBIENTE NATURISTA, CONHECER OS ESPAÇOS DA CASA, FAZER NOVAS AMIZADES E VIVENCIAR A LIBERDADE EM UMA NOITE DE MUITA PEGAÇÃO ENTRE NOVOS E ANTIGOS FREQUENTADORES.' },
      'HORNY GANG': { emoji: '🍆', freq: 'Todos os Domingos', entry: '21h', color: '#F06A1A', price: 'R$50 | R$60', time: '18h às 22h', img: 'https://static.wixstatic.com/media/02c8e0_a4090525057640618db8853369efec4f~mv2.jpg', highlight: 'BRINCADEIRAS E DESAFIOS COLETIVOS.', audience: 'FETICHISTAS DIVERSOS, CURIOSOS, MADUROS E CASAIS GAYS.', desc: 'O ENCONTRO PARA QUEM BUSCA AQUELA ALIVIADA DE DOMINGO. UMA NOITE PARA ENCONTRAR AMIGOS, CONHECER NOVAS PESSOAS E APROVEITAR O CLIMA DESCONTRAÍDO PARA AQUELA BRINCADEIRA COLETIVA E LIBERDADE DE INTERAÇÃO ENTRE HOMENS DE DIFERENTES PERFIS PARA FAZER VOCÊ SAIR DE PERNA BAMBA E ALIVIADO.' },
      'SCAT RAW': { emoji: '💩', freq: '4º Domingo Bimestral', entry: '21h', color: '#96501D', price: 'R$90 | R$100', time: '18h às 22h', img: 'https://static.wixstatic.com/media/02c8e0_d418f3d22a2247038bfa14a75eb3ab1c~mv2.jpg', highlight: 'EVENTO BIMESTRAL DEDICADA À COMUNIDADE SCAT, COM INFORMAÇÕES ESPECÍFICAS DISPONIBILIZADAS PELO GRUPO RESTRITO DE WHATSAPP.', audience: 'SCAT LOVERS, PRATICANTES EXPERIENTES E INTERESSADOS NESSA TEMÁTICA.', desc: 'EVENTO EXCLUSIVO E RESTRITO, VOLTADO PARA PRATICANTES DE FETICHES EXTREMOS E PARA UM PÚBLICO QUE JÁ CONHECE A PROPOSTA DA NOITE. O AMBIENTE É CONTROLADO, RESERVADO E DIRECIONADO A QUEM BUSCA UMA EXPERIÊNCIA ESPECÍFICA, COM ACESSO MAIS LIMITADO E REGRAS PRÓPRIAS DE PARTICIPAÇÃO.' }
  };

  if (!w.getEventForDate) {
      w.getEventForDate = function(day: number, month: number, year: number) {
          const date = new Date(year, month, day); const wd = date.getDay();
          if (wd === 1 || wd === 2) return null;
          let occ = 0; for(let i = 1; i <= day; i++) if(new Date(year, month, i).getDay() === wd) occ++;
          
          let key = null;
          if (wd === 0) {
              if (occ === 4 && (month % 2 === 1)) key = 'SCAT RAW';
              else key = 'HORNY GANG';
          }
          if (wd === 3) key = 'HOT ROUND'; 
          if (wd === 4) key = (occ === 4) ? 'FEET SNIFFER' : 'STANK GEAR';
          if (wd === 5) {
              if (occ === 1) key = 'FULL FISTERS';
              else if (occ === 2) key = 'BLIND CONTROL';
              else if (occ === 3) key = 'LEATHER CODE';
              else if (occ === 4) key = 'BIG BEARS';
              else if (occ === 5) key = 'THE HUNTERS: GANGBANG';
          }
          if (wd === 6) {
              if (occ === 1) key = 'HARD PLAY';
              else if (occ === 2) key = 'PISS PARTY';
              else if (occ === 3) key = 'FISTING NIGHT';
              else if (occ === 4) key = 'PIG RUSH';
              else if (occ === 5) key = 'VALE TUDO: NOVATOS';
          }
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

              eventInfo.estimatedAudience = matchingRaw?.estimatedAudience || '';
              eventInfo.rawEvent = matchingRaw;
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
      gear: `<svg class="svg-icon rotate" viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>`,
      worker: `<svg class="svg-icon pulse-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.5 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z"/></svg>`,
      battery: `<svg class="svg-icon float" viewBox="0 0 24 24" fill="currentColor"><path d="M16.67 4H7.33C6.04 4 5 5.04 5 6.33v11.34C5 18.96 6.04 20 7.33 20h9.34C17.96 20 19 18.96 19 17.67V6.33C19 5.04 17.96 4 16.67 4zM11 16v-4.5H9L13 8v4.5h2L11 16z"/></svg>`,
      sleep: `<svg class="svg-icon float" viewBox="0 0 24 24" fill="currentColor"><path d="M20.32 17.53A10.02 10.02 0 0 1 5.38 5.48a9.98 9.98 0 0 0 14.94 12.05Z"/></svg>`,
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

      const parseTimeString = (tString: string) => {
          if (!tString) return 0;
          const parts = tString.split(':');
          return parseInt(parts[0], 10) + parseInt(parts[1]||'0', 10)/60;
      };

      const now = new Date();
      let rawDay = now.getDay();
      let rawDecimal = now.getHours() + (now.getMinutes() / 60);

      // Nightlife adjustment: Horas da madrugada antes das 06:00 pertencem ao expediente do dia anterior
      let day = (rawDecimal < 6) ? (rawDay === 0 ? 6 : rawDay - 1) : rawDay;
      let effectiveDecimal = (rawDecimal < 6) ? rawDecimal + 24 : rawDecimal;

      const timeEl = document.getElementById('time-display');
      if(timeEl) timeEl.innerText = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

      const dateEl = document.getElementById('date-display');
      if(dateEl) dateEl.innerText = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

      const main = document.getElementById('main-content-radar');
      const tag = document.getElementById('live-status-tag');
      const dot = document.getElementById('live-dot');

      if (!main) return;

      // Configurações do painel admin
      const preCfg = w.HOME_CONFIG?.radarBeforeOpen || { startTime: '17:00', endTime: '18:00', text: 'ABRIMOS EM 1 HORA!', icon: 'gear' };
      const postCfg = w.HOME_CONFIG?.radarAfterClose || { startTime: '23:00', endTime: '01:00', text: 'ACABAMOS DE FECHAR!', icon: 'sleep' };
      const restCfg = w.HOME_CONFIG?.radarResting || { text: 'ESTAMOS DESCANSANDO', icon: 'battery' };
      const maintenanceTextCfg = w.HOME_CONFIG?.maintenanceText || 'SEGUNDA E TERÇA FECHADOS PARA DESCANSO';

      // Checagem se o dia de hoje está marcado como fechado (Segunda=1 e Terça=2 por padrão)
      const isClosed = w.HOME_CONFIG?.radarClosedDays
          ? !!w.HOME_CONFIG.radarClosedDays[day]
          : (day === 1 || day === 2);

      let showGraph = false;
      let currentState: any = null;

      if (isClosed) {
          showGraph = false;
          currentState = {
              icon: 'gear',
              title: maintenanceTextCfg,
              sub: '',
              color: '#ff4d00'
          };
      } else {
          const preStart = parseTimeString(preCfg.startTime || '17:00');
          const preEnd = parseTimeString(preCfg.endTime || '18:00');
          const postStart = parseTimeString(postCfg.startTime || '23:00');
          let postEnd = parseTimeString(postCfg.endTime || '01:00');
          let postEndSort = postEnd < postStart ? postEnd + 24 : postEnd;

          // Horário operacional (clube aberto com gráfico interativo)
          const operStart = preEnd; // 18:00
          const operEnd = (day === 6) ? 26.0 : postStart; // Sábado até 02:00 (26.0), outros dias até 23:00 (postStart)

          // Horário pós-fechamento
          const closingStart = operEnd;
          const closingEnd = (day === 6) ? 28.0 : postEndSort; // Sábado 02h-04h, outros dias 23h-01h

          if (effectiveDecimal >= preStart && effectiveDecimal < preEnd) {
              // ANTES DE ABRIR (ex: 17h às 18h) -> Sem gráfico
              showGraph = false;
              currentState = {
                  icon: preCfg.icon || 'gear',
                  title: preCfg.text || 'ABRIMOS EM 1 HORA!',
                  sub: 'QUASE TUDO PRONTO PARA RECEBER VOCÊ',
                  color: '#ff4d00'
              };
          } else if (effectiveDecimal >= operStart && effectiveDecimal < operEnd) {
              // EM OPERAÇÃO (ex: 18h às 23h / 02h no sábado) -> Exibe gráfico interativo
              showGraph = true;
              currentState = {
                  icon: 'graph',
                  title: 'CLUBE EM OPERAÇÃO',
                  sub: 'O CLIMA ESTÁ PEGANDO FOGO',
                  color: '#ff4d00'
              };
          } else if (effectiveDecimal >= closingStart && effectiveDecimal < closingEnd) {
              // DEPOIS DE FECHAR (ex: 23h às 01h) -> Sem gráfico
              showGraph = false;
              currentState = {
                  icon: postCfg.icon || 'sleep',
                  title: postCfg.text || 'ACABAMOS DE FECHAR!',
                  sub: 'ATÉ BREVE! ESTAMOS ORGANIZANDO A CASA',
                  color: '#e67e22'
              };
          } else {
              // DEMAIS HORÁRIOS (Fora de operação) -> Sem gráfico, descansando
              showGraph = false;
              currentState = {
                  icon: restCfg.icon || 'battery',
                  title: restCfg.text || 'ESTAMOS DESCANSANDO',
                  sub: 'RECARREGANDO AS ENERGIAS',
                  color: '#ff4d00'
              };
          }
      }

      // TABELA OFICIAL FIXA DE PROPORÇÕES DO RADAR (ENVIADA PELO CLIENTE)
      const RADAR_FIXO_CLIENTE: Record<number, any[]> = {
        // Domingo (0): 17h a 00h (Pico: 30% às 20h)
        0: [
          { time: "17h", val: 17.0, lotacao: 2,  pct: 9,  vibe: "✨ Aquecimento & Preparação" },
          { time: "18h", val: 18.0, lotacao: 8,  pct: 26, vibe: "🔥 Começou a animação" },
          { time: "19h", val: 19.0, lotacao: 20, pct: 64, vibe: "🥵 Tá esquentando" },
          { time: "20h", val: 20.0, lotacao: 30, pct: 95, vibe: "🌋 Tá fervendo" },
          { time: "21h", val: 21.0, lotacao: 20, pct: 64, vibe: "💥 Clima super quente" },
          { time: "22h", val: 22.0, lotacao: 12, pct: 38, vibe: "🌡️ Movimento constante" },
          { time: "23h", val: 23.0, lotacao: 5,  pct: 17, vibe: "✨ Clima agradável" },
          { time: "00h", val: 0.0,  lotacao: 3,  pct: 10, vibe: "👋 Despedidas" }
        ],
        // Segunda (1): Fechado
        1: [],
        // Terça (2): Fechado
        2: [],
        // Quarta (3): 17h a 00h (Pico: 30% às 20h)
        3: [
          { time: "17h", val: 17.0, lotacao: 1,  pct: 8,  vibe: "✨ Aquecimento & Preparação" },
          { time: "18h", val: 18.0, lotacao: 5,  pct: 17, vibe: "🔥 Começou a animação" },
          { time: "19h", val: 19.0, lotacao: 18, pct: 60, vibe: "🥵 Tá esquentando" },
          { time: "20h", val: 20.0, lotacao: 30, pct: 95, vibe: "🌋 Tá fervendo" },
          { time: "21h", val: 21.0, lotacao: 25, pct: 80, vibe: "💥 Pegando fogo" },
          { time: "22h", val: 22.0, lotacao: 13, pct: 42, vibe: "🌡️ Clima segue quente" },
          { time: "23h", val: 23.0, lotacao: 5,  pct: 17, vibe: "✨ Movimento constante" },
          { time: "00h", val: 0.0,  lotacao: 2,  pct: 9,  vibe: "👋 Despedidas" }
        ],
        // Quinta (4): 17h a 00h (Pico: 30% às 21h)
        4: [
          { time: "17h", val: 17.0, lotacao: 1,  pct: 8,  vibe: "✨ Aquecimento & Preparação" },
          { time: "18h", val: 18.0, lotacao: 10, pct: 32, vibe: "🔥 Começou a animação" },
          { time: "19h", val: 19.0, lotacao: 14, pct: 45, vibe: "🌡️ Temperatura aumentou" },
          { time: "20h", val: 20.0, lotacao: 25, pct: 80, vibe: "🥵 Tá quente o negócio" },
          { time: "21h", val: 21.0, lotacao: 30, pct: 95, vibe: "🌋 Tá fervendo" },
          { time: "22h", val: 22.0, lotacao: 14, pct: 45, vibe: "💥 Clima segue quente" },
          { time: "23h", val: 23.0, lotacao: 5,  pct: 17, vibe: "✨ Movimento constante" },
          { time: "00h", val: 0.0,  lotacao: 1,  pct: 8,  vibe: "👋 Despedidas" }
        ],
        // Sexta (5): 17h a 00h (Pico: 28% às 21h)
        5: [
          { time: "17h", val: 17.0, lotacao: 1,  pct: 8,  vibe: "✨ Aquecimento & Preparação" },
          { time: "18h", val: 18.0, lotacao: 5,  pct: 18, vibe: "🔥 Começou a animação" },
          { time: "19h", val: 19.0, lotacao: 10, pct: 34, vibe: "🌡️ Temperatura aumentou" },
          { time: "20h", val: 20.0, lotacao: 19, pct: 65, vibe: "🥵 Tá quente o negócio" },
          { time: "21h", val: 21.0, lotacao: 28, pct: 95, vibe: "🌋 Tá fervendo" },
          { time: "22h", val: 22.0, lotacao: 20, pct: 68, vibe: "💥 Pegando fogo" },
          { time: "23h", val: 23.0, lotacao: 15, pct: 51, vibe: "✨ Clima segue quente" },
          { time: "00h", val: 0.0,  lotacao: 2,  pct: 9,  vibe: "👋 Despedidas" }
        ],
        // Sábado (6): 18h a 02h (Pico: 27% às 22h)
        6: [
          { time: "18h", val: 18.0, lotacao: 3,  pct: 12, vibe: "✨ Início da noite" },
          { time: "19h", val: 19.0, lotacao: 5,  pct: 18, vibe: "🔥 Começou a animação" },
          { time: "20h", val: 20.0, lotacao: 10, pct: 35, vibe: "🌡️ Temperatura aumentou" },
          { time: "21h", val: 21.0, lotacao: 20, pct: 70, vibe: "🥵 Tá quente o negócio" },
          { time: "22h", val: 22.0, lotacao: 27, pct: 95, vibe: "🌋 Tá fervendo" },
          { time: "23h", val: 23.0, lotacao: 18, pct: 64, vibe: "💥 Pegando fogo" },
          { time: "00h", val: 0.0,  lotacao: 10, pct: 35, vibe: "✨ Pista a mil" },
          { time: "01h", val: 1.0,  lotacao: 5,  pct: 18, vibe: "🔥 Madrugada quente" },
          { time: "02h", val: 2.0,  lotacao: 2,  pct: 9,  vibe: "👋 Saideira & Despedidas" }
        ]
      };

      if (!showGraph) {
          // ============================================
          // ESTADO ESTÁTICO (SEM O GRÁFICO DE BARRAS)
          // ============================================
          if (dot) dot.style.display = 'none';

          if (tag) {
              tag.classList.add('static-radar');
              tag.innerText = currentState.title;
              tag.style.setProperty('--status-color', currentState.color || '#ff4d00');
          }

          let iconKey = currentState.icon || 'gear';
          let svgIcon = radarSvgs[iconKey as keyof typeof radarSvgs] || radarSvgs.gear;

          main.innerHTML = `
              <div class="state-content flex flex-col items-center justify-center w-full max-w-lg mx-auto py-6">
                  <div style="transform: scale(1.3); margin-bottom: 25px; filter: drop-shadow(0 0 12px ${currentState.color}60);">
                      ${svgIcon}
                  </div>
                  <div class="font-oswald font-light text-xl md:text-2xl lg:text-3xl text-center uppercase tracking-[0.18em]" style="color: ${currentState.color}; line-height: 1.3; font-weight: 300;">
                      ${currentState.title}
                  </div>
                  ${currentState.sub ? `
                  <div class="font-oswald uppercase text-xs md:text-sm lg:text-base mt-4 text-center tracking-widest text-gray-400 font-light">
                      ${currentState.sub}
                  </div>` : ''}
              </div>
          `;

          w._lastRadarActiveIndex = -1;
          w.currentRadarVibeText = currentState.title;
          return;
      }

      // ============================================
      // ESTADO OPERACIONAL: EXIBE GRÁFICO INTERATIVO
      // ============================================
      if (tag) tag.classList.remove('static-radar');
      if (dot) {
          dot.style.display = 'block';
          dot.style.backgroundColor = '#ff4d00';
      }

      const targetDowStr = day.toString();
      let customRadarParamsRaw = (w.HOME_CONFIG?.radarWeeklySchedule && (w.HOME_CONFIG.radarWeeklySchedule[targetDowStr] || w.HOME_CONFIG.radarWeeklySchedule[day])) ||
          RADAR_FIXO_CLIENTE[day] ||
          RADAR_FIXO_CLIENTE[3];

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

      const endT = (day === 6) ? 26 : 23;

      // Se a estrutura de barras ainda não existir ou a quantidade/chaves de horas mudaram, re-renderiza
      const existingContainer = document.getElementById('radar-inner-container');
      const existingBarsCount = existingContainer ? existingContainer.querySelectorAll('.radar-bar-wrapper').length : 0;
      if (!existingContainer || existingBarsCount !== customRadarParams.length) {
          main.innerHTML = `<div class="radar-chart-area w-full" id="chart-bars-radar"><div class="radar-inner" id="radar-inner-container" style="position: relative; display: flex; align-items: stretch; gap: inherit; height: 100%; width: max-content; margin: 0 auto; min-width: 100%;"><div class="timeline-container" style="bottom: 0px;"><div class="timeline-fill" id="timeline-fill-radar" style="width: 0%;"><span class="timeline-fire">🔥</span></div></div></div></div>`;
          const area = document.getElementById('radar-inner-container');
          if (area) {
              customRadarParams.forEach((p: any, index: number) => {
                  const web = document.createElement('div');
                  web.className = 'radar-bar-wrapper'; web.id = `radar-wrap-${index}`;
                  web.innerHTML = `<div class="radar-bar-group" style="height:${parseFloat(p.pct) || 20}%"><div class="radar-tooltip"><div class="tooltip-text">${p.lotacao !== undefined ? p.lotacao + '% • ' : ''}${p.vibe || 'Sem info'}</div></div><div class="radar-bar" style="min-height: 10px;"></div></div><div class="radar-time-label">${p.time}</div>`;
                  area.appendChild(web);
              });
          }
          w._lastRadarActiveIndex = -1;
      }

      let activeIndex = -1;
      for (let i = 0; i < customRadarParams.length; i++) {
          const currentSort = customRadarParams[i].sortVal;
          const nextSort = (i + 1 < customRadarParams.length) ? customRadarParams[i+1].sortVal : endT;
          if (effectiveDecimal >= currentSort && effectiveDecimal < nextSort) {
              activeIndex = i;
              break;
          }
      }
      if (activeIndex === -1 && effectiveDecimal >= customRadarParams[customRadarParams.length - 1].sortVal) {
          activeIndex = customRadarParams.length - 1;
      }

      document.querySelectorAll('.radar-bar-wrapper').forEach((el, index) => {
          if (index === activeIndex) {
             el.classList.add('current-time');
             if (w._lastRadarActiveIndex !== activeIndex) {
                 w._lastRadarActiveIndex = activeIndex;
                 setTimeout(() => {
                    const areaInner = document.getElementById('chart-bars-radar');
                    if (areaInner && window.innerWidth <= 768) {
                        const offsetLeft = (el as HTMLElement).offsetLeft;
                        areaInner.scrollTo({ left: offsetLeft - (areaInner.clientWidth / 2) + (el.clientWidth / 2), behavior: 'smooth' });
                    }
                 }, 300);
             }
          } else {
             el.classList.remove('current-time');
          }
      });

      const timelineFill = document.getElementById('timeline-fill-radar');
      if (timelineFill) {
          if (activeIndex !== -1) {
              timelineFill.style.display = 'block';
              const bars = document.querySelectorAll('.radar-bar-wrapper');
              if (bars.length > 0 && activeIndex < bars.length) {
                  const currentBar = bars[activeIndex] as HTMLElement;
                  const container = document.getElementById('radar-inner-container');
                  if (container) {
                      const containerWidth = container.clientWidth;
                      let targetPx = 0;
                      
                      const val1 = customRadarParams[activeIndex].sortVal;
                      let val2 = (activeIndex + 1 < customRadarParams.length) ? customRadarParams[activeIndex + 1].sortVal : (val1 + 1);
                      let nextBar = (activeIndex + 1 < customRadarParams.length) ? (bars[activeIndex + 1] as HTMLElement) : null;
                      
                      let duration = Math.max(0.1, val2 - val1);
                      let elapsed = effectiveDecimal - val1;
                      let fraction = Math.max(0, Math.min(1, elapsed / duration));
                      
                      const center1 = currentBar.offsetLeft + currentBar.clientWidth / 2;
                      if (nextBar) {
                          const center2 = nextBar.offsetLeft + nextBar.clientWidth / 2;
                          targetPx = center1 + fraction * (center2 - center1);
                      } else {
                          targetPx = center1 + fraction * (currentBar.clientWidth / 2);
                      }
                      
                      const progress = targetPx / containerWidth;
                      timelineFill.style.width = `${Math.max(0, Math.min(1, progress)) * 100}%`;
                  }
              }
          } else {
              timelineFill.style.width = '0%';
              timelineFill.style.display = 'none';
          }
      }

      // Definir texto dinâmico da tag de status do Radar
      let displayTagText = '';
      if (activeIndex !== -1) {
          displayTagText = customRadarParams[activeIndex].vibe || '🔥 Começou a animação';
      } else {
          displayTagText = 'CLUBE EM OPERAÇÃO';
      }

      if (tag) {
          tag.innerText = displayTagText;
          tag.style.setProperty('--status-color', '#ff4d00');
      }
      w.currentRadarVibeText = displayTagText;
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
      function getContrastTextColor(hexColor: string) {
          if (!hexColor || !hexColor.startsWith('#')) return '#ffffff';
          let hex = hexColor.replace('#', '');
          if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
          const r = parseInt(hex.substring(0, 2), 16) || 0;
          const g = parseInt(hex.substring(2, 4), 16) || 0;
          const b = parseInt(hex.substring(4, 6), 16) || 0;
          const yiq = (r * 299 + g * 587 + b * 114) / 1000;
          return yiq >= 150 ? '#000000' : '#ffffff';
      }

      const contrastColor = getContrastTextColor(ev.color);
      // Tag PRÓXIMO EVENTO: fundo sólido da cor do evento e texto com contraste
      const proximoBadge = diasAvanco > 0 
          ? `<span class="px-2.5 py-0.5 font-oswald text-[11px] font-bold tracking-wider uppercase shadow-md inline-flex items-center rounded-none" style="background-color: ${ev.color}; color: ${contrastColor}; border: 1px solid ${ev.color};">PRÓXIMO EVENTO</span>` 
          : '';

      // txtDia contém apenas Data, Dia da Semana e Tag PRÓXIMO EVENTO (sem a tag da edição ao lado)
      const txtDia = document.getElementById('txtDia'); 
      if(txtDia) {
          txtDia.innerHTML = `<div class="flex items-center flex-wrap gap-x-3 gap-y-1 w-full"><span class="bg-transparent text-[#ff4d00] text-[15px] md:text-[16px] font-bold tracking-wider shrink-0">${String(d).padStart(2,'0')}/${String(m+1).padStart(2,'0')}</span><span class="text-white tracking-widest text-[15px] md:text-[16px] shrink-0 uppercase">${textoDia}</span>${proximoBadge}</div>`;
      }

      // Bloco EDIÇÃO ESPECIAL centralizado sobre a imagem
      const specialEditionWrapper = document.getElementById('bannerSpecialEditionWrapper');
      const specialEditionText = document.getElementById('bannerSpecialEditionText');
      const editionBadge = document.getElementById('bannerEditionBadge');

      const dTags = ev.dateTags || ev.rawEvent?.dateTags || {};
      const foundSpecialText = dTags[dStr] || dTags[`${targetDate.getFullYear()}-${m+1}-${d}`] || (special && special.text ? special.text : null);

      if (foundSpecialText && String(foundSpecialText).trim()) {
          const rawTagUpper = String(foundSpecialText).trim().toUpperCase();
          if (specialEditionWrapper) specialEditionWrapper.style.display = 'flex';
          if (specialEditionText) {
              specialEditionText.innerText = rawTagUpper;
              specialEditionText.style.color = '#ffffff';
          }
          if (editionBadge) {
              editionBadge.style.backgroundColor = 'transparent';
              editionBadge.style.color = ev.color;
              editionBadge.style.borderColor = ev.color;
          }
      } else {
          if (specialEditionWrapper) specialEditionWrapper.style.display = 'none';
      }
      const emojiStr = ev.emoji ? `${ev.emoji} ` : (ev.rawEvent?.emoji ? `${ev.rawEvent.emoji} ` : '');
       const txtTit = document.getElementById('txtTitulo'); if(txtTit) txtTit.innerText = `${emojiStr}${ev.title}`;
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
      
      const pAdv = ev.priceAdvance || ev.rawEvent?.priceAdvance;
      const pDoor = ev.priceDoor || ev.rawEvent?.priceDoor;
      const txtVS = document.getElementById('txtValorSite'); 
      if(txtVS) {
          const valAdv = pAdv ? Number(pAdv) : 50;
          txtVS.innerHTML = `R$ ${valAdv.toFixed(2).replace('.', ',')} <span class="text-[11px] font-bold uppercase tracking-widest text-[#39b54a] ml-1.5 drop-shadow-[0_0_8px_rgba(57,181,74,0.4)]">ANTECIPADO</span>`;
      }
      const txtVB = document.getElementById('txtValorBalcao'); 
      if(txtVB) {
          const valDoor = pDoor ? Number(pDoor) : 60;
          txtVB.innerHTML = `R$ ${valDoor.toFixed(2).replace('.', ',')} <span class="text-[10px] uppercase tracking-widest text-gray-500 ml-1 font-normal">NO BALCÃO</span>`;
      }

      const txtDest = document.getElementById('txtDestaque'); if(txtDest) txtDest.innerText = ev.highlight || '--';
      const txtPub = document.getElementById('txtPublico'); if(txtPub) txtPub.innerText = ev.audience || '--';
      
      const desafioWrap = document.getElementById('desafio-info-wrapper');
      const txtDesafio = document.getElementById('txtDesafio');
      const desafioVal = ev.desafio || ev.rawEvent?.desafio || ev.rawEvent?.challenge;
      if (txtDesafio && desafioWrap) {
          if (desafioVal && desafioVal.trim() && desafioVal !== '--') {
              desafioWrap.style.display = 'block';
              txtDesafio.innerText = desafioVal;
          } else {
              desafioWrap.style.display = 'none';
          }
      }

      const promoInfoWrap = document.getElementById('promo-info-wrapper');
      const txtPromo = document.getElementById('txtPromo');
      const promoVal = ev.promo || ev.rawEvent?.promo;
      if (promoInfoWrap && txtPromo) {
          if (promoVal && promoVal.trim() && promoVal !== '--') {
              promoInfoWrap.style.display = 'block';
              txtPromo.innerText = promoVal;
          } else {
              promoInfoWrap.style.display = 'none';
          }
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

      function getDetailedCountdownText(targetDate: Date, now: Date) {
          const isToday = targetDate.getFullYear() === now.getFullYear() &&
                          targetDate.getMonth() === now.getMonth() &&
                          targetDate.getDate() === now.getDate();
          const targetMidnight = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()).getTime();
          const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
          const diffDays = Math.round((targetMidnight - todayMidnight) / 86400000);
          const diff = targetDate.getTime() - now.getTime();

          if (diff < -18000000) return 'ENCERRADO';
          if (diff < 0) return 'EVENTO EM ANDAMENTO';

          if (isToday) {
              const h = Math.floor(diff / 3600000);
              const m = Math.floor((diff % 3600000) / 60000);
              const s = Math.floor((diff % 60000) / 1000);

              let parts: string[] = [];
              if (h > 0) parts.push(`${h} ${h === 1 ? 'hora' : 'horas'}`);
              if (m > 0) parts.push(`${m} ${m === 1 ? 'minuto' : 'minutos'}`);
              if (s > 0 || (h === 0 && m === 0)) parts.push(`${s} ${s === 1 ? 'segundo' : 'segundos'}`);

              let textTime = '';
              if (parts.length === 3) textTime = `${parts[0]}, ${parts[1]} e ${parts[2]}`;
              else if (parts.length === 2) textTime = `${parts[0]} e ${parts[1]}`;
              else textTime = parts[0] || '0 segundos';

              const verb = (h > 1 || (h === 0 && m > 1) || (h === 0 && m === 0 && s !== 1)) ? 'Faltam' : 'Falta';
              return `${verb} ${textTime}`.toUpperCase();
          } else {
              if (diffDays <= 1) return 'FALTA 1 DIA';
              return `FALTAM ${diffDays} DIAS`;
          }
      }

      // Execução imediata da contagem regressiva e prova social no banner principal
      const targetDateBanner = new Date(w.bannerEventDateISO);
      const nowB = new Date();
      const initialTimeStr = getDetailedCountdownText(targetDateBanner, nowB);

      const cdEl = document.getElementById('countdownBanner');
      if (cdEl) cdEl.innerText = initialTimeStr;
      const cdMobEl = document.getElementById('countdownBannerMobile');
      if (cdMobEl) cdMobEl.innerText = initialTimeStr;

      // Prova social imediata
      const dayOfWeekB = targetDateBanner.getDay();
      const targetTimeBanner = targetDateBanner.getTime();
      const rawAudienceB = ev.estimatedAudience || ev.rawEvent?.estimatedAudience;
      const maxAtB = (rawAudienceB && !isNaN(Number(rawAudienceB)) && Number(rawAudienceB) > 0)
          ? Number(rawAudienceB)
          : (w.HOME_CONFIG?.socialProofConfig?.[dayOfWeekB] ?? (dayOfWeekB === 6 ? 60 : (dayOfWeekB === 3 || dayOfWeekB === 4 ? 20 : 30)));

      const startProofB = targetTimeBanner - (3 * 86400000);
      const endProofB = targetTimeBanner + 18000000;
      const isProofActiveB = nowB.getTime() >= startProofB && nowB.getTime() <= endProofB;

      const pTag = document.getElementById('proofTagBannerWrapper');
      if (pTag) pTag.style.display = isProofActiveB ? 'flex' : 'none';

      if (isProofActiveB) {
          const basePctB = 0.60;
          let atB = maxAtB;
          if (nowB.getTime() < targetTimeBanner) {
              const progressB = Math.min(1, Math.max(0, (nowB.getTime() - startProofB) / (targetTimeBanner - startProofB)));
              atB = Math.floor(maxAtB * (basePctB + ((1 - basePctB) * Math.pow(progressB, 1.2))));
              atB = Math.min(maxAtB, Math.max(Math.floor(maxAtB * basePctB), atB));
          }
          const pText = document.getElementById('proofTextBanner');
          if (pText) {
              pText.innerHTML = `<span id="p-num-banner" style="display:inline-block; transition: transform 0.5s ease, opacity 0.5s ease;">${atB}</span> INTERESSADOS`;
          }
          w.currentBannerAt = atB;
      }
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
                          <div id="proof-tag-car-${event.id}" class="bg-[#0c0c0c]/90 backdrop-blur-sm border border-white/5 px-2.5 py-1.5 flex items-center gap-2 shadow-xl ml-3" style="display: flex">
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
                              const rawHashtags = event.rawEvent?.hashtags || event.hashtags;
                              if (rawHashtags) {
                                  let rawTags = String(rawHashtags).replace(/,/g, ' ');
                                  const tags = rawTags.split(' ').map((h: any) => h.trim()).filter((h: any) => h);
                                  if (tags.length > 0) {
                                      let selectedTags: string[] = [];
                                      let totalChars = 0;
                                      for (const t of tags) {
                                          const cleanT = t.startsWith('#') ? t : '#' + t;
                                          if (selectedTags.length >= 4) break;
                                          if (selectedTags.length >= 2 && (totalChars + cleanT.length) > 28) break;
                                          selectedTags.push(cleanT);
                                          totalChars += cleanT.length;
                                      }

                                      return `<div class="flex flex-nowrap items-center justify-center gap-1 md:gap-1.5 mt-3 mb-2 w-full overflow-hidden whitespace-nowrap px-1">
                                          ${selectedTags.map((t: any) => `<span class="font-oswald text-[9px] md:text-[10px] px-1.5 md:px-2 py-0.5 uppercase tracking-wide border border-transparent transition-opacity shrink-0 whitespace-nowrap inline-block" style="background-color: ${event.color}20; color: ${event.color}b0; border-color: ${event.color}10;">${t}</span>`).join('')}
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
