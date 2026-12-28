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
// Notas de Mundo que são termos: as da categoria Glossário (ou Termos, Vocabulário), com título e texto.
const sem = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
export const deMundo = (mundo) => (mundo || []).filter((x) => /^(glossario|termos?|vocabulario)$/.test(sem(x.cat)) && String(x.n || '').trim() && String(x.txt || '').trim())
// Passa essas notas para o glossário, sem mexer nas listas recebidas: { gloss, mundo, foi, fica: [títulos] }.
// Título com vírgula vira termo e outras formas. Termo que já existe sem definição recebe a da nota; se já tem outra definição, a nota fica em Mundo.
export function passa (mundo, l, novoId) {
  const gloss = [...(l || [])], vai = new Set(), fica = []; let k = 0
  for (const x of deMundo(mundo)) {
    const fs = formas({ n: '', v: x.n }), d = x.txt.trim(), j = gloss.findIndex((g) => formas(g).some((f) => fs.some((w) => chata(w) === chata(f))))
    if (!fs.length) continue
    if (j < 0) gloss.push({ id: novoId(k++), n: fs[0], v: fs.slice(1).join(', '), d, mai: '' })
    else if (!String(gloss[j].d || '').trim() || gloss[j].d.trim() === d) { const tem = formas(gloss[j]).map(chata); gloss[j] = { ...gloss[j], d, v: [...formas(gloss[j]).slice(1), ...fs.filter((w) => !tem.includes(chata(w)))].join(', ') } }
    else { fica.push(x.n.trim()); continue }
    vai.add(x)
  }
  return { gloss, mundo: (mundo || []).filter((x) => !vai.has(x)), foi: vai.size, fica }
}
if (typeof window !== 'undefined') window.GLO = { acha, chave, deMundo, passa, formas, regras, sugere, temRegra }
