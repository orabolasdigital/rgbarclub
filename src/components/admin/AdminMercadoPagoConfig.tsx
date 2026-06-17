import React, { useState, useEffect } from 'react';

export function AdminMercadoPagoConfig({ onBack }: { onBack: () => void }) {
  const [formData, setFormData] = useState({
    publicKey: '',
    accessToken: '',
    clientId: '',
    clientSecret: '',
    splitCollectorId: '',
    splitFeePercentage: '0',
    adminFeePercentage: '3',
    splitMode: 'percentage',
    splitGoalAmount: '',
    splitAccumulatedAmount: '0'
  });
  
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showKeys, setShowKeys] = useState(false);
  const adminUsername = sessionStorage.getItem("adminUsername");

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
      {adminUsername !== "orabolas" && (
        <div className="absolute inset-0 z-50 bg-[#0A0A0A] bg-opacity-95 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center border-l border-white/5">
          <i className="ph-fill ph-lock-key text-6xl text-red-500 mb-6"></i>
          <h2 className="font-oswald text-3xl text-white uppercase tracking-widest mb-4">Acesso Negado</h2>
          <p className="text-gray-400 font-barlow max-w-md mx-auto mb-8">Esta seção requer privilégios de administrador geral do sistema (Conta Mestre). O seu usuário não possui permissão para visualizar, alterar ou gerenciar as credenciais do financeiro.</p>
          <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
        </div>
      )}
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
             <div className="md:col-span-2 flex justify-between items-end border-b border-white/10 pb-2">
                <h4 className="font-oswald text-lg uppercase tracking-widest text-white">Credenciais da Conta</h4>
                <button 
                  type="button"
                  onClick={() => setShowKeys(!showKeys)}
                  className="text-xs text-gray-400 hover:text-white uppercase tracking-widest font-oswald flex items-center gap-1"
                >
                  <i className={`ph ${showKeys ? 'ph-eye-slash' : 'ph-eye'}`}></i>
                  {showKeys ? 'Ocultar Chaves' : 'Mostrar Chaves'}
                </button>
             </div>

             <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Public Key</label>
                <input 
                  type={showKeys ? "text" : "password"} 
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
                  type={showKeys ? "text" : "password"} 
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
                  type={showKeys ? "text" : "password"} 
                  value={formData.clientId}
                  onChange={e => setFormData({...formData, clientId: e.target.value})}
                  className="w-full bg-black border border-white/20 p-4 text-white font-mono focus:border-[#ff4d00] outline-none"
                />
             </div>

             <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Client Secret</label>
                <input 
                  type={showKeys ? "text" : "password"} 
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

             <div className="md:col-span-2">
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Modalidade do Split</label>
                <div className="grid grid-cols-2 gap-4">
                  <button 
                    type="button"
                    onClick={() => setFormData({...formData, splitMode: 'percentage'})}
                    className={`p-4 border text-left flex flex-col transition-all ${formData.splitMode === 'percentage' ? 'border-[#ff4d00] bg-[#ff4d00]/10' : 'border-white/10 hover:border-white/30 bg-black'}`}
                  >
                    <span className="font-oswald uppercase tracking-widest text-white mb-1"><i className="ph ph-percent mr-2"></i>Porcentagem Fixa</span>
                    <span className="font-barlow text-sm text-gray-500">Descontato indefinidamente</span>
                  </button>
                  <button 
                    type="button"
                    onClick={() => setFormData({...formData, splitMode: 'percentage_with_goal'})}
                    className={`p-4 border text-left flex flex-col transition-all ${formData.splitMode === 'percentage_with_goal' ? 'border-[#ff4d00] bg-[#ff4d00]/10' : 'border-white/10 hover:border-white/30 bg-black'}`}
                  >
                    <span className="font-oswald uppercase tracking-widest text-white mb-1"><i className="ph ph-target mr-2"></i>Porcentagem com Meta de Valor</span>
                    <span className="font-barlow text-sm text-gray-500">Encerra o split ao atingir a meta</span>
                  </button>
                </div>
             </div>

             <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Porcentagem (%) da Taxa de Repasse</label>
                <input 
                  type="number" 
                  value={formData.splitFeePercentage}
                  onChange={e => setFormData({...formData, splitFeePercentage: e.target.value})}
                  min="0"
                  max="100"
                  className="w-full bg-black border border-white/20 p-4 text-white font-mono focus:border-[#ff4d00] outline-none"
                />
             </div>

             {formData.splitMode === 'percentage_with_goal' && (
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 bg-white/5 p-6 border border-white/10 rounded">
                  <div>
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2 text-rg-orange">Valor da Meta Total (R$)</label>
                    <input 
                      type="number" 
                      value={formData.splitGoalAmount}
                      onChange={e => setFormData({...formData, splitGoalAmount: e.target.value})}
                      min="0"
                      placeholder="Ex: 7000"
                      className="w-full bg-black border border-[#ff4d00]/50 p-4 text-[#ff4d00] font-mono focus:border-[#ff4d00] outline-none text-xl"
                    />
                    <p className="text-xs text-gray-500 font-barlow mt-2">
                       Quando os repasses atingirem este valor, o split automático deixará de realizar cobranças.
                    </p>
                  </div>
                  <div>
                    <div className="flex flex-col items-start justify-center h-full">
                       <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Acumulado Até o Momento</label>
                       <div className="font-oswald text-3xl text-white">R$ {Number(formData.splitAccumulatedAmount || 0).toFixed(2).replace('.', ',')}</div>
                       {formData.splitGoalAmount && Number(formData.splitGoalAmount) > 0 && (
                         <div className="w-full bg-black h-2 mt-4 rounded-full overflow-hidden">
                           <div 
                             className="h-full bg-[#ff4d00]" 
                             style={{width: `${Math.min(100, (Number(formData.splitAccumulatedAmount || 0) / Number(formData.splitGoalAmount)) * 100)}%`}}
                           ></div>
                         </div>
                       )}
                    </div>
                  </div>
                </div>
             )}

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
                {saving ? "Salvando..." : <><i className="ph ph-floppy-disk"></i> Salvar Configurações Gerais</>}
             </button>
           </div>
        </form>
      </div>
    </div>
  );
}
