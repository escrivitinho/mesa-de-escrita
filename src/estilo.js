// Aba Estilo da Revisão: advérbios em -mente que podem sobrar e palavras repetidas a poucas linhas. Roda no aparelho, sem dicionário e sem rede.
// Nada aqui é erro: são pontos para olhar. Fala de personagem fica fora dos avisos.
import { limpa, falas } from './gramatica/texto.js'
import { sobra } from './estilo-mente.js'
import { NAO_ADV, LIGA, VERBOS } from './estilo-palavras.js'

const PAR = 25 // duas vezes a até tantas palavras (umas duas linhas)
const PERTO = 10
const GRUPO = 45 // três vezes ou mais, com no máximo tantas palavras entre uma e a seguinte (umas quatro linhas)
const COMUM = 5 // palavra curta (mão, rua, luz) só avisa a partir de três vezes

const RX = /\p{L}+(?:[-'’]\p{L}+)*/gu
export const ehMente = (w) => /..mente$/.test(w) && !NAO_ADV.has(w)
// Junta singular e plural e tira o pronome depois do verbo (olhou-a, olhou-me). Outras flexões contam como palavras diferentes.
export function raiz (w) {
  w = w.replace(/-(?:me|te|se|lhes?|[oa]s?|l[oa]s?|n[oa]s?|vos)$/, '')
  if (w.length > 4) {
    if (/[õã]es$/.test(w)) return w.slice(0, -3) + 'ão'
    if (/ãos$/.test(w)) return w.slice(0, -1)
    if (/[aeou]is$/.test(w) && w.length > 5) return w.slice(0, -2) + 'l'
    if (/[rz]es$/.test(w)) return w.slice(0, -2)
    if (/ns$/.test(w)) return w.slice(0, -2) + 'm'
  }
  return w.length > 3 && /[aeoáéóãê]s$/.test(w) ? w.slice(0, -1) : w
}

// Lê uma cena. gente: palavras que são nome de personagem, em minúsculas. As posições a e b são do texto original.
export function leCena (bruto, gente = new Set()) {
  const ps = [], adv = [], tk = []; let base = 0, n = 0
  for (const linha of bruto.split('\n')) {
    const { t, m } = limpa(linha), fs = falas(t), p = ps.length
    ps.push({ t })
    for (const q of t.matchAll(RX)) {
      const i = q.index, f = i + q[0].length, w = q[0].toLowerCase(), fala = fs.some(([x, y]) => i >= x && i < y)
      const o = { p, i, f, a: base + m[i], b: base + m[f - 1] + 1, w, fala, n: n++, mai: q[0] !== w, ini: !/[\p{L}\d,;:)”"»]\s*$/u.test(t.slice(0, i)) }
      if (ehMente(w)) adv.push(o)
      tk.push(o)
    }
    base += linha.length + 1
  }
  // Maiúscula no meio da frase é nome próprio. No começo da frase, só conta como palavra comum se ela aparecer em minúscula na cena.
  const minus = new Set(tk.filter((o) => !o.mai).map((o) => raiz(o.w))), por = new Map()
  for (const o of tk) {
    if (o.fala || o.w.length < 3 || LIGA.has(o.w) || VERBOS.has(o.w)) continue
    const k = raiz(o.w)
    if (LIGA.has(k) || VERBOS.has(k) || gente.has(o.w) || gente.has(k) || (o.mai && (!o.ini || !minus.has(k)))) continue
    por.has(k) || por.set(k, []); por.get(k).push(o)
  }
  const rep = []
  for (const [k, os] of por) {
    let g = [os[0]]
    const fecha = () => {
      // Encostadas na mesma frase são expressão (porta a porta, dia após dia) ou assunto da Gramática.
      const l = g.filter((o, j) => { const u = g[j - 1]; return !u || o.n - u.n > 2 || o.p !== u.p || /[.!?…;:,]/.test(ps[o.p].t.slice(u.f, o.i)) })
      if (l.length >= 3) rep.push({ k, os: l })
      else if (l.length === 2 && l[1].n - l[0].n <= PAR && k.length >= COMUM) rep.push({ k, os: l })
    }
    for (const o of os.slice(1)) { if (o.n - g[g.length - 1].n > GRUPO) { fecha(); g = [] } g.push(o) }
    fecha()
  }
  // Forte: três vezes ou mais, ou duas quase juntas (menos de uma linha). As outras só aparecem quando a pessoa pede.
  for (const x of rep) x.forte = x.os.length > 2 || x.os[1].n - x.os[0].n <= PERTO
  rep.sort((x, y) => x.os[0].a - y.os[0].a)
  // Dos advérbios, só os que caem num dos três casos de estilo-mente.js.
  const porP = new Map(), mente = []
  for (const o of tk) { porP.has(o.p) || porP.set(o.p, []); porP.get(o.p).push(o) }
  for (const o of adv) if (!o.fala) { const l = porP.get(o.p), x = sobra(l, l.indexOf(o), ps[o.p].t); if (x) mente.push({ ...x, o }) }
  return { ps, adv, rep, mente }
}

// Pedaços de texto para a tela: [texto, marcado?] e null na troca de parágrafo. Mostra perto palavras em volta de cada marca e pula o resto.
export function trecho (ps, os, perto = 9) {
  const o = [], poe = (t, m) => { if (t) o.push([t, m]) }
  for (const p of [...new Set(os.map((x) => x.p))]) {
    const t = ps[p].t, l = os.filter((x) => x.p === p); let de = 0
    if (o.length) o.push(null)
    l.forEach((x, j) => {
      const v = t.slice(de, x.i), w = v.split(/(?<=\s)/)
      if (!j) poe(w.length > perto ? '…' + w.slice(-perto).join('') : v)
      else poe(w.length > perto * 2 ? w.slice(0, perto).join('') + '… ' + w.slice(-perto).join('') : v)
      poe(t.slice(x.i, x.f), 1); de = x.f
    })
    const w = t.slice(de).split(/(?<=\s)/)
    poe(w.length > perto ? w.slice(0, perto).join('').trimEnd() + '…' : t.slice(de))
  }
  return o
}

if (typeof window !== 'undefined') window.ESTILO = { leCena, trecho }
