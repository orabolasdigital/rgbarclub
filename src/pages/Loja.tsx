import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { StoreCheckoutModal } from '../components/StoreCheckoutModal';
import { LojaMockupViewer } from '../components/loja/LojaMockupViewer';
import { RGPrintGraphic } from '../components/loja/RGPrintGraphic';
import { PrintZoomModal } from '../components/loja/PrintZoomModal';
import {
  INITIAL_OFFICIAL_PRODUCTS,
  INITIAL_OFFICIAL_ESTAMPAS,
  StoreEstampa,
  StoreProduct
} from '../components/loja/storeConstants';
import { SEO } from '../components/seo/SEO';
import {
  Check,
  ShoppingBag,
  House,
  ShieldCheck,
  Sparkle,
  ArrowRight,
  TShirt,
  BaseballCap,
  Bag,
  MagnifyingGlassPlus,
  MagnifyingGlass
} from '@phosphor-icons/react';

export function Loja() {
  const [loading, setLoading] = useState(true);
  const [storeConfig, setStoreConfig] = useState<any>(null);
  const [shippingConfig, setShippingConfig] = useState<any>(null);

  // Produtos Oficiais (com fallbacks dos valores oficiais)
  const [productsData, setProductsData] = useState<StoreProduct[]>(INITIAL_OFFICIAL_PRODUCTS);

  // Lista Oficial das 30 Estampas Cadastradas Dinamicamente
  const [estampasList, setEstampasList] = useState<StoreEstampa[]>(INITIAL_OFFICIAL_ESTAMPAS);

  // Filtro/busca por estampa
  const [searchEstampa, setSearchEstampa] = useState('');

  // Estado dos 3 itens selecionados no look (pode selecionar 1, 2 ou 3 independentes)
  const [selectedItems, setSelectedItems] = useState({
    camiseta: true, // Camiseta inicia pré-selecionada para engajamento imediato
    bone: false,
    pochete: false
  });

  // Aba ativa de configuração quando mais de um item está selecionado
  const [activeConfigTab, setActiveConfigTab] = useState<'camiseta' | 'bone' | 'pochete'>('camiseta');

  // Estado de personalização independente de cada item
  const [customization, setCustomization] = useState<{
    camiseta: { cor: 'Preto' | 'Laranja'; tamanho: string; estampaId: string };
    bone: { cor: 'Preto' | 'Laranja'; estampaId: string };
    pochete: { cor: 'Preto' | 'Laranja'; estampaId: string };
  }>({
    camiseta: { cor: 'Preto', tamanho: 'M', estampaId: INITIAL_OFFICIAL_ESTAMPAS[0]?.id || 'est_leather' },
    bone: { cor: 'Preto', estampaId: INITIAL_OFFICIAL_ESTAMPAS[1]?.id || 'est_master' },
    pochete: { cor: 'Preto', estampaId: INITIAL_OFFICIAL_ESTAMPAS[3]?.id || 'est_pig' }
  });

  // Estado do Modal de Zoom da Estampa
  const [zoomModal, setZoomModal] = useState<{
    isOpen: boolean;
    estampa: StoreEstampa | null;
  }>({
    isOpen: false,
    estampa: null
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
          const ativas = data.estampas.filter(
            (e: any) => e.ativo !== false && (e.name || e.text || e.imageUrl)
          );
          if (ativas.length > 0) {
            setEstampasList(ativas);
            // Atualizar IDs iniciais caso os atuais não existam na lista
            setCustomization(prev => ({
              camiseta: {
                ...prev.camiseta,
                estampaId: ativas.some((x: any) => x.id === prev.camiseta.estampaId)
                  ? prev.camiseta.estampaId
                  : ativas[0].id
              },
              bone: {
                ...prev.bone,
                estampaId: ativas.some((x: any) => x.id === prev.bone.estampaId)
                  ? prev.bone.estampaId
                  : ativas[1]?.id || ativas[0].id
              },
              pochete: {
                ...prev.pochete,
                estampaId: ativas.some((x: any) => x.id === prev.pochete.estampaId)
                  ? prev.pochete.estampaId
                  : ativas[2]?.id || ativas[0].id
              }
            }));
          }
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

  // Estampas filtradas pela busca
  const estampasFiltradas = estampasList.filter(est => {
    if (!searchEstampa.trim()) return true;
    const q = searchEstampa.toLowerCase().trim();
    return (est.name || '').toLowerCase().includes(q) || (est.text || '').toLowerCase().includes(q);
  });

  // Cor do item atualmente focado no painel
  const activeItemColor = customization[activeConfigTab].cor;
  const activeProductName =
    activeConfigTab === 'camiseta'
      ? 'Camiseta Oficial RG'
      : activeConfigTab === 'bone'
      ? 'Boné Strapback RG'
      : 'Pochete Slim RG';

  const handleAvancarParaEntrega = () => {
    if (totalItensCount === 0) {
      alert('Por favor, selecione ao menos um produto (Camiseta, Boné ou Pochete) para continuar.');
      return;
    }

    const itemsParaCheckout: any[] = [];

    if (selectedItems.camiseta) {
      const est = estampasList.find(e => e.id === customization.camiseta.estampaId);
      const printName = est?.name || 'LEATHER';
      itemsParaCheckout.push({
        id: 'camiseta',
        name: `Camiseta RG (${customization.camiseta.cor}) - Estampa ${printName}`,
        title: `Camiseta Oficial RG (${customization.camiseta.cor})`,
        price: priceCamiseta,
        quantity: 1,
        size: customization.camiseta.tamanho,
        color: customization.camiseta.cor,
        estampa: printName,
        estampaUrl: est?.imageUrl || '',
        image: customization.camiseta.cor === 'Laranja' 
          ? 'https://static.wixstatic.com/media/02c8e0_7dadbbc3bed44ba1bfdaa352bc10918b~mv2.png' 
          : 'https://static.wixstatic.com/media/02c8e0_6632e5952dbe433e87766e7b19d6937b~mv2.png'
      });
    }

    if (selectedItems.bone) {
      const est = estampasList.find(e => e.id === customization.bone.estampaId);
      const printName = est?.name || 'MASTER';
      itemsParaCheckout.push({
        id: 'bone',
        name: `Boné RG (${customization.bone.cor}) - Estampa ${printName}`,
        title: `Boné Oficial RG (${customization.bone.cor})`,
        price: priceBone,
        quantity: 1,
        size: 'Único',
        color: customization.bone.cor,
        estampa: printName,
        estampaUrl: est?.imageUrl || '',
        image: customization.bone.cor === 'Laranja' 
          ? 'https://static.wixstatic.com/media/02c8e0_34f8be684f56453a8aafaad80183a294~mv2.png' 
          : 'https://static.wixstatic.com/media/02c8e0_f5b6340412c149fe8b078ed957819022~mv2.png'
      });
    }

    if (selectedItems.pochete) {
      const est = estampasList.find(e => e.id === customization.pochete.estampaId);
      const printName = est?.name || 'PIG';
      itemsParaCheckout.push({
        id: 'pochete',
        name: `Pochete Slim RG (${customization.pochete.cor}) - Estampa ${printName}`,
        title: `Pochete Slim RG (${customization.pochete.cor})`,
        price: pricePochete,
        quantity: 1,
        size: 'Único',
        color: customization.pochete.cor,
        estampa: printName,
        estampaUrl: est?.imageUrl || '',
        image: 'https://static.wixstatic.com/media/02c8e0_07ca6d9368014e78b08a6dd5fc06001e~mv2.png'
      });
    }

    setCartForCheckout(itemsParaCheckout);
    setIsCheckoutOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white pt-24 pb-20 selection:bg-[#ff4d00] selection:text-black">
      <SEO
        title={storeConfig?.seoTitle || "RG Dress Code | Coleção Exclusiva RG Bar Club"}
        description={storeConfig?.seoDescription || "Monte seu look exclusivo com Camiseta, Boné e Pochete Slim personalizados do RG Bar Club."}
        keywords={storeConfig?.seoKeywords || "loja rg bar club, rg dress code, camiseta rg, boné rg, pochete slim"}
        noindex={storeConfig?.seoNoindex}
        ogTitle={storeConfig?.ogTitle || "RG Dress Code | Personalizador Interativo"}
        ogDescription={storeConfig?.ogDescription}
        ogImage={storeConfig?.seoImage}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* CABEÇALHO DA PÁGINA (CONFORME ESPECIFICAÇÃO OFICIAL) */}
        <div className="text-center mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 bg-[#ff4d00]/10 border border-[#ff4d00]/30 px-3.5 py-1 rounded-full text-xs font-oswald uppercase tracking-widest text-[#ff4d00]">
            <Sparkle size={14} weight="fill" />
            <span>Coleção Exclusiva do RG Bar Club</span>
          </div>
          <h1 className="font-alfa text-4xl sm:text-5xl md:text-6xl uppercase tracking-wider">
            <span className="text-white">RG</span> <span className="text-[#ff4d00]">Dress Code</span>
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
              onSizeChange={(tam) => {
                setCustomization(prev => ({
                  ...prev,
                  camiseta: { ...prev.camiseta, tamanho: tam }
                }));
              }}
            />

            {/* SELOS DE QUALIDADE & GARANTIA */}
            <div className="w-full max-w-[480px] grid grid-cols-2 gap-3 text-xs font-barlow text-gray-400">
              <div className="bg-white/5 border border-white/10 p-2.5 rounded-xl flex items-center gap-2.5">
                <House size={20} className="text-[#ff4d00] shrink-0" />
                <span>Retirada no RG Bar Club em <strong>3 dias úteis</strong></span>
              </div>
              <div className="bg-white/5 border border-white/10 p-2.5 rounded-xl flex items-center gap-2.5">
                <ShieldCheck size={20} className="text-green-400 shrink-0" />
                <span>Algodão penteado premium & estampa de alta fixação</span>
              </div>
            </div>
          </div>

          {/* COLUNA DIREITA: SELETOR DE PRODUTOS & PERSONALIZAÇÃO */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* ETAPA 1: OS 3 BLOCOS DE PRODUTOS COM ÍCONES CONVENCIONAIS DA BIBLIOTECA */}
            <div className="bg-[#0C0C0C] border border-white/10 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center border-b border-white/10 pb-3">
                <span className="font-oswald text-xs uppercase tracking-widest text-gray-400">Passo 1 de 2 • Escolha as Peças</span>
                <span className="font-oswald text-xs uppercase tracking-widest text-[#ff4d00] font-bold">
                  {totalItensCount} {totalItensCount === 1 ? 'peça selecionada' : 'peças selecionadas'}
                </span>
              </div>

              {/* OS 3 CARDS LADO A LADO NA MESMA LINHA */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                
                {/* CARD 1: CAMISETA */}
                <button
                  type="button"
                  onClick={() => toggleItem('camiseta')}
                  className={`p-4 rounded-xl border transition-all text-left flex flex-col justify-between gap-3 relative cursor-pointer group ${
                    selectedItems.camiseta
                      ? 'border-[#ff4d00] bg-[#ff4d00]/10 shadow-[0_0_20px_rgba(255,77,0,0.2)]'
                      : 'border-white/10 bg-black/50 hover:border-white/30 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                      selectedItems.camiseta
                        ? 'bg-[#ff4d00] text-black'
                        : 'bg-white/5 text-gray-300 group-hover:bg-white/10 group-hover:text-white'
                    }`}>
                      <TShirt size={30} weight="fill" />
                    </div>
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

                {/* CARD 2: BONÉ */}
                <button
                  type="button"
                  onClick={() => toggleItem('bone')}
                  className={`p-4 rounded-xl border transition-all text-left flex flex-col justify-between gap-3 relative cursor-pointer group ${
                    selectedItems.bone
                      ? 'border-[#ff4d00] bg-[#ff4d00]/10 shadow-[0_0_20px_rgba(255,77,0,0.2)]'
                      : 'border-white/10 bg-black/50 hover:border-white/30 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                      selectedItems.bone
                        ? 'bg-[#ff4d00] text-black'
                        : 'bg-white/5 text-gray-300 group-hover:bg-white/10 group-hover:text-white'
                    }`}>
                      <BaseballCap size={30} weight="fill" />
                    </div>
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

                {/* CARD 3: POCHETE SLIM */}
                <button
                  type="button"
                  onClick={() => toggleItem('pochete')}
                  className={`p-4 rounded-xl border transition-all text-left flex flex-col justify-between gap-3 relative cursor-pointer group ${
                    selectedItems.pochete
                      ? 'border-[#ff4d00] bg-[#ff4d00]/10 shadow-[0_0_20px_rgba(255,77,0,0.2)]'
                      : 'border-white/10 bg-black/50 hover:border-white/30 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                      selectedItems.pochete
                        ? 'bg-[#ff4d00] text-black'
                        : 'bg-white/5 text-gray-300 group-hover:bg-white/10 group-hover:text-white'
                    }`}>
                      <Bag size={30} weight="fill" />
                    </div>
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

            {/* SE NENHUM ITEM SELECIONADO: AVISO */}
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

            {/* ETAPA 2: PERSONALIZAÇÃO INDEPENDENTE DO(S) ITEM(NS) */}
            {totalItensCount > 0 && (
              <div className="bg-[#0C0C0C] border border-white/10 rounded-2xl p-6 space-y-6">
                
                {/* SELETOR DE ABA ENTRE OS ITENS ATIVOS */}
                {totalItensCount > 1 && (
                  <div className="flex border-b border-white/10 gap-2 pb-3">
                    {selectedItems.camiseta && (
                      <button
                        onClick={() => setActiveConfigTab('camiseta')}
                        className={`px-4 py-2.5 rounded-xl font-oswald text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
                          activeConfigTab === 'camiseta'
                            ? 'bg-[#ff4d00] text-black font-bold shadow-[0_0_15px_rgba(255,77,0,0.3)]'
                            : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <TShirt size={16} weight="fill" />
                        <span>Camiseta</span>
                      </button>
                    )}
                    {selectedItems.bone && (
                      <button
                        onClick={() => setActiveConfigTab('bone')}
                        className={`px-4 py-2.5 rounded-xl font-oswald text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
                          activeConfigTab === 'bone'
                            ? 'bg-[#ff4d00] text-black font-bold shadow-[0_0_15px_rgba(255,77,0,0.3)]'
                            : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <BaseballCap size={16} weight="fill" />
                        <span>Boné</span>
                      </button>
                    )}
                    {selectedItems.pochete && (
                      <button
                        onClick={() => setActiveConfigTab('pochete')}
                        className={`px-4 py-2.5 rounded-xl font-oswald text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
                          activeConfigTab === 'pochete'
                            ? 'bg-[#ff4d00] text-black font-bold shadow-[0_0_15px_rgba(255,77,0,0.3)]'
                            : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <Bag size={16} weight="fill" />
                        <span>Pochete Slim</span>
                      </button>
                    )}
                  </div>
                )}

                {/* PAINEL DE CUSTOMIZAÇÃO DO ITEM EM FOCO */}
                <div className="space-y-6">
                  
                  {/* CABEÇALHO DO ITEM EM FOCO */}
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-oswald text-[#ff4d00] uppercase tracking-widest block font-bold">
                        Configuração Individual
                      </span>
                      <h3 className="font-oswald text-2xl uppercase tracking-wider font-bold text-white">
                        {activeProductName}
                      </h3>
                    </div>
                    <span className="font-oswald text-xl text-[#ff4d00] font-black">
                      R$ {Number(activeConfigTab === 'camiseta' ? priceCamiseta : activeConfigTab === 'bone' ? priceBone : pricePochete).toFixed(2).replace('.', ',')}
                    </span>
                  </div>

                  {/* 1. SELEÇÃO DE COR INDIVIDUAL */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="font-oswald text-xs uppercase tracking-wider text-gray-400">
                        1. Cor da Peça: <strong className="text-white ml-1">{activeConfigTab === 'pochete' ? 'Preto' : activeItemColor}</strong>
                      </label>
                      <span className="text-[10px] text-gray-500 font-oswald uppercase">
                        {activeConfigTab === 'pochete' ? 'Cor única oficial' : 'Contraste automático da estampa'}
                      </span>
                    </div>

                    {activeConfigTab === 'pochete' ? (
                      <div className="flex gap-3">
                        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-[#ff4d00] bg-[#ff4d00]/15 text-white font-oswald text-xs uppercase font-bold shadow-[0_0_15px_rgba(255,77,0,0.3)]">
                          <span className="w-4 h-4 rounded-full bg-black border border-white/40"></span>
                          <span>Preto Exclusivo</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setCustomization(prev => ({
                              ...prev,
                              [activeConfigTab]: { ...prev[activeConfigTab], cor: 'Preto' }
                            }));
                          }}
                          className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border transition-all cursor-pointer font-oswald text-xs uppercase font-bold ${
                            activeItemColor === 'Preto'
                              ? 'border-[#ff4d00] bg-[#ff4d00]/15 text-white shadow-[0_0_15px_rgba(255,77,0,0.3)]'
                              : 'border-white/10 bg-black/60 text-gray-400 hover:text-white hover:border-white/30'
                          }`}
                        >
                          <span className="w-4 h-4 rounded-full bg-black border border-white/40"></span>
                          <span>Preto Oficial</span>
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
                            activeItemColor === 'Laranja'
                              ? 'border-[#ff4d00] bg-[#ff4d00]/20 text-white shadow-[0_0_15px_rgba(255,77,0,0.3)]'
                              : 'border-white/10 bg-black/60 text-gray-400 hover:text-white hover:border-white/30'
                          }`}
                        >
                          <span className="w-4 h-4 rounded-full bg-[#ff4d00] border border-white/30"></span>
                          <span>Laranja RG</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 2. SELEÇÃO DE TAMANHO (APENAS PARA CAMISETA) */}
                  {activeConfigTab === 'camiseta' ? (
                    <div className="space-y-3 pt-2 border-t border-white/10">
                      <div className="flex justify-between items-center">
                        <label className="font-oswald text-xs uppercase tracking-wider text-gray-400">
                          2. Escolha o Tamanho: <strong className="text-white ml-1">{customization.camiseta.tamanho}</strong>
                        </label>
                        <span className="text-[10px] text-gray-500 font-oswald uppercase">Grade Regular P ao GG</span>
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

                  {/* 3. SELEÇÃO DA ESTAMPA OFICIAL (GRADE DAS 30 PALAVRAS COM PREVIEW REAL & ZOOM) */}
                  <div className="space-y-3 pt-2 border-t border-white/10">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                      <div>
                        <label className="font-oswald text-xs uppercase tracking-wider text-gray-400 block">
                          3. Escolha a Estampa Oficial ({estampasList.length} opções disponíveis)
                        </label>
                        <span className="text-[10px] text-gray-500 font-barlow">
                          Padrão Silk: Palavra em destaque + RG CLUB | SP | BR
                        </span>
                      </div>

                      {/* Campo de Busca de Estampas */}
                      <div className="relative w-full sm:w-48">
                        <MagnifyingGlass size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          value={searchEstampa}
                          onChange={(e) => setSearchEstampa(e.target.value)}
                          placeholder="Buscar estampa..."
                          className="w-full bg-black/70 border border-white/15 focus:border-[#ff4d00] text-xs text-white pl-8 pr-3 py-1.5 rounded-lg outline-none uppercase font-oswald placeholder:normal-case placeholder:font-barlow placeholder:text-gray-500"
                        />
                      </div>
                    </div>

                    {/* Grade das Estampas */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar">
                      {estampasFiltradas.map(est => {
                        const isSelected = customization[activeConfigTab].estampaId === est.id;
                        const printWord = est.text || est.name;

                        return (
                          <div
                            key={est.id}
                            className={`p-3 rounded-xl border transition-all text-center flex flex-col items-center justify-between gap-2 relative group cursor-pointer ${
                              isSelected
                                ? 'border-[#ff4d00] bg-[#ff4d00]/10 shadow-[0_0_15px_rgba(255,77,0,0.25)]'
                                : 'border-white/10 bg-black/60 hover:border-white/30'
                            }`}
                            onClick={() => {
                              setCustomization(prev => ({
                                ...prev,
                                [activeConfigTab]: { ...prev[activeConfigTab], estampaId: est.id }
                              }));
                            }}
                          >
                            {/* Botão de Lupa/Zoom no Canto Superior Esquerdo */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setZoomModal({ isOpen: true, estampa: est });
                              }}
                              className="absolute top-2 left-2 z-10 w-6 h-6 rounded-md bg-black/70 hover:bg-[#ff4d00] text-gray-400 hover:text-black flex items-center justify-center transition-colors border border-white/10 hover:border-[#ff4d00]"
                              title={`Inspecionar estampa ${printWord} em alta resolução`}
                            >
                              <MagnifyingGlassPlus size={14} weight="bold" />
                            </button>

                            {/* Badge de Selecionado */}
                            {isSelected && (
                              <span className="absolute top-2 right-2 z-10 w-4 h-4 rounded-full bg-[#ff4d00] text-black flex items-center justify-center">
                                <Check size={10} weight="bold" />
                              </span>
                            )}

                            {/* Preview Gráfico Real com Contraste Dinâmico */}
                            <div
                              className={`w-full h-16 rounded-lg flex items-center justify-center px-2 py-1 relative overflow-hidden border border-white/10 transition-colors ${
                                activeItemColor === 'Laranja'
                                  ? 'bg-[#ea4600]'
                                  : 'bg-[#121212]'
                              }`}
                              style={{
                                backgroundImage: `radial-gradient(rgba(255,255,255,0.06) 1px, transparent 0)`,
                                backgroundSize: '6px 6px'
                              }}
                            >
                              {est.imageUrl ? (
                                <img
                                  src={est.imageUrl}
                                  alt={printWord}
                                  className="max-w-full max-h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] group-hover:scale-105 transition-transform"
                                />
                              ) : (
                                <RGPrintGraphic
                                  text={printWord}
                                  itemColor={activeItemColor}
                                  className="w-full transform group-hover:scale-105 transition-transform"
                                  showSecondary={true}
                                />
                              )}
                            </div>

                            {/* Nome da Estampa */}
                            <div className="w-full flex items-center justify-between px-1">
                              <span className="font-oswald text-xs uppercase tracking-wider text-gray-200 block truncate font-bold text-center w-full">
                                {printWord}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {estampasFiltradas.length === 0 && (
                      <div className="p-6 text-center text-xs text-gray-400 font-barlow border border-white/10 rounded-xl bg-white/5">
                        Nenhuma estampa encontrada para &quot;{searchEstampa}&quot;.
                      </div>
                    )}
                  </div>

                </div>
              </div>
            )}

            {/* RESUMO DO PEDIDO & BOTÃO DE AVANÇO */}
            {totalItensCount > 0 && (
              <div className="bg-[#0C0C0C] border border-[#ff4d00]/30 rounded-2xl p-6 space-y-4 shadow-[0_10px_30px_rgba(0,0,0,0.9)]">
                {/* LISTAGEM DAS PEÇAS E ESTAMPAS ESCOLHIDAS NO RESUMO */}
                <div className="space-y-2 pb-2 border-b border-white/10">
                  <span className="font-oswald text-xs uppercase tracking-widest text-[#ff4d00] font-bold block">
                    Peças Personalizadas no Seu Pedido:
                  </span>
                  <div className="space-y-1.5 text-xs font-barlow">
                    {selectedItems.camiseta && (
                      <div className="flex justify-between items-center bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
                        <span className="text-gray-200">
                          <strong>Camiseta {customization.camiseta.cor}</strong> (Tam. {customization.camiseta.tamanho}) • Estampa: <span className="text-[#ff4d00] font-bold uppercase">{estampasList.find(e => e.id === customization.camiseta.estampaId)?.name || 'LEATHER'}</span>
                        </span>
                        <span className="font-oswald text-[#ff4d00] font-bold">R$ {Number(priceCamiseta).toFixed(2).replace('.', ',')}</span>
                      </div>
                    )}
                    {selectedItems.bone && (
                      <div className="flex justify-between items-center bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
                        <span className="text-gray-200">
                          <strong>Boné {customization.bone.cor}</strong> (Tamanho Único) • Estampa: <span className="text-[#ff4d00] font-bold uppercase">{estampasList.find(e => e.id === customization.bone.estampaId)?.name || 'MASTER'}</span>
                        </span>
                        <span className="font-oswald text-[#ff4d00] font-bold">R$ {Number(priceBone).toFixed(2).replace('.', ',')}</span>
                      </div>
                    )}
                    {selectedItems.pochete && (
                      <div className="flex justify-between items-center bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
                        <span className="text-gray-200">
                          <strong>Pochete Slim Preto</strong> (Tamanho Único) • Estampa: <span className="text-[#ff4d00] font-bold uppercase">{estampasList.find(e => e.id === customization.pochete.estampaId)?.name || 'PIG'}</span>
                        </span>
                        <span className="font-oswald text-[#ff4d00] font-bold">R$ {Number(pricePochete).toFixed(2).replace('.', ',')}</span>
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 font-barlow italic pt-1">
                    * O mockup visual ao lado apresenta a estampa padrão oficial LEATHER; seu produto final será produzido exatamente com a estampa personalizada escolhida acima.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-white/10 pb-4">
                  <div>
                    <span className="font-oswald text-xs uppercase tracking-widest text-gray-400 block">Total do Look</span>
                    <div className="font-oswald text-3xl font-black text-[#ff4d00]">
                      R$ {Number(totalCalculado).toFixed(2).replace('.', ',')}
                    </div>
                  </div>

                  <div className="text-right sm:text-right text-xs text-gray-400 font-barlow">
                    <p>✓ Retirada disponível no RG Bar Club em <strong>3 dias úteis</strong></p>
                    <p>✓ Ou envio para todo o Brasil com frete calculado</p>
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

      {/* MODAL DE ZOOM E INSPEÇÃO DA ESTAMPA EM ALTA RESOLUÇÃO */}
      {zoomModal.isOpen && zoomModal.estampa && (
        <PrintZoomModal
          isOpen={zoomModal.isOpen}
          onClose={() => setZoomModal({ isOpen: false, estampa: null })}
          estampa={zoomModal.estampa}
          itemColor={activeItemColor}
          productName={activeProductName}
          isSelected={customization[activeConfigTab].estampaId === zoomModal.estampa.id}
          onSelect={() => {
            if (zoomModal.estampa) {
              setCustomization(prev => ({
                ...prev,
                [activeConfigTab]: { ...prev[activeConfigTab], estampaId: zoomModal.estampa!.id }
              }));
            }
          }}
        />
      )}

      {/* MODAL DE CHECKOUT COM RETIRADA NO RG BAR CLUB (3 DIAS ÚTEIS) OU FRETE */}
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
