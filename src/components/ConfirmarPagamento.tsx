import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { DialogContent } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/input'
import { Erro } from '@/components/common'
import { brl, fmtData, hoje, msgErro, parseBRL } from '@/lib/utils'
import type { Transacao } from '@/lib/types'

/** Confirmação rápida de uma conta pendente: ajusta o valor real e a data e efetiva. */
export default function ConfirmarPagamento({ t, onClose }: { t: Transacao; onClose: () => void }) {
  const qc = useQueryClient()
  const entrada = t.tipo === 'receita'
  const [valor, setValor] = useState(String(t.valor).replace('.', ','))
  const [data, setData] = useState(hoje())
  const [msg, setMsg] = useState('')

  const confirmar = useMutation({
    mutationFn: async () => {
      const v = parseBRL(valor)
      if (!(v > 0)) throw new Error('Informe um valor maior que zero.')
      const { error } = await supabase.from('transacoes').update({ valor: v, status: 'efetivada', data_efetivacao: data }).eq('id', t.id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries(); onClose() },
    onError: (e) => setMsg(msgErro(e)),
  })

  return (
    <DialogContent title={entrada ? 'Confirmar recebimento' : 'Confirmar pagamento'} description={`${t.descricao} · vence em ${fmtData(t.data)} · previsto ${brl(t.valor)}`}>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); setMsg(''); confirmar.mutate() }} className="flex flex-col gap-3">
        <Field label="Valor real (R$)"><Input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} autoFocus /></Field>
        <Field label={entrada ? 'Data do recebimento' : 'Data do pagamento'}><Input type="date" value={data} onChange={(e) => setData(e.target.value)} /></Field>
        <Erro>{msg}</Erro>
        <Button variant="success" disabled={confirmar.isPending}>{confirmar.isPending ? 'Confirmando…' : entrada ? 'Confirmar recebimento' : 'Confirmar pagamento'}</Button>
      </form>
    </DialogContent>
  )
}
