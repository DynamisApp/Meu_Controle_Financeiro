import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pause, Pencil, Play, Plus, RefreshCw } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { useCategorias, useSaldos } from '@/lib/queries'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Erro, MonthNav, PageHeader, Vazio } from '@/components/common'
import { brl, hoje, mesDe, msgErro, rotuloMes, somar } from '@/lib/utils'
import type { Recorrencia } from '@/lib/types'
import FixaForm from './FixaForm'

export default function Fixas() {
  const { atual, podeEscrever } = useWallet()
  const qc = useQueryClient()
  const [edit, setEdit] = useState<Partial<Recorrencia> | null>(null)
  const [mesGerar, setMesGerar] = useState(mesDe(hoje()))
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
  const gerar = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('gerar_recorrencias', { p_carteira: id, p_mes: mesGerar })
      if (error) throw error
      return Number(data ?? 0)
    },
    onSuccess: (n) => { setInfo(n > 0 ? `${n} contas de ${rotuloMes(mesGerar)} foram criadas como pendentes.` : `Todas as contas de ${rotuloMes(mesGerar)} já estavam criadas.`); qc.invalidateQueries() },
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
      {podeEscrever && (
        <Card className="mb-4 p-4">
          <p className="mb-3 text-sm font-medium">Gerar as contas de um mês</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <MonthNav mes={mesGerar} onChange={setMesGerar} />
            <Button variant="outline" disabled={gerar.isPending} onClick={() => { setInfo(''); gerar.mutate() }}>
              <RefreshCw className="h-4 w-4" /> Gerar {rotuloMes(mesGerar, true)}
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Vale até 12 meses à frente. Parcelas só entram nos meses em que ainda faltam. Se o mês já foi gerado, nada é duplicado.</p>
        </Card>
      )}
      {info && <p role="status" className="mb-3 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">{info}</p>}

      {lista.isLoading && <Skeleton className="h-24" />}
      {lista.error && <Erro>{msgErro(lista.error)}</Erro>}
      {!lista.isLoading && itens.length === 0 && <Vazio titulo="Nenhuma conta fixa cadastrada">Cadastre aluguel, assinaturas e parcelas para que apareçam todo mês.</Vazio>}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {itens.map((r) => (
          <Card key={r.id} className={r.ativa ? 'min-w-0 overflow-hidden p-4' : 'min-w-0 overflow-hidden p-4 opacity-60'}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words font-medium">{r.descricao}</p>
                <p className="text-sm text-muted-foreground">
                  {catPorId.get(r.categoria_id ?? '') ?? 'Sem categoria'} · {contaPorId.get(r.conta_id ?? '') ?? 'Conta'} · dia {r.dia_mes}
                </p>
              </div>
              <p className={`whitespace-nowrap font-semibold tabular-nums ${r.tipo === 'receita' ? 'text-success' : 'text-destructive'}`}>{brl(r.valor)}</p>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {r.parcelas_restantes != null && <Badge variant="outline">faltam {r.parcelas_restantes}</Badge>}
              {!r.ativa && <Badge>pausada</Badge>}
              {r.observacao && <span className="break-words text-xs text-muted-foreground">{r.observacao}</span>}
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
    </div>
  )
}
