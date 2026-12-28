import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { Button } from '@/components/ui/button'
import { DialogContent } from '@/components/ui/dialog'
import { Field, Input, Select } from '@/components/ui/input'
import { Erro } from '@/components/common'
import { cn, msgErro, parseBRL } from '@/lib/utils'
import type { DividaView } from '@/lib/types'

export default function DividaForm({ inicial, onClose }: { inicial: Partial<DividaView>; onClose: () => void }) {
  const { atual } = useWallet()
  const qc = useQueryClient()
  const novo = !inicial.id
  const [f, setF] = useState({
    tipo: (inicial.tipo ?? 'a_pagar') as 'a_pagar' | 'a_receber',
    credor: inicial.credor ?? '',
    descricao: inicial.descricao ?? '',
    valor: inicial.valor_original != null ? String(inicial.valor_original).replace('.', ',') : '',
    acordado: inicial.valor_acordado != null ? String(inicial.valor_acordado).replace('.', ',') : '',
    negativada: inicial.negativada ?? false,
    origem: inicial.data_origem ?? '',
    prazo: inicial.prazo_oferta ?? '',
    prioridade: inicial.prioridade != null ? String(inicial.prioridade) : '',
    status: inicial.status ?? 'ativa',
    observacao: inicial.observacao ?? '',
  })
  const [msg, setMsg] = useState('')
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }))

  const salvar = useMutation({
    mutationFn: async () => {
      const valor = parseBRL(f.valor)
      const acordado = f.acordado.trim() === '' ? null : parseBRL(f.acordado)
      const prio = f.prioridade === '' ? null : Number(f.prioridade)
      if (!f.credor.trim()) throw new Error('Informe o credor (ou quem deve).')
      if (!(valor > 0)) throw new Error('Informe o valor original maior que zero.')
      if (acordado != null && !(acordado > 0)) throw new Error('Valor acordado inválido.')
      if (prio != null && !(Number.isInteger(prio) && prio >= 1 && prio <= 99)) throw new Error('Prioridade deve ficar entre 1 e 99.')
      const corpo = {
        credor: f.credor.trim(), descricao: f.descricao.trim() || null, valor_original: valor, valor_acordado: acordado,
        negativada: f.tipo === 'a_pagar' ? f.negativada : false, data_origem: f.origem || null, prazo_oferta: f.prazo || null,
        prioridade: prio, status: f.status, observacao: f.observacao.trim() || null,
      }
      const q = novo
        ? supabase.from('dividas').insert({ ...corpo, carteira_id: atual!.id, tipo: f.tipo })
        : supabase.from('dividas').update(corpo).eq('id', inicial.id!)
      const { error } = await q
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries(); onClose() },
    onError: (e) => setMsg(msgErro(e)),
  })
  const excluir = useMutation({
    mutationFn: async () => { const { error } = await supabase.from('dividas').delete().eq('id', inicial.id!); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries(); onClose() },
    onError: (e) => setMsg(msgErro(e)),
  })

  return (
    <DialogContent title={novo ? 'Nova dívida' : 'Editar dívida'}>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); setMsg(''); salvar.mutate() }} className="flex flex-col gap-3">
        {novo && (
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo">
            {([['a_pagar', 'A pagar'], ['a_receber', 'A receber']] as const).map(([v, r]) => (
              <button type="button" key={v} role="radio" aria-checked={f.tipo === v} onClick={() => set('tipo', v)}
                className={cn('h-11 rounded-md border text-sm font-medium', f.tipo === v && 'border-foreground bg-secondary')}>{r}</button>
            ))}
          </div>
        )}
        <Field label={f.tipo === 'a_pagar' ? 'Credor' : 'Quem deve'}><Input value={f.credor} onChange={(e) => set('credor', e.target.value)} maxLength={120} required /></Field>
        <Field label="Descrição (opcional)"><Input value={f.descricao} onChange={(e) => set('descricao', e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Valor original (R$)"><Input inputMode="decimal" value={f.valor} onChange={(e) => set('valor', e.target.value)} required /></Field>
          <Field label="Valor acordado (R$)"><Input inputMode="decimal" value={f.acordado} onChange={(e) => set('acordado', e.target.value)} placeholder="se houver acordo" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Vencimento original"><Input type="date" value={f.origem} onChange={(e) => set('origem', e.target.value)} /></Field>
          <Field label="Oferta vale até"><Input type="date" value={f.prazo} onChange={(e) => set('prazo', e.target.value)} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prioridade (1 = primeiro)"><Input inputMode="numeric" value={f.prioridade} onChange={(e) => set('prioridade', e.target.value)} /></Field>
          {!novo && (
            <Field label="Situação">
              <Select value={f.status} onChange={(e) => set('status', e.target.value as 'ativa' | 'negociada' | 'cancelada')}>
                <option value="ativa">Ativa</option><option value="negociada">Acordo fechado</option><option value="cancelada">Cancelada</option>
              </Select>
            </Field>
          )}
        </div>
        {f.tipo === 'a_pagar' && (
          <label className="flex min-h-[2.75rem] items-center gap-3 text-sm">
            <input type="checkbox" className="h-5 w-5" checked={f.negativada} onChange={(e) => set('negativada', e.target.checked)} /> Está negativada (SPC/Serasa)
          </label>
        )}
        <Field label="Observação (opcional)"><Input value={f.observacao} onChange={(e) => set('observacao', e.target.value)} /></Field>
        <Erro>{msg}</Erro>
        <div className="flex gap-2">
          <Button className="flex-1" disabled={salvar.isPending}>{salvar.isPending ? 'Salvando…' : 'Salvar'}</Button>
          {!novo && (
            <Button type="button" variant="outline" size="icon" aria-label="Excluir dívida" className="text-destructive"
              onClick={() => { if (window.confirm('Excluir esta dívida? Os pagamentos já lançados continuam no histórico.')) excluir.mutate() }}>
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </form>
    </DialogContent>
  )
}
