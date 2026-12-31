import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Check } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { useCategorias, useDividas, useSaldos } from '@/lib/queries'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import ConfirmarPagamento from '@/components/ConfirmarPagamento'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Erro, MonthNav, PageHeader, StatusBadge, Valor, Vazio } from '@/components/common'
import { addMes, brl, fmtDiaMes, hoje, mesDe, msgErro, rotuloMes, somar } from '@/lib/utils'
import type { ResumoMensal, Transacao } from '@/lib/types'

const VERDE = '#16A34A'
const VERMELHO = '#DC2626'

export default function Dashboard() {
  const { atual, podeEscrever } = useWallet()
  const [confirmar, setConfirmar] = useState<Transacao | null>(null)
  const [mes, setMes] = useState(mesDe(hoje()))
  const saldos = useSaldos()
  const cats = useCategorias()
  const dividas = useDividas()

  const resumo = useQuery({
    queryKey: ['resumo', atual?.id, mes],
    enabled: !!atual,
    queryFn: async () => {
      const { data, error } = await supabase.from('v_resumo_mensal').select('*').eq('carteira_id', atual!.id)
        .gte('mes', addMes(mes, -5)).lte('mes', mes).order('mes')
      if (error) throw error
      return (data ?? []) as ResumoMensal[]
    },
  })

  const trans = useQuery({
    queryKey: ['dash-trans', atual?.id, mes],
    enabled: !!atual,
    queryFn: async () => {
      const { data, error } = await supabase.from('transacoes').select('*').eq('carteira_id', atual!.id).eq('mes', mes)
        .in('tipo', ['receita', 'despesa']).neq('status', 'cancelada').order('data')
      if (error) throw error
      return (data ?? []) as Transacao[]
    },
  })

  const atualResumo = (resumo.data ?? []).find((r) => r.mes === mes)
  const rec = Number(atualResumo?.receitas_efetivadas ?? 0)
  const recP = Number(atualResumo?.receitas_pendentes ?? 0)
  const des = Number(atualResumo?.despesas_efetivadas ?? 0)
  const desP = Number(atualResumo?.despesas_pendentes ?? 0)
  const contasAtivas = (saldos.data ?? []).filter((s) => !s.arquivada)
  const disponiveis = contasAtivas.filter((s) => s.tipo !== 'investimento')
  const investimentos = contasAtivas.filter((s) => s.tipo === 'investimento')
  const saldoTotal = somar(disponiveis.map((s) => s.saldo_atual))
  const totalInvestido = somar(investimentos.map((s) => s.saldo_atual))

  const serie = useMemo(() => {
    const por = new Map((resumo.data ?? []).map((r) => [r.mes, r]))
    return [-5, -4, -3, -2, -1, 0].map((i) => {
      const m = addMes(mes, i)
      const r = por.get(m)
      return { mes: rotuloMes(m, true), Receitas: Number(r?.receitas_efetivadas ?? 0), Despesas: Number(r?.despesas_efetivadas ?? 0) }
    })
  }, [resumo.data, mes])

  const porCategoria = useMemo(() => {
    const nomes = new Map((cats.data ?? []).map((c) => [c.id, c.nome]))
    const soma = new Map<string, number>()
    for (const t of trans.data ?? []) {
      if (t.tipo !== 'despesa') continue
      const n = nomes.get(t.categoria_id ?? '') ?? 'Sem categoria'
      soma.set(n, (soma.get(n) ?? 0) + Math.round(t.valor * 100))
    }
    return [...soma.entries()].map(([nome, v]) => ({ nome, valor: v / 100 })).sort((a, b) => b.valor - a.valor).slice(0, 8)
  }, [trans.data, cats.data])

  const proximos = (trans.data ?? []).filter((t) => t.status === 'pendente').slice(0, 6)
  const resultado = somar([rec, -des])
  const previsto = somar([rec, recP, -des, -desP])
  const carregando = resumo.isLoading || saldos.isLoading

  const eixo = { fontSize: 12, fill: 'hsl(var(--muted-foreground))' }
  const dica = { backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12, color: 'hsl(var(--foreground))' }

  return (
    <div>
      <PageHeader title="Início">
        <MonthNav mes={mes} onChange={setMes} />
      </PageHeader>

      {carregando ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card><CardHeader><CardTitle>Saldo disponível</CardTitle></CardHeader>
            <CardContent><p className={`text-xl font-semibold tabular-nums ${saldoTotal < 0 ? 'text-destructive' : ''}`}>{brl(saldoTotal)}</p><p className="text-xs text-muted-foreground">{disponiveis.length} contas{investimentos.length ? ` · investido ${brl(totalInvestido)} à parte` : ''}</p></CardContent></Card>
          <Card><CardHeader><CardTitle>Receitas recebidas</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-semibold tabular-nums text-success">{brl(rec)}</p><p className="text-xs text-muted-foreground">A receber {brl(recP)}</p></CardContent></Card>
          <Card><CardHeader><CardTitle>Despesas pagas</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-semibold tabular-nums text-destructive">{brl(des)}</p><p className="text-xs text-destructive">Pendentes {brl(desP)}</p></CardContent></Card>
          <Card><CardHeader><CardTitle>Resultado do mês</CardTitle></CardHeader>
            <CardContent><p className={`text-xl font-semibold tabular-nums ${resultado < 0 ? 'text-destructive' : 'text-success'}`}>{brl(resultado)}</p><p className="text-xs text-muted-foreground">Previsto {brl(previsto)}</p></CardContent></Card>
        </div>
      )}
      <Erro>{resumo.error ? msgErro(resumo.error) : saldos.error ? msgErro(saldos.error) : ''}</Erro>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Receitas e despesas efetivadas (6 meses)</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64" role="img" aria-label="Gráfico de barras de receitas e despesas dos últimos seis meses">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={serie} margin={{ left: -10, right: 4, top: 8 }}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="mes" tick={eixo} axisLine={false} tickLine={false} />
                  <YAxis tick={eixo} axisLine={false} tickLine={false} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                  <Tooltip contentStyle={dica} formatter={(v: number) => brl(v)} cursor={{ fill: 'hsl(var(--secondary))' }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Receitas" fill={VERDE} radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Despesas" fill={VERMELHO} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Despesas por categoria ({rotuloMes(mes)})</CardTitle></CardHeader>
          <CardContent>
            {porCategoria.length === 0 ? (
              <Vazio titulo="Sem despesas neste mês" />
            ) : (
              <div className="h-64" role="img" aria-label="Gráfico de despesas por categoria no mês">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={porCategoria} layout="vertical" margin={{ left: 0, right: 12 }}>
                    <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" tick={eixo} axisLine={false} tickLine={false} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                    <YAxis type="category" dataKey="nome" width={96} tick={eixo} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={dica} formatter={(v: number) => brl(v)} cursor={{ fill: 'hsl(var(--secondary))' }} />
                    <Bar dataKey="valor" name="Despesas" fill="hsl(var(--foreground))" radius={[0, 3, 3, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Próximos vencimentos</CardTitle></CardHeader>
          <CardContent>
            {trans.isLoading && <Skeleton className="h-20" />}
            {!trans.isLoading && proximos.length === 0 && <p className="py-4 text-sm text-muted-foreground">Nada pendente em {rotuloMes(mes)}.</p>}
            <ul className="divide-y">
              {proximos.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t.descricao}</p>
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">{fmtDiaMes(t.data)} <StatusBadge status={t.status} tipo={t.tipo} data={t.data} /></p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Valor valor={t.valor} tipo={t.tipo} className="text-sm" />
                    {podeEscrever && (
                      <Button size="icon" variant="ghost" aria-label={`Efetivar ${t.descricao}`} onClick={() => setConfirmar(t)}>
                        <Check className="h-4 w-4 text-success" />
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <Link to="/lancamentos" className="mt-2 inline-block text-sm underline underline-offset-4">Ver todos os lançamentos</Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Dívidas</CardTitle></CardHeader>
          <CardContent>
            {(() => {
              const abertas = (dividas.data ?? []).filter((d) => d.tipo === 'a_pagar' && d.status !== 'cancelada' && d.restante > 0.004)
              const neg = abertas.filter((d) => d.negativada)
              if (abertas.length === 0) return <p className="py-4 text-sm text-muted-foreground">Nenhuma dívida em aberto.</p>
              return (
                <>
                  <p className="text-xl font-semibold tabular-nums text-destructive">{brl(somar(abertas.map((d) => d.restante)))}</p>
                  <p className="text-xs text-muted-foreground">{abertas.length} em aberto · {neg.length} negativada(s)</p>
                </>
              )
            })()}
            <Link to="/dividas" className="mt-3 inline-block text-sm underline underline-offset-4">Ver dívidas e ofertas</Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Contas</CardTitle></CardHeader>
          <CardContent>
            {disponiveis.length === 0 && <p className="py-4 text-sm text-muted-foreground">Nenhuma conta ainda. <Link to="/contas" className="underline underline-offset-4">Cadastre a primeira</Link>.</p>}
            <ul className="divide-y">
              {disponiveis.map((s) => (
                <li key={s.conta_id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 truncate">{s.nome}</span>
                  <span className={`font-medium tabular-nums ${s.saldo_atual < 0 ? 'text-destructive' : ''}`}>{brl(s.saldo_atual)}</span>
                </li>
              ))}
            </ul>
            {investimentos.length > 0 && (
              <div className="mt-3 border-t pt-3">
                <p className="mb-1 flex items-center justify-between text-xs font-medium text-muted-foreground"><span>Investimentos (à parte)</span><span className="tabular-nums">{brl(totalInvestido)}</span></p>
                <ul className="divide-y">
                  {investimentos.map((s) => (
                    <li key={s.conta_id} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <span className="min-w-0 truncate">{s.nome}</span>
                      <span className="font-medium tabular-nums">{brl(s.saldo_atual)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <Dialog open={!!confirmar} onOpenChange={(o) => !o && setConfirmar(null)}>
        {confirmar && <ConfirmarPagamento t={confirmar} onClose={() => setConfirmar(null)} />}
      </Dialog>
    </div>
  )
}
