import React, { useMemo } from 'react';
import { TabProps } from './types';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid, Legend } from 'recharts';

export function DashboardTab({ data, setTab }: TabProps) {
  
  const handleDrillDown = (tab: string) => {
    if (setTab) setTab(tab);
  };

  const metrics = useMemo(() => {
    let receitaBar = 0;
    let receitaIngressos = 0;
    let receitaLoja = 0;
    let receitaServicos = 0; // massagem, barbearia
    
    data.comandas.forEach(c => {
       receitaBar += (c.totalPago || c.total || 0);
    });
    
    data.compras.forEach(c => {
       receitaIngressos += (c.total || 0);
    });

    const receitaTotal = receitaBar + receitaIngressos + receitaLoja + receitaServicos;

    let prevReceitaBar = 0;
    let prevReceitaIngressos = 0;
    data.prevComandas.forEach(c => { prevReceitaBar += (c.totalPago || c.total || 0); });
    
    const prevReceitaTotal = prevReceitaBar + prevReceitaIngressos;

    const receitasPorPeriodo = [
       { name: 'Consumo Bar', value: receitaBar },
       { name: 'Ingressos', value: receitaIngressos },
       { name: 'Loja', value: receitaLoja },
       { name: 'Serviços', value: receitaServicos },
    ].filter(i => i.value > 0);

    let custosBar = 0;
    data.comandas.forEach(c => {
        (c.items || []).forEach((it: any) => {
            const p = data.allProdutos.find(prod => prod.nome === it.name);
            const custoItem = p?.custo || 0;
            custosBar += custoItem * it.quantity;
        });
    });

    const despesasTotais = data.allContasPagar
      .filter(c => c.status === 'pago' && c.dataPagamento && new Date(c.dataPagamento) >= data.start && new Date(c.dataPagamento) <= data.end)
      .reduce((acc, c) => acc + (c.valor || 0), 0);

    const lucroOperacional = receitaTotal - custosBar;
    const lucroLiquido = lucroOperacional - despesasTotais;
    const margemLiquida = receitaTotal > 0 ? (lucroLiquido / receitaTotal) * 100 : 0;

    // Meta Mensal
    const metaConfig = data.config.metaMensal || 100000; 
    const metaAtingida = receitaTotal;
    const percentualMeta = Math.min((metaAtingida / (metaConfig > 0 ? metaConfig : 1)) * 100, 100);

    // Contas a Pagar
    let cpVencidas = 0;
    let cpHoje = 0;
    let cpProximas = 0;
    let cpTotal = 0;
    const now = new Date();
    data.allContasPagar.filter(c => c.status !== 'pago').forEach(c => {
       const v = new Date(c.vencimento);
       cpTotal += (c.valor || 0);
       if (v < new Date(now.getFullYear(), now.getMonth(), now.getDate())) cpVencidas += (c.valor || 0);
       else if (v.toDateString() === now.toDateString()) cpHoje += (c.valor || 0);
       else cpProximas += (c.valor || 0);
    });

    // Contas a Receber
    let crVencidas = 0;
    let crHoje = 0;
    let crProximas = 0;
    let crTotal = 0;
    data.allContasReceber.filter(c => c.status !== 'pago').forEach(c => {
       const v = new Date(c.vencimento);
       crTotal += (c.valor || 0);
       if (v < new Date(now.getFullYear(), now.getMonth(), now.getDate())) crVencidas += (c.valor || 0);
       else if (v.toDateString() === now.toDateString()) crHoje += (c.valor || 0);
       else crProximas += (c.valor || 0);
    });

    // Fluxo de Caixa (Simplificado)
    const saldoInicial = 0; // Mock until we have a real saldo_contas collection
    const entradasFC = receitaTotal;
    const saidasFC = custosBar + despesasTotais;
    const saldoAtual = saldoInicial + entradasFC - saidasFC;

    // Line Chart Compare
    const chartCompare = [
       { name: 'Período', Atual: receitaTotal, Anterior: prevReceitaTotal }
    ];

    // Entradas no periodo (mock structure for now, using data from compras)
    const entradasSite = data.compras.length;
    const entradasBalcao = data.comandas.filter(c => c.isEntrada).length;
    const entradasPorPeriodo = [
       { name: 'Site', value: entradasSite },
       { name: 'Balcão', value: entradasBalcao },
    ].filter(i => i.value > 0);

    // Clientes
    const clientesNovos = data.clientesCriados.length;
    const clientesRecorrentes = data.comandas.filter(c => c.codigoCliente).length - clientesNovos; // approximation
    const clientesPorPeriodo = [
       { name: 'Novos', value: Math.max(clientesNovos, 0) },
       { name: 'Recorrentes', value: Math.max(clientesRecorrentes, 0) },
    ].filter(i => i.value > 0);

    return {
      receitaTotal,
      custosBar,
      despesasTotais,
      lucroOperacional,
      lucroLiquido,
      margemLiquida,
      receitasPorPeriodo,
      metaConfig,
      metaAtingida,
      percentualMeta,
      cpVencidas, cpHoje, cpProximas, cpTotal,
      crVencidas, crHoje, crProximas, crTotal,
      saldoInicial, entradasFC, saidasFC, saldoAtual,
      chartCompare,
      entradasPorPeriodo,
      clientesPorPeriodo
    };
  }, [data]);

  const COLORS = ['#ff4d00', '#ff7a40', '#ff9d73', '#ffc0a6', '#ffe3d9'];

  return (
    <div className="flex flex-col gap-6 font-barlow animate-in fade-in">
       {/* Meta Mensal & Lucro */}
       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#111] p-6 rounded border border-white/10 cursor-pointer hover:border-white/30 transition-colors" onClick={() => handleDrillDown('financeiro')}>
             <div className="flex justify-between items-end mb-4">
                 <div>
                     <h3 className="font-barlow font-bold uppercase text-gray-400 text-xs tracking-widest mb-1">Meta Mensal (Receita)</h3>
                     <div className="text-3xl font-alfa text-white">R$ {metrics.metaAtingida.toFixed(2).replace('.', ',')}</div>
                     <div className="text-sm text-gray-400 mt-1">de R$ {metrics.metaConfig.toFixed(2).replace('.', ',')}</div>
                 </div>
                 <div className="text-right">
                     <div className="text-2xl font-alfa text-[#ff4d00]">{metrics.percentualMeta.toFixed(1)}%</div>
                     <div className="text-xs text-gray-500 uppercase tracking-widest mt-1">Atingido</div>
                 </div>
             </div>
             <div className="w-full bg-white/10 rounded-full h-3">
                 <div className="bg-[#ff4d00] h-3 rounded-full transition-all duration-1000" style={{ width: `${metrics.percentualMeta}%` }}></div>
             </div>
          </div>
          <div className="bg-[#111] p-6 rounded border border-white/10 cursor-pointer hover:border-white/30 transition-colors" onClick={() => handleDrillDown('financeiro')}>
             <div className="grid grid-cols-2 gap-4">
                 <div>
                     <h3 className="font-barlow font-bold uppercase text-gray-400 text-xs tracking-widest mb-1">Lucro Operacional</h3>
                     <div className="text-2xl font-alfa text-white">R$ {metrics.lucroOperacional.toFixed(2).replace('.', ',')}</div>
                 </div>
                 <div>
                     <h3 className="font-barlow font-bold uppercase text-gray-400 text-xs tracking-widest mb-1">Lucro Líquido (Real)</h3>
                     <div className={`text-2xl font-alfa ${metrics.lucroLiquido >= 0 ? 'text-[#ff4d00]' : 'text-red-500'}`}>R$ {metrics.lucroLiquido.toFixed(2).replace('.', ',')}</div>
                 </div>
                 <div className="col-span-2 mt-2 pt-2 border-t border-white/5 flex justify-between items-center">
                     <span className="text-sm text-gray-400">Margem Líquida</span>
                     <span className="font-bold text-white">{metrics.margemLiquida.toFixed(1)}%</span>
                 </div>
             </div>
          </div>
       </div>

       {/* DRE & Fluxo */}
       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
           <div className="bg-[#111] p-6 rounded border border-white/10">
               <h3 className="font-barlow font-bold uppercase text-white tracking-widest mb-4">DRE Resumido (Caixa)</h3>
               <div className="flex flex-col gap-2">
                   <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">Receita Bruta</span><span className="text-[#ff4d00] font-bold">R$ {metrics.receitaTotal.toFixed(2).replace('.',',')}</span></div>
                   <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">(-) Custos CMV</span><span className="text-red-400">R$ {metrics.custosBar.toFixed(2).replace('.',',')}</span></div>
                   <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">(-) Despesas Pagas</span><span className="text-red-400">R$ {metrics.despesasTotais.toFixed(2).replace('.',',')}</span></div>
                   <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">Lucro Operacional</span><span className="text-white font-bold">R$ {metrics.lucroOperacional.toFixed(2).replace('.',',')}</span></div>
                   <div className="flex justify-between py-1"><span className="text-white font-bold">Lucro Líquido</span><span className={`font-bold ${metrics.lucroLiquido >= 0 ? 'text-[#ff4d00]' : 'text-red-500'}`}>R$ {metrics.lucroLiquido.toFixed(2).replace('.',',')}</span></div>
               </div>
           </div>
           <div className="bg-[#111] p-6 rounded border border-white/10">
               <h3 className="font-barlow font-bold uppercase text-white tracking-widest mb-4">Fluxo de Caixa (Simulado)</h3>
               <div className="flex flex-col gap-2">
                   <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">Saldo Inicial</span><span className="text-gray-400">R$ {metrics.saldoInicial.toFixed(2).replace('.',',')}</span></div>
                   <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">(+) Entradas</span><span className="text-[#ff4d00]">R$ {metrics.entradasFC.toFixed(2).replace('.',',')}</span></div>
                   <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">(-) Saídas</span><span className="text-red-400">R$ {metrics.saidasFC.toFixed(2).replace('.',',')}</span></div>
                   <div className="flex justify-between py-1 mt-6"><span className="text-white font-bold">Saldo Atual</span><span className={`font-bold ${metrics.saldoAtual >= 0 ? 'text-[#ff4d00]' : 'text-red-500'}`}>R$ {metrics.saldoAtual.toFixed(2).replace('.',',')}</span></div>
               </div>
           </div>
       </div>

       {/* Contas */}
       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
           <div className="bg-[#111] p-6 rounded border border-white/10">
               <h3 className="font-barlow font-bold uppercase text-white tracking-widest mb-4">Contas a Pagar (Em aberto)</h3>
               <div className="grid grid-cols-2 gap-4 mb-4">
                   <div className="bg-red-500/10 p-4 rounded border border-red-500/20">
                       <div className="text-xs text-red-500 uppercase tracking-widest">Vencidas</div>
                       <div className="text-xl font-bold text-red-500">R$ {metrics.cpVencidas.toFixed(2).replace('.',',')}</div>
                   </div>
                   <div className="bg-yellow-500/10 p-4 rounded border border-yellow-500/20">
                       <div className="text-xs text-yellow-500 uppercase tracking-widest">Vence Hoje</div>
                       <div className="text-xl font-bold text-yellow-500">R$ {metrics.cpHoje.toFixed(2).replace('.',',')}</div>
                   </div>
               </div>
               <div className="flex justify-between border-t border-white/5 pt-4">
                   <span className="text-gray-400">Próximas: R$ {metrics.cpProximas.toFixed(2).replace('.',',')}</span>
                   <span className="text-white font-bold">Total: R$ {metrics.cpTotal.toFixed(2).replace('.',',')}</span>
               </div>
           </div>
           <div className="bg-[#111] p-6 rounded border border-white/10">
               <h3 className="font-barlow font-bold uppercase text-white tracking-widest mb-4">Contas a Receber (Em aberto)</h3>
               <div className="grid grid-cols-2 gap-4 mb-4">
                   <div className="bg-red-500/10 p-4 rounded border border-red-500/20">
                       <div className="text-xs text-red-500 uppercase tracking-widest">Vencidas</div>
                       <div className="text-xl font-bold text-red-500">R$ {metrics.crVencidas.toFixed(2).replace('.',',')}</div>
                   </div>
                   <div className="bg-[#ff4d00]/10 p-4 rounded border border-[#ff4d00]/20">
                       <div className="text-xs text-[#ff4d00] uppercase tracking-widest">Vence Hoje</div>
                       <div className="text-xl font-bold text-[#ff4d00]">R$ {metrics.crHoje.toFixed(2).replace('.',',')}</div>
                   </div>
               </div>
               <div className="flex justify-between border-t border-white/5 pt-4">
                   <span className="text-gray-400">Próximas: R$ {metrics.crProximas.toFixed(2).replace('.',',')}</span>
                   <span className="text-white font-bold">Total: R$ {metrics.crTotal.toFixed(2).replace('.',',')}</span>
               </div>
           </div>
       </div>

       {/* Comparativo */}
       <div className="bg-[#111] p-6 rounded border border-white/10">
            <h3 className="font-barlow font-bold uppercase text-white tracking-widest mb-4">Comparativo de Receita: Atual x Anterior</h3>
            <div className="h-[300px] w-full">
                 <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={metrics.chartCompare}>
                       <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                       <XAxis dataKey="name" stroke="#666" />
                       <YAxis stroke="#666" tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} />
                       <Tooltip formatter={(value: number) => `R$ ${value.toFixed(2).replace('.',',')}`} contentStyle={{ backgroundColor: '#000', border: '1px solid #333' }} />
                       <Legend />
                       <Line type="monotone" dataKey="Atual" stroke="#ff4d00" strokeWidth={3} activeDot={{ r: 8 }} />
                       <Line type="monotone" dataKey="Anterior" stroke="#666" strokeWidth={2} strokeDasharray="5 5" />
                    </LineChart>
                 </ResponsiveContainer>
            </div>
       </div>

       {/* Charts Row */}
       <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-barlow font-bold uppercase text-white tracking-widest mb-4">Receitas por Setor</h3>
             <div className="h-[200px] w-full">
                {metrics.receitasPorPeriodo.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={metrics.receitasPorPeriodo} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={5}>
                        {metrics.receitasPorPeriodo.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
                      </Pie>
                      <Tooltip formatter={(value: number) => `R$ ${value.toFixed(2).replace('.',',')}`} contentStyle={{ backgroundColor: '#000', border: '1px solid #333' }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (<div className="w-full h-full flex items-center justify-center text-gray-500 text-sm">Sem dados</div>)}
             </div>
             <div className="flex flex-col gap-1 mt-4">
                {metrics.receitasPorPeriodo.map((item, i) => (
                   <div key={i} className="flex justify-between text-xs border-b border-white/5 py-1">
                      <span className="text-gray-300 truncate max-w-[100px]">{item.name}</span>
                      <span className="font-bold text-white">R$ {item.value.toFixed(2).replace('.',',')}</span>
                   </div>
                ))}
             </div>
          </div>
          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-barlow font-bold uppercase text-white tracking-widest mb-4">Entradas</h3>
             <div className="h-[200px] w-full">
                {metrics.entradasPorPeriodo.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={metrics.entradasPorPeriodo} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={5}>
                        {metrics.entradasPorPeriodo.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
                      </Pie>
                      <Tooltip formatter={(value: number) => `${value} qtd`} contentStyle={{ backgroundColor: '#000', border: '1px solid #333' }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (<div className="w-full h-full flex items-center justify-center text-gray-500 text-sm">Sem dados</div>)}
             </div>
             <div className="flex flex-col gap-1 mt-4">
                {metrics.entradasPorPeriodo.map((item, i) => (
                   <div key={i} className="flex justify-between text-xs border-b border-white/5 py-1">
                      <span className="text-gray-300">{item.name}</span>
                      <span className="font-bold text-white">{item.value}</span>
                   </div>
                ))}
             </div>
          </div>
          <div className="bg-[#111] p-6 rounded border border-white/10">
             <h3 className="font-barlow font-bold uppercase text-white tracking-widest mb-4">Clientes</h3>
             <div className="h-[200px] w-full">
                {metrics.clientesPorPeriodo.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={metrics.clientesPorPeriodo} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={5}>
                        {metrics.clientesPorPeriodo.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
                      </Pie>
                      <Tooltip formatter={(value: number) => `${value} qtd`} contentStyle={{ backgroundColor: '#000', border: '1px solid #333' }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (<div className="w-full h-full flex items-center justify-center text-gray-500 text-sm">Sem dados</div>)}
             </div>
             <div className="flex flex-col gap-1 mt-4">
                {metrics.clientesPorPeriodo.map((item, i) => (
                   <div key={i} className="flex justify-between text-xs border-b border-white/5 py-1">
                      <span className="text-gray-300">{item.name}</span>
                      <span className="font-bold text-white">{item.value}</span>
                   </div>
                ))}
             </div>
          </div>
       </div>
    </div>
  );
}
