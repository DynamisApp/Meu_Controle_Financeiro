import { useEffect, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/input'
import { Erro, PageHeader } from '@/components/common'
import { aplicarTema, salvarTema, temaSalvo, type Tema } from '@/lib/theme'
import { cn, msgErro } from '@/lib/utils'

const TEMAS: { v: Tema; r: string }[] = [{ v: 'claro', r: 'Claro' }, { v: 'escuro', r: 'Escuro' }, { v: 'sistema', r: 'Sistema' }]

export default function Ajustes() {
  const { user, signOut } = useAuth()
  const { atual, ehAdmin, recarregar } = useWallet()
  const qc = useQueryClient()
  const [tema, setTema] = useState<Tema>(temaSalvo())
  const [nome, setNome] = useState('')
  const [nomeCarteira, setNomeCarteira] = useState(atual?.nome ?? '')

  const perfil = useQuery({
    queryKey: ['perfil', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('perfis').select('*').eq('user_id', user!.id).maybeSingle()
      if (error) throw error
      return data as { nome: string | null } | null
    },
  })
  useEffect(() => { setNome(perfil.data?.nome ?? '') }, [perfil.data])
  useEffect(() => { setNomeCarteira(atual?.nome ?? '') }, [atual?.id, atual?.nome])

  async function escolherTema(t: Tema) {
    setTema(t); salvarTema(t); aplicarTema(t)
    await supabase.from('perfis').update({ tema: t }).eq('user_id', user!.id)
  }

  const salvarPerfil = useMutation({
    mutationFn: async () => { const { error } = await supabase.from('perfis').update({ nome: nome.trim() || null }).eq('user_id', user!.id); if (error) throw error },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['perfil'] }),
  })
  const renomear = useMutation({
    mutationFn: async () => { const { error } = await supabase.from('carteiras').update({ nome: nomeCarteira.trim() }).eq('id', atual!.id); if (error) throw error },
    onSuccess: recarregar,
  })

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeader title="Ajustes" />

      <Card className="p-4">
        <h2 className="mb-3 font-medium">Aparência</h2>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tema">
          {TEMAS.map((t) => (
            <button key={t.v} role="radio" aria-checked={tema === t.v} onClick={() => escolherTema(t.v)}
              className={cn('h-11 rounded-md border text-sm font-medium hover:bg-secondary', tema === t.v && 'border-foreground bg-secondary')}>
              {t.r}
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 font-medium">Seu perfil</h2>
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); salvarPerfil.mutate() }} className="flex flex-col gap-3">
          <Field label="Nome"><Input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} /></Field>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
          <Erro>{salvarPerfil.error ? msgErro(salvarPerfil.error) : ''}</Erro>
          <Button disabled={salvarPerfil.isPending} className="self-start">{salvarPerfil.isSuccess ? 'Salvo' : 'Salvar'}</Button>
        </form>
      </Card>

      {ehAdmin && (
        <Card className="p-4">
          <h2 className="mb-3 font-medium">Carteira</h2>
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); renomear.mutate() }} className="flex flex-col gap-3">
            <Field label="Nome da carteira"><Input value={nomeCarteira} onChange={(e) => setNomeCarteira(e.target.value)} required maxLength={80} /></Field>
            <Erro>{renomear.error ? msgErro(renomear.error) : ''}</Erro>
            <Button disabled={renomear.isPending} className="self-start">Renomear</Button>
          </form>
        </Card>
      )}

      <Button variant="outline" onClick={signOut} className="self-start">Sair da conta</Button>
    </div>
  )
}
