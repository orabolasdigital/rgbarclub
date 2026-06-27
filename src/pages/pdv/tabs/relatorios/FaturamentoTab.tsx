import React, { useMemo } from 'react';
import { TabProps } from './types';
import { FileCsv } from '@phosphor-icons/react';

import { parseDateAny } from '../../../../utils/dateUtils';

export function FaturamentoTab({ data }: TabProps) {
  
  const aggrList = useMemo(() => {
    const aggr: Record<string, { count: number; fat: number }> = {};
    
    const getComandaDateStr = (c: any) => c.dataPagamento || c.dataFechamento || c.dataHora || c.createdAt || c.updatedAt;
    const getCompraDateStr = (c: any) => c.dataHora || c.dataCompra || c.createdAt || c.timestamp;

    data.comandas.forEach(c => {
       if (c.status === 'paga' || c.status === 'fechada') {
         const key = parseDateAny(getComandaDateStr(c)).toLocaleDateString('pt-BR');
         if(!aggr[key]) aggr[key] = { fat: 0, count: 0 };
         aggr[key].fat += (c.totalPago || c.total || 0);
         aggr[key].count += 1;
       }
    });

    data.compras.forEach(c => {
       if (c.statusPagamento === 'approved' || c.status === 'approved' || c.statusPagamento === 'confirmed') {
         const key = parseDateAny(getCompraDateStr(c)).toLocaleDateString('pt-BR');
         if(!aggr[key]) aggr[key] = { fat: 0, count: 0 };
         aggr[key].fat += (c.totalAmount || c.total || c.price || c.valor || 0);
         aggr[key].count += 1;
       }
    });

    return Object.entries(aggr)
      .map(([periodo, v]) => ({ periodo, ...v }))
      .sort((a,b) => parseDateAny(b.periodo.split('/').reverse().join('-')).getTime() - parseDateAny(a.periodo.split('/').reverse().join('-')).getTime());
  }, [data.comandas]);

  const handleExport = () => {
      let csv="DATA;QTD VENDAS;FATURAMENTO BRUTO\n";
      aggrList.forEach(s => csv+=`${s.periodo};${s.count};${s.fat}\n`);
      const blob = new Blob([csv], {type: 'text/csv'});
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'faturamento_simplificado.csv'; a.click();
  };

  return (
    <div className="flex flex-col gap-6 font-barlow animate-in fade-in">
       <div className="flex justify-end">
          <button onClick={handleExport} className="bg-rg-orange hover:bg-white text-black font-oswald tracking-widest text-sm px-4 py-2 rounded uppercase font-bold transition-colors flex items-center gap-2">
             <FileCsv size={18} /> Exportar CSV
          </button>
       </div>

       <div className="bg-[#111] border border-white/10 rounded overflow-hidden">
          <div className="max-h-[70vh] overflow-y-auto custom-scrollbar">
             <table className="w-full text-left whitespace-nowrap text-sm text-gray-300">
                <thead className="bg-black text-rg-orange uppercase tracking-widest text-xs font-oswald border-b border-white/10 sticky top-0">
                   <tr>
                      <th className="p-4">Data</th>
                      <th className="p-4 text-center">Volume (Vendas)</th>
                      <th className="p-4 text-right">Faturamento Bruto</th>
                   </tr>
                </thead>
                <tbody>
                   {aggrList.map((item) => (
                      <tr key={item.periodo} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                         <td className="p-4 font-bold text-white">{item.periodo}</td>
                         <td className="p-4 text-center">{item.count}</td>
                         <td className="p-4 text-right text-[#00bdae] font-bold">R$ {item.fat.toFixed(2).replace('.',',')}</td>
                      </tr>
                   ))}
                   {aggrList.length === 0 && <tr><td colSpan={3} className="text-center p-8 text-gray-500">Nenhum faturamento encontrado.</td></tr>}
                </tbody>
             </table>
          </div>
       </div>
    </div>
  );
}
