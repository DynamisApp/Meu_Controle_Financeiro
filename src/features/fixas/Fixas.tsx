import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, Pause, Pencil, Play, Plus, RefreshCw } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { useCategorias, useSaldos } from '@/lib/queries'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, Select } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Erro, PageHeader, Vazio } from '@/components/common'
import { brl, hoje, msgErro, somar } from '@/lib/utils'
import type { Recorrencia } from '@/lib/types'
import FixaForm from './FixaForm'

export default function Fixas() {
  const { atual, podeEscrever } = useWallet()
  const qc = useQueryClient()
  const [edit, setEdit] = useState<Partial<Recorrencia> | null>(null)
  const [importar, setImportar] = useState(false)
  const [info, setInfo] = useState('')
  const cats = useCategorias()
  const saldos = useSaldos()
  const id = atual!.id

  const lista = useQuery({
    queryKey: ['recorrencias', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('recorrencias').select('*').eq('carteira_id', id).order('ativa', { ascending: false }).order('descricao')
      if (error) throw error
      return (data ?? []) as Recorrencia[]
    },
  })
  const disponiveis = useQuery({
    queryKey: ['importar-disponivel', id],
    enabled: podeEscrever,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('importar_disponivel', { p_carteira: id })
      if (error) return 0
      return Number(data ?? 0)
    },
  })

  const gerar = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('gerar_recorrencias', { p_carteira: id, p_mes: hoje() })
      if (error) throw error
      return Number(data ?? 0)
    },
    onSuccess: (n) => { setInfo(n > 0 ? `${n} contas do mês foram criadas como pendentes.` : 'Todas as contas deste mês já estavam criadas.'); qc.invalidateQueries() },
  })
  const alternar = useMutation({
    mutationFn: async (r: Recorrencia) => { const { error } = await supabase.from('recorrencias').update({ ativa: !r.ativa }).eq('id', r.id); if (error) throw error },
    onSuccess: () => qc.invalidateQueries(),
  })

  const catPorId = new Map((cats.data ?? []).map((c) => [c.id, c.nome]))
  const contaPorId = new Map((saldos.data ?? []).map((c) => [c.conta_id, c.nome]))
  const itens = lista.data ?? []
  const ativas = itens.filter((r) => r.ativa)
  const totalMes = somar(ativas.filter((r) => r.tipo === 'despesa').map((r) => r.valor))
  const faltaParcelas = somar(ativas.filter((r) => r.parcelas_restantes != null).map((r) => r.valor * (r.parcelas_restantes ?? 0)))

  return (
    <div>
      <PageHeader title="Contas fixas e parcelas">
        {podeEscrever && (disponiveis.data ?? 0) > 0 && (
          <Button variant="outline" onClick={() => setImportar(true)}><Download className="h-4 w-4" /> Importar do rascunho ({disponiveis.data})</Button>
        )}
        {podeEscrever && <Button variant="outline" disabled={gerar.isPending} onClick={() => gerar.mutate()}><RefreshCw className="h-4 w-4" /> Gerar este mês</Button>}
        {podeEscrever && <Button onClick={() => setEdit({})}><Plus className="h-4 w-4" /> Nova</Button>}
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <Card><CardHeader><CardTitle>Despesas fixas por mês</CardTitle></CardHeader><CardContent><p className="text-xl font-semibold tabular-nums text-destructive">{brl(totalMes)}</p></CardContent></Card>
        <Card><CardHeader><CardTitle>Ainda falta em parcelas</CardTitle></CardHeader><CardContent><p className="text-xl font-semibold tabular-nums">{brl(faltaParcelas)}</p></CardContent></Card>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Todo mês, as contas ativas aparecem como <b>pendentes</b> em Lançamentos. Você só confirma o pagamento (e ajusta o valor, se mudou).
        Mudanças aqui valem a partir da próxima geração; para o mês atual, edite o lançamento.
      </p>
      {info && <p role="status" className="mb-3 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">{info}</p>}

      {lista.isLoading && <Skeleton className="h-24" />}
      {lista.error && <Erro>{msgErro(lista.error)}</Erro>}
      {!lista.isLoading && itens.length === 0 && <Vazio titulo="Nenhuma conta fixa cadastrada">Cadastre aluguel, assinaturas e parcelas para que apareçam todo mês.</Vazio>}

      <div className="grid gap-3 md:grid-cols-2">
        {itens.map((r) => (
          <Card key={r.id} className={r.ativa ? 'p-4' : 'p-4 opacity-60'}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{r.descricao}</p>
                <p className="text-sm text-muted-foreground">
                  {catPorId.get(r.categoria_id ?? '') ?? 'Sem categoria'} · {contaPorId.get(r.conta_id ?? '') ?? 'Conta'} · dia {r.dia_mes}
                </p>
              </div>
              <p className={`whitespace-nowrap font-semibold tabular-nums ${r.tipo === 'receita' ? 'text-success' : 'text-destructive'}`}>{brl(r.valor)}</p>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {r.parcelas_restantes != null && <Badge variant="outline">faltam {r.parcelas_restantes}</Badge>}
              {!r.ativa && <Badge>pausada</Badge>}
              {r.observacao && <span className="text-xs text-muted-foreground">{r.observacao}</span>}
            </div>
            {podeEscrever && (
              <div className="mt-3 flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => setEdit(r)}><Pencil className="h-4 w-4" /> Editar</Button>
                <Button size="sm" variant="ghost" onClick={() => alternar.mutate(r)}>
                  {r.ativa ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {r.ativa ? 'Pausar' : 'Reativar'}
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
      <div className="mt-3"><Erro>{gerar.error ? msgErro(gerar.error) : alternar.error ? msgErro(alternar.error) : ''}</Erro></div>

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>{edit && <FixaForm inicial={edit} onClose={() => setEdit(null)} />}</Dialog>
      <Dialog open={importar} onOpenChange={setImportar}>{importar && <ImportarForm onClose={(msg) => { setImportar(false); if (msg) setInfo(msg) }} />}</Dialog>
    </div>
  )
}

function ImportarForm({ onClose }: { onClose: (msg?: string) => void }) {
  const { atual } = useWallet()
  const qc = useQueryClient()
  const saldos = useSaldos()
  const contas = (saldos.data ?? []).filter((c) => !c.arquivada)
  const [conta, setConta] = useState('')
  const [msg, setMsg] = useState('')

  const importar = useMutation({
    mutationFn: async () => {
      if (!conta) throw new Error('Escolha a conta de onde saem os pagamentos.')
      const { data, error } = await supabase.rpc('importar_contas_fixas', { p_carteira: atual!.id, p_conta: conta })
      if (error) throw error
      const g = await supabase.rpc('gerar_recorrencias', { p_carteira: atual!.id, p_mes: hoje() })
      return { n: Number(data ?? 0), g: Number(g.data ?? 0) }
    },
    onSuccess: ({ n, g }) => { qc.invalidateQueries(); onClose(`${n} contas fixas importadas; ${g} lançamentos pendentes criados neste mês.`) },
    onError: (e) => setMsg(msgErro(e)),
  })

  return (
    <DialogContent title="Importar contas fixas do rascunho" description="Traz as contas do controle anterior. Você confirma ou ajusta depois.">
      <div className="flex flex-col gap-3">
        <Field label="Conta de onde saem os pagamentos">
          <Select value={conta} onChange={(e) => setConta(e.target.value)}>
            <option value="">Escolha…</option>
            {contas.map((c) => <option key={c.conta_id} value={c.conta_id}>{c.nome}</option>)}
          </Select>
        </Field>
        {contas.length === 0 && <p className="text-sm text-muted-foreground">Cadastre uma conta antes, na aba Contas.</p>}
        <p className="text-xs text-muted-foreground">Dia de vencimento em branco vira dia 10. Itens que já existem pelo nome não são duplicados.</p>
        <Erro>{msg}</Erro>
        <Button disabled={importar.isPending || !conta} onClick={() => { setMsg(''); importar.mutate() }}>{importar.isPending ? 'Importando…' : 'Importar'}</Button>
      </div>
    </DialogContent>
  )
}
