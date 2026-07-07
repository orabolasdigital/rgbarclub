import React from 'react';
import { TabProps } from './types';
import { FileCsv } from '@phosphor-icons/react';

import { parseDateAny } from '../../../../utils/dateUtils';

export function DivergenciasTab({ data }: TabProps) {
  
  const divergencias = data.caixas
    .filter(c => c.hasDivergence)
    .sort((a,b) => parseDateAny(b.dataFechamento).getTime() - parseDateAny(a.dataFechamento).getTime());

  const handleExport = () => {
      let csv="DATA;OPERADOR;VALOR ESPERADO;VALOR INFORMADO;DIFERENCA;JUSTIFICATIVA\n";
      divergencias.forEach(c => {
          const sist = ((c.totalDinheiroSistema || 0) + (c.totalMaquininhaSistema || 0)).toFixed(2);
          const inf = ((c.totalDinheiroInformado || 0) + (c.totalMaquininhaInformado || 0)).toFixed(2);
          const diff = ((c.diffDinheiro || 0) + (c.diffMaquininha || 0)).toFixed(2);
          csv+=`${parseDateAny(c.dataFechamento).toLocaleString('pt-BR')};${c.funcionario || c.usuarioNome};R$ ${sist};R$ ${inf};R$ ${diff};${c.justificativaDivergencia || 'Sem observações'}\n`;
      });
      const blob = new Blob([csv], {type: 'text/csv'});
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'divergencias.csv'; a.click();
  };

  return (
    <div className="flex flex-col gap-6 font-barlow animate-in fade-in">
       <div className="flex justify-end">
          <button onClick={handleExport} className="bg-[#ff4d00] hover:bg-white text-black font-oswald tracking-widest text-sm px-4 py-2 rounded uppercase font-bold transition-colors flex items-center gap-2">
             <FileCsv size={18} /> Exportar CSV
          </button>
       </div>

       <div className="bg-[#111] border border-white/10 rounded overflow-hidden">
          <div className="max-h-[70vh] overflow-y-auto custom-scrollbar">
             <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-black text-[#ff4d00] uppercase tracking-widest text-xs font-oswald border-b border-white/10 sticky top-0 z-10 whitespace-nowrap">
                   <tr>
                      <th className="p-4">Data / Hora</th>
                      <th className="p-4">Operador</th>
                      <th className="p-4 text-right">Valor Esperado</th>
                      <th className="p-4 text-right">Valor Informado</th>
                      <th className="p-4 text-right">Diferença</th>
                      <th className="p-4">Status / Justificativa</th>
                   </tr>
                </thead>
                <tbody>
                   {divergencias.map(c => {
                       const sist = (c.totalDinheiroSistema || 0) + (c.totalMaquininhaSistema || 0);
                       const inf = (c.totalDinheiroInformado || 0) + (c.totalMaquininhaInformado || 0);
                       const diff = (c.diffDinheiro || 0) + (c.diffMaquininha || 0);

                       return (
                          <tr key={c.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                             <td className="p-4 whitespace-nowrap">{parseDateAny(c.dataFechamento).toLocaleString('pt-BR')}</td>
                             <td className="p-4 whitespace-nowrap text-white">{c.funcionario || c.usuarioNome}</td>
                             <td className="p-4 text-right whitespace-nowrap text-gray-400">R$ {sist.toFixed(2).replace('.',',')}</td>
                             <td className="p-4 text-right whitespace-nowrap text-gray-400">R$ {inf.toFixed(2).replace('.',',')}</td>
                             <td className="p-4 text-right whitespace-nowrap text-red-500 font-bold">R$ {diff.toFixed(2).replace('.',',')}</td>
                             <td className="p-4 italic">
                                <span className="inline-block px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider bg-red-500/20 text-red-500 mb-1">Pendente</span>
                                <div className="text-gray-400 text-xs mt-1">{c.justificativaDivergencia || 'Nenhuma justificativa fornecida.'}</div>
                             </td>
                          </tr>
                       );
                   })}
                   {divergencias.length === 0 && (
                      <tr><td colSpan={6} className="p-8 text-center text-gray-500">Nenhuma divergência registrada no período selecionado.</td></tr>
                   )}
                </tbody>
             </table>
          </div>
       </div>
    </div>
  );
}
