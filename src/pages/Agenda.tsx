import React, { useState, useEffect, useRef } from 'react';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { CaretLeft, CaretRight, Info, CalendarBlank } from '@phosphor-icons/react';
import { Button } from '../components/ui/Button';
import { motion } from 'motion/react';
import { collection, query, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useNavigate } from 'react-router-dom';
import { SEO } from '../components/seo/SEO';
import { useTranslation } from '../contexts/LanguageContext';
import { sanitizeImageUrl } from '../utils/imageUtils';

const MONTH_NAMES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export function Agenda() {
  const navigate = useNavigate();
  const dragRef = useRef(false);
  const [currentDate, setCurrentDate] = useState(new Date(2026, 3, 1));
  const [chunks, setChunks] = useState<any[][]>([]);
  const [currentChunk, setCurrentChunk] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [rawFirebaseEvents, setRawFirebaseEvents] = useState<any[]>([]);
  const { translateList, t } = useTranslation();
  const firebaseEvents = translateList(rawFirebaseEvents, ['title', 'description', 'highlight', 'infoFrequencia', 'dressCode']);
  const [loading, setLoading] = useState(true);
  const [errorObj, setErrorObj] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [config, setConfig] = useState<any>({});

  useEffect(() => {
    async function fetchEvents() {
      try {
        const docRef = doc(db, 'settings', 'event_details');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setConfig(docSnap.data());
        }

        const q = query(collection(db, 'events'));
        const querySnapshot = await getDocs(q);
        const fetched = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setRawFirebaseEvents(fetched);
        setErrorObj(null);
      } catch (e: any) {
        console.error("Eventos não carregados do Firestore:", e);
        setErrorObj(e.message || "Eventos não carregados do Firestore");
        setRawFirebaseEvents([]);
      } finally {
        setLoading(false);
      }
    }
    fetchEvents();
  }, []);

  useEffect(() => {
    const now = new Date();
    setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1));

    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();

  const getEventForDate = (date: Date) => {
    // Treat date as local noon to avoid timezone issues. The Agenda components create dt like:
    // dt = new Date(actualY, actualM, d, 12, 0, 0)
    
    // YYYY-MM-DD
    const pad = (n: number) => n.toString().padStart(2, '0');
    const dStr = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    
    const dayOfWeek = date.getDay().toString(); // 0-6
    const weekOfMonth = Math.ceil(date.getDate() / 7).toString(); // 1-5
    
    let filteredEvents = firebaseEvents;
    if (searchTerm.trim() !== '') {
        const term = searchTerm.toLowerCase();
        filteredEvents = firebaseEvents.filter(e => 
           (e.title && e.title.toLowerCase().includes(term)) ||
           (e.hashtags && e.hashtags.toLowerCase().includes(term)) ||
           (e.tags && e.tags.toLowerCase().includes(term)) ||
           (e.theme && e.theme.toLowerCase().includes(term))
        );
    }
    
    // Priority 1: Data Específica (especial)
    const exactMatch = filteredEvents.find(e => e.frequencyType === 'especial' && e.specificDate === dStr);
    
    // Priority 2: selectedDates explicitly matches
    const explicitDateMatch = exactMatch ? null : filteredEvents.find(e => {
       if (Array.isArray(e.selectedDates) && e.selectedDates.length > 0) {
           return e.selectedDates.includes(dStr);
       }
       return false;
    });

    // Fallback: Check if it's the old format (e.date === dStr)
    const oldMatch = (exactMatch || explicitDateMatch) ? null : filteredEvents.find(e => e.date === dStr);

    // Fallback for missing explicit selectedDates (semanal / mensal)
    const recurrenceMatch = (exactMatch || explicitDateMatch || oldMatch) ? null : filteredEvents.find(e => {
        if (!Array.isArray(e.selectedDates) || e.selectedDates.length === 0) {
            if (e.frequencyType === 'semanal') {
                return String(e.dayOfWeek) === String(dayOfWeek);
            }
            if (e.frequencyType === 'mensal') {
                const weekArr = Array.isArray(e.weekOfMonth) ? e.weekOfMonth : [String(e.weekOfMonth)];
                return String(e.dayOfWeek) === String(dayOfWeek) && weekArr.includes(String(weekOfMonth));
            }
        }
        return false;
    });

    const match = exactMatch || explicitDateMatch || oldMatch || recurrenceMatch;
    if (match) {
        const enriched = { ...match };
        
        const year = date.getFullYear();
        const month = date.getMonth();
        const day = date.getDate();

        const pad = (n: number) => n.toString().padStart(2, '0');
        const mStr = pad(month + 1);
        const dStrPad = pad(day);
        const dateStrPadded = `${year}-${mStr}-${dStrPad}`;
        const dateStrNoPad = `${year}-${month + 1}-${day}`;
        const mdPadded = `${mStr}-${dStrPad}`;
        const mdNoPad = `${month + 1}-${day}`;

        // 1. Specific image for date (dateImages)
        let dateSpecificImg = undefined;
        if (enriched.dateImages && typeof enriched.dateImages === 'object') {
            dateSpecificImg = enriched.dateImages[dateStrPadded] || 
                              enriched.dateImages[dateStrNoPad] || 
                              enriched.dateImages[mdPadded] || 
                              enriched.dateImages[mdNoPad];
        }

        if (dateSpecificImg && typeof dateSpecificImg === 'string' && dateSpecificImg.trim()) {
            enriched.imageUrl = sanitizeImageUrl(dateSpecificImg.trim());
            enriched.img = enriched.imageUrl;
            enriched.image = enriched.imageUrl;
        } else {
            // 2. Resolve Tag
            let editionTag = '';
            if (enriched.dateTags && typeof enriched.dateTags === 'object') {
                editionTag = enriched.dateTags[dateStrPadded] || 
                             enriched.dateTags[dateStrNoPad] || 
                             enriched.dateTags[mdPadded] || 
                             enriched.dateTags[mdNoPad] || '';
            }
            if (!editionTag && enriched.editionTag) editionTag = String(enriched.editionTag);
            if (!editionTag && Array.isArray(enriched.tags) && enriched.tags.length > 0) editionTag = enriched.tags.join(' ');
            if (!editionTag && typeof enriched.tags === 'string') editionTag = enriched.tags;
            if (!editionTag && (window as any).EDITION_TAGS) {
                editionTag = (window as any).EDITION_TAGS[mdNoPad] || (window as any).EDITION_TAGS[mdPadded] || '';
            }

            // 3. Tag-to-Image mapping (thematic editions)
            let tagImg = '';
            if (editionTag) {
                const tagLower = editionTag.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                if (tagLower.includes('malhado') || tagLower.includes('hardplay') || tagLower.includes('musculo') || tagLower.includes('fit')) {
                    tagImg = '/images/@rgbarclub-agenda-hardplay.webp';
                } else if (tagLower.includes('executivo') || tagLower.includes('hunter')) {
                    tagImg = '/images/@rgbarclub-agenda-thehunters.webp';
                } else if (tagLower.includes('gang')) {
                    tagImg = '/images/@rgbarclub-agenda-gangbang.webp';
                } else if (tagLower.includes('blind')) {
                    tagImg = '/images/@rgbarclub-agenda-blindcontrol.webp';
                } else if (tagLower.includes('feet') || tagLower.includes('pes') || tagLower.includes('foot') || tagLower.includes('piss')) {
                    if ((enriched.title || '').toLowerCase().includes('piss')) {
                        tagImg = '/images/@rgbarclub-agenda-pissparty.webp';
                    }
                } else if (tagLower.includes('leather')) {
                    tagImg = '/media/wix_1781725028457_0pxwef.jpeg';
                }
            }

            const baseImg = tagImg || enriched.imageUrl || enriched.socialShareImage || enriched.img || enriched.image;
            enriched.imageUrl = sanitizeImageUrl(baseImg);
            enriched.img = enriched.imageUrl;
            enriched.image = enriched.imageUrl;
        }

        return enriched;
    }

    return null;
  };

  useEffect(() => {
    if (isMobile) {
      if(loading) return;
      const evs: any[] = [];
      const today = new Date();
      today.setHours(0,0,0,0);

      for (let m = currentMonth; m <= currentMonth + 2; m++) {
        let actualM = m % 12;
        let actualY = currentYear + Math.floor(m / 12);
        
        const daysInM = new Date(actualY, actualM + 1, 0).getDate();
        for (let d = 1; d <= daysInM; d++) {
          const dt = new Date(actualY, actualM, d, 12, 0, 0); // adjust time to avoid timezone offset issues
          
          if (dt >= today) {
             const ev = getEventForDate(dt);
             if (ev) evs.push({...ev, _date: dt});
          }
        }
      }

      // Group by chunks of 5 events instead of by week
      const evsWithActualEvents = evs.filter((item: any) => {
         const dt = new Date(item._date.getFullYear(), item._date.getMonth(), item._date.getDate(), 12, 0, 0);
         return getEventForDate(dt) != null;
      });

      // Sort chronologically
      evsWithActualEvents.sort((a: any, b: any) => {
          const dA = new Date(a._date.getFullYear(), a._date.getMonth(), a._date.getDate(), 0, 0, 0).getTime();
          const dB = new Date(b._date.getFullYear(), b._date.getMonth(), b._date.getDate(), 0, 0, 0).getTime();
          return dA - dB;
      });

      // Show past events at the end or keep them chronological? The previous logic sorted today first, then future, then past. Let's keep that logic for sorting before chunking if desired, or simpler: just chronological.
      // Retaining original sort logic from renderMobileChunks:
      evsWithActualEvents.sort((a: any, b: any) => {
          const dA = new Date(a._date.getFullYear(), a._date.getMonth(), a._date.getDate(), 0, 0, 0).getTime();
          const dB = new Date(b._date.getFullYear(), b._date.getMonth(), b._date.getDate(), 0, 0, 0).getTime();
          const t = today.getTime();
          
          const isAToday = dA === t;
          const isBToday = dB === t;
          if (isAToday) return -1;
          if (isBToday) return 1;

          const isAPast = dA < t;
          const isBPast = dB < t;
          
          if (isAPast && !isBPast) return 1; // past goes to bottom
          if (!isAPast && isBPast) return -1;

          return dA - dB; // sort chronologically otherwise
      });

      const ch = [];
      for (let i = 0; i < evsWithActualEvents.length; i += 5) {
          ch.push(evsWithActualEvents.slice(i, i + 5));
      }

      setChunks(ch);
      setCurrentChunk(0);
    }
  }, [isMobile, currentMonth, currentYear, firebaseEvents, loading]);

  const changeMonth = (dir: number) => {
    if (isMobile) {
      const next = currentChunk + dir;
      if (next >= 0 && next < chunks.length) {
        setCurrentChunk(next);
        window.scrollTo({top: 0, behavior: 'smooth'});
      }
    } else {
      const newD = new Date(currentDate);
      newD.setMonth(newD.getMonth() + dir);
      setCurrentDate(newD);
    }
  };

  const renderCell = (dateObj: Date | null, key: string) => {
    if (!dateObj) {
       return <div key={key} className="p-2 md:p-3 aspect-square bg-[#0a0a0a] border border-white/5"></div>;
    }

    const currentYear = dateObj.getFullYear();
    const currentMonth = dateObj.getMonth();
    const day = dateObj.getDate();

    const dt = new Date(currentYear, currentMonth, day, 12, 0, 0);
    const ev = getEventForDate(dt);
    
    const today = new Date();
    today.setHours(0,0,0,0);
    const dtMidnight = new Date(currentYear, currentMonth, day, 0, 0, 0);
    const isPast = dtMidnight < today;
    const isToday = dtMidnight.getTime() === today.getTime();

    let color = ev && ev.color ? ev.color : '#ff4d00';
    let wrapperClass = "calendar-cell p-0 md:aspect-square flex flex-col justify-between group relative overflow-hidden bg-[#050505] transition-all";
    
    const wrapperStyle: React.CSSProperties = {
       borderColor: ev ? (isPast ? `${color}40` : color) : 'rgba(255, 255, 255, 0.08)',
       borderWidth: ev ? (isToday ? '2px' : '1px') : '0.5px',
       borderStyle: 'solid',
       boxShadow: ev && isToday ? `0 0 16px ${color}60` : undefined
    };

    if (isToday) {
       wrapperClass += ` scale-[1.02] z-10`;
    }

    if (isMobile) {
       wrapperClass += " h-[280px] object-cover mb-4";
    }

    const cellContent = ev ? (
      <>
        <div className="absolute inset-0 z-0 overflow-hidden">
           <img 
             src={sanitizeImageUrl(ev.imageUrl)} 
             alt={ev.title}
             onError={(e) => {
               const fallback = ev.socialShareImage || '/images/@rgbarclub-geral-logo.webp';
               if (e.currentTarget.src !== fallback) {
                 e.currentTarget.src = fallback;
               }
             }}
             className="w-full h-full object-cover filter grayscale brightness-50 group-hover:grayscale-0 group-hover:brightness-75 transition-all duration-500"
           />
           <div className="absolute inset-0 opacity-20 group-hover:opacity-40 mix-blend-color" style={{backgroundColor: color}}></div>
           <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/20"></div>
        </div>
        
        {isPast && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60">
             <span className="text-white/40 px-3 py-1 text-[10px] md:text-xs font-barlow uppercase tracking-wider">Encerrado</span>
          </div>
        )}

        <div className="absolute top-0 left-0 w-full p-2 z-10 flex flex-col gap-1 items-start">
          {(() => {
            let activeTag = null;
            const pad = (n: number) => n.toString().padStart(2, '0');
            const dStr = `${currentYear}-${pad(currentMonth + 1)}-${pad(day)}`;
            
            if (ev.dateTags) {
               activeTag = ev.dateTags[dStr] || ev.dateTags[`${dStr}`];
               if (!activeTag) {
                   // Fallback for missing zero paddings just in case
                   const dStr2 = `${currentYear}-${currentMonth + 1}-${day}`;
                   activeTag = ev.dateTags[dStr2];
               }
               if (typeof activeTag === 'string') activeTag = activeTag.trim();
               if (activeTag === '') activeTag = null;
            }
            
            if (activeTag) {
               const tagLabel = Array.isArray(activeTag) ? activeTag.join(', ') : activeTag;
               return (
                 <span className="bg-black/60 text-white border text-[9px] md:text-[10px] px-2 py-0.5 uppercase font-oswald tracking-widest truncate max-w-full whitespace-nowrap" style={{borderColor: color, borderWidth: '0.5px'}}>
                   {tagLabel}
                 </span>
               );
            }
            return null;
          })()}
        </div>

        <div className="absolute top-2 right-2 flex flex-col items-end z-10 drop-shadow-md">
           {isToday ? (
             <div className="w-10 h-10 md:w-9 md:h-9 rounded-full flex items-center justify-center shadow-lg bg-[#ff4d00]">
               <span className="text-[20px] md:text-[18px] font-bold leading-none text-white">{day}</span>
             </div>
           ) : (
             <div className="relative flex items-center justify-center text-white mr-1 mt-1">
                <span className="relative z-10 text-[32px] md:text-[24px] font-bold opacity-90">{day}</span>
             </div>
           )}
        </div>

        <div className="relative z-10 flex flex-col items-center justify-end h-full p-2 md:p-3 pb-2 text-center w-full mt-auto bg-gradient-to-t from-black/90 via-black/40 to-transparent">
           <h4 className="font-oswald text-[22px] md:text-[16px] font-semibold uppercase leading-tight mb-2 max-w-[95%] truncate drop-shadow-sm whitespace-nowrap" style={{color: color}}>{ev.emoji ? `${ev.emoji} ` : ''}{ev.title}</h4>
           {!isPast && (
              <div className="w-full mt-1.5 py-1.5 md:py-1 px-2.5 font-oswald uppercase tracking-[0.16em] text-[11px] md:text-[10px] font-medium transition-all duration-300 shadow-sm bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-none border-0 flex items-center justify-center gap-1.5 group/btn">
                 <span className="text-gray-300 group-hover/btn:text-white transition-colors pointer-events-none drop-shadow-sm">Saiba Mais</span>
                 <span className="text-gray-400 group-hover/btn:text-white transition-all duration-300 transform group-hover/btn:translate-x-1 pointer-events-none text-[12px] leading-none">&rarr;</span>
              </div>
           )}
        </div>
      </>
    ) : (
      <div className="flex flex-col items-center justify-center w-full h-full p-2 text-[#444] opacity-50 relative pointer-events-none">
        <div className="absolute top-2 left-2 font-oswald text-xs">{dtMidnight.getDate()}</div>
        <CalendarBlank size={24} weight="light" className="mb-1" />
      </div>
    );

    const pad = (n: number) => n.toString().padStart(2, '0');
    const dStr = `${currentYear}-${pad(currentMonth + 1)}-${pad(day)}`;

    const handleEventClick = (e: React.MouseEvent) => {
        if (dragRef.current) return;
        if (ev && !isPast) {
            const weekDays = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
            const d = new Date(currentYear, currentMonth, day);
            const dow = weekDays[d.getDay()];
            const yearStr = currentYear.toString();
            const monthStr = pad(currentMonth+1);
            const dayStr = pad(day);
            const cleanTitle = ev.title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
            const slug = `${cleanTitle}${dow}${yearStr}${monthStr}${dayStr}`;
            navigate(`/agenda/evento/${slug}`);
        }
    };

    if (ev && !isPast) {
       return (
           <div 
               key={key} 
               onClick={handleEventClick}
               className={wrapperClass + ' cursor-pointer'} 
               style={wrapperStyle}
           >
               {cellContent}
           </div>
       );
    }

    return (
       <div 
           key={key} 
           className={wrapperClass} 
           style={wrapperStyle}
       >
           {cellContent}
       </div>
    );
  };

  const handleDragEnd = (event: any, info: any) => {
    if (info.offset.x < -50) changeMonth(1); 
    if (info.offset.x > 50) changeMonth(-1); 
  };

  const renderMobileChunks = () => {
     if (loading) return <div className="text-center py-20 text-[#ff4d00] font-oswald animate-pulse">CARREGANDO...</div>;
     const ch = chunks[currentChunk];
     if (!ch || ch.length === 0) return <div className="text-center py-20 text-rg-muted">Nenhum evento neste período.</div>;
     
     return (
       <motion.div 
         drag="x" 
         dragConstraints={{ left: 0, right: 0 }} 
         dragElastic={0.2}
         onDragStart={() => dragRef.current = true}
         onDragEnd={(e, info) => {
             setTimeout(() => { dragRef.current = false; }, 50);
             handleDragEnd(e, info);
         }}
         className="flex flex-col gap-4 touch-pan-y"
       >
         <div className="text-center text-xs text-gray-500 mb-2 mt-2 font-oswald uppercase flex items-center justify-center gap-2">
           <CaretLeft size={12} /> Deslize para navegar pelos eventos <CaretRight size={12} />
         </div>
         {ch.map((ev: any, i: number) => (
           renderCell(ev._date, `mc-${currentChunk}-${i}`)
         ))}
       </motion.div>
     );
  };

  const renderGrid = () => {
    if (loading) {
       return <div className="text-center py-20 text-[#ff4d00] font-oswald w-full flex items-center justify-center animate-pulse">CARREGANDO AGENDA...</div>;
    }
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    
    const cells = [];
    for (let i = 0; i < firstDay; i++) {
       cells.push(renderCell(null, `empty-${currentMonth}-${i}`));
    }
    for (let d = 1; d <= daysInMonth; d++) {
       cells.push(renderCell(new Date(currentYear, currentMonth, d), `day-${currentMonth}-${d}`));
    }

    return (
       <div className="grid grid-cols-7 w-full border border-[#ff4d00]/20 bg-[#0a0a0a] p-1 gap-1">
         {['DOM','SEG','TER','QUA','QUI','SEX','SÁB'].map(wk => (
           <div key={wk} className="text-center font-oswald text-[#ff4d00] py-3 text-sm md:text-base uppercase tracking-widest border-b border-[#ff4d00]/20">
             {wk}
           </div>
         ))}
         {cells}
       </div>
    );
  };

  const mobileDateLabel = isMobile && chunks[currentChunk]?.length > 0 
    ? (chunks[currentChunk][0] as any)._date 
    : currentDate;

  const titleStr = `${t(MONTH_NAMES[mobileDateLabel.getMonth()])} ${mobileDateLabel.getFullYear()}`;

  const fadeUpVariant = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.175, 0.885, 0.32, 1.275] } }
  };

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      <SEO 
         title={config.seoTitle || "Agenda"} 
         description={config.seoDescription || "Confira a agenda completa de eventos e festas do RG Bar Club."}
         keywords={config.seoKeywords}
         image={config.seoImage}
         ogTitle={config.ogTitle}
         noindex={config?.seoNoindex || false}
         ogDescription={config.ogDescription}
      />
      
      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col items-center gap-8 min-h-screen">
         <PromoBannerRenderer page="agenda" position="top" />
         {/* Controls and Title */}
         <div className="flex justify-between items-center w-full relative z-30">
            <button onClick={() => changeMonth(-1)} className="flex items-center justify-center p-3 md:px-3 md:py-2 bg-transparent border border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00]/10 rounded-sm transition-colors cursor-pointer">
               <CaretLeft className="w-6 h-6 md:w-5 md:h-5" />
            </button>

            <div className="flex flex-col items-center flex-grow overflow-hidden">
               <h2 className="text-[#ff4d00] uppercase font-oswald tracking-widest m-0 text-center leading-none text-[28px] md:text-3xl whitespace-nowrap">
                 {titleStr}
               </h2>
            </div>

            <button onClick={() => changeMonth(1)} className="flex items-center justify-center p-3 md:px-3 md:py-2 bg-transparent border border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00]/10 rounded-sm transition-colors cursor-pointer">
               <CaretRight className="w-6 h-6 md:w-5 md:h-5" />
            </button>
         </div>

         {/* Content */}
         <div className="w-full pointer-events-auto py-2 md:py-6 relative z-10">
           {errorObj && (
              <div className="bg-red-500/10 border border-red-500 text-red-500 font-oswald text-center p-4 mb-8">
                 {errorObj}
              </div>
           )}
           {isMobile ? renderMobileChunks() : renderGrid()}
            <PromoBannerRenderer page="agenda" position="bottom" />
         </div>
      </div>
    </div>
  );
}
