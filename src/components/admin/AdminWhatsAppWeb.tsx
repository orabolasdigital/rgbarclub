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
}

export function AdminWhatsAppWeb({ onBack }: AdminWhatsAppWebProps) {
  const [connectionStatus, setConnectionStatus] = useState<WhatsAppStatus>({
    status: 'disconnected',
    qrCode: null,
    connectedPhone: null,
    connectedName: null,
    lastConnectedAt: null
  });

  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  // Conversas e Mensagens
  const [chats, setChats] = useState<ChatContact[]>([]);
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [activeMessages, setActiveMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  // Filtro e Busca
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'todos' | 'escalados' | 'bot'>('todos');

  // Modal de Nova Conversa
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatPhone, setNewChatPhone] = useState('');
  const [newChatName, setNewChatName] = useState('');

  // Modal do Glossário / Configurações do Rick Guerra
  const [showRickSettings, setShowRickSettings] = useState(false);

  // Popover de Respostas Rápidas
  const [showQuickReplies, setShowQuickReplies] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // 1. Polling de status e conexão
  useEffect(() => {
    fetchStatus();
    const interval = setInterval(() => {
      fetchStatus(true);
      if (connectionStatus.status === 'connected') {
        fetchChats(true);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [connectionStatus.status]);

  // 2. Carregar chats quando conectar
  useEffect(() => {
    if (connectionStatus.status === 'connected') {
      fetchChats();
    }
  }, [connectionStatus.status]);

  // 3. Carregar mensagens ao selecionar chat
  useEffect(() => {
    if (selectedPhone) {
      fetchChatMessages(selectedPhone);
    } else {
      setActiveMessages([]);
    }
  }, [selectedPhone]);

  // Auto-scroll para última mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages]);

  const fetchStatus = async (silent: boolean = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await fetch('/api/admin/whatsapp/status');
      if (res.ok) {
        const data = await res.json();
        setConnectionStatus(data);
      }
    } catch (e) {
      console.error('Erro ao verificar status WhatsApp:', e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const fetchChats = async (silent: boolean = false) => {
    try {
      const res = await fetch('/api/admin/whatsapp/chats');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.chats)) {
          setChats(data.chats);
          // Se tiver um selecionado, recarrega mensagens em background
          if (selectedPhone) {
            fetchChatMessages(selectedPhone, true);
          }
        }
      }
    } catch (e) {
      console.error('Erro ao buscar conversas:', e);
    }
  };

  const fetchChatMessages = async (phone: string, silent: boolean = false) => {
    try {
      if (!silent) setLoadingMessages(true);
      const res = await fetch(`/api/admin/whatsapp/chat/${phone}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setActiveMessages(data.messages);
        }
      }
    } catch (e) {
      console.error('Erro ao buscar mensagens do chat:', e);
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  };

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const res = await fetch('/api/admin/whatsapp/connect', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setConnectionStatus(data);
        showToast('Iniciando pareamento. Aponte seu celular para o QR Code!');
      } else {
        alert('Erro ao iniciar conexão com WhatsApp.');
      }
    } catch (e: any) {
      alert('Falha de conexão: ' + e.message);
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Deseja desconectar esta sessão do WhatsApp Web?')) return;
    setDisconnecting(true);
    try {
      const res = await fetch('/api/admin/whatsapp/disconnect', { method: 'POST' });
      if (res.ok) {
        await fetchStatus();
        setSelectedPhone(null);
        setActiveMessages([]);
        showToast('WhatsApp desconectado.');
      }
    } catch (e: any) {
      alert('Erro ao desconectar: ' + e.message);
    } finally {
      setDisconnecting(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!messageInput.trim() || !selectedPhone || sendingMessage) return;

    const textToSend = messageInput.trim();
    setMessageInput('');
    setSendingMessage(true);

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
        }
        fetchChats(true);
      } else {
        const err = await res.json();
        alert('Erro ao enviar mensagem: ' + (err.error || 'Falha na transmissão'));
        setMessageInput(textToSend); // restaura texto
      }
    } catch (e: any) {
      alert('Erro de conexão ao enviar: ' + e.message);
      setMessageInput(textToSend);
    } finally {
      setSendingMessage(false);
    }
  };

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
        showToast(newEnabled ? 'Rick Guerra ativado para esta conversa.' : 'Conversa assumida pelo operador humano.');
      }
    } catch (e) {
      console.error('Erro ao alternar bot:', e);
    }
  };

  const handleStartNewChat = () => {
    const clean = newChatPhone.replace(/\D/g, '');
    if (clean.length < 10) {
      alert('Por favor digite um número válido com DDD (ex: 11999998888).');
      return;
    }
    const existing = chats.find(c => c.phone === clean);
    if (!existing) {
      const newContact: ChatContact = {
        phone: clean,
        name: newChatName.trim() || clean,
        lastMessage: 'Nova conversa iniciada',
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
  };

  const selectedContact = chats.find(c => c.phone === selectedPhone);

  const filteredChats = chats.filter(chat => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || chat.name.toLowerCase().includes(q) || chat.phone.includes(q) || (chat.lastMessage || '').toLowerCase().includes(q);
    if (!matchesSearch) return false;

    if (filterTab === 'escalados') return chat.escalatedToHuman;
    if (filterTab === 'bot') return chat.botEnabled && !chat.escalatedToHuman;
    return true;
  });

  const quickReplies = [
    { label: 'Saudação Rick', text: 'Fala aí! 👊 Aqui é o Rick do RG Club. Como posso te ajudar hoje?' },
    { label: 'Dress Code', text: 'Fala aí! No RG a gente curte no conceito naturista: cueca, sunga, jockstrap ou totalmente pelado. Não é permitido calça ou camiseta nas áreas comuns.' },
    { label: 'Valores e Agenda', text: 'Dá uma olhada na nossa programação completa e ingressos antecipados pelo site oficial: https://www.rgbarclub.com/agenda' },
    { label: 'Horário do Bar', text: 'Nosso bar conta com cervejas geladas, drinks e combos com pagamento prático na saída via Pix, Cartão ou Dinheiro! 🍻' },
    { label: 'Privacidade & Celular', text: 'Privacidade e sigilo são sagrados no RG! 🔒 É proibido filmar ou fotografar nas áreas do clube. O celular é permitido apenas na recepção e vestiário.' },
    { label: 'Localização', text: 'Estamos localizados na Rua Rio Grande, 429 - Vila Mariana, São Paulo/SP. Próximo às estações Ana Rosa e Vila Mariana do metrô.' }
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] min-h-[640px] max-w-[1550px] mx-auto bg-[#0c1317] border border-white/10 rounded-xl overflow-hidden shadow-2xl animate-fade-in font-barlow">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-[#25D366] text-black font-oswald font-bold px-6 py-3 uppercase tracking-wider shadow-2xl flex items-center gap-3 rounded">
          <i className="ph-fill ph-whatsapp-logo text-xl"></i>
          {toastMessage}
        </div>
      )}

      {/* HEADER SUPERIOR NO ESTILO WHATSAPP WEB */}
      <header className="bg-[#1f2c34] border-b border-white/10 px-5 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="text-gray-400 hover:text-white p-2 hover:bg-white/5 rounded-full transition-colors flex items-center justify-center mr-1"
              title="Voltar ao Painel"
            >
              <i className="ph-bold ph-arrow-left text-xl"></i>
            </button>
          )}

          <div className="w-10 h-10 rounded-full bg-[#25D366]/20 border border-[#25D366]/50 flex items-center justify-center text-[#25D366] text-2xl shrink-0">
            <i className="ph-fill ph-whatsapp-logo"></i>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-oswald text-white uppercase text-base tracking-wider flex items-center gap-2">
                WhatsApp Web Oficial
                <span className="text-[11px] font-barlow text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold">
                  Módulo Conversas
                </span>
              </h1>
            </div>
            <p className="text-xs text-gray-400 font-barlow flex items-center gap-2">
              {connectionStatus.status === 'connected' ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-[#25D366] animate-pulse"></span>
                  Conectado como <strong className="text-white">{connectionStatus.connectedName || 'RG Club'}</strong> ({connectionStatus.connectedPhone || 'WhatsApp'})
                </>
              ) : connectionStatus.status === 'waiting_qr' ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                  Aguardando leitura do QR Code pelo celular...
                </>
              ) : connectionStatus.status === 'connecting' ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
                  Iniciando serviço do WhatsApp...
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-red-400"></span>
                  Desconectado. Faça login apontando a câmera do celular.
                </>
              )}
            </p>
          </div>
        </div>

        {/* Ações do Header */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowRickSettings(true)}
            className="bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#ff4d00]/50 text-gray-300 hover:text-white px-3.5 py-1.5 rounded text-xs font-oswald uppercase tracking-wider transition-colors flex items-center gap-2"
            title="Configurar Respostas e Regras do Atendente Rick Guerra"
          >
            <i className="ph-fill ph-robot text-[#ff4d00] text-base"></i>
            <span className="hidden sm:inline">Regras Rick Guerra</span>
          </button>

          {connectionStatus.status === 'connected' ? (
            <button
              onClick={handleDisconnect}
              disabled={disconnecting}
              className="bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 hover:text-red-200 px-3.5 py-1.5 rounded text-xs font-oswald uppercase tracking-wider transition-colors flex items-center gap-1.5"
              title="Desconectar sessão do WhatsApp"
            >
              <i className="ph-bold ph-sign-out text-sm"></i>
              <span>{disconnecting ? 'Saindo...' : 'Desconectar'}</span>
            </button>
          ) : (
            <button
              onClick={handleConnect}
              disabled={connecting}
              className="bg-[#25D366] hover:bg-[#20bd5a] text-black font-oswald font-bold px-4 py-1.5 rounded text-xs uppercase tracking-wider transition-colors flex items-center gap-2 shadow-lg shadow-[#25D366]/20"
            >
              <i className="ph-bold ph-qr-code text-base"></i>
              <span>{connecting ? 'Gerando...' : 'Conectar com QR Code'}</span>
            </button>
          )}
        </div>
      </header>

      {/* ÁREA PRINCIPAL: SE DESCONECTADO -> TELA DE PAREAMENTO QR CODE */}
      {connectionStatus.status !== 'connected' ? (
        <div className="flex-1 flex flex-col md:flex-row items-center justify-center p-6 md:p-12 gap-8 md:gap-16 bg-[#111b21] overflow-y-auto">
          {/* Instruções passo a passo */}
          <div className="max-w-md space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-oswald uppercase tracking-widest text-[#25D366] font-bold">
                Conexão Web Rápida e Direta
              </span>
              <h2 className="text-2xl md:text-3xl font-oswald text-white uppercase tracking-wider leading-tight">
                Use o WhatsApp no seu navegador como no WhatsApp Web
              </h2>
              <p className="text-gray-400 text-sm leading-relaxed">
                Conecte o número do RG Bar Club para visualizar conversas ativas, responder clientes ao vivo e deixar o atendente virtual do Rick Guerra funcionando em segundo plano.
              </p>
            </div>

            <ol className="space-y-3.5 text-sm text-gray-300 font-barlow">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-white/10 text-white font-oswald flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  1
                </span>
                <span>Abra o <strong>WhatsApp</strong> no seu celular.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-white/10 text-white font-oswald flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  2
                </span>
                <span>Toque em <strong>Mais opções</strong> (⋮ no Android) ou <strong>Configurações</strong> (no iPhone).</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-white/10 text-white font-oswald flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  3
                </span>
                <span>Selecione <strong>Aparelhos conectados</strong> e depois <strong>Conectar um aparelho</strong>.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-white/10 text-white font-oswald flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  4
                </span>
                <span>Aponte seu celular para a tela para capturar o código QR ao lado.</span>
              </li>
            </ol>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleConnect}
                disabled={connecting}
                className="bg-[#25D366] hover:bg-[#20bd5a] text-black font-oswald font-bold px-6 py-3 rounded uppercase tracking-wider text-sm transition-all flex items-center justify-center gap-2 shadow-xl shadow-[#25D366]/20"
              >
                <i className="ph-bold ph-arrows-clockwise text-lg"></i>
                {connecting ? 'Gerando novo QR Code...' : 'Gerar / Atualizar QR Code'}
              </button>

              <button
                onClick={() => setShowRickSettings(true)}
                className="bg-white/5 hover:bg-white/10 border border-white/20 text-white font-oswald px-4 py-3 rounded uppercase tracking-wider text-sm transition-colors flex items-center justify-center gap-2"
              >
                <i className="ph-fill ph-book-open text-base text-[#ff4d00]"></i>
                Ver Glossário de Respostas
              </button>
            </div>
          </div>

          {/* Card do QR Code com visual autêntico do WhatsApp Web */}
          <div className="bg-[#1f2c34] border border-white/10 p-6 md:p-8 rounded-2xl shadow-2xl flex flex-col items-center text-center max-w-sm w-full">
            <div className="w-full flex justify-between items-center mb-4 text-xs font-oswald uppercase tracking-wider text-gray-400">
              <span className="flex items-center gap-1.5">
                <i className="ph-fill ph-qr-code text-[#25D366]"></i>
                Código QR de Pareamento
              </span>
              {connectionStatus.qrCode && (
                <span className="text-[#25D366] flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#25D366] animate-pulse"></span>
                  Pronto para ler
                </span>
              )}
            </div>

            {/* Renderização do QR Code com SVG de alta nitidez */}
            <div className="relative p-4 bg-white rounded-xl shadow-2xl flex items-center justify-center min-w-[240px] min-h-[240px]">
              {connectionStatus.qrCode ? (
                <QRCodeSVG
                  value={connectionStatus.qrCode}
                  size={240}
                  level="M"
                  includeMargin={false}
                />
              ) : connecting || connectionStatus.status === 'connecting' ? (
                <div className="flex flex-col items-center justify-center p-6 space-y-3">
                  <i className="ph ph-spinner animate-spin text-4xl text-[#1f2c34]"></i>
                  <span className="text-xs font-oswald uppercase text-gray-700 tracking-wider font-bold">
                    Carregando código QR...
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-6 space-y-3">
                  <i className="ph-fill ph-device-mobile text-5xl text-gray-400"></i>
                  <p className="text-xs text-gray-600 font-barlow text-center">
                    Clique em <strong>"Gerar QR Code"</strong> para conectar o WhatsApp da casa.
                  </p>
                </div>
              )}
            </div>

            <p className="text-xs text-gray-400 mt-4 font-barlow max-w-[260px] leading-relaxed">
              Mantenha o celular conectado à internet durante o primeiro pareamento.
            </p>
          </div>
        </div>
      ) : (
        /* ÁREA PRINCIPAL: CONECTADO -> LAYOUT DE DUAS COLUNAS DO WHATSAPP WEB */
        <div className="flex-1 flex overflow-hidden">
          {/* COLUNA DA ESQUERDA: LISTA DE CONVERSAS */}
          <div className="w-full md:w-[380px] lg:w-[420px] bg-[#111b21] border-r border-white/10 flex flex-col shrink-0">
            {/* Topo do painel de conversas */}
            <div className="bg-[#1f2c34] p-3 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#005c4b] border border-[#25D366]/40 flex items-center justify-center text-white font-oswald font-bold text-sm">
                  {connectionStatus.connectedName?.slice(0, 2).toUpperCase() || 'RG'}
                </div>
                <div>
                  <div className="font-oswald text-xs uppercase tracking-wider text-white font-bold flex items-center gap-1.5">
                    {connectionStatus.connectedName || 'RG Bar Club'}
                    <span className="w-2 h-2 rounded-full bg-[#25D366]"></span>
                  </div>
                  <div className="text-[11px] text-gray-400 font-mono">
                    {connectionStatus.connectedPhone}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setShowNewChatModal(true)}
                  className="p-2 text-gray-300 hover:text-white hover:bg-white/5 rounded-full transition-colors"
                  title="Nova conversa por número"
                >
                  <i className="ph-bold ph-chat-text text-lg"></i>
                </button>
                <button
                  onClick={() => fetchChats()}
                  className="p-2 text-gray-300 hover:text-white hover:bg-white/5 rounded-full transition-colors"
                  title="Atualizar conversas"
                >
                  <i className="ph-bold ph-arrows-clockwise text-lg"></i>
                </button>
              </div>
            </div>

            {/* Barra de Busca */}
            <div className="p-2.5 bg-[#111b21] border-b border-white/5">
              <div className="relative">
                <i className="ph-bold ph-magnifying-glass absolute left-3 top-2.5 text-gray-400 text-sm"></i>
                <input
                  type="text"
                  placeholder="Pesquisar ou começar uma nova conversa"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-[#1f2c34] text-white text-xs pl-9 pr-8 py-2 rounded-lg outline-none focus:ring-1 focus:ring-[#25D366] placeholder:text-gray-500 font-barlow"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-2.5 text-gray-400 hover:text-white text-xs"
                  >
                    <i className="ph-bold ph-x"></i>
                  </button>
                )}
              </div>

              {/* Filtros Rápidos */}
              <div className="flex gap-1.5 mt-2 overflow-x-auto pb-1">
                <button
                  onClick={() => setFilterTab('todos')}
                  className={`text-[11px] font-oswald uppercase tracking-wider px-2.5 py-1 rounded-full transition-colors shrink-0 ${
                    filterTab === 'todos'
                      ? 'bg-[#005c4b] text-white font-bold'
                      : 'bg-[#1f2c34] text-gray-400 hover:text-white'
                  }`}
                >
                  Todas ({chats.length})
                </button>
                <button
                  onClick={() => setFilterTab('escalados')}
                  className={`text-[11px] font-oswald uppercase tracking-wider px-2.5 py-1 rounded-full transition-colors shrink-0 flex items-center gap-1 ${
                    filterTab === 'escalados'
                      ? 'bg-amber-600 text-white font-bold'
                      : 'bg-[#1f2c34] text-gray-400 hover:text-white'
                  }`}
                >
                  <i className="ph-fill ph-user text-xs"></i>
                  Aguardando Humano
                </button>
                <button
                  onClick={() => setFilterTab('bot')}
                  className={`text-[11px] font-oswald uppercase tracking-wider px-2.5 py-1 rounded-full transition-colors shrink-0 flex items-center gap-1 ${
                    filterTab === 'bot'
                      ? 'bg-[#ff4d00]/80 text-white font-bold'
                      : 'bg-[#1f2c34] text-gray-400 hover:text-white'
                  }`}
                >
                  <i className="ph-fill ph-robot text-xs"></i>
                  Rick Guerra
                </button>
              </div>
            </div>

            {/* Lista de Conversas */}
            <div className="flex-1 overflow-y-auto divide-y divide-white/5">
              {filteredChats.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-full bg-white/5 flex items-center justify-center text-gray-500 text-2xl">
                    <i className="ph ph-chat-circle-slash"></i>
                  </div>
                  <p className="text-xs text-gray-400">
                    Nenhuma conversa encontrada.
                  </p>
                  <button
                    onClick={() => setShowNewChatModal(true)}
                    className="text-xs font-oswald uppercase tracking-wider text-[#25D366] hover:underline"
                  >
                    + Iniciar conversa com um número
                  </button>
                </div>
              ) : (
                filteredChats.map(chat => {
                  const isSelected = selectedPhone === chat.phone;
                  return (
                    <div
                      key={chat.phone}
                      onClick={() => setSelectedPhone(chat.phone)}
                      className={`p-3.5 flex items-start gap-3 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#2a3942]'
                          : 'hover:bg-[#1f2c34]/70'
                      }`}
                    >
                      {/* Avatar */}
                      <div className="relative shrink-0">
                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-neutral-700 to-neutral-900 border border-white/10 flex items-center justify-center text-white font-oswald font-bold text-sm">
                          {chat.name.slice(0, 2).toUpperCase() || 'RG'}
                        </div>
                        {chat.escalatedToHuman && (
                          <span
                            className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-amber-500 border-2 border-[#111b21]"
                            title="Solicitou atendimento humano"
                          ></span>
                        )}
                      </div>

                      {/* Informações da conversa */}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-baseline mb-0.5">
                          <h3 className="font-oswald text-xs uppercase tracking-wider text-white font-bold truncate">
                            {chat.name || chat.phone}
                          </h3>
                          <span className="text-[10px] text-gray-400 font-mono shrink-0 ml-2">
                            {new Date(chat.lastTimestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        <p className="text-xs text-gray-400 truncate font-barlow leading-tight">
                          {chat.lastMessage || 'Conversa ativa'}
                        </p>

                        <div className="flex items-center gap-1.5 mt-1.5">
                          {chat.botEnabled !== false ? (
                            <span className="text-[10px] bg-[#ff4d00]/10 text-[#ff4d00] border border-[#ff4d00]/30 px-1.5 py-0.2 rounded font-oswald uppercase">
                              Rick Guerra
                            </span>
                          ) : (
                            <span className="text-[10px] bg-blue-500/10 text-blue-300 border border-blue-500/30 px-1.5 py-0.2 rounded font-oswald uppercase">
                              Operador Humano
                            </span>
                          )}

                          {chat.unreadCount > 0 && (
                            <span className="ml-auto w-4 h-4 rounded-full bg-[#25D366] text-black font-oswald text-[10px] font-bold flex items-center justify-center">
                              {chat.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* COLUNA DA DIREITA: JANELA DO CHAT ATIVO */}
          <div className="flex-1 flex flex-col bg-[#0b141a] overflow-hidden">
            {selectedContact ? (
              <>
                {/* Header do Chat Selecionado */}
                <div className="bg-[#1f2c34] px-5 py-3 border-b border-white/5 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#005c4b] to-black border border-[#25D366]/30 flex items-center justify-center text-white font-oswald font-bold text-sm shrink-0">
                      {selectedContact.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-oswald text-sm text-white uppercase tracking-wider font-bold truncate">
                        {selectedContact.name || selectedContact.phone}
                      </h2>
                      <p className="text-xs text-gray-400 font-mono truncate flex items-center gap-1.5">
                        <span>{selectedContact.phone}</span>
                        <span className="text-gray-600">•</span>
                        <span className="text-emerald-400 text-[11px] font-barlow flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                          Online no WhatsApp
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Ações do Chat */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleToggleBotForChat}
                      className={`text-xs font-oswald uppercase tracking-wider px-3 py-1.5 rounded transition-colors flex items-center gap-1.5 ${
                        selectedContact.botEnabled !== false
                          ? 'bg-[#ff4d00]/20 border border-[#ff4d00]/50 text-[#ff4d00] hover:bg-[#ff4d00]/30'
                          : 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/30'
                      }`}
                      title="Alternar entre atendente automático e atendimento humano"
                    >
                      <i className={`ph-fill ${selectedContact.botEnabled !== false ? 'ph-robot' : 'ph-user'}`}></i>
                      <span>
                        {selectedContact.botEnabled !== false ? 'Robô Rick Ativo' : 'Atendimento Humano'}
                      </span>
                    </button>

                    <a
                      href={`https://wa.me/${selectedContact.phone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-full transition-colors"
                      title="Abrir no WhatsApp Web externo"
                    >
                      <i className="ph-bold ph-arrow-square-out text-lg"></i>
                    </a>
                  </div>
                </div>

                {/* Área de Mensagens com visual autêntico do WhatsApp */}
                <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3 bg-[radial-gradient(#202c33_1px,transparent_1px)] [background-size:16px_16px]">
                  {loadingMessages ? (
                    <div className="flex items-center justify-center h-full">
                      <i className="ph ph-spinner animate-spin text-3xl text-gray-500"></i>
                    </div>
                  ) : activeMessages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-2 max-w-sm mx-auto">
                      <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-[#25D366] text-2xl">
                        <i className="ph-fill ph-whatsapp-logo"></i>
                      </div>
                      <p className="text-xs text-gray-400 font-barlow">
                        Nenhuma mensagem anterior registrada. Envie uma mensagem abaixo para iniciar a conversa oficial.
                      </p>
                    </div>
                  ) : (
                    activeMessages.map(msg => {
                      const isMe = msg.fromMe;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[85%] md:max-w-[70%] rounded-lg px-3.5 py-2 text-sm leading-relaxed shadow-md ${
                              isMe
                                ? 'bg-[#005c4b] text-white rounded-tr-none'
                                : 'bg-[#202c33] text-gray-100 rounded-tl-none'
                            }`}
                          >
                            {/* Nome do Remetente ou Badge Rick Guerra */}
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-oswald text-[11px] uppercase tracking-wider font-bold text-gray-300">
                                {isMe ? (msg.isBot ? 'Rick Guerra 🤖' : 'Operador RG') : (msg.senderName || 'Cliente')}
                              </span>
                              {msg.isBot && (
                                <span className="text-[9px] bg-black/30 px-1.5 py-0.2 rounded text-emerald-300 uppercase font-mono">
                                  Automático
                                </span>
                              )}
                            </div>

                            {/* Conteúdo da Mensagem */}
                            <p className="font-barlow whitespace-pre-wrap break-words text-sm">
                              {msg.text}
                            </p>

                            {/* Horário e Status */}
                            <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-gray-300 font-mono">
                              <span>
                                {new Date(msg.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              {isMe && (
                                <i className="ph-bold ph-checks text-emerald-300 text-xs"></i>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Barra Inferior de Envio */}
                <div className="bg-[#1f2c34] p-3 border-t border-white/5 space-y-2 shrink-0">
                  {/* Popover / Bar de Respostas Rápidas */}
                  {showQuickReplies && (
                    <div className="bg-[#111b21] border border-white/10 p-3 rounded-lg shadow-2xl mb-2 space-y-2 animate-fade-in">
                      <div className="flex justify-between items-center border-b border-white/10 pb-1.5">
                        <span className="font-oswald text-xs uppercase tracking-wider text-[#25D366] font-bold flex items-center gap-1.5">
                          <i className="ph-fill ph-lightning"></i>
                          Respostas Rápidas do Rick Guerra
                        </span>
                        <button
                          onClick={() => setShowQuickReplies(false)}
                          className="text-gray-400 hover:text-white text-xs"
                        >
                          <i className="ph-bold ph-x"></i>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                        {quickReplies.map((q, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setMessageInput(q.text);
                              setShowQuickReplies(false);
                            }}
                            className="text-left bg-[#1f2c34] hover:bg-[#005c4b]/40 border border-white/5 hover:border-[#25D366]/40 p-2 rounded transition-colors text-xs text-gray-300"
                          >
                            <strong className="block font-oswald uppercase text-white tracking-wider mb-0.5">
                              {q.label}
                            </strong>
                            <p className="truncate text-gray-400 text-[11px] font-barlow">
                              {q.text}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowQuickReplies(!showQuickReplies)}
                      className="p-2.5 text-gray-300 hover:text-[#25D366] hover:bg-white/5 rounded-full transition-colors shrink-0"
                      title="Inserir resposta rápida do Rick"
                    >
                      <i className="ph-fill ph-lightning text-xl"></i>
                    </button>

                    <input
                      type="text"
                      placeholder="Digite uma mensagem oficial para o cliente..."
                      value={messageInput}
                      onChange={e => setMessageInput(e.target.value)}
                      className="flex-1 bg-[#2a3942] text-white text-sm px-4 py-2.5 rounded-lg outline-none focus:ring-1 focus:ring-[#25D366] placeholder:text-gray-400 font-barlow"
                    />

                    <button
                      type="submit"
                      disabled={!messageInput.trim() || sendingMessage}
                      className={`p-2.5 rounded-full transition-colors shrink-0 flex items-center justify-center ${
                        messageInput.trim() && !sendingMessage
                          ? 'bg-[#25D366] text-black hover:bg-[#20bd5a] shadow-lg shadow-[#25D366]/30'
                          : 'bg-white/5 text-gray-500 cursor-not-allowed'
                      }`}
                      title="Enviar Mensagem"
                    >
                      <i className="ph-fill ph-paper-plane-right text-lg"></i>
                    </button>
                  </form>
                </div>
              </>
            ) : (
              /* Tela quando nenhuma conversa estiver selecionada */
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#111b21] space-y-4">
                <div className="w-20 h-20 rounded-full bg-[#1f2c34] border border-white/10 flex items-center justify-center text-5xl text-[#25D366] shadow-xl">
                  <i className="ph-fill ph-whatsapp-logo"></i>
                </div>
                <div className="max-w-md space-y-2">
                  <h2 className="font-oswald text-2xl text-white uppercase tracking-wider">
                    WhatsApp Web RG Bar Club
                  </h2>
                  <p className="text-sm text-gray-400 font-barlow leading-relaxed">
                    Selecione uma conversa ao lado para visualizar o histórico de mensagens, responder em tempo real ou alternar o atendente virtual Rick Guerra.
                  </p>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    onClick={() => setShowNewChatModal(true)}
                    className="bg-[#25D366] hover:bg-[#20bd5a] text-black font-oswald font-bold px-5 py-2.5 rounded text-xs uppercase tracking-wider transition-colors flex items-center gap-2"
                  >
                    <i className="ph-bold ph-chat-text text-base"></i>
                    Iniciar Nova Conversa
                  </button>

                  <button
                    onClick={() => setShowRickSettings(true)}
                    className="bg-white/5 hover:bg-white/10 border border-white/10 text-white font-oswald px-4 py-2.5 rounded text-xs uppercase tracking-wider transition-colors flex items-center gap-2"
                  >
                    <i className="ph-fill ph-gear text-base text-[#ff4d00]"></i>
                    Configurar Rick Guerra
                  </button>
                </div>

                <div className="pt-8 text-[11px] text-gray-500 font-barlow flex items-center gap-1.5">
                  <i className="ph-bold ph-lock text-xs"></i>
                  Mensagens protegidas com criptografia de ponta a ponta oficial.
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: INICIAR NOVA CONVERSA */}
      {showNewChatModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1f2c34] border border-white/10 rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-fade-in">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h3 className="font-oswald text-lg text-white uppercase tracking-wider flex items-center gap-2">
                <i className="ph-fill ph-chat-text text-[#25D366]"></i>
                Iniciar Conversa por Número
              </h3>
              <button
                onClick={() => setShowNewChatModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <i className="ph-bold ph-x text-lg"></i>
              </button>
            </div>

            <div className="space-y-3 font-barlow">
              <div>
                <label className="block text-xs font-oswald uppercase tracking-wider text-gray-400 mb-1">
                  Número do WhatsApp (com DDD)
                </label>
                <input
                  type="text"
                  placeholder="Ex: 11999998888"
                  value={newChatPhone}
                  onChange={e => setNewChatPhone(e.target.value)}
                  className="w-full bg-[#111b21] border border-white/20 p-2.5 rounded text-white text-sm outline-none focus:border-[#25D366] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-oswald uppercase tracking-wider text-gray-400 mb-1">
                  Nome do Cliente (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Carlos Silva"
                  value={newChatName}
                  onChange={e => setNewChatName(e.target.value)}
                  className="w-full bg-[#111b21] border border-white/20 p-2.5 rounded text-white text-sm outline-none focus:border-[#25D366]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewChatModal(false)}
                className="bg-white/5 hover:bg-white/10 border border-white/20 text-gray-300 font-oswald text-xs uppercase px-4 py-2 rounded transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleStartNewChat}
                className="bg-[#25D366] hover:bg-[#20bd5a] text-black font-oswald font-bold text-xs uppercase tracking-wider px-5 py-2 rounded transition-colors"
              >
                Abrir Chat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONFIGURAÇÕES E GLOSSÁRIO DO RICK GUERRA */}
      {showRickSettings && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0A0A0A] border border-white/15 rounded-2xl w-full max-w-6xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto">
            <div className="bg-[#141414] border-b border-white/10 px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <i className="ph-fill ph-robot text-[#ff4d00] text-2xl"></i>
                <div>
                  <h3 className="font-oswald text-lg text-white uppercase tracking-wider">
                    Configurações do Atendente Rick Guerra & Glossário
                  </h3>
                  <p className="font-barlow text-xs text-gray-400">
                    Ajuste respostas automáticas, expressões humanas e regras de atendimento.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowRickSettings(false)}
                className="text-gray-400 hover:text-white p-2 hover:bg-white/10 rounded-full transition-colors"
                title="Fechar"
              >
                <i className="ph-bold ph-x text-xl"></i>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 md:p-8">
              <AdminWhatsAppConfig onBack={() => setShowRickSettings(false)} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
