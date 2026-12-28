// Trajeto entre dois lugares do livro (painel ao lado da cena): junta as rotas guardadas no mapa e calcula distância, tempo e por onde passa.
// Só contas, sem tela e sem rede. Conferir com: node scripts/trajeto-confere.mjs
// Distâncias em km. Posições em [lat, lon].
const KY = 110.6, kx = (la) => 111.32 * Math.cos(la * Math.PI / 180)
export const dist = (a, b) => Math.hypot((a[0] - b[0]) * KY, (a[1] - b[1]) * kx((a[0] + b[0]) / 2))
export const compr = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]); return s }
const PERTO = 0.8 // até aqui da linha, o lugar conta como atendido pela rota
const EMENDA = 0.25 // duas rotas se encontram se passam a esta distância uma da outra

// km de cada ponto da linha, desde o começo
const acum = (p) => { const k = [0]; for (let i = 1; i < p.length; i++) k.push(k[i - 1] + dist(p[i - 1], p[i])); return k }
// o ponto da linha mais perto de g: { d: distância até ele, k: km desde o começo }
function acha (r, g) {
  let m = { d: Infinity, k: 0 }
  for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1], b = r.pts[i], c = kx(a[0]), u = (b[1] - a[1]) * c, v = (b[0] - a[0]) * KY, x = (g[1] - a[1]) * c, y = (g[0] - a[0]) * KY
    const t = Math.max(0, Math.min(1, (x * u + y * v) / (u * u + v * v || 1))), d = Math.hypot(x - t * u, y - t * v)
    if (d < m.d - 1e-9) m = { d, k: r.ac[i - 1] + t * (r.ac[i] - r.ac[i - 1]) }
  }
  return m
}
// o mesmo para um lugar do livro: se ele tem contorno e a linha entra nele, conta como na rota, no ponto de dentro mais perto do centro
function achaLugar (r, g, area) {
  const m = acha(r, g); if (m.d <= PERTO || !(area?.length > 2)) return m
  let b = null; r.pts.forEach((p, i) => { if (dentro(area, p)) { const d = dist(p, g); if (!b || d < b.d) b = { d, k: r.ac[i] } } })
  return b ? { d: 0, k: b.k } : m
}
// o pedaço da linha entre dois km, no sentido em que se anda
function corta (r, k1, k2) {
  const a = Math.min(k1, k2), b = Math.max(k1, k2), em = (k) => { let i = r.ac.findIndex((x) => x >= k); if (i <= 0) return r.pts[i ? r.pts.length - 1 : 0]; const t = (k - r.ac[i - 1]) / (r.ac[i] - r.ac[i - 1] || 1), p = r.pts[i - 1], q = r.pts[i]; return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])] }
  const l = [em(a), ...r.pts.filter((_, i) => r.ac[i] > a && r.ac[i] < b), em(b)]
  return k1 > k2 ? l.reverse() : l
}
export const dentro = (a, [y, x]) => { let d = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if (a[i][0] > y !== a[j][0] > y && x < (a[j][1] - a[i][1]) * (y - a[i][0]) / (a[j][0] - a[i][0]) + a[i][1]) d = !d; return d }

// lugares: [{ id, em, n, area }]; pos: { id: [lat, lon] }. Quem não tem ponto usa o do lugar que o contém.
export function sobe (lugares, i) { const l = []; for (let f = lugares.find((x) => x.id === i); f && !l.includes(f.id); f = lugares.find((x) => x.id === f.em)) l.push(f.id); return l }
export const ponto = (lugares, pos, i) => { const k = sobe(lugares, i).find((x) => pos[x]); return k ? pos[k] : null }

// Onde o lugar fica na rota, em km, ou null se ela não o atende. Vale a ponta ligada ao próprio lugar, a algo dentro dele ou a quem o contém, e depois a proximidade.
function naRota (r, i, lugares, pos) {
  const meus = sobe(lugares, i), fim = r.ac.at(-1)
  if (r.de === i) return 0
  if (r.ate === i) return fim
  const g = ponto(lugares, pos, i)
  if (g) { const m = achaLugar(r, g, lugares.find((x) => x.id === i)?.area); if (m.d <= PERTO) return m.k }
  for (const [e, k] of [[r.de, 0], [r.ate, fim]]) if (e && (!pos[i] && meus.includes(e) || sobe(lugares, e).includes(i))) return k
  return null
}

// Caminhos possíveis pelas rotas guardadas: { trechos: [{ id, n, tipo, d, km }], km, pts }, do mais curto ao mais longo.
// Quando nenhuma rota sozinha serve tão bem, tenta emendar duas que se encontram.
export function caminhos (de, ate, { lugares, pos, rotas }) {
  if (!de || !ate || sobe(lugares, de).includes(ate) || sobe(lugares, ate).includes(de)) return []
  const R = rotas.filter((r) => r.pts?.length > 1).map((r) => { const x = { ...r, ac: acum(r.pts) }; return { r: x, a: naRota(x, de, lugares, pos), b: naRota(x, ate, lugares, pos) } })
  const trecho = (r, k1, k2) => ({ id: r.id, n: r.n || 'Rota sem nome', tipo: r.tipo || 'terra', d: r.d || '', km: Math.abs(k1 - k2), pts: corta(r, k1, k2) })
  const l = [], poe = (t) => { t = t.filter((x) => x.km > 0.05); const km = t.reduce((s, x) => s + x.km, 0); if (km > 0.05) l.push({ trechos: t.map(({ pts, ...x }) => x), km, pts: t.flatMap((x) => x.pts) }) }
  for (const { r, a, b } of R) if (a != null && b != null) poe([trecho(r, a, b)])
  for (const p of R) for (const q of R) {
    if (p === q || p.a == null || p.b != null || q.b == null || q.a != null) continue
    let m = null
    for (let i = 0; i < p.r.pts.length; i++) for (let j = 0; j < q.r.pts.length; j++) {
      const s = Math.abs(p.a - p.r.ac[i]) + Math.abs(q.r.ac[j] - q.b)
      if ((!m || s < m.s) && dist(p.r.pts[i], q.r.pts[j]) <= EMENDA) m = { s, i, j }
    }
    if (m) poe([trecho(p.r, p.a, p.r.ac[m.i]), trecho(q.r, q.r.ac[m.j], q.b)])
  }
  l.sort((x, y) => x.km - y.km || x.trechos.length - y.trechos.length)
  return l.filter((x, i) => x.km <= l[0].km * 2.5 && l.findIndex((y) => y.trechos.map((t) => t.id).join() === x.trechos.map((t) => t.id).join()) === i).slice(0, 3)
}

// Lugares do livro à beira do caminho, na ordem em que aparecem, sem os dois das pontas nem o que está dentro deles ou os contém.
export function passaPor (pts, de, ate, { lugares, pos }) {
  const r = { pts, ac: acum(pts) }, fora = (i) => [de, ate].some((e) => e && (sobe(lugares, i).includes(e) || sobe(lugares, e).includes(i)))
  return lugares.filter((f) => pos[f.id] && !fora(f.id)).map((f) => ({ id: f.id, ...achaLugar(r, pos[f.id], f.area) })).filter((x) => x.d <= PERTO && x.k > 0.05 && x.k < r.ac.at(-1) - 0.05).sort((x, y) => x.k - y.k).map((x) => x.id)
}
// Áreas a evitar que o caminho atravessa.
export function atravessa (pts, evitar) {
  return evitar.filter((e) => e.pts?.length > 2 && pts.some((p, i) => { const a = pts[i - 1] || p, n = Math.max(1, Math.ceil(dist(a, p) / 0.05)); for (let k = 0; k <= n; k++) if (dentro(e.pts, [a[0] + (p[0] - a[0]) * k / n, a[1] + (p[1] - a[1]) * k / n])) return true; return false })).map((e) => e.n || 'Área sem nome')
}

// Ritmos em km/h: v carro ou caminhão, c a cavalo, p a pé, b barco. Cada projeto pode mudar os seus (D.ritmo).
export const RITMO = { v: 30, c: 6, p: 4, b: 12 }
export const MODO = { v: 'Carro ou caminhão', c: 'A cavalo', p: 'A pé', b: 'De barco' }
export function dura (h) { const m = Math.round(h * 12) * 5; if (m < 5) return 'menos de 5 min'; const a = Math.floor(m / 60), b = m % 60; return a ? `${a}h${b ? String(b).padStart(2, '0') : ''}` : `${b} min` }
// [[modo, tempo]]: por terra, os três; se há um trecho só a pé, só a pé; o que é mar vai sempre de barco e soma.
export function tempos (trechos, ritmo) {
  const v = (k) => +ritmo?.[k] > 0 ? +ritmo[k] : RITMO[k], mar = trechos.filter((t) => t.tipo === 'mar').reduce((s, t) => s + t.km, 0), terra = trechos.reduce((s, t) => s + t.km, 0) - mar
  if (terra < 0.05) return [[MODO.b, dura(mar / v('b'))]]
  return (trechos.some((t) => t.tipo === 'pe') ? ['p'] : ['v', 'c', 'p']).map((k) => [MODO[k] + (mar ? ' e barco' : ''), dura(terra / v(k) + mar / v('b'))])
}
