import React, { useState, useEffect } from 'react';
import { 
  ShoppingBagOpen, 
  ShoppingCart, 
  Funnel, 
  X, 
  ShieldCheck, 
  Check, 
  Plus, 
  Storefront,
  WhatsappLogo
} from '@phosphor-icons/react';
import { Button } from '../components/ui/Button';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { SuccessDialog } from '../components/SuccessDialog';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

const TOYS_CATALOG = [
  { 
    id: 't-d1', 
    category: 'dominacao', 
    name: 'Chicotes, Floggers e Cordas', 
    price: 20.00, 
    image: 'https://images.unsplash.com/photo-1590073844006-33379778ae09?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Chicotes e floggers de couro legítimo para práticas sensoriais e jogos de dominação.'
  },
  { 
    id: 't-b1', 
    category: 'brinquedos', 
    name: 'Dildos Médios e Plugs', 
    price: 30.00, 
    image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Dildos de silicone premium totalmente higienizados e plugs ergonômicos de alta qualidade.'
  },
  { 
    id: 't-b2', 
    category: 'brinquedos', 
    name: 'Dildos Grandes (Vários Calibres)', 
    price: 40.00, 
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Brinquedos de maior porte com texturas intensas e formatos de alta performance.'
  },
  { 
    id: 't-v1', 
    category: 'vestuario', 
    name: 'Quepes, Luvas e Vendas', 
    price: 20.00, 
    image: 'https://images.unsplash.com/photo-1516257984-b1b4d707412e?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Quepes militares, luvas de verniz de alto cano e vendas opacas para privação sensorial.'
  },
  { 
    id: 't-v2', 
    category: 'vestuario', 
    name: 'Coletes de Couro', 
    price: 30.00, 
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Coletes de couro estruturados para montagem de looks fetichistas.'
  },
  { 
    id: 't-v3', 
    category: 'vestuario', 
    name: 'Harness ou Jockstrap', 
    price: 30.00, 
    image: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Harness elásticos peitorais ajustáveis e jockstraps de caimento exclusivo para fetiche.'
  },
  { 
    id: 't-v4', 
    category: 'vestuario', 
    name: 'Botas de Couro e Militar', 
    price: 30.00, 
    image: 'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Botas pesadas de couro no melhor estilo combat militar, com sola de alta durabilidade.'
  },
  { 
    id: 't-v5', 
    category: 'vestuario', 
    name: 'Calças de Couro', 
    price: 40.00, 
    image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Calças slim-fit pretas em material couro-fetiche com caimento sob medida.'
  },
  { 
    id: 't-v6', 
    category: 'vestuario', 
    name: 'Jaquetas de Couro', 
    price: 40.00, 
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Jaquetas pretas encorpadas com metais cromados e zíperes esportivos pesados.'
  }
];

export function Toys() {
  const { config } = useWhatsApp();
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [userName, setUserName] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [cart, setCart] = useState<any[]>([]);
  const [toysList, setToysList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageActive, setPageActive] = useState<boolean>(true);

  // Success Dialog States
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [whatsappText, setWhatsappText] = useState('');

  useEffect(() => {
    const fetchSettingsAndToys = async () => {
      try {
        const docRef = doc(db, 'system_settings', 'toys-config');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
           const data = docSnap.data();
           setPageActive(data.active !== false);
        }

        const snap = await getDocs(collection(db, 'pdv_produtos'));
        let list: any[] = [];
        if (snap && !snap.empty) {
           const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
           const filtered = docs.filter((p: any) => {
              const assigned = (p.grupo || '').split(',').map((g: string) => g.trim());
              return assigned.includes('/toys') && p.showOnSite !== false;
           });
           
           if (filtered.length > 0) {
              list = filtered.map((p: any) => {
                 let category = p.category || p.categoria || 'brinquedos';
                 category = category.toLowerCase().trim();
                 if (category === 'dominação e submissão' || category === 'dominação' || category === 'dominacao') {
                   category = 'dominacao';
                 } else if (category === 'vestuário fetichista' || category === 'vestuário' || category === 'vestuario') {
                   category = 'vestuario';
                 } else {
                   category = 'brinquedos';
                 }

                 return {
                    id: p.id,
                    category,
                    name: p.nome || '',
                    price: p.venda || 0,
                    image: p.imagem || p.image || 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
                    description: p.descricao || '',
                    originalDoc: p
                 };
              });
           }
        }
        
        // Sync TOYS_CATALOG into Firestore line by line
        try {
          const maxCodigo = snap.docs.map(d => parseInt(d.data().codigo || '0', 10)).filter(n => !isNaN(n)).reduce((a,b) => Math.max(a,b), 0);
          let nextCodigo = maxCodigo > 0 ? maxCodigo + 1 : 1000;
          const { doc, setDoc } = await import('firebase/firestore');

          for (const toy of TOYS_CATALOG) {
             const existing = list.find((t: any) => t.name.toLowerCase() === toy.name.toLowerCase());
             if (existing && existing.originalDoc) {
                 // Update if needed
                 if (!(existing.originalDoc.grupo || '').includes('/toys') || !(existing.originalDoc.grupo || '').includes('/cardápio') || existing.originalDoc.categoria !== 'Toys') {
                     await setDoc(doc(db, 'pdv_produtos', existing.originalDoc.id), { grupo: '/cardápio, /toys', categoria: 'Toys' }, { merge: true });
                 }
             } else {
                 // Create new
                 const cod = nextCodigo.toString().padStart(4, '0');
                 const newRef = doc(collection(db, 'pdv_produtos'));
                 await setDoc(newRef, {
                    nome: toy.name,
                    venda: toy.price,
                    custo: toy.price * 0.5,
                    categoria: "Toys",
                    grupo: '/cardápio, /toys',
                    imagem: toy.image,
                    descricao: toy.description,
                    comissao: 0,
                    tributacao: 'isento',
                    unidade: 'un',
                    codigo: cod,
                    showOnSite: true,
                    hideFromSite: false,
                    tipo_venda: 'direta',
                    visibilidade: 'todomundo'
                 });
                 list.push({
                    id: newRef.id,
                    category: toy.category,
                    name: toy.name,
                    price: toy.price,
                    image: toy.image,
                    description: toy.description
                 });
                 nextCodigo++;
             }
          }
        } catch(seedErr) {
          console.error("Error seeding toys:", seedErr);
        }
        
        if (list.length === 0) list = TOYS_CATALOG;
        setToysList(list);
      } catch (e) {
         console.error(e);
         setToysList(TOYS_CATALOG);
      } finally {
         setLoading(false);
      }
    };
    fetchSettingsAndToys();
  }, []);

  const handleAddToCart = (item: any) => {
    const existingIndex = cart.findIndex(c => c.id === item.id);
    if (existingIndex >= 0) {
      const newCart = [...cart];
      newCart[existingIndex].quantity += 1;
      setCart(newCart);
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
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

  const filteredItems = toysList.filter(item => {
    if (activeCategory !== 'all' && item.category !== activeCategory) return false;
    return true;
  });

  const cartTotal = cart.reduce((acc, c) => acc + (c.price * c.quantity), 0);

  const handleConsultationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) {
      alert("Por favor, informe seu nome completo.");
      return;
    }
    if (cart.length === 0) {
      alert("Selecione pelo menos 1 acessório para locação.");
      return;
    }

    const dtH = new Date();
    const yy = dtH.getFullYear().toString().substring(2);
    const mm = String(dtH.getMonth() + 1).padStart(2, '0');
    const dd = String(dtH.getDate()).padStart(2, '0');
    const randomSeq = Math.floor(100 + Math.random() * 900).toString();
    const code = `RG${yy}${mm}${dd}-${randomSeq}L`;

    let itemsStr = "";
    cart.forEach(item => {
        itemsStr += `\n- ${item.name} (${item.quantity}x) (R$ ${item.price.toFixed(2)})`;
    });

    let msg = config.msgAcessorios || "Oi Rick,\nGostaria de consultar os seguintes acessórios:\n\n- Nome: {nome}\n- Itens: {itens}\n- Código do Pedido: *{codigo}*";
    msg = msg.replace(/{itens}/gi, itemsStr);
    msg = msg.replace(/{nome}/gi, userName);
    msg = msg.replace(/{codigo}/gi, code);

    setGeneratedCode(code);
    setWhatsappText(msg);
    setIsSidebarOpen(false);
    setIsSuccessOpen(true);
  };

  if (!pageActive) {
    return (
      <div className="w-full flex-grow flex flex-col items-center justify-center bg-[#0a0a0a] min-h-[70vh] px-4 py-20">
        <div className="max-w-md w-full text-center border border-white/10 bg-black/40 p-8 md:p-10 flex flex-col items-center gap-6">
          <div className="w-16 h-16 rounded-full bg-rg-orange/10 flex items-center justify-center text-rg-orange">
             <i className="ph ph-fire text-4xl"></i>
          </div>
          <h2 className="font-oswald text-3xl md:text-4xl uppercase text-white tracking-widest leading-tight">Em Breve</h2>
          <p className="font-barlow text-gray-400 text-sm md:text-base leading-relaxed">
            Nossa página de acessórios (Toys) está sendo preparada.<br />Aguarde novidades!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex-grow flex flex-col bg-[#020202] min-h-screen text-white pt-24 pb-12">
      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-4 relative flex flex-col pt-10">
        
        {/* Top bar com Carrinho */}
        <div className="flex justify-between items-center mb-10 border-b border-white/5 pb-6 w-full">
          <div>
            <h1 className="font-oswald text-3xl uppercase tracking-widest text-[#ff4d00]" style={{ textShadow: '0 0 10px rgba(255,77,0,0.3)' }}>
              Acervo Toys & Fetiches
            </h1>
            <p className="font-barlow text-sm text-gray-400 uppercase tracking-widest mt-1 hidden md:block">
              Locação de acessórios para uso exclusivo no clube
            </p>
          </div>
          
          <button 
            onClick={() => setIsSidebarOpen(true)} 
            className="relative flex items-center gap-2 border border-rg-orange/50 hover:bg-rg-orange/10 px-5 py-2.5 text-rg-orange font-oswald transition-colors uppercase tracking-widest text-sm cursor-pointer"
          >
             <ShoppingCart size={22} />
             <span>Minha Seleção</span>
             {cart.length > 0 && (
               <span className="absolute -top-2 -right-2 bg-[#ff4d00] text-black text-[10px] w-5 h-5 flex items-center justify-center rounded-full font-bold">
                 {cart.reduce((a, c) => a + c.quantity, 0)}
               </span>
             )}
          </button>
        </div>

        {/* Categories Pills Filters (Same styled Loja Category view) */}
        <div className="flex flex-wrap gap-2 mb-8 border-b border-white/5 pb-6">
          <button 
            onClick={() => setActiveCategory('all')} 
            className={`px-4 py-2 text-xs md:text-sm font-oswald uppercase tracking-widest border transition-colors cursor-pointer ${activeCategory === 'all' ? 'border-[#ff4d00] bg-[#ff4d00] text-black font-bold' : 'border-white/10 text-gray-400 hover:border-white/40'}`}
          >
            Todos os Itens
          </button>
          <button 
            onClick={() => setActiveCategory('dominacao')} 
            className={`px-4 py-2 text-xs md:text-sm font-oswald uppercase tracking-widest border transition-colors cursor-pointer ${activeCategory === 'dominacao' ? 'border-[#ff4d00] bg-[#ff4d00] text-black font-bold' : 'border-white/10 text-gray-400 hover:border-white/40'}`}
          >
            Dominação e Submissão
          </button>
          <button 
            onClick={() => setActiveCategory('brinquedos')} 
            className={`px-4 py-2 text-xs md:text-sm font-oswald uppercase tracking-widest border transition-colors cursor-pointer ${activeCategory === 'brinquedos' ? 'border-[#ff4d00] bg-[#ff4d00] text-black font-bold' : 'border-white/10 text-gray-400 hover:border-white/40'}`}
          >
            Brinquedos Eróticos
          </button>
          <button 
            onClick={() => setActiveCategory('vestuario')} 
            className={`px-4 py-2 text-xs md:text-sm font-oswald uppercase tracking-widest border transition-colors cursor-pointer ${activeCategory === 'vestuario' ? 'border-[#ff4d00] bg-[#ff4d00] text-black font-bold' : 'border-white/10 text-gray-400 hover:border-white/40'}`}
          >
            Vestuário Fetichista
          </button>
        </div>

        {/* BANNER BAZAR LEATHER */}
        <PromoBannerRenderer page="toys" position="top" />

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6 w-full">
          {filteredItems.map(item => (
            <div key={item.id} className="bg-[#0A0A0A] border border-white/10 group hover:border-[#ff4d00]/50 hover:-translate-y-1 transition-all duration-300 flex flex-col shadow-lg hover:shadow-[0_10px_30px_rgba(255,77,0,0.1)]">
              
              {/* Product Image */}
              <div className="w-full aspect-[4/5] bg-[#050505] overflow-hidden relative border-b border-white/5">
                <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-90 group-hover:opacity-100" />
              </div>
              
              {/* Product Info */}
              <div className="p-4 md:p-5 flex flex-col flex-grow text-left">
                <h2 className="font-oswald text-lg md:text-xl uppercase mb-1 text-white truncate" title={item.name}>{item.name}</h2>
                <p className="font-barlow text-gray-400 text-xs md:text-sm mb-3 line-clamp-2 h-10">{item.description}</p>
                
                <div className="flex items-center justify-between mt-auto pt-4 border-t border-white/5">
                  <div className="font-oswald text-lg md:text-xl text-[#ff4d00] font-bold tracking-wider">
                    R$ {item.price.toFixed(2)}
                  </div>
                  <span className="text-[10px] font-barlow text-gray-500 uppercase tracking-widest">
                    Diária
                  </span>
                </div>

                <button 
                  onClick={() => handleAddToCart(item)}
                  className="w-full mt-4 py-2.5 md:py-3 font-oswald uppercase tracking-widest text-[11px] md:text-sm transition-all flex items-center justify-center gap-2 border-2 bg-transparent border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black cursor-pointer font-bold"
                >
                  <Plus size={16} /> Solicitar Item
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* SEGURANÇA E HIGIENIZAÇÃO */}
        <section className="py-16 mt-20 bg-black/40 border border-white/10 p-8 md:p-12 w-full text-center md:text-left">
            <div className="max-w-4xl mx-auto w-full">
                <h2 className="font-alfa text-3xl md:text-4xl text-white uppercase mb-8 flex flex-col md:flex-row items-center gap-3 justify-center md:justify-start">
                    <ShieldCheck className="text-rg-orange" size={40} /> Segurança & Higiene
                </h2>
                <ul className="space-y-6 font-barlow text-base text-gray-300">
                    <li className="flex gap-4">
                        <Check className="text-[#ff4d00] shrink-0 mt-1" size={24} weight="bold" />
                        <p>Após cada locação, todos os brinquedos são lavados, desinfetados e esterilizados pela nossa equipe, garantindo total segurança para o próximo uso.</p>
                    </li>
                    <li className="flex gap-4">
                        <Check className="text-[#ff4d00] shrink-0 mt-1" size={24} weight="bold" />
                        <p>As peças de couro são tratadas e hidratadas regularmente com produtos específicos para manter sua qualidade e cheiro característico.</p>
                    </li>
                    <li className="flex gap-4">
                        <Check className="text-[#ff4d00] shrink-0 mt-1" size={24} weight="bold" />
                        <p>Importante: O vestuário não possui todas as numerações. A disponibilidade é confirmada no dia no clube.</p>
                    </li>
                </ul>
                
                <div className="mt-10 bg-[#0A0A0A] border border-[#ff4d00]/20 p-6 flex flex-col items-center text-center">
                    <p className="font-oswald text-[#ff4d00] uppercase tracking-wide flex items-center justify-center mb-3">
                        <span className="font-bold">Regra da Casa</span>
                    </p>
                    <p className="font-barlow text-gray-400 text-sm md:text-base uppercase tracking-wider">
                        Os acessórios e brinquedos locados devem ser usados <strong>APENAS</strong> dentro do clube. Não é permitido levá-los para fora.
                    </p>
                </div>
            </div>
        </section>

      </div>

      <PromoBannerRenderer page="toys" position="bottom" />

      {/* FLYOUT CART MENU IN TOYS */}
      <div className={`fixed inset-0 z-[1000] transition-all duration-300 ${isSidebarOpen ? 'visible' : 'invisible'}`}>
         {/* Backdrop */}
         <div className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100' : 'opacity-0'}`} onClick={() => setIsSidebarOpen(false)}/>
         
         {/* Sidebar */}
         <div className={`absolute right-0 top-0 bottom-0 w-[85vw] max-w-sm bg-[#050505] border-l border-white/10 shadow-2xl flex flex-col transition-transform duration-300 p-6 ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/10">
               <h2 className="font-alfa text-lg uppercase tracking-widest text-[#ff4d00] flex items-center gap-2">
                 <ShoppingCart size={22} /> Seleção Toys
               </h2>
               <button onClick={() => setIsSidebarOpen(false)} className="text-gray-400 hover:text-white p-2">
                 <X size={24}/>
               </button>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-4 font-barlow">
               {cart.length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-center py-20 text-gray-500">
                     <ShoppingBagOpen size={64} className="mb-4 text-gray-600" />
                     <p>Nenhum item selecionado para seu acervo</p>
                  </div>
               ) : (
                  cart.map((item, index) => (
                     <div key={item.id} className="flex gap-3 bg-[#0a0a0a] p-3 border border-white/5">
                        <img src={item.image} alt={item.name} className="w-16 h-16 object-cover" />
                        <div className="flex-1 text-left">
                           <h4 className="font-oswald text-sm uppercase truncate text-white">{item.name}</h4>
                           <div className="text-xs text-[#ff4d00] font-bold">R$ {item.price.toFixed(2)}</div>
                           <div className="flex items-center gap-2 mt-2">
                              <button onClick={() => updateQuantity(index,-1)} className="bg-black border border-white/20 w-6 h-6 flex items-center justify-center text-xs hover:border-[#ff4d00]">-</button>
                              <span className="text-xs text-white">{item.quantity}</span>
                              <button onClick={() => updateQuantity(index,1)} className="bg-black border border-white/20 w-6 h-6 flex items-center justify-center text-xs hover:border-[#ff4d00]">+</button>
                           </div>
                        </div>
                     </div>
                  ))
               )}
            </div>

            {cart.length > 0 && (
               <div className="border-t border-white/10 pt-4 mt-auto">
                  <div className="flex justify-between items-center font-oswald text-lg uppercase tracking-widest mb-4">
                     <span>Total Geral:</span>
                     <span className="text-[#ff4d00] font-bold">R$ {cartTotal.toFixed(2)}</span>
                  </div>

                  {/* Submission form on checkout */}
                  <form onSubmit={handleConsultationSubmit} className="flex flex-col gap-3 font-barlow">
                    <input 
                      type="text" 
                      required 
                      value={userName} 
                      onChange={e => setUserName(e.target.value)} 
                      placeholder="Seu Nome Completo" 
                      className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm"
                    />
                    <Button type="submit" variant="primary" className="w-full py-3.5 tracking-widest text-sm flex items-center justify-center gap-2 font-bold cursor-pointer">
                      <WhatsappLogo size={20} weight="fill" /> Consultar Reserva
                    </Button>
                  </form>
               </div>
            )}
         </div>
      </div>

      <SuccessDialog
        isOpen={isSuccessOpen}
        onClose={() => setIsSuccessOpen(false)}
        title="Consulta Registrada!"
        message="Seu pedido de locação de acessórios foi listado! Envie as informações e reserve sua retirada via WhatsApp."
        code={generatedCode}
        whatsappMessage={whatsappText}
      />
    </div>
  );
}
