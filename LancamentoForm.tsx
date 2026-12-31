import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { useCategorias, useDividas, useSaldos } from '@/lib/queries'
import { Button } from '@/components/ui/button'
import { DialogContent } from '@/components/ui/dialog'
import { Field, Input, Select } from '@/components/ui/input'
import { Erro } from '@/components/common'
import { brl, cn, hoje, msgErro, parseBRL } from '@/lib/utils'
import type { Transacao, TipoTransacao } from '@/lib/types'

type TipoForm = 'despesa' | 'receita' | 'transferencia'
const ROTULOS: Record<TipoForm, string> = { despesa: 'Despesa', receita: 'Receita', transferencia: 'Transferência' }

export default function LancamentoForm({ inicial, onClose }: { inicial: Partial<Transacao>; onClose: () => void }) {
  const { atual } = useWallet()
  const qc = useQueryClient()
  const cats = useCategorias()
  const saldos = useSaldos()
  const dividas = useDividas()
  const novo = !inicial.id
  const bloqueado = inicial.tipo === 'pagamento_fatura' || !!inicial.cartao_id

  const [f, setF] = useState({
    tipo: ((inicial.tipo as TipoTransacao | undefined) === 'receita' || inicial.tipo === 'transferencia' ? inicial.tipo : 'despesa') as TipoForm,
    descricao: inicial.descricao ?? '',
    valor: inicial.valor != null ? String(inicial.valor).replace('.', ',') : '',
    data: inicial.data ?? hoje(),
    categoria_id: inicial.categoria_id ?? '',
    conta_id: inicial.conta_id ?? '',
    conta_destino_id: inicial.conta_destino_id ?? '',
    efetivada: inicial.status === 'efetivada' || inicial.tipo === 'transferencia',
    data_efetivacao: inicial.data_efetivacao ?? hoje(),
    observacao: inicial.observacao ?? '',
    divida_id: inicial.divida_id ?? '',
  })
  const [msg, setMsg] = useState('')
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }))

  const contas = (saldos.data ?? []).filter((c) => !c.arquivada || c.conta_id === inicial.conta_id)
  const dividasOpcoes = (dividas.data ?? []).filter((d) =>
    d.id === inicial.divida_id || (d.tipo === (f.tipo === 'receita' ? 'a_receber' : 'a_pagar') && d.status !== 'cancelada' && d.restante > 0.004))
  const categorias = (cats.data ?? []).filter((c) => c.tipo === (f.tipo === 'receita' ? 'receita' : 'despesa') && !c.arquivada)

  const salvar = useMutation({
    mutationFn: async () => {
      const valor = parseBRL(f.valor)
      if (!f.descricao.trim()) throw new Error('Informe a descrição.')
      if (!(valor > 0)) throw new Error('Informe um valor maior que zero.')
      if (!f.conta_id) throw new Error('Escolha a conta.')
      if (f.tipo === 'transferencia' && !f.conta_destino_id) throw new Error('Escolha a conta de destino.')
      if (f.tipo === 'transferencia' && f.conta_destino_id === f.conta_id) throw new Error('Origem e destino devem ser diferentes.')
      if (f.tipo !== 'transferencia' && !f.categoria_id) throw new Error('Escolha a categoria.')
      const efet = f.tipo === 'transferencia' ? true : f.efetivada
      const dataEfet = f.tipo === 'transferencia' ? f.data : f.data_efetivacao
      const corpo = {
        descricao: f.descricao.trim(), valor, data: f.data,
        categoria_id: f.tipo === 'transferencia' ? null : f.categoria_id,
        conta_id: f.conta_id,
        conta_destino_id: f.tipo === 'transferencia' ? f.conta_destino_id : null,
        status: efet ? 'efetivada' : 'pendente',
        data_efetivacao: efet ? dataEfet : null,
        observacao: f.observacao.trim() || null,
        divida_id: f.tipo === 'transferencia' ? null : f.divida_id || null,
      }
      const q = novo
        ? supabase.from('transacoes').insert({ ...corpo, carteira_id: atual!.id, tipo: f.tipo })
        : supabase.from('transacoes').update(corpo).eq('id', inicial.id!)
      const { error } = await q
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries(); onClose() },
    onError: (e) => setMsg(msgErro(e)),
  })

  const excluir = useMutation({
    mutationFn: async () => { const { error } = await supabase.from('transacoes').delete().eq('id', inicial.id!); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries(); onClose() },
    onError: (e) => setMsg(msgErro(e)),
  })

  return (
    <DialogContent title={novo ? 'Novo lançamento' : 'Editar lançamento'}>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); setMsg(''); salvar.mutate() }} className="flex flex-col gap-3">
        {bloqueado && <Erro>Este lançamento pertence a um cartão ou fatura. A edição completa chega na etapa de cartões.</Erro>}
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tipo">
          {(Object.keys(ROTULOS) as TipoForm[]).map((t) => (
            <button type="button" key={t} role="radio" aria-checked={f.tipo === t} disabled={!novo && f.tipo !== t}
              onClick={() => { setF((p) => ({ ...p, tipo: t, categoria_id: '', efetivada: t === 'transferencia' ? true : p.efetivada })) }}
              className={cn('h-11 rounded-md border text-sm font-medium disabled:opacity-40',
                f.tipo === t && t === 'receita' && 'border-success bg-success/10 text-success',
                f.tipo === t && t === 'despesa' && 'border-destructive bg-destructive/10 text-destructive',
                f.tipo === t && t === 'transferencia' && 'border-foreground bg-secondary')}>
              {ROTULOS[t]}
            </button>
          ))}
        </div>
        <Field label="Descrição"><Input value={f.descricao} onChange={(e) => set('descricao', e.target.value)} maxLength={200} required /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Valor (R$)"><Input inputMode="decimal" placeholder="0,00" value={f.valor} onChange={(e) => set('valor', e.target.value)} required /></Field>
          <Field label={f.tipo === 'receita' ? 'Data prevista' : f.tipo === 'transferencia' ? 'Data da transferência' : 'Vencimento / data'}><Input type="date" value={f.data} onChange={(e) => set('data', e.target.value)} required /></Field>
        </div>
        {f.tipo !== 'transferencia' && (
          <Field label="Categoria">
            <Select value={f.categoria_id} onChange={(e) => set('categoria_id', e.target.value)}>
              <option value="">Escolha…</option>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </Select>
          </Field>
        )}
        <div className={cn('grid gap-3', f.tipo === 'transferencia' && 'grid-cols-2')}>
          <Field label={f.tipo === 'transferencia' ? 'Conta de origem' : 'Conta'}>
            <Select value={f.conta_id} onChange={(e) => set('conta_id', e.target.value)}>
              <option value="">Escolha…</option>
              {contas.map((c) => <option key={c.conta_id} value={c.conta_id}>{c.nome}</option>)}
            </Select>
          </Field>
          {f.tipo === 'transferencia' && (
            <Field label="Conta de destino">
              <Select value={f.conta_destino_id} onChange={(e) => set('conta_destino_id', e.target.value)}>
                <option value="">Escolha…</option>
                {contas.filter((c) => c.conta_id !== f.conta_id).map((c) => <option key={c.conta_id} value={c.conta_id}>{c.nome}</option>)}
              </Select>
            </Field>
          )}
        </div>
        {f.tipo !== 'transferencia' && (
          <>
            <label className="flex min-h-[2.75rem] items-center gap-3 text-sm">
              <input type="checkbox" className="h-5 w-5" checked={f.efetivada} onChange={(e) => set('efetivada', e.target.checked)} />
              {f.tipo === 'receita' ? 'Já foi recebida' : f.tipo === 'despesa' ? 'Já foi paga' : 'Já foi realizada'}
            </label>
            {f.efetivada && <Field label="Data da efetivação"><Input type="date" value={f.data_efetivacao} onChange={(e) => set('data_efetivacao', e.target.value)} /></Field>}
          </>
        )}
        {f.tipo !== 'transferencia' && dividasOpcoes.length > 0 && (
          <Field label={f.tipo === 'receita' ? 'Abate qual valor a receber? (opcional)' : 'Abate qual dívida? (opcional)'}>
            <Select value={f.divida_id} onChange={(e) => set('divida_id', e.target.value)}>
              <option value="">Nenhuma</option>
              {dividasOpcoes.map((d) => <option key={d.id} value={d.id}>{d.credor} · em aberto {brl(d.restante)}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Observação (opcional)"><Input value={f.observacao} onChange={(e) => set('observacao', e.target.value)} /></Field>
        <Erro>{msg}</Erro>
        <div className="flex gap-2">
          <Button className="flex-1" disabled={salvar.isPending || bloqueado}>{salvar.isPending ? 'Salvando…' : 'Salvar'}</Button>
          {!novo && (
            <Button type="button" variant="outline" size="icon" aria-label="Excluir lançamento" className="text-destructive"
              onClick={() => { if (window.confirm('Excluir este lançamento?')) excluir.mutate() }}>
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </form>
    </DialogContent>
  )
}
