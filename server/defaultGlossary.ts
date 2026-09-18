export interface WhatsAppGlossaryItem {
  id: string;
  category: 'eventos' | 'regras_dresscode' | 'bar_cardapio' | 'localizacao_horarios' | 'vouchers_ingressos' | 'loja_toys' | 'servicos' | 'geral';
  categoryLabel: string;
  title: string;
  keywords: string[];
  response: string;
  suggestedLinks?: { label: string; url: string }[];
  active: boolean;
  priority?: number;
}

export const DEFAULT_WHATSAPP_GLOSSARY: WhatsAppGlossaryItem[] = [
  // 1. REGRAS & DRESS CODE
  {
    id: "regra-dresscode",
    category: "regras_dresscode",
    categoryLabel: "Regras & Dress Code",
    title: "Dress Code e Roupas Permitidas",
    keywords: [
      "dress code", "dresscode", "que roupa", "ir de roupa", "cueca", "jockstrap", "pelado", 
      "posso ir pelado", "posso ficar pelado", "sunga", "vestimenta", "roupa permitida", 
      "pode entrar de calca", "pode entrar de calça", "precisa tirar a roupa"
    ],
    response: "Fala aí! Aqui é o Rick do RG Club! 👊\n\nO clube funciona no conceito naturista: todo mundo circula de cueca, jockstrap, sunga ou totalmente pelado, usando tênis ou chinelo. Não pode circular de calça, bermuda ou camiseta dentro da casa.\n\nAssim que você chega, ganha a chave do seu armário no vestiário pra trocar de roupa com total privacidade e curtir à vontade! Só em noites temáticas específicas (tipo festa de couro) que o tema é obrigatório.\n\nDá uma olhada nas regras completas se quiser ver mais:",
    suggestedLinks: [
      { label: "Ver Regras da Casa", url: "https://www.rgbarclub.com/regras" }
    ],
    active: true,
    priority: 10
  },
  {
    id: "regra-idade-documento",
    category: "regras_dresscode",
    categoryLabel: "Regras & Dress Code",
    title: "Idade Mínima e Documentação Obrigatória",
    keywords: [
      "idade minima", "idade mínima", "menor de idade", "18 anos", "documento", 
      "rg", "cnh", "documento digital", "print do rg", "precisa levar rg", "identidade", "posso entrar com print"
    ],
    response: "Opa, Rick aqui! 🔞\n\nA entrada é só para maiores de 18 anos!\n\nNa portaria é obrigatório mostrar seu documento original com foto: pode ser RG, CNH, Passaporte físico ou pelo app oficial (como CNH Digital ou e-Título com foto).\n\n⚠️ Atenção: Não aceitamos foto, print de tela nem xerox, beleza?",
    suggestedLinks: [
      { label: "Regras de Entrada", url: "https://www.rgbarclub.com/regras" }
    ],
    active: true,
    priority: 10
  },
  {
    id: "regra-privacidade-celular",
    category: "regras_dresscode",
    categoryLabel: "Regras & Dress Code",
    title: "Privacidade, Celulares e Gravações",
    keywords: [
      "celular", "foto", "pode tirar foto", "filmar", "camera", "câmera", "privacidade", 
      "sigilo", "gravar", "stories", "seguranca", "segurança", "discricao", "discrição"
    ],
    response: "Opa! Rick aqui. Privacidade e sigilo são sagrados no RG! 🔒\n\nNão é permitido tirar foto, filmar nem usar a câmera do celular nas áreas do clube. O celular só pode ser usado na recepção e no vestiário.\n\nAssim todo mundo aproveita e se solta sem nenhuma preocupação!",
    suggestedLinks: [
      { label: "Privacidade e Segurança", url: "https://www.rgbarclub.com/regras" }
    ],
    active: true,
    priority: 9
  },
  {
    id: "regra-armarios-guardavolumes",
    category: "regras_dresscode",
    categoryLabel: "Regras & Dress Code",
    title: "Armários e Guarda-Volumes",
    keywords: [
      "armario", "armário", "guarda volume", "guarda-volumes", "onde guardo as coisas", 
      "mochila", "chave do armario", "toalha", "chinelo", "vestiario", "vestiário"
    ],
    response: "Fala aí! Rick por aqui. 🎒\n\nTodo mundo que entra recebe a chave de um armário no vestiário pra guardar mochila, roupas e pertences com total segurança.\n\nTambém temos toalhas e chinelos pra você ficar confortável. É só manter a chave no pulso enquanto curte o clube!",
    suggestedLinks: [
      { label: "Conheça o Espaço", url: "https://www.rgbarclub.com/sobre" }
    ],
    active: true,
    priority: 8
  },
  {
    id: "regra-consentimento",
    category: "regras_dresscode",
    categoryLabel: "Regras & Dress Code",
    title: "Consentimento e Preservativos",
    keywords: [
      "consentimento", "preservativo", "camisinha", "lubrificante", "gel", 
      "respeito", "limites", "assedio", "assédio", "regras de convivência"
    ],
    response: "Fala aí, Rick aqui! 🤝\n\nNo RG tudo rola na base do consentimento e do respeito mútuo. Não é não, e o espaço de cada um é respeitado sempre.\n\nAlém disso, tem preservativo e lubrificante à vontade espalhados pelo clube pra todo mundo brincar com segurança e liberdade!",
    suggestedLinks: [
      { label: "Regras de Convivência", url: "https://www.rgbarclub.com/regras" }
    ],
    active: true,
    priority: 8
  },

  // 2. LOCALIZAÇÃO, HORÁRIOS & ACESSO
  {
    id: "localizacao-endereco",
    category: "localizacao_horarios",
    categoryLabel: "Localização & Acesso",
    title: "Endereço e Como Chegar",
    keywords: [
      "onde fica", "endereco", "endereço", "localizacao", "localização", "como chegar", 
      "metro", "metrô", "ana rosa", "rua rio grande", "vila mariana", "estacionamento", 
      "uber", "onde é", "qual o endereço"
    ],
    response: "Fala aí! O RG fica bem fácil de chegar e em um ponto super discreto:\n\n📍 Rua Rio Grande, 33 - Vila Mariana (SP)\n🚇 A 8 minutos a pé do Metrô Ana Rosa (Linha Azul e Verde).\n🚗 Dá pra descer de Uber na porta e tem estacionamento pertinho.\n\nQuer ver a rota no mapa?",
    suggestedLinks: [
      { label: "Abrir no Mapa", url: "https://www.rgbarclub.com/localizacao" }
    ],
    active: true,
    priority: 10
  },
  {
    id: "localizacao-horarios",
    category: "localizacao_horarios",
    categoryLabel: "Localização & Acesso",
    title: "Horários de Funcionamento da Casa",
    keywords: [
      "horario", "horário", "que horas abre", "que horas fecha", "dias de funcionamento", 
      "abre que horas", "esta aberto", "está aberto", "quarta", "quinta", "sexta", "sabado", "sábado", "domingo"
    ],
    response: "Fala aí! Rick aqui. O horário depende da festa do dia:\n\nNormalmente abrimos de quinta a sábado e vésperas de feriado, abrindo por volta das 21h ou 22h e indo até de manhãzinha. Aos domingos costumamos ter edições especiais à tarde!\n\nDá uma olhada na nossa agenda pra ver o horário certinho do evento de hoje:",
    suggestedLinks: [
      { label: "Ver Horários na Agenda", url: "https://www.rgbarclub.com/agenda" }
    ],
    active: true,
    priority: 9
  },

  // 3. INGRESSOS, VALORES & VOUCHERS
  {
    id: "ingressos-compra",
    category: "vouchers_ingressos",
    categoryLabel: "Vouchers & Ingressos",
    title: "Como Comprar Ingressos e Valores",
    keywords: [
      "ingresso", "valor", "preco", "preço", "quanto custa", "comprar ingresso", 
      "antecipado", "portaria", "quanto é a entrada", "como comprar", "pix ingresso", "cartao ingresso"
    ],
    response: "Fala aí! Aqui é o Rick. 🎟️\n\nVocê pode entrar de dois jeitos:\n1. Antecipado pelo site: Paga mais barato com desconto e tem entrada preferencial.\n2. Na portaria na hora: Valor normal da noite, sujeito à lotação.\n\nPra garantir com desconto no Pix ou Cartão:",
    suggestedLinks: [
      { label: "Comprar Antecipado com Desconto", url: "https://www.rgbarclub.com/agenda" }
    ],
    active: true,
    priority: 10
  },
  {
    id: "voucher-novo-cliente",
    category: "vouchers_ingressos",
    categoryLabel: "Vouchers & Ingressos",
    title: "Voucher de R$ 30 para Novos Clientes",
    keywords: [
      "voucher", "novo cliente", "primeira vez", "desconto primeira vez", "30 reais", 
      "voucher 30", "voucher de consumação", "voucher de consuma", "ganhar desconto", "promocao", "promoção"
    ],
    response: "Opa! Se é a sua primeira vez no RG, tenho um presente pra você! 🎁\n\nVocê ganha um Voucher de R$ 30,00 de consumação no bar pra usar logo na sua primeira visita!\n\nÉ só fazer o cadastro rapidinho no link abaixo e mostrar o código na entrada:",
    suggestedLinks: [
      { label: "Pegar meu Voucher de R$ 30", url: "https://www.rgbarclub.com/voucher" }
    ],
    active: true,
    priority: 10
  },
  {
    id: "voucher-vip-membros",
    category: "vouchers_ingressos",
    categoryLabel: "Vouchers & Ingressos",
    title: "Área de Membros e Vouchers VIP",
    keywords: [
      "vip", "membro", "membros", "voucher vip", "como virar vip", "fidelidade", 
      "pontos", "carteirinha", "cadastro vip"
    ],
    response: "Fala aí! Rick na área. Quem frequenta a casa sempre acumula vantagens e ganha vouchers VIP exclusivos! 👑\n\nPra ver seus pontos acumulados e resgatar suas cortesias, entra no seu painel de membro:",
    suggestedLinks: [
      { label: "Acessar Área VIP", url: "https://www.rgbarclub.com/cliente" }
    ],
    active: true,
    priority: 8
  },

  // 4. EVENTOS & FESTAS ESPECÍFICAS
  {
    id: "eventos-agenda-geral",
    category: "eventos",
    categoryLabel: "Eventos & Agenda",
    title: "Programação e Próximos Eventos",
    keywords: [
      "festa", "festas", "evento", "eventos", "programacao", "programação", 
      "o que tem hoje", "festa de hoje", "festa de sabado", "festa de sábado", 
      "festa de sexta", "agenda", "calendario", "calendário", "proximas festas"
    ],
    response: "Opa, Rick por aqui! 🎉\n\nA gente sempre tem festas temáticas com estilos e fetiches diferentes a cada semana!\n\nConfira todos os temas, datas e ingressos na nossa agenda atualizada:",
    suggestedLinks: [
      { label: "Ver Agenda Completa", url: "https://www.rgbarclub.com/agenda" }
    ],
    active: true,
    priority: 10
  },
  {
    id: "evento-hotmen-stank",
    category: "eventos",
    categoryLabel: "Eventos & Agenda",
    title: "Hot Men / Stank Gear / Cuecas",
    keywords: [
      "hot men", "stank gear", "festa da cueca", "cuecas", "troca de cuecas", 
      "troca troca", "troca-troca", "feet", "meia", "meias"
    ],
    response: "Fala aí! Rick aqui. As noites de cueca e gear (Hot Men, Stank e Troca-troca) são das mais animadas do clube! 🔥\n\nA proposta é curtir de cueca (slip, boxer), jockstrap ou sunga, no clima fetiche esportivo e masculino!\n\nDá uma olhada quando é a próxima:",
    suggestedLinks: [
      { label: "Ver Datas de Noites de Cueca", url: "https://www.rgbarclub.com/agenda" }
    ],
    active: true,
    priority: 9
  },
  {
    id: "evento-all-leather",
    category: "eventos",
    categoryLabel: "Eventos & Agenda",
    title: "All Leather / The Hunters / Noites de Couro",
    keywords: [
      "leather", "couro", "all leather", "the hunters", "festa de couro", 
      "arnes", "arnês", "harness", "quepe", "bota"
    ],
    response: "Opa! Rick por aqui. As noites All Leather e The Hunters são focadas na cultura do couro e fetiche pesado! ⛓️\n\nNessas noites o dress code do tema é obrigatório: colete, quepe, arnês ou visual completo de couro.\n\nConfira as datas e garanta seu lugar:",
    suggestedLinks: [
      { label: "Agenda de Noites de Couro", url: "https://www.rgbarclub.com/agenda" }
    ],
    active: true,
    priority: 9
  },
  {
    id: "evento-fisting",
    category: "eventos",
    categoryLabel: "Eventos & Agenda",
    title: "Full Fisters / Fisting Night",
    keywords: [
      "fisting", "full fisters", "fisting night", "fist", "luva", "dilatacao", "fister"
    ],
    response: "Fala aí! Aqui é o Rick. As noites Full Fisters são feitas pra quem pratica e curte fisting, com espaço preparado, gel, luvas e muito cuidado e respeito entre todos.\n\nVeja as próximas datas na agenda:",
    suggestedLinks: [
      { label: "Ver Agenda de Eventos", url: "https://www.rgbarclub.com/agenda" }
    ],
    active: true,
    priority: 9
  },
  {
    id: "evento-truck-beer",
    category: "eventos",
    categoryLabel: "Eventos & Agenda",
    title: "Truck & Beer / Encontro dos Ursos",
    keywords: [
      "truck & beer", "truck and beer", "urso", "ursos", "bear", "bears", "barbudo", "chubby", "chaser"
    ],
    response: "Opa, Rick aqui! 🐻 A Truck & Beer é a nossa festa pros ursos, barbudos, gordinhos, chasers e quem admira!\n\nCerveja gelada, som legal e total liberdade naturista.\n\nVem ver a próxima data:",
    suggestedLinks: [
      { label: "Ver Agenda Ursos", url: "https://www.rgbarclub.com/agenda" }
    ],
    active: true,
    priority: 8
  },
  {
    id: "evento-bdsm",
    category: "eventos",
    categoryLabel: "Eventos & Agenda",
    title: "Blind Control / Hard Play / BDSM",
    keywords: [
      "bdsm", "blind control", "hard play", "cordas", "shibari", "dominacao", "dominação", "submisso", "ativo", "passivo", "algemas"
    ],
    response: "Fala aí! Rick por aqui. Nossas noites de BDSM e Blind Control são dedicadas a quem curte dominação, submissão, vendas e cordas, sempre respeitando os limites de cada um.\n\nDá uma olhada nas próximas datas:",
    suggestedLinks: [
      { label: "Ver Agenda BDSM", url: "https://www.rgbarclub.com/agenda" }
    ],
    active: true,
    priority: 8
  },

  // 5. BAR & CARDÁPIO
  {
    id: "bar-cardapio-bebidas",
    category: "bar_cardapio",
    categoryLabel: "Bar & Cardápio",
    title: "Cardápio do Bar, Bebidas e Preços",
    keywords: [
      "cardapio", "cardápio", "bar", "bebidas", "cerveja", "drinks", "gin", 
      "vodka", "whisky", "energetico", "energético", "agua", "água", "quanto custa a cerveja", 
      "combos", "comanda", "cardapio do bar"
    ],
    response: "Fala aí! Rick aqui. 🍻\n\nNo nosso bar a cerveja tá sempre trincando de gelada (Heineken, Amstel, Corona), além de drinks, doses de whisky, gin, vodka e combos com energético!\n\nVocê consome com a comanda individual e acerta na saída via Pix, Cartão ou Dinheiro.\n\nQuer ver o cardápio e preços completos?",
    suggestedLinks: [
      { label: "Ver Cardápio do Bar", url: "https://www.rgbarclub.com/bar" }
    ],
    active: true,
    priority: 10
  },

  // 6. LOJA, TOYS & ACESSÓRIOS
  {
    id: "loja-toys-acessorios",
    category: "loja_toys",
    categoryLabel: "Loja & Toys",
    title: "Loja Oficial, Toys, Lingeries e Acessórios",
    keywords: [
      "loja", "toys", "sex shop", "arnes", "arnês", "dildo", "plug", "lubrificante", 
      "jockstrap comprar", "lingerie", "lingerie masculina", "comprar cueca", "acessorios", "acessórios"
    ],
    response: "Opa, Rick aqui! 🛍️\n\nTemos loja completa com toys, dildos, plugs, lubrificantes de alta performance, arneses de couro, jockstraps e cuecas exclusivas!\n\nDá pra comprar online e receber em casa com pacote 100% discreto, ou retirar direto no clube durante as festas:",
    suggestedLinks: [
      { label: "Loja de Roupas & Acessórios", url: "https://www.rgbarclub.com/loja" },
      { label: "Catálogo de Toys", url: "https://www.rgbarclub.com/toys" }
    ],
    active: true,
    priority: 9
  },

  // 7. SERVIÇOS (MASSAGEM, BARBEARIA, LOCAÇÃO)
  {
    id: "servico-massagem",
    category: "servicos",
    categoryLabel: "Serviços & Relax",
    title: "Massagem Tântrica e Relaxante",
    keywords: [
      "massagem", "massagista", "massagem tantrica", "massagem tântrica", 
      "relaxante", "terapia", "agendar massagem", "valor da massagem"
    ],
    response: "Fala aí! Aqui é o Rick. 💆‍♂️\n\nTemos massagem relaxante e tântrica em sala privativa, higienizada e climatizada, com terapeutas de ponta pra você relaxar de verdade!\n\nPra ver tipos de sessão, valores e reservar horário:",
    suggestedLinks: [
      { label: "Ver Opções de Massagem", url: "https://www.rgbarclub.com/massagem" }
    ],
    active: true,
    priority: 8
  },
  {
    id: "servico-barbearia",
    category: "servicos",
    categoryLabel: "Serviços & Relax",
    title: "Barbearia do Clube",
    keywords: [
      "barbearia", "barba", "cabelo", "corte", "barbeiro", "agendar barbearia"
    ],
    response: "Opa! Rick por aqui. ✂️\n\nTemos barbearia no clube pra você alinhar barba e cabelo e já entrar na festa no estilo!\n\nQuer dar uma olhada e agendar?",
    suggestedLinks: [
      { label: "Barbearia RG Club", url: "https://www.rgbarclub.com/barbearia" }
    ],
    active: true,
    priority: 8
  },
  {
    id: "servico-locacao-gravacao",
    category: "servicos",
    categoryLabel: "Serviços & Locação",
    title: "Locação do Espaço e Gravação de Conteúdo",
    keywords: [
      "locacao", "locação", "alugar o clube", "evento privado", "festa privada", 
      "gravacao", "gravação", "gravar conteudo", "onlyfans", "privacy", "produtora", "ensaio fotografico"
    ],
    response: "Fala aí! Rick aqui. 🎬\n\nA gente aluga toda a estrutura do RG pra festas fechadas, aniversários e gravações de conteúdo adulto/ensaios de criadores (OnlyFans, Privacy, produtoras).\n\nTotal privacidade, cenários fetiche, som, luz e limpeza inclusos.\n\nDá uma olhada nos pacotes:",
    suggestedLinks: [
      { label: "Conhecer Locação e Pacotes", url: "https://www.rgbarclub.com/locacao" }
    ],
    active: true,
    priority: 9
  },

  // 8. SOBRE O CLUBE E HISTÓRIA
  {
    id: "sobre-historia-clube",
    category: "geral",
    categoryLabel: "Sobre o Clube",
    title: "Sobre o RG Bar Club e História",
    keywords: [
      "sobre o clube", "historia", "história", "quem é rick guerra", "quem é anderson", 
      "desde quando", "clube masculino", "o que é o rg", "ambiente"
    ],
    response: "Fala aí! Sou o Rick Guerra! 🖤\n\nO RG Bar Club nasceu nos anos 90 e desde 1999 tá firme e forte na Rua Rio Grande, na Vila Mariana (por isso o nome RG!).\n\nCriamos um lugar acolhedor, naturista e livre de julgamentos, onde cada um pode ser quem é de verdade.\n\nQuer saber mais sobre a nossa trajetória?",
    suggestedLinks: [
      { label: "Nossa História", url: "https://www.rgbarclub.com/sobre" }
    ],
    active: true,
    priority: 7
  }
];

export const DEFAULT_WHATSAPP_CONFIG = {
  atendenteNome: "Rick Guerra",
  botEnabled: true,
  typingDelaySeconds: 3,
  humanEscalationMessage: "Opa! Tô dando uma checada rápida nisso aqui com a equipe e já te retorno em instantes, beleza?",
  greetingMessage: "Fala aí! Tudo bom? Aqui é o Rick do RG Bar Club. Como posso te ajudar hoje? Posso te passar detalhes sobre festas da semana, regras da casa, dress code, ingressos, cardápio ou vouchers!",
  sendLinks: true,
  notifyOnEscalation: true
};
