# Regras Oficiais de Cruzamento e Reconciliação: DataCaixa ↔ Balcão PDV (RG Bar Club)

Este documento consolida todas as regras de negócio, critérios de cruzamento de clientes/entradas/consumo, validações matemáticas, ajustes de estoque e travas de segurança de schema no Firestore para reconciliar qualquer **Relatório de Fechamento do DataCaixa (PDF)** com o **Sistema de Balcão PDV do RG Bar Club**.

> **Princípio Fundamental:** O relatório do **DataCaixa** representa os **clientes reais que compareceram** e os **valores financeiros e quantidades reais vendidas** na noite. Sempre que houver divergência entre o PDV e o DataCaixa (seja caixa esquecido, fechamento automático incompleto pelo `SISTEMA`, forma de pagamento trocada, item não lançado ou cliente faltante), o **DataCaixa é a fonte da verdade** para o fechamento daquela data.

---

## 1. Identificação Correta da Data, Evento e Caixa Alvo

Antes de qualquer alteração no banco de dados:

1. **Atenção à virada da madrugada (`Abertura` vs `Fechamento`):**
   - Um evento que começa na sexta-feira (`11/12 18:16`) fecha na madrugada de sábado (`12/12 03:15`) e o PDF é emitido no dia seguinte (`Emitido em: 12/12`).
   - Sempre identificar o evento pela **data de abertura** (ex.: `2026-12-11` → `BLIND CONTROL`), mesmo quando o usuário mencionar a data de emissão/fechamento.
2. **Consultar o estado atual do Firestore (banco nomeado `'rgbarclub'`):**
   - Ler `admin_config/pdv_caixa_atual` para verificar se há um caixa de **outro evento/data** aberto ou em fechamento.
   - **REGRA DE OURO:** **JAMAIS** sobrescrever, fechar ou alterar `admin_config/pdv_caixa_atual` se ele pertencer a outra data/evento diferente do relatório DataCaixa sendo conciliado.
   - Consultar `caixas_fechados` para verificar se já existe documento daquela data (incluindo documentos com `autoFechado: true` gerados pelo `SISTEMA`).
     - **Se já existir:** atualizar esse documento existente (mesmo ID `cx_YYYYMMDDHHMMSS`) para evitar duplicidade no histórico.
     - **Se o funcionário esqueceu de abrir o caixa no PDV (não existe registro):** criar um caixa retroativo completo em `caixas_fechados/cx_YYYYMMDDHHMMSS` com o nome do operador que abriu/fechou no DataCaixa, horários de abertura/fechamento, comandas, baixa de estoque e histórico de faturamento.
   - Consultar `comandas` da data do evento para levantar todas as comandas já lançadas no PDV (armários, clientes, itens já baixados do estoque e valores).

---

## 2. Leitura Minuciosa do Relatório DataCaixa (PDF)

Extrair **linha por linha** todas as seções do PDF:

1. **Cabeçalho:** Número do Caixa (`Caixa XXXX`), Operador(es), Data/Hora de Abertura, Data/Hora de Fechamento.
2. **Abertura / Fundo de Caixa:** Valor em dinheiro inicial na gaveta (`valorInicialCaixa` / `fundoAbertura`).
3. **Relação de Vendas e Adiantamentos (Clientes Reais):**
   - Número da venda (`vendaDatacaixa`), nome registrado no DataCaixa, horário, forma(s) de pagamento (`Débito`, `Crédito`, `Dinheiro`, `PIX`, `Antecipado / Site`), valor pago no balcão, valor antecipado e valor total.
   - Incluir comandas zeradas (`R$ 0,00` — VIP, cortesia, staff como `Anderson A. Gomes`, convidados) para contagem correta de pessoas (`quantidadePessoas`).
4. **Resumo Financeiro / Formas de Pagamento:**
   - Total Bruto, Total Descontos, Total Geral Líquido, soma por forma de pagamento (`Débito`, `Crédito`, `Dinheiro`, `PIX`, `Antecipado`), Total Balcão e Total Geral com Abertura.
5. **Relação de Produtos Vendidos (por Categoria):**
   - **Categoria `Entrada`:** quantidades e valores líquidos/brutos de:
     - `SITE` / `ANTECIPADO` (compra online pelo site)
     - `BALCÃO` (entrada integral na porta)
     - `PROMOCIONAL` / `FIRST TIME` (entrada promocional / primeira visita)
   - **Categorias de Bar / Conveniência:** cervejas, águas, energéticos, refrigerantes, doses/drinks, chinelo, toalha, etc., com quantidade exata, custo e valor líquido vendido.

---

## 3. Regras de Cruzamento de Clientes e Cadastros

Para cada pessoa listada nas vendas/adiantamentos do DataCaixa:

1. **Prioridade 1 — Comanda já existente no PDV na mesma noite:**
   - Cruzar nomes exatos ou similares (ignorando acentos, abreviações e tags operacionais comuns do DataCaixa como `PIG`, `FRQ`, `ZAP`, `BKP`, `SCAT`, `NEW`, `LETTY`, `RJ`, etc.).
   - Preservar `docId`, `armarioNumero`, `clienteId`, `clienteEmail`, `clienteWhatsapp`, `clienteCpf` e `horaEntrada` da comanda original do PDV, corrigindo os valores, descontos, itens e forma de pagamento conforme o DataCaixa.
2. **Prioridade 2 — Compras Antecipadas no Site (`compras` / ingressos):**
   - Para toda entrada do tipo **`SITE` / `ANTECIPADO`**, é **obrigatório** cruzar com a coleção `compras` (e/ou reservas de ingressos do evento na data) para confirmar quem realmente comprou antecipado para aquele evento e vincular o `codigoSite` (ex.: `RG261211-397E`), `clienteId`, e-mail, WhatsApp e CPF corretos.
3. **Prioridade 3 — Busca no Banco de Clientes (`crm_contatos` e `leads`):**
   - Para clientes presentes no DataCaixa que **não** tinham comanda aberta no PDV naquela noite, procurar correspondência em `crm_contatos` e `leads`:
     - Primeiro por **nome exato**;
     - Depois por **nome similar / parcial**;
     - Em caso de homônimos ou múltiplos registros, priorizar o **cadastro mais recente** ou o **cliente mais frequente** (conforme histórico de visitas/comandas).
   - Se não existir cadastro algum (ex.: cliente avulso sem ficha ou staff), criar a comanda com os dados disponíveis do DataCaixa (atribuindo um armário livre da noite para manter integridade visual no relatório).
4. **Clientes no PDV que NÃO estão no DataCaixa:**
   - Nunca manter comandas fantasmas ou duplicadas que não constam no fechamento real do DataCaixa (ajustando/estornando o estoque caso tivessem itens lançados indevidamente).

---

## 4. Regras de Distribuição de Entradas, Descontos e Consumo

### 4.1. Entradas (`SITE`, `BALCÃO`, `PROMOCIONAL / FIRST TIME`, `VIP / STAFF`)

1. **`SITE` (Antecipado):** Atribuir **exclusivamente** aos clientes confirmados na conferência de compras online (`compras`) e/ou marcados com pagamento `Antecipado` no DataCaixa.
2. **`VIP / Cortesia / Staff`:** Comandas com valor `R$ 0,00` (e sem ingresso antecipado).
3. **`BALCÃO` vs `PROMOCIONAL (First Time)`:**
   - Sempre usar primeiro evidências determinísticas (comanda já existente no PDV, valor exato pago sem consumo ou rateio exato de preço/desconto no DataCaixa).
   - Quando o relatório do DataCaixa listar quantidades de `BALCÃO` e `PROMOCIONAL (First Time)` sem identificar qual cliente específico pagou cada uma — e não houver registro disso no PDV — **distribuir aleatoriamente** as entradas `BALCÃO` e `PROMOCIONAL (First Time)` entre os nomes registrados (não-site e não-VIP) respeitando rigorosamente o valor total de cada venda no DataCaixa.

### 4.2. Descontos e Prova de Rateio do DataCaixa

- O DataCaixa rateia descontos concedidos em uma comanda proporcionalmente entre todos os itens daquela comanda (`valor_liquido_item = valor_bruto_item × (total_liquido_comanda / total_bruto_comanda)`).
- Usar essa propriedade matemática sempre que houver descontos no relatório (ex.: `Total Desconto: R$ 45,00`) para **deduzir exatamente** em quais comandas o desconto incidiu e quais produtos pertenciam a cada comanda descontada, conferindo se o valor líquido de cada produto na página de `Produtos Vendidos` bate ao centavo.
- Em comandas reconciliadas, zerar campos de voucher indevido (`creditoVoucher: 0`, `voucherConsumacao: 0`) quando o desconto real for diferente do voucher automático do PDV, registrando o desconto real no campo `desconto`.

### 4.3. Consumo de Bar (Produtos)

1. **Preservar o que já foi registrado corretamente no PDV:**
   - Se uma comanda existente no PDV já possui itens compatíveis com o valor e com a lista de `Produtos Vendidos` do DataCaixa, mantê-los.
   - Corrigir trocas evidentes (ex.: PDV marcou `Água s/ Gás` e `Red Bull`, mas DataCaixa vendeu `Água c/ Gás` e `Red Bull Zero`) e remover itens lançados indevidamente em comandas zeradas (`R$ 0,00`).
2. **Distribuir os produtos restantes do DataCaixa:**
   - Para cada cliente cujo saldo de consumo seja `consumo_cliente = totalPago + desconto - (tipoIngresso === 'site' ? 0 : valorIngresso)`:
     - Alocar combinações exatas de produtos da lista residual de `Produtos Vendidos` cuja soma de preços unitários seja **exatamente igual** a `consumo_cliente`.
     - Caso não haja registro no PDV dizendo qual cliente consumiu qual bebida específica, **distribuir aleatoriamente** os produtos restantes entre os clientes com saldo de consumo, garantindo que:
       - A soma de cada cliente bata ao centavo com o DataCaixa;
       - A quantidade total de cada produto distribuído entre todas as comandas seja **100% idêntica** à quantidade vendida no relatório DataCaixa.

---

## 5. Validação Matemática Estrita (Obrigatória ANTES de Gravar)

Todo script de reconciliação deve executar uma checagem automática e abortar (`throw new Error`) antes de gravar qualquer documento caso exista **qualquer** divergência de `R$ 0,01`:

- Para cada comanda `c`:
  - `expectedTotalPago = max(0, (c.tipoIngresso === 'site' ? 0 : c.valorIngresso) + sum(c.itens) - c.desconto)`
  - Conferir `abs(expectedTotalPago - c.totalPago) <= 0.01`.
- Nos totais consolidados:
  - `Total Bruto (Entradas + Itens) === DataCaixa Total Bruto`
  - `Total Descontos === DataCaixa Total Desconto`
  - `Total Líquido (Débito + Crédito + Dinheiro + PIX + Antecipado) === DataCaixa Total Geral`
  - Cada forma de pagamento (`Débito`, `Crédito`, `Dinheiro`, `PIX`, `Antecipado`) === DataCaixa
  - Quantidade de cada produto somada nas comandas === DataCaixa `Produtos Vendidos`

---

## 6. Atualização Obrigatória de Estoque (`pdv_produtos`) — Sempre no Cruzamento (Sem Dupla Baixa)

- **REGRA OBRIGATÓRIA:** **TODA VEZ** que for feito um fechamento/cruzamento de relatório do DataCaixa com o Balcão PDV, **o estoque de todos os produtos de bar e serviços vendidos no relatório DEVE ser atualizado em `pdv_produtos` (`estoqueAtual` e `estoque`)** — sem exceção.
- **Nunca** baixar novamente itens que já foram deduzidos pelo PDV nas comandas existentes daquela noite.
- Calcular o **delta líquido** por produto:
  - `delta = qtd_ja_baixada_no_PDV - qtd_real_no_DataCaixa`
  - `delta < 0`: baixar a diferença faltante do estoque (`estoqueAtual` e `estoque`).
  - `delta > 0`: estornar itens que foram trocados ou removidos.
  - `delta === 0`: não alterar o estoque daquele produto.
- Se não existia nenhuma comanda no PDV (caixa 100% retroativo), `qtd_ja_baixada_no_PDV = 0`, então todos os produtos de bar vendidos no DataCaixa são deduzidos integralmente.
- Sempre atualizar ambos os campos `estoqueAtual` e `estoque` (com piso `Math.max(0, next)`) e `updatedAt`, e apresentar no relatório final a tabela completa **Antes → Depois** sinalizando os itens que zeraram (`0`) para reposição.

---

## 7. Convenções Críticas do Firestore (Evitar Bugs no Painel PDV)

1. **Conexão Firestore:**
   - Projeto: `rgbarclub` | Banco nomeado: `'rgbarclub'` (`initializeFirestore(app, { experimentalForceLongPolling: true }, 'rgbarclub')`).
   - Executar o script Node com acesso à rede (`BypassSandbox: true`).
2. **Prevenção de Crash React `#31` em `caixas_fechados/{id}`:**
   - O campo **`evento` DEVE ser sempre uma `string`** (ex.: `"BLIND CONTROL"`, `"PISS PARTY"`, `"ROUND MAN"`), **NUNCA um objeto**. Os metadados estruturados do evento vão em `eventoDetalhes`.
   - O campo **`comandas` DEVE ser sempre um `number`** (contagem total de comandas), com a lista detalhada salva em `comandasDetalhes`.
3. **Convenção de Dinheiro no PDV (`caixas_fechados`):**
   - `totalDinheiroSistema` = apenas vendas em dinheiro (SEM incluir o fundo de abertura), garantindo que `totalDinheiroSistema + totalMaquininhaSistema + totalPixSistema === faturamentoBalcao`.
   - `valorInicialCaixa` / `fundoAbertura` / `fundoCaixa` = fundo de abertura em dinheiro.
   - `dinheiroEmCaixaFinal = totalDinheiro + valorInicialCaixa`.
   - `saldoFinalCaixa = faturamentoTotal + valorInicialCaixa`.
   - `diffDinheiro = 0`, `diffMaquininha = 0`, `hasDivergence = false`, `autoFechado = false`.
4. **Atualização de Métricas Históricas:**
   - Sempre atualizar `pdv_metricas/historico_faturamento` sob `dias['YYYY-MM-DD']` com `evento`, `caixaId`, `totalGeral`, `totalBalcao`, `totalAntecipado`, `debito`, `credito`, `dinheiro`, `pix`, `quantidadePessoas`, `quantidadePagantes` e `ticketMedio`.
5. **Scripts de Referência no Repositório:**
   - Reconciliação com comandas pré-existentes + rateio de desconto + delta de estoque: `scripts/execute_reconciliation_blind_control_11_12.mjs`
   - Reconciliação de evento grande com adiantamentos e múltiplas formas de pagamento: `scripts/execute_reconciliation_piss_party_14_11.mjs`

---

## 8. Padrão do Relatório Final ao Usuário

Ao concluir a reconciliação, apresentar sempre em português objetivo:
1. Confirmação da data/evento reconciliado (esclarecendo abertura vs fechamento na madrugada) e confirmação explícita de que `admin_config/pdv_caixa_atual` de outro evento não foi alterado (quando aplicável).
2. Tabela completa dos clientes reais (Venda DataCaixa, Cliente, Status `Atualizada`/`Criada`, Tipo de Entrada, Consumo, Desconto, Forma de Pagamento, Valor Balcão, Valor Antecipado).
3. Resumo financeiro consolidado (Bruto, Descontos, Líquido, por Forma de Pagamento, Balcão, Antecipado, Fundo de Abertura, Total c/ Abertura, Pessoas, Pagantes e Ticket Médio).
4. Lista exata dos ajustes líquidos (deltas) aplicados no estoque (`pdv_produtos`).
