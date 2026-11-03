import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { runHomeLogic } from '../lib/homeLogic2';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { AnimatedMemberCounter } from '../components/AnimatedMemberCounter';
import { SEO } from '../components/seo/SEO';
import { useTranslation } from '../contexts/LanguageContext';
import { sanitizeImageUrl } from '../utils/imageUtils';
import { DEFAULT_CLIPPING_ITEMS } from '../data/defaultClipping';
import { MaintenanceNoticeBox } from '../components/home/MaintenanceNoticeBox';

export function Home() {
  const [config, setConfig] = useState<any>(null);
  const [internalGuides, setInternalGuides] = useState<any[]>([]);
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorObj, setErrorObj] = useState<string | null>(null);
  const [bannerData, setBannerData] = useState<any>(null);

  const isMaintenanceDay = useMemo(() => {
    // REGRA: O banner especial só é exibido quando ATIVADO EXPLICITAMENTE no Painel Admin para ocasiões especiais.
    // Em dias normais (inclusive segunda e terça-feira), o box do Evento do Dia exibe a programação normal da agenda (evento de quarta-feira).
    const mCfg = config?.maintenanceNotice;
    if (!mCfg?.enabled) {
      return false;
    }

    // Regra: comunicado permanece ativo por 24 horas a partir da ativação
    if (mCfg.activatedAt) {
      const actTime = new Date(mCfg.activatedAt).getTime();
      const durationMs = (Number(mCfg.durationHours) || 24) * 60 * 60 * 1000;
      if (!isNaN(actTime) && Date.now() - actTime > durationMs) {
        return false;
      }
    }

    if (mCfg.mode === 'always') return true;

    const now = new Date();
    let spDay = '';
    let spFull = '';
    let dayOfWeek = now.getDay();
    try {
      const spDateParts = new Intl.DateTimeFormat('pt-BR', { 
        timeZone: 'America/Sao_Paulo', 
        day: '2-digit', 
        month: '2-digit'
      }).formatToParts(now);
      const dayPart = spDateParts.find(p => p.type === 'day')?.value;
      const monthPart = spDateParts.find(p => p.type === 'month')?.value;
      if (dayPart && monthPart) spDay = `${dayPart}/${monthPart}`;
      spFull = now.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });

      const spDowStr = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short' }).format(now);
      const dowMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      if (dowMap[spDowStr] !== undefined) dayOfWeek = dowMap[spDowStr];
    } catch (_) {
      spDay = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}`;
      dayOfWeek = now.getDay();
    }

    const localYMD = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const datesList: string[] = Array.isArray(mCfg.dates) 
      ? mCfg.dates 
      : typeof mCfg.dates === 'string' 
        ? mCfg.dates.split(',').map((s: string) => s.trim()).filter(Boolean) 
        : [];

    if (datesList.some((d: string) => d && (d === spDay || d === spFull || d === localYMD))) {
      return true;
    }

    if (mCfg.mode === 'days_of_week' && Array.isArray(mCfg.daysOfWeek) && mCfg.daysOfWeek.includes(dayOfWeek)) {
      return true;
    }

    return false;
  }, [config]);

  const maintenanceProps = useMemo(() => {
    const mCfg = config?.maintenanceNotice || {};
    const now = new Date();
    let spDay = '';
    try {
      const spDateParts = new Intl.DateTimeFormat('pt-BR', { 
        timeZone: 'America/Sao_Paulo', 
        day: '2-digit', 
        month: '2-digit'
      }).formatToParts(now);
      const dayPart = spDateParts.find(p => p.type === 'day')?.value;
      const monthPart = spDateParts.find(p => p.type === 'month')?.value;
      if (dayPart && monthPart) spDay = `${dayPart}/${monthPart}`;
    } catch (_) {
      spDay = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}`;
    }

    return {
      theme: mCfg.theme || 'amber',
      badgeDate: `COMUNICADO • ${spDay}`,
      badgeStatus: mCfg.badgeStatus !== undefined ? mCfg.badgeStatus : 'AVISO ESPECIAL',
      title: mCfg.title || 'COMUNICADO',
      subtitle: mCfg.subtitle || '',
      highlightWord: mCfg.highlightWord !== undefined ? mCfg.highlightWord : '',
      showStarOutline: mCfg.showStarOutline ?? false,
      message: mCfg.message || '',
      bgImage: mCfg.bgImage || '',
      returnBadge: mCfg.returnBadge || 'RETORNO EM BREVE',
      agendaButtonText: mCfg.agendaButtonText || 'VER AGENDA DA SEMANA →',
      whatsappButtonText: mCfg.whatsappButtonText || 'DÚVIDAS NO WHATSAPP',
      whatsappNumber: mCfg.whatsappNumber || '+5511926596659',
      agendaUrl: '/agenda',
      footerLine1: mCfg.footerLine1 || 'PROGRAMAÇÃO NORMAL RETORNA QUARTA-FEIRA',
      footerLine2: mCfg.footerLine2 || 'AGUARDAMOS VOCÊ A TODO VAPOR!'
    };
  }, [config]);

  const { translateList, t } = useTranslation();

  useEffect(() => {
    async function loadDynamic() {
      const w = window as any;

      const defineGetEventFunction = (cfg: any) => {
          w.getEventForDate = function(day: number, month: number, year: number) {
             const pad = (n: number) => n.toString().padStart(2,'0');
             const filterDate = `${year}-${pad(month+1)}-${pad(day)}`;
             
             const dateObj = new Date(year, month, day, 12, 0, 0);
             const dayOfWeek = dateObj.getDay().toString();
             const weekOfMonth = Math.ceil(dateObj.getDate() / 7).toString();
             
             let possibleEvents = w.RAW_EVENTS || [];
             if (cfg?.mainEventCategory && cfg.mainEventCategory !== 'todos') {
                  possibleEvents = possibleEvents.filter((e:any) => e.category?.toLowerCase() === cfg.mainEventCategory.toLowerCase() || e.frequencyType);
             }
             
             let selected = possibleEvents.find((e:any) => e.frequencyType === 'especial' && e.specificDate === filterDate);
             
             // PRIORITY 2: Events that EXPLICITLY selected this date
             if (!selected) {
                 selected = possibleEvents.find((e:any) => {
                     if (Array.isArray(e.selectedDates) && e.selectedDates.length > 0) {
                         return e.selectedDates.includes(filterDate);
                     }
                     return false;
                 });
             }

             // PRIORITY 3: General recurring events
             if (!selected) {
                 selected = possibleEvents.find((e:any) => {
                     if (e.frequencyType !== 'mensal') return false;
                     if (Array.isArray(e.selectedDates) && e.selectedDates.length > 0) return false;
                     if (e.dayOfWeek !== dayOfWeek) return false;
                     return Array.isArray(e.weekOfMonth) ? e.weekOfMonth.includes(weekOfMonth) : e.weekOfMonth === weekOfMonth;
                 });
             }
             if (!selected) {
                 selected = possibleEvents.find((e:any) => {
                     if (e.frequencyType !== 'semanal') return false;
                     if (Array.isArray(e.selectedDates) && e.selectedDates.length > 0) return false;
                     return e.dayOfWeek === dayOfWeek;
                 });
             }

             if (!selected) return null;
             
             return {
                 id: selected.id,
                 title: selected.title,
                 y: year, m: month, d: day,
                 freq: selected.category || 'EVENTO',
                 entry: selected.startTime || selected.time || '18h',
                 color: selected.color || '#ff4d00',
                 price: `R$${selected.priceAdvance || 50} | R$${selected.priceDoor || 60}`,
                 time: `${selected.startTime || '18:00'} às ${selected.endTime || '23:00'}`,
                 startTime: selected.startTime || '18:00',
                 endTime: selected.endTime || '23:00',
                  emoji: selected.emoji || '🔥',
                  infoFrequencia: selected.infoFrequencia || '',
                  priceAdvance: selected.priceAdvance || '50',
                  priceDoor: selected.priceDoor || '60',
                  estimatedAudience: selected.estimatedAudience || '',
                  hashtags: selected.hashtags || '',
                 img: (() => {
                      const yearStr = year.toString();
                      const monthStr = String(month + 1).padStart(2, '0');
                      const dayStr = String(day).padStart(2, '0');
                      const dateStrPadded = `${yearStr}-${monthStr}-${dayStr}`;
                      const dateStrNoPad = `${yearStr}-${month + 1}-${day}`;
                      const mdPadded = `${monthStr}-${dayStr}`;
                      const mdNoPad = `${month + 1}-${day}`;

                       // 1. Imagem específica por data configurada no evento (dateImages)
                       if (selected.dateImages && typeof selected.dateImages === 'object') {
                           const specificImg = selected.dateImages[dateStrPadded] || 
                                               selected.dateImages[dateStrNoPad] || 
                                               selected.dateImages[mdPadded] || 
                                               selected.dateImages[mdNoPad];
                           if (specificImg && typeof specificImg === 'string' && specificImg.trim()) {
                               return sanitizeImageUrl(specificImg.trim());
                           }
                       }

                       // 2. IMAGEM CADASTRADA NO EVENTO NO PAINEL DE CONTROLE (imageUrl, image, img, socialShareImage)
                       const configuredImg = selected.imageUrl || selected.image || selected.img || selected.socialShareImage;
                       if (configuredImg && typeof configuredImg === 'string' && configuredImg.trim()) {
                           return sanitizeImageUrl(configuredImg.trim());
                       }

                       // 3. Fallback: Tag temática apenas se não houver imagem cadastrada
                       let tag = '';
                       if (selected.dateTags && typeof selected.dateTags === 'object') {
                           tag = selected.dateTags[dateStrPadded] || 
                                 selected.dateTags[dateStrNoPad] || 
                                 selected.dateTags[mdPadded] || 
                                 selected.dateTags[mdNoPad] || '';
                       }
                       if (!tag && selected.editionTag) tag = String(selected.editionTag);
                       if (!tag && Array.isArray(selected.tags) && selected.tags.length > 0) tag = selected.tags.join(' ');
                       if (!tag && typeof selected.tags === 'string') tag = selected.tags;
                       if (!tag && w.EDITION_TAGS) {
                           tag = w.EDITION_TAGS[mdNoPad] || w.EDITION_TAGS[mdPadded] || '';
                       }

                       if (tag) {
                           const tagLower = tag.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                           if (tagLower.includes('malhado') || tagLower.includes('hardplay') || tagLower.includes('musculo') || tagLower.includes('fit')) {
                               return '/images/@rgbarclub-agenda-hardplay.webp';
                           }
                           if (tagLower.includes('executivo') || tagLower.includes('hunter')) {
                               return '/images/@rgbarclub-agenda-thehunters.webp';
                           }
                           if (tagLower.includes('gang')) {
                               return '/images/@rgbarclub-agenda-gangbang.webp';
                           }
                           if (tagLower.includes('blind')) {
                               return '/images/@rgbarclub-agenda-blindcontrol.webp';
                           }
                           if (tagLower.includes('feet') || tagLower.includes('pes') || tagLower.includes('foot') || tagLower.includes('piss')) {
                               if ((selected.title || '').toLowerCase().includes('piss')) {
                                   return '/images/@rgbarclub-agenda-pissparty.webp';
                               }
                           }
                           if (tagLower.includes('leather')) {
                               return '/images/@rgbarclub-agenda-allleather.webp';
                           }
                           if (tagLower.includes('urso') || tagLower.includes('bear') || tagLower.includes('truck')) {
                               return '/images/@rgbarclub-agenda-truckbeer.webp';
                           }
                       }

                       return '/images/@rgbarclub-geral-logo.webp';
                  })(),
                 highlight: selected.highlight,
                 audience: selected.audience || selected.publico,
                 desafio: selected.desafio || selected.challenge,
                 desc: selected.description || selected.desc,
                 promo: selected.promo,
                 dateTags: selected.dateTags,
                 tags: selected.tags,
                 rawEvent: selected
             };
          };
      };

      try {
          // fetch config
          const cSnap = await getDoc(doc(db, 'settings', 'home_config'));
          let cfg = cSnap.exists() ? (cSnap.data() as any) : null;

          // Radar com dados fixos oficiais conforme proporção da tabela do cliente (recálculo dinâmico desativado)

          setConfig(cfg);

          // fetch events
          const snap = await getDocs(collection(db, 'events'));
          const dbEvents = snap.docs.map(d => ({ id: d.id, ...d.data() }));

          // fetch guides for internal blog feed
          const gSnap = await getDocs(collection(db, 'guides'));
          const dbGuides = gSnap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a: any, b: any) => {
              const timeA = new Date(a.dataPublicacaoOriginal || a.createdAt).getTime();
              const timeB = new Date(b.dataPublicacaoOriginal || b.createdAt).getTime();
              return timeB - timeA;
          });

          const translatedEvents = translateList(dbEvents, ['title', 'description', 'highlight', 'desafio', 'promo', 'infoFrequencia', 'dressCode']);
          const translatedGuides = translateList(dbGuides, ['title', 'excerpt', 'category']);

          w.RAW_EVENTS = translatedEvents;
          w.HOME_CONFIG = cfg;
          w.RAW_GUIDES = translatedGuides;

          setInternalGuides(translatedGuides);
          setEventsList(translatedEvents);

          defineGetEventFunction(cfg);
          runHomeLogic();

          const today = new Date();
          let targetDate = new Date(today);
          let ev = null;
          let diasAvanco = 0;
          while (diasAvanco < 7) {
              ev = w.getEventForDate?.(targetDate.getDate(), targetDate.getMonth(), targetDate.getFullYear());
              if (ev) break;
              targetDate.setDate(targetDate.getDate() + 1);
              diasAvanco++;
          }
          if (ev) {
              setBannerData(ev);
          }

          w.setHomeBannerData = (data: any) => {
              if (data) setBannerData(data);
          };

          if (w.appLogicStart) {
              w.appLogicStart();
          }          // Force trigger UI updates from config
          if (cfg && cfg.radarText) {
              const rTag = document.getElementById('live-status-tag');
              if (rTag && rTag.innerText === 'ESTAMOS NOS PREPARANDO') {
                  w.radarCustomPrepare = cfg.radarText;
                  w.radarCustomMaint = cfg.maintenanceText;
              }
          }
      } catch (e: any) {
          console.error("Eventos não carregados do Firestore:", e);
          setErrorObj((e && e.message) ? e.message : "Eventos não carregados do Firestore");
      } finally {
          setLoading(false);
      }
    }
    loadDynamic();
  }, []);

  const scrollCarousel = (id: string, dir: number) => {
      const w = window as any;
      if(w.scrollCarousel) w.scrollCarousel(id, dir);
  }

  const renderIcon = (item: any, className: string) => {
      let ic = getAutoIcon(item);
      if (ic && (ic.startsWith('http') || ic.startsWith('data:'))) {
          return <img src={ic} alt={item.title} className={`${className.replace(/text-\S+/g, '')} w-[42px] h-[42px] md:w-[50px] md:h-[50px] object-contain`} />;
      }
      if (ic === 'pig' || ic === 'piggy-bank') {
          return <i className={`ph ph-piggy-bank ${className}`}></i>;
      }
      if (ic === 'fist' || ic === 'hand-fist') {
          return <i className={`ph ph-hand-fist ${className}`}></i>;
      }
      if (ic === 'poop' || ic === 'toilet') {
          return <i className={`ph ph-toilet ${className}`}></i>;
      }
      if (ic === 'chat' || ic === 'chat-circle-dots' || ic === 'chats') {
          return <i className={`ph ph-chat-circle-dots ${className}`}></i>;
      }
      if (ic === 'calendar' || ic === 'calendar-blank') {
          return <i className={`ph ph-calendar-blank ${className}`}></i>;
      }
      if (ic === 'whatsapp' || ic === 'whatsapp-logo') {
          return <i className={`ph ph-whatsapp-logo ${className}`}></i>;
      }
      if (ic === 'facebook' || ic === 'facebook-logo') {
          return <i className={`ph ph-facebook-logo ${className}`}></i>;
      }
      return <i className={`ph ph-${ic} ${className}`}></i>;
  };

  // Se loading ainda for true, renderiza a casca
  const rawGridLinks = config?.linksGrid || [
     {id: 'voucher', title: 'Voucher Consuma', link: '/voucher', icon: 'ticket', badge: 'Cliente Novo'},
     {id: 'promocoes', title: 'Promoções', link: '/promocoes', icon: 'star'},
     {id: 'agenda', title: 'Agenda', link: '/agenda', icon: 'calendar'},
     {id: 'combos', title: 'Combos', link: '/combos', icon: 'beer-bottle'},
     {id: 'acessorios', title: 'Acessórios', link: '/toys', icon: 'fire'},
     {id: 'guias', title: 'Guias', link: '/guias', icon: 'book'},
     {id: 'regras', title: 'Regras', link: '/regras', icon: 'shield'},
     {id: 'locacao', title: 'Locação', link: '/locacao', icon: 'booking'},
     {id: 'loja', title: 'Loja', link: '/loja', icon: 'shopping-cart', badge: 'Novidade'},
     {id: 'cardapio', title: 'Cardápio', link: '/cardapio', icon: 'book-open'}
  ];

  // Garante a substituição e normalização solicitada:
  // 1. "Primeira Vez" -> "Voucher Consuma" (link: /voucher, badge: "Cliente Novo")
  // 2. "Membros" no grid -> "Promoções" (link: /promocoes)
  // 3. "Loja" -> badge "Novidade"
  const gridLinks = rawGridLinks.map((item: any) => {
     const t = (item.title || '').trim().toLowerCase();
     if (t === 'primeira vez' || t.includes('primeira')) {
       return {
         ...item,
         title: 'Voucher Consuma',
         link: '/voucher',
         icon: item.icon || 'ticket',
         badge: 'Cliente Novo'
       };
     }
     if (t === 'membros') {
       return {
         ...item,
         title: 'Promoções',
         link: '/promocoes',
         icon: item.icon || 'star'
       };
     }
     if (t === 'loja') {
       return {
         ...item,
         title: 'Loja',
         link: '/loja',
         icon: item.icon || 'shopping-cart',
         badge: 'Novidade'
       };
     }
     return item;
  });

  function getAutoIcon(item: any) {
      if (item.icon) {
          if (item.icon.startsWith('http') || item.icon.startsWith('data:')) {
              return item.icon;
          }
          const map: Record<string, string> = {
              'info': 'info',
              'book': 'book',
              'book-open': 'book-open',
              'calendar': 'calendar-blank',
              'drink': 'martini',
              'shop': 'bag',
              'bag': 'bag',
              'shopping-cart': 'shopping-cart',
              'ticket': 'ticket',
              'shield': 'shield',
              'image': 'image',
              'key': 'key',
              'beer-bottle': 'beer-bottle',
              'fire': 'fire',
              'mask': 'mask-happy',
              'booking': 'calendar-plus',
              'star': 'star',
              'users': 'users',
              'chat': 'chat-circle-dots',
              'pin': 'map-pin',
              'whatsapp': 'whatsapp-logo',
              'pig': 'piggy-bank',
              'fist': 'hand-fist',
              'poop': 'toilet',
              'facebook': 'facebook-logo'
          };
          if (map[item.icon]) return map[item.icon];
          return item.icon;
      }
      
      const t = (item.title || '').toLowerCase();
      if(t.includes('voucher') || t.includes('primeira')) return 'ticket';
      if(t.includes('promo')) return 'star';
      if(t.includes('guias')) return 'compass';
      if(t.includes('agenda')) return 'calendar-blank';
      if(t.includes('card')) return 'martini';
      if(t.includes('combo')) return 'beer-bottle';
      if(t.includes('loja')) return 'bag';
      if(t.includes('galeria')) return 'image';
      if(t.includes('regras')) return 'shield-check';
      if(t.includes('membros')) return 'users';
      if(t.includes('loca')) return 'key';
      if(t.includes('sobre')) return 'info';
      if(t.includes('acess') || t.includes('toy')) return 'fire';
      return 'arrow-right';
  }

  const dayStrToInt = (str: string) => {
    const d = str.toUpperCase();
    if(d.includes('DOMINGO')) return 0;
    if(d.includes('SEGUNDA')) return 1;
    if(d.includes('TERÇA') || d.includes('TERCA')) return 2;
    if(d.includes('QUARTA')) return 3;
    if(d.includes('QUINTA')) return 4;
    if(d.includes('SEXTA')) return 5;
    if(d.includes('SÁBADO') || d.includes('SABADO')) return 6;
    return -1;
  };

  const getUpcomingEventPromoForDay = (dayStr: string) => {
     const wNum = dayStrToInt(dayStr);
     if (wNum === -1) return '';
     const now = new Date();
     const todayStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
     const upcoming = eventsList.filter((e:any) => e.date && e.date >= todayStr).sort((a:any, b:any) => a.date.localeCompare(b.date));
     const nextEvent = upcoming.find((e: any) => {
        const d = new Date(e.date + 'T12:00:00'); // parse safely at noon
        return d.getDay() === wNum;
     });
     return nextEvent?.promo || '';
  };

  const opDaysEnriched = (config?.operationDays || [
      { day: 'QUARTA', openText: '18H - 23H', priceAdv: 'R$ 50,00', priceDoor: 'R$ 60,00', promo: '' },
      { day: 'QUINTA', openText: '18H - 23H', priceAdv: 'R$ 50,00', priceDoor: 'R$ 60,00', promo: '' },
      { day: 'SEXTA', openText: '18H - 23H', priceAdv: 'R$ 60,00', priceDoor: 'R$ 70,00', promo: '' },
      { day: 'SÁBADO', openText: '18H - 02H', priceAdv: 'R$ 60,00', priceDoor: 'R$ 70,00', promo: '' },
      { day: 'DOMINGO', openText: '18H - 23H', priceAdv: 'R$ 50,00', priceDoor: 'R$ 60,00', promo: '' }
  ]).map((op: any) => {
      const dbPromo = getUpcomingEventPromoForDay(op.day);
      return { ...op, dayInt: dayStrToInt(op.day), resolvedPromo: dbPromo && dbPromo.trim() !== '' ? dbPromo : op.promo };
  });

  useEffect(() => {
    if (!loading && opDaysEnriched.length > 0) {
      setTimeout(() => {
        const gradeScroll = document.getElementById('gradeScroll');
        if (gradeScroll && window.innerWidth < 1024) {
          const currentDay = new Date().getDay();
          const targetCard = gradeScroll.querySelector(`[data-dia="${currentDay}"]`) as HTMLElement;
          if (targetCard) {
            const scrollLeft = targetCard.offsetLeft - gradeScroll.offsetLeft - (gradeScroll.clientWidth / 2) + (targetCard.clientWidth / 2);
            gradeScroll.scrollTo({ left: scrollLeft, behavior: 'smooth' });
          }
        }
      }, 500);
    }
  }, [loading, opDaysEnriched]);

  const TARGET_HERO_VIDEO = 'https://video.wixstatic.com/video/02c8e0_e033922eeb3a4982a6e0c02b02f3adcb/1080p/mp4/file.mp4';
  const defaultBannerVideo = TARGET_HERO_VIDEO;
  const fallbackCommunities = [
      { title: '[RG] AGENDA (Comunidade)', link: 'https://chat.whatsapp.com/JJJ69o2yeVmDHljtbNDQD5', icon: 'calendar', desc: 'Canal de divulgação semanal dos eventos e recados do RG Bar Club, aberto a todos, só os administradores podem postar!' },
      { title: '[RG] CLUBE SP', link: 'https://chat.whatsapp.com/LYo4R3jOCdFAKgmAjTuaha', icon: 'chat', desc: '' },
      { title: '[RG] MEMBROS', link: 'https://chat.whatsapp.com/Kl21PU5wDqI8FNmAJw350n', icon: 'chat', desc: 'Apenas frequentadores e membros de São Paulo. Grupo destinado a conversas quentes entre homens e que curtem todos os tipos de fetiche e que frequentam o RG. Qualquer compartilhamento inadequado ou ofensa resulta em remoção e bloqueio imediato.' },
      { title: '[RG] PIG & PISS', link: 'https://chat.whatsapp.com/Hc5bOpMLbjJ16pNXp1qlT1', icon: 'pig', desc: 'Apenas frequentadores e membros que residem em São Paulo. Grupo destinado para quem curte pig, piss, spit e fluidos corporais. Qualquer compartilhamento inadequado ou ofensa resulta em remoção e bloqueio imediato.' },
      { title: '[RG] FIST CLUB', link: 'https://chat.whatsapp.com/L4L0YjackAr1kC3PX4xJmJ', icon: 'fist', desc: 'Apenas frequentadores e membros das noites de Fisting do clube. Grupo destinado para quem é praticante e frequentador de fist. Saiu por qualquer motivo, só entra fazendo cadastro presencialmente no evento de fisting' },
      { title: '[RG] SCAT CLUB', link: 'https://chat.whatsapp.com/IWvYLyrrG7nAxCGauh0Rr6', icon: 'poop', desc: 'Apenas frequentadores e membros do evento Scat Raw do clube. Grupo destinado para quem é praticante de scat e praticas extremas. Saiu por qualquer motivo, só entra com o próximo voucher de compra do evento.' },
      { title: '[RG] BRASIL', link: 'https://www.rgbarclub.com/guias/gruposwhatsapprgbarclub', icon: 'whatsapp', desc: 'Lista de links de grupos de whatsapp do Brasil todo' }
  ];
  let communities = fallbackCommunities;

  if (config?.communities && config.communities.length > 0) {
      if (config.communities.length === 3 && config.communities[0].title?.includes('AGENDA')) {
          communities = fallbackCommunities;
      } else {
          // Strictly deduplicate by URL to ensure no repeated identical links
          const seen = new Set();
          communities = config.communities.filter((c: any) => {
              const url = c.link?.trim() || '';
              if (url && url !== '#' && url !== '/') {
                  if (seen.has(url)) return false;
                  seen.add(url);
              }
              return true;
          }).slice(0, 7).map((c: any) => {
              // Automatically patch the icons if they were saved with the previous default "whatsapp"
              // but haven't been updated in the admin panel yet.
              const fallback = fallbackCommunities.find(fc => fc.link === c.link);
              if (fallback && c.icon === 'whatsapp' && fallback.icon !== 'whatsapp') {
                  return { ...c, icon: fallback.icon };
              }
              return c;
          });
      }
  }

  let isVideo = true;
  let bannerUrl = TARGET_HERO_VIDEO;
  
  if (config?.bannerUrl && typeof config.bannerUrl === 'string' && config.bannerUrl.trim()) {
      const url = config.bannerUrl.trim();
      if (!url.includes('e0732cc281a84af88a08c690e311f1ea') && !url.includes('/images/@rgbarclub') && !url.includes('rgbarclub-inicio-video.mp4') && !url.includes('c90f85f3ee824087b9ceecf8f898c700')) {
          bannerUrl = url;
          isVideo = url.endsWith('.mp4') || url.includes('.mp4') || url.includes('video') || (config?.bannerVideo === true);
      }
  }

  const homeJsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": "RG Bar Club",
    "image": "https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png",
    "@id": "https://www.rgbarclub.com",
    "url": "https://www.rgbarclub.com",
    "telephone": "+5511980295452",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "Av. São João",
      "addressLocality": "São Paulo",
      "addressRegion": "SP",
      "addressCountry": "BR"
    }
  };

  return (
    <div className="w-full flex flex-col items-center overflow-x-hidden bg-black text-white relative">
        <SEO 
          title={config?.seoTitle || "Início"} 
          description={config?.seoDescription || "RG Bar Club - O Clube dos seus fetiches. Agenda, ingressos, locais, loja e comunidades."} 
          keywords={config?.seoKeywords}
          image={config?.seoImage}
          ogTitle={config?.ogTitle}
          noindex={config?.seoNoindex || false}
         ogDescription={config?.ogDescription}
          jsonLd={homeJsonLd} 
        />
        
        {errorObj && (
           <div className="w-full bg-red-500/10 border-b border-red-500 text-red-500 font-oswald text-center px-4 py-8 relative z-50">
              <span className="text-xl uppercase tracking-widest block font-bold mb-2">Atenção</span>
              {errorObj}
           </div>
        )}

        {/* VIDEO/PHOTO BACKGROUND IF SET IN ADMIN OR DEFAULT */}
        {isVideo ? (
            <div className="absolute top-0 left-0 w-full h-[100vh] min-h-[800px] z-[1]">
                <video src={bannerUrl} autoPlay loop muted playsInline className="w-full h-full object-cover opacity-50"></video>
                <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/40 via-black/80 to-black"></div>
            </div>
        ) : (
            <div className="absolute top-0 left-0 w-full h-[100vh] min-h-[800px] z-[1]" style={{ backgroundImage: `url(${bannerUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
                <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/40 via-black/80 to-black"></div>
            </div>
        )}

        {/* RADAR DE LOTAÇÃO - 100% oculto quando houver comunicado no evento do dia ou em loading */}
        {!isMaintenanceDay && !loading && (
        <div 
            id="radar-section" 
            className="w-full pt-32 pb-16 flex flex-col items-center bg-transparent relative z-10 text-center px-4"
            style={isMaintenanceDay || loading ? { display: 'none' } : {}}
        >
            <div className="flex flex-col md:flex-row items-center justify-center text-rg-orange" style={{fontFamily: 'var(--font-alfa)'}}>
                <div className="flex items-center">
                    <span id="time-display" className="font-alfa text-5xl md:text-[5.5rem] tracking-tight leading-none drop-shadow-[0_0_15px_rgba(255,77,0,0.5)]" style={{ fontFamily: 'var(--font-alfa, "Alfa Slab One", cursive)' }}>00:00</span> 
                    <span className="text-2xl md:text-5xl mx-3 md:mx-5 text-rg-orange/80 mt-1">•</span> 
                </div>
                <div id="live-status-tag" className="border border-rg-orange px-6 py-2 md:px-8 md:py-2.5 text-xs md:text-lg lg:text-xl rounded-full font-oswald uppercase text-white transition-colors duration-300 bg-transparent flex items-center justify-center mt-4 md:mt-0" style={{marginTop: '0.2rem', letterSpacing: '2px'}}>
                   {config?.radarText || 'ESTAMOS NOS PREPARANDO'}
                </div>
            </div>
            
            <div id="date-display" className="text-rg-orange font-barlow text-[13px] md:text-[15px] uppercase tracking-[0.25em] mt-4 md:mt-5 font-bold drop-shadow-[0_0_10px_rgba(255,77,0,0.3)]">
                Carregando data...
            </div>
            
            <div id="main-content-radar" className="w-full max-w-2xl mx-auto flex flex-col items-center mt-10 md:mt-16" style={{ minHeight: '260px' }}>
                {/* INJETADO VIA JS */}
            </div>
        </div>
        )}

        {/* EVENTO DO DIA BANNER */}
        <div className={`w-full flex justify-center px-4 md:px-8 relative z-20 ${isMaintenanceDay ? 'pt-32 pb-16' : 'py-10'}`} style={{ background: 'transparent' }}>
            <div 
                className={`w-full max-w-[1400px] rounded-none overflow-hidden relative ${
                    isMaintenanceDay 
                        ? (maintenanceProps.theme === 'red'
                            ? 'bg-gradient-to-b from-[#180505] via-[#0d0404] to-[#080808] border-2 border-red-600/80 shadow-[0_0_50px_rgba(239,68,68,0.3)] flex flex-col items-center text-center p-8 sm:p-12 md:p-16 min-h-[420px] md:min-h-[460px] justify-center'
                            : 'bg-gradient-to-b from-[#140e06] via-[#0d0904] to-[#080808] border-2 border-amber-500/80 shadow-[0_0_50px_rgba(245,158,11,0.25)] flex flex-col items-center text-center p-8 sm:p-12 md:p-16 min-h-[420px] md:min-h-[460px] justify-center')
                        : 'flex flex-col md:flex-row bg-[#080808] border border-transparent group evento-pulse-anim'
                }`} 
                id="eventoPrincipal"
            >
                {isMaintenanceDay ? (
                    <MaintenanceNoticeBox {...maintenanceProps} />
                ) : (
                    <>
                      {/* Imagem */}
                <div 
                   className="absolute inset-0 md:inset-y-0 md:left-0 md:w-[45%] overflow-hidden bg-black image-reveal-container cursor-crosshair z-0"
                   onMouseMove={(e) => {
                       const rect = e.currentTarget.getBoundingClientRect();
                       const x = ((e.clientX - rect.left) / rect.width) * 100;
                       const y = ((e.clientY - rect.top) / rect.height) * 100;
                       e.currentTarget.style.setProperty('--mouse-tx', `${x}%`);
                       e.currentTarget.style.setProperty('--mouse-ty', `${y}%`);
                   }}
                >
                    <img 
                      id="imgEvento" 
                      src={bannerData?.img || bannerData?.rawEvent?.imageUrl || "https://static.wixstatic.com/media/02c8e0_a4090525057640618db8853369efec4f~mv2.jpg"} 
                      onError={(e) => { 
                        const fallback = bannerData?.rawEvent?.imageUrl || "https://static.wixstatic.com/media/02c8e0_a4090525057640618db8853369efec4f~mv2.jpg";
                        if (e.currentTarget.src !== fallback) {
                          e.currentTarget.src = fallback;
                        }
                      }} 
                      alt={bannerData?.title || "Evento Destaque Base"} 
                      className="w-full h-full object-cover brightness-[0.92] contrast-[1.05] saturate-[0.65] transition-all duration-[700ms] ease-out group-hover:scale-105" 
                    />
                    
                    {/* Efeito idêntico aos cards de eventos fetichistas: color overlay na cor do evento + gradiente suave na cor do evento para acentuar e disfarçar sem escurecer excessivamente */}
                    <div className="absolute inset-0 pointer-events-none mix-blend-color opacity-55 transition-colors duration-500" style={{ backgroundColor: 'var(--evento-cor-atual, #ff4d00)' }}></div>
                    <div className="absolute inset-0 pointer-events-none transition-colors duration-500" style={{ background: 'linear-gradient(to bottom, color-mix(in srgb, var(--evento-cor-atual, #ff4d00) 20%, transparent) 0%, rgba(8,8,8,0.65) 100%)' }}></div>

                    {/* Revelação ao passar o mouse com lanterna na cor do evento */}
                    <div className="absolute inset-0 pointer-events-none transition-transform duration-[800ms] ease-out group-hover:scale-105 flashlight-mask hidden md:block">
                         <img 
                           id="imgEventoReveal" 
                           src={bannerData?.img || bannerData?.rawEvent?.imageUrl || "https://static.wixstatic.com/media/02c8e0_a4090525057640618db8853369efec4f~mv2.jpg"} 
                           onError={(e) => { 
                             const fallback = bannerData?.rawEvent?.imageUrl || "https://static.wixstatic.com/media/02c8e0_a4090525057640618db8853369efec4f~mv2.jpg";
                             if (e.currentTarget.src !== fallback) {
                               e.currentTarget.src = fallback;
                             }
                           }} 
                           alt={bannerData?.title || "Evento Destaque Reveal"} 
                           className="w-full h-full object-cover saturate-[1.25] brightness-105 contrast-105" 
                         />
                         <div className="absolute inset-0 opacity-20 mix-blend-color pointer-events-none" style={{ backgroundColor: 'var(--evento-cor-atual, #ff4d00)' }}></div>
                    </div>

                    {/* Feixe de luz luminoso na cor do evento */}
                    <div className="absolute inset-0 pointer-events-none flashlight-glow hidden md:block z-10"></div>

                    {/* BLOCO EDIÇÃO ESPECIAL ALINHADO À PARTE SUPERIOR DIREITA DA IMAGEM */}
                    <div 
                        id="bannerSpecialEditionWrapper" 
                        className="absolute top-6 right-5 sm:right-6 md:top-10 md:right-8 flex flex-col items-end justify-start text-right z-20 pointer-events-none max-w-[85%]"
                        style={{ display: 'none' }}
                    >
                        <span 
                            id="bannerEditionBadge" 
                            className="font-oswald text-[10px] md:text-[11px] font-bold tracking-[0.25em] uppercase px-2.5 py-0.5 mb-1.5 shadow-md inline-block border rounded-none"
                            style={{
                                backgroundColor: 'transparent',
                                color: 'var(--evento-cor-atual, #ff4d00)',
                                borderColor: 'var(--evento-cor-atual, #ff4d00)'
                            }}
                        >
                            EDIÇÃO
                        </span>
                        <div 
                            id="bannerSpecialEditionText" 
                            className="font-alfa text-lg sm:text-xl md:text-2xl lg:text-3xl uppercase tracking-wider leading-none text-right text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]"
                            style={{ color: '#ffffff' }}
                        >
                        </div>
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#080808]/20 via-[#080808]/50 to-[#080808] md:hidden pointer-events-none"></div>
                    <div className="hidden md:block absolute top-0 bottom-0 right-0 w-32 bg-gradient-to-r from-transparent via-[#080808]/40 to-[#080808] pointer-events-none z-10"></div>
                </div>
                
                {/* Conteudo */}
                <div className="w-full md:w-[55%] md:ml-auto p-6 md:p-10 flex flex-col justify-center relative z-10 pt-44 sm:pt-48 md:pt-10">
                    <div className="absolute top-6 right-6 lg:top-8 lg:right-8 flex items-center gap-2 bg-[#121212]/90 backdrop-blur-md border border-white/20 px-3 py-1.5 md:px-3.5 md:py-1.5 shadow-2xl hidden md:flex">
                        <span className="w-2 h-2 rounded-full bg-rg-orange animate-pulse drop-shadow-[0_0_8px_rgba(255,77,0,0.9)]"></span>
                        <span id="countdownBanner" className="font-oswald text-xs md:text-sm text-white font-bold tracking-widest uppercase">CARREGANDO...</span>
                    </div>
                
                    <div className="font-oswald text-[11px] md:text-[12px] text-gray-500 uppercase tracking-widest mb-8 flex flex-col md:flex-row md:items-center justify-between gap-1.5">
                        <span id="txtDia">BUSCANDO EVENTO...</span>
                        <div className="flex md:hidden items-center gap-2 bg-[#121212]/90 backdrop-blur-md border border-white/20 px-3 py-1 shadow-2xl mt-1 w-fit">
                            <span className="w-1.5 h-1.5 rounded-full bg-rg-orange animate-pulse drop-shadow-[0_0_8px_rgba(255,77,0,0.9)]"></span>
                            <span id="countdownBannerMobile" className="font-oswald text-xs text-white font-bold tracking-widest uppercase">CARREGANDO...</span>
                        </div>
                    </div>
                    
                    <h2 className="font-alfa text-4xl md:text-5xl text-rg-orange uppercase leading-[0.9] md:leading-[0.9] mb-4 tracking-[-0.05em] title-glow-hover" id="txtTitulo" style={{ color: 'var(--evento-cor-atual)' }}>AGUARDE...</h2>
                    
                    <p className="font-barlow text-gray-300 text-[14px] md:text-[16px] mb-6 line-clamp-3 leading-relaxed" id="txtDescricao">
                        Carregando informações do evento em destaque diretamente da agenda.
                    </p>

                    <div className="grid grid-cols-2 gap-4 mb-6 pt-5 border-t border-white/5">
                        <div className="flex flex-col items-start gap-1">
                             <div className="font-oswald text-[10px] text-[var(--evento-cor-atual)] uppercase tracking-widest flex items-center gap-1.5" style={{ color: 'var(--evento-cor-atual)' }}>
                                <i className="ph ph-clock text-[14px]" style={{ color: 'var(--evento-cor-atual)' }}></i> HORÁRIO
                             </div>
                             <div className="font-oswald text-white text-[15px] md:text-[17px] tracking-wide" id="txtHorario">--</div>
                        </div>
                        <div className="flex flex-col items-start gap-1">
                             <div className="font-oswald text-[10px] text-[var(--evento-cor-atual)] uppercase tracking-widest flex items-center gap-1.5" style={{ color: 'var(--evento-cor-atual)' }}>
                                <i className="ph ph-ticket text-[14px]" style={{ color: 'var(--evento-cor-atual)' }}></i> VALORES
                             </div>
                             <div className="font-oswald text-[var(--evento-cor-atual)] text-[15px] md:text-[17px] tracking-wide whitespace-nowrap" id="txtValorSite" style={{ color: 'var(--evento-cor-atual)' }}>--</div>
                             <span className="text-gray-500 font-oswald text-[10px] md:text-[11px] uppercase whitespace-nowrap" id="txtValorBalcao">--</span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5 mb-8 font-barlow text-[13px] md:text-[14px] text-gray-300 leading-tight border-y border-dashed border-white/10 py-5">
                        <div><strong className="text-[var(--evento-cor-atual)] mr-2 font-oswald uppercase tracking-widest text-[11px] md:text-[12px] font-medium" style={{ color: 'var(--evento-cor-atual)' }}>Destaque:</strong> <span id="txtDestaque">--</span></div>
                        <div><strong className="text-[var(--evento-cor-atual)] mr-2 font-oswald uppercase tracking-widest text-[11px] md:text-[12px] font-medium" style={{ color: 'var(--evento-cor-atual)' }}>Público:</strong> <span id="txtPublico">--</span></div>
                        <div id="desafio-info-wrapper"><strong className="text-[var(--evento-cor-atual)] mr-2 font-oswald uppercase tracking-widest text-[11px] md:text-[12px] font-medium" style={{ color: 'var(--evento-cor-atual)' }}>Desafio da Noite:</strong> <span id="txtDesafio">--</span></div>
                        <div id="promo-info-wrapper"><strong className="text-[var(--evento-cor-atual)] mr-2 font-oswald uppercase tracking-widest text-[11px] md:text-[12px] font-medium" style={{ color: 'var(--evento-cor-atual)' }}>Promoção:</strong> <span id="txtPromo">--</span></div>
                    </div>

                    <div className="flex flex-col gap-3 mb-6 w-full relative z-30">
                        <div id="proofTagBannerWrapper" className="flex items-center gap-3 bg-[#0c0c0c] border border-white/5 opacity-90 backdrop-blur-md px-4 py-2.5 font-oswald text-white text-[11px] md:text-[13px] uppercase tracking-widest shadow-xl w-fit" style={{ display: 'none' }}>
                            <span className="w-2.5 h-2.5 rounded-full bg-[#39b54a] drop-shadow-[0_0_8px_rgba(57,181,74,0.8)] animate-pulse"></span>
                            <span id="proofTextBanner">INTERESSADOS</span>
                        </div>
                        
                        <a 
                            href="#" 
                            id="btnBannerLink" 
                            onClick={(e) => {
                                const currentHref = e.currentTarget.getAttribute('href');
                                if (!currentHref || currentHref === '#' || currentHref === '') {
                                    e.preventDefault();
                                    const w = window as any;
                                    if (w.CURRENT_EVENT_URL && w.CURRENT_EVENT_URL !== '#') {
                                        window.location.href = w.CURRENT_EVENT_URL;
                                    } else {
                                        window.location.href = '/agenda';
                                    }
                                }
                            }}
                            className="btn-ingresso-destaque w-full text-center py-4 font-oswald text-[14px] md:text-[16px] font-bold uppercase tracking-widest rounded-none flex items-center justify-center gap-2"
                        >
                            COMPRAR INGRESSO ANTECIPADO &rarr;
                        </a>
                    </div>

                    <div className="flex flex-col gap-2 font-oswald text-[9px] md:text-[10px] text-gray-500 uppercase tracking-widest leading-none">
                        <div className="flex items-center gap-1.5"><i className="ph ph-users text-[12px] md:text-[13px]" style={{ color: 'var(--evento-cor-atual)' }}></i> EVENTO EXCLUSIVO PARA HOMENS (CIS E TRANS) QUE SE RELACIONAM COM HOMENS.</div>
                        <div className="flex items-center gap-1.5"><i className="ph ph-info text-[12px] md:text-[13px]" style={{ color: 'var(--evento-cor-atual)' }}></i> O CLUBE PODE ABRIR OU FECHAR MAIS CEDO CONFORME A MOVIMENTAÇÃO E FERIADOS.</div>
                        <div className="flex items-center gap-1.5"><i className="ph ph-lock-key text-[12px] md:text-[13px]" style={{ color: 'var(--evento-cor-atual)' }}></i> ENTRADA INTRANSFERÍVEL • SEM ESTORNO DE PROMOÇÕES • VÁLIDO NA DATA DO EVENTO.</div>
                    </div>
                    </div>
                    </>
                )}
            </div>
        </div>

        {/* PRÓXIMOS EVENTOS CAROUSEL FETCHED FROM JS */}
        <div className="w-full max-w-[1400px] mx-auto py-16 md:py-24 px-4 md:px-8 bg-black relative z-20" id="proximosEventos">
            <div className="text-center mb-10 md:mb-12">
                <h2 className="font-alfa text-4xl md:text-5xl text-rg-orange uppercase tracking-tighter leading-none mb-3">{config?.carouselTitle || 'EVENTOS FETICHISTAS'}</h2>
                {config?.carouselSubtitle && (
                    <p className="font-oswald text-xs md:text-sm text-gray-400 uppercase tracking-widest">{config.carouselSubtitle}</p>
                )}
            </div>

            <div className="relative w-full">
                <div className="carousel-grid px-4 md:px-0 hide-scrollbar snap-x snap-mandatory pb-4 flex md:grid md:grid-cols-4 gap-4 md:gap-5 overflow-x-auto w-full" id="carousel-container">
                    {/* Fetched via JS. */}
                </div>
            </div>
        </div>

        {/* GRADE DE LINKS (ICONS) */}
        <div className="w-full max-w-[1400px] mx-auto text-center bg-black mb-16 md:mb-24 px-4 md:px-8 relative z-20">
            <div className={`grid gap-4 md:gap-5 w-full ${
              (config?.linksGridColsMobile === '2' ? 'grid-cols-2' : 
               config?.linksGridColsMobile === '3' ? 'grid-cols-3' : 
               config?.linksGridColsMobile === '4' ? 'grid-cols-4' : 'grid-cols-2')
            } ${
              (config?.linksGridColsDesktop === '3' ? 'md:grid-cols-3' : 
               config?.linksGridColsDesktop === '4' ? 'md:grid-cols-4' : 
               config?.linksGridColsDesktop === '5' ? 'md:grid-cols-5' : 
               config?.linksGridColsDesktop === '6' ? 'md:grid-cols-6' : 
               config?.linksGridColsDesktop === '8' ? 'md:grid-cols-8' : 'md:grid-cols-5')
            }`}>
               {gridLinks.map((item: any, i: number) => {
                   const titleLower = (item.title || '').toLowerCase();
                   const badgeText = item.badge || (
                     titleLower.includes('voucher') || titleLower.includes('primeira') ? 'Cliente Novo' :
                     titleLower.includes('loja') ? 'Novidade' : ''
                   );

                   return (
                       <a href={item.link} key={i} className="relative flex flex-col items-center justify-center gap-4 aspect-square bg-[#000] border border-rg-orange hover:bg-rg-orange hover:border-[#000] transition-colors duration-300 group p-4 w-full">
                           {badgeText && (
                               <span className="absolute top-2.5 right-2.5 border border-[#ff4d00] bg-black/70 backdrop-blur-sm text-white font-oswald font-bold text-[9px] md:text-[10px] uppercase px-2 py-0.5 rounded tracking-wider shadow-[0_0_8px_rgba(255,77,0,0.3)] transition-colors group-hover:border-black group-hover:bg-[#ff4d00] group-hover:text-black">
                                   {badgeText}
                               </span>
                           )}
                           {renderIcon(item, "text-[42px] md:text-[50px] text-rg-orange group-hover:text-[#000] group-hover:scale-110 transition-all duration-300 drop-shadow-[0_0_8px_rgba(255,77,0,0.3)] group-hover:drop-shadow-none")}
                           <span className="font-alfa text-[14px] md:text-[16px] text-rg-orange group-hover:text-[#000] uppercase tracking-widest leading-tight text-center transition-colors duration-300">{item.title}</span>
                       </a>
                   );
               })}
            </div>
        </div>

        {/* FUNCIONAMENTO */}
        <div className="w-full py-16 md:py-24 px-4 md:px-8 bg-black relative flex flex-col items-center border-t border-transparent z-20" style={{ backgroundImage: 'linear-gradient(to top, rgba(255,77,0,0.03) 0%, transparent 100%)' }}>
            <h2 className="font-alfa text-5xl md:text-6xl text-rg-orange uppercase tracking-tighter leading-none mb-6 text-center">{config?.operationTitle || 'FUNCIONAMENTO'}</h2>
            <div className="font-oswald text-sm md:text-base lg:text-lg text-gray-200 tracking-wider uppercase flex items-center justify-center gap-2.5 mb-12 px-4 py-2">
               <i className="ph ph-warning text-[#ff4d00] text-[24px] md:text-[28px] shrink-0"></i>
               <span className="font-medium">Segundas e Terças Fechado para Manutenção</span>
            </div>

            <div className="relative group w-full max-w-[1400px] flex items-center justify-center">
                <div className="flex gap-4 md:gap-5 overflow-x-auto snap-x snap-mandatory hide-scrollbar justify-start xl:justify-center w-full px-4 md:px-0" id="gradeScroll">
                    {opDaysEnriched.map((op: any, i: number) => {
                        const getEntryLimit = (timeStr: string) => {
                            if (!timeStr) return '';
                            const parts = timeStr.split('-');
                            if (parts.length < 2) return timeStr;
                            let endStr = parts[1].trim().toUpperCase();
                            // Parse '23H', '02H', '23:30', etc.
                            let hourMatch = endStr.match(/(\d+)/);
                            if (hourMatch) {
                                let hour = parseInt(hourMatch[1], 10);
                                let limitHour = hour - 1;
                                if (limitHour < 0) limitHour += 24;
                                return `${limitHour}H`;
                            }
                            return endStr;
                        };
                        const entryLimit = getEntryLimit(op.openText);

                        return (
                            <div key={i} className="min-w-[240px] flex-1 border border-white/10 bg-[#060606] p-7 md:p-8 text-center hover:border-gray-500 transition-colors snap-center flex flex-col justify-between group dia-card relative" data-dia={op.dayInt}>
                                <div>
                                    <h3 className="font-alfa text-3xl md:text-4xl mb-6 tracking-wide" style={{color: '#ff4d00'}}>{op.day}</h3>
                                    <div className="font-alfa text-2xl md:text-[26px] text-white mb-2 tracking-wide leading-none">{op.openText}</div>
                                    <div className="font-oswald text-[11px] text-gray-500 mb-8 pb-6 border-b border-white/10 uppercase tracking-widest">ENTRADA PERMITIDA ATÉ ÀS {entryLimit}</div>
                                    <div className="flex justify-between items-center text-[13px] font-oswald uppercase text-rg-orange mb-4">
                                        <span className="tracking-widest">ANTECIPADO</span><span className="font-alfa text-[18px]">{op.priceAdv}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-[12px] font-oswald uppercase text-gray-400 mb-8">
                                        <span className="tracking-widest">NA ENTRADA</span><span className="font-alfa text-[15px] text-white">{op.priceDoor}</span>
                                    </div>
                                </div>

                            </div>
                        );
                    })}
                </div>
            </div>
        </div>

        {/* COMUNIDADES OFICIAIS */}
        <div className="w-full py-16 md:py-24 px-4 md:px-8 bg-black relative flex flex-col items-center border-t border-transparent z-20" style={{ backgroundImage: 'linear-gradient(to top, rgba(255,77,0,0.03) 0%, transparent 100%)' }}>
            <h2 className="font-alfa text-5xl md:text-6xl text-rg-orange uppercase tracking-tighter leading-none mb-12 md:mb-16 text-center">{config?.communitiesTitle || 'COMUNIDADES OFICIAIS'}</h2>

            <div className="relative group w-full max-w-[1400px] flex justify-center">
                <div className="flex xl:grid xl:grid-cols-3 gap-4 md:gap-5 overflow-x-auto snap-x snap-mandatory hide-scrollbar justify-start w-full px-4 md:px-0" id="comunidadesScroll">
                    {communities.map((c: any, i: number) => {
                        const getTargetMembers = (title: string) => {
                            const t = (title || '').toUpperCase();
                            if (t.includes('PIG') || t.includes('PISS')) return 300;
                            if (t.includes('FIST')) return 200;
                            if (t.includes('SCAT')) return 150;
                            if (t.includes('MEMBROS')) return 600;
                            if (t.includes('AGENDA') || t.includes('COMUNIDADE')) return 2000;
                            return 2000; // default / fallback
                        };
                        const targetCount = getTargetMembers(c.title);

                        return (
                            <div key={i} className="min-w-[280px] md:min-w-[320px] xl:min-w-0 border border-white/10 bg-[#060606] flex flex-col items-center p-7 text-center hover:border-rg-orange/50 transition-all relative h-full snap-center group">
                                {renderIcon(c, "text-[44px] md:text-[50px] text-rg-orange mb-5 group-hover:scale-110 transition-transform duration-300 drop-shadow-[0_0_8px_rgba(255,77,0,0.3)]")}
                                <h3 className="font-oswald text-xl md:text-2xl text-rg-orange uppercase tracking-widest leading-tight mb-3 text-center">{c.title}</h3>
                                <AnimatedMemberCounter targetCount={targetCount} />
                                <a href={c.link} target="_blank" rel="noreferrer" className="w-full btn-ingresso-hover text-center py-4 font-oswald text-[14px] md:text-[15px] font-bold uppercase tracking-widest rounded-none flex items-center justify-center gap-2 mt-auto" style={{borderWidth: '1px'}}>
                                    ACESSAR
                                </a>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>

        {/* NA MÍDIA / FEED EXTERNO */}
        <div className="w-full mx-auto py-16 md:py-24 bg-black relative mb-10 z-20 overflow-hidden" id="noticiasSecrect">
            <div className="text-center mb-10 md:mb-16 px-4">
                <h2 className="font-alfa text-5xl md:text-6xl text-rg-orange uppercase tracking-tighter leading-none mb-3">
                    {config?.mediaTitle || 'NA MÍDIA'}
                </h2>
                <p className="font-oswald text-xs md:text-sm text-gray-400 uppercase tracking-widest">
                    O que a imprensa e os principais guias do mundo dizem sobre o RG Bar Club
                </p>
            </div>

            <div className="relative w-full overflow-hidden group">
                {(() => {
                    const rawList = (config?.mediaLinks && Array.isArray(config.mediaLinks) && config.mediaLinks.length > 0)
                        ? config.mediaLinks.filter((m: any) => m.status !== 'Inativo')
                        : DEFAULT_CLIPPING_ITEMS;
                    
                    const mediaItems = rawList.map((m: any, idx: number) => {
                        let portalName = (m.portal || m.source || 'Mídia').trim();
                        if (portalName.toLowerCase().includes('guia gay')) {
                            portalName = 'Guia Gay São Paulo';
                        }
                        
                        // Determinar quantidade de estrelas:
                        // Guia Gay São Paulo = 3 estrelas
                        // Outros portais = 4 ou 5 estrelas
                        const isGuiaGay = portalName === 'Guia Gay São Paulo';
                        const starCount = isGuiaGay ? 3 : (idx % 2 === 0 ? 5 : 4);

                        return {
                            title: m.title,
                            url: m.url || m.link,
                            portal: portalName,
                            img: m.img || m.imageUrl || 'https://static.wixstatic.com/media/02c8e0_8ae87e6a29f241dd8404b42d4bea499f~mv2.png',
                            excerpt: m.desc || m.excerpt || '',
                            stars: starCount
                        };
                    });

                    if (mediaItems.length === 0) {
                        return <p className="text-gray-500 font-barlow text-center w-full my-10">Nenhuma matéria publicada ainda.</p>;
                    }

                    // Duplicamos a lista para criar o loop contínuo e infinito
                    const loopItems = [...mediaItems, ...mediaItems];

                    return (
                        <div className="animate-marquee-slow flex gap-5 py-4 px-2">
                            {loopItems.map((m: any, i: number) => (
                                <a 
                                    key={i} 
                                    href={m.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="relative w-[360px] md:w-[440px] shrink-0 h-[220px] md:h-[240px] flex flex-col justify-between bg-[#0a0a0a] border border-[#ff4d00]/30 hover:border-[#ff4d00] transition-all duration-300 rounded-none overflow-hidden group/card shadow-lg hover:shadow-[0_0_20px_rgba(255,77,0,0.35)]"
                                >
                                    {/* Imagem ao fundo colorida com overlay escuro sutil para garantir legibilidade perfeita do texto na frente */}
                                    <div className="absolute inset-0 w-full h-full bg-black overflow-hidden pointer-events-none">
                                        <img 
                                          src={m.img} 
                                          onError={(e: any) => {
                                            e.target.src = 'https://static.wixstatic.com/media/02c8e0_8ae87e6a29f241dd8404b42d4bea499f~mv2.png';
                                          }}
                                          className="w-full h-full object-cover opacity-40 group-hover/card:opacity-60 group-hover/card:scale-105 transition-all duration-700" 
                                          alt={m.title} 
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/85 to-black/60"></div>
                                        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/40"></div>
                                    </div>

                                    {/* Conteúdo na frente com super destaque para a TAG do portal */}
                                    <div className="relative z-10 p-5 md:p-6 flex flex-col justify-between h-full">
                                        <div className="flex items-center justify-between gap-2">
                                            {/* Tag do Portal com Fundo Laranja e Texto Branco */}
                                            <div className="inline-flex items-center gap-1.5 font-oswald text-[11px] md:text-[12px] font-black tracking-widest px-3 py-1.5 uppercase bg-[#ff4d00] text-white shadow-[0_0_12px_rgba(255,77,0,0.5)]">
                                                <i className="ph ph-newspaper-clipping text-sm"></i>
                                                <span>{m.portal}</span>
                                            </div>
                                            <i className="ph ph-arrow-up-right text-gray-400 group-hover/card:text-[#ff4d00] text-lg transition-colors"></i>
                                        </div>

                                        <div className="my-auto pt-2">
                                            <h3 className="font-oswald font-bold text-[1.05rem] md:text-[1.2rem] text-white uppercase tracking-wide leading-snug line-clamp-2 group-hover/card:text-[#ff4d00] transition-colors duration-300 drop-shadow-md">
                                                &ldquo;{m.title}&rdquo;
                                            </h3>
                                            {m.excerpt && (
                                              <p className="font-barlow italic text-gray-300 text-[12px] md:text-[13px] line-clamp-2 leading-relaxed mt-1.5 opacity-90">
                                                &ldquo;{m.excerpt}&rdquo;
                                              </p>
                                            )}
                                        </div>

                                        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-oswald uppercase tracking-wider text-gray-400">
                                            {/* Ícone de 5 estrelas: 3 para Guia Gay São Paulo e 4/5 para outros */}
                                            <div className="flex items-center gap-1" title={`${m.stars} estrelas`}>
                                                {[1, 2, 3, 4, 5].map((starIdx) => (
                                                    <i 
                                                      key={starIdx} 
                                                      className={`ph-fill ph-star text-xs ${starIdx <= m.stars ? 'text-amber-400' : 'text-gray-600'}`}
                                                    ></i>
                                                ))}
                                            </div>
                                            <span className="text-[#ff4d00] font-bold flex items-center gap-1">
                                              Ver Matéria <i className="ph ph-caret-right"></i>
                                            </span>
                                        </div>
                                    </div>
                                </a>
                            ))}
                        </div>
                    );
                })()}
            </div>
        </div>

        <div className="w-full max-w-7xl mx-auto px-4 md:px-8">
            <PromoBannerRenderer page="inicio" position="bottom" />
        </div>

    </div>
  );
}
