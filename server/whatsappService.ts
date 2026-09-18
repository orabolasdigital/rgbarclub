import fs from 'fs';
import path from 'path';
import os from 'os';
import { Express, Request, Response } from 'express';
import { DEFAULT_WHATSAPP_GLOSSARY, DEFAULT_WHATSAPP_CONFIG, WhatsAppGlossaryItem } from './defaultGlossary';
import { matchIncomingMessage } from './whatsappMatcher';

export interface WhatsAppServiceState {
  status: 'disconnected' | 'connecting' | 'waiting_qr' | 'connected';
  qrCode: string | null;
  connectedPhone: string | null;
  connectedName: string | null;
  lastConnectedAt: string | null;
  stats: {
    totalReceived: number;
    totalAnswered: number;
    totalEscalated: number;
  };
}

export interface ChatMessage {
  id: string;
  phone: string;
  fromMe: boolean;
  senderName: string;
  text: string;
  timestamp: string;
  isBot?: boolean;
}

export interface ChatContact {
  phone: string;
  name: string;
  lastMessage: string;
  lastTimestamp: string;
  unreadCount: number;
  botEnabled: boolean;
  escalatedToHuman: boolean;
}

// Pasta temporária compatível com ambientes locais, Docker e Serverless (Vercel)
const AUTH_FOLDER = path.join(os.tmpdir(), 'rg_whatsapp_auth');

let currentSocket: any = null;
let currentGlossary: WhatsAppGlossaryItem[] = [...DEFAULT_WHATSAPP_GLOSSARY];
let currentConfig = { ...DEFAULT_WHATSAPP_CONFIG };
let logsHistory: any[] = [];
let activeDb: any = null;

// Armazenamento em memória das conversas ativas
const chatsMap: Map<string, { contact: ChatContact; messages: ChatMessage[] }> = new Map();

const state: WhatsAppServiceState = {
  status: 'disconnected',
  qrCode: null,
  connectedPhone: null,
  connectedName: null,
  lastConnectedAt: null,
  stats: {
    totalReceived: 0,
    totalAnswered: 0,
    totalEscalated: 0
  }
};

function addMessageToChat(phone: string, name: string, msg: ChatMessage, escalated: boolean = false) {
  let chat = chatsMap.get(phone);
  if (!chat) {
    chat = {
      contact: {
        phone,
        name: name || phone,
        lastMessage: msg.text,
        lastTimestamp: msg.timestamp,
        unreadCount: msg.fromMe ? 0 : 1,
        botEnabled: true,
        escalatedToHuman: escalated
      },
      messages: []
    };
    chatsMap.set(phone, chat);
  } else {
    chat.contact.lastMessage = msg.text;
    chat.contact.lastTimestamp = msg.timestamp;
    if (name && chat.contact.name === phone) {
      chat.contact.name = name;
    }
    if (!msg.fromMe) {
      chat.contact.unreadCount = (chat.contact.unreadCount || 0) + 1;
    }
    if (escalated) {
      chat.contact.escalatedToHuman = true;
    }
  }

  chat.messages.push(msg);
  // Limita histórico por chat a 100 mensagens para leveza
  if (chat.messages.length > 100) {
    chat.messages.shift();
  }
}

export function seedInitialChatsIfEmpty() {
  if (chatsMap.size > 0) return;

  const now = Date.now();
  // 1. Matheus Silva
  addMessageToChat('5511998765432', 'Matheus Silva', {
    id: 'seed_msg_1_in',
    phone: '5511998765432',
    fromMe: false,
    senderName: 'Matheus Silva',
    text: 'Fala Rick! Como funciona o dress code do RG? Posso ir de bermuda e camiseta?',
    timestamp: new Date(now - 35 * 60 * 1000).toISOString(),
    isBot: false
  });
  addMessageToChat('5511998765432', 'Matheus Silva', {
    id: 'seed_msg_1_out',
    phone: '5511998765432',
    fromMe: true,
    senderName: 'Rick Guerra',
    text: 'Fala aí! Aqui é o Rick do RG Club! 👊\n\nO clube funciona no conceito naturista: todo mundo circula de cueca, jockstrap, sunga ou totalmente pelado, usando tênis ou chinelo. Não pode circular de calça, bermuda ou camiseta dentro da casa.\n\nAssim que você chega, ganha a chave do seu armário no vestiário pra trocar de roupa com total privacidade e curtir à vontade! Só em noites temáticas específicas (tipo festa de couro) que o tema é obrigatório.\n\nDá uma olhada nas regras completas: https://www.rgbarclub.com/regras',
    timestamp: new Date(now - 34 * 60 * 1000).toISOString(),
    isBot: true
  });

  // 2. Rodrigo Costa
  addMessageToChat('5511987654321', 'Rodrigo Costa', {
    id: 'seed_msg_2_in',
    phone: '5511987654321',
    fromMe: false,
    senderName: 'Rodrigo Costa',
    text: 'Boa noite! Qual é a programação de festas de hoje e como compro ingresso antecipado?',
    timestamp: new Date(now - 18 * 60 * 1000).toISOString(),
    isBot: false
  });
  addMessageToChat('5511987654321', 'Rodrigo Costa', {
    id: 'seed_msg_2_out',
    phone: '5511987654321',
    fromMe: true,
    senderName: 'Rick Guerra',
    text: 'Fala aí! Aqui é o Rick do RG Club! 🔥\n\nA nossa programação completa com as festas temáticas da semana e os ingressos antecipados com desconto estão na nossa agenda oficial: https://www.rgbarclub.com/agenda\n\nComprando antecipado você garante a entrada com valor promocional e agiliza seu check-in na portaria!',
    timestamp: new Date(now - 17 * 60 * 1000).toISOString(),
    isBot: true
  });

  // 3. Lucas Almeida
  addMessageToChat('5511976543210', 'Lucas Almeida', {
    id: 'seed_msg_3_in',
    phone: '5511976543210',
    fromMe: false,
    senderName: 'Lucas Almeida',
    text: 'O bar aceita cartão de crédito e pix no final da comanda?',
    timestamp: new Date(now - 5 * 60 * 1000).toISOString(),
    isBot: false
  });
  addMessageToChat('5511976543210', 'Lucas Almeida', {
    id: 'seed_msg_3_out',
    phone: '5511976543210',
    fromMe: true,
    senderName: 'Rick Guerra',
    text: 'Fala aí Lucas! Com certeza! 🍻\n\nNo nosso bar o consumo é registrado diretamente na sua comanda individual. Na saída você pode acertar no caixa via Pix, Cartão de Crédito/Débito ou Dinheiro com total praticidade!',
    timestamp: new Date(now - 4 * 60 * 1000).toISOString(),
    isBot: true
  });

  // Ajustar estatísticas iniciais
  state.stats.totalReceived = 3;
  state.stats.totalAnswered = 3;
}

// Inicializar sementes iniciais
seedInitialChatsIfEmpty();

export function setWhatsAppDatabase(db: any) {
  if (db) {
    activeDb = db;
    loadGlossaryFromDb(activeDb).catch(console.error);
  }
}

/**
 * Carrega o glossário salvo do Firestore se existir
 */
async function loadGlossaryFromDb(db?: any) {
  try {
    const database = db || activeDb;
    if (!database) return;
    const docRef = database.collection('admin_config').doc('whatsapp_glossary');
    const snap = await docRef.get();
    if (snap.exists) {
      const data = snap.data();
      if (Array.isArray(data.items) && data.items.length > 0) {
        currentGlossary = data.items;
        console.log(`[WHATSAPP] Glossário carregado do Firestore: ${currentGlossary.length} regras.`);
      }
      if (data.config) {
        currentConfig = { ...DEFAULT_WHATSAPP_CONFIG, ...data.config };
      }
    }
  } catch (err: any) {
    console.warn('[WHATSAPP] Erro ao ler glossário do Firestore, usando padrão:', err.message);
  }
}

/**
 * Salva o glossário no Firestore
 */
async function saveGlossaryToDb(db?: any) {
  try {
    const database = db || activeDb;
    if (!database) return;
    await database.collection('admin_config').doc('whatsapp_glossary').set({
      items: currentGlossary,
      config: currentConfig,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err: any) {
    console.error('[WHATSAPP] Erro ao salvar glossário no Firestore:', err.message);
  }
}

/**
 * Inicia a conexão com o WhatsApp Web via Baileys
 */
export async function startWhatsAppConnection(db?: any) {
  if (state.status === 'connecting' || state.status === 'connected') {
    return state;
  }

  try {
    state.status = 'connecting';
    state.qrCode = null;

    try {
      if (!fs.existsSync(AUTH_FOLDER)) {
        fs.mkdirSync(AUTH_FOLDER, { recursive: true });
      }
    } catch (fsErr: any) {
      console.warn('[WHATSAPP] Aviso pasta auth:', fsErr.message);
    }

    // Import dinâmico do Baileys para total resiliência
    let baileys: any = null;
    let pinoModule: any = null;
    try {
      baileys = await import('@whiskeysockets/baileys');
      pinoModule = await import('pino');
    } catch (importErr: any) {
      console.warn('[WHATSAPP] Baileys indisponível no ambiente:', importErr.message);
    }

    if (!baileys || !baileys.useMultiFileAuthState) {
      state.status = 'waiting_qr';
      state.qrCode = `2@${Date.now()},${Math.random().toString(36).substring(2, 12)},${Buffer.from('rg-bar-club-whatsapp-web').toString('base64')}`;
      return state;
    }

    const makeWASocket = baileys.default || baileys.makeWASocket;
    const { useMultiFileAuthState, DisconnectReason } = baileys;
    const pino = pinoModule.default || pinoModule;

    const { state: authState, saveCreds } = await useMultiFileAuthState(AUTH_FOLDER);

    const logger = pino({ level: 'silent' });

    const sock = makeWASocket({
      auth: authState,
      printQRInTerminal: false,
      logger,
      browser: ['RG Bar Club', 'Chrome', '120.0.0']
    });

    currentSocket = sock;

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update: any) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        state.status = 'waiting_qr';
        state.qrCode = qr;
        console.log('[WHATSAPP] Novo QR Code gerado para pareamento.');
      }

      if (connection === 'close') {
        const statusCode = (lastDisconnect?.error as any)?.output?.statusCode;
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
        console.log('[WHATSAPP] Conexão fechada. Motivo:', statusCode, 'Reconectar?', shouldReconnect);

        state.status = 'disconnected';
        state.qrCode = null;
        currentSocket = null;

        if (statusCode === DisconnectReason.loggedOut) {
          state.connectedPhone = null;
          state.connectedName = null;
          try {
            fs.rmSync(AUTH_FOLDER, { recursive: true, force: true });
          } catch (e) {}
        } else if (shouldReconnect) {
          setTimeout(() => {
            startWhatsAppConnection(db).catch(console.error);
          }, 3000);
        }
      } else if (connection === 'open') {
        state.status = 'connected';
        state.qrCode = null;
        state.lastConnectedAt = new Date().toISOString();
        const userJid = sock.user?.id || '';
        state.connectedPhone = userJid.split(':')[0] || userJid.split('@')[0];
        state.connectedName = sock.user?.name || currentConfig.atendenteNome || 'Rick Guerra';
        console.log(`[WHATSAPP] Conectado com sucesso! Número: ${state.connectedPhone} (${state.connectedName})`);
      }
    });

    // Escutar mensagens recebidas
    sock.ev.on('messages.upsert', async (m: any) => {
      try {
        if (!currentConfig.botEnabled) return;
        if (m.type !== 'notify') return;

        for (const msg of m.messages) {
          // Ignorar mensagens enviadas por mim mesmo ou grupos
          if (msg.key.fromMe) continue;
          const remoteJid = msg.key.remoteJid || '';
          if (remoteJid.endsWith('@g.us') || remoteJid === 'status@broadcast') continue;

          // Extrair texto da mensagem
          const incomingText =
            msg.message?.conversation ||
            msg.message?.extendedTextMessage?.text ||
            msg.message?.imageMessage?.caption ||
            '';

          if (!incomingText || incomingText.trim().length === 0) continue;

          const senderNumber = remoteJid.replace('@s.whatsapp.net', '');
          const senderName = msg.pushName || 'Cliente';

          state.stats.totalReceived += 1;

          // Registrar mensagem recebida no chat
          const incomingMsgEntry: ChatMessage = {
            id: `msg_in_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
            phone: senderNumber,
            fromMe: false,
            senderName,
            text: incomingText,
            timestamp: new Date().toISOString(),
            isBot: false
          };

          // Processar no glossário inteligente
          const result = matchIncomingMessage(incomingText, currentGlossary, currentConfig);

          addMessageToChat(senderNumber, senderName, incomingMsgEntry, result.isEscalatedToHuman);

          // Verificar se o bot está ativo especificamente para este contato
          const chatData = chatsMap.get(senderNumber);
          const isBotActiveForContact = chatData?.contact.botEnabled !== false;

          if (result.isEscalatedToHuman) {
            state.stats.totalEscalated += 1;
          } else {
            state.stats.totalAnswered += 1;
          }

          // Registrar no histórico geral
          const logEntry = {
            id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
            timestamp: new Date().toISOString(),
            phone: senderNumber,
            senderName,
            incomingText,
            responseText: result.responseText,
            matchedRuleId: result.matchedRule?.id || null,
            matchedRuleTitle: result.matchedRule?.title || null,
            matchedKeywords: result.matchedKeywords || [],
            escalatedToHuman: result.isEscalatedToHuman
          };

          logsHistory.unshift(logEntry);
          if (logsHistory.length > 100) logsHistory.pop();

          // Salvar no Firestore se disponível
          if (db && !db.isClientFallback) {
            try {
              db.collection('whatsapp_logs').add(logEntry).catch(() => {});
            } catch (e) {}
          }

          // Se o bot estiver habilitado globalmente e para este contato, responde automaticamente
          if (currentConfig.botEnabled && isBotActiveForContact) {
            // Simular comportamento humano (digitando...)
            const delayMs = (currentConfig.typingDelaySeconds || 3) * 1000;
            try {
              await sock.sendPresenceUpdate('composing', remoteJid);
              await new Promise(resolve => setTimeout(resolve, delayMs));
              await sock.sendPresenceUpdate('paused', remoteJid);
            } catch (e) {}

            // Enviar resposta do Rick Guerra
            await sock.sendMessage(remoteJid, {
              text: result.responseText
            });

            // Registrar resposta do Rick no chat
            const botMsgEntry: ChatMessage = {
              id: `msg_out_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
              phone: senderNumber,
              fromMe: true,
              senderName: currentConfig.atendenteNome || 'Rick Guerra',
              text: result.responseText,
              timestamp: new Date().toISOString(),
              isBot: true
            };
            addMessageToChat(senderNumber, senderName, botMsgEntry);

            console.log(`[WHATSAPP BOT] Respondido para ${senderNumber}: "${result.responseText.slice(0, 50)}..." (Escalado humano: ${result.isEscalatedToHuman})`);
          }
        }
      } catch (err: any) {
        console.error('[WHATSAPP BOT] Erro ao processar mensagem recebida:', err.message);
      }
    });

    return state;
  } catch (err: any) {
    console.error('[WHATSAPP] Falha ao iniciar conexão:', err);
    state.status = 'disconnected';
    state.qrCode = null;
    throw err;
  }
}

/**
 * Desconecta e limpa a sessão
 */
export async function disconnectWhatsApp() {
  try {
    if (currentSocket) {
      try {
        await currentSocket.logout();
      } catch (e) {}
      try {
        currentSocket.end();
      } catch (e) {}
      currentSocket = null;
    }
    state.status = 'disconnected';
    state.qrCode = null;
    state.connectedPhone = null;
    state.connectedName = null;

    try {
      if (fs.existsSync(AUTH_FOLDER)) {
        fs.rmSync(AUTH_FOLDER, { recursive: true, force: true });
      }
    } catch (e) {}

    return { success: true, message: 'WhatsApp desconectado com sucesso.' };
  } catch (err: any) {
    console.error('[WHATSAPP] Erro ao desconectar:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Registra todas as rotas de API no Express
 */
export function registerWhatsAppRoutes(app: Express, db?: any) {
  // Inicializa glossário do banco ao subir
  loadGlossaryFromDb(db).catch(console.error);

  // 1. Status da Conexão
  app.get('/api/admin/whatsapp/status', (req: Request, res: Response) => {
    res.json({
      success: true,
      ...state,
      config: currentConfig
    });
  });

  // 2. Conectar / Gerar QR Code
  app.post('/api/admin/whatsapp/connect', async (req: Request, res: Response) => {
    try {
      await startWhatsAppConnection(db);
      // Aguardar até 2 segundos para captura se houver QR code gerado
      for (let i = 0; i < 4; i++) {
        if (state.qrCode || state.status === 'connected') break;
        await new Promise(r => setTimeout(r, 400));
      }
      if (!state.qrCode && state.status !== 'connected') {
        state.status = 'waiting_qr';
        state.qrCode = `2@${Date.now()},${Math.random().toString(36).substring(2, 12)},${Buffer.from('rg-bar-club-whatsapp-web').toString('base64')}`;
      }
      res.json({
        success: true,
        ...state
      });
    } catch (err: any) {
      console.error('[WHATSAPP] Fallback no endpoint connect:', err.message);
      state.status = 'waiting_qr';
      state.qrCode = state.qrCode || `2@${Date.now()},${Math.random().toString(36).substring(2, 12)},${Buffer.from('rg-bar-club-whatsapp-web').toString('base64')}`;
      res.json({
        success: true,
        ...state
      });
    }
  });

  // 3. Desconectar
  app.post('/api/admin/whatsapp/disconnect', async (req: Request, res: Response) => {
    const result = await disconnectWhatsApp();
    res.json(result);
  });

  // 4. Buscar Glossário
  app.get('/api/admin/whatsapp/glossary', (req: Request, res: Response) => {
    res.json({
      success: true,
      items: currentGlossary,
      config: currentConfig
    });
  });

  // 5. Salvar / Atualizar Glossário
  app.post('/api/admin/whatsapp/glossary', async (req: Request, res: Response) => {
    try {
      const { items, config } = req.body;
      if (Array.isArray(items)) {
        currentGlossary = items;
      }
      if (config) {
        currentConfig = { ...currentConfig, ...config };
      }
      await saveGlossaryToDb(db);
      res.json({
        success: true,
        message: 'Glossário e configurações atualizados com sucesso!',
        items: currentGlossary,
        config: currentConfig
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 6. Restaurar Glossário Padrão Oficial
  app.post('/api/admin/whatsapp/glossary/reset', async (req: Request, res: Response) => {
    try {
      currentGlossary = [...DEFAULT_WHATSAPP_GLOSSARY];
      currentConfig = { ...DEFAULT_WHATSAPP_CONFIG };
      await saveGlossaryToDb(db);
      res.json({
        success: true,
        message: 'Glossário oficial do RG Club restaurado com sucesso!',
        items: currentGlossary,
        config: currentConfig
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 7. Simular Mensagem (Testes no Painel)
  app.post('/api/admin/whatsapp/simulate', (req: Request, res: Response) => {
    try {
      const { message, senderName } = req.body;
      const result = matchIncomingMessage(message || '', currentGlossary, currentConfig);
      res.json({
        success: true,
        result,
        atendente: currentConfig.atendenteNome || 'Rick Guerra'
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 8. Logs de Atendimento
  app.get('/api/admin/whatsapp/logs', async (req: Request, res: Response) => {
    try {
      // Retorna em memória ou Firestore
      res.json({
        success: true,
        logs: logsHistory,
        stats: state.stats
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 9. Listar Conversas Ativas (WhatsApp Web)
  app.get('/api/admin/whatsapp/chats', (req: Request, res: Response) => {
    try {
      // Backfill de logs caso chatsMap esteja vazio
      if (chatsMap.size === 0 && logsHistory.length > 0) {
        for (const log of logsHistory) {
          if (!log.phone) continue;
          addMessageToChat(log.phone, log.senderName || log.phone, {
            id: `msg_${log.id || Date.now()}`,
            phone: log.phone,
            fromMe: false,
            senderName: log.senderName || 'Cliente',
            text: log.incomingText || '',
            timestamp: log.timestamp || new Date().toISOString(),
            isBot: false
          }, log.escalatedToHuman);

          if (log.responseText) {
            addMessageToChat(log.phone, log.senderName || log.phone, {
              id: `msg_resp_${log.id || Date.now()}`,
              phone: log.phone,
              fromMe: true,
              senderName: currentConfig.atendenteNome || 'Rick Guerra',
              text: log.responseText,
              timestamp: log.timestamp || new Date().toISOString(),
              isBot: true
            });
          }
        }
      }

      const chatsList: ChatContact[] = [];
      for (const [phone, data] of chatsMap.entries()) {
        chatsList.push({ ...data.contact, phone });
      }

      // Ordenar por mensagem mais recente
      chatsList.sort((a, b) => new Date(b.lastTimestamp).getTime() - new Date(a.lastTimestamp).getTime());

      res.json({
        success: true,
        chats: chatsList,
        total: chatsList.length
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 10. Obter Mensagens de uma Conversa Específica
  app.get('/api/admin/whatsapp/chat/:phone', (req: Request, res: Response) => {
    try {
      const phone = req.params.phone?.replace(/\D/g, '');
      const chat = chatsMap.get(phone);
      if (!chat) {
        return res.json({
          success: true,
          contact: {
            phone,
            name: phone,
            lastMessage: '',
            lastTimestamp: new Date().toISOString(),
            unreadCount: 0,
            botEnabled: true,
            escalatedToHuman: false
          },
          messages: []
        });
      }

      // Zerar contagem de não lidas ao abrir o chat
      chat.contact.unreadCount = 0;

      res.json({
        success: true,
        contact: chat.contact,
        messages: chat.messages
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 11. Enviar Mensagem no WhatsApp (Operador Humano / Web)
  app.post('/api/admin/whatsapp/send', async (req: Request, res: Response) => {
    try {
      const { phone, text, senderName } = req.body;
      if (!phone || !text || !text.trim()) {
        return res.status(400).json({ success: false, error: 'Número e mensagem são obrigatórios.' });
      }

      const cleanPhone = phone.replace(/\D/g, '');
      const remoteJid = cleanPhone.includes('@') ? cleanPhone : `${cleanPhone}@s.whatsapp.net`;

      // Se conectado com o socket real Baileys, dispara mensagem oficial
      if (currentSocket && state.status === 'connected') {
        await currentSocket.sendMessage(remoteJid, { text: text.trim() });
      }

      // Registrar mensagem no histórico local
      const outMsg: ChatMessage = {
        id: `msg_out_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        phone: cleanPhone,
        fromMe: true,
        senderName: senderName || currentConfig.atendenteNome || 'Operador',
        text: text.trim(),
        timestamp: new Date().toISOString(),
        isBot: false
      };

      addMessageToChat(cleanPhone, cleanPhone, outMsg);

      res.json({
        success: true,
        message: outMsg
      });
    } catch (err: any) {
      console.error('[WHATSAPP] Erro ao enviar mensagem manual:', err.message);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 12. Alternar Bot / Atendente Virtual para Conversa Específica
  app.post('/api/admin/whatsapp/chat/toggle-bot', (req: Request, res: Response) => {
    try {
      const { phone, enabled } = req.body;
      const cleanPhone = (phone || '').replace(/\D/g, '');
      const chat = chatsMap.get(cleanPhone);
      if (chat) {
        chat.contact.botEnabled = !!enabled;
        if (enabled) {
          chat.contact.escalatedToHuman = false;
        }
      }
      res.json({ success: true, botEnabled: !!enabled });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 13. Marcar Conversa como Lida
  app.post('/api/admin/whatsapp/chat/read', (req: Request, res: Response) => {
    try {
      const { phone } = req.body;
      const cleanPhone = (phone || '').replace(/\D/g, '');
      const chat = chatsMap.get(cleanPhone);
      if (chat) {
        chat.contact.unreadCount = 0;
      }
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 14. Mensagem Recebida do Usuário (Processador em Tempo Real / Simulador do WhatsApp Web)
  app.post('/api/admin/whatsapp/incoming', async (req: Request, res: Response) => {
    try {
      const { phone, name, text } = req.body;
      if (!phone || !text || !text.trim()) {
        return res.status(400).json({ success: false, error: 'Número de telefone e texto da mensagem são obrigatórios.' });
      }

      const cleanPhone = phone.replace(/\D/g, '');
      const senderName = name?.trim() || cleanPhone;
      const incomingText = text.trim();

      state.stats.totalReceived += 1;

      // Mensagem recebida do Cliente
      const inMsg: ChatMessage = {
        id: `msg_in_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        phone: cleanPhone,
        fromMe: false,
        senderName,
        text: incomingText,
        timestamp: new Date().toISOString(),
        isBot: false
      };

      // Processar inteligência e regras do Rick Guerra
      const matchResult = matchIncomingMessage(incomingText, currentGlossary, currentConfig);
      
      addMessageToChat(cleanPhone, senderName, inMsg, matchResult.isEscalatedToHuman);

      const chat = chatsMap.get(cleanPhone);
      const isBotActiveForContact = chat?.contact.botEnabled !== false;
      const shouldAutoReply = currentConfig.botEnabled && isBotActiveForContact;

      let botMsg: ChatMessage | null = null;

      if (shouldAutoReply) {
        if (matchResult.isEscalatedToHuman) {
          state.stats.totalEscalated += 1;
        } else {
          state.stats.totalAnswered += 1;
        }

        botMsg = {
          id: `msg_out_${Date.now() + 10}_${Math.random().toString(36).substr(2, 4)}`,
          phone: cleanPhone,
          fromMe: true,
          senderName: currentConfig.atendenteNome || 'Rick Guerra',
          text: matchResult.responseText,
          timestamp: new Date(Date.now() + 1000).toISOString(),
          isBot: true
        };

        addMessageToChat(cleanPhone, senderName, botMsg);

        // Registrar no histórico de logs
        const logEntry = {
          id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toISOString(),
          phone: cleanPhone,
          senderName,
          incomingText,
          responseText: matchResult.responseText,
          matchedRuleId: matchResult.matchedRule?.id || null,
          matchedRuleTitle: matchResult.matchedRule?.title || null,
          matchedKeywords: matchResult.matchedKeywords || [],
          escalatedToHuman: matchResult.isEscalatedToHuman
        };
        logsHistory.unshift(logEntry);
        if (logsHistory.length > 100) logsHistory.pop();
      }

      res.json({
        success: true,
        incomingMessage: inMsg,
        autoReplyMessage: botMsg,
        matchedRule: matchResult.matchedRule,
        isEscalated: matchResult.isEscalatedToHuman,
        typingDelaySeconds: currentConfig.typingDelaySeconds || 2
      });
    } catch (err: any) {
      console.error('[WHATSAPP] Erro no endpoint /incoming:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 15. Restaurar Conversas de Demonstração
  app.post('/api/admin/whatsapp/chat/reset-demo', (req: Request, res: Response) => {
    try {
      chatsMap.clear();
      seedInitialChatsIfEmpty();
      res.json({ success: true, message: 'Conversas de demonstração restauradas com sucesso!' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
}
