import React, { useState } from 'react';
import { AdminToysConfig } from './AdminToysConfig';

export function AdminProdutosConfig({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'loja' | 'toys'>('loja');

  return (
    <div className="flex flex-col h-full w-full">
      <div className="flex flex-col md:flex-row pb-4 justify-between items-start md:items-center border-b border-white/10 mb-6 gap-4">
        <div>
           <div className="flex items-center gap-4">
               <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
               <div>
                  <h2 className="font-oswald text-3xl uppercase tracking-widest text-white">Produtos</h2>
               </div>
           </div>
           <p className="text-gray-400 font-barlow text-sm mt-1">Gerencie a Loja Oficial e o catálogo de Toys.</p>
        </div>
        <div className="flex items-center flex-wrap gap-4">
           <div className="flex items-center bg-black/50 p-1 border border-white/10 rounded overflow-hidden">
              <button 
                 onClick={() => setActiveTab('loja')}
                 className={`px-4 py-2 font-oswald text-xs uppercase tracking-widest transition-colors ${activeTab === 'loja' ? 'bg-[#ff4d00] text-black font-bold' : 'text-gray-400 hover:text-white'}`}
              >
                  LOJA
              </button>
              <button 
                 onClick={() => setActiveTab('toys')}
                 className={`px-4 py-2 font-oswald text-xs uppercase tracking-widest transition-colors ${activeTab === 'toys' ? 'bg-[#ff4d00] text-black font-bold' : 'text-gray-400 hover:text-white'}`}
              >
                  TOYS
              </button>
           </div>
        </div>
      </div>
      
      <div className="-mx-2 md:mx-0 overflow-x-auto flex-grow rounded-xl p-0 md:p-2 custom-scrollbar min-h-0">
          {activeTab === 'loja' && (
             <AdminToysConfig isStore={true} onBack={() => {}} hideHeader={true} />
          )}
          {activeTab === 'toys' && (
             <AdminToysConfig isStore={false} onBack={() => {}} hideHeader={true} />
          )}
      </div>
    </div>
  );
}
