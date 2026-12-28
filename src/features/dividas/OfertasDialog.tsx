import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { useSaldos } from '@/lib/queries'
import { analisarOfertas } from '@/lib/finance'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DialogContent } from '@/components/ui/dialog'
import { Field, Input, Select } from '@/components/ui/input'
import { Erro } from '@/components/common'
import { brl, hoje, msgErro, parseBRL } from '@/lib/utils'
import type { DividaView, Oferta } from '@/lib/types'

const pct = (n: number) => `${(n * 100).toFixed(1).replace('.', ',')}%`

export default function OfertasDialog({ divida, ofertas, onClose }: { divida: DividaView; ofertas: Oferta[]; onClose: () => void }) {
  const { atual, podeEscrever } = useWallet()
  const qc = useQueryClient()
  const saldos = useSaldos()
  const contas = (saldos.data ?? []).filter((c) => !c.arquivada)
  const linhas = analisarOfertas(divida.valor_original, ofertas)
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const [conta, setConta] = useState('')
  const [primeira, setPrimeira] = useState(hoje())
  const [np, setNp] = useState('')
  const [vp, setVp] = useState('')
  const [msg, setMsg] = useState('')

  const aceitar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('aceitar_oferta', { p_oferta: id, p_conta: conta || null, p_data_inicial: conta ? primeira : null })
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries(); onClose() },
    onError: (e) => setMsg(msgErro(e)),
  })
  const adicionar = useMutation({
    mutationFn: async () => {
      const n = Number(np)
      const v = parseBRL(vp)
      if (!(Number.isInteger(n) && n >= 1 && n <= 120)) throw new Error('Informe o número de parcelas (1 = à vista).')
      if (!(v > 0)) throw new Error('Informe o valor da parcela.')
      const { error } = await supabase.from('dividas_ofertas').insert({ carteira_id: atual!.id, divida_id: divida.id, parcelas: n, valor_parcela: v })
      if (error) throw error
    },
    onSuccess: () => { setNp(''); setVp(''); qc.invalidateQueries() },
    onError: (e) => setMsg(msgErro(e)),
  })
  const remover = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('dividas_ofertas').delete().eq('id', id); if (error) throw error },
    onSuccess: () => qc.invalidateQueries(),
    onError: (e) => setMsg(msgErro(e)),
  })

  return (
    <DialogContent className="sm:max-w-2xl" title={`Ofertas: ${divida.credor}`} description={`Valor original ${brl(divida.valor_original)}${divida.prazo_oferta ? ' · confirme o prazo no aplicativo do credor' : ''}`}>
      <div className="flex flex-col gap-4">
        {linhas.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma oferta cadastrada. Adicione abaixo as opções que o credor mostrou.</p>}
        {linhas.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr><th className="py-2">Plano</th><th>Total</th><th>Desconto</th><th>Economia</th><th title="Quanto custa, por mês, parcelar em vez de pagar à vista">Custo de parcelar</th><th /></tr>
              </thead>
              <tbody>
                {linhas.map((l) => (
                  <tr key={l.id} className="border-t align-top">
                    <td className="py-2 font-medium">{l.parcelas === 1 ? 'À vista' : `${l.parcelas}x de ${brl(l.valorParcela)}`}{l.menorTotal && <Badge variant="success" className="ml-2">menor total</Badge>}</td>
                    <td className="tabular-nums">{brl(l.total)}</td>
                    <td className="tabular-nums">{pct(l.desconto)}</td>
                    <td className="tabular-nums text-success">{brl(l.economia)}</td>
                    <td className="text-xs">{l.taxaMensal == null ? '—' : <>{pct(l.taxaMensal)} ao mês<br /><span className="text-muted-foreground">+{brl(l.extraVsAVista)} que à vista</span></>}</td>
                    <td className="whitespace-nowrap text-right">
                      {podeEscrever && (
                        <>
                          <Button size="sm" variant="outline" onClick={() => setEscolhida(escolhida === l.id ? null : l.id)}>Aceitar</Button>
                          <Button size="icon" variant="ghost" aria-label="Remover oferta" onClick={() => remover.mutate(l.id)}><Trash2 className="h-4 w-4" /></Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {escolhida && (
          <div className="rounded-md border bg-secondary p-3">
            <p className="mb-2 text-sm font-medium">Aceitar esta oferta</p>
            <p className="mb-3 text-xs text-muted-foreground">Fixa o valor acordado. Se escolher uma conta, as parcelas são criadas como pendentes (para você confirmar no dia). Pagar no aplicativo do credor continua sendo com você.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Conta (opcional)">
                <Select value={conta} onChange={(e) => setConta(e.target.value)}>
                  <option value="">Só fixar o valor</option>
                  {contas.map((c) => <option key={c.conta_id} value={c.conta_id}>{c.nome}</option>)}
                </Select>
              </Field>
              <Field label="Data da 1ª parcela"><Input type="date" value={primeira} onChange={(e) => setPrimeira(e.target.value)} disabled={!conta} /></Field>
            </div>
            <Button className="mt-3 w-full" disabled={aceitar.isPending} onClick={() => { setMsg(''); aceitar.mutate(escolhida) }}>{aceitar.isPending ? 'Salvando…' : 'Confirmar acordo'}</Button>
          </div>
        )}

        {podeEscrever && (
          <div className="rounded-md border p-3">
            <p className="mb-2 text-sm font-medium">Adicionar oferta</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Parcelas (1 = à vista)"><Input inputMode="numeric" value={np} onChange={(e) => setNp(e.target.value)} /></Field>
              <Field label="Valor da parcela (R$)"><Input inputMode="decimal" value={vp} onChange={(e) => setVp(e.target.value)} /></Field>
            </div>
            <Button className="mt-3" variant="outline" disabled={adicionar.isPending} onClick={() => { setMsg(''); adicionar.mutate() }}>Adicionar</Button>
          </div>
        )}
        <Erro>{msg}</Erro>
      </div>
    </DialogContent>
  )
}
