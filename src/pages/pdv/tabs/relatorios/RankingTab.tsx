import React, { useState, useMemo } from 'react';
import { TabProps } from './types';

export function RankingTab({ data }: TabProps) {
  const [rankingType, setRankingType] = useState('produto');

  const list = useMemo(() => {
     let map: Record<string, number> = {};

     if (rankingType === 'produto' || rankingType === 'categoria') {
        data.comandas.forEach(c => {
           if (c.status === 'paga' || c.status === 'fechada') {
              (c.items || []).forEach((it: any) => {
                 if (rankingType === 'produto') {
                    map[it.name] = (map[it.name] || 0) + (it.price * it.quantity);
                 } else {
                    const p = data.allProdutos.find(prod => prod.nome === it.name);
                    const cat = p?.categoria || it.category || 'Geral';
                    map[cat] = (map[cat] || 0) + (it.price * it.quantity);
                 }
              });
           }
        });
     } else if (rankingType === 'cliente') {
        data.comandas.forEach(c => {
           if (c.status === 'paga' || c.status === 'fechada') {
              const cli = c.clienteNome || c.codigoCliente || 'Cliente Balcão';
              map[cli] = (map[cli] || 0) + (c.totalPago || c.total || 0);
           }
        });
     } else if (rankingType === 'funcionario') {
        data.caixas.forEach(c => {
           const func = c.funcionario || c.usuarioNome || 'Desconhecido';
           map[func] = (map[func] || 0) + ((c.totalDinheiroSistema || 0) + (c.totalMaquininhaSistema || 0));
        });
     } else if (rankingType === 'evento') {
        data.compras.forEach(c => {
           if (c.statusPagamento === 'approved' || c.status === 'approved' || c.statusPagamento === 'confirmed') {
              const eventName = c.event?.name || c.nomeEvento || c.title || c.items?.title || c.ingresso?.eventoNome || c.ingresso?.title || 'Ingresso Site';
              map[eventName] = (map[eventName] || 0) + (c.totalAmount || c.total || c.price || c.valor || 0);
           }
        });
     }

     return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [data, rankingType]);

  return (
    <div className="flex flex-col gap-6 font-barlow animate-in fade-in">
       <div className="bg-[#111] p-4 rounded border border-white/10 flex gap-4">
          <select 
            value={rankingType} 
            onChange={(e) => setRankingType(e.target.value)}
            className="bg-black border border-white/20 p-2 rounded text-white font-barlow text-sm outline-none focus:border-rg-orange"
          >
             <option value="produto">Produtos Mais Vendidos (Bar)</option>
             <option value="categoria">Categorias Mais Vendidas (Bar)</option>
             <option value="cliente">Melhores Clientes (Consumo Bar)</option>
             <option value="funcionario">Melhores Funcionários (Fechamentos Caixa)</option>
             <option value="evento">Eventos c/ Mais Ingressos Vendidos</option>
          </select>
       </div>

       <div className="bg-[#111] border border-white/10 rounded overflow-hidden">
          <table className="w-full text-left whitespace-nowrap text-sm text-gray-300">
             <thead className="bg-black text-rg-orange uppercase tracking-widest text-xs font-oswald border-b border-white/10">
                <tr>
                   <th className="p-4 w-16 text-center">Posição</th>
                   <th className="p-4">Nome</th>
                   <th className="p-4 text-right">Valor Total Gerado</th>
                </tr>
             </thead>
             <tbody>
                {list.map((item, idx) => (
                   <tr key={item[0]} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="p-4 text-center text-white font-bold">{idx + 1}º</td>
                      <td className="p-4">{item[0]}</td>
                      <td className="p-4 text-right text-[#00bdae] font-bold">R$ {item[1].toFixed(2).replace('.',',')}</td>
                   </tr>
                ))}
                {list.length === 0 && (
                   <tr><td colSpan={3} className="p-8 text-center text-gray-500">Nenhum dado encontrado para este ranking no período.</td></tr>
                )}
             </tbody>
          </table>
       </div>
    </div>
  );
}
