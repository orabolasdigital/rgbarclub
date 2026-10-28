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
import { Input } from '../components/ui/Input';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { SuccessDialog } from '../components/SuccessDialog';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { validateEmail } from '../utils/formValidation';

const TOYS_CATALOG = [
  { 
    id: 't-d1', 
    category: 'dominacao', 
    name: 'Chicotes / Floggers', 
    price: 20.00, 
    image: 'https://images.unsplash.com/photo-1590073844006-33379778ae09?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Chicotes e floggers de couro legítimo para práticas sensoriais e jogos de dominação.'
  },
  { 
    id: 't-b1', 
    category: 'brinquedos', 
    name: 'Plugs & Dildos M', 
    price: 30.00, 
    image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Dildos de silicone premium totalmente higienizados e plugs ergonômicos de alta qualidade.'
  },
  { 
    id: 't-b2', 
    category: 'brinquedos', 
    name: 'Plugs Dildos G', 
    price: 40.00, 
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Brinquedos de maior porte com texturas intensas e formatos de alta performance.'
  },
  { 
    id: 't-v1', 
    category: 'vestuario', 
    name: 'Quepes / Luvas', 
    price: 20.00, 
    image: 'https://images.unsplash.com/photo-1516257984-b1b4d707412e?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Quepes militares, luvas de verniz de alto cano e vendas opacas para privação sensorial.'
  },
  { 
    id: 't-v2', 
    category: 'vestuario', 
    name: 'Coletes Couro', 
    price: 30.00, 
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Coletes de couro estruturados para montagem de looks fetichistas.'
  },
  { 
    id: 't-v3', 
    category: 'vestuario', 
    name: 'Harness / Jockstrap', 
    price: 30.00, 
    image: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Harness elásticos peitorais ajustáveis e jockstraps de caimento exclusivo para fetiche.'
  },
  { 
    id: 't-v4', 
    category: 'vestuario', 
    name: 'Botas Militar', 
    price: 30.00, 
    image: 'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Botas pesadas de couro no melhor estilo combat militar, com sola de alta durabilidade.'
  },
  { 
    id: 't-v5', 
    category: 'vestuario', 
    name: 'Calças Couro', 
    price: 40.00, 
    image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Calças slim-fit pretas em material couro-fetiche com caimento sob medida.'
  },
  { 
    id: 't-v6', 
    category: 'vestuario', 
    name: 'Jaqueta Couro', 
    price: 40.00, 
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Jaquetas pretas encorpadas com metais cromados e zíperes esportivos pesados.'
  }
];

export function Toys() {
  const { config: wppConfig } = useWhatsApp();
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [userName, setUserName] = useState('');
  const [userWhatsapp, setUserWhatsapp] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [userCpf, setUserCpf] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [cart, setCart] = useState<any[]>([]);
  const [toysList, setToysList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageActive, setPageActive] = useState<boolean>(true);
  const [pageConfig, setPageConfig] = useState<any>({});

  // Success Dialog States
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [whatsappText, setWhatsappText] = useState('');

  const activeCategories = Array.from(new Set(toysList.map(i => i.category))).filter(Boolean) as string[];

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('cartToggled', { detail: isSidebarOpen }));
  }, [isSidebarOpen]);

  useEffect(() => {
    const fetchSettingsAndToys = async () => {
      try {
        const docRef = doc(db, 'system_settings', 'toys-config');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
           const data = docSnap.data();
           setPageActive(data.active !== false);
           setPageConfig(data);
        }

        const snap = await getDocs(collection(db, 'pdv_produtos'));
        let list: any[] = [];
        if (snap && !snap.empty) {
           const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
           const filtered = docs.filter((p: any) => {
              const assigned = (p.grupo || '').split(',').map((g: string) => g.trim());
              const cat = (p.categoria || p.category || '').toLowerCase().trim();
              return (assigned.includes('/toys') || cat === 'toys') && p.showOnSite !== false && p.ativo !== false && !p.oculto && p.status !== 'inativo' && !p.hideFromSite;
           });
           
            if (filtered.length > 0) {
               list = filtered.map((p: any) => {
                  const catalogMatch = TOYS_CATALOG.find(c => c.name.toLowerCase() === (p.nome || '').toLowerCase());

                  let category = p.category || p.categoria || (catalogMatch ? catalogMatch.category : 'brinquedos');
                  category = category.toLowerCase().trim();
                  if (category === 'dominação e submissão' || category === 'dominação' || category === 'dominacao') {
                    category = 'dominacao';
                  } else if (category === 'vestuário fetichista' || category === 'vestuário' || category === 'vestuario') {
                    category = 'vestuario';
                  } else if (catalogMatch) {
                    category = catalogMatch.category;
                  } else {
                    category = 'brinquedos';
                  }

                  return {
                     id: p.id,
                     category,
                     name: p.nome || '',
                     price: p.venda || p.preco || (catalogMatch ? catalogMatch.price : 0),
                     image: p.imagem || p.image || (catalogMatch ? catalogMatch.image : 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'),
                     description: p.descricao || (catalogMatch ? catalogMatch.description : ''),
                     originalDoc: p
                  };
               });

               // Deduplicate keeping most complete description
               const uniqueMap = new Map();
               for (const item of list) {
                   const key = item.name.toLowerCase().trim();
                   if (!uniqueMap.has(key)) {
                       uniqueMap.set(key, item);
                   } else {
                       const existing = uniqueMap.get(key);
                       if ((item.description?.length || 0) > (existing.description?.length || 0)) {
                           uniqueMap.set(key, item);
                       }
                   }
               }
               list = Array.from(uniqueMap.values());
               setToysList(list);
            }
         }
         
         // Non-destructive sync TOYS_CATALOG: enrich existing, or seed only if database has 0 items
         try {
           const { doc, setDoc } = await import('firebase/firestore');

           if (list.length > 0) {
             // Only enrich missing descriptions/images on existing items (NEVER create duplicates)
             for (const toy of TOYS_CATALOG) {
                const existing = list.find((t: any) => t.name.toLowerCase() === toy.name.toLowerCase());
                if (existing && existing.originalDoc) {
                    const updates: any = {};
                    if (!(existing.originalDoc.grupo || '').includes('/toys')) updates.grupo = '/cardápio, /toys, PDV';
                    if (existing.originalDoc.categoria !== 'Toys') updates.categoria = 'Toys';
                    if (!existing.originalDoc.descricao && toy.description) updates.descricao = toy.description;
                    if (!existing.originalDoc.imagem && toy.image) updates.imagem = toy.image;
                    if (Object.keys(updates).length > 0) {
                        await setDoc(doc(db, 'pdv_produtos', existing.originalDoc.id), updates, { merge: true });
                    }
                }
             }
           } else {
             // Only seed if collection has 0 items
             const maxCodigo = snap.docs.map(d => parseInt(d.data().codigo || '0', 10)).filter(n => !isNaN(n)).reduce((a,b) => Math.max(a,b), 0);
             let nextCodigo = maxCodigo > 0 ? maxCodigo + 1 : 1000;
             for (const toy of TOYS_CATALOG) {
                const cod = nextCodigo.toString().padStart(4, '0');
                const newRef = doc(collection(db, 'pdv_produtos'));
                await setDoc(newRef, {
                   nome: toy.name,
                   venda: toy.price,
                   custo: toy.price * 0.5,
                   categoria: "Toys",
                   grupo: '/cardápio, /toys, PDV',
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
           console.error("Error syncing toys:", seedErr);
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

  const handleConsultationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) {
      alert("Por favor, informe seu nome completo.");
      return;
    }
    const vEmail = validateEmail(userEmail);
    if (!vEmail.isValid) {
      setEmailError(vEmail.message);
      alert(`⚠️ ${vEmail.message}`);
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
    const cleanCPF = String(userCpf || "").replace(/\D/g, "");
    const first3 = cleanCPF.length >= 3 ? cleanCPF.substring(0, 3) : Math.floor(100 + Math.random() * 900).toString();
    const code = `RG${yy}${mm}${dd}-${first3}L`;

    let itemsStr = "";
    cart.forEach(item => {
        itemsStr += `\n- ${item.name} (${item.quantity}x) (R$ ${item.price.toFixed(2)})`;
    });

    let msg = wppConfig.msgAcessorios || "Oi Rick,\nFiz uma solicitação de reserva de acessórios, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Itens: {itens}";
    msg = msg.replace(/{itens}/gi, itemsStr);
    msg = msg.replace(/{nome}/gi, userName);
    msg = msg.replace(/{whatsapp}/gi, userWhatsapp);
    msg = msg.replace(/{email}/gi, userEmail);
    msg = msg.replace(/{codigo}/gi, code); // just in case

    // Save lead to CRM
    try {
      const { addOrUpdateCRMContact } = await import('../utils/crm');
      const spaceIdx = userName.trim().indexOf(' ');
      const nomeF = spaceIdx > 0 ? userName.trim().substring(0, spaceIdx) : userName.trim();
      const sobrenomeF = spaceIdx > 0 ? userName.trim().substring(spaceIdx + 1) : '';

      await addOrUpdateCRMContact({
        nome: nomeF,
        sobrenome: sobrenomeF,
        whatsapp: userWhatsapp,
        email: userEmail,
        cpf: cleanCPF,
        tags: ['Reserva Toys']
      }, 'Locação', `Reservou acessórios Toys: ${itemsStr.replace(/\n/g, '; ')}. Código gerado: ${code}`);
    } catch (err) {
      console.error("Erro ao salvar lead de Toys no CRM:", err);
    }

    setGeneratedCode(code);
    setWhatsappText(msg);
    setIsSidebarOpen(false);
    setIsSuccessOpen(true);
  };

  if (!pageActive) {
    return (
      <div className="w-full flex-grow flex flex-col items-center justify-center bg-[#0a0a0a] min-h-[70vh] px-4 py-20">
        <div className="max-w-md w-full text-center border border-white/10 bg-black/40 p-8 md:p-10 flex flex-col items-center gap-6">
          <div className="w-16 h-16 rounded-full bg-[#ff4d00]/10 flex items-center justify-center text-[#ff4d00]">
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
      <SEO 
         title={pageConfig?.seoTitle || "Toys"} 
         description={pageConfig?.seoDescription || "Conheça nossos acessórios e produtos exclusivos."} 
         keywords={pageConfig?.seoKeywords}
         image={pageConfig?.seoImage}
         ogTitle={pageConfig?.ogTitle}
         noindex={pageConfig?.seoNoindex || false}
         ogDescription={pageConfig?.ogDescription}
      />
      <header className="mb-6 md:mb-10 mt-16 md:mt-20 flex flex-col items-center text-center px-4 w-full pt-6">
        <h1 className="font-alfa text-[#ff4d00] uppercase text-3xl md:text-5xl lg:text-[56px] tracking-wide text-glow leading-tight mb-3">
          Acessórios & Toys
        </h1>
        <p className="font-oswald text-gray-400 text-xs md:text-sm uppercase tracking-[0.2em]">
          CATÁLOGO DE ACESSÓRIOS E EQUIPAMENTOS PARA LOCAÇÃO
        </p>
      </header>

      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-2 relative flex flex-col">
        
        {/* Minha Seleção (Top right) */}
        <div className="flex justify-center md:justify-end w-full mb-6">
          <Button 
            onClick={() => setIsSidebarOpen(true)}
            variant="outline"
            className="relative border-[#ff4d00]/50 hover:bg-[#ff4d00]/10 text-[#ff4d00] hidden md:flex font-oswald tracking-wider"
            icon={<ShoppingCart size={22} />}
          >
             Minha Seleção
             {cart.length > 0 && (
               <span className="absolute -top-2 -right-2 bg-[#ff4d00] text-black text-xs w-5 h-5 flex items-center justify-center rounded-full font-bold">
                 {cart.reduce((a, c) => a + c.quantity, 0)}
               </span>
             )}
          </Button>
        </div>

        {/* BANNER BAZAR LEATHER */}
        <PromoBannerRenderer page="toys" position="top" />

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 w-full mt-4">
          {filteredItems.map(item => (
            <div 
              key={item.id} 
              onClick={() => handleAddToCart(item)}
              className="bg-[#0A0A0A] border border-white/10 rounded-xl group hover:border-[#ff4d00]/60 hover:-translate-y-1 transition-all duration-300 flex flex-col shadow-lg hover:shadow-[0_10px_30px_rgba(255,77,0,0.15)] cursor-pointer select-none"
            >
              {/* Product Info */}
              <div className="p-5 flex flex-col flex-grow text-left">
                <h2 className="font-oswald font-bold text-base md:text-lg uppercase mb-1.5 text-white group-hover:text-[#ff4d00] transition-colors truncate" title={item.name}>{item.name}</h2>
                <p className="font-barlow text-gray-300 text-sm leading-relaxed mb-4 line-clamp-2 h-10">{item.description}</p>
                
                <div className="flex items-center justify-between mt-auto pt-3 border-t border-white/10">
                  <div className="font-oswald text-lg md:text-xl text-[#ff4d00] font-bold tracking-wider">
                    R$ {item.price.toFixed(2)}
                  </div>
                  <span className="text-xs font-oswald uppercase tracking-wider text-[#ff4d00] bg-[#ff4d00]/10 px-2.5 py-1 rounded border border-[#ff4d00]/20 group-hover:bg-[#ff4d00] group-hover:text-black transition-all">
                    Adicionar +
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* SEGURANÇA E HIGIENIZAÇÃO */}
        <section className="py-12 mt-16 bg-black/40 border border-white/10 p-6 md:p-12 w-full text-center md:text-left rounded-xl">
            <div className="max-w-4xl mx-auto w-full">
                <h2 className="font-oswald md:font-alfa text-2xl md:text-3xl text-white uppercase mb-6 flex flex-col md:flex-row items-center gap-3 justify-center md:justify-start">
                    <ShieldCheck className="text-[#ff4d00]" size={36} /> Segurança & Higiene
                </h2>
                <ul className="space-y-4 font-barlow text-base text-gray-300">
                    <li className="flex gap-3 text-left">
                        <Check className="text-[#ff4d00] shrink-0 mt-1" size={20} weight="bold" />
                        <p>Após cada locação, todos os brinquedos são lavados, desinfetados e esterilizados pela nossa equipe, garantindo total segurança para o próximo uso.</p>
                    </li>
                    <li className="flex gap-3 text-left">
                        <Check className="text-[#ff4d00] shrink-0 mt-1" size={20} weight="bold" />
                        <p>As peças de couro são tratadas e hidratadas regularmente com produtos específicos para manter sua qualidade e cheiro característico.</p>
                    </li>
                    <li className="flex gap-3 text-left">
                        <Check className="text-[#ff4d00] shrink-0 mt-1" size={20} weight="bold" />
                        <p>Importante: O vestuário não possui todas as numerações. A disponibilidade é confirmada no dia no clube.</p>
                    </li>
                </ul>
                
                <div className="mt-8 bg-[#0A0A0A] border border-[#ff4d00]/20 p-5 rounded-lg flex flex-col items-center text-center">
                    <p className="font-oswald text-[#ff4d00] uppercase tracking-wider flex items-center justify-center mb-2 font-bold text-sm">
                        Regra da Casa
                    </p>
                    <p className="font-barlow text-gray-300 text-sm md:text-base leading-relaxed">
                        Os acessórios e brinquedos locados devem ser usados <strong>APENAS</strong> dentro do clube. Não é permitido levá-los para fora.
                    </p>
                </div>
            </div>
        </section>

      </div>

      <PromoBannerRenderer page="toys" position="bottom" />

      {/* FLYOUT CART MENU IN TOYS */}
      <div className={`fixed inset-0 z-[110000] transition-all duration-300 ${isSidebarOpen ? 'visible' : 'invisible'}`}>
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
                    <Input
                      type="text"
                      required
                      value={userName}
                      onChange={(e: any) => setUserName(e.target.value)}
                      placeholder="Seu Nome Completo"
                    />
                    <Input
                      type="text"
                      required
                      value={userWhatsapp}
                      onChange={(e: any) => setUserWhatsapp(e.target.value)}
                      placeholder="Seu WhatsApp"
                    />
                    <Input
                      type="email"
                      required
                      value={userEmail}
                      onChange={(e: any) => {
                        setUserEmail(e.target.value);
                        if (emailError) setEmailError('');
                      }}
                      onBlur={() => {
                        if (userEmail.trim()) {
                          const v = validateEmail(userEmail);
                          if (!v.isValid) setEmailError(v.message);
                        }
                      }}
                      error={emailError}
                      placeholder="Seu E-mail (ex: seu@gmail.com)"
                    />
                    <Input
                      type="text"
                      required
                      value={userCpf}
                      onChange={(e: any) => {
                         let val = e.target.value.replace(/\D/g, "");
                         if (val.length > 11) val = val.substring(0, 11);
                         if (val.length > 9) {
                           val = `${val.substring(0, 3)}.${val.substring(3, 6)}.${val.substring(6, 9)}-${val.substring(9)}`;
                         } else if (val.length > 6) {
                           val = `${val.substring(0, 3)}.${val.substring(3, 6)}.${val.substring(6)}`;
                         } else if (val.length > 3) {
                           val = `${val.substring(0, 3)}.${val.substring(3)}`;
                         }
                         setUserCpf(val);
                      }}
                      placeholder="Seu CPF (000.000.000-00)"
                    />
                    <Button type="submit" variant="primary" fullWidth className="py-3.5" icon={<WhatsappLogo size={20} weight="fill" />}>
                      Consultar Reserva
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
