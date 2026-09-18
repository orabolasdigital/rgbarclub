import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AdminHeader } from './ui/AdminHeader';
import { Button } from '../ui/Button';
import { WhatsAppRule, WhatsAppConfig, WhatsAppConnectionStatus, WhatsAppMessageLog } from '../../types/whatsapp';

interface Props {
  onBack: () => void;
}

const CATEGORIES: { key: WhatsAppRule['category'] | 'todas'; label: string }[] = [
  { key: 'todas', label: 'Todas as Categorias' },
  { key: 'regras_dresscode', label: 'Regras & Dress Code' },
  { key: 'localizacao_horarios', label: 'Localização & Acesso' },
  { key: 'vouchers_ingressos', label: 'Vouchers & Ingressos' },
  { key: 'eventos', label: 'Eventos & Agenda' },
  { key: 'bar_cardapio', label: 'Bar & Cardápio' },
  { key: 'loja_toys', label: 'Loja & Toys' },
  { key: 'servicos', label: 'Serviços & Locação' },
  { key: 'geral', label: 'Geral & Sobre' }
];

export function AdminWhatsAppConfig({ onBack }: Props) {
  const [activeTab, setActiveTab] = useState<'conexao' | 'glossario' | 'simulador' | 'logs'>('conexao');
  
  // Conexão
  const [connectionStatus, setConnectionStatus] = useState<WhatsAppConnectionStatus>({
    status: 'disconnected',
    qrCode: null,
    connectedPhone: null,
    connectedName: null,
    lastConnectedAt: null,
    botEnabled: true,
    stats: { totalReceived: 0, totalAnswered: 0, totalEscalated: 0 }
  });
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  // Configurações
  const [config, setConfig] = useState<WhatsAppConfig>({
    atendenteNome: 'Rick Guerra',
    botEnabled: true,
    typingDelaySeconds: 3,
    humanEscalationMessage: 'Opa! Tô dando uma checada rápida nisso aqui com a equipe e já te retorno em instantes, beleza?',
    greetingMessage: 'Fala aí! Tudo bom? Aqui é o Rick do RG Bar Club. Em que posso te ajudar hoje? Se quiser saber sobre festas, regras da casa, dress code, cardápio ou vouchers, só me mandar aqui!',
    sendLinks: true,
    notifyOnEscalation: true
  });
  const [savingConfig, setSavingConfig] = useState(false);

  // Glossário
  const [glossary, setGlossary] = useState<WhatsAppRule[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingGlossary, setLoadingGlossary] = useState(false);
  const [savingGlossary, setSavingGlossary] = useState(false);

  // Edição Rápida Inline da Resposta
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const [inlineEditingText, setInlineEditingText] = useState('');
  const [showToneGuide, setShowToneGuide] = useState(true);

  // Modal Edição Regra
  const [editingRule, setEditingRule] = useState<WhatsAppRule | null>(null);
  const [isNewRule, setIsNewRule] = useState(false);
  const [keywordsInput, setKeywordsInput] = useState('');
  const [linkInputLabel, setLinkInputLabel] = useState('');
  const [linkInputUrl, setLinkInputUrl] = useState('');

  // Simulador
  const [simMessage, setSimMessage] = useState('');
  const [simHistory, setSimHistory] = useState<Array<{ sender: 'user' | 'rick'; text: string; details?: any }>>([
    {
      sender: 'rick',
      text: 'Fala aí! Rick Guerra na área. Manda qualquer dúvida aqui como se fosse um cliente pelo WhatsApp para testar as respostas automáticas do clube!'
    }
  ]);
  const [simLoading, setSimLoading] = useState(false);

  // Logs
  const [logs, setLogs] = useState<WhatsAppMessageLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Mensagem de feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Carregar status inicial e polling
  useEffect(() => {
    fetchStatus();
    fetchGlossary();
    const interval = setInterval(() => {
      fetchStatus();
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/admin/whatsapp/status');
      if (res.ok) {
        const data = await res.json();
        setConnectionStatus({
          status: data.status,
          qrCode: data.qrCode,
          connectedPhone: data.connectedPhone,
          connectedName: data.connectedName,
          lastConnectedAt: data.lastConnectedAt,
          botEnabled: data.config?.botEnabled ?? true,
          stats: data.stats || { totalReceived: 0, totalAnswered: 0, totalEscalated: 0 }
        });
        if (data.config) {
          setConfig(prev => ({ ...prev, ...data.config }));
        }
      }
    } catch (e) {
      console.error('Erro ao buscar status do WhatsApp:', e);
    }
  };

  const fetchGlossary = async () => {
    setLoadingGlossary(true);
    try {
      const res = await fetch('/api/admin/whatsapp/glossary');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.items)) {
          setGlossary(data.items);
        }
        if (data.config) {
          setConfig(prev => ({ ...prev, ...data.config }));
        }
      }
    } catch (e) {
      console.error('Erro ao buscar glossário:', e);
    } finally {
      setLoadingGlossary(false);
    }
  };

  const fetchLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await fetch('/api/admin/whatsapp/logs');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.logs)) {
          setLogs(data.logs);
        }
      }
    } catch (e) {
      console.error('Erro ao buscar logs:', e);
    } finally {
      setLoadingLogs(false);
    }
  };

  // Iniciar Conexão / Gerar QR Code
  const handleConnect = async () => {
    setConnecting(true);
    try {
      const res = await fetch('/api/admin/whatsapp/connect', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setConnectionStatus({
          status: data.status,
          qrCode: data.qrCode,
          connectedPhone: data.connectedPhone,
          connectedName: data.connectedName,
          lastConnectedAt: data.lastConnectedAt,
          botEnabled: config.botEnabled,
          stats: data.stats || connectionStatus.stats
        });
        showToast('Sessão iniciada! Se o QR Code aparecer abaixo, escaneie com seu celular.');
      } else {
        showToast('Erro ao iniciar conexão: ' + (data.error || 'Tente novamente'));
      }
    } catch (e: any) {
      showToast('Erro de comunicação: ' + e.message);
    } finally {
      setConnecting(false);
    }
  };

  // Desconectar Sessão
  const handleDisconnect = async () => {
    if (!confirm('Deseja realmente desconectar a sessão do WhatsApp?')) return;
    setDisconnecting(true);
    try {
      const res = await fetch('/api/admin/whatsapp/disconnect', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showToast('WhatsApp desconectado com sucesso.');
        fetchStatus();
      } else {
        showToast('Erro ao desconectar: ' + data.error);
      }
    } catch (e: any) {
      showToast('Erro ao desconectar: ' + e.message);
    } finally {
      setDisconnecting(false);
    }
  };

  // Salvar Configurações Gerais
  const handleSaveConfig = async () => {
    setSavingConfig(true);
    try {
      const res = await fetch('/api/admin/whatsapp/glossary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config })
      });
      if (res.ok) {
        showToast('Configurações do Rick Guerra salvas com sucesso!');
      } else {
        showToast('Erro ao salvar configurações.');
      }
    } catch (e: any) {
      showToast('Erro: ' + e.message);
    } finally {
      setSavingConfig(false);
    }
  };

  // Salvar Lista do Glossário
  const handleSaveGlossary = async (updatedItems: WhatsAppRule[]) => {
    setSavingGlossary(true);
    try {
      const res = await fetch('/api/admin/whatsapp/glossary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: updatedItems, config })
      });
      if (res.ok) {
        setGlossary(updatedItems);
        showToast('Glossário atualizado com sucesso!');
      } else {
        showToast('Erro ao salvar glossário.');
      }
    } catch (e: any) {
      showToast('Erro: ' + e.message);
    } finally {
      setSavingGlossary(false);
    }
  };

  // Restaurar Glossário Padrão Oficial do RG Club
  const handleResetGlossary = async () => {
    if (!confirm('Deseja restaurar todas as respostas e palavras-chave oficiais do RG Bar Club? Suas edições atuais serão substituídas pelas oficiais.')) return;
    setSavingGlossary(true);
    try {
      const res = await fetch('/api/admin/whatsapp/glossary/reset', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setGlossary(data.items);
        setConfig(data.config);
        showToast('Glossário oficial restaurado com todas as festas, regras e links!');
      }
    } catch (e: any) {
      showToast('Erro ao restaurar: ' + e.message);
    } finally {
      setSavingGlossary(false);
    }
  };

  // Abrir Modal de Nova Regra
  const handleOpenNewRule = () => {
    setEditingRule({
      id: `regra_${Date.now()}`,
      category: 'regras_dresscode',
      categoryLabel: 'Regras & Dress Code',
      title: '',
      keywords: [],
      response: '',
      suggestedLinks: [],
      active: true,
      priority: 5
    });
    setKeywordsInput('');
    setLinkInputLabel('');
    setLinkInputUrl('');
    setIsNewRule(true);
  };

  // Abrir Modal de Edição de Regra
  const handleOpenEditRule = (rule: WhatsAppRule) => {
    setEditingRule({ ...rule });
    setKeywordsInput(rule.keywords ? rule.keywords.join(', ') : '');
    setLinkInputLabel('');
    setLinkInputUrl('');
    setIsNewRule(false);
  };

  // Salvar Regra no Modal
  const handleSaveModalRule = () => {
    if (!editingRule || !editingRule.title || !editingRule.response) {
      alert('Preencha o título e a resposta da regra.');
      return;
    }

    const splittedKeywords = keywordsInput
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    const updatedRule: WhatsAppRule = {
      ...editingRule,
      keywords: splittedKeywords
    };

    let updatedList: WhatsAppRule[];
    if (isNewRule) {
      updatedList = [updatedRule, ...glossary];
    } else {
      updatedList = glossary.map(r => r.id === updatedRule.id ? updatedRule : r);
    }

    handleSaveGlossary(updatedList);
    setEditingRule(null);
  };

  // Iniciar Edição Rápida de Resposta no Card
  const handleStartInlineEdit = (rule: WhatsAppRule) => {
    setInlineEditingId(rule.id);
    setInlineEditingText(rule.response || '');
  };

  // Cancelar Edição Rápida
  const handleCancelInlineEdit = () => {
    setInlineEditingId(null);
    setInlineEditingText('');
  };

  // Salvar Edição Rápida no Card
  const handleSaveInlineEdit = (ruleId: string) => {
    if (!inlineEditingText.trim()) {
      alert('A resposta não pode ficar em branco.');
      return;
    }
    const updatedList = glossary.map(r => 
      r.id === ruleId ? { ...r, response: inlineEditingText.trim() } : r
    );
    handleSaveGlossary(updatedList);
    setInlineEditingId(null);
    setInlineEditingText('');
    showToast('Resposta atualizada e salva com sucesso!');
  };

  // Inserir termos e expressões humanas do Rick
  const handleInsertExpression = (expr: string, isModal: boolean = false) => {
    if (isModal) {
      if (!editingRule) return;
      const current = editingRule.response || '';
      const separator = current && !current.endsWith('\n') && !current.endsWith(' ') ? ' ' : '';
      setEditingRule({ ...editingRule, response: current + separator + expr });
    } else {
      const current = inlineEditingText || '';
      const separator = current && !current.endsWith('\n') && !current.endsWith(' ') ? ' ' : '';
      setInlineEditingText(current + separator + expr);
    }
  };

  // Excluir Regra
  const handleDeleteRule = (id: string) => {
    if (!confirm('Deseja excluir esta resposta programada?')) return;
    const updated = glossary.filter(r => r.id !== id);
    handleSaveGlossary(updated);
  };

  // Alternar Ativo/Inativo
  const handleToggleRuleActive = (rule: WhatsAppRule) => {
    const updated = glossary.map(r => r.id === rule.id ? { ...r, active: !r.active } : r);
    handleSaveGlossary(updated);
  };

  // Adicionar Link no Modal
  const handleAddLinkToRule = () => {
    if (!linkInputLabel || !linkInputUrl) return;
    if (!editingRule) return;
    const currentLinks = editingRule.suggestedLinks || [];
    setEditingRule({
      ...editingRule,
      suggestedLinks: [...currentLinks, { label: linkInputLabel.trim(), url: linkInputUrl.trim() }]
    });
    setLinkInputLabel('');
    setLinkInputUrl('');
  };

  // Remover Link do Modal
  const handleRemoveLinkFromRule = (index: number) => {
    if (!editingRule) return;
    const currentLinks = [...(editingRule.suggestedLinks || [])];
    currentLinks.splice(index, 1);
    setEditingRule({
      ...editingRule,
      suggestedLinks: currentLinks
    });
  };

  // Enviar Mensagem no Simulador
  const handleSendSim = async () => {
    if (!simMessage.trim() || simLoading) return;
    const userText = simMessage.trim();
    setSimMessage('');
    setSimHistory(prev => [...prev, { sender: 'user', text: userText }]);
    setSimLoading(true);

    try {
      const res = await fetch('/api/admin/whatsapp/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userText })
      });
      if (res.ok) {
        const data = await res.json();
        const result = data.result;
        setSimHistory(prev => [
          ...prev,
          {
            sender: 'rick',
            text: result.responseText,
            details: {
              matchedRule: result.matchedRule?.title || null,
              matchedKeywords: result.matchedKeywords,
              isEscalatedToHuman: result.isEscalatedToHuman,
              score: result.score
            }
          }
        ]);
      }
    } catch (e: any) {
      setSimHistory(prev => [
        ...prev,
        {
          sender: 'rick',
          text: 'Erro ao simular: ' + e.message
        }
      ]);
    } finally {
      setSimLoading(false);
    }
  };

  // Filtro do Glossário
  const filteredGlossary = glossary.filter(item => {
    const matchesCategory = selectedCategory === 'todas' || item.category === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q ||
      item.title.toLowerCase().includes(q) ||
      item.response.toLowerCase().includes(q) ||
      item.keywords.some(k => k.toLowerCase().includes(q));
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-8 animate-fade-in">
      <AdminHeader
        title="WHATSAPP WEB & ATENDIMENTO VIRTUAL"
        onBack={onBack}
      />

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-[#ff4d00] text-black font-oswald font-bold px-6 py-3 uppercase tracking-wider shadow-2xl flex items-center gap-3">
          <i className="ph-fill ph-check-circle text-xl"></i>
          {toastMessage}
        </div>
      )}

      {/* Abas Superiores */}
      <div className="flex border-b border-white/10 gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setActiveTab('conexao')}
          className={`font-oswald uppercase tracking-widest text-sm px-6 py-3 transition-colors flex items-center gap-2 shrink-0 ${
            activeTab === 'conexao'
              ? 'bg-[#ff4d00] text-black font-bold'
              : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
          }`}
        >
          <i className="ph-fill ph-qr-code text-lg"></i>
          Conexão Web QR Code
          {connectionStatus.status === 'connected' && (
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse ml-1"></span>
          )}
        </button>

        <button
          onClick={() => {
            setActiveTab('glossario');
            fetchGlossary();
          }}
          className={`font-oswald uppercase tracking-widest text-sm px-6 py-3 transition-colors flex items-center gap-2 shrink-0 ${
            activeTab === 'glossario'
              ? 'bg-[#ff4d00] text-black font-bold'
              : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
          }`}
        >
          <i className="ph-fill ph-book-open-text text-lg"></i>
          Glossário de Respostas ({glossary.length})
        </button>

        <button
          onClick={() => setActiveTab('simulador')}
          className={`font-oswald uppercase tracking-widest text-sm px-6 py-3 transition-colors flex items-center gap-2 shrink-0 ${
            activeTab === 'simulador'
              ? 'bg-[#ff4d00] text-black font-bold'
              : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
          }`}
        >
          <i className="ph-fill ph-chat-teardrop-dots text-lg"></i>
          Simulador do Rick Guerra
        </button>

        <button
          onClick={() => {
            setActiveTab('logs');
            fetchLogs();
          }}
          className={`font-oswald uppercase tracking-widest text-sm px-6 py-3 transition-colors flex items-center gap-2 shrink-0 ${
            activeTab === 'logs'
              ? 'bg-[#ff4d00] text-black font-bold'
              : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
          }`}
        >
          <i className="ph-fill ph-clock-counter-clockwise text-lg"></i>
          Histórico & Atendimentos
        </button>
      </div>

      {/* TAB 1: CONEXÃO WHATSAPP WEB */}
      {activeTab === 'conexao' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Card do QR Code & Status */}
          <div className="lg:col-span-5 bg-[#0A0A0A] border border-white/10 p-6 md:p-8 flex flex-col items-center text-center">
            <h3 className="font-oswald text-xl text-white uppercase tracking-wider mb-2 flex items-center gap-2">
              <i className="ph-fill ph-whatsapp-logo text-[#ff4d00] text-2xl"></i>
              Status da Conexão
            </h3>

            {/* Badge de Status */}
            <div className="my-4">
              {connectionStatus.status === 'connected' ? (
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 font-oswald text-sm uppercase tracking-widest rounded-full">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Conectado e Online
                </div>
              ) : connectionStatus.status === 'waiting_qr' ? (
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-amber-950/80 border border-amber-500/50 text-amber-300 font-oswald text-sm uppercase tracking-widest rounded-full">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse"></span>
                  Aguardando Leitura do QR Code
                </div>
              ) : connectionStatus.status === 'connecting' ? (
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-blue-950/80 border border-blue-500/50 text-blue-300 font-oswald text-sm uppercase tracking-widest rounded-full">
                  <i className="ph ph-spinner animate-spin"></i>
                  Iniciando Sessão...
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-gray-900 border border-white/20 text-gray-400 font-oswald text-sm uppercase tracking-widest rounded-full">
                  <span className="w-2.5 h-2.5 rounded-full bg-gray-500"></span>
                  Desconectado
                </div>
              )}
            </div>

            {/* Área do QR Code ou Informações do Conectado */}
            <div className="w-full my-6 flex flex-col items-center justify-center min-h-[300px] bg-black/60 border border-white/10 p-6 rounded-lg">
              {connectionStatus.status === 'connected' ? (
                <div className="space-y-4 text-center">
                  <div className="w-20 h-20 mx-auto rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 text-4xl">
                    <i className="ph-fill ph-check"></i>
                  </div>
                  <div>
                    <h4 className="font-oswald text-lg text-white uppercase tracking-wider">
                      WhatsApp Pareado
                    </h4>
                    <p className="font-barlow text-gray-400 text-sm mt-1">
                      {connectionStatus.connectedName} ({connectionStatus.connectedPhone})
                    </p>
                    {connectionStatus.lastConnectedAt && (
                      <p className="font-barlow text-xs text-gray-500 mt-1">
                        Conectado desde: {new Date(connectionStatus.lastConnectedAt).toLocaleString('pt-BR')}
                      </p>
                    )}
                  </div>
                  <div className="pt-4 border-t border-white/10 flex flex-col gap-2">
                    <button
                      onClick={handleDisconnect}
                      disabled={disconnecting}
                      className="bg-red-950/60 hover:bg-red-900 border border-red-500/40 text-red-300 font-oswald text-xs uppercase tracking-widest py-2.5 px-4 rounded transition-colors flex items-center justify-center gap-2"
                    >
                      <i className="ph ph-sign-out text-base"></i>
                      {disconnecting ? 'Desconectando...' : 'Desconectar WhatsApp'}
                    </button>
                  </div>
                </div>
              ) : connectionStatus.qrCode ? (
                <div className="space-y-4 flex flex-col items-center">
                  <div className="p-4 bg-white rounded-lg shadow-2xl">
                    <QRCodeSVG
                      value={connectionStatus.qrCode}
                      size={240}
                      level="M"
                      includeMargin={false}
                    />
                  </div>
                  <p className="font-barlow text-xs text-gray-400 max-w-xs leading-relaxed">
                    1. Abra o WhatsApp no seu celular<br/>
                    2. Toque em <strong>Aparelhos conectados &gt; Conectar um aparelho</strong><br/>
                    3. Aponte a câmera para este QR Code.
                  </p>
                </div>
              ) : (
                <div className="text-center py-8 space-y-3">
                  <i className="ph-fill ph-device-mobile-camera text-5xl text-gray-600"></i>
                  <p className="font-barlow text-sm text-gray-400 max-w-xs">
                    Nenhuma sessão ativa no momento. Clique no botão abaixo para gerar o QR Code de pareamento.
                  </p>
                </div>
              )}
            </div>

            {/* Ações de Conexão */}
            {connectionStatus.status !== 'connected' && (
              <Button
                onClick={handleConnect}
                disabled={connecting}
                fullWidth
                variant="primary"
                icon={<i className="ph-fill ph-arrows-clockwise text-lg"></i>}
              >
                {connecting ? 'Gerando QR Code...' : 'Gerar QR Code / Conectar'}
              </Button>
            )}

            {/* Estatísticas Rápidas */}
            <div className="grid grid-cols-3 gap-2 w-full mt-6 pt-6 border-t border-white/10 text-center font-oswald">
              <div className="bg-white/5 p-3 rounded">
                <div className="text-xl text-white">{connectionStatus.stats.totalReceived}</div>
                <div className="text-[10px] text-gray-400 uppercase tracking-widest">Recebidas</div>
              </div>
              <div className="bg-white/5 p-3 rounded">
                <div className="text-xl text-emerald-400">{connectionStatus.stats.totalAnswered}</div>
                <div className="text-[10px] text-gray-400 uppercase tracking-widest">Respondidas</div>
              </div>
              <div className="bg-white/5 p-3 rounded">
                <div className="text-xl text-amber-400">{connectionStatus.stats.totalEscalated}</div>
                <div className="text-[10px] text-gray-400 uppercase tracking-widest">P/ Humano</div>
              </div>
            </div>
          </div>

          {/* Card das Configurações do Atendente Rick Guerra */}
          <div className="lg:col-span-7 bg-[#0A0A0A] border border-white/10 p-6 md:p-8 space-y-6">
            <div className="flex justify-between items-center border-b border-white/10 pb-4">
              <div>
                <h3 className="font-oswald text-xl text-white uppercase tracking-wider flex items-center gap-2">
                  <i className="ph-fill ph-user-gear text-[#ff4d00] text-2xl"></i>
                  Atendente Virtual: {config.atendenteNome}
                </h3>
                <p className="font-barlow text-gray-400 text-xs mt-0.5">
                  Respostas naturais, amigáveis e descontraídas representando o anfitrião do RG Club.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-oswald text-xs uppercase tracking-widest text-gray-400">
                  {config.botEnabled ? 'Ativo' : 'Pausado'}
                </span>
                <button
                  type="button"
                  onClick={() => setConfig(c => ({ ...c, botEnabled: !c.botEnabled }))}
                  className={`w-12 h-6 rounded-full transition-colors relative ${
                    config.botEnabled ? 'bg-[#ff4d00]' : 'bg-gray-800'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                      config.botEnabled ? 'right-1' : 'left-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {/* Nome do Atendente */}
              <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-1">
                  Nome do Atendente (Persona)
                </label>
                <input
                  type="text"
                  value={config.atendenteNome}
                  onChange={e => setConfig(c => ({ ...c, atendenteNome: e.target.value }))}
                  className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm"
                  placeholder="Ex: Rick Guerra"
                />
              </div>

              {/* Delay de Digitação */}
              <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-1">
                  Tempo de Digitação Humana ({config.typingDelaySeconds} segundos)
                </label>
                <input
                  type="range"
                  min="1"
                  max="8"
                  value={config.typingDelaySeconds}
                  onChange={e => setConfig(c => ({ ...c, typingDelaySeconds: Number(e.target.value) }))}
                  className="w-full accent-[#ff4d00]"
                />
                <p className="font-barlow text-xs text-gray-500 mt-1">
                  O bot exibe o status de "digitando..." durante esses segundos antes de disparar a resposta para emular uma pessoa real.
                </p>
              </div>

              {/* Saudação Inicial */}
              <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-1">
                  Saudação Inicial (Quando o cliente manda só "Oi", "Boa noite", "Rick")
                </label>
                <textarea
                  rows={3}
                  value={config.greetingMessage}
                  onChange={e => setConfig(c => ({ ...c, greetingMessage: e.target.value }))}
                  className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm font-barlow leading-relaxed"
                />
              </div>

              {/* Transição / Escalonamento Humano */}
              <div className="bg-amber-950/20 border border-amber-500/30 p-4 rounded">
                <label className="block font-oswald text-amber-300 uppercase tracking-widest text-xs mb-1 flex items-center gap-2">
                  <i className="ph-fill ph-handshake text-base"></i>
                  Mensagem de Interação Complexa (Transição para Humano)
                </label>
                <textarea
                  rows={3}
                  value={config.humanEscalationMessage}
                  onChange={e => setConfig(c => ({ ...c, humanEscalationMessage: e.target.value }))}
                  className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none text-sm font-barlow leading-relaxed mt-2"
                />
                <p className="font-barlow text-xs text-amber-200/70 mt-2">
                  Quando a mensagem do cliente for muito específica ou não for encontrada no glossário, o Rick responde com essa frase natural, dando tempo para você ou a equipe assumir no celular sem que o cliente perceba a automação!
                </p>
              </div>

              {/* Opções adicionais */}
              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="sendLinksToggle"
                  checked={config.sendLinks}
                  onChange={e => setConfig(c => ({ ...c, sendLinks: e.target.checked }))}
                  className="w-4 h-4 accent-[#ff4d00]"
                />
                <label htmlFor="sendLinksToggle" className="font-barlow text-sm text-gray-300 cursor-pointer">
                  Anexar links oficiais do site nas respostas automáticas (ex: /agenda, /regras, /voucher)
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex justify-end">
              <Button
                onClick={handleSaveConfig}
                disabled={savingConfig}
                variant="primary"
                icon={<i className="ph-fill ph-floppy-disk text-lg"></i>}
              >
                {savingConfig ? 'Salvando...' : 'Salvar Configurações do Atendente'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GLOSSÁRIO DE RESPOSTAS */}
      {activeTab === 'glossario' && (
        <div className="space-y-6">
          {/* Card / Guia de Tom de Voz Humano & Simples do Rick */}
          <div className="bg-[#0A0A0A] border border-[#ff4d00]/30 p-5 rounded-lg shadow-lg">
            <div className="flex justify-between items-start gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-[#ff4d00]/10 border border-[#ff4d00]/40 flex items-center justify-center text-[#ff4d00] shrink-0 text-xl">
                  <i className="ph-fill ph-lightbulb"></i>
                </div>
                <div>
                  <h3 className="font-oswald text-lg text-white uppercase tracking-wider flex items-center gap-2">
                    Guia de Vocabulário Humano & Simples (Tom de Voz Rick Guerra)
                  </h3>
                  <p className="font-barlow text-xs text-gray-400 mt-0.5">
                    Você pode editar as respostas de cada pergunta a qualquer momento nos cards abaixo para deixar a linguagem com a cara do clube: direta, descontraída e acolhedora.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowToneGuide(!showToneGuide)}
                className="text-xs font-oswald uppercase tracking-wider text-gray-400 hover:text-white px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded transition-colors shrink-0"
              >
                {showToneGuide ? 'Recolher Dicas' : 'Ver Dicas de Tom'}
              </button>
            </div>

            {showToneGuide && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 pt-4 border-t border-white/10 font-barlow text-xs">
                <div className="bg-black/60 border border-red-500/20 p-3.5 rounded space-y-1.5">
                  <div className="font-oswald text-sm text-red-400 uppercase tracking-wide flex items-center gap-1.5">
                    <i className="ph-bold ph-x-circle text-base"></i>
                    Evite Termos Formais / Robóticos
                  </div>
                  <p className="text-gray-400 leading-relaxed">
                    Evite burocracia como <em>"É expressamente proibido"</em>, <em>"Solicitamos a gentileza"</em>, <em>"Em consonância com as normas"</em> ou respostas que pareçam textos jurídicos.
                  </p>
                </div>

                <div className="bg-black/60 border border-emerald-500/20 p-3.5 rounded space-y-1.5">
                  <div className="font-oswald text-sm text-emerald-400 uppercase tracking-wide flex items-center gap-1.5">
                    <i className="ph-bold ph-check-circle text-base"></i>
                    Prefira Como Falamos no WhatsApp
                  </div>
                  <p className="text-gray-400 leading-relaxed">
                    Use saudações naturais como <strong>"Fala aí! 👊"</strong>, <strong>"Opa, Rick aqui!"</strong>, <strong>"Aqui a regra é simples"</strong>, <strong>"Pra todo mundo curtir em paz"</strong>.
                  </p>
                </div>

                <div className="bg-black/60 border border-[#ff4d00]/20 p-3.5 rounded space-y-1.5">
                  <div className="font-oswald text-sm text-[#ff4d00] uppercase tracking-wide flex items-center gap-1.5">
                    <i className="ph-bold ph-chats-circle text-base"></i>
                    Parágrafos Curtos & Diretos
                  </div>
                  <p className="text-gray-400 leading-relaxed">
                    Divida o texto em blocos de 2 a 3 linhas. Mensagens curtas e bem pontuadas são muito mais fáceis de ler no celular e passam a sensação de conversa real!
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Barra de Ações e Filtros */}
          <div className="bg-[#0A0A0A] border border-white/10 p-4 md:p-6 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              {/* Busca */}
              <div className="relative flex-1">
                <i className="ph ph-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar por palavra-chave, título ou texto..."
                  className="w-full bg-black border border-white/20 pl-10 pr-4 py-2.5 text-white text-sm focus:border-[#ff4d00] outline-none"
                />
              </div>

              {/* Filtro de Categoria */}
              <select
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                className="bg-black border border-white/20 px-4 py-2.5 text-white text-sm focus:border-[#ff4d00] outline-none font-oswald uppercase tracking-wider"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat.key} value={cat.key}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleResetGlossary}
                disabled={savingGlossary}
                title="Restaura mais de 20 regras oficiais completas cobrindo todo o site"
                className="bg-white/5 hover:bg-white/10 border border-white/20 text-gray-300 font-oswald text-xs uppercase tracking-widest px-4 py-3 rounded transition-colors flex items-center gap-2"
              >
                <i className="ph-fill ph-arrow-counter-clockwise text-base"></i>
                Restaurar Padrão Oficial
              </button>

              <Button
                onClick={handleOpenNewRule}
                variant="primary"
                icon={<i className="ph-fill ph-plus text-lg"></i>}
              >
                Nova Resposta
              </Button>
            </div>
          </div>

          {/* Lista de Regras do Glossário */}
          {loadingGlossary ? (
            <div className="text-center py-16 text-gray-400 font-oswald uppercase tracking-widest">
              <i className="ph ph-spinner animate-spin text-3xl mb-2 text-[#ff4d00]"></i>
              <p>Carregando regras do glossário...</p>
            </div>
          ) : filteredGlossary.length === 0 ? (
            <div className="bg-[#0A0A0A] border border-white/10 p-12 text-center text-gray-400">
              <i className="ph ph-empty text-4xl mb-3 text-gray-600"></i>
              <p className="font-oswald text-lg uppercase tracking-wider">Nenhuma resposta encontrada para o filtro atual.</p>
              <button
                onClick={handleResetGlossary}
                className="mt-4 text-[#ff4d00] underline font-oswald text-sm uppercase tracking-wider"
              >
                Clique aqui para restaurar as regras oficiais
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredGlossary.map(rule => (
                <div
                  key={rule.id}
                  className={`bg-[#0A0A0A] border transition-all p-6 rounded-lg flex flex-col justify-between ${
                    rule.active ? 'border-white/15 hover:border-[#ff4d00]/50' : 'border-white/5 opacity-60'
                  }`}
                >
                  <div className="space-y-4">
                    {/* Cabeçalho do Card */}
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <span className="font-oswald text-[10px] uppercase tracking-widest px-2.5 py-1 rounded bg-white/5 border border-white/10 text-[#ff4d00]">
                          {rule.categoryLabel || rule.category}
                        </span>
                        <h4 className="font-oswald text-lg text-white uppercase tracking-wider mt-2">
                          {rule.title}
                        </h4>
                      </div>

                      <button
                        onClick={() => handleToggleRuleActive(rule)}
                        className={`text-xs font-oswald uppercase tracking-widest px-3 py-1 rounded border transition-colors ${
                          rule.active
                            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                            : 'bg-gray-900 border-white/10 text-gray-500'
                        }`}
                      >
                        {rule.active ? 'Ativo' : 'Pausado'}
                      </button>
                    </div>

                    {/* Palavras-Chave */}
                    <div>
                      <span className="font-oswald text-xs text-gray-400 uppercase tracking-widest block mb-1.5">
                        Gatilhos / Palavras-chave ({rule.keywords?.length || 0}):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(rule.keywords || []).slice(0, 8).map((kw, i) => (
                          <span
                            key={i}
                            className="bg-black border border-white/15 text-gray-300 text-xs px-2 py-0.5 rounded font-barlow"
                          >
                            {kw}
                          </span>
                        ))}
                        {(rule.keywords?.length || 0) > 8 && (
                          <span className="text-gray-500 text-xs font-barlow self-center">
                            +{(rule.keywords?.length || 0) - 8} mais
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Resposta do Rick Guerra (Visualização normal ou Edição Rápida) */}
                    {inlineEditingId === rule.id ? (
                      <div className="bg-black border border-[#ff4d00]/60 p-4 rounded-lg space-y-3 shadow-2xl">
                        <div className="flex justify-between items-center border-b border-white/10 pb-2">
                          <span className="font-oswald text-xs uppercase tracking-widest text-[#ff4d00] flex items-center gap-1.5 font-bold">
                            <i className="ph-fill ph-pencil-simple"></i>
                            Editando Resposta do Rick
                          </span>
                          <span className="font-barlow text-[11px] text-gray-400">
                            {inlineEditingText.length} caracteres
                          </span>
                        </div>

                        {/* Atalhos para inserir termos do Rick */}
                        <div>
                          <span className="text-[10px] font-oswald uppercase tracking-wider text-gray-400 block mb-1">
                            Inserir expressões naturais com 1 clique:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              'Fala aí! 👊',
                              'Opa, Rick aqui!',
                              'Beleza?',
                              'Tranquilo!',
                              'Qualquer dúvida me dá um alô!',
                              'Vem curtir com a gente!',
                              'Pra todo mundo curtir à vontade'
                            ].map((tag, tIdx) => (
                              <button
                                key={tIdx}
                                type="button"
                                onClick={() => handleInsertExpression(tag)}
                                className="text-[11px] font-barlow bg-white/5 hover:bg-[#ff4d00]/20 hover:border-[#ff4d00]/50 border border-white/10 text-gray-300 px-2 py-0.5 rounded transition-all"
                              >
                                + {tag}
                              </button>
                            ))}
                          </div>
                        </div>

                        <textarea
                          rows={6}
                          value={inlineEditingText}
                          onChange={e => setInlineEditingText(e.target.value)}
                          className="w-full bg-[#080808] border border-white/20 p-3 text-white text-sm focus:border-[#ff4d00] outline-none font-barlow leading-relaxed rounded"
                          placeholder="Escreva como você falaria no WhatsApp: simples, direto, acolhedor e sem formalidades..."
                        />

                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pt-1">
                          <span className="text-[11px] font-barlow text-gray-500 italic">
                            💡 Dica: Divida em frases curtas como mensagens de celular.
                          </span>
                          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                            <button
                              type="button"
                              onClick={handleCancelInlineEdit}
                              className="bg-white/5 hover:bg-white/10 border border-white/20 text-gray-300 font-oswald text-xs uppercase px-3 py-1.5 rounded transition-colors"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveInlineEdit(rule.id)}
                              disabled={savingGlossary}
                              className="bg-[#ff4d00] hover:bg-[#e04400] text-black font-oswald font-bold text-xs uppercase tracking-wider px-4 py-1.5 rounded transition-colors flex items-center gap-1.5"
                            >
                              <i className="ph-bold ph-check text-sm"></i>
                              {savingGlossary ? 'Salvando...' : 'Salvar Resposta'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-oswald text-[11px] text-gray-400 uppercase tracking-widest">
                            Resposta Enviada no WhatsApp:
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStartInlineEdit(rule)}
                            className="text-[#ff4d00] hover:text-[#ff6a26] text-xs font-oswald uppercase tracking-wider flex items-center gap-1"
                          >
                            <i className="ph-bold ph-pencil-simple"></i>
                            Editar Resposta
                          </button>
                        </div>
                        <div className="bg-black/60 border border-white/10 p-3 rounded text-sm text-gray-300 font-barlow whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto">
                          {rule.response}
                        </div>
                      </div>
                    )}

                    {/* Links Anexados */}
                    {rule.suggestedLinks && rule.suggestedLinks.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-white/5">
                        {rule.suggestedLinks.map((l, idx) => (
                          <a
                            key={idx}
                            href={l.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-[#ff4d00] hover:underline flex items-center gap-1 font-barlow"
                          >
                            <i className="ph ph-link-simple text-xs"></i>
                            {l.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Ações do Card */}
                  <div className="pt-4 mt-4 border-t border-white/10 flex flex-wrap justify-end gap-2">
                    <button
                      onClick={() => handleStartInlineEdit(rule)}
                      className="bg-[#ff4d00]/15 hover:bg-[#ff4d00]/25 border border-[#ff4d00]/40 text-[#ff4d00] font-oswald text-xs uppercase tracking-wider px-3 py-1.5 rounded transition-colors flex items-center gap-1.5 font-bold"
                      title="Editar o texto da resposta diretamente no card"
                    >
                      <i className="ph-fill ph-chat-text text-sm"></i>
                      Editar Texto
                    </button>
                    <button
                      onClick={() => handleOpenEditRule(rule)}
                      className="bg-white/5 hover:bg-white/10 border border-white/20 text-white font-oswald text-xs uppercase tracking-wider px-3 py-1.5 rounded transition-colors flex items-center gap-1.5"
                      title="Editar título, categoria, gatilhos e links"
                    >
                      <i className="ph ph-gear text-sm"></i>
                      Gatilhos & Links
                    </button>
                    <button
                      onClick={() => handleDeleteRule(rule.id)}
                      className="bg-red-950/40 hover:bg-red-900/60 border border-red-500/30 text-red-300 font-oswald text-xs uppercase tracking-wider px-3 py-1.5 rounded transition-colors flex items-center gap-1.5"
                    >
                      <i className="ph ph-trash text-sm"></i>
                      Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SIMULADOR DO RICK GUERRA */}
      {activeTab === 'simulador' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 bg-[#0A0A0A] border border-white/10 p-6 flex flex-col h-[650px] rounded-lg">
            <div className="border-b border-white/10 pb-3 mb-4 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#ff4d00] text-black font-oswald font-bold flex items-center justify-center text-lg">
                  RG
                </div>
                <div>
                  <h4 className="font-oswald text-base text-white uppercase tracking-wider">
                    {config.atendenteNome} (Simulador Oficial)
                  </h4>
                  <p className="font-barlow text-xs text-emerald-400 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    Online para testes
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSimHistory([
                  {
                    sender: 'rick',
                    text: 'Chat limpo! Mande qualquer dúvida aqui para testar.'
                  }
                ])}
                className="text-xs text-gray-400 hover:text-white font-oswald uppercase tracking-wider"
              >
                Limpar Conversa
              </button>
            </div>

            {/* Histórico do Chat */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 font-barlow">
              {simHistory.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${item.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[80%] p-4 rounded-lg text-sm whitespace-pre-wrap leading-relaxed ${
                      item.sender === 'user'
                        ? 'bg-[#ff4d00] text-black font-medium'
                        : 'bg-black border border-white/15 text-gray-200'
                    }`}
                  >
                    {item.text}
                  </div>

                  {item.details && (
                    <div className="mt-1 text-[11px] font-oswald text-gray-400 flex items-center gap-2">
                      {item.details.isEscalatedToHuman ? (
                        <span className="text-amber-400 bg-amber-950/50 border border-amber-500/30 px-2 py-0.5 rounded">
                          ⚠️ ESCALADO PARA HUMANO (Sem correspondência exata)
                        </span>
                      ) : (
                        <span className="text-emerald-400 bg-emerald-950/50 border border-emerald-500/30 px-2 py-0.5 rounded">
                          ✓ REGRA: {item.details.matchedRule} (Score: {item.details.score})
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {simLoading && (
                <div className="flex items-center gap-2 text-xs text-gray-400 font-barlow italic">
                  <i className="ph ph-spinner animate-spin text-base text-[#ff4d00]"></i>
                  {config.atendenteNome} está digitando...
                </div>
              )}
            </div>

            {/* Input de Mensagem */}
            <div className="pt-4 border-t border-white/10 flex gap-2">
              <input
                type="text"
                value={simMessage}
                onChange={e => setSimMessage(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendSim()}
                placeholder="Ex: 'qual o dress code de sábado?', 'quanto custa a cerveja?', 'onde fica?'"
                className="flex-1 bg-black border border-white/20 px-4 py-3 text-white text-sm focus:border-[#ff4d00] outline-none"
              />
              <Button
                onClick={handleSendSim}
                disabled={simLoading || !simMessage.trim()}
                variant="primary"
                icon={<i className="ph-fill ph-paper-plane-right text-lg"></i>}
              >
                Enviar
              </Button>
            </div>
          </div>

          {/* Dicas de Teste */}
          <div className="lg:col-span-4 bg-[#0A0A0A] border border-white/10 p-6 space-y-4 rounded-lg">
            <h4 className="font-oswald text-lg text-white uppercase tracking-wider flex items-center gap-2">
              <i className="ph-fill ph-lightbulb text-[#ff4d00] text-xl"></i>
              Exemplos Rápidos de Teste
            </h4>
            <p className="font-barlow text-xs text-gray-400">
              Clique em qualquer pergunta abaixo para enviá-la ao simulador do Rick Guerra:
            </p>

            <div className="space-y-2">
              {[
                'Oi Rick, tudo bem?',
                'Qual o dress code da casa? Posso ir pelado?',
                'Onde fica o clube e como chego de metrô?',
                'Quais festas têm programadas para essa semana?',
                'Quanto custa a entrada e como compro antecipado?',
                'Como faço para resgatar o voucher de 30 reais de novo cliente?',
                'Tem cerveja Heineken no bar? Quanto custa?',
                'Qual é a idade mínima para entrar?',
                'Posso alugar o clube para fazer gravação de conteúdo?',
                'Gostaria de saber se você aceita permuta de iluminação de led para o teto?' // Deve escalar para humano
              ].map((example, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setSimMessage(example);
                  }}
                  className="w-full text-left bg-black hover:bg-white/5 border border-white/10 p-2.5 rounded text-xs text-gray-300 font-barlow hover:text-white transition-colors"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: HISTÓRICO & LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-[#0A0A0A] border border-white/10 p-6 rounded-lg space-y-6">
          <div className="flex justify-between items-center border-b border-white/10 pb-4">
            <div>
              <h3 className="font-oswald text-xl text-white uppercase tracking-wider">
                Logs de Atendimento WhatsApp
              </h3>
              <p className="font-barlow text-xs text-gray-400 mt-1">
                Acompanhe em tempo real as mensagens recebidas e se foram atendidas pelo robô ou escaladas para atendimento humano.
              </p>
            </div>

            <button
              onClick={fetchLogs}
              disabled={loadingLogs}
              className="bg-white/5 hover:bg-white/10 border border-white/20 text-white font-oswald text-xs uppercase tracking-wider px-4 py-2 rounded transition-colors flex items-center gap-2"
            >
              <i className={`ph ph-arrows-clockwise text-sm ${loadingLogs ? 'animate-spin' : ''}`}></i>
              Atualizar
            </button>
          </div>

          {loadingLogs ? (
            <div className="text-center py-12 text-gray-400 font-oswald uppercase tracking-widest">
              Carregando histórico...
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12 text-gray-500 font-barlow">
              Nenhuma interação registrada ainda. Assim que o WhatsApp for conectado e clientes mandarem mensagens, elas aparecerão aqui!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-barlow text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-gray-400 font-oswald uppercase text-xs tracking-wider">
                    <th className="py-3 px-4">Data/Hora</th>
                    <th className="py-3 px-4">Cliente</th>
                    <th className="py-3 px-4">Mensagem Recebida</th>
                    <th className="py-3 px-4">Resposta do Rick</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {logs.map(log => (
                    <tr key={log.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-4 text-xs text-gray-400 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString('pt-BR')}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-medium text-white">{log.senderName}</div>
                        <div className="text-xs text-gray-500">{log.phone}</div>
                      </td>
                      <td className="py-3 px-4 text-gray-200 max-w-xs truncate">
                        "{log.incomingText}"
                      </td>
                      <td className="py-3 px-4 text-gray-400 max-w-sm truncate">
                        "{log.responseText}"
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {log.escalatedToHuman ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-oswald uppercase tracking-wider bg-amber-950/60 border border-amber-500/40 text-amber-300">
                            ⚠️ Aguardando Humano
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-oswald uppercase tracking-wider bg-emerald-950/60 border border-emerald-500/40 text-emerald-300">
                            ✓ Respondido ({log.matchedRuleTitle || 'Geral'})
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL DE EDIÇÃO / CRIAÇÃO DE REGRA DO GLOSSÁRIO */}
      {editingRule && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A0A0A] border border-white/20 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 md:p-8 rounded-lg space-y-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/10 pb-4">
              <h3 className="font-oswald text-xl text-white uppercase tracking-wider">
                {isNewRule ? 'Nova Resposta Programada' : 'Editar Resposta Programada'}
              </h3>
              <button
                onClick={() => setEditingRule(null)}
                className="text-gray-400 hover:text-white text-2xl"
              >
                &times;
              </button>
            </div>

            <div className="space-y-4 font-barlow">
              {/* Título da Regra */}
              <div>
                <label className="block font-oswald text-xs text-gray-400 uppercase tracking-widest mb-1">
                  Título da Regra / Identificação
                </label>
                <input
                  type="text"
                  value={editingRule.title}
                  onChange={e => setEditingRule({ ...editingRule, title: e.target.value })}
                  placeholder="Ex: Regras de Vestimenta e Cueca"
                  className="w-full bg-black border border-white/20 p-3 text-white text-sm focus:border-[#ff4d00] outline-none"
                />
              </div>

              {/* Categoria */}
              <div>
                <label className="block font-oswald text-xs text-gray-400 uppercase tracking-widest mb-1">
                  Categoria
                </label>
                <select
                  value={editingRule.category}
                  onChange={e => {
                    const found = CATEGORIES.find(c => c.key === e.target.value);
                    setEditingRule({
                      ...editingRule,
                      category: e.target.value as any,
                      categoryLabel: found?.label || e.target.value
                    });
                  }}
                  className="w-full bg-black border border-white/20 p-3 text-white text-sm focus:border-[#ff4d00] outline-none font-oswald uppercase tracking-wider"
                >
                  {CATEGORIES.filter(c => c.key !== 'todas').map(cat => (
                    <option key={cat.key} value={cat.key}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Palavras-chave */}
              <div>
                <label className="block font-oswald text-xs text-gray-400 uppercase tracking-widest mb-1">
                  Palavras-chave Gatilho (Separadas por vírgula)
                </label>
                <textarea
                  rows={3}
                  value={keywordsInput}
                  onChange={e => setKeywordsInput(e.target.value)}
                  placeholder="Ex: dress code, que roupa, posso ir pelado, cueca, sunga, vestimenta"
                  className="w-full bg-black border border-white/20 p-3 text-white text-sm focus:border-[#ff4d00] outline-none leading-relaxed"
                />
                <p className="text-xs text-gray-500 mt-1">
                  O sistema reconhece com ou sem acento automaticamente.
                </p>
              </div>

              {/* Resposta do Rick Guerra */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block font-oswald text-xs text-gray-400 uppercase tracking-widest">
                    Resposta do Rick Guerra (Linguagem Humana & Simples)
                  </label>
                  <span className="font-barlow text-[11px] text-gray-400">
                    {(editingRule.response || '').length} caracteres
                  </span>
                </div>

                {/* Atalhos para inserir termos do Rick no Modal */}
                <div className="mb-2 bg-white/5 p-2.5 rounded border border-white/10">
                  <span className="text-[10px] font-oswald uppercase tracking-wider text-gray-400 block mb-1">
                    Inserir expressões amigáveis do Rick com 1 clique:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'Fala aí! 👊',
                      'Opa, Rick aqui!',
                      'Beleza?',
                      'Tranquilo!',
                      'Qualquer dúvida me dá um alô!',
                      'Vem curtir com a gente!',
                      'Pra todo mundo curtir à vontade'
                    ].map((tag, tIdx) => (
                      <button
                        key={tIdx}
                        type="button"
                        onClick={() => handleInsertExpression(tag, true)}
                        className="text-[11px] font-barlow bg-black/60 hover:bg-[#ff4d00]/20 hover:border-[#ff4d00]/50 border border-white/10 text-gray-300 px-2 py-0.5 rounded transition-all"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={6}
                  value={editingRule.response}
                  onChange={e => setEditingRule({ ...editingRule, response: e.target.value })}
                  placeholder="Texto acolhedor, objetivo, humano e natural do Rick Guerra..."
                  className="w-full bg-black border border-white/20 p-3 text-white text-sm focus:border-[#ff4d00] outline-none leading-relaxed font-barlow rounded"
                />
                <p className="text-[11px] text-gray-500 font-barlow mt-1">
                  Dica: Escreva como você falaria com um amigo no WhatsApp. Use parágrafos curtos de 2 a 3 linhas.
                </p>
              </div>

              {/* Links Sugeridos */}
              <div>
                <label className="block font-oswald text-xs text-gray-400 uppercase tracking-widest mb-2">
                  Links Sugeridos do Site (Anexados à Resposta)
                </label>

                {/* Lista de Links adicionados */}
                <div className="space-y-2 mb-3">
                  {(editingRule.suggestedLinks || []).map((lnk, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-black border border-white/10 px-3 py-2 rounded text-xs"
                    >
                      <div>
                        <span className="text-white font-medium">{lnk.label}: </span>
                        <span className="text-[#ff4d00]">{lnk.url}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveLinkFromRule(idx)}
                        className="text-red-400 hover:text-red-300 ml-2"
                      >
                        Remover
                      </button>
                    </div>
                  ))}
                </div>

                {/* Adicionar novo link */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={linkInputLabel}
                    onChange={e => setLinkInputLabel(e.target.value)}
                    placeholder="Nome (ex: Ver Agenda)"
                    className="flex-1 bg-black border border-white/20 p-2 text-white text-xs"
                  />
                  <input
                    type="text"
                    value={linkInputUrl}
                    onChange={e => setLinkInputUrl(e.target.value)}
                    placeholder="URL (ex: https://www.rgbarclub.com/agenda)"
                    className="flex-1 bg-black border border-white/20 p-2 text-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddLinkToRule}
                    className="bg-white/10 hover:bg-white/20 text-white font-oswald text-xs uppercase px-4 py-2 transition-colors"
                  >
                    + Adicionar Link
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingRule(null)}
                className="bg-white/5 hover:bg-white/10 border border-white/20 text-gray-300 font-oswald text-xs uppercase tracking-wider px-5 py-2.5 rounded transition-colors"
              >
                Cancelar
              </button>
              <Button
                onClick={handleSaveModalRule}
                variant="primary"
                icon={<i className="ph-fill ph-check text-lg"></i>}
              >
                Salvar Resposta
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
