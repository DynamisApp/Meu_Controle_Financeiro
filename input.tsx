import * as React from 'react'
import { cn } from '@/lib/utils'

const base =
  'flex h-11 w-full rounded-md border bg-background px-3 text-base sm:h-10 sm:text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50'

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...p }, ref) => <input ref={ref} className={cn(base, className)} {...p} />
)
Input.displayName = 'Input'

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
