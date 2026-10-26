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
  CaretUp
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
  METADADOS_HISTORICO, 
  formatarBRL, 
  formatarNumeroBRL,
  getChartDataMesAMes,
  getChartDataCrescimentoAnual
} from '../../../../data/historicoFaturamento';

interface PDVHistoricoMetricasProps {
  theme?: 'light' | 'dark';
}

export function PDVHistoricoMetricas({ theme = 'light' }: PDVHistoricoMetricasProps) {
  const isLight = theme === 'light';
  const [subTab, setSubTab] = useState<'tabela' | 'grafico_linhas' | 'grafico_anos' | 'regras'>('tabela');
  const [isExpanded, setIsExpanded] = useState(true);

  const chartDataMeses = getChartDataMesAMes();
  const chartDataAnos = getChartDataCrescimentoAnual();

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
              Base de inteligência para comparações anuais, projeções de metas e análise de sazonalidade do RG Bar Club.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto">
          {/* BOTÕES DE NAVEGAÇÃO DE ABAS */}
          <div className={`flex p-1 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-100' : 'bg-black/40'}`}>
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
            className={`p-2 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-white/5 hover:bg-white/10 text-gray-300'} transition-all cursor-pointer`}
            title={isExpanded ? 'Recolher painel' : 'Expandir painel'}
          >
            {isExpanded ? <CaretUp size={16} /> : <CaretDown size={16} />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-5 md:p-6 flex flex-col gap-6">
          {/* CARDS RESUMO ANUAIS */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {HISTORICO_ANOS.map((anoInfo) => {
              const is2026 = String(anoInfo.ano).includes('2026');
              return (
                <div 
                  key={String(anoInfo.ano)} 
                  className={`p-3.5 rounded-xl border flex flex-col justify-between transition-all relative overflow-hidden ${
                    is2026
                      ? 'border-[#ff4d00] bg-gradient-to-br from-[#ff4d00]/10 via-transparent to-transparent shadow-[0_0_20px_rgba(255,77,0,0.15)]'
                      : borderLight
                  } ${isLight ? 'bg-slate-50/60' : 'bg-white/[0.02]'}`}
                >
                  {is2026 && (
                    <div className="absolute -right-6 -top-6 w-14 h-14 bg-[#ff4d00]/20 rounded-full blur-lg pointer-events-none" />
                  )}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`font-oswald text-sm font-bold uppercase tracking-wider ${is2026 ? 'text-[#ff4d00]' : isLight ? 'text-slate-700' : 'text-gray-300'}`}>
                        {anoInfo.ano}
                      </span>
                      {anoInfo.crescimentoPercentual !== null && (
                        <span className={`text-[11px] font-oswald font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                          anoInfo.crescimentoPercentual >= 0
                            ? 'text-emerald-500 bg-emerald-500/10'
                            : 'text-red-500 bg-red-500/10'
                        }`}>
                          <ArrowUpRight size={12} /> +{anoInfo.crescimentoPercentual.toFixed(1).replace('.', ',')}%
                        </span>
                      )}
                    </div>
                    <div className={`font-oswald text-base sm:text-lg font-bold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      {formatarBRL(anoInfo.faturamentoTotal)}
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-white/5 text-[10px] font-barlow text-gray-500 flex justify-between items-center">
                    {anoInfo.variacaoValor ? (
                      <span className="text-emerald-500 font-semibold">
                        +{formatarBRL(anoInfo.variacaoValor)} vs ano ant.
                      </span>
                    ) : (
                      <span>Ano base inicial</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* CONTEÚDO DA ABA SELECIONADA */}

          {/* ABA 1: TABELA COMPARATIVA MÊS A MÊS */}
          {subTab === 'tabela' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs font-barlow text-gray-500">
                <span>Valores em Reais (R$). *2026 ajustado com DataCaixa + 30% Balcão PDV (jun-out).</span>
                <span className="hidden sm:inline">Legenda: <strong className="text-[#ff4d00]">Laranja</strong> = Maior faturamento do mês na história</span>
              </div>

              <div className={`overflow-x-auto rounded-xl border ${borderLight} custom-scrollbar`}>
                <table className="w-full text-left border-collapse text-xs md:text-sm font-barlow">
                  <thead>
                    <tr className={`${headerBg} border-b ${borderLight} font-oswald uppercase tracking-wider text-[11px] md:text-xs`}>
                      <th className="py-3 px-4 font-bold">Mês</th>
                      <th className="py-3 px-4 font-bold text-right">2022</th>
                      <th className="py-3 px-4 font-bold text-right">2023</th>
                      <th className="py-3 px-4 font-bold text-right">2024</th>
                      <th className="py-3 px-4 font-bold text-right">2025</th>
                      <th className="py-3 px-4 font-bold text-right bg-[#ff4d00]/10 text-[#ff4d00]">2026 Ajustado *</th>
                      <th className="py-3 px-4 font-bold text-center">Status 2026</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {HISTORICO_MESES.map((m) => {
                      // Descobrir maior valor da linha
                      const valoresLinha = [
                        m.faturamento2022, 
                        m.faturamento2023, 
                        m.faturamento2024 || 0, 
                        m.faturamento2025, 
                        m.faturamento2026
                      ];
                      const maxLinha = Math.max(...valoresLinha);

                      return (
                        <tr 
                          key={m.mesNumero} 
                          className={`hover:${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'} transition-colors`}
                        >
                          <td className="py-2.5 px-4 font-oswald uppercase tracking-wider font-semibold text-gray-300">
                            {m.mesNome}
                          </td>
                          <td className={`py-2.5 px-4 text-right ${m.faturamento2022 === maxLinha ? 'text-[#ff4d00] font-bold' : ''}`}>
                            {formatarNumeroBRL(m.faturamento2022)}
                          </td>
                          <td className={`py-2.5 px-4 text-right ${m.faturamento2023 === maxLinha ? 'text-[#ff4d00] font-bold' : ''}`}>
                            {formatarNumeroBRL(m.faturamento2023)}
                          </td>
                          <td className={`py-2.5 px-4 text-right ${m.faturamento2024 === null ? 'text-gray-500' : m.faturamento2024 === maxLinha ? 'text-[#ff4d00] font-bold' : ''}`}>
                            {m.faturamento2024 !== null ? formatarNumeroBRL(m.faturamento2024) : '—'}
                          </td>
                          <td className={`py-2.5 px-4 text-right ${m.faturamento2025 === maxLinha ? 'text-[#ff4d00] font-bold' : ''}`}>
                            {formatarNumeroBRL(m.faturamento2025)}
                          </td>
                          <td className={`py-2.5 px-4 text-right font-bold bg-[#ff4d00]/5 ${m.faturamento2026 === maxLinha ? 'text-[#ff4d00]' : isLight ? 'text-slate-900' : 'text-white'}`}>
                            {formatarNumeroBRL(m.faturamento2026)}
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            {m.is2026ComplementadoPDV ? (
                              <span className="text-[10px] font-oswald uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/30">
                                +30% Balcão
                              </span>
                            ) : m.is2026Projecao ? (
                              <span className="text-[10px] font-oswald uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 font-bold border border-amber-500/30">
                                Projeção
                              </span>
                            ) : (
                              <span className="text-[10px] font-oswald uppercase tracking-wider px-2 py-0.5 rounded bg-white/5 text-gray-400">
                                DataCaixa
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}

                    {/* LINHA DE TOTAIS */}
                    <tr className={`${headerBg} font-oswald text-xs md:text-sm font-bold border-t-2 border-[#ff4d00]/50`}>
                      <td className="py-3 px-4 uppercase tracking-wider text-[#ff4d00]">TOTAL ANUAL</td>
                      <td className="py-3 px-4 text-right">{formatarBRL(170610.52)}</td>
                      <td className="py-3 px-4 text-right">{formatarBRL(243317.50)}</td>
                      <td className="py-3 px-4 text-right">{formatarBRL(267152.29)}</td>
                      <td className="py-3 px-4 text-right">{formatarBRL(324587.57)}</td>
                      <td className="py-3 px-4 text-right bg-[#ff4d00]/20 text-[#ff4d00] text-sm md:text-base font-extrabold shadow-sm">
                        {formatarBRL(401731.42)}
                      </td>
                      <td className="py-3 px-4 text-center text-[10px] text-emerald-400 uppercase font-bold">
                        🏆 RECORDE (+23,77%)
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ABA 2: GRÁFICO DE CURVAS MENSAIS COMPARATIVAS */}
          {subTab === 'grafico_linhas' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs font-barlow text-gray-500">
                <span>Evolução do faturamento mês a mês ao longo dos anos (Jan a Dez).</span>
                <span className="text-[#ff4d00] font-bold">2026 destaca-se na liderança em 9 dos 12 meses.</span>
              </div>
              <div className={`p-4 rounded-xl border ${borderLight} h-80 w-full`}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartDataMeses} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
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

          {/* ABA 3: GRÁFICO DE CRESCIMENTO ANUAL */}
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

          {/* ABA 4: NOTAS METODOLÓGICAS E REGRAS */}
          {subTab === 'regras' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={`p-4 rounded-xl border ${borderLight} flex flex-col gap-2.5 ${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'}`}>
                <h4 className="font-oswald text-xs uppercase tracking-wider text-[#ff4d00] font-bold flex items-center gap-1.5">
                  <Info size={16} /> Metodologia Aplicada em 2026
                </h4>
                <ul className="text-xs font-barlow text-gray-400 space-y-1.5 list-disc pl-4">
                  <li><strong>Base Principal:</strong> DataCaixa / Relatórios em PDF da operação.</li>
                  <li><strong>Complemento PDV:</strong> Adicionados 30% do faturamento registrado no Balcão PDV exclusivamente nos meses de Junho, Julho, Agosto, Setembro e Outubro de 2026.</li>
                  <li><strong>Projeção de Fim de Ano:</strong> Novembro e Dezembro de 2026 mantidos como projeções estimadas com base no histórico do DataCaixa.</li>
                  <li><strong>Ajuste Operacional:</strong> R$ 219,00 avulso na segunda-feira reservado para conciliação contábil geral.</li>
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
