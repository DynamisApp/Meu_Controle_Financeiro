import * as React from 'react'
import { cn, fmtMoeda, mascararMoeda, parseBRL } from '@/lib/utils'

const base =
  'flex h-11 w-full rounded-md border bg-background px-3 text-base sm:h-10 sm:text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50'

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...p }, ref) => <input ref={ref} className={cn(base, className)} {...p} />
)
Input.displayName = 'Input'

/** Campo de valor em reais com máscara: digite só números (1000 vira 10,00; 100000 vira 1.000,00). */
export const MoneyInput = React.forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'inputMode'> & { value: string; onChange: (v: string) => void }
>(({ value, onChange, className, placeholder = '0,00', ...p }, ref) => (
  <input
    ref={ref}
    inputMode="numeric"
    autoComplete="off"
    className={cn(base, 'tabular-nums', className)}
    placeholder={placeholder}
    value={value}
    onChange={(e) => onChange(mascararMoeda(e.target.value))}
    onPaste={(e) => {
      const n = parseBRL(e.clipboardData.getData('text'))
      if (!Number.isNaN(n) && n >= 0) {
        e.preventDefault()
        onChange(fmtMoeda(n))
      }
    }}
    {...p}
  />
))
MoneyInput.displayName = 'MoneyInput'

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...p }, ref) => <select ref={ref} className={cn(base, 'pr-8', className)} {...p} />
)
Select.displayName = 'Select'

export const Label = ({ className, ...p }: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label className={cn('text-sm font-medium', className)} {...p} />
)

export const Field = ({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) => (
  // O campo fica dentro do <label>, o que liga o rótulo ao campo para leitores de tela e toque.
  <label className={cn('flex flex-col gap-1.5', className)}>
    <span className="text-sm font-medium">{label}</span>
    {children}
  </label>
)
