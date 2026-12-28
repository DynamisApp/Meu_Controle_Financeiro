import { useState, type FormEvent } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { Erro } from '@/components/common'

export default function Login() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function entrar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setErro('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
    if (error) setErro('E-mail ou senha incorretos.')
    setEnviando(false)
  }

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <form onSubmit={entrar} className="flex w-full max-w-sm flex-col gap-4 rounded-lg border bg-card p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">MeuControle</h1>
          <p className="mt-1 text-sm text-muted-foreground">Entre para acessar suas carteiras.</p>
        </div>
        <Field label="E-mail">
          <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Senha">
          <Input type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        </Field>
        <Erro>{erro}</Erro>
        <Button disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</Button>
      </form>
    </main>
  )
}
