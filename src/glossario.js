// Glossário do projeto (Compêndio › Glossário): termos próprios da história. Aqui fica só a conta; a tela está no index.html.
// Termo { id, n, v, d, mai }:
//   n    o termo como deve ser escrito; v = outras formas, separadas por vírgula (o plural de cada uma entra sozinho);
//   d    o que quer dizer;
//   mai  '' = não confere maiúsculas; '1' = confere sempre; 'nome' = só quando a palavra dá nome a alguém ou a alguma coisa.
import { plurais } from './maiusculas.js'

const foge = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')
const chata = (s) => s.toLowerCase().replace(/\s+/g, ' ')
export const formas = (g) => [g.n, ...String(g.v || '').split(',')].map((x) => String(x || '').trim().replace(/\s+/g, ' ')).filter(Boolean)

export const chave = (l) => (l || []).map((g) => `${g.id}=${g.n}=${g.v || ''}`).join('|')
let feito = { k: null }
function prepara (l) {
  const k = chave(l)
  if (feito.k === k) return feito
  const m = new Map()
  for (const g of l || []) for (const f of formas(g)) for (const w of [f, ...plurais(f)]) { const c = chata(w); if (!m.has(c)) m.set(c, []); m.get(c).push([w, g.id]) }
  const rx = m.size ? new RegExp(`(?<![\\p{L}\\p{N}\\u2060-])(?:${[...m.keys()].sort((a, b) => b.length - a.length).map(foge).join('|')})(?![\\p{L}\\p{N}-])`, 'giu') : null
  return (feito = { k, m, rx })
}
// Vale a grafia do termo, a mesma com a primeira letra maiúscula (começo de frase) e o grito em caixa alta.
// Termo com maiúscula não vale em minúsculas: o Clarão da história não é um clarão qualquer.
const serve = (lido, w) => lido === w || lido === w[0].toUpperCase() + w.slice(1) || (lido.length > 1 && lido === w.toUpperCase())

// Onde os termos aparecem num trecho: [{ i, w, id }]
export function acha (t, l) {
  const { m, rx } = prepara(l), o = []
  if (rx) for (const x of t.matchAll(rx)) { const lido = x[0].replace(/\s+/g, ' '), q = m.get(chata(x[0]))?.find(([w]) => serve(lido, w)); if (q) o.push({ i: x.index, w: x[0], id: q[1] }) }
  return o
}

const ditas = (regras) => new Set((regras || []).filter((r) => r.k === 'mai').flatMap((r) => String(r.v || '').split(',')).map((x) => chata(x.trim())))
// O termo já está numa regra de maiúsculas? A regra manda, e o glossário não confere de novo.
export const temRegra = (g, regras) => { const d = ditas(regras); return formas(g).some((f) => d.has(chata(f))) }
// Termos que pedem conferência, no formato das regras de src/maiusculas.js.
export function regras (l, outras) {
  const d = ditas(outras)
  return (l || []).filter((g) => g.mai && !formas(g).some((f) => d.has(chata(f)))).map((g) => ({ id: 'gl' + g.id, k: 'mai', v: formas(g).join(', '), q: g.mai === 'nome' ? 'nome' : '', onde: '', ex: '', m: '' }))
}
// Termos com maiúscula que estão nas regras e ainda não no glossário. fora = nomes que já têm ficha.
export function sugere (l, outras, fora = []) {
  const tem = new Set([...(l || []).flatMap(formas), ...fora].map(chata)), o = []
  for (const r of outras || []) if (r.k === 'mai') for (const x of String(r.v || '').split(',')) { const w = x.trim().replace(/\s+/g, ' '), c = chata(w); if (/^\p{Lu}/u.test(w) && !tem.has(c)) { tem.add(c); o.push(w) } }
  return o
}
if (typeof window !== 'undefined') window.GLO = { acha, chave, formas, regras, sugere, temRegra }
