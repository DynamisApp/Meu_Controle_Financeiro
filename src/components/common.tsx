import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { addMes, cn, hoje, mesDe, rotuloMes } from '@/lib/utils'
import type { StatusTransacao, TipoTransacao } from '@/lib/types'

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 className="min-w-0 break-words text-xl font-semibold tracking-tight">{title}</h1>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

export function MonthNav({ mes, onChange }: { mes: string; onChange: (m: string) => void }) {
  const atual = mesDe(hoje())
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Navegar entre meses">
      <Button variant="outline" size="icon" aria-label="Mês anterior" onClick={() => onChange(addMes(mes, -1))}>
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <button
        className="min-w-[9.5rem] rounded-md px-2 py-2 text-center text-sm font-medium hover:bg-secondary"
        onClick={() => onChange(atual)}
        title="Voltar ao mês atual"
      >
        {rotuloMes(mes)}
      </button>
      <Button variant="outline" size="icon" aria-label="Próximo mês" onClick={() => onChange(addMes(mes, 1))}>
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  )
}

export function StatusBadge({ status, tipo, data }: { status: StatusTransacao; tipo: TipoTransacao; data: string }) {
  if (status === 'efetivada') {
    const rotulo = tipo === 'receita' ? 'Recebida' : tipo === 'despesa' ? 'Paga' : 'Efetivada'
    return <Badge variant="success">{rotulo}</Badge>
  }
  if (status === 'cancelada') return <Badge variant="muted">Cancelada</Badge>
  return <Badge variant="danger">{data < hoje() ? 'Atrasada' : 'Pendente'}</Badge>
}

export function Valor({ valor, tipo, className }: { valor: number; tipo: TipoTransacao | 'neutro'; className?: string }) {
  const cor = tipo === 'receita' ? 'text-success' : tipo === 'despesa' ? 'text-destructive' : 'text-foreground'
  const sinal = tipo === 'receita' ? '+ ' : tipo === 'despesa' ? '− ' : ''
  return (
    <span className={cn('whitespace-nowrap font-medium tabular-nums', cor, className)}>
      {sinal}
      {Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
    </span>
  )
}

export function Vazio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed p-8 text-center">
      <p className="font-medium">{titulo}</p>
      {children && <div className="mt-2 text-sm text-muted-foreground">{children}</div>}
    </div>
  )
}

export function Erro({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {children}
    </div>
  )
}
