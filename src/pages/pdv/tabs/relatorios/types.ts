export interface RelatoriosData {
  start: Date;
  end: Date;
  prevStart: Date;
  prevEnd: Date;
  comandas: any[];
  prevComandas: any[];
  caixas: any[];
  compras: any[];
  clientesCriados: any[];
  allComandas: any[];
  allCaixas: any[];
  allProdutos: any[];
  allClientes: any[];
  allEventos: any[];
  allCompras: any[];
  allContasPagar: any[];
  allContasReceber: any[];
  allCustos: any[];
  config: any;
}

export interface TabProps {
  data: RelatoriosData;
  setTab?: (tab: string) => void;
}
