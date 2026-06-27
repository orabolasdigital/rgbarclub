import nodemailer from "nodemailer";
import * as fs from "fs";

// Tabela de fluxos mockada para cruzar IDs com Nomes e Categorias
const FLOWS_MOCK: Record<string, { id: string, name: string, desc: string }[]> = {
  Eventos: [
    { id: 'ev_interesse', name: 'Interesse (Carrinho Abandonado)', desc: 'Gatilho: Cliente não conclui o pagamento | Título: [RG] Não seja tímido - {evento}' },
    { id: 'ev_aprovada', name: 'Compra Aprovada', desc: 'Gatilho: Pagamento aprovado | Título: [RG] Ingresso Comprado! - {evento}' },
    { id: 'ev_abertura', name: 'Abertura Evento', desc: 'Gatilho: 1 hora antes | Título: [RG] Você vem né? - {evento}' },
    { id: 'ev_mudanca', name: 'Mudança Evento', desc: 'Gatilho: Edição de informação | Título: [RG] Tivemos mudanças! - {evento}' },
    { id: 'ev_avaliacao', name: 'Avaliação Evento', desc: 'Gatilho: 6 horas após o fim | Título: [RG] Gostou safadinho? - {evento}' },
  ],
  Agendamentos: [
    { id: 'age_solicita', name: 'Solicitação Agendamento', desc: 'Gatilho: Preenche formulário | Título: [RG] Agendamento Solicitado - {tipo}' },
    { id: 'age_confirma', name: 'Confirmação Agendamento', desc: 'Gatilho: 2 horas antes | Título: [RG] Confirmação do Agendamento - {tipo}' },
    { id: 'age_avaliacao', name: 'Avaliação Agendamento', desc: 'Gatilho: 12 horas depois | Título: [RG] O que Achou? - {tipo}' },
  ],
  Loja: [
    { id: 'loj_abandono', name: 'Interesse (Carrinho Abandonado)', desc: 'Gatilho: Não conclui a compra | Título: [RG] Não seja tímido - {produto}' },
    { id: 'loj_aprovada', name: 'Compra Aprovada', desc: 'Gatilho: Pagamento aprovado | Título: [RG] Compra Aprovada - {produto}' },
    { id: 'loj_avaliacao', name: 'Avaliação', desc: 'Gatilho: 3 horas após prazo | Título: [RG] Gostou safadinho? - {produto}' },
  ],
  Balcão: [
    { id: 'pdv_cadastro', name: 'Cadastro Cliente', desc: 'Gatilho: Cadastrado pela primeira vez no pdv | Título: [RG] Entrada Liberada! - {evento}' },
    { id: 'pdv_fechamento', name: 'Fechamento Cliente', desc: 'Gatilho: Comanda fechada | Título: [RG] Seu Consumo - {evento}' },
    { id: 'pdv_fatura', name: 'Relatório Diário', desc: 'Gatilho: Caixa fechado | Título: [RG] Fechamento Caixa - {data}' },
    { id: 'pdv_estoque', name: 'Estoque Diário', desc: 'Gatilho: Caixa fechado e atualizado | Título: [RG] Estoque Atualizado - {data}' },
  ],
  Membros: [
    { id: 'mem_inscricao', name: 'Inscrição', desc: 'Gatilho: Login no site | Título: [RG] Bem Vindo! - {data}' },
    { id: 'mem_bonus', name: 'Pontos Atualização', desc: 'Gatilho: Compra aprovada | Título: [RG] Você pontuou! - Voucher Fidelidade' },
    { id: 'not_resgate_vip', name: 'Pontos Resgate', desc: 'Gatilho: Meta atingida | Título: [RG] Resgate Seu VIP! - Voucher Fidelidade' },
    { id: 'vou_cadastro', name: 'Voucher Cadastro', desc: 'Gatilho: Cadastro 1ª vez aprovado | Título: [RG] Voucher 1ª Vez - R$30 Consuma até (data)' },
    { id: 'vou_existente', name: 'Voucher Existente', desc: 'Gatilho: Cadastro não aprovado | Título: [RG] Safadinho, você já tem cadastro!' },
    { id: 'vou_vence', name: 'Voucher Vencimento', desc: 'Gatilho: 1 dia antes | Título: [RG] Seu Voucher R$30 Consuma vence (data)' },
    { id: 'vou_resgate', name: 'Voucher Resgate', desc: 'Gatilho: 90 dias após | Título: [RG] Seu Voucher R$30 Tá te esperando' },
    { id: 'not_news', name: 'Newsletter', desc: 'Gatilho: Seg/Ter p/ 800 clientes | Título: [RG] Eventos da Semana DD/MM até DD/MM' },
    { id: 'not_blog', name: 'Blog', desc: 'Gatilho: Mensal 1ª quarta | Título: [RG] Curiosidade {título do texto do blog}' },
  ],
  Notificações: [
    { id: 'n_ingresso', name: 'Novo Ingresso Comprado', desc: 'Gatilho: Pagamento aprovado | Título: NOVO Ingresso Comprado - {evento}' },
    { id: 'n_agendamento', name: 'Novo Agendamento', desc: 'Gatilho: Feito agendamento | Título: NOVO Agendamento Solicitado - {tipo}' },
    { id: 'n_whatsapp', name: 'Novo Whatsapp', desc: 'Gatilho: Preenche formulário | Título: NOVO Whatsapp Enviado - {assunto}' },
    { id: 'n_loja', name: 'Nova Compra', desc: 'Gatilho: Pagamento aprovado | Título: NOVO Compra Feita - {produto}' },
  ]
};

function getTemplateContent(flowId: string) {
  let title = '';
  let text1 = `Fala <strong>Cristiano</strong>, seu gostoso! 🔥`;
  let text2 = '';
  let details: string[][] = [];
  let buttonText = 'Acessar Link';

  switch (flowId) {
    case 'ev_interesse':
      title = 'Seu carrinho tá pegando fogo! 🔥';
      text2 = `A gente percebeu que você começou, mas não finalizou a compra! 👀 Nossos ingressos estão esgotando mais rápido que água no deserto. Bora garantir sua vaga nessa safadeza antes que fique de fora?`;
      details = [
        ['Evento:', 'Fervo do Fim de Semana'],
        ['Status da Fervida:', 'Aguardando Pagamento'],
      ];
      buttonText = 'Finalizar Compra / Reserva';
      break;
    case 'ev_aprovada':
      title = 'Vem com tudo! Compra Aprovada 💳✨';
      text2 = `Tudo certinho, amore! Sua reserva/compra foi aprovada e já estamos ansiosos pra te ver. Prepare-se para uma experiência deliciosa e inesquecível no RG Bar Club! 😈💦\n\nAbaixo os detalhes da sua compra, confira com atenção. E não se esqueça: somos um clube naturista, roupas são opcionais (e dispensáveis). Temos chapelaria/armários esperando por você.`;
      details = [
        ['Pedido:', 'RG-98242-TX'],
        ['Evento:', 'Festa Especial RG Club'],
        ['Investimento no Prazer:', 'R$ 80,00'],
      ];
      buttonText = 'Ver Meu Ingresso/QR Code';
      break;
    case 'ev_abertura':
      title = 'Estamos te esperando, safadinho. 🥵';
      text2 = `O fervo já vai começar e as catracas estão prontas pra você, bebê! Chegue cedinho pra aproveitar cada segundo.\n\nLembrando das regras de ouro:\n✨ Leve seu voucher com QR code.\n✨ Somos um clube naturista! Temos armários pra você deixar as roupas de lado e curtir bem à vontade.\n✨ Respeite o espaço e os coleguinhas.\n\nVem pro RG! 👅`;
      details = [
        ['Abertura da Casa:', '22:00h'],
        ['Acesso Vipado:', 'Pista livre pra VIPS'],
        ['Nosso QG:', 'Rua Rio Grande, 33 - Vila Mariana'],
      ];
      buttonText = 'Pegar meu Convite';
      break;
    case 'ev_mudanca':
      title = 'Babado forte: Mudança de Planos 📢';
      text2 = `Opa! Tivemos uma pequena mudança nos planos pro nosso encontro. Confere aqui as novidades na data, horário ou lineup, pra ninguém ficar perdido no rolê. Fica tranquilo que a safadeza continua a mesma! 😉`;
      details = [
        ['Qual é o fervo:', 'Noite de Fetiche'],
        ['Nova Data/Hora:', 'Próximo Sábado às 23h'],
      ];
      buttonText = 'Entender o Babado';
      break;
    case 'ev_avaliacao':
      title = 'E aí, gozou... ops, gostou? 💦';
      text2 = `Foi uma delícia ter você com a gente no último evento. Queremos saber se você se divertiu, entregou tudo e aproveitou cada cantinho. Conta pra gente rapidinho como foi a sua experiência? Seu feedback deixa nossa noite ainda mais gostosa! 🌶️`;
      details = [
        ['Evento Avaliado:', 'Festa das Cores'],
        ['Tempo Estimado:', 'Apenas uma rapidinha (1 min)'],
      ];
      buttonText = 'Avaliar Agora';
      break;
    case 'age_solicita':
      title = 'Temos o espaço ideal pra você! 🥂';
      text2 = `Recebemos sua solicitação de agendamento e já estamos vendo tudo pra fazer seu evento brilhar! Nossa equipe vai checar a agenda e logo menos chamamos você no zap. Prepara! ✨`;
      details = [
        ['Data Desejada:', '30/06/2026'],
        ['Horário:', '19:00'],
      ];
      buttonText = 'Chamar a Gente no Zap 📱';
      break;
    case 'age_confirma':
      title = 'Tudo no esquema, lindão! 🔑';
      text2 = `Tá tudo pronto pra você brilhar e ser a dona do pedaço! Já deixamos o espaço no esquema maravilhoso que combinamos. Vai ser babado! 💃🏽✨`;
      details = [
        ['Chegada Confirmada:', '19:00h'],
        ['Nosso Anjo da Guarda:', 'Suporte disponível no Local'],
      ];
      buttonText = 'Revisar os Combinados';
      break;
    case 'age_avaliacao':
      title = 'Deu bom o seu agendamento? 🎤';
      text2 = `Esperamos que seu fervo particular tenha sido tudo e mais um pouco! Foi gostoso usar nosso espaço? Conta pra gente os bastidores ou se precisamos melhorar algo! 😈`;
      details = [
        ['Sua Data:', '30/06/2026'],
      ];
      buttonText = 'Dar a Nota pro Local';
      break;
    case 'loj_aprovada':
      title = 'Vem presentinho por aí! 🛍️✨';
      text2 = `Dinheirinho na conta, amore! Seu pagamento foi confirmadíssimo. Nossos boys já estão separando suas coisinhas e logo mais enviamos, pra você carregar a vibe gostosa do RG por aí. 😈😎`;
      details = [
        ['Nº do Pedido:', 'LOJA-91823'],
        ['Status do Corre:', 'Pagamento Aprovado - Em Separação'],
        ['Modo de Envio:', 'Retirada no Clube'],
      ];
      buttonText = 'Rastrear a Encomenda';
      break;
    case 'loj_abandono':
      title = 'Quem larga carrinho é supermercado! 🛒👀';
      text2 = `Notamos que você deixou alguns mimos na sacola e foi embora. Tá louca? Nosso estoque é concorrido e as peças exclusivas evaporam mais rápido que poppers! Volta lá e garante antes que outra t-girl leve! 💅`;
      details = [
        ['Esquecidos no Churrasco:', 'Cueca Slip Preta, Boné RG Club'],
        ['Prazo pra não perder:', 'Até durarem os estoques'],
      ];
      buttonText = 'Finalizar o Carrinho Agora';
      break;
    case 'loj_avaliacao':
      title = 'Chegou no Capricho? 📦🍆';
      text2 = `Opa! Nossos radares dizem que suas comprinhas chegaram. Já abriu? Já vestiu? Gostou? A gente adoraria receber uma foto de você usando (🥵)... brinks (ou não)! Mas conta pra gente lá na loja o que achou!`;
      details = [
        ['Pedido Babado:', 'LOJA-91823'],
        ['Local da Entrega:', 'Vila Mariana - SP'],
      ];
      buttonText = 'Avaliar as Peças';
      break;
    case 'pdv_cadastro':
      title = 'Bem-vindo(a) ao CRM do RG Bar Club';
      text2 = `Seu cadastro acaba de ser ativado conosco no balcão/entrada. Como parte da nossa rede, você fica sabendo dos eventos em primeira mão e pode receber mimos exclusivos.`;
      details = [
        ['Sua Situação:', 'Cadastro Ativo'],
        ['Vantagens:', 'Mimos surpresas e prioridade'],
      ];
      buttonText = 'Acessar a Área de Clientes';
      break;
    case 'pdv_fechamento':
      title = 'Resumo da sua Visita';
      text2 = `Obrigado por curtir a noite com o RG Bar Club! Abaixo está o resumo eletrônico prático e discreto da sua consumação. Estamos te esperando novamente!`;
      details = [
        ['Data da Visita:', '27/06/2026'],
        ['Consumo Total:', 'R$ 120,00'],
      ];
      buttonText = 'Baixar Nota Recibo / Avaliar';
      break;
    case 'pdv_fatura':
      title = 'Fechamento Diário - Caixa';
      text1 = `Olá <strong>Equipe Admin / Sócio</strong>,`;
      text2 = `Este é o relatório resumido após o fechamento diário do(s) ponto(s) de venda (PDV).`;
      details = [
        ['Data Operação:', '27/06/2026'],
        ['Total Faturado:', 'R$ 5.430,00'],
        ['Movimentações:', '45 comadas'],
      ];
      buttonText = 'Acessar Painel / Dashboard Admin';
      break;
    case 'pdv_estoque':
      title = 'Alerta: Estoque Baixo';
      text1 = `Atenção <strong>Equipe Administrativa</strong>,`;
      text2 = `O sistema de PDV identificou produtos operando muito abaixo do limite mínimo de segurança, ou produtos que podem faltar para a operação de hoje.`;
      details = [
        ['Itens em Alerta:', 'Cerveja Long Neck Heineken, Energético Monster'],
        ['Prioridade:', 'Alta / Reposição Sugerida'],
      ];
      buttonText = 'Ver Detalhes do Estoque';
      break;
    case 'vou_cadastro':
      title = 'Tá com sede? O seu voucher chegou! 🎟️💦';
      text2 = `Seu mimo exclusivo tá na mão! Guarde esse e-mail e apresente o QR code no caixa ou entrada. Aproveite bem porque a gente sabe que você gosta de ser mimada. 💅✨`;
      details = [
        ['Mimo / Crédito:', 'R$ 30,00'],
        ['Código do Fervo:', 'NEW-30-RG'],
        ['Expira em (Correeee!):', '10/07/2026'],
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
        ['Voucher:', 'NEW-30-RG'],
        ['Vencimento:', 'HOJE, sem choro! (27/06/2026)'],
      ];
      buttonText = 'Vou Usar Agora (Me Aguardem!)';
      break;
    case 'vou_resgate':
      title = 'Seu Voucher R$30 Tá te esperando';
      text2 = `Bebê, faz tempo que você não nos visita no clube. Por isso preparamos um voucher de R$ 30 de crédito para consumir como quiser no bar ou bilheteria. Vem se divertir no RG! 👅`;
      details = [
        ['Voucher:', 'VOLTA-RG-30'],
        ['Valor:', 'R$ 30,00'],
      ];
      buttonText = 'Ver meu Voucher';
      break;
    case 'mem_inscricao':
      title = 'Agora você é da família RG! 👬🔥';
      text2 = `Inscrição super ativada! Bem-vindo à nossa irmandade de gostosuras. A partir de agora você fica sabendo de tudo em primeira mão, além de receber mimos e promos que a gente só solta pra quem é VIP. Prepara o coração (e o corpão)! 🌶️`;
      details = [
        ['Situação da Boneca:', 'Membro Oficial & Ativa'],
        ['O que esperar:', 'Fervos Inesquecíveis, Cupons e Muita Diversão!'],
      ];
      buttonText = 'Acessar Portal do Cliente';
      break;
    case 'mem_bonus':
      title = 'Você pontuou! - Voucher Fidelidade';
      text2 = `Parabéns! Sua compra foi computada no nosso sistema de fidelidade e você acabou de ganhar pontos de bônus! Continue curtindo para resgatar ingressos e vips grátis.`;
      details = [
        ['Pontos Ganhos:', '50 pontos'],
        ['Saldo Atual:', '250 pontos'],
      ];
      buttonText = 'Ver Meu Extrato de Pontos';
      break;
    case 'not_resgate_vip':
      title = 'Resgate Seu VIP! - Voucher Fidelidade';
      text2 = `Incrível! Você atingiu a meta de pontos e já pode resgatar um convite VIP inteiramente gratuito para o próximo evento!`;
      details = [
        ['Voucher Disponível:', 'VIP-FIDE-892'],
        ['Meta Atingida:', '200 pontos'],
      ];
      buttonText = 'Resgatar Meu VIP';
      break;
    case 'not_news':
      title = 'Newsletter Semanal - RG Bar Club';
      text2 = `Confira a programação completa dos eventos mais quentes de São Paulo que preparamos para você esta semana! Garanta seu ingresso antecipado mais barato.`;
      details = [
        ['Eventos:', 'Quarta-feira (Fetish), Sexta-feira (Naturista), Sábado (Pop & Bear)'],
      ];
      buttonText = 'Garantir Meus Ingressos';
      break;
    case 'not_blog':
      title = 'Curiosidade do Mês: RG Blog';
      text2 = `Lançamos uma nova postagem no nosso blog oficial que fala sobre a história e curiosidades do naturismo e cultura fetish. Vem conferir!`;
      details = [
        ['Texto:', 'Naturismo urbano: liberdade e desinibição no coração de SP'],
      ];
      buttonText = 'Ler Post Completo';
      break;
    case 'n_ingresso':
      title = 'Notificação Interna: Novo Ingresso Comprado';
      text1 = `Olá <strong>Equipe Admin</strong>,`;
      text2 = `Um novo ingresso foi vendido e o pagamento já foi aprovado.`;
      details = [
        ['Cliente:', 'Cristiano Garcia'],
        ['Item:', 'Ingresso Pista - Festa Bear'],
        ['Valor:', 'R$ 60,00'],
      ];
      buttonText = 'Ver Pedido no Painel';
      break;
    case 'n_agendamento':
      title = 'Notificação Interna: Novo Agendamento Solicitado';
      text1 = `Olá <strong>Equipe Admin</strong>,`;
      text2 = `Um novo cliente solicitou agendamento de serviço.`;
      details = [
        ['Cliente:', 'Cristiano Garcia'],
        ['Serviço:', 'Massagem Tântrica'],
        ['Horário:', '29/06 às 15:00'],
      ];
      buttonText = 'Ver Agendamentos';
      break;
    case 'n_whatsapp':
      title = 'Notificação Interna: Mensagem de Whatsapp Enviada';
      text1 = `Olá <strong>Equipe Admin</strong>,`;
      text2 = `Uma nova automação disparou uma notificação para o cliente via WhatsApp.`;
      details = [
        ['Cliente:', 'Cristiano Garcia'],
        ['Mensagem:', 'Confirmação de ingresso gerado no sistema.'],
      ];
      buttonText = 'Ver Logs de Disparo';
      break;
    case 'n_loja':
      title = 'Notificação Interna: Nova Compra Feita na Loja';
      text1 = `Olá <strong>Equipe Admin</strong>,`;
      text2 = `Uma nova compra de produto físico foi aprovada na nossa loja online.`;
      details = [
        ['Cliente:', 'Cristiano Garcia'],
        ['Produtos:', 'Lubrificante Íntimo, Máscara couro fetish'],
        ['Total:', 'R$ 145,00'],
      ];
      buttonText = 'Ver Vendas da Loja';
      break;
    default:
      title = `Vem Fervê-la! 👅`;
      text2 = `As portas já vão abrir pra muita diversão e liberdade! Vem de peito aberto. O fervo já vai começar, só falta você.`;
      details = [
        ['Horário Quente:', '22:00h'],
        ['Para as VIPADAS:', 'Acesso Imediato'],
      ];
      buttonText = 'Partiu Fervo!';
  }

  return { title, text1, text2, details, buttonText };
}

function buildEmailHtml(flowId: string) {
  const { title, text1, text2, details, buttonText } = getTemplateContent(flowId);
  
  let detailsHtml = "";
  for (const detail of details) {
    detailsHtml += `
      <tr style="border-bottom: 1px solid rgba(255, 255, 255, 0.05);">
        <td style="padding: 10px 0; color: #a3a3a3; font-size: 14px;">${detail[0]}</td>
        <td style="padding: 10px 0; color: #ffffff; text-align: right; font-weight: bold; font-size: 14px;">${detail[1]}</td>
      </tr>
    `;
  }

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${title}</title>
    </head>
    <body style="background-color: #1a1a1a; margin: 0; padding: 40px 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #0A0A0A; border: 1px solid rgba(255, 255, 255, 0.1); box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
        
        <!-- Header Logo -->
        <div style="text-align: center; padding: 30px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); background-color: rgba(0,0,0,0.5);">
          <img src="https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png" alt="RG Bar Club" style="height: 64px; margin: 0 auto;" />
        </div>
        
        <!-- Body Content -->
        <div style="padding: 40px 30px; text-align: left;">
          <h1 style="color: #ff4d00; font-size: 24px; margin-top: 0; margin-bottom: 25px; text-transform: uppercase; letter-spacing: 1px; font-weight: bold; text-align: center;">
            ${title}
          </h1>
          
          <div style="color: #e5e5e5; font-size: 15px; line-height: 1.6; margin-bottom: 30px;">
            <p style="margin-top: 0;">${text1}</p>
            <p style="white-space: pre-line;">${text2}</p>
          </div>
          
          <!-- Details Box -->
          <div style="background-color: #111111; padding: 25px; border-radius: 4px; border: 1px solid rgba(255, 255, 255, 0.05); margin-bottom: 30px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tbody>
                ${detailsHtml}
              </tbody>
            </table>
          </div>
          
          <!-- Call To Action Button -->
          <div style="text-align: center; padding-top: 10px; padding-bottom: 10px;">
            <a href="https://rgbarclub.com.br" style="display: inline-block; background-color: #ff4d00; color: #000000; padding: 14px 35px; font-size: 14px; font-weight: bold; text-decoration: none; text-transform: uppercase; letter-spacing: 2px; transition: transform 0.2s;">
              ${buttonText}
            </a>
          </div>
        </div>
        
        <!-- Footer -->
        <div style="border-top: 1px solid rgba(255, 255, 255, 0.1); padding: 40px 30px; text-align: center; font-size: 12px; color: #737373; line-height: 1.8;">
          <p style="text-transform: uppercase; color: #a3a3a3; font-weight: bold; letter-spacing: 1px; margin-top: 0;">RG Bar Club</p>
          <p style="margin: 5px 0;">RUA RIO GRANDE, 33 - VILA MARIANA | SP (PRÓXIMO METRÔ ANA ROSA)</p>
          <p style="margin: 5px 0;">WhatsApp: (11) 92525-6659 | rgbarclubx@gmail.com | rgbarclub.com.br</p>
          
          <div style="margin: 20px 0;">
            <a href="https://wa.me/5511925256659" style="color: #25D366; text-decoration: none; margin: 0 10px; font-weight: bold;">WhatsApp</a>
            <a href="https://www.instagram.com/rgbarclubx" style="color: #E1306C; text-decoration: none; margin: 0 10px; font-weight: bold;">Instagram</a>
            <a href="https://x.com/rgbarclub" style="color: #ffffff; text-decoration: none; margin: 0 10px; font-weight: bold;">Twitter</a>
          </div>
          
          <div style="padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.05);">
            <p style="margin-bottom: 5px;">Este é um e-mail de teste enviado para homologação do fluxo de automação: <strong>${flowId}</strong></p>
            <p style="font-size: 10px; color: #525252; margin: 0;">Para cancelar inscrições futuras de marketing, responda a este e-mail solicitando descadastro.</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
}

async function run() {
  const toEmail = "ocristianogarcia@gmail.com";
  const fromEmail = "rgbarclub33@gmail.com";
  // Fallback SMTP password from code
  const smtpPass = "sdef yjog skpd lvjj";

  console.log("=========================================");
  console.log("INICIANDO TESTE COMPLETO DE AUTOMAÇÕES DE E-MAIL");
  console.log(`Remetente: ${fromEmail}`);
  console.log(`Destinatário: ${toEmail}`);
  console.log("=========================================");

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: fromEmail,
      pass: smtpPass
    }
  });

  // Test connection first
  console.log("Verificando conexão com servidor SMTP do Gmail...");
  try {
    await transporter.verify();
    console.log("✅ Conexão SMTP bem-sucedida!");
  } catch (err: any) {
    console.error("❌ Erro ao conectar ao SMTP do Gmail:", err.message);
    process.exit(1);
  }

  // List of all flows to test
  const results: any[] = [];
  const allFlows: { id: string; name: string; category: string; desc: string }[] = [];

  for (const [category, flows] of Object.entries(FLOWS_MOCK)) {
    for (const flow of flows) {
      allFlows.push({
        id: flow.id,
        name: flow.name,
        category: category,
        desc: flow.desc
      });
    }
  }

  console.log(`\nSerão testados no total ${allFlows.length} fluxos de e-mail.`);
  console.log("Iniciando disparos em sequência para evitar bloqueios de taxa de envio...\n");

  for (let i = 0; i < allFlows.length; i++) {
    const flow = allFlows[i];
    const subjectPrefix = `[TESTE AUTOMAÇÃO] ${flow.name}`;
    const subject = flow.desc.split('|').pop()?.replace('Título:', '').trim()
                      .replace('{evento}', 'Festa Especial')
                      .replace('{produto}', 'Produto RG Club')
                      .replace('{tipo}', 'Serviço')
                      .replace('{data}', '27/06/2026')
                      .replace('{assunto}', 'Suporte') || flow.name;

    const fullSubject = `${subjectPrefix} - ${subject}`;
    const htmlBody = buildEmailHtml(flow.id);

    console.log(`[${i+1}/${allFlows.length}] Enviando fluxo: ${flow.id} ("${flow.name}")`);
    
    try {
      const mailOptions = {
        from: `"RG Bar Club" <${fromEmail}>`,
        to: toEmail,
        subject: fullSubject,
        html: htmlBody
      };

      const info = await transporter.sendMail(mailOptions);
      console.log(`   ✅ Sucesso! MessageId: ${info.messageId}`);
      results.push({
        id: flow.id,
        name: flow.name,
        category: flow.category,
        status: "OK",
        messageId: info.messageId
      });
    } catch (err: any) {
      console.error(`   ❌ Falha ao enviar fluxo ${flow.id}:`, err.message);
      results.push({
        id: flow.id,
        name: flow.name,
        category: flow.category,
        status: "FAIL",
        error: err.message
      });
    }

    // Short sleep of 500ms between sends to avoid rate limit/spam detection
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log("\n=========================================");
  console.log("RELATÓRIO DE DISPAROS DE TESTE:");
  console.log("=========================================");
  
  const okFlows = results.filter(r => r.status === "OK");
  const failedFlows = results.filter(r => r.status === "FAIL");

  console.log(`Total Enviados com Sucesso: ${okFlows.length}`);
  console.log(`Total Falhas: ${failedFlows.length}`);
  console.log("=========================================");
  
  if (failedFlows.length > 0) {
    console.log("\nFLUXOS QUE FALHARAM:");
    for (const f of failedFlows) {
      console.log(`- [${f.category}] ${f.id} (${f.name}): ${f.error}`);
    }
  } else {
    console.log("\n🎉 TODOS OS E-MAILS FORAM ENVIADOS COM SUCESSO!");
  }
  
  // Write result report as a JSON file for logging
  fs.writeFileSync("email_test_report.json", JSON.stringify({
    timestamp: new Date().toISOString(),
    sender: fromEmail,
    recipient: toEmail,
    summary: {
      total: allFlows.length,
      success: okFlows.length,
      failed: failedFlows.length
    },
    details: results
  }, null, 2));

  console.log("\nRelatório salvo em: email_test_report.json");
}

run();
