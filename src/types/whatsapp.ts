export interface WhatsAppRule {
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

export interface WhatsAppConfig {
  atendenteNome: string;
  botEnabled: boolean;
  typingDelaySeconds: number;
  humanEscalationMessage: string;
  greetingMessage: string;
  sendLinks: boolean;
  notifyOnEscalation: boolean;
}

export interface WhatsAppConnectionStatus {
  status: 'disconnected' | 'connecting' | 'waiting_qr' | 'connected';
  qrCode: string | null;
  connectedPhone: string | null;
  connectedName: string | null;
  lastConnectedAt: string | null;
  botEnabled: boolean;
  stats: {
    totalReceived: number;
    totalAnswered: number;
    totalEscalated: number;
  };
}

export interface WhatsAppMessageLog {
  id: string;
  timestamp: string;
  phone: string;
  senderName: string;
  incomingText: string;
  responseText: string;
  matchedRuleId: string | null;
  matchedRuleTitle: string | null;
  matchedKeywords: string[];
  escalatedToHuman: boolean;
}
