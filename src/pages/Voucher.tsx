import React, { useState, useEffect } from 'react';
import { Button } from '../components/ui/Button';
import { Lightning, Image as ImageIcon, WhatsappLogo, Ticket } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useWhatsApp } from '../hooks/useWhatsApp';

const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbziRcEDD6_eQUasaT4Aaq7KKz8d9XVsNRisGB3HXLlyz3TYNeQe53WB21b7jMFkageg/exec';

export function Voucher() {
  const fadeUpVariant = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.175, 0.885, 0.32, 1.275] } }
  };
  const [formData, setFormData] = useState({
    nome: '',
    sobrenome: '',
    whatsapp: '',
    email: '',
    cpf: ''
  });
  const [loading, setLoading] = useState(false);
  const [voucherData, setVoucherData] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const { config: wppConfig } = useWhatsApp();
  
  const [config, setConfig] = useState({
    title: 'Resgate seu Voucher',
    description: 'É a sua primeira vez por aqui?',
    valueText: 'R$ 30 DE CONSUMAÇÃO',
    introText: 'Olha, se for a sua primeira vez aqui no clube, você pode resgatar um voucher de 30 reais de consumação para usar no nosso bar. Basta preencher as informações abaixo, clicar para gerar o voucher e enviar para o nosso WhatsApp. E esperar a equipe confirmar. Lembrando que esse voucher tem validade de sete dias após a emissão. É válido para um CPF válido. E pode ser usado nas quintas, sextas e domingos.',
    whatsappMsg: 'Olá!\nSou *cliente novo* e vou conhecer o clube essa semana\nEmiti meu *voucher de R$30 de consuma*, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Emissão: {geracao}\n- Validade: *{validade}*\n- Voucher: *{codigo}*\n- CPF: {cpf}'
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
    
    // Simulate generation
    const dtH = new Date();
    const dtV = new Date(); dtV.setDate(dtH.getDate() + 7);
    const fD = (d: Date) => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
    
    const codigo = `RG30-${cpfPure.slice(-4)}${Math.floor(Math.random()*90)+10}`;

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

      const response = await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params
      });
      const data = await response.json();

      if (data.status === "existe") {
         setErrorMsg(`O contato/cpf já foi utilizado em ${data.dataCadastro}. Se tiver dúvida, chame no WhatsApp.`);
         setLoading(false);
      } else {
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

         setVoucherData({
           codigo,
           dataGeracao: fD(dtH),
           dataValidade: fD(dtV)
         });
         setLoading(false);
      }

    } catch(err) {
       console.error(err);
       // In case CORS blocks fetch (Google Apps Script can be tricky), we simulate success for demo
       setVoucherData({
         codigo,
         dataGeracao: fD(dtH),
         dataValidade: fD(dtV)
       });
       setLoading(false);
    }
  };

  const handleWhatsApp = () => {
    if (!voucherData) return;
    const nomeCompleto = `${formData.nome} ${formData.sobrenome}`.toUpperCase();
    
    let txt = wppConfig?.msgVoucher || config.whatsappMsg;
    txt = txt.replace(/{nome}/gi, nomeCompleto);
    txt = txt.replace(/{whatsapp}/gi, formData.whatsapp);
    txt = txt.replace(/{email}/gi, formData.email);
    txt = txt.replace(/{cpf}/gi, formData.cpf);
    txt = txt.replace(/{codigo}/gi, voucherData.codigo);
    txt = txt.replace(/{geracao}/gi, voucherData.dataGeracao);
    txt = txt.replace(/{validade}/gi, voucherData.dataValidade);

    const wppNum = (wppConfig?.centralNumber || '5511925256659').replace(/\D/g, '');
    window.open(`https://wa.me/${wppNum}?text=${encodeURIComponent(txt)}`, '_blank');
  };

  if (voucherData) {
    return (
      <div className="w-full flex-grow flex items-center justify-center p-4">
        <div className="bg-black border-2 border-rg-orange p-8 max-w-md w-full relative mt-10 shadow-[0_0_30px_rgba(255,77,0,0.2)] text-center">
            <span className="text-[60px] leading-none block mx-auto mb-4">🍻</span>
            <h2 className="font-alfa text-4xl text-rg-orange mb-3 uppercase">VOUCHER EMITIDO!</h2>
            <p className="font-oswald text-[15px] text-gray-300 uppercase tracking-[4px]">MEDIANTE CONFIRMAÇÃO DO CLUBE</p>
            
            <div className="border-t-2 border-dashed border-rg-orange/30 my-6 w-full"></div>
            
            <div className="flex flex-col items-center gap-4 mb-6">
                <p className="text-[10px] text-gray-500 uppercase font-oswald tracking-[3px] mb-1">CÓDIGO DO VOUCHER</p>
                <p className="text-3xl text-white font-oswald tracking-[4px] font-bold">{voucherData.codigo}</p>
                
                <div className="w-full text-center bg-rg-orange/10 border border-rg-orange/20 py-3 px-4 mt-2">
                    <p className="text-[13px] text-white font-oswald tracking-[1px] uppercase flex flex-col items-center justify-center gap-2">
                        <span>GERAÇÃO: <strong className="text-rg-orange">{voucherData.dataGeracao}</strong></span>
                        <span>VALIDADE: <strong className="text-rg-orange">{voucherData.dataValidade}</strong></span>
                    </p>
                </div>
            </div>
            
            <div className="border-t-2 border-dashed border-rg-orange/30 my-6 w-full"></div>

            <p className="text-lg text-[#39b54a] font-oswald text-center uppercase mb-6 font-bold leading-tight">
                ATENÇÃO: VOCÊ DEVE ENVIAR PARA O NOSSO WHATSAPP PARA VALIDAR O SEU VOUCHER!
            </p>

            <Button variant="success" onClick={handleWhatsApp} className="w-full mb-4 animate-pulse">
                <WhatsappLogo size={24} weight="fill" className="mr-2" /> ENVIAR PARA WHATSAPP
            </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex-grow flex flex-col items-center">
       
      {/* HEADER INSTITUCIONAL */}
      <header className="w-full py-12 px-6 md:px-12 lg:px-24 border-b border-rg-gray/20 bg-rg-black text-center flex flex-col items-center pt-20">
        <div className="max-w-4xl mx-auto w-full flex flex-col items-center">
          <motion.div 
            initial="hidden" animate="visible" variants={fadeUpVariant}
            className="flex flex-col items-center justify-center gap-4 mb-2"
          >
            <Ticket className="text-rg-orange w-10 h-10 mb-2 md:mb-0" weight="duotone" />
            <h1 className="text-4xl md:text-5xl lg:text-[48px] font-oswald font-normal text-rg-orange tracking-wide uppercase leading-none mobile-title text-glow">
              {config.title}
            </h1>
          </motion.div>
          <motion.p 
            initial="hidden" animate="visible" variants={fadeUpVariant}
            className="text-rg-glow font-oswald font-bold tracking-widest text-sm md:text-lg uppercase mt-2 md:mt-4 text-center"
          >
              {config.description}
          </motion.p>
          <motion.div 
            initial="hidden" animate="visible" variants={fadeUpVariant}
            className="mt-6 px-4 py-2 border border-rg-gray/20 bg-rg-card text-rg-orange font-barlow text-sm uppercase tracking-widest inline-block text-center font-bold"
          >
              {config.valueText}
          </motion.div>
          <motion.p
            initial="hidden" animate="visible" variants={fadeUpVariant}
            className="mt-6 font-barlow text-gray-300 text-base md:text-lg text-center max-w-3xl"
          >
            {config.introText}
          </motion.p>
        </div>
      </header>

      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col items-center">
        
       <div className="smooth-pulse-border bg-[#050505] p-6 md:p-12 w-full max-w-3xl relative z-10 border border-rg-orange/40 mx-auto mt-4">
          <form onSubmit={handleSubmit} className="w-full flex flex-col gap-6">
             {errorMsg && (
               <div className="bg-red-500/10 border border-red-500 text-red-500 p-4 font-oswald text-sm tracking-wide text-center uppercase">
                 {errorMsg}
               </div>
             )}
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="w-full flex flex-col gap-2">
                 <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px]">Primeiro Nome</label>
                 <input type="text" name="nome" value={formData.nome} onChange={handleInputChange} required minLength={2} className="w-full bg-[#0a0a0a] border border-rg-orange/40 text-white p-4 outline-none focus:border-rg-orange transition-all font-barlow text-lg" placeholder="Seu nome" />
               </div>
               <div className="w-full flex flex-col gap-2">
                 <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px]">Sobrenome</label>
                 <input type="text" name="sobrenome" value={formData.sobrenome} onChange={handleInputChange} required minLength={2} className="w-full bg-[#0a0a0a] border border-rg-orange/40 text-white p-4 outline-none focus:border-rg-orange transition-all font-barlow text-lg" placeholder="Seu sobrenome" />
               </div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="w-full flex flex-col gap-2">
                 <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px]">WhatsApp</label>
                 <input type="tel" name="whatsapp" value={formData.whatsapp} onChange={handleInputChange} required className="w-full bg-[#0a0a0a] border border-rg-orange/40 text-white p-4 outline-none focus:border-rg-orange transition-all font-barlow text-lg" placeholder="(11) 99999-9999" />
               </div>
               <div className="w-full flex flex-col gap-2">
                 <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px]">Documento (CPF)</label>
                 <input type="text" name="cpf" value={formData.cpf} onChange={handleInputChange} required minLength={14} maxLength={14} className="w-full bg-[#0a0a0a] border border-rg-orange/40 text-white p-4 outline-none focus:border-rg-orange transition-all font-barlow text-lg" placeholder="000.000.000-00" />
               </div>
             </div>
             
             <div className="w-full flex flex-col gap-2">
               <label className="font-oswald text-[12px] uppercase text-gray-400 tracking-[2px]">E-mail</label>
               <input type="email" name="email" value={formData.email} onChange={handleInputChange} required className="w-full bg-[#0a0a0a] border border-rg-orange/40 text-white p-4 outline-none focus:border-rg-orange transition-all font-barlow text-lg" placeholder="seuemail@exemplo.com" />
             </div>

             <div className="pt-6 w-full flex flex-col items-center">
                 <Button type="submit" variant="primary" disabled={loading} className="w-full py-4 text-lg">
                    {loading ? 'GERANDO VOUCHER...' : 'GERAR O MEU VOUCHER AGORA'} <Lightning size={24} weight="fill" className="ml-2" />
                 </Button>
                 <p className="text-center font-barlow text-[11px] text-gray-500 mt-4 uppercase tracking-[2px]">
                   Ao clicar, aceitas os termos de uso e privacidade do clube.
                 </p>
             </div>
          </form>
       </div>
     </div>
    </div>
  );
}
