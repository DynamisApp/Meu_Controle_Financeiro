import { createClient } from '@supabase/supabase-js'

// A chave "publishable" é pública por desenho: quem protege os dados são as
// políticas de acesso (RLS) do banco.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://zjflqegdwgvkpfcsppic.supabase.co'
const key = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_HVJvTN3hjfrtDHvp4kwzzw_NIX2c-U1'

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})
