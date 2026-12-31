# MeuControle — gestão financeira pessoal e compartilhada

Aplicativo web (funciona como app no celular) para controlar finanças sozinho ou em grupo.
Stack: React, Vite, TypeScript, Tailwind CSS, componentes no estilo shadcn/ui (Radix), Lucide, Recharts, Supabase (PostgreSQL, Auth, RLS) e Vercel.

## Estado do projeto (Etapa 4 de 7)

| Módulo | Situação |
|---|---|
| Estrutura, tema claro/escuro, layout responsivo | Pronto |
| Autenticação (login por e-mail e senha) | Pronto |
| Carteiras, convites e papéis (módulo 12) | Pronto |
| Dashboard | Pronto (dados reais) |
| Lançamentos de receitas, despesas e transferências | Pronto (criar, editar, excluir, efetivar, filtros, busca global) |
| Contas bancárias | Pronto (individuais ou compartilhadas, saldo calculado pelo banco) |
| Configurações | Pronto (tema, perfil, nome da carteira) |
| Cartões, faturas, parcelamentos | Banco pronto e testado; telas só se o casal passar a usar cartão |
| Categorias (criar, renomear, arquivar, excluir) | Pronto |
| Contas fixas e parcelas (recorrências) | Pronto: geração automática do mês como pendentes, confirmação com valor real, baixa de parcelas, importação do rascunho anterior |
| Dívidas e valores a receber | Pronto: ofertas de desconto com custo de parcelar, acordo, pagamentos que abatem o saldo, importação do rascunho |
| Metas e planejamento, investimentos, patrimônio | Etapa 5 |
| Relatórios, notificações | Etapa 6 |

## Rodar no computador (opcional)

Requisitos: Node 18 ou superior.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes automatizados
npm run build      # confere os tipos e gera a pasta dist
```

O app já aponta para o projeto Supabase `controle-financeiro-casal`. Para usar outro, copie `.env.example` para `.env` e troque os valores.

## Publicar na Vercel (uma vez só)

1. **GitHub**: em github.com clique em **New repository**, nome `meucontrole`, marque **Private**, crie.
2. No repositório novo clique em **uploading an existing file**, arraste **todo o conteúdo desta pasta** (inclusive `src` e `public`) e clique em **Commit changes**.
3. **Vercel**: em vercel.com entre com a conta do GitHub, **Add New > Project**, escolha `meucontrole` e clique em **Deploy** (o preset Vite é detectado sozinho).
4. Abra o endereço gerado no celular e use **Adicionar à tela inicial**.
5. No Supabase, em **Authentication > URL Configuration**, coloque o endereço da Vercel em **Site URL**.

Toda alteração enviada ao GitHub é publicada automaticamente.

## Valores em reais

- Os campos de valor têm máscara automática: digite **só números**, sem ponto nem vírgula. `1000` vira `10,00`; `100000` vira `1.000,00`. Para apagar, use a tecla de apagar normalmente.
- Colar um valor como `1.200,50` ou `1200.50` também funciona.
- Saldo inicial de conta no vermelho: marque “Saldo negativo”.

## Investimentos

- Cadastre uma conta do tipo **Investimento** (em Contas). Ela aparece em **Investimentos**, à parte, e **não soma** no saldo disponível (nem em Contas, nem no Início).
- Para investir ou resgatar, use **Transferência** entre a conta disponível e a de investimento: não é despesa nem receita. Rendimentos entram como receita (categoria Rendimentos) na conta de investimento.

## Transferências

- Não têm data prevista: nascem efetivadas na data informada e movem os dois saldos na hora.

## Contas fixas: como funciona

- Cadastre em **Contas fixas** (aluguel, internet, assinaturas, parcelas). Cada uma tem dia do vencimento, categoria, conta e, se for parcela, quantas faltam.
- Ao abrir o app (uma vez por mês e carteira), as contas ativas viram lançamentos **pendentes** do mês.
- Para outro mês, use **Gerar as contas de um mês** (escolha o mês nas setas e toque em Gerar). Vale até 12 meses à frente. Parcelas só entram nos meses em que ainda faltam, contando a partir da primeira em aberto. Nunca duplica.
- Você só **confirma**: informa o valor real e a data. As parcelas restantes caem sozinhas e a conta se encerra ao chegar a zero.
- Se desfizer uma confirmação, a parcela volta.

## Dívidas: como funciona

- Cada dívida tem credor, valor original, valor acordado (se houver), prioridade, se está negativada e o prazo da oferta. Também serve para **valores a receber** (aba “A receber”), que ficam fora do orçamento até entrarem.
- **Ofertas**: cadastre as opções do credor (à vista, 3x, 12x…). O app mostra total, desconto, economia e **quanto custa por mês parcelar em vez de pagar à vista** (taxa implícita). Aceitar uma oferta fixa o valor acordado e, se escolher uma conta, cria as parcelas como pendentes.
- **Pagamentos** abatem o saldo: use “Pagar” (avulso) ou confirme as parcelas pendentes. O banco recusa pagar mais que o saldo e recusa vincular um tipo errado (despesa em dívida a receber).
- **Contas fixas e lançamentos podem abater uma dívida**: no formulário, escolha “Abate qual dívida?”. Ao confirmar a parcela, o saldo da dívida cai sozinho.
- O saldo da dívida soma todos os pagamentos, mesmo os feitos de contas individuais de outra pessoa (só o total aparece, nunca o lançamento).
- O botão “Importar do rascunho” traz as dívidas e ofertas informadas em novembro; confira valores e prazos.

## Primeiro acesso

1. Entre com o e-mail e a senha criados no painel do Supabase (cadastro livre está desativado de propósito).
2. Crie a carteira (ex.: “Casa”). As categorias padrão são criadas junto.
3. Em **Contas**, cadastre as contas (compartilhadas ou individuais).
4. Em **Pessoas**, convide o outro usuário pelo e-mail (ele precisa ter login). Ao entrar, ele vê o convite e aceita.

## Modelo de dados (schema `public`)

`perfis`, `carteiras`, `membros`, `convites`, `contas`, `categorias`, `cartoes`, `faturas`, `parcelamentos`, `recorrencias`, `transacoes`, `auditoria`.
Visões (respeitam as permissões de quem consulta): `v_saldo_contas`, `v_faturas`, `v_resumo_mensal`.
Funções chamadas pelo app: `criar_carteira`, `convidar_membro`, `aceitar_convite`, `recusar_convite`, `cancelar_convite`, `convites_recebidos`, `listar_membros`, `alterar_papel`, `remover_membro`, `criar_parcelamento`, `pagar_fatura`, `gerar_recorrencias`.
Funções internas de permissão ficam no schema `private` (não exposto pela API).
O rascunho anterior do projeto foi guardado no schema `v1` (sem apagar nada).

## Papéis

| Papel | Pode |
|---|---|
| Proprietário | tudo; altera papéis; exclui a carteira |
| Administrador | gerencia contas compartilhadas e convida editores e leitores; vê o histórico |
| Editor | lança, edita e exclui lançamentos; cria contas individuais |
| Leitor | só consulta |

Contas e cartões **individuais** só aparecem para o dono, inclusive para administradores. Lançamentos que envolvem apenas contas individuais também ficam invisíveis para os demais.

## Regras contábeis (aplicadas no banco, não só na tela)

- Valores em `numeric(14,2)`; somas em centavos; a última parcela absorve a diferença de centavos.
- Lançamento pendente não altera saldo nem entra em “efetivado”.
- Transferência entre contas próprias não é receita nem despesa e não aparece nos resumos.
- Compra no cartão é uma despesa **pendente** ligada à fatura; só vira efetivada quando a fatura é paga.
- Pagar a fatura cria um lançamento do tipo `pagamento_fatura`, que movimenta a conta e **não** conta como despesa (a compra já é a despesa).
- Compras até o dia de fechamento entram na fatura que fecha naquele mês; as seguintes vão para a próxima.
- Excluir o pagamento de uma fatura reabre as compras.
- Recorrências não duplicam (índice único por recorrência e mês) e a contagem de parcelas restantes cai ao efetivar.
- Saldo da conta = saldo inicial + efetivados a partir da data do saldo inicial.
- Toda inclusão, alteração e exclusão nas tabelas principais vai para `auditoria` (visível a administradores).

## Segurança

- Autenticação real (Supabase Auth); cadastro livre desativado.
- RLS ativado em todas as tabelas; o acesso anônimo foi bloqueado.
- Chaves estrangeiras compostas impedem usar contas, categorias ou cartões de outra carteira.
- Validações em restrições `CHECK`, gatilhos e funções do banco; o front-end só reflete.
- A chave `publishable` do Supabase é pública por desenho; nunca coloque a chave `service_role` no app.

## Testes

- Banco: 30 verificações da base mais 12 da importação e geração de contas fixas e 23 do módulo de dívidas, executadas no Supabase com usuários simulados (isolamento, papéis, parcelamento, fatura, transferência, recorrência, histórico). A simulação foi desfeita ao final.
- Interface e cálculos: `npm test` (35 testes) renderiza as telas com um banco simulado e confere números, permissões e navegação.
- Ainda não coberto: teste automatizado da interface contra o banco real. Faça o roteiro manual abaixo após publicar.

### Roteiro manual após publicar

1. Entrar, criar carteira, criar uma conta compartilhada e uma individual.
   Em **Contas fixas**, cadastrar as contas e conferir que aparecem como pendentes em Lançamentos; escolher outro mês e gerar.
   Confirmar uma conta pendente alterando o valor real (ex.: conta de luz) e ver o Dashboard e o saldo.
2. Lançar uma receita efetivada e uma despesa pendente; conferir saldo e Dashboard.
3. Efetivar a despesa; editar valor; excluir.
4. Convidar o segundo usuário como editor; entrar com ele, aceitar e conferir que a conta individual do primeiro não aparece.
5. Entrar como leitor e conferir que não há botões de criar ou editar.
6. Abrir no celular e no computador e conferir o layout.

## Reproduzir o banco

As migrações estão no histórico do projeto Supabase (Database > Migrations). Para trazer para o repositório: `supabase db dump --schema public,private -f supabase/schema.sql` (Supabase CLI).
