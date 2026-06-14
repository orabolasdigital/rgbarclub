import React, { useState, useEffect } from 'react';
import { Button } from '../components/ui/Button';
import { Lightning, Ticket } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { SuccessDialog } from '../components/SuccessDialog';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';

const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbziRcEDD6_eQUasaT4Aaq7KKz8d9XVsNRisGB3HXLlyz3TYNeQe53WB21b7jMFkageg/exec';

export function Voucher() {
  const [formData, setFormData] = useState({
    nome: '',
    sobrenome: '',
    whatsapp: '',
    email: '',
    cpf: ''
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const { config: wppConfig } = useWhatsApp();

  // Success Dialog States
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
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

    if (name === 'cpf') {
      let v = value.replace(/\D/g, "");
      if (v.length > 11) v = v.substring(0, 11);
      v = v.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
      setFormData({ ...formData, [name]: v });
      return;
    }

    if (name === 'whatsapp') {
      let v = value.replace(/\D/g, "");
      if (v.length > 11) v = v.substring(0, 11);
      let formatted = v;
      if (v.length > 2) formatted = `(${v.slice(0,2)}) ` + v.slice(2);
      if (v.length > 7) formatted = `(${v.slice(0,2)}) ${v.slice(2,7)}-${v.slice(7)}`;
      setFormData({ ...formData, [name]: formatted });
      return;
    }

    setFormData({ ...formData, [name]: value });
  };

  const validarCPF = (cpf: string) => {
    cpf = cpf.replace(/\D/g, '');
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
    let soma = 0, resto;
    for (let i = 1; i <= 9; i++) soma += parseInt(cpf.substring(i-1, i)) * (11 - i);
    resto = (soma * 10) % 11;
    if ((resto === 10) || (resto === 11)) resto = 0;
    if (resto !== parseInt(cpf.substring(9, 10))) return false;
    soma = 0;
    for (let i = 1; i <= 10; i++) soma += parseInt(cpf.substring(i-1, i)) * (12 - i);
    resto = (soma * 10) % 11;
    if ((resto === 10) || (resto === 11)) resto = 0;
    if (resto !== parseInt(cpf.substring(10, 11))) return false;
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cpfPure = formData.cpf.replace(/\D/g, "");
    if (!validarCPF(cpfPure)) {
      setErrorMsg("CPF INVÁLIDO. DIGITE UM DOCUMENTO VERDADEIRO.");
      return;
    }

    const whatsLimpo = formData.whatsapp.replace(/\D/g, "");
    if (whatsLimpo.length !== 11 || whatsLimpo.charAt(2) !== '9') {
      setErrorMsg("WHATSAPP INVÁLIDO. VERIFIQUE O DDD OU SE FALTA ALGUM DÍGITO. APENAS CELULAR É ACEITO.");
      return;
    }

    setLoading(true);
    
    const dtH = new Date();
    const dtV = new Date(); dtV.setDate(dtH.getDate() + 7);
    const fD = (d: Date) => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
    
    const yy = dtH.getFullYear().toString().substring(2);
    const mm = String(dtH.getMonth() + 1).padStart(2, '0');
    const dd = String(dtH.getDate()).padStart(2, '0');
    const first3Cpf = cpfPure.substring(0, 3);
    const codigo = `RG${yy}${mm}${dd}-${first3Cpf}V`;

    const nomeCompleto = `${formData.nome} ${formData.sobrenome}`.toUpperCase();
    let txt = wppConfig?.msgVoucher || config.whatsappMsg;
    txt = txt.replace(/{nome}/gi, nomeCompleto);
    txt = txt.replace(/{whatsapp}/gi, formData.whatsapp);
    txt = txt.replace(/{email}/gi, formData.email);
    txt = txt.replace(/{cpf}/gi, formData.cpf);
    txt = txt.replace(/{codigo}/gi, codigo);
    txt = txt.replace(/{geracao}/gi, fD(dtH));
    txt = txt.replace(/{validade}/gi, fD(dtV));

    try {
      const params = new URLSearchParams();
      params.append("Data de Cadastro", fD(dtH));
      params.append("Nome", formData.nome);
      params.append("Sobrenome", formData.sobrenome);
      params.append("Whatsapp", formData.whatsapp);
      params.append("Email", formData.email);
      params.append("CPF", formData.cpf);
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
        
        {/* Layout De Colunas: Texto na esquerda, formulário na direita */}
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-20 items-center justify-between">
          
          {/* LADO ESQUERDO: Texto e Título */}
          <div className="w-full lg:w-1/2 flex flex-col gap-6 text-left">
            <div className="flex items-center gap-3 text-[#ff4d00]">
              <Ticket size={40} weight="duotone" />
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-oswald uppercase tracking-wide leading-none" style={{ textShadow: '0 0 10px rgba(255,77,0,0.3)' }}>
                {config.title}
              </h1>
            </div>
            
            <p className="font-oswald font-normal tracking-widest text-[#ff4d00]/80 text-lg uppercase">
              {config.description}
            </p>
            
            <div className="px-4 py-2 border border-[#ff4d00]/30 bg-[#ff4d00]/10 text-[#ff4d00] font-barlow text-sm uppercase tracking-widest inline-block text-center font-bold self-start rounded-sm">
              {config.valueText}
            </div>
            
            <p className="font-barlow text-gray-300 text-base md:text-lg leading-relaxed">
              {config.introText}
            </p>
          </div>

          {/* LADO DIREITO: Form */}
          <div className="w-full lg:w-1/2 bg-[#0A0A0A]/85 backdrop-blur-xl border border-white/10 p-6 md:p-10 rounded-sm shadow-2xl">
            <h2 className="font-oswald text-xl uppercase tracking-widest text-[#ff4d00] mb-6 border-b border-white/10 pb-4 text-center">
              Preencha para resgatar
            </h2>
            
            <form onSubmit={handleSubmit} className="w-full flex flex-col gap-6">
               {errorMsg && (
                 <div className="bg-red-500/10 border border-red-500 text-red-500 p-4 font-oswald text-sm tracking-wide text-center uppercase">
                   {errorMsg}
                 </div>
               )}
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="w-full flex flex-col gap-2">
                   <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px] text-left">Primeiro Nome</label>
                   <input type="text" name="nome" value={formData.nome} onChange={handleInputChange} required minLength={2} className="w-full bg-[#0a0a0a] border border-white/20 text-white p-4 outline-none focus:border-[#ff4d00] transition-all font-barlow text-lg" placeholder="Seu nome" />
                 </div>
                 <div className="w-full flex flex-col gap-2">
                   <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px] text-left">Sobrenome</label>
                   <input type="text" name="sobrenome" value={formData.sobrenome} onChange={handleInputChange} required minLength={2} className="w-full bg-[#0a0a0a] border border-white/20 text-white p-4 outline-none focus:border-[#ff4d00] transition-all font-barlow text-lg" placeholder="Seu sobrenome" />
                 </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="w-full flex flex-col gap-2">
                   <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px] text-left">WhatsApp</label>
                   <input type="tel" name="whatsapp" value={formData.whatsapp} onChange={handleInputChange} required className="w-full bg-[#0a0a0a] border border-white/20 text-white p-4 outline-none focus:border-[#ff4d00] transition-all font-barlow text-lg" placeholder="(11) 99999-9999" />
                 </div>
                 <div className="w-full flex flex-col gap-2">
                   <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px] text-left">Documento (CPF)</label>
                   <input type="text" name="cpf" value={formData.cpf} onChange={handleInputChange} required minLength={14} maxLength={14} className="w-full bg-[#0a0a0a] border border-white/20 text-white p-4 outline-none focus:border-[#ff4d00] transition-all font-barlow text-lg" placeholder="000.000.000-00" />
                 </div>
               </div>
               
               <div className="w-full flex flex-col gap-2">
                 <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px] text-left">E-mail</label>
                 <input type="email" name="email" value={formData.email} onChange={handleInputChange} required className="w-full bg-[#0a0a0a] border border-white/20 text-white p-4 outline-none focus:border-[#ff4d00] transition-all font-barlow text-lg" placeholder="seuemail@exemplo.com" />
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
    </div>
  );
}
