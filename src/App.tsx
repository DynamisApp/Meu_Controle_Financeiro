import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { WalletProvider, useWallet } from '@/contexts/WalletContext'
import Login from '@/features/auth/Login'
import Onboarding from '@/features/auth/Onboarding'
import AppShell from '@/components/layout/AppShell'
import Lancamentos from '@/features/lancamentos/Lancamentos'
import Contas from '@/features/contas/Contas'
import Pessoas from '@/features/pessoas/Pessoas'
import Ajustes from '@/features/ajustes/Ajustes'
import Fixas from '@/features/fixas/Fixas'
import Categorias from '@/features/categorias/Categorias'
import Mais from '@/features/mais/Mais'
import Dividas from '@/features/dividas/Dividas'

const Dashboard = lazy(() => import('@/features/dashboard/Dashboard'))

function Carregando() {
  return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground" role="status">Carregando…</div>
}

function Rotas() {
  const { carteiras, loading } = useWallet()
  if (loading) return <Carregando />
  if (carteiras.length === 0) return <Onboarding />
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Suspense fallback={<Carregando />}><Dashboard /></Suspense>} />
        <Route path="lancamentos" element={<Lancamentos />} />
        <Route path="contas" element={<Contas />} />
        <Route path="pessoas" element={<Pessoas />} />
        <Route path="ajustes" element={<Ajustes />} />
        <Route path="fixas" element={<Fixas />} />
        <Route path="categorias" element={<Categorias />} />
        <Route path="mais" element={<Mais />} />
        <Route path="dividas" element={<Dividas />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  const { session, loading } = useAuth()
  if (loading) return <Carregando />
  if (!session) return <Login />
  return (
    <WalletProvider>
      <Rotas />
    </WalletProvider>
  )
}
