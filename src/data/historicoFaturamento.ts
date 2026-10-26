/**
 * HISTÓRICO CONSOLIDADO DE FATURAMENTO (2022 - 2026)
 * Base de dados com o histórico de 5 anos de faturamento do RG Bar Club.
 * 
 * Regra aplicada em 2026:
 * - Base principal: DataCaixa / PDFs
 * - Complemento: 30% do faturamento do Balcão PDV (junho a outubro de 2026)
 * - Novembro e Dezembro de 2026: Projeções do DataCaixa
 * - Ajuste operacional avulso: R$ 219,00 no Balcão PDV (segunda-feira avulsa)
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

export const METADADOS_HISTORICO = {
  ultimaAtualizacao: '2026-10-26T19:45:00.000Z',
  totalAnos: 5,
  faturamentoAcumuladoTotal: 1407400.30,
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
    'Ajuste operacional de R$ 219,00 avulso na segunda-feira mantido para conciliação contábil'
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
