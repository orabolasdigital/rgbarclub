import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export function generateFechamentoPDF(relatorio: any) {
  if (!relatorio) return;

  try {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Cabeçalho
    doc.setFontSize(16);
    doc.text("Relatório de Fechamento de Caixa", pageWidth / 2, 15, { align: "center" });

    doc.setFontSize(10);
    let y = 25;
    const leftCol = 14;
    const rightCol = 110;

    // Render header info com fallbacks robustos
    const eventoName = relatorio.evento || "Sem Evento";
    const dataAberturaStr = relatorio.dataAbertura 
      ? new Date(relatorio.dataAbertura).toLocaleString("pt-BR") 
      : (relatorio.dataFechamento ? new Date(relatorio.dataFechamento).toLocaleString("pt-BR") : new Date().toLocaleString("pt-BR"));
    const dataFechamentoStr = relatorio.dataFechamento 
      ? new Date(relatorio.dataFechamento).toLocaleString("pt-BR") 
      : new Date().toLocaleString("pt-BR");
    
    const funcAbertura = relatorio.funcionarioAbertura || relatorio.funcionario || "Não informado";
    const funcFechamento = relatorio.funcionarioFechamento || relatorio.funcionario || "Não informado";
    const valInicial = Number(relatorio.valorInicial || 0);

    doc.text(`Evento: ${eventoName}`, leftCol, y);
    doc.text(`Data Abertura: ${dataAberturaStr}`, rightCol, y);
    y += 6;
    doc.text(`Data Fechamento: ${dataFechamentoStr}`, rightCol, y);
    doc.text(`Responsável Abertura: ${funcAbertura}`, leftCol, y);
    y += 6;
    doc.text(`Responsável Fechamento: ${funcFechamento}`, leftCol, y);
    doc.text(`Valor Inicial (Dinheiro): R$ ${valInicial.toFixed(2).replace(".", ",")}`, rightCol, y);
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

    const faturamentoBrutoVal = Number(relatorio.faturamentoBruto || relatorio.faturamentoTotal || 0);
    const totalDescontosVal = Number(relatorio.totalDescontos || 0);
    const faturamentoLiquidoVal = Number(relatorio.faturamentoLiquido || relatorio.faturamentoTotal || 0);
    const recebidoAntecipadoVal = Number(relatorio.recebidoAntecipado || 0);
    const totalEntradasVal = Number(relatorio.totalEntradas || 0);
    const totalConsumoBarVal = Number(relatorio.totalConsumoBar || relatorio.faturamentoTotal || 0);
    const ticketMedioVal = Number(relatorio.ticketMedio || 0);
    const lucroEstimadoProdutosVal = Number(relatorio.lucroEstimadoProdutos || 0);

    addSummaryRow("Faturamento Bruto (Total):", `R$ ${faturamentoBrutoVal.toFixed(2).replace(".", ",")}`, leftCol, 80);
    addSummaryRow("Total Descontos:", `R$ ${totalDescontosVal.toFixed(2).replace(".", ",")}`, leftCol, 80);
    addSummaryRow("Faturamento Líquido:", `R$ ${faturamentoLiquidoVal.toFixed(2).replace(".", ",")}`, leftCol, 80);
    addSummaryRow("Recebido Antecipado (Site):", `R$ ${recebidoAntecipadoVal.toFixed(2).replace(".", ",")}`, leftCol, 80);
    
    y -= 20; // reset y to draw right column
    addSummaryRow("Total Entradas:", `R$ ${totalEntradasVal.toFixed(2).replace(".", ",")}`, rightCol, rightCol + 50);
    addSummaryRow("Total Consumo (Bar):", `R$ ${totalConsumoBarVal.toFixed(2).replace(".", ",")}`, rightCol, rightCol + 50);
    addSummaryRow("Ticket Médio:", `R$ ${ticketMedioVal.toFixed(2).replace(".", ",")}`, rightCol, rightCol + 50);
    addSummaryRow("Lucro Estimado Produtos:", `R$ ${lucroEstimadoProdutosVal.toFixed(2).replace(".", ",")}`, rightCol, rightCol + 50);
    y += 5;

    y += 5;

    // Formas de Pagamento
    doc.setFontSize(12);
    doc.text("Formas de Pagamento (Valores Líquidos)", leftCol, y);
    y += 5;
    
    // Tratar formasPagamento robustamente se for nulo ou vazio
    const formasPagamentoRaw = relatorio.formasPagamento || {};
    let formasPagamentoObj: Record<string, any> = {};
    if (typeof formasPagamentoRaw === "object") {
      formasPagamentoObj = formasPagamentoRaw;
    }
    
    // Adicionar formas de pagamento salvas no resumo se o objeto for vazio (ex: caixas antigos)
    if (Object.keys(formasPagamentoObj).length === 0) {
      if (relatorio.totalDinheiroSistema !== undefined) {
        formasPagamentoObj["Dinheiro (Sistema)"] = { qtd: relatorio.comandas || 0, total: relatorio.totalDinheiroSistema };
      }
      if (relatorio.totalMaquininhaSistema !== undefined) {
        formasPagamentoObj["Maquininha (Sistema)"] = { qtd: relatorio.comandas || 0, total: relatorio.totalMaquininhaSistema };
      }
    }

    const fpRows = Object.keys(formasPagamentoObj).map(fpName => {
       const fp = formasPagamentoObj[fpName] || { qtd: 0, total: 0 };
       const pct = faturamentoLiquidoVal > 0 ? (Number(fp.total || 0) / faturamentoLiquidoVal) * 100 : 0;
       return [
         fpName,
         String(fp.qtd || 0),
         `R$ ${Number(fp.total || 0).toFixed(2).replace(".", ",")}`,
         `${pct.toFixed(2)}%`
       ];
    });

    autoTable(doc, {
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

    const comandasRaw = relatorio.comandas;
    const comandasArray = Array.isArray(comandasRaw) ? comandasRaw : [];

    const comandasRows = comandasArray.map((c: any) => [
       c.horaEntrada ? new Date(c.horaEntrada).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}) : "-",
       c.horaSaida ? new Date(c.horaSaida).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}) : "-",
       c.permanencia || "-",
       c.clienteNome || "Sem nome",
       c.armario ? `Arm: ${c.armario}` : "-",
       c.tipoEntrada || "Balcão",
       `R$ ${Number(c.valorEntrada || 0).toFixed(2).replace(".", ",")}`,
       `R$ ${Number(c.valorConsumo || 0).toFixed(2).replace(".", ",")}`,
       `R$ ${Number(c.valorTotal || 0).toFixed(2).replace(".", ",")}`,
       c.formasPagamento ? Object.keys(c.formasPagamento).join(", ") : (c.formaPagamento || "Não inf.")
    ]);

    if (comandasRows.length === 0) {
      comandasRows.push(["-", "-", "-", "Nenhuma comanda detalhada registrada", "-", "-", "R$ 0,00", "R$ 0,00", "R$ 0,00", "-"]);
    }

    autoTable(doc, {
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
    
    const resumoProdutosRaw = relatorio.resumoProdutos || {};
    const resumoProdutosObj = typeof resumoProdutosRaw === "object" ? resumoProdutosRaw : {};
    
    const catsRows: any[] = [];
    Object.keys(resumoProdutosObj).forEach(cat => {
       catsRows.push([{ content: `Categoria: ${cat}`, colSpan: 5, styles: { fillColor: [220, 220, 220], fontStyle: 'bold' } }]);
       const prodsInCat = Array.isArray(resumoProdutosObj[cat]) ? resumoProdutosObj[cat] : [];
       prodsInCat.forEach((prod: any) => {
          catsRows.push([
             prod.produto || "Produto",
             String(prod.quantidade || 0),
             `R$ ${Number(prod.valorVendido || 0).toFixed(2).replace(".", ",")}`,
             `R$ ${Number(prod.custoTotal || 0).toFixed(2).replace(".", ",")}`,
             `R$ ${Number(prod.lucroEstimado || 0).toFixed(2).replace(".", ",")}`,
          ]);
       });
    });

    if (catsRows.length === 0) {
      catsRows.push(["Nenhum produto vendido registrado", "0", "R$ 0,00", "R$ 0,00", "R$ 0,00"]);
    }

    autoTable(doc, {
      startY: y,
      head: [['Produto', 'Qtd Vendida', 'Total Venda', 'Custo Total', 'Lucro Estimado']],
      body: catsRows,
      theme: 'grid',
      headStyles: { fillColor: [40, 40, 40] },
      styles: { fontSize: 9 }
    });

    // Footer / Data
    const pageCount = (doc.internal as any).getNumberOfPages();
    for(let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')} - Página ${i} de ${pageCount}`, pageWidth / 2, (doc.internal as any).pageSize.getHeight() - 10, { align: "center" });
    }

    doc.save(`Fechamento_Caixa_${new Date().toISOString().slice(0, 10)}.pdf`);
  } catch (pdfErr) {
    console.error("Erro gerando PDF de fechamento:", pdfErr);
    alert("Houve um erro técnico ao formatar o PDF de fechamento. Exibindo resumo simplificado.");
  }
}

export function generateFechamentoExcel(relatorio: any) {
  if (!relatorio) return;

  try {
    let csv = "\uFEFF"; // BOM for UTF-8 compatibility

    const eventoName = relatorio.evento || "Sem Evento";
    const dataAberturaStr = relatorio.dataAbertura 
      ? new Date(relatorio.dataAbertura).toLocaleString("pt-BR") 
      : (relatorio.dataFechamento ? new Date(relatorio.dataFechamento).toLocaleString("pt-BR") : new Date().toLocaleString("pt-BR"));
    const dataFechamentoStr = relatorio.dataFechamento 
      ? new Date(relatorio.dataFechamento).toLocaleString("pt-BR") 
      : new Date().toLocaleString("pt-BR");
    
    const funcAbertura = relatorio.funcionarioAbertura || relatorio.funcionario || "Não informado";
    const funcFechamento = relatorio.funcionarioFechamento || relatorio.funcionario || "Não informado";
    const valInicial = Number(relatorio.valorInicial || 0);

    csv += `RELATORIO DE FECHAMENTO DE CAIXA\n`;
    csv += `Evento;${eventoName}\n`;
    csv += `Data Abertura;${dataAberturaStr}\n`;
    csv += `Data Fechamento;${dataFechamentoStr}\n`;
    csv += `Resp. Abertura;${funcAbertura}\n`;
    csv += `Resp. Fechamento;${funcFechamento}\n`;
    csv += `Valor Inicial;${valInicial.toFixed(2)}\n\n`;

    const faturamentoBrutoVal = Number(relatorio.faturamentoBruto || relatorio.faturamentoTotal || 0);
    const totalDescontosVal = Number(relatorio.totalDescontos || 0);
    const faturamentoLiquidoVal = Number(relatorio.faturamentoLiquido || relatorio.faturamentoTotal || 0);
    const recebidoAntecipadoVal = Number(relatorio.recebidoAntecipado || 0);
    const totalEntradasVal = Number(relatorio.totalEntradas || 0);
    const totalConsumoBarVal = Number(relatorio.totalConsumoBar || relatorio.faturamentoTotal || 0);
    const ticketMedioVal = Number(relatorio.ticketMedio || 0);
    const lucroEstimadoProdutosVal = Number(relatorio.lucroEstimadoProdutos || 0);

    csv += `--- RESUMO FINANCEIRO ---\n`;
    csv += `Faturamento Bruto;${faturamentoBrutoVal.toFixed(2)}\n`;
    csv += `Total Descontos;${totalDescontosVal.toFixed(2)}\n`;
    csv += `Faturamento Liquido;${faturamentoLiquidoVal.toFixed(2)}\n`;
    csv += `Rec. Antecipado (Site);${recebidoAntecipadoVal.toFixed(2)}\n`;
    csv += `Total Entradas;${totalEntradasVal.toFixed(2)}\n`;
    csv += `Total Consumo;${totalConsumoBarVal.toFixed(2)}\n`;
    csv += `Ticket Medio;${ticketMedioVal.toFixed(2)}\n`;
    csv += `Lucro Produtos;${lucroEstimadoProdutosVal.toFixed(2)}\n\n`;

    // Formas de Pagamento
    const formasPagamentoRaw = relatorio.formasPagamento || {};
    let formasPagamentoObj: Record<string, any> = {};
    if (typeof formasPagamentoRaw === "object") {
      formasPagamentoObj = formasPagamentoRaw;
    }
    if (Object.keys(formasPagamentoObj).length === 0) {
      if (relatorio.totalDinheiroSistema !== undefined) {
        formasPagamentoObj["Dinheiro (Sistema)"] = { qtd: relatorio.comandas || 0, total: relatorio.totalDinheiroSistema };
      }
      if (relatorio.totalMaquininhaSistema !== undefined) {
        formasPagamentoObj["Maquininha (Sistema)"] = { qtd: relatorio.comandas || 0, total: relatorio.totalMaquininhaSistema };
      }
    }

    csv += `--- FORMAS DE PAGAMENTO ---\n`;
    csv += `Forma;Transacoes;Valor Total\n`;
    Object.keys(formasPagamentoObj).forEach(fpName => {
       const fp = formasPagamentoObj[fpName] || { qtd: 0, total: 0 };
       csv += `${fpName};${fp.qtd || 0};${Number(fp.total || 0).toFixed(2)}\n`;
    });
    csv += `\n`;

    // Comandas
    const comandasRaw = relatorio.comandas;
    const comandasArray = Array.isArray(comandasRaw) ? comandasRaw : [];

    csv += `--- COMANDAS ---\n`;
    csv += `Entrada;Saida;Perm;Cliente;Armario;Tipo Entrada;Valor Entrada;Valor Consumo;Valor Total;Pagamento\n`;
    comandasArray.forEach((c: any) => {
        const ent = c.horaEntrada ? new Date(c.horaEntrada).toLocaleTimeString('pt-BR') : "-";
        const sa = c.horaSaida ? new Date(c.horaSaida).toLocaleTimeString('pt-BR') : "-";
        const pg = c.formasPagamento ? Object.keys(c.formasPagamento).join(", ") : (c.formaPagamento || "-");
        csv += `${ent};${sa};${c.permanencia || ''};${c.clienteNome || ''};${c.armario || ''};${c.tipoEntrada || ''};${Number(c.valorEntrada || 0).toFixed(2)};${Number(c.valorConsumo || 0).toFixed(2)};${Number(c.valorTotal || 0).toFixed(2)};${pg}\n`;
    });
    csv += `\n`;

    // Produtos
    const resumoProdutosRaw = relatorio.resumoProdutos || {};
    const resumoProdutosObj = typeof resumoProdutosRaw === "object" ? resumoProdutosRaw : {};

    csv += `--- PRODUTOS ---\n`;
    csv += `Categoria;Produto;Qtd;Val. Vendido;Custo Total;Lucro\n`;
    Object.keys(resumoProdutosObj).forEach(cat => {
       const prodsInCat = Array.isArray(resumoProdutosObj[cat]) ? resumoProdutosObj[cat] : [];
       prodsInCat.forEach((prod: any) => {
           csv += `${cat};${prod.produto || "Produto"};${prod.quantidade || 0};${Number(prod.valorVendido || 0).toFixed(2)};${Number(prod.custoTotal || 0).toFixed(2)};${Number(prod.lucroEstimado || 0).toFixed(2)}\n`;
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
  } catch (csvErr) {
    console.error("Erro gerando CSV de fechamento:", csvErr);
    alert("Houve um erro técnico ao gerar o CSV de fechamento.");
  }
}
