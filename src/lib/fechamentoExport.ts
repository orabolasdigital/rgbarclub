import { jsPDF } from "jspdf";
import "jspdf-autotable";

export function generateFechamentoPDF(relatorio: any) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Cabeçalho
  doc.setFontSize(16);
  doc.text("Relatório de Fechamento de Caixa", pageWidth / 2, 15, { align: "center" });

  doc.setFontSize(10);
  let y = 25;
  const leftCol = 14;
  const rightCol = 110;

  // Render header info
  doc.text(`Evento: ${relatorio.evento}`, leftCol, y);
  doc.text(`Data Abertura: ${new Date(relatorio.dataAbertura || "").toLocaleString("pt-BR")}`, rightCol, y);
  y += 6;
  doc.text(`Data Fechamento: ${new Date(relatorio.dataFechamento || "").toLocaleString("pt-BR")}`, rightCol, y);
  doc.text(`Responsável Abertura: ${relatorio.funcionarioAbertura || ""}`, leftCol, y);
  y += 6;
  doc.text(`Responsável Fechamento: ${relatorio.funcionarioFechamento || ""}`, leftCol, y);
  doc.text(`Valor Inicial (Dinheiro): R$ ${Number(relatorio.valorInicial || 0).toFixed(2).replace(".", ",")}`, rightCol, y);
  y += 6;
  doc.text(`Status: Fechado`, leftCol, y);

  y += 12;

  // Resumo Final do Caixa
  doc.setFontSize(14);
  doc.text("Resumo Financeiro", leftCol, y);
  y += 6;

  doc.setFontSize(10);
  const addSummaryRow = (label: string, value: any, x1: number, x2: number) => {
    doc.text(label, x1, y);
    doc.text(value.toString(), x2, y);
    y += 5;
  };

  addSummaryRow("Faturamento Bruto (Total):", `R$ ${Number(relatorio.faturamentoBruto || 0).toFixed(2).replace(".", ",")}`, leftCol, 80);
  addSummaryRow("Total Descontos:", `R$ ${Number(relatorio.totalDescontos || 0).toFixed(2).replace(".", ",")}`, leftCol, 80);
  addSummaryRow("Faturamento Líquido:", `R$ ${Number(relatorio.faturamentoLiquido || 0).toFixed(2).replace(".", ",")}`, leftCol, 80);
  addSummaryRow("Recebido Antecipado (Site):", `R$ ${Number(relatorio.recebidoAntecipado || 0).toFixed(2).replace(".", ",")}`, leftCol, 80);
  
  y -= 20; // reset y to draw right column
  addSummaryRow("Total Entradas:", `R$ ${Number(relatorio.totalEntradas || 0).toFixed(2).replace(".", ",")}`, rightCol, rightCol + 50);
  addSummaryRow("Total Consumo (Bar):", `R$ ${Number(relatorio.totalConsumoBar || 0).toFixed(2).replace(".", ",")}`, rightCol, rightCol + 50);
  addSummaryRow("Ticket Médio:", `R$ ${Number(relatorio.ticketMedio || 0).toFixed(2).replace(".", ",")}`, rightCol, rightCol + 50);
  addSummaryRow("Lucro Estimado Produtos:", `R$ ${Number(relatorio.lucroEstimadoProdutos || 0).toFixed(2).replace(".", ",")}`, rightCol, rightCol + 50);
  y += 5;

  y += 5;

  // Formas de Pagamento
  doc.setFontSize(12);
  doc.text("Formas de Pagamento (Valores Líquidos)", leftCol, y);
  y += 5;
  
  const fpRows = Object.keys(relatorio.formasPagamento || {}).map(fpName => {
     const fp = relatorio.formasPagamento[fpName];
     const pct = relatorio.faturamentoLiquido > 0 ? (fp.total / relatorio.faturamentoLiquido) * 100 : 0;
     return [
       fpName,
       fp.qtd.toString(),
       `R$ ${Number(fp.total).toFixed(2).replace(".", ",")}`,
       `${pct.toFixed(2)}%`
     ];
  });

  (doc as any).autoTable({
    startY: y,
    head: [['Forma de Pagamento', 'Transações', 'Valor Total', 'Porcentagem']],
    body: fpRows,
    theme: 'grid',
    headStyles: { fillColor: [40, 40, 40] }
  });

  y = (doc as any).lastAutoTable.finalY + 12;

  // Tabela de Comandas
  doc.setFontSize(12);
  doc.text("Comandas Fechadas", leftCol, y);
  y += 5;

  const comandasRows = (relatorio.comandas || []).map((c: any) => [
     new Date(c.horaEntrada).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}),
     new Date(c.horaSaida).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}),
     c.permanencia || "-",
     c.clienteNome || "Sem nome",
     c.armario ? `Arm: ${c.armario}` : "-",
     c.tipoEntrada || "Balcão",
     `R$ ${Number(c.valorEntrada).toFixed(2).replace(".", ",")}`,
     `R$ ${Number(c.valorConsumo).toFixed(2).replace(".", ",")}`,
     `R$ ${Number(c.valorTotal).toFixed(2).replace(".", ",")}`,
     Object.keys(c.formasPagamento || {}).join(", ") || c.formaPagamento || "Não inf."
  ]);

  (doc as any).autoTable({
    startY: y,
    head: [['Entrada', 'Saída', 'Perman.', 'Cliente', 'Armário', 'Tipo Ent.', 'V. Entrada', 'V. Consumo', 'V. Total', 'Pagamento']],
    body: comandasRows,
    theme: 'striped',
    headStyles: { fillColor: [242, 34, 136] }, // Pink color from RG
    styles: { fontSize: 8 }
  });

  y = (doc as any).lastAutoTable.finalY + 12;

  // Produtos por Categoria
  doc.setFontSize(12);
  doc.text("Resumo de Produtos por Categoria", leftCol, y);
  y += 5;
  
  const catsRows: any[] = [];
  Object.keys(relatorio.resumoProdutos || {}).forEach(cat => {
     catsRows.push([{ content: `Categoria: ${cat}`, colSpan: 5, styles: { fillColor: [220, 220, 220], fontStyle: 'bold' } }]);
     (relatorio.resumoProdutos[cat] || []).forEach((prod: any) => {
        catsRows.push([
           prod.produto,
           prod.quantidade.toString(),
           `R$ ${Number(prod.valorVendido).toFixed(2).replace(".", ",")}`,
           `R$ ${Number(prod.custoTotal).toFixed(2).replace(".", ",")}`,
           `R$ ${Number(prod.lucroEstimado).toFixed(2).replace(".", ",")}`,
        ]);
     });
  });

  (doc as any).autoTable({
    startY: y,
    head: [['Produto', 'Qtd Vendida', 'Total Venda', 'Custo Total', 'Lucro Estimado']],
    body: catsRows,
    theme: 'grid',
    headStyles: { fillColor: [40, 40, 40] },
    styles: { fontSize: 9 }
  });

  // Footer / Data
  const pageCount = (doc as any).internal.getNumberOfPages();
  for(let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')} - Página ${i} de ${pageCount}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: "center" });
  }

  doc.save(`Fechamento_Caixa_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function generateFechamentoExcel(relatorio: any) {
   // Generates a simple CSV due to constraints, or multiple CSV files via a single download using Data URIs.
   // We will create a combined HTML format that Excel can open as a spreadsheet with tabs!
   // Actually, standard CSV is best for single files without external libs like xlsx.
   // We'll construct a combined CSV.
   let csv = "\uFEFF"; // BOM for UTF-8

   csv += `RELATORIO DE FECHAMENTO DE CAIXA\n`;
   csv += `Evento;${relatorio.evento}\n`;
   csv += `Data Abertura;${new Date(relatorio.dataAbertura).toLocaleString("pt-BR")}\n`;
   csv += `Data Fechamento;${new Date(relatorio.dataFechamento).toLocaleString("pt-BR")}\n`;
   csv += `Resp. Abertura;${relatorio.funcionarioAbertura}\n`;
   csv += `Resp. Fechamento;${relatorio.funcionarioFechamento}\n`;
   csv += `Valor Inicial;${Number(relatorio.valorInicial).toFixed(2)}\n\n`;

   csv += `--- RESUMO FINANCEIRO ---\n`;
   csv += `Faturamento Bruto;${Number(relatorio.faturamentoBruto).toFixed(2)}\n`;
   csv += `Total Descontos;${Number(relatorio.totalDescontos).toFixed(2)}\n`;
   csv += `Faturamento Liquido;${Number(relatorio.faturamentoLiquido).toFixed(2)}\n`;
   csv += `Rec. Antecipado (Site);${Number(relatorio.recebidoAntecipado).toFixed(2)}\n`;
   csv += `Total Entradas;${Number(relatorio.totalEntradas).toFixed(2)}\n`;
   csv += `Total Consumo;${Number(relatorio.totalConsumoBar).toFixed(2)}\n`;
   csv += `Ticket Medio;${Number(relatorio.ticketMedio).toFixed(2)}\n`;
   csv += `Lucro Produtos;${Number(relatorio.lucroEstimadoProdutos).toFixed(2)}\n\n`;

   csv += `--- FORMAS DE PAGAMENTO ---\n`;
   csv += `Forma;Transacoes;Valor Total\n`;
   Object.keys(relatorio.formasPagamento || {}).forEach(fpName => {
      const fp = relatorio.formasPagamento[fpName];
      csv += `${fpName};${fp.qtd};${Number(fp.total).toFixed(2)}\n`;
   });
   csv += `\n`;

   csv += `--- COMANDAS ---\n`;
   csv += `Entrada;Saida;Perm;Cliente;Armario;Tipo Entrada;Valor Entrada;Valor Consumo;Valor Total;Pagamento\n`;
   (relatorio.comandas || []).forEach((c: any) => {
       const ent = new Date(c.horaEntrada).toLocaleTimeString('pt-BR');
       const sa = new Date(c.horaSaida).toLocaleTimeString('pt-BR');
       csv += `${ent};${sa};${c.permanencia || ''};${c.clienteNome || ''};${c.armario || ''};${c.tipoEntrada || ''};${Number(c.valorEntrada).toFixed(2)};${Number(c.valorConsumo).toFixed(2)};${Number(c.valorTotal).toFixed(2)};${c.formaPagamento || ''}\n`;
   });
   csv += `\n`;

   csv += `--- PRODUTOS ---\n`;
   csv += `Categoria;Produto;Qtd;Val. Vendido;Custo Total;Lucro\n`;
   Object.keys(relatorio.resumoProdutos || {}).forEach(cat => {
      (relatorio.resumoProdutos[cat] || []).forEach((prod: any) => {
          csv += `${cat};${prod.produto};${prod.quantidade};${Number(prod.valorVendido).toFixed(2)};${Number(prod.custoTotal).toFixed(2)};${Number(prod.lucroEstimado).toFixed(2)}\n`;
      });
   });

   const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
   const url = URL.createObjectURL(blob);
   const link = document.createElement("a");
   link.setAttribute("href", url);
   link.setAttribute("download", `Fechamento_Caixa_${new Date().toISOString().slice(0,10)}.csv`);
   document.body.appendChild(link);
   link.click();
   document.body.removeChild(link);
}
