import React, { useState } from 'react';
import { PDVProdutosConsolidado } from '../../pages/pdv/tabs/PDVProdutosConsolidado';

export function AdminBarConfig({ onBack }: { onBack: () => void }) {
  const getTitle = () => {
    return 'Bar / Cardápio e Combos';
  };

  const getSubtitle = () => {
    return "Gerencie aqui os itens disponíveis de vendas.";
  };

  return (
    <div className="flex flex-col h-full w-full">
      <div className="flex flex-col md:flex-row pb-4 justify-between items-start md:items-center border-b border-white/10 mb-6 gap-4">
        <div>
           <div className="flex items-center gap-4">
               <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
               <div>
                  <h2 className="font-oswald text-3xl uppercase tracking-widest text-white">{getTitle()}</h2>
               </div>
           </div>
           <p className="text-gray-400 font-barlow text-sm mt-1">{getSubtitle()}</p>
        </div>
      </div>
      
      <div className="-mx-2 md:mx-0 overflow-x-auto flex-grow bg-black/40 border border-white/5 rounded-xl p-4 md:p-6 custom-scrollbar min-h-0">
         <PDVProdutosConsolidado readOnlyAddDelete={false} fixedGroup={null} onBack={() => {}} hideHeader={true} />
      </div>
    </div>
  );
}
