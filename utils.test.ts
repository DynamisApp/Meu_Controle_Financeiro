import { describe, expect, it } from 'vitest'
import { addMes, brl, mesDe, msgErro, parseBRL, rotuloMes, somar } from './utils'

describe('parseBRL', () => {
  it('aceita formatos brasileiros e simples', () => {
    expect(parseBRL('1.200,50')).toBe(1200.5)
    expect(parseBRL('1200')).toBe(1200)
    expect(parseBRL('1200.50')).toBe(1200.5)
    expect(parseBRL('R$ 38,90')).toBe(38.9)
    expect(parseBRL('0,1')).toBe(0.1)
  })
  it('rejeita vazio e texto', () => {
    expect(parseBRL('')).toBeNaN()
    expect(parseBRL('abc')).toBeNaN()
  })
})

describe('somar (precisão decimal)', () => {
  it('não acumula erro de ponto flutuante', () => {
    expect(somar([0.1, 0.2])).toBe(0.3)
    expect(somar([33.33, 33.33, 33.34])).toBe(100)
    expect(somar([null, undefined, 10.05])).toBe(10.05)
  })
})

describe('datas', () => {
  it('navega entre meses, inclusive virada de ano', () => {
    expect(addMes('2026-12-01', 1)).toBe('2027-01-01')
    expect(addMes('2026-01-01', -1)).toBe('2025-12-01')
    expect(addMes('2026-03-01', -5)).toBe('2025-10-01')
  })
  it('primeiro dia do mês e rótulo', () => {
    expect(mesDe('2026-12-26')).toBe('2026-12-01')
    expect(rotuloMes('2026-12-01')).toMatch(/dezembro/i)
  })
})

describe('formatação', () => {
  it('formata moeda em reais', () => {
    expect(brl(1234.5).replace(/\s/g, ' ')).toBe('R$ 1.234,50')
  })
  it('traduz erros comuns do banco', () => {
    expect(msgErro({ message: 'new row violates row-level security policy' })).toMatch(/permissão/)
    expect(msgErro({ message: 'violates foreign key constraint' })).toMatch(/Arquive/)
  })
})
