import React, { useMemo } from 'react';
import { TabProps } from './types';
import { FileCsv } from '@phosphor-icons/react';

export function EstoqueTab({ data }: TabProps) {
  
  const metrics = useMemo(() => {
     let valorFinanceiro = 0;
     let quantidadeTotal = 0;
     let produtosZerados = 0;
     let produtosBaixo = 0;

     // Calculate current stock from allProdutos
     data.allProdutos.forEach(p => {
         const estq = p.estoqueAtual || 0;
         const custo = p.custo || 0;
         const preco = p.precoVenda || 0; // Or value by sell price? usually stock value is by cost
         
         if (p.controlarEstoque) {
             valorFinanceiro += (estq * custo);
             quantidadeTotal += estq;
             if (estq <= 0) produtosZerados++;
             else if (estq <= (p.estoqueMinimo || 5)) produtosBaixo++;
         }
     });

     // Calculate "giro" (sales) in the period
     const vendasMap: Record<string, { qtd: number; fat: number }> = {};
     data.comandas.forEach(c => {
         if (c.status === 'paga' || c.status === 'fechada') {
             (c.items || []).forEach((it: any) => {
                 if(!vendasMap[it.name]) vendasMap[it.name] = { qtd: 0, fat: 0 };
                 vendasMap[it.name].qtd += it.quantity;
                 vendasMap[it.name].fat += (it.price * it.quantity);
             });
         }
     });

     // Sem giro
     let produtosSemGiro = 0;
     data.allProdutos.forEach(p => {
         if (p.controlarEstoque && !vendasMap[p.nome]) {
             produtosSemGiro++;
         }
     });

     const maisVendidos = Object.entries(vendasMap)
         .map(([nome, v]) => ({ nome, ...v }))
         .sort((a,b) => b.qtd - a.qtd)
         .slice(0, 10);

     return {
         valorFinanceiro,
         quantidadeTotal,
         produtosZerados,
         produtosBaixo,
         produtosSemGiro,
         maisVendidos
     };
  }, [data]);

  const handleExport = () => {
      let csv="PRODUTO;CATEGORIA;ESTOQUE ATUAL;ESTOQUE MINIMO;CUSTO;VALOR TOTAL\n";
      data.allProdutos.forEach(p => {
          if (p.controlarEstoque) {
             const estq = p.estoqueAtual || 0;
             const custo = p.custo || 0;
             const min = p.estoqueMinimo || 0;
             const val = estq * custo;
             csv+=`${p.nome};${p.categoria || 'Geral'};${estq};${min};${custo.toFixed(2)};${val.toFixed(2)}\n`;
          }
      });
      const blob = new Blob([csv], {type: 'text/csv'});
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'posicao_estoque.csv'; a.click();
  };

  return (
    <div className="flex flex-col gap-6 font-barlow animate-in fade-in">
       
       <div className="flex justify-end">
          <button onClick={handleExport} className="bg-[#ff4d00] hover:bg-white text-black font-oswald tracking-widest text-sm px-4 py-2 rounded uppercase font-bold transition-colors flex items-center gap-2">
             <FileCsv size={18} /> Exportar Posição Atual (CSV)
          </button>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-2">Valor Financeiro (Custo)</h3>
             <div className="text-2xl font-alfa text-[#00bdae]">R$ {metrics.valorFinanceiro.toFixed(2).replace('.', ',')}</div>
          </div>
          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-2">Itens em Estoque</h3>
             <div className="text-2xl font-alfa text-white">{metrics.quantidadeTotal}</div>
          </div>
          <div className="bg-[#111] p-6 rounded border border-red-500/30">
             <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-2">Produtos Zerados</h3>
             <div className="text-2xl font-alfa text-red-500">{metrics.produtosZerados}</div>
          </div>
          <div className="bg-[#111] p-6 rounded border border-yellow-500/30">
             <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-2">Estoque Baixo</h3>
             <div className="text-2xl font-alfa text-yellow-500">{metrics.produtosBaixo}</div>
          </div>
          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-2">Produtos Sem Giro</h3>
             <div className="text-2xl font-alfa text-gray-400">{metrics.produtosSemGiro}</div>
          </div>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-oswald uppercase text-white tracking-widest mb-4">Giro: Produtos Mais Vendidos</h3>
             <div className="flex flex-col gap-2">
                {metrics.maisVendidos.map((p, idx) => (
                   <div key={idx} className="flex justify-between border-b border-white/5 py-2">
                      <span className="text-gray-300">{p.nome}</span>
                      <span className="text-[#ff4d00] font-bold">{p.qtd} un.</span>
                   </div>
                ))}
                {metrics.maisVendidos.length === 0 && <div className="text-gray-500 text-sm">Sem vendas no período</div>}
             </div>
          </div>

          <div className="bg-[#111] p-6 rounded border border-white/10 max-h-[400px] overflow-y-auto custom-scrollbar">
             <h3 className="font-oswald uppercase text-white tracking-widest mb-4">Atenção: Estoque Baixo ou Zerado</h3>
             <div className="flex flex-col gap-2">
                {data.allProdutos.filter(p => p.controlarEstoque && (p.estoqueAtual || 0) <= (p.estoqueMinimo || 5)).map(p => {
                    const isZero = (p.estoqueAtual || 0) <= 0;
                    return (
                        <div key={p.id} className="flex justify-between border-b border-white/5 py-2">
                            <span className="text-gray-300">{p.nome}</span>
                            <div className="text-right">
                                <div className={`font-bold ${isZero ? 'text-red-500' : 'text-yellow-500'}`}>{p.estoqueAtual || 0} un.</div>
                                <div className="text-xs text-gray-500">Mínimo: {p.estoqueMinimo || 0}</div>
                            </div>
                        </div>
                    );
                })}
             </div>
          </div>
       </div>

    </div>
  );
}
