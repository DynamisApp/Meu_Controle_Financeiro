import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { useAuth } from '@/contexts/AuthContext'
import { useSaldos } from '@/lib/queries'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, Input, MoneyInput, Select } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Erro, PageHeader, Vazio } from '@/components/common'
import { brl, fmtMoeda, hoje, msgErro, parseBRL, somar } from '@/lib/utils'
import { TIPOS_CONTA, type Conta } from '@/lib/types'

export default function Contas() {
  const { atual, podeEscrever, ehAdmin } = useWallet()
  const { user } = useAuth()
  const qc = useQueryClient()
  const [edit, setEdit] = useState<Partial<Conta> | null>(null)
  const [arquivadas, setArquivadas] = useState(false)
  const saldos = useSaldos()

  const contas = useQuery({
    queryKey: ['contas', atual?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('contas').select('*').eq('carteira_id', atual!.id).order('nome')
      if (error) throw error
      return (data ?? []) as Conta[]
    },
  })

  const arquivar = useMutation({
    mutationFn: async (c: Conta) => { const { error } = await supabase.from('contas').update({ arquivada: !c.arquivada }).eq('id', c.id); if (error) throw error },
    onSuccess: () => qc.invalidateQueries(),
  })
  const excluir = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('contas').delete().eq('id', id); if (error) throw error },
    onSuccess: () => qc.invalidateQueries(),
  })

  const saldoPor = new Map((saldos.data ?? []).map((s) => [s.conta_id, s]))
  const lista = (contas.data ?? []).filter((c) => arquivadas || !c.arquivada)
  const ativas = (saldos.data ?? []).filter((s) => !s.arquivada)
  const totalDisponivel = somar(ativas.filter((s) => s.tipo !== 'investimento').map((s) => s.saldo_atual))
  const totalInvestido = somar(ativas.filter((s) => s.tipo === 'investimento').map((s) => s.saldo_atual))

  function podeMexer(c: Conta) {
    return c.visibilidade === 'compartilhada' ? ehAdmin : c.proprietario_id === user?.id && podeEscrever
  }

  return (
    <div>
      <PageHeader title="Contas">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" checked={arquivadas} onChange={(e) => setArquivadas(e.target.checked)} className="h-4 w-4" /> Arquivadas
        </label>
        {podeEscrever && <Button onClick={() => setEdit({})}><Plus className="h-4 w-4" /> Nova conta</Button>}
      </PageHeader>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Saldo disponível</p>
          <p className="text-2xl font-semibold tabular-nums">{brl(totalDisponivel)}</p>
          <p className="text-xs text-muted-foreground">contas e benefícios, sem os investimentos</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Investimentos</p>
          <p className="text-2xl font-semibold tabular-nums">{brl(totalInvestido)}</p>
          <p className="text-xs text-muted-foreground">à parte: não entra no saldo disponível</p>
        </Card>
      </div>

      {contas.isLoading && <Skeleton className="h-24" />}
      {contas.error && <Erro>{msgErro(contas.error)}</Erro>}
      {!contas.isLoading && lista.length === 0 && <Vazio titulo="Nenhuma conta cadastrada">Crie a primeira conta para começar a lançar.</Vazio>}

      {([['Contas', lista.filter((c) => c.tipo !== 'investimento')], ['Investimentos', lista.filter((c) => c.tipo === 'investimento')]] as const).map(([titulo, itens]) => (
        (itens.length > 0 || titulo === 'Investimentos') && (
          <section key={titulo} className="mb-6" aria-label={titulo}>
            <h2 className="mb-2 text-sm font-medium text-muted-foreground">{titulo}</h2>
            {itens.length === 0 && <p className="text-sm text-muted-foreground">Cadastre uma conta do tipo <b>Investimento</b> para acompanhar o valor aplicado separado do saldo disponível. Para investir, faça uma transferência para ela.</p>}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {itens.map((c) => {
          const s = saldoPor.get(c.id)
          return (
            <Card key={c.id} className={c.arquivada ? 'min-w-0 overflow-hidden p-4 opacity-60' : 'min-w-0 overflow-hidden p-4'}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{c.nome}</p>
                  <p className="text-sm text-muted-foreground">{TIPOS_CONTA[c.tipo] ?? c.tipo}{c.instituicao ? ` · ${c.instituicao}` : ''}</p>
                </div>
                <Badge variant={c.visibilidade === 'privada' ? 'outline' : 'muted'}>{c.visibilidade === 'privada' ? 'Individual' : 'Compartilhada'}</Badge>
              </div>
              <p className={`mt-3 text-xl font-semibold tabular-nums ${(s?.saldo_atual ?? 0) < 0 ? 'text-destructive' : ''}`}>{brl(s?.saldo_atual ?? c.saldo_inicial)}</p>
              <p className="text-xs text-muted-foreground">A receber {brl(s?.a_receber)} · A pagar {brl(s?.a_pagar)}</p>
              {podeMexer(c) && (
                <div className="mt-3 flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setEdit(c)}><Pencil className="h-4 w-4" /> Editar</Button>
                  <Button size="sm" variant="ghost" onClick={() => arquivar.mutate(c)}>
                    {c.arquivada ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />} {c.arquivada ? 'Reativar' : 'Arquivar'}
                  </Button>
                  <Button size="sm" variant="ghost" className="text-destructive" aria-label={`Excluir ${c.nome}`}
                    onClick={() => { if (window.confirm(`Excluir a conta “${c.nome}”? Só é possível se não tiver lançamentos.`)) excluir.mutate(c.id) }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </Card>
          )
        })}
            </div>
          </section>
        )
      ))}
      <div className="mt-3"><Erro>{arquivar.error ? msgErro(arquivar.error) : excluir.error ? msgErro(excluir.error) : ''}</Erro></div>

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        {edit && <ContaForm inicial={edit} onClose={() => setEdit(null)} />}
      </Dialog>
    </div>
  )
}

function ContaForm({ inicial, onClose }: { inicial: Partial<Conta>; onClose: () => void }) {
  const { atual, ehAdmin } = useWallet()
  const { user } = useAuth()
  const qc = useQueryClient()
  const novo = !inicial.id
  const [f, setF] = useState({
    nome: inicial.nome ?? '',
    tipo: inicial.tipo ?? 'corrente',
    instituicao: inicial.instituicao ?? '',
    saldo: inicial.saldo_inicial != null ? fmtMoeda(Math.abs(inicial.saldo_inicial)) : '0,00',
    negativo: (inicial.saldo_inicial ?? 0) < 0,
    data: inicial.data_saldo_inicial ?? hoje(),
    visibilidade: inicial.visibilidade ?? (ehAdmin ? 'compartilhada' : 'privada'),
  })
  const [msg, setMsg] = useState('')
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }))

  const salvar = useMutation({
    mutationFn: async () => {
      const abs = parseBRL(f.saldo)
      const saldo = f.negativo && abs > 0 ? -abs : abs
      if (!f.nome.trim()) throw new Error('Informe o nome da conta.')
      if (Number.isNaN(saldo)) throw new Error('Saldo inicial inválido.')
      const base = { nome: f.nome.trim(), tipo: f.tipo, instituicao: f.instituicao.trim() || null, saldo_inicial: saldo, data_saldo_inicial: f.data }
      const q = novo
        ? supabase.from('contas').insert({ ...base, carteira_id: atual!.id, visibilidade: f.visibilidade, proprietario_id: f.visibilidade === 'privada' ? user!.id : null })
        : supabase.from('contas').update(base).eq('id', inicial.id!)
      const { error } = await q
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries(); onClose() },
    onError: (e) => setMsg(msgErro(e)),
  })

  return (
    <DialogContent title={novo ? 'Nova conta' : 'Editar conta'}>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); setMsg(''); salvar.mutate() }} className="flex flex-col gap-3">
        <Field label="Nome"><Input value={f.nome} onChange={(e) => set('nome', e.target.value)} required maxLength={80} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tipo">
            <Select value={f.tipo} onChange={(e) => set('tipo', e.target.value)}>
              {Object.entries(TIPOS_CONTA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Instituição"><Input value={f.instituicao} onChange={(e) => set('instituicao', e.target.value)} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Saldo inicial (R$)"><MoneyInput value={f.saldo} onChange={(v) => set('saldo', v)} /></Field>
          <Field label="Em"><Input type="date" value={f.data} onChange={(e) => set('data', e.target.value)} /></Field>
        </div>
        {novo && (
          <Field label="Quem vê esta conta">
            <Select value={f.visibilidade} onChange={(e) => set('visibilidade', e.target.value)}>
              {ehAdmin && <option value="compartilhada">Compartilhada (todos da carteira)</option>}
              <option value="privada">Individual (só você)</option>
            </Select>
          </Field>
        )}
        <label className="flex min-h-[2.75rem] items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={f.negativo} onChange={(e) => setF((p) => ({ ...p, negativo: e.target.checked }))} /> Saldo negativo (conta no vermelho)
        </label>
        <p className="text-xs text-muted-foreground">O saldo considera apenas lançamentos efetivados a partir da data do saldo inicial.</p>
        <Erro>{msg}</Erro>
        <Button disabled={salvar.isPending}>{salvar.isPending ? 'Salvando…' : 'Salvar'}</Button>
      </form>
    </DialogContent>
  )
}
