import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useWallet } from '@/contexts/WalletContext'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { Erro } from '@/components/common'
import { msgErro } from '@/lib/utils'
import ConvitesRecebidos from '@/features/pessoas/ConvitesRecebidos'

export default function Onboarding() {
  const { recarregar } = useWallet()
  const { signOut } = useAuth()
  const [nome, setNome] = useState('')
  const criar = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('criar_carteira', { p_nome: nome })
      if (error) throw error
    },
    onSuccess: recarregar,
  })

  function enviar(e: FormEvent) {
    e.preventDefault()
    criar.mutate()
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Bem-vindo ao MeuControle</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Uma carteira reúne contas, lançamentos e pessoas. Crie a sua ou aceite um convite.
        </p>
      </div>
      <ConvitesRecebidos />
      <form onSubmit={enviar} className="flex flex-col gap-3 rounded-lg border bg-card p-4">
        <Field label="Nome da nova carteira">
          <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Casa" required maxLength={80} />
        </Field>
        <Erro>{criar.error ? msgErro(criar.error) : ''}</Erro>
        <Button disabled={criar.isPending}>{criar.isPending ? 'Criando…' : 'Criar carteira'}</Button>
      </form>
      <Button variant="ghost" onClick={signOut}>Sair</Button>
    </main>
  )
}
