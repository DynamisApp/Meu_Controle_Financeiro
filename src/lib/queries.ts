import { useQuery } from '@tanstack/react-query'
import { supabase } from './supabase'
import { useWallet } from '@/contexts/WalletContext'
import type { Categoria, DividaView, Oferta, SaldoConta } from './types'

export function useCategorias() {
  const { atual } = useWallet()
  return useQuery({
    queryKey: ['categorias', atual?.id],
    enabled: !!atual,
    queryFn: async () => {
      const { data, error } = await supabase.from('categorias').select('*').eq('carteira_id', atual!.id).order('nome')
      if (error) throw error
      return (data ?? []) as Categoria[]
    },
  })
}

export function useSaldos() {
  const { atual } = useWallet()
  return useQuery({
    queryKey: ['saldos', atual?.id],
    enabled: !!atual,
    queryFn: async () => {
      const { data, error } = await supabase.from('v_saldo_contas').select('*').eq('carteira_id', atual!.id).order('nome')
      if (error) throw error
      return (data ?? []) as SaldoConta[]
    },
  })
}

export function useDividas() {
  const { atual } = useWallet()
  return useQuery({
    queryKey: ['dividas', atual?.id],
    enabled: !!atual,
    queryFn: async () => {
      const { data, error } = await supabase.from('v_dividas').select('*').eq('carteira_id', atual!.id)
        .order('prioridade', { ascending: true, nullsFirst: false }).order('restante', { ascending: false })
      if (error) throw error
      return (data ?? []) as DividaView[]
    },
  })
}

export function useOfertas() {
  const { atual } = useWallet()
  return useQuery({
    queryKey: ['ofertas', atual?.id],
    enabled: !!atual,
    queryFn: async () => {
      const { data, error } = await supabase.from('dividas_ofertas').select('*').eq('carteira_id', atual!.id).order('parcelas')
      if (error) throw error
      return (data ?? []) as Oferta[]
    },
  })
}
