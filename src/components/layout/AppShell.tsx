import { useEffect, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ArrowLeftRight, Bell, LayoutDashboard, Landmark, LogOut, MoreHorizontal, Moon, Plus, Repeat, Scale, Search, Settings, Sun, Tags, Users, X } from 'lucide-react'
import { useWallet } from '@/contexts/WalletContext'
import { useAuth } from '@/contexts/AuthContext'
import { Select, Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { hoje } from '@/lib/utils'
import { aplicarTema, salvarTema, temaSalvo } from '@/lib/theme'
import { useConvitesRecebidos } from '@/features/pessoas/ConvitesRecebidos'

const LATERAL = [
  { to: '/', rotulo: 'Início', icone: LayoutDashboard, end: true },
  { to: '/lancamentos', rotulo: 'Lançamentos', icone: ArrowLeftRight },
  { to: '/fixas', rotulo: 'Contas fixas', icone: Repeat },
  { to: '/contas', rotulo: 'Contas', icone: Landmark },
  { to: '/dividas', rotulo: 'Dívidas', icone: Scale },
  { to: '/categorias', rotulo: 'Categorias', icone: Tags },
  { to: '/pessoas', rotulo: 'Pessoas', icone: Users },
  { to: '/ajustes', rotulo: 'Ajustes', icone: Settings },
]
const INFERIOR = [
  { to: '/', rotulo: 'Início', icone: LayoutDashboard, end: true },
  { to: '/lancamentos', rotulo: 'Lançamentos', icone: ArrowLeftRight },
  { to: '/fixas', rotulo: 'Fixas', icone: Repeat },
  { to: '/contas', rotulo: 'Contas', icone: Landmark },
  { to: '/mais', rotulo: 'Mais', icone: MoreHorizontal },
]

export default function AppShell() {
  const { carteiras, atual, setAtual, podeEscrever } = useWallet()
  const { user, signOut } = useAuth()
  const nav = useNavigate()
  const [busca, setBusca] = useState('')
  const convites = useConvitesRecebidos()
  const [escuro, setEscuro] = useState(document.documentElement.classList.contains('dark'))

  function pesquisar(e: FormEvent) {
    e.preventDefault()
    if (busca.trim()) nav(`/lancamentos?q=${encodeURIComponent(busca.trim())}`)
  }

  function alternarTema() {
    const novo = escuro ? 'claro' : 'escuro'
    salvarTema(novo)
    aplicarTema(novo)
    setEscuro(!escuro)
  }

  const qc = useQueryClient()
  const [aviso, setAviso] = useState('')

  // Ao abrir o app (1x por mês e carteira por sessão): cria as contas fixas do mês como pendentes
  useEffect(() => {
    if (!atual || !podeEscrever) return
    const chave = `mc.gerado.${atual.id}.${hoje().slice(0, 7)}`
    if (sessionStorage.getItem(chave)) return
    sessionStorage.setItem(chave, '1')
    supabase.rpc('gerar_recorrencias', { p_carteira: atual.id, p_mes: hoje() }).then(({ data, error }) => {
      const n = Number(data ?? 0)
      if (!error && n > 0) {
        setAviso(`${n} contas fixas deste mês foram criadas como pendentes. Confirme os pagamentos em Lançamentos.`)
        qc.invalidateQueries()
      }
    })
  }, [atual?.id, podeEscrever, qc])

  const pendentes = convites.data?.length ?? 0

  return (
    <div className="min-h-screen md:flex">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-card p-4 md:flex">
        <div className="mb-6 text-lg font-semibold tracking-tight">MeuControle</div>
        <nav className="flex flex-col gap-1" aria-label="Principal">
          {LATERAL.map(({ to, rotulo, icone: Icone, end }) => (
            <NavLink
              key={to} to={to} end={end}
              className={({ isActive }) => cn('flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-secondary', isActive && 'bg-secondary')}
            >
              <Icone className="h-4 w-4" aria-hidden /> {rotulo}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2 border-t pt-3">
          <p className="truncate text-xs text-muted-foreground" title={user?.email}>{user?.email}</p>
          <Button variant="ghost" size="sm" className="justify-start" onClick={signOut}><LogOut className="h-4 w-4" /> Sair</Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b bg-background/95 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur md:px-6">
          <Select aria-label="Carteira" className="w-auto max-w-[11rem] sm:max-w-xs" value={atual?.id ?? ''} onChange={(e) => setAtual(e.target.value)}>
            {carteiras.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </Select>
          <form onSubmit={pesquisar} className="relative order-last mt-2 w-full sm:order-none sm:ml-auto sm:mt-0 sm:max-w-sm sm:flex-1" role="search">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input aria-label="Pesquisar lançamentos" className="pl-9" placeholder="Pesquisar lançamentos…" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </form>
          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="icon" aria-label={pendentes ? `${pendentes} convite(s) pendente(s)` : 'Notificações'} onClick={() => nav('/pessoas')} className="relative">
              <Bell className="h-5 w-5" />
              {pendentes > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-destructive" aria-hidden />}
            </Button>
            <Button variant="ghost" size="icon" aria-label="Alternar tema claro e escuro" onClick={alternarTema}>
              {escuro ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-28 md:p-6 md:pb-10">
          {aviso && (
            <div role="status" className="mb-4 flex items-start justify-between gap-3 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">
              <span>{aviso}</span>
              <button aria-label="Dispensar aviso" onClick={() => setAviso('')}><X className="h-4 w-4" /></button>
            </div>
          )}
          <Outlet />
        </main>
      </div>

      {podeEscrever && (
        <Button
          aria-label="Novo lançamento"
          className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4 z-30 h-14 w-14 rounded-full md:hidden"
          onClick={() => nav('/lancamentos?novo=1')}
        >
          <Plus className="h-6 w-6" />
        </Button>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Principal">
        {INFERIOR.map(({ to, rotulo, icone: Icone, end }) => (
          <NavLink
            key={to} to={to} end={end}
            className={({ isActive }) => cn('flex min-h-[3.5rem] flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground', isActive && 'text-foreground')}
          >
            <Icone className="h-5 w-5" aria-hidden /> {rotulo}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
