import React, { useState, useEffect } from 'react';
import { db } from '../../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { FLOWS_MOCK } from '../AdminEmailFlowsConfig';

type AutomationsFlowEditorProps = {
  flowId: string;
  flowName: string;
  onBack: () => void;
}

export function AutomationsFlowEditor({ flowId, flowName, onBack }: AutomationsFlowEditorProps) {
  const [activeTab, setActiveTab] = useState<'config' | 'editor'>('config');
  const [tagOptions, setTagOptions] = useState<string[]>([]);
  const [triggerType, setTriggerType] = useState<string>('default');
  const [triggerTag, setTriggerTag] = useState<string>('');
  
  // New states for Wait Time and Email Subject
  const [waitTime, setWaitTime] = useState<string>('Imediatamente');
  const [emailSubject, setEmailSubject] = useState<string>('');
  
  useEffect(() => {
    // Determine default values from FLOWS_MOCK based on flowId
    let defaultSubject = '';
    let defaultTrigger = '';
    
    for (const category in FLOWS_MOCK) {
       const flow = FLOWS_MOCK[category].find(f => f.id === flowId);
       if (flow) {
         // Example desc: "Gatilho: Pagamento aprovado | Título: NOVO Ingresso Comprado - {evento}"
         const parts = flow.desc.split('|');
         if (parts.length > 1) {
            defaultTrigger = parts[0].replace('Gatilho:', '').trim();
            defaultSubject = parts[1].replace('Título:', '').trim();
         }
         break;
       }
    }
    
    setEmailSubject(defaultSubject);
    
    const fetchFlowData = async () => {
       try {
         const { adminGet } = await import('../../../utils/adminApi');
         const data = await adminGet('email_flows', flowId);
         if (data) {
            if (data.emailSubject) setEmailSubject(data.emailSubject);
            if (data.triggerType) setTriggerType(data.triggerType);
            if (data.triggerTag) setTriggerTag(data.triggerTag);
            if (data.waitTime) setWaitTime(data.waitTime);
         }
       } catch (e) {
         console.error('Error fetching flow config:', e);
       }
    };
    
    fetchFlowData();
  }, [flowId]);

  useEffect(() => {
    fetchTags();
  }, []);

  const fetchTags = async () => {
    try {
      const { adminGet } = await import('../../../utils/adminApi');
      const data = await adminGet('crm_config', 'settings');
      if (data && data.tags) {
        setTagOptions(data.tags);
      }
    } catch(e) { console.error('Erro ao buscar tags no CRM', e); }
  };

  const handleSave = async () => {
    try {
      const { adminSave } = await import('../../../utils/adminApi');
      const result = await adminSave('email_flows', flowId, {
        triggerType,
        triggerTag,
        waitTime,
        emailSubject,
        active: true,
        updatedAt: new Date().toISOString()
      });
      if (!result.success) throw new Error(result.error);
      alert('Fluxo Ativo e Salvo com Sucesso!');
      onBack();
    } catch (e: any) {
      console.error(e);
      alert('Erro ao salvar fluxo: ' + (e.message || String(e)));
    }
  };

  const [testingEmail, setTestingEmail] = useState(false);

  const handleTestEmail = async () => {
    const target = prompt("Digite o e-mail para envio de teste:", "ocristianogarcia@gmail.com");
    if (!target) return;
    
    setTestingEmail(true);
    try {
      const adminUsername = sessionStorage.getItem("adminUsername") || "";
      const adminPassword = sessionStorage.getItem("adminPassword") || "";
      
      const { title, text1, text2, details, buttonText } = getTemplateContent();
      
      const cleanText1 = text1.replace("{{cliente.nome}}", "Cristiano");
      const cleanText2 = text2
        .replace(/{{evento.nome}}/g, "Festa de Lançamento")
        .replace(/{{compra.codigo}}/g, "RG-9812-TX")
        .replace(/{{compra.valor_total}}/g, "R$ 80,00")
        .replace(/{{evento.horario_inicio}}/g, "22:00h")
        .replace(/{{evento.local}}/g, "Sede RG Bar Club")
        .replace(/{{evento.data_atualizada}}/g, "Próximo Sábado")
        .replace(/{{locacao.data}}/g, "30/06/2026")
        .replace(/{{locacao.horario}}/g, "19:00")
        .replace(/{{compra.frete_tipo}}/g, "Retirada no Clube")
        .replace(/{{compra.itens}}/g, "Cueca Slip, Chaveiro RG")
        .replace(/{{compra.endereco}}/g, "Vila Mariana - SP")
        .replace(/{{voucher.codigo}}/g, "NEW-30-RG")
        .replace(/{{voucher.validade}}/g, "10/07/2026");

      let detailsHtml = "";
      for (const detail of details) {
        const val = detail[1]
          .replace(/{{evento.nome}}/g, "Festa Especial")
          .replace(/{{compra.codigo}}/g, "RG-9812-TX")
          .replace(/{{compra.valor_total}}/g, "R$ 80,00")
          .replace(/{{evento.horario_inicio}}/g, "22:00h")
          .replace(/{{evento.local}}/g, "Sede RG Bar Club")
          .replace(/{{evento.data_atualizada}}/g, "Próximo Sábado")
          .replace(/{{locacao.data}}/g, "30/06/2026")
          .replace(/{{locacao.horario}}/g, "19:00")
          .replace(/{{compra.frete_tipo}}/g, "Retirada no Clube")
          .replace(/{{compra.itens}}/g, "Cueca Slip, Chaveiro RG")
          .replace(/{{compra.endereco}}/g, "Vila Mariana - SP")
          .replace(/{{voucher.codigo}}/g, "NEW-30-RG")
          .replace(/{{voucher.validade}}/g, "10/07/2026");

        detailsHtml += `
          <tr style="border-bottom: 1px solid rgba(255, 255, 255, 0.05);">
            <td style="padding: 10px 0; color: #a3a3a3; font-size: 14px;">${detail[0]}</td>
            <td style="padding: 10px 0; color: #ffffff; text-align: right; font-weight: bold; font-size: 14px;">${val}</td>
          </tr>
        `;
      }

      const finalSubject = emailSubject || title;

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>${finalSubject}</title>
        </head>
        <body style="background-color: #1a1a1a; margin: 0; padding: 40px 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #0A0A0A; border: 1px solid rgba(255, 255, 255, 0.1); box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
            <div style="text-align: center; padding: 30px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); background-color: rgba(0,0,0,0.5);">
              <img src="https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png" alt="RG Bar Club" style="height: 64px; margin: 0 auto;" />
            </div>
            <div style="padding: 40px 30px; text-align: left;">
              <h1 style="color: #ff4d00; font-size: 24px; margin-top: 0; margin-bottom: 25px; text-transform: uppercase; letter-spacing: 1px; font-weight: bold; text-align: center;">
                ${finalSubject}
              </h1>
              <div style="color: #e5e5e5; font-size: 15px; line-height: 1.6; margin-bottom: 30px;">
                <p style="margin-top: 0;">${cleanText1}</p>
                <p style="white-space: pre-line;">${cleanText2}</p>
              </div>
              <div style="background-color: #111111; padding: 25px; border-radius: 4px; border: 1px solid rgba(255, 255, 255, 0.05); margin-bottom: 30px;">
                <table style="width: 100%; border-collapse: collapse;">
                  <tbody>
                    ${detailsHtml}
                  </tbody>
                </table>
              </div>
              <div style="text-align: center; padding-top: 10px; padding-bottom: 10px;">
                <a href="https://rgbarclub.com.br" style="display: inline-block; background-color: #ff4d00; color: #000000; padding: 14px 35px; font-size: 14px; font-weight: bold; text-decoration: none; text-transform: uppercase; letter-spacing: 2px;">
                  ${buttonText}
                </a>
              </div>
            </div>
            <div style="border-top: 1px solid rgba(255, 255, 255, 0.1); padding: 40px 30px; text-align: center; font-size: 12px; color: #737373; line-height: 1.8;">
              <p style="text-transform: uppercase; color: #a3a3a3; font-weight: bold; letter-spacing: 1px; margin-top: 0;">RG Bar Club</p>
              <p>RUA RIO GRANDE, 33 - VILA MARIANA | SP</p>
              <p>WhatsApp: (11) 92525-6659</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const res = await fetch("/api/admin/automations/send-test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminUsername,
          adminPassword,
          toEmail: target,
          subject: finalSubject,
          htmlContent,
          flowId
        })
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Erro no envio.");
      
      alert(`E-mail de teste enviado com sucesso para ${target}!`);
    } catch (err: any) {
      console.error(err);
      alert("Falha ao enviar e-mail de teste: " + err.message);
    } finally {
      setTestingEmail(false);
    }
  };

  const getTemplateContent = () => {
    let title = '';
    let text1 = `Fala <strong>{{cliente.nome}}</strong>, seu gostoso! 🔥`;
    let text2 = '';
    let details: string[][] = [];
    let buttonText = 'Acessar Link';

    switch (flowId) {
      case 'ev_interesse':
        title = 'Seu carrinho tá pegando fogo! 🔥';
        text2 = `A gente percebeu que você começou, mas não go... ops, não finalizou a compra! 👀 Nossos ingressos estão esgotando mais rápido que água no deserto. Bora garantir sua vaga nessa safadeza antes que fique de fora?`;
        details = [
          ['Evento:', '{{evento.nome}}'],
          ['Status da Fervida:', 'Aguardando Pagamento da Boleira'],
        ];
        buttonText = 'Finalizar Compra / Reserva';
        break;
      case 'ev_aprovada':
        title = 'Vem com tudo! Compra Aprovada 💳✨';
        text2 = `Tudo certinho, amore! Sua reserva/compra foi aprovada e já estamos ansiosos pra te ver. Prepare-se para uma experiência deliciosa e inesquecível no RG Bar Club! 😈💦\n\nAbaixo os detalhes da sua compra, confira com atenção. E não se esqueça: somos um clube naturista, roupas são opcionais (e dispensáveis). Temos chapelaria/armários esperando por você.`;
        details = [
          ['Pedido:', '{{compra.codigo}}'],
          ['Evento:', '{{evento.nome}}'],
          ['Investimento no Prazer:', '{{compra.valor_total}}'],
        ];
        buttonText = 'Ver Meu Ingresso/QR Code';
        break;
      case 'ev_abertura':
        title = 'Estamos te esperando, safadinho. 🥵';
        text2 = `O fervo já vai começar e as catracas estão prontas pra você, bebê! Chegue cedinho pra aproveitar cada segundo.\n\nLembrando das regras de ouro:\n✨ Leve seu voucher com QR code.\n✨ Somos um clube naturista! Temos armários pra você deixar as roupas de lado e curtir bem à vontade.\n✨ Respeite o espaço e os coleguinhas.\n\nVem pro RG! 👅`;
        details = [
          ['Abertura da Casa:', '{{evento.horario_inicio}}'],
          ['Acesso Vipado:', 'Pista livre pra VIPS'],
          ['Nosso QG:', '{{evento.local}}'],
        ];
        buttonText = 'Pegar meu Convite';
        break;
      case 'ev_mudanca':
        title = 'Babado forte: Mudança de Planos 📢';
        text2 = `Opa! Tivemos uma pequena mudança nos planos pro nosso encontro. Confere aqui as novidades na data, horário ou lineup, pra ninguém ficar perdido no rolê. Fica tranquilo que a safadeza continua a mesma! 😉`;
        details = [
          ['Qual é o fervo:', '{{evento.nome}}'],
          ['Nova Data/Hora:', '{{evento.data_atualizada}}'],
        ];
        buttonText = 'Entender o Babado';
        break;
      case 'ev_avaliacao':
        title = 'E aí, gozou... ops, gostou? 💦';
        text2 = `Foi uma delícia ter você com a gente no último evento. Queremos saber se você se divertiu, entregou tudo e aproveitou cada cantinho. Conta pra gente rapidinho como foi a sua experiência? Seu feedback deixa nossa noite ainda mais gostosa! 🌶️`;
        details = [
          ['Evento Avaliado:', '{{evento.nome}}'],
          ['Tempo Estimado:', 'Apenas uma rapidinha (1 min)'],
        ];
        buttonText = 'Avaliar Agora';
        break;
      case 'loc_solicita':
        title = 'Temos o espaço ideal pra você! 🥂';
        text2 = `Recebemos sua solicitação de locação e já estamos vendo tudo pra fazer seu evento brilhar! Nossa equipe vai checar a agenda e logo menos chamamos você no zap. Prepara! ✨`;
        details = [
          ['Data Desejada:', '{{locacao.data}}'],
          ['Horário:', '{{locacao.horario}}'],
        ];
        buttonText = 'Chamar a Gente no Zap 📱';
        break;
      case 'loc_confirma':
        title = 'Tudo no esquema, lindão! 🔑';
        text2 = `Tá tudo pronto pra você brilhar e ser a dona do pedaço! Já deixamos o espaço no esquema maravilhoso que combinamos. Vai ser babado! 💃🏽✨`;
        details = [
          ['Chegada Confirmada:', '{{locacao.horario}}'],
          ['Nosso Anjo da Guarda:', 'Suporte disponível no Local'],
        ];
        buttonText = 'Revisar os Combinados';
        break;
      case 'loc_avaliacao':
        title = 'Deu bom o seu evento? 🎤';
        text2 = `Esperamos que seu fervo particular tenha sido tudo e mais um pouco! Foi gostoso usar nosso espaço? Conta pra gente os bastidores ou se precisamos melhorar algo! 😈`;
        details = [
          ['Sua Data:', '{{locacao.data}}'],
        ];
        buttonText = 'Dar a Nota pro Local';
        break;
      case 'loj_aprovada':
        title = 'Vem presentinho por aí! 🛍️✨';
        text2 = `Dinheirinho na conta, amore! Seu pagamento foi confirmadíssimo. Nossos boys já estão separando suas coisinhas e logo mais enviamos, pra você carregar a vibe gostosa do RG por aí. 😈😎`;
        details = [
          ['Nº do Pedido:', '{{compra.codigo}}'],
          ['Status do Corre:', 'Pagamento Aprovado - Em Separação'],
          ['Modo de Envio:', '{{compra.frete_tipo}}'],
        ];
        buttonText = 'Rastrear a Encomenda';
        break;
      case 'loj_abandono':
        title = 'Quem larga carrinho é supermercado! 🛒👀';
        text2 = `Notamos que você deixou alguns mimos na sacola e foi embora. Tá louca? Nosso estoque é concorrido e as peças exclusivas evaporam mais rápido que poppers! Volta lá e garante antes que outra t-girl leve! 💅`;
        details = [
          ['Esquecidos no Churrasco:', '{{compra.itens}}'],
          ['Prazo pra não perder:', 'Até durarem os estoques'],
        ];
        buttonText = 'Finalizar o Carrinho Agora';
        break;
      case 'loj_avaliacao':
        title = 'Chegou no Capricho? 📦🍆';
        text2 = `Opa! Nossos radares dizem que suas comprinhas chegaram. Já abriu? Já vestiu? Gostou? A gente adoraria receber uma foto de você usando (🥵)... brinks (ou não)! Mas conta pra gente lá na loja o que achou!`;
        details = [
          ['Pedido Babado:', '{{compra.codigo}}'],
          ['Local da Entrega:', '{{compra.endereco}}'],
        ];
        buttonText = 'Avaliar as Peças';
        break;
      case 'pdv_cadastro':
        text1 = `Olá <strong>{{cliente.nome}}</strong>,`;
        title = 'Bem-vindo(a) ao CRM do RG Bar Club';
        text2 = `Seu cadastro acaba de ser ativado conosco no balcão/entrada. Como parte da nossa rede, você fica sabendo dos eventos em primeira mão e pode receber mimos exclusivos.`;
        details = [
          ['Sua Situação:', 'Cadastro Ativo'],
          ['Vantagens:', 'Mimos surpresas e prioridade'],
        ];
        buttonText = 'Acessar a Área de Clientes';
        break;
      case 'pdv_fechamento':
        text1 = `Olá <strong>{{cliente.nome}}</strong>,`;
        title = 'Resumo da sua Visita';
        text2 = `Obrigado por curtir a noite com o RG Bar Club! Abaixo está o resumo eletrônico prático e discreto da sua consumação. Estamos te esperando novamente!`;
        details = [
          ['Data da Visita:', '{{evento.data}}'],
          ['Consumo Total:', '{{consumo.valor_total}}'],
        ];
        buttonText = 'Baixar Nota Recibo / Avaliar';
        break;
      case 'pdv_fatura':
        title = 'Fechamento Diário - Caixa';
        text1 = `Olá <strong>Equipe Admin / Sócio</strong>,`;
        text2 = `Este é o relatório resumido após o fechamento diário do(s) ponto(s) de venda (PDV).`;
        details = [
          ['Data Operação:', '{{caixa.data}}'],
          ['Total Faturado:', '{{caixa.faturamento}}'],
          ['Movimentações:', '{{caixa.qtde_operacoes}}'],
        ];
        buttonText = 'Acessar Painel / Dashboard Admin';
        break;
      case 'pdv_estoque':
        title = 'Alerta: Estoque Baixo';
        text1 = `Atenção <strong>Equipe Administrativa</strong>,`;
        text2 = `O sistema de PDV identificou produtos operando muito abaixo do limite mínimo de segurança, ou produtos que podem faltar para a operação de hoje.`;
        details = [
          ['Itens em Alerta:', '{{estoque.itens_baixo}}'],
          ['Prioridade:', 'Alta / Reposição Sugerida'],
        ];
        buttonText = 'Ver Detalhes do Estoque';
        break;
      case 'vou_cadastro':
        title = 'Tá com sede? O seu voucher chegou! 🎟️💦';
        text2 = `Seu mimo exclusivo tá na mão! Guarde esse e-mail e apresente o QR code no caixa ou entrada. Aproveite bem porque a gente sabe que você gosta de ser mimada. 💅✨`;
        details = [
          ['Mimo / Crédito:', 'R$ 30,00'],
          ['Código do Fervo:', '{{voucher.codigo}}'],
          ['Expira em (Correeee!):', '{{voucher.validade}}'],
        ];
        buttonText = 'Acessar meu QR Code / Adicionar ao Wallet';
        break;
      case 'vou_existente':
        title = 'Calma lá, emocionada! 🫣';
        text2 = `Nós vimos que você tentou resgatar aquele benefício novo, mas o sistema barrou porque você já estava na nossa base de dados (você já é VIP por aqui). Esse mimo em especial é pro pessoal mais "novato". Fica de olho nas próximas promos que são a sua cara! 💋`;
        details = [
          ['O que você tentou:', 'Voucher Cadastro Promoção'],
          ['Veredito:', 'Opa! Conta já existente no nosso dark room particular'],
        ];
        buttonText = 'Chorar as pitangas no WhatsApp';
        break;
      case 'vou_vence':
        title = 'Última chance de dar aquele uso... 🍆🚨';
        text2 = `Bebê, o seu voucher expira HOJE! E você sabe que a gente não guarda rancor, mas perde a promoção se marcar bobeira. Vem pro RG Bar Club usar seu crédito antes que ele vá pro limbo do esquecimento! Prometemos que a noite vai ser quente. 🔥`;
        details = [
          ['Voucher:', '{{voucher.codigo}}'],
          ['Vencimento:', 'HOJE, sem choro! ({{voucher.validade}})'],
        ];
        buttonText = 'Vou Usar Agora (Me Aguardem!)';
        break;
      case 'mem_inscricao':
        title = 'Agora você é da família RG! 👬🔥';
        text2 = `Inscrição super ativada! Bem-vindo à nossa irmandade de gostosuras. A partir de agora você fica sabendo de tudo em primeira mão, além de receber mimos e promos que a gente só solta pra quem é VIP. Prepara o coração (e o corpão)! 🌶️`;
        details = [
          ['Situação da Boneca:', 'Membro Oficial & Ativa'],
          ['O que esperar:', 'Fervos Inesquecíveis, Nudes (mentira, são cupons) e Muita Diversão!'],
        ];
        buttonText = 'Acessar Portal do Cliente';
        break;
      default:
        title = `Vem Fervê-la: {{evento.nome}} 👅`;
        text2 = `As portas já vão abrir pra muita diversão e liberdade! Vem de peito aberto (literalmente). O fervo já vai começar, só falta você.`;
        details = [
          ['Horário Quente:', '{{evento.horario_inicio}}'],
          ['Para as VIPADAS:', 'Acesso Imediato'],
          ['Onde o pau come:', '{{evento.local}}'],
        ];
        buttonText = 'Partiu Fervo!';
    }

    return { title, text1, text2, details, buttonText };
  };

  const templateContent = getTemplateContent();

  return (
    <div className="bg-[#0A0A0A] border border-white/10 flex flex-col h-[800px] animate-in slide-in-from-bottom-8">
      {/* Header */}
      <div className="flex justify-between items-center p-4 border-b border-white/10 shrink-0 bg-black/50">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> RETORNAR</button>
          <div>
            <h3 className="font-oswald text-lg text-white uppercase tracking-widest leading-tight">{flowName}</h3>
            <span className="text-xs text-[#ff4d00] font-barlow">Editando Fluxo #{flowId}</span>
          </div>
        </div>
        <div className="flex bg-black border border-white/10 p-1 rounded">
          <button 
            onClick={() => setActiveTab('config')}
            className={`px-4 py-1.5 text-xs font-oswald uppercase tracking-widest rounded transition-colors ${activeTab === 'config' ? 'bg-[#ff4d00] text-black' : 'text-gray-400 hover:text-white'}`}
          >
            1. Regras do Gatilho
          </button>
          <button 
            onClick={() => setActiveTab('editor')}
            className={`px-4 py-1.5 text-xs font-oswald uppercase tracking-widest rounded transition-colors ${activeTab === 'editor' ? 'bg-[#ff4d00] text-black' : 'text-gray-400 hover:text-white'}`}
          >
            2. Editor / Design
          </button>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleTestEmail}
            disabled={testingEmail}
            className="border border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black transition-colors px-4 py-2 font-barlow tracking-widest text-sm uppercase font-bold disabled:opacity-50"
          >
            {testingEmail ? 'ENVIANDO TESTE...' : 'Testar Envio'}
          </button>
          <button onClick={handleSave} className="border border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black transition-colors px-4 py-2 font-barlow tracking-widest text-sm uppercase font-bold">
             Salvar e Ativar
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        
        {activeTab === 'config' ? (
           <div className="flex-1 p-8 overflow-y-auto max-w-4xl mx-auto w-full">
               <h2 className="font-oswald md:font-alfa font-bold text-2xl mb-8 border-b border-white/10 pb-4">Regras de Automação</h2>
               
               <div className="space-y-8">
                  <div>
                    <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Condição Inicial (Gatilho)</label>
                    <div className="space-y-3">
                      <select 
                        value={triggerType} 
                        onChange={(e) => setTriggerType(e.target.value)}
                        className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"
                      >
                         <option value="default">Pré-selecionado pelo sistema (Fixo para este fluxo)</option>
                         <option value="tag_added">Quando a Tag for Adicionada no CRM</option>
                         <option value="tag_removed">Quando a Tag for Removida no CRM</option>
                      </select>

                      {triggerType !== 'default' && (
                        <div className="animate-in fade-in slide-in-from-top-2 p-4 border border-white/10 bg-[#111] rounded mt-2">
                           <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest text-[#ff4d00]">Ação via Tag no CRM</label>
                           <select 
                             value={triggerTag} 
                             onChange={(e) => setTriggerTag(e.target.value)}
                             className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"
                           >
                              <option value="">-- Selecione uma Tag --</option>
                              {tagOptions.map(tag => (
                                <option key={tag} value={tag}>{tag}</option>
                              ))}
                           </select>
                           {!tagOptions.length && (
                             <p className="text-xs text-rose-500 mt-2 font-barlow">Nenhuma tag encontrada no CRM. Cadastre-as primeiro no menu Clientes do grupo Operações.</p>
                           )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Tempo de Espera</label>
                    <select 
                      value={waitTime}
                      onChange={e => setWaitTime(e.target.value)}
                      className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow"
                    >
                       <option value="Imediatamente">Imediatamente</option>
                       <option value="2 horas depois">2 horas depois</option>
                       <option value="24 horas depois">24 horas depois</option>
                       <option value="1 hora antes do evento">1 hora antes do evento</option>
                       <option value="10 horas após término">10 horas após término</option>
                       <option value="Outro (Personalizado)">Outro (Personalizado)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Restrições (Opcional)</label>
                    <div className="space-y-3">
                       <label className="flex items-center gap-3 text-sm font-barlow"><input type="checkbox" className="w-4 h-4 accent-[#ff4d00]" /> Não enviar se contato optou por não receber MKT</label>
                       <label className="flex items-center gap-3 text-sm font-barlow"><input type="checkbox" className="w-4 h-4 accent-[#ff4d00]" defaultChecked/> Não enviar se já tiver recebido este fluxo nos últimos 7 dias</label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Assunto do E-mail</label>
                    <input 
                      type="text" 
                      value={emailSubject}
                      onChange={e => setEmailSubject(e.target.value)}
                      className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow" 
                      placeholder="Ex: Informações Importantes - {{evento.nome}}" 
                    />
                    <p className="text-xs text-gray-500 mt-2">Dica: Use {"{{variaveis}}"} para tornar o assunto dinâmico.</p>
                  </div>
               </div>
           </div>
        ) : (
           <div className="flex-1 flex overflow-hidden">
               {/* Sidebar Components */}
               <div className="w-64 bg-black/80 border-r border-white/10 flex flex-col p-4 overflow-y-auto shrink-0">
                  <h4 className="font-oswald text-xs uppercase tracking-widest text-gray-500 mb-4">Blocos (Arraste)</h4>
                  <div className="grid grid-cols-2 gap-2 mb-8">
                     <BlockItem icon="text-t" label="Texto" />
                     <BlockItem icon="image" label="Imagem" />
                     <BlockItem icon="hand-pointing" label="Botão" />
                     <BlockItem icon="minus" label="Divisor" />
                     <BlockItem icon="calendar" label="Eventos" />
                     <BlockItem icon="shopping-cart" label="Loja" />
                     <BlockItem icon="receipt" label="Resumo" />
                     <BlockItem icon="code" label="HTML" />
                  </div>

                  <h4 className="font-oswald text-xs uppercase tracking-widest text-gray-500 mb-4 pt-4 border-t border-white/10">Variáveis Dinâmicas</h4>
                  <div className="space-y-2">
                     <VarItem label="Cliente" vars={["{{cliente.nome}}", "{{cliente.email}}", "{{cliente.cpf}}"]} />
                     <VarItem label="Evento" vars={["{{evento.nome}}", "{{evento.data}}", "{{evento.link}}"]} />
                     <VarItem label="Compra/Resumo" vars={["{{compra.codigo}}", "{{compra.valor_total}}", "{{compra.itens}}"]} />
                     <VarItem label="Sistema" vars={["{{empresa.logo}}", "{{link.descadastro}}"]} />
                  </div>
               </div>

               <div className="flex-1 bg-[#1a1a1a] p-8 overflow-y-auto flex justify-center custom-scrollbar">
                {/* Canvas Editor */}
                <div className="bg-[#0A0A0A] border border-white/10 w-full max-w-[600px] min-h-[600px] shadow-2xl relative group pb-10">
                   {/* Overlay mock builder */}
                   <div className="absolute top-0 right-0 left-0 bg-[#ff4d00] text-black p-2 text-center font-oswald text-xs uppercase tracking-widest select-none z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                      Área de Edição Visual (Padrão RG Bar Club)
                   </div>
                   
                   <div className="p-8 text-white font-sans space-y-8 mt-4">
                      {/* Logo Header */}
                      <div className="text-center pb-6 border-b border-white/10 relative group/logo cursor-pointer">
                         <img src="https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png" alt="RG Bar Club" className="h-16 mx-auto mb-2" />
                         <div className="absolute inset-0 bg-black/80 text-white font-oswald text-xs uppercase flex items-center justify-center opacity-0 group-hover/logo:opacity-100 transition-opacity">Editar Logo Cabeçalho</div>
                      </div>

                      <div className="text-center">
                         <h1 className="text-2xl font-bold font-oswald text-[#ff4d00] uppercase tracking-wider">{templateContent.title}</h1>
                      </div>

                      {/* Text Box */}
                      <div className="space-y-4 text-gray-300 leading-relaxed border border-transparent hover:border-white/10 p-4 rounded cursor-text relative group/text text-sm">
                         <div className="absolute -top-3 -right-3 bg-white/10 text-white p-2 rounded-full opacity-0 group-hover/text:opacity-100 transition-opacity"><i className="ph ph-pencil-simple p-1"></i></div>
                         <p dangerouslySetInnerHTML={{ __html: templateContent.text1 }}></p>
                         <p>{templateContent.text2}</p>
                      </div>

                      {/* Detail Box */}
                      <div className="bg-[#111111] p-6 rounded border border-white/5 hover:border-[#ff4d00]/50 transition-colors cursor-pointer relative group/box">
                         <div className="absolute -top-3 -right-3 bg-[#ff4d00] text-black p-2 rounded-full opacity-0 group-hover/box:opacity-100 transition-opacity"><i className="ph ph-pencil-simple p-1"></i></div>
                         <ul className="space-y-3 text-sm text-gray-400 font-barlow">
                           {templateContent.details.map((detail, idx) => (
                             <li key={idx} className={`flex justify-between ${idx !== templateContent.details.length - 1 ? 'border-b border-white/5 pb-2' : ''}`}>
                                <span>{detail[0]}</span> <strong className="text-white">{detail[1]}</strong>
                             </li>
                           ))}
                         </ul>
                      </div>

                      {/* Button */}
                      <div className="text-center pt-4 relative group/btn cursor-pointer">
                         <div className="absolute -top-3 -right-3 bg-green-500 text-white p-2 rounded-full opacity-0 group-hover/btn:opacity-100 z-10 transition-opacity"><i className="ph ph-pencil-simple p-1"></i></div>
                         <a href="#" className="inline-block bg-[#ff4d00] text-black px-10 py-3 font-oswald font-bold uppercase tracking-widest text-sm hover:scale-105 transition-transform">
                            {templateContent.buttonText}
                         </a>
                      </div>
                      
                      {/* Standard Footer */}
                      <div className="border-t border-white/10 pt-8 mt-12 text-center text-xs text-gray-500 font-barlow space-y-2">
                         <p className="uppercase font-oswald text-gray-400 tracking-widest">RG Bar Club</p>
                         <p>RUA RIO GRANDE, 33 - VILA MARIANA | SP (PRÓXIMO METRÔ ANA ROSA)</p>
                         <p>WhatsApp: (11) 92525-6659 | rgbarclubx@gmail.com | rgbarclub.com.br</p>
                         
                         <div className="flex gap-4 justify-center py-4 text-gray-400">
                             <a href="https://wa.me/5511925256659" target="_blank" rel="noreferrer" className="hover:text-[#25D366] transition-colors"><i className="ph-fill ph-whatsapp-logo text-2xl"></i></a>
                             <a href="https://www.instagram.com/rgbarclubx" target="_blank" rel="noreferrer" className="hover:text-[#E1306C] transition-colors"><i className="ph-fill ph-instagram-logo text-2xl"></i></a>
                             <a href="https://x.com/rgbarclub" target="_blank" rel="noreferrer" className="hover:text-white transition-colors"><i className="ph-fill ph-twitter-logo text-2xl"></i></a>
                             <a href="https://www.facebook.com/rgbarclubx" target="_blank" rel="noreferrer" className="hover:text-[#4267B2] transition-colors"><i className="ph-fill ph-facebook-logo text-2xl"></i></a>
                         </div>

                         <div className="pt-6 pb-2">
                            <a href="#" className="inline-block border border-white/10 text-gray-400 px-4 py-2 hover:bg-white/5 hover:text-white transition-colors uppercase font-oswald tracking-widest text-[10px]">
                               Cancelar Inscrição (Descadastrar)
                            </a>
                         </div>
                         <p className="text-[10px] text-gray-600 mt-2">
                            Ao clicar, a tag <strong className="text-rose-500">DESCADASTRADO</strong> será incluída no seu CRM e não enviaremos mais comunicados deste fluxo.
                         </p>
                      </div>
                   </div>
                </div>
             </div>
           </div>
        )}
      </div>
    </div>
  );
}

function BlockItem({ icon, label }: { icon: string, label: string }) {
  return (
    <div className="bg-white/5 border border-white/10 p-3 rounded flex flex-col items-center justify-center gap-2 cursor-grab hover:bg-white/10 hover:border-[#ff4d00] transition-colors">
       <i className={`ph ph-${icon} text-xl text-gray-300`}></i>
       <span className="text-[10px] uppercase font-oswald tracking-widest text-gray-400">{label}</span>
    </div>
  );
}

function VarItem({ label, vars }: { label: string, vars: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white/5 border border-white/10 rounded overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full text-left p-2 flex justify-between items-center text-xs font-oswald uppercase tracking-widest text-gray-300 hover:bg-white/5">
        {label} <i className={`ph ph-caret-${open ? 'up' : 'down'}`}></i>
      </button>
      {open && (
        <div className="p-2 bg-black/50 space-y-1">
          {vars.map(v => (
            <div key={v} className="bg-black border border-white/5 p-1.5 text-[10px] font-mono text-[#ff4d00] cursor-copy hover:border-[#ff4d00]/50 relative group">
               {v}
               <span className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 text-white"><i className="ph ph-copy"></i></span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
