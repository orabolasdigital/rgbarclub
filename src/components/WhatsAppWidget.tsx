import React, { useState, useEffect, useRef } from 'react';
import { WhatsappLogo, X, PaperPlaneRight } from '@phosphor-icons/react';
import { motion, AnimatePresence } from 'motion/react';
import { IMAGES } from '../data/assets';
import { db } from '../lib/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { useWhatsApp } from '../hooks/useWhatsApp';

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycby3c2-S6G68Mv7kO07MIf4yA_eEItGz33V2cEOfn3F33tBv3wT1L-Y51gC5aTjQ22F6qA/exec";

type ChatStep = 'INIT' | 'NAME' | 'PHONE' | 'SUBJECT' | 'CLIENT_STATUS' | 'FINISHING' | 'FINAL_BUTTON';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  time: string;
}

function isValidName(name: string) {
  const trimmed = name.trim();
  if (trimmed.length < 5) return false;
  
  // Apenas letras e espaços
  const regex = /^[A-Za-zÀ-ÖØ-öø-ÿ\s]+$/;
  if (!regex.test(trimmed)) return false;
  
  // Rejeita 3 letras idênticas seguidas (ex: aaa, bbb)
  if (/([a-zA-ZÀ-ÖØ-öø-ÿ])\1{2,}/i.test(trimmed)) return false;
  
  // Rejeita sequências muito óbvias no teclado
  const gibberish = ['asdf', 'qwer', 'zxcv', 'hjkl', 'teste', 'abcde'];
  const lowerName = trimmed.toLowerCase();
  for (const g of gibberish) {
    if (lowerName.includes(g)) return false;
  }

  // Rejeita se tiver apenas vogais ou apenas consoantes
  const noVowels = /^[^aeiouáàãâéêíóôõú]+$/i.test(trimmed.replace(/\s/g, ''));
  const noConsonants = /^[aeiouáàãâéêíóôõú]+$/i.test(trimmed.replace(/\s/g, ''));
  if (noVowels || noConsonants) return false;

  return true;
}

function isValidPhone(phone: string) {
  const cleaned = phone.replace(/[^\d+]/g, '');
  const digits = cleaned.replace(/\D/g, '');
  
  if (digits.length < 10) return false;
  
  // Rejeita números que são todos iguais (ex: 11111111111, 0000000000)
  if (/^(\d)\1+$/.test(digits)) return false;

  // Rejeita sequências de teclado ou numéricas muito óbvias
  if (digits.includes('1234567') || digits.includes('9876543') || digits.includes('0123456') || digits.includes('0987654')) {
    return false;
  }

  return true;
}

export function WhatsAppWidget() {
  const { config: wppConfig } = useWhatsApp();
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [loading, setLoading] = useState(false);
  const [typing, setTyping] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  
  const [step, setStep] = useState<ChatStep>('INIT');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    subject: '',
    clientStatus: ''
  });

  const chatEndRef = useRef<HTMLDivElement>(null);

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

  const scrollToBottom = () => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen, step, typing]);

  const addBotMessage = (text: string) => {
    setMessages(prev => [...prev, {
      id: Date.now().toString() + Math.random(),
      sender: 'bot',
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }]);
  };

  const addUserMessage = (text: string) => {
    setMessages(prev => [...prev, {
      id: Date.now().toString() + Math.random(),
      sender: 'user',
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }]);
  };

  const simulateTypingAndSend = (messagesToSend: string[], nextStep: ChatStep, delay = 800) => {
    setTyping(true);
    let cumulativeDelay = 0;
    
    messagesToSend.forEach((msg, index) => {
      cumulativeDelay += delay;
      setTimeout(() => {
        addBotMessage(msg);
        if (index === messagesToSend.length - 1) {
          setTyping(false);
          setStep(nextStep);
        }
      }, cumulativeDelay);
    });
  };

  useEffect(() => {
    if (isOpen && step === 'INIT' && messages.length === 0) {
       setFormData({ name: '', phone: '', subject: '', clientStatus: '' });
       setInputValue('');
       simulateTypingAndSend([
         'Oi, tudo bem?',
         'Como posso te chamar?'
       ], 'NAME', 1000);
    }
  }, [isOpen, step, messages.length]);

  const openWhatsAppMobile = () => {
     setIsOpen(true);
  };

  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    let v = e.target.value.replace(/[^\d+]/g, '');
    if (v.startsWith('+')) {
      setInputValue(v);
      return;
    }
    v = v.replace(/\D/g, "");
    if (v.length > 11) v = v.substring(0, 11);
    let formatted = v;
    if (v.length > 2) formatted = `(${v.slice(0,2)}) ` + v.slice(2);
    if (v.length > 7) formatted = `(${v.slice(0,2)}) ${v.slice(2,7)}-${v.slice(7)}`;
    setInputValue(formatted);
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    const val = inputValue.trim();
    addUserMessage(val);
    setInputValue('');

    if (step === 'NAME') {
      if (!isValidName(val)) {
        setStep('INIT');
        simulateTypingAndSend(['Desculpe, não consegui entender. Poderia digitar o seu nome novamente, por favor?'], 'NAME');
        return;
      }
      setFormData(prev => ({ ...prev, name: val }));
      setStep('INIT');
      simulateTypingAndSend([`Perfeito, ${val}.`, `Me fala o seu número de WhatsApp com DDD?`], 'PHONE');
    } else if (step === 'PHONE') {
      let rawPhone = val.replace(/[^\d+]/g, '');
      if (!rawPhone.startsWith('+') && rawPhone.length === 10) {
        rawPhone = rawPhone.substring(0, 2) + '9' + rawPhone.substring(2);
      }
      
      if (!isValidPhone(rawPhone)) {
        setStep('INIT');
        simulateTypingAndSend(['Esse número parece inválido. Lembre-se de colocar o DDD (ex: 11 99999-9999).'], 'PHONE');
        return;
      }
      setFormData(prev => ({ ...prev, phone: rawPhone }));
      setStep('INIT');
      simulateTypingAndSend(['Sobre o que você quer falar?'], 'SUBJECT');
    }
  };

  const handleSelectSubject = (subject: string) => {
    addUserMessage(subject);
    setFormData(prev => ({ ...prev, subject }));
    setStep('INIT');
    simulateTypingAndSend([`${formData.name}, é o seu primeiro contato ou já é nosso cliente?`], 'CLIENT_STATUS');
  };

  const handleSelectStatus = async (status: string) => {
    addUserMessage(status);
    const finalData = { ...formData, clientStatus: status };
    setFormData(finalData);
    setStep('FINISHING');
    
    setTyping(true);
    setTimeout(async () => {
      setTyping(false);
      addBotMessage('Eu registrei aqui e agora vamos direcionar para o WhatsApp.');
      setLoading(true);

      try {
        const params = new URLSearchParams();
        params.append("Data de Cadastro", new Date().toLocaleDateString('pt-BR'));
        params.append("Nome", finalData.name);
        params.append("Whatsapp", finalData.phone);
        params.append("Origem", "Widget WhatsApp Site");
        params.append("Acao", "LeadWhatsApp"); 
        params.append("Assunto", finalData.subject);
        params.append("Status", finalData.clientStatus);
  
        await fetch(GOOGLE_SCRIPT_URL, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: params.toString()
        });
  
        const { addOrUpdateCRMContact } = await import('../utils/crm');
          
        await addOrUpdateCRMContact(
           {
               nome: finalData.name,
               whatsapp: finalData.phone,
               assuntoWhatsApp: finalData.subject,
               tags: [finalData.clientStatus === 'Já sou cliente do clube' ? 'Cliente' : 'Nova']
           },
           'WhatsApp',
           `Contato recebido via Widget (Assunto: ${finalData.subject})`
        );
  
      } catch (err) {
        console.error("Erro salvando lead", err);
      } finally {
        setLoading(false);
        setStep('FINAL_BUTTON');
      }
    }, 800);
  };

  const handleFinalRedirect = () => {
    setIsOpen(false);
    setStep('INIT');
    setMessages([]);
    let text = wppConfig?.msgGeral || "Oi Rick,\nVim pelo site!\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Assunto: {assunto}\n- Tipo: {classificacao}";
    // Replace custom tags if the user configured them, even if msgGeral is generic
    text = text.replace(/{nome}/gi, formData.name);
    text = text.replace(/{whatsapp}/gi, formData.phone);
    text = text.replace(/{assunto}/gi, formData.subject);
    text = text.replace(/{classificacao}/gi, formData.clientStatus);
    text = text.replace(/{email}/gi, "Não solicitado");

    const wppNum = (wppConfig?.centralNumber || '5511925256659').replace(/\D/g, '');
    window.open(`https://wa.me/${wppNum}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Mobile fixed bar
  if (isMobile && !isOpen) {
    return (
      <div className={`fixed bottom-0 left-0 right-0 z-[100] bg-[#0a0a0a] pb-4 pt-1 flex justify-center transition-transform duration-300 ${isCartOpen ? 'translate-y-full' : 'translate-y-0'}`}>
         <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#25D366] to-transparent bg-[length:200%_100%] animate-[gradient_2s_linear_infinite]"></div>
         <div className="w-full px-4 mt-2">
           <button 
             onClick={openWhatsAppMobile}
             className="w-full bg-black text-[#25D366] font-barlow font-bold text-sm uppercase tracking-[0.1em] py-3.5 flex items-center justify-center gap-2 rounded-md shadow-[0_0_15px_rgba(37,211,102,0.15)]"
           >
             <WhatsappLogo size={22} weight="fill" />
             Falar no WhatsApp
           </button>
         </div>
      </div>
    );
  }

  return (
    <div className={`transition-transform duration-300 ${isCartOpen && !isMobile ? '-translate-x-[400px]' : ''}`}>
      <AnimatePresence>
        {!isOpen && !isMobile && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 z-30 w-16 h-16 bg-[#25D366] text-white rounded-full flex items-center justify-center shadow-[0_4px_15px_rgba(37,211,102,0.4)] hover:scale-110 transition-transform"
          >
            <WhatsappLogo size={32} weight="fill" />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ type: "spring", bounce: 0.3 }}
            className={`fixed z-40 bg-[#e5ddd5] flex flex-col shadow-2xl overflow-hidden
              ${isMobile ? 'top-[95px] left-[3%] right-[3%] bottom-[3%] rounded-xl' : 'bottom-24 right-6 w-[380px] h-[550px] rounded-xl'}`}
          >
            {/* Header WP */}
            <div className="bg-[#075e54] text-white py-3 px-4 flex items-center justify-between shrink-0 z-10 w-full shadow cursor-default">
               <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full border-2 border-[#25D366] overflow-hidden bg-black shrink-0 relative">
                     <img src={IMAGES.team.rick} alt="Rick Guerra" className="w-full h-full object-cover object-top" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm font-sans tracking-tight">Rick Guerra</h3>
                    <p className="text-[10px] flex items-center opacity-90 font-sans tracking-wide">
                      <span className="w-2 h-2 bg-[#00e676] rounded-full mr-1"></span>
                      online • responde rápido
                    </p>
                  </div>
               </div>
               <button onClick={() => { setIsOpen(false); setStep('INIT'); setMessages([]); }} className="text-white/80 hover:text-white shrink-0 p-1">
                 <X size={24} />
               </button>
            </div>

            {/* Chat Body */}
            <div 
              className="flex-1 p-4 overflow-y-auto flex flex-col items-start font-sans scroll-smooth relative" 
              style={{ backgroundImage: "url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')", backgroundSize: "cover" }}
            >
               {messages.map((msg) => (
                  <motion.div 
                    key={msg.id}
                    initial={{ opacity: 0, scale: 0.9, originY: 1 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`p-3 max-w-[85%] shadow-sm relative text-[14.5px] leading-snug mb-3 flex flex-col ${
                      msg.sender === 'bot' 
                        ? 'bg-white text-[#111b21] rounded-tr-xl rounded-b-xl rounded-tl-sm self-start' 
                        : 'bg-[#dcf8c6] text-[#111b21] rounded-tl-xl rounded-b-xl rounded-tr-sm self-end'
                    }`}
                  >
                    <span className="mb-3">{msg.text}</span>
                    <span className="text-[10px] text-gray-400 absolute bottom-1 right-2">
                      {msg.time}
                    </span>
                  </motion.div>
               ))}

               {typing && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-white py-3 px-4 rounded-tr-xl rounded-b-xl rounded-tl-sm shadow-sm relative mb-3 self-start flex gap-1 items-center"
                  >
                     <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                     <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                     <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                  </motion.div>
               )}

               {!typing && step === 'SUBJECT' && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-2 w-full mt-2 items-end">
                    {['Locação do clube', 'Gravação de conteúdo', 'Sobre os eventos', 'Fazer parceria', 'Dúvidas gerais'].map((subj) => (
                      <button 
                        key={subj} 
                        onClick={() => handleSelectSubject(subj)}
                        className="bg-white text-[#075e54] border border-[#075e54]/20 py-2.5 px-4 rounded-xl text-[14.5px] font-semibold shadow hover:bg-[#dcf8c6] transition-colors w-[85%] text-left"
                      >
                        {subj}
                      </button>
                    ))}
                  </motion.div>
               )}

               {!typing && step === 'CLIENT_STATUS' && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-2 w-full mt-2 items-end">
                    {['Primeiro contato', 'Sou cliente'].map((status) => (
                      <button 
                        key={status} 
                        onClick={() => handleSelectStatus(status)}
                        className="bg-white text-[#075e54] border border-[#075e54]/20 py-2.5 px-4 rounded-xl text-[14.5px] font-semibold shadow hover:bg-[#dcf8c6] transition-colors w-[85%] text-left"
                      >
                        {status}
                      </button>
                    ))}
                  </motion.div>
               )}

               <div ref={chatEndRef} className="h-4 w-full shrink-0" />
            </div>

            {/* Bottom Input Area */}
            <div className="bg-[#f0f0f0] p-3 shrink-0 z-10 w-full relative">
              {(step === 'NAME' || step === 'PHONE') ? (
                <form onSubmit={handleSendText} className="flex gap-2 relative">
                  <input 
                    type={step === 'PHONE' ? 'tel' : 'text'}
                    value={inputValue}
                    onChange={step === 'PHONE' ? handlePhoneInput : (e) => setInputValue(e.target.value)}
                    placeholder={step === 'PHONE' ? '(11) 99999-9999' : 'Digite seu nome...'}
                    className="flex-1 rounded-full px-4 py-2.5 font-sans text-[15px] focus:outline-none focus:ring-1 focus:ring-[#25D366] border border-gray-300 text-black shadow-sm"
                    autoFocus
                  />
                  <button 
                    type="submit" 
                    className={`${inputValue.trim() ? 'bg-[#00a884] hover:bg-[#008f6f]' : 'bg-gray-400'} text-white w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-colors shadow-sm`}
                    disabled={!inputValue.trim()}
                  >
                    <PaperPlaneRight size={20} weight="fill" className="ml-0.5" />
                  </button>
                </form>
              ) : step === 'FINAL_BUTTON' ? (
                <motion.button 
                   initial={{ opacity: 0, scale: 0.9 }}
                   animate={{ opacity: 1, scale: 1 }}
                   onClick={handleFinalRedirect}
                   className="w-full bg-[#25D366] hover:bg-[#20bd5c] text-white font-semibold py-3 rounded-full flex justify-center items-center gap-2 shadow-md transition-colors"
                >
                   <WhatsappLogo size={20} weight="fill" />
                   Ir para o WhatsApp
                </motion.button>
              ) : (
                <div className="flex justify-center p-2.5 bg-white rounded-full border border-gray-300 opacity-60">
                  <span className="text-sm text-gray-500 font-sans tracking-wide">
                    {step === 'FINISHING' || typing ? 'Aguarde um momento...' : 'Selecione uma opção acima 👆'}
                  </span>
                </div>
              )}
            </div>
            
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
