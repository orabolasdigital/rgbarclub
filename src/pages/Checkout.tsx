import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { initMercadoPago, Payment } from '@mercadopago/sdk-react';
import { doc, getDoc, setDoc, addDoc, collection } from 'firebase/firestore';
import { db } from '../lib/firebase';

// Initialize MP with Public Key - will be done dynamically if possible, or we keep a fallback here since init can only be called once safely
let mpInitialized = false;

export function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Info, 2: Payment
  const [showSuccess, setShowSuccess] = useState(false);
  const [checkoutConfig, setCheckoutConfig] = useState<{publicKey: string, adminFeePercentage: string} | null>(null);

  useEffect(() => {
     fetch('/api/public/checkout-config')
       .then(r => r.json())
       .then(data => {
          setCheckoutConfig(data);
          if (data.publicKey && !mpInitialized) {
             initMercadoPago(data.publicKey, { locale: 'pt-BR' });
             mpInitialized = true;
          }
       })
       .catch(err => console.error(err));
  }, []);

  // Form states
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [docType, setDocType] = useState('CPF');
  const [document, setDocument] = useState('');
  
  const [errorMsg, setErrorMsg] = useState('');

  // Cart/Item details
  // Normally passed via state (e.g. navigate('/checkout', { state: { title, price, quantity }}))
  const itemData = location.state || {
    title: 'Ingresso RG Bar Club',
    price: 100, // Defaut price for test
    quantity: 1
  };

  // Se o itemData.price já contém a taxa (calculada na tela anterior), não multiplicamos de novo. 
  // Mas se for necessário separar:
  const amount = itemData.price * itemData.quantity;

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
      setErrorMsg('Adicione um WhatsApp válido. Somente celulares são aceitos.');
      return false;
    }
    
    const finalPhoneToSave = rawPhone;
    setPhone(finalPhoneToSave); // Update state to reflect added 9 if any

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

  const handleNextStep = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  // Mask formatting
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
      setDocument(v);
    } else {
      setDocument(val.toUpperCase()); // Passport formatting
    }
  };

  const initialization = React.useMemo(() => ({
    amount,
    preferenceId: undefined, // Let Brick create it, or use existing one. Here we rely on Brick's default payment creation.
    payer: {
      firstName,
      lastName,
      email,
    },
  }), [amount, firstName, lastName, email]);

  const customization = React.useMemo(() => ({
    paymentMethods: {
      creditCard: 'all' as 'all',
      debitCard: 'all' as 'all',
      bankTransfer: 'all' as 'all', // For Pix
      maxInstallments: 1,
    },
    visual: {
      hidePaymentButton: false,
    }
  }), []);

  const onSubmit = async (param: any) => {
    setLoading(true);
    return new Promise((resolve, reject) => {
      fetch('/api/process_payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
           ...param,
           // Additional details we might want to store or handle
           additional_info: {
             items: [
               { title: itemData.title, quantity: itemData.quantity, unit_price: itemData.price }
             ],
             payer: {
               first_name: firstName,
               last_name: lastName,
               email: email,
               phone: { number: phone },
               address: {} 
             }
           }
        }),
      })
      .then((response) => response.json())
      .then(async (data) => {
        const cleanDoc = document ? document.replace(/\D/g, '') : '';
        const first3 = cleanDoc.length >= 3 ? cleanDoc.substring(0, 3) : Math.floor(100 + Math.random() * 900).toString();
        const dtH = new Date();
        const yy = dtH.getFullYear().toString().substring(2);
        const mm = String(dtH.getMonth() + 1).padStart(2, '0');
        const dd = String(dtH.getDate()).padStart(2, '0');
        const generatedVoucherCode = `RG${yy}${mm}${dd}-${first3}E`;

        // Save to Database
        await addDoc(collection(db, 'orders'), {
          ...data,
          customerDetails: { firstName, lastName, email, phone, docType, document },
          items: itemData,
          createdAt: new Date().toISOString(),
          status: data.status || 'pending',
          voucherCode: generatedVoucherCode
        });

        // Write to compras so the PDV can scan/validate entry via site
        await addDoc(collection(db, 'compras'), {
          codigoIngresso: generatedVoucherCode,
          statusPagamento: 'aprovado',
          usado: false,
          clienteNome: `${firstName} ${lastName}`.toUpperCase(),
          email: email,
          whatsapp: phone,
          dataCompra: new Date().toISOString(),
          ingresso: {
             valor: itemData.price,
             tipo: 'site',
             eventoNome: itemData.title,
             codigoSite: generatedVoucherCode
          },
          eventoId: itemData.title,
          createdAt: new Date().toISOString()
        });

        // Set state for display
        (window as any).generatedVoucherCodeValue = generatedVoucherCode;

        setShowSuccess(true);
        resolve(data);
      })
      .catch((error) => {
        console.error(error);
        reject();
      })
      .finally(() => {
        setLoading(false);
      });
    });
  };

  const onError = async (error: any) => {
    console.error(error);
  };

  const onReady = async () => {
    /* Callback when Brick is verified and ready */
  };

  return (
    <div className="w-full min-h-screen bg-black text-white pt-24 pb-12 flex items-center justify-center">
      <div className="max-w-xl w-full mx-auto px-4">
        {showSuccess ? (
           <div className="bg-[#111] p-8 border border-[#ff4d00]/30 text-center flex flex-col items-center">
              <i className="ph ph-check-circle text-[80px] text-green-500 mb-4 animate-bounce"></i>
              <h2 className="font-alfa text-3xl uppercase text-[#ff4d00] tracking-widest mb-4">Pagamento Realizado!</h2>
              <p className="text-gray-300 font-barlow text-lg mb-4">Sua compra foi processada com sucesso.</p>
               <div className="w-full bg-black/60 border border-white/5 p-4 mb-6 rounded text-center max-w-sm">
                 <span className="block font-oswald text-[11px] text-gray-500 uppercase tracking-widest mb-1">CÓDIGO DO SEU INGRESSO</span>
                 <span className="font-mono text-xl text-[#ff4d00] tracking-widest font-bold">{(window as any).generatedVoucherCodeValue || "RG-ENTRADA"}</span>
               </div>
               <p className="text-gray-400 font-barlow text-xs mb-6 max-w-sm">Use o código acima ou apresente seu documento na entrada do clube para ativar sua entrada via site.</p>
              <button onClick={() => navigate('/')} className="bg-[#ff4d00] text-black font-oswald uppercase tracking-widest px-8 py-3 w-full hover:bg-white transition-colors font-bold text-lg">VOLTAR PARA INÍCIO</button>
           </div>
        ) : (
          <div className="bg-[#0a0a0a] p-6 border border-white/10 relative">
            
            <div className="flex items-center justify-between font-oswald text-sm text-gray-400 uppercase tracking-widest mb-8 border-b border-white/10 pb-4">
               <div className={`flex items-center gap-2 ${step === 1 ? 'text-[#ff4d00]' : ''}`}>
                  <span className="w-6 h-6 border rounded-full flex items-center justify-center border-current">1</span>
                  <span>Meus Dados</span>
               </div>
               <div className="h-[1px] flex-1 bg-white/10 mx-4"></div>
               <div className={`flex items-center gap-2 ${step === 2 ? 'text-[#ff4d00]' : ''}`}>
                  <span className="w-6 h-6 border rounded-full flex items-center justify-center border-current">2</span>
                  <span>Pagamento</span>
               </div>
            </div>

            {errorMsg && (
                <div className="mb-6 bg-red-900/20 border border-red-500/50 p-4 text-red-300 font-barlow text-sm rounded">
                    {errorMsg}
                </div>
            )}

            {step === 1 && (
               <div className="space-y-5 animate-fadeIn">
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
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">E-mail *</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-[#111] border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm transition-colors" placeholder="seu@email.com" />
                 </div>

                 <div>
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">WhatsApp (com DDD) *</label>
                    <input type="text" value={phone} onChange={e => handlePhoneChange(e.target.value)} className="w-full bg-[#111] border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm transition-colors" placeholder="(11) 90000-0000" />
                 </div>

                 <div className="grid grid-cols-3 gap-4">
                    <div>
                       <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Documento *</label>
                       <select value={docType} onChange={e => {setDocType(e.target.value); setDocument('');}} className="w-full bg-[#111] border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm transition-colors cursor-pointer appearance-none">
                          <option value="CPF">CPF</option>
                          <option value="Passaporte">Passaporte (Estrangeiro)</option>
                       </select>
                    </div>
                    <div className="col-span-2">
                       <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Número *</label>
                       <input type="text" value={document} onChange={e => handleDocChange(e.target.value)} className="w-full bg-[#111] border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm transition-colors" placeholder={docType === 'CPF' ? '000.000.000-00' : 'A000000'} />
                    </div>
                 </div>

                 <div className="pt-6">
                    <div className="flex justify-between items-center mb-6 font-oswald text-gray-300">
                      <span>Total a Pagar:</span>
                      <span className="text-xl text-[#ff4d00]">R$ {amount.toFixed(2).replace('.', ',')}</span>
                    </div>

                    <button onClick={handleNextStep} className="w-full bg-[#ff4d00] text-black font-alfa uppercase tracking-widest py-4 hover:bg-white transition-colors flex justify-center items-center gap-2">
                       IR PARA PAGAMENTO <i className="ph ph-arrow-right font-bold"></i>
                    </button>
                 </div>
               </div>
            )}

            {step === 2 && (
               <div className="animate-fadeIn min-h-[400px]">
                 <div className="mb-4">
                    <button onClick={() => setStep(1)} className="text-[#ff4d00] text-xs font-oswald uppercase tracking-widest hover:text-white flex items-center gap-1"><i className="ph ph-arrow-left"></i> Voltar</button>
                 </div>
                 
                 {!checkoutConfig?.publicKey ? (
                    <div className="flex items-center justify-center p-12 flex-col gap-4">
                       <i className="ph ph-spinner animate-spin text-[#ff4d00] text-4xl"></i>
                       <p className="font-oswald text-[#ff4d00] uppercase tracking-widest text-sm animate-pulse">Carregando sistema de pagamento...</p>
                    </div>
                 ) : (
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

                 {loading && (
                    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-10 flex-col gap-4">
                       <i className="ph ph-spinner animate-spin text-[#ff4d00] text-4xl"></i>
                       <p className="font-oswald text-[#ff4d00] uppercase tracking-widest text-sm animate-pulse">Processando pagamento...</p>
                    </div>
                 )}
               </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
