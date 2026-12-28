import { describe, expect, it } from 'vitest'
import { analisarOfertas, taxaMensalImplicita } from './finance'

describe('taxa mensal implícita de parcelar', () => {
  it('3x de 223,32 contra 622,07 à vista fica perto de 3,8% ao mês', () => {
    expect(taxaMensalImplicita(622.07, 3, 223.32)).toBeCloseTo(0.038, 3)
  })
  it('3x de 275,87 contra 628,99 à vista fica perto de 15% ao mês', () => {
    expect(taxaMensalImplicita(628.99, 3, 275.87)).toBeCloseTo(0.152, 2)
  })
  it('à vista e parcelas sem custo extra não têm taxa', () => {
    expect(taxaMensalImplicita(100, 1, 100)).toBe(0)
    expect(taxaMensalImplicita(300, 3, 100)).toBe(0)
  })
})

describe('análise de ofertas', () => {
  const ofertas = [
    { id: 'a', parcelas: 1, valor_parcela: 628.99 },
    { id: 'b', parcelas: 3, valor_parcela: 275.87 },
    { id: 'c', parcelas: 12, valor_parcela: 115.87 },
  ]
  it('calcula total, desconto e economia em relação ao valor original', () => {
    const [vista, tres, doze] = analisarOfertas(1655.23, ofertas)
    expect(vista.total).toBe(628.99)
    expect(vista.economia).toBe(1026.24)
    expect(vista.desconto).toBeCloseTo(0.62, 2)
    expect(vista.menorTotal).toBe(true)
    expect(tres.total).toBe(827.61)
    expect(tres.extraVsAVista).toBe(198.62)
    expect(doze.total).toBe(1390.44)
    expect(doze.menorTotal).toBe(false)
  })
})
