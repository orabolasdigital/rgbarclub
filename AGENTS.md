# DIRETRIZ OBRIGATÓRIA PARA TODOS OS PROJETOS RG / ORABOLAS

Antes de implementar qualquer funcionalidade nova, corrigir bugs ou alterar fluxos de pagamento, siga obrigatoriamente estas etapas:

## 1. ANÁLISE ANTES DA ALTERAÇÃO
Nunca altere código diretamente sem antes:
* identificar a origem do problema;
* mapear frontend;
* mapear backend;
* mapear banco de dados;
* mapear integrações externas;
* listar possíveis impactos.

Se houver dúvida sobre regra de negócio, pare e pergunte antes de implementar.

## 2. NÃO REMOVER FUNCIONALIDADES EXISTENTES
Antes de modificar qualquer fluxo:
* verificar onde ele é utilizado;
* verificar dependências;
* verificar componentes reutilizados;
* verificar rotas relacionadas.

Nunca remover funcionalidades sem confirmação explícita.

## 3. FLUXOS DE PAGAMENTO
Sempre validar:
* Mercado Pago
* Checkout Bricks
* Cartão de crédito
* Cartão de débito
* Pix
* Webhook
* Firestore
* Atualização de status

Jamais assumir que um pagamento foi aprovado.
O status real deve vir exclusivamente do Mercado Pago.

## 4. PIX
Sempre verificar:
* qr_code
* qr_code_base64
* copia e cola
* status pending
* status approved

Se houver Pix disponível:
* exibir QR Code;
* exibir código copia e cola;
* exibir botão copiar;
* exibir status real.

Nunca exibir tela genérica quando os dados do Pix estiverem disponíveis.

## 5. FIREBASE
Antes de investigar qualquer erro validar:
* FIREBASE_PROJECT_ID
* FIREBASE_CLIENT_EMAIL
* FIREBASE_PRIVATE_KEY

Validar também:
* inicialização do Admin SDK;
* acesso ao Firestore;
* permissões da conta de serviço.

Criar endpoints de diagnóstico quando necessário.

## 6. VERCEL
Antes de concluir que o problema é código validar:
* variáveis de ambiente;
* ambiente Production;
* ambiente Preview;
* logs da Function;
* build atual implantado.

## 7. WEBHOOKS
Nunca assumir que o webhook está funcionando.
Sempre validar:
* recebimento;
* autenticação;
* atualização do Firestore;
* atualização do status.

## 8. EXPERIÊNCIA DO USUÁRIO
Toda tela nova deve seguir obrigatoriamente:
* mesmas fontes do projeto;
* mesmas cores do projeto;
* mesmos componentes visuais;
* mesma identidade visual.

Nunca criar telas com cores, botões ou estilos diferentes sem autorização.

## 9. POPUPS
Sempre reutilizar componentes existentes antes de criar novos.
Prioridade:
* Voucher emitido
* Voucher já utilizado
* Compra aprovada
* Compra pendente

Todos devem seguir o mesmo padrão visual.

## 10. WHATSAPP
Sempre utilizar as mensagens configuradas no painel administrativo.
Nunca criar mensagens fixas em código se já existir configuração no painel.

## 11. DIAGNÓSTICO
Antes de propor soluções identificar exatamente:
* onde ocorre o erro;
* em qual etapa ocorre;
* qual dado está chegando;
* qual dado está saindo.

Evitar tentativas por adivinhação.

## 12. REGRA PRINCIPAL
Quando houver qualquer dúvida técnica ou de negócio:
**PARAR A IMPLEMENTAÇÃO.**
Explicar:
* o que foi encontrado;
* quais são as opções;
* quais impactos existem;
e solicitar a confirmação antes de prosseguir.

## 13. CAIXA PDV E ESTADO DO FIRESTORE (pdv_caixa_atual)
* **JAMAIS** reintroduzir scripts, rotinas de boot ou código no backend (`server.ts`) ou frontend que forcem o fechamento, override ou reset automático do documento `admin_config/pdv_caixa_atual` durante a inicialização do servidor.
* O estado do caixa (aberto/fechado, evento ativo, valor inicial e operador) no documento `admin_config/pdv_caixa_atual` é a fonte da verdade em tempo real compartilhada entre todos os computadores e deve ser alterado EXCLUSIVAMENTE pelas ações manuais do operador no painel do PDV.
* Ao clonar ou atualizar código de repositórios/commits antigos, verificar e remover imediatamente qualquer trecho de código no servidor que force o reset do documento do caixa no boot.

## 14. CRUZAMENTO E RECONCILIAÇÃO DE RELATÓRIOS DATACAIXA ↔ BALCÃO PDV
Sempre que o usuário enviar um relatório de fechamento do **DataCaixa (PDF)** para cruzar, mesclar ou lançar retroativamente no **Balcão PDV**, ler e seguir obrigatoriamente o procedimento completo em `docs/REGRAS_CRUZAMENTO_DATACAIXA_PDV.md`:
* **Fonte da verdade:** Os clientes, valores e quantidades do DataCaixa são os dados reais da noite. Identificar o evento pela **data de abertura** (atenção à virada da madrugada).
* **Proteção do caixa ativo:** NUNCA alterar `admin_config/pdv_caixa_atual` se ele pertencer a outro evento/data; atualizar o doc existente em `caixas_fechados` (mesmo ID, inclusive se `autoFechado: true`) ou criar caixa retroativo se não existir.
* **Cruzamento de clientes e entradas:**
  1. Bater nomes exatos/similares (ignorando tags como `PIG`, `FRQ`, `ZAP`, `BKP`, `SCAT`) com comandas já existentes na noite, e depois com `crm_contatos`/`leads` (priorizando mais recente ou mais frequente).
  2. Entradas `SITE` / `Antecipado`: validar obrigatoriamente contra `compras` da data do evento e vincular o código do ingresso.
  3. Entradas `Balcão` e `Promocional (First Time)`: usar evidências do PDV/rateio quando existirem; na ausência, distribuir aleatoriamente entre os clientes registrados (não-site e não-VIP) batendo os totais exatos.
  4. Consumo de bar: preservar itens corretos já lançados no PDV, usar rateio de desconto do DataCaixa quando aplicável e distribuir os produtos restantes de forma que cada cliente e o total de cada produto batam 100% ao centavo.
* **Validação estrita e atualização OBRIGATÓRIA de estoque:** Validar toda a matemática (por comanda e totais por forma de pagamento) ANTES de gravar no Firestore; **SEMPRE atualizar o estoque em `pdv_produtos` (`estoqueAtual` e `estoque`)** em todo fechamento/cruzamento do DataCaixa aplicando o **delta líquido** (sem duplicar baixas de itens já deduzidos pelo PDV) e informar a tabela Antes → Depois no relatório final.
* **Fechamento do caixa aberto e e-mails:** Quando o relatório DataCaixa corresponder ao caixa atualmente aberto em `admin_config/pdv_caixa_atual`, encerrá-lo (`aberto: false`, `fechamentoEmAndamento: false`) e disparar os e-mails oficiais (`/api/pdv/enviar-fechamento-email` + fluxos `pdv_fatura` e `pdv_estoque`). Jamais encerrar ou alterar `pdv_caixa_atual` se pertencer a outro evento/data.
* **Schema seguro (evitar React #31):** Em `caixas_fechados`, `evento` DEVE ser `string` (nunca objeto; detalhes vão em `eventoDetalhes`), `comandas` DEVE ser `number` (lista em `comandasDetalhes`), e `totalDinheiroSistema` contém apenas vendas em dinheiro (sem fundo de abertura). Sempre atualizar `pdv_metricas/historico_faturamento`.


## 15. Fluxo Obrigatório de Execução, GitHub, Google AI Studio e Vercel
* **Fluxo obrigatório em toda solicitação:**
  1. Analisar o projeto inteiro, o bloco exato a alterar e todas as interligações/dependências que podem ser afetadas.
  2. Enviar um resumo curto em tópicos do plano e aguardar o **OK** do usuário (ou acréscimos) antes de executar.
  3. Executar imediatamente após aprovação e validar o build.
  4. Fazer **commit e push automático no GitHub** ao final de toda execução (mantendo o repositório limpo, sem arquivos temporários).
  5. Entregar um relatório final curto e objetivo em tópicos.
* **Compatibilidade Google IDX / Antigravity + Google AI Studio + Vercel:**
  * O projeto é editado alternadamente via **Google IDX / Antigravity** e **Google AI Studio**, ambos sincronizados pelo mesmo repositório no **GitHub**, com deploy final na **Vercel**.
  * Nunca introduzir arquivos, configs ou alterações que quebrem a leitura do projeto pelo Google AI Studio.
  * Sempre considerar requisitos da **Vercel** (build Vite/esbuild, serverless functions, chaves/variáveis de ambiente, scripts e segurança) antes de subir.


## 16. Papel de Projeto Matriz da Rede de Clubes
* **RG Bar Club (`rgbarclub`)** é o **Projeto Matriz** oficial para os demais projetos de clubes:
  * **Atuais:** Upgrade Club, Hunters Club, Soho Club.
  * **Futuros:** The Mans Club, Champion Club, The Rhinos Club, Olimpo Club.
* Todas as decisões estruturais, componentes do Painel de Controles, Balcão PDV, Recado/Comunicados, Drive e fluxos validados aqui servem como referência direta para replicação nos projetos derivados (mantendo isolados identidade visual, chaves Firebase/Vercel e dados de cada clube).
* **Playbook Vivo Global (`club-network-playbook`):** toda correção ou melhoria validada neste repositório deve ser registrada em `C:\Users\ocris\.gemini\config\skills\club-network-playbook\SKILL.md` para reutilização imediata nos demais projetos de clubes (poupando tokens e esforço de análise).
