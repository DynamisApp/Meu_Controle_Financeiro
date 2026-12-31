import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const hoje = () => iso(new Date())
export const mesDe = (s: string) => s.slice(0, 8) + '01'

export function addMes(m: string, n: number): string {
  const [y, mo] = m.split('-').map(Number)
  return iso(new Date(y, mo - 1 + n, 1))
}

export function rotuloMes(m: string, curto = false): string {
  const [y, mo] = m.split('-').map(Number)
  const t = new Date(y, mo - 1, 1).toLocaleDateString('pt-BR', {
    month: curto ? 'short' : 'long',
    year: curto ? '2-digit' : 'numeric',
  })
  return t.charAt(0).toUpperCase() + t.slice(1).replace('.', '')
}

export const brl = (v: number | null | undefined) =>
  Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export const fmtData = (s: string | null | undefined) =>
  s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : ''
export const fmtDiaMes = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}`

/** Aceita "1200", "1200,50", "1.200,50" e "1200.50". Devolve NaN se inválido. */
export function parseBRL(s: string): number {
  let t = String(s ?? '').trim().replace(/\s/g, '').replace(/^R\$/, '')
  if (!t) return NaN
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  const n = Number(t)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN
}

/** Formata número como moeda sem símbolo: 1000 -> "1.000,00". */
export function fmtMoeda(n: number): string {
  return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** Máscara de digitação: só dígitos; os dois últimos são os centavos. "100000" -> "1.000,00". */
export function mascararMoeda(raw: string): string {
  const digitos = raw.replace(/\D/g, '').slice(0, 11)
  if (!digitos) return ''
  const p = digitos.padStart(3, '0')
  const inteiro = (p.slice(0, -2).replace(/^0+/, '') || '0').replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${inteiro},${p.slice(-2)}`
}

/** Soma em centavos para evitar erro de ponto flutuante. */
export function somar(valores: Array<number | null | undefined>): number {
  return valores.reduce<number>((acc, v) => acc + Math.round(Number(v ?? 0) * 100), 0) / 100
}

export function msgErro(e: unknown): string {
  if (!e) return ''
  const m = typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e)
  if (m.includes('violates row-level security')) return 'Você não tem permissão para esta operação.'
  if (m.includes('violates foreign key constraint')) return 'Este item está em uso por outros registros. Arquive em vez de excluir.'
  if (m.includes('duplicate key')) return 'Já existe um registro igual.'
  return m
}
