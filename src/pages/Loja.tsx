import React, { useEffect, useState } from 'react';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { StoreCheckoutModal } from '../components/StoreCheckoutModal';
import { ShoppingCart, ShoppingBagOpen, Funnel, X } from '@phosphor-icons/react';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';

export function Loja() {
  const [products, setProducts] = useState<any[]>([]);
  const [shippingConfig, setShippingConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const [cart, setCart] = useState<any[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [config, setConfig] = useState<any>({});

  // Filters
  const [priceFilter, setPriceFilter] = useState<string>('all');
  const [sizeFilter, setSizeFilter] = useState<string>('all');
  const [colorFilter, setColorFilter] = useState<string>('all');

  // Variations Selection State (for adding to cart)
  const [selectedVariations, setSelectedVariations] = useState<{ [key: string]: { size: string, color: string } }>({});

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('cartToggled', { detail: isSidebarOpen }));
  }, [isSidebarOpen]);

  const fetchData = async () => {
    try {
      const [productsSnap, shippingSnap, storeConfigSnap] = await Promise.all([
         getDocs(collection(db, 'pdv_produtos')),
         getDoc(doc(db, 'system_settings', 'store_shipping')),
         getDoc(doc(db, 'system_settings', 'store_products'))
      ]);

      if (storeConfigSnap.exists()) {
        setConfig(storeConfigSnap.data());
      }

      const DEFAULT_PRODUCTS = [
        {
          id: 'prod1',
          name: 'Camiseta RG Essential',
          price: 89.90,
          sizes: ['P', 'M', 'G', 'GG'],
          colors: ['Preto', 'Branco'],
          images: ['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'],
          description: 'Camiseta premium com conforto e estilo exclusivo para o club.'
        },
        {
          id: 'prod2',
          name: 'Camiseta Oversized Glow',
          price: 119.90,
          sizes: ['M', 'G', 'GG', 'XG'],
          colors: ['Preto', 'Laranja'],
          images: ['https://images.unsplash.com/photo-1576566588028-4147f3842f27?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'],
          description: 'Modelagem oversized com detalhes que brilham na luz negra.'
        },
        {
          id: 'prod3',
          name: 'Camiseta Classic Logo',
          price: 79.90,
          sizes: ['P', 'M', 'G'],
          colors: ['Preto', 'Branco', 'Cinza'],
          images: ['https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'],
          description: 'A clássica com a nossa estampa padrão, nunca sai de moda.'
        }
      ];

      let prodData: any[] = [];
      if (productsSnap && !productsSnap.empty) {
         const docs = productsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
         prodData = docs.filter((p: any) => {
            const assigned = (p.grupo || '').split(',').map((g: string) => g.trim());
            return assigned.includes('/loja') && p.showOnSite !== false;
         });
      }

      let finalProds = prodData.length > 0 ? prodData : DEFAULT_PRODUCTS;
      
      let mappedProds = finalProds.map((p: any) => {
         const sizes = p.sizes || ['P', 'M', 'G', 'GG'];
         const colors = p.colors || ['Preto', 'Branco'];
         const images = p.images && p.images.length > 0 
           ? p.images 
           : (p.imagem ? [p.imagem] : (p.image ? [p.image] : ['https://images.unsplash.com/photo-1520639888713-7851133b1ed0?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60']));
         const price = typeof p.venda === 'number' ? p.venda : (p.price || 0);

         return {
            ...p,
            id: p.id,
            name: p.nome || p.name || '',
            description: p.descricao || p.description || '',
            price,
            sizes,
            colors,
            images
         };
      });

      setProducts(mappedProds);
      
      let initialVars: any = {};
      mappedProds.forEach((p: any) => {
         initialVars[p.id] = { 
            size: p.sizes?.[0] || '', 
            color: p.colors?.[0] || '' 
         };
      });
      setSelectedVariations(initialVars);

      if (shippingSnap.exists() && shippingSnap.data().shipping) {
         setShippingConfig(shippingSnap.data().shipping);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (product: any) => {
     const variation = selectedVariations[product.id];
     if (!variation.size || !variation.color) {
        alert("Por favor, selecione Tamanho e Cor.");
        return;
     }

     const newItem = {
        id: product.id,
        name: product.name,
        price: product.price,
        size: variation.size,
        color: variation.color,
        quantity: 1,
        image: product.images?.[0] || ''
     };

     const existingIndex = cart.findIndex(c => c.id === newItem.id && c.size === newItem.size && c.color === newItem.color);
     if (existingIndex >= 0) {
        const newCart = [...cart];
        newCart[existingIndex].quantity += 1;
        setCart(newCart);
     } else {
        setCart([...cart, newItem]);
     }
     setIsSidebarOpen(true);
  };

  const updateQuantity = (index: number, delta: number) => {
     const newCart = [...cart];
     newCart[index].quantity += delta;
     if (newCart[index].quantity <= 0) {
        newCart.splice(index, 1);
     }
     setCart(newCart);
  };

  // Filter Logic
  const filteredProducts = products.filter(p => {
     if (priceFilter !== 'all') {
        if (priceFilter === 'under100' && p.price >= 100) return false;
        if (priceFilter === 'over100' && p.price < 100) return false;
     }
     if (sizeFilter !== 'all') {
        if (!p.sizes || !p.sizes.includes(sizeFilter)) return false;
     }
     if (colorFilter !== 'all') {
         if (!p.colors || !p.colors.includes(colorFilter)) return false;
     }
     return true;
  });

  const allSizes = Array.from(new Set(products.flatMap(p => p.sizes || [])));
  const allColors = Array.from(new Set(products.flatMap(p => p.colors || [])));
  const cartTotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  return (
    <>
      <SEO 
         title={config.seoTitle || "Loja Oficial"} 
         description={config.seoDescription || "Produtos exclusivos RG Bar Club. Camisetas, acessórios e mais."} 
         keywords={config.seoKeywords}
         image={config.seoImage}
         ogTitle={config.ogTitle}
         noindex={config?.seoNoindex || false}
         ogDescription={config.ogDescription}
      />
      <div className="w-full flex-grow flex flex-col bg-[#020202] min-h-screen text-white pt-24 pb-12">
        <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-4 relative flex flex-col pt-10">
            <PromoBannerRenderer page="loja" position="top" />
            <div className="flex justify-between items-center mb-8 border-b border-white/5 pb-4 w-full">
              <button onClick={() => setIsFiltersOpen(!isFiltersOpen)} className="flex items-center gap-2 border border-white/20 hover:border-[#ff4d00] hover:text-[#ff4d00] px-4 py-2 text-white font-oswald transition-colors uppercase tracking-widest text-sm">
                 <Funnel size={20} />
                 <span>Filtros</span>
              </button>
              <button onClick={() => setIsSidebarOpen(true)} className="relative flex items-center gap-2 border border-[#ff4d00]/50 hover:bg-[#ff4d00]/10 px-4 py-2 text-[#ff4d00] font-oswald transition-colors uppercase tracking-widest text-sm">
                 <ShoppingCart size={20} />
                 <span>Carrinho</span>
                 {cart.length > 0 && <span className="absolute -top-2 -right-2 bg-white text-black text-[10px] w-5 h-5 flex items-center justify-center rounded-full font-bold">{cart.reduce((a,c) => a + c.quantity, 0)}</span>}
              </button>
            </div>

            {/* Collapsible Filters */}
            {isFiltersOpen && (
               <div className="w-full bg-[#0a0a0a] border border-white/10 p-6 md:p-8 mb-8 shadow-2xl origin-top animate-[smoothBorderPulse_4s_ease-in-out]">
                   <h3 className="font-alfa text-xl uppercase text-[#ff4d00] mb-6">Configurações de Filtro</h3>
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                       {/* Preço */}
                       <div>
                          <h4 className="font-oswald uppercase tracking-widest text-sm text-gray-400 mb-3">Por Preço</h4>
                          <div className="space-y-2 font-barlow text-xs md:text-sm">
                            <label className="flex items-center gap-2 cursor-pointer hover:text-[#ff4d00] transition-colors">
                              <input type="radio" checked={priceFilter === 'all'} onChange={() => setPriceFilter('all')} className="accent-[#ff4d00]"/> Todos
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer hover:text-[#ff4d00] transition-colors">
                              <input type="radio" checked={priceFilter === 'under100'} onChange={() => setPriceFilter('under100')} className="accent-[#ff4d00]"/> Até R$ 100
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer hover:text-[#ff4d00] transition-colors">
                              <input type="radio" checked={priceFilter === 'over100'} onChange={() => setPriceFilter('over100')} className="accent-[#ff4d00]"/> Acima de R$ 100
                            </label>
                          </div>
                       </div>

                       {/* Tamanho */}
                       <div>
                          <h4 className="font-oswald uppercase tracking-widest text-sm text-gray-400 mb-3">Tamanho</h4>
                          <div className="flex flex-wrap gap-2">
                            <button onClick={() => setSizeFilter('all')} className={`px-3 py-1.5 text-[10px] md:text-xs font-oswald uppercase tracking-wider border transition-colors ${sizeFilter === 'all' ? 'border-[#ff4d00] bg-[#ff4d00] text-black' : 'border-white/20 text-gray-400 hover:border-white/50'}`}>Todos</button>
                            {allSizes.map(size => (
                              <button key={size} onClick={() => setSizeFilter(size as string)} className={`px-3 py-1.5 text-[10px] md:text-xs font-oswald uppercase tracking-wider border transition-colors ${sizeFilter === size ? 'border-[#ff4d00] bg-[#ff4d00] text-black' : 'border-white/20 text-gray-400 hover:border-white/50'}`}>{size as string}</button>
                            ))}
                          </div>
                       </div>

                       {/* Cor */}
                       <div>
                          <h4 className="font-oswald uppercase tracking-widest text-sm text-gray-400 mb-3">Cor</h4>
                          <div className="flex flex-wrap gap-2 font-barlow text-sm">
                            <button onClick={() => setColorFilter('all')} className={`px-3 py-1.5 text-[10px] md:text-xs font-oswald uppercase tracking-wider border transition-colors ${colorFilter === 'all' ? 'border-[#ff4d00] bg-[#ff4d00] text-black' : 'border-white/20 text-gray-400 hover:border-white/50'}`}>Todas</button>
                            {allColors.map(color => (
                              <button key={color} onClick={() => setColorFilter(color as string)} className={`px-3 py-1.5 text-[10px] md:text-xs font-oswald uppercase tracking-wider border transition-colors ${colorFilter === color ? 'border-[#ff4d00] bg-[#ff4d00] text-black' : 'border-white/20 text-gray-400 hover:border-white/50'}`}>{color as string}</button>
                            ))}
                          </div>
                       </div>
                   </div>
                   <div className="w-full flex justify-end mt-6 pt-4 border-t border-white/5">
                      <button onClick={() => setIsFiltersOpen(false)} className="text-gray-400 hover:text-white uppercase font-oswald text-xs tracking-widest">
                        Fechar Filtros
                      </button>
                   </div>
               </div>
            )}
            
            {loading ? (
              <div className="font-oswald text-[#ff4d00] animate-pulse uppercase tracking-widest text-center mt-20">Lendo catálogo...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="font-barlow text-gray-500 text-center mt-20">Nenhum produto atende aos filtros atuais.</div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6 w-full">
                {filteredProducts.map(product => (
                  <div key={product.id} className="bg-[#0A0A0A] border border-white/10 group hover:border-[#ff4d00]/50 hover:-translate-y-1 transition-all duration-300 flex flex-col shadow-lg hover:shadow-[0_10px_30px_rgba(255,77,0,0.1)]">
                    
                    {/* Imagem */}
                    <div className="w-full aspect-[4/5] bg-[#050505] overflow-hidden relative border-b border-white/5">
                        {product.images && product.images.length > 0 ? (
                          <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-90 group-hover:opacity-100" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center"><ShoppingBagOpen size={64} className="text-white/10"/></div>
                        )}
                    </div>
                    
                    {/* Info */}
                    <div className="p-4 md:p-5 flex flex-col flex-grow">
                      <div className="mb-4">
                         <h2 className="font-oswald text-lg md:text-xl uppercase mb-1 text-white truncate" title={product.name}>{product.name}</h2>
                         <div className="font-oswald text-lg md:text-xl text-[#ff4d00] mb-1 font-bold tracking-wider">R$ {product.price.toFixed(2)}</div>
                      </div>
                      
                       {/* Selection */}
                      <div className="grid grid-cols-2 gap-2 md:gap-3 mb-4 md:mb-5 mt-auto">
                         <div>
                            <label className="block text-[10px] font-oswald uppercase text-gray-500 mb-1">Tamanho</label>
                            <select 
                               value={selectedVariations[product.id]?.size || ''} 
                               onChange={e => setSelectedVariations({...selectedVariations, [product.id]: { ...selectedVariations[product.id], size: e.target.value }})}
                               className="w-full bg-black border border-white/20 text-white text-[11px] md:text-xs p-1.5 md:p-2 uppercase font-oswald outline-none focus:border-[#ff4d00]"
                               disabled={product.stock !== undefined && product.stock !== null && Number(product.stock) <= 0}
                            >
                               {product.sizes?.map((sz: string) => <option key={sz} value={sz}>{sz}</option>)}
                            </select>
                         </div>
                         <div>
                            <label className="block text-[10px] font-oswald uppercase text-gray-500 mb-1">Cor</label>
                            <select 
                               value={selectedVariations[product.id]?.color || ''} 
                               onChange={e => setSelectedVariations({...selectedVariations, [product.id]: { ...selectedVariations[product.id], color: e.target.value }})}
                               className="w-full bg-black border border-white/20 text-white text-[11px] md:text-xs p-1.5 md:p-2 uppercase font-oswald outline-none focus:border-[#ff4d00]"
                               disabled={product.stock !== undefined && product.stock !== null && Number(product.stock) <= 0}
                            >
                               {product.colors?.map((col: string) => <option key={col} value={col}>{col}</option>)}
                            </select>
                         </div>
                      </div>

                      <div className="mb-2 text-[10px] md:text-xs font-barlow text-center">
                         {(product.stock === undefined || product.stock === null || Number(product.stock) > 0) ? (
                            <span className="text-gray-400">Em Estoque: <strong className="text-white">{product.stock !== undefined && product.stock !== null ? product.stock : 'Disponível'}</strong></span>
                         ) : (
                            <span className="text-red-500 font-bold uppercase tracking-wider">Esgotado</span>
                         )}
                      </div>

                      <button 
                         onClick={() => handleAddToCart(product)}
                         disabled={product.stock !== undefined && product.stock !== null && Number(product.stock) <= 0}
                         className={`w-full py-2.5 md:py-3 font-oswald uppercase tracking-widest text-[11px] md:text-sm transition-all flex items-center justify-center gap-1.5 md:gap-2 border-2 ${(product.stock === undefined || product.stock === null || Number(product.stock) > 0) ? 'bg-transparent border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black' : 'border-gray-600 text-gray-600 cursor-not-allowed bg-black/20'}`}>
                        <ShoppingCart size={16} className="shrink-0" /> <span className="truncate">{(product.stock === undefined || product.stock === null || Number(product.stock) > 0) ? 'Add Carrinho' : 'Esgotado'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>
      </div>

      <PromoBannerRenderer page="loja" position="bottom" />

      {/* FLYOUT CART MENU */}
      <div className={`fixed inset-0 z-[1000] transition-all duration-300 ${isSidebarOpen ? 'visible' : 'invisible'}`}>
         {/* Backdrop */}
         <div className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100' : 'opacity-0'}`} onClick={() => setIsSidebarOpen(false)}/>
         
         {/* Sidebar */}
         <div className={`absolute right-0 top-0 bottom-0 w-[85vw] max-w-sm bg-[#050505] border-l border-white/10 shadow-2xl flex flex-col transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="p-4 md:p-5 border-b border-white/10 flex justify-between items-center bg-[#0a0a0a]">
               <h2 className="font-alfa text-lg md:text-xl uppercase tracking-widest text-[#ff4d00] flex items-center gap-2"><ShoppingCart /> Meu Carrinho</h2>
               <button onClick={() => setIsSidebarOpen(false)} className="text-gray-400 hover:text-white p-2"><X size={24}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-4 font-barlow">
               {cart.length === 0 ? (
                  <div className="text-center text-gray-500 font-oswald uppercase tracking-widest mt-10">Seu carrinho está vazio.</div>
               ) : (
                  cart.map((item, idx) => (
                    <div key={idx} className="flex gap-4 border border-white/10 bg-[#111] p-3 relative">
                       {item.image ? (
                         <img src={item.image} alt={item.name} className="w-16 h-20 object-cover bg-black" />
                       ) : (
                         <div className="w-16 h-20 bg-black flex items-center justify-center border border-white/5 text-gray-600"><ShoppingBagOpen size={24}/></div>
                       )}
                       <div className="flex-1 flex flex-col justify-center">
                          <h4 className="font-oswald text-sm text-white uppercase tracking-wider">{item.name}</h4>
                          <span className="text-xs text-gray-400 mb-2">Tamanho: {item.size} • Cor: {item.color}</span>
                          <div className="font-barlow font-bold text-[#ff4d00] text-sm mb-2">R$ {item.price.toFixed(2)}</div>
                          <div className="flex items-center gap-3">
                             <button onClick={() => updateQuantity(idx, -1)} className="w-7 h-7 bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/10 text-white">-</button>
                             <span className="text-xs font-bold text-white w-4 text-center">{item.quantity}</span>
                             <button onClick={() => updateQuantity(idx, 1)} className="w-7 h-7 bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/10 text-white">+</button>
                          </div>
                       </div>
                    </div>
                  ))
               )}
            </div>

            {cart.length > 0 && (
               <div className="p-5 border-t border-white/10 bg-[#0a0a0a]">
                 <div className="flex justify-between items-center mb-4">
                    <span className="font-oswald uppercase tracking-widest text-gray-400">Subtotal:</span>
                    <span className="font-alfa text-xl text-white">R$ {cartTotal.toFixed(2)}</span>
                 </div>
                 <button 
                   onClick={() => { setIsSidebarOpen(false); setIsCheckoutOpen(true); }}
                   className="w-full bg-[#ff4d00] text-black font-oswald font-bold py-4 hover:bg-white transition-colors uppercase tracking-widest"
                 >
                    Finalizar Compra
                 </button>
               </div>
            )}
         </div>
      </div>
      
      {/* CHECKOUT MODAL */}
      <StoreCheckoutModal 
         isOpen={isCheckoutOpen} 
         onClose={() => setIsCheckoutOpen(false)}
         cartItems={cart}
         shippingConfig={shippingConfig}
         onClearCart={() => setCart([])}
      />
    </>
  );
}

