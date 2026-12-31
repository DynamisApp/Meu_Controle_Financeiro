import { describe, expect, it } from 'vitest'
import { addMes, brl, fmtMoeda, mascararMoeda, mesDe, msgErro, parseBRL, rotuloMes, somar } from './utils'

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

describe('máscara de valor em reais', () => {
  it('digitar só números forma 1.000,00 sem ponto nem vírgula', () => {
    expect(mascararMoeda('1')).toBe('0,01')
    expect(mascararMoeda('15')).toBe('0,15')
    expect(mascararMoeda('100')).toBe('1,00')
    expect(mascararMoeda('100000')).toBe('1.000,00')
    expect(mascararMoeda('123456789')).toBe('1.234.567,89')
    expect(mascararMoeda('')).toBe('')
  })
  it('continua digitando e apagando sobre o valor já formatado', () => {
    expect(mascararMoeda('1.000,005')).toBe('10.000,05')
    expect(mascararMoeda('1.000,0')).toBe('100,00')
    expect(mascararMoeda('0,0')).toBe('0,00')
    expect(mascararMoeda('abc12')).toBe('0,12')
  })
  it('o valor formatado volta como número exato', () => {
    expect(parseBRL(mascararMoeda('100050'))).toBe(1000.5)
    expect(parseBRL(fmtMoeda(1234.5))).toBe(1234.5)
    expect(fmtMoeda(80)).toBe('80,00')
  })
})
