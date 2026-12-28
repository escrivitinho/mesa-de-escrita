// Compêndio > Lugares > Mapa de Salvador. Desenha em canvas os dados de public/mapa/ (OpenStreetMap, gerados por scripts/mapa/)
// e põe por cima os lugares das fichas. Sem a chave do Google (src/google.js), nada é pedido a serviço externo de mapas.
// Com a chave, o fundo é o Google Maps, com pesquisa de lugares; os alfinetes e o painel são os mesmos.
// Onde fica cada lugar: f.geo = [lat, lon] se foi posto à mão, 0 se foi tirado do mapa; f.gid se foi escolhido no Google;
// f.area é o contorno de uma região: o lugar vira área com nome, e os alfinetes de dentro aparecem nela.
// D.rotas são caminhos entre dois lugares: { id, n, tipo: terra | pe | mar, de, ate, d, pts: [[lat, lon]], osm: 1 se seguem ruas do OpenStreetMap }.
// D.evitar são áreas por onde a busca de caminho (src/caminho.js) não passa: { id, n, pts: [[lat, lon]] }.
// Sem ponto nem contorno, vale o nome de um bairro, só em projeto que se passa em Salvador. Posição vinda de f.gid só aparece no mapa do Google.
import { busca as buscaCaminho, cobre } from './caminho.js'
const VERSAO_DADOS = 1
const KX = 111320 * Math.cos(12.9 * Math.PI / 180), KY = 110600
const mx = (lon) => (lon + 38.5) * KX, my = (lat) => -(lat + 12.9) * KY
const paraGeo = (x, y) => [+(-y / KY - 12.9).toFixed(5), +(x / KX - 38.5).toFixed(5)]
const LIM = { x0: mx(-38.80), x1: mx(-38.25), y0: my(-12.65), y1: my(-13.15) }
const CIDADE = { x0: mx(-38.565), x1: mx(-38.30), y0: my(-12.775), y1: my(-13.025) }
const KMIN = 0.012, KMAX = 3, CEL = 2500
const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')

function decodifica (s) {
  const o = []; let i = 0, a = 0, b = 0
  const n = () => { let r = 0, d = 0, c; do { c = s.charCodeAt(i++) - 63; r |= (c & 31) << d; d += 5 } while (c >= 32); return r & 1 ? ~(r >> 1) : r >> 1 }
  while (i < s.length) { a += n(); b += n(); o.push(mx(b / 1e5), my(a / 1e5)) }
  return o
}
function traca (p, pts, fecha) { p.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); if (fecha) p.closePath() }
function area (l) { const p = new Path2D(); for (const an of l) for (const s of an) traca(p, decodifica(s), true); return p }
function risco (l) { const p = new Path2D(); for (const s of l) traca(p, decodifica(s)); return p }
// As vias ficam em quadras de 2,5 km: só se desenha o que está à vista.
function quadras (vias) {
  const q = new Map()
  for (const [nome, l] of vias) for (const s of l) {
    const pts = decodifica(s); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
    for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]) }
    const k = Math.floor((x0 + x1) / 2 / CEL) + ',' + Math.floor((y0 + y1) / 2 / CEL)
    let c = q.get(k); if (!c) q.set(k, c = { p: new Path2D(), x0, x1, y0, y1, n: [] })
    c.x0 = Math.min(c.x0, x0); c.x1 = Math.max(c.x1, x1); c.y0 = Math.min(c.y0, y0); c.y1 = Math.max(c.y1, y1)
    traca(c.p, pts); if (nome) c.n.push([nome, pts])
  }
  return [...q.values()]
}

let base, ruas, pBase, pRuas, vista = null, desmonta = null
async function baixa (n) { const r = await fetch(`/mapa/${n}.json?v=${VERSAO_DADOS}`); if (!r.ok) throw new Error('mapa ' + r.status); return r.json() }
const pegaBase = () => pBase ||= baixa('salvador').then((d) => {
  base = { mar: area(d.mar), agua: area(d.agua), verde: area(d.verde), areia: area(d.areia), rio: risco(d.rio), trilho: risco(d.trilho), lim: risco(d.lim), v1: quadras(d.v1), v2: quadras(d.v2), v3: quadras(d.v3), bairros: d.bairros.map(([n, la, lo, nv]) => ({ n, x: mx(lo), y: my(la), geo: [la, lo], nv })), nomes: new Map(), pontos: new Map() }
  for (const b of [...base.bairros].reverse()) base.nomes.set(norm(b.n), b.geo)
  for (const [ns, la, lo] of d.pontos) for (const n of ns.split('|')) base.pontos.set(norm(n), [la, lo])
}).catch((e) => { pBase = null; throw e })
const pegaRuas = () => pRuas ||= baixa('ruas').then((d) => { ruas = { t: quadras(d.t), r: quadras(d.r) } }).catch(() => { setTimeout(() => { pRuas = null }, 15000) })

// Procura o lugar pelo nome e pelas formas que aparecem no texto. O que está dentro de outro só vale para pontos conhecidos:
// um “Garcia” dentro de uma casa não é o bairro do Garcia.
function peloNome (l) {
  for (const n of [l.n, ...(l.al || '').split(',')]) {
    const k = norm(n); if (!k) continue
    const c = k.replace(/^(vila|bairro|comunidade|largo) (de |do |da |dos |das )?/, '')
    const g = base.pontos.get(k) || (!l.em && (base.nomes.get(k) || base.nomes.get(c)))
    if (g) return g
  }
  return null
}

// Para o painel Trajeto (src/trajeto.js): onde fica cada lugar, sem abrir o mapa. O que foi escolhido no Google fica de fora, porque a posição dele não sai do mapa do Google.
export async function posicoes (lugares, ssa) {
  if (ssa) await pegaBase()
  const o = {}; for (const l of lugares) { const g = Array.isArray(l.geo) ? l.geo : l.area?.length > 2 ? centro(l.area) : l.geo === 0 || l.gid || !ssa ? null : peloNome(l); if (g) o[l.id] = g }
  return o
}
export { buscaCaminho, cobre }

// O mapa do Google é um só e muda de lugar na página: cada mapa criado conta no limite da chave, e a tela é refeita a cada mudança.
let gm = null
// O desenho do Google sai com as cores do tema. Limpo, ficam só ruas, água, verde e, por exigência do Google, a marca e os créditos:
// sem nomes, comércios, transporte nem limites. O Google só aceita esses estilos em mapa RASTER, sem mapId.
function estilos (el, nomes) {
  const s = document.createElement('i'), c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); el.append(s)
  const h = (v) => { s.style.color = v; c.fillStyle = getComputedStyle(s).color; c.fillRect(0, 0, 1, 1); return '#' + [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map((n) => n.toString(16).padStart(2, '0')).join('') }
  const m = (k, p) => h(`color-mix(in srgb,${k} ${p}%,var(--card))`), e = !claro(el)
  const pinta = (featureType, k, elementType = 'geometry') => ({ featureType, elementType, stylers: [{ color: k }] }), some = (featureType, elementType = 'all') => ({ featureType, elementType, stylers: [{ visibility: 'off' }] })
  const l = [pinta('all', h('var(--card)')), pinta('water', m(e ? '#3f7f94' : '#7fb2c0', e ? 34 : 46)), pinta('poi.park', m('#7c9a4c', e ? 20 : 24)), pinta('landscape.natural', m('#7c9a4c', e ? 8 : 10)),
    pinta('road.local', m('var(--ink)', e ? 20 : 17)), pinta('road.arterial', m('var(--ink)', e ? 30 : 26)), pinta('road.highway', m('var(--ink)', e ? 46 : 42)), some('road', 'geometry.stroke')]
  if (nomes) l.push(pinta('all', h('var(--mut)'), 'labels.text.fill'), pinta('all', h('var(--card)'), 'labels.text.stroke'))
  else l.push(some('all', 'labels'), some('transit'), some('administrative'))
  s.remove(); return l
}
async function pegaGoogle (g, el, centro) {
  await g.carrega()
  if (gm) return gm
  const { Map: Mapa, OverlayView } = google.maps, div = document.createElement('div'), camada = document.createElement('div')
  div.className = 'mps-g'; camada.className = 'mps-p'
  gm = { div, camada, novo: true, proj: null, ouve: {} }
  const m = gm.map = new Mapa(div, { center: centro, zoom: 12, backgroundColor: getComputedStyle(el).backgroundColor, styles: estilos(el, g.nomes()), renderingType: 'RASTER', disableDefaultUI: true, scaleControl: true, gestureHandling: 'greedy', maxZoom: 21 }), eu = gm
  class Alfinetes extends OverlayView {
    onAdd () { this.getPanes().overlayMouseTarget.append(camada); eu.proj = this.getProjection() }
    draw () { eu.proj = this.getProjection(); eu.ouve.desenha?.() }
    onRemove () { camada.remove() }
  }
  gm.solta = (b) => OverlayView.preventMapHitsFrom(b); gm.gestos = (b) => OverlayView.preventMapHitsAndGesturesFrom(b)
  new Alfinetes().setMap(m)
  m.addListener('bounds_changed', () => eu.ouve.desenha?.())
  m.addListener('click', (e) => eu.ouve.clique?.(e))
  return gm
}
const claro = (el) => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), s = document.createElement('i'); s.style.color = 'var(--card)'; el.append(s); c.fillStyle = getComputedStyle(s).color; s.remove(); c.fillRect(0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data; return r * .3 + g * .59 + b * .11 >= 128 }
// a pesquisa aberta sobrevive ao redesenho da tela
// linha em edição: { id, pts: [[lat, lon]], sel }; o contorno de um lugar é fechado, e o de uma rota é aberto e leva os campos em des.rota;
// des.toque diz qual ponta da rota (de ou ate) espera um toque no mapa; des.evita é uma área a evitar, fechada como um contorno
let des = null
const centro = (a) => { let x = 0, y = 0, s = 0; a.forEach((p, i) => { const q = a[(i + 1) % a.length], c = p[1] * q[0] - q[1] * p[0]; s += c; x += (p[1] + q[1]) * c; y += (p[0] + q[0]) * c }); return Math.abs(s) > 1e-12 ? [y / 3 / s, x / 3 / s] : a[0] }
const dentro = (a, [la, lo]) => { let d = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if (a[i][0] > la !== a[j][0] > la && lo < (a[j][1] - a[i][1]) * (la - a[i][0]) / (a[j][0] - a[i][0]) + a[i][1]) d = !d; return d }
const tamanho = (a) => { let s = 0; a.forEach((p, i) => { const q = a[(i + 1) % a.length]; s += p[1] * q[0] - q[1] * p[0] }); return Math.abs(s) }
const TIPOS = [['terra', 'Por terra'], ['pe', 'A pé'], ['mar', 'Pelo mar']]
const tipoN = (r) => (TIPOS.find((t) => t[0] === r.tipo) || TIPOS[0])[1]
const kms = (a) => { let s = 0; for (let i = 1; i < a.length; i++) s += Math.hypot((a[i][0] - a[i - 1][0]) * KY, (a[i][1] - a[i - 1][1]) * 111320 * Math.cos(a[i][0] * Math.PI / 180)); return (s / 1000).toLocaleString('pt-BR', { maximumFractionDigits: s < 1e4 ? 1 : 0 }) + ' km' }
let busca = { de: '', q: '', r: null, erro: '', vai: false }

export async function montar (el, o) {
  desmonta?.(); desmonta = null
  let G = null, recusa = null
  if (o.g?.ligado()) {
    if (!gm) el.innerHTML = '<p class="m" role="status" style="padding:16px">Abrindo o Google Maps…</p>'
    try { G = await pegaGoogle(o.g, el, { lat: -12.9, lng: -38.43 }) } catch (e) { recusa = e }
    if (!el.isConnected) return
    if (G && o.g.recusou) { G = null; recusa = new Error(o.g.recusou) }
    if (!G && !o.ssa) { // o mapa da Mesa só tem Salvador
      el.innerHTML = `<div style="padding:16px"><p class="m">${esc(recusa.message)}</p><div class="row">${recusa.recarrega ? '<button data-m="recarrega">Recarregar</button>' : '<button data-m="denovo">Tentar de novo</button>'}<button data-m="config">Ajustes do Google Maps</button></div></div>`
      el.onclick = (e) => ({ recarrega: () => location.reload(), denovo: () => montar(el, o), config: () => o.config() })[e.target.closest('[data-m]')?.dataset.m]?.()
      return
    }
  }
  if (!base && o.ssa) {
    el.innerHTML = '<p class="m" role="status" style="padding:16px">Abrindo o mapa…</p>'
    try { await pegaBase() } catch (e) {
      if (!el.isConnected) return
      el.innerHTML = '<div style="padding:16px"><p class="m">O mapa não abriu. Na primeira vez ele precisa de internet.</p><button data-m="denovo">Tentar de novo</button></div>'
      el.querySelector('button').onclick = () => montar(el, o); return
    }
  }
  if (!el.isConnected) return
  const U = o.U, L = o.lugares.map((l) => {
    const doG = G && l.gid && o.g.guardado(l.gid), mao = Array.isArray(l.geo), area = l.area?.length > 2 ? l.area : null, g = area ? centro(area) : doG || (mao ? l.geo : l.geo === 0 || G && l.gid || !o.ssa ? null : peloNome(l))
    return { ...l, area, g, auto: !!g && !mao && !doG && !area, busca: !!G && !!l.gid && !doG && !area, x: g && mx(g[1]), y: g && my(g[0]) }
  })
  const por = (i) => L.find((l) => l.id === i), pai = (l) => l.em && por(l.em), onde = (l) => { for (let p = l, n = 0; p && n < 4; p = pai(p), n++) if (p.g) return p; return null }
  if (U.ms && !por(U.ms)) U.ms = ''
  if (U.mpo && !por(U.mpo)) U.mpo = ''
  const R = o.rotas || [], E = o.evitar || [], rota = (i) => R.find((r) => r.id === i)
  if (U.mr && !rota(U.mr)) U.mr = ''
  if (!U.mar || !(des?.rota || des?.evita || por(U.mar))) { U.mar = ''; des = null }
  el.innerHTML = `<div class="mps-m"><div class="mps-t" tabindex="0" role="group" aria-label="Mapa. Setas movem, mais e menos aproximam e afastam.">${G ? '' : '<canvas></canvas><div class="mps-p"></div>'}</div>
   <div class="mps-z">${G ? `<button data-m="sat" class="mps-s" aria-pressed="${!!G.sat}">Satélite</button><button data-m="nomes" class="mps-s" aria-pressed="${o.g.nomes()}" title="Mostrar ou esconder os nomes e os lugares do Google">Nomes</button>` : ''}<button data-m="mais" aria-label="Aproximar" title="Aproximar">+</button><button data-m="menos" aria-label="Afastar" title="Afastar">−</button><button data-m="cidade" aria-label="${G ? 'Ver todos os lugares' : 'Ver a cidade inteira'}" title="${G ? 'Ver todos os lugares' : 'Ver a cidade inteira'}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button></div>
   ${G ? '' : `<div class="mps-e" aria-hidden="true"><i></i><span></span></div>
   <a class="mps-o" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>`}<div class="mps-b" role="status" hidden></div></div><div class="mps-l"></div>`
  const quadro = el.querySelector('.mps-t'), cv = el.querySelector('canvas'), cx = cv?.getContext('2d'), camada = G ? G.camada : el.querySelector('.mps-p'), lado = el.querySelector('.mps-l'), faixa = el.querySelector('.mps-b')
  let W = 0, H = 0, cor = null, raf = 0
  if (G) { camada.replaceChildren(); quadro.append(G.div); G.pol?.forEach((p) => p.setMap(null)); G.pol = new Map(); G.lin?.forEach((p) => p.setMap(null)); G.lin = new Map() }
  const X = (x) => (x - vista.x) * vista.k + W / 2, Y = (y) => (y - vista.y) * vista.k + H / 2
  const limita = () => { vista.k = Math.min(KMAX, Math.max(KMIN, vista.k)); vista.x = Math.min(LIM.x1, Math.max(LIM.x0, vista.x)); vista.y = Math.min(LIM.y1, Math.max(LIM.y0, vista.y)) }
  const enquadra = (b) => { vista = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, k: Math.min(W / (b.x1 - b.x0), H / (b.y1 - b.y0)) }; limita() }
  const zoom = (f, px = W / 2, py = H / 2) => { const a = vista.x + (px - W / 2) / vista.k, b = vista.y + (py - H / 2) / vista.k; vista.k *= f; limita(); vista.x = a - (px - W / 2) / vista.k; vista.y = b - (py - H / 2) / vista.k; limita(); pede() }
  const pede = () => { raf ||= requestAnimationFrame(() => { raf = 0; if (el.isConnected) { G ? (regioesG(), rotasG(), alfinetes()) : desenha(); alcas() } }) }

  // As cores saem do tema em uso.
  function cores () {
    const s = document.createElement('i'); el.append(s)
    const v = (c) => { s.style.color = c; return getComputedStyle(s).color }, m = (c, p) => v(`color-mix(in srgb,${c} ${p}%,var(--card))`)
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = v('var(--card)'); cx.fillRect(0, 0, 1, 1); const [r, g, b] = cx.getImageData(0, 0, 1, 1).data, esc_ = r * .3 + g * .59 + b * .11 < 128
    cor = { terra: v('var(--card)'), mar: m(esc_ ? '#3f7f94' : '#7fb2c0', esc_ ? 34 : 46), verde: m('#7c9a4c', esc_ ? 20 : 24), areia: m('#dcb56a', esc_ ? 26 : 42), v1: m('var(--ink)', esc_ ? 52 : 48), v2: m('var(--ink)', esc_ ? 40 : 36), v3: m('var(--ink)', esc_ ? 30 : 26), r: m('var(--ink)', esc_ ? 20 : 17), lim: m('var(--ink)', 45), txt: v('var(--mut)'), tin: v('var(--ink)'), agua: m(esc_ ? '#8cc4d4' : '#2f6878', 75), fonte: getComputedStyle(el).fontFamily }
    s.remove()
  }

  function desenha () {
    const d = devicePixelRatio || 1, k = vista.k
    if (k > .045 && !ruas) pegaRuas().then(() => { if (ruas && el.isConnected) pede() })
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = cor.terra; cx.fillRect(0, 0, cv.width, cv.height)
    cx.setTransform(d * k, 0, 0, d * k, d * (W / 2 - vista.x * k), d * (H / 2 - vista.y * k)); cx.lineJoin = cx.lineCap = 'round'
    const vx0 = vista.x - W / 2 / k, vx1 = vista.x + W / 2 / k, vy0 = vista.y - H / 2 / k, vy1 = vista.y + H / 2 / k
    const vis = (q) => q.filter((c) => c.x1 > vx0 && c.x0 < vx1 && c.y1 > vy0 && c.y0 < vy1)
    const pinta = (p, c) => { cx.fillStyle = c; cx.fill(p, 'evenodd') }, linha = (p, c, w) => { cx.strokeStyle = c; cx.lineWidth = w / k; cx.stroke(p) }
    const via = (q, c, w) => { for (const x of vis(q)) linha(x.p, c, w) }
    pinta(base.verde, cor.verde); pinta(base.areia, cor.areia); pinta(base.mar, cor.mar); linha(base.rio, cor.mar, Math.min(5, .8 + k * 12)); pinta(base.agua, cor.mar)
    const e = Math.min(1, Math.max(0, Math.log2(k / .02) / 6)), g = (a, b) => a + (b - a) * e
    if (ruas && k > .045) via(ruas.r, cor.r, Math.max(.6, k * 7))
    if (ruas && k > .03) via(ruas.t, cor.v3, Math.max(.7, k * 9))
    if (k > .017) via(base.v3, cor.v3, Math.max(g(.8, 4), k * 10))
    via(base.v2, cor.v2, Math.max(g(1.1, 5), k * 12)); via(base.v1, cor.v1, Math.max(g(1.7, 6), k * 14))
    if (k > .03) { cx.setLineDash([5 / k, 4 / k]); linha(base.trilho, cor.lim, 1); cx.setLineDash([]) }
    cx.setLineDash([2 / k, 5 / k]); linha(base.lim, cor.lim, 1.2); cx.setLineDash([])
    for (const r of regioes()) {
      cx.beginPath(); r.pts.forEach((p, i) => cx[i ? 'lineTo' : 'moveTo'](mx(p[1]), my(p[0]))); cx.closePath()
      cx.globalAlpha = r.forte ? .26 : .15; cx.fillStyle = r.cor; cx.fill(); cx.globalAlpha = 1; cx.strokeStyle = r.cor; cx.lineWidth = (r.forte ? 3 : 2) / k; if (r.evita && !r.forte) cx.setLineDash([6 / k, 5 / k]); cx.stroke(); cx.setLineDash([])
    }
    for (const r of rotas()) {
      cx.beginPath(); r.pts.forEach((p, i) => cx[i ? 'lineTo' : 'moveTo'](mx(p[1]), my(p[0]))); cx.globalAlpha = r.fraca ? .28 : 1
      cx.strokeStyle = cor.terra; cx.lineWidth = (r.forte ? 12 : r.fraca ? 4 : 6) / k; cx.stroke()
      cx.setLineDash(TRACO[r.tipo]?.map((n) => n * (r.forte ? 1.6 : 1) / k) || []); cx.strokeStyle = r.cor; cx.lineWidth = (r.forte ? 7 : r.fraca ? 2 : 3) / k; cx.stroke(); cx.setLineDash([]); cx.globalAlpha = 1
      if (r.forte && !r.ajusta) for (const p of [r.pts[0], r.pts.at(-1)]) { cx.beginPath(); cx.arc(mx(p[1]), my(p[0]), 7 / k, 0, 7); cx.fillStyle = cor.terra; cx.fill(); cx.lineWidth = 4 / k; cx.strokeStyle = r.cor; cx.stroke() }
    }
    cx.setTransform(d, 0, 0, d, 0, 0); cx.textAlign = 'center'; cx.textBaseline = 'middle'
    const cheio = alfinetes(), bate = (r) => cheio.some((c) => r[0] < c[2] && r[2] > c[0] && r[1] < c[3] && r[3] > c[1])
    const escreve = (t, x, y, c, f, gira) => { cx.font = f; cx.save(); cx.translate(x, y); if (gira) cx.rotate(gira); cx.lineWidth = 3.5; cx.strokeStyle = cor.terra; cx.globalAlpha = .85; if (c !== cor.agua) cx.strokeText(t, 0, 0); cx.globalAlpha = 1; cx.fillStyle = c; cx.fillText(t, 0, 0); cx.restore() }
    for (const [t, lo, la, k0] of [['Baía de Todos os Santos', -38.548, -12.915, 0], ['Oceano Atlântico', -38.40, -13.05, 0], ['Baía de Aratu', -38.465, -12.80, .03]]) if (k > k0) { const x = X(mx(lo)), y = Y(my(la)); cx.font = `italic 13px ${cor.fonte}`; const w = cx.measureText(t).width / 2 + 4, r = [x - w, y - 9, x + w, y + 9]; if (r[0] > 0 && r[2] < W && !bate(r)) { escreve(t, x, y, cor.agua, cx.font); cheio.push(r) } }
    for (const b of base.bairros) {
      if (b.nv === 1 && k < .016 || b.nv === 2 && k < .042 || b.nv === 3 && k < .15 || b.nv === 0 && k > .12 || b.n === 'Salvador' && k > .016) continue
      const x = X(b.x), y = Y(b.y); if (x < -60 || x > W + 60 || y < -20 || y > H + 20) continue
      const f = `${b.nv === 0 ? 700 : 500} ${b.nv === 0 ? 13.5 : b.nv === 1 ? 12.5 : 12}px ${cor.fonte}`; cx.font = f
      const w = cx.measureText(b.n).width / 2 + 5, r = [x - w, y - 9, x + w, y + 9]; if (bate(r)) continue
      cheio.push(r); escreve(b.n, x, y, b.nv === 0 ? cor.tin : cor.txt, f)
    }
    if (k > .16) {
      const f = `11.5px ${cor.fonte}`, ja = new Map(); cx.font = f
      for (const q of [base.v1, base.v2, base.v3, ...(ruas && k > .4 ? [ruas.t] : []), ...(ruas && k > .75 ? [ruas.r] : [])]) for (const c of vis(q)) for (const [n, p] of c.n) {
        let m = 0, j = -1
        for (let i = 2; i < p.length; i += 2) { const x = (p[i] + p[i - 2]) / 2, y = (p[i + 1] + p[i - 1]) / 2; if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue; const t = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (t > m) { m = t; j = i } }
        if (j < 0) continue
        const w = cx.measureText(n).width; if (m * k < w * .8) continue
        const x = X((p[j] + p[j - 2]) / 2), y = Y((p[j + 1] + p[j - 1]) / 2), l = ja.get(n) || []; if (l.some((a) => Math.hypot(a[0] - x, a[1] - y) < 380)) continue
        let a = Math.atan2(p[j + 1] - p[j - 1], p[j] - p[j - 2]); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI
        const rw = Math.abs(Math.cos(a)) * w / 2 + 6, rh = Math.abs(Math.sin(a)) * w / 2 + 6, r = [x - rw, y - rh, x + rw, y + rh]; if (bate(r)) continue
        cheio.push(r); l.push([x, y]); ja.set(n, l); escreve(n, x, y, cor.txt, f, a)
      }
    }
    const alvo = 110 / k, p = 10 ** Math.floor(Math.log10(alvo)), v = [5, 2, 1].map((n) => n * p).find((n) => n <= alvo), es = el.querySelector('.mps-e'); es.firstChild.style.width = v * k + 'px'; es.lastChild.textContent = v >= 1000 ? v / 1000 + ' km' : v + ' m'
  }

  // A cor já resolvida: canvas e Google não entendem light-dark().
  const amostra = el.appendChild(document.createElement('i')); amostra.hidden = true
  const tom = (v) => { amostra.style.color = `var(${v})`; return getComputedStyle(amostra).color }

  // Regiões: a que está sendo desenhada aparece com o contorno novo.
  function regioes () {
    const loc = tom('--loc'), pri = tom('--pri')
    const l = L.filter((x) => x.area && x.id !== des?.id).map((x) => ({ id: x.id, pts: x.area, cor: x.id === U.ms ? pri : loc, forte: x.id === U.ms })).sort((a, b) => tamanho(b.pts) - tamanho(a.pts))
    if (des ? des.rota || des.evita : !U.mrx && (U.mr || U.mrs && !U.ms)) for (const x of E) if (x.id !== des?.id) l.push({ id: x.id, pts: x.pts, cor: tom('--warn'), evita: true })
    if (des?.evita) return [...l, { id: des.id, pts: des.pts, cor: tom('--warn'), evita: true, forte: true }]
    return des && !des.rota ? [...l, { id: des.id, pts: des.pts, cor: pri, forte: true }] : l
  }
  // Rotas: a escolhida muda de cor e engrossa, com as pontas marcadas, e as outras ficam apagadas. Pelo mar e a pé, a linha é tracejada.
  const TRACO = { mar: [9, 9], pe: [1, 8] }
  function rotas () {
    if (U.mrx && !des?.rota && !U.mr) return []
    const cor = tom('--rota'), viva = tom('--rota2'), at = des?.rota ? des.id : U.mr
    const l = R.filter((r) => r.id !== des?.id && r.pts?.length > 1).map((r) => ({ id: r.id, pts: r.pts, tipo: r.tipo, cor: r.id === at ? viva : cor, forte: r.id === at, fraca: !!at && r.id !== at || !!des }))
    if (des?.rota) l.push({ id: des.id, pts: des.pts, tipo: des.rota.tipo, cor: viva, forte: true, ajusta: true })
    return l.sort((a, b) => a.forte - b.forte)
  }
  function rotasG () {
    const l = rotas(), fundo = getComputedStyle(el).backgroundColor
    for (const [i, p] of G.lin) if (!l.some((r) => i.startsWith(r.id + '|'))) { p.setMap(null); G.lin.delete(i) }
    l.forEach((r, z) => [0, 1].forEach((c) => {
      const i = r.id + '|' + c; let p = G.lin.get(i); if (!p) G.lin.set(i, p = new google.maps.Polyline({ map: G.map, clickable: false }))
      const k = JSON.stringify([r, z]); if (p._k === k) return; p._k = k
      const op = r.fraca ? .28 : 1, w = r.forte ? 7 : r.fraca ? 2 : 3, t = c && TRACO[r.tipo]?.map((n) => n * (r.forte ? 1.6 : 1)), bola = { path: google.maps.SymbolPath.CIRCLE, scale: 7, fillColor: fundo, fillOpacity: 1, strokeColor: r.cor, strokeOpacity: 1, strokeWeight: 4 }
      p.setOptions({ path: r.pts.map(([lat, lng]) => ({ lat, lng })), strokeColor: c ? r.cor : fundo, strokeWeight: c ? w : w + (r.forte ? 5 : r.fraca ? 2 : 3), strokeOpacity: t ? 0 : op, zIndex: 100 + 2 * z + c,
        icons: [...t ? [{ icon: { path: `M 0,0 0,${t[0]}`, strokeColor: r.cor, strokeOpacity: op, strokeWeight: w, scale: 1 }, offset: '0', repeat: t[0] + t[1] + 'px' }] : [], ...c && r.forte && !r.ajusta ? [{ icon: bola, offset: '0' }, { icon: bola, offset: '100%' }] : []] })
    }))
  }
  // As rotas sob o toque, da mais perto para a mais longe.
  function rotasEm (g) {
    const [x, y] = emTela(g), l = []
    for (const r of rotas()) {
      let m = 1e9; const p = r.pts.map(emTela)
      for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], u = p[i][0] - a, v = p[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); m = Math.min(m, Math.hypot(a + t * u - x, b + t * v - y)) }
      if (m < 13) l.push([m, r.id])
    }
    return l.sort((a, b) => a[0] - b[0]).map((q) => q[1])
  }
  function regioesG () {
    const l = regioes()
    for (const [i, p] of G.pol) if (!l.some((r) => r.id === i)) { p.setMap(null); G.pol.delete(i) }
    l.forEach((r, z) => {
      let p = G.pol.get(r.id)
      if (!p) { G.pol.set(r.id, p = new google.maps.Polygon({ map: G.map })); p.addListener('click', (e) => G.ouve.clique?.(e)) }
      const k = JSON.stringify([r, z]); if (p._k === k) return; p._k = k
      p.setOptions({ paths: r.pts.map(([lat, lng]) => ({ lat, lng })), strokeColor: r.cor, strokeWeight: r.forte ? 3 : 2, fillColor: r.cor, fillOpacity: r.forte ? .26 : .15, zIndex: z })
    })
  }
  // Toque no mapa, fora de um alfinete: escolhe a rota ali ou a menor região que contém o ponto. Onde várias rotas passam juntas, cada toque vai para a seguinte.
  function tocou (g) {
    if (des?.toque) return ponta(des.toque, [+g[0].toFixed(5), +g[1].toFixed(5)])
    if (des) return
    const rs = rotasEm(g).sort(); if (rs.length) { U.mr = rs[(rs.indexOf(U.mr) + 1) % rs.length]; U.ms = ''; painel(); pede(); return }
    if (U.mr) { U.mr = ''; painel(); pede() }
    const r = L.filter((x) => x.area && dentro(x.area, g)).sort((a, b) => tamanho(a.area) - tamanho(b.area))[0]
    if (r && r.id !== U.ms) { U.ms = r.id; painel(); pede() }
  }
  const emTela = (g) => { if (!G) return [X(mx(g[1])), Y(my(g[0]))]; const p = G.proj.fromLatLngToContainerPixel(new google.maps.LatLng(g[0], g[1])); return [p.x, p.y] }
  const emGeo = (a, b) => { if (!G) return paraGeo(vista.x + (a - W / 2) / vista.k, vista.y + (b - H / 2) / vista.k); const p = G.proj.fromContainerPixelToLatLng(new google.maps.Point(a, b)); return [p.lat(), p.lng()] }
  const caixa = (a) => { const p = a.map(emTela), x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)] }

  // Alças da linha: as cheias são os cantos; as pequenas, no meio de cada trecho, viram um canto novo ao arrastar.
  // Uma rota tem muitos cantos: só aparecem os que cabem na tela, e aproximar mostra os outros.
  let vs = [], hs = []
  const minimo = () => des.rota ? 2 : 3
  function quais () {
    const n = des.pts.length, cantos = []
    if (!des.rota) return [...des.pts.map((g, i) => ({ i, g })), ...des.pts.map((g, i) => { const q = des.pts[(i + 1) % n]; return { i: i + 1, g: [(g[0] + q[0]) / 2, (g[1] + q[1]) / 2], meio: true } })]
    const t = des.pts.map(emTela), meios = []; let u = null
    t.forEach((p, i) => {
      const fora = p[0] < -40 || p[0] > W + 40 || p[1] < -40 || p[1] > H + 40, pontas = i === 0 || i === n - 1
      if (!fora && (pontas || i === des.sel || !u || Math.hypot(p[0] - u[0], p[1] - u[1]) > 24 && Math.hypot(p[0] - t[n - 1][0], p[1] - t[n - 1][1]) > 24)) { cantos.push({ i, g: des.pts[i] }); u = p }
      if (i && Math.hypot(p[0] - t[i - 1][0], p[1] - t[i - 1][1]) > 56) meios.push({ i, g: [(des.pts[i][0] + des.pts[i - 1][0]) / 2, (des.pts[i][1] + des.pts[i - 1][1]) / 2], meio: true })
    })
    return [...cantos, ...meios]
  }
  function alcas () {
    if (!des) { vs.forEach((v) => v.remove()); vs = []; return }
    if (G && !G.proj?.fromLatLngToContainerPixel(G.map.getCenter())) return
    hs = quais(); const n = des.pts.length
    while (vs.length > hs.length) vs.pop().remove()
    while (vs.length < hs.length) { const v = document.createElement('button'), k = vs.length; v.onpointerdown = (e) => pega(e, k); v.onkeydown = (e) => tecla(e, k); G?.gestos(v); camada.append(v); vs.push(v) }
    const c0 = G && G.map.getCenter(), a0 = G && G.proj.fromLatLngToContainerPixel(c0), b0 = G && G.proj.fromLatLngToDivPixel(c0), dx = G ? b0.x - a0.x : 0, dy = G ? b0.y - a0.y : 0
    vs.forEach((v, k) => {
      const { i, g, meio } = hs[k], [x, y] = emTela(g)
      v.className = 'mps-v' + (meio ? ' meio' : des.sel === i ? ' on' : ''); v.tabIndex = meio ? -1 : 0; v.setAttribute('aria-label', meio ? 'Criar um canto' : `Canto ${i + 1} de ${n}. Setas movem, Delete apaga.`)
      v.style.transform = `translate(${x + dx}px,${y + dy}px)`
    })
  }
  function pega (e, k) {
    if (e.button) return
    e.preventDefault(); e.stopPropagation()
    const r = quadro.getBoundingClientRect(), id = e.pointerId, h = hs[k], i = h.i
    if (h.meio) des.pts.splice(i, 0, [...h.g])
    des.sel = i; let mexeu = !!h.meio
    const [ox, oy] = emTela(des.pts[i]), fx = ox - (e.clientX - r.left), fy = oy - (e.clientY - r.top)
    const move = (m) => { if (m.pointerId !== id || !des) return; m.preventDefault(); mexeu = true; des.pts[i] = emGeo(m.clientX - r.left + fx, m.clientY - r.top + fy); pede() }
    const solta = (m) => { if (m.pointerId !== id) return; for (const t of ['pointermove', 'pointerup', 'pointercancel']) removeEventListener(t, t === 'pointermove' ? move : solta, true); if (el.isConnected && des) { if (mexeu) des.mexeu = true; painel() } }
    addEventListener('pointermove', move, true); addEventListener('pointerup', solta, true); addEventListener('pointercancel', solta, true)
    pede()
  }
  function tecla (e, k) {
    const h = hs[k]; if (!h || h.meio) return
    const m = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]
    if (m) { const [x, y] = emTela(des.pts[h.i]); des.sel = h.i; des.mexeu = true; des.pts[h.i] = emGeo(x + m[0], y + m[1]); pede() } else if (e.key === 'Delete' || e.key === 'Backspace') { des.sel = h.i; menosCanto() } else return
    e.preventDefault(); e.stopPropagation()
  }
  function menosCanto () { if (!des || des.sel == null || des.pts.length <= minimo()) return; des.pts.splice(des.sel, 1); des.sel = null; des.mexeu = true; painel(); pede() }
  function mostraArea (a) {
    if (G) { const b = new google.maps.LatLngBounds(); a.forEach(([lat, lng]) => b.extend({ lat, lng })); G.map.fitBounds(b, 70); return }
    const x = a.map((p) => mx(p[1])), y = a.map((p) => my(p[0])), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), fx = (x1 - x0) * .2, fy = (y1 - y0) * .2
    enquadra({ x0: x0 - fx, x1: x1 + fx, y0: y0 - fy, y1: y1 + fy })
  }
  function desenhar (i) {
    const l = por(i), g = l.g || onde(l)?.g || emGeo(W / 2, H / 2), R = 300
    des = { id: i, sel: null, pts: l.area ? l.area.map((p) => [...p]) : [0, 1, 2, 3, 4, 5].map((n) => [g[0] + R * Math.sin(n * Math.PI / 3) / 110600, g[1] + R * Math.cos(n * Math.PI / 3) / (111320 * Math.cos(g[0] * Math.PI / 180))]) }
    U.mar = U.ms = i; U.mpo = ''; mostraArea(des.pts); painel(); pede(); mostra()
  }

  // Rota nova ou em ajuste. Cada ponta é um lugar ou um ponto tocado no mapa; com as duas, a Mesa busca o caminho pelas ruas.
  const comPonto = L.filter((l) => l.g), cel = () => matchMedia('(max-width:860px)').matches
  function ajustaRota (i) {
    const r = rota(i)
    des = r ? { id: r.id, sel: null, pts: r.pts.map((p) => [...p]), rota: { ...r }, pontas: { de: r.pts[0], ate: r.pts.at(-1) } } : { id: 'rt' + Date.now().toString(36), sel: null, nova: true, toque: 'de', pts: [], rota: { n: '', tipo: 'terra', de: '', ate: '', d: '' }, pontas: {} }
    U.mar = des.id; U.mr = r ? r.id : ''; U.ms = U.mpo = ''; if (r) mostraArea(des.pts); painel(); pede(); if (!cel()) return; if (r) lado.scrollIntoView({ block: 'start' }); else mostra()
  }
  const reta = () => { const { de, ate } = des.pontas; des.pts = [de, ate].filter(Boolean).map((p) => [...p]); des.mexeu = false; des.sel = null; delete des.rota.osm }
  function ponta (k, g, lugar) {
    const outra = k === 'de' ? 'ate' : 'de', p = des.pontas
    des.rota[k] = lugar || ''; p[k] = g; des.aviso = des.erro = ''; des.toque = p[outra] ? '' : outra
    if (des.nova && !des.mexeu) { reta(); if (p.de && p.ate) { mostraArea(des.pts); if (des.rota.tipo !== 'mar' && cobre(p.de) && cobre(p.ate)) return procuraCaminho() } } else des.pts[k === 'de' ? 0 : des.pts.length - 1] = [...g]
    painel(); pede()
  }
  async function procuraCaminho () {
    const d = des, { de, ate } = d.pontas, vez = d.vez = (d.vez || 0) + 1; if (!de || !ate) return
    d.toque = d.erro = d.aviso = ''; d.vai = true; painel(); pede()
    let r = null, erro = ''; try { r = await buscaCaminho(de, ate, d.rota.tipo, d.passa ? [] : E) } catch (e) { erro = e.message }
    if (des !== d || d.vez !== vez || !el.isConnected) return
    d.vai = false; d.erro = erro
    if (r) { d.pts = r.pts; d.mexeu = false; d.sel = null; d.rota.osm = 1; d.aviso = [`Caminho de ${kms(r.pts)}.`, r.desviou.length && `Desviou de: ${r.desviou.join(', ')}.`, r.dentro.length && `A saída ou a chegada fica em área a evitar: ${r.dentro.join(', ')}.`].filter(Boolean).join(' '); mostraArea(d.pts) }
    painel(); pede()
  }
  function campoRota (k, v) {
    if (k === 'passa') { des.passa = !v; if (des.rota.osm && !des.mexeu) procuraCaminho(); return }
    if (k === 'de' || k === 'ate') {
      const g = por(v)?.g; if (g) ponta(k, [...g], v); else { des.toque = v ? k : ''; painel(); pede(); if (v && cel()) mostra() }
      lado.querySelector(`[data-r=${k}]`)?.focus({ preventScroll: true }); return
    }
    des.rota[k] = v
    if (k === 'tipo') {
      if (des.nova && !des.mexeu && des.pontas.de && des.pontas.ate) { if (v === 'mar') { des.vez = (des.vez || 0) + 1; des.vai = false; des.aviso = des.erro = ''; reta() } else if (cobre(des.pontas.de) && cobre(des.pontas.ate)) procuraCaminho() }
      painel(); pede(); lado.querySelector('[data-r=tipo]')?.focus({ preventScroll: true })
    }
  }
  function guardaRota () {
    if (des.pts.length < 2 || des.vai) return
    const { id, pts, rota: r } = des, bairro = (g) => { let m = 1500, n = ''; for (const b of base?.bairros || []) { const d = Math.hypot(b.x - mx(g[1]), b.y - my(g[0])); if (b.nv && d < m) { m = d; n = b.n } } return n }, nm = (i, g) => por(i)?.n || bairro(g)
    des = null; U.mar = ''; U.mr = id; U.mrx = 0; U.mrs = 1
    o.rota(id, { ...r, id, n: r.n.trim() || [...new Set([nm(r.de, pts[0]), nm(r.ate, pts.at(-1))].filter(Boolean))].join(' a ') || 'Rota sem nome', d: r.d.trim(), pts: pts.map((p) => [+p[0].toFixed(5), +p[1].toFixed(5)]) })
  }
  // Área a evitar: contorno desenhado como o de uma região.
  function ajustaEvita (i) {
    const a = E.find((x) => x.id === i), g = emGeo(W / 2, H / 2), [x, y] = emTela(g), q = emGeo(x + Math.min(W, H) / 6, y), R = Math.abs(q[1] - g[1]), c = Math.cos(g[0] * Math.PI / 180)
    des = { id: a ? i : 'ev' + Date.now().toString(36), sel: null, nova: !a, evita: { n: a?.n || '' }, pts: a ? a.pts.map((p) => [...p]) : [0, 1, 2, 3, 4, 5].map((n) => [g[0] + R * c * Math.sin(n * Math.PI / 3), g[1] + R * Math.cos(n * Math.PI / 3)]) }
    U.mar = des.id; U.mr = U.ms = U.mpo = ''; U.mrs = 1; if (a) mostraArea(des.pts); painel(); pede(); if (cel()) mostra()
  }
  function guardaEvita () { const { id, pts, evita } = des; des = null; U.mar = ''; U.mrx = 0; o.evita(id, { id, n: evita.n.trim() || 'Área sem nome', pts: pts.map((p) => [+p[0].toFixed(5), +p[1].toFixed(5)]) }) }

  // Alfinetes: o nome vai para o lado que estiver livre; o que está dentro de outro só aparece quando se afasta dele na tela.
  const bot = new Map()
  const pino = (l) => {
    const b = document.createElement('button'); b.className = 'mps-a' + (l.em ? ' de' : ''); b.dataset.i = l.id; b.innerHTML = `<i></i><span>${esc(l.n)}</span>`; b.setAttribute('aria-label', `${l.n}, ${l.cenas.length} ${l.cenas.length === 1 ? 'cena' : 'cenas'}`)
    b.onclick = () => { if (U.mpo) return; if (des?.toque) return ponta(des.toque, [...l.g], l.id); U.ms = U.ms === l.id ? '' : l.id; U.mr = ''; painel(); pede() }; camada.append(b); bot.set(l.id, b); G?.solta(b)
  }
  for (const l of L) if (l.g) pino(l)
  for (const b of bot.values()) b._w = b.lastChild.offsetWidth
  // No Google, a conta de quem cabe é feita na tela (container) e o alfinete anda junto com o mapa (div).
  const ll = (l) => new google.maps.LatLng(l.g[0], l.g[1]), naTela = (l) => { if (!G) return [X(l.x), Y(l.y)]; const p = G.proj.fromLatLngToContainerPixel(ll(l)); return [p.x, p.y] }
  function alfinetes () {
    if (G && !(G.proj?.fromLatLngToContainerPixel(G.map.getCenter()))) return []
    const cx_ = new Map(L.filter((l) => l.area).map((l) => [l.id, caixa(l.area)])), grande = (l) => { const c = cx_.get(l.id); return !!c && Math.max(c[2] - c[0], c[3] - c[1]) > 44 }
    const cheio = [], ord = L.filter((l) => l.g).sort((a, b) => (b.id === U.ms) - (a.id === U.ms) || !!a.em - !!b.em), pts = ord.map(naTela)
    pts.forEach(([x, y], i) => cheio.push(grande(ord[i]) ? [0, 0, -1, -1] : [x - 11, y - 28, x + 11, y + 3]))
    ord.forEach((l, i) => {
      const b = bot.get(l.id), [x, y] = pts[i], p = pai(l) && onde(pai(l)), s = l.id === U.ms, pp = p && naTela(p), dv = G && G.proj.fromLatLngToDivPixel(ll(l))
      if (grande(l)) { // o nome da região fica logo acima do contorno, sem cobrir os alfinetes de dentro
        const c = cx_.get(l.id), w = (b._w ||= b.lastChild.offsetWidth) / 2, lx = Math.max(w + 6, Math.min(W - w - 6, (Math.max(c[0], 0) + Math.min(c[2], W)) / 2)), ly = Math.max(20, c[1] - 15)
        b.hidden = c[2] < 0 || c[0] > W || c[3] < 0 || c[1] > H; if (b.hidden) return
        b.className = `mps-a reg${s ? ' on' : ''}`; cheio[i] = [lx - w, ly - 13, lx + w, ly + 13]; b.style.transform = `translate(${lx + (dv ? dv.x - x : 0)}px,${ly + (dv ? dv.y - y : 0)}px)`; return
      }
      b.hidden = x < -200 || x > W + 200 || y < -40 || y > H + 60 || !!p && !s && !grande(p) && (Math.hypot(pp[0] - x, pp[1] - y) < 26 || !!p.area && dentro(p.area, l.g))
      if (b.hidden) { cheio[i] = [0, 0, -1, -1]; return }
      const w = b._w ||= b.lastChild.offsetWidth, op = { d: [x + 13, y - 27, x + 15 + w, y - 1], e: [x - 15 - w, y - 27, x - 13, y - 1], b: [x - w / 2, y + 5, x + w / 2, y + 31], c: [x - w / 2, y - 56, x + w / 2, y - 30] }
      let l2 = 'd'; const ok = Object.keys(op).find((q) => !cheio.some((c, j) => j !== i && op[q][0] < c[2] && op[q][2] > c[0] && op[q][1] < c[3] && op[q][3] > c[1]) && op[q][0] > 0 && op[q][2] < W)
      if (ok) l2 = ok
      b.className = `mps-a p${l2}${l.em ? ' de' : ''}${s ? ' on' : ''}${ok || s ? '' : ' so'}`; if (ok || s) cheio.push(op[l2]); b.style.transform = `translate(${dv ? dv.x : x}px,${dv ? dv.y : y}px)`
    })
    return cheio
  }

  const vai = (l) => { const p = onde(l); if (!p) return; if (l.area) return mostraArea(l.area); if (G) { G.map.setCenter(ll(p)); if (G.map.getZoom() < 15) G.map.setZoom(15); return } vista.x = p.x; vista.y = p.y; vista.k = Math.max(vista.k, .09); limita() }
  const todos = () => {
    const l = L.filter((x) => x.g), b = new google.maps.LatLngBounds()
    if (o.ssa && l.length < 2) { b.extend({ lat: -12.775, lng: -38.565 }); b.extend({ lat: -13.025, lng: -38.30 }) } else if (!l.length) { G.map.setCenter({ lat: -14.2, lng: -51.9 }); return G.map.setZoom(4) }
    if (l.length === 1 && !o.ssa) { G.map.setCenter(ll(l[0])); return G.map.setZoom(15) }
    l.forEach((x) => b.extend(ll(x))); G.map.fitBounds(b, 60)
  }
  // Pesquisa no Google, no painel do lugar que está sendo posto no mapa
  async function procura (q) {
    const i = U.mpo; if (!i || !q.trim()) return
    const minha = busca = { de: i, q, r: null, erro: '', vai: true }; painel()
    let c = o.ssa ? [-12.9, -38.43] : null
    if (!c) { const p = L.find((x) => x.g); if (p) c = p.g }
    try { minha.r = await o.g.procura(q.trim(), c) } catch (e) { minha.erro = e.message }
    minha.vai = false; if (busca === minha && U.mpo === i && el.isConnected) painel()
  }
  const buscaH = (l) => `<form class="mps-q"><label for="mpsQ">Procurar no Google Maps</label><div class="row"><input id="mpsQ" type="search" value="${esc(busca.de === l.id ? busca.q : l.n)}" autocomplete="off"><button class="p">Procurar</button></div></form>
    <div role="status">${busca.de !== l.id ? '' : busca.vai ? '<p class="m">Procurando…</p>' : busca.erro ? `<p class="m">${esc(busca.erro)}</p>` : !busca.r.length ? '<p class="m">O Google não achou nada com esse nome. Tente o nome oficial, o endereço ou um lugar vizinho.</p>' : '<p class="m">Resultados do Google Maps. Escolha o certo:</p>'}</div>
    ${busca.de === l.id && busca.r?.length ? `<ul class="mps-r">${busca.r.map((r, j) => `<li><button class="fl" data-m="acha" data-i="${j}">${esc(r.n)}<small class="m">${esc(r.e)}</small></button></li>`).join('')}</ul>` : ''}<p class="m">Você também pode tocar no mapa, no ponto certo.</p><button data-m="cancela">Cancelar</button>`
  const troca = () => !o.g?.chave() ? '<p class="m">Com o Google Maps dá para pesquisar qualquer lugar pelo nome.</p><button data-m="config">Usar o Google Maps</button>'
    : G ? o.ssa ? '<button data-m="usa" data-i="">Usar o mapa da Mesa</button>' : '' : `${recusa ? `<p class="m" role="status">${esc(recusa.message)}</p>` : ''}<div class="row">${recusa ? recusa.recarrega ? '<button data-m="recarrega">Recarregar</button>' : '<button data-m="config">Ajustes do Google Maps</button>' : '<button data-m="usa" data-i="1">Usar o Google Maps</button>'}</div>`
  // Enquanto se procura o ponto de um lugar, os nomes do Google aparecem para dar a referência.
  function veste () {
    const n = o.g.nomes() || !!U.mpo || !!des?.toque, st = G.sat ? [] : estilos(el, n), k = `${n}${!!G.sat}` + JSON.stringify(st); if (G.veste === k) return
    G.veste = k; G.map.setOptions({ styles: st, clickableIcons: n, mapTypeId: G.sat ? n ? 'hybrid' : 'satellite' : 'roadmap' })
  }
  function painel () {
    if (G) veste()
    const l = U.ms && por(U.ms), q = U.mpo && por(U.mpo)
    faixa.hidden = !q && !des?.toque; quadro.classList.toggle('mira', !!q); quadro.classList.toggle('desenha', !!des && !des.toque); quadro.classList.toggle('toque', !!des?.toque)
    faixa.innerHTML = q ? `<span>${G ? 'Escolha um resultado ou toque no mapa' : `Toque no mapa onde fica <strong>${esc(q.n)}</strong>`}</span><button data-m="cancela">Cancelar</button>` : des?.toque ? `<span>Toque onde a rota <strong>${des.toque === 'de' ? 'sai' : 'chega'}</strong></span><button data-m="${des.nova ? 'areaNao' : 'toqueNao'}">Cancelar</button>` : ''
    if (des?.rota) {
      const r = des.rota, p = des.pontas, op = (k) => `<option value=""${r[k] || p[k] ? ' hidden' : ''}>Escolha um lugar</option><option value="*"${!r[k] && (p[k] || des.toque === k) ? ' selected' : ''}>${p[k] && !r[k] && des.toque !== k ? 'Ponto no mapa' : 'Tocar no mapa'}</option>${comPonto.map((x) => `<option value="${esc(x.id)}"${x.id === r[k] && des.toque !== k ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}`, dois = p.de && p.ate
      const mudar = (k) => p[k] && !r[k] && des.toque !== k ? `<button type="button" class="lk" data-m="toca" data-i="${k}">Mudar o ponto no mapa</button>` : ''
      lado.innerHTML = `<form class="mps-r2"><h3>${des.nova ? 'Nova rota' : 'Ajustar a rota'}</h3><div><label>De<select data-r="de">${op('de')}</select></label>${mudar('de')}</div><div><label>Até<select data-r="ate">${op('ate')}</select></label>${mudar('ate')}</div>
       <label>Como se vai<select data-r="tipo">${TIPOS.map(([k, t]) => `<option value="${k}"${k === r.tipo ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
       ${r.tipo === 'mar' ? '' : `${E.length ? `<label class="mps-ck"><input type="checkbox" data-r="passa"${des.passa ? '' : ' checked'}> Desviar das áreas a evitar</label>` : ''}<button type="button" data-m="busca"${!dois || des.vai ? ' disabled' : ''}>${des.vai ? 'Buscando…' : 'Buscar caminho pelas ruas'}</button>`}
       <div role="status">${des.erro ? `<p class="mps-er">${esc(des.erro)}</p>` : des.aviso ? `<p>${esc(des.aviso)}</p>` : ''}</div>
       <label>Nome<input data-r="n" value="${esc(r.n)}" placeholder="Do primeiro ao segundo lugar" autocomplete="off"></label><label>Descrição<textarea data-r="d" rows="3" placeholder="Quem usa, barreiras, perigos">${esc(r.d)}</textarea></label>
       ${dois ? '<p class="m">Para mudar um trecho, arraste os pontos da linha. Aproxime para ver mais pontos.</p>' : ''}
       <div class="row"><button class="p"${des.pts.length < 2 || des.vai ? ' disabled' : ''}>Guardar rota</button><button type="button" data-m="canto"${des.sel == null || des.pts.length < 3 ? ' disabled' : ''}>Apagar ponto</button><button type="button" data-m="areaNao">Cancelar</button></div></form>`
      return
    }
    if (des?.evita) {
      lado.innerHTML = `<form class="mps-r2"><h3>${des.nova ? 'Nova área a evitar' : 'Ajustar a área a evitar'}</h3><label>Nome<input data-r="en" value="${esc(des.evita.n)}" placeholder="Ponte caída, bairro interditado" autocomplete="off"></label>
       <p class="m">Arraste os pontos grandes para ajustar o contorno. Um ponto pequeno, no meio de um lado, cria um canto novo. A busca de caminho não usa nenhuma rua que passe por aqui. Rotas já guardadas não mudam.</p>
       <div class="row"><button class="p">Concluir</button><button type="button" data-m="canto"${des.sel == null || des.pts.length < 4 ? ' disabled' : ''}>Apagar canto</button><button type="button" data-m="areaNao">Cancelar</button>${des.nova ? '' : `<button type="button" data-m="evitaX" data-i="${esc(des.id)}">Apagar área</button>`}</div></form>`
      return
    }
    if (des) {
      const d = por(des.id)
      lado.innerHTML = `<h3 class="mps-n">${esc(d.n)}</h3><p class="m">Arraste os pontos grandes para ajustar o contorno. Arrastar um ponto pequeno, no meio de um lado, cria um canto novo. Para apagar um canto, toque nele e use o botão.</p>
       <div class="row"><button class="p" data-m="areaOk">Concluir</button><button data-m="canto"${des.sel == null || des.pts.length < 4 ? ' disabled' : ''}>Apagar canto</button><button data-m="areaNao">Cancelar</button></div>`
      return
    }
    const it = (x) => `<li><button class="fl" data-m="sel" data-i="${esc(x.id)}">${esc(x.n)}${x.cenas.length ? ` <small class="m">${x.cenas.length} ${x.cenas.length === 1 ? 'cena' : 'cenas'}</small>` : ''}</button></li>`
    const rt = U.mr && rota(U.mr), itR = (r) => `<li><button class="fl" data-m="rota" data-i="${esc(r.id)}"><span>${esc(r.n)}<small class="m">${tipoN(r)}, ${kms(r.pts)}</small></span></button></li>`
    if (rt && !q) {
      const a = por(rt.de), b = por(rt.ate), lk = (x) => `<button class="lk" data-m="sel" data-i="${esc(x.id)}">${esc(x.n)}</button>`
      lado.innerHTML = `<button data-m="rotas">← Todas as rotas</button><h3 class="mps-n">${esc(rt.n)}</h3><p class="m">${a && b ? `De ${lk(a)} até ${lk(b)}. ` : ''}${tipoN(rt)}, ${kms(rt.pts)}.</p>${(rt.d || '').split('\n').filter((x) => x.trim()).map((x) => `<p>${esc(x)}</p>`).join('')}
       <div class="row"><button class="p" data-m="rotaA" data-i="${esc(rt.id)}">Ajustar a rota</button><button data-m="rotaX" data-i="${esc(rt.id)}">Apagar</button></div>${rt.osm ? '<p class="m"><small>Traçado das ruas: © <a class="lk" target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></small></p>' : ''}`
      return
    }
    if (!l) {
      const abas = `<div class="row mps-ab"><button data-m="lugs" aria-pressed="${!U.mrs}">Lugares</button><button data-m="rotas" aria-pressed="${!!U.mrs}">Rotas${R.length ? ` <small>${R.length}</small>` : ''}</button></div>`
      if (U.mrs) {
        lado.innerHTML = `${abas}${R.length ? `<ul>${R.map(itR).join('')}</ul>` : '<p class="m">Uma rota liga dois pontos do mapa: o caminho de uma patrulha, uma estrada, a travessia de barco. Escolha a saída e a chegada, e a Mesa busca o caminho.</p>'}<div class="row"><button class="p" data-m="rotaA" data-i="">Nova rota</button>${R.length ? `<button data-m="rotaV">${U.mrx ? 'Mostrar no mapa' : 'Esconder no mapa'}</button>` : ''}</div>
          <h3 class="mps-ev">Áreas a evitar${E.length ? ` <small>${E.length}</small>` : ''}</h3>${E.length ? `<ul>${E.map((x) => `<li><button class="fl" data-m="evitaA" data-i="${esc(x.id)}">${esc(x.n)}</button></li>`).join('')}</ul>` : '<p class="m">Marque onde ninguém passa, como uma ponte caída ou um bairro interditado. A busca de caminho desvia dali.</p>'}<button data-m="evitaA" data-i="">Nova área a evitar</button>`
        return
      }
      const no = L.filter((x) => x.g), fora = L.filter((x) => !onde(x) && !x.em)
      lado.innerHTML = `${abas}<h3>No mapa <small>${no.length}</small></h3>${no.length ? `<ul>${no.map(it).join('')}</ul>` : `<p class="m">${o.ssa ? 'Nenhum lugar deste projeto foi achado em Salvador pelo nome. ' : 'Nenhum lugar no mapa ainda. '}${G ? 'Toque em Pôr no mapa, abaixo, para procurar no Google.' : 'Escolha um abaixo e toque no mapa para dar o ponto dele.'}</p>`}${fora.length ? `<h3>Fora do mapa <small>${fora.length}</small></h3><ul>${fora.map((x) => `<li class="mps-f"><span>${esc(x.n)}</span><button data-m="poe" data-i="${esc(x.id)}" aria-label="Pôr ${esc(x.n)} no mapa">Pôr no mapa</button></li>`).join('')}</ul>` : ''}${troca()}`
      return
    }
    if (q && G) { lado.innerHTML = `<h3 class="mps-n">${esc(q.n)}</h3>${buscaH(q)}`; return }
    const de = L.filter((x) => x.em === l.id), p = pai(l), pt = onde(l)
    lado.innerHTML = `<button data-m="todos">← Todos os lugares</button><h3 class="mps-n">${esc(l.n)}</h3>${p ? `<p class="m">em <button class="lk" data-m="sel" data-i="${esc(p.id)}">${esc(p.n)}</button></p>` : ''}${l.d ? `<p>${esc(l.d.length > 260 ? l.d.slice(0, 260).trimEnd() + '…' : l.d)}</p>` : ''}
     ${l.area ? '' : l.gid && !G ? '<p class="m">O ponto escolhido no Google só aparece no mapa do Google.</p>' : l.busca ? `<p class="m" role="status">${esc(l.erro || 'Buscando o ponto no Google…')}</p>` : l.auto ? '<p class="m">O ponto foi achado pelo nome. Se não for aí, use Mudar o ponto.</p>' : pt && pt !== l ? `<p class="m">Sem ponto próprio: fica junto de ${esc(pt.n)}.</p>` : !pt ? '<p class="m">Ainda não está no mapa.</p>' : ''}
     <div class="row"><button class="p" data-m="ficha" data-i="${esc(l.id)}">Abrir ficha</button>${l.area ? '' : `<button data-m="poe" data-i="${esc(l.id)}">${l.g && !l.area ? 'Mudar o ponto' : pt ? 'Dar um ponto próprio' : 'Pôr no mapa'}</button>${l.g ? `<button data-m="tira" data-i="${esc(l.id)}">Tirar do mapa</button>` : ''}`}</div>
     <div class="row"><button data-m="area" data-i="${esc(l.id)}">${l.area ? 'Ajustar o contorno' : 'Desenhar uma região'}</button>${l.area ? `<button data-m="areaX" data-i="${esc(l.id)}">Tirar a região</button>` : ''}</div>
     ${G && l.g && !l.area ? `<p><a class="lk" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?${esc(new URLSearchParams({ api: 1, query: l.gid ? l.n : l.g.join(','), ...(l.gid ? { query_place_id: l.gid } : {}) }))}">Abrir no Google Maps</a></p>` : ''}
     ${de.length ? `<h4>O que fica dentro</h4><div class="row mps-d">${de.map((x) => `<button class="chip" data-m="sel" data-i="${esc(x.id)}">${esc(x.n)}</button>`).join('')}</div>` : ''}
     ${R.some((r) => r.de === l.id || r.ate === l.id) ? `<h4>Rotas</h4><div class="row mps-d">${R.filter((r) => r.de === l.id || r.ate === l.id).map((r) => `<button class="chip" data-m="rota" data-i="${esc(r.id)}">${esc(r.n)}</button>`).join('')}</div>` : ''}
     <h4>Cenas aqui <small>${l.cenas.length}</small></h4>${l.cenas.map((c) => `<button class="ref" data-m="cena" data-i="${esc(c.id)}">${esc(c.t)} <small>${esc(c.dt)}</small></button>`).join('') || '<p class="m">Nenhuma cena marcada neste lugar.</p>'}`
  }
  // No celular a lista fica embaixo do mapa: ao escolher um lugar, o mapa volta para a vista.
  const mostra = () => { if (matchMedia('(max-width:860px)').matches) el.scrollIntoView({ block: 'start' }) }
  const poe = (i) => { U.mpo = i; U.ms = i; U.mr = ''; if (G) { procura(por(i).n); if (matchMedia('(max-width:860px)').matches) lado.scrollIntoView({ block: 'start' }) } else painel(); pede(); if (!G) mostra() }
  el.onclick = (e) => {
    const b = e.target.closest('[data-m]'); if (!b) return; const i = b.dataset.i
    ;({ mais: () => G ? G.map.setZoom(G.map.getZoom() + 1) : zoom(1.7), menos: () => G ? G.map.setZoom(G.map.getZoom() - 1) : zoom(1 / 1.7), cidade: () => { if (G) return todos(); enquadra(CIDADE); pede() }, sat: () => { G.sat = !G.sat; veste(); b.setAttribute('aria-pressed', G.sat) }, nomes: () => { const s = !o.g.nomes(); o.g.poeNomes(s); veste(); b.setAttribute('aria-pressed', s) }, acha: () => { const r = busca.r[i], l = U.mpo; o.g.lembra(r.id, r.g); U.mpo = ''; U.ms = l; U.mf = 1; o.poe(l, null, r.id) }, config: () => o.config(), recarrega: () => location.reload(), usa: () => { o.g.escolhe(!!i); U.mpo = ''; o.refaz() }, todos: () => { U.ms = U.mpo = U.mr = ''; U.mrs = 0; painel(); pede() }, cancela: () => { U.mpo = ''; painel() }, area: () => desenhar(i), canto: menosCanto, busca: procuraCaminho, toca: () => { des.toque = i; painel(); pede(); if (cel()) mostra() }, toqueNao: () => { des.toque = ''; painel(); pede() }, evitaA: () => ajustaEvita(i), evitaX: () => { if (b.dataset.ok) { des = null; U.mar = ''; return o.evita(i, null) } b.dataset.ok = 1; b.textContent = 'Tocar de novo para apagar' }, areaNao: () => { des = null; U.mar = ''; painel(); pede() }, areaX: () => { if (b.dataset.ok) return o.area(i, null); b.dataset.ok = 1; b.textContent = 'Tocar de novo para tirar' },
      areaOk: () => { const { id, pts } = des; des = null; U.mar = ''; o.area(id, pts.map((p) => [+p[0].toFixed(5), +p[1].toFixed(5)])) }, lugs: () => { U.mrs = 0; painel() }, rotas: () => { U.mr = U.ms = ''; U.mrs = 1; painel(); pede() }, rotaV: () => { U.mrx = U.mrx ? 0 : 1; painel(); pede() }, rotaA: () => ajustaRota(i),
      rota: () => { U.mr = i; U.ms = U.mpo = ''; U.mrs = 1; mostraArea(rota(i).pts); painel(); pede(); mostra() }, rotaX: () => { if (b.dataset.ok) { U.mr = ''; return o.rota(i, null) } b.dataset.ok = 1; b.textContent = 'Tocar de novo para apagar' },
      sel: () => { U.ms = i; U.mpo = U.mr = ''; vai(por(i)); painel(); pede(); mostra() }, poe: () => poe(i), tira: () => o.poe(i, 0), ficha: () => o.ficha(i), cena: () => o.cena(i) })[b.dataset.m]?.()
  }

  el.oninput = (e) => { const k = e.target.dataset.r; if (k === 'en' && des?.evita) des.evita.n = e.target.value; else if (k && des?.rota) campoRota(k, e.target.type === 'checkbox' ? e.target.checked : e.target.value) }
  el.onsubmit = (e) => { if (e.target.matches('.mps-r2')) { e.preventDefault(); return des?.evita ? guardaEvita() : guardaRota() } if (e.target.matches('.mps-q')) { e.preventDefault(); procura(el.querySelector('#mpsQ').value) } }

  if (G) {
    const mede = () => { W = quadro.clientWidth; H = quadro.clientHeight; pede() }, ro = new ResizeObserver(mede); ro.observe(quadro)
    quadro.removeAttribute('tabindex')
    G.ouve = {
      desenha: pede,
      clique (e) { if (!U.mpo) { if (des?.toque) e.stop?.(); else if (e.placeId) return; return tocou([e.latLng.lat(), e.latLng.lng()]) } e.stop?.(); const i = U.mpo; U.mpo = ''; U.ms = i; e.placeId ? o.poe(i, null, e.placeId) : o.poe(i, [+e.latLng.lat().toFixed(5), +e.latLng.lng().toFixed(5)]) }
    }
    o.g.aoRecusar = () => { if (el.isConnected) montar(el, o) }
    desmonta = () => { ro.disconnect(); cancelAnimationFrame(raf); G.ouve = {}; o.g.aoRecusar = null }
    W = quadro.clientWidth; H = quadro.clientHeight
    if (G.novo) { G.novo = false; todos() }
    if (U.mf) { const l = por(U.ms); if (l && !l.busca) { vai(l); U.mf = 0 } else if (rota(U.mr)) { mostraArea(rota(U.mr).pts); U.mf = 0 } }
    painel(); pede()
    for (const l of L) if (l.busca) o.g.onde(l.gid).then((g) => { l.g = g; l.busca = false }, (e) => { l.erro = e.st === 404 ? 'O Google não tem mais este lugar. Use Pôr no mapa para escolher de novo.' : e.message }).then(() => {
      if (!el.isConnected || G.ouve.desenha !== pede) return
      if (l.g) { pino(l); if (U.ms === l.id && U.mf) { vai(l); U.mf = 0 } }
      if (!U.mpo) painel(); pede()
    })
    return
  }

  // Arrastar, pinça, roda e teclado
  const dedos = new Map(); let andou = 0, pin = null, acabou = false
  quadro.onpointerdown = (e) => { if (e.target.closest('.mps-a') && !U.mpo || e.button) return; const r = quadro.getBoundingClientRect(); dedos.set(e.pointerId, [e.clientX - r.left, e.clientY - r.top]); if (dedos.size === 1) andou = 0; pin = null; quadro.setPointerCapture(e.pointerId) }
  quadro.onpointermove = (e) => {
    const a = dedos.get(e.pointerId); if (!a) return; const r = quadro.getBoundingClientRect(), n = [e.clientX - r.left, e.clientY - r.top]; dedos.set(e.pointerId, n)
    if (dedos.size === 1) { andou += Math.hypot(n[0] - a[0], n[1] - a[1]); if (andou < 5) return; vista.x -= (n[0] - a[0]) / vista.k; vista.y -= (n[1] - a[1]) / vista.k; limita(); pede(); return }
    andou = 99; const [p, q] = [...dedos.values()], di = Math.hypot(p[0] - q[0], p[1] - q[1]), c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    if (pin) { vista.x -= (c[0] - pin.c[0]) / vista.k; vista.y -= (c[1] - pin.c[1]) / vista.k; zoom(di / pin.di, c[0], c[1]) } pin = { di: di || 1, c }
  }
  quadro.onpointerup = quadro.onpointercancel = (e) => {
    const a = dedos.get(e.pointerId); if (!a) return; dedos.delete(e.pointerId); pin = null
    if (e.type === 'pointerup' && andou < 5 && !dedos.size && U.mpo) { const i = U.mpo; acabou = true; U.mpo = ''; U.ms = i; o.poe(i, paraGeo(vista.x + (a[0] - W / 2) / vista.k, vista.y + (a[1] - H / 2) / vista.k)) }
  }
  quadro.addEventListener('click', (e) => { if (andou < 5 && !U.mpo && !e.target.closest('.mps-a,.mps-v') && !acabou) { const r = quadro.getBoundingClientRect(); tocou(emGeo(e.clientX - r.left, e.clientY - r.top)) } acabou = false })
  quadro.addEventListener('wheel', (e) => { e.preventDefault(); const r = quadro.getBoundingClientRect(); zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaMode ? e.deltaY * 30 : e.deltaY)) * (e.ctrlKey ? .012 : .0028)), e.clientX - r.left, e.clientY - r.top) }, { passive: false })
  quadro.ondblclick = (e) => { if (U.mpo || e.target.closest('.mps-a')) return; const r = quadro.getBoundingClientRect(); zoom(2, e.clientX - r.left, e.clientY - r.top) }
  quadro.onkeydown = (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const p = 70 / vista.k, m = { ArrowLeft: [-p, 0], ArrowRight: [p, 0], ArrowUp: [0, -p], ArrowDown: [0, p] }[e.key]; if (m) { vista.x += m[0]; vista.y += m[1]; limita(); pede() } else if (e.key === '+' || e.key === '=') zoom(1.5); else if (e.key === '-') zoom(1 / 1.5); else return; e.preventDefault() }

  const mede = () => {
    const w = quadro.clientWidth, h = quadro.clientHeight; if (!w || !h) return; const d = devicePixelRatio || 1
    W = w; H = h; cv.width = Math.round(w * d); cv.height = Math.round(h * d); if (!vista) enquadra(CIDADE)
    if (U.mf) { const l = por(U.ms); if (l) vai(l); else if (rota(U.mr)) mostraArea(rota(U.mr).pts); U.mf = 0 } cores(); pede()
  }
  const ro = new ResizeObserver(mede); ro.observe(quadro)
  const mo = new MutationObserver(() => { cores(); pede() }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style', 'class'] })
  const mq = matchMedia('(prefers-color-scheme: dark)'), tema = () => { cores(); pede() }; mq.addEventListener('change', tema)
  desmonta = () => { ro.disconnect(); mo.disconnect(); mq.removeEventListener('change', tema); cancelAnimationFrame(raf) }
  painel(); mede()
}
