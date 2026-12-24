// Busca de caminho pelas ruas de Salvador e arredores, toda no aparelho. A malha é public/mapa/caminhos.json (OpenStreetMap,
// gerada por scripts/mapa/caminhos.py) e só é baixada na primeira busca. Mãos de direção não contam: vale para histórias em que não há trânsito.
const VERSAO_DADOS = 1
const KY = 110600, KX = 111320 * Math.cos(12.9 * Math.PI / 180)
export const LIMITE = [-13.15, -38.80, -12.65, -38.25]
export const cobre = (g) => !!g && g[0] > LIMITE[0] && g[0] < LIMITE[2] && g[1] > LIMITE[1] && g[1] < LIMITE[3]
// Quanto pesa cada metro, por classe de via (de via expressa a trilha). De carro, só até as ruas de bairro.
const PESO = { terra: [.75, .8, .95, 1.2, 1.9, 2.4], pe: [1, 1, 1, 1, 1.05, 1, 1.1, 1.5] }

let malha, pede
function monta (d) {
  let s = d.n, i = 0
  const num = () => { let r = 0, b = 0, c; do { c = s.charCodeAt(i++) - 63; r |= (c & 31) << b; b += 5 } while (c >= 32); return r & 1 ? ~(r >> 1) : r >> 1 }
  const X = [], Y = []; let a = 0, b = 0
  while (i < s.length) { a += num(); b += num(); Y.push(a); X.push(b) }
  const de = [], ate = [], cl = [], m = [], comp = []
  d.e.forEach((t, c) => {
    s = t; i = 0; let u = 0
    while (i < s.length) {
      u += num(); const v = u + num(), n = num(), p = []; let y = Y[u], x = X[u], l = 0, py = y, px = x
      for (let k = 0; k <= n; k++) { if (k < n) { y += num(); x += num(); p.push(y, x) } else { y = Y[v]; x = X[v] } l += Math.hypot((y - py) * KY, (x - px) * KX) / 1e5; py = y; px = x }
      de.push(u); ate.push(v); cl.push(c); m.push(p); comp.push(l)
    }
  })
  // vizinhos de cada cruzamento, em sequência: ini[n] a ini[n + 1] em viz
  const ini = new Uint32Array(X.length + 1), viz = new Uint32Array(de.length * 2)
  for (let k = 0; k < de.length; k++) { ini[de[k] + 1]++; ini[ate[k] + 1]++ }
  for (let k = 0; k < X.length; k++) ini[k + 1] += ini[k]
  const pos = ini.slice(); for (let k = 0; k < de.length; k++) { viz[pos[de[k]]++] = k; viz[pos[ate[k]]++] = k }
  return { X, Y, de, ate, cl, m, comp, ini, viz }
}
const pegaMalha = () => pede ||= fetch(`/mapa/caminhos.json?v=${VERSAO_DADOS}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json() }).then((d) => { malha = monta(d) }).catch(() => { pede = null; throw new Error('As ruas não foram baixadas. Na primeira busca é preciso internet.') })

const dentro = (a, y, x) => { let d = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if (a[i][0] > y !== a[j][0] > y && x < (a[j][1] - a[i][1]) * (y - a[i][0]) / (a[j][0] - a[i][0]) + a[i][1]) d = !d; return d }
const lado = (a, b, c) => Math.sign((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]))
const cruza = (a, b, c, d) => lado(a, b, c) !== lado(a, b, d) && lado(c, d, a) !== lado(c, d, b)
// Trechos que entram numa área a evitar.
function presos (area) {
  const { X, Y, de, ate, m } = malha, a = area.map(([y, x]) => [y * 1e5, x * 1e5]), y0 = Math.min(...a.map((p) => p[0])), y1 = Math.max(...a.map((p) => p[0])), x0 = Math.min(...a.map((p) => p[1])), x1 = Math.max(...a.map((p) => p[1])), l = []
  for (let k = 0; k < de.length; k++) {
    let ant = [Y[de[k]], X[de[k]]], sim = false; const p = m[k], n = p.length / 2
    if (dentro(a, ant[0], ant[1])) sim = true
    for (let j = 0; j <= n && !sim; j++) {
      const q = j < n ? [p[2 * j], p[2 * j + 1]] : [Y[ate[k]], X[ate[k]]]
      if (Math.max(ant[0], q[0]) >= y0 && Math.min(ant[0], q[0]) <= y1 && Math.max(ant[1], q[1]) >= x0 && Math.min(ant[1], q[1]) <= x1) sim = dentro(a, q[0], q[1]) || a.some((c, i) => cruza(ant, q, c, a[(i + 1) % a.length]))
      ant = q
    }
    if (sim) l.push(k)
  }
  return l
}
// A*: a heurística é a distância em linha reta vezes o menor peso.
function anda (o, d, peso, fora) {
  const { X, Y, de, ate, cl, comp, ini, viz } = malha, N = X.length, g = new Float64Array(N).fill(Infinity), via = new Int32Array(N).fill(-1), feito = new Uint8Array(N), menor = Math.min(...peso)
  const h = (n) => Math.hypot((Y[n] - Y[d]) * KY, (X[n] - X[d]) * KX) / 1e5 * menor
  const q = [], poe = (f, n) => { let i = q.length; q.push([f, n]); while (i) { const p = (i - 1) >> 1; if (q[p][0] <= f) break; q[i] = q[p]; i = p } q[i] = [f, n] }
  const tira = () => { const t = q[0], u = q.pop(); if (q.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= q.length) break; if (c + 1 < q.length && q[c + 1][0] < q[c][0]) c++; if (q[c][0] >= u[0]) break; q[i] = q[c]; i = c } q[i] = u } return t[1] }
  g[o] = 0; poe(h(o), o)
  while (q.length) {
    const n = tira(); if (n === d) break; if (feito[n]) continue; feito[n] = 1
    for (let i = ini[n]; i < ini[n + 1]; i++) {
      const k = viz[i], w = peso[cl[k]]; if (!w || fora[k]) continue
      const v = de[k] === n ? ate[k] : de[k], c = g[n] + comp[k] * w
      if (c < g[v]) { g[v] = c; via[v] = k; poe(c + h(v), v) }
    }
  }
  if (o !== d && via[d] < 0) return null
  const l = []; for (let n = d; n !== o;) { const k = via[n]; l.push([k, de[k] === n]); n = de[k] === n ? ate[k] : de[k] }
  return l.reverse() // [trecho, andado ao contrário]
}
// O cruzamento usável mais perto. De carro, uma ruela solta não pode virar o começo da rota: por isso a lista de candidatos.
function perto (p, peso, fora) {
  const { X, Y, cl, ini, viz } = malha, y = p[0] * 1e5, x = p[1] * 1e5, l = []
  for (let n = 0; n < X.length; n++) {
    const d = Math.hypot((Y[n] - y) * KY, (X[n] - x) * KX) / 1e5; if (l.length === 6 && d >= l[5][0]) continue
    let sim = false; for (let i = ini[n]; i < ini[n + 1] && !sim; i++) sim = !!peso[cl[viz[i]]] && !fora[viz[i]]
    if (sim) { l.push([d, n]); l.sort((a, b) => a[0] - b[0]); l.length = Math.min(l.length, 6) }
  }
  return l
}
function enxuga (p, tol) { // Douglas-Peucker, em metros
  const fica = new Uint8Array(p.length); fica[0] = fica[p.length - 1] = 1; const f = [[0, p.length - 1]]
  while (f.length) {
    const [a, b] = f.pop(), u = (p[b][1] - p[a][1]) * KX, v = (p[b][0] - p[a][0]) * KY; let m = 0, j = -1
    for (let i = a + 1; i < b; i++) { const x = (p[i][1] - p[a][1]) * KX, y = (p[i][0] - p[a][0]) * KY, t = Math.max(0, Math.min(1, (x * u + y * v) / (u * u + v * v || 1))), d = Math.hypot(x - t * u, y - t * v); if (d > m) { m = d; j = i } }
    if (m > tol) { fica[j] = 1; f.push([a, j], [j, b]) }
  }
  return p.filter((_, i) => fica[i])
}

// de, ate: [lat, lon]. tipo: terra ou pe. evitar: [{ n, pts }].
// Devolve { pts, desviou: [nomes], dentro: [nomes] }: do que o caminho desviou, e as áreas liberadas porque a saída ou a chegada fica nelas.
export async function busca (de, ate, tipo, evitar) {
  if (!cobre(de) || !cobre(ate)) throw new Error('A busca só conhece as ruas de Salvador e arredores. Fora daí, desenhe a linha à mão.')
  await pegaMalha()
  const peso = PESO[tipo] || PESO.terra, noMeio = (a) => [de, ate].some((g) => dentro(a.pts, g[0], g[1])), valem = evitar.filter((a) => !noMeio(a))
  const marcas = valem.map((a) => presos(a.pts)), livre = new Uint8Array(malha.de.length), fora = livre.slice(); marcas.forEach((l) => l.forEach((k) => { fora[k] = 1 }))
  const vai = (f) => {
    const a = perto(de, peso, f), b = perto(ate, peso, f)
    if (!a.length || !b.length || a[0][0] > 1500 || b[0][0] > 1500) throw new Error(`Não há rua perto ${!a.length || a[0]?.[0] > 1500 ? 'da saída' : 'da chegada'}. Escolha um ponto em terra firme, mais perto de uma rua.`)
    for (const [, o] of a) for (const [, d] of b) { const l = anda(o, d, peso, f); if (l) return { o, l } }
    return null
  }
  const r = vai(fora)
  if (!r) throw new Error(valem.length && vai(livre) ? 'Não há caminho sem passar pelas áreas a evitar. Diminua uma delas ou desligue o desvio.' : 'Não há caminho pelas ruas entre esses dois pontos. Se há mar no meio, escolha Pelo mar.')
  const semDesvio = valem.length ? new Set(vai(livre)?.l.map((t) => t[0])) : null
  const { X, Y, de: A, ate: B, m } = malha, p = [de, [Y[r.o] / 1e5, X[r.o] / 1e5]]
  for (const [k, volta] of r.l) { // volta: chega em A[k]
    const meio = []; for (let i = 0; i < m[k].length; i += 2) meio.push([m[k][i] / 1e5, m[k][i + 1] / 1e5])
    p.push(...(volta ? meio.reverse() : meio)); const f = volta ? A[k] : B[k]; p.push([Y[f] / 1e5, X[f] / 1e5])
  }
  p.push(ate)
  let tol = 6, s = enxuga(p, tol); while (s.length > 220) s = enxuga(p, tol *= 1.4)
  return { pts: s.map((q) => [+q[0].toFixed(5), +q[1].toFixed(5)]), desviou: valem.filter((_, i) => marcas[i].some((k) => semDesvio.has(k))).map((a) => a.n), dentro: evitar.filter(noMeio).map((a) => a.n) }
}
