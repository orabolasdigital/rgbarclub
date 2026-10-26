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


// ==========================================
// FATURAMENTO E PÚBLICO POR DIA DA SEMANA
// ==========================================

export interface DiaSemanaFaturamento {
  diaId: 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab' | 'dom';
  diaNome: string;
  diaAbrev: string;
  diaNum: number; // 0=Dom, 1=Seg, 2=Ter, 3=Qua, 4=Qui, 5=Sex, 6=Sáb
  f2022: number;
  f2023: number;
  f2024: number;
  f2025: number;
  f2026: number;
  p2022: number;
  p2023: number;
  p2024: number;
  p2025: number;
  p2026: number;
  eventoEquivalente: string;
  correlacaoTema: string;
  perfil: string;
}

export interface DiaSemanaEntradasBarItem {
  dia: string;
  entradas: number;
  bar: number;
  pdv?: number;
  total: number;
}

export const CORRELACOES_TEMAS = {
  seg: {
    eventoEquivalente: 'Hot Men',
    correlacao: 'Quarta-feira',
    descricao: 'Segundas-feiras históricas compartilham o mesmo perfil de público e temática do evento Hot Men (quarta-feira).'
  },
  ter: {
    eventoEquivalente: 'Stank Gear',
    correlacao: 'Quinta-feira',
    descricao: 'Terças-feiras históricas concentravam o público de fetiche/gear, equivalente ao evento Stank Gear (quinta-feira).'
  },
  qua: {
    eventoPrincipal: 'Hot Men',
    descricao: 'Noite de quarta-feira dedicada ao Hot Men, público fiel e ticket médio equilibrado.'
  },
  qui: {
    eventoPrincipal: 'Stank Gear',
    descricao: 'Noite de fetiche, couro e gear. Grande crescimento de 2022 (R$ 16k) a 2025/2026 (R$ 51k+).'
  },
  sex: {
    eventoPrincipal: 'Festas Temáticas',
    descricao: 'Abertura do final de semana com festas temáticas rotativas e forte consumo de bar.'
  },
  sab: {
    eventoPrincipal: 'Principais Eventos / Mega Festas',
    descricao: 'O motor financeiro do clube: responde por ~45% do faturamento total e ostenta o maior ticket médio (R$ 97,20 em 2026).'
  },
  dom: {
    eventoPrincipal: 'Matinê / Day Party / Ursos',
    descricao: 'Nova frente de receita aberta com força em 2026 (R$ 33,7 mil e mais de 400 pessoas).'
  }
};

export const HISTORICO_DIAS_SEMANA: DiaSemanaFaturamento[] = [
  {
    diaId: 'seg',
    diaNome: 'Segunda-feira',
    diaAbrev: 'Seg',
    diaNum: 1,
    f2022: 22348.02,
    f2023: 11744.01,
    f2024: 1353.00,
    f2025: 436.00,
    f2026: 146.70,
    p2022: 440,
    p2023: 228,
    p2024: 28,
    p2025: 8,
    p2026: 2,
    eventoEquivalente: 'Hot Men',
    correlacaoTema: 'Quarta-feira',
    perfil: 'Migrado para Quarta-feira (Hot Men)'
  },
  {
    diaId: 'ter',
    diaNome: 'Terça-feira',
    diaAbrev: 'Ter',
    diaNum: 2,
    f2022: 16419.00,
    f2023: 18420.02,
    f2024: 17852.04,
    f2025: 16247.80,
    f2026: 0.00,
    p2022: 301,
    p2023: 337,
    p2024: 303,
    p2025: 236,
    p2026: 0,
    eventoEquivalente: 'Stank Gear',
    correlacaoTema: 'Quinta-feira',
    perfil: 'Migrado para Quinta-feira (Stank Gear)'
  },
  {
    diaId: 'qua',
    diaNome: 'Quarta-feira',
    diaAbrev: 'Qua',
    diaNum: 3,
    f2022: 29037.10,
    f2023: 38314.02,
    f2024: 32420.10,
    f2025: 26877.00,
    f2026: 24317.00,
    p2022: 554,
    p2023: 629,
    p2024: 514,
    p2025: 394,
    p2026: 312.4,
    eventoEquivalente: 'Hot Men',
    correlacaoTema: 'Hot Men (Oficial)',
    perfil: 'Evento Hot Men — Noite Temática'
  },
  {
    diaId: 'qui',
    diaNome: 'Quinta-feira',
    diaAbrev: 'Qui',
    diaNum: 4,
    f2022: 16390.02,
    f2023: 29874.03,
    f2024: 45148.04,
    f2025: 51711.20,
    f2026: 51244.36,
    p2022: 342,
    p2023: 552,
    p2024: 726,
    p2025: 709,
    p2026: 611.7,
    eventoEquivalente: 'Stank Gear',
    correlacaoTema: 'Stank Gear (Oficial)',
    perfil: 'Evento Stank Gear — Couro & Fetiche'
  },
  {
    diaId: 'sex',
    diaNome: 'Sexta-feira',
    diaAbrev: 'Sex',
    diaNum: 5,
    f2022: 44136.04,
    f2023: 68549.56,
    f2024: 77338.39,
    f2025: 81419.01,
    f2026: 64407.05,
    p2022: 729,
    p2023: 931,
    p2024: 970,
    p2025: 991,
    p2026: 719.1,
    eventoEquivalente: 'Festas Temáticas',
    correlacaoTema: 'Festas Temáticas / Fim de Semana',
    perfil: 'Abertura do Fim de Semana — Festas Temáticas'
  },
  {
    diaId: 'sab',
    diaNome: 'Sábado',
    diaAbrev: 'Sáb',
    diaNum: 6,
    f2022: 43666.57,
    f2023: 76730.03,
    f2024: 105471.19,
    f2025: 147896.57,
    f2026: 153273.30,
    p2022: 646,
    p2023: 1034,
    p2024: 1357,
    p2025: 1745,
    p2026: 1576.9,
    eventoEquivalente: 'Principais Eventos do Clube',
    correlacaoTema: 'Maior Retorno Financeiro & Público',
    perfil: 'Pico da Semana — Mega Eventos'
  },
  {
    diaId: 'dom',
    diaNome: 'Domingo',
    diaAbrev: 'Dom',
    diaNum: 0,
    f2022: 200.00,
    f2023: 1031.01,
    f2024: 386.00,
    f2025: 0.00,
    f2026: 33745.70,
    p2022: 5,
    p2023: 14,
    p2024: 8,
    p2025: 0,
    p2026: 407.9,
    eventoEquivalente: 'Matinê / Ursos / Day Party',
    correlacaoTema: 'Expansão 2026',
    perfil: 'Matinê / Festas Especiais de Domingo'
  }
];

export const HISTORICO_DIAS_ENTRADAS_BAR: Record<'2022' | '2023' | '2024' | '2025' | '2026', DiaSemanaEntradasBarItem[]> = {
  '2022': [
    { dia: 'Seg', entradas: 14355.26, bar: 7992.76, total: 22348.02 },
    { dia: 'Ter', entradas: 10903.98, bar: 5515.02, total: 16419.00 },
    { dia: 'Qua', entradas: 18204.27, bar: 10832.83, total: 29037.10 },
    { dia: 'Qui', entradas: 10604.58, bar: 5785.44, total: 16390.02 },
    { dia: 'Sex', entradas: 28609.63, bar: 15526.41, total: 44136.04 },
    { dia: 'Sáb', entradas: 27293.69, bar: 16372.88, total: 43666.57 },
    { dia: 'Dom', entradas: 120.00, bar: 80.00, total: 200.00 }
  ],
  '2023': [
    { dia: 'Seg', entradas: 7433.81, bar: 4310.20, total: 11744.01 },
    { dia: 'Ter', entradas: 12356.61, bar: 6063.41, total: 18420.02 },
    { dia: 'Qua', entradas: 24996.93, bar: 13317.09, total: 38314.02 },
    { dia: 'Qui', entradas: 20082.89, bar: 9791.14, total: 29874.03 },
    { dia: 'Sex', entradas: 46071.20, bar: 22478.36, total: 68549.56 },
    { dia: 'Sáb', entradas: 51899.36, bar: 24830.67, total: 76730.03 },
    { dia: 'Dom', entradas: 687.88, bar: 343.13, total: 1031.01 }
  ],
  '2024': [
    { dia: 'Seg', entradas: 1061.70, bar: 291.30, total: 1353.00 },
    { dia: 'Ter', entradas: 12538.71, bar: 5313.33, total: 17852.04 },
    { dia: 'Qua', entradas: 21096.62, bar: 11323.48, total: 32420.10 },
    { dia: 'Qui', entradas: 30032.60, bar: 15115.44, total: 45148.04 },
    { dia: 'Sex', entradas: 51165.34, bar: 26173.05, total: 77338.39 },
    { dia: 'Sáb', entradas: 68400.81, bar: 37070.38, total: 105471.19 },
    { dia: 'Dom', entradas: 0.00, bar: 386.00, total: 386.00 }
  ],
  '2025': [
    { dia: 'Seg', entradas: 328.68, bar: 107.32, total: 436.00 },
    { dia: 'Ter', entradas: 11946.89, bar: 4300.91, total: 16247.80 },
    { dia: 'Qua', entradas: 19131.16, bar: 7745.84, total: 26877.00 },
    { dia: 'Qui', entradas: 34510.97, bar: 17200.23, total: 51711.20 },
    { dia: 'Sex', entradas: 55845.85, bar: 25573.16, total: 81419.01 },
    { dia: 'Sáb', entradas: 98922.78, bar: 48973.79, total: 147896.57 },
    { dia: 'Dom', entradas: 0.00, bar: 0.00, total: 0.00 }
  ],
  '2026': [
    { dia: 'Seg', entradas: 0.00, bar: 81.00, pdv: 65.70, total: 146.70 },
    { dia: 'Ter', entradas: 0.00, bar: 0.00, pdv: 0.00, total: 0.00 },
    { dia: 'Qua', entradas: 14484.18, bar: 7678.82, pdv: 2154.00, total: 24317.00 },
    { dia: 'Qui', entradas: 32328.52, bar: 16830.69, pdv: 2085.15, total: 51244.36 },
    { dia: 'Sex', entradas: 41601.08, bar: 18075.42, pdv: 4730.55, total: 64407.05 },
    { dia: 'Sáb', entradas: 94926.32, bar: 49724.08, pdv: 8622.90, total: 153273.30 },
    { dia: 'Dom', entradas: 19851.35, bar: 10966.65, pdv: 2927.70, total: 33745.70 }
  ]
};

export const MEDIAS_NOITE_2026 = {
  quarta: {
    faturamentoTotal: 24317.00,
    publicoTotal: 312.4,
    mediaPorNoite: 565.51,
    publicoPorNoite: 7.3,
    ticketMedio: 77.84,
    tema: 'Hot Men (Fetiche)'
  },
  quinta: {
    faturamentoTotal: 51244.36,
    publicoTotal: 611.7,
    mediaPorNoite: 1191.73,
    publicoPorNoite: 14.2,
    ticketMedio: 83.77,
    tema: 'Stank Gear (Couro/Gear)'
  },
  sexta: {
    faturamentoTotal: 64407.05,
    publicoTotal: 719.1,
    mediaPorNoite: 1497.84,
    publicoPorNoite: 16.7,
    ticketMedio: 89.57,
    tema: 'Festas Temáticas'
  },
  sabado: {
    faturamentoTotal: 153273.30,
    publicoTotal: 1576.9,
    mediaPorNoite: 3564.50,
    publicoPorNoite: 36.7,
    ticketMedio: 97.20,
    tema: 'Principais Eventos (Mega Noites)'
  },
  domingo: {
    faturamentoTotal: 33745.70,
    publicoTotal: 407.9,
    mediaPorNoite: 1687.29, // ~20 noites ativas
    publicoPorNoite: 20.4,
    ticketMedio: 82.73,
    tema: 'Matinê / Day Party / Ursos'
  }
};

export interface MetaInteligenteResult {
  mesNumero: number;
  ano: number;
  diasNoMes: {
    quartas: number;
    quintas: number;
    sextas: number;
    sabados: number;
    domingos: number;
  };
  metaBaseFaturamento: number;
  sazonalidadeFator: number;
  sazonalidadeDescricao: string;
  metaSugeridaFaturamento: number;
  metaSugeridaClientes: number;
  ticketMedioEsperado: number;
  metaDiariaSugerida: {
    quarta: number;
    quinta: number;
    sexta: number;
    sabado: number;
    domingo: number;
  };
  participacaoEsperada: {
    entradasValor: number;
    barValor: number;
  };
}

/**
 * Calcula a projeção de Meta Inteligente para o mês selecionado,
 * levando em conta o calendário real (quantos sábados, sextas, etc.),
 * a sazonalidade histórica dos 5 anos e as médias reais de 2026.
 */
export function calcularMetaInteligenteMes(mesNumero: number, ano: number = 2026): MetaInteligenteResult {
  // Contar dias da semana no mês
  const ultimoDia = new Date(ano, mesNumero, 0).getDate();
  const contagemDias = { quartas: 0, quintas: 0, sextas: 0, sabados: 0, domingos: 0 };

  for (let dia = 1; dia <= ultimoDia; dia++) {
    const d = new Date(ano, mesNumero - 1, dia).getDay();
    if (d === 3) contagemDias.quartas++;
    if (d === 4) contagemDias.quintas++;
    if (d === 5) contagemDias.sextas++;
    if (d === 6) contagemDias.sabados++;
    if (d === 0) contagemDias.domingos++;
  }

  // Fatores de sazonalidade mensal calculados a partir da série histórica de 5 anos
  // Média anual de 2026 = R$ 33.477,62 / mês
  const fatoresSazonalidade: Record<number, { fator: number; desc: string }> = {
    1: { fator: 1.03, desc: 'Janeiro: Abertura forte do ano (+3%)' },
    2: { fator: 0.84, desc: 'Fevereiro: Período de carnaval e pós-férias (-16%)' },
    3: { fator: 1.08, desc: 'Março: Retomada consistente pós-carnaval (+8%)' },
    4: { fator: 1.21, desc: 'Abril: 2º melhor mês da casa (+21%)' },
    5: { fator: 0.92, desc: 'Maio: Estabilização outonal (-8%)' },
    6: { fator: 0.94, desc: 'Junho: Início de inverno com eventos temáticos (-6%)' },
    7: { fator: 0.88, desc: 'Julho: Férias e frio (-12%)' },
    8: { fator: 1.29, desc: 'Agosto: Pico histórico absoluto do clube (+29%)' },
    9: { fator: 0.96, desc: 'Setembro: Transição de primavera (-4%)' },
    10: { fator: 0.99, desc: 'Outubro: Mês das eleições e eventos temáticos (-1%)' },
    11: { fator: 1.06, desc: 'Novembro: Pré-temporada de festas e bônus (+6%)' },
    12: { fator: 0.80, desc: 'Dezembro: Fim de ano com recesso e viagens (-20%)' }
  };

  const sazonal = fatoresSazonalidade[mesNumero] || { fator: 1.0, desc: 'Mês padrão' };

  // Faturamento base por dia considerando a maturidade de 2026
  const baseQuartas = contagemDias.quartas * MEDIAS_NOITE_2026.quarta.mediaPorNoite;
  const baseQuintas = contagemDias.quintas * MEDIAS_NOITE_2026.quinta.mediaPorNoite;
  const baseSextas = contagemDias.sextas * MEDIAS_NOITE_2026.sexta.mediaPorNoite;
  const baseSabados = contagemDias.sabados * MEDIAS_NOITE_2026.sabado.mediaPorNoite;
  const baseDomingos = contagemDias.domingos * (MEDIAS_NOITE_2026.domingo.mediaPorNoite * 0.75); // Considera abertura em 3 de 4 domingos

  const faturamentoBase = baseQuartas + baseQuintas + baseSextas + baseSabados + baseDomingos;
  const metaSugeridaFaturamento = Math.round((faturamentoBase * sazonal.fator) / 100) * 100;

  // Clientes sugeridos
  const clientesBase = 
    (contagemDias.quartas * MEDIAS_NOITE_2026.quarta.publicoPorNoite) +
    (contagemDias.quintas * MEDIAS_NOITE_2026.quinta.publicoPorNoite) +
    (contagemDias.sextas * MEDIAS_NOITE_2026.sexta.publicoPorNoite) +
    (contagemDias.sabados * MEDIAS_NOITE_2026.sabado.publicoPorNoite) +
    (contagemDias.domingos * (MEDIAS_NOITE_2026.domingo.publicoPorNoite * 0.75));
  
  const metaSugeridaClientes = Math.round(clientesBase * sazonal.fator);
  const ticketMedioEsperado = metaSugeridaClientes > 0 ? metaSugeridaFaturamento / metaSugeridaClientes : 88.5;

  return {
    mesNumero,
    ano,
    diasNoMes: contagemDias,
    metaBaseFaturamento: faturamentoBase,
    sazonalidadeFator: sazonal.fator,
    sazonalidadeDescricao: sazonal.desc,
    metaSugeridaFaturamento,
    metaSugeridaClientes,
    ticketMedioEsperado,
    metaDiariaSugerida: {
      quarta: Math.round(MEDIAS_NOITE_2026.quarta.mediaPorNoite * sazonal.fator),
      quinta: Math.round(MEDIAS_NOITE_2026.quinta.mediaPorNoite * sazonal.fator),
      sexta: Math.round(MEDIAS_NOITE_2026.sexta.mediaPorNoite * sazonal.fator),
      sabado: Math.round(MEDIAS_NOITE_2026.sabado.mediaPorNoite * sazonal.fator),
      domingo: Math.round(MEDIAS_NOITE_2026.domingo.mediaPorNoite * sazonal.fator)
    },
    participacaoEsperada: {
      entradasValor: Math.round(metaSugeridaFaturamento * 0.6617),
      barValor: Math.round(metaSugeridaFaturamento * 0.3383)
    }
  };
}

export function getChartDataFaturamentoDias() {
  return HISTORICO_DIAS_SEMANA.map(d => ({
    dia: d.diaAbrev,
    '2022': d.f2022,
    '2023': d.f2023,
    '2024': d.f2024,
    '2025': d.f2025,
    '2026*': d.f2026,
    tema: d.eventoEquivalente
  }));
}

export function getChartDataPublicoDias() {
  return HISTORICO_DIAS_SEMANA.map(d => ({
    dia: d.diaAbrev,
    '2022': d.p2022,
    '2023': d.p2023,
    '2024': d.p2024,
    '2025': d.p2025,
    '2026*': Math.round(d.p2026),
    tema: d.eventoEquivalente
  }));
}

export function getChartDataEntradasBarDia(ano: '2022' | '2023' | '2024' | '2025' | '2026') {
  return HISTORICO_DIAS_ENTRADAS_BAR[ano] || [];
}


// ==========================================
// ANÁLISE DOS TIPOS DE INGRESSO (2022 - 2026)
// ==========================================

export interface TipoIngressoDiaItem {
  dia: string;
  balcao: number;
  promo: number;
  vip: number;
  site: number;
  aConferir: number;
  pdv30?: number;
  total: number;
}

export interface ResumoTipoIngressoAno {
  ano: string;
  balcao: number;
  promo: number;
  vip: number;
  site: number;
  aConferir: number;
  total: number;
  balcaoPct?: number;
  sitePct?: number;
  vipPct?: number;
  promoPct?: number;
}

export const HISTORICO_TIPOS_INGRESSO_POR_ANO: Record<'2022' | '2023' | '2024' | '2025' | '2026', TipoIngressoDiaItem[]> = {
  '2022': [
    { dia: 'Seg', balcao: 334, promo: 0, vip: 90, site: 1, aConferir: 0, total: 425 },
    { dia: 'Ter', balcao: 275, promo: 0, vip: 26, site: 0, aConferir: 0, total: 301 },
    { dia: 'Qua', balcao: 425, promo: 0, vip: 94, site: 5, aConferir: 0, total: 524 },
    { dia: 'Qui', balcao: 231, promo: 0, vip: 29, site: 82, aConferir: 0, total: 342 },
    { dia: 'Sex', balcao: 648, promo: 0, vip: 73, site: 2, aConferir: 0, total: 723 },
    { dia: 'Sáb', balcao: 563, promo: 0, vip: 57, site: 0, aConferir: 0, total: 620 },
    { dia: 'Dom', balcao: 3, promo: 0, vip: 2, site: 0, aConferir: 0, total: 5 }
  ],
  '2023': [
    { dia: 'Seg', balcao: 182, promo: 0, vip: 46, site: 0, aConferir: 0, total: 228 },
    { dia: 'Ter', balcao: 286, promo: 0, vip: 17, site: 34, aConferir: 0, total: 337 },
    { dia: 'Qua', balcao: 542, promo: 0, vip: 68, site: 19, aConferir: 0, total: 629 },
    { dia: 'Qui', balcao: 216, promo: 0, vip: 38, site: 298, aConferir: 0, total: 552 },
    { dia: 'Sex', balcao: 865, promo: 1, vip: 52, site: 0, aConferir: 13, total: 931 },
    { dia: 'Sáb', balcao: 957, promo: 11, vip: 66, site: 0, aConferir: 0, total: 1034 },
    { dia: 'Dom', balcao: 14, promo: 0, vip: 0, site: 0, aConferir: 0, total: 14 }
  ],
  '2024': [
    { dia: 'Seg', balcao: 14, promo: 9, vip: 7, site: 0, aConferir: 0, total: 30 },
    { dia: 'Ter', balcao: 118, promo: 7, vip: 19, site: 28, aConferir: 131, total: 303 },
    { dia: 'Qua', balcao: 204, promo: 21, vip: 41, site: 27, aConferir: 221, total: 514 },
    { dia: 'Qui', balcao: 332, promo: 23, vip: 49, site: 43, aConferir: 369, total: 816 },
    { dia: 'Sex', balcao: 339, promo: 189, vip: 68, site: 70, aConferir: 359, total: 1025 },
    { dia: 'Sáb', balcao: 545, promo: 314, vip: 88, site: 149, aConferir: 261, total: 1357 },
    { dia: 'Dom', balcao: 0, promo: 0, vip: 8, site: 0, aConferir: 0, total: 8 }
  ],
  '2025': [
    { dia: 'Seg', balcao: 6, promo: 0, vip: 1, site: 0, aConferir: 1, total: 8 },
    { dia: 'Ter', balcao: 196, promo: 0, vip: 6, site: 34, aConferir: 0, total: 236 },
    { dia: 'Qua', balcao: 305, promo: 4, vip: 22, site: 58, aConferir: 5, total: 394 },
    { dia: 'Qui', balcao: 544, promo: 3, vip: 32, site: 95, aConferir: 35, total: 709 },
    { dia: 'Sex', balcao: 762, promo: 17, vip: 54, site: 142, aConferir: 26, total: 1001 },
    { dia: 'Sáb', balcao: 1074, promo: 28, vip: 68, site: 481, aConferir: 90, total: 1741 },
    { dia: 'Dom', balcao: 0, promo: 0, vip: 0, site: 0, aConferir: 0, total: 0 }
  ],
  '2026': [
    { dia: 'Seg', balcao: 2, promo: 0, vip: 0, site: 0, aConferir: 0, pdv30: 0, total: 2 },
    { dia: 'Ter', balcao: 0, promo: 0, vip: 0, site: 0, aConferir: 0, pdv30: 0, total: 0 },
    { dia: 'Qua', balcao: 169, promo: 75, vip: 9, site: 24, aConferir: 18, pdv30: 17.4, total: 312.4 },
    { dia: 'Qui', balcao: 417, promo: 0, vip: 22, site: 92, aConferir: 63, pdv30: 17.7, total: 611.7 },
    { dia: 'Sex', balcao: 500, promo: 0, vip: 23, site: 113, aConferir: 42, pdv30: 41.1, total: 719.1 },
    { dia: 'Sáb', balcao: 985, promo: 0, vip: 61, site: 394, aConferir: 49, pdv30: 87.9, total: 1576.9 },
    { dia: 'Dom', balcao: 279, promo: 4, vip: 21, site: 42, aConferir: 31, pdv30: 30.9, total: 407.9 }
  ]
};

export const RESUMO_ANUAL_TIPOS_INGRESSO: ResumoTipoIngressoAno[] = [
  {
    ano: '2022',
    balcao: 2479,
    promo: 0,
    vip: 371,
    site: 90,
    aConferir: 0,
    total: 2940,
    balcaoPct: 84.32,
    sitePct: 3.06,
    vipPct: 12.62,
    promoPct: 0.00
  },
  {
    ano: '2023',
    balcao: 3062,
    promo: 12,
    vip: 287,
    site: 351,
    aConferir: 13,
    total: 3725,
    balcaoPct: 82.20,
    sitePct: 9.42,
    vipPct: 7.70,
    promoPct: 0.32
  },
  {
    ano: '2024*',
    balcao: 1552,
    promo: 563,
    vip: 280,
    site: 317,
    aConferir: 1341,
    total: 4053,
    balcaoPct: 38.29,
    sitePct: 7.82,
    vipPct: 6.91,
    promoPct: 13.89
  },
  {
    ano: '2025*',
    balcao: 2887,
    promo: 52,
    vip: 183,
    site: 810,
    aConferir: 157,
    total: 4089,
    balcaoPct: 70.60,
    sitePct: 19.81,
    vipPct: 4.48,
    promoPct: 1.27
  },
  {
    ano: '2026',
    balcao: 2352,
    promo: 79,
    vip: 136,
    site: 665,
    aConferir: 203,
    total: 3435,
    balcaoPct: 68.47,
    sitePct: 19.36,
    vipPct: 3.96,
    promoPct: 2.30
  }
];

export const PARTICIPACAO_CANAIS_2026 = {
  balcao: { total: 2352, percentual: 68.47, descricao: 'Portaria & Balcão Físico' },
  site: { total: 665, percentual: 19.36, descricao: 'Site & Vendas Antecipadas (+800% vs 2022)' },
  vip: { total: 136, percentual: 3.96, descricao: 'VIP & Convidados / Cortesias' },
  promo: { total: 79, percentual: 2.30, descricao: 'Promocional & Listas de Desconto' },
  aConferir: { total: 203, percentual: 5.91, descricao: 'Fidelidade, Grupos e Condições Especiais' },
  complementoPDV: { total: 195, descricao: '30% das 650 entradas do Balcão PDV' },
  totalGeral: 3630
};

export const METAS_PROPORCIONAIS_TIPOS_2026 = {
  quarta: { balcao: 5, promo: 2, vip: 1, site: 1, total: 9 },
  quinta: { balcao: 10, promo: 0, vip: 1, site: 3, total: 14 },
  sexta: { balcao: 12, promo: 1, vip: 1, site: 3, total: 17 },
  sabado: { balcao: 23, promo: 1, vip: 2, site: 11, total: 37 },
  domingo: { balcao: 14, promo: 1, vip: 1, site: 4, total: 20 }
};

export function getChartDataTiposIngressosAnual() {
  return RESUMO_ANUAL_TIPOS_INGRESSO.map(r => ({
    ano: r.ano,
    'Balcão': r.balcao,
    'Site / Online': r.site,
    'VIP / Cortesia': r.vip,
    'Promocional': r.promo,
    'A Conferir': r.aConferir
  }));
}

export function getChartDataTiposIngressosDia(ano: '2022' | '2023' | '2024' | '2025' | '2026') {
  return HISTORICO_TIPOS_INGRESSO_POR_ANO[ano] || [];
}
