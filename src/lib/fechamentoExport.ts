import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { collection, query, where, getDocs, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

// Helper to format currency
const formatMoney = (val: number) => `R$ ${Number(val || 0).toFixed(2).replace(".", ",")}`;
const parseDate = (d: any) => d ? new Date(d) : new Date();

async function getReportData(relatorio: any, isFinalizing = false) {
  const dataAbertura = parseDate(relatorio.dataAbertura);
  const dataFechamento = relatorio.dataFechamento ? parseDate(relatorio.dataFechamento) : new Date();

  // 1. Fetch all products to have cost and tax info
  const prodsSnap = await getDocs(collection(db, "pdv_produtos"));
  const catMap = new Map();
  const prodMap = new Map();
  prodsSnap.forEach((d) => {
    const p = d.data();
    prodMap.set(p.nome, p);
    prodMap.set(d.id, p);
  });

  // 2. Fetch all comandas pagas between abertura and fechamento
  const qComandas = query(collection(db, "comandas"), where("status", "==", "paga"));
  const comSnap = await getDocs(qComandas);
  const comandas = comSnap.docs
    .map(d => ({ id: d.id, ...d.data() } as any))
    .filter(c => {
       const hSaida = c.horaSaida ? new Date(c.horaSaida) : new Date(0);
       return hSaida >= dataAbertura && hSaida <= dataFechamento;
    });

  // Calculate Blocks
  let totaisGlobais = {
     entradas: 0,
     consumo: 0,
     vendido: 0,
     descontos: 0,
     ticketMedioEntrada: 0,
     ticketMedioConsumo: 0,
     ticketMedioGeral: 0,
     qtdComandas: comandas.length,
     qtdClientes: 0,
     qtdArmarios: new Set()
  };

  const blocosPagamento: Record<string, any> = {
    Dinheiro: { entradas: 0, consumo: 0, descontos: 0, total: 0, qtdComandas: 0, comandas: [] },
    PIX: { entradas: 0, consumo: 0, descontos: 0, total: 0, qtdComandas: 0, comandas: [] },
    "Cartão de Débito": { entradas: 0, consumo: 0, descontos: 0, total: 0, qtdComandas: 0, comandas: [] },
    "Cartão de Crédito": { entradas: 0, consumo: 0, descontos: 0, total: 0, qtdComandas: 0, comandas: [] },
    Outros: { entradas: 0, consumo: 0, descontos: 0, total: 0, qtdComandas: 0, comandas: [] }
  };

  const produtosVendidos: Record<string, Record<string, any>> = {};
  
  let receitaTributavel = 0;
  let tributosEstimados = 0;

  // Indicadores extras
  let clientesNovos = 0;
  let entradasBalcao = 0;
  let entradasSite = 0;
  let entradasPromo = 0;
  let entradasVIP = 0;
  let somaPermanenciaMins = 0;

  for (const c of comandas) {
    const desc = Number(c.desconto || 0);
    const vEntrada = Number(c.valorEntrada || 0);
    const vConsumo = Number(c.valorConsumo || 0);
    const vTotal = vEntrada + vConsumo - desc;
    
    totaisGlobais.entradas += vEntrada;
    totaisGlobais.consumo += vConsumo;
    totaisGlobais.vendido += vTotal;
    totaisGlobais.descontos += desc;
    totaisGlobais.qtdClientes += Number(c.qtdPessoas || 1);
    if (c.armarioNumero) totaisGlobais.qtdArmarios.add(c.armarioNumero);
    
    const tEntrada = String(c.tipoEntrada || "Balcão").toLowerCase();
    if (tEntrada.includes("site") || tEntrada.includes("antecipado")) entradasSite++;
    else if (tEntrada.includes("promo")) entradasPromo++;
    else if (tEntrada.includes("vip")) entradasVIP++;
    else entradasBalcao++;

    // Calculate permanencia
    let durMins = 0;
    let perm = "-";
    if (c.horaEntrada && c.horaSaida) {
       durMins = (new Date(c.horaSaida).getTime() - new Date(c.horaEntrada).getTime()) / 60000;
       perm = `${Math.floor(durMins/60)}h ${Math.floor(durMins%60)}m`;
       somaPermanenciaMins += durMins;
    }

    // Identify primary payment form for the block (simplified if divided)
    let pgForm = c.formaPagamento || "Outros";
    if (pgForm.toLowerCase().includes("dinheiro")) pgForm = "Dinheiro";
    else if (pgForm.toLowerCase().includes("pix")) pgForm = "PIX";
    else if (pgForm.toLowerCase().includes("débito") || pgForm.toLowerCase().includes("debito")) pgForm = "Cartão de Débito";
    else if (pgForm.toLowerCase().includes("crédito") || pgForm.toLowerCase().includes("credito")) pgForm = "Cartão de Crédito";
    else pgForm = "Outros";

    if (!blocosPagamento[pgForm]) blocosPagamento[pgForm] = { entradas: 0, consumo: 0, descontos: 0, total: 0, qtdComandas: 0, comandas: [] };
    
    blocosPagamento[pgForm].entradas += vEntrada;
    blocosPagamento[pgForm].consumo += vConsumo;
    blocosPagamento[pgForm].descontos += desc;
    blocosPagamento[pgForm].total += vTotal;
    blocosPagamento[pgForm].qtdComandas++;
    blocosPagamento[pgForm].comandas.push({
      horaEntrada: c.horaEntrada ? new Date(c.horaEntrada).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}) : "-",
      horaSaida: c.horaSaida ? new Date(c.horaSaida).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}) : "-",
      permanencia: perm,
      clienteNome: c.clienteNome || "Sem nome",
      numeroComanda: c.id.slice(-4).toUpperCase(),
      armario: c.armarioNumero || "-",
      valorEntrada: vEntrada,
      tipoEntrada: c.tipoEntrada || "Balcão",
      qtdItens: c.itens ? c.itens.length : 0,
      valorConsumo: vConsumo,
      valorTotal: vTotal,
      formaPagamento: c.formaPagamento || "-",
      observacoes: c.observacoes || ""
    });

    // Process Products
    if (c.itens && Array.isArray(c.itens)) {
      c.itens.forEach((item: any) => {
        const prodData = prodMap.get(item.nome) || {};
        const cat = item.categoria || prodData.categoria || "Outros";
        const qty = Number(item.qtd || 1);
        const precoUn = Number(item.preco || 0);
        const faturamento = qty * precoUn;
        const custoUn = Number(prodData.precoCusto || prodData.custo || item.precoCusto || 0);
        const custoTotal = qty * custoUn;
        const lucroBruto = faturamento - custoTotal;
        const impostoAlq = Number(prodData.aliquota || 0);

        if (!produtosVendidos[cat]) {
          produtosVendidos[cat] = {};
        }
        if (!produtosVendidos[cat][item.nome]) {
          produtosVendidos[cat][item.nome] = {
             produto: item.nome,
             quantidade: 0,
             custoUn: custoUn,
             precoVenda: precoUn,
             lucroUn: precoUn - custoUn,
             lucroPerc: precoUn > 0 ? ((precoUn - custoUn)/precoUn)*100 : 0,
             faturamento: 0,
             custoTotal: 0,
             lucroBruto: 0,
             codTributario: prodData.tributacao || "-",
             aliquota: impostoAlq
          };
        }
        const pStat = produtosVendidos[cat][item.nome];
        pStat.quantidade += qty;
        pStat.faturamento += faturamento;
        pStat.custoTotal += custoTotal;
        pStat.lucroBruto += lucroBruto;
      });
    }
  }

  const numComandas = totaisGlobais.qtdComandas || 1;
  const numClientes = totaisGlobais.qtdClientes || 1;
  totaisGlobais.ticketMedioEntrada = totaisGlobais.entradas / numClientes;
  totaisGlobais.ticketMedioConsumo = totaisGlobais.consumo / numClientes;
  totaisGlobais.ticketMedioGeral = totaisGlobais.vendido / numClientes;

  let tempoTotalCaixa = "-";
  if (dataAbertura && dataFechamento) {
     const diffMs = dataFechamento.getTime() - dataAbertura.getTime();
     const hh = Math.floor(diffMs / 3600000);
     const mm = Math.floor((diffMs % 3600000) / 60000);
     tempoTotalCaixa = `${hh}h ${mm}m`;
  }
  
  // Categorias Totals & Taxation
  const resCategorias: any[] = [];
  const taxSimul: any[] = [];
  let totalCustoGlobal = 0;
  let totalLucroGlobal = 0;

  Object.keys(produtosVendidos).forEach(cat => {
     let catVendido = 0;
     let catCusto = 0;
     let catLucro = 0;
     let catImposto = 0;
     let catTaxCode = "-";
     let catAliquota = 0;

     const prods = Object.values(produtosVendidos[cat]);
     prods.forEach((p: any) => {
        catVendido += p.faturamento;
        catCusto += p.custoTotal;
        catLucro += p.lucroBruto;
        catImposto += p.faturamento * (p.aliquota / 100);
        if (p.codTributario !== "-") catTaxCode = p.codTributario;
        if (p.aliquota > catAliquota) catAliquota = p.aliquota;
     });

     resCategorias.push({
       categoria: cat,
       produtos: prods,
       totalVendido: catVendido,
       totalCusto: catCusto,
       lucroBruto: catLucro,
       margemPerc: catVendido > 0 ? (catLucro / catVendido) * 100 : 0
     });

     totalCustoGlobal += catCusto;
     totalLucroGlobal += catLucro;

     if (catVendido > 0) {
       receitaTributavel += catVendido;
       tributosEstimados += catImposto;
       taxSimul.push({
         categoria: cat,
         receita: catVendido,
         codTributario: catTaxCode,
         aliquota: catAliquota,
         impostoEstimado: catImposto
       });
     }
  });

  // Indicadores
  const tempoMedio = numComandas > 0 ? Math.floor(somaPermanenciaMins / numComandas) : 0;
  const indicadores = {
     totalClientes: totaisGlobais.qtdClientes,
     clientesNovos: 0,
     clientesRecorrentes: totaisGlobais.qtdClientes,
     entradasBalcao,
     entradasSite,
     entradasPromo,
     entradasVIP,
     tempoMedioPerm: `${Math.floor(tempoMedio/60)}h ${Math.floor(tempoMedio%60)}m`,
     consumoMedio: totaisGlobais.ticketMedioConsumo,
     vendaMedia: totaisGlobais.ticketMedioGeral
  };

  // Mov Financeira
  const financeiro = {
     saldoInicial: Number(relatorio.valorInicial || 0),
     entradasDin: blocosPagamento["Dinheiro"]?.total || 0,
     entradasPix: blocosPagamento["PIX"]?.total || 0,
     entradasDeb: blocosPagamento["Cartão de Débito"]?.total || 0,
     entradasCred: blocosPagamento["Cartão de Crédito"]?.total || 0,
     outros: blocosPagamento["Outros"]?.total || 0,
     descontos: totaisGlobais.descontos,
     estornos: 0,
     cancelamentos: 0,
     sangrias: 0,
     suprimentos: 0,
     diferenca: Number(relatorio.diffDinheiro || 0) + Number(relatorio.diffMaquininha || 0),
     saldoInformado: Number(relatorio.valorInformadoDinheiro || 0) + Number(relatorio.valorInformadoMaquininha || 0)
  };
  financeiro.totalRecebido = financeiro.entradasDin + financeiro.entradasPix + financeiro.entradasDeb + financeiro.entradasCred + financeiro.outros;
  financeiro.saldoEsperado = financeiro.saldoInicial + financeiro.entradasDin + financeiro.suprimentos - financeiro.sangrias;

  // Acumulado Mes
  const currentMonth = dataAbertura.toISOString().slice(0, 7);
  const acmRef = doc(db, "acumulados_mensais", currentMonth);
  let acmData = {
     receitaAcumulada: totaisGlobais.vendido,
     consumoAcumulado: totaisGlobais.consumo,
     entradasAcumuladas: totaisGlobais.entradas,
     lucroBrutoAcumulado: totalLucroGlobal,
     tributacaoAcumulada: tributosEstimados,
     qtdClientesAcumulado: totaisGlobais.qtdClientes
  };
  const acmSnap = await getDoc(acmRef);
  if (acmSnap.exists()) {
     const ext = acmSnap.data();
     acmData.receitaAcumulada += Number(ext.receitaAcumulada || 0);
     acmData.consumoAcumulado += Number(ext.consumoAcumulado || 0);
     acmData.entradasAcumuladas += Number(ext.entradasAcumuladas || 0);
     acmData.lucroBrutoAcumulado += Number(ext.lucroBrutoAcumulado || 0);
     acmData.tributacaoAcumulada += Number(ext.tributacaoAcumulada || 0);
     acmData.qtdClientesAcumulado += Number(ext.qtdClientesAcumulado || 0);
     if (isFinalizing) await updateDoc(acmRef, acmData as any);
  } else {
     if (isFinalizing) {
       await setDoc(acmRef, acmData);
       // Add a notification for the PREVIOUS month closing
       try {
          const prevMonth = new Date(dataAbertura.getFullYear(), dataAbertura.getMonth(), 0);
          const prevStr = prevMonth.toISOString().slice(0, 7);
          const { addDoc } = await import("firebase/firestore");
          await addDoc(collection(db, "admin_notifications"), {
             title: "Resumo Tributário Mensal",
             message: `Resumo tributário mensal (${prevStr}) disponível para conferência e envio à contabilidade.`,
             type: "system",
             read: false,
             createdAt: new Date().toISOString()
          });
       } catch (e) { console.error("Erro notificacao mensal", e); }
     }
  }

  // Find max stats
  let produtoMaisVendido = "-";
  let maxProdQty = 0;
  let maxProdFaturamento = 0;
  let prodMaiorFaturamento = "-";
  let prodMaiorMargem = "-";
  let maxMargem = 0;
  let prodMenorMargem = "-";
  let minMargem = 100;
  let catMaisVendida = "-";
  let maxCatFat = 0;

  resCategorias.forEach(c => {
     if (c.totalVendido > maxCatFat) {
       maxCatFat = c.totalVendido;
       catMaisVendida = c.categoria;
     }
     c.produtos.forEach((p: any) => {
       if (p.quantidade > maxProdQty) {
          maxProdQty = p.quantidade;
          produtoMaisVendido = p.produto;
       }
       if (p.faturamento > maxProdFaturamento) {
          maxProdFaturamento = p.faturamento;
          prodMaiorFaturamento = p.produto;
       }
       if (p.lucroPerc > maxMargem) {
          maxMargem = p.lucroPerc;
          prodMaiorMargem = p.produto;
       }
       if (p.lucroPerc < minMargem) {
          minMargem = p.lucroPerc;
          prodMenorMargem = p.produto;
       }
     });
  });

  return {
    codigo: dataAbertura.toISOString().replace(/\D/g, '').slice(0,12),
    dataAbertura,
    dataFechamento,
    tempoTotalCaixa,
    evento: relatorio.evento || "Sem Evento",
    funcAbertura: relatorio.funcionarioAbertura || "Não informado",
    funcFechamento: relatorio.funcionarioFechamento || "Não informado",
    status: relatorio.hasDivergence ? "Com divergência" : "Sem divergência",
    
    totaisGlobais,
    blocosPagamento,
    resCategorias,
    taxSimul,
    receitaTributavel,
    tributosEstimados,
    indicadores,
    financeiro,
    acmData,
    totalLucroGlobal,
    
    resumo: {
       produtoMaisVendido,
       catMaisVendida,
       prodMaiorFaturamento,
       prodMaiorMargem,
       prodMenorMargem
    }
  };
}

export async function generateFechamentoPDF(relatorio: any, isFinalizing = false) {
  try {
    const data = await getReportData(relatorio, isFinalizing);
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 15;

    const addTitle = (txt: string, size=14, color=[255,100,0]) => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(size);
      doc.setTextColor(color[0], color[1], color[2]);
      doc.text(txt, 14, y);
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");
      y += 6;
    };

    const addRow = (label: string, val: string, x1=14, x2=70) => {
      doc.setFont("helvetica", "bold");
      doc.text(label, x1, y);
      doc.setFont("helvetica", "normal");
      doc.text(val, x2, y);
      y += 5;
    };

    // CABEÇALHO
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("RELATÓRIO DE FECHAMENTO DE CAIXA", pageWidth/2, y, { align: "center" });
    y += 10;
    
    doc.setFontSize(10);
    addRow("Código do Fechamento:", data.codigo, 14, 60);
    addRow("Evento:", data.evento, 14, 60);
    addRow("Abertura:", data.dataAbertura.toLocaleString("pt-BR"), 14, 60);
    addRow("Fechamento:", data.dataFechamento.toLocaleString("pt-BR"), 14, 60);
    addRow("Tempo Total:", data.tempoTotalCaixa, 14, 60);
    addRow("Resp. Abertura:", data.funcAbertura, 14, 60);
    addRow("Resp. Fechamento:", data.funcFechamento, 14, 60);
    addRow("Status:", data.status, 14, 60);
    y += 5;

    // BLOCO 7 - RESUMO EXECUTIVO
    addTitle("RESUMO EXECUTIVO");
    addRow("Faturamento do Dia:", formatMoney(data.totaisGlobais.vendido));
    addRow("Lucro Bruto:", formatMoney(data.totalLucroGlobal));
    addRow("Ticket Médio Geral:", formatMoney(data.totaisGlobais.ticketMedioGeral));
    addRow("Comandas:", String(data.totaisGlobais.qtdComandas));
    addRow("Armários Utilizados:", String(data.totaisGlobais.qtdArmarios.size));
    addRow("Tempo Médio Perm.:", data.indicadores.tempoMedioPerm);
    addRow("Produto Mais Vendido:", data.resumo.produtoMaisVendido);
    addRow("Categoria Mais Vendida:", data.resumo.catMaisVendida);
    y += 5;

    // BLOCO 1 - VENDAS
    addTitle("VENDAS POR FORMA DE PAGAMENTO");
    for (const [pg, info] of Object.entries(data.blocosPagamento)) {
       if (info.qtdComandas === 0) continue;
       addTitle(pg, 12, [0,0,0]);
       
       const rows = info.comandas.map((c:any) => [
          c.horaEntrada, c.horaSaida, c.permanencia, c.clienteNome, c.numeroComanda, c.armario, 
          formatMoney(c.valorEntrada), c.tipoEntrada, String(c.qtdItens), formatMoney(c.valorConsumo), formatMoney(c.valorTotal), c.observacoes
       ]);
       
       autoTable(doc, {
          startY: y,
          head: [['In', 'Out', 'Perm', 'Cliente', 'Cmd', 'Arm', 'V.Ent', 'Tipo', 'Qtd', 'V.Cons', 'Total', 'Obs']],
          body: rows,
          styles: { fontSize: 7 },
          headStyles: { fillColor: [255, 100, 0] }
       });
       y = (doc as any).lastAutoTable.finalY + 5;
       
       doc.setFontSize(9);
       doc.text(`Resumo ${pg} - Comandas: ${info.qtdComandas} | Total Entradas: ${formatMoney(info.entradas)} | Consumo: ${formatMoney(info.consumo)} | Vendido: ${formatMoney(info.total)}`, 14, y);
       y += 10;
    }

    // BLOCO 2 - PRODUTOS VENDIDOS
    addTitle("PRODUTOS VENDIDOS");
    data.resCategorias.forEach(cat => {
       addTitle(cat.categoria, 11, [50,50,50]);
       const rows = cat.produtos.map((p:any) => [
          p.produto, String(p.quantidade), formatMoney(p.custoUn), formatMoney(p.precoVenda), formatMoney(p.lucroUn), `${p.lucroPerc.toFixed(1)}%`, formatMoney(p.faturamento)
       ]);
       
       autoTable(doc, {
          startY: y,
          head: [['Produto', 'Qtd', 'Custo Un', 'Venda', 'Lucro Un', 'Margem', 'Total Fat.']],
          body: rows,
          styles: { fontSize: 8 }
       });
       y = (doc as any).lastAutoTable.finalY + 5;
       doc.setFontSize(9);
       doc.text(`Subtotal Categoria - Venda: ${formatMoney(cat.totalVendido)} | Custo: ${formatMoney(cat.totalCusto)} | Lucro: ${formatMoney(cat.lucroBruto)} | Margem: ${cat.margemPerc.toFixed(1)}%`, 14, y);
       y += 10;
    });

    // BLOCO 3 - MOVIMENTAÇÃO FINANCEIRA
    doc.addPage();
    y = 15;
    addTitle("MOVIMENTAÇÃO FINANCEIRA");
    addRow("Saldo Inicial:", formatMoney(data.financeiro.saldoInicial));
    addRow("Entradas Dinheiro:", formatMoney(data.financeiro.entradasDin));
    addRow("Entradas PIX:", formatMoney(data.financeiro.entradasPix));
    addRow("Entradas Débito:", formatMoney(data.financeiro.entradasDeb));
    addRow("Entradas Crédito:", formatMoney(data.financeiro.entradasCred));
    addRow("Total Recebido:", formatMoney(data.financeiro.totalRecebido));
    addRow("Descontos:", formatMoney(data.financeiro.descontos));
    addRow("Sangrias:", formatMoney(data.financeiro.sangrias));
    addRow("Suprimentos:", formatMoney(data.financeiro.suprimentos));
    y += 2;
    addRow("Saldo Final Esperado:", formatMoney(data.financeiro.saldoEsperado));
    addRow("Saldo Informado:", formatMoney(data.financeiro.saldoInformado));
    addRow("Diferença Encontrada:", formatMoney(data.financeiro.diferenca));
    y += 10;

    // BLOCO 4 - TRIBUTAÇÃO (SIMULAÇÃO)
    addTitle("TRIBUTAÇÃO (SIMULAÇÃO)");
    const taxRows = data.taxSimul.map(t => [
       t.categoria, formatMoney(t.receita), t.codTributario, `${t.aliquota.toFixed(1)}%`, formatMoney(t.impostoEstimado)
    ]);
    autoTable(doc, {
       startY: y,
       head: [['Categoria', 'Receita', 'Cód Tributário', 'Alíquota', 'Imposto Estimado']],
       body: taxRows,
       styles: { fontSize: 8 }
    });
    y = (doc as any).lastAutoTable.finalY + 5;
    addRow("Receita Tributável:", formatMoney(data.receitaTributavel));
    addRow("Tributos Estimados:", formatMoney(data.tributosEstimados));
    addRow("Receita Líquida Estimada:", formatMoney(data.receitaTributavel - data.tributosEstimados));
    y += 10;

    // BLOCO 5 - ACUMULADO DO MÊS
    addTitle("ACUMULADO DO MÊS");
    addRow("Receita Acumulada:", formatMoney(data.acmData.receitaAcumulada));
    addRow("Consumo Acumulado:", formatMoney(data.acmData.consumoAcumulado));
    addRow("Entradas Acumuladas:", formatMoney(data.acmData.entradasAcumuladas));
    addRow("Lucro Bruto Acumulado:", formatMoney(data.acmData.lucroBrutoAcumulado));
    addRow("Tributação Acumulada:", formatMoney(data.acmData.tributacaoAcumulada));
    addRow("Clientes Acumulados:", String(data.acmData.qtdClientesAcumulado));
    y += 10;

    // BLOCO 6 - INDICADORES
    addTitle("INDICADORES DE FLUXO");
    addRow("Total de Clientes:", String(data.indicadores.totalClientes));
    addRow("Entradas Balcão:", String(data.indicadores.entradasBalcao));
    addRow("Entradas Site/VIP/Promo:", String(data.indicadores.entradasSite + data.indicadores.entradasVIP + data.indicadores.entradasPromo));
    addRow("Venda Média por Cliente:", formatMoney(data.indicadores.vendaMedia));
    addRow("Consumo Médio por Cliente:", formatMoney(data.indicadores.consumoMedio));
    y += 10;

    // BLOCO 8 - OBSERVAÇÕES
    addTitle("OBSERVAÇÕES");
    doc.setFont("helvetica", "normal");
    doc.text(relatorio.justificativaDivergencia || "Nenhuma observação registrada.", 14, y);
    y += 15;
    
    // FOOTER NUMBERS
    const pageCount = (doc.internal as any).getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
       doc.setPage(i);
       doc.setFontSize(8);
       doc.text(`Projeto PDV - Emissão: ${new Date().toLocaleString('pt-BR')} - Página ${i} de ${pageCount}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: "center" });
    }

    doc.save(`Fechamento_Caixa_${data.codigo}.pdf`);
  } catch (err) {
    console.error("Erro gerando PDF:", err);
    alert("Houve um erro ao gerar o PDF. Verifique os logs.");
  }
}

export async function generateFechamentoExcel(relatorio: any, isFinalizing = false) {
  try {
    const data = await getReportData(relatorio, isFinalizing);
    let csv = "\uFEFF"; // BOM for UTF-8

    // Aba Resumo
    csv += `RELATORIO DE FECHAMENTO DE CAIXA\n`;
    csv += `Codigo;${data.codigo}\n`;
    csv += `Evento;${data.evento}\n`;
    csv += `Data Abertura;${data.dataAbertura.toLocaleString('pt-BR')}\n`;
    csv += `Data Fechamento;${data.dataFechamento.toLocaleString('pt-BR')}\n`;
    csv += `Tempo Total;${data.tempoTotalCaixa}\n`;
    csv += `Resp. Abertura;${data.funcAbertura}\n`;
    csv += `Resp. Fechamento;${data.funcFechamento}\n`;
    csv += `Status;${data.status}\n\n`;

    csv += `--- RESUMO EXECUTIVO ---\n`;
    csv += `Faturamento do Dia;${data.totaisGlobais.vendido.toFixed(2)}\n`;
    csv += `Lucro Bruto;${data.totalLucroGlobal.toFixed(2)}\n`;
    csv += `Ticket Medio;${data.totaisGlobais.ticketMedioGeral.toFixed(2)}\n`;
    csv += `Qtd Comandas;${data.totaisGlobais.qtdComandas}\n`;
    csv += `Qtd Armarios;${data.totaisGlobais.qtdArmarios.size}\n\n`;

    csv += `--- VENDAS (Agrupado por Pagamento) ---\n`;
    for (const [pg, info] of Object.entries(data.blocosPagamento)) {
       if ((info as any).qtdComandas === 0) continue;
       csv += `Forma: ${pg}\n`;
       csv += `Hora In;Hora Out;Perm;Cliente;Comanda;Armario;V. Ent;Tipo;Qtd Itens;V. Consumo;V. Total;Obs\n`;
       (info as any).comandas.forEach((c:any) => {
          csv += `${c.horaEntrada};${c.horaSaida};${c.permanencia};${c.clienteNome};${c.numeroComanda};${c.armario};${c.valorEntrada.toFixed(2)};${c.tipoEntrada};${c.qtdItens};${c.valorConsumo.toFixed(2)};${c.valorTotal.toFixed(2)};${c.observacoes}\n`;
       });
       csv += `Total ${pg};Entradas: ${info.entradas.toFixed(2)};Consumo: ${info.consumo.toFixed(2)};Vendido: ${info.total.toFixed(2)}\n\n`;
    }

    csv += `--- PRODUTOS VENDIDOS ---\n`;
    csv += `Categoria;Produto;Qtd Vendida;Custo Un;Preco Venda;Lucro Un;Margem %;Fat. Total\n`;
    data.resCategorias.forEach(cat => {
       cat.produtos.forEach((p:any) => {
          csv += `${cat.categoria};${p.produto};${p.quantidade};${p.custoUn.toFixed(2)};${p.precoVenda.toFixed(2)};${p.lucroUn.toFixed(2)};${p.lucroPerc.toFixed(1)};${p.faturamento.toFixed(2)}\n`;
       });
       csv += `Resumo ${cat.categoria};;;;Vendido:;${cat.totalVendido.toFixed(2)};Lucro:;${cat.lucroBruto.toFixed(2)}\n\n`;
    });

    csv += `--- MOVIMENTACAO FINANCEIRA ---\n`;
    csv += `Saldo Inicial;${data.financeiro.saldoInicial.toFixed(2)}\n`;
    csv += `Entradas Dinheiro;${data.financeiro.entradasDin.toFixed(2)}\n`;
    csv += `Entradas PIX;${data.financeiro.entradasPix.toFixed(2)}\n`;
    csv += `Entradas Debito;${data.financeiro.entradasDeb.toFixed(2)}\n`;
    csv += `Entradas Credito;${data.financeiro.entradasCred.toFixed(2)}\n`;
    csv += `Total Recebido;${data.financeiro.totalRecebido.toFixed(2)}\n`;
    csv += `Diferenca Encontrada;${data.financeiro.diferenca.toFixed(2)}\n\n`;

    csv += `--- TRIBUTACAO (SIMULACAO) ---\n`;
    csv += `Categoria;Receita;Cod Tributario;Aliquota %;Imposto Estimado\n`;
    data.taxSimul.forEach(t => {
       csv += `${t.categoria};${t.receita.toFixed(2)};${t.codTributario};${t.aliquota.toFixed(1)};${t.impostoEstimado.toFixed(2)}\n`;
    });
    csv += `\nReceita Tributavel;${data.receitaTributavel.toFixed(2)}\n`;
    csv += `Tributos Estimados;${data.tributosEstimados.toFixed(2)}\n\n`;

    csv += `--- ACUMULADO DO MES ---\n`;
    csv += `Receita Acumulada;${data.acmData.receitaAcumulada.toFixed(2)}\n`;
    csv += `Tributacao Acumulada;${data.acmData.tributacaoAcumulada.toFixed(2)}\n`;
    csv += `Clientes Acumulados;${data.acmData.qtdClientesAcumulado}\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Fechamento_Caixa_${data.codigo}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.error("Erro gerando CSV:", err);
    alert("Houve um erro ao gerar a planilha. Verifique os logs.");
  }
}
