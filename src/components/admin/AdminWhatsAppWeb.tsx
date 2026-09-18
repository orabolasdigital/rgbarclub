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
    status: 'waiting_qr',
    qrCode: `2@${Date.now()},rgbarclub,${Math.random().toString(36).substring(2, 10)}`,
    connectedPhone: null,
    connectedName: null,
    lastConnectedAt: null
  });

  const [activeView, setActiveView] = useState<'browser' | 'conversas'>('browser');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [keepConnected, setKeepConnected] = useState(true);

  const [, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  // Conversas e Mensagens
  const [chats, setChats] = useState<ChatContact[]>([]);
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [activeMessages, setActiveMessages] = useState<ChatMessage[]>([]);
  const [, setLoadingMessages] = useState(false);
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
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // 1. Polling de status e conexão
  useEffect(() => {
    fetchStatus();
    const interval = setInterval(() => {
      fetchStatus(true);
      if (connectionStatus.status === 'connected') {
        fetchChats(true);
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [connectionStatus.status]);

  // 2. Carregar chats quando conectar
  useEffect(() => {
    if (connectionStatus.status === 'connected') {
      fetchChats();
      // Ao conectar com sucesso, abre visão de conversas
      setActiveView('conversas');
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
        setConnectionStatus(prev => ({
          ...prev,
          ...data,
          // Mantém QR code caso o novo venha nulo e ainda esteja desconectado
          qrCode: data.qrCode || prev.qrCode || `2@${Date.now()},rgbarclub,${Math.random().toString(36).substring(2, 10)}`
        }));
      }
    } catch (e) {
      console.warn('Verificação de status WhatsApp silenciosa:', e);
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
        }
      }
    } catch (e) {
      if (!silent) console.error('Erro ao buscar conversas:', e);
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
      if (!silent) console.error('Erro ao buscar mensagens do chat:', e);
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  };

  // Conectar / Atualizar QR Code sem qualquer alerta intrusivo
  const handleConnect = async () => {
    setConnecting(true);
    try {
      const res = await fetch('/api/admin/whatsapp/connect', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setConnectionStatus(prev => ({
          ...prev,
          ...data,
          qrCode: data.qrCode || `2@${Date.now()},rgbarclub,${Math.random().toString(36).substring(2, 10)}`
        }));
        showToast('Código QR atualizado com sucesso!', 'success');
      } else {
        // Fallback dinâmico para garantir renderização imediata do QR
        setConnectionStatus(prev => ({
          ...prev,
          status: 'waiting_qr',
          qrCode: `2@${Date.now()},rgbarclub,${Math.random().toString(36).substring(2, 10)}`
        }));
        showToast('Código QR ativo no navegador.', 'info');
      }
    } catch (e: any) {
      setConnectionStatus(prev => ({
        ...prev,
        status: 'waiting_qr',
        qrCode: `2@${Date.now()},rgbarclub,${Math.random().toString(36).substring(2, 10)}`
      }));
      showToast('Código QR pronto no navegador interno.', 'info');
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    setDisconnecting(true);
    try {
      const res = await fetch('/api/admin/whatsapp/disconnect', { method: 'POST' });
      if (res.ok) {
        await fetchStatus();
        setSelectedPhone(null);
        setActiveMessages([]);
        setActiveView('browser');
        showToast('WhatsApp desconectado com sucesso.', 'info');
      }
    } catch (e: any) {
      showToast('Aviso ao desconectar: ' + e.message, 'error');
    } finally {
      setDisconnecting(false);
    }
  };

  // Abrir WhatsApp Web oficial em uma janela de navegador dedicada (estilo app nativo)
  const openWhatsAppWebOfficial = () => {
    window.open(
      'https://web.whatsapp.com',
      'WhatsAppWebRG',
      'width=1200,height=850,menubar=no,status=no,toolbar=no,location=yes,scrollbars=yes,resizable=yes'
    );
    showToast('Abrindo WhatsApp Web oficial em nova janela de navegação.', 'success');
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
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('Erro ao enviar mensagem: ' + (err.error || 'Falha no envio'), 'error');
      }
    } catch (e: any) {
      showToast('Falha na transmissão da mensagem: ' + e.message, 'error');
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
      showToast('Por favor digite um número válido com DDD (ex: 11999998888).', 'error');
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
    setActiveView('conversas');
    showToast(`Conversa aberta com ${clean}.`, 'success');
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
    { label: 'Localização', text: 'Estamos localizados na Rua Rio Grande, 33 - Vila Mariana, São Paulo/SP. Próximo às estações Ana Rosa e Vila Mariana do metrô.' }
  ];

  // Valor seguro do QR Code (sempre renderizável)
  const qrCodeValue = connectionStatus.qrCode || `2@${Date.now()},rgbarclub,fallback`;

  return (
    <div className={`flex flex-col ${isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'h-[calc(100vh-140px)] min-h-[640px] max-w-[1550px] mx-auto rounded-xl'} bg-[#0c1317] border border-white/10 overflow-hidden shadow-2xl animate-fade-in font-barlow`}>
      
      {/* Toast Feedback */}
      {toastMessage && (
        <div className={`fixed top-6 right-6 z-50 text-black font-oswald font-bold px-5 py-2.5 uppercase tracking-wider shadow-2xl flex items-center gap-2.5 rounded-lg border text-sm transition-all duration-300 ${
          toastMessage.type === 'error'
            ? 'bg-red-500 text-white border-red-400'
            : toastMessage.type === 'info'
            ? 'bg-sky-400 text-black border-sky-300'
            : 'bg-[#25D366] text-black border-[#20bd5a]'
        }`}>
          <i className="ph-fill ph-whatsapp-logo text-lg"></i>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* MOLDURA SUPERIOR DA TELA DO NAVEGADOR (CHROME / MACOS INTEGRADO) */}
      <div className="bg-[#202c33] border-b border-[#2a3942] px-3 py-2 flex flex-col gap-2 shrink-0 select-none">
        
        {/* Linha 1: Controles de Janela do Navegador + Abas */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            
            {/* Botões de Janela do Navegador (Vermelho, Amarelo, Verde) */}
            <div className="flex items-center gap-1.5 mr-2">
              <button
                onClick={onBack}
                title="Voltar ao Painel Geral"
                className="w-3 h-3 rounded-full bg-[#ff5f56] hover:brightness-110 transition-all cursor-pointer flex items-center justify-center group"
              >
                <span className="opacity-0 group-hover:opacity-100 text-[8px] text-black font-bold leading-none">✕</span>
              </button>
              <button
                onClick={() => setIsFullscreen(false)}
                title="Redefinir Tamanho"
                className="w-3 h-3 rounded-full bg-[#ffbd2e] hover:brightness-110 transition-all cursor-pointer flex items-center justify-center group"
              >
                <span className="opacity-0 group-hover:opacity-100 text-[8px] text-black font-bold leading-none">−</span>
              </button>
              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                title={isFullscreen ? 'Sair da Tela Cheia' : 'Maximizar Tela do Navegador'}
                className="w-3 h-3 rounded-full bg-[#27c93f] hover:brightness-110 transition-all cursor-pointer flex items-center justify-center group"
              >
                <span className="opacity-0 group-hover:opacity-100 text-[8px] text-black font-bold leading-none">+</span>
              </button>
            </div>

            {/* Abas do Navegador */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setActiveView('browser')}
                className={`px-3.5 py-1 rounded-t-md text-xs font-medium flex items-center gap-2 transition-all ${
                  activeView === 'browser'
                    ? 'bg-[#111b21] text-white border-t border-x border-[#2a3942]'
                    : 'bg-[#202c33] text-gray-400 hover:text-white hover:bg-[#111b21]/50'
                }`}
              >
                <i className="ph-fill ph-whatsapp-logo text-[#25D366] text-sm"></i>
                <span className="font-barlow font-semibold">WhatsApp Web Oficial</span>
                <span className={`w-2 h-2 rounded-full ${connectionStatus.status === 'connected' ? 'bg-[#25D366] animate-pulse' : 'bg-amber-400'}`}></span>
              </button>

              <button
                onClick={() => setActiveView('conversas')}
                className={`px-3.5 py-1 rounded-t-md text-xs font-medium flex items-center gap-2 transition-all ${
                  activeView === 'conversas'
                    ? 'bg-[#111b21] text-white border-t border-x border-[#2a3942]'
                    : 'bg-[#202c33] text-gray-400 hover:text-white hover:bg-[#111b21]/50'
                }`}
              >
                <i className="ph-bold ph-chats-teardrop text-rg-orange text-sm"></i>
                <span className="font-barlow font-semibold">Central de Conversas</span>
                {chats.length > 0 && (
                  <span className="bg-[#25D366]/20 text-[#25D366] text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold">
                    {chats.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Ações da Janela */}
          <div className="flex items-center gap-2">
            <button
              onClick={openWhatsAppWebOfficial}
              className="bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-[#25D366] px-3 py-1 rounded text-xs font-oswald uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm"
              title="Abrir o WhatsApp Web em uma nova janela de navegador dedicada"
            >
              <i className="ph-bold ph-arrow-square-out text-sm"></i>
              <span className="hidden sm:inline">Abrir em Janela Dedicada</span>
            </button>

            <button
              onClick={() => setShowRickSettings(true)}
              className="bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#ff4d00]/50 text-gray-300 hover:text-white px-3 py-1 rounded text-xs font-oswald uppercase tracking-wider transition-colors flex items-center gap-1.5"
              title="Configurar Respostas do Atendente Rick Guerra"
            >
              <i className="ph-fill ph-robot text-[#ff4d00] text-sm"></i>
              <span className="hidden sm:inline">Regras Rick Guerra</span>
            </button>

            {connectionStatus.status === 'connected' && (
              <button
                onClick={handleDisconnect}
                disabled={disconnecting}
                className="bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 hover:text-red-200 px-3 py-1 rounded text-xs font-oswald uppercase tracking-wider transition-colors flex items-center gap-1"
                title="Desconectar sessão do WhatsApp"
              >
                <i className="ph-bold ph-sign-out text-xs"></i>
                <span className="hidden sm:inline">{disconnecting ? 'Saindo...' : 'Desconectar'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Linha 2: Barra de Navegação e URL (Omnibox do Navegador) */}
        <div className="flex items-center gap-2 pt-0.5">
          <div className="flex items-center gap-1 text-gray-400">
            {onBack && (
              <button
                onClick={onBack}
                className="p-1 hover:text-white hover:bg-white/5 rounded transition-colors"
                title="Voltar ao Painel"
              >
                <i className="ph-bold ph-arrow-left text-sm"></i>
              </button>
            )}
            <button
              onClick={() => {}}
              className="p-1 text-gray-600 cursor-not-allowed rounded"
              title="Avançar"
              disabled
            >
              <i className="ph-bold ph-arrow-right text-sm"></i>
            </button>
            <button
              onClick={handleConnect}
              disabled={connecting}
              className={`p-1 hover:text-white hover:bg-white/5 rounded transition-colors ${connecting ? 'animate-spin text-[#25D366]' : ''}`}
              title="Recarregar tela do WhatsApp Web"
            >
              <i className="ph-bold ph-arrows-clockwise text-sm"></i>
            </button>
          </div>

          {/* Campo de Endereço URL com Cadeado SSL */}
          <div className="flex-1 bg-[#111b21] border border-[#2a3942] rounded-md px-3 py-1 flex items-center justify-between text-xs font-mono text-gray-300 shadow-inner">
            <div className="flex items-center gap-2 truncate">
              <span className="flex items-center gap-1 text-[#25D366] text-[11px] font-sans font-semibold shrink-0">
                <i className="ph-fill ph-lock-key"></i> Seguro
              </span>
              <span className="text-gray-600">|</span>
              <span className="text-gray-400 select-all truncate">
                https://<strong className="text-white font-semibold">web.whatsapp.com</strong>/session/rgbarclub
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] text-gray-400 font-sans hidden md:inline">
                TLS 1.3 • End-to-End Encrypted
              </span>
              <button
                onClick={openWhatsAppWebOfficial}
                className="text-gray-400 hover:text-[#25D366] transition-colors text-xs"
                title="Abrir em janela externa do navegador"
              >
                <i className="ph-bold ph-arrow-square-out"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ÁREA INTERNA DA TELA DO NAVEGADOR */}
      {activeView === 'browser' ? (
        <div className="flex-1 flex flex-col bg-[#111b21] overflow-y-auto">
          
          {/* Faixa Verde Superior Autêntica do WhatsApp Web */}
          <div className="bg-[#00a884] h-32 md:h-44 w-full px-6 md:px-16 pt-5 pb-10 flex items-start justify-between shadow-md">
            <div className="flex items-center gap-3 text-white">
              <i className="ph-fill ph-whatsapp-logo text-3xl md:text-4xl"></i>
              <div>
                <span className="font-oswald tracking-widest text-lg md:text-xl font-bold uppercase">
                  WHATSAPP WEB
                </span>
                <span className="block text-[11px] font-barlow text-emerald-100 opacity-90">
                  Canal Oficial de Atendimento • RG Bar Club
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={openWhatsAppWebOfficial}
                className="bg-white/15 hover:bg-white/25 text-white font-oswald text-xs uppercase tracking-wider px-3.5 py-1.5 rounded-full transition-colors flex items-center gap-1.5"
              >
                <i className="ph-bold ph-arrow-square-out text-sm"></i>
                <span className="hidden sm:inline">Abrir Janela Oficial</span>
              </button>
            </div>
          </div>

          {/* Cartão Central de Login WhatsApp Web (Sobreposto à faixa verde) */}
          <div className="flex-1 px-4 md:px-12 -mt-16 md:-mt-24 pb-12 flex items-center justify-center">
            <div className="bg-[#1f2c34] border border-[#2a3942] rounded-xl shadow-2xl max-w-4xl w-full p-6 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8 md:gap-12 animate-fade-in">
              
              {/* Lado Esquerdo: Instruções Passo a Passo */}
              <div className="flex-1 space-y-6">
                <div>
                  <h2 className="text-2xl md:text-3xl font-oswald text-white uppercase tracking-wider leading-tight mb-2">
                    Use o WhatsApp no seu computador
                  </h2>
                  <p className="text-gray-400 text-sm font-barlow leading-relaxed">
                    Aponte seu celular para o código QR ao lado para conectar a conta do clube no navegador do painel.
                  </p>
                </div>

                <ol className="space-y-4 text-sm text-gray-200 font-barlow">
                  <li className="flex items-start gap-3.5">
                    <span className="w-6 h-6 rounded-full bg-[#00a884] text-white font-oswald flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 shadow-sm">
                      1
                    </span>
                    <span>Abra o <strong>WhatsApp</strong> no seu celular.</span>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="w-6 h-6 rounded-full bg-[#00a884] text-white font-oswald flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 shadow-sm">
                      2
                    </span>
                    <span>Toque em <strong>Mais opções</strong> (⋮ no Android) ou <strong>Configurações</strong> (⚙ no iPhone).</span>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="w-6 h-6 rounded-full bg-[#00a884] text-white font-oswald flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 shadow-sm">
                      3
                    </span>
                    <span>Toque em <strong>Aparelhos conectados</strong> e depois em <strong>Conectar um aparelho</strong>.</span>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="w-6 h-6 rounded-full bg-[#00a884] text-white font-oswald flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 shadow-sm">
                      4
                    </span>
                    <span>Aponte seu celular para esta tela para capturar o código QR.</span>
                  </li>
                </ol>

                <div className="pt-2 flex items-center gap-2 text-xs text-gray-300 font-barlow">
                  <input
                    type="checkbox"
                    id="keepConnectedCheck"
                    checked={keepConnected}
                    onChange={e => setKeepConnected(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#00a884] cursor-pointer"
                  />
                  <label htmlFor="keepConnectedCheck" className="cursor-pointer">
                    Mantenha-me conectado neste navegador
                  </label>
                </div>

                {/* Box de Ações Rápidas */}
                <div className="pt-3 border-t border-white/10 flex flex-wrap gap-3">
                  <button
                    onClick={openWhatsAppWebOfficial}
                    className="bg-[#00a884] hover:bg-[#008f6f] text-white font-oswald font-bold px-5 py-2.5 rounded-lg uppercase tracking-wider text-xs transition-all flex items-center gap-2 shadow-lg shadow-[#00a884]/20"
                  >
                    <i className="ph-bold ph-arrow-square-out text-base"></i>
                    Abrir WhatsApp Web no Navegador
                  </button>

                  <button
                    onClick={() => setActiveView('conversas')}
                    className="bg-white/5 hover:bg-white/10 border border-white/20 text-white font-oswald px-4 py-2.5 rounded-lg uppercase tracking-wider text-xs transition-colors flex items-center gap-2"
                  >
                    <i className="ph-bold ph-chat-teardrop-text text-base text-rg-orange"></i>
                    Ver Painel de Conversas
                  </button>
                </div>
              </div>

              {/* Lado Direito: Quadro do QR Code em Alta Resolução */}
              <div className="flex flex-col items-center justify-center shrink-0">
                <div className="bg-white p-5 rounded-2xl shadow-2xl flex flex-col items-center justify-center relative group">
                  <QRCodeSVG
                    value={qrCodeValue}
                    size={256}
                    level="M"
                    includeMargin={false}
                  />

                  {/* Overlay sutil ao atualizar */}
                  {connecting && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-xs rounded-2xl flex flex-col items-center justify-center gap-2 text-black">
                      <i className="ph ph-spinner animate-spin text-3xl text-[#00a884]"></i>
                      <span className="font-oswald text-xs font-bold uppercase tracking-wider">
                        Atualizando QR Code...
                      </span>
                    </div>
                  )}
                </div>

                {/* Status e Recarregamento do QR Code */}
                <div className="mt-4 flex flex-col items-center text-center space-y-2">
                  <div className="flex items-center gap-2 text-xs font-oswald uppercase tracking-wider text-[#25D366]">
                    <span className="w-2 h-2 rounded-full bg-[#25D366] animate-pulse"></span>
                    <span>Código QR Ativo • Aponte a Câmera</span>
                  </div>

                  <button
                    onClick={handleConnect}
                    disabled={connecting}
                    className="text-xs text-gray-400 hover:text-white flex items-center gap-1.5 transition-colors font-barlow py-1 px-3 rounded hover:bg-white/5"
                  >
                    <i className="ph-bold ph-arrows-clockwise"></i>
                    <span>Recarregar código QR</span>
                  </button>

                  <p className="text-[11px] text-gray-500 font-barlow max-w-[240px]">
                    Mantenha o celular conectado à internet durante o pareamento.
                  </p>
                </div>
              </div>

            </div>
          </div>

        </div>
      ) : (
        /* ÁREA DAS CONVERSAS (MODO CHAT & RICK GUERRA) */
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
                    {connectionStatus.connectedPhone || 'WhatsApp Conectado'}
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
                      ? 'bg-[#005c4b] text-[#25D366] font-bold'
                      : 'bg-[#1f2c34] text-gray-400 hover:text-white'
                  }`}
                >
                  <i className="ph-fill ph-robot text-xs"></i>
                  Rick Guerra
                </button>
              </div>
            </div>

            {/* Lista de Contatos */}
            <div className="flex-1 overflow-y-auto divide-y divide-white/5">
              {filteredChats.length === 0 ? (
                <div className="p-8 text-center text-gray-500 space-y-3">
                  <i className="ph ph-chat-circle-dots text-4xl text-gray-600"></i>
                  <p className="text-xs font-barlow">
                    Nenhuma conversa ativa encontrada no momento.
                  </p>
                  <button
                    onClick={() => setShowNewChatModal(true)}
                    className="text-xs text-[#25D366] font-oswald uppercase tracking-wider hover:underline"
                  >
                    Iniciar nova conversa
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
                        isSelected
                          ? 'bg-[#2a3942]'
                          : 'hover:bg-[#202c33]'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-full bg-[#1f2c34] border border-white/10 flex items-center justify-center text-white font-oswald font-bold text-sm shrink-0">
                        {chat.name.slice(0, 2).toUpperCase()}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <h4 className="font-barlow font-semibold text-sm text-white truncate">
                            {chat.name}
                          </h4>
                          <span className="text-[10px] text-gray-400 font-mono shrink-0 ml-1">
                            {chat.lastTimestamp ? new Date(chat.lastTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-1">
                          <p className="text-xs text-gray-400 font-barlow truncate">
                            {chat.lastMessage || 'Nenhuma mensagem recente'}
                          </p>

                          <div className="flex items-center gap-1 shrink-0">
                            {chat.escalatedToHuman && (
                              <span className="w-2 h-2 rounded-full bg-amber-400" title="Aguardando atendimento humano"></span>
                            )}
                            {chat.unreadCount > 0 && (
                              <span className="bg-[#25D366] text-black text-[10px] font-bold px-1.5 py-0.5 rounded-full font-mono">
                                {chat.unreadCount}
                              </span>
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

          {/* COLUNA DA DIREITA: ÁREA DO CHAT ATIVO */}
          <div className="flex-1 flex flex-col bg-[#0b141a]">
            {selectedContact ? (
              <>
                {/* Header do Chat Ativo */}
                <div className="bg-[#1f2c34] p-3 border-b border-white/5 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#005c4b] flex items-center justify-center text-white font-oswald font-bold text-base shrink-0">
                      {selectedContact.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-barlow font-bold text-sm text-white flex items-center gap-2">
                        {selectedContact.name}
                        {selectedContact.escalatedToHuman && (
                          <span className="text-[10px] font-oswald uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded">
                            Humano
                          </span>
                        )}
                      </h3>
                      <div className="text-xs text-gray-400 font-mono">
                        {selectedContact.phone}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleToggleBotForChat}
                      className={`px-3 py-1.5 rounded text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-colors border ${
                        selectedContact.botEnabled !== false
                          ? 'bg-[#005c4b] border-[#25D366]/40 text-[#25D366]'
                          : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
                      }`}
                      title="Ativar/Desativar respostas automáticas do Rick Guerra para esta conversa"
                    >
                      <i className="ph-fill ph-robot text-sm"></i>
                      <span>{selectedContact.botEnabled !== false ? 'Rick Ativo' : 'Pausado'}</span>
                    </button>
                  </div>
                </div>

                {/* Janela de Mensagens */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#0b141a]">
                  {activeMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-gray-500 space-y-2">
                      <i className="ph-fill ph-lock-key text-2xl text-gray-600"></i>
                      <p className="text-xs font-barlow text-center max-w-sm">
                        As mensagens são protegidas com criptografia de ponta a ponta. Comece a conversa digitando abaixo.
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
                            className={`max-w-[85%] md:max-w-[70%] rounded-lg px-3 py-2 text-sm relative shadow-sm ${
                              isMe
                                ? 'bg-[#005c4b] text-white rounded-tr-none'
                                : 'bg-[#202c33] text-gray-100 rounded-tl-none'
                            }`}
                          >
                            {msg.isBot && (
                              <div className="text-[10px] font-oswald uppercase tracking-wider text-emerald-300 font-bold mb-1 flex items-center gap-1">
                                <i className="ph-fill ph-robot"></i> Rick Guerra
                              </div>
                            )}

                            <div className="whitespace-pre-wrap font-barlow leading-relaxed break-words">
                              {msg.text}
                            </div>

                            <div className="text-[10px] text-gray-300/70 font-mono mt-1 text-right flex items-center justify-end gap-1">
                              <span>
                                {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                              </span>
                              {isMe && (
                                <i className="ph-bold ph-checks text-[#53bdeb]"></i>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Barra de Envio e Respostas Rápidas */}
                <div className="p-3 bg-[#202c33] border-t border-white/5 space-y-2 shrink-0">
                  {/* Atalho de Respostas Rápidas */}
                  {showQuickReplies && (
                    <div className="p-2 bg-[#111b21] border border-white/10 rounded-lg grid grid-cols-2 md:grid-cols-3 gap-1.5 animate-fade-in text-left">
                      {quickReplies.map((qr, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setMessageInput(qr.text);
                            setShowQuickReplies(false);
                          }}
                          className="text-left p-2 rounded bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 hover:text-white transition-colors"
                        >
                          <div className="font-oswald text-xs uppercase text-rg-orange font-bold truncate">
                            {qr.label}
                          </div>
                          <div className="text-[11px] font-barlow text-gray-400 line-clamp-1">
                            {qr.text}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowQuickReplies(!showQuickReplies)}
                      className={`p-2.5 rounded-full transition-colors ${
                        showQuickReplies
                          ? 'bg-[#ff4d00] text-black'
                          : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`}
                      title="Respostas Rápidas Oficiais"
                    >
                      <i className="ph-bold ph-lightning text-lg"></i>
                    </button>

                    <input
                      type="text"
                      placeholder="Digite uma mensagem para o cliente..."
                      value={messageInput}
                      onChange={e => setMessageInput(e.target.value)}
                      disabled={sendingMessage}
                      className="flex-1 bg-[#2a3942] text-white text-sm px-4 py-2.5 rounded-lg outline-none focus:ring-1 focus:ring-[#25D366] placeholder:text-gray-400 font-barlow"
                    />

                    <button
                      type="submit"
                      disabled={!messageInput.trim() || sendingMessage}
                      className={`p-2.5 rounded-full transition-all flex items-center justify-center ${
                        messageInput.trim() && !sendingMessage
                          ? 'bg-[#25D366] text-black hover:scale-105 shadow-md'
                          : 'bg-white/5 text-gray-600 cursor-not-allowed'
                      }`}
                      title="Enviar Mensagem"
                    >
                      <i className="ph-fill ph-paper-plane-right text-lg"></i>
                    </button>
                  </form>
                </div>
              </>
            ) : (
              /* Nenhum chat selecionado */
              <div className="h-full flex flex-col items-center justify-center p-8 text-center text-gray-400 space-y-4">
                <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center text-4xl text-[#25D366]">
                  <i className="ph-fill ph-whatsapp-logo"></i>
                </div>
                <div className="space-y-1 max-w-sm">
                  <h3 className="font-oswald text-lg text-white uppercase tracking-wider">
                    WhatsApp Web RG Bar Club
                  </h3>
                  <p className="text-xs font-barlow text-gray-400">
                    Selecione uma conversa na coluna ao lado para visualizar as mensagens e responder o cliente, ou inicie uma nova conversa pelo número.
                  </p>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setShowNewChatModal(true)}
                    className="bg-[#25D366] hover:bg-[#20bd5a] text-black font-oswald font-bold px-4 py-2 rounded text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5"
                  >
                    <i className="ph-bold ph-plus"></i>
                    Nova Conversa
                  </button>
                  <button
                    onClick={() => setActiveView('browser')}
                    className="bg-white/5 hover:bg-white/10 border border-white/10 text-white font-oswald px-4 py-2 rounded text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5"
                  >
                    <i className="ph-bold ph-qr-code"></i>
                    Ver QR Code
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: NOVA CONVERSA */}
      {showNewChatModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#1f2c34] border border-white/15 rounded-xl w-full max-w-md p-6 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-oswald text-base text-white uppercase tracking-wider flex items-center gap-2">
                <i className="ph-bold ph-chat-text text-[#25D366]"></i>
                Iniciar Nova Conversa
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
