import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, HandCoins, Pencil, Plus, Tag } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { useDividas, useOfertas } from '@/lib/queries'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Erro, PageHeader, Vazio } from '@/components/common'
import { brl, cn, fmtData, msgErro, somar } from '@/lib/utils'
import type { DividaView, Oferta } from '@/lib/types'
import DividaForm from './DividaForm'
import OfertasDialog from './OfertasDialog'
import PagamentoDialog from './PagamentoDialog'

type Aba = 'pagar' | 'receber' | 'quitadas'
const ABAS: { v: Aba; r: string }[] = [{ v: 'pagar', r: 'A pagar' }, { v: 'receber', r: 'A receber' }, { v: 'quitadas', r: 'Quitadas' }]

export default function Dividas() {
  const { atual, podeEscrever } = useWallet()
  const qc = useQueryClient()
  const dividas = useDividas()
  const ofertas = useOfertas()
  const [aba, setAba] = useState<Aba>('pagar')
  const [edit, setEdit] = useState<Partial<DividaView> | null>(null)
  const [ofertasDe, setOfertasDe] = useState<DividaView | null>(null)
  const [pagar, setPagar] = useState<DividaView | null>(null)
  const [msg, setMsg] = useState('')

  const disponivel = useQuery({
    queryKey: ['importar-dividas', atual?.id],
    enabled: podeEscrever && !!atual,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('importar_dividas_disponivel', { p_carteira: atual!.id })
      return error ? false : Boolean(data)
    },
  })
  const importar = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('importar_dividas_iniciais', { p_carteira: atual!.id })
      if (error) throw error
      return Number(data ?? 0)
    },
    onSuccess: (n) => { setMsg(`${n} itens importados. Confira os valores e os prazos das ofertas.`); qc.invalidateQueries() },
  })

  const todas = dividas.data ?? []
  const ofertasPor = useMemo(() => {
    const m = new Map<string, Oferta[]>()
    for (const o of ofertas.data ?? []) m.set(o.divida_id, [...(m.get(o.divida_id) ?? []), o])
    return m
  }, [ofertas.data])

  const abertas = todas.filter((d) => d.status !== 'cancelada' && d.restante > 0.004)
  const aPagar = abertas.filter((d) => d.tipo === 'a_pagar')
  const aReceber = abertas.filter((d) => d.tipo === 'a_receber')
  const quitadas = todas.filter((d) => d.restante <= 0.004 && d.status !== 'cancelada')
  const lista = aba === 'pagar' ? aPagar : aba === 'receber' ? aReceber : quitadas

  const totalPagar = somar(aPagar.map((d) => d.restante))
  const negativadas = aPagar.filter((d) => d.negativada)
  const economiaPossivel = somar(
    aPagar.filter((d) => d.status !== 'negociada').map((d) => {
      const vista = (ofertasPor.get(d.id) ?? []).find((o) => o.parcelas === 1)
      return vista ? Math.max(d.valor_devido - d.pago - Number(vista.valor_parcela), 0) : 0
    })
  )

  return (
    <div>
      <PageHeader title="Dívidas e valores a receber">
        {podeEscrever && disponivel.data && (
          <Button variant="outline" disabled={importar.isPending} onClick={() => importar.mutate()}>
            <Download className="h-4 w-4" /> {importar.isPending ? 'Importando…' : 'Importar do rascunho'}
          </Button>
        )}
        {podeEscrever && <Button onClick={() => setEdit({ tipo: aba === 'receber' ? 'a_receber' : 'a_pagar' })}><Plus className="h-4 w-4" /> Nova</Button>}
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card><CardHeader><CardTitle>Total a pagar</CardTitle></CardHeader><CardContent><p className="text-xl font-semibold tabular-nums text-destructive">{brl(totalPagar)}</p><p className="text-xs text-muted-foreground">{aPagar.length} dívidas abertas</p></CardContent></Card>
        <Card><CardHeader><CardTitle>Negativadas</CardTitle></CardHeader><CardContent><p className="text-xl font-semibold tabular-nums text-destructive">{brl(somar(negativadas.map((d) => d.restante)))}</p><p className="text-xs text-muted-foreground">{negativadas.length} no SPC/Serasa</p></CardContent></Card>
        <Card><CardHeader><CardTitle>Economia pagando à vista</CardTitle></CardHeader><CardContent><p className="text-xl font-semibold tabular-nums text-success">{brl(economiaPossivel)}</p><p className="text-xs text-muted-foreground">nas ofertas cadastradas</p></CardContent></Card>
        <Card><CardHeader><CardTitle>A receber</CardTitle></CardHeader><CardContent><p className="text-xl font-semibold tabular-nums">{brl(somar(aReceber.map((d) => d.restante)))}</p><p className="text-xs text-muted-foreground">fora do orçamento até entrar</p></CardContent></Card>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-2" role="tablist" aria-label="Situação">
        {ABAS.map((a) => (
          <button key={a.v} role="tab" aria-selected={aba === a.v} onClick={() => setAba(a.v)}
            className={cn('h-11 rounded-md border text-sm font-medium hover:bg-secondary', aba === a.v && 'border-foreground bg-secondary')}>{a.r}</button>
        ))}
      </div>

      {msg && <p role="status" className="mb-3 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">{msg}</p>}
      {dividas.isLoading && <Skeleton className="h-28" />}
      {dividas.error && <Erro>{msgErro(dividas.error)}</Erro>}
      {!dividas.isLoading && lista.length === 0 && (
        <Vazio titulo={aba === 'quitadas' ? 'Nenhuma dívida quitada ainda' : 'Nada por aqui'}>
          {aba !== 'quitadas' && podeEscrever ? 'Use “Nova” para cadastrar.' : ''}
        </Vazio>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {lista.map((d) => {
          const of = ofertasPor.get(d.id) ?? []
          const vista = of.find((o) => o.parcelas === 1)
          const pct = d.valor_devido > 0 ? Math.min(100, (d.pago / d.valor_devido) * 100) : 0
          const entrada = d.tipo === 'a_receber'
          return (
            <Card key={d.id} className="min-w-0 overflow-hidden p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-medium">{d.credor}</p>
                  {d.descricao && <p className="break-words text-sm text-muted-foreground">{d.descricao}</p>}
                </div>
                <div className="shrink-0 text-right">
                  <p className={cn('text-lg font-semibold tabular-nums', entrada ? '' : 'text-destructive')}>{brl(d.restante)}</p>
                  <p className="text-xs text-muted-foreground">de {brl(d.valor_devido)}</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {d.prioridade != null && <Badge variant="outline">prioridade {d.prioridade}</Badge>}
                {d.negativada && <Badge variant="danger">negativada</Badge>}
                {d.status === 'negociada' && <Badge variant="success">acordo fechado</Badge>}
                {d.prazo_oferta && <Badge variant="danger">oferta até {fmtData(d.prazo_oferta)}</Badge>}
                {d.data_origem && <span className="text-xs text-muted-foreground">desde {fmtData(d.data_origem)}</span>}
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={`${d.credor}: ${Math.round(pct)}% ${entrada ? 'recebido' : 'pago'}`}>
                <div className="h-full bg-success" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{entrada ? 'Recebido' : 'Pago'} {brl(d.pago)}</p>
              {vista && d.status !== 'negociada' && (
                <p className="mt-2 rounded-md bg-success/10 px-3 py-2 text-sm text-success">
                  À vista {brl(vista.valor_parcela)} · economiza {brl(Math.max(d.valor_devido - d.pago - Number(vista.valor_parcela), 0))}
                </p>
              )}
              {d.observacao && <p className="mt-2 break-words text-xs italic text-muted-foreground">{d.observacao}</p>}
              <div className="mt-3 flex flex-wrap gap-1">
                {podeEscrever && d.restante > 0.004 && (
                  <Button size="sm" variant="outline" onClick={() => setPagar(d)}><HandCoins className="h-4 w-4" /> {entrada ? 'Receber' : 'Pagar'}</Button>
                )}
                {!entrada && (of.length > 0 || podeEscrever) && (
                  <Button size="sm" variant="ghost" onClick={() => setOfertasDe(d)}><Tag className="h-4 w-4" /> Ofertas{of.length ? ` (${of.length})` : ''}</Button>
                )}
                {podeEscrever && <Button size="sm" variant="ghost" onClick={() => setEdit(d)}><Pencil className="h-4 w-4" /> Editar</Button>}
              </div>
            </Card>
          )
        })}
      </div>
      <div className="mt-3"><Erro>{importar.error ? msgErro(importar.error) : ''}</Erro></div>

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>{edit && <DividaForm inicial={edit} onClose={() => setEdit(null)} />}</Dialog>
      <Dialog open={!!ofertasDe} onOpenChange={(o) => !o && setOfertasDe(null)}>
        {ofertasDe && <OfertasDialog divida={ofertasDe} ofertas={ofertasPor.get(ofertasDe.id) ?? []} onClose={() => setOfertasDe(null)} />}
      </Dialog>
      <Dialog open={!!pagar} onOpenChange={(o) => !o && setPagar(null)}>{pagar && <PagamentoDialog divida={pagar} onClose={() => setPagar(null)} />}</Dialog>
    </div>
  )
}
