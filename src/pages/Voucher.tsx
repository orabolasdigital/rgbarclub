import React, { useState, useEffect } from 'react';
import { Button } from '../components/ui/Button';
import { Lightning, Ticket } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { SuccessDialog } from '../components/SuccessDialog';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { isValidName, isValidEmail, isValidWhatsApp, formatWhatsApp, formatCPF, formatName } from '../utils/formValidation';

const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbziRcEDD6_eQUasaT4Aaq7KKz8d9XVsNRisGB3HXLlyz3TYNeQe53WB21b7jMFkageg/exec';

export function Voucher() {
  const [formData, setFormData] = useState({
    nome: '',
    sobrenome: '',
    whatsapp: '',
    email: '',
    document: ''
  });
  const [docType, setDocType] = useState('CPF');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const { config: wppConfig } = useWhatsApp();

  // Success Dialog States
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [isSafadinhoOpen, setIsSafadinhoOpen] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [whatsappText, setWhatsappText] = useState('');
  
  const [config, setConfig] = useState({
    title: 'Resgate seu Voucher',
    description: 'É a sua primeira vez por aqui?',
    valueText: 'R$ 30 DE CONSUMAÇÃO',
    introText: 'Olha, se for a sua primeira vez aqui no clube, você pode resgatar um voucher de 30 reais de consumação para usar no nosso bar. Basta preencher as informações abaixo, clicar para gerar o voucher e enviar para o nosso WhatsApp. E esperar a equipe confirmar. Lembrando que esse voucher tem validade de sete dias após a emissão. É válido para um CPF válido. E pode ser usado nas quintas, sextas e domingos.',
    whatsappMsg: 'Olá!\nSou *cliente novo* e vou conhecer o clube essa semana\nEmiti meu *voucher de R$30 de consumação*, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Emissão: {geracao}\n- Validade: *{validade}*\n- Voucher: *{codigo}*\n- CPF: {cpf}'
  });

  useEffect(() => {
    getDoc(doc(db, 'system_settings', 'voucher_config')).then(snap => {
       if (snap.exists()) setConfig({ ...config, ...snap.data() });
    });
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'document') {
      if (docType === 'CPF') {
        setFormData({ ...formData, [name]: formatCPF(value) });
      } else {
        setFormData({ ...formData, [name]: value.toUpperCase() });
      }
      return;
    }
    if (name === 'whatsapp') {
      setFormData({ ...formData, [name]: formatWhatsApp(value) });
      return;
    }
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.nome || !formData.sobrenome || !formData.email || !formData.whatsapp || !formData.document) {
      setErrorMsg('Todos os campos são obrigatórios.');
      return;
    }

    if (!isValidName(formData.nome) || !isValidName(formData.sobrenome)) {
      setErrorMsg('Nome e sobrenome requerem apenas letras, mínimo de 3 caracteres cada, e não devem conter numeracao ou nomes repetidos.');
      return;
    }

    if (!isValidEmail(formData.email)) {
      setErrorMsg('E-mail inválido ou incompleto.');
      return;
    }

    if (!isValidWhatsApp(formData.whatsapp)) {
      setErrorMsg('O número de celular está inválido ou incompleto. Digite o código de área e os 9 números reais.');
      return;
    }

    if (docType === 'CPF' && formData.document.replace(/\D/g, '').length !== 11) {
      setErrorMsg('CPF inválido ou incompleto.');
      return;
    }

    if (docType !== 'CPF' && formData.document.length < 5) {
      setErrorMsg('Passaporte inválido.');
      return;
    }

    const docStr = formData.document;
    const nomeF = formatName(formData.nome);
    const sobrenomeF = formatName(formData.sobrenome);
    const emailF = formData.email.toLowerCase();
    
    // update state with standardized values
    setFormData(prev => ({ ...prev, nome: nomeF, sobrenome: sobrenomeF, email: emailF }));

    setLoading(true);

    try {
      const { findContactDuplicate } = await import('../utils/crm');
      const dup = await findContactDuplicate({
        whatsapp: formData.whatsapp,
        email: emailF,
        documento: docStr,
        nome: nomeF,
        sobrenome: sobrenomeF
      });

      if (dup) {
        setIsSafadinhoOpen(true);
        setLoading(false);
        return;
      }
    } catch (err) {
      console.error("Erro ao verificar contatos existentes no CRM:", err);
    }
    
    const dtH = new Date();
    const dtV = new Date(); dtV.setDate(dtH.getDate() + 7);
    const fD = (d: Date) => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
    
    const yy = dtH.getFullYear().toString().substring(2);
    const mm = String(dtH.getMonth() + 1).padStart(2, '0');
    const dd = String(dtH.getDate()).padStart(2, '0');
    const first3Cpf = docStr.replace(/\D/g, '').substring(0, 3) || '999';
    const codigo = `RG${yy}${mm}${dd}-${first3Cpf}V`;

    const nomeCompleto = `${nomeF} ${sobrenomeF}`;
    let txt = wppConfig?.msgVoucher || config.whatsappMsg;
    txt = txt.replace(/{nome}/gi, nomeCompleto);
    txt = txt.replace(/{whatsapp}/gi, formData.whatsapp);
    txt = txt.replace(/{email}/gi, emailF);
    txt = txt.replace(/{cpf}/gi, docStr);
    txt = txt.replace(/{codigo}/gi, codigo);
    txt = txt.replace(/{geracao}/gi, fD(dtH));
    txt = txt.replace(/{validade}/gi, fD(dtV));
    txt = txt.replace(/{valor}/gi, config.valueText || 'R$ 30');

    try {
      const params = new URLSearchParams();
      params.append("Data de Cadastro", fD(dtH));
      params.append("Nome", nomeF);
      params.append("Sobrenome", sobrenomeF);
      params.append("Whatsapp", formData.whatsapp);
      params.append("Email", emailF);
      params.append("CPF", docStr);
      params.append("Voucher", codigo);
      params.append("Validade", fD(dtV));

      fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params
      }).catch(err => console.error("Erro secundário:", err));

      try {
        const { addOrUpdateCRMContact } = await import('../utils/crm');
        await addOrUpdateCRMContact(
          {
            nome: formData.nome,
            sobrenome: formData.sobrenome,
            whatsapp: formData.whatsapp,
            email: formData.email,
            documento: formData.cpf,
            codigoVoucher: codigo,
            validadeVoucher: fD(dtV),
            tags: ['Voucher Cliente Novo']
          },
          'Voucher',
          `Voucher ${codigo} gerado com validade até ${fD(dtV)}.`
        );
      } catch (err) {
        console.error("Erro ao salvar no banco local", err);
      }

      setGeneratedCode(codigo);
      setWhatsappText(txt);
      setIsSuccessOpen(true);
      setFormData({ nome: '', sobrenome: '', whatsapp: '', email: '', cpf: '' });

    } catch(err) {
      console.error(err);
      setGeneratedCode(codigo);
      setWhatsappText(txt);
      setIsSuccessOpen(true);
      setFormData({ nome: '', sobrenome: '', whatsapp: '', email: '', cpf: '' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-black text-white pt-24 pb-20 relative overflow-hidden flex flex-col items-center justify-center">
      
      {/* Luzes de Atmo Fundo */}
      <div className="absolute inset-0 bg-black bg-gradient-to-br from-[#594aa1]/5 via-black to-[#f22288]/5 pointer-events-none z-0"></div>
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-[#594aa1]/10 rounded-full blur-[100px] pointer-events-none z-0"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-[#f22288]/10 rounded-full blur-[100px] pointer-events-none z-0"></div>

      <div className="w-full max-w-7xl mx-auto px-4 md:px-8 relative z-10">
        <PromoBannerRenderer page="voucher" position="top" />
        
        {/* Layout Centralizado (1 única coluna) */}
        <div className="flex flex-col items-center justify-center max-w-4xl mx-auto gap-8 text-center pt-8">
          
          {/* TÍTULO E FRASE IMPACTO ESTILO 'SOBRE' */}
          <div className="relative w-full py-12 md:py-20 flex flex-col items-center justify-center px-4 overflow-hidden border-b border-white/5">
             <div
               className="absolute inset-0 opacity-20"
               style={{
                 backgroundImage: 'radial-gradient(circle at center, #ff4d00 0%, transparent 50%), radial-gradient(circle at 100% 100%, #1a0800 0%, transparent 50%)',
                 backgroundSize: '200% 200%'
               }}
             />
             <div className="relative z-10 flex flex-col items-center gap-4">
               <div className="flex justify-center mb-2">
                 <Ticket size={48} className="text-[#ff4d00]" weight="duotone" />
               </div>
               <h1 className="font-alfa text-4xl md:text-5xl lg:text-6xl text-white tracking-widest uppercase drop-shadow-[0_0_15px_rgba(255,77,0,0.3)]">
                  {config.title}
               </h1>
               <h2 className="font-oswald font-medium tracking-widest text-[#ff4d00] text-xl md:text-2xl uppercase mt-2">
                  {config.description}
               </h2>
             </div>
          </div>
          
          <div className="flex flex-col items-center gap-6 mt-4">
            <div className="px-6 py-3 border border-[#ff4d00]/30 bg-[#ff4d00]/10 text-[#ff4d00] font-barlow text-sm md:text-base uppercase tracking-widest inline-block text-center font-bold rounded-sm">
              {config.valueText}
            </div>
            
            <p className="font-barlow text-gray-300 text-base md:text-lg leading-relaxed max-w-2xl mx-auto">
              {config.introText}
            </p>
          </div>

          {/* FORMULÁRIO */}
          <div className="w-full max-w-2xl bg-[#0A0A0A]/85 backdrop-blur-xl border border-white/10 p-6 md:p-10 rounded-sm shadow-2xl mt-4">
            <h2 className="font-oswald text-xl uppercase tracking-widest text-[#ff4d00] mb-6 border-b border-white/10 pb-4 text-center">
              Preencha para resgatar
            </h2>
            
            <form onSubmit={handleSubmit} className="w-full flex flex-col gap-6 text-left">
               {errorMsg && (
                 <div className="bg-red-500/10 border border-red-500 text-red-500 p-4 font-oswald text-sm tracking-wide text-center uppercase">
                   {errorMsg}
                 </div>
               )}
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="w-full flex flex-col gap-2">
                   <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px] text-left">Primeiro Nome *</label>
                   <input type="text" name="nome" value={formData.nome} onChange={handleInputChange} required autoComplete="given-name" className="w-full bg-[#0a0a0a] border border-white/20 text-white p-4 outline-none focus:border-[#ff4d00] transition-all font-barlow text-base" placeholder="Seu nome" />
                 </div>
                 <div className="w-full flex flex-col gap-2">
                   <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px] text-left">Sobrenome *</label>
                   <input type="text" name="sobrenome" value={formData.sobrenome} onChange={handleInputChange} required autoComplete="family-name" className="w-full bg-[#0a0a0a] border border-white/20 text-white p-4 outline-none focus:border-[#ff4d00] transition-all font-barlow text-base" placeholder="Seu sobrenome" />
                 </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="w-full flex flex-col gap-2">
                   <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px] text-left">E-mail *</label>
                   <input type="email" name="email" value={formData.email} onChange={handleInputChange} required autoComplete="email" className="w-full bg-[#0a0a0a] border border-white/20 text-white p-4 outline-none focus:border-[#ff4d00] transition-all font-barlow text-base" placeholder="seu@email.com" />
                 </div>
                 <div className="w-full flex flex-col gap-2">
                   <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px] text-left">WhatsApp (com DDD) *</label>
                   <input type="tel" name="whatsapp" value={formData.whatsapp} onChange={handleInputChange} required autoComplete="tel" className="w-full bg-[#0a0a0a] border border-white/20 text-white p-4 outline-none focus:border-[#ff4d00] transition-all font-barlow text-base" placeholder="(11) 90000-0000" />
                 </div>
               </div>
               
               <div className="w-full flex flex-col gap-2">
                   <div className="flex items-center justify-between">
                     <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px]">Tipo de Documento *</label>
                     <div className="flex items-center gap-3 text-sm text-[#aaa]">
                       <label className="flex items-center gap-1 cursor-pointer">
                         <input type="radio" value="CPF" checked={docType === 'CPF'} onChange={() => {setDocType('CPF'); setFormData({...formData, document: ''});}} className="accent-[#ff4d00] w-4 h-4 cursor-pointer" />
                         CPF
                       </label>
                       <label className="flex items-center gap-1 cursor-pointer">
                         <input type="radio" value="Passaporte" checked={docType === 'Passaporte'} onChange={() => {setDocType('Passaporte'); setFormData({...formData, document: ''});}} className="accent-[#ff4d00] w-4 h-4 cursor-pointer" />
                         Passaporte
                       </label>
                     </div>
                   </div>
                   <input type="text" name="document" value={formData.document} onChange={handleInputChange} required className="w-full bg-[#0a0a0a] border border-white/20 text-white p-4 outline-none focus:border-[#ff4d00] transition-all font-barlow text-base mt-1" placeholder={docType === 'CPF' ? '000.000.000-00' : 'A000000'} />
               </div>

               <div className="pt-4 w-full flex flex-col items-center">
                   <Button type="submit" variant="primary" disabled={loading} className="w-full py-4 text-base tracking-widest cursor-pointer font-bold">
                      {loading ? 'GERANDO VOUCHER...' : 'GERAR MEU VOUCHER AGORA'} <Lightning size={20} weight="fill" className="ml-2" />
                   </Button>
                   <p className="text-center font-barlow text-[10px] text-gray-500 mt-4 uppercase tracking-[2px]">
                     Ao emitir, concorda com os termos do clube.
                   </p>
               </div>
            </form>
          </div>

        </div>

      </div>

      <SuccessDialog
        isOpen={isSuccessOpen}
        onClose={() => setIsSuccessOpen(false)}
        title="Voucher Emitido com Sucesso!"
        message="Seu voucher de consumação foi reservado! Para ativá-lo definitivamente, confirme sua solicitação conosco via WhatsApp."
        code={generatedCode}
        whatsappMessage={whatsappText}
      />

      {/* Pop-up Safadinho */}
      {isSafadinhoOpen && (
        <div className="fixed inset-0 z-[110000] bg-black/95 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-[480px] bg-black border-2 border-[#f22288] p-6 sm:p-10 text-center relative flex flex-col items-center shadow-[0_0_50px_rgba(242,34,136,0.3)] rounded">
            <div className="w-16 h-16 bg-[#f22288]/10 rounded-full border border-[#f22288]/30 flex items-center justify-center mb-6 text-[#f22288] text-3xl">
              🥵
            </div>
            
            <h2 className="font-oswald text-2xl sm:text-3xl uppercase text-[#f22288] tracking-wider mb-2 font-bold leading-none">
              Estamos te esperando, safadinho. 🥵
            </h2>
            
            <p className="font-oswald text-[10px] text-gray-500 uppercase tracking-[0.2em] mb-6">
              VOUCHER JÁ RETIRADO OU CONTA EXISTENTE
            </p>

            <div className="w-full border-t border-dashed border-[#f22288]/30 mb-6 font-mono"></div>

            <p className="font-barlow text-gray-300 text-sm sm:text-base mb-8 leading-relaxed">
              Você já se cadastrou anteriormente ou já retirou o seu voucher de R$30 de consumação no bar do Orabolas Digital. 
              <br /><br />
              Por isso, você não pode gerar um novo voucher. Que tal ver o seu dashboard de cliente ou conferir nossos eventos?
            </p>

            <button 
              onClick={() => {
                setIsSafadinhoOpen(false);
                window.location.href = '/dashboard';
              }} 
              className="w-full bg-gradient-to-r from-[#f22288] to-[#ff4d00]/90 text-white font-oswald uppercase tracking-widest text-sm py-4 rounded font-bold hover:shadow-[0_0_20px_rgba(242,34,136,0.4)] transition-all"
            >
              Acessar Meu Painel / Entrar
            </button>
            <button 
              onClick={() => setIsSafadinhoOpen(false)} 
              className="mt-4 text-[10px] text-gray-500 hover:text-white uppercase tracking-widest transition-colors font-oswald"
            >
              FECHAR AVISO
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
