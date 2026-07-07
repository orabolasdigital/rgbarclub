import React, { useMemo } from 'react';
import { TabProps } from './types';

export function FinanceiroTab({ data }: TabProps) {
  const metrics = useMemo(() => {
    let total = 0;
    const paymentForms: Record<string, number> = {};
    const categorias: Record<string, number> = {};
    const produtos: Record<string, number> = {};

    data.comandas.forEach(c => {
       if (c.status === 'paga' || c.status === 'fechada') {
         const val = c.totalPago || c.total || 0;
         total += val;
         if (c.formaPagamento) {
            paymentForms[c.formaPagamento] = (paymentForms[c.formaPagamento] || 0) + val;
         }

         (c.items || []).forEach((it: any) => {
            const itemVal = it.price * it.quantity;
            produtos[it.name] = (produtos[it.name] || 0) + itemVal;
            const p = data.allProdutos.find(prod => prod.nome === it.name);
            const cat = p?.categoria || it.category || 'Geral';
            categorias[cat] = (categorias[cat] || 0) + itemVal;
         });
       }
    });

    const closedComandas = data.comandas.filter(c => c.status === 'paga' || c.status === 'fechada');
    const ticketMedio = closedComandas.length > 0 ? total / closedComandas.length : 0;
    
    return {
       total,
       ticketMedio,
       closedCount: closedComandas.length,
       paymentForms: Object.entries(paymentForms).sort((a,b)=>b[1]-a[1]),
       categorias: Object.entries(categorias).sort((a,b)=>b[1]-a[1]),
       produtos: Object.entries(produtos).sort((a,b)=>b[1]-a[1]).slice(0, 10),
    };
  }, [data]);

  return (
    <div className="flex flex-col gap-6 font-barlow animate-in fade-in">
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-2">Faturamento (Bar)</h3>
             <div className="text-3xl font-alfa text-[#00bdae]">R$ {metrics.total.toFixed(2).replace('.', ',')}</div>
          </div>
          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-2">Ticket Médio (Bar)</h3>
             <div className="text-3xl font-alfa text-white">R$ {metrics.ticketMedio.toFixed(2).replace('.', ',')}</div>
          </div>
          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-2">Qtd Vendas (Comandas)</h3>
             <div className="text-3xl font-alfa text-white">{metrics.closedCount}</div>
          </div>
          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-2">Divergências de Caixa</h3>
             <div className="text-3xl font-alfa text-red-400">{data.caixas.filter(c => c.hasDivergence).length}</div>
          </div>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-oswald uppercase text-white tracking-widest mb-4">Vendas por Pagamento</h3>
             <div className="flex flex-col gap-2">
                {metrics.paymentForms.map(([k, v]) => (
                   <div key={k} className="flex justify-between border-b border-white/5 py-2">
                      <span className="text-gray-300">{k}</span>
                      <span className="text-[#ff4d00] font-bold">R$ {v.toFixed(2).replace('.',',')}</span>
                   </div>
                ))}
             </div>
          </div>

          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-oswald uppercase text-white tracking-widest mb-4">Categorias Mais Vendidas</h3>
             <div className="flex flex-col gap-2">
                {metrics.categorias.map(([k, v]) => (
                   <div key={k} className="flex justify-between border-b border-white/5 py-2">
                      <span className="text-gray-300">{k}</span>
                      <span className="text-white font-bold">R$ {v.toFixed(2).replace('.',',')}</span>
                   </div>
                ))}
             </div>
          </div>

          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-oswald uppercase text-white tracking-widest mb-4">Top 10 Produtos</h3>
             <div className="flex flex-col gap-2">
                {metrics.produtos.map(([k, v]) => (
                   <div key={k} className="flex justify-between border-b border-white/5 py-2">
                      <span className="text-gray-300 truncate max-w-[150px]">{k}</span>
                      <span className="text-[#00bdae] font-bold">R$ {v.toFixed(2).replace('.',',')}</span>
                   </div>
                ))}
             </div>
          </div>
       </div>
    </div>
  );
}
