/**
 * Taxa mensal implícita de pagar em `parcelas` vezes de `valorParcela`
 * em vez de pagar `valorAVista` hoje (primeira parcela daqui a 1 mês).
 * Devolve 0 se parcelar não custa mais que o valor à vista.
 */
export function taxaMensalImplicita(valorAVista: number, parcelas: number, valorParcela: number): number {
  if (parcelas <= 1 || valorParcela * parcelas <= valorAVista) return 0
  const vp = (r: number) => (r === 0 ? valorParcela * parcelas : (valorParcela * (1 - Math.pow(1 + r, -parcelas))) / r)
  let lo = 0
  let hi = 5
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2
    if (vp(mid) > valorAVista) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

export interface LinhaOferta {
  id: string
  parcelas: number
  valorParcela: number
  total: number
  desconto: number
  economia: number
  extraVsAVista: number | null
  taxaMensal: number | null
  menorTotal: boolean
}

export function analisarOfertas(
  valorOriginal: number,
  ofertas: Array<{ id: string; parcelas: number; valor_parcela: number }>
): LinhaOferta[] {
  const arred = (n: number) => Math.round(n * 100) / 100
  const base = ofertas.map((o) => ({ ...o, total: arred(o.parcelas * o.valor_parcela) }))
  const aVista = base.find((o) => o.parcelas === 1)
  const menor = base.length ? Math.min(...base.map((o) => o.total)) : 0
  return base
    .sort((a, b) => a.parcelas - b.parcelas)
    .map((o) => ({
      id: o.id,
      parcelas: o.parcelas,
      valorParcela: Number(o.valor_parcela),
      total: o.total,
      desconto: valorOriginal > 0 ? 1 - o.total / valorOriginal : 0,
      economia: arred(valorOriginal - o.total),
      extraVsAVista: aVista && o.parcelas > 1 ? arred(o.total - aVista.total) : null,
      taxaMensal: aVista && o.parcelas > 1 ? taxaMensalImplicita(aVista.total, o.parcelas, Number(o.valor_parcela)) : null,
      menorTotal: o.total === menor,
    }))
}
