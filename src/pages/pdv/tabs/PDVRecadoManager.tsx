import React, { useEffect, useMemo, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { MaintenanceNoticeBox } from '../../../components/home/MaintenanceNoticeBox';
import { isDemoReadOnlyUser } from '../../../utils/adminApi';
import {
  CheckCircle,
  Clock,
  FloppyDisk,
  Megaphone,
  Power,
  Sparkle,
  WarningOctagon,
} from '@phosphor-icons/react';

interface RecadoConfig {
  enabled: boolean;
  mode: 'range' | 'dates' | 'always' | 'off';
  startAt: string;
  endAt: string;
  dates: string;
  durationHours: number;
  theme: 'amber' | 'red';
  showStarOutline: boolean;
  bgImage: string;
  badgeDate: string;
  badgeStatus: string;
  title: string;
  highlightWord: string;
  subtitle: string;
  message: string;
  returnBadge: string;
  agendaButtonText: string;
  whatsappButtonText: string;
  whatsappNumber: string;
  agendaUrl: string;
  footerLine1: string;
  footerLine2: string;
}

interface PresetTemplate {
  id: string;
  label: string;
  badge: string;
  durationHours: number;
  data: Partial<RecadoConfig>;
}

function toLocalDateTimeInput(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatBrDateTime(localVal: string): string {
  if (!localVal) return '—';
  const d = new Date(localVal);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatBrShortDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

const DURATION_PRESETS: Array<{ id: string; label: string; hours: number }> = [
  { id: '2h', label: '2 horas', hours: 2 },
  { id: '6h', label: '6 horas', hours: 6 },
  { id: '12h', label: '12 horas', hours: 12 },
  { id: '1d', label: '1 dia (24h)', hours: 24 },
  { id: '3d', label: '3 dias', hours: 72 },
  { id: '1w', label: '1 semana', hours: 24 * 7 },
  { id: '1m', label: '1 mês', hours: 24 * 30 },
];

const RECADO_TEMPLATES: PresetTemplate[] = [
  {
    id: 'manutencao',
    label: 'Manutenção do Espaço',
    badge: 'Estrutura',
    durationHours: 24,
    data: {
      theme: 'amber',
      badgeDate: 'COMUNICADO • MANUTENÇÃO',
      badgeStatus: 'CLUBE FECHADO HOJE',
      title: 'FECHADO PARA',
      highlightWord: 'MANUTENÇÃO',
      subtitle: 'MELHORIAS NO ESPAÇO',
      message:
        'Estamos realizando melhorias e manutenção preventiva no clube para oferecer uma experiência ainda melhor. Retornaremos normalmente na próxima programação.',
      agendaButtonText: 'VER PRÓXIMA AGENDA →',
      whatsappButtonText: 'DÚVIDAS NO WHATSAPP',
      footerLine1: 'MANUTENÇÃO PROGRAMADA DO ESPAÇO',
      footerLine2: 'AGUARDAMOS VOCÊ NA PRÓXIMA FESTA!',
    },
  },
  {
    id: 'recesso',
    label: 'Recesso de Fim de Ano',
    badge: 'Recesso',
    durationHours: 24 * 10,
    data: {
      theme: 'amber',
      badgeDate: 'COMUNICADO • 23/12 A 02/01',
      badgeStatus: 'CLUBE EM RECESSO',
      title: 'CLUBE EM',
      highlightWord: 'RECESSO',
      subtitle: '23/12 A 02/01 — SEM EVENTOS',
      message:
        'Neste período o clube estará em recesso e sem programação de eventos. Retornaremos em breve e notificaremos a todos através dos nossos canais oficiais e grupos de WhatsApp.',
      agendaButtonText: 'VER PRÓXIMA AGENDA →',
      whatsappButtonText: 'CANAL / WHATSAPP OFICIAL',
      footerLine1: 'SEM PROGRAMAÇÃO DURANTE O RECESSO',
      footerLine2: 'ACOMPANHE A RETOMADA NOS GRUPOS OFICIAIS DE WHATSAPP',
    },
  },
  {
    id: 'ferias',
    label: 'Férias',
    badge: 'Pausa',
    durationHours: 24 * 15,
    data: {
      theme: 'amber',
      badgeDate: 'COMUNICADO • FÉRIAS',
      badgeStatus: 'PAUSA PROGRAMADA',
      title: 'CLUBE EM',
      highlightWord: 'FÉRIAS',
      subtitle: 'PAUSA TEMPORÁRIA NA AGENDA',
      message:
        'Nossa equipe está em período de férias para recarregar as energias. Acompanhe a agenda oficial e nossos grupos de WhatsApp para conferir a data exata de reabertura.',
      agendaButtonText: 'VER AGENDA OFICIAL →',
      whatsappButtonText: 'FALAR NO WHATSAPP',
      footerLine1: 'PAUSA DE FÉRIAS DA EQUIPE',
      footerLine2: 'EM BREVE ESTAREMOS DE VOLTA A TODO VAPOR!',
    },
  },
  {
    id: 'fechamento_temporario',
    label: 'Fechamento Temporário / Urgente',
    badge: 'Urgente',
    durationHours: 24,
    data: {
      theme: 'red',
      badgeDate: 'AVISO URGENTE',
      badgeStatus: 'FECHADO TEMPORARIAMENTE',
      title: 'HOJE NÃO',
      highlightWord: 'ABRIREMOS',
      subtitle: 'FECHAMENTO TEMPORÁRIO',
      message:
        'Por motivos imprevistos, o clube não funcionará neste período. Pedimos desculpas pelo transtorno e avisaremos sobre a retomada normal pelos nossos canais oficiais e grupos de WhatsApp.',
      agendaButtonText: 'VER PRÓXIMOS EVENTOS →',
      whatsappButtonText: 'ATENDIMENTO WHATSAPP',
      footerLine1: 'FECHAMENTO TEMPORÁRIO',
      footerLine2: 'NOTIFICAREMOS A RETOMADA NOS CANAIS OFICIAIS',
    },
  },
];

export function PDVRecadoManager({ theme = 'light' }: { theme?: string }) {
  const isLight = theme === 'light';
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [rawHomeDoc, setRawHomeDoc] = useState<any>({});

  const nowDefault = useMemo(() => new Date(), []);
  const tomorrowDefault = useMemo(() => new Date(Date.now() + 24 * 60 * 60 * 1000), []);

  const [form, setForm] = useState<RecadoConfig>({
    enabled: false,
    mode: 'range',
    startAt: toLocalDateTimeInput(nowDefault),
    endAt: toLocalDateTimeInput(tomorrowDefault),
    dates: '',
    durationHours: 24,
    theme: 'amber',
    showStarOutline: false,
    bgImage: '',
    badgeDate: `COMUNICADO • ${formatBrShortDate(nowDefault)}`,
    badgeStatus: 'CLUBE FECHADO HOJE',
    title: 'CLUBE EM',
    highlightWord: 'RECESSO',
    subtitle: 'SEM EVENTOS NESTE PERÍODO',
    message:
      'O clube não terá programação neste período. Retornaremos em breve e avisaremos a todos através dos nossos canais oficiais e grupos de WhatsApp.',
    returnBadge: 'RETOMADA NOS CANAIS OFICIAIS',
    agendaButtonText: 'VER PRÓXIMA AGENDA →',
    whatsappButtonText: 'CANAL / WHATSAPP OFICIAL',
    whatsappNumber: '+5511926596659',
    agendaUrl: '/agenda',
    footerLine1: 'SEM PROGRAMAÇÃO NESTE PERÍODO',
    footerLine2: 'ACOMPANHE A RETOMADA NOS GRUPOS OFICIAIS DE WHATSAPP',
  });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const snap = await getDoc(doc(db, 'settings', 'home_config'));
        if (snap.exists()) {
          const data = snap.data() || {};
          setRawHomeDoc(data);
          const m = data.maintenanceNotice || {};
          const fallbackStart = m.startAt
            ? toLocalDateTimeInput(m.startAt)
            : m.activatedAt
              ? toLocalDateTimeInput(m.activatedAt)
              : toLocalDateTimeInput(new Date());
          const fallbackEnd = m.endAt
            ? toLocalDateTimeInput(m.endAt)
            : toLocalDateTimeInput(
                new Date(
                  (m.activatedAt ? new Date(m.activatedAt).getTime() : Date.now()) +
                    (Number(m.durationHours) || 24) * 60 * 60 * 1000
                )
              );

          setForm((prev) => ({
            ...prev,
            enabled: Boolean(m.enabled),
            mode: m.mode === 'dates' || m.mode === 'always' || m.mode === 'range' ? m.mode : 'range',
            startAt: fallbackStart,
            endAt: fallbackEnd,
            dates: Array.isArray(m.dates) ? m.dates.join(', ') : m.dates || '',
            durationHours: Number(m.durationHours) || 24,
            theme: m.theme === 'red' ? 'red' : 'amber',
            showStarOutline: Boolean(m.showStarOutline),
            bgImage: m.bgImage || '',
            badgeDate: m.badgeDate ?? prev.badgeDate,
            badgeStatus: m.badgeStatus ?? prev.badgeStatus,
            title: m.title ?? prev.title,
            highlightWord: m.highlightWord ?? prev.highlightWord,
            subtitle: m.subtitle ?? prev.subtitle,
            message: m.message ?? prev.message,
            returnBadge: m.returnBadge ?? prev.returnBadge,
            agendaButtonText: m.agendaButtonText ?? prev.agendaButtonText,
            whatsappButtonText: m.whatsappButtonText ?? prev.whatsappButtonText,
            whatsappNumber: m.whatsappNumber || '+5511926596659',
            agendaUrl: m.agendaUrl || '/agenda',
            footerLine1: m.footerLine1 ?? prev.footerLine1,
            footerLine2: m.footerLine2 ?? prev.footerLine2,
          }));
        }
      } catch (e) {
        console.error('Erro ao carregar Recado/Comunicado:', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const applyDurationPreset = (hours: number) => {
    const start = new Date();
    const end = new Date(start.getTime() + hours * 60 * 60 * 1000);
    setForm((prev) => ({
      ...prev,
      mode: 'range',
      durationHours: hours,
      startAt: toLocalDateTimeInput(start),
      endAt: toLocalDateTimeInput(end),
    }));
  };

  const applyTemplate = (tpl: PresetTemplate) => {
    const start = new Date();
    const end = new Date(start.getTime() + tpl.durationHours * 60 * 60 * 1000);
    setForm((prev) => ({
      ...prev,
      ...tpl.data,
      enabled: true,
      mode: 'range',
      durationHours: tpl.durationHours,
      startAt: toLocalDateTimeInput(start),
      endAt: toLocalDateTimeInput(end),
      showStarOutline: false,
      bgImage: '',
    }));
  };

  const handleSave = async (overrideEnabled?: boolean) => {
    if (isDemoReadOnlyUser()) {
      window.dispatchEvent(new Event('adminDemoBlockedAction'));
      return;
    }
    setSaving(true);
    setSavedFeedback(null);
    try {
      const enabledVal = overrideEnabled !== undefined ? overrideEnabled : form.enabled;
      const startIso = form.startAt ? new Date(form.startAt).toISOString() : new Date().toISOString();
      const endIso = form.endAt
        ? new Date(form.endAt).toISOString()
        : new Date(Date.now() + (form.durationHours || 24) * 60 * 60 * 1000).toISOString();

      const computedHours = Math.max(
        1,
        Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / (60 * 60 * 1000))
      );

      const maintenanceNotice = {
        ...(rawHomeDoc?.maintenanceNotice || {}),
        enabled: enabledVal,
        mode: enabledVal ? (form.mode === 'dates' ? 'dates' : 'range') : 'off',
        startAt: startIso,
        endAt: endIso,
        dates: form.dates,
        durationHours: computedHours,
        activatedAt: startIso,
        updatedAt: new Date().toISOString(),
        theme: form.theme,
        showStarOutline: false,
        bgImage: form.bgImage || '',
        badgeDate: form.badgeDate,
        badgeStatus: form.badgeStatus,
        title: form.title,
        highlightWord: form.highlightWord,
        subtitle: form.subtitle,
        message: form.message,
        returnBadge: form.returnBadge,
        agendaButtonText: form.agendaButtonText,
        whatsappButtonText: form.whatsappButtonText,
        whatsappNumber: form.whatsappNumber,
        agendaUrl: form.agendaUrl || '/agenda',
        footerLine1: form.footerLine1,
        footerLine2: form.footerLine2,
      };

      const nextDoc = {
        ...rawHomeDoc,
        maintenanceNotice,
      };
      await setDoc(doc(db, 'settings', 'home_config'), nextDoc, { merge: true });
      setRawHomeDoc(nextDoc);
      if (overrideEnabled !== undefined) {
        setForm((prev) => ({ ...prev, enabled: overrideEnabled }));
      }
      setSavedFeedback(
        enabledVal
          ? 'Recado ativado e publicado na seção Evento do Dia!'
          : 'Recado desativado. A Home voltou a exibir o Evento do Dia normal.'
      );
      window.setTimeout(() => setSavedFeedback(null), 5000);
    } catch (e) {
      console.error('Erro ao salvar Recado:', e);
      alert('Erro ao salvar o recado no banco de dados.');
    } finally {
      setSaving(false);
    }
  };

  const cardBg = isLight
    ? 'bg-white border-slate-200 text-slate-900 shadow-sm'
    : 'bg-[#0A0A0A] border-white/10 text-white';
  const inputCls = isLight
    ? 'w-full bg-slate-50 border border-slate-300 text-slate-900 rounded-lg px-3 py-2 text-sm focus:border-[#ff4d00] outline-none'
    : 'w-full bg-[#111] border border-white/15 text-white rounded-lg px-3 py-2 text-sm focus:border-[#ff4d00] outline-none';
  const labelCls = `block font-oswald text-[11px] uppercase tracking-wider mb-1 ${
    isLight ? 'text-slate-600' : 'text-gray-400'
  }`;

  if (loading) {
    return (
      <div className={`p-8 text-center font-oswald uppercase ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
        Carregando configurações do Recado...
      </div>
    );
  }

  return (
    <div className="space-y-6 font-barlow">
      {/* CABEÇALHO + INTERRUPTOR PRINCIPAL */}
      <div className={`p-5 md:p-6 rounded-xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${cardBg}`}>
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-xl bg-[#ff4d00]/15 border border-[#ff4d00]/40 text-[#ff4d00] flex items-center justify-center shrink-0">
            <Megaphone size={26} weight="fill" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-oswald font-bold text-xl md:text-2xl uppercase tracking-wider text-[#ff4d00]">
                Recado / Comunicado na Home
              </h3>
              <span
                className={`text-[10px] font-oswald uppercase tracking-widest px-2.5 py-0.5 rounded-full font-bold border ${
                  form.enabled
                    ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/40'
                    : isLight
                      ? 'bg-slate-100 text-slate-500 border-slate-300'
                      : 'bg-white/5 text-gray-400 border-white/15'
                }`}
              >
                {form.enabled ? 'ATIVO NO SITE' : 'DESATIVADO'}
              </span>
            </div>
            <p className={`text-sm mt-1 ${isLight ? 'text-slate-600' : 'text-gray-400'}`}>
              Quando ativado, substitui a seção <strong>Evento do Dia</strong> na página inicial pelo banner de aviso abaixo e retorna automaticamente ao fim do prazo.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => handleSave(!form.enabled)}
            disabled={saving}
            className={`px-4 py-2.5 rounded-lg font-oswald uppercase text-xs font-bold tracking-wider flex items-center gap-2 transition-colors cursor-pointer border ${
              form.enabled
                ? 'bg-red-600/15 border-red-500/50 text-red-500 hover:bg-red-600 hover:text-white'
                : 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-500'
            }`}
          >
            <Power size={16} weight="bold" />
            {form.enabled ? 'Desativar Recado' : 'Ativar Agora'}
          </button>

          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-[#ff4d00] hover:bg-orange-500 text-black font-oswald uppercase text-xs font-bold tracking-widest flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
          >
            <FloppyDisk size={16} weight="bold" />
            {saving ? 'Salvando...' : 'Salvar Recado'}
          </button>
        </div>
      </div>

      {savedFeedback && (
        <div className="p-3.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 flex items-center gap-2 text-sm font-medium">
          <CheckCircle size={20} weight="fill" />
          <span>{savedFeedback}</span>
        </div>
      )}

      {/* MODELOS PRÉ-PRONTOS (1 CLIQUE) */}
      <div className={`p-5 rounded-xl border ${cardBg}`}>
        <div className="flex items-center gap-2 mb-3">
          <Sparkle size={18} weight="fill" className="text-[#ff4d00]" />
          <h4 className="font-oswald uppercase text-sm font-bold tracking-wider">
            Modelos Pré-Prontos (clique para preencher rápido)
          </h4>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {RECADO_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl)}
              className={`p-3.5 rounded-lg border text-left transition-all cursor-pointer group ${
                isLight
                  ? 'bg-slate-50 border-slate-200 hover:border-[#ff4d00] hover:bg-orange-50/50'
                  : 'bg-[#111] border-white/10 hover:border-[#ff4d00]/60 hover:bg-[#ff4d00]/5'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-oswald text-xs uppercase font-bold text-[#ff4d00]">
                  {tpl.label}
                </span>
                <span
                  className={`text-[10px] font-oswald uppercase px-1.5 py-0.5 rounded ${
                    tpl.data.theme === 'red'
                      ? 'bg-red-500/15 text-red-400'
                      : 'bg-amber-500/15 text-amber-500'
                  }`}
                >
                  {tpl.badge}
                </span>
              </div>
              <p className={`text-xs line-clamp-2 ${isLight ? 'text-slate-600' : 'text-gray-400'}`}>
                {tpl.data.message}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* PERÍODO DE EXIBIÇÃO (RETORNO AUTOMÁTICO) */}
      <div className={`p-5 rounded-xl border ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Clock size={18} weight="fill" className="text-[#ff4d00]" />
            <h4 className="font-oswald uppercase text-sm font-bold tracking-wider">
              Período de Exibição (Retorno Automático ao Evento do Dia)
            </h4>
          </div>
          {form.mode === 'dates' && form.dates && (
            <span className="text-xs font-oswald uppercase text-amber-500 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded">
              Atualmente por lista de datas: {form.dates}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {DURATION_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyDurationPreset(p.hours)}
              className={`px-3 py-1.5 rounded-lg font-oswald text-xs uppercase tracking-wider border transition-colors cursor-pointer ${
                form.mode === 'range' && form.durationHours === p.hours
                  ? 'bg-[#ff4d00] text-black border-[#ff4d00] font-bold'
                  : isLight
                    ? 'bg-slate-100 text-slate-700 border-slate-200 hover:border-[#ff4d00]'
                    : 'bg-white/5 text-gray-300 border-white/10 hover:border-[#ff4d00]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Início da Exibição</label>
            <input
              type="datetime-local"
              value={form.startAt}
              onChange={(e) => setForm({ ...form, mode: 'range', startAt: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Término Automático (volta ao Evento do Dia)</label>
            <input
              type="datetime-local"
              value={form.endAt}
              onChange={(e) => setForm({ ...form, mode: 'range', endAt: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <p className={`text-xs mt-3 ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
          {form.mode === 'range'
            ? `Programado de ${formatBrDateTime(form.startAt)} até ${formatBrDateTime(form.endAt)}. Após este horário, o site volta automaticamente a exibir o Evento do Dia.`
            : 'Clique em qualquer botão de duração ou ajuste as datas acima para alternar para o modo de período automático.'}
        </p>
      </div>

      {/* FORMULÁRIO COMPLETO DE CONTEÚDO */}
      <div className={`p-5 rounded-xl border space-y-5 ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h4 className="font-oswald uppercase text-sm font-bold tracking-wider flex items-center gap-2">
            <WarningOctagon size={18} weight="fill" className="text-[#ff4d00]" />
            Textos, Tags, Botões e Visual do Banner
          </h4>
          <div className="flex items-center gap-2">
            <span className="font-oswald text-[11px] uppercase text-gray-400">Cor do Banner:</span>
            <button
              type="button"
              onClick={() => setForm({ ...form, theme: 'amber' })}
              className={`px-3 py-1 rounded text-xs font-oswald uppercase font-bold cursor-pointer border ${
                form.theme === 'amber'
                  ? 'bg-amber-500 text-black border-amber-400'
                  : isLight
                    ? 'bg-slate-100 text-slate-600 border-slate-300'
                    : 'bg-white/5 text-gray-400 border-white/10'
              }`}
            >
              Âmbar / Laranja
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, theme: 'red' })}
              className={`px-3 py-1 rounded text-xs font-oswald uppercase font-bold cursor-pointer border ${
                form.theme === 'red'
                  ? 'bg-red-600 text-white border-red-500'
                  : isLight
                    ? 'bg-slate-100 text-slate-600 border-slate-300'
                    : 'bg-white/5 text-gray-400 border-white/10'
              }`}
            >
              Vermelho Urgente
            </button>
          </div>
        </div>

        {/* Tags */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Tag 1 (Selo Principal / Datas)</label>
            <input
              type="text"
              value={form.badgeDate}
              onChange={(e) => setForm({ ...form, badgeDate: e.target.value })}
              placeholder="Ex: COMUNICADO • 23/12 A 02/01"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Tag 2 (Status)</label>
            <input
              type="text"
              value={form.badgeStatus}
              onChange={(e) => setForm({ ...form, badgeStatus: e.target.value })}
              placeholder="Ex: CLUBE EM RECESSO"
              className={inputCls}
            />
          </div>
        </div>

        {/* Títulos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Título Principal (Branco)</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ex: CLUBE EM"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Palavra em Destaque (Colorida)</label>
            <input
              type="text"
              value={form.highlightWord}
              onChange={(e) => setForm({ ...form, highlightWord: e.target.value })}
              placeholder="Ex: RECESSO"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Subtítulo / Período</label>
            <input
              type="text"
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              placeholder="Ex: 23/12 A 02/01 — SEM EVENTOS"
              className={inputCls}
            />
          </div>
        </div>

        {/* Mensagem Secundária */}
        <div>
          <label className={labelCls}>Texto Secundário / Explicação do Comunicado</label>
          <textarea
            rows={3}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            placeholder="Descreva o motivo do comunicado e como será o retorno..."
            className={inputCls}
          />
        </div>

        {/* Botões */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Texto Botão 1 (Agenda)</label>
            <input
              type="text"
              value={form.agendaButtonText}
              onChange={(e) => setForm({ ...form, agendaButtonText: e.target.value })}
              placeholder="Ex: VER PRÓXIMA AGENDA →"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Texto Botão 2 (WhatsApp)</label>
            <input
              type="text"
              value={form.whatsappButtonText}
              onChange={(e) => setForm({ ...form, whatsappButtonText: e.target.value })}
              placeholder="Ex: CANAL / WHATSAPP OFICIAL"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Número WhatsApp</label>
            <input
              type="text"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              placeholder="+5511926596659"
              className={inputCls}
            />
          </div>
        </div>

        {/* Rodapé */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Rodapé — Texto 1</label>
            <input
              type="text"
              value={form.footerLine1}
              onChange={(e) => setForm({ ...form, footerLine1: e.target.value })}
              placeholder="Ex: SEM PROGRAMAÇÃO DE 23/12 A 02/01"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Rodapé — Texto 2</label>
            <input
              type="text"
              value={form.footerLine2}
              onChange={(e) => setForm({ ...form, footerLine2: e.target.value })}
              placeholder="Ex: ACOMPANHE A RETOMADA NOS GRUPOS OFICIAIS DE WHATSAPP"
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* PRÉ-VISUALIZAÇÃO AO VIVO DO BANNER */}
      <div className={`p-5 rounded-xl border ${cardBg}`}>
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-oswald uppercase text-sm font-bold tracking-wider text-[#ff4d00]">
            Pré-Visualização ao Vivo (como aparece na Home)
          </h4>
          <span className="text-xs text-gray-400">Idêntico ao box da seção Evento do Dia</span>
        </div>

        <div className="w-full flex justify-center bg-black p-4 md:p-8 rounded-xl overflow-hidden">
          <div
            className={`w-full max-w-4xl border p-8 sm:p-12 md:p-16 flex flex-col items-center justify-center relative overflow-hidden ${
              form.theme === 'red'
                ? 'bg-[#080808]/95 border-red-600/60 shadow-[0_0_50px_rgba(220,38,38,0.2)]'
                : 'bg-[#080808]/95 border-amber-500/50 shadow-[0_0_50px_rgba(245,158,11,0.15)]'
            }`}
          >
            <MaintenanceNoticeBox
              theme={form.theme}
              badgeDate={form.badgeDate}
              badgeStatus={form.badgeStatus}
              title={form.title}
              highlightWord={form.highlightWord}
              subtitle={form.subtitle}
              showStarOutline={false}
              message={form.message}
              bgImage={form.bgImage}
              returnBadge={form.returnBadge}
              agendaButtonText={form.agendaButtonText}
              whatsappButtonText={form.whatsappButtonText}
              whatsappNumber={form.whatsappNumber}
              agendaUrl={form.agendaUrl}
              footerLine1={form.footerLine1}
              footerLine2={form.footerLine2}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
