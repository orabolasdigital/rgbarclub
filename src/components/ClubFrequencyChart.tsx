import React, { useState, useEffect, useRef, useMemo } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface SliceRule {
  endIndexInclusive: number;
}

const HORARIOS_BASE = ["17h", "18h", "19h", "20h", "21h", "22h", "23h", "00h", "01h", "02h", "03h"];

const FREQUENCIAS_DEFAULT: Record<string, number[]> = {
  "segunda": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  "terça":   [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  "quarta":  [0, 5, 20, 30, 25, 15, 5, 0, 0, 0, 0],
  "quinta":  [0, 10, 15, 25, 30, 15, 5, 0, 0, 0, 0],
  "sexta":   [0, 5, 10, 20, 30, 20, 15, 0, 0, 0, 0],
  "sábado":  [0, 0, 5, 10, 20, 30, 20, 10, 5, 0, 0],
  "domingo": [0, 10, 20, 30, 20, 15, 5, 0, 0, 0, 0]
};

const SLICE_RULES: Record<string, SliceRule> = {
  "segunda": { endIndexInclusive: 10 },
  "terça":   { endIndexInclusive: 10 },
  "quarta":  { endIndexInclusive: 7 },
  "quinta":  { endIndexInclusive: 7 },
  "sexta":   { endIndexInclusive: 7 },
  "sábado":  { endIndexInclusive: 9 },
  "domingo": { endIndexInclusive: 7 }
};

const DAYS_LIST = [
  { key: 'domingo', label: 'Domingo', dayNum: 0 },
  { key: 'segunda', label: 'Segunda', dayNum: 1 },
  { key: 'terça',   label: 'Terça',   dayNum: 2 },
  { key: 'quarta',  label: 'Quarta',  dayNum: 3 },
  { key: 'quinta',  label: 'Quinta',  dayNum: 4 },
  { key: 'sexta',   label: 'Sexta',   dayNum: 5 },
  { key: 'sábado',  label: 'Sábado',  dayNum: 6 }
];

export function ClubFrequencyChart() {
  // Dia atual de São Paulo
  const todayKey = useMemo(() => {
    try {
      const weekday = new Intl.DateTimeFormat('pt-BR', {
        weekday: 'long',
        timeZone: 'America/Sao_Paulo'
      }).format(new Date()).toLowerCase().replace('-feira', '').trim();
      return FREQUENCIAS_DEFAULT[weekday] ? weekday : 'quarta';
    } catch {
      return 'quarta';
    }
  }, []);

  const [activeDay, setActiveDay] = useState<string>(todayKey);
  const [frequencias, setFrequencias] = useState<Record<string, number[]>>(FREQUENCIAS_DEFAULT);
  const [hoveredBar, setHoveredBar] = useState<{ index: number; x: number; y: number; val: number; label: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Sincronização em tempo real com o banco de dados (espelho da home)
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'config', 'home'), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data?.radarWeeklySchedule) {
          const schedule = data.radarWeeklySchedule;
          const updated = { ...FREQUENCIAS_DEFAULT };

          DAYS_LIST.forEach((d) => {
            const dayBlocks = schedule[d.dayNum];
            if (Array.isArray(dayBlocks) && dayBlocks.length > 0) {
              const baseArr = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
              dayBlocks.forEach((block: any) => {
                const startTime = block.start_time || block.time || '';
                const matchH = startTime.match(/(\d{1,2})/);
                if (matchH) {
                  const hourStr = `${parseInt(matchH[1], 10)}h`;
                  const idx = HORARIOS_BASE.indexOf(hourStr);
                  if (idx !== -1) {
                    baseArr[idx] = block.pct || block.lotacao || 0;
                  }
                }
              });
              if (baseArr.some((v) => v > 0)) {
                updated[d.key] = baseArr;
              }
            }
          });

          setFrequencias(updated);
        }
      }
    }, (err) => {
      console.warn("Uso de dados offline do radar de frequências:", err);
    });

    return () => unsub();
  }, []);

  // Dados da fatia do dia ativo
  const daySeries = useMemo(() => {
    const rule = SLICE_RULES[activeDay] || { endIndexInclusive: 7 };
    const end = rule.endIndexInclusive;
    const labels = HORARIOS_BASE.slice(0, end + 1);
    const dayData = frequencias[activeDay] || FREQUENCIAS_DEFAULT[activeDay] || [];
    const data = dayData.slice(0, end + 1);
    return { labels, data };
  }, [activeDay, frequencias]);

  // Renderização de alta fidelidade no Canvas (idêntica ao Chart.js do print oficial)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.parentElement?.clientWidth || 800;
    const height = 450;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    const paddingLeft = 40;
    const paddingRight = 20;
    const paddingTop = 25;
    const paddingBottom = 45;

    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;

    // Escala Y (máx 60)
    const maxY = 60;
    const yTicks = [5, 10, 15, 20, 25, 30, 35, 45, 55];

    // Desenhar Linhas de Grade e Valores do Eixo Y
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 12px "Gemunu Libre", "Oswald", sans-serif';

    yTicks.forEach((tickVal) => {
      const yPos = paddingTop + chartHeight - (tickVal / maxY) * chartHeight;

      // Linha de grade
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.moveTo(paddingLeft, yPos);
      ctx.lineTo(paddingLeft + chartWidth, yPos);
      ctx.stroke();

      // Rótulo numérico
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${tickVal}`, paddingLeft - 8, yPos);
    });

    const { labels, data } = daySeries;
    const count = labels.length;
    const stepX = chartWidth / count;
    const barWidth = Math.min(stepX * 0.75, 48);

    // Desenhar Barras e Rótulos do Eixo X
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = 'bold 14px "Gemunu Libre", "Oswald", sans-serif';

    labels.forEach((label, i) => {
      const val = data[i] || 0;
      const xCenter = paddingLeft + i * stepX + stepX / 2;
      const barH = (val / maxY) * chartHeight;
      const yBar = paddingTop + chartHeight - barH;
      const xBar = xCenter - barWidth / 2;

      // Barra alaranjada sólida oficial (#ff4d00)
      if (barH > 0) {
        ctx.fillStyle = '#ff4d00';
        ctx.beginPath();
        if (typeof (ctx as any).roundRect === 'function') {
          (ctx as any).roundRect(xBar, yBar, barWidth, barH, [4, 4, 0, 0]);
        } else {
          ctx.rect(xBar, yBar, barWidth, barH);
        }
        ctx.fill();
      }

      // Rótulo do Eixo X (17h, 18h, ...)
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, xCenter, paddingTop + chartHeight + 12);
    });

    // Se o dia estiver fechado (Segunda e Terça com todos valores 0)
    const isClosedDay = data.every((v) => v === 0);
    if (isClosedDay) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(paddingLeft + 20, paddingTop + chartHeight / 3 - 30, chartWidth - 40, 70);
      ctx.strokeStyle = 'rgba(255, 77, 0, 0.4)';
      ctx.lineWidth = 1;
      ctx.strokeRect(paddingLeft + 20, paddingTop + chartHeight / 3 - 30, chartWidth - 40, 70);

      ctx.fillStyle = '#ff4d00';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 16px "Gemunu Libre", "Oswald", sans-serif';
      ctx.fillText('🔒 CLUBE FECHADO NESTE DIA', paddingLeft + chartWidth / 2, paddingTop + chartHeight / 3);
      ctx.fillStyle = '#cccccc';
      ctx.font = '12px "Gemunu Libre", "Oswald", sans-serif';
      ctx.fillText('Manutenção, sanitização e preparação para reabertura às 18:00', paddingLeft + chartWidth / 2, paddingTop + chartHeight / 3 + 20);
    }

    ctx.restore();
  }, [daySeries, activeDay]);

  // Interação do mouse para tooltip
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const width = rect.width;
    const height = 450;
    const paddingLeft = 40;
    const paddingRight = 20;
    const paddingTop = 25;
    const paddingBottom = 45;
    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;
    const maxY = 60;

    const { labels, data } = daySeries;
    const count = labels.length;
    const stepX = chartWidth / count;
    const barWidth = Math.min(stepX * 0.75, 48);

    let found: any = null;

    labels.forEach((label, i) => {
      const val = data[i] || 0;
      const xCenter = paddingLeft + i * stepX + stepX / 2;
      const xBar = xCenter - barWidth / 2;
      const barH = (val / maxY) * chartHeight;
      const yBar = paddingTop + chartHeight - barH;

      if (x >= xBar - 4 && x <= xBar + barWidth + 4 && y >= yBar - 10 && y <= paddingTop + chartHeight + 10) {
        found = { index: i, x: xCenter, y: yBar, val, label };
      }
    });

    setHoveredBar(found);
  };

  const handleMouseLeave = () => {
    setHoveredBar(null);
  };

  return (
    <div className="w-full max-w-[1000px] mx-auto my-8 select-none font-['Gemunu_Libre',sans-serif]">
      {/* Abas idênticas ao layout do Wix e código original */}
      <div className="flex justify-between items-center w-full gap-1.5 sm:gap-2 mb-4 px-1 box-border">
        {DAYS_LIST.map((day) => {
          const isActive = day.key === activeDay;
          return (
            <button
              key={day.key}
              type="button"
              onClick={() => setActiveDay(day.key)}
              className={`flex-1 py-2 sm:py-2.5 px-1 sm:px-2 text-center cursor-pointer font-bold text-xs sm:text-sm rounded transition-all duration-200 select-none whitespace-nowrap border ${
                isActive
                  ? 'bg-[#ff4d00] text-white border-[#ff4d00] shadow-[0_0_12px_rgba(255,77,0,0.5)]'
                  : 'bg-black text-[#ff4d00] border-black hover:border-[#ff4d00]/40'
              }`}
            >
              {day.label}
            </button>
          );
        })}
      </div>

      {/* Container do Gráfico com Tooltip Flutuante */}
      <div 
        ref={containerRef}
        className="w-full relative bg-transparent flex flex-col items-center justify-center"
        style={{ minHeight: '450px' }}
      >
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="cursor-crosshair w-full h-[450px] block"
        />

        {/* Tooltip Dinâmico Oficial */}
        {hoveredBar && (
          <div
            className="absolute pointer-events-none z-30 transition-transform duration-75 px-3 py-1.5 rounded bg-black/95 text-white border border-[#ff4d00] shadow-xl text-center text-xs sm:text-sm whitespace-nowrap"
            style={{
              left: `${hoveredBar.x}px`,
              top: `${Math.max(10, hoveredBar.y - 40)}px`,
              transform: 'translateX(-50%)'
            }}
          >
            <div className="font-bold text-[#ff4d00]">
              {hoveredBar.label}: {hoveredBar.val}% de Lotação do Clube
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
