import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';
import { isValidEmail, isValidWhatsApp, validateCPF } from '../utils/formValidation';
import { initMercadoPago, Payment } from '@mercadopago/sdk-react';
import { SuccessDialog } from '../components/SuccessDialog';
import { useWhatsApp } from '../hooks/useWhatsApp';

export function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [mpPublicKey, setMpPublicKey] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'idle'|'approved'|'pending'|'rejected'>('idle');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successData, setSuccessData] = useState<any>(null);
  const { config: wppConfig } = useWhatsApp();

  // Form states
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [docType, setDocType] = useState('CPF');
  const [document, setDocument] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Receber detalhes do ingresso enviado pela Agenda/EventDetails
  const itemData = location.state || {
    title: 'Ingresso RG Bar Club',
    price: 100,
    quantity: 1
  };

  const amount = itemData.price * itemData.quantity;

  useEffect(() => {
     fetch('/api/mercadopago/config/public')
        .then(res => res.json())
        .then(data => {
           if (data.publicKey) {
              setMpPublicKey(data.publicKey);
              initMercadoPago(data.publicKey, { locale: 'pt-BR' });
           }
        })
        .catch(err => console.error('Erro publicKey', err));
  }, []);

  const handlePhoneChange = (val: string) => {
    const clean = val.replace(/\D/g, '');
    setPhone(clean);
  };

  const handleDocChange = (val: string) => {
    if (docType === 'CPF') {
      const clean = val.replace(/\D/g, '');
      setDocument(clean.substring(0, 11)); // Apenas CPF de 11 dígitos permitido
    } else {
      setDocument(val);
    }
  };

  const handleProceedPayment = async () => {
    setErrorMsg('');
    
    // Validação de Nome e Sobrenome
    const nameRegex = /^[A-Za-zÀ-ÖØ-öø-ÿ\s]+$/;
    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      setErrorMsg('Por favor, preencha nome e sobrenome corretamente.');
      return;
    }
    if (!nameRegex.test(firstName) || !nameRegex.test(lastName)) {
      setErrorMsg('Os nomes não devem conter números ou caracteres especiais.');
      return;
    }

    // Validação de E-mail
    if (!isValidEmail(email)) {
      setErrorMsg('Por favor, digite um endereço de e-mail válido.');
      return;
    }

    // Validação de Celular
    const cleanPhone = phone.replace(/\D/g, '');
    if (!isValidWhatsApp(cleanPhone)) {
      setErrorMsg('Por favor, adicione um celular/WhatsApp válido.');
      return;
    }

    if (docType === 'CPF') {
       const cleanCpf = document.replace(/\D/g, '');
       if (!validateCPF(cleanCpf)) {
         setErrorMsg('CPF inválido. Verifique os dígitos informados para conseguir prosseguir de forma segura.');
         return;
       }
    } else {
       if (!document.trim()) {
         setErrorMsg('Por favor, informe seu passaporte.');
         return;
       }
    }

    setStep(2);
  };

  const onSubmitPayment = async (param: any, additionalData: any) => {
    console.log("[MP DEBUG] onSubmit chamado");
    console.log("[MP DEBUG] formData recebido:", param?.formData);
    console.log("[MP DEBUG] additionalData:", additionalData);
    const { selectedPaymentMethod, formData } = param || {};
    return new Promise((resolve, reject) => {
      console.log("[MP ONSUBMIT] Payload base formData:", formData);
      const payload = {
        formData,
        payerConfig: {
          type: 'evento',
          customerDetails: {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.trim(),
            phone: phone.replace(/\D/g, ''),
            docType,
            document: docType === 'CPF' ? document.replace(/\D/g, '') : document.trim()
          },
          items: [
            {
              id: 'ingr_1',
              title: itemData.title,
              name: itemData.title,
              price: Number(itemData.price),
              quantity: Number(itemData.quantity)
            }
          ],
          totalAmount: Number(amount)
        }
      };

      console.log("[MP ONSUBMIT] payload enviado ao backend:", payload);
      console.log("[MP ONSUBMIT] endpoint chamado:", "/api/mercadopago/create-payment");

      fetch("/api/mercadopago/create-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
        .then(async (response) => {
          const status = response.status;
          console.log("[MP ONSUBMIT] HTTP status:", status);
          const data = await response.json().catch(() => ({}));
          console.log("[MP ONSUBMIT] Resposta do backend:", data);

          if (response.ok && data.id) {
             setPaymentStatus(data.status);
             resolve(true);
             setTimeout(() => {
                let routeChosen = "";
                if (data.status === 'approved') {
                  routeChosen = "/aprovado";
                } else if (data.status === 'rejected') {
                  routeChosen = "/falhou";
                } else {
                  routeChosen = "/pendente";
                }
                
                console.log("[FRONTEND RECEIVED]", data);
                console.log("[NAVIGATION DECISION]", {
                  status: data.status,
                  debugStatus: data.debugStatus,
                  routeChosen: routeChosen
                });

                if (data.status === 'approved') {
                  const itemsName = itemData.title;
                  let whatsappMsg = wppConfig?.msgIngresso || 'Oi Rick,\nFiz uma compra de ingresso antecipado pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Evento: {evento}\n- Data: {data}\n- Voucher: {codigo}';
                  whatsappMsg = whatsappMsg.replace(/{nome}/gi, `${firstName} ${lastName}`)
                    .replace(/{whatsapp}/gi, phone)
                    .replace(/{email}/gi, email)
                    .replace(/{evento}/gi, itemsName)
                    .replace(/{data}/gi, new Date().toLocaleDateString())
                    .replace(/{codigo}/gi, String(data.id));

                  setSuccessData({
                    title: 'Pagamento Aprovado!',
                    message: `Seu pagamento foi confirmado! Agradecemos a preferência e já registramos sua compra no sistema.\n\nItens: ${itemsName}\nValor: R$ ${amount.toFixed(2).replace('.', ',')}`,
                    code: String(data.id),
                    whatsappMessage: whatsappMsg,
                    eventName: itemsName,
                    eventDate: new Date().toLocaleDateString(),
                    customerName: `${firstName} ${lastName}`,
                    customerEmail: email,
                    customerPhone: phone,
                    paymentId: String(data.id),
                    totalPaid: amount.toFixed(2).replace('.', ','),
                    instructions: "Apresente este código (ou e-mail recebido) na recepção do clube, junto de um documento oficial com foto. Chegue cedo e respeite as regras da casa!"
                  });
                  setShowSuccessModal(true);
                } else if (data.status === 'rejected') {
                  navigate(`/falhou?payment_id=${data.id}&status=${data.status}&external_reference=${data.external_reference || ''}`);
                } else {
                  if (data.point_of_interaction?.transaction_data) {
                    sessionStorage.setItem('mp_qr_code', data.point_of_interaction.transaction_data.qr_code || '');
                    sessionStorage.setItem('mp_qr_code_base64', data.point_of_interaction.transaction_data.qr_code_base64 || '');
                  }
                  navigate(`/pendente?payment_id=${data.id}&status=${data.status}&external_reference=${data.external_reference || ''}`, {
                    state: {
                      qr_code: data.point_of_interaction?.transaction_data?.qr_code,
                      qr_code_base64: data.point_of_interaction?.transaction_data?.qr_code_base64,
                    }
                  });
                }
             }, 1500);
          } else {
             const errorDetails = data.message || data.details || (typeof data.error === 'string' ? data.error : null) || 'Erro desconhecido ao processar pagamento.';
             console.error("[MP FRONT ERROR]", data);
             setErrorMsg(String(errorDetails));
             reject();
          }
        })
        .catch((error) => {
           console.error("[MP FRONT ERROR] Erro no catch:", error);
           setErrorMsg(error?.message || "Houve uma falha na comunicação. Tente novamente.");
           reject(error);
        });
    });
  };

  return (
    <div className="w-full min-h-screen bg-[#020202] text-white pt-28 pb-16 flex items-center justify-center relative overflow-hidden font-barlow">
      <Helmet>
        <title>Checkout Seguro — RG Bar Club</title>
        <meta name="description" content="Finalize seu ingresso de forma rápida e segura através do Mercado Pago Checkout Pro." />
      </Helmet>

      {/* Background Atmosférico */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-[#1a0f00] via-[#020202] to-[#000000] z-0" />
      <div className="absolute top-1/4 left-10 w-80 h-80 bg-[#ff4d00]/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-10 w-80 h-80 bg-[#ff4d00]/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-xl w-full mx-auto px-4 z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-black/90 border border-white/10 rounded-2xl p-6 md:p-8 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative overflow-hidden"
        >
          {loading && (
            <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center z-50 gap-4">
              <div className="w-14 h-14 border-4 border-[#ff4d00]/20 border-t-[#ff4d00] rounded-full animate-spin"></div>
              <p className="font-oswald font-bold text-white uppercase tracking-widest text-xs animate-pulse">Abduzindo dados de pagamento...</p>
              <p className="text-gray-400 text-xs font-mono">Conectando ao gateway do Mercado Pago Pro de forma segura</p>
            </div>
          )}

          {/* Cabeçalho */}
          <div className="text-center mb-8">
            <span className="inline-block bg-[#ff4d00]/10 text-[#ff4d00] font-oswald text-3xs font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-full border border-[#ff4d00]/15 mb-4">
              ⚡ COMPRA DE INGRESSO
            </span>
            <h2 className="font-oswald font-black uppercase text-xl md:text-2xl leading-tight tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-300 to-gray-500">
              Concluir Inscrição
            </h2>
            <p className="font-barlow text-xs text-gray-500 mt-1">Preencha seus dados abaixo para decolar para o Mercado Pago.</p>
          </div>

          {errorMsg && (
            <div className="mb-6 bg-red-950/40 border border-red-500/35 p-4 text-red-300 text-xs font-barlow rounded-xl flex items-start gap-2.5">
              <span className="text-sm">⚠️</span>
              <div className="flex-1">
                <p className="font-bold">Ocorreu um erro:</p>
                <p className="mt-0.5 text-gray-300">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Resumo Rápido */}
          <div className="bg-white/5 border border-white/5 rounded-xl p-4.5 mb-6 flex justify-between items-center text-xs">
            <div>
              <span className="text-gray-500 block uppercase font-oswald text-2xs mb-0.5">Item Solicitado</span>
              <span className="font-bold text-gray-200">{itemData.quantity}x {itemData.title}</span>
            </div>
            <div className="text-right">
              <span className="text-gray-500 block uppercase font-oswald text-2xs mb-0.5">Total Devido</span>
              <span className="font-mono font-bold text-sm text-[#ff4d00]">R$ {amount.toFixed(2).replace('.', ',')}</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">Nome *</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={e => setFirstName(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3.5 text-gray-200 focus:border-[#ff4d00] outline-none text-xs transition-all duration-300"
                  placeholder="Ex: Cristiano"
                  required
                />
              </div>
              <div>
                <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">Sobrenome *</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={e => setLastName(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3.5 text-gray-200 focus:border-[#ff4d00] outline-none text-xs transition-all duration-300"
                  placeholder="Ex: Silva"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">E-mail de Contato *</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3.5 text-gray-200 focus:border-[#ff4d00] outline-none text-xs transition-all duration-300"
                placeholder="Ex: cristiano@exemplo.com"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">WhatsApp *</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={e => handlePhoneChange(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3.5 text-gray-200 focus:border-[#ff4d00] outline-none text-xs transition-all duration-300 font-mono"
                  placeholder="(11) 90000-0000"
                  required
                />
              </div>
              
              <div>
                 <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-2 font-oswald">Tipo de Documento *</label>
                 <div className="flex items-center gap-6 mb-3">
                   <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" checked={docType === 'CPF'} onChange={() => {setDocType('CPF'); setDocument('');}} className="w-4 h-4 accent-[#ff4d00]" />
                      <span className="text-sm">CPF</span>
                   </label>
                   <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" checked={docType === 'Passaporte'} onChange={() => {setDocType('Passaporte'); setDocument('');}} className="w-4 h-4 accent-[#ff4d00]" />
                      <span className="text-sm">Passaporte</span>
                   </label>
                 </div>

                 <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">Número do Documento *</label>
                 <input
                  type="text"
                  value={document}
                  onChange={e => handleDocChange(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3.5 text-gray-200 focus:border-[#ff4d00] outline-none text-xs transition-all duration-300 font-mono"
                  placeholder={docType === 'CPF' ? "000.000.000-00" : "Passaporte"}
                  required
                />
              </div>
            </div>

            {step === 1 && (
            <>
            <p className="text-gray-500 text-3xs italic leading-snug pt-2">
              * O preenchimento do CPF/Passaporte é exigido diretamente pela regulamentação do Mercado Pago para liquidação segura e prevenção de fraudes.
            </p>

            <div className="pt-6 border-t border-white/5 mt-4">
              <button
                onClick={handleProceedPayment}
                className="w-full bg-[#ff4d00] text-black hover:bg-black hover:text-[#ff4d00] border border-transparent hover:border-[#ff4d00] font-oswald font-bold text-xs uppercase tracking-widest py-4.5 rounded-full transition-all duration-300 transform hover:-translate-y-1 cursor-pointer flex justify-center items-center gap-1.5 shadow-[0_4px_25px_rgba(255,77,0,0.3)]"
              >
                Avançar para Pagamento
              </button>
              
              <Link
                to="/agenda"
                className="block text-center text-gray-500 hover:text-white font-bold uppercase tracking-wider text-xs mt-4 transition-colors font-oswald"
              >
                Voltar à Agenda
              </Link>
            </div>
            </>
            )}

            {step === 2 && (
              <div className="pt-6 border-t border-white/5 mt-4">
                {paymentStatus === 'approved' ? (
                    <div className="text-center py-10 text-[#39b54a] font-oswald text-xl uppercase tracking-widest">
                       <i className="ph-fill ph-check-circle text-5xl mb-4"></i>
                       <p>Pagamento Aprovado!</p>
                       <p className="text-xs font-barlow text-white mt-2">Você será redirecionado em instantes...</p>
                    </div>
                ) : paymentStatus === 'pending' ? (
                    <div className="text-center py-10 text-[#ff4d00] font-oswald text-xl uppercase tracking-widest">
                       <i className="ph-fill ph-clock text-5xl mb-4"></i>
                       <p>Aguardando Pagamento!</p>
                       <p className="text-xs font-barlow text-white mt-2">Você será redirecionado para as instruções...</p>
                    </div>
                ) : (
                    <div className="bg-white rounded p-1 text-black" id="mp-brick-container-checkout">
                       {mpPublicKey ? (
                         <Payment
                             initialization={{ 
                               amount, 
                               payer: { 
                                 email, 
                                 firstName, 
                                 lastName,
                                 identification: {
                                   type: docType === 'CPF' ? 'CPF' : 'Outro',
                                   number: docType === 'CPF' ? document.replace(/\D/g, '') : document.trim()
                                 }
                               } 
                             }}
                             customization={{ paymentMethods: { creditCard: "all", debitCard: "all", ticket: "all", bankTransfer: "all" } }}
                             onSubmit={onSubmitPayment}
                             onReady={async () => {
                               console.log("[MP BRICKS] Payment Brick montado", { amount });
                             }}
                             onError={(error: any) => {
                               console.error("[MP BRICKS] Erro interno no Brick (onError):", error);
                             }}
                         />
                       ) : (
                         <div className="py-8 text-center text-sm font-oswald text-gray-500 uppercase tracking-widest">
                           Carregando sistema de pagamento...
                         </div>
                       )}
                    </div>
                )}
                
                {paymentStatus === 'idle' && (
                  <button onClick={() => setStep(1)} className="text-[#ff4d00] text-xs font-oswald font-bold uppercase tracking-wider hover:text-white flex items-center gap-1 cursor-pointer mt-4">
                    ← VOLTAR PARA EDIÇÃO DE DADOS
                  </button>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {showSuccessModal && successData && (
        <SuccessDialog
          isOpen={showSuccessModal}
          onClose={() => {
            setShowSuccessModal(false);
            navigate('/');
          }}
          title={successData.title}
          message={successData.message}
          code={successData.code}
          whatsappMessage={successData.whatsappMessage}
          eventName={successData.eventName}
          eventDate={successData.eventDate}
          customerName={successData.customerName}
          customerEmail={successData.customerEmail}
          customerPhone={successData.customerPhone}
          paymentId={successData.paymentId}
          totalPaid={successData.totalPaid}
          instructions={successData.instructions}
        />
      )}
    </div>
  );
}
