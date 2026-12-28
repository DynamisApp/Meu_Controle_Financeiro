import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Pencil, Plus, Search, Undo2, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { useCategorias, useSaldos } from '@/lib/queries'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Input, Select } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Erro, MonthNav, PageHeader, StatusBadge, Valor, Vazio } from '@/components/common'
import { brl, fmtData, fmtDiaMes, hoje, mesDe, msgErro, somar } from '@/lib/utils'
import type { Transacao } from '@/lib/types'
import LancamentoForm from './LancamentoForm'
import ConfirmarPagamento from '@/components/ConfirmarPagamento'

const TIPOS = [{ v: 'receita', r: 'Receitas' }, { v: 'despesa', r: 'Despesas' }, { v: 'transferencia', r: 'Transferências' }, { v: 'pagamento_fatura', r: 'Pagamentos de fatura' }]

export default function Lancamentos() {
  const { atual, podeEscrever } = useWallet()
  const qc = useQueryClient()
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') ?? ''
  const [mes, setMes] = useState(mesDe(hoje()))
  const [tipo, setTipo] = useState('')
  const [status, setStatus] = useState('')
  const [contaId, setContaId] = useState('')
  const [catId, setCatId] = useState('')
  const [busca, setBusca] = useState(q)
  const [edit, setEdit] = useState<Partial<Transacao> | null>(null)
  const [confirmar, setConfirmar] = useState<Transacao | null>(null)
  const cats = useCategorias()
  const saldos = useSaldos()

  useEffect(() => setBusca(q), [q])
  useEffect(() => {
    if (sp.get('novo')) {
      setEdit({})
      sp.delete('novo')
      setSp(sp, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const lista = useQuery({
    queryKey: ['transacoes', atual?.id, mes, tipo, status, contaId, catId, q],
    enabled: !!atual,
    queryFn: async () => {
      let query = supabase.from('transacoes').select('*').eq('carteira_id', atual!.id)
      if (q) query = query.ilike('descricao', `%${q.replace(/[%_]/g, '')}%`)
      else query = query.eq('mes', mes)
      if (tipo) query = query.eq('tipo', tipo)
      if (status) query = query.eq('status', status)
      if (contaId) query = query.or(`conta_id.eq.${contaId},conta_destino_id.eq.${contaId}`)
      if (catId) query = query.eq('categoria_id', catId)
      const { data, error } = await query.order('data', { ascending: !q }).order('created_at').limit(300)
      if (error) throw error
      return (data ?? []) as Transacao[]
    },
  })

  const desfazer = useMutation({
    mutationFn: async (t: Transacao) => {
      const { error } = await supabase.from('transacoes').update({ status: 'pendente' }).eq('id', t.id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries(),
  })

  const catPorId = useMemo(() => new Map((cats.data ?? []).map((c) => [c.id, c.nome])), [cats.data])
  const contaPorId = useMemo(() => new Map((saldos.data ?? []).map((c) => [c.conta_id, c.nome])), [saldos.data])
  const itens = lista.data ?? []

  const tot = useMemo(() => {
    const por = (t: string, s: string) => somar(itens.filter((x) => x.tipo === t && x.status === s).map((x) => x.valor))
    return { re: por('receita', 'efetivada'), rp: por('receita', 'pendente'), de: por('despesa', 'efetivada'), dp: por('despesa', 'pendente') }
  }, [itens])

  const filtrado = !!(tipo || status || contaId || catId || q)
  function limpar() { setTipo(''); setStatus(''); setContaId(''); setCatId(''); setBusca(''); sp.delete('q'); setSp(sp) }
  function pesquisar(e: FormEvent) { e.preventDefault(); if (busca.trim()) setSp({ q: busca.trim() }); else { sp.delete('q'); setSp(sp) } }

  const acoes = (t: Transacao) => podeEscrever && (
    <div className="flex items-center gap-1">
      {t.tipo !== 'pagamento_fatura' && !t.cartao_id && (
        <Button size="icon" variant="ghost" aria-label={t.status === 'efetivada' ? 'Marcar como pendente' : `Confirmar ${t.tipo === 'receita' ? 'recebimento' : 'pagamento'}`} disabled={desfazer.isPending} onClick={() => (t.status === 'efetivada' ? desfazer.mutate(t) : setConfirmar(t))}>
          {t.status === 'efetivada' ? <Undo2 className="h-4 w-4" /> : <Check className="h-4 w-4 text-success" />}
        </Button>
      )}
      <Button size="icon" variant="ghost" aria-label="Editar" onClick={() => setEdit(t)}><Pencil className="h-4 w-4" /></Button>
    </div>
  )

  return (
    <div>
      <PageHeader title="Lançamentos">
        {!q && <MonthNav mes={mes} onChange={setMes} />}
        {podeEscrever && <Button className="hidden md:inline-flex" onClick={() => setEdit({})}><Plus className="h-4 w-4" /> Novo</Button>}
      </PageHeader>

      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <form onSubmit={pesquisar} className="relative sm:col-span-2 lg:col-span-1" role="search">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input aria-label="Buscar por descrição" className="pl-9" placeholder="Buscar em todos os meses" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </form>
        <Select aria-label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Todos os tipos</option>
          {TIPOS.map((t) => <option key={t.v} value={t.v}>{t.r}</option>)}
        </Select>
        <Select aria-label="Situação" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todas as situações</option>
          <option value="pendente">Pendentes</option>
          <option value="efetivada">Efetivadas</option>
        </Select>
        <Select aria-label="Conta" value={contaId} onChange={(e) => setContaId(e.target.value)}>
          <option value="">Todas as contas</option>
          {(saldos.data ?? []).map((c) => <option key={c.conta_id} value={c.conta_id}>{c.nome}</option>)}
        </Select>
        <Select aria-label="Categoria" value={catId} onChange={(e) => setCatId(e.target.value)}>
          <option value="">Todas as categorias</option>
          {(cats.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </Select>
      </div>
      {filtrado && (
        <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
          {q ? `Resultados para “${q}” em todos os meses` : 'Filtros ativos'}
          <Button size="sm" variant="ghost" onClick={limpar}><X className="h-4 w-4" /> Limpar</Button>
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-3"><p className="text-xs text-muted-foreground">Receitas recebidas</p><p className="font-semibold text-success tabular-nums">{brl(tot.re)}</p></Card>
        <Card className="p-3"><p className="text-xs text-muted-foreground">A receber</p><p className="font-semibold tabular-nums">{brl(tot.rp)}</p></Card>
        <Card className="p-3"><p className="text-xs text-muted-foreground">Despesas pagas</p><p className="font-semibold text-destructive tabular-nums">{brl(tot.de)}</p></Card>
        <Card className="p-3"><p className="text-xs text-muted-foreground">A pagar</p><p className="font-semibold text-destructive tabular-nums">{brl(tot.dp)}</p></Card>
      </div>

      {lista.isLoading && <div className="flex flex-col gap-2"><Skeleton className="h-14" /><Skeleton className="h-14" /><Skeleton className="h-14" /></div>}
      {lista.error && <Erro>{msgErro(lista.error)}</Erro>}
      {!lista.isLoading && itens.length === 0 && (
        <Vazio titulo="Nenhum lançamento encontrado">{podeEscrever ? 'Use “Novo” para registrar o primeiro.' : 'Nada para mostrar com estes filtros.'}</Vazio>
      )}

      {itens.length > 0 && (
        <>
          <div className="hidden overflow-hidden rounded-lg border md:block">
            <table className="w-full text-sm">
              <thead className="bg-secondary text-left text-xs text-muted-foreground">
                <tr><th className="p-3">Data</th><th className="p-3">Descrição</th><th className="p-3">Conta</th><th className="p-3 text-right">Valor</th><th className="p-3">Situação</th><th className="p-3 text-right">Ações</th></tr>
              </thead>
              <tbody>
                {itens.map((t) => (
                  <tr key={t.id} className="border-t">
                    <td className="p-3 tabular-nums">{fmtData(t.data)}</td>
                    <td className="p-3">
                      <p className="font-medium">{t.descricao}{t.parcela_total ? ` (${t.parcela_num}/${t.parcela_total})` : ''}</p>
                      <p className="text-xs text-muted-foreground">{t.tipo === 'transferencia' ? 'Transferência' : t.tipo === 'pagamento_fatura' ? 'Pagamento de fatura' : catPorId.get(t.categoria_id ?? '') ?? 'Sem categoria'}</p>
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {t.cartao_id ? 'Cartão' : contaPorId.get(t.conta_id ?? '') ?? '—'}{t.conta_destino_id ? ` → ${contaPorId.get(t.conta_destino_id) ?? '—'}` : ''}
                    </td>
                    <td className="p-3 text-right"><Valor valor={t.valor} tipo={t.tipo === 'pagamento_fatura' ? 'neutro' : t.tipo === 'transferencia' ? 'neutro' : t.tipo} /></td>
                    <td className="p-3"><StatusBadge status={t.status} tipo={t.tipo} data={t.data} /></td>
                    <td className="p-3 text-right">{acoes(t)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-2 md:hidden">
            {itens.map((t) => (
              <li key={t.id}>
                <Card className="p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{t.descricao}{t.parcela_total ? ` (${t.parcela_num}/${t.parcela_total})` : ''}</p>
                      <p className="text-xs text-muted-foreground">
                        {fmtDiaMes(t.data)} · {t.tipo === 'transferencia' ? 'Transferência' : t.tipo === 'pagamento_fatura' ? 'Fatura' : catPorId.get(t.categoria_id ?? '') ?? 'Sem categoria'} · {t.cartao_id ? 'Cartão' : contaPorId.get(t.conta_id ?? '') ?? '—'}
                      </p>
                    </div>
                    <Valor valor={t.valor} tipo={t.tipo === 'pagamento_fatura' || t.tipo === 'transferencia' ? 'neutro' : t.tipo} />
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <StatusBadge status={t.status} tipo={t.tipo} data={t.data} />
                    {acoes(t)}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-3"><Erro>{desfazer.error ? msgErro(desfazer.error) : ''}</Erro></div>

      <Dialog open={!!confirmar} onOpenChange={(o) => !o && setConfirmar(null)}>
        {confirmar && <ConfirmarPagamento t={confirmar} onClose={() => setConfirmar(null)} />}
      </Dialog>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        {edit && <LancamentoForm inicial={edit} onClose={() => setEdit(null)} />}
      </Dialog>
    </div>
  )
}
