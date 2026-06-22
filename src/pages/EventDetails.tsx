import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Check, Plus, MapPin, Info, TwitterLogo, WhatsappLogo } from '@phosphor-icons/react';

interface Event {
  id: string;
  title: string;
  description?: string;
  date?: string;
  specificDate?: string;
  frequencyType?: string;
  time?: string;
  startTime?: string;
  endTime?: string;
  theme?: string;
  color?: string;
  emoji?: string;
  highlight?: string;
  audience?: string;
  estimatedAudience?: string | number;
  hashtags?: string;
  tags?: string;
  dateTags?: Record<string, string>;
  infoFrequencia?: string;
  publico?: string;
  priceAdvance?: number;
  priceDoor?: number;
  promo?: string;
  dressCode?: string;
  imageUrl?: string;
  createdAt: number;
}

import { CheckoutModal } from '../components/CheckoutModal';
import { Button } from '../components/ui/Button';

// Help parse custom event URLs: /agenda/evento/slug-dia-dd-mm-yyyy
const parseSlug = (slugStr?: string) => {
  if (!slugStr) return null;
  
  // Try matching the new standard format: {titleSlug}{dow}{YYYYMMDD}
  // e.g. allleathersexta20260619
  const mNew = slugStr.match(/^(.*?)(segunda|terca|quarta|quinta|sexta|sabado|domingo)?(\d{8})$/i);
  if (mNew) {
    const titleSlug = mNew[1];
    const dateStr = mNew[3]; // e.g. "20260619"
    const year = dateStr.slice(0, 4);
    const month = dateStr.slice(4, 6);
    const day = dateStr.slice(6, 8);
    return {
      date: `${year}-${month}-${day}`,
      titleSlug: titleSlug
    };
  }

  // Fallback to match the old format: {titleSlug}-{dow}-{DD}-{MM}-{YYYY}
  // e.g. all-leather-sexta-19-06-2026
  const mOld = slugStr.match(/^(.*?)-((?:segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:-feira)?)-(\d{1,2})-(\d{1,2})-(\d{4})$/i);
  if (mOld) {
    const day = mOld[3].padStart(2, '0');
    const month = mOld[4].padStart(2, '0');
    const year = mOld[5];
    return {
      date: `${year}-${month}-${day}`,
      titleSlug: mOld[1]
    };
  }

  return null;
};

export function EventDetails() {
  const { slug, id } = useParams<{ slug?: string; id?: string }>();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);

  const slugInfo = useMemo(() => {
    return parseSlug(slug);
  }, [slug]);

  const passedDate = slugInfo?.date || searchParams.get('date');

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [socialProof, setSocialProof] = useState<number>(0);
  const [countdown, setCountdown] = useState<string>('');
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [adminFee, setAdminFee] = useState<number>(3);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [eventConfig, setEventConfig] = useState<any>(null);


  useEffect(() => {
    async function fetchEvent() {
      if (!id && !slug) return;
      try {
        let docSnap: any = null;
        let resolvedId = id || (!slugInfo ? slug : (slugInfo ? null : slug)); // If we don't have slugInfo, assume slug IS the ID.

        if (resolvedId) {
          const docRef = doc(db, 'events', resolvedId);
          docSnap = await getDoc(docRef).catch(() => null);
        }
        
        // If not found by ID, try searching by titleSlug if slugInfo exists
        if ((!docSnap || !docSnap.exists()) && slugInfo) {
          try {
            const { collection, getDocs } = await import('firebase/firestore');
            const snap = await getDocs(collection(db, 'events'));
            const targetClean = slugInfo.titleSlug.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
            
            for (const d of snap.docs) {
              const data = d.data();
              const titleClean = (data.title || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
              if (titleClean === targetClean) {
                docSnap = d;
                resolvedId = d.id;
                break;
              }
            }
          } catch (e) {
             console.warn("Failed to fetch events from Firestore for title match:", e);
          }
        }

        const [configRes, eventConfigSnap] = await Promise.all([
          fetch('/api/public/checkout-config').catch(() => null),
          getDoc(doc(db, 'settings', 'event_details')).catch(() => null)
        ]);
        
        if (configRes && configRes.ok) {
           const { adminFeePercentage } = await configRes.json();
           setAdminFee(parseFloat(adminFeePercentage) || 3);
        }

        if (eventConfigSnap && eventConfigSnap.exists()) {
           const data = eventConfigSnap.data();
           setEventConfig({
             includedList: data.includedList || 'Armário individual com chave\nBanho quente com sabonete\nPreservativos e gel lubrificante',
             notIncludedList: data.notIncludedList || 'Aluguel de Toalha e Chinelo\nBebidas e Combos no Bar\nToys e acessórios na loja',
             structureList: data.structureList || 'Bar e Área Social\nLounge Privê (Escuro)\nArena Sling & Cruz\nCorredor Piss & Gaiolas\nArena Arquibancada\nVestiário (100 Armários)',
             noticesList: data.noticesList || 'As datas podem ser ajustadas conforme pontos facultativos e feriados.\nDependendo da movimentação, o clube pode fechar ou abrir mais cedo.',
             restrictionsList: data.restrictionsList || 'Apenas para homens que se relacionam com homens maiores de 18 anos.\nProibido o uso de celulares e câmeras nas dependências.\nAqui todos ficam de cuecas, pelados ou acessórios fetichistas. Camisetas e bermudas ficam no armário.',
             ticketBlockTitle: data.ticketBlockTitle || 'Entrada Antecipada',
             ticketBlockText: data.ticketBlockText || 'Tipo de ingresso',
             ticketRulesList: data.ticketRulesList || 'Compra antecipada com desconto\nIngresso não é reembolsável\nVálido por até 7 dias após a data do evento\nUso pessoal e intransferível',
             ticketAuxText: data.ticketAuxText || ''
           });
        } else {
           setEventConfig({
             includedList: 'Armário individual com chave\nBanho quente com sabonete\nPreservativos e gel lubrificante',
             notIncludedList: 'Aluguel de Toalha e Chinelo\nBebidas e Combos no Bar\nToys e acessórios na loja',
             structureList: 'Bar e Área Social\nLounge Privê (Escuro)\nArena Sling & Cruz\nCorredor Piss & Gaiolas\nArena Arquibancada\nVestiário (100 Armários)',
             noticesList: 'As datas podem ser ajustadas conforme pontos facultativos e feriados.\nDependendo da movimentação, o clube pode fechar ou abrir mais cedo.',
             restrictionsList: 'Apenas para homens que se relacionam com homens maiores de 18 anos.\nProibido o uso de celulares e câmeras nas dependências.\nAqui todos ficam de cuecas, pelados ou acessórios fetichistas. Camisetas e bermudas ficam no armário.',
             ticketBlockTitle: 'Entrada Antecipada',
             ticketBlockText: 'Tipo de ingresso',
             ticketRulesList: 'Compra antecipada com desconto\nIngresso não é reembolsável\nVálido por até 7 dias após a data do evento\nUso pessoal e intransferível',
             ticketAuxText: ''
           });
        }

        let foundEvent: Event | null = null;
        
        if (docSnap && docSnap.exists()) {
          foundEvent = { id: docSnap.id, ...docSnap.data() } as Event;
        } else if (slugInfo) {
           const normalizedTarget = slugInfo.titleSlug.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
           const eventsDbModule = await import('../data/events');
           const EVENTS_DB_MAP = eventsDbModule.EVENTS_DB;
           
           for (const key of Object.keys(EVENTS_DB_MAP)) {
              const wixEv = EVENTS_DB_MAP[key as keyof typeof EVENTS_DB_MAP];
              const normalizedTitle = (wixEv.name || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
              if (normalizedTitle === normalizedTarget) {
                 foundEvent = {
                    id: wixEv.id,
                    title: wixEv.name,
                    description: wixEv.description,
                    imageUrl: wixEv.image,
                    color: wixEv.color,
                    audience: wixEv.audience,
                    theme: wixEv.theme,
                    priceAdvance: wixEv.sitePrice,
                    priceDoor: wixEv.doorPrice,
                    startTime: wixEv.time.split(' às ')[0],
                    endTime: wixEv.time.split(' às ')[1] || wixEv.entryLimit,
                    emoji: wixEv.emoji,
                    tags: wixEv.tags.join(', '),
                    promo: wixEv.promo,
                    highlight: wixEv.highlight,
                    createdAt: Date.now()
                 };
                 break;
              }
           }
        }

        if (foundEvent) {
          const ev = foundEvent;
          setEvent(ev);

          // Calcular Prova Social
          let configDays = {0:30,1:30,2:30,3:30,4:30,5:45,6:60} as Record<number, number>;
          try {
             const w = window as any;
             if (w.HOME_CONFIG?.socialProofConfig) {
                 configDays = w.HOME_CONFIG.socialProofConfig;
             } else {
                 const cfgSnap = await getDoc(doc(db, 'settings', 'home_config'));
                 if (cfgSnap.exists() && cfgSnap.data().socialProofConfig) {
                     configDays = cfgSnap.data().socialProofConfig;
                 }
             }
          } catch(e) {}

          const now = new Date();
          const targetDateStr = passedDate || ev.specificDate || ev.date || now.toISOString().split('T')[0];
          const targetTimeStr = ev.startTime || ev.time || '18:00';
          const targetStr = `${targetDateStr}T${targetTimeStr.replace(/H/i, ':').substring(0, 5)}`;
          const fullDateStr = targetStr.split(':').length === 2 ? `${targetStr}:00` : targetStr;
          const targetDate = new Date(fullDateStr);
          if (!isNaN(targetDate.getTime())) {
             const dayOfWeek = targetDate.getDay();
             const targetTime = targetDate.getTime();
             const maxAt = ev.estimatedAudience ? Number(ev.estimatedAudience) : (configDays[dayOfWeek] !== undefined ? configDays[dayOfWeek] : 30);
             const startProof = targetTime - ((dayOfWeek === 6 ? 4 : 2) * 86400000);
             const endProof = targetTime + 7200000;

             if (now.getTime() > startProof) {
                 const progress = Math.min(1, Math.max(0, (now.getTime() - startProof) / (endProof - startProof)));
                 const at = now.getTime() >= endProof ? maxAt : Math.floor(maxAt * Math.pow(progress, 1.5));
                 if (at > 0) {
                     setSocialProof(at);
                 }
             }
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchEvent();
  }, [id, slugInfo, passedDate]);

  useEffect(() => {
    if (!event) return;
    document.title = `${event.title} | RG Bar Club`;

    const targetDateStr = passedDate || event.specificDate || event.date || new Date().toISOString().split('T')[0];
    const targetTimeStr = event.startTime || event.time || '18:00';
    const targetStr = `${targetDateStr}T${targetTimeStr.replace(/H/i, ':').substring(0, 5)}`;
    const fullDateStr = targetStr.split(':').length === 2 ? `${targetStr}:00` : targetStr;
    const targetDate = new Date(fullDateStr);

    if (isNaN(targetDate.getTime())) return;

    const intervalId = setInterval(() => {
      const now = new Date();
      const difference = targetDate.getTime() - now.getTime();

      if (difference <= 0) {
        setHasStarted(true);
        setCountdown('O EVENTO COMEÇOU');
        clearInterval(intervalId);
      } else {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((difference / 1000 / 60) % 60);
        const seconds = Math.floor((difference / 1000) % 60);

        const pad = (n: number) => n.toString().padStart(2, '0');
        setCountdown(`FALTAM ${pad(days)} DIAS ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [event, passedDate]);

  const handleCheckout = async () => {
    if (!event || !event.priceAdvance) {
       alert("Preço antecipado não definido para este evento.");
       return;
    }
    
    setIsCheckoutModalOpen(true);
  };

  const handleCheckoutClose = useCallback(() => setIsCheckoutModalOpen(false), []);
  const checkoutItemData = useMemo(() => {
    const basePrice = parseFloat(event?.priceAdvance?.toString().replace(/[^\d.,]/g, '').replace(',', '.') || '0');
    const taxValue = basePrice * (adminFee / 100);
    return {
      title: `Antecipado: ${event?.title}`,
      price: basePrice + taxValue,
      quantity: 1,
      basePrice,
      taxValue
    };
  }, [event?.title, event?.priceAdvance, adminFee]);

  const scrollToCheckout = () => {
    const el = document.getElementById('checkout-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  if (loading) {
    return <div className="min-h-screen bg-black flex items-center justify-center text-[#ff4d00] font-alfa text-xl uppercase animate-pulse">Carregando evento...</div>;
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white">
        <h1 className="font-oswald text-4xl text-[#ff4d00] mb-4">EVENTO NÃO ENCONTRADO</h1>
        <Link to="/agenda" className="font-oswald text-gray-400 hover:text-white uppercase tracking-widest border border-gray-600 px-6 py-2">Voltar à Agenda</Link>
      </div>
    );
  }

  const getWeekdayText = () => {
    const dStr = passedDate || event.date || new Date().toISOString().split('T')[0];
    const dateObj = new Date(dStr + "T12:00:00");
    const day = dateObj.getDay();
    const weekNum = Math.ceil(dateObj.getDate() / 7);
    const titleL = event.title?.toLowerCase() || '';
    const isScatRaw = titleL.includes('scat raw') || titleL.includes('pig rush');
    
    if (event.frequencyType === 'semanal') {
       if (day === 0) return 'Todo Domingo';
       if (day === 1) return 'Toda Segunda - Feira';
       if (day === 2) return 'Toda Terça - Feira';
       if (day === 3) return 'Toda Quarta - Feira';
       if (day === 4) return 'Toda Quinta - Feira';
       if (day === 5) return 'Toda Sexta - Feira';
       if (day === 6) return 'Todo Sábado';
    }
    if (event.frequencyType === 'mensal') {
       if (isScatRaw && day === 6 && weekNum === 4) {
           return 'Todo 4º Sábado Bimestral';
       }
       if (day === 5) return `Toda ${weekNum}ª Sexta do Mês`;
       if (day === 6) return `Todo ${weekNum}º Sábado do Mês`;
       if (day === 0) return `Todo ${weekNum}º Domingo do Mês`;
       const diasW = ["Domingo", "Segunda-Feira", "Terça-Feira", "Quarta-Feira", "Quinta-Feira", "Sexta-Feira", "Sábado"];
       return `Toda ${weekNum}ª ${diasW[day]}`;
    }
    return '';
  };
  const daySpecificTag = (event.dateTags && passedDate && event.dateTags[passedDate]);
  const activeTag = daySpecificTag || event.tags;
  const frequencyText = daySpecificTag || event.infoFrequencia || activeTag || getWeekdayText();

  const getFullDateText = () => {
    const dStr = passedDate || event?.date || new Date().toISOString().split('T')[0];
    try {
      const dateObj = new Date(dStr + "T12:00:00");
      if (isNaN(dateObj.getTime())) return '';
      
      const weekday = dateObj.toLocaleDateString('pt-BR', { weekday: 'long' });
      const day = dateObj.getDate();
      const month = dateObj.toLocaleDateString('pt-BR', { month: 'long' });
      const year = dateObj.getFullYear();
      
      const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
      
      return `${capitalizedWeekday}, ${day} de ${month} de ${year}`;
    } catch (e) {
      return '';
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#030303] text-white overflow-x-hidden pt-12 md:pt-0">
      
      {/* Top Header Navigation Element */}
      <div className="absolute top-0 left-0 w-full p-6 z-50 flex justify-between items-center pointer-events-none hidden md:flex">
         <Link to="/agenda" className="pointer-events-auto inline-flex items-center gap-2 font-oswald text-white/50 hover:text-white uppercase tracking-widest text-sm transition-colors drop-shadow-md">
           <i className="ph ph-arrow-left"></i> VOLTAR PARA AGENDA
         </Link>
      </div>

      {/* Banner Hero */}
      <section className="relative w-full h-[30vh] md:h-[100vh] min-h-[280px] md:min-h-[600px] flex flex-col items-center justify-center pt-8 md:pt-24 px-4 overflow-hidden shadow-[0_10px_60px_rgba(0,0,0,1)]">
        <style>{`
           .animated-particles {
             background-image: radial-gradient(white 1px, transparent 1px);
             background-size: 50px 50px;
             animation: particlesMove 20s linear infinite;
             opacity: 0.1;
           }
           @keyframes particlesMove {
             0% { background-position: 0 0; }
             100% { background-position: 100px 100px; }
           }
        `}</style>

        {/* Background Layer (Static) */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Base Image */}
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-[1.05]"
            style={{ backgroundImage: `url(${event.imageUrl || 'https://images.unsplash.com/photo-1577563065603-f095d3edfdc9?q=80&w=2000&auto=format&fit=crop'})`}}
          ></div>
          
          {/* Tint by Event Color (tingida pela cor do evento) */}
          <div className="absolute inset-0 mix-blend-multiply opacity-70" style={{ backgroundColor: event.color || '#ff4d00' }}></div>
          <div className="absolute inset-0 mix-blend-color opacity-30" style={{ backgroundColor: event.color || '#ff4d00' }}></div>

          {/* Black Gradient on top to ensure seamless transition (escurecida por um degradê preto e finalização degradê para preto) */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-black/80 to-black/30"></div>
        </div>

        {/* Animated Particles */}
        <div className="absolute inset-0 animated-particles pointer-events-none"></div>

        <div className="relative z-10 w-full max-w-[800px] mx-auto flex flex-col items-center">
          {/* Top Tags */}
          <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-8 w-full justify-center">
            {socialProof > 0 && (
              <div className="flex items-center gap-3 bg-[#000000]/80 border border-white/10 backdrop-blur-md px-4 py-2 font-oswald text-white text-[11px] md:text-[13px] uppercase tracking-widest shadow-2xl">
                <span className="w-2.5 h-2.5 rounded-full bg-[#39b54a] shadow-[0_0_10px_#39b54a] animate-pulse"></span>
                <span>{socialProof} INTERESSADOS</span>
              </div>
            )}
            <div className={`flex items-center gap-3 bg-[#000000]/80 border border-white/10 backdrop-blur-md px-4 py-2 font-oswald text-[11px] md:text-[13px] uppercase tracking-widest shadow-2xl ${hasStarted ? 'text-gray-400' : 'text-white'}`}>
               <span className={`w-2.5 h-2.5 rounded-full ${hasStarted ? 'bg-gray-400' : 'bg-[#ff4d00] shadow-[0_0_10px_#ff4d00] animate-pulse'}`}></span>
               <span>{hasStarted ? (countdown === 'ENCERRADO' ? 'ENCERRADO' : 'EVENTO EM ANDAMENTO') : countdown || 'CARREGANDO TEMPO...'}</span>
            </div>
          </div>

          {/* Event Title with Impact */}
          <div className="w-full text-center mb-6">
            <h1 
              className="inline-block font-alfa text-4xl md:text-6xl lg:text-[5rem] text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-500 uppercase tracking-tighter leading-[1] drop-shadow-[0_10px_30px_rgba(0,0,0,1)] hover:scale-105 transition-transform duration-700 ease-in-out cursor-default" 
              style={{ 
                color: event.color === '#ff4d00' ? undefined : event.color,
                filter: `drop-shadow(0 0 40px ${event.color || '#ff4d00'}80)`
              }}
              title={event.title}
            >
              {event.title}
            </h1>
          </div>

          {/* Subtitle / Details */}
          <p className="font-oswald text-gray-300 text-sm md:text-base uppercase tracking-widest text-center mb-8 bg-black/60 backdrop-blur-sm border border-white/10 py-3 px-6 rounded-md shadow-[0_0_20px_rgba(0,0,0,1)] flex flex-col md:flex-row items-center justify-center gap-2">
            <span>{event.time || event.startTime} às {event.endTime || '23:00'} | Entrada até {event.endTime ? parseInt(event.endTime.split(':')[0]) - 1 + ':00' : '22:00'}</span>
            <span className="hidden md:inline opacity-50 mx-2">|</span>
            <span className="text-[#ff4d00] font-bold tracking-widest" style={{ color: event.color || '#ff4d00' }}>{frequencyText || new Date(passedDate || event.date || new Date()).toLocaleDateString('pt-BR', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
          </p>

          <Button 
            onClick={scrollToCheckout}
            variant="outline"
            fullWidth
            size="lg"
            className="max-w-[400px] border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black py-5 text-lg"
            icon={<i className="ph ph-ticket text-xl group-hover:rotate-12 transition-transform"></i>}
          >
             COMPRAR AGORA
          </Button>
        </div>
      </section>

      {/* Main Content Sections */}
      <section className="w-full max-w-[1000px] mx-auto px-4 py-6 md:py-16 flex flex-col gap-6 md:gap-12 relative z-20 mt-[-40px] md:mt-[-180px]">
        
        {/* DETALHES DO EVENTO (Ficha Técnica & Conteúdo do Evento Cadastrado) */}
        <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden group hover:border-[#ff4d00]/30 transition-all duration-300 shadow-2xl flex flex-col gap-6">
           <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <i className="ph ph-calendar-blank text-3xl text-[#ff4d00]" style={{ color: event.color || '#ff4d00' }}></i>
              <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">DETALHES DO EVENTO</h3>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col gap-4">
                 {/* DATA DETALHADA */}
                 <div>
                    <span className="block text-[11px] font-bold uppercase tracking-widest text-[#ff4d00] mb-1" style={{ color: event.color || '#ff4d00' }}>DATA DO EVENTO</span>
                    <span className="font-oswald text-lg md:text-xl text-white uppercase tracking-wider">{getFullDateText()}</span>
                 </div>
                 
                 {/* HORÁRIOS */}
                 <div>
                    <span className="block text-[11px] font-bold uppercase tracking-widest text-gray-500 mb-1">HORÁRIOS & ENTRADA</span>
                    <span className="font-barlow text-sm md:text-base text-gray-300">
                       Abertura às {event.time || event.startTime || '18:00'} | Término às {event.endTime || '23:00'}. 
                       <br />
                       Entrada permitida até às {event.endTime ? parseInt(event.endTime.split(':')[0]) - 1 + ':00' : '22:00'}.
                    </span>
                 </div>

                 {/* PÚBLICO PREDOMINANTE */}
                 {event.audience && (
                    <div>
                       <span className="block text-[11px] font-bold uppercase tracking-widest text-gray-500 mb-1">PÚBLICO PREDOMINANTE</span>
                       <span className="font-barlow text-sm md:text-base text-gray-300">{event.audience}</span>
                    </div>
                 )}
              </div>

              <div className="flex flex-col gap-4">
                 {/* DESTAQUE / TEMA PRINCIPAL */}
                 {event.highlight && (
                    <div>
                       <span className="block text-[11px] font-bold uppercase tracking-widest text-[#ff4d00] mb-1" style={{ color: event.color || '#ff4d00' }}>DESTAQUE / TEMA PRINCIPAL</span>
                       <span className="font-oswald text-md md:text-lg text-white uppercase tracking-wider">{event.highlight}</span>
                    </div>
                 )}

                 {/* RECORRÊNCIA / FREQUÊNCIA */}
                 <div>
                    <span className="block text-[11px] font-bold uppercase tracking-widest text-gray-500 mb-1">RECORRÊNCIA NA AGENDA</span>
                    <span className="font-barlow text-sm md:text-base text-gray-300 uppercase tracking-widest font-semibold" style={{ color: event.color || '#ff4d00' }}>{frequencyText}</span>
                 </div>

                 {/* HASHTAGS / REFERÊNCIAS */}
                 {(event.hashtags || event.tags) && (
                    <div>
                       <span className="block text-[11px] font-bold uppercase tracking-widest text-gray-500 mb-2">REFERÊNCIAS FETICHISTAS</span>
                       <div className="flex flex-wrap gap-2">
                          {(event.hashtags || event.tags || '').replace(/,/g, ' ').split(' ').filter(Boolean).map((t: string, idx: number) => {
                             const cleanTag = t.startsWith('#') ? t : `#${t}`;
                             return (
                                <span key={idx} className="font-mono text-xs px-2.5 py-1 bg-white/5 border border-[#ff4d00]/10 text-gray-400 select-none hover:text-white hover:border-[#ff4d00]/50 transition-colors uppercase tracking-wider">
                                   {cleanTag}
                                </span>
                             );
                          })}
                       </div>
                    </div>
                 )}
              </div>
           </div>

           {/* DESCRIÇÃO DESTA FESTA */}
           {event.description && (
              <div className="border-t border-white/10 pt-6 mt-2 flex flex-col gap-2">
                 <span className="block text-[11px] font-bold uppercase tracking-widest text-[#ff4d00]" style={{ color: event.color || '#ff4d00' }}>SOBRE ESTA NOITE</span>
                 <p className="font-barlow text-gray-300 text-sm md:text-base leading-relaxed whitespace-pre-wrap">
                    {event.description}
                 </p>
              </div>
           )}
        </div>

        {/* Row 1: Included & Separated */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Incluso */}
          <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden group hover:border-[#ff4d00]/30 transition-colors shadow-2xl">
            <div className="flex items-center gap-3 mb-6">
               <Check size={28} weight="bold" className="text-[#ff4d00]" />
               <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">Incluso no Valor</h3>
            </div>
            <ul className="flex flex-col gap-4 font-barlow text-gray-400 text-sm md:text-base">
              {eventConfig?.includedList?.split(/\\n|\n/).map((i: string) => i.trim()).filter(Boolean).map((item: string, idx: number) => (
                <li key={idx} className="flex items-start gap-3"><Check size={20} className="text-[#ff4d00] shrink-0 mt-0.5" /> {item}</li>
              ))}
            </ul>
          </div>
          
          {/* Pago à Parte */}
          <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden group hover:border-[#ff4d00]/30 transition-colors shadow-2xl">
            <div className="flex items-center gap-3 mb-6">
               <Plus size={28} weight="bold" className="text-[#ff4d00]" />
               <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">Pago à parte</h3>
            </div>
            <ul className="flex flex-col gap-4 font-barlow text-gray-400 text-sm md:text-base">
              {eventConfig?.notIncludedList?.split(/\\n|\n/).map((i: string) => i.trim()).filter(Boolean).map((item: string, idx: number) => (
                <li key={idx} className="flex items-start gap-3"><Plus size={20} className="text-[#ff4d00] shrink-0 mt-0.5" /> {item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Checkout Section CTA */}
        <div id="checkout-section" className="bg-black border border-[#ff4d00] p-4 md:p-8 flex flex-col relative shadow-[0_0_30px_rgba(255,77,0,0.15)] scroll-m-24 mt-2 md:mt-4 mb-4">
          
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-8 h-full">
            
            <div className="flex flex-col gap-2 w-full md:w-3/5">
              <span className="font-barlow text-gray-400 italic text-sm text-center md:text-left">{eventConfig?.ticketBlockText || 'Tipo de ingresso'}</span>
              <h2 className="font-oswald text-2xl md:text-4xl text-[#ff4d00] font-bold uppercase tracking-wide text-center md:text-left">{eventConfig?.ticketBlockTitle || 'Entrada Antecipada'}</h2>
              <ul className="text-gray-400 font-barlow text-xs md:text-sm mt-1 md:mt-3 flex flex-col gap-1 md:gap-1.5 italic w-full text-center md:text-left">
                {eventConfig?.ticketRulesList?.split(/\\n|\n/).map((i: string) => i.trim()).filter(Boolean).map((rule: string, rIdx: number) => (
                  <li key={rIdx}>• {rule}</li>
                ))}
              </ul>
              {eventConfig?.ticketAuxText && (
                <p className="text-gray-500 font-barlow text-[11px] md:text-xs mt-2 italic text-center md:text-left">
                  {eventConfig.ticketAuxText}
                </p>
              )}
            </div>

            <div className="flex flex-col items-center md:items-end justify-center w-full md:w-2/5 gap-3 border-t border-[#ff4d00]/30 pt-6 md:border-t-0 md:pt-0 mt-4 md:mt-0">
               <span className="font-barlow text-gray-400 italic text-sm w-full text-center md:text-right hidden md:block">Preço</span>
               <div className="flex items-center md:items-end justify-center md:justify-end gap-2 flex-wrap w-full mb-6 md:mb-4">
                  <span className="font-oswald text-2xl md:text-4xl text-[#ff4d00] font-bold">R$ {Number(event.priceAdvance || 0).toFixed(2).replace('.', ',')}</span>
                  <span className="font-barlow text-gray-400 text-xs md:text-lg pb-0.5 md:pb-1">+ taxa R$ {(Number(event.priceAdvance || 0) * (adminFee / 100)).toFixed(2).replace('.', ',')}</span>
               </div>
               
               <Button 
                 variant="primary"
                 fullWidth
                 size="lg"
                 className="py-4 text-xl shadow-lg"
                 disabled={checkoutLoading}
                 onClick={handleCheckout}
               >
                 {checkoutLoading ? 'Processando...' : 'COMPRAR AGORA'}
               </Button>
            </div>
          </div>
        </div>

        {/* Structure */}
        <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden shadow-2xl">
          <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
             <i className="ph ph-buildings text-3xl text-[#ff4d00]"></i>
             <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">Estrutura do Clube</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 font-barlow text-gray-400 text-sm md:text-base">
             {eventConfig?.structureList?.split(/\\n|\n/).map((i: string) => i.trim()).filter(Boolean).map((item: string, idx: number) => (
               <div key={idx} className="flex items-center gap-3 bg-white/5 p-3 rounded-sm"><span className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#ff4d00]"></span> {item}</div>
             ))}
          </div>
        </div>

        {/* Buttons: Members & Rules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
           {/* Members Button */}
           <Link to="/membros" className="w-full flex items-center justify-center gap-3 border border-[#ff4d00]/30 hover:border-[#ff4d00] bg-[#ff4d00]/5 hover:bg-[#ff4d00] text-[#ff4d00] hover:text-black font-alfa py-5 uppercase tracking-widest transition-all duration-300 shadow-lg">
              <i className="ph ph-star text-2xl"></i> Vantagens de Membros
           </Link>
           {/* Rules Button */}
           <Link to="/regras" className="w-full flex items-center justify-center gap-3 border border-[#ff4d00]/30 hover:border-[#ff4d00] bg-[#ff4d00]/5 hover:bg-[#ff4d00] text-[#ff4d00] hover:text-black font-alfa py-5 uppercase tracking-widest transition-all duration-300 shadow-lg">
              <i className="ph ph-scroll text-2xl"></i> Ler Regras do Clube
           </Link>
        </div>

        {/* Location & Notices Container */}
        <div className="flex flex-col gap-6 mt-4">
          {/* Location */}
          <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden shadow-2xl">
            <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
               <MapPin size={28} weight="bold" className="text-[#ff4d00]" />
               <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">Onde Estamos</h3>
            </div>
            <div className="grid grid-cols-1 font-barlow text-gray-400 text-sm md:text-base">
               <div className="flex items-center gap-3 bg-white/5 p-3 rounded-sm">
                  <span className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#ff4d00]"></span> 
                  <span><strong className="text-white">Rua Rio Grande, 33</strong> - Vila Mariana (8 min a pé do Metrô Ana Rosa)</span>
               </div>
            </div>
          </div>

          {/* Notices */}
          <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden shadow-2xl">
            <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
               <Info size={28} weight="bold" className="text-[#ff4d00]" />
               <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">Avisos Importantes</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 font-barlow text-gray-400 text-sm md:text-base">
               {eventConfig?.noticesList?.split(/\\n|\n/).map((i: string) => i.trim()).filter(Boolean).map((item: string, idx: number) => (
                 <div key={idx} className="flex items-center gap-3 bg-white/5 p-3 rounded-sm"><span className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#ff4d00]"></span> {item}</div>
               ))}
            </div>
          </div>
        </div>

        {/* Restrictions */}
        <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden shadow-2xl mt-2">
          <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
             <i className="ph ph-warning-circle text-3xl text-[#ff4d00]"></i>
             <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">Restrições do Clube</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-barlow text-gray-300 text-sm md:text-base">
             {eventConfig?.restrictionsList?.split(/\\n|\n/).map((i: string) => i.trim()).filter(Boolean).map((item: string, idx: number) => (
               <div key={idx} className="flex items-start gap-4 bg-white/5 p-4 rounded-sm hover:bg-white/10 transition-colors">
                  <span className="w-1.5 h-1.5 shrink-0 mt-2 rounded-full bg-[#ff4d00] shadow-[0_0_8px_rgba(255,77,0,0.8)]"></span> 
                  <p dangerouslySetInnerHTML={{ __html: item.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>') }}></p>
               </div>
             ))}
          </div>
        </div>

        {/* Modals & Popups */}
        <CheckoutModal 
          isOpen={isCheckoutModalOpen} 
          onClose={handleCheckoutClose} 
          itemData={checkoutItemData} 
        />
        
      </section>
    </div>
  );
}

export default EventDetails;
