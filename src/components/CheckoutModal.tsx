import React, { useState, useEffect } from 'react';
import { initMercadoPago, Payment } from '@mercadopago/sdk-react';
import { doc, getDoc, setDoc, addDoc, collection } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { X } from 'lucide-react';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { SuccessDialog } from './SuccessDialog';
import { isValidName, isValidEmail, isValidWhatsApp, formatWhatsApp, formatCPF, formatName } from '../utils/formValidation';

let mpInitialized = false;

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemData: {
    title: string;
    price: number;
    quantity: number;
    basePrice?: number;
    taxValue?: number;
  };
}

export const CheckoutModal = React.memo(function CheckoutModal({ isOpen, onClose, itemData }: CheckoutModalProps) {
  const { config: wppConfig } = useWhatsApp();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Info, 2: Terms, 3: Payment
  const [showSuccess, setShowSuccess] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [orderInfo, setOrderInfo] = useState<any>(null);
  const [pixInfo, setPixInfo] = useState<any>(null);
  const [checkoutConfig, setCheckoutConfig] = useState<{publicKey: string, adminFeePercentage: string} | null>(null);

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
              console.error("Config API error:", err);
              try {
                const snap = await getDoc(doc(db, 'settings', 'event_details'));
                if (snap.exists() && snap.data().mpPublicKey) {
                   const pubKey = snap.data().mpPublicKey;
                   const data = { publicKey: pubKey, adminFeePercentage: snap.data().adminFeePercentage || '3' };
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
        setShowSuccess(false);
        setPixInfo(null);
     }
  }, [isOpen]);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [docType, setDocType] = useState('CPF');
  const [document, setDocument] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const amount = itemData.price * itemData.quantity;

  const validateStep1 = () => {
    setErrorMsg('');
    
    if (!firstName || !lastName || !email || !phone || !document) {
      setErrorMsg('Todos os campos são obrigatórios.');
      return false;
    }
    
    if (!isValidName(firstName) || !isValidName(lastName)) {
      setErrorMsg('Nome e sobrenome requerem apenas letras, mínimo de 3 caracteres cada, e não devem conter numeracao ou nomes repetidos.');
      return false;
    }

    if (!isValidEmail(email)) {
      setErrorMsg('E-mail inválido ou incompleto.');
      return false;
    }
    
    // Format before saving/validating
    let rawPhone = phone.replace(/[^\d+]/g, '');
    if (!rawPhone.startsWith('+') && rawPhone.length === 10) {
       rawPhone = rawPhone.substring(0, 2) + '9' + rawPhone.substring(2);
       setPhone(rawPhone);
    }

    if (!isValidWhatsApp(rawPhone)) {
      setErrorMsg('O número de celular está inválido. Mínimo 10 números (ex: DDD + Número). Pode iniciar com + para código do país.');
      return false;
    }

    if (docType === 'CPF') {
      const rawCpf = document.replace(/\D/g, '');
      if (rawCpf.length !== 11) {
        setErrorMsg('CPF inválido ou incompleto.');
        return false;
      }
    } else {
      if (document.length < 5) {
         setErrorMsg('Passaporte inválido.');
         return false;
      }
    }

    // Apply auto formatting as required by DB standardization
    setFirstName(formatName(firstName));
    setLastName(formatName(lastName));
    setEmail(email.toLowerCase());
    
    return true;
  };

  const handleNextStep = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handlePhoneChange = (val: string) => {
    setPhone(formatWhatsApp(val));
  };

  const handleDocChange = (val: string) => {
    if (docType === 'CPF') {
      setDocument(formatCPF(val));
    } else {
      setDocument(val.toUpperCase()); 
    }
  };

  const initialization = React.useMemo(() => ({
    amount: Number(amount.toFixed(2)),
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
      bankTransfer: 'all' as 'all', 
      maxInstallments: 1,
    },
    visual: {
      hidePaymentButton: false,
    }
  }), []);

  const onSubmit = React.useCallback(async (param: any) => {
    setLoading(true);
    return new Promise((resolve, reject) => {
      fetch('/api/process_payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
           ...param,
           additional_info: {
             items: [ { title: itemData.title, quantity: itemData.quantity, unit_price: itemData.price } ],
             payer: { first_name: firstName, last_name: lastName, phone: { number: phone }, address: {} }
           }
        }),
      })
      .then((response) => response.json())
      .then(async (data) => {
        if(data.error) {
             setErrorMsg("Erro no pagamento: " + data.error);
             reject();
             return;
        }

        const cleanDoc = document ? document.replace(/\D/g, '') : '';
        const first3 = cleanDoc.length >= 3 ? cleanDoc.substring(0, 3) : Math.floor(100 + Math.random() * 900).toString();
        const dtH = new Date();
        const yy = dtH.getFullYear().toString().substring(2);
        const mm = String(dtH.getMonth() + 1).padStart(2, '0');
        const dd = String(dtH.getDate()).padStart(2, '0');
        const generatedVoucherCode = `RG${yy}${mm}${dd}-${first3}I`;

        const paymentStatus = data.status === 'approved' ? 'aprovado' : 'pendente';

        await addDoc(collection(db, 'orders'), {
          ...data,
          customerDetails: { firstName, lastName, email, phone, docType, document },
          items: itemData,
          createdAt: new Date().toISOString(),
          status: data.status || 'pending',
          voucherCode: generatedVoucherCode,
          paymentId: data.id
        });

        // Write to compras so the PDV can scan/validate entry via site
        await addDoc(collection(db, 'compras'), {
          codigoIngresso: generatedVoucherCode,
          statusPagamento: paymentStatus,
          paymentId: data.id,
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
        
        setOrderInfo({
           id: generatedVoucherCode,
           title: itemData.title,
           price: itemData.price,
           quantity: itemData.quantity,
           date: new Date().toLocaleDateString('pt-BR'),
           name: `${firstName} ${lastName}`
        });

        if (data.point_of_interaction?.transaction_data) {
           setPixInfo({
              qr_code_base64: data.point_of_interaction.transaction_data.qr_code_base64,
              qr_code: data.point_of_interaction.transaction_data.qr_code
           });
        }

        if (data.status === 'approved' || data.point_of_interaction?.transaction_data) {
          setShowSuccess(true);
        }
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
  }, [itemData, firstName, lastName, phone, email, docType, document]);

  const onError = React.useCallback(async (error: any) => {
    console.error(error);
  }, []);

  const onReady = React.useCallback(async () => {}, []);

  if (!isOpen) return null;

  const wppText = orderInfo ? (wppConfig?.msgIngresso || 'Oi Rick,\nFiz uma compra de ingresso antecipado pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Evento: {evento}\n- Data: {data}\n- Voucher: {codigo}')
    .replace(/{nome}/gi, orderInfo.name)
    .replace(/{evento}/gi, orderInfo.title)
    .replace(/{codigo}/gi, orderInfo.id)
    .replace(/{whatsapp}/gi, phone)
    .replace(/{email}/gi, email)
    .replace(/{data}/gi, orderInfo.date) : '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose}></div>
      
      <div className="relative w-full max-w-xl bg-[#0a0a0a] border border-[#ff4d00]/30 shadow-2xl rounded-md max-h-[90vh] overflow-y-auto hidden-scrollbar">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors z-10 bg-black/50 p-2 rounded-full cursor-pointer">
          <X size={20} />
        </button>

        <div className="p-6 md:p-8">
            {showSuccess ? (
               <div className="text-center py-10 flex flex-col items-center">
                  <i className="ph ph-check-circle text-[#25D366] text-6xl mb-4"></i>
                  <h3 className="font-alfa text-xl text-white uppercase mb-2">Pagamento Recebido!</h3>
                  <p className="font-barlow text-gray-400 mb-6 uppercase tracking-wider">O popup de confirmação foi disparado.</p>
               </div>
            ) : (
              <div>
                <div className="flex items-center justify-between font-oswald text-sm text-gray-400 uppercase tracking-widest mb-8 border-b border-white/10 pb-4">
                   <div className={`flex items-center gap-2 ${step >= 1 ? 'text-[#ff4d00]' : ''}`}>
                      <span className="w-6 h-6 border rounded-full flex items-center justify-center border-current font-bold">1</span>
                      <span className="font-bold hidden sm:inline">Dados</span>
                   </div>
                   <div className="h-[1px] flex-1 bg-white/10 mx-2"></div>
                   <div className={`flex items-center gap-2 ${step >= 2 ? 'text-[#ff4d00]' : ''}`}>
                      <span className="w-6 h-6 border rounded-full flex items-center justify-center border-current font-bold">2</span>
                      <span className="font-bold hidden sm:inline">Confirmação</span>
                   </div>
                   <div className="h-[1px] flex-1 bg-white/10 mx-2"></div>
                   <div className={`flex items-center gap-2 ${step === 3 ? 'text-[#ff4d00]' : ''}`}>
                      <span className="w-6 h-6 border rounded-full flex items-center justify-center border-current font-bold">3</span>
                      <span className="font-bold hidden sm:inline">Pagamento</span>
                   </div>
                </div>

                {errorMsg && (
                    <div className="mb-6 bg-red-900/20 border border-red-500/50 p-4 text-red-300 font-barlow text-sm rounded">
                        {errorMsg}
                    </div>
                )}

                {step === 1 && (
                   <div className="space-y-5 animate-fadeIn text-left">
                     <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Primeiro Nome *</label>
                          <input type="text" value={firstName} onChange={e => setFirstName(e.target.value)} autoComplete="given-name" className="w-full bg-[#111] border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm transition-colors" placeholder="Seu nome" />
                        </div>
                        <div>
                          <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Sobrenome *</label>
                          <input type="text" value={lastName} onChange={e => setLastName(e.target.value)} autoComplete="family-name" className="w-full bg-[#111] border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm transition-colors" placeholder="Seu sobrenome" />
                        </div>
                     </div>

                     <div>
                        <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">E-mail *</label>
                        <input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" className="w-full bg-[#111] border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm transition-colors" placeholder="seu@email.com" />
                     </div>

                     <div>
                        <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">WhatsApp (com DDD) *</label>
                        <input type="tel" value={phone} onChange={e => handlePhoneChange(e.target.value)} autoComplete="tel" className="w-full bg-[#111] border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm transition-colors" placeholder="(11) 90000-0000" />
                     </div>

                     <div className="mb-4">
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
                        <input type="text" value={document} onChange={e => handleDocChange(e.target.value)} className="w-full bg-[#111] border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm transition-colors" placeholder={docType === 'CPF' ? '000.000.000-00' : 'A000000'} />
                     </div>

                     <div className="pt-6">
                        <div className="flex justify-between items-center mb-6 font-oswald text-gray-300">
                           <span>TOTAL:</span>
                           <span className="text-2xl text-[#ff4d00] font-bold">R$ {amount.toFixed(2).replace('.', ',')}</span>
                        </div>

                        <button onClick={handleNextStep} className="w-full bg-[#ff4d00] text-black font-oswald font-bold uppercase tracking-widest py-4 hover:bg-white transition-colors flex justify-center items-center gap-2 cursor-pointer">
                           CONTINUAR <i className="ph ph-arrow-right font-bold"></i>
                        </button>
                     </div>
                   </div>
                )}

                {step === 2 && (
                   <div className="space-y-5 animate-fadeIn text-left">
                      <div className="mb-4">
                         <button onClick={() => setStep(1)} className="text-[#ff4d00] text-xs font-oswald uppercase tracking-widest hover:text-white flex items-center gap-1 cursor-pointer"><i className="ph ph-arrow-left"></i> Voltar</button>
                      </div>
                      
                      <div className="bg-[#111] border border-[#ff4d00]/30 p-5 rounded-sm">
                         <h3 className="font-oswald text-xl text-[#ff4d00] uppercase tracking-widest mb-4 flex items-center gap-2"><i className="ph ph-scroll"></i> Regras e Termos</h3>
                         <ul className="text-gray-300 font-barlow text-sm space-y-3 flex flex-col items-start text-left">
                            <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#ff4d00] mt-1.5"></div><p>Sua entrada no valor de <strong>R$ {itemData.basePrice ? itemData.basePrice.toFixed(2).replace('.', ',') : ''}</strong> será acrescida da <strong>taxa administrativa de R$ {itemData.taxValue ? itemData.taxValue.toFixed(2).replace('.', ',') : ''}</strong>, totalizando <strong>R$ {itemData.price.toFixed(2).replace('.', ',')}</strong>.</p></li>
                            <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#ff4d00] mt-1.5"></div><p>Este ingresso é <strong>pessoal e intransferível</strong>. Somente o titular da compra poderá utilizá-lo.</p></li>
                            <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#ff4d00] mt-1.5"></div><p>Na entrada, é necessário apresentar o voucher, <strong>impresso ou em formato digital</strong>.</p></li>
                            <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#ff4d00] mt-1.5"></div><p>Também é <strong>obrigatória</strong> a apresentação de um documento de identificação original com foto.</p></li>
                            <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#ff4d00] mt-1.5"></div><p>Este ingresso <strong>não é passível de estorno</strong>.</p></li>
                            <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#ff4d00] mt-1.5"></div><p>Todas as informações adicionais e regras de conduta sobre o evento estão disponíveis em nosso site.</p></li>
                            <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#ff4d00] mt-1.5"></div><p>Em caso de dúvidas, fale com a nossa equipe pelo chat do site ou WhatsApp.</p></li>
                         </ul>
                      </div>

                      <label className="flex items-start gap-3 cursor-pointer mt-4 p-4 border border-white/10 hover:border-[#ff4d00]/50 transition-colors bg-white/5 rounded-sm">
                          <input type="checkbox" checked={agreedToTerms} onChange={e => {setAgreedToTerms(e.target.checked); setErrorMsg('');}} className="accent-[#ff4d00] w-5 h-5 shrink-0 mt-0.5" />
                          <span className="font-barlow text-gray-300 text-sm">Li e concordo com todos os termos e regras de utilização deste ingresso.</span>
                      </label>

                      <div className="pt-4">
                        <button onClick={() => { if(agreedToTerms) setStep(3); else setErrorMsg('Você precisa concordar com os termos para prosseguir.'); }} className="w-full bg-[#ff4d00] text-black font-oswald font-bold uppercase tracking-widest py-4 hover:bg-white transition-colors flex justify-center items-center gap-2 cursor-pointer">
                           IR PARA PAGAMENTO <i className="ph ph-arrow-right font-bold"></i>
                        </button>
                      </div>
                   </div>
                )}

                {step === 3 && (
                   <div className="animate-fadeIn min-h-[400px]">
                     <div className="mb-4 text-left">
                        <button onClick={() => setStep(2)} className="text-[#ff4d00] text-xs font-oswald uppercase tracking-widest hover:text-white flex items-center gap-1 cursor-pointer"><i className="ph ph-arrow-left"></i> Voltar</button>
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

       {showSuccess && orderInfo && (
         <SuccessDialog
           isOpen={showSuccess}
           onClose={onClose}
           title={pixInfo ? "Aguardando Pagamento" : "Ingresso Comprado!"}
           message={pixInfo ? `Aguardando a confirmação do pagamento via PIX para o evento "${orderInfo.title}". Efetue o pagamento através do QR Code abaixo.` : `Agradecemos seu pagamento para participar do evento "${orderInfo.title}". Seu ingresso foi gerado com sucesso. Confirme os dados da transação copiando o código e enviando em nosso WhatsApp.`}
           code={orderInfo.id}
           whatsappMessage={wppText}
           pixInfo={pixInfo}
         />
       )}
    </div>
  );
});
