import React from 'react';

interface MockupViewerProps {
  selectedItems: {
    camiseta: boolean;
    bone: boolean;
    pochete: boolean;
  };
  customization: {
    camiseta: { cor: 'Preto' | 'Laranja'; tamanho: string; estampaId: string };
    bone: { cor: 'Preto' | 'Laranja'; estampaId: string };
    pochete: { cor: 'Preto'; estampaId: string };
  };
  estampas: Array<{ id: string; name: string; imageUrl: string }>;
}

export function LojaMockupViewer({ selectedItems, customization, estampas }: MockupViewerProps) {
  const { camiseta, bone, pochete } = selectedItems;

  // Determinar a imagem base do modelo correspondente à combinação
  let baseImage = '/images/mockups/model_base.jpg';

  const corCamiseta = customization.camiseta.cor;
  const corBone = customization.bone.cor;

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

  // Buscar URLs das estampas selecionadas
  const estampaCamiseta = estampas.find(e => e.id === customization.camiseta.estampaId);
  const estampaBone = estampas.find(e => e.id === customization.bone.estampaId);
  const estampaPochete = estampas.find(e => e.id === customization.pochete.estampaId);

  return (
    <div className="relative w-full max-w-[480px] mx-auto rounded-xl overflow-hidden bg-[#0A0A0A] border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.8)] aspect-[3/4] flex items-center justify-center select-none group">
      {/* Imagem do Homem Real Modelo */}
      <img
        src={baseImage}
        alt="Mockup Modelo RG Bar Club"
        className="w-full h-full object-cover object-top transition-opacity duration-300 pointer-events-none"
      />

      {/* Camada do Boné Sobreposto (caso combo especial) */}
      {bone && !camiseta && pochete && (
        <div
          className="absolute pointer-events-none transition-all duration-300"
          style={{ top: '3.5%', left: '42%', width: '16%' }}
        >
          <img
            src={corBone === 'Laranja' ? '/images/mockups/model_hat_orange.jpg' : '/images/mockups/model_hat_black.jpg'}
            alt="Boné"
            className="w-full object-cover clip-hat opacity-0"
          />
        </div>
      )}

      {/* Estampa da Camiseta (Centralizada no peito) */}
      {camiseta && estampaCamiseta?.imageUrl && (
        <div
          className="absolute pointer-events-none transition-all duration-300 flex items-center justify-center"
          style={{
            top: '29.5%',
            left: '49%',
            width: '13.5%',
            height: '13.5%',
            transform: 'translate(-50%, -50%)',
            zIndex: 10
          }}
        >
          <img
            src={estampaCamiseta.imageUrl}
            alt={estampaCamiseta.name}
            className="max-w-full max-h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]"
            style={{
              mixBlendMode: corCamiseta === 'Laranja' ? 'multiply' : 'screen',
              opacity: 0.95
            }}
          />
        </div>
      )}

      {/* Estampa do Boné (Frontal no cap) */}
      {bone && estampaBone?.imageUrl && (
        <div
          className="absolute pointer-events-none transition-all duration-300 flex items-center justify-center"
          style={{
            top: '9%',
            left: '49.5%',
            width: '5.5%',
            height: '5.5%',
            transform: 'translate(-50%, -50%)',
            zIndex: 15
          }}
        >
          <img
            src={estampaBone.imageUrl}
            alt={estampaBone.name}
            className="max-w-full max-h-full object-contain filter drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"
            style={{
              mixBlendMode: corBone === 'Laranja' ? 'multiply' : 'screen',
              opacity: 0.95
            }}
          />
        </div>
      )}

      {/* Estampa da Pochete Slim (SEMPRE por cima da camiseta, zIndex: 20) */}
      {pochete && estampaPochete?.imageUrl && (
        <div
          className="absolute pointer-events-none transition-all duration-300 flex items-center justify-center"
          style={{
            top: '31%',
            left: '45.5%',
            width: '7.5%',
            height: '7.5%',
            transform: 'translate(-50%, -50%) rotate(22deg)',
            zIndex: 25
          }}
        >
          <img
            src={estampaPochete.imageUrl}
            alt={estampaPochete.name}
            className="max-w-full max-h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
            style={{
              mixBlendMode: 'screen',
              opacity: 0.95
            }}
          />
        </div>
      )}

      {/* Badge Flutuante no Topo */}
      <div className="absolute top-4 left-4 z-30 flex items-center gap-2 bg-black/70 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-full text-xs font-oswald uppercase tracking-wider text-white">
        <span className="w-2 h-2 rounded-full bg-[#ff4d00] animate-pulse"></span>
        <span>Mockup ao Vivo</span>
      </div>

      {/* Legenda dos Itens Ativos no Rodapé */}
      <div className="absolute bottom-4 inset-x-4 z-30 bg-black/80 backdrop-blur-md border border-white/10 p-2.5 rounded-lg flex justify-between items-center text-xs font-oswald uppercase tracking-wider">
        <div className="flex gap-2 items-center flex-wrap">
          {!camiseta && !bone && !pochete ? (
            <span className="text-gray-400">Nenhum item selecionado</span>
          ) : (
            <>
              {camiseta && (
                <span className="bg-[#ff4d00]/20 text-[#ff4d00] border border-[#ff4d00]/30 px-2 py-0.5 rounded text-[11px] font-bold">
                  Camiseta {customization.camiseta.cor} ({customization.camiseta.tamanho})
                </span>
              )}
              {bone && (
                <span className="bg-white/10 text-white border border-white/20 px-2 py-0.5 rounded text-[11px] font-bold">
                  Boné {customization.bone.cor}
                </span>
              )}
              {pochete && (
                <span className="bg-white/10 text-white border border-white/20 px-2 py-0.5 rounded text-[11px] font-bold">
                  Pochete Slim
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
