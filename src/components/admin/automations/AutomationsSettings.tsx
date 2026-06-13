import React, { useState } from 'react';

export function AutomationsSettings() {
  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 max-w-4xl">
      <div className="bg-[#0A0A0A] border border-white/10 p-6">
        <h3 className="font-oswald uppercase text-[#ff4d00] tracking-widest mb-2 border-b border-white/10 pb-2">
          Remetente Principal
        </h3>
        <p className="text-sm text-gray-400 mb-6 font-barlow">
          Configure a conta de e-mail (Gmail/Google Workspace) que fará os disparos automatizados.
        </p>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Nome do Remetente</label>
              <input type="text" className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow" placeholder="RG Bar Club" defaultValue="RG Bar Club" />
            </div>
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">E-mail Remetente</label>
              <input type="email" className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow" placeholder="rgbarclub33@gmail.com" defaultValue="rgbarclub33@gmail.com" />
            </div>
          </div>
          <div>
            <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Tipo de Conta</label>
            <select className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow">
              <option value="workspace">Google Workspace / Gmail Api</option>
              <option value="smtp">SMTP Personalizado</option>
            </select>
          </div>
          <div className="flex gap-4 pt-4 border-t border-white/5">
            <button className="bg-[#ff4d00] text-black px-6 py-2 font-oswald tracking-widest uppercase text-sm hover:bg-white transition-colors">
               Atestar Conexão
            </button>
            <button className="border border-white/20 px-6 py-2 font-oswald tracking-widest uppercase text-sm hover:bg-white/10 transition-colors">
               Enviar Teste
            </button>
          </div>
        </div>
      </div>

      <div className="bg-[#0A0A0A] border border-white/10 p-6">
        <h3 className="font-oswald uppercase text-[#ff4d00] tracking-widest mb-2 border-b border-white/10 pb-2">
          E-mail Secundário / Cópias Internas
        </h3>
        <div className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Nome Interno</label>
              <input type="text" className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow" placeholder="Admin/Sócio" />
            </div>
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">E-mail de Cópia</label>
              <input type="email" className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow" placeholder="admin@rgbarclub.com" />
            </div>
          </div>
          
          <div className="flex items-center gap-3">
             <input type="checkbox" id="cc_enable" className="w-4 h-4 accent-[#ff4d00]" defaultChecked />
             <label htmlFor="cc_enable" className="text-sm text-gray-300">Ativar cópia automática padrão para todos os fluxos configurados (como CCO)</label>
          </div>
        </div>
      </div>

      <div className="bg-[#0A0A0A] border border-white/10 p-6">
        <h3 className="font-oswald uppercase text-[#ff4d00] tracking-widest mb-2 border-b border-white/10 pb-2">
          Controle de Prazos e Limites (Anti-Spam)
        </h3>
        <p className="text-sm text-gray-400 mb-6 font-barlow">
          Mantenha a segurança da sua conta e evite bloqueios configurando limites diários.
        </p>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Limite Diário (Máx)</label>
              <input type="number" className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow" defaultValue="500" />
            </div>
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Limite Alerta Seguro</label>
              <input type="number" className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow" defaultValue="450" />
            </div>
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Intervalo Mín. (segundos)</label>
              <input type="number" className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow" defaultValue="2" />
            </div>
          </div>

          <div className="space-y-2 pt-2">
             <div className="flex items-center gap-3">
                <input type="checkbox" id="limit_pause" className="w-4 h-4 accent-[#ff4d00]" defaultChecked />
                <label htmlFor="limit_pause" className="text-sm text-gray-300">Pausar envios e manter na fila ao atingir limite seguro (Evita bloqueio do Gmail)</label>
             </div>
             <div className="flex items-center gap-3">
                <input type="checkbox" id="limit_alert" className="w-4 h-4 accent-[#ff4d00]" defaultChecked />
                <label htmlFor="limit_alert" className="text-sm text-gray-300">Enviar aviso para cópia interna ao atingir 80% do limite de disparo</label>
             </div>
          </div>
        </div>
      </div>
      
      <div className="flex justify-end pt-4">
         <button className="bg-[#ff4d00] text-black px-8 py-3 font-oswald tracking-widest uppercase hover:bg-white transition-colors">
            Salvar Configurações Gerais
         </button>
      </div>

    </div>
  );
}
