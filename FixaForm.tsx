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
import type { Recorrencia } from '@/lib/types'

export default function FixaForm({ inicial, onClose }: { inicial: Partial<Recorrencia>; onClose: () => void }) {
  const { atual } = useWallet()
  const qc = useQueryClient()
  const cats = useCategorias()
  const saldos = useSaldos()
  const dividas = useDividas()
  const novo = !inicial.id
  const [f, setF] = useState({
    tipo: (inicial.tipo ?? 'despesa') as 'despesa' | 'receita',
    descricao: inicial.descricao ?? '',
    valor: inicial.valor != null ? String(inicial.valor).replace('.', ',') : '',
    dia: inicial.dia_mes != null ? String(inicial.dia_mes) : '',
    parcelas: inicial.parcelas_restantes != null ? String(inicial.parcelas_restantes) : '',
    categoria_id: inicial.categoria_id ?? '',
    conta_id: inicial.conta_id ?? '',
    ativa: inicial.ativa ?? true,
    observacao: inicial.observacao ?? '',
    divida_id: inicial.divida_id ?? '',
  })
  const [msg, setMsg] = useState('')
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }))
  const contas = (saldos.data ?? []).filter((c) => !c.arquivada || c.conta_id === inicial.conta_id)
  const dividasOpcoes = (dividas.data ?? []).filter((d) =>
    d.id === inicial.divida_id || (d.tipo === (f.tipo === 'receita' ? 'a_receber' : 'a_pagar') && d.status !== 'cancelada' && d.restante > 0.004))
  const categorias = (cats.data ?? []).filter((c) => c.tipo === f.tipo && !c.arquivada)

  const salvar = useMutation({
    mutationFn: async () => {
      const valor = parseBRL(f.valor)
      const dia = f.dia === '' ? 10 : Number(f.dia)
      const parc = f.parcelas === '' ? null : Number(f.parcelas)
      if (!f.descricao.trim()) throw new Error('Informe a descrição.')
      if (!(valor > 0)) throw new Error('Informe um valor maior que zero.')
      if (!(dia >= 1 && dia <= 31)) throw new Error('O dia deve ficar entre 1 e 31.')
      if (parc != null && !(Number.isInteger(parc) && parc >= 0)) throw new Error('Parcelas restantes inválidas.')
      if (!f.categoria_id) throw new Error('Escolha a categoria.')
      if (!f.conta_id) throw new Error('Escolha a conta.')
      const corpo = {
        descricao: f.descricao.trim(), valor, dia_mes: dia, parcelas_restantes: parc, categoria_id: f.categoria_id,
        conta_id: f.conta_id, ativa: f.ativa, observacao: f.observacao.trim() || null,
        divida_id: f.divida_id || null,
      }
      const q = novo
        ? supabase.from('recorrencias').insert({ ...corpo, carteira_id: atual!.id, tipo: f.tipo })
        : supabase.from('recorrencias').update(corpo).eq('id', inicial.id!)
      const { error } = await q
      if (error) throw error
      if (novo && f.ativa) await supabase.rpc('gerar_recorrencias', { p_carteira: atual!.id, p_mes: hoje() })
    },
    onSuccess: () => { qc.invalidateQueries(); onClose() },
    onError: (e) => setMsg(msgErro(e)),
  })
  const excluir = useMutation({
    mutationFn: async () => { const { error } = await supabase.from('recorrencias').delete().eq('id', inicial.id!); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries(); onClose() },
    onError: (e) => setMsg(msgErro(e)),
  })

  return (
    <DialogContent title={novo ? 'Nova conta fixa' : 'Editar conta fixa'}>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); setMsg(''); salvar.mutate() }} className="flex flex-col gap-3">
        {novo && (
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo">
            {(['despesa', 'receita'] as const).map((t) => (
              <button type="button" key={t} role="radio" aria-checked={f.tipo === t} onClick={() => { set('tipo', t); set('categoria_id', '') }}
                className={cn('h-11 rounded-md border text-sm font-medium', f.tipo === t && (t === 'receita' ? 'border-success bg-success/10 text-success' : 'border-destructive bg-destructive/10 text-destructive'))}>
                {t === 'despesa' ? 'Despesa' : 'Receita'}
              </button>
            ))}
          </div>
        )}
        <Field label="Descrição"><Input value={f.descricao} onChange={(e) => set('descricao', e.target.value)} maxLength={200} required /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Valor (R$)"><Input inputMode="decimal" value={f.valor} onChange={(e) => set('valor', e.target.value)} required /></Field>
          <Field label="Dia do vencimento"><Input inputMode="numeric" value={f.dia} onChange={(e) => set('dia', e.target.value)} placeholder="1 a 31 (vazio = 10)" /></Field>
        </div>
        <Field label="Categoria">
          <Select value={f.categoria_id} onChange={(e) => set('categoria_id', e.target.value)}>
            <option value="">Escolha…</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </Select>
        </Field>
        <Field label="Conta">
          <Select value={f.conta_id} onChange={(e) => set('conta_id', e.target.value)}>
            <option value="">Escolha…</option>
            {contas.map((c) => <option key={c.conta_id} value={c.conta_id}>{c.nome}</option>)}
          </Select>
        </Field>
        {dividasOpcoes.length > 0 && (
          <Field label="Abate qual dívida? (opcional)">
            <Select value={f.divida_id} onChange={(e) => set('divida_id', e.target.value)}>
              <option value="">Nenhuma</option>
              {dividasOpcoes.map((d) => <option key={d.id} value={d.id}>{d.credor} · em aberto {brl(d.restante)}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Parcelas restantes (vazio = sem fim)"><Input inputMode="numeric" value={f.parcelas} onChange={(e) => set('parcelas', e.target.value)} /></Field>
        <label className="flex min-h-[2.75rem] items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={f.ativa} onChange={(e) => set('ativa', e.target.checked)} /> Ativa (gera lançamento todo mês)
        </label>
        <Field label="Observação (opcional)"><Input value={f.observacao} onChange={(e) => set('observacao', e.target.value)} /></Field>
        <Erro>{msg}</Erro>
        <div className="flex gap-2">
          <Button className="flex-1" disabled={salvar.isPending}>{salvar.isPending ? 'Salvando…' : 'Salvar'}</Button>
          {!novo && (
            <Button type="button" variant="outline" size="icon" aria-label="Excluir conta fixa" className="text-destructive"
              onClick={() => { if (window.confirm('Excluir esta conta fixa? Os lançamentos já criados continuam no histórico.')) excluir.mutate() }}>
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </form>
    </DialogContent>
  )
}
