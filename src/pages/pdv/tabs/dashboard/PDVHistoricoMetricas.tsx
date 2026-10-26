import React, { useState } from 'react';
import { 
  ChartLineUp, 
  Table, 
  TrendUp, 
  Calendar, 
  Info, 
  Sparkle, 
  ArrowUpRight, 
  Coins, 
  FileText,
  CaretDown,
  CaretUp,
  Ticket,
  BeerBottle,
  Wine,
  Percent,
  CheckCircle,
  WarningCircle
} from '@phosphor-icons/react';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { 
  HISTORICO_MESES, 
  HISTORICO_ANOS, 
  COMPOSICAO_ANUAL,
  HISTORICO_CATEGORIAS_MES,
  BALCAO_PDV_2026_DETALHE,
  METADADOS_HISTORICO, 
  formatarBRL, 
  formatarNumeroBRL,
  getChartDataMesAMes,
  getChartDataCrescimentoAnual,
  getChartDataEntradasVsBar,
  getChartDataMesAMesEntradasBar
} from '../../../../data/historicoFaturamento';

interface PDVHistoricoMetricasProps {
  theme?: 'light' | 'dark';
}

export function PDVHistoricoMetricas({ theme = 'light' }: PDVHistoricoMetricasProps) {
  const isLight = theme === 'light';
  const [subTab, setSubTab] = useState<'tabela' | 'grafico_linhas' | 'grafico_anos' | 'entradas_bar' | 'regras'>('tabela');
  const [isExpanded, setIsExpanded] = useState(true);
  const [anoSelecionadoMix, setAnoSelecionadoMix] = useState<'2026' | '2025' | '2024' | '2023' | '2022'>('2026');

  const chartDataMeses = getChartDataMesAMes();
  const chartDataAnos = getChartDataCrescimentoAnual();
  const chartDataEntradasBar = getChartDataEntradasVsBar();
  const chartDataMixMeses = getChartDataMesAMesEntradasBar(anoSelecionadoMix);

  const cardBg = isLight ? 'bg-white border-slate-200 text-slate-900 shadow-sm' : 'bg-[#111] border-white/10 text-white shadow-md';
  const headerBg = isLight ? 'bg-slate-100 text-slate-800' : 'bg-white/5 text-gray-200';
  const borderLight = isLight ? 'border-slate-200' : 'border-white/10';

  return (
    <div className={`w-full rounded-2xl border transition-all ${cardBg} mb-8 overflow-hidden`}>
      {/* CABEÇALHO DO COMPONENTE */}
      <div className={`p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b ${borderLight} ${isLight ? 'bg-slate-50/70' : 'bg-white/[0.02]'}`}>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#ff4d00]/15 border border-[#ff4d00]/30 flex items-center justify-center text-[#ff4d00] shrink-0 shadow-[0_0_15px_rgba(255,77,0,0.2)]">
            <ChartLineUp size={24} weight="bold" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className={`font-oswald text-lg md:text-xl uppercase tracking-wider font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Histórico Multianual de Faturamento (2022 – 2026)
              </h3>
              <span className="text-[10px] font-oswald uppercase tracking-widest px-2 py-0.5 rounded font-bold bg-[#ff4d00] text-white">
                5 ANOS CONSOLIDADOS
              </span>
            </div>
            <p className={`text-xs font-barlow mt-0.5 ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
              Inteligência financeira multianual: comparativo mensal, evolução de caixa e divisão entre Ingressos e Bar.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto flex-wrap">
          {/* BOTÕES DE NAVEGAÇÃO DE ABAS */}
          <div className={`flex p-1 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-100' : 'bg-black/40'} flex-wrap gap-1`}>
            <button
              onClick={() => setSubTab('tabela')}
              className={`px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'tabela'
                  ? 'bg-[#ff4d00] text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Table size={14} /> Tabela
            </button>
            <button
              onClick={() => setSubTab('entradas_bar')}
              className={`px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'entradas_bar'
                  ? 'bg-[#ff4d00] text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Ticket size={14} weight="bold" /> Entradas vs Bar
            </button>
            <button
              onClick={() => setSubTab('grafico_linhas')}
              className={`px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'grafico_linhas'
                  ? 'bg-[#ff4d00] text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <ChartLineUp size={14} /> Curvas Mensais
            </button>
            <button
              onClick={() => setSubTab('grafico_anos')}
              className={`px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'grafico_anos'
                  ? 'bg-[#ff4d00] text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <TrendUp size={14} /> Crescimento Anual
            </button>
            <button
              onClick={() => setSubTab('regras')}
              className={`px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'regras'
                  ? 'bg-[#ff4d00] text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Info size={14} /> Regras
            </button>
          </div>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className={`p-2 rounded-xl border ${borderLight} hover:bg-white/10 transition-colors text-gray-400 hover:text-white cursor-pointer`}
            title={isExpanded ? "Recolher painel" : "Expandir painel"}
          >
            {isExpanded ? <CaretUp size={18} /> : <CaretDown size={18} />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-5 md:p-6 space-y-6">
          {/* CARDS DE RESUMO ANUAL E METAS */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {HISTORICO_ANOS.map((anoItem) => {
              const is2026 = String(anoItem.ano).includes('2026');
              return (
                <div 
                  key={String(anoItem.ano)} 
                  className={`p-3.5 rounded-xl border ${borderLight} flex flex-col justify-between transition-all ${
                    is2026 
                      ? 'bg-gradient-to-br from-[#ff4d00]/15 via-transparent to-transparent border-[#ff4d00]/40 shadow-sm' 
                      : isLight ? 'bg-slate-50/70' : 'bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-oswald text-xs uppercase tracking-wider ${is2026 ? 'text-[#ff4d00] font-bold' : isLight ? 'text-slate-500' : 'text-gray-400'}`}>
                      {anoItem.ano}
                    </span>
                    {anoItem.crescimentoPercentual !== null && (
                      <span className={`text-[10px] font-barlow font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                        anoItem.crescimentoPercentual > 0 
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                          : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}>
                        +{anoItem.crescimentoPercentual.toFixed(1)}%
                      </span>
                    )}
                  </div>

                  <div className="mt-2">
                    <div className={`font-oswald text-lg font-bold ${is2026 ? 'text-[#ff4d00]' : isLight ? 'text-slate-900' : 'text-white'}`}>
                      {formatarBRL(anoItem.faturamentoTotal)}
                    </div>
                    {anoItem.variacaoValor !== null && (
                      <div className={`text-[10px] font-barlow mt-0.5 ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
                        +{formatarBRL(anoItem.variacaoValor)} vs ano ant.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ABA 1: TABELA COMPARATIVA MÊS A MÊS */}
          {subTab === 'tabela' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-barlow border-collapse">
                <thead>
                  <tr className={`border-b ${borderLight} ${headerBg} font-oswald uppercase text-[11px] tracking-wider`}>
                    <th className="py-2.5 px-3">Mês</th>
                    <th className="py-2.5 px-3 text-right">2022</th>
                    <th className="py-2.5 px-3 text-right">2023</th>
                    <th className="py-2.5 px-3 text-right">2024</th>
                    <th className="py-2.5 px-3 text-right">2025</th>
                    <th className="py-2.5 px-3 text-right text-[#ff4d00]">2026 (Ajustado)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {HISTORICO_MESES.map((m) => {
                    const isMelhor2026 = m.faturamento2026 === 43251.45;
                    return (
                      <tr 
                        key={m.mesNumero} 
                        className={`transition-colors hover:bg-white/[0.03] ${
                          isMelhor2026 ? (isLight ? 'bg-orange-50/50' : 'bg-[#ff4d00]/5') : ''
                        }`}
                      >
                        <td className="py-2.5 px-3 font-semibold flex items-center gap-2">
                          <span>{m.mesNome}</span>
                          {isMelhor2026 && (
                            <span className="text-[9px] font-oswald uppercase px-1.5 py-0.5 rounded bg-[#ff4d00] text-white font-bold">
                              Pico Histórico
                            </span>
                          )}
                          {m.is2026ComplementadoPDV && (
                            <span className="text-[9px] font-barlow px-1 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30" title="Inclui 30% do Balcão PDV">
                              +30% PDV
                            </span>
                          )}
                          {m.is2026Projecao && (
                            <span className="text-[9px] font-barlow px-1 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30" title="Projeção DataCaixa">
                              Projeção
                            </span>
                          )}
                        </td>
                        <td className={`py-2.5 px-3 text-right ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                          {formatarBRL(m.faturamento2022)}
                        </td>
                        <td className={`py-2.5 px-3 text-right ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                          {formatarBRL(m.faturamento2023)}
                        </td>
                        <td className={`py-2.5 px-3 text-right ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                          {formatarBRL(m.faturamento2024)}
                        </td>
                        <td className={`py-2.5 px-3 text-right ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                          {formatarBRL(m.faturamento2025)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#ff4d00] font-oswald text-sm">
                          {formatarBRL(m.faturamento2026)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className={`border-t-2 ${borderLight} font-oswald uppercase text-xs font-bold ${isLight ? 'bg-slate-100' : 'bg-white/5'}`}>
                    <td className="py-3 px-3">Total Anual</td>
                    <td className="py-3 px-3 text-right">{formatarBRL(170610.52)}</td>
                    <td className="py-3 px-3 text-right">{formatarBRL(243317.50)}</td>
                    <td className="py-3 px-3 text-right">{formatarBRL(267152.29)}</td>
                    <td className="py-3 px-3 text-right">{formatarBRL(324587.57)}</td>
                    <td className="py-3 px-3 text-right text-[#ff4d00] text-sm">
                      {formatarBRL(401731.42)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {/* ABA 2: MIX DE FATURAMENTO (ENTRADAS VS BAR & CONSUMAÇÃO) */}
          {subTab === 'entradas_bar' && (
            <div className="space-y-6">
              {/* CARDS DE DESTAQUE DO MIX */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-orange-50/60' : 'bg-[#ff4d00]/10 border-[#ff4d00]/30'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase text-[#ff4d00] font-bold flex items-center gap-1.5">
                      <Ticket size={16} weight="bold" /> Ingressos / Entradas
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#ff4d00] text-white">
                      66,2% DO MIX
                    </span>
                  </div>
                  <div className="font-oswald text-xl font-bold text-[#ff4d00] mt-2">
                    R$ 881.793,65
                  </div>
                  <p className="text-[11px] font-barlow text-gray-400 mt-1">
                    Total apurado de 2022 a 2026 no grupo ENTRADAS dos PDFs do DataCaixa (~2/3 do faturamento).
                  </p>
                </div>

                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-amber-50/60' : 'bg-amber-500/10 border-amber-500/30'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase text-amber-500 font-bold flex items-center gap-1.5">
                      <BeerBottle size={16} weight="bold" /> Bar / Consumação
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500 text-black">
                      33,8% DO MIX
                    </span>
                  </div>
                  <div className="font-oswald text-xl font-bold text-amber-500 mt-2">
                    R$ 446.169,23
                  </div>
                  <p className="text-[11px] font-barlow text-gray-400 mt-1">
                    Bebidas, combos, porções, tabacaria e produtos comercializados fora de entradas (~1/3).
                  </p>
                </div>

                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-blue-50/60' : 'bg-blue-500/10 border-blue-500/30'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase text-blue-400 font-bold flex items-center gap-1.5">
                      <Coins size={16} weight="bold" /> Complemento Balcão PDV (2026)
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/20 text-blue-400">
                      30% PDV
                    </span>
                  </div>
                  <div className="font-oswald text-xl font-bold text-blue-400 mt-2">
                    R$ 20.520,30
                  </div>
                  <p className="text-[11px] font-barlow text-gray-400 mt-1">
                    Complemento apurado (jun a out/2026). Não dividido entre ingressos e bar por falta de extrato.
                  </p>
                </div>

                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-emerald-50/60' : 'bg-emerald-500/10 border-emerald-500/30'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase text-emerald-400 font-bold flex items-center gap-1.5">
                      <Percent size={16} weight="bold" /> Proporção Estratégica
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                      PROPORÇÃO 2:1
                    </span>
                  </div>
                  <div className="font-oswald text-xl font-bold text-emerald-400 mt-2">
                    2 Ingressos : 1 Bar
                  </div>
                  <p className="text-[11px] font-barlow text-gray-400 mt-1">
                    Para cada R$ 100,00 faturados pelo clube, em média R$ 66 vêm de Ingressos e R$ 34 de Bar.
                  </p>
                </div>
              </div>

              {/* GRÁFICO 1: EVOLUÇÃO ANUAL ENTRADAS VS BAR */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-barlow text-gray-400">
                  <span className="font-semibold uppercase tracking-wider text-gray-300">
                    Composição Anual das Receitas Identificadas (PDFs DataCaixa)
                  </span>
                  <span className="text-gray-500">Valores em R$ (Exclui projeções e Balcão PDV)</span>
                </div>
                <div className={`p-4 rounded-xl border ${borderLight} h-72 w-full`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartDataEntradasBar} margin={{ top: 15, right: 20, left: 15, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#222'} vertical={false} />
                      <XAxis dataKey="ano" stroke={isLight ? '#64748b' : '#666'} tick={{ fill: isLight ? '#475569' : '#888', fontSize: 12, fontWeight: 'bold' }} />
                      <YAxis stroke={isLight ? '#64748b' : '#666'} tick={{ fill: isLight ? '#475569' : '#888', fontSize: 10 }} tickFormatter={(val) => `R$ ${(val / 1000).toFixed(0)}k`} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isLight ? '#ffffff' : '#0d0d0d', 
                          borderColor: isLight ? '#cbd5e1' : '#333', 
                          color: isLight ? '#0f172a' : '#ffffff',
                          fontSize: '12px',
                          borderRadius: '8px'
                        }}
                        formatter={(val: any, name: any) => [
                          formatarBRL(Number(val)), 
                          name === 'entradas' ? 'Ingressos / Entradas' : 'Bar & Produtos'
                        ]}
                      />
                      <Legend 
                        formatter={(val) => val === 'entradas' ? 'Ingressos / Entradas (66%)' : 'Bar e Produtos (34%)'}
                        wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                      />
                      <Bar dataKey="entradas" fill="#ff4d00" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="bar" fill="#eab308" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* TABELA DE COMPOSIÇÃO ANUAL */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-barlow border-collapse">
                  <thead>
                    <tr className={`border-b ${borderLight} ${headerBg} font-oswald uppercase text-[11px] tracking-wider`}>
                      <th className="py-2.5 px-3">Ano</th>
                      <th className="py-2.5 px-3 text-right text-[#ff4d00]">Entradas (R$)</th>
                      <th className="py-2.5 px-3 text-right text-[#ff4d00]">Part. Entradas (%)</th>
                      <th className="py-2.5 px-3 text-right text-amber-500">Bar e Produtos (R$)</th>
                      <th className="py-2.5 px-3 text-right text-amber-500">Part. Bar (%)</th>
                      <th className="py-2.5 px-3 text-right">Total Classificado (R$)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {COMPOSICAO_ANUAL.map((item) => (
                      <tr key={String(item.ano)} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-2.5 px-3 font-semibold font-oswald text-sm">
                          {item.ano}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#ff4d00]">
                          {formatarBRL(item.entradas)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#ff4d00]">
                          {item.participacaoEntradasPct.toFixed(2)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-amber-500">
                          {formatarBRL(item.barEProdutos)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-amber-500">
                          {item.participacaoBarPct.toFixed(2)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold">
                          {formatarBRL(item.totalClassificado)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className={`border-t-2 ${borderLight} font-oswald uppercase text-xs font-bold ${isLight ? 'bg-slate-100' : 'bg-white/5'}`}>
                      <td className="py-3 px-3">Total Acumulado</td>
                      <td className="py-3 px-3 text-right text-[#ff4d00]">{formatarBRL(881793.65)}</td>
                      <td className="py-3 px-3 text-right text-[#ff4d00]">66,17%</td>
                      <td className="py-3 px-3 text-right text-amber-500">{formatarBRL(446169.23)}</td>
                      <td className="py-3 px-3 text-right text-amber-500">33,83%</td>
                      <td className="py-3 px-3 text-right">{formatarBRL(1327962.88)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* SEÇÃO INTERATIVA: ANÁLISE MÊS A MÊS DE ENTRADAS VS BAR POR ANO */}
              <div className={`p-4 md:p-5 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'} space-y-4`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-oswald text-sm uppercase tracking-wider font-bold flex items-center gap-2">
                      <Calendar size={18} className="text-[#ff4d00]" />
                      Análise Mensal Entradas vs Bar
                    </h4>
                    <p className="text-xs font-barlow text-gray-400">
                      Selecione o ano para comparar a distribuição mês a mês das receitas.
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 bg-black/30 p-1 rounded-xl border border-white/10">
                    {(['2026', '2025', '2024', '2023', '2022'] as const).map((ano) => (
                      <button
                        key={ano}
                        onClick={() => setAnoSelecionadoMix(ano)}
                        className={`px-3 py-1 rounded-lg text-xs font-oswald font-bold transition-all cursor-pointer ${
                          anoSelecionadoMix === ano
                            ? 'bg-[#ff4d00] text-white shadow-sm'
                            : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        {ano}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartDataMixMeses} margin={{ top: 10, right: 15, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#222'} vertical={false} />
                      <XAxis dataKey="mes" stroke={isLight ? '#64748b' : '#666'} tick={{ fill: isLight ? '#475569' : '#888', fontSize: 11 }} />
                      <YAxis stroke={isLight ? '#64748b' : '#666'} tick={{ fill: isLight ? '#475569' : '#888', fontSize: 10 }} tickFormatter={(val) => `R$ ${(val / 1000).toFixed(0)}k`} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isLight ? '#ffffff' : '#0d0d0d', 
                          borderColor: isLight ? '#cbd5e1' : '#333', 
                          color: isLight ? '#0f172a' : '#ffffff',
                          fontSize: '12px',
                          borderRadius: '8px'
                        }}
                        formatter={(val: any, name: any) => [
                          formatarBRL(Number(val)), 
                          name === 'entradas' ? 'Ingressos' : name === 'bar' ? 'Bar e Consumação' : 'Faturamento Total Ajustado'
                        ]}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                      <Bar dataKey="entradas" fill="#ff4d00" name="Ingressos" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="bar" fill="#eab308" name="Bar / Consumação" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* DETALHAMENTO DO BALCÃO PDV 2026 */}
              <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'} space-y-3`}>
                <div className="flex items-center justify-between">
                  <h4 className="font-oswald text-xs uppercase tracking-wider text-blue-400 font-bold flex items-center gap-1.5">
                    <Coins size={16} /> Detalhamento do Complemento Balcão PDV (2026)
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/20 text-blue-400">
                    Regra: 30% sobre o informado
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-barlow border-collapse">
                    <thead>
                      <tr className={`border-b ${borderLight} font-oswald uppercase text-[10px] text-gray-400`}>
                        <th className="py-2 px-3">Mês</th>
                        <th className="py-2 px-3 text-right">Balcão PDV Informado</th>
                        <th className="py-2 px-3 text-right">% Considerado</th>
                        <th className="py-2 px-3 text-right text-blue-400">Acréscimo no Caixa (30%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {BALCAO_PDV_2026_DETALHE.meses.map((m) => (
                        <tr key={m.mes} className="hover:bg-white/[0.02]">
                          <td className="py-2 px-3 font-semibold">{m.mes}</td>
                          <td className="py-2 px-3 text-right">{formatarBRL(m.informado)}</td>
                          <td className="py-2 px-3 text-right">{m.percentual}%</td>
                          <td className="py-2 px-3 text-right font-bold text-blue-400">{formatarBRL(m.valor30Pct)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className={`border-t font-oswald uppercase text-xs font-bold ${isLight ? 'bg-slate-100' : 'bg-white/5'}`}>
                        <td className="py-2.5 px-3">Total Distribuído</td>
                        <td className="py-2.5 px-3 text-right">{formatarBRL(BALCAO_PDV_2026_DETALHE.totalInformado)}</td>
                        <td className="py-2.5 px-3 text-right">30%</td>
                        <td className="py-2.5 px-3 text-right text-blue-400">{formatarBRL(BALCAO_PDV_2026_DETALHE.totalDistribuido30Pct)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                <p className="text-[11px] font-barlow text-gray-400 italic">
                  * Os R$ 219,00 restantes do relatório do Balcão PDV referem-se a um acerto operacional avulso (segunda-feira) sem mês discriminado e não foram distribuídos na grade mensal.
                </p>
              </div>

              {/* NOTA DE CONCILIAÇÃO FINANCEIRA */}
              <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-start gap-3">
                <WarningCircle size={20} className="text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-oswald text-xs uppercase tracking-wider text-amber-400 font-bold">
                    Atenção à Conciliação Financeira
                  </div>
                  <p className="text-xs font-barlow text-gray-300 leading-relaxed">
                    Existe uma diferença entre a soma das receitas classificadas em ingressos e bar e o faturamento geral extraído dos fechamentos, sobretudo em 2024 e 2026. Por isso, as tabelas ainda refletem a apuração de produtos do DataCaixa. No caso de 2026, a parcela de R$ 20.520,30 do Balcão PDV compõe o faturamento geral, mas permanece discriminada à parte até que haja a abertura individual entre ingressos e consumação.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ABA 3: GRÁFICO DE CURVAS MENSAIS MULTIANUAIS */}
          {subTab === 'grafico_linhas' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs font-barlow text-gray-500">
                <span>Evolução comparativa da sazonalidade de Janeiro a Dezembro para cada ano (R$).</span>
                <span className="text-[#ff4d00] font-bold">Destaque 2026: pico histórico em Agosto (R$ 43.251,45)</span>
              </div>
              <div className={`p-4 rounded-xl border ${borderLight} h-80 w-full`}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartDataMeses} margin={{ top: 15, right: 20, left: 15, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#222'} vertical={false} />
                    <XAxis 
                      dataKey="mes" 
                      stroke={isLight ? '#64748b' : '#666'} 
                      tick={{ fill: isLight ? '#475569' : '#888', fontSize: 11 }} 
                    />
                    <YAxis 
                      stroke={isLight ? '#64748b' : '#666'} 
                      tick={{ fill: isLight ? '#475569' : '#888', fontSize: 10 }}
                      tickFormatter={(val) => `R$ ${(val / 1000).toFixed(0)}k`}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: isLight ? '#ffffff' : '#0d0d0d', 
                        borderColor: isLight ? '#cbd5e1' : '#333', 
                        color: isLight ? '#0f172a' : '#ffffff',
                        fontSize: '12px',
                        borderRadius: '8px'
                      }}
                      formatter={(value: any) => [formatarBRL(Number(value)), '']}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                    <Line type="monotone" dataKey="2022" stroke="#94a3b8" strokeWidth={1.5} dot={{ r: 2 }} />
                    <Line type="monotone" dataKey="2023" stroke="#3b82f6" strokeWidth={1.5} dot={{ r: 2 }} />
                    <Line type="monotone" dataKey="2024" stroke="#a855f7" strokeWidth={1.5} dot={{ r: 2 }} />
                    <Line type="monotone" dataKey="2025" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="2026 Ajustado" stroke="#ff4d00" strokeWidth={3.5} dot={{ r: 4, fill: '#ff4d00' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ABA 4: GRÁFICO DE CRESCIMENTO ANUAL */}
          {subTab === 'grafico_anos' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs font-barlow text-gray-500">
                <span>Crescimento anual do faturamento acumulado de 2022 a 2026 (R$).</span>
                <span className="text-emerald-500 font-bold">+135,46% de crescimento total acumulado desde 2022</span>
              </div>
              <div className={`p-4 rounded-xl border ${borderLight} h-80 w-full`}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartDataAnos} margin={{ top: 15, right: 20, left: 15, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#222'} vertical={false} />
                    <XAxis 
                      dataKey="ano" 
                      stroke={isLight ? '#64748b' : '#666'} 
                      tick={{ fill: isLight ? '#475569' : '#888', fontSize: 12, fontWeight: 'bold' }} 
                    />
                    <YAxis 
                      stroke={isLight ? '#64748b' : '#666'} 
                      tick={{ fill: isLight ? '#475569' : '#888', fontSize: 10 }}
                      tickFormatter={(val) => `R$ ${(val / 1000).toFixed(0)}k`}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: isLight ? '#ffffff' : '#0d0d0d', 
                        borderColor: isLight ? '#cbd5e1' : '#333', 
                        color: isLight ? '#0f172a' : '#ffffff',
                        fontSize: '12px',
                        borderRadius: '8px'
                      }}
                      formatter={(val: any) => [formatarBRL(Number(val)), 'Faturamento Anual']}
                    />
                    <Bar 
                      dataKey="faturamento" 
                      fill="#ff4d00" 
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ABA 5: NOTAS METODOLÓGICAS E REGRAS */}
          {subTab === 'regras' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={`p-4 rounded-xl border ${borderLight} flex flex-col gap-2.5 ${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'}`}>
                <h4 className="font-oswald text-xs uppercase tracking-wider text-[#ff4d00] font-bold flex items-center gap-1.5">
                  <Info size={16} /> Metodologia Aplicada em 2026
                </h4>
                <ul className="text-xs font-barlow text-gray-400 space-y-1.5 list-disc pl-4">
                  <li><strong>Base Principal:</strong> DataCaixa / Relatórios em PDF da operação.</li>
                  <li><strong>Complemento PDV:</strong> Adicionados 30% do faturamento registrado no Balcão PDV exclusivamente nos meses de Junho, Julho, Agosto, Setembro e Outubro de 2026 (R$ 20.520,30 adicionados).</li>
                  <li><strong>Projeção de Fim de Ano:</strong> Novembro e Dezembro de 2026 mantidos como projeções estimadas com base no histórico do DataCaixa.</li>
                  <li><strong>Ajuste Operacional:</strong> R$ 219,00 avulso na segunda-feira reservado para conciliação contábil geral.</li>
                  <li><strong>Divisão Ingressos vs Bar:</strong> Entradas apuradas exclusivamente no grupo ENTRADAS (~66%), enquanto Bar e consumo apurados nos demais grupos de produtos (~34%).</li>
                </ul>
              </div>

              <div className={`p-4 rounded-xl border ${borderLight} flex flex-col gap-2.5 ${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'}`}>
                <h4 className="font-oswald text-xs uppercase tracking-wider text-emerald-400 font-bold flex items-center gap-1.5">
                  <Sparkle size={16} /> Destaques & Melhores Meses da História
                </h4>
                <div className="space-y-1.5 text-xs font-barlow">
                  {METADADOS_HISTORICO.melhoresMesesHistorico.map((m, idx) => (
                    <div key={idx} className="flex justify-between items-center py-1 border-b border-white/5">
                      <span className="font-semibold text-gray-300">#{idx + 1} {m.mesAno}</span>
                      <span className="font-bold text-[#ff4d00] font-oswald">{formatarBRL(m.valor)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
