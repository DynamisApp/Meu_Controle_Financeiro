import { Link } from 'react-router-dom'
import { ChevronRight, LogOut, Scale, Settings, Tags, Users } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/common'
import { useConvitesRecebidos } from '@/features/pessoas/ConvitesRecebidos'

export default function Mais() {
  const { signOut, user } = useAuth()
  const convites = useConvitesRecebidos()
  const itens = [
    { to: '/dividas', rotulo: 'Dívidas e valores a receber', icone: Scale },
    { to: '/categorias', rotulo: 'Categorias', icone: Tags },
    { to: '/pessoas', rotulo: 'Pessoas e compartilhamento', icone: Users, extra: convites.data?.length ? `${convites.data.length} convite(s)` : '' },
    { to: '/ajustes', rotulo: 'Ajustes', icone: Settings },
  ]
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Mais" />
      <Card className="divide-y">
        {itens.map(({ to, rotulo, icone: Icone, extra }) => (
          <Link key={to} to={to} className="flex min-h-[3.25rem] items-center gap-3 px-4 hover:bg-secondary">
            <Icone className="h-5 w-5 text-muted-foreground" aria-hidden />
            <span className="flex-1 font-medium">{rotulo}</span>
            {extra && <span className="text-xs text-destructive">{extra}</span>}
            <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
          </Link>
        ))}
        <button onClick={signOut} className="flex min-h-[3.25rem] w-full items-center gap-3 px-4 text-left hover:bg-secondary">
          <LogOut className="h-5 w-5 text-muted-foreground" aria-hidden /> <span className="flex-1 font-medium">Sair</span>
        </button>
      </Card>
      <p className="text-xs text-muted-foreground">{user?.email}</p>
    </div>
  )
}
