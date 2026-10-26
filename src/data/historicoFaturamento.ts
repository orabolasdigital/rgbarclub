/**
 * HISTÓRICO CONSOLIDADO DE FATURAMENTO (2022 - 2026)
 * Base de dados com o histórico de 5 anos de faturamento do RG Bar Club.
 * 
 * Regra aplicada em 2026:
 * - Base principal: DataCaixa / PDFs
 * - Complemento: 30% do faturamento do Balcão PDV (junho a outubro de 2026)
 * - Novembro e Dezembro de 2026: Projeções do DataCaixa
 * - Ajuste operacional avulso: R$ 219,00 no Balcão PDV (segunda-feira avulsa)
 * 
 * Separação Ingressos/Entradas vs Bar/Consumação:
 * - Ingressos: Receita identificada no grupo ENTRADAS dos PDFs do DataCaixa (~66% da receita total)
 * - Bar/Produtos: Receita dos demais grupos de produtos dos PDFs (~34% da receita total)
 * - Complemento Balcão PDV em 2026: R$ 20.520,30 distribuídos entre Junho e Outubro
 */

export interface MesHistorico {
  mesNumero: number; // 1 a 12
  mesNome: string;   // 'Janeiro', 'Fevereiro', etc.
  mesAbrev: string;  // 'Jan', 'Fev', etc.
  faturamento2022: number;
  faturamento2023: number;
  faturamento2024: number | null; // Dezembro/2024 sem dados
  faturamento2025: number;
  faturamento2026: number;
  is2026Projecao?: boolean;
  is2026ComplementadoPDV?: boolean;
  obs?: string;
}

export interface AnoResumo {
  ano: number | string;
  faturamentoTotal: number;
  crescimentoPercentual: number | null; // vs ano anterior
  variacaoValor: number | null;         // em R$
  nota?: string;
}

export interface ComposicaoAnualItem {
  ano: number | string;
  entradas: number;
  barEProdutos: number;
  totalClassificado: number;
  participacaoEntradasPct: number;
  participacaoBarPct: number;
  nota?: string;
}

export interface MesCategoriaHistorico {
  mesNumero: number;
  mesNome: string;
  mesAbrev: string;
  entradas: {
    2022: number;
    2023: number;
    2024: number | null;
    2025: number;
    2026: number | null;
  };
  bar: {
    2022: number;
    2023: number;
    2024: number | null;
    2025: number;
    2026: number | null;
  };
  pdv2026?: {
    informado: number;
    trintaPct: number;
  };
  totalGeralAjustado: {
    2022: number;
    2023: number;
    2024: number | null;
    2025: number;
    2026: number;
  };
}

export const HISTORICO_MESES: MesHistorico[] = [
  {
    mesNumero: 1,
    mesNome: 'Janeiro',
    mesAbrev: 'Jan',
    faturamento2022: 12346.01,
    faturamento2023: 14915.00,
    faturamento2024: 20661.00,
    faturamento2025: 8699.20,
    faturamento2026: 34506.00,
    obs: '2025 com dados parciais em janeiro'
  },
  {
    mesNumero: 2,
    mesNome: 'Fevereiro',
    mesAbrev: 'Fev',
    faturamento2022: 14990.00,
    faturamento2023: 18168.00,
    faturamento2024: 22633.00,
    faturamento2025: 26401.00,
    faturamento2026: 28199.00
  },
  {
    mesNumero: 3,
    mesNome: 'Março',
    mesAbrev: 'Mar',
    faturamento2022: 15355.50,
    faturamento2023: 21610.00,
    faturamento2024: 32155.00,
    faturamento2025: 26978.80,
    faturamento2026: 36209.00
  },
  {
    mesNumero: 4,
    mesNome: 'Abril',
    mesAbrev: 'Abr',
    faturamento2022: 15183.00,
    faturamento2023: 19655.00,
    faturamento2024: 30921.10,
    faturamento2025: 29932.00,
    faturamento2026: 40386.40,
    obs: 'Segundo melhor mês de 2026'
  },
  {
    mesNumero: 5,
    mesNome: 'Maio',
    mesAbrev: 'Mai',
    faturamento2022: 13983.00,
    faturamento2023: 21270.00,
    faturamento2024: 22913.10,
    faturamento2025: 26585.02,
    faturamento2026: 30715.00
  },
  {
    mesNumero: 6,
    mesNome: 'Junho',
    mesAbrev: 'Jun',
    faturamento2022: 15346.00,
    faturamento2023: 19133.00,
    faturamento2024: 14575.00,
    faturamento2025: 29409.00,
    faturamento2026: 31576.85,
    is2026ComplementadoPDV: true,
    obs: 'Acréscimo de 30% do Balcão PDV aplicado'
  },
  {
    mesNumero: 7,
    mesNome: 'Julho',
    mesAbrev: 'Jul',
    faturamento2022: 17523.00,
    faturamento2023: 17269.00,
    faturamento2024: 24613.00,
    faturamento2025: 31287.00,
    faturamento2026: 29444.95,
    is2026ComplementadoPDV: true,
    obs: 'Acréscimo de 30% do Balcão PDV aplicado'
  },
  {
    mesNumero: 8,
    mesNome: 'Agosto',
    mesAbrev: 'Ago',
    faturamento2022: 12048.00,
    faturamento2023: 19126.00,
    faturamento2024: 30229.00,
    faturamento2025: 32587.00,
    faturamento2026: 43251.45,
    is2026ComplementadoPDV: true,
    obs: 'Recorde histórico do clube com R$ 43.251,45 (+30% PDV)'
  },
  {
    mesNumero: 9,
    mesNome: 'Setembro',
    mesAbrev: 'Set',
    faturamento2022: 13646.00,
    faturamento2023: 22622.50,
    faturamento2024: 21120.00,
    faturamento2025: 27463.00,
    faturamento2026: 32138.95,
    is2026ComplementadoPDV: true,
    obs: 'Acréscimo de 30% do Balcão PDV aplicado'
  },
  {
    mesNumero: 10,
    mesNome: 'Outubro',
    mesAbrev: 'Out',
    faturamento2022: 12777.00,
    faturamento2023: 17929.00,
    faturamento2024: 29559.99,
    faturamento2025: 28856.55,
    faturamento2026: 33074.22,
    is2026ComplementadoPDV: true,
    obs: 'DataCaixa projetado + 30% Balcão PDV informado'
  },
  {
    mesNumero: 11,
    mesNome: 'Novembro',
    mesAbrev: 'Nov',
    faturamento2022: 14969.01,
    faturamento2023: 23586.00,
    faturamento2024: 17772.10,
    faturamento2025: 32089.00,
    faturamento2026: 35412.68,
    is2026Projecao: true,
    obs: 'Projeção do DataCaixa'
  },
  {
    mesNumero: 12,
    mesNome: 'Dezembro',
    mesAbrev: 'Dez',
    faturamento2022: 12444.00,
    faturamento2023: 28034.00,
    faturamento2024: null,
    faturamento2025: 24300.00,
    faturamento2026: 26816.92,
    is2026Projecao: true,
    obs: '2024 sem dados; 2026 projeção DataCaixa'
  }
];

export const HISTORICO_ANOS: AnoResumo[] = [
  {
    ano: 2022,
    faturamentoTotal: 170610.52,
    crescimentoPercentual: null,
    variacaoValor: null,
    nota: 'Ano base inicial da série histórica'
  },
  {
    ano: 2023,
    faturamentoTotal: 243317.50,
    crescimentoPercentual: 42.62,
    variacaoValor: 72706.98,
    nota: 'Forte expansão (+42,62%)'
  },
  {
    ano: 2024,
    faturamentoTotal: 267152.29,
    crescimentoPercentual: 9.80,
    variacaoValor: 23834.79,
    nota: 'Ano com Dezembro não contabilizado'
  },
  {
    ano: 2025,
    faturamentoTotal: 324587.57,
    crescimentoPercentual: 21.50,
    variacaoValor: 57435.28,
    nota: 'Janeiro com contabilização parcial'
  },
  {
    ano: '2026 (Ajustado)',
    faturamentoTotal: 401731.42,
    crescimentoPercentual: 23.77,
    variacaoValor: 77143.85,
    nota: 'Recorde histórico (+23,77%). DataCaixa + 30% Balcão PDV (jun-out)'
  }
];

export const COMPOSICAO_ANUAL: ComposicaoAnualItem[] = [
  {
    ano: 2022,
    entradas: 110091.41,
    barEProdutos: 62105.34,
    totalClassificado: 172196.75,
    participacaoEntradasPct: 63.93,
    participacaoBarPct: 36.07
  },
  {
    ano: 2023,
    entradas: 163528.68,
    barEProdutos: 81134.00,
    totalClassificado: 244662.68,
    participacaoEntradasPct: 66.84,
    participacaoBarPct: 33.16
  },
  {
    ano: 2024,
    entradas: 184295.78,
    barEProdutos: 95672.98,
    totalClassificado: 279968.76,
    participacaoEntradasPct: 65.83,
    participacaoBarPct: 34.17
  },
  {
    ano: 2025,
    entradas: 220686.33,
    barEProdutos: 103901.25,
    totalClassificado: 324587.58,
    participacaoEntradasPct: 67.99,
    participacaoBarPct: 32.01
  },
  {
    ano: '2026*',
    entradas: 203191.45,
    barEProdutos: 103356.66,
    totalClassificado: 306548.11,
    participacaoEntradasPct: 66.28,
    participacaoBarPct: 33.72,
    nota: 'Exclusivamente produtos identificados DataCaixa. Sem complemento PDV e nov/dez.'
  }
];

export const HISTORICO_CATEGORIAS_MES: MesCategoriaHistorico[] = [
  {
    mesNumero: 1, mesNome: 'Janeiro', mesAbrev: 'Jan',
    entradas: { 2022: 7842.64, 2023: 9259.78, 2024: 13473.53, 2025: 5398.70, 2026: 22404.46 },
    bar: { 2022: 4503.39, 2023: 5833.25, 2024: 7187.47, 2025: 3300.50, 2026: 12101.54 },
    totalGeralAjustado: { 2022: 12346.01, 2023: 14915.00, 2024: 20661.00, 2025: 8699.20, 2026: 34506.00 }
  },
  {
    mesNumero: 2, mesNome: 'Fevereiro', mesAbrev: 'Fev',
    entradas: { 2022: 9841.94, 2023: 11622.04, 2024: 16131.36, 2025: 16874.20, 2026: 20004.83 },
    bar: { 2022: 5228.06, 2023: 6546.00, 2024: 6590.72, 2025: 9526.81, 2026: 8194.17 },
    totalGeralAjustado: { 2022: 14990.00, 2023: 18168.00, 2024: 22633.00, 2025: 26401.00, 2026: 28199.00 }
  },
  {
    mesNumero: 3, mesNome: 'Março', mesAbrev: 'Mar',
    entradas: { 2022: 10752.09, 2023: 14693.79, 2024: 22054.26, 2025: 18196.42, 2026: 24070.90 },
    bar: { 2022: 4771.41, 2023: 6916.24, 2024: 10155.80, 2025: 8782.38, 2026: 12138.10 },
    totalGeralAjustado: { 2022: 15355.50, 2023: 21610.00, 2024: 32155.00, 2025: 26978.80, 2026: 36209.00 }
  },
  {
    mesNumero: 4, mesNome: 'Abril', mesAbrev: 'Abr',
    entradas: { 2022: 10496.75, 2023: 13810.75, 2024: 23850.62, 2025: 20440.23, 2026: 24851.43 },
    bar: { 2022: 4687.27, 2023: 5923.28, 2024: 13369.55, 2025: 9491.77, 2026: 14769.97 },
    totalGeralAjustado: { 2022: 15183.00, 2023: 19655.00, 2024: 30921.10, 2025: 29932.00, 2026: 40386.40 }
  },
  {
    mesNumero: 5, mesNome: 'Maio', mesAbrev: 'Mai',
    entradas: { 2022: 8703.70, 2023: 14193.66, 2024: 17090.28, 2025: 18307.18, 2026: 17048.02 },
    bar: { 2022: 5444.38, 2023: 7352.36, 2024: 8989.90, 2025: 8277.84, 2026: 8759.98 },
    totalGeralAjustado: { 2022: 13983.00, 2023: 21270.00, 2024: 22913.10, 2025: 26585.02, 2026: 30715.00 }
  },
  {
    mesNumero: 6, mesNome: 'Junho', mesAbrev: 'Jun',
    entradas: { 2022: 9432.30, 2023: 13557.66, 2024: 11498.80, 2025: 20304.13, 2026: 20645.72 },
    bar: { 2022: 5970.71, 2023: 5864.35, 2024: 5513.22, 2025: 9104.87, 2026: 10227.78 },
    pdv2026: { informado: 2344.50, trintaPct: 703.35 },
    totalGeralAjustado: { 2022: 15346.00, 2023: 19133.00, 2024: 14575.00, 2025: 29409.00, 2026: 31576.85 }
  },
  {
    mesNumero: 7, mesNome: 'Julho', mesAbrev: 'Jul',
    entradas: { 2022: 11199.73, 2023: 11565.61, 2024: 15677.68, 2025: 20327.94, 2026: 16955.50 },
    bar: { 2022: 6326.31, 2023: 5703.39, 2024: 9605.41, 2025: 10959.06, 2026: 8185.50 },
    pdv2026: { informado: 14346.50, trintaPct: 4303.95 },
    totalGeralAjustado: { 2022: 17523.00, 2023: 17269.00, 2024: 24613.00, 2025: 31287.00, 2026: 29444.95 }
  },
  {
    mesNumero: 8, mesNome: 'Agosto', mesAbrev: 'Ago',
    entradas: { 2022: 7634.67, 2023: 12896.34, 2024: 19655.44, 2025: 22673.22, 2026: 23551.66 },
    bar: { 2022: 4505.35, 2023: 6229.66, 2024: 10672.58, 2025: 9913.78, 2026: 12260.55 },
    pdv2026: { informado: 24797.50, trintaPct: 7439.25 },
    totalGeralAjustado: { 2022: 12048.00, 2023: 19126.00, 2024: 30229.00, 2025: 32587.00, 2026: 43251.45 }
  },
  {
    mesNumero: 9, mesNome: 'Setembro', mesAbrev: 'Set',
    entradas: { 2022: 9002.44, 2023: 15098.41, 2024: 13971.37, 2025: 19158.06, 2026: 17930.83 },
    bar: { 2022: 4844.57, 2023: 7634.10, 2024: 7148.68, 2025: 8304.94, 2026: 9265.17 },
    pdv2026: { informado: 16476.50, trintaPct: 4942.95 },
    totalGeralAjustado: { 2022: 13646.00, 2023: 22622.50, 2024: 21120.00, 2025: 27463.00, 2026: 32138.95 }
  },
  {
    mesNumero: 10, mesNome: 'Outubro', mesAbrev: 'Out',
    entradas: { 2022: 8234.71, 2023: 12019.51, 2024: 18801.97, 2025: 20451.55, 2026: 15728.10 },
    bar: { 2022: 5075.32, 2023: 6067.49, 2024: 10758.02, 2025: 8405.00, 2026: 7453.90 },
    pdv2026: { informado: 10436.00, trintaPct: 3130.80 },
    totalGeralAjustado: { 2022: 12777.00, 2023: 17929.00, 2024: 29559.99, 2025: 28856.55, 2026: 33074.22 }
  },
  {
    mesNumero: 11, mesNome: 'Novembro', mesAbrev: 'Nov',
    entradas: { 2022: 9275.12, 2023: 15785.67, 2024: 12090.47, 2025: 21635.86, 2026: null },
    bar: { 2022: 5788.89, 2023: 7800.34, 2024: 5681.63, 2025: 10453.14, 2026: null },
    totalGeralAjustado: { 2022: 14969.01, 2023: 23586.00, 2024: 17772.10, 2025: 32089.00, 2026: 35412.68 }
  },
  {
    mesNumero: 12, mesNome: 'Dezembro', mesAbrev: 'Dez',
    entradas: { 2022: 7675.32, 2023: 19025.46, 2024: null, 2025: 16918.84, 2026: null },
    bar: { 2022: 4959.68, 2023: 9263.54, 2024: null, 2025: 7381.16, 2026: null },
    totalGeralAjustado: { 2022: 12444.00, 2023: 28034.00, 2024: null, 2025: 24300.00, 2026: 26816.92 }
  }
];

export const BALCAO_PDV_2026_DETALHE = {
  regra: '30% sobre o faturamento do Balcão PDV informado',
  meses: [
    { mes: 'Junho', informado: 2344.50, percentual: 30, valor30Pct: 703.35 },
    { mes: 'Julho', informado: 14346.50, percentual: 30, valor30Pct: 4303.95 },
    { mes: 'Agosto', informado: 24797.50, percentual: 30, valor30Pct: 7439.25 },
    { mes: 'Setembro', informado: 16476.50, percentual: 30, valor30Pct: 4942.95 },
    { mes: 'Outubro', informado: 10436.00, percentual: 30, valor30Pct: 3130.80 }
  ],
  totalInformado: 68401.00,
  totalDistribuido30Pct: 20520.30,
  acertoOperacionalAvulso: 219.00
};

export const METADADOS_HISTORICO = {
  ultimaAtualizacao: '2026-10-26T19:55:00.000Z',
  totalAnos: 5,
  faturamentoAcumuladoTotal: 1407400.30,
  proporcaoMixHistorico: {
    entradasPercentual: 66.17,
    barPercentual: 33.83,
    regra: 'Aproximadamente 2/3 ingressos e 1/3 consumo de bar/produtos'
  },
  melhorAno: {
    ano: '2026 (Ajustado)',
    valor: 401731.42,
    crescimentoVsAnterior: '23,77%'
  },
  melhoresMesesHistorico: [
    { mesAno: 'Agosto/2026', valor: 43251.45, destaque: 'Recorde histórico absoluto mensal' },
    { mesAno: 'Abril/2026', valor: 40386.40, destaque: '2º maior faturamento mensal' },
    { mesAno: 'Março/2026', valor: 36209.00, destaque: '3º maior faturamento mensal' },
    { mesAno: 'Novembro/2026', valor: 35412.68, destaque: 'Projeção DataCaixa' },
    { mesAno: 'Janeiro/2026', valor: 34506.00, destaque: 'Abertura de ano recorde' }
  ],
  regrasAplicadas2026: [
    'Base principal: DataCaixa / Relatórios em PDF',
    'Complemento: 30% do faturamento do Balcão PDV aplicado entre Junho e Outubro de 2026',
    'Novembro e Dezembro de 2026 mantidos como projeção do DataCaixa por ausência de dados do Balcão',
    'Ajuste operacional de R$ 219,00 avulso na segunda-feira mantido para conciliação contábil',
    'O complemento de R$ 20.520,30 de 2026 do PDV permanece classificado separadamente enquanto não houver o rateio entre Bar e Ingressos'
  ]
};

export function formatarBRL(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || isNaN(valor)) return '—';
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatarNumeroBRL(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || isNaN(valor)) return '—';
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function getChartDataMesAMes() {
  return HISTORICO_MESES.map(m => ({
    mes: m.mesAbrev,
    '2022': m.faturamento2022,
    '2023': m.faturamento2023,
    '2024': m.faturamento2024 ?? undefined,
    '2025': m.faturamento2025,
    '2026 Ajustado': m.faturamento2026
  }));
}

export function getChartDataCrescimentoAnual() {
  return HISTORICO_ANOS.map(a => ({
    ano: String(a.ano).replace(' (Ajustado)', '*'),
    faturamento: a.faturamentoTotal,
    crescimento: a.crescimentoPercentual || 0
  }));
}

export function getChartDataEntradasVsBar() {
  return COMPOSICAO_ANUAL.map(item => ({
    ano: String(item.ano),
    entradas: item.entradas,
    bar: item.barEProdutos,
    total: item.totalClassificado,
    participacaoEntradas: item.participacaoEntradasPct,
    participacaoBar: item.participacaoBarPct
  }));
}

export function getChartDataMesAMesEntradasBar(ano: '2022' | '2023' | '2024' | '2025' | '2026') {
  return HISTORICO_CATEGORIAS_MES.map(m => {
    const valEntradas = m.entradas[ano];
    const valBar = m.bar[ano];
    return {
      mes: m.mesAbrev,
      entradas: valEntradas !== null ? valEntradas : undefined,
      bar: valBar !== null ? valBar : undefined,
      totalGeral: m.totalGeralAjustado[ano]
    };
  });
}
