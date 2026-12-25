// O que já existe no projeto com nome igual ou parecido. Usado pelo conector (src/conector.js), antes de a IA propor algo novo,
// e pelo cartão da proposta (prVe no index.html), para a pessoa não cadastrar a mesma coisa duas vezes.
import { formas } from './glossario.js'

const VAZIAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e'])
const limpo = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/^(o|a|os|as|um|uma) (?=.)/, '')
export const igual = (a, b) => limpo(a) !== '' && limpo(a) === limpo(b)

// uma letra a mais, a menos ou trocada
function quase (a, b) {
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false
  let i = 0, j = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++
  return Math.max(a.length, b.length) - i - j <= 1
}
// Um nome contém o outro: “Rita” e “Rita Teles”. Fora de personagem uma palavra só é pouco: “casa” está em muita coisa.
function contem (a, b, pessoa) {
  const x = a.split(' ').filter((w) => !VAZIAS.has(w)), y = b.split(' ').filter((w) => !VAZIAS.has(w)), [m, g] = x.length < y.length ? [x, y] : [y, x]
  return m.length >= (pessoa ? 1 : 2) && m.some((w) => w.length > 2) && m.every((w) => g.includes(w))
}

// → [{ onde: 'ficha' | 'nota' | 'termo', x, nome, igual }], os iguais primeiro. t = tipo da ficha que se quer criar ('' para nota e termo).
export function parecidos (n, D, t = '') {
  const q = limpo(n), o = []
  if (!q) return o
  const ve = (onde, x, nome, nomes, pessoa) => {
    const l = nomes.map(limpo).filter(Boolean), ig = l.includes(q)
    if (ig || l.some((k) => quase(k, q) || contem(k, q, pessoa))) o.push({ onde, x, nome, igual: ig })
  }
  for (const f of D.fichas || []) if (!f.novo) ve('ficha', f, String(f.ex || '').trim() || String(f.n || '').trim(), [f.n, f.ex, f.apel, ...String(f.al || '').split(',')], t === 'p' && f.t === 'p')
  for (const x of D.mundo || []) ve('nota', x, String(x.n || '').trim(), [x.n])
  for (const g of D.gloss || []) ve('termo', g, String(g.n || '').trim(), formas(g))
  return o.sort((a, b) => b.igual - a.igual)
}
if (typeof window !== 'undefined') window.PARECE = { parecidos, igual }
