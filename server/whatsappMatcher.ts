import { WhatsAppGlossaryItem, DEFAULT_WHATSAPP_CONFIG } from './defaultGlossary';

export interface MatchResult {
  matchedRule: WhatsAppGlossaryItem | null;
  matchedKeywords: string[];
  responseText: string;
  isEscalatedToHuman: boolean;
  score: number;
}

export function normalizeText(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove acentos
    .replace(/[^\w\s]/gi, ' ') // remove pontuações
    .replace(/\s+/g, ' ')
    .trim();
}

const GREETING_WORDS = [
  'oi', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'e ai', 'fala rick', 
  'fala ai', 'salve', 'opa', 'alo', 'rick'
];

export function matchIncomingMessage(
  incomingText: string,
  glossary: WhatsAppGlossaryItem[],
  config: typeof DEFAULT_WHATSAPP_CONFIG = DEFAULT_WHATSAPP_CONFIG
): MatchResult {
  const rawText = incomingText?.trim() || '';
  const normalized = normalizeText(rawText);

  // 1. Mensagem vazia
  if (!normalized) {
    return {
      matchedRule: null,
      matchedKeywords: [],
      responseText: config.greetingMessage,
      isEscalatedToHuman: false,
      score: 100
    };
  }

  // 2. Saudação simples (ex: "Oi", "Olá Rick", "Boa noite")
  const isOnlyGreeting = GREETING_WORDS.some(gw => {
    return normalized === gw || normalized === `${gw} rick` || normalized === `rick ${gw}`;
  });

  if (isOnlyGreeting && normalized.split(' ').length <= 3) {
    return {
      matchedRule: null,
      matchedKeywords: ['saudacao'],
      responseText: config.greetingMessage,
      isEscalatedToHuman: false,
      score: 95
    };
  }

  // 3. Buscar correspondência no glossário
  const activeItems = (glossary || []).filter(item => item.active !== false);
  let bestMatch: WhatsAppGlossaryItem | null = null;
  let bestScore = 0;
  let bestKeywords: string[] = [];

  for (const item of activeItems) {
    let itemScore = 0;
    const currentMatchedKeywords: string[] = [];

    for (const kw of item.keywords || []) {
      const normKw = normalizeText(kw);
      if (!normKw) continue;

      // Correspondência de frase exata
      if (normalized.includes(normKw)) {
        // Peso maior para frases com mais palavras
        const wordCount = normKw.split(' ').length;
        const kwScore = 15 + (wordCount * 10);
        itemScore += kwScore;
        currentMatchedKeywords.push(kw);
      } else {
        // Se a palavra-chave é uma palavra única e está contida nas palavras da mensagem
        const words = normalized.split(' ');
        if (words.includes(normKw)) {
          itemScore += 10;
          currentMatchedKeywords.push(kw);
        }
      }
    }

    // Adiciona bônus de prioridade da regra
    if (itemScore > 0) {
      itemScore += (item.priority || 5);
    }

    if (itemScore > bestScore) {
      bestScore = itemScore;
      bestMatch = item;
      bestKeywords = currentMatchedKeywords;
    }
  }

  // Se atingiu o score mínimo de confiança (>= 15)
  if (bestMatch && bestScore >= 15) {
    let finalResponse = bestMatch.response;

    // Adiciona links sugeridos se configurado
    if (config.sendLinks && bestMatch.suggestedLinks && bestMatch.suggestedLinks.length > 0) {
      finalResponse += "\n\n🔗 Links úteis:";
      bestMatch.suggestedLinks.forEach(link => {
        finalResponse += `\n• ${link.label}: ${link.url}`;
      });
    }

    return {
      matchedRule: bestMatch,
      matchedKeywords: bestKeywords,
      responseText: finalResponse,
      isEscalatedToHuman: false,
      score: bestScore
    };
  }

  // 4. Interação complexa ou sem correspondência no glossário -> Escalar para humano (Rick Guerra)
  return {
    matchedRule: null,
    matchedKeywords: [],
    responseText: config.humanEscalationMessage || "Opa! Tô dando uma checada rápida nisso aqui com a equipe e já te retorno em instantes, beleza?",
    isEscalatedToHuman: true,
    score: 0
  };
}
