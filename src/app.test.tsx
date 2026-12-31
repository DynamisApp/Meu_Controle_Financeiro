import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const hoje = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const mesAtual = () => hoje().slice(0, 8) + '01'

const fx = vi.hoisted(() => ({
  papel: 'proprietario' as string,
  tabelas: {} as Record<string, unknown[]>,
  rpcs: {} as Record<string, unknown>,
}))

vi.mock('@/lib/supabase', () => {
  const builder = (tabela: string) => {
    const b: Record<string, unknown> = {}
    const resolve = () => Promise.resolve({ data: fx.tabelas[tabela] ?? [], error: null })
    for (const m of ['select', 'eq', 'neq', 'in', 'gte', 'lte', 'order', 'limit', 'ilike', 'or', 'update', 'insert', 'delete']) b[m] = () => b
    b.maybeSingle = () => Promise.resolve({ data: (fx.tabelas[tabela] ?? [])[0] ?? null, error: null })
    b.then = (ok: (v: unknown) => unknown, err: (e: unknown) => unknown) => resolve().then(ok, err)
    return b
  }
  return {
    supabase: {
      from: (t: string) => builder(t),
      rpc: (n: string) => Promise.resolve({ data: fx.rpcs[n] ?? [], error: null }),
      auth: {
        getSession: () => Promise.resolve({ data: { session: { user: { id: 'u1', email: 'filipe@teste.com' } } } }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
        signOut: () => Promise.resolve({}),
        signInWithPassword: () => Promise.resolve({ error: null }),
      },
    },
  }
})

import App from './App'
import { AuthProvider } from './contexts/AuthContext'

function montar(rota = '/') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[rota]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

beforeEach(() => {
  fx.papel = 'proprietario'
  fx.tabelas = {
    carteiras: [{ id: 'w1', nome: 'Casa', arquivada: false, created_at: '2026-01-01' }],
    membros: [{ carteira_id: 'w1', papel: 'proprietario', user_id: 'u1' }],
    categorias: [
      { id: 'c1', carteira_id: 'w1', nome: 'Alimentação', tipo: 'despesa', arquivada: false },
      { id: 'c2', carteira_id: 'w1', nome: 'Salário', tipo: 'receita', arquivada: false },
    ],
    contas: [{ id: 'a2', carteira_id: 'w1', nome: 'Cofrinho', tipo: 'investimento', instituicao: null, saldo_inicial: 500, data_saldo_inicial: '2026-01-01', visibilidade: 'compartilhada', proprietario_id: null, arquivada: false }, { id: 'a1', carteira_id: 'w1', nome: 'Banco', tipo: 'corrente', instituicao: 'Inter', saldo_inicial: 100, data_saldo_inicial: '2026-01-01', visibilidade: 'compartilhada', proprietario_id: null, arquivada: false }],
    v_saldo_contas: [{ conta_id: 'a2', carteira_id: 'w1', nome: 'Cofrinho', tipo: 'investimento', visibilidade: 'compartilhada', proprietario_id: null, arquivada: false, saldo_inicial: 500, saldo_atual: 500, a_receber: 0, a_pagar: 0 }, { conta_id: 'a1', carteira_id: 'w1', nome: 'Banco', tipo: 'corrente', visibilidade: 'compartilhada', proprietario_id: null, arquivada: false, saldo_inicial: 100, saldo_atual: 1250.5, a_receber: 0, a_pagar: 80 }],
    v_resumo_mensal: [{ carteira_id: 'w1', mes: mesAtual(), receitas_efetivadas: 3000, receitas_pendentes: 500, despesas_efetivadas: 1200.4, despesas_pendentes: 80 }],
    transacoes: [
      { id: 't1', carteira_id: 'w1', tipo: 'despesa', descricao: 'Mercado do mês', valor: 80, data: hoje(), mes: mesAtual(), status: 'pendente', data_efetivacao: null, categoria_id: 'c1', conta_id: 'a1', conta_destino_id: null, cartao_id: null, parcela_num: null, parcela_total: null },
      { id: 't2', carteira_id: 'w1', tipo: 'receita', descricao: 'Salário de teste', valor: 3000, data: hoje(), mes: mesAtual(), status: 'efetivada', data_efetivacao: hoje(), categoria_id: 'c2', conta_id: 'a1', conta_destino_id: null, cartao_id: null, parcela_num: null, parcela_total: null },
    ],
    recorrencias: [
      { id: 'r1', carteira_id: 'w1', tipo: 'despesa', descricao: 'Aluguel', valor: 1200, categoria_id: 'c1', conta_id: 'a1', cartao_id: null, dia_mes: 15, parcelas_restantes: null, ativa: true, observacao: null },
      { id: 'r2', carteira_id: 'w1', tipo: 'despesa', descricao: 'Cartão Karine', valor: 111.8, categoria_id: 'c1', conta_id: 'a1', cartao_id: null, dia_mes: 5, parcelas_restantes: 4, ativa: true, observacao: null },
    ],
    v_dividas: [
      { id: 'd1', carteira_id: 'w1', tipo: 'a_pagar', credor: 'Banco Teste', descricao: 'Oferta de 62%', valor_original: 1655.23, valor_acordado: null, negativada: false, data_origem: null, prazo_oferta: hoje(), prioridade: 1, status: 'ativa', observacao: null, valor_devido: 1655.23, pago: 0, restante: 1655.23, desconto_obtido: 0 },
      { id: 'd2', carteira_id: 'w1', tipo: 'a_pagar', credor: 'Cagece', descricao: 'Dívida antiga', valor_original: 276.26, valor_acordado: null, negativada: true, data_origem: '2025-02-28', prazo_oferta: null, prioridade: 4, status: 'ativa', observacao: null, valor_devido: 276.26, pago: 0, restante: 276.26, desconto_obtido: 0 },
      { id: 'd3', carteira_id: 'w1', tipo: 'a_receber', credor: 'Ekos', descricao: 'Valor que a empresa deve', valor_original: 24562, valor_acordado: null, negativada: false, data_origem: null, prazo_oferta: null, prioridade: null, status: 'ativa', observacao: null, valor_devido: 24562, pago: 0, restante: 24562, desconto_obtido: 0 },
      { id: 'd4', carteira_id: 'w1', tipo: 'a_pagar', credor: 'Lucia', descricao: 'Perfumes', valor_original: 515, valor_acordado: null, negativada: false, data_origem: null, prazo_oferta: null, prioridade: null, status: 'ativa', observacao: null, valor_devido: 515, pago: 515, restante: 0, desconto_obtido: 0 },
    ],
    dividas_ofertas: [
      { id: 'o1', carteira_id: 'w1', divida_id: 'd1', parcelas: 1, valor_parcela: 628.99 },
      { id: 'o2', carteira_id: 'w1', divida_id: 'd1', parcelas: 3, valor_parcela: 275.87 },
      { id: 'o3', carteira_id: 'w1', divida_id: 'd1', parcelas: 12, valor_parcela: 115.87 },
    ],
    perfis: [{ user_id: 'u1', nome: 'Filipe', tema: 'sistema' }],
    convites: [],
  }
  fx.rpcs = {
    listar_membros: [{ user_id: 'u1', nome: 'Filipe', email: 'filipe@teste.com', papel: 'proprietario', desde: '2026-01-01T00:00:00Z' }],
    convites_recebidos: [],
    gerar_recorrencias: 0,
    importar_disponivel: 16,
    importar_dividas_disponivel: true,
  }
})

describe('MeuControle (interface com banco simulado)', () => {
  it('Dashboard mostra saldo, resumo do mês e pendências a partir dos dados', async () => {
    montar('/')
    expect(await screen.findByText('Saldo disponível')).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByText(/1\.250,50/).length).toBeGreaterThan(0))
    expect(screen.getByText('Receitas recebidas')).toBeInTheDocument()
    expect(screen.getAllByText(/3\.000,00/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Mercado do mês/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Efetivar Mercado do mês/ })).toBeInTheDocument()
  })

  it('Lançamentos lista os itens do mês, com ações para quem pode escrever', async () => {
    montar('/lancamentos')
    expect(await screen.findAllByText('Mercado do mês')).not.toHaveLength(0)
    expect(screen.getAllByText('Salário de teste').length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: 'Editar' }).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Pendente').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Recebida').length).toBeGreaterThan(0)
  })

  it('Leitor não vê botões de criar, editar ou efetivar', async () => {
    fx.tabelas.membros = [{ carteira_id: 'w1', papel: 'leitor', user_id: 'u1' }]
    montar('/lancamentos')
    expect((await screen.findAllByText('Mercado do mês')).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Novo lançamento' })).toBeNull()
  })

  it('Contas mostra saldo calculado pelo banco e tipo de visibilidade', async () => {
    montar('/contas')
    expect(await screen.findByText('Banco')).toBeInTheDocument()
    expect(screen.getAllByText(/1\.250,50/).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Compartilhada').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /Nova conta/ })).toBeInTheDocument()
  })

  it('Pessoas lista membros e permite convidar quando é administrador', async () => {
    montar('/pessoas')
    expect(await screen.findByText(/Membros de/)).toBeInTheDocument()
    expect(await screen.findByText('filipe@teste.com', { exact: false })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Convidar' })).toBeInTheDocument()
  })

  it('Navegação principal aparece (menu lateral e inferior)', async () => {
    montar('/')
    await screen.findByText('Saldo disponível')
    const navs = screen.getAllByRole('navigation', { name: 'Principal' })
    expect(navs.length).toBe(2)
    expect(within(navs[0]).getByText('Lançamentos')).toBeInTheDocument()
  })

  it('Sem carteira, mostra a criação da primeira carteira', async () => {
    fx.tabelas.carteiras = []
    fx.tabelas.membros = []
    montar('/')
    expect(await screen.findByText('Bem-vindo ao MeuControle')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Criar carteira' })).toBeInTheDocument()
  })

  it('Contas fixas: lista, soma o mês, mostra parcelas e deixa escolher o mês para gerar', async () => {
    montar('/fixas')
    expect(await screen.findByText('Aluguel')).toBeInTheDocument()
    expect(screen.getByText('Cartão Karine')).toBeInTheDocument()
    expect(screen.getByText('faltam 4')).toBeInTheDocument()
    expect(screen.getAllByText(/1\.311,80/).length).toBeGreaterThan(0) // 1200 + 111,80 por mês
    expect(screen.getAllByText(/447,20/).length).toBeGreaterThan(0) // 111,80 x 4 parcelas
    expect(screen.getByText('Gerar as contas de um mês')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Próximo mês' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Gerar / })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Importar/ })).toBeNull()
  })

  it('Categorias separa despesas e receitas e permite criar para quem escreve', async () => {
    montar('/categorias')
    expect(await screen.findByText('Alimentação')).toBeInTheDocument()
    expect(screen.getByText('Salário')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Nova/ })).toBeInTheDocument()
  })

  it('Mais (celular) leva a categorias, pessoas e ajustes', async () => {
    montar('/mais')
    expect(await screen.findByText('Pessoas e compartilhamento')).toBeInTheDocument()
    const principal = screen.getByRole('main')
    expect(within(principal).getByRole('link', { name: /Categorias/ })).toHaveAttribute('href', '/categorias')
    expect(within(principal).getByRole('link', { name: /Ajustes/ })).toHaveAttribute('href', '/ajustes')
  })

  it('Efetivar uma conta pendente abre a confirmação com o valor previsto', async () => {
    montar('/')
    const botao = await screen.findByRole('button', { name: /Efetivar Mercado do mês/ })
    fireEvent.click(botao)
    expect(await screen.findByText('Confirmar pagamento', { selector: 'h2' })).toBeInTheDocument()
    expect(screen.getByLabelText('Valor real (R$)')).toHaveValue('80,00')
  })

  it('Leitor não vê criar conta fixa nem gerar mês', async () => {
    fx.tabelas.membros = [{ carteira_id: 'w1', papel: 'leitor', user_id: 'u1' }]
    montar('/fixas')
    expect(await screen.findByText('Aluguel')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nova/ })).toBeNull()
    expect(screen.queryByText('Gerar as contas de um mês')).toBeNull()
  })

  it('Dívidas: totais, negativadas, economia à vista e abas', async () => {
    montar('/dividas')
    expect(await screen.findByText('Banco Teste')).toBeInTheDocument()
    expect(screen.getAllByText(/1\.931,49/).length).toBeGreaterThan(0) // 1655,23 + 276,26
    expect(screen.getByText('negativada')).toBeInTheDocument()
    expect(screen.getByText(/À vista R\$\s?628,99 · economiza R\$\s?1\.026,24/)).toBeInTheDocument()
    expect(screen.queryByText('Ekos')).toBeNull() // está na aba "A receber"
    fireEvent.click(screen.getByRole('tab', { name: 'A receber' }))
    expect(await screen.findByText('Ekos')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Quitadas' }))
    expect(await screen.findByText('Lucia')).toBeInTheDocument()
  })

  it('Dívidas: comparador de ofertas mostra total, economia e custo de parcelar', async () => {
    montar('/dividas')
    await screen.findByText('Banco Teste')
    fireEvent.click(screen.getByRole('button', { name: /Ofertas \(3\)/ }))
    expect(await screen.findByText('Ofertas: Banco Teste')).toBeInTheDocument()
    expect(screen.getByText('menor total')).toBeInTheDocument()
    const linha = screen.getByText(/3x de R\$\s?275,87/).closest('tr') as HTMLElement
    expect(within(linha).getByText(/15,\d% ao mês/)).toBeInTheDocument()
    expect(within(linha).getByText(/\+R\$\s?198,62 que à vista/)).toBeInTheDocument()
  })

  it('Dívidas: oferece importar para quem pode, e leitor só consulta', async () => {
    montar('/dividas')
    expect(await screen.findByRole('button', { name: /Importar do rascunho/ })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Pagar/ }).length).toBeGreaterThan(0)
  })

  it('Dívidas: leitor não vê pagar, editar, nova nem importar', async () => {
    fx.tabelas.membros = [{ carteira_id: 'w1', papel: 'leitor', user_id: 'u1' }]
    montar('/dividas')
    expect(await screen.findByText('Banco Teste')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Pagar$/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Editar/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Nova/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Importar/ })).toBeNull()
  })

  it('Contas: investimentos ficam à parte e não somam no saldo disponível', async () => {
    montar('/contas')
    expect(await screen.findByText('Cofrinho')).toBeInTheDocument()
    const disponivel = screen.getByText('Saldo disponível').closest('div') as HTMLElement
    expect(within(disponivel).getByText(/1\.250,50/)).toBeInTheDocument() // sem os 500 do cofrinho
    expect(within(disponivel).queryByText(/1\.750,50/)).toBeNull()
    const invest = screen.getAllByText('Investimentos')[0].closest('div') as HTMLElement
    expect(within(invest).getByText(/500,00/)).toBeInTheDocument()
  })

  it('Dashboard: saldo disponível não inclui investimentos', async () => {
    montar('/')
    await screen.findByText('Saldo disponível')
    await waitFor(() => expect(screen.getAllByText(/1\.250,50/).length).toBeGreaterThan(0))
    expect(screen.queryByText(/1\.750,50/)).toBeNull()
    expect(screen.getByText(/investido R\$\s?500,00 à parte/)).toBeInTheDocument()
  })

  it('Botão + do celular abre o novo lançamento mesmo já estando em Lançamentos', async () => {
    montar('/lancamentos')
    await screen.findAllByText('Mercado do mês')
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Novo lançamento' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Novo lançamento', { selector: 'h2' })).toBeInTheDocument()
  })

  it('Transferência não pede data prevista nem situação: nasce efetivada', async () => {
    montar('/lancamentos?novo=1')
    const dialogo = await screen.findByRole('dialog')
    fireEvent.click(within(dialogo).getByRole('radio', { name: 'Transferência' }))
    expect(within(dialogo).getByText('Data da transferência')).toBeInTheDocument()
    expect(within(dialogo).queryByText(/Já foi/)).toBeNull()
    expect(within(dialogo).queryByText('Data da efetivação')).toBeNull()
    expect(within(dialogo).getByText('Conta de origem')).toBeInTheDocument()
    expect(within(dialogo).getByText('Conta de destino')).toBeInTheDocument()
    fireEvent.click(within(dialogo).getByRole('radio', { name: 'Receita' }))
    expect(within(dialogo).getByText('Data prevista')).toBeInTheDocument()
    expect(within(dialogo).getByText(/Já foi recebida/)).toBeInTheDocument()
  })

  it('Campo de valor aplica a máscara: digitar 100000 mostra 1.000,00', async () => {
    montar('/lancamentos?novo=1')
    const dialogo = await screen.findByRole('dialog')
    const campo = within(dialogo).getByLabelText('Valor (R$)') as HTMLInputElement
    fireEvent.change(campo, { target: { value: '100000' } })
    expect(campo).toHaveValue('1.000,00')
    fireEvent.change(campo, { target: { value: '1.000,005' } })
    expect(campo).toHaveValue('10.000,05')
  })
})
