import React, { useState, useEffect } from 'react';
import { AdminHeader } from './ui/AdminHeader';
import { adminGet, adminSave } from '../../utils/adminApi';

interface DjItem {
  id: string;
  name: string;
  style: string;
  instagram: string;
  photoUrl: string;
  schedule: string;
  bio: string;
  active: boolean;
}

interface InteractiveItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  highlight: string;
  active: boolean;
}

interface InterativosDjsConfig {
  sectionTitle: string;
  sectionSubtitle: string;
  djs: DjItem[];
  interactives: InteractiveItem[];
}

const DEFAULT_DATA: InterativosDjsConfig = {
  sectionTitle: 'INTERATIVOS E DJS',
  sectionSubtitle: 'Line-up residente, convidados especiais e experiências interativas das noites do RG Bar Club.',
  djs: [],
  interactives: []
};

export function AdminInterativosDjsConfig({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState<InterativosDjsConfig>(DEFAULT_DATA);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [subTab, setSubTab] = useState<'djs' | 'interactives'>('djs');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await adminGet('settings', 'interativos_djs');
        if (res) {
          setData({
            ...DEFAULT_DATA,
            ...res,
            djs: Array.isArray(res.djs) ? res.djs : [],
            interactives: Array.isArray(res.interactives) ? res.interactives : []
          });
        }
      } catch (err) {
        console.error('Erro ao carregar Interativos e DJs:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const showMsg = (message: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await adminSave('settings', 'interativos_djs', data);
      if (res.success) {
        showMsg('Configurações de Interativos e DJs salvas com sucesso!');
      } else {
        showMsg(res.error || 'Erro ao salvar configurações.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const addDj = () => {
    const newDj: DjItem = {
      id: `dj_${Date.now()}`,
      name: '',
      style: 'Tribal / House / Pop',
      instagram: '@',
      photoUrl: '',
      schedule: '',
      bio: '',
      active: true
    };
    setData((prev) => ({ ...prev, djs: [newDj, ...prev.djs] }));
  };

  const updateDj = (id: string, field: keyof DjItem, value: any) => {
    setData((prev) => ({
      ...prev,
      djs: prev.djs.map((d) => (d.id === id ? { ...d, [field]: value } : d))
    }));
  };

  const removeDj = (id: string) => {
    setData((prev) => ({
      ...prev,
      djs: prev.djs.filter((d) => d.id !== id)
    }));
  };

  const addInteractive = () => {
    const newItem: InteractiveItem = {
      id: `int_${Date.now()}`,
      title: '',
      subtitle: '',
      description: '',
      imageUrl: '',
      highlight: '',
      active: true
    };
    setData((prev) => ({ ...prev, interactives: [newItem, ...prev.interactives] }));
  };

  const updateInteractive = (id: string, field: keyof InteractiveItem, value: any) => {
    setData((prev) => ({
      ...prev,
      interactives: prev.interactives.map((i) => (i.id === id ? { ...i, [field]: value } : i))
    }));
  };

  const removeInteractive = (id: string) => {
    setData((prev) => ({
      ...prev,
      interactives: prev.interactives.filter((i) => i.id !== id)
    }));
  };

  if (loading) {
    return (
      <div className="bg-[#0A0A0A] border border-white/10 p-12 text-center text-[#ff4d00] font-oswald uppercase tracking-widest animate-pulse">
        Carregando Interativos e DJs...
      </div>
    );
  }

  return (
    <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 space-y-6">
      <AdminHeader title="Interativos e DJs" onBack={onBack} onSave={handleSave} saving={saving} />

      {feedback && (
        <div
          className={`px-4 py-3 border text-sm font-barlow ${
            feedback.type === 'error'
              ? 'bg-red-950/50 border-red-500/50 text-red-300'
              : 'bg-green-950/50 border-green-500/50 text-green-300'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Cabeçalho da Seção */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-black/40 border border-white/10 p-4">
        <div>
          <label className="block text-xs font-oswald uppercase tracking-wider text-gray-400 mb-1.5">
            Título da Seção
          </label>
          <input
            type="text"
            value={data.sectionTitle}
            onChange={(e) => setData((prev) => ({ ...prev, sectionTitle: e.target.value }))}
            className="w-full bg-black border border-white/15 p-2.5 text-white text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-oswald uppercase tracking-wider text-gray-400 mb-1.5">
            Subtítulo / Descrição
          </label>
          <input
            type="text"
            value={data.sectionSubtitle}
            onChange={(e) => setData((prev) => ({ ...prev, sectionSubtitle: e.target.value }))}
            className="w-full bg-black border border-white/15 p-2.5 text-white text-sm"
          />
        </div>
      </div>

      {/* Sub-abas */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSubTab('djs')}
            className={`px-5 py-2.5 font-oswald text-xs uppercase tracking-widest border transition-colors ${
              subTab === 'djs'
                ? 'bg-[#ff4d00] text-black border-[#ff4d00] font-bold'
                : 'bg-[#111] text-gray-300 border-white/10 hover:text-white'
            }`}
          >
            <i className="ph ph-vinyl-record mr-1.5"></i>
            Line-up de DJs ({data.djs.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('interactives')}
            className={`px-5 py-2.5 font-oswald text-xs uppercase tracking-widest border transition-colors ${
              subTab === 'interactives'
                ? 'bg-[#ff4d00] text-black border-[#ff4d00] font-bold'
                : 'bg-[#111] text-gray-300 border-white/10 hover:text-white'
            }`}
          >
            <i className="ph ph-sparkle mr-1.5"></i>
            Atrações & Interativos ({data.interactives.length})
          </button>
        </div>

        <button
          type="button"
          onClick={subTab === 'djs' ? addDj : addInteractive}
          className="bg-white/10 hover:bg-[#ff4d00] hover:text-black text-white px-4 py-2 font-oswald text-xs uppercase tracking-widest transition-colors flex items-center gap-2"
        >
          <i className="ph ph-plus"></i>
          {subTab === 'djs' ? 'Adicionar DJ' : 'Adicionar Interativo'}
        </button>
      </div>

      {subTab === 'djs' ? (
        <div className="space-y-4">
          {data.djs.length === 0 ? (
            <div className="text-center py-12 border border-white/10 bg-black/40 text-gray-500 font-oswald uppercase tracking-widest text-sm">
              Nenhum DJ cadastrado ainda. Clique em "Adicionar DJ" para montar o line-up.
            </div>
          ) : (
            data.djs.map((dj) => (
              <div key={dj.id} className="bg-black/60 border border-white/10 p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="font-oswald text-sm uppercase tracking-widest text-[#ff4d00]">
                    {dj.name || 'Novo DJ'}
                  </span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs font-oswald uppercase text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dj.active}
                        onChange={(e) => updateDj(dj.id, 'active', e.target.checked)}
                      />
                      Ativo
                    </label>
                    <button
                      type="button"
                      onClick={() => removeDj(dj.id)}
                      className="text-red-400 hover:text-red-300 text-xs font-oswald uppercase tracking-wider flex items-center gap-1"
                    >
                      <i className="ph ph-trash"></i> Remover
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-oswald uppercase text-gray-400 mb-1">Nome do DJ</label>
                    <input
                      type="text"
                      value={dj.name}
                      onChange={(e) => updateDj(dj.id, 'name', e.target.value)}
                      placeholder="Ex: DJ Carlos"
                      className="w-full bg-black border border-white/15 p-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-oswald uppercase text-gray-400 mb-1">Estilo Musical</label>
                    <input
                      type="text"
                      value={dj.style}
                      onChange={(e) => updateDj(dj.id, 'style', e.target.value)}
                      placeholder="Tribal / House / Techno"
                      className="w-full bg-black border border-white/15 p-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-oswald uppercase text-gray-400 mb-1">Instagram / Link</label>
                    <input
                      type="text"
                      value={dj.instagram}
                      onChange={(e) => updateDj(dj.id, 'instagram', e.target.value)}
                      placeholder="@dj..."
                      className="w-full bg-black border border-white/15 p-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-oswald uppercase text-gray-400 mb-1">Link da Foto (URL)</label>
                    <input
                      type="text"
                      value={dj.photoUrl}
                      onChange={(e) => updateDj(dj.id, 'photoUrl', e.target.value)}
                      placeholder="https://..."
                      className="w-full bg-black border border-white/15 p-2.5 text-sm text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-oswald uppercase text-gray-400 mb-1">Dias / Horários</label>
                    <input
                      type="text"
                      value={dj.schedule}
                      onChange={(e) => updateDj(dj.id, 'schedule', e.target.value)}
                      placeholder="Ex: Sextas e Sábados a partir das 22h"
                      className="w-full bg-black border border-white/15 p-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-oswald uppercase text-gray-400 mb-1">Mini Bio</label>
                  <textarea
                    value={dj.bio}
                    onChange={(e) => updateDj(dj.id, 'bio', e.target.value)}
                    rows={2}
                    className="w-full bg-black border border-white/15 p-2.5 text-sm text-white"
                  />
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {data.interactives.length === 0 ? (
            <div className="text-center py-12 border border-white/10 bg-black/40 text-gray-500 font-oswald uppercase tracking-widest text-sm">
              Nenhuma atração interativa cadastrada. Clique em "Adicionar Interativo".
            </div>
          ) : (
            data.interactives.map((item) => (
              <div key={item.id} className="bg-black/60 border border-white/10 p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="font-oswald text-sm uppercase tracking-widest text-[#ff4d00]">
                    {item.title || 'Novo Interativo'}
                  </span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs font-oswald uppercase text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.active}
                        onChange={(e) => updateInteractive(item.id, 'active', e.target.checked)}
                      />
                      Ativo
                    </label>
                    <button
                      type="button"
                      onClick={() => removeInteractive(item.id)}
                      className="text-red-400 hover:text-red-300 text-xs font-oswald uppercase tracking-wider flex items-center gap-1"
                    >
                      <i className="ph ph-trash"></i> Remover
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-oswald uppercase text-gray-400 mb-1">Título</label>
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => updateInteractive(item.id, 'title', e.target.value)}
                      placeholder="Ex: Dark Room Interativo"
                      className="w-full bg-black border border-white/15 p-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-oswald uppercase text-gray-400 mb-1">Subtítulo / Destaque</label>
                    <input
                      type="text"
                      value={item.highlight}
                      onChange={(e) => updateInteractive(item.id, 'highlight', e.target.value)}
                      placeholder="Ex: Dinâmica Especial"
                      className="w-full bg-black border border-white/15 p-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-oswald uppercase text-gray-400 mb-1">Link da Imagem/Vídeo (URL)</label>
                    <input
                      type="text"
                      value={item.imageUrl}
                      onChange={(e) => updateInteractive(item.id, 'imageUrl', e.target.value)}
                      placeholder="https://..."
                      className="w-full bg-black border border-white/15 p-2.5 text-sm text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-oswald uppercase text-gray-400 mb-1">Descrição</label>
                  <textarea
                    value={item.description}
                    onChange={(e) => updateInteractive(item.id, 'description', e.target.value)}
                    rows={2}
                    className="w-full bg-black border border-white/15 p-2.5 text-sm text-white"
                  />
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
