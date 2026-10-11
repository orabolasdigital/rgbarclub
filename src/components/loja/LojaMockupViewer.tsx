import React from 'react';
import { RGPrintGraphic } from './RGPrintGraphic';

interface MockupViewerProps {
  selectedItems: {
    camiseta: boolean;
    bone: boolean;
    pochete: boolean;
  };
  customization: {
    camiseta: { cor: 'Preto' | 'Laranja'; tamanho: string; estampaId: string };
    bone: { cor: 'Preto' | 'Laranja'; estampaId: string };
    pochete: { cor: 'Preto' | 'Laranja'; estampaId: string };
  };
  estampas: Array<{ id: string; name: string; text?: string; imageUrl?: string }>;
  onSizeChange?: (size: string) => void;
}

export function LojaMockupViewer({ selectedItems, customization, estampas, onSizeChange }: MockupViewerProps) {
  const { camiseta, bone, pochete } = selectedItems;

  const corCamiseta = customization.camiseta.cor;
  const corBone = customization.bone.cor;
  const corPochete = customization.pochete.cor;

  // Determinar a imagem base do modelo correspondente à combinação
  let baseImage = '/images/mockups/model_base.jpg';

  if (camiseta && bone && pochete) {
    baseImage = corCamiseta === 'Laranja' 
      ? '/images/mockups/model_full_orange.jpg' 
      : '/images/mockups/model_full_black.jpg';
  } else if (camiseta && pochete) {
    baseImage = corCamiseta === 'Laranja' 
      ? '/images/mockups/model_tshirt_orange_bag.jpg' 
      : '/images/mockups/model_tshirt_black_bag.jpg';
  } else if (camiseta && bone) {
    baseImage = corCamiseta === 'Laranja' 
      ? '/images/mockups/model_full_orange.jpg' 
      : '/images/mockups/model_full_black.jpg';
  } else if (bone && pochete) {
    baseImage = '/images/mockups/model_bag_black.jpg';
  } else if (camiseta) {
    baseImage = corCamiseta === 'Laranja' 
      ? '/images/mockups/model_tshirt_orange.jpg' 
      : '/images/mockups/model_tshirt_black.jpg';
  } else if (bone) {
    baseImage = corBone === 'Laranja' 
      ? '/images/mockups/model_hat_orange.jpg' 
      : '/images/mockups/model_hat_black.jpg';
  } else if (pochete) {
    baseImage = '/images/mockups/model_bag_black.jpg';
  }

  // Buscar estampas selecionadas
  const estampaCamiseta = estampas.find(e => e.id === customization.camiseta.estampaId);
  const estampaBone = estampas.find(e => e.id === customization.bone.estampaId);
  const estampaPochete = estampas.find(e => e.id === customization.pochete.estampaId);

  return (
    <div className="relative w-full max-w-[480px] mx-auto rounded-2xl overflow-hidden bg-[#0A0A0A] border border-white/15 shadow-[0_15px_50px_rgba(0,0,0,0.85)] aspect-[3/4] flex items-center justify-center select-none group">
      {/* Imagem do Homem Real Modelo Fotográfico */}
      <img
        src={baseImage}
        alt="Mockup Modelo RG Bar Club"
        className="w-full h-full object-cover object-top transition-opacity duration-300 pointer-events-none"
      />

      {/* Marca d'água / Logo RG DRESS CODE Oficial no Topo */}
      <div className="absolute top-4 right-4 z-30 pointer-events-none flex flex-col items-end">
        <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md border border-white/15 px-3 py-1 rounded-full shadow-lg">
          <span className="w-2 h-2 rounded-full bg-[#ff4d00] animate-pulse"></span>
          <span className="font-oswald font-black text-xs uppercase tracking-widest text-white">
            RG DRESS CODE
          </span>
        </div>
      </div>

      {/* SELETOR RÁPIDO DE TAMANHOS (LATERAL ESQUERDA - FIEL À REFERÊNCIA DO MODELO) */}
      {camiseta && (
        <div className="absolute left-3 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-2 bg-black/60 backdrop-blur-md border border-white/15 p-1.5 rounded-xl shadow-xl">
          <span className="text-[9px] font-oswald text-gray-400 uppercase text-center font-bold tracking-wider">
            TAM
          </span>
          {['P', 'M', 'G', 'GG'].map(tam => {
            const isSelected = customization.camiseta.tamanho === tam;
            return (
              <button
                key={tam}
                type="button"
                onClick={() => onSizeChange?.(tam)}
                className={`w-7 h-7 rounded-lg font-oswald text-xs uppercase font-bold flex items-center justify-center transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#ff4d00] text-black shadow-[0_0_12px_rgba(255,77,0,0.6)] scale-105'
                    : 'bg-white/10 text-gray-300 hover:bg-white/20 hover:text-white'
                }`}
                title={`Selecionar tamanho ${tam}`}
              >
                {tam}
              </button>
            );
          })}
        </div>
      )}

      {/* ESTAMPA DA CAMISETA (CENTRALIZADA NO PEITO) */}
      {camiseta && estampaCamiseta && (
        <div
          className="absolute pointer-events-none transition-all duration-300 flex items-center justify-center"
          style={{
            top: '30%',
            left: '49%',
            width: '20%',
            transform: 'translate(-50%, -50%)',
            zIndex: 10
          }}
        >
          {estampaCamiseta.imageUrl ? (
            <img
              src={estampaCamiseta.imageUrl}
              alt={estampaCamiseta.name}
              className="max-w-full max-h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
              style={{
                mixBlendMode: corCamiseta === 'Laranja' ? 'multiply' : 'screen',
                opacity: 0.95
              }}
            />
          ) : (
            <RGPrintGraphic
              text={estampaCamiseta.text || estampaCamiseta.name}
              itemColor={corCamiseta}
              className="w-full filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]"
              showSecondary={true}
            />
          )}
        </div>
      )}

      {/* ESTAMPA DO BONÉ (FRONTAL NO CAP) */}
      {bone && estampaBone && (
        <div
          className="absolute pointer-events-none transition-all duration-300 flex items-center justify-center"
          style={{
            top: '9%',
            left: '49.5%',
            width: '8%',
            transform: 'translate(-50%, -50%)',
            zIndex: 15
          }}
        >
          {estampaBone.imageUrl ? (
            <img
              src={estampaBone.imageUrl}
              alt={estampaBone.name}
              className="max-w-full max-h-full object-contain filter drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]"
              style={{
                mixBlendMode: corBone === 'Laranja' ? 'multiply' : 'screen',
                opacity: 0.95
              }}
            />
          ) : (
            <RGPrintGraphic
              text={estampaBone.text || estampaBone.name}
              itemColor={corBone}
              className="w-full filter drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] scale-90"
              showSecondary={false}
            />
          )}
        </div>
      )}

      {/* ESTAMPA DA POCHETE SLIM (SEMPRE POR CIMA DA CAMISETA - Z-INDEX 25) */}
      {pochete && estampaPochete && (
        <div
          className="absolute pointer-events-none transition-all duration-300 flex items-center justify-center"
          style={{
            top: '32.5%',
            left: '44%',
            width: '9.5%',
            transform: 'translate(-50%, -50%) rotate(22deg)',
            zIndex: 25
          }}
        >
          {estampaPochete.imageUrl ? (
            <img
              src={estampaPochete.imageUrl}
              alt={estampaPochete.name}
              className="max-w-full max-h-full object-contain filter drop-shadow-[0_2px_5px_rgba(0,0,0,0.9)]"
              style={{
                mixBlendMode: corPochete === 'Laranja' ? 'multiply' : 'screen',
                opacity: 0.95
              }}
            />
          ) : (
            <RGPrintGraphic
              text={estampaPochete.text || estampaPochete.name}
              itemColor={corPochete}
              className="w-full filter drop-shadow-[0_2px_5px_rgba(0,0,0,0.9)] scale-95"
              showSecondary={true}
            />
          )}
        </div>
      )}

      {/* Badge Flutuante no Topo Esquerdo */}
      <div className="absolute top-4 left-4 z-30 flex items-center gap-2 bg-black/70 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-full text-xs font-oswald uppercase tracking-wider text-white">
        <span className="w-2 h-2 rounded-full bg-[#ff4d00] animate-pulse"></span>
        <span>Mockup em Tempo Real</span>
      </div>

      {/* Legenda dos Itens Ativos no Rodapé */}
      <div className="absolute bottom-4 inset-x-4 z-30 bg-black/85 backdrop-blur-md border border-white/10 p-2.5 rounded-xl flex justify-between items-center text-xs font-oswald uppercase tracking-wider shadow-lg">
        <div className="flex gap-2 items-center flex-wrap">
          {!camiseta && !bone && !pochete ? (
            <span className="text-gray-400">Nenhum item selecionado</span>
          ) : (
            <>
              {camiseta && (
                <span className="bg-[#ff4d00]/20 text-[#ff4d00] border border-[#ff4d00]/30 px-2.5 py-0.5 rounded text-[11px] font-bold">
                  Camiseta {customization.camiseta.cor} ({customization.camiseta.tamanho}) • {estampaCamiseta?.name || 'Estampa'}
                </span>
              )}
              {bone && (
                <span className="bg-white/10 text-white border border-white/20 px-2.5 py-0.5 rounded text-[11px] font-bold">
                  Boné {customization.bone.cor} • {estampaBone?.name || 'Estampa'}
                </span>
              )}
              {pochete && (
                <span className="bg-white/10 text-white border border-white/20 px-2.5 py-0.5 rounded text-[11px] font-bold">
                  Pochete {customization.pochete.cor} • {estampaPochete?.name || 'Estampa'}
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
