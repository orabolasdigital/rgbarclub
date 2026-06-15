import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { X, MapPinLine, House, IdentificationCard, Truck, Link, ShoppingCart, WhatsappLogo } from '@phosphor-icons/react';
import { initMercadoPago, Payment } from '@mercadopago/sdk-react';
import { db } from '../lib/firebase';
import { addDoc, collection, doc, getDoc, updateDoc } from 'firebase/firestore';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { SuccessDialog } from './SuccessDialog';

let mpInitialized = false;

interface CheckoutProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: any[];
  shippingConfig: any;
  onClearCart: () => void;
}

export function StoreCheckoutModal({ isOpen, onClose, cartItems, shippingConfig, onClearCart }: CheckoutProps) {
  const { config: wppConfig } = useWhatsApp();
  const [step, setStep] = useState(1);
  
  // User Data
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [docType, setDocType] = useState('CPF');
  const [userDocument, setUserDocument] = useState('');
  
  // Delivery Data
  const [isInternational, setIsInternational] = useState(false);
  const [deliveryData, setDeliveryData] = useState({ type: 'pickup', zipcode: '', address: '', number: '', comp: '', district: '', city: '', state: '', country: 'Brasil' });
  const [shippingOption, setShippingOption] = useState<{ id: string, name: string, time?: string, price: number } | null>(null);
  const [shippingOptionsList, setShippingOptionsList] = useState<any[]>([]);
  
  const [agreedToPolicies, setAgreedToPolicies] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Success state
  const [showSuccess, setShowSuccess] = useState(false);
  const [orderInfo, setOrderInfo] = useState<any>(null);
  const [pixInfo, setPixInfo] = useState<{ qr_code_base64: string; qr_code: string } | null>(null);

  // Payment Setup
  const [checkoutConfig, setCheckoutConfig] = useState<{publicKey: string, adminFeePercentage: string} | null>(null);

  // Total calculation
  const subtotal = cartItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const discount = deliveryData.type === 'pickup' ? Number((subtotal * 0.05).toFixed(2)) : 0;
  const totalRaw = subtotal - discount + (shippingOption ? shippingOption.price : 0);
  const total = Number(totalRaw.toFixed(2));

  useEffect(() => {
    if (isOpen) {
        fetch('/api/public/checkout-config')
          .then(async r => {
             if (!r.ok || r.headers.get('content-type')?.includes('text/html')) throw new Error('API failed');
             return r.json();
          })
          .then(data => {
             setCheckoutConfig(data);
             if (data.publicKey && !mpInitialized) {
                initMercadoPago(data.publicKey, { locale: 'pt-BR' });
                mpInitialized = true;
             }
          })
          .catch(async err => {
             console.error("API config error:", err);
             // Fallback to firestore config
             try {
                const snap = await getDoc(doc(db, 'settings', 'store_config'));
                if (snap.exists() && snap.data().mpPublicKey) {
                   const pubKey = snap.data().mpPublicKey;
                   const data = { publicKey: pubKey, adminFeePercentage: snap.data().mpAdminFee?.toString() || '3' };
                   setCheckoutConfig(data);
                   if (!mpInitialized) {
                      initMercadoPago(pubKey, { locale: 'pt-BR' });
                      mpInitialized = true;
                   }
                }
             } catch (fallbackError) {
                console.error("Fallback config error:", fallbackError);
             }
          });
    } else {
      setStep(1);
      setShippingOption(null);
      setAgreedToPolicies(false);
      setShowSuccess(false);
      setErrorMsg('');
    }
  }, [isOpen]);

  const handlePhoneChange = (val: string) => {
    // Allow + at the beginning, strip other non-digits
    let clean = val.replace(/[^\d+]/g, '');
    
    // Ensure + is only at the beginning
    if (clean.indexOf('+') > 0) {
      clean = clean.replace(/\+/g, (match, offset) => offset === 0 ? '+' : '');
    }

    setPhone(clean);
  };

  const handleDocChange = (val: string) => {
    if (docType === 'CPF') {
      let v = val.replace(/\D/g, "");
      if (v.length > 11) v = v.substring(0, 11);
      if (v.length > 3) v = `${v.substring(0,3)}.${v.substring(3)}`;
      if (v.length > 7) v = `${v.substring(0,7)}.${v.substring(7)}`;
      if (v.length > 11) v = `${v.substring(0,11)}-${v.substring(11)}`;
      setUserDocument(v);
    } else {
      setUserDocument(val.toUpperCase()); 
    }
  };

  const handleZipcodeChange = async (val: string) => {
    if (isInternational) {
       setDeliveryData(prev => ({ ...prev, zipcode: val }));
       if (val.length > 3) {
          calculateShipping(val, '');
       }
       return;
    }

    const raw = val.replace(/\D/g, '');
    let formatted = raw;
    if (raw.length > 5) {
      formatted = `${raw.slice(0, 5)}-${raw.slice(5, 8)}`;
    }
    
    setDeliveryData(prev => ({ ...prev, zipcode: formatted }));

    if (raw.length === 8) {
      setShippingLoading(true);
      setErrorMsg('');
      try {
         const res = await fetch(`https://viacep.com.br/ws/${raw}/json/`);
         const data = await res.json();
         if (!data.erro) {
            setDeliveryData(prev => ({
              ...prev,
              address: data.logradouro || '',
              district: data.bairro || '',
              city: data.localidade || '',
              state: data.uf || '',
              country: 'Brasil'
            }));
            if (deliveryData.type === 'delivery') {
              calculateShipping(raw, data.uf);
            }
         } else {
            setDeliveryData(prev => ({ ...prev, address: '', district: '', city: '', state: '' }));
            setShippingLoading(false);
            setShippingOptionsList([]);
            setErrorMsg('CEP não encontrado. Verifique ou ative o envio internacional.');
         }
      } catch (e) {
          console.error("ViaCEP error", e);
          setShippingLoading(false);
          setErrorMsg('Erro ao buscar o CEP.');
      }
    } else {
       setShippingOptionsList([]);
       setShippingOption(null);
       setErrorMsg('');
    }
  };

  const [shippingLoading, setShippingLoading] = useState(false);

  const calculateShipping = async (zip: string, state: string) => {
    setShippingLoading(true);
    setShippingOptionsList([]);
    try {
      const options = [];
      const isPickUp = deliveryData.type === 'pickup';
      
      const rates = shippingConfig?.rates || [];
      const discount5kmEnabled = shippingConfig?.discount5kmEnabled ?? true;
      const discount5kmValue = shippingConfig?.discount5kmValue ?? 5;
      const free10kmEnabled = shippingConfig?.free10kmEnabled ?? true;
      const showSobConsulta = shippingConfig?.showSobConsulta ?? true;

      // Filter active rule lines
      const activeRates = rates.filter((r: any) => r.statusActive);

      if (isInternational) {
         const intlRule = activeRates.find((r: any) => r.ruleType === 'Internacional');
         if (intlRule && intlRule.intlActive) {
             options.push({ 
                id: 'intl', 
                name: 'Envio Internacional', 
                price: intlRule.intlValue, 
                time: intlRule.intlTime 
             });
         } else {
             options.push({ id: 'intl', name: 'Envio Internacional', price: 150, time: 'sob consulta' });
         }
      } else {
         let distance = 999;
         try {
             // CEP origem: 04018-000 (Rua Rio Grande, SP)
             const resDist = await fetch(`https://nominatim.openstreetmap.org/search?postalcode=${zip}&country=Brazil&format=json`);
             const dataDist = await resDist.json();
             if (dataDist && dataDist.length > 0) {
                const lat2 = parseFloat(dataDist[0].lat);
                const lon2 = parseFloat(dataDist[0].lon);
                const lat1 = -23.586250;
                const lon1 = -46.643679;
                
                const toRad = (x: number) => (x * Math.PI) / 180;
                const R = 6371; 
                const dLat = toRad(lat2 - lat1);
                const dLon = toRad(lon2 - lon1);
                const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                          Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
                          Math.sin(dLon / 2) * Math.sin(dLon / 2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                distance = R * c;
             }
         } catch(e) {
            console.error("Falha ao calcular distância por geolocalização", e);
         }
         
         if (distance <= 10 && free10kmEnabled && distance > 5) {
             options.push({ id: 'free10km', name: 'Frete Grátis — entrega local', price: 0, time: '1 a 2 dias' });
             setShippingOptionsList(options);
             setShippingLoading(false);
             return; 
         }

         let applicableRate = activeRates.find((r: any) => r.ruleType === 'Estado' && (r.id === state || r.name.includes(`— ${state}`)));

         if (!applicableRate) {
            applicableRate = activeRates.find((r: any) => r.ruleType === 'Estado' && (r.id === 'SP' || r.name.includes('São Paulo'))); 
         }

         // Look for distance override if under ~50km and the rate is active
         if (distance <= 5) {
             const distRule = activeRates.find((r: any) => r.ruleType === 'Distância' && (r.id === '5km' || r.name === 'Até 5 km'));
             if (distRule) applicableRate = distRule;
         } else if (distance <= 10 && !free10kmEnabled) {
             const distRule = activeRates.find((r: any) => r.ruleType === 'Distância' && (r.id === '10km' || r.name === 'Até 10 km'));
             if (distRule) applicableRate = distRule;
         } else if (distance <= 30) {
             const distRule = activeRates.find((r: any) => r.ruleType === 'Distância' && (r.id === '30km' || r.name === 'Até 30 km'));
             if (distRule) applicableRate = distRule;
         } else if (distance <= 50) {
             const distRule = activeRates.find((r: any) => r.ruleType === 'Distância' && (r.id === '50km' || r.name === 'Até 50 km'));
             if (distRule) applicableRate = distRule;
         }

         if (applicableRate) {
             let isLocalDiscountActive = distance <= 5 && discount5kmEnabled;
             const applyDiscount = (val: number) => isLocalDiscountActive ? Number((val * (1 - (discount5kmValue / 100))).toFixed(2)) : Number(val.toFixed(2));
             const discountText = isLocalDiscountActive ? ` (-${discount5kmValue}%)` : '';

             if (applicableRate.pacActive) {
                 options.push({ id: 'pac', name: `Correios PAC${discountText}`, time: applicableRate.pacTime, price: applyDiscount(applicableRate.pacValue), originalPrice: applicableRate.pacValue });
             }
             if (applicableRate.sedexActive) {
                 options.push({ id: 'sedex', name: `Correios SEDEX${discountText}`, time: applicableRate.sedexTime, price: applyDiscount(applicableRate.sedexValue), originalPrice: applicableRate.sedexValue });
             }
             if (applicableRate.sedex10Active) {
                 options.push({ id: 'sedex10', name: `Correios SEDEX 10${discountText}`, time: applicableRate.sedex10Time, price: applyDiscount(applicableRate.sedex10Value), originalPrice: applicableRate.sedex10Value });
             }
         } else {
             options.push({ id: 'pac', name: 'Correios PAC', time: '3 a 5 dias', price: 35.00 });
             options.push({ id: 'sedex', name: 'Correios SEDEX', time: '1 a 2 dias', price: 55.00 });
             options.push({ id: 'sedex10', name: 'Correios SEDEX 10', time: 'até 10h', price: 75.00 });
         }
      }
      
      let finalOptions = options;
      if (!showSobConsulta) {
          finalOptions = finalOptions.filter(opt => !opt.time || !opt.time.toLowerCase().includes('sob consulta'));
      }
      
      setShippingOptionsList(finalOptions);
    } catch (err) {
      console.error("Failed to calculate shipping:", err);
      setShippingOptionsList([
        { id: 'pac', name: 'Correios PAC', time: '', price: 35.00 },
        { id: 'sedex', name: 'Correios SEDEX', time: '', price: 55.00 },
        { id: 'sedex10', name: 'Correios SEDEX 10', time: '', price: 75.00 }
      ]);
    } finally {
      setShippingLoading(false);
    }
  };

  const validateStep1 = () => {
    setErrorMsg('');
    const nameRegex = /^[A-Za-zÀ-ÖØ-öø-ÿ\s]+$/;
    
    if (firstName.length + lastName.length < 5) {
      setErrorMsg('Nome e sobrenome devem ter pelo menos 5 caracteres juntos.');
      return false;
    }
    if (!nameRegex.test(firstName) || !nameRegex.test(lastName)) {
      setErrorMsg('O nome não deve conter números ou caracteres especiais.');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrorMsg('E-mail inválido.');
      return false;
    }
    // Phone Validation & formatting
    let rawPhone = phone.replace(/[^\d+]/g, '');
    
    // Auto add 9 if it's a Brazilian phone without + and has 10 digits
    if (!rawPhone.startsWith('+') && rawPhone.length === 10) {
      rawPhone = rawPhone.substring(0, 2) + '9' + rawPhone.substring(2);
    }
    
    if (rawPhone.replace(/\D/g, '').length < 10) {
      setErrorMsg('Adicione um WhatsApp válido.');
      return false;
    }
    
    setPhone(rawPhone);

    if (docType === 'CPF') {
      const rawCpf = document.replace(/\D/g, '');
      if (rawCpf.length !== 11) {
         setErrorMsg('CPF inválido.');
         return false;
      }
    } else {
      if (document.length < 5) {
         setErrorMsg('Passaporte inválido.');
         return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    setErrorMsg('');
    if (step === 1) {
      if (!validateStep1()) return;
      setStep(2);
    } else if (step === 2) {
      if (deliveryData.type === 'delivery') {
         if (!shippingOption) return setErrorMsg('Selecione uma opção de frete.');
         if (!deliveryData.zipcode || !deliveryData.address) return setErrorMsg('Preencha o CEP e o endereço completo.');
         if (!isInternational && !deliveryData.number) return setErrorMsg('Preencha o número do endereço.');
         if (isInternational && !deliveryData.country) return setErrorMsg('Preencha o país de destino.');
      }
      setStep(3);
    } else if (step === 3) {
      if (!agreedToPolicies) return setErrorMsg('Você precisa concordar com as políticas.');
      setStep(4);
    }
  };

  const prevStep = () => {
    setErrorMsg('');
    setStep(step - 1);
  };

  const initialization = useMemo(() => ({
    amount: Number(total.toFixed(2)),
    payer: {
      firstName,
      lastName,
      email,
    },
  }), [total, firstName, lastName, email]);

  const customization = useMemo(() => ({
    paymentMethods: {
      creditCard: 'all' as const,
      debitCard: 'all' as const,
      ticket: 'all' as const,
      bankTransfer: 'all' as const, 
      maxInstallments: 3,
    },
    visual: {
      hidePaymentButton: false,
    }
  }), []);

  const onSubmit = useCallback(async (param: any) => {
    setLoading(true);
    return new Promise((resolve, reject) => {
      fetch('/api/process_payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
           ...param,
           additional_info: {
             items: cartItems.map(i => ({ title: `${i.quantity}x - ${i.name} (${i.size}, ${i.color})`, quantity: i.quantity, unit_price: i.price })),
             payer: {
               first_name: firstName, 
               last_name: lastName, 
               email: email,
               phone: { number: phone }, 
               address: {},
               identification: { type: docType, number: userDocument.replace(/\D/g, '') }
             }
           }
        }),
      })
      .then((response) => response.json())
      .then(async (data) => {
        if(data.error) {
             setErrorMsg("Erro no pagamento: " + (data.error || "Falha desconhecida."));
             setLoading(false);
             reject();
             return;
        }

        const cleanDoc = userDocument ? userDocument.replace(/\D/g, '') : '';
        const first3 = cleanDoc.length >= 3 ? cleanDoc.substring(0, 3) : Math.floor(100 + Math.random() * 900).toString();
        const dtH = new Date();
        const yy = dtH.getFullYear().toString().substring(2);
        const mm = String(dtH.getMonth() + 1).padStart(2, '0');
        const dd = String(dtH.getDate()).padStart(2, '0');
        const generatedVoucherCode = `RG${yy}${mm}${dd}-${first3}P`;

        // Save order
        await addDoc(collection(db, 'orders_store'), {
          ...data,
          customerDetails: { firstName, lastName, email, phone, docType, document: userDocument },
          delivery: deliveryData,
          shippingOption,
          items: cartItems,
          total: total,
          createdAt: new Date().toISOString(),
          status: data.status || 'pending',
          voucherCode: generatedVoucherCode,
          paymentId: data.id
        });

        // Extract Pix if available
        if (data.point_of_interaction?.transaction_data) {
           setPixInfo({
              qr_code_base64: data.point_of_interaction.transaction_data.qr_code_base64,
              qr_code: data.point_of_interaction.transaction_data.qr_code
           });
        }

        // Decrement stock
        try {
           const storeDoc = doc(db, 'system_settings', 'store_products');
           const docSnap = await getDoc(storeDoc);
           if (docSnap.exists() && docSnap.data().products) {
              const dbProducts = docSnap.data().products;
              const updatedProducts = dbProducts.map((p: any) => {
                 const boughtQuantity = cartItems.filter(c => c.id === p.id).reduce((sum, c) => sum + c.quantity, 0);
                 if (boughtQuantity > 0 && p.stock !== undefined) {
                    return { ...p, stock: Math.max(0, Number(p.stock) - boughtQuantity) };
                 } else if (boughtQuantity > 0 && p.stock === undefined) {
                    // Se não tinha estoque definido, vamos inicializar como '999' - 'boughtQuantity'
                    return { ...p, stock: 999 - boughtQuantity };
                 }
                 return p;
              });
              await updateDoc(storeDoc, { products: updatedProducts });
           }
        } catch (e) {
           console.error("Failed to decrement stock:", e);
        }
        
        setOrderInfo({
           id: generatedVoucherCode,
           date: new Date().toLocaleDateString('pt-BR'),
           name: `${firstName} ${lastName}`,
           items: cartItems,
           shipping: deliveryData.type === 'pickup' ? 'Retirada na Loja' : shippingOption?.name,
           total: total
        });

        setShowSuccess(true);
        resolve(data);
      })
      .catch((error) => {
        console.error(error);
        setErrorMsg("Erro no servidor ao processar pagamento.");
        reject();
      })
      .finally(() => {
        setLoading(false);
      });
    });
  }, [cartItems, firstName, lastName, phone, email, docType, document, deliveryData, shippingOption, total]);

  const onError = useCallback(async (error: any) => {
    console.error(error);
  }, []);

  const onReady = useCallback(async () => {}, []);

  if (!isOpen) return null;

  const wppText = orderInfo ? (wppConfig?.msgLoja || 'Oi Rick,\nFiz uma compra na loja pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Itens: {itens}\n- Envio: {envio}\n- Prazo: {prazo}\n- Código: {codigo}')
    .replace(/{nome}/gi, orderInfo.name)
    .replace(/{whatsapp}/gi, phone)
    .replace(/{email}/gi, email)
    .replace(/{itens}/gi, orderInfo.items.map((i:any) => `${i.quantity}x ${i.name}`).join(', '))
    .replace(/{envio}/gi, orderInfo.shipping)
    .replace(/{prazo}/gi, shippingOption?.time || 'N/A')
    .replace(/{codigo}/gi, orderInfo.id) : '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/90 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#050505] border-2 border-rg-orange/50 w-full max-w-2xl max-h-[90vh] overflow-y-auto z-10 flex flex-col shadow-[0_0_40px_rgba(255,77,0,0.15)] hidden-scrollbar">
        
        <div className="sticky top-0 bg-[#050505] border-b border-white/10 p-4 flex justify-between items-center z-20">
          <h2 className="font-alfa text-xl uppercase text-rg-orange tracking-widest flex items-center gap-2">
            <ShoppingCart /> Finalizar Pedido
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/10 text-white rounded transition-colors"><X size={20}/></button>
        </div>

        <div className="p-6 md:p-8 space-y-8 text-white relative">
          
          <>
            {/* Progress Tabs */}
            <div className="flex justify-between items-center mb-8 pb-4 border-b border-white/10 relative">
                <div className="absolute top-[10px] left-0 right-0 h-[2px] bg-white/10 -z-10"></div>
                {[
                  { s: 1, label: 'Dados' }, 
                  { s: 2, label: 'Entrega' }, 
                  { s: 3, label: 'Políticas' }, 
                  { s: 4, label: 'Pagamento' }
                ].map(item => (
                    <div key={item.s} className="flex flex-col items-center gap-2 bg-[#050505] px-2">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-oswald border-2 transition-colors ${step >= item.s ? 'bg-rg-orange border-rg-orange text-black font-bold' : 'bg-black border-white/20 text-gray-500'}`}>
                        {item.s}
                      </div>
                      <span className={`text-[10px] uppercase font-oswald tracking-widest hidden sm:block ${step >= item.s ? 'text-rg-orange' : 'text-gray-500'}`}>{item.label}</span>
                    </div>
                ))}
              </div>

              {errorMsg && (
                  <div className="mb-6 bg-red-900/20 border border-red-500/50 p-4 text-red-300 font-barlow text-sm rounded">
                      {errorMsg}
                  </div>
              )}

              {step === 1 && (
                <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-500">
                  <h3 className="font-alfa text-lg text-white uppercase flex items-center gap-2 mb-4"><IdentificationCard className="text-rg-orange"/> Identificação</h3>
                  <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Primeiro Nome *</label>
                        <input type="text" value={firstName} onChange={e => setFirstName(e.target.value)} className="w-full bg-[#111] border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm transition-colors" placeholder="Seu nome" />
                      </div>
                      <div>
                        <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Sobrenome *</label>
                        <input type="text" value={lastName} onChange={e => setLastName(e.target.value)} className="w-full bg-[#111] border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm transition-colors" placeholder="Seu sobrenome" />
                      </div>
                  </div>
                  <div>
                    <label className="block font-oswald text-gray-400 uppercase tracking-wider text-sm mb-2">Email *</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-black border border-white/20 p-3 text-white focus:border-rg-orange outline-none" required/>
                  </div>
                  <div>
                    <label className="block font-oswald text-gray-400 uppercase tracking-wider text-sm mb-2">WhatsApp *</label>
                    <input type="tel" value={phone} onChange={e => handlePhoneChange(e.target.value)} className="w-full bg-black border border-white/20 p-3 text-white focus:border-rg-orange outline-none" placeholder="(11) 90000-0000" required/>
                  </div>
                  
                  <div className="mb-4 pt-2">
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-3">Tipo de Documento *</label>
                    <div className="flex gap-6 max-w-sm">
                        <label className="flex items-center gap-2 cursor-pointer font-barlow text-gray-300">
                          <input type="radio" value="CPF" checked={docType === 'CPF'} onChange={() => {setDocType('CPF'); setDocument('');}} className="accent-[#ff4d00] w-4 h-4 cursor-pointer" />
                          CPF
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer font-barlow text-gray-300">
                          <input type="radio" value="Passaporte" checked={docType === 'Passaporte'} onChange={() => {setDocType('Passaporte'); setDocument('');}} className="accent-[#ff4d00] w-4 h-4 cursor-pointer" />
                          Passaporte (Estrangeiro)
                        </label>
                    </div>
                  </div>
                  <div className="mb-4">
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Número do Documento *</label>
                    <input type="text" value={userDocument} onChange={e => handleDocChange(e.target.value)} className="w-full bg-[#111] border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm transition-colors" placeholder={docType === 'CPF' ? '000.000.000-00' : 'A000000'} />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                  <h3 className="font-alfa text-lg text-white uppercase flex items-center gap-2"><Truck className="text-rg-orange"/> Método de Recebimento</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <button onClick={() => { setDeliveryData({...deliveryData, type: 'pickup'}); setShippingOption(null); }} className={`p-4 border-2 flex flex-col items-center justify-center gap-2 transition-all relative ${deliveryData.type === 'pickup' ? 'border-rg-orange bg-rg-orange/10' : 'border-white/10 hover:border-white/30'}`}>
                        <div className="absolute top-2 right-2 bg-green-500 text-black font-oswald text-[10px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider">5% OFF</div>
                        <House size={32} className={deliveryData.type === 'pickup' ? 'text-rg-orange' : 'text-gray-500'} />
                        <span className="font-oswald uppercase tracking-widest text-sm text-center">Retirar na Loja<br/><span className="text-xs text-gray-400 font-barlow italic">Ganha 5% de desconto</span></span>
                    </button>
                    <button onClick={() => setDeliveryData({...deliveryData, type: 'delivery'})} className={`p-4 border-2 flex flex-col items-center justify-center gap-2 transition-all ${deliveryData.type === 'delivery' ? 'border-rg-orange bg-rg-orange/10' : 'border-white/10 hover:border-white/30'}`}>
                        <MapPinLine size={32} className={deliveryData.type === 'delivery' ? 'text-rg-orange' : 'text-gray-500'} />
                        <span className="font-oswald uppercase tracking-widest text-sm text-center">Receber em Casa<br/><span className="text-xs text-gray-500">Correios / Transportadora</span></span>
                    </button>
                  </div>

                  {deliveryData.type === 'delivery' && (
                      <div className="space-y-4 pt-4 border-t border-white/10">
                        <div className={`grid ${isInternational ? 'grid-cols-2' : 'grid-cols-[1fr_2fr]'} gap-4`}>
                            <div>
                               <label className="block font-oswald text-gray-400 uppercase tracking-wider text-sm mb-2">{isInternational ? 'ZIP Code' : 'CEP *'}</label>
                               <input type="text" maxLength={isInternational ? 20 : 9} placeholder={isInternational ? "ZIP Code" : "00000-000"} value={deliveryData.zipcode} onChange={e => handleZipcodeChange(e.target.value)} className="w-full bg-black border border-white/20 p-3 text-white focus:border-rg-orange outline-none"/>
                               {!isInternational && errorMsg && errorMsg.includes('CEP') && <button type="button" onClick={() => { setIsInternational(true); setDeliveryData({ ...deliveryData, zipcode: '', country: '', state: '' }); setShippingOptionsList([]); setShippingOption(null); setErrorMsg(''); }} className="text-xs text-blue-400 mt-2 underline text-left w-full hover:text-white transition-colors block">Sem CEP Brasil? (Internacional)</button>}
                               {isInternational && <button type="button" onClick={() => { setIsInternational(false); setDeliveryData({ ...deliveryData, zipcode: '', country: 'Brasil', state: '' }); setShippingOptionsList([]); setShippingOption(null); setErrorMsg(''); }} className="text-xs text-gray-400 mt-2 underline text-left w-full hover:text-white transition-colors block">Voltar para CEP Brasil</button>}
                            </div>
                            {isInternational && (
                               <div>
                                  <label className="block font-oswald text-gray-400 uppercase tracking-wider text-sm mb-2">País *</label>
                                  <input type="text" value={deliveryData.country} onChange={e => setDeliveryData({...deliveryData, country: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-rg-orange outline-none"/>
                               </div>
                            )}
                            {!isInternational && (
                               <div>
                                 <label className="block font-oswald text-gray-400 uppercase tracking-wider text-sm mb-2">Endereço *</label>
                                 <input type="text" value={deliveryData.address} onChange={e => setDeliveryData({...deliveryData, address: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-rg-orange outline-none"/>
                               </div>
                            )}
                        </div>

                        {isInternational && (
                             <div>
                               <label className="block font-oswald text-gray-400 uppercase tracking-wider text-sm mb-2">Endereço Completo *</label>
                               <input type="text" value={deliveryData.address} onChange={e => setDeliveryData({...deliveryData, address: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-rg-orange outline-none"/>
                             </div>
                        )}

                        <div className="grid grid-cols-[1fr_1fr_1fr] gap-4">
                            <div>
                              <label className="block font-oswald text-gray-400 uppercase tracking-wider text-sm mb-2">{isInternational ? 'Bairro/Borough' : 'Bairro'}</label>
                              <input type="text" value={deliveryData.district} onChange={e => setDeliveryData({...deliveryData, district: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-rg-orange outline-none text-xs"/>
                            </div>
                            <div>
                              <label className="block font-oswald text-gray-400 uppercase tracking-wider text-sm mb-2">Cidade</label>
                              <input type="text" value={deliveryData.city} onChange={e => setDeliveryData({...deliveryData, city: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-rg-orange outline-none text-xs"/>
                            </div>
                            <div>
                              <label className="block font-oswald text-gray-400 uppercase tracking-wider text-sm mb-2">Estado</label>
                              <input type="text" value={deliveryData.state} onChange={e => setDeliveryData({...deliveryData, state: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-rg-orange outline-none text-xs" maxLength={isInternational ? 20 : 2}/>
                            </div>
                        </div>
                        <div className="grid grid-cols-[1fr_2fr] gap-4">
                            <div>
                              <label className="block font-oswald text-gray-400 uppercase tracking-wider text-sm mb-2">Número {isInternational ? '' : '*'}</label>
                              <input type="text" value={deliveryData.number} onChange={e => setDeliveryData({...deliveryData, number: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-rg-orange outline-none"/>
                            </div>
                            <div>
                              <label className="block font-oswald text-gray-400 uppercase tracking-wider text-sm mb-2">Complemento</label>
                              <input type="text" value={deliveryData.comp} onChange={e => setDeliveryData({...deliveryData, comp: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-rg-orange outline-none"/>
                            </div>
                        </div>

                        {shippingLoading && (
                           <div className="pt-4 flex items-center gap-3 text-rg-orange">
                              <i className="ph ph-spinner animate-spin text-xl"></i>
                              <span className="font-oswald uppercase text-sm tracking-widest animate-pulse">Calculando opções de envio...</span>
                           </div>
                        )}
                        
                        {!shippingLoading && shippingOptionsList.length > 0 && (deliveryData.zipcode.length >= 8 || isInternational) && (
                          <div className="pt-4 space-y-2">
                            <label className="block font-oswald text-rg-orange uppercase tracking-wider text-sm mb-2">Opções de Frete</label>
                            {shippingOptionsList.map(opt => (
                              <label key={opt.id} className={`flex flex-col p-3 border cursor-pointer transition-colors ${shippingOption?.id === opt.id ? 'border-rg-orange bg-rg-orange/5' : 'border-white/10 py-3 hover:border-white/30'}`}>
                                  <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-3">
                                        <input type="radio" name="shipping" checked={shippingOption?.id === opt.id} onChange={() => setShippingOption(opt)} className="accent-rg-orange"/>
                                        <span className="font-oswald uppercase tracking-wider text-sm">{opt.name}</span>
                                      </div>
                                      <span className="font-barlow font-bold text-rg-orange">
                                        {opt.originalPrice && opt.originalPrice > opt.price && (
                                            <span className="line-through text-gray-500 mr-2 font-normal text-xs">R$ {opt.originalPrice.toFixed(2)}</span>
                                        )}
                                        R$ {opt.price.toFixed(2)}
                                      </span>
                                  </div>
                                  {shippingOption?.id === opt.id && opt.time && (
                                     <div className="mt-2 pl-7">
                                        <span className="text-xs text-gray-400 font-barlow italic">
                                           Prazo de entrega: <strong className="text-white">{opt.time} dia(s) útil(eis)</strong>
                                        </span>
                                     </div>
                                  )}
                              </label>
                            ))}
                            {shippingOptionsList.some(opt => opt.id === 'sedex10') && (
                              <p className="text-xs text-rg-orange/70 mt-2 font-barlow italic">
                                * Observação para SEDEX 10: Dependendo da região, os Correios limitam o envio. Caso ocorra, entraremos em contato.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-500">
                  <h3 className="font-alfa text-lg text-white uppercase flex items-center gap-2 mb-4"><Link className="text-rg-orange"/> Políticas e Termos</h3>
                  <div className="bg-[#111111] border border-white/10 p-5 space-y-4">
                    <p className="font-barlow text-sm text-gray-300 leading-relaxed">
                      Conforme normas de venda à distância, você possui o direito a arrependimento e trocas num prazo de até 7 dias corridos após o recebimento dos produtos, desde que não tenham sido utilizados e contenham as etiquetas originais.
                    </p>
                    <div className="flex gap-4">
                      <a href="#" className="text-xs font-oswald uppercase tracking-widest text-rg-orange hover:text-white underline">Política de Trocas</a>
                      <a href="#" className="text-xs font-oswald uppercase tracking-widest text-rg-orange hover:text-white underline">Termos e Devoluções</a>
                    </div>
                  </div>
                  
                  <label className="flex items-start gap-3 p-4 border border-white/20 cursor-pointer hover:border-rg-orange transition-colors bg-[#0a0a0a] mt-4">
                    <input type="checkbox" checked={agreedToPolicies} onChange={e => {setAgreedToPolicies(e.target.checked); setErrorMsg('');}} className="mt-1 accent-rg-orange w-5 h-5"/>
                    <span className="font-barlow text-sm text-gray-200">
                      Li, compreendi os termos e concordo com a política de entrega, trocas e devoluções do RG Bar Club.
                    </span>
                  </label>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500 min-h-[400px]">
                  <h3 className="font-alfa text-lg text-white uppercase mb-4 text-center">Resumo Final & Pagamento</h3>
                  
                  <div className="bg-[#111] border border-white/10 p-5 space-y-3 font-barlow text-sm">
                      {cartItems.map((item, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span className="text-gray-300">{item.quantity}x {item.name} ({item.size}, {item.color})</span>
                          <span className="text-white">R$ {(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                      <div className="border-t border-white/10 pt-3 flex justify-between mt-3 text-gray-400">
                        <span>Subtotal</span>
                        <span>R$ {subtotal.toFixed(2)}</span>
                      </div>
                      {deliveryData.type === 'pickup' && discount > 0 && (
                        <div className="flex justify-between text-green-400">
                          <span>Desconto Retirada (5%)</span>
                          <span>- R$ {discount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-gray-400">
                        <span>Frete ({deliveryData.type === 'pickup' ? 'Retirada na Loja' : shippingOption?.name})</span>
                        <span>R$ {(shippingOption ? shippingOption.price : 0).toFixed(2)}</span>
                      </div>
                      <div className="border-t border-white/10 pt-3 flex justify-between font-alfa text-xl text-rg-orange items-center">
                        <span>TOTAL GERAL:</span>
                        <span>R$ {total.toFixed(2)}</span>
                      </div>
                  </div>

                  <div className="pt-4">
                     {!checkoutConfig?.publicKey ? (
                        <div className="flex items-center justify-center p-12 flex-col gap-4">
                           <i className="ph ph-spinner animate-spin text-[#ff4d00] text-4xl"></i>
                           <p className="font-oswald text-[#ff4d00] uppercase tracking-widest text-sm animate-pulse">Carregando sistema de pagamento...</p>
                        </div>
                     ) : !showSuccess && (
                     <div className="payment-brick-container bg-white p-4 rounded-md">
                       <Payment
                         initialization={initialization}
                         customization={customization}
                         onSubmit={onSubmit}
                         onReady={onReady}
                         onError={onError}
                       />
                     </div>
                     )}

                     {showSuccess && orderInfo && (
                        <div className="mt-6 border border-green-500/30 bg-green-500/10 p-6 rounded text-center animate-in fade-in slide-in-from-bottom-4">
                            <h4 className="font-alfa text-xl uppercase text-green-400 mb-2">Pedido Registrado!</h4>
                            
                            {pixInfo ? (
                               <div className="my-6 bg-white p-4 rounded-md inline-block">
                                  <img src={`data:image/jpeg;base64,${pixInfo.qr_code_base64}`} alt="QR Code Pix" className="w-48 h-48 mx-auto" />
                                  <div className="mt-4 break-all bg-gray-100 p-2 rounded text-xs text-black border border-gray-300">
                                     {pixInfo.qr_code}
                                  </div>
                                  <button onClick={() => navigator.clipboard.writeText(pixInfo.qr_code)} className="mt-2 text-sm text-[var(--ora-purple-main)] font-bold">
                                     Copiar Código Pix
                                  </button>
                                  <p className="text-sm font-barlow text-gray-800 mt-2">Dica: abra o app do seu banco e escolha "Pix Copia e Cola" ou escaneie o QRCode.</p>
                               </div>
                            ) : (
                               <p className="text-sm md:text-base font-barlow text-gray-300 mb-4">Caso o pagamento requeira processamento adicional, siga as instruções na tela anterior. Depois, avise no WhatsApp para agilizar!</p>
                            )}

                            <button onClick={() => {
                                const wppBase = "5511925256659"; // Fallback phone
                                const url = `https://wa.me/${wppBase}?text=${encodeURIComponent(wppText)}`;
                                window.open(url, '_blank');
                                onClearCart();
                                onClose();
                            }} className="w-full bg-[#25D366] text-black font-bold uppercase tracking-widest py-4 px-6 hover:bg-white transition-colors flex items-center justify-center gap-2">
                                <WhatsappLogo size={24} weight="fill" />
                                Confirmar no WhatsApp
                            </button>
                        </div>
                     )}

                     {loading && (
                        <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-10 flex-col gap-4">
                           <i className="ph ph-spinner animate-spin text-[#ff4d00] text-4xl"></i>
                           <p className="font-oswald text-[#ff4d00] uppercase tracking-widest text-sm animate-pulse">Processando pagamento...</p>
                        </div>
                     )}
                  </div>
                  
                </div>
              )}
            </>
          
        </div>

        {/* Footer Actions */}
        {!showSuccess && (
          <div className="sticky bottom-0 bg-[#0A0A0A] border-t border-white/10 p-4 shrink-0 flex justify-between items-center z-10">
            {step > 1 && step < 4 ? (
               <button onClick={prevStep} className="font-oswald text-gray-400 uppercase tracking-widest hover:text-white transition-colors px-4 py-2 border border-transparent">
                 ← Voltar
               </button>
            ) : <div></div>}
            
            {step < 4 && (
               <button onClick={nextStep} className="bg-rg-orange text-black font-oswald font-bold uppercase tracking-widest py-3 px-8 hover:bg-white transition-colors">
                 Avançar →
               </button>
            )}
          </div>
        )}

      </div>

    </div>
  );
}
