import React, { useState, useEffect, useMemo } from 'react';
import { AdminHeader } from './ui/AdminHeader';
import { adminSave, adminDelete, isDemoReadOnlyUser } from '../../utils/adminApi';

interface ProjectMediaItem {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'video' | 'media';
  folder: string;
  usedIn: string[];
  status: 'in_use' | 'manual_link' | 'unused' | 'other_project';
  source?: string;
  createdAt?: any;
  isDriveDoc?: boolean;
}

interface ScanStats {
  totalInUse: number;
  totalImages: number;
  totalVideos: number;
  totalDriveLinks: number;
  unusedOrForeignCount: number;
}

const SYSTEM_FOLDERS = [
  'Início',
  'Sobre',
  'Eventos',
  'Galeria',
  'Blog',
  'Loja',
  'Bar',
  'Barbearia',
  'Massagens',
  'Locações',
  'Interativos e DJs',
  'Banners',
  'Combos',
  'Sistema',
  'Raiz'
];

type ViewTab = 'in_use' | 'images' | 'videos' | 'drive' | 'cleanup';

function detectTypeFromUrl(url: string): 'image' | 'video' | 'media' {
  const lower = url.toLowerCase();
  if (
    /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(lower) ||
    lower.includes('video.wixstatic.com') ||
    lower.includes('youtube.com') ||
    lower.includes('youtu.be') ||
    lower.includes('vimeo.com')
  ) {
    return 'video';
  }
  if (
    /\.(webp|png|jpe?g|gif|svg|avif)(\?.*)?$/i.test(lower) ||
    lower.includes('wixstatic.com/media') ||
    lower.includes('firebasestorage') ||
    lower.includes('res.cloudinary.com')
  ) {
    return 'image';
  }
  return 'media';
}

function isEmbedVideoUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return lower.includes('youtube.com') || lower.includes('youtu.be') || lower.includes('vimeo.com');
}

function deriveNameFromUrl(url: string): string {
  try {
    const clean = url.split('?')[0].split('/').filter(Boolean).pop() || 'midia';
    return decodeURIComponent(clean).replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Link de Mídia';
  } catch {
    return 'Link de Mídia';
  }
}

function isValidMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length < 4) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/images/') ||
    trimmed.startsWith('/media/') ||
    trimmed.startsWith('/drive/') ||
    trimmed.startsWith('/products/')
  );
}

export function AdminMediaLibrary({ onBack }: { onBack: () => void }) {
  const [projectMedia, setProjectMedia] = useState<ProjectMediaItem[]>([]);
  const [driveLinks, setDriveLinks] = useState<ProjectMediaItem[]>([]);
  const [stats, setStats] = useState<ScanStats>({
    totalInUse: 0,
    totalImages: 0,
    totalVideos: 0,
    totalDriveLinks: 0,
    unusedOrForeignCount: 0
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cleaning, setCleaning] = useState(false);

  const [activeTab, setActiveTab] = useState<ViewTab>('in_use');
  const [selectedFolder, setSelectedFolder] = useState<string>('Todas');
  const [searchQuery, setSearchQuery] = useState('');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newUrlInput, setNewUrlInput] = useState('');
  const [newNameInput, setNewNameInput] = useState('');
  const [newFolderInput, setNewFolderInput] = useState('Início');
  const [newTypeInput, setNewTypeInput] = useState<'auto' | 'image' | 'video' | 'media'>('auto');

  const [editingItem, setEditingItem] = useState<ProjectMediaItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editFolder, setEditFolder] = useState('Raiz');
  const [editType, setEditType] = useState<'image' | 'video' | 'media'>('image');

  const [confirmCleanupOpen, setConfirmCleanupOpen] = useState(false);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<ProjectMediaItem | null>(null);

  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const fetchMediaScan = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/drive/scan-project-media');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Erro ao escanear mídias do projeto.');
      }

      const proj: ProjectMediaItem[] = (data.projectMedia || []).map((item: any) => ({
        ...item,
        isDriveDoc: false
      }));
      const drv: ProjectMediaItem[] = (data.driveLinks || []).map((item: any) => ({
        ...item,
        isDriveDoc: true
      }));

      setProjectMedia(proj);
      setDriveLinks(drv);
      setStats(
        data.stats || {
          totalInUse: proj.length,
          totalImages: proj.filter((i) => i.type === 'image').length,
          totalVideos: proj.filter((i) => i.type === 'video').length,
          totalDriveLinks: drv.length,
          unusedOrForeignCount: drv.filter((i) => i.status === 'unused' || i.status === 'other_project').length
        }
      );
    } catch (err: any) {
      console.error('Erro ao carregar Drive:', err);
      showToast(err?.message || 'Erro ao carregar links do projeto.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMediaScan();
  }, []);

  const activeCombinedLinks = useMemo(() => {
    const map = new Map<string, ProjectMediaItem>();
    projectMedia.forEach((item) => {
      const key = item.url.trim().toLowerCase();
      map.set(key, item);
    });
    driveLinks.forEach((d) => {
      if (d.status === 'unused' || d.status === 'other_project') return;
      const key = d.url.trim().toLowerCase();
      if (map.has(key)) {
        const existing = map.get(key)!;
        map.set(key, {
          ...existing,
          id: d.id,
          name: d.name || existing.name,
          folder: d.folder || existing.folder,
          isDriveDoc: true,
          source: d.source
        });
      } else {
        map.set(key, d);
      }
    });
    return Array.from(map.values());
  }, [projectMedia, driveLinks]);

  const unusedOrForeignLinks = useMemo(
    () => driveLinks.filter((d) => d.status === 'unused' || d.status === 'other_project'),
    [driveLinks]
  );

  const activeDriveLinks = useMemo(
    () => driveLinks.filter((d) => d.status === 'in_use' || d.status === 'manual_link'),
    [driveLinks]
  );

  const baseListForTab = useMemo(() => {
    if (activeTab === 'in_use') return activeCombinedLinks;
    if (activeTab === 'images') return activeCombinedLinks.filter((i) => i.type === 'image');
    if (activeTab === 'videos') return activeCombinedLinks.filter((i) => i.type === 'video');
    if (activeTab === 'drive') return activeDriveLinks;
    return unusedOrForeignLinks;
  }, [activeTab, activeCombinedLinks, activeDriveLinks, unusedOrForeignLinks]);

  const availableFolders = useMemo(() => {
    const set = new Set<string>();
    baseListForTab.forEach((item) => {
      if (item.folder) set.add(item.folder);
    });
    return ['Todas', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [baseListForTab]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return baseListForTab.filter((item) => {
      if (selectedFolder !== 'Todas' && item.folder !== selectedFolder) return false;
      if (!q) return true;
      const inName = (item.name || '').toLowerCase().includes(q);
      const inUrl = (item.url || '').toLowerCase().includes(q);
      const inFolder = (item.folder || '').toLowerCase().includes(q);
      const inUsed = (item.usedIn || []).some((u) => u.toLowerCase().includes(q));
      return inName || inUrl || inFolder || inUsed;
    });
  }, [baseListForTab, selectedFolder, searchQuery]);

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link copiado para a área de transferência!', 'success');
    } catch {
      showToast('Não foi possível copiar automaticamente. Selecione o link manualmente.', 'info');
    }
  };

  const handleAddLinks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemoReadOnlyUser()) {
      window.dispatchEvent(new CustomEvent('adminDemoBlockedAction'));
      return;
    }

    const lines = newUrlInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      showToast('Informe ao menos um link de imagem, vídeo ou mídia.', 'error');
      return;
    }

    const validUrls = lines.filter(isValidMediaUrl);
    if (validUrls.length === 0) {
      showToast('Formato de link inválido. Use URLs começando com https://, http:// ou /images/.', 'error');
      return;
    }

    setSaving(true);
    let savedCount = 0;
    try {
      for (let i = 0; i < validUrls.length; i++) {
        const url = validUrls[i];
        const resolvedType = newTypeInput === 'auto' ? detectTypeFromUrl(url) : newTypeInput;
        const resolvedName =
          validUrls.length === 1 && newNameInput.trim()
            ? newNameInput.trim()
            : deriveNameFromUrl(url);

        const res = await adminSave('drive_files', null, {
          name: resolvedName,
          url,
          type: resolvedType,
          folder: newFolderInput || 'Raiz',
          source: 'manual_link',
          createdAt: new Date().toISOString()
        });
        if (res.success) savedCount++;
      }

      if (savedCount > 0) {
        showToast(`${savedCount} link(s) adicionado(s) ao Drive com sucesso!`, 'success');
        setShowAddModal(false);
        setNewUrlInput('');
        setNewNameInput('');
        setNewTypeInput('auto');
        await fetchMediaScan();
      } else {
        showToast('Não foi possível salvar os links.', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Erro ao salvar link.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (item: ProjectMediaItem) => {
    setEditingItem(item);
    setEditName(item.name || '');
    setEditUrl(item.url || '');
    setEditFolder(item.folder || 'Raiz');
    setEditType(item.type || 'image');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    if (isDemoReadOnlyUser()) {
      window.dispatchEvent(new CustomEvent('adminDemoBlockedAction'));
      return;
    }
    if (!isValidMediaUrl(editUrl)) {
      showToast('Informe um link válido (https://, http:// ou /images/...).', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await adminSave('drive_files', editingItem.isDriveDoc ? editingItem.id : null, {
        name: editName.trim() || deriveNameFromUrl(editUrl),
        url: editUrl.trim(),
        folder: editFolder,
        type: editType,
        source: 'manual_link',
        updatedAt: new Date().toISOString()
      });
      if (!res.success) {
        showToast(res.error || 'Erro ao atualizar link.', 'error');
      } else {
        showToast('Link atualizado no Drive!', 'success');
        setEditingItem(null);
        await fetchMediaScan();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDriveLink = async (item: ProjectMediaItem) => {
    if (isDemoReadOnlyUser()) {
      window.dispatchEvent(new CustomEvent('adminDemoBlockedAction'));
      return;
    }
    setSaving(true);
    try {
      const res = await adminDelete('drive_files', item.id);
      if (!res.success) {
        showToast(res.error || 'Erro ao remover link.', 'error');
      } else {
        showToast('Link removido do Drive.', 'success');
        setConfirmDeleteItem(null);
        await fetchMediaScan();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCleanUnusedAndForeign = async () => {
    if (isDemoReadOnlyUser()) {
      window.dispatchEvent(new CustomEvent('adminDemoBlockedAction'));
      setConfirmCleanupOpen(false);
      return;
    }
    const ids = unusedOrForeignLinks.map((i) => i.id);
    if (ids.length === 0) {
      setConfirmCleanupOpen(false);
      return;
    }

    setCleaning(true);
    try {
      const adminUsername = sessionStorage.getItem('adminUsername') || '';
      const res = await fetch('/api/admin/drive/clean-unused', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-username': adminUsername
        },
        body: JSON.stringify({ ids, adminUsername })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Falha ao limpar links não usados.');
      }
      showToast(`${data.removedCount || ids.length} link(s) não usado(s) ou de outros projetos foram limpos!`, 'success');
      setConfirmCleanupOpen(false);
      await fetchMediaScan();
    } catch (err: any) {
      showToast(err?.message || 'Erro ao limpar links.', 'error');
    } finally {
      setCleaning(false);
    }
  };

  return (
    <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 relative">
      <AdminHeader title="Drive de Links & Mídias do Projeto" onBack={onBack}>
        <div className="flex gap-3 items-center flex-wrap">
          <button
            onClick={fetchMediaScan}
            disabled={loading}
            className="bg-white/5 border border-white/15 hover:bg-white/10 hover:border-white/30 text-white px-4 py-2 text-xs md:text-sm uppercase font-oswald tracking-wider flex items-center gap-2 transition-colors rounded-none"
          >
            <i className={`ph ph-arrows-clockwise text-base ${loading ? 'animate-spin' : ''}`}></i>
            Reescanear Projeto
          </button>

          {unusedOrForeignLinks.length > 0 && (
            <button
              onClick={() => setConfirmCleanupOpen(true)}
              disabled={cleaning}
              className="bg-red-600/20 border border-red-500/50 hover:bg-red-600 hover:text-white text-red-400 px-4 py-2 text-xs md:text-sm uppercase font-oswald tracking-wider flex items-center gap-2 transition-colors rounded-none"
            >
              <i className="ph ph-broom text-base"></i>
              Limpar Não Usados ({unusedOrForeignLinks.length})
            </button>
          )}

          <button
            onClick={() => setShowAddModal(true)}
            className="bg-[#ff4d00] text-black px-5 py-2 font-oswald uppercase tracking-widest font-bold text-xs md:text-sm hover:bg-white transition-colors inline-flex items-center gap-2 rounded-none"
          >
            <i className="ph ph-link-simple-horizontal text-lg"></i>
            Adicionar Link de Mídia
          </button>
        </div>
      </AdminHeader>

      <div className="mb-6 bg-[#111] border border-[#ff4d00]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <i className="ph-fill ph-link text-[#ff4d00] text-xl mt-0.5 shrink-0"></i>
          <div>
            <p className="font-oswald uppercase tracking-wider text-sm text-white">
              Drive Reformulado — Central de Links de Imagens, Vídeos e Mídias
            </p>
            <p className="font-barlow text-gray-400 text-sm">
              Neste módulo você gerencia e cadastra apenas <strong className="text-white">links (URLs)</strong> das mídias do RG Bar Club, visualiza todas as fotos e vídeos ativos no projeto e remove links que não estão em uso ou pertencem a outros projetos.
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-6 px-4 py-3 border font-barlow text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'error'
              ? 'bg-red-950/50 border-red-500/50 text-red-300'
              : feedback.type === 'info'
              ? 'bg-blue-950/50 border-blue-500/50 text-blue-300'
              : 'bg-green-950/50 border-green-500/50 text-green-300'
          }`}
        >
          <span className="flex items-center gap-2">
            <i
              className={`ph-fill ${
                feedback.type === 'error'
                  ? 'ph-warning-circle'
                  : feedback.type === 'info'
                  ? 'ph-info'
                  : 'ph-check-circle'
              } text-lg`}
            ></i>
            {feedback.message}
          </span>
          <button onClick={() => setFeedback(null)} className="text-white/60 hover:text-white">
            <i className="ph ph-x"></i>
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
        <div className="bg-[#111] border border-white/10 p-4">
          <span className="text-[11px] font-oswald uppercase tracking-widest text-gray-400 block">Em Uso no Projeto</span>
          <span className="text-2xl font-oswald text-white font-bold">{stats.totalInUse}</span>
        </div>
        <div className="bg-[#111] border border-white/10 p-4">
          <span className="text-[11px] font-oswald uppercase tracking-widest text-gray-400 block">Fotos / Imagens</span>
          <span className="text-2xl font-oswald text-[#ff4d00] font-bold">{stats.totalImages}</span>
        </div>
        <div className="bg-[#111] border border-white/10 p-4">
          <span className="text-[11px] font-oswald uppercase tracking-widest text-gray-400 block">Vídeos Ativos</span>
          <span className="text-2xl font-oswald text-sky-400 font-bold">{stats.totalVideos}</span>
        </div>
        <div className="bg-[#111] border border-white/10 p-4">
          <span className="text-[11px] font-oswald uppercase tracking-widest text-gray-400 block">Salvos no Drive</span>
          <span className="text-2xl font-oswald text-emerald-400 font-bold">{activeDriveLinks.length}</span>
        </div>
        <div
          onClick={() => setActiveTab('cleanup')}
          className={`border p-4 cursor-pointer transition-colors ${
            unusedOrForeignLinks.length > 0
              ? 'bg-red-950/20 border-red-500/40 hover:border-red-500'
              : 'bg-[#111] border-white/10'
          }`}
        >
          <span className="text-[11px] font-oswald uppercase tracking-widest text-gray-400 block">Não Usados / Outros</span>
          <span className={`text-2xl font-oswald font-bold ${unusedOrForeignLinks.length > 0 ? 'text-red-400' : 'text-gray-500'}`}>
            {unusedOrForeignLinks.length}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4 mb-5">
        {[
          { id: 'in_use', label: `Todos em Uso (${activeCombinedLinks.length})`, icon: 'ph-globe' },
          { id: 'images', label: `Imagens (${activeCombinedLinks.filter((i) => i.type === 'image').length})`, icon: 'ph-image' },
          { id: 'videos', label: `Vídeos (${activeCombinedLinks.filter((i) => i.type === 'video').length})`, icon: 'ph-video-camera' },
          { id: 'drive', label: `Salvos no Drive (${activeDriveLinks.length})`, icon: 'ph-link' },
          {
            id: 'cleanup',
            label: `Limpeza / Outros Projetos (${unusedOrForeignLinks.length})`,
            icon: 'ph-broom',
            danger: unusedOrForeignLinks.length > 0
          }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id as ViewTab);
              setSelectedFolder('Todas');
            }}
            className={`px-4 py-2 font-oswald text-xs uppercase tracking-widest border transition-colors flex items-center gap-2 ${
              activeTab === tab.id
                ? tab.danger
                  ? 'bg-red-600 text-white border-red-500'
                  : 'bg-[#ff4d00] text-black border-[#ff4d00] font-bold'
                : tab.danger
                ? 'bg-red-950/30 text-red-300 border-red-500/40 hover:bg-red-900/40'
                : 'bg-[#111] text-gray-300 border-white/10 hover:border-white/30 hover:text-white'
            }`}
          >
            <i className={`ph ${tab.icon} text-sm`}></i>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <i className="ph ph-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"></i>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nome, link (URL), página ou onde está em uso..."
            className="w-full bg-black border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white font-barlow focus:outline-none focus:border-[#ff4d00]"
          />
        </div>
        <select
          value={selectedFolder}
          onChange={(e) => setSelectedFolder(e.target.value)}
          className="bg-black border border-white/15 px-4 py-2.5 text-sm text-white font-oswald uppercase tracking-wider focus:outline-none focus:border-[#ff4d00] min-w-[200px]"
        >
          {availableFolders.map((folder) => (
            <option key={folder} value={folder}>
              Pasta: {folder}
            </option>
          ))}
        </select>
      </div>

      {activeTab === 'cleanup' && (
        <div className="mb-6 bg-red-950/20 border border-red-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-oswald uppercase tracking-wider text-red-400 text-sm mb-1">
              Auditoria de Links Não Usados ou de Outros Projetos
            </h4>
            <p className="font-barlow text-gray-300 text-sm">
              Os itens listados abaixo estão salvos na coleção do Drive, mas não são referenciados em nenhuma página/coleção ativa do RG Bar Club ou pertencem a outros projetos/templates.
            </p>
          </div>
          {unusedOrForeignLinks.length > 0 && (
            <button
              onClick={() => setConfirmCleanupOpen(true)}
              className="shrink-0 bg-red-600 hover:bg-red-500 text-white font-oswald uppercase tracking-widest text-xs px-5 py-3 transition-colors flex items-center gap-2"
            >
              <i className="ph ph-trash"></i>
              Limpar Todos ({unusedOrForeignLinks.length})
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="text-center py-16 text-[#ff4d00] font-oswald tracking-widest uppercase animate-pulse">
          Escaneando todos os links de fotos, vídeos e mídias do projeto...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-16 border border-white/10 bg-black/50">
          <i className="ph ph-link-break text-4xl text-gray-600 mb-3 block"></i>
          <p className="font-oswald text-gray-400 uppercase tracking-widest text-sm">
            {activeTab === 'cleanup'
              ? 'Nenhum link não usado ou de outro projeto encontrado. Seu Drive está limpo!'
              : 'Nenhum link encontrado com os filtros atuais.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredItems.map((item) => {
            const isBroken = brokenImages[item.url];
            return (
              <div
                key={`${item.id}_${item.url}`}
                className={`border bg-[#050505] flex flex-col overflow-hidden transition-colors ${
                  item.status === 'other_project'
                    ? 'border-red-500/50'
                    : item.status === 'unused'
                    ? 'border-amber-500/40'
                    : 'border-white/10 hover:border-[#ff4d00]/50'
                }`}
              >
                <div className="h-44 w-full bg-[#111] relative flex items-center justify-center p-2 overflow-hidden">
                  {item.type === 'video' ? (
                    isEmbedVideoUrl(item.url) ? (
                      <div className="flex flex-col items-center justify-center text-center p-4">
                        <i className="ph-fill ph-play-circle text-5xl text-[#ff4d00] mb-2"></i>
                        <span className="font-oswald text-xs uppercase tracking-widest text-gray-300">Vídeo Externo</span>
                      </div>
                    ) : (
                      <video src={item.url} className="max-w-full max-h-full object-contain" controls preload="metadata" />
                    )
                  ) : item.type === 'image' && !isBroken ? (
                    <img
                      src={item.url}
                      alt={item.name}
                      loading="lazy"
                      onError={() => setBrokenImages((prev) => ({ ...prev, [item.url]: true }))}
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center p-4">
                      <i className="ph ph-file-text text-4xl text-gray-500 mb-2"></i>
                      <span className="font-oswald text-[11px] uppercase tracking-widest text-gray-500">
                        {isBroken ? 'Prévia indisponível' : 'Link de Mídia'}
                      </span>
                    </div>
                  )}

                  <div className="absolute top-2 left-2 flex gap-1.5">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-oswald uppercase tracking-wider ${
                        item.type === 'video'
                          ? 'bg-sky-600 text-white'
                          : item.type === 'image'
                          ? 'bg-[#ff4d00] text-black font-bold'
                          : 'bg-gray-700 text-white'
                      }`}
                    >
                      {item.type === 'video' ? 'VÍDEO' : item.type === 'image' ? 'FOTO' : 'MÍDIA'}
                    </span>
                  </div>

                  <div className="absolute top-2 right-2">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-oswald uppercase tracking-wider ${
                        item.status === 'other_project'
                          ? 'bg-red-600 text-white'
                          : item.status === 'unused'
                          ? 'bg-amber-500 text-black font-bold'
                          : item.status === 'manual_link'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-black/80 text-emerald-400 border border-emerald-500/40'
                      }`}
                    >
                      {item.status === 'other_project'
                        ? 'OUTRO PROJETO'
                        : item.status === 'unused'
                        ? 'NÃO USADO'
                        : item.status === 'manual_link'
                        ? 'LINK DRIVE'
                        : 'EM USO'}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 border-t border-white/10 flex flex-col flex-1 bg-[#0a0a0a]">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="font-oswald uppercase tracking-wider text-xs text-white truncate" title={item.name}>
                      {item.name}
                    </h4>
                    <span className="text-[10px] font-oswald uppercase tracking-wider text-gray-400 bg-white/5 px-1.5 py-0.5 shrink-0">
                      {item.folder}
                    </span>
                  </div>

                  <div className="bg-black border border-white/10 px-2 py-1.5 text-[11px] font-mono text-gray-400 truncate mb-2.5 select-all" title={item.url}>
                    {item.url}
                  </div>

                  {item.usedIn && item.usedIn.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {item.usedIn.slice(0, 3).map((src, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-barlow bg-[#ff4d00]/10 border border-[#ff4d00]/30 text-[#ff8547] px-1.5 py-0.5 truncate max-w-full"
                          title={src}
                        >
                          {src}
                        </span>
                      ))}
                      {item.usedIn.length > 3 && (
                        <span className="text-[10px] font-barlow text-gray-500 px-1">+{item.usedIn.length - 3}</span>
                      )}
                    </div>
                  )}

                  <div className="mt-auto pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleCopyUrl(item.url)}
                        className="px-2.5 py-1.5 bg-white/10 hover:bg-[#ff4d00] hover:text-black text-white text-[11px] font-oswald uppercase tracking-wider flex items-center gap-1 transition-colors"
                        title="Copiar Link"
                      >
                        <i className="ph ph-copy"></i> Copiar
                      </button>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1.5 bg-white/5 hover:bg-white hover:text-black text-gray-300 text-[11px] font-oswald uppercase tracking-wider flex items-center gap-1 transition-colors"
                        title="Abrir Link"
                      >
                        <i className="ph ph-arrow-square-out"></i>
                      </a>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(item)}
                        className="p-1.5 text-gray-400 hover:text-white transition-colors"
                        title={item.isDriveDoc ? 'Editar Link no Drive' : 'Catalogar no Drive'}
                      >
                        <i className="ph ph-pencil-simple text-sm"></i>
                      </button>
                      {item.isDriveDoc && (
                        <button
                          onClick={() => setConfirmDeleteItem(item)}
                          className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                          title="Remover do Drive"
                        >
                          <i className="ph ph-trash text-sm"></i>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A0A0A] border border-[#ff4d00]/50 w-full max-w-xl p-6 relative">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
              <h3 className="font-oswald text-xl uppercase tracking-widest text-white flex items-center gap-2">
                <i className="ph ph-link text-[#ff4d00]"></i>
                Adicionar Link(s) de Mídia
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-white text-xl">
                <i className="ph ph-x"></i>
              </button>
            </div>

            <form onSubmit={handleAddLinks} className="space-y-4">
              <div>
                <label className="block text-xs font-oswald uppercase tracking-wider text-gray-400 mb-1.5">
                  Link(s) da Imagem, Vídeo ou Mídia (um por linha) *
                </label>
                <textarea
                  value={newUrlInput}
                  onChange={(e) => setNewUrlInput(e.target.value)}
                  rows={4}
                  required
                  placeholder={'https://...\nhttps://... (você pode colar vários links, um por linha)'}
                  className="w-full bg-black border border-white/15 p-3 text-sm text-white font-mono focus:outline-none focus:border-[#ff4d00]"
                />
              </div>

              <div>
                <label className="block text-xs font-oswald uppercase tracking-wider text-gray-400 mb-1.5">
                  Nome / Identificação (opcional para múltiplos links)
                </label>
                <input
                  type="text"
                  value={newNameInput}
                  onChange={(e) => setNewNameInput(e.target.value)}
                  placeholder="Ex: Banner Evento Sábado, Vídeo Hero..."
                  className="w-full bg-black border border-white/15 p-2.5 text-sm text-white font-barlow focus:outline-none focus:border-[#ff4d00]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-oswald uppercase tracking-wider text-gray-400 mb-1.5">Pasta / Seção</label>
                  <select
                    value={newFolderInput}
                    onChange={(e) => setNewFolderInput(e.target.value)}
                    className="w-full bg-black border border-white/15 p-2.5 text-sm text-white font-barlow focus:outline-none focus:border-[#ff4d00]"
                  >
                    {SYSTEM_FOLDERS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-oswald uppercase tracking-wider text-gray-400 mb-1.5">Tipo de Mídia</label>
                  <select
                    value={newTypeInput}
                    onChange={(e) => setNewTypeInput(e.target.value as any)}
                    className="w-full bg-black border border-white/15 p-2.5 text-sm text-white font-barlow focus:outline-none focus:border-[#ff4d00]"
                  >
                    <option value="auto">Detectar Automaticamente</option>
                    <option value="image">Imagem / Foto</option>
                    <option value="video">Vídeo</option>
                    <option value="media">Outra Mídia / Arquivo</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-gray-300 font-oswald uppercase tracking-widest text-xs">
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 bg-[#ff4d00] hover:bg-white text-black font-oswald font-bold uppercase tracking-widest text-xs flex items-center gap-2 transition-colors">
                  {saving ? <i className="ph ph-spinner animate-spin"></i> : <i className="ph ph-check"></i>}
                  {saving ? 'SALVANDO...' : 'SALVAR LINK(S)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A0A0A] border border-white/20 w-full max-w-lg p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
              <h3 className="font-oswald text-xl uppercase tracking-widest text-white">
                {editingItem.isDriveDoc ? 'Editar Link do Drive' : 'Catalogar Link no Drive'}
              </h3>
              <button onClick={() => setEditingItem(null)} className="text-gray-400 hover:text-white text-xl">
                <i className="ph ph-x"></i>
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-oswald uppercase tracking-wider text-gray-400 mb-1">Nome</label>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-black border border-white/15 p-2.5 text-sm text-white" required />
              </div>
              <div>
                <label className="block text-xs font-oswald uppercase tracking-wider text-gray-400 mb-1">URL</label>
                <input type="text" value={editUrl} onChange={(e) => setEditUrl(e.target.value)} className="w-full bg-black border border-white/15 p-2.5 text-sm text-white font-mono" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-oswald uppercase tracking-wider text-gray-400 mb-1">Pasta</label>
                  <select value={editFolder} onChange={(e) => setEditFolder(e.target.value)} className="w-full bg-black border border-white/15 p-2.5 text-sm text-white">
                    {SYSTEM_FOLDERS.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-oswald uppercase tracking-wider text-gray-400 mb-1">Tipo</label>
                  <select value={editType} onChange={(e) => setEditType(e.target.value as any)} className="w-full bg-black border border-white/15 p-2.5 text-sm text-white">
                    <option value="image">Imagem</option>
                    <option value="video">Vídeo</option>
                    <option value="media">Outra Mídia</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                <button type="button" onClick={() => setEditingItem(null)} className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 font-oswald uppercase tracking-widest text-xs">Cancelar</button>
                <button type="submit" disabled={saving} className="px-6 py-2 bg-[#ff4d00] hover:bg-white text-black font-oswald font-bold uppercase tracking-widest text-xs">
                  {saving ? 'SALVANDO...' : 'SALVAR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmCleanupOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A0A0A] border border-red-500/50 w-full max-w-md p-6">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-red-400 mb-3 flex items-center gap-2">
              <i className="ph-fill ph-warning"></i> Confirmar Limpeza do Drive
            </h3>
            <p className="font-barlow text-gray-300 text-sm mb-6">
              Serão removidos <strong className="text-white">{unusedOrForeignLinks.length}</strong> link(s) que não estão em uso no projeto RG Bar Club ou pertencem a outros projetos. Todos os links ativos do site permanecerão intactos.
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setConfirmCleanupOpen(false)} className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 font-oswald uppercase tracking-widest text-xs">Cancelar</button>
              <button onClick={handleCleanUnusedAndForeign} disabled={cleaning} className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white font-oswald uppercase tracking-widest text-xs flex items-center gap-2">
                {cleaning ? <i className="ph ph-spinner animate-spin"></i> : <i className="ph ph-broom"></i>}
                {cleaning ? 'LIMPANDO...' : 'CONFIRMAR LIMPEZA'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteItem && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A0A0A] border border-red-500/50 w-full max-w-md p-6">
            <h3 className="font-oswald text-lg uppercase tracking-widest text-white mb-2">Remover Link do Drive</h3>
            <p className="font-barlow text-gray-400 text-sm mb-4">
              Deseja remover o registro <strong className="text-white">{confirmDeleteItem.name}</strong> da lista do Drive?
            </p>
            <div className="bg-black border border-white/10 p-2 text-[11px] font-mono text-gray-400 truncate mb-5">
              {confirmDeleteItem.url}
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setConfirmDeleteItem(null)} className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 font-oswald uppercase tracking-widest text-xs">Cancelar</button>
              <button onClick={() => handleDeleteDriveLink(confirmDeleteItem)} disabled={saving} className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white font-oswald uppercase tracking-widest text-xs">
                {saving ? 'REMOVENDO...' : 'REMOVER'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
