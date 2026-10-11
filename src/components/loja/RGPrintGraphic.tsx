import React from 'react';

interface RGPrintGraphicProps {
  text: string;
  itemColor?: 'Preto' | 'Laranja' | string;
  customPrintColor?: string; // override manual se necessário
  className?: string;
  showSecondary?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

/**
 * Componente gráfico oficial para estampas do RG Bar Club
 * Padrão visual baseado nas referências oficiais:
 * - Linha principal: Palavra em destaque, caixa alta, fonte ultra bold (Oswald / Alfa Slab One).
 * - Linha secundária: 'RG CLUB | SP | BR' em proporção menor logo abaixo.
 * - Regra de cor automática:
 *     Peça Laranja -> Estampa Preta (#000000)
 *     Peça Preta   -> Estampa Laranja (#ff4d00)
 */
export function RGPrintGraphic({
  text,
  itemColor = 'Preto',
  customPrintColor,
  className = '',
  showSecondary = true,
  size = 'md'
}: RGPrintGraphicProps) {
  const cleanWord = (text || 'RG').trim().toUpperCase();

  // Regra oficial de contraste de cores
  const printColor = customPrintColor
    ? customPrintColor
    : itemColor === 'Laranja'
    ? '#000000'
    : '#ff4d00';

  // Ajuste fino de tamanho de fonte baseado no comprimento da palavra
  const len = cleanWord.length;
  let primaryFontSize = 96;
  if (len <= 4) primaryFontSize = 108;
  else if (len <= 7) primaryFontSize = 96;
  else if (len <= 10) primaryFontSize = 78;
  else primaryFontSize = 62;

  return (
    <div
      className={`inline-flex flex-col items-center justify-center select-none text-center ${className}`}
      style={{ color: printColor }}
    >
      <svg
        viewBox="0 0 600 220"
        className="w-full h-auto overflow-visible"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Filtro sutil de relevo/silk-screen para realismo */}
        <defs>
          <filter id={`print-shadow-${len}`} x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.4" />
          </filter>
        </defs>

        {/* Linha Principal - Palavra Escolhida em Alfa Slab One */}
        <text
          x="300"
          y="125"
          textAnchor="middle"
          dominantBaseline="central"
          fill={printColor}
          filter={`url(#print-shadow-${len})`}
          style={{
            fontFamily: "'Alfa Slab One', cursive",
            fontWeight: 400,
            fontSize: `${primaryFontSize}px`,
            letterSpacing: '0.04em',
            textTransform: 'uppercase'
          }}
        >
          {cleanWord}
        </text>

        {/* Linha Secundária - RG CLUB | SP | BR na fonte padrão em peso regular sem bold */}
        {showSecondary && (
          <text
            x="300"
            y="185"
            textAnchor="middle"
            dominantBaseline="central"
            fill={printColor}
            style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              fontWeight: 400,
              fontSize: '26px',
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
              opacity: 0.95
            }}
          >
            RG CLUB | SP | BR
          </text>
        )}
      </svg>
    </div>
  );
}
