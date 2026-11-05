import React, { useState, useMemo, useEffect } from 'react';
import { Fire, Clock, Users, CalendarBlank } from '@phosphor-icons/react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface DayData {
  time: string;
  lotacao: number; // Porcentagem (ex: 30 para 30%)
  vibe: string;
}

interface DaySchedule {
  key: string;
  label: string;
  shortLabel: string;
  isOpen: boolean;
  event: string;
  hours: string;
  peakHour: string;
  description: string;
  bars: DayData[];
}

const DEFAULT_SCHEDULE_DATA: DaySchedule[] = [
  {
    key: 'domingo',
    label: 'Domingo',
    shortLabel: 'Dom',
    isOpen: true,
    event: '⛓️ HARD PLAY (BDSM, Dominação & Fetiche)',
    hours: '18h às 23h (Entrada até 22h)',
    peakHour: 'Pico às 20h (30% de lotação)',
    description: 'Noite dedicada aos admiradores do universo BDSM, fetiche masculino, amarras, cruzes e vivências consensuais.',
    bars: [
      { time: '17h', lotacao: 5,  vibe: '✨ Aquecimento' },
      { time: '18h', lotacao: 10, vibe: '🔥 Começou a animação' },
      { time: '19h', lotacao: 20, vibe: '🥵 Tá esquentando' },
      { time: '20h', lotacao: 30, vibe: '🌋 Tá fervendo (Pico)' },
      { time: '21h', lotacao: 20, vibe: '💥 Clima super quente' },
      { time: '22h', lotacao: 15, vibe: '🌡️ Temperatura alta' },
      { time: '23h', lotacao: 5,  vibe: '👋 Encerramento da noite' }
    ]
  },
  {
    key: 'segunda',
    label: 'Segunda',
    shortLabel: 'Seg',
    isOpen: false,
    event: 'CLUBE FECHADO',
    hours: 'Fechado',
    peakHour: 'Sem funcionamento',
    description: 'Dia reservado para descanso da equipe, higienização hospitalar rigorosa e manutenção preventiva.',
    bars: []
  },
  {
    key: 'terça',
    label: 'Terça',
    shortLabel: 'Ter',
    isOpen: false,
    event: 'CLUBE FECHADO',
    hours: 'Fechado',
    peakHour: 'Sem funcionamento',
    description: 'Higienização profunda, manutenção de climatização e preparação dos 4 pavimentos para a reabertura na quarta.',
    bars: []
  },
  {
    key: 'quarta',
    label: 'Quarta',
    shortLabel: 'Qua',
    isOpen: true,
    event: '🔥 HOT ROUND (Executivos & Discretos)',
    hours: '18h às 23h (Entrada até 22h)',
    peakHour: 'Pico às 20h (30% de lotação)',
    description: 'O clássico after-work do clube. Homens casados, comerciantes, engravatados e discretos logo após o expediente.',
    bars: [
      { time: '17h', lotacao: 5,  vibe: '✨ Aquecimento' },
      { time: '18h', lotacao: 10, vibe: '🔥 Começou a animação' },
      { time: '19h', lotacao: 20, vibe: '🥵 Tá esquentando' },
      { time: '20h', lotacao: 30, vibe: '🌋 Tá fervendo (Pico)' },
      { time: '21h', lotacao: 25, vibe: '💥 Pegando fogo' },
      { time: '22h', lotacao: 15, vibe: '🌡️ Temperatura alta' },
      { time: '23h', lotacao: 5,  vibe: '👋 Encerramento da noite' }
    ]
  },
  {
    key: 'quinta',
    label: 'Quinta',
    shortLabel: 'Qui',
    isOpen: true,
    event: '💪 STANK GEAR & FEET SNIFFER',
    hours: '18h às 23h (Entrada até 22h)',
    peakHour: 'Pico às 21h (30% de lotação)',
    description: 'Sportswear, suor viril, aromas corporais, a tradicional troca de cuecas e fetiches por pés.',
    bars: [
      { time: '17h', lotacao: 5,  vibe: '✨ Aquecimento' },
      { time: '18h', lotacao: 10, vibe: '🔥 Começou a animação' },
      { time: '19h', lotacao: 15, vibe: '🌡️ Temperatura aumentou' },
      { time: '20h', lotacao: 25, vibe: '🥵 Tá quente o negócio' },
      { time: '21h', lotacao: 30, vibe: '🌋 Tá fervendo (Pico)' },
      { time: '22h', lotacao: 15, vibe: '💥 Clima segue quente' },
      { time: '23h', lotacao: 5,  vibe: '👋 Encerramento da noite' }
    ]
  },
  {
    key: 'sexta',
    label: 'Sexta',
    shortLabel: 'Sex',
    isOpen: true,
    event: '🖤 NOITES TEMÁTICAS DE SEXTA',
    hours: '18h às 23h (Entrada até 22h)',
    peakHour: 'Pico às 21h (30% de lotação)',
    description: 'Full Fisters (1ª), Blind Control (2ª), Leather Code (3ª), Big Bears (4ª) e The Hunters (5ª).',
    bars: [
      { time: '17h', lotacao: 5,  vibe: '✨ Aquecimento' },
      { time: '18h', lotacao: 10, vibe: '🔥 Começou a animação' },
      { time: '19h', lotacao: 15, vibe: '🌡️ Temperatura aumentou' },
      { time: '20h', lotacao: 20, vibe: '🥵 Tá quente o negócio' },
      { time: '21h', lotacao: 30, vibe: '🌋 Tá fervendo (Pico)' },
      { time: '22h', lotacao: 20, vibe: '💥 Clima super quente' },
      { time: '23h', lotacao: 10, vibe: '👋 Encerramento da noite' }
    ]
  },
  {
    key: 'sábado',
    label: 'Sábado',
    shortLabel: 'Sáb',
    isOpen: true,
    event: '⚡ NOITE PRINCIPAL ESTENDIDA (18h às 02h)',
    hours: '18h às 02h (Entrada até 01h)',
    peakHour: 'Pico às 21h e 22h (30% de lotação)',
    description: 'Horny Gang (1º), Piss Party (2º), Fisting Night (3º), Pig Rush (4º) e Novatos (5º). Noite estendida com energia máxima até 02:00!',
    bars: [
      { time: '18h', lotacao: 5,  vibe: '✨ Início da noite' },
      { time: '19h', lotacao: 10, vibe: '🔥 Começou a animação' },
      { time: '20h', lotacao: 20, vibe: '🌡️ Temperatura aumentou' },
      { time: '21h', lotacao: 30, vibe: '🌋 Tá fervendo (Pico)' },
      { time: '22h', lotacao: 30, vibe: '🌋 Auge da lotação' },
      { time: '23h', lotacao: 20, vibe: '💥 Pista pegando fogo' },
      { time: '00h', lotacao: 15, vibe: '✨ Madrugada aquecida' },
      { time: '01h', lotacao: 10, vibe: '🔥 Clima de saideira' },
      { time: '02h', lotacao: 5,  vibe: '🔒 Encerramento' }
    ]
  }
];

export function ClubFrequencyChart() {
  const todayKey = useMemo(() => {
    try {
      const weekday = new Intl.DateTimeFormat('pt-BR', {
        weekday: 'long',
        timeZone: 'America/Sao_Paulo'
      }).format(new Date()).toLowerCase().replace('-feira', '').trim();
      return DEFAULT_SCHEDULE_DATA.some(s => s.key === weekday) ? weekday : 'quarta';
    } catch {
      return 'quarta';
    }
  }, []);

  const [activeDay, setActiveDay] = useState<string>(todayKey);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [scheduleData, setScheduleData] = useState<DaySchedule[]>(DEFAULT_SCHEDULE_DATA);

  // Espelhamento com o banco de dados (config/home)
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'config', 'home'), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data?.radarWeeklySchedule) {
          const schedule = data.radarWeeklySchedule;
          setScheduleData((prev) =>
            prev.map((dayItem, idx) => {
              const dayNum = idx === 0 ? 0 : idx; // 0=Dom, 1=Seg, ...
              const customBlocks = schedule[dayNum];
              if (Array.isArray(customBlocks) && customBlocks.length > 0 && dayItem.isOpen) {
                const mappedBars = customBlocks.map((b: any) => ({
                  time: b.start_time || b.time || '',
                  lotacao: b.pct || b.lotacao || 0,
                  vibe: b.vibe || '🔥 Movimento no clube'
                }));
                return { ...dayItem, bars: mappedBars };
              }
              return dayItem;
            })
          );
        }
      }
    }, () => {});

    return () => unsub();
  }, []);

  const currentSchedule = useMemo(() => {
    return scheduleData.find(s => s.key === activeDay) || scheduleData[0];
  }, [activeDay, scheduleData]);

  // Escala máxima de referência
  const maxScale = 35;

  return (
    <div className="w-full my-8 p-5 sm:p-7 rounded-2xl bg-[#090909] border-2 border-[#ff4d00]/30 shadow-[0_4px_30px_rgba(255,77,0,0.18)]">
      {/* Cabeçalho do Gráfico */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-5 border-b border-white/10">
        <div>
          <h3 className="font-oswald font-bold text-xl sm:text-2xl text-white uppercase tracking-wide flex items-center gap-2">
            <Fire size={24} className="text-[#ff4d00]" weight="fill" />
            <span>Frequência de Movimento & Horários de Pico</span>
          </h3>
          <p className="font-barlow text-sm text-gray-400 mt-1">
            Dados oficiais atualizados do radar interativo de presença do RG Bar Club.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 rounded-lg bg-black/60 border border-white/10 text-xs font-oswald uppercase text-gray-300">
          <CalendarBlank size={16} className="text-[#ff4d00]" />
          <span>Fuso Oficial: São Paulo (BRT)</span>
        </div>
      </div>

      {/* Abas com os 7 Dias da Semana */}
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 mb-6">
        {scheduleData.map((day) => {
          const isActive = day.key === activeDay;
          return (
            <button
              key={day.key}
              type="button"
              onClick={() => {
                setActiveDay(day.key);
                setHoveredIndex(null);
              }}
              className={`flex-1 min-w-[70px] py-2.5 sm:py-3 px-2 rounded-lg text-center font-oswald text-xs sm:text-sm uppercase tracking-wider font-bold transition-all duration-200 cursor-pointer select-none border ${
                isActive
                  ? 'bg-[#ff4d00] text-black border-[#ff4d00] shadow-[0_0_15px_rgba(255,77,0,0.5)] scale-[1.02]'
                  : 'bg-black text-[#ff4d00] border-white/15 hover:border-[#ff4d00]/60 hover:text-white'
              }`}
            >
              <span className="hidden sm:inline">{day.label}</span>
              <span className="inline sm:hidden">{day.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Área do Gráfico / Informações */}
      {currentSchedule.isOpen ? (
        <div>
          {/* Card de Resumo do Dia */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 mb-6 rounded-xl bg-black/70 border border-white/10">
            <div className="flex items-center gap-2.5">
              <Users size={20} className="text-[#ff4d00] shrink-0" weight="duotone" />
              <div>
                <span className="block text-[11px] font-oswald uppercase tracking-widest text-gray-400">Evento</span>
                <span className="font-oswald text-xs sm:text-sm text-white uppercase font-bold">{currentSchedule.event}</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock size={20} className="text-[#ff4d00] shrink-0" weight="duotone" />
              <div>
                <span className="block text-[11px] font-oswald uppercase tracking-widest text-gray-400">Horário</span>
                <span className="font-oswald text-xs sm:text-sm text-white">{currentSchedule.hours}</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Fire size={20} className="text-[#ff4d00] shrink-0" weight="fill" />
              <div>
                <span className="block text-[11px] font-oswald uppercase tracking-widest text-gray-400">Auge do Movimento</span>
                <span className="font-oswald text-xs sm:text-sm text-[#ff4d00] font-bold">{currentSchedule.peakHour}</span>
              </div>
            </div>
          </div>

          {/* Área Visual do Gráfico de Barras LARGAS (quase encostando uma na outra) */}
          <div className="relative w-full h-[290px] sm:h-[350px] pt-8 pb-8 px-2 sm:px-4 bg-black/80 rounded-xl border border-white/10 flex items-end justify-between gap-1.5 sm:gap-2.5 select-none">
            {/* Linhas de Grade de Fundo (5%, 15%, 25%, 35%) */}
            <div className="absolute inset-x-0 bottom-8 top-8 pointer-events-none flex flex-col justify-between opacity-15">
              <div className="w-full border-b border-white border-dashed"></div>
              <div className="w-full border-b border-white border-dashed"></div>
              <div className="w-full border-b border-white border-dashed"></div>
              <div className="w-full border-b border-white border-dashed"></div>
            </div>

            {/* Barras Largas do Dia */}
            {currentSchedule.bars.map((bar, idx) => {
              const heightPct = Math.min(100, Math.max(8, (bar.lotacao / maxScale) * 100));
              const isPeak = bar.lotacao >= 27;
              const isHovered = hoveredIndex === idx;

              return (
                <div
                  key={`${bar.time}-${idx}`}
                  className="relative flex-1 flex flex-col items-center h-full justify-end group cursor-pointer px-0.5 sm:px-1"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onClick={() => setHoveredIndex(isHovered ? null : idx)}
                >
                  {/* Tooltip Flutuante */}
                  <div
                    className={`absolute bottom-full mb-2 z-30 transition-all duration-200 pointer-events-none whitespace-nowrap ${
                      isHovered ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2 scale-95'
                    }`}
                  >
                    <div className="px-3 py-1.5 rounded-lg bg-black/95 border border-[#ff4d00] text-center shadow-[0_4px_20px_rgba(0,0,0,0.8)]">
                      <span className="block font-oswald text-xs text-[#ff4d00] uppercase font-bold">
                        {bar.time} • {bar.lotacao}% de Lotação do Clube
                      </span>
                      <span className="block font-barlow text-xs text-white">
                        {bar.vibe}
                      </span>
                    </div>
                  </div>

                  {/* Badge de Pico */}
                  {isPeak && (
                    <span className="absolute -top-6 text-[10px] font-oswald text-[#ff4d00] bg-[#ff4d00]/25 px-2 py-0.5 rounded font-black uppercase tracking-wider animate-pulse border border-[#ff4d00]/40">
                      PICO
                    </span>
                  )}

                  {/* A Barra Grossa / Larga Oficial (quase encostando uma na outra) */}
                  <div
                    className={`w-full rounded-t-md transition-all duration-300 relative ${
                      isHovered
                        ? 'bg-gradient-to-t from-[#ff4d00] to-[#ffaa00] shadow-[0_0_20px_#ff4d00] brightness-125'
                        : isPeak
                        ? 'bg-gradient-to-t from-[#e63e00] to-[#ff5500] shadow-[0_0_15px_rgba(255,77,0,0.6)]'
                        : 'bg-gradient-to-t from-[#cc3d00] to-[#ff4d00]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  >
                    {/* Brilho no topo da barra */}
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-white/60 rounded-t-md" />
                  </div>

                  {/* Rótulo de Horário */}
                  <span
                    className={`mt-2 font-oswald text-xs sm:text-sm tracking-wider uppercase transition-colors font-bold ${
                      isHovered || isPeak ? 'text-[#ff4d00]' : 'text-gray-300'
                    }`}
                  >
                    {bar.time.toUpperCase()}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Dica da Noite Selecionada */}
          <div className="mt-4 p-4 rounded-xl bg-black/40 border border-white/5 flex items-start gap-2.5">
            <span className="text-[#ff4d00] text-base">💡</span>
            <p className="font-barlow text-sm text-gray-300 leading-relaxed">
              <strong className="text-white">Proposta do {currentSchedule.label}:</strong> {currentSchedule.description} Para garantir armário sem filas e aproveitar a casa com tranquilidade, recomendamos a chegada nas primeiras duas horas de abertura.
            </p>
          </div>
        </div>
      ) : (
        /* Estado Fechado (Segunda e Terça) */
        <div className="p-8 sm:p-12 text-center rounded-xl bg-black/80 border border-white/10 flex flex-col items-center justify-center gap-3">
          <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-3xl mb-2">
            🔒
          </div>
          <h4 className="font-oswald font-bold text-xl text-white uppercase tracking-wide">
            Clube Fechado ({currentSchedule.label}-Feira)
          </h4>
          <p className="font-barlow text-base text-gray-300 max-w-lg leading-relaxed">
            {currentSchedule.description}
          </p>
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#ff4d00]/15 border border-[#ff4d00]/30 text-[#ff4d00] font-oswald text-xs uppercase tracking-widest font-bold">
            Reabrimos Quarta-Feira às 18:00 com o Hot Round
          </div>
        </div>
      )}
    </div>
  );
}
