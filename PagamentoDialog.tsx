import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useSaldos } from '@/lib/queries'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, Input, Select } from '@/components/ui/input'
import { Erro } from '@/components/common'
import ConfirmarPagamento from '@/components/ConfirmarPagamento'
import { brl, fmtData, hoje, msgErro, parseBRL } from '@/lib/utils'
import type { DividaView, Transacao } from '@/lib/types'

export default function PagamentoDialog({ divida, onClose }: { divida: DividaView; onClose: () => void }) {
  const qc = useQueryClient()
  const saldos = useSaldos()
  const entrada = divida.tipo === 'a_receber'
  const contas = (saldos.data ?? []).filter((c) => !c.arquivada)
  const [conta, setConta] = useState('')
  const [valor, setValor] = useState(String(divida.restante).replace('.', ','))
  const [data, setData] = useState(hoje())
  const [msg, setMsg] = useState('')
  const [confirmar, setConfirmar] = useState<Transacao | null>(null)

  const pendentes = useQuery({
    queryKey: ['pendentes-divida', divida.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('transacoes').select('*').eq('divida_id', divida.id).eq('status', 'pendente').order('data')
      if (error) throw error
      return (data ?? []) as Transacao[]
    },
  })

  const registrar = useMutation({
    mutationFn: async () => {
      const v = parseBRL(valor)
      if (!conta) throw new Error('Escolha a conta.')
      if (!(v > 0)) throw new Error('Informe um valor maior que zero.')
      const { error } = await supabase.rpc('registrar_pagamento_divida', { p_divida: divida.id, p_conta: conta, p_valor: v, p_data: data })
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries(); onClose() },
    onError: (e) => setMsg(msgErro(e)),
  })

  const lista = pendentes.data ?? []
  return (
    <>
      <DialogContent title={entrada ? `Receber de ${divida.credor}` : `Pagar ${divida.credor}`} description={`Saldo em aberto: ${brl(divida.restante)}`}>
        <div className="flex flex-col gap-3">
          {lista.length > 0 && (
            <div className="rounded-md border bg-secondary p-3">
              <p className="mb-2 text-sm font-medium">Parcelas já programadas</p>
              <p className="mb-2 text-xs text-muted-foreground">Confirme a parcela em vez de lançar um pagamento novo, para não contar duas vezes.</p>
              <ul className="flex flex-col gap-2">
                {lista.slice(0, 4).map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                    <span>{fmtData(t.data)}{t.parcela_total ? ` · ${t.parcela_num}/${t.parcela_total}` : ''} · {brl(t.valor)}</span>
                    <Button size="sm" variant="success" onClick={() => setConfirmar(t)}>{entrada ? 'Confirmar recebimento' : 'Confirmar pagamento'}</Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-sm font-medium">{lista.length > 0 ? 'Ou registrar um pagamento avulso' : 'Registrar'}</p>
          <Field label="Conta">
            <Select value={conta} onChange={(e) => setConta(e.target.value)}>
              <option value="">Escolha…</option>
              {contas.map((c) => <option key={c.conta_id} value={c.conta_id}>{c.nome}</option>)}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Valor (R$)"><Input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} /></Field>
            <Field label="Data"><Input type="date" value={data} onChange={(e) => setData(e.target.value)} /></Field>
          </div>
          <Erro>{msg}</Erro>
          <Button disabled={registrar.isPending} onClick={() => { setMsg(''); registrar.mutate() }}>{registrar.isPending ? 'Registrando…' : entrada ? 'Registrar recebimento' : 'Registrar pagamento'}</Button>
        </div>
      </DialogContent>
      <Dialog open={!!confirmar} onOpenChange={(o) => { if (!o) { setConfirmar(null); onClose() } }}>
        {confirmar && <ConfirmarPagamento t={confirmar} onClose={() => { setConfirmar(null); onClose() }} />}
      </Dialog>
    </>
  )
}
