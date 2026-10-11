import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { StoreCheckoutModal } from '../components/StoreCheckoutModal';
import { LojaMockupViewer } from '../components/loja/LojaMockupViewer';
import { SEO } from '../components/seo/SEO';
import { Check, ShoppingBag, Truck, House, ShieldCheck, Sparkle, ArrowRight, CaretRight } from '@phosphor-icons/react';

export function Loja() {
  const [loading, setLoading] = useState(true);
  const [storeConfig, setStoreConfig] = useState<any>(null);
  const [shippingConfig, setShippingConfig] = useState<any>(null);

  // Produtos Oficiais (com fallbacks dos valores definidos pelo usuário)
  const [productsData, setProductsData] = useState<any[]>([
    {
      id: 'camiseta',
      name: 'Camiseta Oficial RG',
      price: 99.00,
      sizes: ['P', 'M', 'G', 'GG'],
      colors: ['Preto', 'Laranja'],
      icon: '/images/mockups/icons/icon_tshirt.png',
      description: 'Camiseta premium em algodão penteado com caimento impecável.'
    },
    {
      id: 'bone',
      name: 'Boné Oficial RG',
      price: 68.00,
      sizes: ['Único'],
      colors: ['Preto', 'Laranja'],
      icon: '/images/mockups/icons/icon_cap.png',
      description: 'Boné strapback estruturado de alta durabilidade com personalização frontal.'
    },
    {
      id: 'pochete',
      name: 'Pochete Slim RG',
      price: 73.00,
      sizes: ['Único'],
      colors: ['Preto'],
      icon: '/images/mockups/icons/icon_bag.png',
      description: 'Pochete slim compacta crossbody de alta resistência à água.'
    }
  ]);

  // Lista de Estampas PNG Transparentes
  const [estampasList, setEstampasList] = useState<any[]>([
    { id: 'est_classic', name: 'RG Classic Box', imageUrl: '/images/mockups/estampas/estampa_rg_classic.png', ativo: true },
    { id: 'est_leather', name: 'Stank Gear Club', imageUrl: '/images/mockups/estampas/estampa_rg_leather.png', ativo: true },
    { id: 'est_flame', name: 'Hot Men Flame', imageUrl: '/images/mockups/estampas/estampa_rg_flame.png', ativo: true },
    { id: 'est_bold', name: 'Hard Play Bold', imageUrl: '/images/mockups/estampas/estampa_rg_bold.png', ativo: true },
    { id: 'est_minimalist', name: 'RG Emblem Minimal', imageUrl: '/images/mockups/estampas/estampa_rg_minimalist.png', ativo: true }
  ]);

  // Estado dos 3 itens selecionados no look (pode selecionar 1, 2 ou 3)
  const [selectedItems, setSelectedItems] = useState({
    camiseta: true, // Camiseta inicia pré-selecionada para engajamento imediato
    bone: false,
    pochete: false
  });

  // Aba ativa de configuração quando mais de um item está selecionado
  const [activeConfigTab, setActiveConfigTab] = useState<'camiseta' | 'bone' | 'pochete'>('camiseta');

  // Estado de personalização de cada item
  const [customization, setCustomization] = useState<{
    camiseta: { cor: 'Preto' | 'Laranja'; tamanho: string; estampaId: string };
    bone: { cor: 'Preto' | 'Laranja'; estampaId: string };
    pochete: { cor: 'Preto'; estampaId: string };
  }>({
    camiseta: { cor: 'Preto', tamanho: 'M', estampaId: 'est_classic' },
    bone: { cor: 'Preto', estampaId: 'est_classic' },
    pochete: { cor: 'Preto', estampaId: 'est_classic' }
  });

  // Modal de Checkout / Entrega
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [cartForCheckout, setCartForCheckout] = useState<any[]>([]);

  useEffect(() => {
    fetchStoreData();
  }, []);

  // Garante que a aba ativa aponte para um item selecionado
  useEffect(() => {
    if (!selectedItems[activeConfigTab]) {
      if (selectedItems.camiseta) setActiveConfigTab('camiseta');
      else if (selectedItems.bone) setActiveConfigTab('bone');
      else if (selectedItems.pochete) setActiveConfigTab('pochete');
    }
  }, [selectedItems, activeConfigTab]);

  const fetchStoreData = async () => {
    try {
      const [storeSnap, shippingSnap] = await Promise.all([
        getDoc(doc(db, 'system_settings', 'store_products')),
        getDoc(doc(db, 'system_settings', 'store_shipping'))
      ]);

      if (storeSnap.exists()) {
        const data = storeSnap.data();
        setStoreConfig(data);
        if (data.products && Array.isArray(data.products) && data.products.length > 0) {
          setProductsData(data.products);
        }
        if (data.estampas && Array.isArray(data.estampas) && data.estampas.length > 0) {
          const ativas = data.estampas.filter((e: any) => e.ativo !== false && e.imageUrl);
          if (ativas.length > 0) setEstampasList(ativas);
        }
      }

      if (shippingSnap.exists() && shippingSnap.data().shipping) {
        setShippingConfig(shippingSnap.data().shipping);
      }
    } catch (err) {
      console.error('Erro ao buscar dados da loja:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleItem = (itemKey: 'camiseta' | 'bone' | 'pochete') => {
    setSelectedItems(prev => {
      const nextState = { ...prev, [itemKey]: !prev[itemKey] };
      // Se acabou de ligar, foca na aba desse item
      if (!prev[itemKey]) {
        setActiveConfigTab(itemKey);
      }
      return nextState;
    });
  };

  // Cálculo de Preço Total dos itens selecionados
  const priceCamiseta = productsData.find(p => p.id === 'camiseta')?.price ?? 99.00;
  const priceBone = productsData.find(p => p.id === 'bone')?.price ?? 68.00;
  const pricePochete = productsData.find(p => p.id === 'pochete')?.price ?? 73.00;

  const totalCalculado = 
    (selectedItems.camiseta ? priceCamiseta : 0) +
    (selectedItems.bone ? priceBone : 0) +
    (selectedItems.pochete ? pricePochete : 0);

  const totalItensCount = 
    (selectedItems.camiseta ? 1 : 0) +
    (selectedItems.bone ? 1 : 0) +
    (selectedItems.pochete ? 1 : 0);

  const handleAvancarParaEntrega = () => {
    if (totalItensCount === 0) {
      alert('Por favor, selecione ao menos um produto (Camiseta, Boné ou Pochete) para continuar.');
      return;
    }

    const itemsParaCheckout: any[] = [];

    if (selectedItems.camiseta) {
      const est = estampasList.find(e => e.id === customization.camiseta.estampaId);
      itemsParaCheckout.push({
        id: 'camiseta',
        name: `Camiseta Oficial RG (${customization.camiseta.cor}) - ${est?.name || 'Personalizada'}`,
        title: `Camiseta Oficial RG (${customization.camiseta.cor})`,
        price: priceCamiseta,
        quantity: 1,
        size: customization.camiseta.tamanho,
        color: customization.camiseta.cor,
        estampa: est?.name || 'Personalizada',
        estampaUrl: est?.imageUrl || '',
        image: customization.camiseta.cor === 'Laranja' ? '/images/mockups/model_tshirt_orange.jpg' : '/images/mockups/model_tshirt_black.jpg'
      });
    }

    if (selectedItems.bone) {
      const est = estampasList.find(e => e.id === customization.bone.estampaId);
      itemsParaCheckout.push({
        id: 'bone',
        name: `Boné Oficial RG (${customization.bone.cor}) - ${est?.name || 'Personalizado'}`,
        title: `Boné Oficial RG (${customization.bone.cor})`,
        price: priceBone,
        quantity: 1,
        size: 'Único',
        color: customization.bone.cor,
        estampa: est?.name || 'Personalizada',
        estampaUrl: est?.imageUrl || '',
        image: customization.bone.cor === 'Laranja' ? '/images/mockups/model_hat_orange.jpg' : '/images/mockups/model_hat_black.jpg'
      });
    }

    if (selectedItems.pochete) {
      const est = estampasList.find(e => e.id === customization.pochete.estampaId);
      itemsParaCheckout.push({
        id: 'pochete',
        name: `Pochete Slim RG (Preto) - ${est?.name || 'Personalizada'}`,
        title: `Pochete Slim RG (Preto)`,
        price: pricePochete,
        quantity: 1,
        size: 'Único',
        color: 'Preto',
        estampa: est?.name || 'Personalizada',
        estampaUrl: est?.imageUrl || '',
        image: '/images/mockups/model_bag_black.jpg'
      });
    }

    setCartForCheckout(itemsParaCheckout);
    setIsCheckoutOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white pt-24 pb-20 selection:bg-[#ff4d00] selection:text-black">
      <SEO
        title={storeConfig?.seoTitle || "Loja Oficial & Customizador | RG Bar Club"}
        description={storeConfig?.seoDescription || "Monte seu look exclusivo com Camiseta, Boné e Pochete Slim personalizados do RG Bar Club."}
        keywords={storeConfig?.seoKeywords || "loja rg bar club, camiseta rg, boné rg, pochete slim"}
        noindex={storeConfig?.seoNoindex}
        ogTitle={storeConfig?.ogTitle}
        ogDescription={storeConfig?.ogDescription}
        ogImage={storeConfig?.seoImage}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* CABEÇALHO DA PÁGINA */}
        <div className="text-center mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 bg-[#ff4d00]/10 border border-[#ff4d00]/30 px-3.5 py-1 rounded-full text-xs font-oswald uppercase tracking-widest text-[#ff4d00]">
            <Sparkle size={14} weight="fill" />
            <span>Coleção Oficial 2026 • Customizador em Tempo Real</span>
          </div>
          <h1 className="font-oswald text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-wider text-white">
            Monte Seu Look <span className="text-[#ff4d00]">Exclusivo</span>
          </h1>
          <p className="font-barlow text-gray-400 max-w-2xl mx-auto text-sm sm:text-base">
            Selecione suas peças, personalize a cor, tamanho e a estampa oficial. Visualize cada detalhe no modelo ao vivo antes de finalizar.
          </p>
        </div>

        {/* GRID PRINCIPAL: LADO ESQUERDO (MOCKUP) | LADO DIREITO (CUSTOMIZADOR) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          
          {/* COLUNA ESQUERDA: MOCKUP AO VIVO */}
          <div className="lg:col-span-5 flex flex-col items-center sticky top-28 space-y-4">
            <LojaMockupViewer
              selectedItems={selectedItems}
              customization={customization}
              estampas={estampasList}
            />

            {/* SELOS DE QUALIDADE & GARANTIA */}
            <div className="w-full max-w-[480px] grid grid-cols-2 gap-3 text-xs font-barlow text-gray-400">
              <div className="bg-white/5 border border-white/10 p-2.5 rounded-lg flex items-center gap-2.5">
                <House size={20} className="text-[#ff4d00] shrink-0" />
                <span>Retirada no RG Bar Club em <strong>3 dias úteis</strong></span>
              </div>
              <div className="bg-white/5 border border-white/10 p-2.5 rounded-lg flex items-center gap-2.5">
                <ShieldCheck size={20} className="text-green-400 shrink-0" />
                <span>Algodão penteado premium & estampa de alta fixação</span>
              </div>
            </div>
          </div>

          {/* COLUNA DIREITA: SELETOR DE PRODUTOS & PERSONALIZAÇÃO */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* ETAPA 1: OS 3 BLOCOS DE PRODUTOS (MESMA LINHA) */}
            <div className="bg-[#0C0C0C] border border-white/10 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center border-b border-white/10 pb-3">
                <span className="font-oswald text-xs uppercase tracking-widest text-gray-400">Passo 1 de 2</span>
                <span className="font-oswald text-xs uppercase tracking-widest text-[#ff4d00] font-bold">
                  {totalItensCount} {totalItensCount === 1 ? 'item selecionado' : 'itens selecionados'}
                </span>
              </div>

              <h2 className="font-oswald text-xl uppercase tracking-wider text-white">
                Escolha Suas Peças
              </h2>

              {/* OS 3 CARDS LADO A LADO */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                
                {/* CARD 1: CAMISETA (R$ 99,00) */}
                <button
                  type="button"
                  onClick={() => toggleItem('camiseta')}
                  className={`p-4 rounded-xl border transition-all text-left flex flex-col justify-between gap-3 relative cursor-pointer ${
                    selectedItems.camiseta
                      ? 'border-[#ff4d00] bg-[#ff4d00]/10 shadow-[0_0_20px_rgba(255,77,0,0.2)]'
                      : 'border-white/10 bg-black/50 hover:border-white/30 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <img src="/images/mockups/icons/icon_tshirt.png" alt="Camiseta" className="w-12 h-12 object-contain" />
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors ${
                      selectedItems.camiseta ? 'bg-[#ff4d00] border-[#ff4d00] text-black' : 'border-white/20'
                    }`}>
                      {selectedItems.camiseta && <Check size={12} weight="bold" />}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-oswald uppercase text-gray-400 block tracking-wider">Vestuário</span>
                    <h3 className="font-oswald text-base font-bold uppercase text-white leading-tight">Camiseta Oficial</h3>
                    <div className="mt-1 font-oswald text-lg font-black text-[#ff4d00]">
                      R$ {Number(priceCamiseta).toFixed(2).replace('.', ',')}
                    </div>
                  </div>
                </button>

                {/* CARD 2: BONÉ (R$ 68,00) */}
                <button
                  type="button"
                  onClick={() => toggleItem('bone')}
                  className={`p-4 rounded-xl border transition-all text-left flex flex-col justify-between gap-3 relative cursor-pointer ${
                    selectedItems.bone
                      ? 'border-[#ff4d00] bg-[#ff4d00]/10 shadow-[0_0_20px_rgba(255,77,0,0.2)]'
                      : 'border-white/10 bg-black/50 hover:border-white/30 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <img src="/images/mockups/icons/icon_cap.png" alt="Boné" className="w-12 h-12 object-contain" />
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors ${
                      selectedItems.bone ? 'bg-[#ff4d00] border-[#ff4d00] text-black' : 'border-white/20'
                    }`}>
                      {selectedItems.bone && <Check size={12} weight="bold" />}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-oswald uppercase text-gray-400 block tracking-wider">Acessório</span>
                    <h3 className="font-oswald text-base font-bold uppercase text-white leading-tight">Boné Strapback</h3>
                    <div className="mt-1 font-oswald text-lg font-black text-[#ff4d00]">
                      R$ {Number(priceBone).toFixed(2).replace('.', ',')}
                    </div>
                  </div>
                </button>

                {/* CARD 3: POCHETE SLIM (R$ 73,00) */}
                <button
                  type="button"
                  onClick={() => toggleItem('pochete')}
                  className={`p-4 rounded-xl border transition-all text-left flex flex-col justify-between gap-3 relative cursor-pointer ${
                    selectedItems.pochete
                      ? 'border-[#ff4d00] bg-[#ff4d00]/10 shadow-[0_0_20px_rgba(255,77,0,0.2)]'
                      : 'border-white/10 bg-black/50 hover:border-white/30 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <img src="/images/mockups/icons/icon_bag.png" alt="Pochete Slim" className="w-12 h-12 object-contain" />
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors ${
                      selectedItems.pochete ? 'bg-[#ff4d00] border-[#ff4d00] text-black' : 'border-white/20'
                    }`}>
                      {selectedItems.pochete && <Check size={12} weight="bold" />}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-oswald uppercase text-gray-400 block tracking-wider">Acessório</span>
                    <h3 className="font-oswald text-base font-bold uppercase text-white leading-tight">Pochete Slim</h3>
                    <div className="mt-1 font-oswald text-lg font-black text-[#ff4d00]">
                      R$ {Number(pricePochete).toFixed(2).replace('.', ',')}
                    </div>
                  </div>
                </button>

              </div>
            </div>

            {/* SE NENHUM ITEM SELECIONADO: AVISO AMIGÁVEL */}
            {totalItensCount === 0 && (
              <div className="bg-white/5 border border-dashed border-white/20 rounded-2xl p-8 text-center space-y-3">
                <ShoppingBag size={40} className="mx-auto text-gray-500" />
                <h3 className="font-oswald text-lg uppercase tracking-wider text-gray-300">
                  Nenhum item selecionado
                </h3>
                <p className="text-xs text-gray-500 max-w-sm mx-auto font-barlow">
                  Clique em um ou mais dos 3 cards acima para começar a personalizar a cor, o tamanho e a estampa no mockup ao vivo.
                </p>
              </div>
            )}

            {/* ETAPA 2: PERSONALIZAÇÃO DO(S) ITEM(NS) SELECIONADO(S) */}
            {totalItensCount > 0 && (
              <div className="bg-[#0C0C0C] border border-white/10 rounded-2xl p-6 space-y-6">
                
                {/* SELETOR DE ABA (SE MAIS DE UM ITEM ESTIVER ATIVO) */}
                {totalItensCount > 1 && (
                  <div className="flex border-b border-white/10 gap-2 pb-3">
                    {selectedItems.camiseta && (
                      <button
                        onClick={() => setActiveConfigTab('camiseta')}
                        className={`px-4 py-2 rounded-lg font-oswald text-xs uppercase tracking-wider transition-colors flex items-center gap-2 ${
                          activeConfigTab === 'camiseta'
                            ? 'bg-[#ff4d00] text-black font-bold'
                            : 'bg-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        Camiseta
                      </button>
                    )}
                    {selectedItems.bone && (
                      <button
                        onClick={() => setActiveConfigTab('bone')}
                        className={`px-4 py-2 rounded-lg font-oswald text-xs uppercase tracking-wider transition-colors flex items-center gap-2 ${
                          activeConfigTab === 'bone'
                            ? 'bg-[#ff4d00] text-black font-bold'
                            : 'bg-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        Boné
                      </button>
                    )}
                    {selectedItems.pochete && (
                      <button
                        onClick={() => setActiveConfigTab('pochete')}
                        className={`px-4 py-2 rounded-lg font-oswald text-xs uppercase tracking-wider transition-colors flex items-center gap-2 ${
                          activeConfigTab === 'pochete'
                            ? 'bg-[#ff4d00] text-black font-bold'
                            : 'bg-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        Pochete Slim
                      </button>
                    )}
                  </div>
                )}

                {/* PAINEL DE CUSTOMIZAÇÃO DO ITEM ATIVO */}
                <div className="space-y-6">
                  
                  {/* CABEÇALHO DO ITEM EM FOCO */}
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-oswald text-[#ff4d00] uppercase tracking-widest block font-bold">Personalizando</span>
                      <h3 className="font-oswald text-2xl uppercase tracking-wider font-bold text-white">
                        {activeConfigTab === 'camiseta' && 'Camiseta Oficial RG'}
                        {activeConfigTab === 'bone' && 'Boné Strapback RG'}
                        {activeConfigTab === 'pochete' && 'Pochete Slim RG'}
                      </h3>
                    </div>
                    <span className="font-oswald text-xl text-[#ff4d00] font-black">
                      R$ {Number(activeConfigTab === 'camiseta' ? priceCamiseta : activeConfigTab === 'bone' ? priceBone : pricePochete).toFixed(2).replace('.', ',')}
                    </span>
                  </div>

                  {/* 1. SELEÇÃO DE COR */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="font-oswald text-xs uppercase tracking-wider text-gray-400">
                        1. Escolha a Cor: <strong className="text-white ml-1">{activeConfigTab === 'pochete' ? 'Preto' : customization[activeConfigTab].cor}</strong>
                      </label>
                      {activeConfigTab === 'pochete' && (
                        <span className="text-[10px] text-gray-500 font-oswald uppercase">Exclusivo na cor preta</span>
                      )}
                    </div>

                    <div className="flex gap-3">
                      {activeConfigTab === 'pochete' ? (
                        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-[#ff4d00] bg-[#ff4d00]/10 text-white font-oswald text-xs uppercase font-bold">
                          <span className="w-4 h-4 rounded-full bg-black border border-white/40"></span>
                          <span>Preto Oficial</span>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setCustomization(prev => ({
                                ...prev,
                                [activeConfigTab]: { ...prev[activeConfigTab], cor: 'Preto' }
                              }));
                            }}
                            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border transition-all cursor-pointer font-oswald text-xs uppercase font-bold ${
                              customization[activeConfigTab].cor === 'Preto'
                                ? 'border-[#ff4d00] bg-[#ff4d00]/10 text-white shadow-[0_0_15px_rgba(255,77,0,0.3)]'
                                : 'border-white/10 bg-black/60 text-gray-400 hover:text-white hover:border-white/30'
                            }`}
                          >
                            <span className="w-4 h-4 rounded-full bg-black border border-white/40"></span>
                            <span>Preto</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setCustomization(prev => ({
                                ...prev,
                                [activeConfigTab]: { ...prev[activeConfigTab], cor: 'Laranja' }
                              }));
                            }}
                            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border transition-all cursor-pointer font-oswald text-xs uppercase font-bold ${
                              customization[activeConfigTab].cor === 'Laranja'
                                ? 'border-[#ff4d00] bg-[#ff4d00]/15 text-white shadow-[0_0_15px_rgba(255,77,0,0.3)]'
                                : 'border-white/10 bg-black/60 text-gray-400 hover:text-white hover:border-white/30'
                            }`}
                          >
                            <span className="w-4 h-4 rounded-full bg-[#ff4d00] border border-white/30"></span>
                            <span>Laranja RG</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* 2. SELEÇÃO DE TAMANHO (APENAS PARA CAMISETA) */}
                  {activeConfigTab === 'camiseta' ? (
                    <div className="space-y-3 pt-2 border-t border-white/10">
                      <div className="flex justify-between items-center">
                        <label className="font-oswald text-xs uppercase tracking-wider text-gray-400">
                          2. Escolha o Tamanho: <strong className="text-white ml-1">{customization.camiseta.tamanho}</strong>
                        </label>
                        <span className="text-[10px] text-gray-500 font-oswald uppercase">Grade Regular</span>
                      </div>

                      <div className="grid grid-cols-4 gap-2.5">
                        {['P', 'M', 'G', 'GG'].map(tam => (
                          <button
                            key={tam}
                            type="button"
                            onClick={() => {
                              setCustomization(prev => ({
                                ...prev,
                                camiseta: { ...prev.camiseta, tamanho: tam }
                              }));
                            }}
                            className={`py-3 rounded-xl border font-oswald text-sm uppercase font-bold transition-all cursor-pointer ${
                              customization.camiseta.tamanho === tam
                                ? 'border-[#ff4d00] bg-[#ff4d00] text-black shadow-[0_0_15px_rgba(255,77,0,0.4)]'
                                : 'border-white/10 bg-black/60 text-gray-300 hover:border-white/30 hover:text-white'
                            }`}
                          >
                            {tam}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 pt-2 border-t border-white/10">
                      <label className="font-oswald text-xs uppercase tracking-wider text-gray-400">
                        2. Tamanho
                      </label>
                      <div className="inline-block bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider text-gray-300">
                        Tamanho Único Ajustável
                      </div>
                    </div>
                  )}

                  {/* 3. SELEÇÃO DA ESTAMPA PERSONALIZADA (PNG TRANSPARENTE) */}
                  <div className="space-y-3 pt-2 border-t border-white/10">
                    <div className="flex justify-between items-center">
                      <label className="font-oswald text-xs uppercase tracking-wider text-gray-400">
                        3. Escolha a Estampa Oficial
                      </label>
                      <span className="text-[10px] text-gray-500 font-oswald uppercase">
                        PNG Alta Resolução
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {estampasList.map(est => {
                        const isSelected = customization[activeConfigTab].estampaId === est.id;
                        return (
                          <button
                            key={est.id}
                            type="button"
                            onClick={() => {
                              setCustomization(prev => ({
                                ...prev,
                                [activeConfigTab]: { ...prev[activeConfigTab], estampaId: est.id }
                              }));
                            }}
                            className={`p-3 rounded-xl border transition-all text-center flex flex-col items-center justify-between gap-2.5 cursor-pointer relative group ${
                              isSelected
                                ? 'border-[#ff4d00] bg-[#ff4d00]/10 shadow-[0_0_15px_rgba(255,77,0,0.25)]'
                                : 'border-white/10 bg-black/60 hover:border-white/30'
                            }`}
                          >
                            {/* Preview da Estampa em Fundo Xadrez Transparente */}
                            <div
                              className="w-16 h-16 rounded-lg flex items-center justify-center p-2 relative overflow-hidden border border-white/10"
                              style={{
                                backgroundImage: `linear-gradient(45deg, #181818 25%, transparent 25%), linear-gradient(-45deg, #181818 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #181818 75%), linear-gradient(-45deg, transparent 75%, #181818 75%)`,
                                backgroundSize: '12px 12px',
                                backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
                                backgroundColor: '#0e0e0e'
                              }}
                            >
                              <img
                                src={est.imageUrl}
                                alt={est.name}
                                className="max-w-full max-h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] group-hover:scale-105 transition-transform"
                              />
                            </div>
                            <span className="font-oswald text-xs uppercase tracking-wider text-gray-200 block truncate w-full">
                              {est.name}
                            </span>
                            {isSelected && (
                              <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-[#ff4d00] text-black flex items-center justify-center">
                                <Check size={10} weight="bold" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* RESUMO DO PEDIDO & BOTÃO DE AVANÇO */}
            {totalItensCount > 0 && (
              <div className="bg-[#0C0C0C] border border-[#ff4d00]/30 rounded-2xl p-6 space-y-4 shadow-[0_10px_30px_rgba(0,0,0,0.9)]">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-white/10 pb-4">
                  <div>
                    <span className="font-oswald text-xs uppercase tracking-widest text-gray-400 block">Total do Look</span>
                    <div className="font-oswald text-3xl font-black text-[#ff4d00]">
                      R$ {Number(totalCalculado).toFixed(2).replace('.', ',')}
                    </div>
                  </div>

                  <div className="text-right sm:text-right text-xs text-gray-400 font-barlow">
                    <p>✓ Retirada disponível no RG Bar Club em <strong>3 dias úteis</strong></p>
                    <p>✓ Ou envio para todo o Brasil via transportadora</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAvancarParaEntrega}
                  className="w-full bg-[#ff4d00] hover:bg-[#ff6a2a] text-black font-oswald text-base sm:text-lg uppercase tracking-wider font-black py-4 px-6 rounded-xl transition-all shadow-[0_0_30px_rgba(255,77,0,0.4)] flex items-center justify-center gap-3 cursor-pointer group"
                >
                  <span>Avançar para Entrega & Pagamento</span>
                  <ArrowRight size={22} weight="bold" className="group-hover:translate-x-1.5 transition-transform" />
                </button>
              </div>
            )}

          </div>

        </div>
      </div>

      {/* MODAL DE CHECKOUT COM OPÇÃO DE RETIRADA (3 DIAS ÚTEIS) OU FRETE CALCULADO */}
      {isCheckoutOpen && (
        <StoreCheckoutModal
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          cartItems={cartForCheckout}
          shippingConfig={shippingConfig}
          onClearCart={() => {
            setIsCheckoutOpen(false);
            alert('🎉 Pedido realizado com sucesso! Você receberá os detalhes e o código do pedido por e-mail e WhatsApp.');
          }}
        />
      )}
    </div>
  );
}
