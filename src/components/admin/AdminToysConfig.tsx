import React, { useState, useEffect, useRef } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { PDVProdutosConsolidado } from '../../pages/pdv/tabs/PDVProdutosConsolidado';
import { AdminHeader } from './ui/AdminHeader';
import { ImageInput } from './ImageInput';
import { MagnifyingGlass, Plus, DownloadSimple, UploadSimple, FloppyDisk, Funnel } from '@phosphor-icons/react';

export function AdminToysConfig({ onBack, isStore = false, hideHeader = false }: { onBack: () => void, isStore?: boolean, hideHeader?: boolean }) {
  const DOC_ID = isStore ? 'store-config' : 'toys-config';
  const title = isStore ? 'Produtos Loja' : 'Toys (Acessórios)';
  const description = isStore ? 'Ative e desative a página da loja no site oficial.' : 'Gerencie o acervo de acessórios e ative/desative a página.';

  const [active, setActive] = useState<boolean>(true);
  const [config, setConfig] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [configSaving, setConfigSaving] = useState(false);

  // Lifted search & actions states
  const [busca, setBusca] = useState('');
  const [filterTag, setFilterTag] = useState('');
  const [categorias, setCategorias] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showTagDropdown, setShowTagDropdown] = useState(false);

  const consolidadoRef = useRef<any>(null);

  const handleStateChange = (state: { saving: boolean; isSaved: boolean; categoriasMenu: string[] }) => {
    setSaving(state.saving);
    setIsSaved(state.isSaved);
    setCategorias(state.categoriasMenu || []);
  };

  useEffect(() => {
    async function loadData() {
      try {
        const docRef = doc(db, 'system_settings', DOC_ID);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setActive(data.active !== false); // default true if not set
          setConfig(data);
        } else {
          setActive(true);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSaveConfig = async () => {
    setConfigSaving(true);
    try {
      if (!isStore) {
        await setDoc(doc(db, 'system_settings', DOC_ID), { 
            active,
            seoTitle: config.seoTitle || '',
            seoDescription: config.seoDescription || '',
            seoKeywords: config.seoKeywords || '',
            seoImage: config.seoImage || '',
            ogTitle: config.ogTitle || '',
            ogDescription: config.ogDescription || ''
        }, { merge: true });
        alert('Configuração de Toys salva com sucesso!');
      } else {
        alert('Configurações salvas!');
      }
    } catch (error) {
      console.error(error);
      alert('Erro ao salvar.');
    } finally {
      setConfigSaving(false);
    }
  };

  if (loading) return <div className="text-white p-6">Carregando...</div>;

  return (
    <div className="flex flex-col h-full w-full">
      {!hideHeader && (
        <AdminHeader title={title} onBack={onBack} onSave={!isStore ? handleSaveConfig : undefined} saving={configSaving}>
             {!isStore && (
              <div className="flex items-center gap-2 mr-4">
                  <label className="text-white uppercase tracking-widest font-oswald text-xs">Página Ativada no Site:</label>
                  <button 
                     onClick={() => setActive(!active)}
                     className={`w-12 h-6 rounded-full p-1 transition-colors flex items-center ${active ? 'bg-[#ff4d00]' : 'bg-gray-600'}`}
                  >
                      <div className={`w-4 h-4 bg-white rounded-full transition-transform ${active ? 'translate-x-6' : 'translate-x-0'}`}></div>
                  </button>
              </div>
             )}
         </AdminHeader>
      )}
      
      {hideHeader && (
         <div className="flex items-center justify-between gap-6 bg-[#0a0a0a] border border-white/10 p-4 mb-4 rounded text-sm font-barlow shrink-0">
            <div className="flex flex-col">
               <h3 className="font-oswald text-[#ff4d00] uppercase tracking-widest text-lg">{title}</h3>
               <p className="text-gray-400 text-xs">{description}</p>
            </div>
            <div className="flex items-center gap-6">
               {!isStore && (
                <div className="flex items-center gap-2">
                   <label className="text-white uppercase tracking-widest font-oswald text-xs">Página Ativada no Site:</label>
                   <button 
                      onClick={() => setActive(!active)}
                      className={`w-12 h-6 rounded-full p-1 transition-colors flex items-center ${active ? 'bg-[#ff4d00]' : 'bg-gray-600'}`}
                   >
                       <div className={`w-4 h-4 bg-white rounded-full transition-transform ${active ? 'translate-x-6' : 'translate-x-0'}`}></div>
                   </button>
                </div>
               )}
               {!isStore && (
                <button onClick={handleSaveConfig} disabled={configSaving} className="bg-black border border-[#ff4d00]/50 text-[#ff4d00] hover:bg-white hover:text-black hover:border-white font-oswald uppercase text-xs tracking-widest py-2 px-4 transition-colors font-bold cursor-pointer">
                   {configSaving ? 'Salvando...' : 'Salvar'}
                </button>
               )}
            </div>
         </div>
      )}

      {(!hideHeader || isStore) && (
      <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6 mx-6 mt-6">
         <h3 className="font-oswald text-xl uppercase tracking-widest text-[#ff4d00] mb-4">SEO e Compartilhamento Social ({title})</h3>
         <div className="space-y-4">
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Página (SEO)</label>
               <input type="text" value={config.seoTitle || ''} onChange={e => setConfig({...config, seoTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" placeholder={`${title} | RG Bar Club`} />
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição da Página (SEO)</label>
               <textarea value={config.seoDescription || ''} onChange={e => setConfig({...config, seoDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"></textarea>
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Palavras-chave (SEO)</label>
               <input type="text" value={config.seoKeywords || ''} onChange={e => setConfig({...config, seoKeywords: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" />
               </div>
               <div>
                  <label className="flex items-center space-x-3 cursor-pointer mt-4">
                     <input type="checkbox" checked={config.seoNoindex || false} onChange={e => setConfig({...config, seoNoindex: e.target.checked})} className="form-checkbox h-5 w-5 text-[#ff4d00] bg-black border-white/20" />
                     <span className="font-oswald text-gray-400 uppercase tracking-widest text-sm">Ocultar dos motores de busca (NoIndex)</span>
                  </label>
            </div>
            <div className="pt-4 border-t border-white/10">
               <h4 className="font-oswald text-lg text-white mb-4">Open Graph (Facebook, WhatsApp, Twitter)</h4>
               <div className="space-y-4">
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título de Compartilhamento (OG Title)</label>
                     <input type="text" value={config.ogTitle || ''} onChange={e => setConfig({...config, ogTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" placeholder="Opcional. Se vazio, usará o título SEO." />
                  </div>
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição de Compartilhamento (OG Description)</label>
                     <textarea value={config.ogDescription || ''} onChange={e => setConfig({...config, ogDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm" placeholder="Opcional. Se vazio, usará a descrição SEO."></textarea>
                  </div>
                  <div>
                     <ImageInput value={config.seoImage || ''} onChange={(url: string) => setConfig({...config, seoImage: url})} folder="SEO" label="Thumbnail de Compartilhamento (OG Image - 1200x630px)" />
                  </div>
               </div>
            </div>
         </div>
      </div>
      )}

      {/* ACTIONS BAR */}
      <div className="flex flex-col gap-4 mb-6 shrink-0 bg-white/5 p-4 rounded border border-white/10 mt-6 mx-6">
         <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* SEARCH BAR (Buscar) */}
            <div className="w-full lg:w-80 relative shrink-0">
               <input 
                  type="text" 
                  placeholder="Buscar por código, nome, categoria..." 
                  value={busca} 
                  onChange={(e) => setBusca(e.target.value)}
                  className="w-full bg-[#111] border border-white/10 p-3 pl-10 rounded outline-none text-white focus:border-[#ff4d00] font-barlow text-sm"
               />
               <MagnifyingGlass size={20} className="absolute left-3 top-3.5 text-gray-400" />
            </div>

            {/* ACTION BUTTONS (Novo Item | Importar | Exportar | Filtrar Tag | Salvar Alterações) */}
            <div className="flex flex-wrap items-center gap-2 lg:justify-end w-full">
               <button 
                  onClick={() => consolidadoRef.current?.handleAddField()} 
                  className="flex-1 lg:flex-none justify-center items-center gap-2 bg-black text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black border border-[#ff4d00] px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer font-bold animate-pulse hover:animate-none flex whitespace-nowrap"
               >
                  <Plus size={16} /> Novo Item
               </button>

               <button 
                  onClick={() => consolidadoRef.current?.triggerFileInput()} 
                  className="flex-1 lg:flex-none justify-center items-center gap-2 bg-[#111] text-gray-400 border border-white/10 hover:text-white hover:border-white px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer font-bold flex whitespace-nowrap"
               >
                  <UploadSimple size={16} /> Importar CSV
               </button>

               <button 
                  onClick={() => consolidadoRef.current?.exportCSV()} 
                  className="flex-1 lg:flex-none justify-center items-center gap-2 bg-[#111] text-gray-400 border border-white/10 hover:text-white hover:border-white px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer font-bold flex whitespace-nowrap"
               >
                  <DownloadSimple size={16} /> Exportar CSV
               </button>

               {/* TAGS FILTER DROPDOWN */}
               <div className="relative flex-1 lg:flex-none">
                  <button
                     onClick={() => setShowTagDropdown(!showTagDropdown)}
                     className={`flex w-full justify-center items-center gap-2 border px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer font-bold whitespace-nowrap ${filterTag ? 'bg-[#ff4d00]/20 text-[#ff4d00] border-[#ff4d00]' : 'bg-[#111] text-gray-400 border-white/10 hover:text-white hover:border-white'}`}
                  >
                     <Funnel size={16} /> {filterTag || 'Filtrar Tag'}
                  </button>
                  
                  {showTagDropdown && (
                     <div className="absolute top-full left-0 right-0 lg:left-auto lg:right-0 mt-2 w-full lg:w-[220px] bg-[#111] border border-white/10 rounded shadow-xl z-50 p-4">
                        <div className="flex justify-between items-center mb-4">
                           <span className="font-oswald text-white uppercase tracking-widest text-xs">Filtrar por Categoria</span>
                           <button onClick={() => setShowTagDropdown(false)} className="text-gray-400 hover:text-white"><i className="ph ph-x"></i></button>
                        </div>

                        <div className="space-y-1 max-h-[250px] overflow-y-auto pr-1 custom-scrollbar">
                           <button 
                              onClick={() => { setFilterTag(''); setShowTagDropdown(false); }}
                              className={`w-full text-left px-3 py-1.5 text-xs font-oswald tracking-widest uppercase rounded transition-colors ${!filterTag ? 'bg-[#ff4d00]/20 text-[#ff4d00]' : 'text-gray-300 hover:bg-white/5'}`}
                           >
                              Todas
                           </button>
                           {categorias.map(tag => (
                              <button 
                                 key={tag}
                                 onClick={() => { setFilterTag(tag); setShowTagDropdown(false); }}
                                 className={`w-full text-left px-3 py-1.5 text-xs font-oswald tracking-widest uppercase rounded transition-colors ${filterTag === tag ? 'bg-[#ff4d00]/20 text-[#ff4d00]' : 'text-gray-300 hover:bg-white/5'}`}
                              >
                                 {tag}
                              </button>
                           ))}
                        </div>
                     </div>
                  )}
               </div>

               {/* SALVAR BASE */}
               <button 
                  onClick={() => consolidadoRef.current?.saveAll()} 
                  disabled={saving} 
                  className={`w-full lg:w-auto flex justify-center items-center gap-2 px-6 py-2 font-oswald font-bold tracking-widest uppercase text-xs transition-colors shadow-lg cursor-pointer whitespace-nowrap mt-2 lg:mt-0 ${isSaved ? 'text-white bg-green-600 font-bold' : 'text-black bg-[#ff4d00] hover:bg-white font-bold'} disabled:opacity-50`}
               >
                  <FloppyDisk size={16} /> {saving ? 'Salvando...' : isSaved ? 'Salvo!' : 'Salvar Alterações'}
               </button>
            </div>
         </div>
      </div>
      
      <div className="-mx-2 md:mx-0 flex-grow bg-black/40 border border-white/5 rounded-xl p-2 md:p-6 mt-2 overflow-x-auto custom-scrollbar">
         <PDVProdutosConsolidado 
            ref={consolidadoRef}
            readOnlyAddDelete={false} 
            fixedGroup={isStore ? '/loja' : '/toys'} 
            onBack={() => {}} 
            hideHeader={true} 
            hideActionsInternal={true}
            externalBusca={busca}
            externalFilterTag={filterTag}
            onStateChange={handleStateChange}
            useSidePanelEdit={true}
         />
      </div>
    </div>
  );
}
