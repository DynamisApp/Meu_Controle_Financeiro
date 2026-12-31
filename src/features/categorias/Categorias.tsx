import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { useCategorias } from '@/lib/queries'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/input'
import { Erro, PageHeader } from '@/components/common'
import { msgErro } from '@/lib/utils'
import type { Categoria } from '@/lib/types'

export default function Categorias() {
  const { podeEscrever, ehAdmin } = useWallet()
  const qc = useQueryClient()
  const cats = useCategorias()
  const [edit, setEdit] = useState<Partial<Categoria> | null>(null)

  const arquivar = useMutation({
    mutationFn: async (c: Categoria) => { const { error } = await supabase.from('categorias').update({ arquivada: !c.arquivada }).eq('id', c.id); if (error) throw error },
    onSuccess: () => qc.invalidateQueries(),
  })
  const excluir = useMutation({
    mutationFn: async (c: Categoria) => { const { error } = await supabase.from('categorias').delete().eq('id', c.id); if (error) throw error },
    onSuccess: () => qc.invalidateQueries(),
  })

  const grupos: { tipo: 'despesa' | 'receita'; titulo: string }[] = [{ tipo: 'despesa', titulo: 'Despesas' }, { tipo: 'receita', titulo: 'Receitas' }]

  return (
    <div>
      <PageHeader title="Categorias">
        {podeEscrever && <Button onClick={() => setEdit({})}><Plus className="h-4 w-4" /> Nova</Button>}
      </PageHeader>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {grupos.map((g) => (
          <section key={g.tipo} aria-label={g.titulo}>
            <h2 className={`mb-2 text-sm font-medium ${g.tipo === 'receita' ? 'text-success' : 'text-destructive'}`}>{g.titulo}</h2>
            <Card className="divide-y">
              {(cats.data ?? []).filter((c) => c.tipo === g.tipo).map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 px-4 py-2">
                  <span className={c.arquivada ? 'text-muted-foreground line-through' : ''}>{c.nome}</span>
                  {podeEscrever && (
                    <div className="flex">
                      <Button size="icon" variant="ghost" aria-label={`Renomear ${c.nome}`} onClick={() => setEdit(c)}><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" aria-label={`${c.arquivada ? 'Reativar' : 'Arquivar'} ${c.nome}`} onClick={() => arquivar.mutate(c)}>
                        {c.arquivada ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                      </Button>
                      {ehAdmin && (
                        <Button size="icon" variant="ghost" className="text-destructive" aria-label={`Excluir ${c.nome}`}
                          onClick={() => { if (window.confirm(`Excluir a categoria “${c.nome}”? Só é possível se não estiver em uso.`)) excluir.mutate(c) }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </Card>
          </section>
        ))}
      </div>
      <div className="mt-3"><Erro>{arquivar.error ? msgErro(arquivar.error) : excluir.error ? msgErro(excluir.error) : ''}</Erro></div>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>{edit && <CategoriaForm inicial={edit} onClose={() => setEdit(null)} />}</Dialog>
    </div>
  )
}

function CategoriaForm({ inicial, onClose }: { inicial: Partial<Categoria>; onClose: () => void }) {
  const { atual } = useWallet()
  const qc = useQueryClient()
  const novo = !inicial.id
  const [nome, setNome] = useState(inicial.nome ?? '')
  const [tipo, setTipo] = useState<'despesa' | 'receita'>(inicial.tipo ?? 'despesa')
  const [msg, setMsg] = useState('')

  const salvar = useMutation({
    mutationFn: async () => {
      if (!nome.trim()) throw new Error('Informe o nome.')
      const q = novo
        ? supabase.from('categorias').insert({ carteira_id: atual!.id, nome: nome.trim(), tipo })
        : supabase.from('categorias').update({ nome: nome.trim() }).eq('id', inicial.id!)
      const { error } = await q
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries(); onClose() },
    onError: (e) => setMsg(msgErro(e)),
  })

  return (
    <DialogContent title={novo ? 'Nova categoria' : 'Renomear categoria'}>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); setMsg(''); salvar.mutate() }} className="flex flex-col gap-3">
        {novo && (
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo">
            {(['despesa', 'receita'] as const).map((t) => (
              <button type="button" key={t} role="radio" aria-checked={tipo === t} onClick={() => setTipo(t)}
                className={`h-11 rounded-md border text-sm font-medium ${tipo === t ? 'border-foreground bg-secondary' : ''}`}>{t === 'despesa' ? 'Despesa' : 'Receita'}</button>
            ))}
          </div>
        )}
        <Field label="Nome"><Input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} required /></Field>
        <Erro>{msg}</Erro>
        <Button disabled={salvar.isPending}>Salvar</Button>
      </form>
    </DialogContent>
  )
}
