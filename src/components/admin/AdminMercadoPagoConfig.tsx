import React, { useState, useEffect } from 'react';

export function AdminMercadoPagoConfig({ onBack }: { onBack: () => void }) {
  const [formData, setFormData] = useState({
    publicKey: '',
    accessToken: '',
    clientId: '',
    clientSecret: '',
    splitCollectorId: '',
    splitFeePercentage: '0',
    adminFeePercentage: '3'
  });
  
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/admin/config/mercadopago');
      const data = await res.json();
      setStatus(data);
      if (data.config) {
        setFormData(data.config);
      }
    } catch(e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/config/mercadopago', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        alert("Configuração do Mercado Pago salva com sucesso!");
        fetchConfig();
      } else {
        alert("Erro ao salvar configuração.");
      }
    } catch(e) {
       alert("Erro de comunicação com o servidor.");
    } finally {
       setSaving(false);
    }
  };

  return (
    <div className="w-full">
      <div className="flex flex-col md:flex-row justify-between mb-8 pb-4 border-b border-white/10 gap-4">
        <div className="flex items-center gap-4">
           <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
           <h2 className="font-oswald text-3xl md:text-3xl text-white uppercase tracking-wide">Integração de Checkout</h2>
        </div>
      </div>

      <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8">
        <div className="mb-8">
           <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-2">Status Atual</h3>
           {loading ? (
             <div className="text-gray-500 font-barlow animate-pulse">Verificando configuração...</div>
           ) : status?.configured ? (
             <div className="bg-green-900/20 border border-green-500/30 text-green-400 p-4 font-barlow flex items-center gap-3">
               <i className="ph-fill ph-check-circle text-2xl"></i>
               <div>
                  <p className="font-bold">Checkout Pro Ativo</p>
                  <p className="text-sm opacity-80 mt-1">
                    Split configurado: {formData.splitCollectorId ? `${formData.splitFeePercentage}% para outra conta` : 'Não Configurado'}
                  </p>
               </div>
             </div>
           ) : (
             <div className="bg-red-900/20 border border-red-500/30 text-red-400 p-4 font-barlow flex items-center gap-3">
               <i className="ph-fill ph-warning-circle text-2xl"></i>
               <div>
                  <p className="font-bold">Não Configurado</p>
                  <p className="text-sm opacity-80 mt-1">Os pagamentos de ingressos não funcionarão no site até a configuração do Access Token.</p>
               </div>
             </div>
           )}
        </div>

        <form onSubmit={handleSave} className="flex flex-col gap-6 border-t border-white/10 pt-8">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="md:col-span-2">
                <h4 className="font-oswald text-lg uppercase tracking-widest text-white mb-4 border-b border-white/10 pb-2">Credenciais da Conta</h4>
             </div>

             <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Public Key</label>
                <input 
                  type="text" 
                  value={formData.publicKey}
                  onChange={e => setFormData({...formData, publicKey: e.target.value})}
                  placeholder="APP_USR-..."
                  required
                  className="w-full bg-black border border-white/20 p-4 text-white font-mono focus:border-[#ff4d00] outline-none"
                />
             </div>

             <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Access Token</label>
                <input 
                  type="text" 
                  value={formData.accessToken}
                  onChange={e => setFormData({...formData, accessToken: e.target.value})}
                  placeholder="APP_USR-..."
                  required
                  className="w-full bg-black border border-white/20 p-4 text-white font-mono focus:border-[#ff4d00] outline-none"
                />
             </div>

             <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Client ID</label>
                <input 
                  type="text" 
                  value={formData.clientId}
                  onChange={e => setFormData({...formData, clientId: e.target.value})}
                  className="w-full bg-black border border-white/20 p-4 text-white font-mono focus:border-[#ff4d00] outline-none"
                />
             </div>

             <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Client Secret</label>
                <input 
                  type="password" 
                  value={formData.clientSecret}
                  onChange={e => setFormData({...formData, clientSecret: e.target.value})}
                  className="w-full bg-black border border-white/20 p-4 text-white font-mono focus:border-[#ff4d00] outline-none"
                />
             </div>

             <div className="md:col-span-2 mt-6">
                <h4 className="font-oswald text-lg uppercase tracking-widest text-white mb-4 border-b border-white/10 pb-2 flex items-center gap-2">
                   Split Automático de Pagamento 
                   <span className="bg-[#ff4d00]/20 text-white text-xs font-oswald px-2 py-1 rounded">Opcional</span>
                </h4>
             </div>

             <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Collector ID (Conta Destino do Split)</label>
                <input 
                  type="text" 
                  value={formData.splitCollectorId}
                  onChange={e => setFormData({...formData, splitCollectorId: e.target.value})}
                  placeholder="ID da conta secundária"
                  className="w-full bg-black border border-white/20 p-4 text-white font-mono focus:border-[#ff4d00] outline-none"
                />
                <p className="text-xs text-gray-500 font-barlow mt-2">
                   Deixe em branco se não quiser usar divisão automática.
                </p>
             </div>

             <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Porcentagem (%) da Taxa (Marketplace Fee)</label>
                <input 
                  type="number" 
                  value={formData.splitFeePercentage}
                  onChange={e => setFormData({...formData, splitFeePercentage: e.target.value})}
                  min="0"
                  max="100"
                  className="w-full bg-black border border-white/20 p-4 text-white font-mono focus:border-[#ff4d00] outline-none"
                />
             </div>

             <div className="md:col-span-2 mt-6">
                <h4 className="font-oswald text-lg uppercase tracking-widest text-white mb-4 border-b border-white/10 pb-2">Taxas Administrativas do Site</h4>
             </div>
             <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Taxa Administrativa Geral (%)</label>
                <input 
                  type="number" 
                  value={formData.adminFeePercentage}
                  onChange={e => setFormData({...formData, adminFeePercentage: e.target.value})}
                  min="0"
                  step="0.01"
                  className="w-full bg-black border border-white/20 p-4 text-white font-mono focus:border-[#ff4d00] outline-none"
                />
                <p className="text-xs text-gray-500 font-barlow mt-2">
                   Essa taxa (ex: 3) é somada ao valor no momento do checkout e cobre seus custos com cartões/PIX.
                </p>
             </div>
           </div>
           
           <div className="flex justify-start mt-6">
             <button disabled={saving} className="bg-[#ff4d00] text-black px-8 py-3 font-oswald md:font-alfa font-bold uppercase tracking-widest hover:bg-white transition-colors disabled:opacity-50 flex items-center gap-2">
                {saving ? "Salvando..." : <><i className="ph ph-floppy-disk"></i> Salvar Conigurações Gerais</>}
             </button>
           </div>
        </form>
      </div>
    </div>
  );
}
