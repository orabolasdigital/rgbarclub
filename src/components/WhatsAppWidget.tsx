import React, { useState, useEffect } from 'react';
import { WhatsappLogo, X, PaperPlaneRight } from '@phosphor-icons/react';
import { motion, AnimatePresence } from 'motion/react';
import { IMAGES } from '../data/assets';
import { useWhatsApp } from '../hooks/useWhatsApp';

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycby3c2-S6G68Mv7kO07MIf4yA_eEItGz33V2cEOfn3F33tBv3wT1L-Y51gC5aTjQ22F6qA/exec";

function isValidName(name: string) {
  const trimmed = name.trim();
  if (trimmed.length < 3) return false;
  
  // Apenas letras e espaços
  const regex = /^[A-Za-zÀ-ÖØ-öø-ÿ\s]+$/;
  if (!regex.test(trimmed)) return false;
  
  return true;
}

function isValidPhone(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 11) return false;
  return true;
}

export function WhatsAppWidget() {
  const { config: wppConfig } = useWhatsApp();
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    subject: '',
    visitorType: ''
  });

  const [errors, setErrors] = useState({
    name: '',
    phone: '',
    subject: '',
    visitorType: ''
  });

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    const handleCartToggle = (e: any) => setIsCartOpen(e.detail);
    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('cartToggled', handleCartToggle);
    return () => {
       window.removeEventListener('resize', handleResize);
       window.removeEventListener('cartToggled', handleCartToggle);
    };
  }, []);

  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    let v = e.target.value;
    v = v.replace(/\D/g, "");
    if (v.length > 11) v = v.substring(0, 11);
    
    let formatted = v;
    if (v.length > 2) formatted = `(${v.slice(0, 2)}) ` + v.slice(2);
    if (v.length > 7) formatted = `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}`;
    
    setFormData(prev => ({ ...prev, phone: formatted }));
    setErrors(prev => ({ ...prev, phone: '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const newErrors = {
      name: '',
      phone: '',
      subject: '',
      visitorType: ''
    };

    let hasError = false;

    if (!formData.name.trim() || !isValidName(formData.name)) {
      newErrors.name = 'Por favor, informe seu nome completo.';
      hasError = true;
    }

    if (!formData.phone.trim() || !isValidPhone(formData.phone)) {
      newErrors.phone = 'Informe um WhatsApp com DDD válido (Ex: 11 99999-9999).';
      hasError = true;
    }

    if (!formData.subject) {
      newErrors.subject = 'Selecione o assunto do seu contato.';
      hasError = true;
    }

    if (!formData.visitorType) {
      newErrors.visitorType = 'Selecione o tipo de visitante.';
      hasError = true;
    }

    if (hasError) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);

    try {
      // 1. Sincronizar com a planilha Google Script (preservando integração legada)
      const params = new URLSearchParams();
      params.append("Data de Cadastro", new Date().toLocaleDateString('pt-BR'));
      params.append("Nome", formData.name.trim());
      params.append("Whatsapp", formData.phone.replace(/\D/g, ''));
      params.append("Origem", "Formulário WhatsApp Site");
      params.append("Acao", "LeadWhatsApp"); 
      params.append("Assunto", formData.subject);
      params.append("Status", formData.visitorType);

      await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString()
      }).catch(err => console.error("Erro salvando lead planilha", err));

      // 2. Sincronizar com o CRM interno (preservando integração legada)
      const { addOrUpdateCRMContact } = await import('../utils/crm');
      await addOrUpdateCRMContact(
         {
             nome: formData.name.trim(),
             whatsapp: formData.phone.replace(/\D/g, ''),
             assuntoWhatsApp: formData.subject,
             tags: [formData.visitorType]
         },
         'WhatsApp',
         `Contato recebido via Formulário WhatsApp (Assunto: ${formData.subject} | Tipo: ${formData.visitorType})`
      ).catch(err => console.error("Erro salvando lead no CRM", err));

      // 3. Sincronizar com Google Planilhas via backend
      await fetch('/api/sheets/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'WhatsApp',
          data: {
            nome: formData.name.trim(),
            whatsapp: formData.phone.replace(/\D/g, ''),
            email: '',
            assunto: formData.subject,
            classificacao: formData.visitorType === 'Cliente' ? 'sou cliente' : 'sou novo',
            origem: 'WhatsApp'
          }
        })
      }).catch(err => console.error("Erro salvando lead no Google Sheets", err));

    } catch (err) {
      console.error("Erro no processamento do lead", err);
    } finally {
      setLoading(false);
      setIsOpen(false);

      // 3. Formatar a mensagem de WhatsApp perfeitamente
      const textMessage = `*Novo Contato via Site*\n\n*Nome:* ${formData.name.trim()}\n*WhatsApp:* ${formData.phone}\n*Assunto:* ${formData.subject}\n*Tipo:* ${formData.visitorType}`;
      
      const cleanCentralNum = ((wppConfig as any)?.centralNumber || '5511925256659').replace(/\D/g, '');
      window.open(`https://wa.me/${cleanCentralNum}?text=${encodeURIComponent(textMessage)}`, '_blank');
      
      // Limpar formulário
      setFormData({
        name: '',
        phone: '',
        subject: '',
        visitorType: ''
      });
    }
  };

  // Obter assuntos cadastrados no painel administrativo (ou usar o fallback original)
  const availableSubjects = (wppConfig as any)?.subjects || [
    'Locação do clube',
    'Gravação de conteúdo',
    'Sobre os eventos',
    'Fazer parceria',
    'Dúvidas gerais'
  ];

  // Mobile fixed bar
  if (isMobile && !isOpen) {
    return (
      <div id="wpp-mobile-bar" className={`fixed bottom-0 left-0 right-0 z-[100] bg-[#0a0a0a] pb-4 pt-1 flex justify-center transition-transform duration-300 ${isCartOpen ? 'translate-y-full' : 'translate-y-0'}`}>
         <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#ff4d00] to-transparent"></div>
         <div className="w-full px-4 mt-2">
           <button 
             id="wpp-btn-open-mobile"
             onClick={() => setIsOpen(true)}
             className="w-full bg-black border-2 border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black font-barlow font-bold text-sm uppercase tracking-[0.1em] py-3.5 flex items-center justify-center gap-2 rounded-md shadow-[0_0_15px_rgba(255,77,0,0.2)] transition-all"
           >
             <WhatsappLogo size={22} weight="fill" />
             Falar no WhatsApp
           </button>
         </div>
      </div>
    );
  }

  return (
    <div id="wpp-widget-container" className={`transition-transform duration-300 ${isCartOpen && !isMobile ? '-translate-x-[400px]' : ''}`}>
      <AnimatePresence>
        {!isOpen && !isMobile && (
          <motion.button
            id="wpp-btn-open-desktop"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 z-30 w-16 h-16 bg-[#25D366] text-white rounded-full flex items-center justify-center shadow-[0_4px_15px_rgba(37,211,102,0.4)] hover:scale-110 transition-transform cursor-pointer"
          >
            <WhatsappLogo size={32} weight="fill" />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="wpp-modal-form"
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ type: "spring", bounce: 0.3 }}
            className={`fixed z-[110] bg-[#0d0d0d] border border-white/10 flex flex-col shadow-2xl overflow-hidden
              ${isMobile ? 'top-[95px] left-[3%] right-[3%] bottom-[3%] rounded-xl' : 'bottom-24 right-6 w-[380px] h-[550px] rounded-xl'}`}
          >
            {/* Cabeçalho */}
            <div className="bg-[#141414] border-b border-white/10 py-4 px-5 flex items-center justify-between shrink-0">
               <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full border-2 border-[#ff4d00] overflow-hidden bg-black shrink-0 relative">
                     <img src={IMAGES.team.rick} alt="Rick Guerra" className="w-full h-full object-cover object-top" />
                  </div>
                  <div>
                    <h3 className="font-oswald text-sm text-[#ff4d00] uppercase tracking-wider font-bold">Rick Guerra</h3>
                    <p className="text-[10px] flex items-center text-gray-400 font-barlow tracking-wide">
                      <span className="w-2 h-2 bg-[#00e676] rounded-full mr-1 animate-pulse"></span>
                      online • responde rápido
                    </p>
                  </div>
               </div>
               <button id="wpp-btn-close" onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-[#ff4d00] shrink-0 p-1 transition-colors cursor-pointer">
                 <X size={24} />
               </button>
            </div>

            {/* Corpo do Formulário */}
            <form onSubmit={handleSubmit} className="flex-1 p-5 overflow-y-auto flex flex-col gap-4 font-barlow custom-scrollbar">
              <div className="text-center mb-1">
                <h4 className="font-oswald text-xs uppercase text-gray-400 tracking-widest">Formulário de Contato</h4>
                <p className="text-xs text-gray-500 mt-1">Preencha os campos abaixo para iniciar seu atendimento no WhatsApp.</p>
              </div>

              {/* Campo Nome */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-oswald text-gray-300 uppercase tracking-wider">Nome Completo</label>
                <input
                  type="text"
                  placeholder="Seu nome completo"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, name: e.target.value }));
                    setErrors(prev => ({ ...prev, name: '' }));
                  }}
                  className={`w-full bg-black/50 border ${errors.name ? 'border-red-500' : 'border-white/10 focus:border-[#ff4d00]'} text-white px-3.5 py-2.5 text-sm outline-none transition-colors rounded`}
                />
                {errors.name && <span className="text-[11px] text-red-500">{errors.name}</span>}
              </div>

              {/* Campo WhatsApp */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-oswald text-gray-300 uppercase tracking-wider">WhatsApp</label>
                <input
                  type="tel"
                  placeholder="(11) 99999-9999"
                  value={formData.phone}
                  onChange={handlePhoneInput}
                  className={`w-full bg-black/50 border ${errors.phone ? 'border-red-500' : 'border-white/10 focus:border-[#ff4d00]'} text-white px-3.5 py-2.5 text-sm outline-none transition-colors rounded`}
                />
                {errors.phone && <span className="text-[11px] text-red-500">{errors.phone}</span>}
              </div>

              {/* Campo Assunto */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-oswald text-gray-300 uppercase tracking-wider">Assunto</label>
                <select
                  value={formData.subject}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, subject: e.target.value }));
                    setErrors(prev => ({ ...prev, subject: '' }));
                  }}
                  className={`w-full bg-black/50 border ${errors.subject ? 'border-red-500' : 'border-white/10 focus:border-[#ff4d00]'} text-white px-3.5 py-2.5 text-sm outline-none transition-colors rounded appearance-none cursor-pointer`}
                >
                  <option value="" className="bg-[#0d0d0d] text-gray-500">Selecione o assunto...</option>
                  {availableSubjects.map((subj: string, idx: number) => (
                    <option key={idx} value={subj} className="bg-[#0d0d0d] text-white">{subj}</option>
                  ))}
                </select>
                {errors.subject && <span className="text-[11px] text-red-500">{errors.subject}</span>}
              </div>

              {/* Campo Tipo de Visitante */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-oswald text-gray-300 uppercase tracking-wider">Tipo de Visitante</label>
                <select
                  value={formData.visitorType}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, visitorType: e.target.value }));
                    setErrors(prev => ({ ...prev, visitorType: '' }));
                  }}
                  className={`w-full bg-black/50 border ${errors.visitorType ? 'border-red-500' : 'border-white/10 focus:border-[#ff4d00]'} text-white px-3.5 py-2.5 text-sm outline-none transition-colors rounded appearance-none cursor-pointer`}
                >
                  <option value="" className="bg-[#0d0d0d] text-gray-500">Selecione seu perfil...</option>
                  <option value="Cliente" className="bg-[#0d0d0d] text-white">Cliente</option>
                  <option value="Produtor de Eventos" className="bg-[#0d0d0d] text-white">Produtor de Eventos</option>
                  <option value="Artista/DJ" className="bg-[#0d0d0d] text-white">Artista/DJ</option>
                  <option value="Outros" className="bg-[#0d0d0d] text-white">Outros</option>
                </select>
                {errors.visitorType && <span className="text-[11px] text-red-500">{errors.visitorType}</span>}
              </div>

              {/* Botão de Envio */}
              <button
                type="submit"
                id="wpp-btn-submit"
                disabled={loading}
                className="w-full mt-2 bg-[#25D366] hover:bg-[#20bd5c] text-black font-oswald font-bold uppercase tracking-wider py-3.5 rounded flex justify-center items-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <>
                    <PaperPlaneRight size={18} weight="fill" />
                    Iniciar Atendimento
                  </>
                )}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
