import React, { useState, useEffect, useMemo } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Fire, Clock, CalendarBlank } from '@phosphor-icons/react';

interface ChartHourData {
  time: string;
  lotacao: number; // Porcentagem (ex: 30 para 30%)
  vibe?: string;
}

interface DayEventInfo {
  nome: string;
  horario: string;
  pico: string;
  descricao: string;
  aberto: boolean;
}

// Base oficial padrão de horários e frequências (espelho da tabela do cliente)
const HORARIOS_BASE = ["17h", "18h", "19h", "20h", "21h", "22h", "23h", "00h", "01h", "02h", "03h"];

const FREQUENCIAS_PADRAO: Record<string, number[]> = {
  "segunda": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  "terça":   [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  "quarta":  [0, 5, 20, 30, 25, 15, 5, 0, 0, 0, 0],
  "quinta":  [0, 10, 15, 25, 30, 15, 5, 0, 0, 0, 0],
  "sexta":   [0, 5, 10, 20, 30, 20, 15, 0, 0, 0, 0],
  "sábado":  [0, 0, 5, 10, 20, 30, 20, 10, 5, 0, 0],
  "domingo": [0, 10, 20, 30, 20, 15, 5, 0, 0, 0, 0]
};

// Cortes de horários por dia (índice final inclusive)
const SLICE_RULES: Record<string, number> = {
  "segunda": 10, // 17h..03h
  "terça":   10, // 17h..03h
  "quarta":  7,  // 17h..00h
  "quinta":  7,  // 17h..00h
  "sexta":   7,  // 17h..00h
  "sábado":  9,  // 17h..02h
  "domingo": 7   // 17h..00h
};

// Vibe descritiva de cada horário
const VIBES_PADRAO: Record<string, Record<string, string>> = {
  "quarta": {
    "17h": "Aquecimento & Preparação",
    "18h": "Começou a animação",
    "19h": "Tá esquentando (After-work)",
    "20h": "Tá fervendo (Pico)",
    "21h": "Pegando fogo",
    "22h": "Movimento morno",
    "23h": "Encerramento da noite",
    "00h": "Clube fechado"
  },
  "quinta": {
    "17h": "Aquecimento & Preparação",
    "18h": "Começou a animação",
    "19h": "Temperatura aumentou",
    "20h": "Tá quente o negócio",
    "21h": "Tá fervendo (Pico)",
    "22h": "Movimento morno",
    "23h": "Encerramento da noite",
    "00h": "Clube fechado"
  },
  "sexta": {
    "17h": "Aquecimento & Preparação",
    "18h": "Começou a animação",
    "19h": "Temperatura aumentou",
    "20h": "Tá quente o negócio",
    "21h": "Tá fervendo (Pico)",
    "22h": "Clima segue quente",
    "23h": "Encerramento da noite",
    "00h": "Clube fechado"
  },
  "sábado": {
    "17h": "Aquecimento & Preparação",
    "18h": "Início da noite estendida",
    "19h": "Começou a animação",
    "20h": "Temperatura aumentou",
    "21h": "Tá fervendo",
    "22h": "Clube lotado (Pico)",
    "23h": "Tá no pique",
    "00h": "Clima segue quente",
    "01h": "Tem diversão (Saideira)",
    "02h": "Fechamento da casa"
  },
  "domingo": {
    "17h": "Aquecimento & Preparação",
    "18h": "Começou a animação",
    "19h": "Tá esquentando",
    "20h": "Tá fervendo (Pico)",
    "21h": "Clima super quente",
    "22h": "Movimento morno",
    "23h": "Encerramento da noite",
    "00h": "Clube fechado"
  }
};

const EVENTOS_INFO: Record<string, DayEventInfo> = {
  "domingo": {
    nome: "HARD PLAY (BDSM, Dominação & Fetiche Consensual)",
    horario: "18:00 às 23:00 (Entrada até 22:00)",
    pico: "Auge entre 19h30 e 21h30 (30% de lotação)",
    descricao: "Vivências consensuais, cruzes de Santo André, slings e fetiches masculinos intensos.",
    aberto: true
  },
  "segunda": {
    nome: "CLUBE FECHADO",
    horario: "Fechado",
    pico: "Sem funcionamento",
    descricao: "Descanso da equipe, higienização hospitalar e manutenção preventiva dos 4 pavimentos.",
    aberto: false
  },
  "terça": {
    nome: "CLUBE FECHADO",
    horario: "Fechado",
    pico: "Sem funcionamento",
    descricao: "Manutenção de climatização, sanitização e preparação de insumos para reabertura na quarta.",
    aberto: false
  },
  "quarta": {
    nome: "HOT ROUND (O Refúgio After-Work dos Executivos e Discretos)",
    horario: "18:00 às 23:00 (Entrada até 22:00)",
    pico: "Auge entre 19h30 e 21h30 (30% de lotação)",
    descricao: "Encontro clássico após o expediente para homens que buscam alívio rápido, seguro e discreto.",
    aberto: true
  },
  "quinta": {
    nome: "STANK GEAR & FEET SNIFFER (Sportswear, Suor, Cuecas & Pés)",
    horario: "18:00 às 23:00 (Entrada até 22:00)",
    pico: "Auge entre 20h00 e 22h00 (30% de lotação)",
    descricao: "Energia esportiva, troca de cuecas no armário, aromas masculinos e fetiche por pés e calçados.",
    aberto: true
  },
  "sexta": {
    nome: "NOITES TEMÁTICAS ROTATIVAS DE SEXTA",
    horario: "18:00 às 23:00 (Entrada até 22:00)",
    pico: "Auge entre 20h00 e 22h00 (30% de lotação)",
    descricao: "Full Fisters (1ª), Blind Control (2ª), Leather Code (3ª), Big Bears (4ª) e The Hunters (5ª).",
    aberto: true
  },
  "sábado": {
    nome: "NOITE PRINCIPAL ESTENDIDA (Horny Gang, Piss Party, Fisting, Pig Rush)",
    horario: "18:00 às 02:00 (Entrada até 01:00)",
    pico: "Auge entre 21h30 e 00h30 (30% de lotação)",
    descricao: "A noite mais longa da casa, com 4 pavimentos lotados, labirinto escuro e energia no ápice até as 02h.",
    aberto: true
  }
};

const DIAS_CHAVES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

// Mapa de índice de dia do JavaScript (0 = domingo ... 6 = sábado)
const MAPA_INDICE_DIA: Record<number, string> = {
  0: "domingo",
  1: "segunda",
  2: "terça",
  3: "quarta",
  4: "quinta",
  5: "sexta",
  6: "sábado"
};

export function ClubFrequencyChart() {
  // Dia atual de São Paulo
  const diaHoje = useMemo(() => {
    try {
      const weekday = new Intl.DateTimeFormat('pt-BR', {
        weekday: 'long',
        timeZone: 'America/Sao_Paulo'
      }).format(new Date()).toLowerCase().replace('-feira', '').trim();
      return DIAS_CHAVES.includes(weekday) ? weekday : "quarta";
    } catch {
      return "quarta";
    }
  }, []);

  const [activeDia, setActiveDia] = useState<string>(diaHoje);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [customWeeklySchedule, setCustomWeeklySchedule] = useState<any>(null);

  // Escuta dinâmica de settings/home_config para manter o gráfico 100% espelhado com o da home
  useEffect(() => {
    try {
      const unsub = onSnapshot(doc(db, 'settings', 'home_config'), (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data?.radarWeeklySchedule) {
            setCustomWeeklySchedule(data.radarWeeklySchedule);
          }
        }
      }, (err) => {
        console.warn('Erro ao sincronizar radar com home_config:', err);
      });
      return () => unsub();
    } catch (e) {
      console.warn('Falha na inscrição do radar:', e);
    }
  }, []);

  // Dados calculados para o dia ativo
  const chartData = useMemo<ChartHourData[]>(() => {
    // 1. Tentar pegar da configuração espelhada do Firestore
    const diaIndex = DIAS_CHAVES.indexOf(activeDia);
    const scheduleFromConfig = customWeeklySchedule ? (customWeeklySchedule[diaIndex.toString()] || customWeeklySchedule[diaIndex]) : null;

    if (Array.isArray(scheduleFromConfig) && scheduleFromConfig.length > 0) {
      return scheduleFromConfig.map((item: any) => {
        // Normaliza a lotação
        let lot = 0;
        if (item.lotacao !== undefined && item.lotacao !== null) {
          lot = Number(item.lotacao);
        } else if (item.pct !== undefined) {
          // Se for percentual proporcional (0-100), mapeia para a escala real da tabela (até 30%)
          lot = Math.round((Number(item.pct) / 100) * 30);
        }
        return {
          time: item.time || item.start_time || '',
          lotacao: lot,
          vibe: item.vibe || VIBES_PADRAO[activeDia]?.[item.time] || 'Movimento ativo'
        };
      });
    }

    // 2. Fallback oficial garantido (valores da tabela padrão fornecida pelo cliente)
    const endIdx = SLICE_RULES[activeDia] ?? 7;
    const rawVals = FREQUENCIAS_PADRAO[activeDia] ?? FREQUENCIAS_PADRAO["quarta"];
    const labels = HORARIOS_BASE.slice(0, endIdx + 1);
    const dayVibes = VIBES_PADRAO[activeDia] || {};

    return labels.map((time, idx) => ({
      time,
      lotacao: rawVals[idx] ?? 0,
      vibe: dayVibes[time] || (rawVals[idx] > 0 ? `${rawVals[idx]}% de lotação` : 'Clube fechado')
    }));
  }, [activeDia, customWeeklySchedule]);

  const eventInfo = EVENTOS_INFO[activeDia] || EVENTOS_INFO["quarta"];

  // Linhas de grade do eixo Y conforme o padrão fornecido pelo cliente: [5, 10, 15, 20, 25, 30, 35, 45, 55]
  const yTicks = [55, 45, 35, 30, 25, 20, 15, 10, 5];
  const maxY = 60; // Max escala

  return (
    <div className="w-full my-8 flex flex-col items-center">
      {/* 1. Abas de Seleção de Dia (id="tabs" espelho do HTML original) */}
      <div 
        id="tabs" 
        className="w-full max-w-[1000px] flex justify-between items-center gap-1.5 sm:gap-2 my-4 px-1 box-border select-none"
      >
        {DIAS_CHAVES.map((dia) => {
          const isActive = dia === activeDia;
          return (
            <button
              key={dia}
              type="button"
              data-dia={dia}
              onClick={() => {
                setActiveDia(dia);
                setHoveredIdx(null);
              }}
              className={`flex-1 py-2 sm:py-2.5 px-1 sm:px-2 text-center cursor-pointer font-oswald text-xs sm:text-sm uppercase font-bold rounded transition-all duration-200 select-none whitespace-nowrap border ${
                isActive
                  ? 'bg-[#ff4d00] text-white border-[#ff4d00] shadow-[0_0_15px_rgba(255,77,0,0.5)] scale-[1.02]'
                  : 'bg-black text-[#ff4d00] border-white/10 hover:border-[#ff4d00]/50 hover:bg-neutral-900'
              }`}
            >
              {dia.charAt(0).toUpperCase() + dia.slice(1)}
            </button>
          );
        })}
      </div>

      {/* 2. Container do Gráfico (id="chartContainer" espelho do HTML original) */}
      <div 
        id="chartContainer" 
        className="w-full max-w-[1000px] min-h-[380px] sm:min-h-[440px] p-4 sm:p-6 bg-black/95 rounded-xl border border-white/10 shadow-2xl relative flex flex-col justify-between"
      >
        {/* Cabeçalho do Dia Selecionado */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-oswald uppercase text-xs tracking-widest text-[#ff4d00] font-bold">
                {activeDia === diaHoje ? '📍 HOJE NO CLUBE • ' : ''}{activeDia.toUpperCase()}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d00] animate-pulse"></span>
            </div>
            <h4 className="font-oswald font-bold uppercase text-base sm:text-lg text-white tracking-wide mt-0.5">
              {eventInfo.nome}
            </h4>
          </div>

          <div className="flex items-center gap-2 text-xs font-oswald uppercase text-gray-300 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg self-start sm:self-auto">
            <Clock size={16} className="text-[#ff4d00]" weight="bold" />
            <span>{eventInfo.horario}</span>
          </div>
        </div>

        {/* Gráfico Visual de Barras com Eixo Y e Grade Horizontal */}
        <div className="relative w-full h-[260px] sm:h-[300px] flex items-stretch mt-2 mb-2">
          {/* Eixo Y com Ticks */}
          <div className="w-8 sm:w-10 flex flex-col justify-between text-right pr-2 text-[10px] sm:text-xs font-mono text-gray-400 select-none pb-7">
            {yTicks.map(val => (
              <span key={val} className="leading-none">{val}</span>
            ))}
            <span className="leading-none">0</span>
          </div>

          {/* Área de Plotagem com Linhas de Grade e Barras */}
          <div className="relative flex-1 flex flex-col justify-between pb-7">
            {/* Linhas de Grade Horizontais */}
            <div className="absolute inset-0 bottom-7 pointer-events-none flex flex-col justify-between">
              {yTicks.map(val => (
                <div key={val} className="w-full border-b border-white/10 border-dashed" />
              ))}
              <div className="w-full border-b border-white/20" />
            </div>

            {/* As Barras Verticais */}
            {eventInfo.aberto ? (
              <div className="relative z-10 w-full h-full flex items-end justify-between gap-1.5 sm:gap-3 px-1 sm:px-3">
                {chartData.map((bar, idx) => {
                  const isHovered = hoveredIdx === idx;
                  const heightPct = Math.min(100, Math.max(bar.lotacao > 0 ? 6 : 0, (bar.lotacao / maxY) * 100));
                  const isPico = bar.lotacao >= 28;

                  return (
                    <div
                      key={`${bar.time}-${idx}`}
                      className="relative flex-1 h-full flex flex-col items-center justify-end group cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onClick={() => setHoveredIdx(isHovered ? null : idx)}
                    >
                      {/* Tooltip Interativo no Topo da Barra */}
                      <div
                        className={`absolute bottom-full mb-2 z-30 transition-all duration-150 pointer-events-none whitespace-nowrap ${
                          isHovered ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-1 scale-95'
                        }`}
                      >
                        <div className="px-3 py-1.5 rounded-lg bg-black/95 border border-[#ff4d00] text-center shadow-[0_4px_25px_rgba(0,0,0,0.9)]">
                          <span className="block font-oswald text-xs sm:text-sm text-[#ff4d00] uppercase font-bold">
                            {bar.time} • {bar.lotacao}% de Lotação do Clube
                          </span>
                          {bar.vibe && (
                            <span className="block font-barlow text-[11px] sm:text-xs text-gray-200 mt-0.5">
                              {bar.vibe}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Barra Laranja Sólida */}
                      <div
                        className={`w-full max-w-[36px] sm:max-w-[46px] rounded-t-sm transition-all duration-200 relative ${
                          isHovered
                            ? 'bg-[#ff6600] shadow-[0_0_15px_#ff4d00] brightness-125'
                            : isPico
                            ? 'bg-[#ff4d00] shadow-[0_0_8px_rgba(255,77,0,0.6)]'
                            : bar.lotacao > 0
                            ? 'bg-[#ff4d00]'
                            : 'bg-transparent'
                        }`}
                        style={{ height: `${heightPct}%`, minHeight: bar.lotacao > 0 ? '4px' : '0px' }}
                      />

                      {/* Rótulo de Horário no Eixo X */}
                      <span
                        className={`absolute -bottom-6 font-oswald text-[11px] sm:text-xs uppercase tracking-wider transition-colors ${
                          isHovered || isPico ? 'text-[#ff4d00] font-bold' : 'text-gray-300'
                        }`}
                      >
                        {bar.time}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Mensagem de Dia Fechado (Segunda e Terça) */
              <div className="relative z-10 w-full h-full flex flex-col items-center justify-center text-center p-6 bg-black/60 rounded border border-white/5">
                <span className="text-3xl mb-2">🔒</span>
                <span className="font-oswald text-base sm:text-lg text-white uppercase font-bold tracking-wider">
                  Clube Fechado ({activeDia.toUpperCase()})
                </span>
                <span className="font-barlow text-xs sm:text-sm text-gray-400 max-w-md mt-1">
                  {eventInfo.descricao}
                </span>
                <div className="mt-3 px-3 py-1 rounded bg-[#ff4d00]/20 border border-[#ff4d00]/40 text-[#ff4d00] font-oswald text-xs uppercase font-bold tracking-widest">
                  Reabertura: Quarta-Feira às 18:00 com o Hot Round
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Rodapé Informativo da Noite */}
        <div className="mt-7 pt-3.5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-barlow text-gray-400">
          <div className="flex items-center gap-2">
            <Fire size={18} className="text-[#ff4d00]" weight="fill" />
            <span className="text-gray-300">
              <strong className="text-white">Horário de Pico:</strong> {eventInfo.pico}
            </span>
          </div>
          <div className="text-gray-400">
            {eventInfo.descricao}
          </div>
        </div>
      </div>
    </div>
  );
}
