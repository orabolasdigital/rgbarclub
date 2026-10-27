import React, { useState } from 'react';
import { RGPrintGraphic } from './RGPrintGraphic';

interface MockupViewerProps {
  selectedItems: {
    camiseta: boolean;
    bone: boolean;
    pochete: boolean;
  };
  customization: {
    camiseta: { cor: 'Preto' | 'Laranja'; tamanho: string; texto?: string; estampaId?: string };
    bone: { cor: 'Preto' | 'Laranja'; estampaId?: string };
    pochete: { cor: 'Preto' | 'Laranja'; estampaId?: string };
  };
  estampas?: Array<{ id: string; name: string; text?: string; imageUrl?: string }>;
  onSizeChange?: (size: string) => void;
}

// URLs oficiais das camadas transparentes enviadas pelo usuário
export const MOCKUP_IMAGES = {
  // 1. Imagem de fundo fixa - mockup fixo de homem sem camiseta
  homemBase: 'https://static.wixstatic.com/media/02c8e0_cdc06de06c5343a6a4a3ca021b571995~mv2.png',

  // 2. Camada Camiseta
  camisetaPreta: 'https://static.wixstatic.com/media/02c8e0_6632e5952dbe433e87766e7b19d6937b~mv2.png',
  camisetaLaranja: 'https://static.wixstatic.com/media/02c8e0_7dadbbc3bed44ba1bfdaa352bc10918b~mv2.png',

  // 3. Camada Boné
  bonePreto: 'https://static.wixstatic.com/media/02c8e0_f5b6340412c149fe8b078ed957819022~mv2.png',
  boneLaranja: 'https://static.wixstatic.com/media/02c8e0_34f8be684f56453a8aafaad80183a294~mv2.png',

  // 4. Camada Pochete Slim
  pocheteSlim: 'https://static.wixstatic.com/media/02c8e0_07ca6d9368014e78b08a6dd5fc06001e~mv2.png',
};

/**
 * LojaMockupViewer
 * Sistema de sobreposição de camadas em proporção exata:
 * 1ª camada (fundo, z-10): Homem sem camiseta
 * 2ª camada (z-20): Camiseta (preta ou laranja)
 * 3ª camada (z-30): Boné (preto ou laranja)
 * 4ª camada (z-40, topo): Pochete Slim
 */
export function LojaMockupViewer({ selectedItems, customization }: MockupViewerProps) {
  const [baseLoaded, setBaseLoaded] = useState(false);

  const showCamiseta = selectedItems.camiseta;
  const camisetaSrc = customization.camiseta.cor === 'Laranja' 
    ? MOCKUP_IMAGES.camisetaLaranja 
    : MOCKUP_IMAGES.camisetaPreta;

  const showBone = selectedItems.bone;
  const boneSrc = customization.bone.cor === 'Laranja' 
    ? MOCKUP_IMAGES.boneLaranja 
    : MOCKUP_IMAGES.bonePreto;

  const showPochete = selectedItems.pochete;
  const pocheteSrc = MOCKUP_IMAGES.pocheteSlim;

  return (
    <div className="relative w-full max-w-[480px] mx-auto rounded-2xl overflow-hidden bg-[#0A0A0A] border border-white/15 shadow-[0_15px_50px_rgba(0,0,0,0.85)] aspect-[4/5] sm:aspect-[1080/1350] flex items-center justify-center select-none">
      
      {/* 1ª CAMADA (BASE): Homem sem camiseta */}
      <img
        src={MOCKUP_IMAGES.homemBase}
        alt="Modelo Homem RG Dress Code"
        onLoad={() => setBaseLoaded(true)}
        className="absolute inset-0 w-full h-full object-cover object-center z-10 pointer-events-none"
      />

      {/* 2ª CAMADA: Camiseta (Preta ou Laranja) */}
      {showCamiseta && (
        <img
          key={`camiseta-${customization.camiseta.cor}`}
          src={camisetaSrc}
          alt={`Camiseta RG ${customization.camiseta.cor}`}
          className="absolute inset-0 w-full h-full object-cover object-center z-20 pointer-events-none transition-opacity duration-200"
        />
      )}

      {/* 2.1 CAMADA DINÂMICA DE ESTAMPA NA CAMISETA (quando diferente de MASTER) */}
      {showCamiseta && customization.camiseta.texto && customization.camiseta.texto.toUpperCase() !== 'MASTER' && (
        <div
          className="absolute z-25 pointer-events-none flex items-center justify-center"
          style={{
            top: '51.8%',
            left: '48.2%',
            transform: 'translate(-50%, -50%) rotate(0.8deg)',
            width: '31%',
            maxWidth: '150px'
          }}
        >
          {/* Patch de cobertura suave da estampa base */}
          <div
            className="absolute inset-0 rounded-lg blur-[2px]"
            style={{
              backgroundColor: customization.camiseta.cor === 'Laranja' ? '#d84e00' : '#141414',
              opacity: 0.98
            }}
          />
          {/* Nova estampa renderizada em alta definição */}
          <div className="relative z-10 w-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
            <RGPrintGraphic
              text={customization.camiseta.texto}
              itemColor={customization.camiseta.cor}
              className="w-full"
              showSecondary={true}
            />
          </div>
        </div>
      )}

      {/* 3ª CAMADA: Boné (Preto ou Laranja) */}
      {showBone && (
        <img
          key={`bone-${customization.bone.cor}`}
          src={boneSrc}
          alt={`Boné RG ${customization.bone.cor}`}
          className="absolute inset-0 w-full h-full object-cover object-center z-30 pointer-events-none transition-opacity duration-200"
        />
      )}

      {/* 4ª CAMADA (SUPERIOR): Pochete Slim */}
      {showPochete && (
        <img
          key="pochete-slim"
          src={pocheteSrc}
          alt="Pochete Slim RG"
          className="absolute inset-0 w-full h-full object-cover object-center z-40 pointer-events-none transition-opacity duration-200"
        />
      )}

      {/* Efeito sutil de vinheta nas bordas para integração premium */}
      <div className="absolute inset-0 pointer-events-none z-50 rounded-2xl ring-1 ring-inset ring-white/10" />
    </div>
  );
}
