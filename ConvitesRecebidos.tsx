import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Erro } from '@/components/common'
import { fmtData, msgErro } from '@/lib/utils'
import { PAPEIS, type Papel } from '@/lib/types'

interface ConviteRecebido { id: string; carteira_id: string; carteira_nome: string; papel: Papel; convidado_por_nome: string | null; expira_em: string }

export function useConvitesRecebidos() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['convites-recebidos', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('convites_recebidos')
      if (error) throw error
      return (data ?? []) as ConviteRecebido[]
    },
  })
}

export default function ConvitesRecebidos() {
  const { data } = useConvitesRecebidos()
  const { recarregar, setAtual } = useWallet()
  const qc = useQueryClient()

  const aceitar = useMutation({
    mutationFn: async (id: string) => {
      const { data: cid, error } = await supabase.rpc('aceitar_convite', { p_convite: id })
      if (error) throw error
      return cid as string
    },
    onSuccess: (cid) => { qc.invalidateQueries(); recarregar(); setAtual(cid) },
  })
  const recusar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('recusar_convite', { p_convite: id })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['convites-recebidos'] }),
  })

  if (!data?.length) return null
  return (
    <section aria-label="Convites recebidos" className="flex flex-col gap-2">
      <h2 className="text-sm font-medium text-muted-foreground">Convites recebidos</h2>
      {data.map((c) => (
        <Card key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="font-medium">{c.carteira_nome}</p>
            <p className="text-sm text-muted-foreground">
              Como {PAPEIS[c.papel].toLowerCase()}{c.convidado_por_nome ? ` · convidado por ${c.convidado_por_nome}` : ''} · válido até {fmtData(c.expira_em.slice(0, 10))}
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => recusar.mutate(c.id)} disabled={recusar.isPending}>Recusar</Button>
            <Button size="sm" onClick={() => aceitar.mutate(c.id)} disabled={aceitar.isPending}>Aceitar</Button>
          </div>
        </Card>
      ))}
      <Erro>{aceitar.error ? msgErro(aceitar.error) : recusar.error ? msgErro(recusar.error) : ''}</Erro>
    </section>
  )
}
