import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { AdminHeader } from './ui/AdminHeader';

interface CustomScript {
  id: string;
  name: string;
  code: string;
  enabled: boolean;
}

export function AdminTrackingConfig({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState({
    googleAnalytics: '',
    googleTagManager: '',
    googleSearchConsole: '',
    googleAds: '',
    googleMaps: '',
    googleBusiness: '',
    metaPixel: '',
    metaConversionsApi: '',
    metaInstagram: '',
    metaThreads: '',
    metaWhatsappBusiness: '',
    twitterPixel: '',
    twitterConversionTracking: '',
    tiktokPixel: '',
    tiktokEvents: '',
    customHeadCode: '',
    customBodyCode: '',
    customHeadScripts: [] as CustomScript[],
    customBodyScripts: [] as CustomScript[]
  });

  const [activeTab, setActiveTab] = useState<'google' | 'meta' | 'twitter' | 'tiktok' | 'scripts'>('google');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const currentDomain = typeof window !== 'undefined' ? window.location.origin : '';

  // Script editing temporary states
  const [showAddForm, setShowAddForm] = useState<{ type: 'head' | 'body'; editingId?: string } | null>(null);
  const [newScriptName, setNewScriptName] = useState('');
  const [newScriptCode, setNewScriptCode] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const docRef = doc(db, 'settings', 'tracking');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const docData = docSnap.data();
        setData((prev) => ({
          ...prev,
          ...docData,
          customHeadScripts: docData.customHeadScripts || [],
          customBodyScripts: docData.customBodyScripts || []
        }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }
    setSaving(true);
    try {
      // Auto compile helper scripts compilation to string Head/Body for backward compatibility with built-in injectors
      const headCompiled = (data.customHeadScripts || [])
        .filter((s) => s.enabled)
        .map((s) => s.code)
        .join('\n');
      
      const bodyCompiled = (data.customBodyScripts || [])
        .filter((s) => s.enabled)
        .map((s) => s.code)
        .join('\n');

      const payloadObj = {
        ...data,
        customHeadCode: headCompiled,
        customBodyCode: bodyCompiled
      };
      
      const payload = JSON.parse(JSON.stringify(payloadObj));

      await setDoc(doc(db, 'settings', 'tracking'), payload);
      alert('Configurações salvas com sucesso!');
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar as configurações.');
    } finally {
      setSaving(false);
    }
  };

  // Functions for dynamic Custom Scripts management
  const handleAddOrEditScript = (type: 'head' | 'body') => {
    if (!newScriptName.trim() || !newScriptCode.trim()) {
      alert('Preencha o nome e o código do script!');
      return;
    }

    const scriptsKey = type === 'head' ? 'customHeadScripts' : 'customBodyScripts';
    const list = [...(data[scriptsKey] || [])];

    if (showAddForm?.editingId) {
      // Edit
      const index = list.findIndex((s) => s.id === showAddForm.editingId);
      if (index !== -1) {
        list[index] = {
          ...list[index],
          name: newScriptName,
          code: newScriptCode
        };
      }
    } else {
      // Add
      list.push({
        id: Date.now().toString(),
        name: setNewScriptName ? newScriptName : 'Script',
        code: newScriptCode,
        enabled: true
      });
    }

    setData((prev) => ({ ...prev, [scriptsKey]: list }));
    setShowAddForm(null);
    setNewScriptName('');
    setNewScriptCode('');
  };

  const handleDeleteScript = (type: 'head' | 'body', id: string) => {
    if (!window.confirm('Deseja realmente excluir este script?')) return;
    const scriptsKey = type === 'head' ? 'customHeadScripts' : 'customBodyScripts';
    const list = (data[scriptsKey] || []).filter((s) => s.id !== id);
    setData((prev) => ({ ...prev, [scriptsKey]: list }));
  };

  const handleToggleScript = (type: 'head' | 'body', id: string) => {
    const scriptsKey = type === 'head' ? 'customHeadScripts' : 'customBodyScripts';
    const list = (data[scriptsKey] || []).map((s) => {
      if (s.id === id) {
        return { ...s, enabled: !s.enabled };
      }
      return s;
    });
    setData((prev) => ({ ...prev, [scriptsKey]: list }));
  };

  const startEditScript = (type: 'head' | 'body', script: CustomScript) => {
    setNewScriptName(script.name);
    setNewScriptCode(script.code);
    setShowAddForm({ type, editingId: script.id });
  };

  const renderInputField = (label: string, value: string, placeholder: string, onChange: (val: string) => void) => (
    <div className="space-y-1">
      <label className="block text-xs font-oswald text-gray-400 uppercase tracking-widest">{label}</label>
      <input
        type="text"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-black border border-white/10 rounded-sm p-3 text-sm text-white focus:border-[#f22288] outline-none transition-all placeholder:text-gray-600"
      />
    </div>
  );

  return (
    <div className="bg-[#050505] min-h-screen text-white">
      <AdminHeader title="Vinculações" onBack={onBack} onSave={handleSave} saving={saving} />

      <div className="p-6 md:p-10 max-w-7xl mx-auto">
        {loading ? (
          <div className="text-center py-20">
            <i className="ph ph-spinner animate-spin text-4xl text-[#f22288]"></i>
            <p className="mt-4 font-mono text-xs text-gray-500">Carregando dados estruturados...</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Tabs Bar */}
            <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
              {[
                { id: 'google', label: 'Google' },
                { id: 'meta', label: 'Meta' },
                { id: 'twitter', label: 'Twitter' },
                { id: 'tiktok', label: 'TikTok' },
                { id: 'scripts', label: 'Scripts Customizados' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    setShowAddForm(null);
                  }}
                  className={`px-5 py-2.5 font-oswald text-xs uppercase tracking-widest transition-all rounded-sm border ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-[#f22288] to-[#ff4d00] text-white border-transparent'
                      : 'bg-transparent text-gray-400 hover:text-white border-white/10 hover:border-white/20'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* TAB CONTENT: GOOGLE */}
            {activeTab === 'google' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-oswald text-lg uppercase tracking-widest text-[#f22288]">Google Suite</h3>
                  <p className="font-barlow text-sm text-gray-400">Gerencie todos os pixels, tags e integrações oficiais do Google.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#0a0a0a] p-6 border border-white/5 rounded-sm">
                  {renderInputField('Google Analytics', data.googleAnalytics, 'Ex: G-123456789', (val) =>
                    setData({ ...data, googleAnalytics: val })
                  )}
                  {renderInputField('Google Tag Manager', data.googleTagManager, 'Ex: GTM-ABCDEFG', (val) =>
                    setData({ ...data, googleTagManager: val })
                  )}
                  {renderInputField('Google Search Console', data.googleSearchConsole || '', 'Ex: g_site_verification_codigo', (val) =>
                    setData({ ...data, googleSearchConsole: val })
                  )}
                  {renderInputField('Google Ads', data.googleAds || '', 'Ex: AW-123456789', (val) =>
                    setData({ ...data, googleAds: val })
                  )}
                  {renderInputField('Google Maps API Key', data.googleMaps || '', 'Ex: AIzaSy...', (val) =>
                    setData({ ...data, googleMaps: val })
                  )}
                  {renderInputField('Google Business ID', data.googleBusiness || '', 'Ex: g_business_id', (val) =>
                    setData({ ...data, googleBusiness: val })
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: META */}
            {activeTab === 'meta' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-oswald text-lg uppercase tracking-widest text-[#f22288]">Meta Suite</h3>
                  <p className="font-barlow text-sm text-gray-400">Controles de pixels, Conversion API e mídias sociais do grupo Meta.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#0a0a0a] p-6 border border-white/5 rounded-sm">
                  {renderInputField('Facebook Pixel ID', data.metaPixel, 'Ex: 123456789012345', (val) =>
                    setData({ ...data, metaPixel: val })
                  )}
                  {renderInputField('Conversions API Token', data.metaConversionsApi || '', 'Ex: EAAC...', (val) =>
                    setData({ ...data, metaConversionsApi: val })
                  )}
                  {renderInputField('Instagram Handle / Link', data.metaInstagram || '', 'Ex: @orabolasdigital', (val) =>
                    setData({ ...data, metaInstagram: val })
                  )}
                  {renderInputField('Threads Username', data.metaThreads || '', 'Ex: @orabolasdigital', (val) =>
                    setData({ ...data, metaThreads: val })
                  )}
                  <div className="md:col-span-2">
                    {renderInputField('WhatsApp Business Link ou Número', data.metaWhatsappBusiness || '', 'Ex: +5511980295452', (val) =>
                      setData({ ...data, metaWhatsappBusiness: val })
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: TWITTER */}
            {activeTab === 'twitter' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-oswald text-lg uppercase tracking-widest text-[#f22288]">Twitter / X Ads</h3>
                  <p className="font-barlow text-sm text-gray-400">Monitore conversões e tráfego da rede social Twitter/X.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#0a0a0a] p-6 border border-white/5 rounded-sm">
                  {renderInputField('Twitter Pixel ID', data.twitterPixel, 'Ex: a1b2c', (val) =>
                    setData({ ...data, twitterPixel: val })
                  )}
                  {renderInputField('Twitter Conversion Tracking ID', data.twitterConversionTracking || '', 'Ex: 123456', (val) =>
                    setData({ ...data, twitterConversionTracking: val })
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: TIKTOK */}
            {activeTab === 'tiktok' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-oswald text-lg uppercase tracking-widest text-[#f22288]">TikTok Ads</h3>
                  <p className="font-barlow text-sm text-gray-400">Implemente pixels de conversão de campanhas de Ads do TikTok.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#0a0a0a] p-6 border border-white/5 rounded-sm">
                  {renderInputField('TikTok Pixel ID', data.tiktokPixel, 'Ex: CD12345ABCD...', (val) =>
                    setData({ ...data, tiktokPixel: val })
                  )}
                  {renderInputField('TikTok Events Tracking Key', data.tiktokEvents || '', 'Ex: event_key_xyz', (val) =>
                    setData({ ...data, tiktokEvents: val })
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: SCRIPTS CUSTOMIZADOS */}
            {activeTab === 'scripts' && (
              <div className="space-y-8">
                <div>
                  <h3 className="font-oswald text-lg uppercase tracking-widest text-[#f22288]">Scripts Customizados</h3>
                  <p className="font-barlow text-sm text-gray-400">
                    Insira tags HTML inteiras (exemplo: <code className="text-yellow-500 font-mono text-xs">&lt;script&gt;...&lt;/script&gt;</code>) no HEAD ou fim de BODY.
                  </p>
                </div>

                {showAddForm ? (
                  <div className="bg-[#111] p-6 border border-white/10 rounded-sm space-y-4">
                    <h4 className="font-oswald text-sm uppercase tracking-widest text-white">
                      {showAddForm.editingId ? 'Editar Script' : 'Adicionar Novo Script'} ({showAddForm.type === 'head' ? 'HEAD' : 'BODY'})
                    </h4>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Nome do Script</label>
                        <input
                          type="text"
                          value={newScriptName}
                          onChange={(e) => setNewScriptName(e.target.value)}
                          placeholder="Ex: Chat de Suporte / Pixel do Pinterest"
                          className="w-full bg-black border border-white/10 rounded-sm p-3 text-sm text-white focus:border-[#f22288] outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Código HTML/JS</label>
                        <textarea
                          rows={10}
                          value={newScriptCode}
                          onChange={(e) => setNewScriptCode(e.target.value)}
                          placeholder="<script> ... </script>"
                          className="w-full bg-black border border-white/10 rounded-sm p-3 font-mono text-xs text-yellow-500 focus:border-[#f22288] outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleAddOrEditScript(showAddForm.type)}
                        className="px-4 py-2 bg-gradient-to-r from-[#f22288] to-[#ff4d00] text-white rounded-sm font-oswald text-xs uppercase tracking-widest"
                      >
                        {showAddForm.editingId ? 'Salvar Script' : 'Inserir Script'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddForm(null);
                          setNewScriptName('');
                          setNewScriptCode('');
                        }}
                        className="px-4 py-2 border border-white/10 text-white hover:bg-white/5 rounded-sm font-oswald text-xs uppercase tracking-widest"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* BLOCO HEAD */}
                    <div className="bg-[#0a0a0a] p-6 border border-white/5 rounded-sm space-y-4">
                      <div className="flex justify-between items-center border-b border-white/10 pb-2">
                        <h4 className="font-oswald text-sm uppercase tracking-widest text-[#f22288]">Scripts HEAD</h4>
                        <button
                          type="button"
                          onClick={() => setShowAddForm({ type: 'head' })}
                          className="px-3 py-1 bg-[#ff4d00]/20 hover:bg-[#ff4d00]/40 text-white rounded-sm font-oswald text-[10px] uppercase tracking-widest transition-all"
                        >
                          + Adicionar HEAD
                        </button>
                      </div>

                      <div className="space-y-3 min-h-[100px]">
                        {(data.customHeadScripts || []).length === 0 ? (
                          <p className="text-xs text-gray-600 italic py-4">Nenhum script HEAD cadastrado.</p>
                        ) : (
                          (data.customHeadScripts || []).map((script) => (
                            <div key={script.id} className="flex items-center justify-between p-3 bg-black/60 rounded border border-white/5">
                              <div className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  checked={script.enabled}
                                  onChange={() => handleToggleScript('head', script.id)}
                                  className="accent-[#f22288] h-4 w-4 shrink-0"
                                />
                                <div>
                                  <p className="text-sm font-medium text-white">{script.name}</p>
                                  <span className="text-[10px] font-mono text-gray-500">HEAD Script • ID: {script.id}</span>
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEditScript('head', script)}
                                  className="text-gray-400 hover:text-white"
                                  title="Editar"
                                >
                                  <i className="ph ph-pencil-simple text-base"></i>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteScript('head', script.id)}
                                  className="text-rose-500 hover:text-rose-300"
                                  title="Excluir"
                                >
                                  <i className="ph ph-trash text-base"></i>
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* BLOCO BODY */}
                    <div className="bg-[#0a0a0a] p-6 border border-white/5 rounded-sm space-y-4">
                      <div className="flex justify-between items-center border-b border-white/10 pb-2">
                        <h4 className="font-oswald text-sm uppercase tracking-widest text-[#f22288]">Scripts BODY</h4>
                        <button
                          type="button"
                          onClick={() => setShowAddForm({ type: 'body' })}
                          className="px-3 py-1 bg-[#ff4d00]/20 hover:bg-[#ff4d00]/40 text-white rounded-sm font-oswald text-[10px] uppercase tracking-widest transition-all"
                        >
                          + Adicionar BODY
                        </button>
                      </div>

                      <div className="space-y-3 min-h-[100px]">
                        {(data.customBodyScripts || []).length === 0 ? (
                          <p className="text-xs text-gray-600 italic py-4">Nenhum script BODY cadastrado.</p>
                        ) : (
                          (data.customBodyScripts || []).map((script) => (
                            <div key={script.id} className="flex items-center justify-between p-3 bg-black/60 rounded border border-white/5">
                              <div className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  checked={script.enabled}
                                  onChange={() => handleToggleScript('body', script.id)}
                                  className="accent-[#f22288] h-4 w-4 shrink-0"
                                />
                                <div>
                                  <p className="text-sm font-medium text-white">{script.name}</p>
                                  <span className="text-[10px] font-mono text-gray-500">BODY Script • ID: {script.id}</span>
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEditScript('body', script)}
                                  className="text-gray-400 hover:text-white"
                                  title="Editar"
                                >
                                  <i className="ph ph-pencil-simple text-base"></i>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteScript('body', script.id)}
                                  className="text-rose-500 hover:text-rose-300"
                                  title="Excluir"
                                >
                                  <i className="ph ph-trash text-base"></i>
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Catálogo Feed Info Section always visible in any tab as a handy block at footer */}
            <div className="mt-8 p-6 bg-[#0a0a0a] border border-white/5 rounded-sm">
              <h4 className="font-oswald text-[#f22288] uppercase tracking-widest mb-2 flex items-center gap-2">
                <i className="ph ph-shopping-cart"></i> XML Feed URL para Anúncios & Catálogo
              </h4>
              <p className="text-sm font-barlow text-gray-400 mb-4">
                Use este link para sincronizar seus produtos com ferramentas de anúncios e catálogos (Meta Ads, Google Commerce Manager, TikTok Shop).
              </p>
              <div className="flex bg-black border border-white/10 p-3 items-center justify-between rounded-sm">
                <code className="text-xs text-[#f22288] break-all">{currentDomain}/api/feed/products.xml</code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`${currentDomain}/api/feed/products.xml`);
                    alert('URL do Feed Copiada!');
                  }}
                  className="ml-4 text-white hover:text-[#f22288] shrink-0 transition-all font-oswald text-xs flex items-center gap-2"
                >
                  <i className="ph ph-copy text-lg"></i> Copiar URL
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
