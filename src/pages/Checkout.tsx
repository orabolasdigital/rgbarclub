/**
 * FLUXO DE PAGAMENTO ESTÁVEL — NÃO ALTERAR SEM AUTORIZAÇÃO
 */
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { SEO } from '../components/seo/SEO';
import { motion } from 'motion/react';
import { isValidEmail, isValidWhatsApp, validateCPF, validateName, validateSobrenome, isBlockedEmail, validateEmail, validatePhone, formatPhone, formatName } from '../utils/formValidation';
import { initMercadoPago, Payment } from '@mercadopago/sdk-react';
import { SuccessDialog } from '../components/SuccessDialog';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { ENABLED_PAYMENT_METHODS } from '../config/payment';
import { addOrUpdateCRMContact } from '../utils/crm';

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
  const [emailError, setEmailError] = useState('');
  const [termsAccepted, setTermsAccepted] = useState({
    age: false,
    personal: false,
    noShow: false,
    privacy: false
  });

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
    setPhone(formatPhone(val));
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
    const nameVal = validateName(firstName, 'Nome');
    if (!nameVal.isValid) {
      setErrorMsg(nameVal.message);
      return;
    }
    const surnameVal = validateSobrenome(lastName, firstName);
    if (!surnameVal.isValid) {
      setErrorMsg(surnameVal.message);
      return;
    }

    // Validação de E-mail
    const vEmail = validateEmail(email);
    if (!vEmail.isValid) {
      setEmailError(vEmail.message);
      setErrorMsg(vEmail.message);
      return;
    }

    // Validação de Celular
    const vPhone = validatePhone(phone);
    if (!vPhone.isValid) {
      setErrorMsg(vPhone.message);
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');

    // Bloqueio de e-mail e WhatsApp corporativos/pessoais da equipe
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail === 'andergomes.sp@gmail.com' || cleanPhone.includes('11983353793') || cleanPhone.includes('983353793')) {
      setErrorMsg('O e-mail e WhatsApp digitados não podem ser usados para compras de clientes. Por favor, insira o seu e-mail e WhatsApp reais.');
      return;
    }

    if (docType === 'CPF') {
       const cleanCpf = document.replace(/\D/g, '');
       if (!validateCPF(cleanCpf)) {
         setErrorMsg('CPF inválido ou não autorizado. Verifique os dígitos informados para conseguir prosseguir de forma segura.');
         return;
       }
    } else {
       if (!document.trim()) {
         setErrorMsg('Por favor, informe seu passaporte.');
         return;
       }
    }

    try {
      setLoading(true);
      const res = await fetch('/api/tickets/validate-buyer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          email: cleanEmail,
          phone: cleanPhone,
          document: docType === 'CPF' ? document.replace(/\D/g, '') : document.trim(),
          eventDate: itemData.eventDate || null,
          eventTitle: itemData.title || null
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.valid === false) {
        setErrorMsg(data.message || data.error || 'Estes dados já foram utilizados para comprar ingresso deste evento nesta data. Forneça dados novos.');
        setLoading(false);
        return;
      }
    } catch (e: any) {
      console.warn('[VALIDATE BUYER ERROR]', e);
    } finally {
      setLoading(false);
    }

    // Registra/atualiza o contato no CRM imediatamente após preenchimento dos dados
    addOrUpdateCRMContact(
      {
        nome: firstName.trim(),
        sobrenome: lastName.trim(),
        email: cleanEmail,
        whatsapp: cleanPhone,
        documento: docType === 'CPF' ? document.replace(/\D/g, '') : document.trim(),
        tags: ['SITE', 'INGRESSOS', 'ATIVO', 'MEMBRO'],
        status: 'Ativo'
      },
      'Ingressos',
      `Interesse/Cadastro iniciado no checkout para evento: ${itemData.title}`
    ).catch(err => console.error('[CHECKOUT CRM SYNC ERROR]', err));

    setStep(2);
  };

  const onSubmitPayment = async (param: any, additionalData: any) => {
    console.log("[MP DEBUG] onSubmit chamado");
    console.log("[MP DEBUG] formData recebido:", param?.formData);
    console.log("[MP DEBUG] additionalData:", additionalData);
    const { selectedPaymentMethod, formData } = param || {};
    return new Promise<void>((resolve, reject) => {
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
          totalAmount: Number(amount),
          eventDate: itemData.eventDate || null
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
             resolve();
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
                  
                  const formatEventDate = (dateStr?: string) => {
                    if (!dateStr) return new Date().toLocaleDateString('pt-BR');
                    if (dateStr.includes('-')) {
                      const parts = dateStr.split('T')[0].split('-');
                      if (parts.length === 3) {
                        return `${parts[2]}/${parts[1]}/${parts[0]}`;
                      }
                    }
                    return dateStr;
                  };

                  const eventDateFormatted = formatEventDate(itemData.eventDate);

                  if (!whatsappMsg.includes('Orientações') && !whatsappMsg.includes('portaria')) {
                    whatsappMsg += '\n\n*Orientações para o cliente:*\n- Apresente esta mensagem na entrada para validação na portaria.\n- O ingresso é pessoal, intransferível e possui validade de 7 dias a partir da data do evento.';
                  }

                  whatsappMsg = whatsappMsg.replace(/{nome}/gi, `${firstName} ${lastName}`)
                    .replace(/{whatsapp}/gi, phone)
                    .replace(/{email}/gi, email)
                    .replace(/{evento}/gi, itemsName)
                    .replace(/{data}/gi, eventDateFormatted)
                    .replace(/{codigo}/gi, String(data.id));

                  setSuccessData({
                    title: 'Pagamento Aprovado!',
                    message: `Seu pagamento foi confirmado! Agradecemos a preferência e já registramos sua compra no sistema.\n\nItens: ${itemsName}\nValor: R$ ${amount.toFixed(2).replace('.', ',')}`,
                    code: String(data.id),
                    whatsappMessage: whatsappMsg,
                    eventName: itemsName,
                    eventDate: eventDateFormatted,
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
      <SEO title="Checkout Seguro — RG Bar Club" description="Finalize seu ingresso de forma rápida e segura através do Mercado Pago Checkout Pro." noindex />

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
            {step === 1 && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Input
                      label="Nome *"
                      type="text"
                      value={firstName}
                      onChange={e => setFirstName(formatName(e.target.value))}
                      placeholder="Ex: Cristiano"
                      autoComplete="given-name"
                      required
                    />
                  </div>
                  <div>
                    <Input
                      label="Sobrenome *"
                      type="text"
                      value={lastName}
                      onChange={e => setLastName(formatName(e.target.value))}
                      placeholder="Ex: Silva"
                      autoComplete="family-name"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Input
                    label="E-mail de Contato *"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={email}
                    onChange={e => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError('');
                    }}
                    onBlur={() => {
                      if (email.trim()) {
                        const vEmail = validateEmail(email);
                        if (!vEmail.isValid) setEmailError(vEmail.message);
                      }
                    }}
                    error={emailError}
                    placeholder="Ex: cristiano@gmail.com"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Input
                      label="WhatsApp *"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={e => handlePhoneChange(e.target.value)}
                      placeholder="(11) 98029-5452"
                      required
                    />
                  </div>
                  
                  <div>
                     <label className="block text-gray-300 font-medium text-xs uppercase tracking-wider mb-2 font-oswald">Tipo de Documento *</label>
                     <div className="flex items-center gap-6 mb-3">
                       <label className="flex items-center gap-2 cursor-pointer py-1">
                          <input type="radio" checked={docType === 'CPF'} onChange={() => {setDocType('CPF'); setDocument('');}} className="w-5 h-5 accent-[#ff4d00]" />
                          <span className="text-sm text-gray-200">CPF</span>
                       </label>
                       <label className="flex items-center gap-2 cursor-pointer py-1">
                          <input type="radio" checked={docType === 'Passaporte'} onChange={() => {setDocType('Passaporte'); setDocument('');}} className="w-5 h-5 accent-[#ff4d00]" />
                          <span className="text-sm text-gray-200">Passaporte</span>
                       </label>
                     </div>

                     <Input
                      label="Número do Documento *"
                      type="text"
                      inputMode={docType === 'CPF' ? "numeric" : "text"}
                      value={document}
                      onChange={e => handleDocChange(e.target.value)}
                      placeholder={docType === 'CPF' ? "000.000.000-00" : "Passaporte"}
                      required
                    />
                  </div>
                </div>

                <p className="text-gray-400 text-xs italic leading-relaxed pt-2">
                  * O preenchimento do CPF/Passaporte é exigido diretamente pela regulamentação do Mercado Pago para liquidação segura e emissão do voucher nominal.
                </p>

                <div className="pt-6 border-t border-white/10 mt-4">
                  <Button
                    onClick={handleProceedPayment}
                    variant="primary"
                    fullWidth={true}
                    size="lg"
                    className="min-h-[54px] shadow-[0_4px_25px_rgba(255,77,0,0.3)] text-sm md:text-base font-bold"
                  >
                    Avançar para Pagamento
                  </Button>
                  
                  <Link
                    to="/agenda"
                    className="block text-center text-gray-400 hover:text-white font-bold uppercase tracking-wider text-xs mt-4 py-2 transition-colors font-oswald min-h-[44px] flex items-center justify-center"
                  >
                    Voltar à Agenda
                  </Link>
                </div>
              </>
            )}

            {step === 2 && (
              <div className="pt-6 border-t border-white/10 mt-4 flex flex-col gap-6 text-left">
                <h3 className="font-oswald text-xl uppercase tracking-widest text-[#ff4d00] font-black border-b border-white/10 pb-2">
                  TERMOS E CONDIÇÕES DE COMPRA
                </h3>
                <p className="font-barlow text-gray-300 text-sm leading-relaxed mb-2">
                  Por favor, leia atentamente e marque todas as opções abaixo para prosseguir com a compra do seu ingresso antecipado de forma segura:
                </p>
                
                <div className="flex flex-col gap-3 font-barlow text-sm text-gray-300">
                  <label className="flex gap-3.5 items-start cursor-pointer hover:bg-white/5 p-3 rounded-xl border border-white/5 transition-colors">
                    <input
                      type="checkbox"
                      checked={termsAccepted.age}
                      onChange={(e) => setTermsAccepted(prev => ({ ...prev, age: e.target.checked }))}
                      className="mt-1 cursor-pointer accent-[#ff4d00] w-5 h-5 shrink-0"
                    />
                    <span className="leading-snug">Confirmo que sou maior de 18 anos de idade e portador de documento de identificação oficial com foto.</span>
                  </label>
                  <label className="flex gap-3.5 items-start cursor-pointer hover:bg-white/5 p-3 rounded-xl border border-white/5 transition-colors">
                    <input
                      type="checkbox"
                      checked={termsAccepted.personal}
                      onChange={(e) => setTermsAccepted(prev => ({ ...prev, personal: e.target.checked }))}
                      className="mt-1 cursor-pointer accent-[#ff4d00] w-5 h-5 shrink-0"
                    />
                    <span className="leading-snug">Declaro estar ciente de que este ingresso antecipado é nominal, pessoal e intransferível.</span>
                  </label>
                  <label className="flex gap-3.5 items-start cursor-pointer hover:bg-white/5 p-3 rounded-xl border border-white/5 transition-colors">
                    <input
                      type="checkbox"
                      checked={termsAccepted.noShow}
                      onChange={(e) => setTermsAccepted(prev => ({ ...prev, noShow: e.target.checked }))}
                      className="mt-1 cursor-pointer accent-[#ff4d00] w-5 h-5 shrink-0"
                    />
                    <span className="leading-snug">Estou ciente de que caso eu não compareça no dia do evento, a comanda/armário ficará reservada por 7 dias. Após esse prazo, o voucher será cancelado automaticamente sem direito a reembolso.</span>
                  </label>
                  <label className="flex gap-3.5 items-start cursor-pointer hover:bg-white/5 p-3 rounded-xl border border-white/5 transition-colors">
                    <input
                      type="checkbox"
                      checked={termsAccepted.privacy}
                      onChange={(e) => setTermsAccepted(prev => ({ ...prev, privacy: e.target.checked }))}
                      className="mt-1 cursor-pointer accent-[#ff4d00] w-5 h-5 shrink-0"
                    />
                    <span className="leading-snug">Li e aceito as Regras da Casa, os Termos de Uso e a Política de Privacidade do RG Bar Club.</span>
                  </label>
                </div>
                <div className="flex gap-4 mt-6">
                  <button
                    onClick={() => setStep(1)}
                    className="flex-1 min-h-[48px] py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-oswald text-xs uppercase tracking-widest transition-colors font-bold rounded-xl active:scale-[0.98]"
                  >
                    Voltar
                  </button>
                  <button
                    onClick={() => setStep(3)}
                    disabled={!(termsAccepted.age && termsAccepted.personal && termsAccepted.noShow && termsAccepted.privacy)}
                    className="flex-1 min-h-[48px] py-3 bg-[#ff4d00] hover:bg-[#ff4d00]/90 disabled:opacity-30 disabled:cursor-not-allowed text-black font-oswald text-xs uppercase tracking-widest transition-all font-black rounded-xl shadow-[0_0_15px_rgba(255,77,0,0.3)] active:scale-[0.98]"
                  >
                    Avançar
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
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
                              customization={{
                                paymentMethods: ENABLED_PAYMENT_METHODS
                              }}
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
                  <button onClick={() => setStep(2)} className="text-[#ff4d00] text-xs font-oswald font-bold uppercase tracking-wider hover:text-white flex items-center gap-1 cursor-pointer mt-4">
                    ← VOLTAR PARA TERMOS E CONDIÇÕES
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
