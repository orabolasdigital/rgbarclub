import React, { useState, useEffect } from 'react';
import { AdminHeader } from './ui/AdminHeader';

interface ModuleConfig {
  active: boolean;
  price: number;
  activationDate: string;
  activatedBy: string;
  status: string;
  notes: string;
}

type CommercialKey = 'presenca' | 'operacoes' | 'retencao' | 'expansao' | 'personalizacao';

type CommercialModules = Record<CommercialKey, ModuleConfig>;

const DEFAULT_MODULES: CommercialModules = {
  presenca: {
    active: true,
    price: 2500,
    activationDate: new Date().toISOString().split('T')[0],
    activatedBy: 'SUPORTE',
    status: 'ativo',
    notes: 'Todos os módulos de Página, Pagamento, Vinculações e Drive.'
  },
  operacoes: {
    active: true,
    price: 3000,
    activationDate: new Date().toISOString().split('T')[0],
    activatedBy: 'SUPORTE',
    status: 'ativo',
    notes: 'Balcão PDV, Eventos, Bar, Tributação e Acessos.'
  },
  retencao: {
    active: true,
    price: 2500,
    activationDate: new Date().toISOString().split('T')[0],
    activatedBy: 'SUPORTE',
    status: 'ativo',
    notes: 'Relatórios, Cadastros, Mensagens, Automações e Banners.'
  },
  expansao: {
    active: true,
    price: 2000,
    activationDate: new Date().toISOString().split('T')[0],
    activatedBy: 'SUPORTE',
    status: 'ativo',
    notes: 'Interativos e DJs, Barbearia, Massagem, Locações, Loja e Frete.'
  },
  personalizacao: {
    active: true,
    price: 1500,
    activationDate: new Date().toISOString().split('T')[0],
    activatedBy: 'SUPORTE',
    status: 'ativo',
    notes: 'Todos os módulos de Personalização e Design System.'
  }
};

const MODULE_META: Record<CommercialKey, { label: string; defaultPrice: number; color: string; includes: string[] }> = {
  presenca: {
    label: 'Presença',
    defaultPrice: 2500,
    color: '#ff4d00',
    includes: ['Início', 'Sobre', 'Galeria', 'Guias', 'Regras', 'Promoções', 'Política', 'Privacidade', 'Exibição', 'Pagamento', 'Vinculações', 'Drive']
  },
  operacoes: {
    label: 'Operações',
    defaultPrice: 3000,
    color: '#3b82f6',
    includes: ['Balcão PDV', 'Eventos', 'Bar', 'Tributação', 'Acessos']
  },
  retencao: {
    label: 'Retenção',
    defaultPrice: 2500,
    color: '#10b981',
    includes: ['Relatórios', 'Cadastros', 'Mensagens', 'Automações', 'Banners']
  },
  expansao: {
    label: 'Expansão',
    defaultPrice: 2000,
    color: '#a855f7',
    includes: ['Interativos e DJs', 'Barbearia', 'Massagem', 'Locações', 'Loja', 'Frete']
  },
  personalizacao: {
    label: 'Personalização',
    defaultPrice: 1500,
    color: '#f59e0b',
    includes: ['Paleta de Cores', 'Fontes e Títulos', 'Botões', 'Ícones', 'Boxes', 'Fundo', 'Animações', 'Layout Painéis', 'Design System & Relatório']
  }
};

export function AdminCommercialModulesConfig({ onBack, embedded = false }: { onBack?: () => void; embedded?: boolean }) {
  const [modules, setModules] = useState<CommercialModules>(DEFAULT_MODULES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedModule, setSelectedModule] = useState<CommercialKey>('presenca');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const adminUsername = sessionStorage.getItem('adminUsername');

  useEffect(() => {
    fetchModules();
  }, []);

  const fetchModules = async () => {
    try {
      const res = await fetch('/api/public/checkout-config');
      const data = await res.json();
      if (data.commercialModules) {
        setModules({
          ...DEFAULT_MODULES,
          ...data.commercialModules
        });
      }
    } catch (e) {
      console.error('Erro ao carregar os módulos comerciais:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/config/commercial-modules', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-username': adminUsername || ''
        },
        body: JSON.stringify({ commercialModules: modules })
      });

      if (res.ok) {
        setFeedback({ type: 'success', message: 'Configuração dos 5 módulos comerciais salva com sucesso!' });
        setTimeout(() => window.location.reload(), 900);
      } else {
        setFeedback({ type: 'error', message: 'Erro ao salvar módulos comerciais. Verifique suas permissões (Apenas SUPORTE).' });
      }
    } catch (e) {
      console.error(e);
      setFeedback({ type: 'error', message: 'Erro de comunicação com o servidor.' });
    } finally {
      setSaving(false);
    }
  };

  const handleFieldChange = (moduleKey: CommercialKey, field: keyof ModuleConfig, value: any) => {
    setModules((prev) => ({
      ...prev,
      [moduleKey]: {
        ...prev[moduleKey],
        [field]: value
      }
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-[#ff4d00] font-oswald text-lg uppercase animate-pulse">
        Carregando módulos comerciais...
      </div>
    );
  }

  const orderedKeys: CommercialKey[] = ['presenca', 'operacoes', 'retencao', 'expansao', 'personalizacao'];
  const totalValue = orderedKeys.reduce((acc, k) => acc + (modules[k]?.active ? Number(modules[k]?.price || 0) : 0), 0);
  const potentialTotal = orderedKeys.reduce((acc, k) => acc + Number(modules[k]?.price || MODULE_META[k].defaultPrice), 0);

  return (
    <div className="w-full relative">
      {!embedded && onBack && (
        <AdminHeader
          title="Módulos Comerciais"
          onBack={onBack}
          onSave={handleSave}
          saving={saving}
        />
      )}

      {feedback && (
        <div
          className={`mt-4 px-4 py-3 border text-sm font-barlow ${
            feedback.type === 'error'
              ? 'bg-red-950/50 border-red-500/50 text-red-300'
              : 'bg-green-950/50 border-green-500/50 text-green-300'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className={`grid grid-cols-1 lg:grid-cols-3 gap-8 ${embedded ? '' : 'mt-6'}`}>
        {/* Lado Esquerdo - Lista de Módulos */}
        <div className="space-y-4">
          <div className="bg-[#0A0A0A] border border-white/10 p-6 rounded-lg">
            <h3 className="font-oswald text-lg text-white uppercase tracking-widest mb-4 border-b border-white/10 pb-2">
              Resumo Comercial
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Total Contratado:</span>
                <span className="text-white font-bold font-mono">
                  R$ {totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>Potencial Total (5 Combos):</span>
                <span>R$ {potentialTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {orderedKeys.map((key) => {
              const info = MODULE_META[key];
              const config = modules[key] || DEFAULT_MODULES[key];
              const isSelected = selectedModule === key;

              return (
                <div
                  key={key}
                  onClick={() => setSelectedModule(key)}
                  className={`border p-4 rounded-lg cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#ff4d00]/5 border-[#ff4d00]'
                      : 'bg-black border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-3 h-3 rounded-full ${config.active ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-gray-600'}`}
                      />
                      <span className="font-oswald text-base text-white uppercase tracking-wider">
                        {info.label}
                      </span>
                    </div>
                    <span className="font-mono text-sm text-[#ff4d00] font-bold">
                      R$ {Number(config.price || info.defaultPrice).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-2 line-clamp-1">
                    {info.includes.join(' • ')}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lado Direito - Edição do Módulo Selecionado */}
        <div className="lg:col-span-2">
          <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 rounded-lg h-full">
            <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
              <div>
                <span className="text-xs text-[#ff4d00] uppercase font-oswald tracking-widest">
                  Editando Combo Comercial
                </span>
                <h2 className="font-oswald text-2xl text-white uppercase tracking-widest">
                  {MODULE_META[selectedModule].label}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-sm font-oswald text-gray-400 uppercase tracking-wider">
                  {modules[selectedModule].active ? 'ATIVO' : 'BLOQUEADO'}
                </span>
                <button
                  type="button"
                  onClick={() => handleFieldChange(selectedModule, 'active', !modules[selectedModule].active)}
                  className={`w-14 h-8 rounded-full transition-all relative flex items-center px-1 ${
                    modules[selectedModule].active ? 'bg-green-600' : 'bg-gray-800'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full bg-white transition-all shadow-[0_2px_4px_rgba(0,0,0,0.3)] ${
                      modules[selectedModule].active ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Módulos incluídos neste combo */}
            <div className="mb-6 bg-black/50 border border-white/10 p-4">
              <span className="block text-[11px] font-oswald uppercase tracking-widest text-gray-400 mb-2">
                Módulos incluídos em {MODULE_META[selectedModule].label}:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {MODULE_META[selectedModule].includes.map((item) => (
                  <span
                    key={item}
                    className="text-[11px] font-oswald uppercase tracking-wider px-2.5 py-1 bg-white/5 border border-white/10 text-gray-200"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase tracking-widest mb-2">
                    Valor Comercial (R$)
                  </label>
                  <input
                    type="number"
                    value={modules[selectedModule].price}
                    onChange={(e) => handleFieldChange(selectedModule, 'price', parseFloat(e.target.value) || 0)}
                    className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none transition-colors font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase tracking-widest mb-2">
                    Status do Contrato
                  </label>
                  <select
                    value={modules[selectedModule].status}
                    onChange={(e) => handleFieldChange(selectedModule, 'status', e.target.value)}
                    className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none transition-colors"
                  >
                    <option value="ativo">Ativo</option>
                    <option value="inativo">Inativo</option>
                    <option value="pendente">Pendente de Pagamento</option>
                    <option value="teste">Período de Testes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase tracking-widest mb-2">
                    Data de Ativação
                  </label>
                  <input
                    type="date"
                    value={modules[selectedModule].activationDate}
                    onChange={(e) => handleFieldChange(selectedModule, 'activationDate', e.target.value)}
                    className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none transition-colors font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase tracking-widest mb-2">
                    Responsável pela Ativação
                  </label>
                  <input
                    type="text"
                    value={modules[selectedModule].activatedBy}
                    onChange={(e) => handleFieldChange(selectedModule, 'activatedBy', e.target.value)}
                    className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none transition-colors"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-oswald text-gray-400 uppercase tracking-widest mb-2">
                  Observações e Histórico comercial
                </label>
                <textarea
                  value={modules[selectedModule].notes}
                  onChange={(e) => handleFieldChange(selectedModule, 'notes', e.target.value)}
                  className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none transition-colors min-h-[120px]"
                  placeholder="Escreva detalhes sobre o contrato, descontos concedidos ou responsável do cliente..."
                />
              </div>

              <div className="flex justify-end pt-4 border-t border-white/10">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#ff4d00] text-black font-oswald font-bold uppercase tracking-widest py-4 px-12 hover:bg-white transition-colors"
                >
                  {saving ? 'SALVANDO...' : 'SALVAR ALTERAÇÕES'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
