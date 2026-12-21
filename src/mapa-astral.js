// Mapa astral do personagem, calculado aqui no aparelho, sem serviço externo.
// Posições: astronomy-engine (MIT). Zodíaco tropical, casas de Placidus. Fuso histórico: base do próprio navegador (IANA).
import { Body, Ecliptic, GeoVector, MakeTime, SiderealTime, e_tilt as inclina } from 'astronomy-engine'
import { CIDADES, FUSOS, PAISES } from './cidades.js'

const G = Math.PI / 180
const mod = (x, n = 360) => ((x % n) + n) % n
const sx = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/* ---------- Lugares ---------- */
const UFS = Object.fromEntries('AC=Acre|AL=Alagoas|AP=Amapá|AM=Amazonas|BA=Bahia|CE=Ceará|DF=Distrito Federal|ES=Espírito Santo|GO=Goiás|MA=Maranhão|MT=Mato Grosso|MS=Mato Grosso do Sul|MG=Minas Gerais|PA=Pará|PB=Paraíba|PR=Paraná|PE=Pernambuco|PI=Piauí|RJ=Rio de Janeiro|RN=Rio Grande do Norte|RS=Rio Grande do Sul|RO=Rondônia|RR=Roraima|SC=Santa Catarina|SP=São Paulo|SE=Sergipe|TO=Tocantins'.split('|').map((x) => x.split('=')))
const LUG = CIDADES.split('\n').map((l) => {
  const [n, r, la, lo, z] = l.split('|')
  const [p, e] = r.split('-')
  const br = p === 'BR'
  return { n, lat: la / 100, lon: lo / 100, fuso: FUSOS[z], q: sx(n), rot: br ? `${n}, ${e}` : `${n}, ${e ? e + ', ' : ''}${PAISES[p]}`, reg: br ? [e, UFS[e], 'Brasil'].map(sx) : [PAISES[p], e || '', p === 'US' ? 'eua' : ''].filter(Boolean).map(sx) }
})
const PORN = new Map()
for (const l of LUG) PORN.has(l.q) ? PORN.get(l.q).push(l) : PORN.set(l.q, [l])

/** Acha a cidade de um texto livre: "Salvador", "Salvador, Bahia", "Itapuã, Salvador". */
export function acha (txt) {
  const partes = sx(txt).split(/\s*[,/();]\s*|\s+-\s+/).filter(Boolean)
  let ult = null
  for (const [i, p] of partes.entries()) {
    const l = PORN.get(p); if (!l) continue
    const resto = partes.filter((_, j) => j !== i)
    const bate = resto.length && l.find((x) => resto.some((r) => x.reg.includes(r)))
    if (bate) return bate
    ult = l[0]
  }
  return ult
}
export function sugere (txt, n = 6) {
  const [p, ...r] = sx(txt).split(/\s*,\s*/)
  if (p.length < 2) return []
  const a = [], b = []
  for (const l of LUG) {
    const o = l.q === p ? a : l.q.startsWith(p) ? b : null
    if (o && o.length < n && r.every((x) => !x || l.reg.some((y) => y.startsWith(x)))) o.push(l)
  }
  return [...a, ...b].slice(0, n).map((l) => l.rot)
}

/* ---------- Data e hora ---------- */
/** "14:30", "14h30", "14h", "2h30 da tarde", "meio-dia". Devolve minutos ou null. */
export function leHora (v) {
  const s = sx(v)
  if (/^meio[- ]dia$/.test(s)) return 720
  if (/^meia[- ]noite$/.test(s)) return 0
  const m = s.match(/^(\d{1,2})(?:\s*(?:[:h.]|horas?)\s*(?:e\s*)?(\d{2})?)?\s*(?:min|m)?\s*(?:(?:da|de)?\s*(manha|tarde|noite|madrugada|am|pm))?$/)
  if (!m || (m[2] == null && !/h|manha|tarde|noite|madrugada|am|pm/.test(s))) return null
  let h = +m[1]; const mi = +(m[2] || 0)
  if (/tarde|noite|pm/.test(m[3] || '') && h < 12) h += 12
  else if (/am|madrugada|manha|noite/.test(m[3] || '') && h === 12) h = 0
  return h < 24 && mi < 60 ? h * 60 + mi : null
}
/** Milissegundos do relógio local, como se fosse UTC. Antes de 15/10/1582 a data é lida no calendário juliano. */
function relogio ({ a, m, d }, min) {
  if (a * 10000 + m * 100 + d < 15821015) {
    const y = a + 4800 - (m < 3), k = m > 2 ? m - 3 : m + 9
    const jd = d + Math.floor((153 * k + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083
    return (jd - 2440587.5 - 0.5) * 864e5 + min * 6e4
  }
  return Date.UTC(a, m - 1, d, 0, min)
}
export function dataVale ({ a, m, d }) { return m >= 1 && m <= 12 && d >= 1 && d <= [31, a % 4 || (a > 1582 && a % 100 === 0 && a % 400) ? 28 : 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] }
function desloca (ms, fuso) {
  const p = {}
  for (const x of new Intl.DateTimeFormat('en-US', { timeZone: fuso, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(ms)) p[x.type] = +x.value
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000
}
function emUTC (parede, fuso) { let u = parede - desloca(parede, fuso); u = parede - desloca(u, fuso); return u }

/* ---------- Céu ---------- */
export const SIGNOS = ['Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem', 'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes']
const GS = [...'♈♉♊♋♌♍♎♏♐♑♒♓'].map((x) => x + '\uFE0E')
const PLAN = [['Sun', 'Sol', '☉'], ['Moon', 'Lua', '☽'], ['Mercury', 'Mercúrio', '☿'], ['Venus', 'Vênus', '♀'], ['Mars', 'Marte', '♂'], ['Jupiter', 'Júpiter', '♃'], ['Saturn', 'Saturno', '♄'], ['Uranus', 'Urano', '♅'], ['Neptune', 'Netuno', '♆'], ['Pluto', 'Plutão', '♇']]
const ASP = [[0, 8, 'conjunção', 'com', 'j'], [180, 8, 'oposição', 'a', 't'], [120, 7, 'trígono', 'com', 'h'], [90, 7, 'quadratura', 'com', 't'], [60, 5, 'sextil', 'com', 'h']]
const quando = (ms) => MakeTime(new Date(ms))
const lonDe = (corpo, ms) => mod(Ecliptic(GeoVector(Body[corpo], quando(ms), true)).elon)
const dif = (a, b) => { const x = mod(a - b); return x > 180 ? x - 360 : x }

export function casas (ramc, eps, lat) {
  const s = Math.sin, c = Math.cos, R = ramc * G, E = eps * G, F = lat * G
  const mc = mod(Math.atan2(s(R), c(R) * c(E)) / G)
  let asc = mod(Math.atan2(c(R), -(s(R) * c(E) + Math.tan(F) * s(E))) / G)
  if (mod(asc - mc) > 180) asc = mod(asc + 180)
  const cusp = (base, fr) => {
    let ra = R + base * G
    for (let i = 0; i < 60; i++) {
      const t = Math.tan(F) * Math.tan(E) * s(ra)
      if (Math.abs(t) >= 1) return null
      const n = R + base * G + fr * Math.asin(t)
      if (Math.abs(n - ra) < 1e-10) { ra = n; break }
      ra = n
    }
    return mod(Math.atan2(s(ra), c(ra) * c(E)) / G)
  }
  let q = [cusp(30, 1 / 3), cusp(60, 2 / 3), cusp(120, 2 / 3), cusp(150, 1 / 3)]
  const placidus = q.every((x) => x != null)
  // Perto dos polos Placidus não existe: divide os quadrantes em três partes iguais (Porfírio).
  if (!placidus) { const a = mod(asc - mc) / 3, b = (180 - mod(asc - mc)) / 3; q = [mc + a, mc + 2 * a, asc + b, asc + 2 * b].map((x) => mod(x)) }
  const op = (x) => mod(x + 180)
  return { asc, mc, placidus, cusp: [asc, q[2], q[3], op(mc), op(q[0]), op(q[1]), op(asc), op(q[2]), op(q[3]), mc, q[0], q[1]] }
}
export function calcula (ms, lat, lon) {
  const t = quando(ms), eps = inclina(t).tobl
  const cs = casas(mod(SiderealTime(t) * 15 + lon), eps, lat)
  const naCasa = (l) => cs.cusp.findIndex((c, i) => mod(l - c) < mod(cs.cusp[(i + 1) % 12] - c)) + 1
  const pl = PLAN.map(([id, n, g]) => { const l = lonDe(id, ms); return { id, n, g, l, casa: naCasa(l), r: dif(lonDe(id, ms + 432e5), lonDe(id, ms - 432e5)) < 0 } })
  const asp = []
  for (let i = 0; i < pl.length; i++) for (let j = i + 1; j < pl.length; j++) for (const [g, orbe, n, prep, k] of ASP) { const o = Math.abs(Math.abs(dif(pl[i].l, pl[j].l)) - g); if (o <= orbe) asp.push({ a: pl[i], b: pl[j], n, prep, k, o }) }
  return { ...cs, pl, asp: asp.sort((x, y) => x.o - y.o) }
}
const sig = (l) => Math.floor(mod(l) / 30)
const grau = (x) => { const m = Math.floor(x * 60 + 1e-6); return `${Math.floor(m / 60)}°${String(m % 60).padStart(2, '0')}'` }

/* ---------- Leitura: o que o signo sugere em cada um dos três pontos ---------- */
const LEI = {
  sol: ['agir primeiro e abrir caminho', 'construir algo que dure e não abrir mão do que é seu', 'entender, conversar e não ficar preso a uma coisa só', 'proteger os seus e guardar o passado', 'ser reconhecido e deixar uma marca', 'ser útil e consertar o que está errado', 'encontrar equilíbrio e não ficar sozinho', 'ir até o fundo, mesmo que doa', 'ir mais longe e achar um sentido', 'chegar ao topo e honrar o dever', 'pensar por conta própria e mudar as regras', 'dissolver limites, sonhar e se entregar'],
  lua: ['reage na hora e esfria rápido', 'precisa de segurança, rotina e toque', 'fala do que sente para entender o que sente', 'sente tudo com força e não esquece', 'precisa ser visto e se fere com a indiferença', 'esconde a preocupação cuidando dos detalhes', 'evita o conflito e sofre com a grosseria', 'sente em segredo e com intensidade', 'foge do peso com humor e movimento', 'segura a emoção e se cobra demais', 'se afasta para conseguir sentir', 'absorve o que os outros sentem'],
  asc: ['direto e apressado', 'calmo e difícil de mover', 'curioso e falante', 'reservado e acolhedor', 'caloroso e impossível de ignorar', 'discreto e observador', 'gentil e diplomático', 'intenso e desconfiado', 'aberto e expansivo', 'sério e mais velho do que é', 'diferente e um pouco distante', 'suave e difícil de definir']
}

/* ---------- Desenho ---------- */
function roda (m) {
  const C = 250, xy = (l, r) => { const a = (180 + dif(l, m.asc)) * G; return [C + r * Math.cos(a), C - r * Math.sin(a)].map((v) => v.toFixed(1)) }
  const lin = (l, r1, r2, k) => { const [a, b] = xy(l, r1), [c, d] = xy(l, r2); return `<line class='${k}' x1='${a}' y1='${b}' x2='${c}' y2='${d}'/>` }
  const txt = (l, r, k, t) => { const [x, y] = xy(l, r); return `<text class='${k}' x='${x}' y='${y}'>${t}</text>` }
  const arco = (i) => { const [a, b] = xy(i * 30, 240), [c, d] = xy(i * 30 + 30, 240), [e, f] = xy(i * 30 + 30, 200), [g, h] = xy(i * 30, 200); return `<path class='e${i % 4}' d='M${a} ${b}A240 240 0 0 0 ${c} ${d}L${e} ${f}A200 200 0 0 1 ${g} ${h}Z'/>` }
  // Planetas próximos se afastam para os símbolos não se cobrirem; o traço marca a posição real.
  const p = m.pl.map((x) => ({ ...x, v: x.l })).sort((a, b) => a.l - b.l)
  for (let k = 0; k < 200; k++) { let mexeu = false; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], g = dif(b.v, a.v); if (g < 10.5) { const e = (10.6 - g) / 2; a.v -= e; b.v += e; mexeu = true } } if (!mexeu) break }
  return `<svg class='astr' viewBox='-20 -20 540 540' role='img' aria-label='Roda do mapa astral. As posições estão na tabela ao lado.'>
${SIGNOS.map((_, i) => arco(i) + txt(i * 30 + 15, 220, 'sg', GS[i])).join('')}
<circle cx='250' cy='250' r='200'/><circle cx='250' cy='250' r='112'/><circle cx='250' cy='250' r='92'/>
${m.cusp.map((c, i) => lin(c, 92, 200, i % 3 ? 'cs' : 'ax') + txt(c + mod(m.cusp[(i + 1) % 12] - c) / 2, 102, 'nc', i + 1)).join('')}
${m.asp.filter((a) => a.k !== 'j').map((a) => { const [x, y] = xy(a.a.l, 92), [z, w] = xy(a.b.l, 92); return `<line class='a${a.k}' x1='${x}' y1='${y}' x2='${z}' y2='${w}'/>` }).join('')}
${p.map((x) => lin(x.l, 200, 192, 'mk') + `<g><title>${x.n} em ${SIGNOS[sig(x.l)]}, ${grau(mod(x.l) % 30)}</title>${txt(x.v, 174, 'pl', x.g + '\uFE0E')}${txt(x.v, 148, 'gr', Math.floor(mod(x.l) % 30) + '°')}${x.r ? txt(x.v, 131, 'gr', 'R') : ''}</g>`).join('')}
${[['AC', m.asc], ['MC', m.mc]].map(([t, l]) => txt(l, 255, 'eix', t)).join('')}</svg>`
}
const tres = (l) => `<div class='ast3'>${l.map(([t, s, x]) => `<div><small class='m'>${t}</small><strong>${s}</strong>${x ? `<p>${x}</p>` : ''}</div>`).join('')}</div>`

/** nasc: {a,m,d}; hora e local são os textos da ficha. Devolve o HTML do mapa ou do que já dá para saber sem ele. */
export function html (nasc, hora, local) {
  const nota = (t) => `<p class='m'>${t}</p>`
  if (!dataVale(nasc)) return nota('Essa data não existe no calendário. Confira o dia e o mês.')
  const min = leHora(hora), cid = acha(local)
  const falta = []
  if (!(hora || '').trim()) falta.push('Falta a hora de nascimento.')
  else if (min == null) falta.push('Não entendi a hora. Escreva como 14:30 ou 14h30.')
  if (!(local || '').trim()) falta.push('Falta o local de nascimento.')
  else if (!cid) falta.push('Não achei essa cidade. Se o lugar for inventado, use a cidade real mais próxima.')
  if (falta.length) {
    // Sem hora ou lugar, vale o dia inteiro: se o signo muda no meio, mostra os dois.
    const p0 = relogio(nasc, min ?? 0), p1 = relogio(nasc, min ?? 1439)
    const a = cid ? emUTC(p0, cid.fuso) : p0 - 14 * 36e5, b = cid ? emUTC(p1, cid.fuso) : p1 + 12 * 36e5
    const faixa = (c, k) => { const x = sig(lonDe(c, a)), y = sig(lonDe(c, b)); return x === y ? [SIGNOS[x], LEI[k][x]] : [`${SIGNOS[x]} ou ${SIGNOS[y]}`, 'O signo muda nesse dia. Depende da hora e do local.'] }
    const [s, st] = faixa('Sun', 'sol'), [l, lt] = faixa('Moon', 'lua')
    return tres([['Sol, o que o move', s, cap(st)], ['Lua, como sente', l, cap(lt)], ['Ascendente, como chega', '?', 'Precisa da hora e do local.']]) + nota(falta.join(' '))
  }
  const parede = relogio(nasc, min), u = emUTC(parede, cid.fuso), m = calcula(u, cid.lat, cid.lon), [sol, lua] = m.pl
  const of = Math.round((parede - u) / 6e4), utc = `UTC${of < 0 ? '−' : '+'}${Math.floor(Math.abs(of) / 60)}${of % 60 ? ':' + String(Math.abs(of) % 60).padStart(2, '0') : ''}`
  const em = (l) => `${SIGNOS[sig(l)]} <small>${grau(mod(l) % 30)}</small>`
  return `${tres([['Sol, o que o move', em(sol.l), cap(LEI.sol[sig(sol.l)])], ['Lua, como sente', em(lua.l), cap(LEI.lua[sig(lua.l)])], ['Ascendente, como chega', em(m.asc), cap(LEI.asc[sig(m.asc)])]])}
<div class='astg'>${roda(m)}<div><table class='astt'><thead><tr><th>Planeta</th><th>Signo</th><th>Casa</th></tr></thead><tbody>${m.pl.map((x) => `<tr><td><span aria-hidden='true'>${x.g}\uFE0E</span> ${x.n}</td><td>${em(x.l)}${x.r ? " <small title='Retrógrado'>retr.</small>" : ''}</td><td>${x.casa}</td></tr>`).join('')}<tr><td>Meio do céu</td><td>${em(m.mc)}</td><td>10</td></tr></tbody></table></div></div>
<details class='asta'><summary>Aspectos entre os planetas (${m.asp.length})</summary><p class='m'>Traço cheio: harmonia (trígono e sextil). Traço tracejado: tensão (oposição e quadratura). Do mais exato ao mais aberto.</p><ul>${m.asp.map((x) => `<li>${x.a.n} em ${x.n} ${x.prep} ${x.b.n} <small class='m'>${grau(x.o)}</small></li>`).join('')}</ul></details>
<p class='m'>${esc(cid.rot)}, ${utc} nessa data. Zodíaco tropical, casas ${m.placidus ? 'de Placidus' : 'de Porfírio, porque Placidus não funciona tão perto do polo'}.${nasc.a * 10000 + nasc.m * 100 + nasc.d < 15821015 ? ' Data lida no calendário juliano, que valia antes de outubro de 1582.' : ''}</p>`
}
function cap (s) { return s[0].toUpperCase() + s.slice(1) }
