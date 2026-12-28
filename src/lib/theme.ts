export type Tema = 'claro' | 'escuro' | 'sistema'
const CHAVE = 'mc.tema'

export function temaSalvo(): Tema {
  const t = localStorage.getItem(CHAVE)
  return t === 'claro' || t === 'escuro' || t === 'sistema' ? t : 'sistema'
}

export function aplicarTema(t: Tema) {
  const escuro = t === 'escuro' || (t === 'sistema' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', escuro)
}

export function salvarTema(t: Tema) {
  localStorage.setItem(CHAVE, t)
  aplicarTema(t)
}
