import React, { useState } from 'react';
import { PDVProdutosConsolidado } from '../../pages/pdv/tabs/PDVProdutosConsolidado';
import { Tabs } from '../ui/Tabs';
import { AdminHeader } from './ui/AdminHeader';

export function AdminBarConfig({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'todos' | 'cardapio' | 'combos' | 'toys'>('todos');

  return (
    <div className="flex flex-col h-full w-full">
      <AdminHeader title="Produtos Bar" onBack={onBack} />

      <div className="mb-6 shrink-0 custom-scrollbar pb-2">
         <Tabs 
            activeTab={activeTab} 
            onChange={(val) => setActiveTab(val as any)} 
            tabs={[
              { id: 'todos', label: 'TODOS' },
              { id: 'cardapio', label: 'CARDÁPIO' },
              { id: 'combos', label: 'COMBOS E AUTORAIS' },
              { id: 'toys', label: 'TOYS E VESTUÁRIO' }
            ]}
         />
      </div>
      
      <div className="-mx-2 md:mx-0 overflow-x-auto flex-grow bg-black/40 border border-white/5 rounded-xl p-4 md:p-6 custom-scrollbar min-h-0">
          {activeTab === 'todos' && (
             <PDVProdutosConsolidado readOnlyAddDelete={false} fixedGroup={null} onBack={() => {}} hideHeader={true} />
          )}
          {activeTab === 'cardapio' && (
             <PDVProdutosConsolidado readOnlyAddDelete={false} fixedGroup="/cardápio" onBack={() => {}} hideHeader={true} />
          )}
          {activeTab === 'combos' && (
             <PDVProdutosConsolidado readOnlyAddDelete={false} fixedGroup="/combos" onBack={() => {}} hideHeader={true} />
          )}
          {activeTab === 'toys' && (
             <PDVProdutosConsolidado readOnlyAddDelete={false} fixedGroup="/toys" onBack={() => {}} hideHeader={true} />
          )}
      </div>
    </div>
  );
}
