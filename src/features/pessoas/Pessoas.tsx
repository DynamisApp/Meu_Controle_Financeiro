import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Field, Input, Select } from '@/components/ui/input'
import { Erro, PageHeader } from '@/components/common'
import ConvitesRecebidos from './ConvitesRecebidos'
import { fmtData, msgErro } from '@/lib/utils'
import { PAPEIS, type Convite, type MembroDetalhe, type Papel } from '@/lib/types'

export default function Pessoas() {
  const { atual, ehAdmin, ehProprietario, recarregar } = useWallet()
  const { user } = useAuth()
  const qc = useQueryClient()
  const [email, setEmail] = useState('')
  const [papel, setPapel] = useState<Papel>('editor')
  const id = atual!.id

  const membros = useQuery({
    queryKey: ['membros', id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('listar_membros', { p_carteira: id })
      if (error) throw error
      return (data ?? []) as MembroDetalhe[]
    },
  })
  const convites = useQuery({
    queryKey: ['convites', id],
    enabled: ehAdmin,
    queryFn: async () => {
      const { data, error } = await supabase.from('convites').select('*').eq('carteira_id', id).eq('status', 'pendente').order('created_at')
      if (error) throw error
      return (data ?? []) as Convite[]
    },
  })

  const refazer = () => { qc.invalidateQueries({ queryKey: ['membros'] }); qc.invalidateQueries({ queryKey: ['convites'] }); recarregar() }

  const convidar = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('convidar_membro', { p_carteira: id, p_email: email, p_papel: papel })
      if (error) throw error
    },
    onSuccess: () => { setEmail(''); refazer() },
  })
  const cancelar = useMutation({
    mutationFn: async (cid: string) => { const { error } = await supabase.rpc('cancelar_convite', { p_convite: cid }); if (error) throw error },
    onSuccess: refazer,
  })
  const mudarPapel = useMutation({
    mutationFn: async (v: { user: string; papel: Papel }) => {
      const { error } = await supabase.rpc('alterar_papel', { p_carteira: id, p_user: v.user, p_papel: v.papel })
      if (error) throw error
    },
    onSuccess: refazer,
  })
  const remover = useMutation({
    mutationFn: async (uid: string) => { const { error } = await supabase.rpc('remover_membro', { p_carteira: id, p_user: uid }); if (error) throw error },
    onSuccess: refazer,
  })

  function enviar(e: FormEvent) { e.preventDefault(); convidar.mutate() }
  const erro = convidar.error || cancelar.error || mudarPapel.error || remover.error

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Pessoas e compartilhamento" />
      <ConvitesRecebidos />

      <section className="flex flex-col gap-2" aria-label="Membros">
        <h2 className="text-sm font-medium text-muted-foreground">Membros de “{atual!.nome}”</h2>
        {membros.data?.map((m) => {
          const eu = m.user_id === user?.id
          return (
            <Card key={m.user_id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate font-medium">{m.nome || m.email} {eu && <Badge className="ml-1">você</Badge>}</p>
                <p className="truncate text-sm text-muted-foreground">{m.email} · desde {fmtData(m.desde.slice(0, 10))}</p>
              </div>
              <div className="flex items-center gap-2">
                {ehProprietario ? (
                  <Select aria-label={`Papel de ${m.email}`} className="w-auto" value={m.papel}
                    onChange={(e) => mudarPapel.mutate({ user: m.user_id, papel: e.target.value as Papel })}>
                    {(Object.keys(PAPEIS) as Papel[]).map((p) => <option key={p} value={p}>{PAPEIS[p]}</option>)}
                  </Select>
                ) : <Badge variant="outline">{PAPEIS[m.papel]}</Badge>}
                {(eu || ehAdmin) && (
                  <Button size="sm" variant="outline"
                    onClick={() => { if (window.confirm(eu ? 'Sair desta carteira?' : `Remover ${m.email} da carteira?`)) remover.mutate(m.user_id) }}>
                    {eu ? 'Sair' : 'Remover'}
                  </Button>
                )}
              </div>
            </Card>
          )
        })}
      </section>

      {ehAdmin && (
        <>
          <section aria-label="Convidar pessoa">
            <h2 className="mb-2 text-sm font-medium text-muted-foreground">Convidar pessoa</h2>
            <form onSubmit={enviar} className="grid grid-cols-1 gap-3 rounded-lg border bg-card p-4 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
              <Field label="E-mail"><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="pessoa@email.com" /></Field>
              <Field label="Papel">
                <Select value={papel} onChange={(e) => setPapel(e.target.value as Papel)}>
                  {ehProprietario && <option value="administrador">Administrador</option>}
                  <option value="editor">Editor</option>
                  <option value="leitor">Leitor</option>
                </Select>
              </Field>
              <Button disabled={convidar.isPending}>Convidar</Button>
            </form>
            <p className="mt-2 text-xs text-muted-foreground">
              A pessoa precisa ter login no app. Ao entrar com este e-mail, ela vê o convite e aceita.
              Leitor só consulta; editor lança; administrador também gerencia contas compartilhadas e pessoas.
            </p>
          </section>

          {!!convites.data?.length && (
            <section className="flex flex-col gap-2" aria-label="Convites enviados">
              <h2 className="text-sm font-medium text-muted-foreground">Convites enviados</h2>
              {convites.data.map((c) => (
                <Card key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium">{c.email}</p>
                    <p className="text-sm text-muted-foreground">{PAPEIS[c.papel]} · pendente até {fmtData(c.expira_em.slice(0, 10))}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => cancelar.mutate(c.id)}>Cancelar</Button>
                </Card>
              ))}
            </section>
          )}
        </>
      )}
      <Erro>{erro ? msgErro(erro) : ''}</Erro>
    </div>
  )
}
