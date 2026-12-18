import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../lib/firebase';
import { doc, setDoc, collection, getDocs, addDoc, deleteDoc } from 'firebase/firestore';
import { useThemeConfig, DEFAULT_THEME, ThemeConfig } from '../../contexts/ThemeContext';
import { isDemoReadOnlyUser } from '../../utils/adminApi';

const REMOVED_FOREIGN_PRESET_PATTERNS = ['the mans', 'the-mans', 'champion', 'rhinos'];

function isForeignPresetName(name: string): boolean {
  const lower = (name || '').toLowerCase();
  return REMOVED_FOREIGN_PRESET_PATTERNS.some((p) => lower.includes(p));
}

function buildDesignSystemJson(theme: ThemeConfig) {
  return {
    $schema: 'https://orabolas.digital/schemas/design-system/v1.json',
    meta: {
      name: 'RG Bar Club — Design System Oficial',
      presetId: theme.preset || 'orange-black-straight-line',
      version: '1.0.0',
      generatedAt: new Date().toISOString(),
      mode: theme.panels?.theme || 'dark',
      stack: ['React', 'Tailwind CSS v4', 'Phosphor Icons', 'Google Fonts']
    },
    tokens: {
      colors: {
        brand: {
          primary: theme.colors.primary,
          primaryGlow: '#ff9b0d',
          secondary: theme.colors.secondary,
          success: '#39b54a',
          danger: '#ef4444',
          warning: '#f59e0b'
        },
        surfaces: {
          backgroundPrimary: theme.colors.backgroundPrimary,
          backgroundSecondary: theme.colors.backgroundSecondary,
          card: '#0c0c0c',
          elevated: '#111111',
          overlay: 'rgba(0, 0, 0, 0.85)'
        },
        text: {
          primary: theme.colors.textPrimary,
          secondary: theme.colors.textSecondary,
          muted: '#a0a0a0',
          inverse: '#000000'
        },
        borders: {
          default: theme.colors.lines,
          subtle: 'rgba(255, 255, 255, 0.10)',
          accent: `${theme.colors.primary}66`
        }
      },
      typography: {
        display: {
          family: 'Alfa Slab One, cursive',
          usage: 'Destaques especiais, selos e manchetes de alto impacto'
        },
        h1: { ...theme.fonts.h1, textTransform: 'uppercase', letterSpacing: '0.08em' },
        h2: { ...theme.fonts.h2, textTransform: 'uppercase', letterSpacing: '0.08em' },
        h3: { ...theme.fonts.h3, textTransform: 'uppercase', letterSpacing: '0.06em' },
        body: { ...theme.fonts.body, lineHeight: '1.5' },
        googleFontsUrl:
          'https://fonts.googleapis.com/css2?family=Alfa+Slab+One&family=Oswald:wght@300;400;500;600;700&family=Barlow+Condensed:wght@300;400;500;600;700&family=Archivo+Narrow:wght@400;500;600;700&display=swap'
      },
      buttons: {
        primary: theme.buttons.primary,
        secondary: theme.buttons.secondary,
        purchase: {
          bg: '#39b54a',
          text: '#000000',
          radius: theme.buttons.primary.radius || '0px',
          minHeight: '48px',
          fontFamily: 'Oswald, sans-serif',
          letterSpacing: '2px',
          textTransform: 'uppercase'
        }
      },
      boxes: {
        radius: theme.boxes?.radius || '0px',
        fillType: theme.boxes?.fillType || 'solid',
        fillColor: theme.boxes?.fillColor || '#0a0a0a',
        borderThickness: theme.boxes?.borderThickness || '1px',
        borderColor: theme.boxes?.borderColor || '#333333',
        glowAccent: '0 0 20px rgba(255, 77, 0, 0.15)'
      },
      icons: {
        library: 'Phosphor Icons (@phosphor-icons/web)',
        style: theme.icons?.style || 'outline',
        strokeWidth: '2.2px'
      },
      background: theme.background,
      animations: {
        pageTransition: theme.animations?.transition || 'none',
        presets: [
          'smoothBorderPulse',
          'eventoPulse',
          'harmonicFirePulse',
          'barGlowPulse',
          'imageSubtleZoom',
          'fadeUpConsent'
        ]
      }
    },
    firestoreThemeConfig: theme
  };
}

function buildDesignSystemCss(theme: ThemeConfig): string {
  return `/* RG BAR CLUB — DESIGN SYSTEM CSS TOKENS */
@import url('https://fonts.googleapis.com/css2?family=Alfa+Slab+One&family=Oswald:wght@300;400;500;600;700&family=Barlow+Condensed:wght@300;400;500;600;700&display=swap');

:root {
  --theme-color-primary: ${theme.colors.primary};
  --theme-color-primary-glow: #ff9b0d;
  --theme-color-secondary: ${theme.colors.secondary};
  --theme-color-success: #39b54a;
  --theme-color-lines: ${theme.colors.lines};

  --theme-bg-primary: ${theme.colors.backgroundPrimary};
  --theme-bg-secondary: ${theme.colors.backgroundSecondary};
  --theme-bg-card: #0c0c0c;
  --theme-bg-elevated: #111111;

  --theme-text-primary: ${theme.colors.textPrimary};
  --theme-text-secondary: ${theme.colors.textSecondary};
  --theme-text-muted: #a0a0a0;

  --theme-font-display: 'Alfa Slab One', cursive;
  --theme-font-h1: ${theme.fonts.h1.family};
  --theme-font-h2: ${theme.fonts.h2.family};
  --theme-font-h3: ${theme.fonts.h3.family};
  --theme-font-body: ${theme.fonts.body.family};

  --theme-btn-primary-radius: ${theme.buttons.primary.radius || '0px'};
  --theme-btn-primary-bg: ${theme.buttons.primary.bg || theme.colors.primary};
  --theme-btn-primary-text: ${theme.buttons.primary.text || '#000000'};
  --theme-btn-primary-border: ${theme.buttons.primary.border || 'none'};
  --theme-btn-primary-hover-bg: ${theme.buttons.primary.hoverBg || '#ffffff'};
  --theme-btn-primary-hover-text: ${theme.buttons.primary.hoverText || '#000000'};

  --theme-btn-secondary-radius: ${theme.buttons.secondary.radius || '0px'};
  --theme-btn-secondary-bg: ${theme.buttons.secondary.bg || 'transparent'};
  --theme-btn-secondary-text: ${theme.buttons.secondary.text || theme.colors.primary};
  --theme-btn-secondary-border: ${theme.buttons.secondary.border || `1px solid ${theme.colors.primary}`};

  --theme-box-radius: ${theme.boxes?.radius || '0px'};
  --theme-box-bg: ${theme.boxes?.fillColor || '#0a0a0a'};
  --theme-box-border: ${theme.boxes?.borderThickness === '0px' ? '1px solid rgba(255,255,255,0.1)' : `${theme.boxes?.borderThickness || '1px'} solid ${theme.boxes?.borderColor || '#333333'}`};
  --theme-glow-accent: 0 0 20px rgba(255, 77, 0, 0.15);
}
`;
}

function buildDesignSystemMarkdown(theme: ThemeConfig): string {
  const json = buildDesignSystemJson(theme);
  return `# Relatório Completo do Design System — RG Bar Club

> **Preset Base:** \`${theme.preset || 'orange-black-straight-line'}\`  
> **Modo dos Painéis:** \`${theme.panels?.theme || 'dark'}\`  
> **Gerado em:** ${new Date().toLocaleString('pt-BR')}

## 1. Paleta de Cores
- Primária: \`${theme.colors.primary}\`
- Secundária: \`${theme.colors.secondary}\`
- Sucesso / Compra: \`#39b54a\`
- Fundo Principal: \`${theme.colors.backgroundPrimary}\`
- Fundo Secundário: \`${theme.colors.backgroundSecondary}\`
- Texto Principal: \`${theme.colors.textPrimary}\`
- Texto Secundário: \`${theme.colors.textSecondary}\`
- Linhas / Bordas: \`${theme.colors.lines}\`

## 2. Tipografia
- Display: \`Alfa Slab One, cursive\`
- H1: \`${theme.fonts.h1.family}\` (${theme.fonts.h1.weight})
- H2: \`${theme.fonts.h2.family}\` (${theme.fonts.h2.weight})
- H3: \`${theme.fonts.h3.family}\` (${theme.fonts.h3.weight})
- Body: \`${theme.fonts.body.family}\` (${theme.fonts.body.weight})

## 3. Modelo JSON Importável
\`\`\`json
${JSON.stringify(json, null, 2)}
\`\`\`
`;
}

export default function AdminLayoutConfig({ onBack, activeTabId }: { onBack: () => void; activeTabId?: string }) {
  const { theme: currentTheme } = useThemeConfig();
  const [activeTab, setActiveTab] = useState(activeTabId || 'colors');
  const [theme, setTheme] = useState<ThemeConfig>(currentTheme || DEFAULT_THEME);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [presets, setPresets] = useState<{ id: string; name: string; theme: any }[]>([]);
  const [newPresetName, setNewPresetName] = useState('');
  const [copiedType, setCopiedType] = useState<string | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  };

  useEffect(() => {
    const loadPresets = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'layout_presets'));
        const loadedPresets: { id: string; name: string; theme: any }[] = [];
        querySnapshot.forEach((d) => {
          const data = d.data() as any;
          if (!isForeignPresetName(data?.name || '') && !isForeignPresetName(data?.theme?.preset || '')) {
            loadedPresets.push({ id: d.id, name: data.name || 'Layout Salvo', theme: data.theme });
          }
        });
        setPresets(loadedPresets);
      } catch (e) {
        console.error('Erro ao carregar presets', e);
      }
    };
    loadPresets();
  }, []);

  const handleSavePreset = async () => {
    if (isDemoReadOnlyUser()) {
      window.dispatchEvent(new CustomEvent('adminDemoBlockedAction'));
      return;
    }
    if (!newPresetName.trim()) {
      showToast('Digite um nome para salvar o snapshot do Design System atual.', 'error');
      return;
    }
    try {
      const presetData = { name: newPresetName.trim(), theme, createdAt: new Date().toISOString() };
      const docRef = await addDoc(collection(db, 'layout_presets'), presetData);
      setPresets((prev) => [...prev, { id: docRef.id, ...presetData }]);
      setNewPresetName('');
      showToast('Snapshot do Design System salvo com sucesso!');
    } catch (e) {
      console.error(e);
      showToast('Erro ao salvar layout.', 'error');
    }
  };

  const handleDeletePreset = async (id: string) => {
    if (isDemoReadOnlyUser()) {
      window.dispatchEvent(new CustomEvent('adminDemoBlockedAction'));
      return;
    }
    try {
      await deleteDoc(doc(db, 'layout_presets', id));
      setPresets((prev) => prev.filter((p) => p.id !== id));
      showToast('Preset removido.');
    } catch (e) {
      console.error(e);
      showToast('Erro ao remover preset.', 'error');
    }
  };

  useEffect(() => {
    if (activeTabId) {
      setActiveTab(activeTabId);
    }
  }, [activeTabId]);

  useEffect(() => {
    if (currentTheme) {
      setTheme(currentTheme);
    }
  }, [currentTheme]);

  const handleSave = async () => {
    if (isDemoReadOnlyUser()) {
      window.dispatchEvent(new CustomEvent('adminDemoBlockedAction'));
      return;
    }
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'layout_config'), theme);
      showToast('Design System salvo e aplicado com sucesso!');
    } catch (e) {
      console.error(e);
      showToast('Erro ao salvar as configurações de layout.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const designSystemJson = useMemo(() => buildDesignSystemJson(theme), [theme]);
  const designSystemJsonString = useMemo(() => JSON.stringify(designSystemJson, null, 2), [designSystemJson]);
  const designSystemCss = useMemo(() => buildDesignSystemCss(theme), [theme]);
  const designSystemMd = useMemo(() => buildDesignSystemMarkdown(theme), [theme]);

  const handleCopy = async (content: string, key: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedType(key);
      showToast(`Copiado (${key.toUpperCase()}) para a área de transferência!`);
      setTimeout(() => setCopiedType(null), 2500);
    } catch {
      showToast('Não foi possível copiar automaticamente.', 'error');
    }
  };

  const handleDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Arquivo ${filename} baixado com sucesso!`);
  };

  const tabs = [
    { id: 'colors', label: 'Paleta de Cores', icon: 'palette' },
    { id: 'fonts', label: 'Fontes e Títulos', icon: 'text-aa' },
    { id: 'buttons', label: 'Estilo de Botões', icon: 'rectangle' },
    { id: 'icons', label: 'Estilo de Ícones', icon: 'star' },
    { id: 'boxes', label: 'Estilo de Boxes', icon: 'bounding-box' },
    { id: 'bg', label: 'Estilo de Fundo', icon: 'image-square' },
    { id: 'anim', label: 'Estilo de Animações', icon: 'film-strip' },
    { id: 'panels', label: 'Layout Painéis', icon: 'layout' },
    { id: 'preset', label: 'Design System & Relatório', icon: 'swatches' }
  ];

  const updateColor = (key: keyof ThemeConfig['colors'], value: string) => {
    setTheme({ ...theme, colors: { ...theme.colors, [key]: value } });
  };

  const updateFont = (type: 'h1' | 'h2' | 'h3' | 'body', key: 'family' | 'weight' | 'style', value: string) => {
    setTheme({ ...theme, fonts: { ...theme.fonts, [type]: { ...theme.fonts[type], [key]: value } } });
  };

  const fontOptions = [
    { name: 'Oswald', value: 'Oswald, sans-serif' },
    { name: 'Barlow Condensed', value: 'Barlow Condensed, sans-serif' },
    { name: 'Inter', value: 'Inter, sans-serif' },
    { name: 'Space Grotesk', value: 'Space Grotesk, sans-serif' },
    { name: 'Playfair Display', value: 'Playfair Display, serif' },
    { name: 'Alfa Slab One', value: 'Alfa Slab One, serif' },
    { name: 'Archivo Narrow', value: 'Archivo Narrow, sans-serif' }
  ];

  const renderDesignSystemReportPanel = () => (
    <div className="space-y-6 mt-8 pt-8 border-t border-white/10">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="inline-block text-[10px] font-oswald uppercase tracking-[0.2em] text-[#ff4d00] bg-[#ff4d00]/10 border border-[#ff4d00]/30 px-2.5 py-1 mb-2">
            Exportável para Outros Projetos
          </span>
          <h4 className="font-oswald text-2xl text-white uppercase tracking-widest">
            Relatório Completo do Design System Atual
          </h4>
          <p className="text-gray-400 text-sm font-barlow mt-1">
            Todos os tokens reais do sistema RG Bar Club (cores, tipografia, botões, boxes, ícones, superfícies e CSS) prontos para copiar ou importar em novos projetos.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleCopy(designSystemJsonString, 'json')}
            className="bg-white/10 hover:bg-white/20 border border-white/15 text-white font-oswald uppercase tracking-wider text-xs px-4 py-2.5 flex items-center gap-2 transition-colors"
          >
            <i className={`ph ${copiedType === 'json' ? 'ph-check text-green-400' : 'ph-copy'}`}></i>
            {copiedType === 'json' ? 'JSON Copiado!' : 'Copiar JSON'}
          </button>
          <button
            onClick={() => handleDownload(designSystemJsonString, 'rg-design-system.json', 'application/json')}
            className="bg-[#ff4d00] hover:bg-white text-black font-oswald font-bold uppercase tracking-wider text-xs px-4 py-2.5 flex items-center gap-2 transition-colors"
          >
            <i className="ph ph-file-code"></i>
            Baixar Modelo JSON
          </button>
          <button
            onClick={() => handleDownload(designSystemMd, 'DESIGN_SYSTEM_REPORT.md', 'text/markdown')}
            className="bg-white/5 hover:bg-white/15 border border-[#ff4d00]/40 text-[#ff8547] font-oswald uppercase tracking-wider text-xs px-4 py-2.5 flex items-center gap-2 transition-colors"
          >
            <i className="ph ph-file-text"></i>
            Baixar Relatório (.MD)
          </button>
          <button
            onClick={() => handleDownload(designSystemCss, 'rg-design-system.css', 'text/css')}
            className="bg-white/5 hover:bg-white/15 border border-white/15 text-gray-200 font-oswald uppercase tracking-wider text-xs px-4 py-2.5 flex items-center gap-2 transition-colors"
          >
            <i className="ph ph-brackets-curly"></i>
            Baixar CSS
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-black/60 border border-white/10 p-5">
          <h5 className="font-oswald uppercase tracking-widest text-sm text-[#ff4d00] mb-4 flex items-center gap-2">
            <i className="ph ph-palette"></i> 1. Paleta de Cores & Superfícies
          </h5>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: 'Primária', hex: theme.colors.primary, token: '--theme-color-primary' },
              { label: 'Secundária', hex: theme.colors.secondary, token: '--theme-color-secondary' },
              { label: 'Sucesso / Compra', hex: '#39b54a', token: '--theme-color-success' },
              { label: 'Fundo Principal', hex: theme.colors.backgroundPrimary, token: '--theme-bg-primary' },
              { label: 'Fundo Secundário', hex: theme.colors.backgroundSecondary, token: '--theme-bg-secondary' },
              { label: 'Card / Box', hex: theme.boxes?.fillColor || '#0c0c0c', token: '--theme-box-bg' },
              { label: 'Texto Principal', hex: theme.colors.textPrimary, token: '--theme-text-primary' },
              { label: 'Texto Secundário', hex: theme.colors.textSecondary, token: '--theme-text-secondary' },
              { label: 'Linhas / Bordas', hex: theme.colors.lines, token: '--theme-color-lines' }
            ].map((c) => (
              <div key={c.token} className="border border-white/10 bg-[#0c0c0c] p-2.5">
                <div className="w-full h-9 border border-white/15 mb-2" style={{ backgroundColor: c.hex }} />
                <div className="font-oswald text-xs text-white uppercase tracking-wider">{c.label}</div>
                <div className="font-mono text-[11px] text-[#ff8547]">{c.hex}</div>
                <div className="font-mono text-[10px] text-gray-500 truncate">{c.token}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="bg-black/60 border border-white/10 p-5">
            <h5 className="font-oswald uppercase tracking-widest text-sm text-[#ff4d00] mb-4 flex items-center gap-2">
              <i className="ph ph-text-aa"></i> 2. Hierarquia Tipográfica
            </h5>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <span className="text-white text-xl uppercase" style={{ fontFamily: theme.fonts.h1.family, fontWeight: Number(theme.fonts.h1.weight) }}>
                  H1 — Título Principal
                </span>
                <span className="font-mono text-[11px] text-gray-400">
                  {theme.fonts.h1.family.split(',')[0]} • {theme.fonts.h1.weight}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <span className="text-white text-lg uppercase" style={{ fontFamily: theme.fonts.h2.family, fontWeight: Number(theme.fonts.h2.weight) }}>
                  H2 — Subtítulo de Seção
                </span>
                <span className="font-mono text-[11px] text-gray-400">
                  {theme.fonts.h2.family.split(',')[0]} • {theme.fonts.h2.weight}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <span className="text-gray-200 text-base uppercase" style={{ fontFamily: theme.fonts.h3.family, fontWeight: Number(theme.fonts.h3.weight) }}>
                  H3 — Título de Card
                </span>
                <span className="font-mono text-[11px] text-gray-400">
                  {theme.fonts.h3.family.split(',')[0]} • {theme.fonts.h3.weight}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300 text-sm" style={{ fontFamily: theme.fonts.body.family, fontWeight: Number(theme.fonts.body.weight) }}>
                  Body — Texto corrido e descrições de conteúdo
                </span>
                <span className="font-mono text-[11px] text-gray-400">
                  {theme.fonts.body.family.split(',')[0]} • {theme.fonts.body.weight}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-black/60 border border-white/10 p-5">
            <h5 className="font-oswald uppercase tracking-widest text-sm text-[#ff4d00] mb-4 flex items-center gap-2">
              <i className="ph ph-rectangle"></i> 3. Botões, Boxes, Ícones & Motion
            </h5>
            <div className="flex flex-wrap gap-3 mb-4">
              <span
                className="px-5 py-2.5 font-oswald uppercase tracking-widest text-xs font-bold inline-block"
                style={{
                  backgroundColor: theme.buttons.primary.bg || theme.colors.primary,
                  color: theme.buttons.primary.text || '#000',
                  borderRadius: theme.buttons.primary.radius || '0px',
                  border: theme.buttons.primary.border || 'none'
                }}
              >
                Botão Primário
              </span>
              <span
                className="px-5 py-2.5 font-oswald uppercase tracking-widest text-xs font-bold inline-block"
                style={{
                  backgroundColor: theme.buttons.secondary.bg || 'transparent',
                  color: theme.buttons.secondary.text || theme.colors.primary,
                  borderRadius: theme.buttons.secondary.radius || '0px',
                  border: theme.buttons.secondary.border || `1px solid ${theme.colors.primary}`
                }}
              >
                Botão Secundário
              </span>
              <span
                className="px-5 py-2.5 font-oswald uppercase tracking-widest text-xs font-bold inline-block bg-[#39b54a] text-black"
                style={{ borderRadius: theme.buttons.primary.radius || '0px' }}
              >
                Botão Comprar
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-barlow text-gray-300">
              <div className="bg-white/5 p-2 border border-white/10">
                <span className="text-gray-500 block">Boxes Radius</span>
                <strong className="text-white">{theme.boxes?.radius || '0px'}</strong> ({theme.boxes?.fillType || 'solid'})
              </div>
              <div className="bg-white/5 p-2 border border-white/10">
                <span className="text-gray-500 block">Biblioteca de Ícones</span>
                <strong className="text-white">Phosphor ({theme.icons?.style || 'outline'})</strong>
              </div>
              <div className="bg-white/5 p-2 border border-white/10">
                <span className="text-gray-500 block">Modo Painéis</span>
                <strong className="text-white uppercase">{theme.panels?.theme || 'dark'}</strong>
              </div>
              <div className="bg-white/5 p-2 border border-white/10">
                <span className="text-gray-500 block">Transição Global</span>
                <strong className="text-white uppercase">{theme.animations?.transition || 'none'}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-black border border-white/10 p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="font-oswald uppercase tracking-widest text-xs text-gray-400">
            Modelo JSON Estruturado (Pronto para Importação em Outro Projeto)
          </span>
          <button
            onClick={() => handleCopy(designSystemCss, 'css')}
            className="text-xs font-oswald uppercase tracking-wider text-[#ff4d00] hover:text-white transition-colors"
          >
            {copiedType === 'css' ? 'CSS Copiado!' : 'Copiar Variáveis CSS'}
          </button>
        </div>
        <pre className="text-[11px] font-mono text-gray-300 max-h-72 overflow-auto p-3 bg-[#080808] border border-white/5">
          {designSystemJsonString}
        </pre>
      </div>
    </div>
  );

  return (
    <div className="bg-[#0A0A0A] border border-white/10 rounded-xl overflow-hidden flex flex-col min-h-[600px]">
      <div className="w-full flex-col">
        <div className="bg-black/50 p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="text-gray-400 hover:text-white transition-colors flex items-center gap-2">
              <i className="ph ph-arrow-left text-xl"></i>
              <span className="font-barlow text-sm uppercase tracking-wider">Voltar</span>
            </button>
            <h3 className="font-oswald text-xl text-white tracking-widest uppercase">
              {tabs.find((t) => t.id === activeTab)?.label || 'Configuração'}
            </h3>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {activeTab !== 'preset' && (
              <button
                onClick={() => setActiveTab('preset')}
                className="bg-white/5 border border-white/15 hover:border-[#ff4d00] text-gray-200 hover:text-white font-oswald uppercase tracking-wider text-xs px-4 py-2 flex items-center gap-2 transition-colors"
              >
                <i className="ph ph-file-text text-[#ff4d00]"></i>
                Relatório Design System
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-[#ff4d00] text-black font-oswald uppercase tracking-widest font-bold px-6 py-2 hover:bg-white transition-colors flex items-center justify-center gap-2"
            >
              {saving ? <i className="ph ph-spinner animate-spin"></i> : <i className="ph ph-check"></i>}
              {saving ? 'SALVANDO...' : 'SALVAR LAYOUT'}
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`mx-6 mt-4 px-4 py-2.5 border text-sm font-barlow flex items-center justify-between ${
            feedback.type === 'error'
              ? 'bg-red-950/50 border-red-500/50 text-red-300'
              : 'bg-green-950/50 border-green-500/50 text-green-300'
          }`}
        >
          <span>{feedback.message}</span>
          <button onClick={() => setFeedback(null)} className="text-white/60 hover:text-white">
            <i className="ph ph-x"></i>
          </button>
        </div>
      )}

      <div className="flex-1 p-6 overflow-y-auto bg-[#0A0A0A]">
        {activeTab === 'colors' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Defina as cores principais do sistema.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Cor Principal</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={theme.colors.primary} onChange={(e) => updateColor('primary', e.target.value)} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                  <input type="text" value={theme.colors.primary} onChange={(e) => updateColor('primary', e.target.value)} className="flex-1 bg-black/50 border border-white/10 p-2 text-white font-mono text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Cor Secundária</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={theme.colors.secondary} onChange={(e) => updateColor('secondary', e.target.value)} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                  <input type="text" value={theme.colors.secondary} onChange={(e) => updateColor('secondary', e.target.value)} className="flex-1 bg-black/50 border border-white/10 p-2 text-white font-mono text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Fundo Principal (Escura)</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={theme.colors.backgroundPrimary} onChange={(e) => updateColor('backgroundPrimary', e.target.value)} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                  <input type="text" value={theme.colors.backgroundPrimary} onChange={(e) => updateColor('backgroundPrimary', e.target.value)} className="flex-1 bg-black/50 border border-white/10 p-2 text-white font-mono text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Fundo Secundário (Apoio)</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={theme.colors.backgroundSecondary} onChange={(e) => updateColor('backgroundSecondary', e.target.value)} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                  <input type="text" value={theme.colors.backgroundSecondary} onChange={(e) => updateColor('backgroundSecondary', e.target.value)} className="flex-1 bg-black/50 border border-white/10 p-2 text-white font-mono text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Texto Principal (Clara)</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={theme.colors.textPrimary} onChange={(e) => updateColor('textPrimary', e.target.value)} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                  <input type="text" value={theme.colors.textPrimary} onChange={(e) => updateColor('textPrimary', e.target.value)} className="flex-1 bg-black/50 border border-white/10 p-2 text-white font-mono text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Linhas / Bordas</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={theme.colors.lines} onChange={(e) => updateColor('lines', e.target.value)} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                  <input type="text" value={theme.colors.lines} onChange={(e) => updateColor('lines', e.target.value)} className="flex-1 bg-black/50 border border-white/10 p-2 text-white font-mono text-sm" />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'fonts' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Selecione e edite os estilos de fontes e títulos.</p>
            {['h1', 'h2', 'h3', 'body'].map((type) => (
              <div key={type} className="border border-white/10 p-4 rounded-lg bg-black/30">
                <h4 className="text-white font-oswald tracking-widest uppercase mb-4">
                  {type === 'body' ? 'Fonte de Texto Geral' : `Título ${type.toUpperCase()}`}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Família da Fonte</label>
                    <select
                      value={(theme.fonts[type as keyof ThemeConfig['fonts']] as any)?.family}
                      onChange={(e) => updateFont(type as any, 'family', e.target.value)}
                      className="w-full bg-black/50 border border-white/10 p-2 text-white"
                    >
                      {fontOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Peso (Negrito)</label>
                    <select
                      value={(theme.fonts[type as keyof ThemeConfig['fonts']] as any)?.weight}
                      onChange={(e) => updateFont(type as any, 'weight', e.target.value)}
                      className="w-full bg-black/50 border border-white/10 p-2 text-white"
                    >
                      <option value="300">Light</option>
                      <option value="400">Regular</option>
                      <option value="500">Medium</option>
                      <option value="600">Semibold</option>
                      <option value="700">Bold</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Estilo (Itálico)</label>
                    <select
                      value={(theme.fonts[type as keyof ThemeConfig['fonts']] as any)?.style}
                      onChange={(e) => updateFont(type as any, 'style', e.target.value)}
                      className="w-full bg-black/50 border border-white/10 p-2 text-white"
                    >
                      <option value="normal">Normal</option>
                      <option value="italic">Itálico</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'buttons' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Estilize o formato e cores dos botões.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-white/10 p-4 rounded-lg bg-black/30">
                <h4 className="text-white font-oswald tracking-widest uppercase mb-4">Botão Principal</h4>
                <label className="block text-xs text-gray-500 mb-2">Formato (Bordas)</label>
                <select
                  value={theme.buttons.primary.shape}
                  onChange={(e) => {
                    const shape = e.target.value;
                    let radius = '0px';
                    if (shape === 'rounded') radius = '8px';
                    if (shape === 'pill') radius = '9999px';
                    setTheme({ ...theme, buttons: { ...theme.buttons, primary: { ...theme.buttons.primary, shape, radius } } });
                  }}
                  className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                >
                  <option value="straight">Reto (0px)</option>
                  <option value="rounded">Arredondado (8px)</option>
                  <option value="pill">Curvado / Pílula</option>
                </select>
                <label className="block text-xs text-gray-500 mb-2">Preenchimento</label>
                <select
                  value={theme.buttons.primary.fill}
                  onChange={(e) => setTheme({ ...theme, buttons: { ...theme.buttons, primary: { ...theme.buttons.primary, fill: e.target.value } } })}
                  className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                >
                  <option value="solid">Cor Sólida</option>
                  <option value="translucent">Translúcido</option>
                  <option value="gradient">Degradê</option>
                </select>
                <label className="block text-xs text-gray-500 mb-2">Contorno / Borda (Espessura)</label>
                <select
                  value={theme.buttons.primary.outlineThickness}
                  onChange={(e) => {
                    const thick = e.target.value;
                    const border = thick === '0px' ? 'none' : `${thick} solid ${theme.buttons.primary.outlineColor}`;
                    setTheme({ ...theme, buttons: { ...theme.buttons, primary: { ...theme.buttons.primary, outlineThickness: thick, border } } });
                  }}
                  className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                >
                  <option value="0px">Sem Contorno</option>
                  <option value="1px">Fino (1px)</option>
                  <option value="2px">Médio (2px)</option>
                  <option value="4px">Grosso (4px)</option>
                </select>
                <label className="block text-xs text-gray-500 mb-2">Cor do Contorno</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={theme.buttons.primary.outlineColor}
                    onChange={(e) => {
                      const col = e.target.value;
                      const border = theme.buttons.primary.outlineThickness === '0px' ? 'none' : `${theme.buttons.primary.outlineThickness} solid ${col}`;
                      setTheme({ ...theme, buttons: { ...theme.buttons, primary: { ...theme.buttons.primary, outlineColor: col, border } } });
                    }}
                    className="w-12 h-12 bg-transparent border-0 cursor-pointer"
                  />
                </div>
              </div>

              <div className="border border-white/10 p-4 rounded-lg bg-black/30">
                <h4 className="text-white font-oswald tracking-widest uppercase mb-4">Botão Secundário</h4>
                <label className="block text-xs text-gray-500 mb-2">Formato (Bordas)</label>
                <select
                  value={theme.buttons.secondary.shape}
                  onChange={(e) => {
                    const shape = e.target.value;
                    let radius = '0px';
                    if (shape === 'rounded') radius = '8px';
                    if (shape === 'pill') radius = '9999px';
                    setTheme({ ...theme, buttons: { ...theme.buttons, secondary: { ...theme.buttons.secondary, shape, radius } } });
                  }}
                  className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                >
                  <option value="straight">Reto (0px)</option>
                  <option value="rounded">Arredondado (8px)</option>
                  <option value="pill">Curvado / Pílula</option>
                </select>
                <label className="block text-xs text-gray-500 mb-2">Preenchimento</label>
                <select
                  value={theme.buttons.secondary.fill}
                  onChange={(e) => setTheme({ ...theme, buttons: { ...theme.buttons, secondary: { ...theme.buttons.secondary, fill: e.target.value } } })}
                  className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                >
                  <option value="solid">Cor Sólida</option>
                  <option value="translucent">Translúcido</option>
                  <option value="gradient">Degradê</option>
                </select>
                <label className="block text-xs text-gray-500 mb-2">Contorno / Borda (Espessura)</label>
                <select
                  value={theme.buttons.secondary.outlineThickness}
                  onChange={(e) => {
                    const thick = e.target.value;
                    const border = thick === '0px' ? 'none' : `${thick} solid ${theme.buttons.secondary.outlineColor}`;
                    setTheme({ ...theme, buttons: { ...theme.buttons, secondary: { ...theme.buttons.secondary, outlineThickness: thick, border } } });
                  }}
                  className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                >
                  <option value="0px">Sem Contorno</option>
                  <option value="1px">Fino (1px)</option>
                  <option value="2px">Médio (2px)</option>
                  <option value="4px">Grosso (4px)</option>
                </select>
                <label className="block text-xs text-gray-500 mb-2">Cor do Contorno</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={theme.buttons.secondary.outlineColor}
                    onChange={(e) => {
                      const col = e.target.value;
                      const border = theme.buttons.secondary.outlineThickness === '0px' ? 'none' : `${theme.buttons.secondary.outlineThickness} solid ${col}`;
                      setTheme({ ...theme, buttons: { ...theme.buttons, secondary: { ...theme.buttons.secondary, outlineColor: col, border } } });
                    }}
                    className="w-12 h-12 bg-transparent border-0 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'icons' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Defina o estilo padrão de ícones em todo o sistema.</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {['outline', 'solid', '3d', 'emoji'].map((style) => (
                <div
                  key={style}
                  onClick={() => setTheme({ ...theme, icons: { style: style as any } })}
                  className={`border rounded-lg p-6 flex flex-col items-center gap-4 cursor-pointer transition-colors ${theme.icons?.style === style ? 'border-[#ff4d00] bg-[#ff4d00]/10' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
                >
                  <div className="text-4xl text-white">
                    {style === 'outline' && <i className="ph ph-star"></i>}
                    {style === 'solid' && <i className="ph-fill ph-star"></i>}
                    {style === '3d' && <span className="drop-shadow-lg">⭐</span>}
                    {style === 'emoji' && <span>⭐</span>}
                  </div>
                  <span className="font-oswald uppercase tracking-widest text-sm text-white">
                    {style === 'outline' ? 'Outline' : style === 'solid' ? 'Sólido' : style === '3d' ? '3D' : 'Emoji'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'boxes' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Configure o estilo visual dos cartões (boxes).</p>
            <div className="border border-white/10 p-6 rounded-lg bg-black/30 max-w-xl">
              <label className="block text-xs text-gray-500 mb-2">Formato (Bordas Arredondadas)</label>
              <select
                value={theme.boxes?.radius}
                onChange={(e) => setTheme({ ...theme, boxes: { ...theme.boxes!, radius: e.target.value } })}
                className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
              >
                <option value="0px">Retos (0px)</option>
                <option value="8px">Levemente Arredondados (8px)</option>
                <option value="16px">Arredondados (16px)</option>
                <option value="24px">Super Curvos (24px)</option>
              </select>
              <label className="block text-xs text-gray-500 mb-2">Preenchimento</label>
              <select
                value={theme.boxes?.fillType}
                onChange={(e) => setTheme({ ...theme, boxes: { ...theme.boxes!, fillType: e.target.value as any } })}
                className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
              >
                <option value="solid">Cor Sólida</option>
                <option value="translucent">Translúcido (com blur)</option>
                <option value="gradient">Gradiente sutil</option>
              </select>
              <label className="block text-xs text-gray-500 mb-2">Cor do Preenchimento</label>
              <div className="flex items-center gap-3 mb-4">
                <input type="color" value={theme.boxes?.fillColor} onChange={(e) => setTheme({ ...theme, boxes: { ...theme.boxes!, fillColor: e.target.value } })} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
              </div>
              <label className="block text-xs text-gray-500 mb-2">Espessura da Borda</label>
              <select
                value={theme.boxes?.borderThickness}
                onChange={(e) => setTheme({ ...theme, boxes: { ...theme.boxes!, borderThickness: e.target.value } })}
                className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
              >
                <option value="0px">Sem Borda</option>
                <option value="1px">Fina (1px)</option>
                <option value="2px">Média (2px)</option>
              </select>
              <label className="block text-xs text-gray-500 mb-2">Cor da Borda</label>
              <div className="flex items-center gap-3">
                <input type="color" value={theme.boxes?.borderColor} onChange={(e) => setTheme({ ...theme, boxes: { ...theme.boxes!, borderColor: e.target.value } })} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'bg' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Escolha o fundo global das páginas.</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div
                onClick={() => setTheme({ ...theme, background: { type: 'dark', value: '#000000' } })}
                className={`border rounded-lg p-6 flex flex-col items-center gap-4 cursor-pointer transition-colors ${theme.background.type === 'dark' ? 'border-[#ff4d00] bg-[#ff4d00]/10' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
              >
                <div className="w-full h-12 bg-black rounded border border-white/20"></div>
                <span className="font-oswald uppercase text-white">Escuro</span>
              </div>
              <div
                onClick={() => setTheme({ ...theme, background: { type: 'light', value: '#ffffff' } })}
                className={`border rounded-lg p-6 flex flex-col items-center gap-4 cursor-pointer transition-colors ${theme.background.type === 'light' ? 'border-[#ff4d00] bg-[#ff4d00]/10' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
              >
                <div className="w-full h-12 bg-white rounded border border-gray-300"></div>
                <span className="font-oswald uppercase text-white">Claro</span>
              </div>
              <div
                onClick={() => setTheme({ ...theme, background: { ...theme.background, type: 'image' } })}
                className={`border rounded-lg p-6 flex flex-col items-center gap-4 cursor-pointer transition-colors ${theme.background.type === 'image' ? 'border-[#ff4d00] bg-[#ff4d00]/10' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
              >
                <div className="w-full h-12 bg-gray-800 rounded flex items-center justify-center">
                  <i className="ph ph-image text-xl text-white"></i>
                </div>
                <span className="font-oswald uppercase text-white">Imagem</span>
              </div>
              <div
                onClick={() => setTheme({ ...theme, background: { ...theme.background, type: 'video' } })}
                className={`border rounded-lg p-6 flex flex-col items-center gap-4 cursor-pointer transition-colors ${theme.background.type === 'video' ? 'border-[#ff4d00] bg-[#ff4d00]/10' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
              >
                <div className="w-full h-12 bg-gray-800 rounded flex items-center justify-center">
                  <i className="ph ph-video text-xl text-white"></i>
                </div>
                <span className="font-oswald uppercase text-white">Vídeo</span>
              </div>
            </div>

            {(theme.background.type === 'image' || theme.background.type === 'video') && (
              <div className="mt-6 border border-white/10 p-4 bg-black/30 rounded-lg">
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">
                  URL {theme.background.type === 'image' ? 'da Imagem' : 'do Vídeo'}
                </label>
                <input
                  type="text"
                  value={theme.background.value}
                  onChange={(e) => setTheme({ ...theme, background: { ...theme.background, value: e.target.value } })}
                  className="w-full bg-black/50 border border-white/10 p-3 text-white"
                  placeholder="https://..."
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'anim' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Configurar transições e animações entre as páginas.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {['none', 'horizontal', 'vertical', 'crossfade', 'out-in'].map((anim) => (
                <div
                  key={anim}
                  onClick={() => setTheme({ ...theme, animations: { transition: anim as any } })}
                  className={`border rounded-lg p-4 cursor-pointer transition-colors ${theme.animations.transition === anim ? 'border-[#ff4d00] bg-[#ff4d00]/10' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h5 className="text-white font-oswald tracking-widest uppercase">
                      {anim === 'none'
                        ? 'Sem Animação'
                        : anim === 'horizontal'
                        ? 'Deslizamento Horizontal'
                        : anim === 'vertical'
                        ? 'Deslizamento Vertical'
                        : anim === 'crossfade'
                        ? 'Fade (Esmaecimento)'
                        : 'Out-In (Fade sequencial)'}
                    </h5>
                    {theme.animations.transition === anim && <i className="ph-fill ph-check-circle text-[#ff4d00]"></i>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'panels' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Configure o estilo base (claro ou escuro) dos painéis de controle e cliente.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-xl">
              <div
                onClick={() => setTheme({ ...theme, panels: { theme: 'dark' } })}
                className={`border rounded-lg p-6 flex items-center justify-between cursor-pointer transition-colors ${theme.panels?.theme === 'dark' ? 'border-[#ff4d00] bg-[#ff4d00]/10' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-black border border-white/20 rounded"></div>
                  <span className="font-oswald uppercase text-white tracking-widest">Escuro (Dark Mode)</span>
                </div>
                {theme.panels?.theme === 'dark' && <i className="ph-fill ph-check-circle text-[#ff4d00] text-xl"></i>}
              </div>
              <div
                onClick={() => setTheme({ ...theme, panels: { theme: 'light' } })}
                className={`border rounded-lg p-6 flex items-center justify-between cursor-pointer transition-colors ${theme.panels?.theme === 'light' ? 'border-[#ff4d00] bg-[#ff4d00]/10' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white border border-gray-300 rounded"></div>
                  <span className="font-oswald uppercase text-white tracking-widest">Claro (Light Mode)</span>
                </div>
                {theme.panels?.theme === 'light' && <i className="ph-fill ph-check-circle text-[#ff4d00] text-xl"></i>}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'preset' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 border-b border-white/10 pb-6 gap-4">
              <div>
                <h4 className="font-oswald text-2xl text-white uppercase tracking-widest mb-1">
                  Design System Oficial do Sistema
                </h4>
                <p className="text-gray-400 text-sm font-barlow">
                  Mantido apenas o Design System oficial do RG Bar Club. Outros presets externos foram removidos.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  placeholder="Salvar versão atual como..."
                  className="bg-black/50 border border-white/10 p-2 text-white font-barlow text-sm"
                />
                <button
                  onClick={handleSavePreset}
                  className="bg-[#ff4d00] text-black font-oswald font-bold uppercase tracking-widest px-4 py-2 text-xs hover:bg-white transition-colors"
                >
                  Salvar Snapshot
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div
                className={`border p-5 cursor-pointer transition-all ${
                  theme.preset === 'orange-black-straight-line'
                    ? 'border-[#ff4d00] bg-[#ff4d00]/10'
                    : 'border-white/10 hover:border-white/30 bg-black/30'
                }`}
                onClick={() => setTheme({ ...DEFAULT_THEME })}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-oswald uppercase tracking-widest text-[#ff4d00]">Design System Ativo</span>
                  {theme.preset === 'orange-black-straight-line' && (
                    <i className="ph-fill ph-check-circle text-[#ff4d00] text-lg"></i>
                  )}
                </div>
                <h5 className="text-white font-oswald text-lg tracking-widest uppercase mb-1">RG Black Orange</h5>
                <p className="text-gray-400 text-xs font-barlow mb-4">
                  Identidade visual oficial RG Bar Club — Dark Mode, linhas retas (0px), Oswald + Barlow Condensed e laranja vibrante #ff4d00.
                </p>
                <div className="flex gap-2">
                  <div className="w-8 h-8 bg-black border border-white/20" title="#000000"></div>
                  <div className="w-8 h-8 bg-[#0a0a0a] border border-white/20" title="#0a0a0a"></div>
                  <div className="w-8 h-8 bg-[#ff4d00]" title="#ff4d00"></div>
                  <div className="w-8 h-8 bg-[#ff002c]" title="#ff002c"></div>
                  <div className="w-8 h-8 bg-[#39b54a]" title="#39b54a"></div>
                </div>
              </div>

              {presets.map((p) => (
                <div
                  key={p.id}
                  className={`border p-5 cursor-pointer transition-all relative ${
                    theme.preset === p.id
                      ? 'border-[#ff4d00] bg-[#ff4d00]/10'
                      : 'border-white/10 hover:border-white/30 bg-black/30'
                  }`}
                  onClick={() => setTheme({ ...DEFAULT_THEME, ...p.theme, preset: p.id || 'custom' })}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h5 className="text-white font-oswald tracking-widest uppercase">{p.name}</h5>
                    <div className="flex items-center gap-2">
                      {theme.preset === p.id && <i className="ph-fill ph-check-circle text-[#ff4d00]"></i>}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeletePreset(p.id);
                        }}
                        className="text-gray-500 hover:text-red-500 transition-colors"
                        title="Excluir snapshot"
                      >
                        <i className="ph ph-trash"></i>
                      </button>
                    </div>
                  </div>
                  <p className="text-gray-400 text-xs font-barlow mb-4">Snapshot salvo do sistema</p>
                  <div className="flex gap-2">
                    <div className="w-8 h-8 border border-white/20" style={{ backgroundColor: p.theme?.colors?.backgroundPrimary || '#000' }}></div>
                    <div className="w-8 h-8 border border-white/20" style={{ backgroundColor: p.theme?.colors?.primary || '#ff4d00' }}></div>
                    <div className="w-8 h-8 border border-white/20" style={{ backgroundColor: p.theme?.colors?.secondary || '#ff002c' }}></div>
                  </div>
                </div>
              ))}
            </div>

            {renderDesignSystemReportPanel()}
          </div>
        )}
      </div>
    </div>
  );
}
