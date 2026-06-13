import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export function AdminTrackingConfig({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState({
    googleAnalytics: '',
    googleTagManager: '',
    metaPixel: '',
    tiktokPixel: '',
    twitterPixel: '',
    customHeadCode: '',
    customBodyCode: '',
    googleVerification: '',
    metaVerification: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const docRef = doc(db, 'settings', 'tracking');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setData((prev) => ({ ...prev, ...docSnap.data() }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'tracking'), data);
      alert('Configurações de Tracking salvas com sucesso!');
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar as configurações.');
    } finally {
      setSaving(false);
    }
  };

  const currentDomain = window.location.origin;

  return (
    <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 pb-4 border-b border-white/10 gap-4">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
          <h2 className="font-oswald text-3xl uppercase tracking-widest text-white">Vinculações</h2>
        </div>
        <p className="font-barlow text-sm text-gray-400">Integrações de Pixels, Analytics e Catálogos de Loja.</p>
      </div>

      {loading ? (
         <div className="text-center py-12 text-[#ff4d00] font-oswald tracking-widest uppercase animate-pulse">Carregando...</div>
      ) : (
        <form onSubmit={handleSave} className="space-y-10">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             {/* GOOGLE E META */}
             <div className="space-y-6">
                <h3 className="font-oswald text-xl uppercase tracking-widest text-white border-b border-white/10 pb-2">Pixels Oficiais</h3>
                
                <div>
                   <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Google Analytics (G-XXXXX)</label>
                   <input type="text" value={data.googleAnalytics || ''} onChange={e => setData({...data, googleAnalytics: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none transition-colors" placeholder="Ex: G-123456789" />
                </div>
                
                <div>
                   <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Google Tag Manager (GTM-XXXXX)</label>
                   <input type="text" value={data.googleTagManager || ''} onChange={e => setData({...data, googleTagManager: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none transition-colors" placeholder="Ex: GTM-ABCDEFG" />
                </div>

                <div>
                   <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Meta Pixel ID (Facebook/Instagram)</label>
                   <input type="text" value={data.metaPixel || ''} onChange={e => setData({...data, metaPixel: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none transition-colors" placeholder="Ex: 123456789012345" />
                </div>

                <div>
                   <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">TikTok Pixel ID</label>
                   <input type="text" value={data.tiktokPixel || ''} onChange={e => setData({...data, tiktokPixel: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none transition-colors" placeholder="Ex: CD12345ABCD..." />
                </div>

                <div>
                   <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Twitter/X Pixel ID</label>
                   <input type="text" value={data.twitterPixel || ''} onChange={e => setData({...data, twitterPixel: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none transition-colors" placeholder="Ex: a1b2c" />
                </div>
             </div>

             {/* VERIFICAÇÕES */}
             <div className="space-y-6">
                <h3 className="font-oswald text-xl uppercase tracking-widest text-white border-b border-white/10 pb-2">Verificação de Domínio</h3>
                
                <div>
                   <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Meta Domain Verification</label>
                   <p className="text-xs text-gray-500 mb-2 font-barlow">Insira o código do Meta para verificar seu domínio. Ex: &lt;meta name="facebook-domain-verification" content="..." /&gt;</p>
                   <input type="text" value={data.metaVerification || ''} onChange={e => setData({...data, metaVerification: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none transition-colors font-mono text-xs" />
                </div>

                <div>
                   <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Google Site Verification</label>
                   <input type="text" value={data.googleVerification || ''} onChange={e => setData({...data, googleVerification: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none transition-colors font-mono text-xs" />
                </div>

                <div className="mt-8 p-4 bg-[#ff4d00]/10 border border-[#ff4d00]/30 rounded">
                   <h4 className="font-oswald text-[#ff4d00] uppercase tracking-widest mb-2 flex items-center gap-2">
                     <i className="ph ph-shopping-cart"></i> Catálogo de Produtos (XML)
                   </h4>
                   <p className="text-sm font-barlow text-gray-300 mb-4">
                     Para exibir seus produtos no Google Shopping, Instagram Loja e TikTok Shop, copie a URL do catálogo abaixo e cole no seu gerenciador. Ela é gerada automaticamente.
                   </p>
                   <div className="flex bg-black border border-[#ff4d00]/50 p-3 items-center justify-between">
                     <code className="text-xs text-[#ff4d00] break-all">{currentDomain}/api/feed/products.xml</code>
                     <button type="button" onClick={() => {
                        navigator.clipboard.writeText(`${currentDomain}/api/feed/products.xml`);
                        alert("URL do Feed Copiada!");
                     }} className="ml-4 text-white hover:text-[#ff4d00] shrink-0">
                       <i className="ph ph-copy text-xl"></i>
                     </button>
                   </div>
                </div>
             </div>
          </div>

          <div className="space-y-6">
             <h3 className="font-oswald text-xl uppercase tracking-widest text-white border-b border-white/10 pb-2">Scripts Customizados Avançados</h3>
             <p className="text-xs text-gray-500 mb-2 font-barlow">Aviso: Insira tag inteira (&lt;script&gt;). Inserir código incorreto pode quebrar a loja.</p>

             <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Scripts no &lt;HEAD&gt;</label>
                <textarea rows={6} value={data.customHeadCode || ''} onChange={e => setData({...data, customHeadCode: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none transition-colors font-mono text-sm leading-tight" placeholder="<script>...</script>"></textarea>
             </div>

             <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Scripts no final do &lt;BODY&gt;</label>
                <textarea rows={6} value={data.customBodyCode || ''} onChange={e => setData({...data, customBodyCode: e.target.value})} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none transition-colors font-mono text-sm leading-tight" placeholder="<script>...</script>"></textarea>
             </div>
          </div>

          <div className="flex justify-end pt-6 border-t border-white/10">
             <button type="submit" disabled={saving} className="bg-[#ff4d00] text-black px-8 py-4 font-oswald uppercase tracking-widest hover:bg-white transition-colors flex items-center gap-2 rounded hover:shadow-[0_0_15px_rgba(20,184,166,0.6)]">
                {saving ? (
                  <><i className="ph ph-spinner animate-spin"></i> SALVANDO...</>
                ) : (
                  <><i className="ph ph-floppy-disk"></i> SALVAR CONFIGURAÇÕES</>
                )}
             </button>
          </div>
        </form>
      )}
    </div>
  );
}
