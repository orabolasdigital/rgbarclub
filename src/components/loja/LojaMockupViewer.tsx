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
    pochete: { cor: 'Preto' | 'Laranja'; estampaId: string };
  };
  estampas?: Array<{ id: string; name: string; text?: string; imageUrl?: string }>;
  onSizeChange?: (size: string) => void;
}

/**
 * Retorna o arquivo JPG final correspondente a uma das 18 combinações de peças.
 * Todas as imagens já contêm o modelo e as peças com estampa padrão LEATHER aplicada.
 */
function getMockupSrc(
  selectedItems: { camiseta: boolean; bone: boolean; pochete: boolean },
  customization: {
    camiseta: { cor: 'Preto' | 'Laranja' };
    bone: { cor: 'Preto' | 'Laranja' };
    pochete: { cor: 'Preto' | 'Laranja' };
  }
): string {
  const { camiseta, bone, pochete } = selectedItems;
  const corCamiseta = customization.camiseta.cor === 'Laranja' ? 'laranja' : 'preta';
  const corBone = customization.bone.cor === 'Laranja' ? 'laranja' : 'preto';

  // 1. Todas as 3 peças
  if (camiseta && bone && pochete) {
    return `/images/mockups/mockup-camiseta-${corCamiseta}-bone-${corBone}-pochete-preta.jpg`;
  }

  // 2. Duplas de peças
  if (camiseta && bone) {
    return `/images/mockups/mockup-camiseta-${corCamiseta}-bone-${corBone}.jpg`;
  }
  if (camiseta && pochete) {
    return `/images/mockups/mockup-camiseta-${corCamiseta}-pochete-preta.jpg`;
  }
  if (bone && pochete) {
    return `/images/mockups/mockup-bone-${corBone}-pochete-preta.jpg`;
  }

  // 3. Peças individuais
  if (camiseta) {
    return `/images/mockups/mockup-camiseta-${corCamiseta}.jpg`;
  }
  if (bone) {
    return `/images/mockups/mockup-bone-${corBone}.jpg`;
  }
  if (pochete) {
    return `/images/mockups/mockup-pochete-preta.jpg`;
  }

  // 4. Nenhuma peça selecionada (modelo base frontal)
  return `/images/mockups/mockup-base.jpg`;
}

export function LojaMockupViewer({ selectedItems, customization }: MockupViewerProps) {
  const mockupSrc = getMockupSrc(selectedItems, customization);

  return (
    <div className="relative w-full max-w-[480px] mx-auto rounded-2xl overflow-hidden bg-[#0A0A0A] border border-white/15 shadow-[0_15px_50px_rgba(0,0,0,0.85)] aspect-[3/4] flex items-center justify-center select-none">
      <img
        src={mockupSrc}
        alt="Mockup RG Dress Code"
        className="w-full h-full object-cover object-top transition-opacity duration-300"
      />
    </div>
  );
}

