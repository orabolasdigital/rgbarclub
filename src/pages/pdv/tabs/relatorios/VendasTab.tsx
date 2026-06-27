import React, { useState, useMemo } from 'react';
import { TabProps } from './types';

import { parseDateAny } from '../../../../utils/dateUtils';

export function VendasTab({ data }: TabProps) {
  const [filterType, setFilterType] = useState('comanda');
  
  const list = useMemo(() => {
     let map: any[] = [];
     
     const getComandaDateStr = (c: any) => c.dataPagamento || c.dataFechamento || c.dataHora || c.createdAt || c.updatedAt;
     const getCompraDateStr = (c: any) => c.dataHora || c.dataCompra || c.createdAt || c.timestamp;

     if (filterType === 'comanda') {
         map = data.comandas.filter(c => c.status === 'paga' || c.status === 'fechada').map(c => ({
             id: c.id,
             data: parseDateAny(getComandaDateStr(c)).toLocaleString('pt-BR'),
             tipo: 'Comanda / Bar',
             descricao: `Comanda ${c.codigoCliente || c.id.substring(0,8)}`,
             pagamento: c.formaPagamento,
             operador: c.operadorFechamento || '-',
             valor: c.totalPago || c.total || 0,
             rawDate: getComandaDateStr(c)
         }));
     } else if (filterType === 'evento') {
         map = data.compras.filter(c => c.statusPagamento === 'approved' || c.status === 'approved' || c.statusPagamento === 'confirmed').map(c => ({
             id: c.id,
             data: parseDateAny(getCompraDateStr(c)).toLocaleString('pt-BR'),
             tipo: 'Ingresso / Evento',
             descricao: c.event?.name || c.nomeEvento || c.title || c.items?.title || c.ingresso?.eventoNome || c.ingresso?.title || 'Ingresso Site',
             pagamento: c.formaPagamento || 'Site / Digital',
             operador: 'Sistema',
             valor: c.totalAmount || c.total || c.price || c.valor || 0,
             rawDate: getCompraDateStr(c)
         }));
     } else if (filterType === 'produto') {
         data.comandas.forEach(c => {
             if (c.status === 'paga' || c.status === 'fechada') {
                 (c.items || []).forEach((it: any) => {
                     map.push({
                         id: `${c.id}-${it.name}`,
                         data: parseDateAny(getComandaDateStr(c)).toLocaleString('pt-BR'),
                         tipo: 'Produto Bar',
                         descricao: `${it.quantity}x ${it.name}`,
                         pagamento: c.formaPagamento,
                         operador: c.operadorFechamento || '-',
                         valor: it.price * it.quantity,
                         rawDate: getComandaDateStr(c)
                     });
                 });
             }
         });
     }

     return map.sort((a, b) => parseDateAny(b.rawDate).getTime() - parseDateAny(a.rawDate).getTime());
  }, [data, filterType]);

  return (
    <div className="flex flex-col gap-6 font-barlow animate-in fade-in">
       <div className="bg-[#111] p-4 rounded border border-white/10 flex gap-4">
          <select 
            value={filterType} 
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-black border border-white/20 p-2 rounded text-white font-barlow text-sm outline-none focus:border-rg-orange"
          >
             <option value="comanda">Comandas (Bar)</option>
             <option value="produto">Itens / Produtos Vendidos</option>
             <option value="evento">Ingressos Vendidos</option>
          </select>
       </div>

       <div className="bg-[#111] border border-white/10 rounded overflow-hidden">
          <div className="max-h-[60vh] overflow-y-auto custom-scrollbar">
              <table className="w-full text-left whitespace-nowrap text-sm text-gray-300">
                 <thead className="bg-black text-rg-orange uppercase tracking-widest text-xs font-oswald border-b border-white/10 sticky top-0">
                    <tr>
                       <th className="p-4">Data/Hora</th>
                       <th className="p-4">Tipo</th>
                       <th className="p-4">Descrição</th>
                       <th className="p-4">Pagamento</th>
                       <th className="p-4">Operador</th>
                       <th className="p-4 text-right">Valor</th>
                    </tr>
                 </thead>
                 <tbody>
                    {list.map((item, idx) => (
                       <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="p-4">{item.data}</td>
                          <td className="p-4 text-white text-xs">{item.tipo}</td>
                          <td className="p-4 max-w-[200px] truncate" title={item.descricao}>{item.descricao}</td>
                          <td className="p-4">{item.pagamento}</td>
                          <td className="p-4">{item.operador}</td>
                          <td className="p-4 text-right text-[#00bdae] font-bold">R$ {item.valor.toFixed(2).replace('.',',')}</td>
                       </tr>
                    ))}
                    {list.length === 0 && (
                       <tr><td colSpan={6} className="p-8 text-center text-gray-500">Nenhuma venda encontrada para o filtro no período.</td></tr>
                    )}
                 </tbody>
              </table>
          </div>
       </div>
    </div>
  );
}
