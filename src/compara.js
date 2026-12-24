// Comparação de duas versões de uma cena (Histórico › Comparar). Só contas: a janela fica no index.html (cmp*).
// Fica à parte do resto para poder ser conferida com node scripts/compara-confere.mjs.
export const semNota = (t) => t.replace(/(?<===)\[#\w+\]/g, '')
const chave = (p) => semNota(p).replace(/\u2060/g, '').trim()
const palavras = (t) => t.match(/[\p{L}\p{N}\u0300-\u036f]+|\s+|[^\p{L}\p{N}\s]/gu) || []

// Maior sequência em comum. Devolve os pares [i, j] de itens iguais.
function comuns (a, b) {
  const n = a.length, m = b.length, w = m + 1, t = new Uint32Array((n + 1) * w)
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i * w + j] = a[i] === b[j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1])
  const o = []
  for (let i = 0, j = 0; i < n && j < m;) if (a[i] === b[j]) o.push([i++, j++]); else if (t[(i + 1) * w + j] >= t[i * w + j + 1]) i++; else j++
  return o
}

// Quanto dois parágrafos se parecem, de 0 a 1, pelas palavras em comum.
function parecidos (a, b) {
  const x = a.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [], y = b.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [], c = new Map()
  if (!x.length || !y.length) return 0
  for (const p of x) c.set(p, (c.get(p) || 0) + 1)
  let n = 0
  for (const p of y) if (c.get(p) > 0) { n++; c.set(p, c.get(p) - 1) }
  return 2 * n / (x.length + y.length)
}

// Trecho em que as versões divergem: junta cada parágrafo antigo com o atual que veio dele, sem trocar a ordem.
function casa (a, b) {
  const n = a.length, m = b.length
  if (!n || !m || n * m > 40000) return [...a.map((x) => ({ k: 'saiu', a: x })), ...b.map((x) => ({ k: 'novo', b: x }))]
  const w = m + 1, t = new Float64Array((n + 1) * w), s = new Float64Array(n * m)
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    const p = parecidos(a[i], b[j]); s[i * m + j] = p >= 0.35 ? p : 0
    t[i * w + j] = Math.max(t[(i + 1) * w + j], t[i * w + j + 1], s[i * m + j] ? t[(i + 1) * w + j + 1] + s[i * m + j] : 0)
  }
  const o = []; let i = 0, j = 0
  while (i < n || j < m) {
    if (i < n && j < m && s[i * m + j] && t[i * w + j] === t[(i + 1) * w + j + 1] + s[i * m + j]) o.push({ k: 'mudou', a: a[i++], b: b[j++] })
    else if (i < n && (j >= m || t[(i + 1) * w + j] >= t[i * w + j + 1])) o.push({ k: 'saiu', a: a[i++] })
    else o.push({ k: 'novo', b: b[j++] })
  }
  return o
}

// Linhas da comparação: igual (a, b), mudou (a, b), saiu (só na versão antiga) e novo (só na de agora).
export function linhas (antes, agora) {
  const A = antes.split('\n'), B = agora.split('\n'), x = A.map(chave), y = B.map(chave), o = []
  let i = 0, fim = 0; const m = Math.min(A.length, B.length)
  while (i < m && x[i] === y[i]) i++
  while (fim < m - i && x[A.length - 1 - fim] === y[B.length - 1 - fim]) fim++
  for (let k = 0; k < i; k++) o.push({ k: 'igual', a: A[k], b: B[k] })
  const na = A.length - fim, nb = B.length - fim
  let p = i, q = i
  const ate = (e, f) => { o.push(...casa(A.slice(p, e), B.slice(q, f))) }
  for (const [e, f] of (na - i) * (nb - i) > 4e6 ? [] : comuns(x.slice(i, na), y.slice(i, nb))) { ate(i + e, i + f); o.push({ k: 'igual', a: A[i + e], b: B[i + f] }); p = i + e + 1; q = i + f + 1 }
  ate(na, nb)
  for (let k = 0; k < fim; k++) o.push({ k: 'igual', a: A[na + k], b: B[nb + k] })
  return o
}

// O texto que resulta de trazer da versão antiga só as linhas escolhidas.
export const monta = (ls, traz) => ls.flatMap((l, i) => l.k === 'igual' ? [l.b] : traz.has(i) ? (l.k === 'novo' ? [] : [l.a]) : (l.k === 'saiu' ? [] : [l.b])).join('\n')

// Pedaços [texto, mudou?] de cada lado, palavra por palavra.
export function pedacos (a, b) {
  const x = palavras(a), y = palavras(b)
  if (x.length * y.length > 4e6) return [[[a, true]], [[b, true]]]
  const c = comuns(x, y), ia = new Set(c.map((p) => p[0])), ib = new Set(c.map((p) => p[1]))
  const junta = (l, ig) => { const o = []; l.forEach((t, i) => { const m = !ig.has(i), u = o.at(-1); if (u && u[1] === m) u[0] += t; else o.push([t, m]) }); return o }
  return [junta(x, ia), junta(y, ib)]
}
if (typeof window !== 'undefined') window.COMPARA = { linhas, monta, pedacos }
