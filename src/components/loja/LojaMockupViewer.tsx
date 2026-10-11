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
  const corPochete = 'Preto'; // Pochete slim estritamente preta

  // Imagem base frontal oficial (homem brasileiro ~40 anos, óculos escuros, pele bronzeada, frontal)
  const baseImage = '/images/mockups/model_front_base.jpg';

  // Buscar estampas selecionadas para exibição no resumo/legenda
  const estampaCamiseta = estampas.find(e => e.id === customization.camiseta.estampaId);
  const estampaBone = estampas.find(e => e.id === customization.bone.estampaId);
  const estampaPochete = estampas.find(e => e.id === customization.pochete.estampaId);

  return (
    <div className="relative w-full max-w-[480px] mx-auto rounded-2xl overflow-hidden bg-[#0A0A0A] border border-white/15 shadow-[0_15px_50px_rgba(0,0,0,0.85)] aspect-[3/4] flex items-center justify-center select-none group">
      {/* 1. Imagem Base do Modelo Frontal (Sem Peças) */}
      <img
        src={baseImage}
        alt="Modelo Frontal RG Bar Club"
        className="w-full h-full object-cover object-top transition-opacity duration-300 pointer-events-none"
      />

      {/* 2. Camada da Camiseta (Preta ou Laranja) perfeitamente alinhada */}
      {camiseta && (
        <img
          src={corCamiseta === 'Laranja' ? '/images/mockups/layer_tshirt_orange.png' : '/images/mockups/layer_tshirt_black.png'}
          alt={`Camiseta ${corCamiseta}`}
          className="absolute inset-0 w-full h-full object-cover object-top transition-all duration-300 pointer-events-none z-10"
        />
      )}

      {/* 3. ESTAMPA DEMONSTRATIVA OBRIGATÓRIA DA CAMISETA: "LEATHER" + "RG CLUB | SP | BR" */}
      {camiseta && (
        <div
          className="absolute pointer-events-none transition-all duration-300 flex items-center justify-center"
          style={{
            top: '58%',
            left: '50%',
            width: '27%',
            transform: 'translate(-50%, -50%)',
            zIndex: 15
          }}
        >
          <RGPrintGraphic
            text="LEATHER"
            itemColor={corCamiseta}
            className="w-full filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
            showSecondary={true}
          />
        </div>
      )}

      {/* 4. Camada do Boné Frontal (Preto ou Laranja) */}
      {bone && (
        <div
          className="absolute pointer-events-none transition-all duration-300 z-20"
          style={{
            top: '0%',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '42%',
            height: '24%'
          }}
        >
          <img
            src={corBone === 'Laranja' ? '/images/mockups/layer_cap_orange.png' : '/images/mockups/layer_cap_black.png'}
            alt={`Boné ${corBone}`}
            className="w-full h-full object-contain object-top drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]"
          />

          {/* ESTAMPA DEMONSTRATIVA OBRIGATÓRIA DO BONÉ: "LEATHER" + "RG CLUB | SP | BR" */}
          <div
            className="absolute pointer-events-none flex items-center justify-center"
            style={{
              top: '45%',
              left: '50%',
              width: '48%',
              transform: 'translate(-50%, -50%)',
              zIndex: 22
            }}
          >
            <RGPrintGraphic
              text="LEATHER"
              itemColor={corBone}
              className="w-full filter drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] scale-85"
              showSecondary={true}
            />
          </div>
        </div>
      )}

      {/* 5. Camada da Pochete Slim Preta (Sempre sobre a camiseta e corpo - Z-INDEX 25) */}
      {pochete && (
        <div
          className="absolute pointer-events-none transition-all duration-300 z-25"
          style={{
            top: '48%',
            left: '52%',
            width: '48%',
            height: '42%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <img
            src="/images/mockups/layer_bag_black.png"
            alt="Pochete Slim Preta"
            className="w-full h-full object-contain filter drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]"
          />

          {/* ESTAMPA DEMONSTRATIVA OBRIGATÓRIA DA POCHETE: "LEATHER" + "RG CLUB | SP | BR" */}
          <div
            className="absolute pointer-events-none flex items-center justify-center"
            style={{
              top: '50%',
              left: '46%',
              width: '38%',
              transform: 'translate(-50%, -50%) rotate(24deg)',
              zIndex: 26
            }}
          >
            <RGPrintGraphic
              text="LEATHER"
              itemColor="Preto"
              className="w-full filter drop-shadow-[0_2px_5px_rgba(0,0,0,0.9)] scale-90"
              showSecondary={true}
            />
          </div>
        </div>
      )}

      {/* Marca d'água / Logo RG DRESS CODE Oficial no Topo */}
      <div className="absolute top-4 right-4 z-30 pointer-events-none flex flex-col items-end">
        <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md border border-white/15 px-3 py-1 rounded-full shadow-lg">
          <span className="w-2 h-2 rounded-full bg-[#ff4d00] animate-pulse"></span>
          <span className="font-oswald font-black text-xs uppercase tracking-widest text-white">
            RG DRESS CODE
          </span>
        </div>
      </div>

      {/* SELETOR RÁPIDO DE TAMANHOS (LATERAL ESQUERDA) */}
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

      {/* Badge Flutuante no Topo Esquerdo */}
      <div className="absolute top-4 left-4 z-30 flex items-center gap-2 bg-black/70 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-full text-xs font-oswald uppercase tracking-wider text-white">
        <span className="w-2 h-2 rounded-full bg-[#ff4d00] animate-pulse"></span>
        <span>Mockup em Tempo Real</span>
      </div>

      {/* Legenda dos Itens Ativos no Rodapé */}
      <div className="absolute bottom-4 inset-x-4 z-30 bg-black/85 backdrop-blur-md border border-white/10 p-2.5 rounded-xl flex justify-between items-center text-xs font-oswald uppercase tracking-wider shadow-lg">
        <div className="flex gap-2 items-center flex-wrap">
          {!camiseta && !bone && !pochete ? (
            <span className="text-gray-400">Nenhum item selecionado • Modelo base</span>
          ) : (
            <>
              {camiseta && (
                <span className="bg-[#ff4d00]/20 text-[#ff4d00] border border-[#ff4d00]/30 px-2.5 py-0.5 rounded text-[11px] font-bold">
                  Camiseta {customization.camiseta.cor} ({customization.camiseta.tamanho}) • Estampa: {estampaCamiseta?.name || 'RG BAR'}
                </span>
              )}
              {bone && (
                <span className="bg-white/10 text-white border border-white/20 px-2.5 py-0.5 rounded text-[11px] font-bold">
                  Boné {customization.bone.cor} • Estampa: {estampaBone?.name || 'RG BAR'}
                </span>
              )}
              {pochete && (
                <span className="bg-white/10 text-white border border-white/20 px-2.5 py-0.5 rounded text-[11px] font-bold">
                  Pochete Preta • Estampa: {estampaPochete?.name || 'RG BAR'}
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
