import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from './AuthContext'
import type { CarteiraComPapel, Carteira, Papel } from '@/lib/types'

interface WalletCtx {
  carteiras: CarteiraComPapel[]
  atual: CarteiraComPapel | null
  setAtual: (id: string) => void
  papel: Papel | null
  podeEscrever: boolean
  ehAdmin: boolean
  ehProprietario: boolean
  loading: boolean
  recarregar: () => void
}
const Ctx = createContext<WalletCtx | null>(null)
const CHAVE = 'mc.carteira'

export function WalletProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const [escolhida, setEscolhida] = useState<string | null>(localStorage.getItem(CHAVE))

  const q = useQuery({
    queryKey: ['carteiras', user?.id],
    enabled: !!user,
    queryFn: async (): Promise<CarteiraComPapel[]> => {
      const [c, m] = await Promise.all([
        supabase.from('carteiras').select('*').eq('arquivada', false).order('created_at'),
        supabase.from('membros').select('carteira_id,papel').eq('user_id', user!.id),
      ])
      if (c.error) throw c.error
      if (m.error) throw m.error
      const papeis = new Map((m.data ?? []).map((x) => [x.carteira_id as string, x.papel as Papel]))
      return ((c.data ?? []) as Carteira[])
        .filter((x) => papeis.has(x.id))
        .map((x) => ({ ...x, papel: papeis.get(x.id)! }))
    },
  })

  const carteiras = q.data ?? []
  const atual = carteiras.find((c) => c.id === escolhida) ?? carteiras[0] ?? null

  useEffect(() => {
    if (atual) localStorage.setItem(CHAVE, atual.id)
  }, [atual])

  const setAtual = useCallback((id: string) => {
    setEscolhida(id)
    localStorage.setItem(CHAVE, id)
  }, [])

  const recarregar = useCallback(() => { qc.invalidateQueries({ queryKey: ['carteiras'] }) }, [qc])

  const papel = atual?.papel ?? null
  const value = useMemo<WalletCtx>(() => ({
    carteiras, atual, setAtual, papel, loading: q.isLoading, recarregar,
    podeEscrever: papel === 'proprietario' || papel === 'administrador' || papel === 'editor',
    ehAdmin: papel === 'proprietario' || papel === 'administrador',
    ehProprietario: papel === 'proprietario',
  }), [carteiras, atual, setAtual, papel, q.isLoading, recarregar])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useWallet() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useWallet fora do WalletProvider')
  return c
}
