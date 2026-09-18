import React, { useState, useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AdminWhatsAppConfig } from './AdminWhatsAppConfig';

interface WhatsAppStatus {
  status: 'disconnected' | 'connecting' | 'waiting_qr' | 'connected';
  qrCode: string | null;
  connectedPhone: string | null;
  connectedName: string | null;
  lastConnectedAt: string | null;
  stats?: {
    totalReceived: number;
    totalAnswered: number;
    totalEscalated: number;
  };
  config?: any;
}

interface ChatMessage {
  id: string;
  phone: string;
  fromMe: boolean;
  senderName: string;
  text: string;
  timestamp: string;
  isBot?: boolean;
}

interface ChatContact {
  phone: string;
  name: string;
  lastMessage: string;
  lastTimestamp: string;
  unreadCount: number;
  botEnabled: boolean;
  escalatedToHuman: boolean;
}

interface AdminWhatsAppWebProps {
  onBack?: () => void;
  standalone?: boolean;
}

// Síntese de som do WhatsApp Web via Web Audio API (sem dependências de arquivos externos)
function playWhatsAppChime(type: 'incoming' | 'outgoing') {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'incoming') {
      // Tom suave de mensagem recebida
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08); // A5
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    } else {
      // Tom de mensagem enviada (pop curto)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(784, ctx.currentTime); // G5
      osc.frequency.exponentialRampToValueAtTime(523.25, ctx.currentTime + 0.05); // C5
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    }
  } catch (e) {
    // Som opcional, falha silenciosa permitida
  }
}

export function AdminWhatsAppWeb({ onBack, standalone = false }: AdminWhatsAppWebProps) {
  // Estado da conexão do WhatsApp
  const [connectionStatus, setConnectionStatus] = useState<WhatsAppStatus>({
    status: 'connected',
    qrCode: null,
    connectedPhone: '5511926596659',
    connectedName: 'Rick Guerra (RG Club)',
    lastConnectedAt: new Date().toISOString(),
    stats: { totalReceived: 3, totalAnswered: 3, totalEscalated: 0 }
  });

  // Visão ativa: 'conversas' (padrão principal) ou 'pareamento_qr'
  const [activeTab, setActiveTab] = useState<'conversas' | 'pareamento_qr'>('conversas');
  const [isFullscreen, setIsFullscreen] = useState(standalone);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Conversas e Mensagens
  const [chats, setChats] = useState<ChatContact[]>([]);
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [activeMessages, setActiveMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  // Simulador de Leitura e Resposta Automática em Tempo Real
  const [isRickTyping, setIsRickTyping] = useState(false);
  const [simulationMode, setSimulationMode] = useState<'cliente' | 'operador'>('cliente');

  // Filtros e Busca
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'todos' | 'bot' | 'escalados'>('todos');

  // Modais
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatPhone, setNewChatPhone] = useState('');
  const [newChatName, setNewChatName] = useState('');
  const [showRickSettings, setShowRickSettings] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // 1. Carregamento inicial de status e conversas
  useEffect(() => {
    fetchStatus();
    fetchChats();

    const interval = setInterval(() => {
      fetchStatus(true);
      fetchChats(true);
      if (selectedPhone && !isRickTyping) {
        fetchChatMessages(selectedPhone, true);
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [selectedPhone, isRickTyping]);

  // 2. Selecionar automaticamente a primeira conversa se nenhuma estiver selecionada
  useEffect(() => {
    if (chats.length > 0 && !selectedPhone) {
      setSelectedPhone(chats[0].phone);
    }
  }, [chats, selectedPhone]);

  // 3. Carregar mensagens do chat selecionado
  useEffect(() => {
    if (selectedPhone) {
      fetchChatMessages(selectedPhone);
    } else {
      setActiveMessages([]);
    }
  }, [selectedPhone]);

  // 4. Rolar para o final da lista de mensagens
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages, isRickTyping]);

  const fetchStatus = async (silent: boolean = false) => {
    try {
      const res = await fetch('/api/admin/whatsapp/status');
      if (res.ok) {
        const data = await res.json();
        setConnectionStatus(prev => ({
          ...prev,
          ...data,
          qrCode: data.qrCode || prev.qrCode
        }));
      }
    } catch (e) {
      if (!silent) console.warn('Aviso de status WhatsApp:', e);
    }
  };

  const fetchChats = async (silent: boolean = false) => {
    try {
      const res = await fetch('/api/admin/whatsapp/chats');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.chats)) {
          setChats(data.chats);
        }
      }
    } catch (e) {
      if (!silent) console.error('Erro ao buscar conversas:', e);
    }
  };

  const fetchChatMessages = async (phone: string, silent: boolean = false) => {
    try {
      const res = await fetch(`/api/admin/whatsapp/chat/${phone}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setActiveMessages(data.messages);
        }
      }
    } catch (e) {
      if (!silent) console.error('Erro ao carregar mensagens:', e);
    }
  };

  // Abrir o WhatsApp Web interno em uma janela externa de popup
  const openInternalWhatsAppInWindow = () => {
    const width = 1320;
    const height = 860;
    const left = Math.max(0, (window.screen.width - width) / 2);
    const top = Math.max(0, (window.screen.height - height) / 2);
    
    window.open(
      '/admin/whatsapp-web',
      'WhatsAppWebRG',
      `width=${width},height=${height},left=${left},top=${top},menubar=no,status=no,toolbar=no,location=no,scrollbars=yes,resizable=yes`
    );
    showToast('Sessão do WhatsApp Web aberta em janela dedicada!', 'success');
  };

  // Disparar envio de mensagem (seja no Modo Cliente ou Modo Operador)
  const handleSendMessage = async (customText?: string) => {
    const textToSend = (customText || messageInput).trim();
    if (!textToSend || !selectedPhone || sendingMessage) return;

    setMessageInput('');
    setSendingMessage(true);

    const currentContact = chats.find(c => c.phone === selectedPhone);
    const contactName = currentContact?.name || selectedPhone;

    if (simulationMode === 'cliente') {
      // === MODO SIMULADOR DE CLIENTE (LÊ E RESPONDE AUTOMATICAMENTE) ===
      if (soundEnabled) playWhatsAppChime('incoming');

      // 1. Inserção otimista da mensagem do cliente no chat
      const tempInMsg: ChatMessage = {
        id: `temp_in_${Date.now()}`,
        phone: selectedPhone,
        fromMe: false,
        senderName: contactName,
        text: textToSend,
        timestamp: new Date().toISOString(),
        isBot: false
      };

      setActiveMessages(prev => [...prev, tempInMsg]);
      setChats(prev => prev.map(c => c.phone === selectedPhone ? { ...c, lastMessage: textToSend, lastTimestamp: tempInMsg.timestamp } : c));

      // 2. Ativar status "digitando..." do Rick Guerra
      setIsRickTyping(true);

      try {
        const res = await fetch('/api/admin/whatsapp/incoming', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: selectedPhone,
            name: contactName,
            text: textToSend
          })
        });

        if (res.ok) {
          const data = await res.json();
          const typingDelay = (data.typingDelaySeconds || 2) * 1000;

          // Simular o tempo humano de leitura e digitação do Rick Guerra
          setTimeout(() => {
            setIsRickTyping(false);
            if (data.autoReplyMessage) {
              setActiveMessages(prev => [...prev, data.autoReplyMessage]);
              setChats(prev => prev.map(c => c.phone === selectedPhone ? { ...c, lastMessage: data.autoReplyMessage.text, lastTimestamp: data.autoReplyMessage.timestamp } : c));
              if (soundEnabled) playWhatsAppChime('outgoing');
            }
          }, Math.max(1200, typingDelay));
        } else {
          setIsRickTyping(false);
          showToast('Erro ao processar resposta automática no servidor.', 'error');
        }
      } catch (err: any) {
        setIsRickTyping(false);
        showToast('Erro de comunicação: ' + err.message, 'error');
      } finally {
        setSendingMessage(false);
        inputRef.current?.focus();
      }

    } else {
      // === MODO OPERADOR / ATENDENTE HUMANO ===
      if (soundEnabled) playWhatsAppChime('outgoing');

      try {
        const res = await fetch('/api/admin/whatsapp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: selectedPhone,
            text: textToSend,
            senderName: 'Operador RG'
          })
        });

        if (res.ok) {
          const data = await res.json();
          if (data.message) {
            setActiveMessages(prev => [...prev, data.message]);
            setChats(prev => prev.map(c => c.phone === selectedPhone ? { ...c, lastMessage: data.message.text, lastTimestamp: data.message.timestamp } : c));
          }
        } else {
          showToast('Erro ao enviar mensagem manual.', 'error');
        }
      } catch (e: any) {
        showToast('Falha no envio: ' + e.message, 'error');
      } finally {
        setSendingMessage(false);
        inputRef.current?.focus();
      }
    }
  };

  // Alternar se o Rick Guerra responde nesta conversa
  const handleToggleBotForChat = async () => {
    if (!selectedPhone) return;
    const currentChat = chats.find(c => c.phone === selectedPhone);
    const newEnabled = !(currentChat?.botEnabled !== false);

    try {
      const res = await fetch('/api/admin/whatsapp/chat/toggle-bot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: selectedPhone, enabled: newEnabled })
      });

      if (res.ok) {
        setChats(prev => prev.map(c => c.phone === selectedPhone ? { ...c, botEnabled: newEnabled, escalatedToHuman: !newEnabled } : c));
        showToast(newEnabled ? '⚡ Rick Guerra ativado para esta conversa.' : '⏸️ Rick Guerra pausado. Modo atendente humano.');
      }
    } catch (e) {
      console.error('Erro ao alternar bot:', e);
    }
  };

  // Restaurar conversas de demonstração
  const handleResetDemo = async () => {
    try {
      const res = await fetch('/api/admin/whatsapp/chat/reset-demo', { method: 'POST' });
      if (res.ok) {
        await fetchChats();
        if (chats.length > 0) {
          setSelectedPhone(chats[0].phone);
          await fetchChatMessages(chats[0].phone);
        }
        showToast('Conversas de demonstração restauradas com sucesso!', 'success');
      }
    } catch (e: any) {
      showToast('Erro ao restaurar conversas: ' + e.message, 'error');
    }
  };

  // Iniciar nova conversa
  const handleStartNewChat = () => {
    const clean = newChatPhone.replace(/\D/g, '');
    if (clean.length < 10) {
      showToast('Digite um telefone válido com DDD (ex: 11999998888).', 'error');
      return;
    }
    const existing = chats.find(c => c.phone === clean);
    if (!existing) {
      const newContact: ChatContact = {
        phone: clean,
        name: newChatName.trim() || clean,
        lastMessage: 'Conversa iniciada',
        lastTimestamp: new Date().toISOString(),
        unreadCount: 0,
        botEnabled: true,
        escalatedToHuman: false
      };
      setChats(prev => [newContact, ...prev]);
    }
    setSelectedPhone(clean);
    setShowNewChatModal(false);
    setNewChatPhone('');
    setNewChatName('');
    showToast(`Conversa aberta com ${clean}.`, 'success');
  };

  // Perguntas rápidas para teste imediato do simulador
  const quickTestQuestions = [
    'Tem festa hoje?',
    'Qual o dress code do clube?',
    'Posso entrar totalmente pelado?',
    'Qual o valor da entrada e como compro antecipado?',
    'O bar aceita cartão ou pix no final da comanda?',
    'Onde fica o RG Club e como chegar?',
    'Pode tirar fotos ou filmar dentro da casa?',
    'Tem armário para guardar minha roupa e mochila?'
  ];

  const selectedContact = chats.find(c => c.phone === selectedPhone);

  const filteredChats = chats.filter(chat => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || chat.name.toLowerCase().includes(q) || chat.phone.includes(q) || (chat.lastMessage || '').toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (filterTab === 'escalados') return chat.escalatedToHuman;
    if (filterTab === 'bot') return chat.botEnabled && !chat.escalatedToHuman;
    return true;
  });

  return (
    <div className={`flex flex-col ${standalone || isFullscreen ? 'fixed inset-0 z-50 w-screen h-screen' : 'h-[calc(100vh-140px)] min-h-[640px] max-w-[1600px] mx-auto rounded-xl border border-white/10'} bg-[#111b21] overflow-hidden shadow-2xl font-barlow select-none`}>
      
      {/* Toast Feedback */}
      {toastMessage && (
        <div className={`fixed top-6 right-6 z-50 text-black font-oswald font-bold px-5 py-2.5 uppercase tracking-wider shadow-2xl flex items-center gap-2.5 rounded-lg border text-sm transition-all duration-300 ${
          toastMessage.type === 'error'
            ? 'bg-red-500 text-white border-red-400'
            : toastMessage.type === 'info'
            ? 'bg-sky-400 text-black border-sky-300'
            : 'bg-[#25D366] text-black border-[#20bd5a]'
        }`}>
          <i className="ph-fill ph-whatsapp-logo text-xl"></i>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* CABEÇALHO SUPERIOR ESTILO APLICATIVO NATIVO WHATSAPP WEB */}
      <div className="bg-[#202c33] border-b border-[#2a3942] px-4 py-2 flex items-center justify-between shrink-0">
        
        {/* Lado Esquerdo: Identificação da Sessão & Controles */}
        <div className="flex items-center gap-3">
          {onBack && !standalone && (
            <button
              onClick={onBack}
              title="Voltar ao Painel"
              className="p-1.5 hover:bg-white/10 text-gray-400 hover:text-white rounded-lg transition-colors mr-1"
            >
              <i className="ph-bold ph-arrow-left text-lg"></i>
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#25D366] flex items-center justify-center text-black shadow-md">
              <i className="ph-fill ph-whatsapp-logo text-xl"></i>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-oswald font-bold text-sm tracking-wider uppercase text-white">
                  WhatsApp Web • RG Bar Club
                </span>
                <span className="bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/30 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#25D366] animate-pulse"></span>
                  Sessão Ativa
                </span>
              </div>
              <span className="text-[11px] text-gray-400 font-barlow flex items-center gap-1.5">
                <span>Atendente: <strong>Rick Guerra</strong></span>
                <span>•</span>
                <span className="text-emerald-400 font-mono">Respostas Automáticas Inteligentes</span>
              </span>
            </div>
          </div>
        </div>

        {/* Lado Direito: Ações & Janela Separada */}
        <div className="flex items-center gap-2">
          {/* Alternador de Som */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-lg border transition-colors ${soundEnabled ? 'text-[#25D366] border-[#25D366]/30 bg-[#25D366]/10' : 'text-gray-500 border-white/5 hover:text-gray-300'}`}
            title={soundEnabled ? 'Sons ativados' : 'Sons desativados'}
          >
            <i className={`ph-fill ${soundEnabled ? 'ph-speaker-high' : 'ph-speaker-slash'} text-base`}></i>
          </button>

          {/* Alternador de Aba: Sessão vs QR Code */}
          <div className="bg-[#111b21] p-0.5 rounded-lg border border-[#2a3942] flex items-center">
            <button
              onClick={() => setActiveTab('conversas')}
              className={`px-3 py-1 text-xs font-oswald uppercase tracking-wider rounded-md transition-all flex items-center gap-1.5 ${
                activeTab === 'conversas'
                  ? 'bg-[#005c4b] text-white font-bold shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <i className="ph-fill ph-chats-teardrop"></i>
              <span>Conversas & Bot</span>
            </button>
            <button
              onClick={() => setActiveTab('pareamento_qr')}
              className={`px-3 py-1 text-xs font-oswald uppercase tracking-wider rounded-md transition-all flex items-center gap-1.5 ${
                activeTab === 'pareamento_qr'
                  ? 'bg-[#005c4b] text-white font-bold shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <i className="ph-fill ph-qr-code"></i>
              <span>Parear Celular</span>
            </button>
          </div>

          {/* Botão de Abrir em Janela Separada */}
          {!standalone && (
            <button
              onClick={openInternalWhatsAppInWindow}
              className="bg-[#25D366] hover:bg-[#20bd5a] text-black font-oswald font-bold px-3 py-1.5 rounded-lg text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-md shadow-[#25D366]/20 cursor-pointer"
              title="Abrir esta sessão em uma janela de navegador dedicada"
            >
              <i className="ph-bold ph-arrow-square-out text-sm"></i>
              <span className="hidden sm:inline">Janela Separada</span>
            </button>
          )}

          {/* Regras e Glossário do Rick Guerra */}
          <button
            onClick={() => setShowRickSettings(true)}
            className="bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider transition-colors flex items-center gap-1.5"
            title="Ajustar respostas inteligentes do Rick Guerra"
          >
            <i className="ph-fill ph-robot text-rg-orange text-sm"></i>
            <span className="hidden md:inline">Regras do Bot</span>
          </button>

          {/* Restaurar Conversas de Demonstração */}
          <button
            onClick={handleResetDemo}
            className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            title="Restaurar conversas de demonstração para testes"
          >
            <i className="ph-bold ph-arrow-counter-clockwise text-base"></i>
          </button>

          {/* Alternar Tela Cheia */}
          {!standalone && (
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              title={isFullscreen ? 'Reduzir tela' : 'Tela cheia'}
            >
              <i className={`ph-bold ${isFullscreen ? 'ph-corners-in' : 'ph-corners-out'} text-base`}></i>
            </button>
          )}
        </div>
      </div>

      {/* ÁREA PRINCIPAL DA APLICAÇÃO WHATSAPP WEB */}
      {activeTab === 'pareamento_qr' ? (
        /* TELA DE PAREAMENTO COM QR CODE */
        <div className="flex-1 bg-[#111b21] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
          <div className="bg-[#1f2c34] border border-[#2a3942] rounded-2xl p-8 max-w-xl w-full shadow-2xl flex flex-col items-center">
            <div className="w-14 h-14 rounded-full bg-[#00a884] flex items-center justify-center text-white text-3xl mb-4 shadow-lg shadow-[#00a884]/30">
              <i className="ph-fill ph-whatsapp-logo"></i>
            </div>
            <h2 className="text-2xl font-oswald uppercase tracking-wider text-white mb-2">
              Conectar WhatsApp Físico ao Sistema
            </h2>
            <p className="text-gray-300 text-sm font-barlow mb-6 max-w-md">
              Aponte a câmera do celular através de <strong>Aparelhos Conectados</strong> no WhatsApp para parear o número oficial da casa.
            </p>

            <div className="bg-white p-4 rounded-xl shadow-xl mb-6">
              <QRCodeSVG
                value={connectionStatus.qrCode || `2@${Date.now()},rgbarclub,active`}
                size={220}
                level="M"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveTab('conversas')}
                className="bg-[#25D366] hover:bg-[#20bd5a] text-black font-oswald font-bold px-6 py-2.5 rounded-lg text-xs uppercase tracking-wider transition-all flex items-center gap-2"
              >
                <i className="ph-fill ph-chats-teardrop text-base"></i>
                Ir para o Simulador de Conversas
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* SESSÃO REAL DO WHATSAPP WEB (LAYOUT AUTÊNTICO 2 COLUNAS) */
        <div className="flex-1 flex overflow-hidden">
          
          {/* COLUNA ESQUERDA: LISTA DE CONVERSAS */}
          <div className="w-full md:w-[380px] lg:w-[410px] bg-[#111b21] border-r border-[#2a3942] flex flex-col shrink-0">
            
            {/* Cabeçalho do Perfil da Sidebar */}
            <div className="bg-[#202c33] p-3 border-b border-[#2a3942] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#005c4b] border border-[#25D366]/40 flex items-center justify-center text-white font-oswald font-bold text-base shadow-sm">
                  RG
                </div>
                <div>
                  <div className="font-oswald text-xs uppercase tracking-wider text-white font-bold flex items-center gap-1.5">
                    Rick Guerra
                    <span className="w-2 h-2 rounded-full bg-[#25D366]"></span>
                  </div>
                  <div className="text-[11px] text-gray-400 font-mono">
                    RG Bar Club • Online
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 text-gray-300">
                <button
                  onClick={() => setShowNewChatModal(true)}
                  className="p-2 hover:bg-white/5 rounded-full transition-colors text-gray-300 hover:text-white"
                  title="Nova conversa com número de telefone"
                >
                  <i className="ph-bold ph-chat-circle-dots text-xl"></i>
                </button>
                <button
                  onClick={() => fetchChats()}
                  className="p-2 hover:bg-white/5 rounded-full transition-colors text-gray-300 hover:text-white"
                  title="Atualizar lista de conversas"
                >
                  <i className="ph-bold ph-arrows-clockwise text-xl"></i>
                </button>
              </div>
            </div>

            {/* Caixa de Pesquisa e Filtros */}
            <div className="p-2 bg-[#111b21] border-b border-[#2a3942] space-y-2">
              <div className="relative">
                <i className="ph-bold ph-magnifying-glass absolute left-3 top-2.5 text-gray-400 text-sm"></i>
                <input
                  type="text"
                  placeholder="Pesquisar conversa ou cliente"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-[#202c33] text-white text-xs pl-9 pr-7 py-2 rounded-lg outline-none focus:ring-1 focus:ring-[#25D366] placeholder:text-gray-400 font-barlow"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-2 text-gray-400 hover:text-white">
                    <i className="ph-bold ph-x text-xs"></i>
                  </button>
                )}
              </div>

              {/* Filtros em Pílulas */}
              <div className="flex gap-1.5">
                <button
                  onClick={() => setFilterTab('todos')}
                  className={`text-[11px] font-oswald uppercase tracking-wider px-3 py-1 rounded-full transition-colors ${
                    filterTab === 'todos' ? 'bg-[#005c4b] text-white font-bold' : 'bg-[#202c33] text-gray-400 hover:text-white'
                  }`}
                >
                  Todas ({chats.length})
                </button>
                <button
                  onClick={() => setFilterTab('bot')}
                  className={`text-[11px] font-oswald uppercase tracking-wider px-3 py-1 rounded-full transition-colors flex items-center gap-1 ${
                    filterTab === 'bot' ? 'bg-[#005c4b] text-[#25D366] font-bold' : 'bg-[#202c33] text-gray-400 hover:text-white'
                  }`}
                >
                  <i className="ph-fill ph-robot text-xs"></i>
                  Rick Ativo
                </button>
                <button
                  onClick={() => setFilterTab('escalados')}
                  className={`text-[11px] font-oswald uppercase tracking-wider px-3 py-1 rounded-full transition-colors flex items-center gap-1 ${
                    filterTab === 'escalados' ? 'bg-amber-600 text-white font-bold' : 'bg-[#202c33] text-gray-400 hover:text-white'
                  }`}
                >
                  <i className="ph-fill ph-user text-xs"></i>
                  Humano
                </button>
              </div>
            </div>

            {/* Lista dos Contatos da Conversa */}
            <div className="flex-1 overflow-y-auto divide-y divide-[#202c33]">
              {filteredChats.length === 0 ? (
                <div className="p-8 text-center text-gray-500 space-y-3">
                  <i className="ph-fill ph-chat-circle-dots text-4xl text-gray-600"></i>
                  <p className="text-xs font-barlow">Nenhuma conversa encontrada com este filtro.</p>
                  <button
                    onClick={handleResetDemo}
                    className="text-xs text-[#25D366] font-oswald uppercase tracking-wider hover:underline"
                  >
                    Restaurar contatos de demonstração
                  </button>
                </div>
              ) : (
                filteredChats.map(chat => {
                  const isSelected = selectedPhone === chat.phone;
                  return (
                    <div
                      key={chat.phone}
                      onClick={() => setSelectedPhone(chat.phone)}
                      className={`p-3 flex items-center gap-3 cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#2a3942]' : 'hover:bg-[#202c33]'
                      }`}
                    >
                      {/* Avatar do Contato */}
                      <div className="w-12 h-12 rounded-full bg-[#202c33] border border-[#2a3942] flex items-center justify-center text-white font-oswald font-bold text-sm shrink-0 shadow-sm">
                        {chat.name.slice(0, 2).toUpperCase()}
                      </div>

                      {/* Informações do Contato */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-barlow font-semibold text-sm text-white truncate">
                            {chat.name}
                          </h4>
                          <span className="text-[10px] text-gray-400 font-mono shrink-0 ml-1">
                            {chat.lastTimestamp
                              ? new Date(chat.lastTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                              : ''}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-1">
                          <p className="text-xs text-gray-400 font-barlow truncate">
                            {isSelected && isRickTyping ? (
                              <span className="text-[#25D366] font-medium animate-pulse flex items-center gap-1">
                                <i className="ph-bold ph-dots-three text-base"></i>
                                Rick Guerra digitando...
                              </span>
                            ) : (
                              chat.lastMessage || 'Conversa pronta para interação'
                            )}
                          </p>

                          <div className="flex items-center gap-1 shrink-0">
                            {chat.botEnabled !== false ? (
                              <span className="w-2 h-2 rounded-full bg-[#25D366]" title="Rick Guerra ativo"></span>
                            ) : (
                              <span className="w-2 h-2 rounded-full bg-amber-400" title="Atendimento manual humano"></span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

          </div>

          {/* COLUNA DIREITA: JANELA DO CHAT ATIVO COM O SIMULADOR INTELIGENTE */}
          <div className="flex-1 flex flex-col bg-[#0b141a] relative">
            
            {selectedContact ? (
              <>
                {/* CABEÇALHO DO CHAT ATIVO */}
                <div className="bg-[#202c33] p-3 border-b border-[#2a3942] flex items-center justify-between shrink-0 z-10 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#005c4b] border border-[#25D366]/40 flex items-center justify-center text-white font-oswald font-bold text-base shadow-sm">
                      {selectedContact.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-barlow font-bold text-sm text-white flex items-center gap-2">
                        {selectedContact.name}
                        {selectedContact.botEnabled !== false ? (
                          <span className="text-[10px] font-oswald uppercase tracking-wider bg-[#005c4b] text-[#25D366] px-2 py-0.5 rounded-full font-bold border border-[#25D366]/30">
                            ⚡ Rick Guerra Ativo
                          </span>
                        ) : (
                          <span className="text-[10px] font-oswald uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold">
                            👤 Operador Humano
                          </span>
                        )}
                      </h3>
                      <div className="text-xs font-mono">
                        {isRickTyping ? (
                          <span className="text-[#25D366] font-semibold flex items-center gap-1 animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#25D366] inline-block animate-ping"></span>
                            digitando...
                          </span>
                        ) : (
                          <span className="text-gray-400">
                            {selectedContact.phone} • visto por último hoje às {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Controles do Chat Ativo */}
                  <div className="flex items-center gap-2">
                    {/* Alternador de Pausa/Ativação do Rick */}
                    <button
                      onClick={handleToggleBotForChat}
                      className={`px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-colors border ${
                        selectedContact.botEnabled !== false
                          ? 'bg-[#005c4b] border-[#25D366]/40 text-[#25D366] hover:bg-[#00705b]'
                          : 'bg-white/5 border-white/10 text-gray-300 hover:text-white'
                      }`}
                      title="Alternar Rick Guerra ou Atendente Humano nesta conversa"
                    >
                      <i className="ph-fill ph-robot text-sm"></i>
                      <span>{selectedContact.botEnabled !== false ? 'Pausar Bot' : 'Ativar Rick'}</span>
                    </button>
                  </div>
                </div>

                {/* ÁREA DE ROLAGEM DAS MENSAGENS COM O PAPEL DE PAREDE WHATSAPP */}
                <div 
                  className="flex-1 overflow-y-auto p-4 space-y-3 relative"
                  style={{
                    backgroundColor: '#0b141a',
                    backgroundImage: `radial-gradient(circle at 50% 50%, rgba(255,255,255,0.03) 1px, transparent 1px)`,
                    backgroundSize: '24px 24px'
                  }}
                >
                  {/* Aviso de Criptografia e Regras do Rick Guerra */}
                  <div className="flex justify-center my-2">
                    <div className="bg-[#182229] border border-white/5 rounded-lg px-4 py-2 text-center max-w-md shadow-sm">
                      <div className="text-[#8696a0] text-[11px] font-barlow flex items-center justify-center gap-1.5 mb-0.5">
                        <i className="ph-fill ph-lock-key text-xs text-amber-400"></i>
                        <span>Criptografia de Ponta a Ponta & Motor Rick Guerra Ativo</span>
                      </div>
                      <p className="text-[11px] text-gray-400 font-barlow leading-tight">
                        Todas as mensagens recebidas são lidas pelo motor de regras do clube e respondidas automaticamente.
                      </p>
                    </div>
                  </div>

                  {/* Lista das Mensagens */}
                  {activeMessages.map(msg => {
                    const isMe = msg.fromMe;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-fade-in`}
                      >
                        <div
                          className={`max-w-[85%] md:max-w-[70%] rounded-lg px-3.5 py-2.5 text-sm relative shadow-md ${
                            isMe
                              ? 'bg-[#005c4b] text-white rounded-tr-none border border-[#005c4b]'
                              : 'bg-[#202c33] text-[#e9edef] rounded-tl-none border border-[#2a3942]'
                          }`}
                        >
                          {/* Identificação do Remetente */}
                          <div className="flex items-center justify-between gap-3 mb-1 text-[11px]">
                            {isMe ? (
                              <span className="font-oswald uppercase tracking-wider text-emerald-300 font-bold flex items-center gap-1">
                                {msg.isBot ? (
                                  <>
                                    <i className="ph-fill ph-robot"></i>
                                    <span>Rick Guerra (Automático)</span>
                                  </>
                                ) : (
                                  <>
                                    <i className="ph-fill ph-user"></i>
                                    <span>Operador Manual</span>
                                  </>
                                )}
                              </span>
                            ) : (
                              <span className="font-oswald uppercase tracking-wider text-sky-400 font-bold flex items-center gap-1">
                                <i className="ph-fill ph-user-circle"></i>
                                <span>{msg.senderName || 'Cliente'}</span>
                              </span>
                            )}
                          </div>

                          {/* Texto da Mensagem */}
                          <div className="whitespace-pre-wrap font-barlow leading-relaxed text-sm break-words select-text">
                            {msg.text}
                          </div>

                          {/* Horário & Ticks de Leitura */}
                          <div className="text-[10px] text-gray-300/70 font-mono mt-1 text-right flex items-center justify-end gap-1 select-none">
                            <span>
                              {msg.timestamp
                                ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                : ''}
                            </span>
                            {isMe && (
                              <i className="ph-bold ph-checks text-[#53bdeb] text-sm" title="Lida pelo destinatário"></i>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* BALÃO DE "DIGITANDO..." DO RICK GUERRA EM TEMPO REAL */}
                  {isRickTyping && (
                    <div className="flex flex-col items-end animate-fade-in">
                      <div className="bg-[#005c4b]/80 border border-[#25D366]/40 rounded-lg rounded-tr-none px-4 py-2 shadow-md flex items-center gap-2">
                        <span className="text-xs font-oswald uppercase tracking-wider text-emerald-300 font-bold flex items-center gap-1.5">
                          <i className="ph-fill ph-robot animate-bounce"></i>
                          Rick Guerra está digitando
                        </span>
                        <div className="flex items-center gap-1 ml-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#25D366] animate-bounce"></span>
                          <span className="w-1.5 h-1.5 rounded-full bg-[#25D366] animate-bounce [animation-delay:0.2s]"></span>
                          <span className="w-1.5 h-1.5 rounded-full bg-[#25D366] animate-bounce [animation-delay:0.4s]"></span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* BARRA DE ATALHOS: PERGUNTAS RÁPIDAS DE TESTE IMEDIATO */}
                <div className="bg-[#182229] border-t border-[#2a3942] px-3 py-2 flex items-center gap-2 overflow-x-auto scrollbar-thin">
                  <span className="text-[11px] font-oswald uppercase tracking-wider text-rg-orange shrink-0 flex items-center gap-1 font-bold">
                    <i className="ph-fill ph-lightning"></i>
                    Testar Pergunta:
                  </span>
                  {quickTestQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isRickTyping || sendingMessage}
                      onClick={() => handleSendMessage(q)}
                      className="text-left px-2.5 py-1 rounded-full bg-[#202c33] hover:bg-[#005c4b] border border-white/10 hover:border-[#25D366]/50 text-gray-300 hover:text-white text-xs font-barlow whitespace-nowrap transition-all shrink-0 cursor-pointer"
                    >
                      💬 "{q}"
                    </button>
                  ))}
                </div>

                {/* BARRA INFERIOR DE ENVIO DE MENSAGENS COM SELETOR DE MODO */}
                <div className="p-3 bg-[#202c33] border-t border-[#2a3942] space-y-2 shrink-0">
                  
                  {/* Seletor de Modo: Cliente vs Operador */}
                  <div className="flex items-center justify-between text-xs font-oswald uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400 font-bold">Modo de Envio:</span>
                      <div className="bg-[#111b21] p-0.5 rounded-md border border-[#2a3942] flex items-center">
                        <button
                          type="button"
                          onClick={() => setSimulationMode('cliente')}
                          className={`px-2.5 py-0.5 rounded text-[11px] transition-all flex items-center gap-1.5 cursor-pointer ${
                            simulationMode === 'cliente'
                              ? 'bg-[#25D366] text-black font-bold shadow-sm'
                              : 'text-gray-400 hover:text-white'
                          }`}
                        >
                          <i className="ph-fill ph-user"></i>
                          <span>Enviar como Cliente (Simulador Auto-Resposta)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSimulationMode('operador')}
                          className={`px-2.5 py-0.5 rounded text-[11px] transition-all flex items-center gap-1.5 cursor-pointer ${
                            simulationMode === 'operador'
                              ? 'bg-[#005c4b] text-white font-bold shadow-sm'
                              : 'text-gray-400 hover:text-white'
                          }`}
                        >
                          <i className="ph-fill ph-shield-check"></i>
                          <span>Enviar como Operador Humano</span>
                        </button>
                      </div>
                    </div>

                    <span className="text-[11px] font-barlow text-gray-400 hidden sm:inline">
                      {simulationMode === 'cliente'
                        ? '⚡ Ao enviar, o Rick Guerra lerá a mensagem e responderá automaticamente em tempo real.'
                        : '👤 Envia mensagem direta do operador na conversa.'}
                    </span>
                  </div>

                  {/* Campo de Entrada e Botões */}
                  <form
                    onSubmit={e => {
                      e.preventDefault();
                      handleSendMessage();
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      ref={inputRef}
                      type="text"
                      placeholder={
                        simulationMode === 'cliente'
                          ? 'Escreva a mensagem do cliente para testar a resposta automática do Rick Guerra...'
                          : 'Digite a mensagem manual como operador...'
                      }
                      value={messageInput}
                      onChange={e => setMessageInput(e.target.value)}
                      disabled={sendingMessage || isRickTyping}
                      className="flex-1 bg-[#2a3942] text-white text-sm px-4 py-2.5 rounded-lg outline-none focus:ring-1 focus:ring-[#25D366] placeholder:text-gray-400 font-barlow"
                    />

                    <button
                      type="submit"
                      disabled={!messageInput.trim() || sendingMessage || isRickTyping}
                      className={`px-5 py-2.5 rounded-lg font-oswald text-xs uppercase tracking-wider font-bold transition-all flex items-center gap-2 cursor-pointer ${
                        simulationMode === 'cliente'
                          ? 'bg-[#25D366] hover:bg-[#20bd5a] text-black shadow-md shadow-[#25D366]/20'
                          : 'bg-[#005c4b] hover:bg-[#00705b] text-white'
                      } disabled:opacity-40 disabled:cursor-not-allowed`}
                    >
                      {sendingMessage || isRickTyping ? (
                        <>
                          <i className="ph ph-spinner animate-spin text-base"></i>
                          <span>Lendo...</span>
                        </>
                      ) : (
                        <>
                          <i className="ph-bold ph-paper-plane-right text-base"></i>
                          <span>{simulationMode === 'cliente' ? 'Simular e Responder' : 'Enviar'}</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </>
            ) : (
              /* ESTADO SEM NENHUMA CONVERSA SELECIONADA */
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#202c33] border border-white/10 flex items-center justify-center text-[#25D366] text-3xl shadow-xl">
                  <i className="ph-fill ph-whatsapp-logo"></i>
                </div>
                <h3 className="text-xl font-oswald uppercase tracking-wider text-white">
                  WhatsApp Web • RG Bar Club
                </h3>
                <p className="text-sm font-barlow text-gray-400 max-w-md">
                  Selecione uma conversa ao lado para visualizar a troca de mensagens com o cliente e acompanhar as respostas automáticas do Rick Guerra.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={handleResetDemo}
                    className="bg-[#25D366] hover:bg-[#20bd5a] text-black font-oswald font-bold px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition-all"
                  >
                    Carregar Conversas de Demonstração
                  </button>
                </div>
              </div>
            )}

          </div>

        </div>
      )}

      {/* MODAL: NOVA CONVERSA */}
      {showNewChatModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-[#1f2c34] border border-[#2a3942] rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-oswald uppercase tracking-wider text-white text-lg flex items-center gap-2">
                <i className="ph-bold ph-chat-circle-dots text-[#25D366]"></i>
                Iniciar Nova Conversa no WhatsApp
              </h3>
              <button
                onClick={() => setShowNewChatModal(false)}
                className="text-gray-400 hover:text-white p-1"
              >
                <i className="ph-bold ph-x text-lg"></i>
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-oswald uppercase tracking-wider text-gray-300 mb-1">
                  Telefone com DDD (apenas números)
                </label>
                <input
                  type="text"
                  placeholder="Ex: 11999998888"
                  value={newChatPhone}
                  onChange={e => setNewChatPhone(e.target.value)}
                  className="w-full bg-[#111b21] border border-white/10 text-white text-sm px-3 py-2 rounded-lg outline-none focus:ring-1 focus:ring-[#25D366]"
                />
              </div>

              <div>
                <label className="block text-xs font-oswald uppercase tracking-wider text-gray-300 mb-1">
                  Nome do Cliente (opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Carlos Eduardo"
                  value={newChatName}
                  onChange={e => setNewChatName(e.target.value)}
                  className="w-full bg-[#111b21] border border-white/10 text-white text-sm px-3 py-2 rounded-lg outline-none focus:ring-1 focus:ring-[#25D366]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                onClick={() => setShowNewChatModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-oswald uppercase tracking-wider text-gray-400 hover:text-white bg-white/5"
              >
                Cancelar
              </button>
              <button
                onClick={handleStartNewChat}
                className="px-5 py-2 rounded-lg text-xs font-oswald uppercase tracking-wider font-bold bg-[#25D366] text-black hover:bg-[#20bd5a]"
              >
                Abrir Conversa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONFIGURAÇÃO DE REGRAS E GLOSSÁRIO DO RICK GUERRA */}
      {showRickSettings && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-[#111b21] border border-[#2a3942] rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-[#202c33] p-4 border-b border-[#2a3942] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#005c4b] flex items-center justify-center text-[#25D366] text-xl">
                  <i className="ph-fill ph-robot"></i>
                </div>
                <div>
                  <h3 className="font-oswald text-base uppercase tracking-wider text-white font-bold">
                    Regras de Respostas Automáticas • Rick Guerra
                  </h3>
                  <span className="text-xs text-gray-400 font-barlow">
                    Edite as respostas automáticas, palavras-chave e delay de digitação do WhatsApp
                  </span>
                </div>
              </div>

              <button
                onClick={() => setShowRickSettings(false)}
                className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/10"
              >
                <i className="ph-bold ph-x text-lg"></i>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              <AdminWhatsAppConfig onBack={() => setShowRickSettings(false)} />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
