import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { PDVProdutosConsolidado } from '../../pages/pdv/tabs/PDVProdutosConsolidado';

export function AdminToysConfig({ onBack, isStore = false, hideHeader = false }: { onBack: () => void, isStore?: boolean, hideHeader?: boolean }) {
  const DOC_ID = isStore ? 'store-config' : 'toys-config';
  const title = isStore ? 'Loja de Roupas' : 'Toys (Acessórios)';
  const description = isStore ? 'Ative e desative a página da loja no site oficial.' : 'Gerencie o acervo de acessórios e ative/desative a página.';

  const [active, setActive] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const docRef = doc(db, 'system_settings', DOC_ID);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setActive(data.active !== false); // default true if not set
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
    setSaving(true);
    try {
      await setDoc(doc(db, 'system_settings', DOC_ID), { active }, { merge: true });
      alert('Configuração de Toys salva com sucesso!');
    } catch (error) {
      console.error(error);
      alert('Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-white p-6">Carregando...</div>;

  return (
    <div className="flex flex-col h-full w-full">
      {!hideHeader && (
        <div className="flex flex-col md:flex-row pb-4 justify-between items-start md:items-center border-b border-white/10 mb-6 gap-4">
          <div>
             <div className="flex items-center gap-4">
                 <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
                 <div>
                    <h2 className="font-oswald text-3xl uppercase tracking-widest text-white">{title}</h2>
                 </div>
             </div>
             <p className="text-gray-400 font-barlow text-sm mt-1">{description}</p>
          </div>
          <div className="flex items-center gap-6 bg-[#0a0a0a] border border-white/10 p-3 text-sm font-barlow">
             <div className="flex items-center gap-2">
                <label className="text-white uppercase tracking-widest font-oswald text-xs">Página Ativada no Site:</label>
                <button 
                   onClick={() => setActive(!active)}
                   className={`w-12 h-6 rounded-full p-1 transition-colors flex items-center ${active ? 'bg-[#ff4d00]' : 'bg-gray-600'}`}
                >
                    <div className={`w-4 h-4 bg-white rounded-full transition-transform ${active ? 'translate-x-6' : 'translate-x-0'}`}></div>
                </button>
             </div>
             <button onClick={handleSaveConfig} disabled={saving} className="btn-primary py-2 px-4 shadow-[0_0_15px_rgba(255,77,0,0.3)]">
                {saving ? 'Salvando...' : 'Salvar Configuração'}
             </button>
          </div>
        </div>
      )}
      
      {hideHeader && (
         <div className="flex items-center justify-between gap-6 bg-[#0a0a0a] border border-white/10 p-4 mb-4 rounded text-sm font-barlow">
            <div className="flex flex-col">
               <h3 className="font-oswald text-[#ff4d00] uppercase tracking-widest text-lg">{title}</h3>
               <p className="text-gray-400">{description}</p>
            </div>
            <div className="flex items-center gap-6">
               <div className="flex items-center gap-2">
                  <label className="text-white uppercase tracking-widest font-oswald text-xs">Página Ativada no Site:</label>
                  <button 
                     onClick={() => setActive(!active)}
                     className={`w-12 h-6 rounded-full p-1 transition-colors flex items-center ${active ? 'bg-[#ff4d00]' : 'bg-gray-600'}`}
                  >
                      <div className={`w-4 h-4 bg-white rounded-full transition-transform ${active ? 'translate-x-6' : 'translate-x-0'}`}></div>
                  </button>
               </div>
               <button onClick={handleSaveConfig} disabled={saving} className="bg-black border border-[#ff4d00]/50 text-[#ff4d00] hover:bg-white hover:text-black hover:border-white font-oswald uppercase text-xs tracking-widest py-2 px-4 transition-colors">
                  {saving ? 'Salvando...' : 'Salvar'}
               </button>
            </div>
         </div>
      )}
      <div className="-mx-2 md:mx-0 flex-grow bg-black/40 border border-white/5 rounded-xl p-2 md:p-6 mt-4">
        <PDVProdutosConsolidado readOnlyAddDelete={false} fixedGroup={isStore ? '/loja' : '/toys'} onBack={() => {}} hideHeader={true} />
      </div>
    </div>
  );
}
