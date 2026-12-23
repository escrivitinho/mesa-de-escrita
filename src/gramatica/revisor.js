// Revisão de um texto da Mesa: junta as regras do LanguageTool, as da Mesa, a pontuação e a ortografia,
// escolhe uma só observação por trecho e separa o que está dentro de fala.
import { Motor, comMai } from './motor.js'
import { regrasMesa } from './regras-mesa.js'
import { sugere } from './sugestoes.js'

export const TIPOS = { conc: 'Concordância e regência', crase: 'Crase e acento', troca: 'Palavra trocada', pont: 'Pontuação', orto: 'Ortografia' }

// Formas da fala e da internet que o dicionário não traz e que não são erro num romance.
const FALADO = new Set('tô praí pralá pracá pronde prum pruma ocê ocês cumé comé tamo tavam colé coé qualé mó sussa ih opa epa ops bróder vamo bença ó vixe vixi oxe oxi ôxe véi véio peraí pera perai péra vô aff mermão vc vcs tb tbm pq blz kkk kkkk rs rsrs hahaha haha hehe ahn hmm hm hum aham uhum ahã uhu iá ôh ôô ôo êta xô simbora borimbora mainha painho painha voinha voinho nóis nois sô uá mano mina parça rolê zap zapzap whats insta tiktok facetime podcast smartphone delivery notebook online offline wi-fi wifi selfie playlist spoiler shopping spray show shows jeans blazer cooktop barman bartender lounge skate skatista fashion vibe crush ghosting date dates match podpá pódio fi cumpade cumade compadi muié mulé fio véa oxente armaria ôxi maluvido mainhá'.split(' '))
const FALA_OK = new Set(['CONFUSED_WORDS', 'MISSPELLING', 'COMPOUNDING', 'CASING', 'PUNCTUATION', 'TYPOGRAPHY', 'EGGCORNS', 'SEMANTICS', 'BR_SPELLING', 'TRANSLATION_ERRORS'])
const FALA_ID = /CRASE|^O_QUE_OUVE|^OUVE|MAIS_MAS|^MAS_BR|^QUERO_MAS|^ATOA|^AGENTE|^HEIN|FASSO|CERTEZA_BR|REPENTE_BR|^AS_VE[ZS]ES|NADA_HAVER|^DE_VÊS|^MASSAJEM|POSSO_POÇO|^NAO_E_ADJ|SAI_SAÍ|^À_|^AO_MEIO|SOBRE_MESA/
const FALA_NAO = /^COMMA_1$|VERB_COMMA|CONTRACOES|^ENCIMA|ESTAR_TER|^ALTERNATIVE/
const RX_CRASE = /CRASE|^À_|^AS_VE[ZS]ES|^SAIR_AS_RUAS|DAR_À_LUZ|A_DIST[AÂ]NCIA|^ATOA|ACENTUA|ACCENTUATED|^DIACRITICS|SAI_SAÍ|^NAO_E_ADJ|^LOOSE_ACCENTS|^PARONYM_|^CONFUSION_.*(?:[ÁÉÍÓÚÂÊÔÃÕÀ])/
const nomeR = (id) => id.replace(/\[.*/, '')
function tipoLT (r) {
  const id = nomeR(r.id)
  if (RX_CRASE.test(id) || /crase|acento/i.test(r.m || '')) return 'crase'
  if (r.c === 'PUNCTUATION' || r.c === 'TYPOGRAPHY' || /VIRGULA$/.test(id)) return 'pont'
  if (['CONFUSED_WORDS', 'SEMANTICS', 'EGGCORNS', 'TRANSLATION_ERRORS'].includes(r.c) || /CONFUS|OUVE|MAS_BR|AGENTE/.test(id)) return 'troca'
  if (['MISSPELLING', 'COMPOUNDING', 'CASING', 'BR_SPELLING'].includes(r.c) || /_BR$/.test(id) && !/_(?:EM|O|P)_BR$|HAVIAM|EXISTE|SOMOS|CONSISTE|MENAS/.test(id)) return 'orto'
  return 'conc'
}

// Tira as marcas da Mesa (negrito, itálico, fio, alinhamento) guardando de onde veio cada letra.
export function limpa (bruto) {
  const m = []; let t = '', i = 0
  const s = bruto.match(/^\{[ecdj]\}\s*/); if (s) i = s[0].length
  while (i < bruto.length) {
    const c = bruto[i]
    if (c === '\u2060') { i++; continue }
    if (c === '*' || (c === '=' && bruto[i + 1] === '=') || (c === '+' && bruto[i + 1] === '+')) { i += c === '*' ? 1 : 2; continue }
    if (c === '[' && (bruto[i + 1] === '?' || bruto[i + 1] === '!')) { const f = bruto.indexOf(']', i); if (f > 0) { i = f + 1; if ((!t || t.endsWith(' ')) && bruto[i] === ' ') i++; continue } }
    t += c; m.push(i); i++
  }
  m.push(bruto.length)
  return { t, m }
}

// Trechos de fala de um parágrafo: depois do travessão de abertura, alternando com a narração; e o que está entre aspas.
export function falas (t) {
  const o = [], ab = t.match(/^\s*[—–-]\s*/)
  if (ab) {
    let a = ab[0].length, dentro = true
    for (const q of t.slice(a).matchAll(/\s[—–-](?=[\s,.;:!?])|[—–](?=[,.;:]?\s)/g)) { const p = ab[0].length + q.index; if (dentro) o.push([a, p]); dentro = !dentro; a = p + q[0].length }
    if (dentro) o.push([a, t.length])
  }
  for (const q of t.matchAll(/“[^”]*(?:”|$)|"[^"]*(?:"|$)|«[^»]*(?:»|$)/g)) o.push([q.index, q.index + q[0].length])
  return o
}
const REP_OK = /^(?:blá|bla|se|já|logo|fácil|tuk|tum|toc|tic|tac|nhem|ha|he|hi|hã|lá|la|ai|ei|oi|xô|psiu|não|sim|muito|quase|bem|pá|pum|bum|tim|ti|ah|oh|ô|que|como|para|era|vai|vem|calma|anda|corre|há|dia|gota|passo|cara|frente|pouco|um|dois|três|\d+)$/iu

export class Revisor {
  constructor (dados, classes, formas, ortografia) {
    this.M = new Motor(dados, classes, formas, ortografia)
    this.ignora = new Set(dados.ignora); this.naoSugere = new Set(dados.naoSugere); this.abrev = new Set(dados.abrev.map((x) => x.toLowerCase()))
    this.troca = new Map(Object.entries(dados.troca)); this.dialeto = new Map(Object.entries(dados.dialeto))
    this.contexto = dados.contexto.filter((x) => !/pass/.test(x[0] + x[1])).map(([a, b, x, y, c, d]) => { const r = (s) => new RegExp('^(?:' + s.replace(/^\(\?i\)/, '') + ')$', 'iu'); return { a: r(a), b: r(b), x, y, c: r(c), d: r(d) } })
    this.mem = new Map(); this.sug = new Map()
  }

  existe (w) { const o = this.M.dor; return o.resto(w).length > 0 }
  conhece (w) {
    if (w.length < 2 || !/\p{L}/u.test(w) || /\d/.test(w)) return true
    const v = w.replace(/’/g, "'"), lo = v.toLowerCase()
    if (this.existe(v) || (v !== lo && (this.existe(lo) || this.existe(lo[0].toUpperCase() + lo.slice(1)))) || this.ignora.has(v) || this.ignora.has(lo) || FALADO.has(lo)) return true
    if (/(\p{L})\1\1/u.test(lo)) return true
    if (/^(?:[bcdfghjklmnpqrstvwxyz]+|(?:[khaeu]{4,}))$/.test(lo) && lo.length < 9) return true
    if (v.includes('-')) { const p = v.split('-').filter(Boolean); if (p.every((x) => x.length < 3 || this.conhece(x)) && p.some((x) => this.conhece(x) && x.length > 2)) return true }
    if (v.includes("'")) return v.split("'").every((x) => x.length < 3 || this.conhece(x))
    return false
  }

  sugestoes (w) {
    let s = this.sug.get(w)
    if (!s) {
      const m = comMai(w), tudo = w.length > 1 && w === w.toUpperCase()
      s = [...new Set(sugere(this.M.dor, w).filter((x) => !this.naoSugere.has(x.toLowerCase())).map((x) => tudo ? x.toUpperCase() : m ? x[0].toUpperCase() + x.slice(1) : x))]
      this.sug.set(w, s)
    }
    return s
  }

  // Um parágrafo já limpo. Devolve os achados com posições dentro dele.
  paragrafo (t) {
    let r = this.mem.get(t); if (r) return r
    r = []; this.mem.set(t, r); if (!/\p{L}{2}/u.test(t)) return r
    const M = this.M, ds = falas(t), fala = (a) => ds.some(([x, y]) => a >= x && a < y), ig = new Set(), ss = M.divide(t)
    let k = 0
    const poe = (x) => r.push({ pri: 0, s: [], ...x, fala: fala(x.a) })
    for (const [de, s] of ss) {
      const f = M.analisa(s, ++k === ss.length)
      for (const p of f.ps) if (p.ig) ig.add(de + p.ini)
      for (const c of M.frase(f)) {
        const id = nomeR(c.r.id), orig = s.slice(c.a, c.b)
        if (/^COLOCACAO/.test(id) && f.tk.some((p) => p.ini === c.a && p.r.some((x) => /^V.N/.test(x.p || '')))) continue // depois de infinitivo o pronome pode ficar
        if (id === 'AUXILIARY_VERB_INFINITIVE' && /sse(?:m|mos)? \p{L}+ri(?:a|am|amos)$/u.test(orig)) continue // "se pudesse iria"
        if (id === 'IR_CONTRACTION_NOUN' && /(?:^|\P{L})(?:foi|foram|fora|fosse|era)\s*$/iu.test(s.slice(0, c.a))) continue
        const seco = (x) => x.replace(/[,–-]| (?=[,–-])/g, ''), sg = c.s.filter((x) => x !== orig && !/^\(.*\)$/.test(x) && !(c.r.c === 'GRAMMAR' && /[,–-]/.test(x) && seco(x) === seco(orig))); if (c.s.length && !sg.length) continue
        poe({ id, a: de + c.a, b: de + c.b, t: tipoLT(c.r), m: c.m.replace(/<\/?suggestion>/g, (x) => x[1] === '/' ? '”' : '“').replace(/<[^>]+>/g, ''), s: sg.slice(0, 3), pri: c.r.pri || 0, ok: (FALA_OK.has(c.r.c) || FALA_ID.test(id)) && !FALA_NAO.test(id) || (id === 'GENERAL_NUMBER_AGREEMENT_ERRORS' && /^(?:o|a|um|uma|esse|essa|este|esta|meu|minha|seu|sua) .*s$/i.test(orig)) })
      }
      for (const c of regrasMesa(M, f, k === ss.length)) poe({ ...c, s: c.id === 'mesa-forma-vos' ? this.sugestoes(s.slice(c.a, c.b)).filter((x) => x !== s.slice(c.a, c.b)) : c.s, a: de + c.a, b: de + c.b, pri: 20, ok: !!c.f })
      this.miudos(s, f, de, poe)
    }
    this.pontua(t, ss, poe)
    for (const q of t.matchAll(/\p{L}[\p{L}\d]*(?:['’\-]\p{L}[\p{L}\d]*)*/gu)) {
      const w = q[0], a = q.index, b = a + w.length, tr = this.troca.get(w.toLowerCase())
      if (tr) { poe({ id: 'mesa-acento', a, b, t: 'crase', m: 'Falta o acento.', s: tr.map((x) => comMai(w) ? x[0].toUpperCase() + x.slice(1) : x), pri: 5, ok: 1 }); continue }
      if (this.conhece(w)) continue
      if (ig.has(a) || /[@/\\_]/.test(t[a - 1] || '') || /[@/\\_]/.test(t[b] || '')) continue
      const br = this.dialeto.get(w.toLowerCase())
      const ini = !/[\p{L}\d,;:)”]\s*$/u.test(t.slice(0, a))
      poe({ id: 'mesa-palavra', a, b, t: 'orto', w, nome: comMai(w), ini, m: br ? 'Grafia de Portugal.' : 'Palavra fora do dicionário.', s: br ? [].concat(br) : null, pri: -50, ok: 1 })
    }
    r.sort((x, y) => x.a - y.a || x.b - y.b)
    const l = escolhe(r); r.length = 0; r.push(...l)
    return r
  }

  // Palavra repetida e palavra errada para o contexto.
  miudos (s, f, de, poe) {
    for (const q of s.matchAll(/(?<![\p{L}\d-])(\p{L}+)(\s+)(\1)(?![\p{L}\d-])/giu)) {
      if (REP_OK.test(q[1]) || q[1] !== q[3] && comMai(q[3])) continue
      poe({ id: 'mesa-repetida', a: de + q.index, b: de + q.index + q[0].length, t: 'orto', m: 'Palavra repetida.', s: [q[1]], pri: 15, ok: 1 })
    }
    for (const c of this.contexto) {
      const tk = f.tk
      for (let i = 1; i < tk.length; i++) {
        const w = tk[i].t, A = c.a.test(w), B = !A && c.b.test(w); if (!A && !B) continue
        const mau = tk.some((p, j) => j !== i && (A ? c.d : c.c).test(p.t)), bom = tk.some((p, j) => j !== i && (A ? c.c : c.d).test(p.t))
        if (mau && !bom) { const [x, y] = A ? [c.x, c.y] : [c.y, c.x], v = w.replace(new RegExp(x, 'i'), y); if (v !== w && this.conhece(v)) poe({ id: 'mesa-contexto', a: de + tk[i].ini, b: de + tk[i].fim, t: 'troca', m: `Pelo assunto da frase, talvez seja “${v}”.`, s: [v], pri: 2, ok: 1 }) }
      }
    }
  }

  pontua (t, ss, poe) {
    const p = (id, a, b, m, s, ok = 1) => poe({ id: 'mesa-' + id, a, b, t: 'pont', m, s: s == null ? [] : [s], pri: 1, ok })
    for (const q of t.matchAll(/(?<=\S) {2,}(?=\S)/g)) p('espacos', q.index, q.index + q[0].length, 'Espaço a mais.', ' ')
    for (const q of t.matchAll(/(?<=[\p{L}\d]) +(?=[,;:!?](?!\p{L})|\.(?!\.|\d|\p{L}))/gu)) p('espaco-antes', q.index, q.index + q[0].length + 1, 'Não há espaço antes deste sinal.', t[q.index + q[0].length])
    for (const q of t.matchAll(/(?<=\p{L})[,;:!?](?=\p{L})/gu)) p('espaco-depois', q.index, q.index + 1, 'Falta o espaço depois do sinal.', q[0] + ' ')
    for (const q of t.matchAll(/(?<=[^\s(\[“‘«—])—(?=(.?))/gu)) p('travessao', q.index, q.index + 1, 'Falta o espaço antes do travessão.', /[\p{L}\d]/u.test(q[1]) ? ' — ' : ' —')
    for (const q of t.matchAll(/(?<=\p{Ll}{2})\.(?=\p{Lu}\p{Ll})/gu)) p('espaco-depois', q.index, q.index + 1, 'Falta o espaço depois do ponto.', '. ')
    for (const q of t.matchAll(/,,+|(?<!\.)\.\.(?!\.)|(?<!\.)\.,|,\.(?!\.)|;;+|::+/g)) { if (q[0] === '.,' && this.abrev.has((t.slice(0, q.index + 1).match(/\S+$/) || [''])[0].toLowerCase())) continue; p('sinal-duplo', q.index, q.index + q[0].length, 'Sinal de pontuação duplicado.', q[0][0]) }
    for (const q of t.matchAll(/(?<=\p{L}{3})\. +(\p{Ll})/gu)) {
      const an = (t.slice(0, q.index + 1).match(/[\p{L}.]+$/u) || [''])[0].toLowerCase(); if (this.abrev.has(an)) continue
      p('minuscula', q.index + q[0].length - 1, q.index + q[0].length, 'Depois de ponto final, a frase começa com maiúscula.', q[1].toUpperCase())
    }
    const d = t.match(/^\s*[—–]\s*(\p{Ll})/u); if (d) p('minuscula', d[0].length - 1, d[0].length, 'A fala começa com maiúscula.', d[1].toUpperCase())
    for (const [x, y, n] of [['(', ')', 'O parêntese'], ['[', ']', 'O colchete'], ['“', '”', 'A aspa'], ['«', '»', 'A aspa']]) {
      let ab = -1, so = -1; for (let i = 0; i < t.length; i++) { if (t[i] === x) ab = i; else if (t[i] === y) { if (ab < 0 && !(y === ')' && /(?:^|\s)[\p{L}\d]$/u.test(t.slice(0, i)))) so = i; ab = -1 } }
      if (ab >= 0) p('par', ab, ab + 1, n + ' abre e não fecha neste parágrafo.'); if (so >= 0) p('par', so, so + 1, n + ' fecha sem ter aberto.')
    }
    const as = [...t.matchAll(/"/g)]; if (as.length % 2) { const q = as[as.length - 1]; p('par', q.index, q.index + 1, 'Há uma aspa sem par neste parágrafo.') }
    const e = t.trimEnd(), u = e.length
    if (u > 45 && /\p{Ll}$/u.test(e) && /[.!?,…]/.test(e) || (u > 12 && /^\s*[—–]/.test(e) && /\p{Ll}$/u.test(e))) { const w = e.match(/[\p{L}-]+$/u)[0]; p('final', u - w.length, u, 'O parágrafo termina sem pontuação.', w + '.') }
  }

  // Texto inteiro de uma cena, com as marcas da Mesa. As posições voltam em relação ao texto original.
  cena (bruto, nomes) {
    const o = []; let base = 0
    for (const linha of bruto.split('\n')) {
      const { t, m } = limpa(linha)
      for (const x of this.paragrafo(t)) {
        if (x.w && nomes && x.w.split(/[-'’]/).every((y) => nomes.has(y.toLowerCase()) || this.conhece(y))) continue
        const a = x.a < x.b || !x.a ? m[x.a] : m[x.a - 1] + 1, b = x.b > x.a ? m[x.b - 1] + 1 : a
        o.push({ ...x, a: base + a, b: base + b, sujo: b - a !== x.b - x.a, antes: corta(t.slice(0, x.a), -1), e: t.slice(x.a, x.b), depois: corta(t.slice(x.b), 1) })
      }
      base += linha.length + 1
    }
    return o
  }
}

function corta (s, lado) {
  if (s.length <= 70) return s
  if (lado < 0) { const p = s.slice(-70); return '…' + p.slice(p.indexOf(' ') + 1) }
  const p = s.slice(0, 70); return p.slice(0, p.lastIndexOf(' ')) + '…'
}

// Um achado só por trecho: vence a prioridade, depois o trecho maior.
function escolhe (l) {
  const o = []; let ant = null
  for (const x of l) {
    if (!ant) { ant = x; continue }
    if (x.a >= ant.b && !(x.a === ant.a)) { o.push(ant); ant = x; continue }
    if (x.pri > ant.pri || (x.pri === ant.pri && x.b - x.a >= ant.b - ant.a)) ant = x
  }
  if (ant) o.push(ant)
  return o
}
