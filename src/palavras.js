// Sinônimos e significado de uma palavra (botão Sinônimos, na tela de escrever). A janela fica no index.html (pl*).
// Sinônimos: public/sinonimos/sinonimos.txt (VERO, gerado por scripts/sinonimos/gera.mjs), procurado aqui no aparelho. Os dicionários da
// Gramática dizem a forma básica da palavra e devolvem o sinônimo na mesma flexão: caminhava → andava.
// Significado: Wikcionário, pela internet. Só a palavra procurada é enviada.
import { Dicionario } from './gramatica/dicionario.js'
import { VERSAO_DADOS } from './gramatica/liga.js'
const VERSAO_SIN = 1 // aumentar quando sinonimos.txt mudar
const CLASSE = { N: 'substantivo', A: 'adjetivo', V: 'verbo', R: 'advérbio' }

// Do texto do dicionário para um índice palavra -> grupos em que ela aparece.
export function indice (txt) {
  const gs = txt.split('\n').filter(Boolean).map((l) => l.split('|')), m = new Map()
  gs.forEach((g, i) => { for (const p of new Set(g)) m.has(p) ? m.get(p).push(i) : m.set(p, [i]) })
  return { gs, m }
}
// Mais próximos primeiro: quem divide mais grupos com a palavra, com vantagem para a ligação direta (uma é a guia do grupo da outra).
function proximos (ix, lema) {
  const n = new Map()
  for (const i of ix.m.get(lema) || []) { const g = ix.gs[i]; for (const p of new Set(g)) if (p !== lema) n.set(p, (n.get(p) || 0) + (g[0] === lema || g[0] === p ? 3 : 1)) }
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR')).map((x) => x[0])
}
// Etiquetas aceitas no lugar da original, da melhor para a pior. Substantivo pode mudar de gênero, e isso é avisado.
function etiquetas (e) {
  if (e[0] === 'N') { const g = e[2], r = (x, y) => e.slice(0, 2) + x + (y || e[3]) + e.slice(4), o = g === 'M' ? 'F' : 'M'; return g === 'C' ? [[e], [r('M'), 'M'], [r('F'), 'F']] : [[e], [r('C')], [r(o), o]] }
  if (e[0] === 'A') return [[e], [e.slice(0, 3) + 'C' + e.slice(4)], ...(e[3] === 'C' ? [[e.slice(0, 3) + 'M' + e.slice(4), 'A']] : [])]
  return [[e]]
}
// g = gênero diferente do original. f = forma feminina, quando a palavra do texto serve para os dois gêneros (tristes → melancólicos, melancólicas).
const uma = (d, p, t) => d.formas.consulta(p + '|' + t)[0]?.[0]
const forma = (d, p, e) => { for (const [t, g] of etiquetas(e)) { const x = uma(d, p, t); if (x) return g === 'A' ? { t: x, g: '', f: uma(d, p, e.slice(0, 3) + 'F' + e.slice(4)) || x } : { t: x, g: g || '' } } }

// Sinônimos por leitura da palavra: “casas” pode ser o substantivo casa ou o verbo casar. fora = os que não se flexionam igual.
export function sinonimos (d, palavra) {
  const w = palavra.normalize('NFC').trim().toLowerCase(), por = new Map()
  for (const [lema, e] of d.classes.consulta(w)) if (CLASSE[e[0]] && d.ix.m.has(lema)) { const k = lema + e[0]; por.has(k) ? por.get(k).es.push(e) : por.set(k, { lema, es: [e] }) }
  const out = []
  for (const { lema, es } of por.values()) {
    es.sort((a, b) => (b[4] === '3') - (a[4] === '3')) // “disse” pode ser eu ou ela: na narração, quase sempre a terceira pessoa
    const l = [], fora = [], ja = new Set([w])
    for (const p of proximos(d.ix, lema)) {
      const f = es[0][0] === 'R' ? d.classes.consulta(p).some((x) => x[1][0] === 'R') && { t: p, g: '' } : es.map((e) => forma(d, p, e)).find(Boolean)
      if (f) { if (!ja.has(f.t)) { ja.add(f.t); l.push(f) } } else if (/[ -]/.test(p)) fora.push(p)
    }
    if (l.length || fora.length) out.push({ lema, classe: CLASSE[es[0][0]], l, fora })
  }
  if (!out.length && d.ix.m.has(w)) out.push({ lema: w, classe: '', l: proximos(d.ix, w).map((t) => ({ t, g: '' })), fora: [] })
  out.sort((a, b) => b.l.length - a.l.length)
  return out.filter((g) => g.l.length * 8 >= out[0].l.length) // leitura quase vazia costuma ser engano do dicionário
}
export const lemas = (d, palavra) => { const w = palavra.normalize('NFC').trim().toLowerCase(); return [...new Set([w, ...d.classes.consulta(w).map((x) => x[0])])] }

// Separa o pronome preso ao verbo: olhou-a → olhou + -a; mostrá-lo → mostrar + -lo.
export function separa (w) {
  const m = w.match(/^(.+?)(-(?:me|te|se|lhes?|nos|vos|[ln]?[oa]s?)(?:-(?:me|te|se|lhes?|nos|vos|[ln]?[oa]s?|[eiaã]\p{L}*))?)$/iu)
  if (!m) return [w, '']
  return [/^-l[oa]s?$/i.test(m[2]) && /[áêéíi]$/i.test(m[1]) ? m[1].replace(/.$/u, (c) => ({ á: 'ar', ê: 'er', é: 'er', í: 'ir', i: 'ir' })[c.toLowerCase()] || c) : m[1], m[2]]
}
export const junta = (f, cauda) => /^-l[oa]s?$/i.test(cauda) && /[aei]r$/i.test(f) ? f.replace(/([aei])r$/i, (_, v) => ({ a: 'á', e: 'ê', i: 'i' })[v.toLowerCase()]) + cauda : f + cauda

// Verbetes da seção Português de uma página do Wikcionário já lida: [{ classe, l: [{ t, ex }] }].
// Os títulos das seções podem trazer <style> dentro: ler sempre com limpo().
export function verbetes (doc) {
  const out = [], limpo = (e) => { const c = e.cloneNode(true); for (const x of c.querySelectorAll('ul,ol,dl,style,sup,table,link')) x.remove(); return c.textContent.replace(/\s+/g, ' ').trim() }
  let dentro = false, classe = ''
  for (const e of doc.querySelector('.mw-parser-output')?.children || []) {
    const h = e.matches('h1,h2,h3') ? e : e.matches('.mw-heading') ? e.querySelector('h1,h2,h3') : null
    if (h) { const t = limpo(h); if (h.tagName === 'H1') { dentro = /^portugu[êe]s/i.test(t); classe = '' } else classe = h.tagName === 'H2' && /^(substantivo|adjetivo|verbo|adv[ée]rbio|pronome|preposi|conjun|interjei|numeral|artigo|express|locu|forma|contra)/i.test(t) ? t : ''; continue }
    if (!dentro || !classe || e.tagName !== 'OL') continue
    const l = [...e.children].map((li) => ({ t: limpo(li), ex: limpo(li.querySelector(':scope > ul > li') || doc.createElement('i')) })).filter((x) => x.t)
    if (l.length) out.push({ classe, l })
  }
  return out
}

const baixa = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r })
let dados = null
const abre = () => dados ||= Promise.all([baixa(`/sinonimos/sinonimos.txt?v=${VERSAO_SIN}`).then((r) => r.text()), ...['classes', 'formas'].map((n) => baixa(`/gramatica/${n}.dict?v=${VERSAO_DADOS}`).then((r) => r.arrayBuffer()))])
  .then(([t, a, b]) => ({ ix: indice(t), classes: new Dicionario(a), formas: new Dicionario(b) })).catch((e) => { dados = null; throw e })
const guardados = new Map()
async function pagina (w) {
  if (guardados.has(w)) return guardados.get(w)
  const j = await baixa('https://pt.wiktionary.org/w/api.php?action=parse&prop=text&format=json&formatversion=2&redirects=1&disableeditsection=1&origin=*&page=' + encodeURIComponent(w)).then((r) => r.json())
  if (j.error && j.error.code !== 'missingtitle') throw new Error(j.error.code)
  const v = j.error ? [] : verbetes(new DOMParser().parseFromString(j.parse.text, 'text/html'))
  guardados.set(w, v); return v
}
if (typeof window !== 'undefined') window.PALAVRAS = {
  sinonimos: async (w) => sinonimos(await abre(), w), separa, junta,
  // Uma forma flexionada quase nunca tem verbete próprio que ajude: junta o da palavra e os das formas básicas dela.
  async significado (w) { const ls = await abre().then((d) => lemas(d, w), () => [w.trim().toLowerCase()]), o = []; for (const p of ls.slice(0, 4)) { const v = await pagina(p); if (v.length) o.push({ p, v }) } return o }
}
