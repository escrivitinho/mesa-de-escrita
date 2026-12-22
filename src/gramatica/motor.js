// Motor de regras do LanguageTool (https://languagetool.org), portado do Java para o navegador.
// Copyright (C) 2005 Daniel Naber e colaboradores do LanguageTool. Este arquivo e o conteúdo de public/gramatica/
// seguem a licença GNU LGPL 2.1 (public/gramatica/LICENCA.txt). O porte lê as regras geradas por scripts/gramatica/gera.mjs.
import { Dicionario } from './dicionario.js'

const INFL = 1, NEG = 2, TESTA_ESP = 4, ESP = 8, MARCA = 16, PROX = 32, OMITE = 64, TEM_TXT = 128, NEUTRO = 256, UNEG = 512, UFIM = 1024
const INI = 'SENT_START', FIM = 'SENT_END', PAR = 'PARA_END'
const ERRO = '<mistake/>', SUG = '<suggestion>', FSUG = '</suggestion>', SOLETRE = '<pleasespellme/>'

const letra = (c) => /\p{L}/u.test(c), mai = (c) => /\p{Lu}/u.test(c), minu = (c) => /\p{Ll}/u.test(c)
export const tudoMai = (s) => !/\p{Ll}/u.test(s)
export const comMai = (s) => !!s && mai(s[0])
const capital = (s) => comMai(s) && !/\p{Lu}|\p{Lt}|\p{Lo}|\p{Lm}/u.test(s.slice(1))
const misto = (s) => !tudoMai(s) && !capital(s) && /\p{Lu}/u.test(s)
export function cap (s) {
  if (!s) return s
  if (s.length === 1) return s.toUpperCase()
  let p = 0; while (p < s.length - 1 && !/[\p{L}\p{N}]/u.test(s[p])) p++
  return s.slice(0, p) + s[p].toUpperCase() + s.slice(p + 1)
}
const branco = (s) => s !== '\u0001' && s !== '\u0002' && (/^[\u0000-\u0020]*$/.test(s) || /^[\u200B\u00A0\u202F\uFEFF]$/.test(s))

// Expressões regulares: compiladas uma vez, com memória do resultado por palavra.
const RX = new Map()
export function rx (s, ci) {
  const k = (ci ? 'i' : 'c') + s; let r = RX.get(k)
  if (!r) {
    let f = s; if (f.startsWith('(?i)')) { f = f.slice(4); ci = true }
    r = { f, fl: ci ? 'iu' : 'u', m: new Map(), re: null }; RX.set(k, r)
  }
  return r
}
function casa (r, s) {
  let v = r.m.get(s)
  if (v === undefined) {
    r.re ||= new RegExp('^(?:' + r.f + ')$', r.fl)
    v = s.length <= 250 && r.re.test(s)
    if (r.m.size > 20000) r.m.clear()
    r.m.set(s, v)
  }
  return v
}
const inteira = (p, s) => casa(rx(p), s)
// replaceAll do Java: "$1" vira o grupo; "$" de outro tipo não aparece nas regras.
const trocaTudo = (p, s, por) => { const r = rx(p); r.g ||= new RegExp(r.f, r.fl + 'g'); return s.replace(r.g, por) }

// Uma palavra com suas leituras possíveis. Cada leitura: {t: palavra, p: classe, l: lema}.
class Palavra {
  constructor (rs, ini) {
    this.r = rs; this.ini = ini; this.t = rs[0].t; this.br = branco(this.t); this.ss = rs[0].p === INI
    this.ea = false; this.im = false; this.ig = false; this.ch = null; this.confere()
  }

  confere () { this.nt = this.t !== '\n' && this.r.every((x) => x.p == null || x.p === FIM || x.p === PAR); this.lemas = this.r.every((x) => x.l === this.r[0].l) }
  get fs () { return this.tem(FIM) }
  get fp () { return this.tem(PAR) }
  tem (p) { return this.r.some((x) => x.p === p) }
  get fim () { return this.ini + this.t.length }
  copia () { const n = Object.create(Palavra.prototype); Object.assign(n, this); n.r = this.r.slice(); return n }
  poe (x) { if (this.r[this.r.length - 1].p == null) this.r = this.r.slice(0, -1).concat(x); else this.r = this.r.concat(x); if (x.t.length > this.t.length) this.t = x.t; this.confere() }
  marca (p) { if (!this.tem(p)) this.poe({ t: this.t, p, l: this.r[0].l }) }
  tira (x) {
    const l = []; let s = false, g = false
    for (const y of this.r) { if (!igual(y, x)) l.push(y); else if (y.p === FIM) s = true; else if (y.p === PAR) g = true }
    this.r = l.length ? l : [{ t: this.t, p: null, l: null }]; this.confere()
    if (s) this.marca(FIM); if (g) this.marca(PAR)
  }

  com (rs) {
    const n = new Palavra(rs.length ? rs : [{ t: this.t, p: null, l: null }], this.ini)
    if (this.fs) n.marca(FIM); if (this.fp) n.marca(PAR)
    n.ea = this.ea; n.ch = this.ch; n.im = this.im; n.ig = this.ig
    return n
  }

  re (p) { return this.r.some((x) => x.p != null && inteira(p, x.p)) }
}
function igual (a, b) {
  if (a.t === b.t && a.p === b.p && a.l === b.l) return true
  if (!b.t && b.l == null && b.p == null) return false
  return (!b.t || a.t === b.t) && (b.l == null || a.l === b.l) && (b.p == null || a.p === b.p)
}

class Frase {
  constructor (ps, txt) { this.ps = ps; this.txt = txt; this.refaz() }
  refaz () {
    this.tk = []; this.pos = []
    this.ps.forEach((p, i) => { if (!p.br || p.ss || p.fs || p.fp) { this.tk.push(p); this.pos.push(i) } })
    this.f = null; this.le = null
  }

  formas () {
    if (!this.f) { this.f = new Map(); this.tk.forEach((p, i) => { const k = p.t.toLowerCase(), l = this.f.get(k); l ? l.push(i) : this.f.set(k, [i]) }) }
    return this.f
  }

  lemas () {
    if (!this.le) {
      this.le = new Map()
      this.tk.forEach((p, i) => { for (const x of p.r) { const k = (x.l ?? x.t).toLowerCase(), l = this.le.get(k); if (!l) this.le.set(k, [i]); else if (l[l.length - 1] !== i) l.push(i) } })
    }
    return this.le
  }

  copia () { return new Frase(this.ps.map((p) => p.copia()), this.txt) }
}

export class Motor {
  constructor (d, classes, formas, ortografia) {
    this.T = d.T; this.M = d.M; this.d = d
    this.dc = new Dicionario(classes); this.df = new Dicionario(formas); this.dor = new Dicionario(ortografia)
    const lista = (l) => { const m = new Map(); for (const [w, lm, tg] of l) { const v = m.get(w); v ? v.push([lm, tg]) : m.set(w, [[lm, tg]]) } return m }
    this.mais = lista(d.mais); this.menos = lista(d.menos)
    this.sMais = lista(d.mais.map(([w, l, t]) => [l + '|' + t, w])); this.sMenos = lista(d.menos.map(([w, l, t]) => [l + '|' + t, w]))
    this.tags = [...new Set([...d.tags, ...d.mais.map((x) => x[2])])]
    this.cc = new Map(); this.cf = new Map(); this.ctag = new Map()
    for (const t of d.T) this.prepara(t)
    for (const r of d.regras) this.liga(r)
    for (const r of d.des) this.liga(r)
    this.idx = this.indice(d.regras)
    this.frases = d.frases.map(([q, a, b]) => ({ q, a: a ? rx2(a, 'g') : null, b: b ? rx2(b, 'y') : null }))
    this.multi = this.tabela(d.multi, true); this.glob = this.tabela(d.global.map((x) => [x, 'NPCN000']), false)
    this.confus = new Map(); for (const [a, b, p] of d.confus) this.confus.set(a, { t: b, p })
    this.ctx = d.contexto.filter((x) => x.length >= 6).map((x) => ({ w: [rx2(x[0]), rx2(x[1])], m: [x[2], x[3]], c: [rx2(x[4]), rx2(x[5])], e: [x[6], x[7]] }))
    this.un = { f: d.un.f, t: d.un.t }; this.und = { f: d.und.f, t: d.und.t }
  }

  prepara (t) {
    if (t.t != null && t.r && !t.ref) t.q = rx(t.t, !t.cs)
    else if (t.t != null && !t.r && !t.cs) t.lo = t.t.toLowerCase()
    if (t.p != null && t.pr) t.pq = rx(t.p)
    if (t.x) t.x = t.x.map((i) => this.T[i]); if (t.xp) t.xp = t.xp.map((i) => this.T[i]); if (t.and) t.and = t.and.map((i) => this.T[i])
    if (t.ref != null) t.ref = this.M[t.ref]
    t.min = t.f & OMITE ? 0 : 1; t.mx = t.m === -1 ? Infinity : t.m || 1; t.s ||= 0
  }

  liga (r) {
    if (r.tk) {
      r.tk = r.tk.map((i) => r.tu ? { ...this.T[i] } : this.T[i]); r.falta = r.tk.reduce((s, t) => s + (t.min ? 0 : 1), 0)
      if (r.h === 1) r.h = r.a
    }
    for (const k of ['s', 'so']) if (r[k]) r[k] = r[k].map((i) => this.M[i])
    if (r.me != null) r.me = this.M[r.me]
    if (r.ap) for (const a of r.ap) this.liga(a)
  }

  indice (rs) {
    const f = new Map(), l = new Map(), sem = []
    rs.forEach((r, i) => {
      const h = r.h; if (!h) { sem.push(i); return }
      const m = h.l ? l : f; for (const v of h.v) { const y = m.get(v); y ? y.push(i) : m.set(v, [i]) }
    })
    return { f, l, sem }
  }

  // ---------- frases e palavras ----------
  divide (txt) {
    const n = txt.length, est = new Map()
    for (const r of this.frases) {
      const poe = (p) => { if (p > 0 && p < n && !est.has(p)) { if (r.b) { r.b.lastIndex = p; if (!r.b.test(txt)) return } est.set(p, r.q) } }
      if (!r.a) { if (r.b) { for (let p = 1; p < n; p++) poe(p) } continue }
      r.a.lastIndex = 0; let m
      while ((m = r.a.exec(txt))) { poe(m.index + m[0].length); r.a.lastIndex = m.index + 1 }
    }
    const c = [...est].filter((x) => x[1]).map((x) => x[0]).sort((a, b) => a - b), o = []; let a = 0
    for (const p of [...c, n]) { if (p > a) o.push([a, txt.slice(a, p)]); a = p }
    return o
  }

  palavras (s) {
    const A = '\uE001', E = '\uE002', B = '\uE003', C = '\uE004', H = '\uE005'
    let x = s.replace(/(\d),(\d)/g, `$1${A}$2`)
    const i = x.indexOf('.')
    if (i >= 0 && i < x.length - 1) x = x.replace(/(\d{2})\.(\d{2})\.(\d{4})/g, `$1${B}$2${B}$3`).replace(/(\d)\.(\d)/g, `$1${B}$2`).replace(/(\d)\.([aoªºᵃᵒ][sˢ]?)/giu, `$1${B}$2`)
    x = x.replace(/(?<=^|[\s(])\d{1,3}( \d{3})+(?:[\uE001\uE003]\d+)?(?=\D|$)/g, (m) => m.replace(/ /g, E))
    x = x.replace(/(\d):(\d)/g, `$1${C}$2`).replace(/(\p{L})-(\p{L})-(\p{L})/gu, `$1${H}$2${H}$3`).replace(/(\p{L})-([\p{L}\d])/gu, `$1${H}$2`)
    const W = '°\\^\\-\\p{L}\\d\\u0300-\\u036F\\u00A8\\u2070-\\u209F\\uE001-\\uE005'
    this.pal ||= new RegExp(`[−@€£$¢¥¤]?[${W}]+[€£$%‰‱ºªᵃᵒˢ]?|[^${W}]`, 'giu')
    const o = []
    for (let [t] of x.matchAll(this.pal)) {
      if (o.length && /^[\uFE00-\uFE0F]$/.test(t)) { o[o.length - 1] += t; continue }
      t = t.replace(/\uE001/g, ',').replace(/\uE004/g, ':').replace(/\uE002/g, ' ').replace(/\uE003/g, '.').replace(/\uE005/g, '-')
      if (!t.includes('-') || this.classes(t.replace(/’/g, "'"))[0].p != null) o.push(t)
      else o.push(...t.split(/(-)/).filter(Boolean))
    }
    return o
  }

  busca (w) {
    let v = this.cc.get(w)
    if (!v) {
      const tira = this.menos.get(w)
      v = [...(this.mais.get(w) || []), ...this.dc.consulta(w)]
      if (tira) v = v.filter((a) => !tira.some((b) => a[0] === b[0] && a[1] === b[1]))
      if (this.cc.size > 60000) this.cc.clear()
      this.cc.set(w, v)
    }
    return v
  }

  classes (p) {
    const w = p.length > 1 ? p.replace(/’/g, "'") : p, lo = w.toLowerCase()
    const mis = w.includes('-') ? w.split('-').some(misto) : misto(w), m = (l) => l.map(([l, g]) => ({ t: w, p: g, l }))
    let o = m(this.busca(w))
    if (w !== lo && !mis) o = o.concat(m(this.busca(lo)))
    if (!o.length) {
      const q = w.match(/^\d+[\d,.]*\.?([oºᵒaªᵃ])([sˢ]?)$/)
      if (q) { const g = (/[oºᵒ]/.test(q[1]) ? 'M' : 'F') + (q[2] ? 'P' : 'S'), l = w.replace(/[oºᵒaªᵃ][sˢ]?/g, 'º'); o = [{ t: w, p: `NC${g}000`, l }, { t: w, p: `AO0${g}0`, l }] } else if (/^−?\d+[\d,.]*[°%]$/.test(w)) o = [{ t: w, p: 'NCMP000', l: w }]
    }
    if (!o.length && !mis && w.endsWith('mente') && this.dc.consulta(lo.slice(0, -5)).some((x) => /^(?:V.P..SF.|A[QO].[FC][SN].)$/.test(x[1]))) o = [{ t: w, p: 'RG', l: lo }]
    return o.length ? o : [{ t: w, p: null, l: null }]
  }

  // ---------- análise ----------
  analisa (txt, fimPar) {
    const ps = [new Palavra([{ t: '', p: INI, l: null }], 0)]; let i = 0, ant = null
    for (const t of this.palavras(txt)) {
      const p = new Palavra(this.classes(t), i); p.ea = ant != null && branco(ant) && ant !== ''; if (t.length > 1 && t.includes("'")) p.ch = ['containsTypewriterApostrophe']
      ps.push(p); i += t.length; ant = t
    }
    let u = ps.length - 1; while (u > 0 && ps[u].br) u--
    ps[u].marca(FIM)
    let f = new Frase(ps, txt)
    this.junta(f, this.glob, false); this.junta(f, this.multi, true); f.refaz()
    for (const r of this.d.des) f = this.desambigua(r, f)
    if (fimPar) { f.ps[f.ps.length - 1].marca(PAR); f.refaz() }
    return f
  }

  tabela (l, prim) {
    const t = { ie: new Map(), is: new Map(), e: new Map(), s: new Map() }
    const EX = new Set('a o as os um uma uns umas de do da dos das em no na nos nas por pelo pela pelos pelas com sem e ou para ao à aos às'.split(' '))
    for (const [w, g] of l) {
      const esp = w.indexOf(' ') > 0, m = esp ? t.e : t.s, vs = [w], up = w.toUpperCase()
      if (!/^[a-z]+[A-Z][A-Za-z]+$/.test(w) && up !== w && !m.has(up)) vs.push(up)
      if (prim) {
        const c = cap(w); if (c !== w && !m.has(c)) vs.push(c)
        if (esp && w.split(' ').every((x) => minu(x[0] || ''))) { vs.push(w.split(' ').map((x) => x ? x[0].toUpperCase() + x.slice(1) : x).join(' ')); vs.push(w.split(' ').map((x, i) => i && EX.has(x) ? x : cap(x)).join(' ')) }
      }
      for (const v of vs) {
        if (esp) { const q = v.split(' '); t.ie.set(q[0], Math.max(t.ie.get(q[0]) || 0, q.length)) } else t.is.set(v[0], 1)
        m.set(v, { p: g, l: w })
      }
    }
    return t
  }

  // Locuções e nomes de mais de uma palavra.
  junta (f, tb, limpa) {
    const a = f.ps, n = a.length, faz = (i, j, at) => {
      if (i === j) { if (at.p !== 'NPCN000' || a[i].nt) a[i].poe({ t: a[i].t, p: at.p, l: at.l }) } else { a[i].poe({ t: a[i].t, p: '<' + at.p + '>', l: at.l }); a[j].poe({ t: a[j].t, p: '</' + at.p + '>', l: at.l }) }
      for (let m = i; m <= j; m++) a[m].ig = true
    }
    for (let i = 0; i < n; i++) {
      if (!a[i].t) continue
      let tok = a[i].t; for (let k = i + 1; k < n && !a[k].br; k++) tok += a[k].t
      const mx = tb.ie.get(tok)
      if (mx) {
        let s = '', c = 0
        for (let j = i; j < n && j - i < 20; j++) {
          if (!a[j].br) { s += a[j].t; const at = tb.e.get(s); if (at) faz(i, j, at) } else { if (j > 1 && !a[j - 1].br) { s += ' '; c++ } if (c === mx) break }
        }
      }
      if (tb.is.has(tok[0])) { let s = ''; for (let j = i; j < n && !a[j].br && j - i < 20; j++) { s += a[j].t; const at = tb.s.get(s); if (at) faz(i, j, at) } }
    }
    if (!limpa) return
    let P = '', L = '', prox = ''
    for (let i = 0; i < n; i++) {
      if (a[i].br) continue
      const tem = (k, p, l) => a[k].r.some((x) => x.p === p && x.l === l)
      if (prox) { const x = { t: a[i].t, p: prox, l: L }; const f = tem(i, '</' + P + '>', L); if (f) { prox = ''; L = '' } a[i] = a[i].com([x]); continue }
      const c = a[i].r.filter((x) => x.p && x.p[0] === '<' && x.p.endsWith('>') && x.p[1] !== '/'); if (!c.length) continue
      let e = null, md = 0
      for (const x of c) for (let d = 1; i + d < n; d++) if (tem(i + d, '</' + x.p.slice(1), x.l)) { if (d > md) { md = d; e = x } if (d === md && x.p.slice(1, -2) !== 'NPCN000') e = x; break }
      if (!e) continue
      P = e.p.slice(1, -1); L = e.l
      a[i] = a[i].com([{ t: e.t, p: P, l: L }]); prox = P.startsWith('NC') ? 'AQ0' + P.slice(2, 4) + '0' : P
    }
  }

  // ---------- comparação de um elemento da regra com uma palavra ----------
  bate (e, x, p) {
    const f = e.f
    if ((f & TESTA_ESP) && ((f & ESP) !== 0) !== p.ea) return false
    if (f & TEM_TXT) {
      const s = f & INFL ? x.l ?? x.t : x.t
      const v = e.r ? (e.q ? casa(e.q, s) : false) : e.cs ? s === e.t : s === e.t || s.toLowerCase() === e.lo
      if (v === ((f & NEG) !== 0)) return false
    } else if (f & NEG) return false
    let c
    if (e.p == null || (e.pu && p.nt)) c = true
    else if (x.p == null) c = false
    else c = e.pr ? casa(e.pq, x.p) : e.p === x.p
    return c !== !!e.pn
  }

  exc (e, x, p) { if (e.x) for (const y of e.x) if (!(y.f & PROX) && this.bate(y, x, p)) return true; return false }
  excProx (e, x, p) { if (e.x) for (const y of e.x) if ((y.f & PROX) && this.bate(y, x, p)) return true; return false }

  resolve (e, ini, tk) {
    if (!e.ref) return e
    const p = tk[ini + e.ref.n]; if (!p) return { ...e, q: null }
    const n = { ...e }, m = e.ref, barra = '\\' + m.n
    let t = e.t || ''
    if (m.sp) { const a = this.alvo(m, p, null); if (a != null) { n.p = a; n.pr = m.pr; n.pn = e.f & NEG ? 1 : 0; n.pu = 0; if (m.pr) n.pq = rx(a) } t = t.split(barra).join('') } else { const s = this.formata(m, p, null, '', false).join('|'); t = t.split(barra).join(e.r ? s.replace(/[.*+?^${}()[\]\\]/g, '\\$&') : s) }
    n.t = t; n.f = t ? e.f | TEM_TXT : e.f & ~TEM_TXT; n.lo = t.toLowerCase(); n.q = e.r ? rx(t, !e.cs) : null
    return n
  }

  testa (S, e, ant, i, pulo) {
    const tk = S.tk, p = tk[i], r = S.r
    if (S.imune && p.im) return false
    const b = e.d, bs = ant && ant.d; let algum = false
    const uni = S.un ? [] : null, e2 = b.and ? e.and : null, ok = e2 ? new Array(e2.length + 1).fill(false) : null
    for (let k = 0; k < p.r.length; k++) {
      const x = p.r[k]
      if (!S.pm) { if (pulo > 0 && ant && this.excProx(ant.e, x, p)) S.pm = true; else if (pulo === 0 && i <= tk.length - 2 && this.excProx(e.e, tk[i + 1].r[0], tk[i + 1])) S.pm = true }
      if (S.pm) return false
      let lido = false, v = false
      if (!algum) { algum = v = this.bate(e.e, x, p); lido = true; if (ok) ok[0] ||= v }
      if (!algum && (!ant || !bs.x)) {
        if (b.p == null) { if (b.f & INFL) { if (p.lemas) return false } else return false } else if (!b.pn && p.nt) return false
      }
      if (r.gu) {
        if (!lido) { v = this.bate(e.e, x, p); if (ok) ok[0] ||= v }
        if (v && uni && b.u && !(b.f & NEUTRO)) uni.push(x)
        if (ok) { for (let q = 0; q < e2.length; q++) if (!ok[q + 1] && this.bate(e2[q], x, p)) ok[q + 1] = true; if (k + 1 === p.r.length) algum = algum && ok.every(Boolean) }
      }
    }
    if (algum) {
      for (const x of p.r) { if (this.exc(e.e, x, p)) return false; if (b.and) for (const g of b.and) if (this.exc(g, x, p)) return false }
      if (i > 0 && b.xp) for (const x of tk[i - 1].r) for (const y of b.xp) if (this.bate(y, x, tk[i - 1])) return false
      if ((b.f & NEUTRO) && S.neu) { const l = S.neu.get(b); l ? l.push(p) : S.neu.set(b, [p]) }
      if (uni && uni.length) { const l = S.un.get(b); l ? l.push(uni) : S.un.set(b, [uni]) }
    }
    return algum
  }

  // Procura o padrão da regra na frase e chama "acha" a cada ocorrência.
  procura (r, f, imune, unif, acha) {
    const tk = f.tk, n = r.tk.length, S = { tk, r, imune, un: r.tu ? new Map() : null, neu: r.tu ? new Map() : null, pm: false }
    const lim = r.ss ? 1 : Math.max(0, tk.length - n + 1) + r.falta
    if (r.a) {
      const m = r.a.l ? f.lemas() : f.formas(), v = r.a.v; let is = []
      for (const k of v) { const l = m.get(k); if (l) is = is.length ? is.concat(l) : l }
      if (v.length > 1 && is.length > 1) is = [...new Set(is)].sort((a, b) => a - b)
      for (const i of is) { const k = i - r.a.i; if (k >= 0 && k < lim) this.de(S, k, unif, acha) }
    } else for (let i = 0; i < lim; i++) this.de(S, i, unif, acha)
  }

  de (S, ini, unif, acha) {
    const { tk, r } = S, n = r.tk.length, pos = new Array(n).fill(0)
    let e = null, desl = 0, todos = false, c = 0, p1 = -1, pu = -1, m1 = -1, mu = -1, pulo = 0, om = 0
    if (S.un) { S.un.clear(); S.neu.clear() }
    const E = r.E || r.tk.map((d) => ({ d, e: d, and: d.and }))
    if (!r.E && !r.tk.some((d) => d.ref || (d.and && d.and.some((g) => g.ref)))) r.E = E // sem referência a outra palavra: serve para todas as frases
    for (let k = 0; k < n; k++) {
      const ant = e; e = E[k]
      if (e.d.ref) e.e = this.resolve(e.d, p1, tk)
      if (e.d.and && !r.E) e.and = e.d.and.map((g) => this.resolve(g, p1, tk))
      const prox = ini + k + desl - om; S.pm = false
      if (pulo + prox >= tk.length || pulo < 0) pulo = tk.length - (prox + 1)
      const mt = Math.min(prox + pulo, tk.length - (n - k) + r.falta)
      todos = false
      for (let m = prox; m <= mt; m++) {
        if (m >= tk.length) break
        todos = this.testa(S, e, ant, m, pulo)
        if (!e.d.min) {
          let achou = false
          for (let q = k + 1; q < n; q++) {
            if (this.testa(S, E[q], e, m, pulo)) { todos = true; om++; pos[c++] = 0; achou = true; break } else if (E[q].d.min > 0) break
          }
          if (achou) break
        }
        if (todos) {
          let mais = 0; for (let j = 1; j < e.d.mx && m + j < tk.length - (n - k - 1); j++) { if (this.testa(S, e, ant, m + j, pulo)) mais++; else break }
          pu = m + mais; const d = pu - prox; pos[c++] = d + 1
          pulo = this.traduz(r, e.d.s); desl += d
          if (p1 === -1) p1 = m
          if (e.d.f & MARCA) { if (m1 === -1) m1 = m; mu = pu }
          break
        }
      }
      if (!todos) break
    }
    if (todos && c === n) { const u = S.un ? this.unifica(S, unif, r) : undefined; if (u !== false) acha(pos, p1, pu, m1, mu, u) }
  }

  traduz (r, i) { if (!r.el || i < 0) return i; let j = 0; for (let k = 0; k < i; k++) j += r.el[k] || 0; return j }

  // Concordância entre palavras (gênero, número, pessoa).
  unifica (S, U, r) {
    let seq = [], eq = [], dentro = false, mant = {}, usados = {}, saida = null
    const zera = () => { seq = []; eq = []; dentro = false; mant = {} }
    const tipos = (feats, x) => {
      const o = {}
      for (const [k, v] of Object.entries(feats)) { for (const t of v?.length ? v : U.f[k]) { const e = this.T[U.t[k + '|' + t]]; if (!e) return null; if (this.bate(e, x, { ea: false, nt: x.p == null })) (o[k] ||= new Set()).add(t) } if (!o[k]) return null }
      return o
    }
    const valor = (feats) => seq.every((_, j) => eq[j].some((m) => m.ig || Object.keys(feats).every((k) => !m[k] || m[k].size > 0)))
    zera()
    let base = []
    for (const d of r.tk) {
      const neu = S.neu.get(d)
      if (neu) { for (const p of neu) { seq.push(p.r); eq.push(p.r.map(() => ({ ig: 1 }))) } continue }
      const gs = S.un.get(d); if (!gs) continue
      usados = d.u
      for (const g of gs) {
        let algum = false
        if (!dentro) {
          const rs = [], ms = []
          for (const x of g) { const m = tipos(d.u, x); if (m) { rs.push(x); ms.push(m) } algum = true }
          if (rs.length) { seq.unshift(rs); eq.unshift(ms) }
          base = ms.map((m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, new Set(v)]))); dentro = true
        } else {
          const rs = [], ms = []; mant = {}
          for (const x of g) {
            let foi = false; const aqui = {}
            for (const b of base) {
              let t = true
              for (const [k, v] of Object.entries(d.u)) { let f = false; for (const y of v?.length ? v : U.f[k]) if (b[k]?.has(y)) { const e = this.T[U.t[k + '|' + y]]; if (this.bate(e, x, { ea: false, nt: x.p == null })) { f = true; (mant[k] ||= new Set()).add(y); (aqui[k] ||= new Set()).add(y) } } t = t && f }
              foi = foi || t
            }
            if (foi) { rs.push(x); ms.push(aqui) }
          }
          if (rs.length) { seq.push(rs); eq.push(ms) }
          for (const l of eq) for (const m of l) if (!m.ig) for (const k of Object.keys(U.f)) if (m[k]) { if (mant[k]) m[k] = new Set([...m[k]].filter((y) => mant[k].has(y))); else delete m[k] }
          algum = rs.length > 0 && valor(d.u)
        }
        if ((d.f & UNEG) && algum) return false
        if ((d.f & UFIM) && g === gs[gs.length - 1]) {
          if (!algum && !(d.f & UNEG)) return false
          const o = []; let bom = seq.length > 0
          seq.forEach((rs, j) => { const l = rs.filter((_, i) => eq[j][i].ig || Object.keys(usados).every((k) => !eq[j][i][k] || eq[j][i][k].size > 0)); if (!l.length) bom = false; o.push(l) })
          saida = bom ? o : null
          zera()
        }
      }
    }
    return saida
  }

  podePular (r, f) {
    if (!r.h) return false
    const m = r.h.l ? f.lemas() : f.formas(), v = r.h.v
    if (v.length > m.size) { r.h.set ||= new Set(v); for (const k of m.keys()) if (r.h.set.has(k)) return false; return true }
    for (const k of v) if (m.has(k)) return false
    return true
  }

  // ---------- desambiguação ----------
  desambigua (r, f) {
    if (this.podePular(r, f)) return f
    let wh = f.ps, mudou = false; const tk = f.tk
    this.procura(r, f, false, this.und, (pos, p1, pu, m1, mu, uni) => {
      const de = tk[p1].ini, ate = tk[pu].fim
      if (r.fl) { const a = this.args(r.fa, tk.slice(p1, pu + 1), pos), t = tk[p1 + (+a.no) - 1]?.t; if (!this.parcial(a, t)) return }
      if (r.ap && r.ap.some((q) => !this.podePular(q, f) && this.trechos(q, f, true).some(([a, b]) => (a <= de && b >= de) || (a <= ate && b >= ate) || (a >= de && b <= ate)))) return
      wh = this.age(r, f, wh, uni, p1, mu, pos); mudou = true
    })
    if (!mudou) return f
    return new Frase(wh, f.txt)
  }

  parcial (a, t) {
    if (t == null) return false
    const m = ((a.prefix || '') + t + (a.suffix || '')).match(new RegExp('^(?:' + a.regexp + ')$', 'u')); if (!m) return false
    const l = this.classes(m[1] + (a.two_groups_regexp ? m[2] || '' : '')).filter((x) => x.p != null), t2 = l.some((x) => inteira(a.postag_regexp, x.p))
    return a.negate_pos ? l.length > 0 && !t2 : t2
  }

  trechos (r, f, imune) {
    const o = [], tk = f.tk
    this.procura(r, f, imune, this.un, (pos, p1, pu, m1, mu) => { const a = tk[m1 < 0 ? p1 : m1].ini, b = tk[Math.min(mu < 0 ? pu : mu, tk.length - 1)].fim; if (a < b) o.push([a, b]) })
    return o
  }

  age (r, f, ps, uni, p1, mu, pos) {
    const wh = ps.slice(), qt = pos.filter((x) => x).length; let st = 0, sc = r.sc || 0, ec = r.ec || 0, n = qt
    if (sc > 0) { st--; for (let l = 0; l <= sc && l < pos.length; l++) st += pos[l]; const w = sc; for (let j = 0; j <= w; j++) if (j < pos.length && pos[j] === 0) sc-- }
    if (ec < 0) for (let d = sc; d < pos.length; d++) if (pos[d] === 0) ec++
    if (mu !== -1) n += Math.max(mu + 1 - (p1 + st) - qt, 0)
    const lugar = (i) => f.pos[p1 + st + i], de = lugar(0), tam = n - sc + ec, ac = r.ac || 'IMMUNIZE', nr = r.nr
    const poe = (i, x) => { if (i != null && wh[i]) wh[i] = wh[i].com(x) }
    if (ac === 'IMMUNIZE') { for (let i = 0; i < tam; i++) { const p = wh[lugar(i)]; if (p) p.im = true } } else if (ac === 'IGNORE_SPELLING') { for (let i = 0; i < tam; i++) { const p = wh[lugar(i)]; if (p) p.ig = true } } else if (ac === 'UNIFY') { if (uni && uni.length === tam) uni.forEach((l, i) => poe(lugar(i), l)) } else if (ac === 'REMOVE') {
      if (nr?.length) { if (nr.length === tam) nr.forEach(([t, p, l], i) => wh[lugar(i)].tira({ t, p, l })) } else if (r.dp) for (const x of wh[de].r) if (x.p != null && inteira(r.dp, x.p)) wh[de].tira(x)
    } else if (ac === 'ADD') { if (nr?.length === tam) nr.forEach(([t, p, l], i) => { const q = wh[lugar(i)], w = t || q.t; q.poe({ t: w, p, l: l ?? w }) }) } else if (ac === 'FILTERALL') {
      for (let i = 0; i < tam; i++) {
        let e; if (pos[i + sc] > 0) e = r.tk[i + sc]; else { let k = 1; while (i + sc + k < r.tk.length + ec && pos[i + sc + k] === 0) k++; e = r.tk[i + k + sc] }
        const q = lugar(i); if (e && wh[q]) poe(q, this.filtra({ p: e.p, pr: 1 }, wh[q]))
      }
    } else if (ac === 'FILTER' && !r.me) { if (wh[de].re(r.dp)) poe(de, this.filtra({ p: r.dp, pr: 1 }, wh[de])) } else if (ac === 'ADDCHUNK') { /* não usado em português */ } else if (nr?.length) {
      if (nr.length === tam) nr.forEach(([t, p, l], i) => { const q = lugar(i), w = t || wh[q].t; poe(q, [{ t: w, p, l: l ?? w }]) })
    } else if (!r.me) {
      let l = ''; for (const x of wh[de].r) if (x.p === r.dp && x.l != null) l = x.l
      poe(de, [{ t: wh[de].t, p: r.dp, l: l || wh[de].r[0].l }])
    } else poe(de, this.filtra(r.me, wh[de]))
    return wh
  }

  filtra (m, p) {
    let w = p.r[0].t; const o = []
    if (m.sl) { p = p.com([{ t: p.t, p: m.p, l: m.l }]); w = p.t }
    if (m.rm != null && m.rr != null) w = trocaTudo(m.rm, w, m.rr)
    w = this.caixa(m, w, w)
    if (m.p != null) {
      if (m.pr) for (const x of p.r) if (x.p != null && inteira(m.p, x.p)) o.push({ t: w, p: m.pp != null ? trocaTudo(m.p, x.p, m.pp) : x.p, l: x.l })
      if (!o.length) { let l = ''; for (const x of p.r) if (x.p != null) { if (x.p === m.p && x.l != null) l = x.l; if (!l) l = p.r[0].l; o.push({ t: w, p: m.p, l }) } }
      if (p.fs) o.push({ t: p.t, p: FIM, l: p.r[0].l }); if (p.fp) o.push({ t: p.t, p: PAR, l: p.r[0].l })
    }
    return o.length ? o : p.r
  }

  // ---------- sugestões ----------
  caixa (m, s, am) {
    if (!s) return s
    switch (m.cc) {
      case 'PRESERVE': return comMai(am) ? (tudoMai(am) ? s.toUpperCase() : cap(s)) : s
      case 'STARTLOWER': return s[0].toLowerCase() + s.slice(1)
      case 'STARTUPPER': return cap(s)
      case 'ALLUPPER': return s.toUpperCase()
      case 'FIRSTUPPER': return cap(s.toLowerCase())
      case 'ALLLOWER': return s.toLowerCase()
    }
    return s
  }

  formas (l, g) {
    const k = l + '|' + g; let v = this.cf.get(k)
    if (!v) {
      v = this.df.consulta(k).map((x) => x[0]).concat((this.sMais.get(k) || []).map((x) => x[0]))
      const t = this.sMenos.get(k); if (t) v = v.filter((x) => !t.some((y) => y[0] === x))
      if (this.cf.size > 20000) this.cf.clear()
      this.cf.set(k, v)
    }
    return v
  }

  flexiona (l, g, re) {
    if (!re) return this.formas(l, g)
    let ts = this.ctag.get(g); if (!ts) { try { ts = this.tags.filter((t) => inteira(g, t)) } catch { ts = [] } this.ctag.set(g, ts) }
    return ts.flatMap((t) => this.formas(l, t))
  }

  alvo (m, p, orig) {
    const ts = (m.sl ? orig || p : p).r.map((x) => x.p).filter((x) => x != null && inteira(m.p, x))
    const a = ts.length ? ts[ts.length - 1] : m.p
    if (m.pp == null) return a
    if (m.sl) return ts.length ? trocaTudo(m.p, a, m.pp) : a
    return (ts.length ? ts : [a]).map((t) => trocaTudo(m.p, t, m.pp)).join('|')
  }

  formata (m, tkn, tk, pulados, conf) {
    let p = tkn; const orig = tkn
    if (m.sl) p = new Palavra([{ t: m.l, p: m.p ?? null, l: m.l }], 0)
    if (m.is === 'FOLLOWING') p = null
    let o = ['']
    if (p) {
      let s = p.t; if (m.rm != null) s = trocaTudo(m.rm, s, m.rr ?? '')
      o = [s]
      if (m.p != null) {
        const w = new Set()
        if (m.pr) {
          let uma = false
          for (const x of p.r) if (x.l == null) { if (x.p == null) { w.add(p.t); uma = true } else if (x.p === INI || x.p === FIM || x.p === PAR) { if (!uma) w.add(p.t); uma = true } else uma = false }
          if (!uma) { const a = this.alvo(m, p, orig); for (const x of p.r) if (x.l != null) for (const y of this.flexiona(x.l, a, true)) w.add(y) }
          o = w.size ? [...w].sort((a, b) => a < b ? -1 : 1) : ['(' + p.t + ')']
        } else { for (const x of p.r) if (x.l != null) for (const y of this.formas(x.l, m.p)) w.add(y); o = [...w].sort((a, b) => a < b ? -1 : 1) }
      }
    }
    const am = m.sl ? orig.t : p ? p.t : ''
    o = o.map((s) => this.caixa(m, s, am))
    if (m.is && pulados) o = o.map((s) => s + pulados)
    if (m.ck && conf) o = o.map((s) => this.classes(s)[0].p == null ? ERRO : s)
    return o
  }

  // Preenche \1, \2… da mensagem com as palavras do texto, já flexionadas.
  mensagem (r, tk, pos, p1, msg, ms) {
    if (!msg) return ''
    let c = 0, feito = 0, novo = false; const lm = ms ? ms.slice() : [], num = []
    for (let volta = 0; volta < 200; volta++) {
      const b = msg.indexOf('\\', feito); if (b < 0 || !/[1-9]/.test(msg[b + 1] || '')) break
      const q = msg.slice(b + 1).match(/^\d+/)[0], j = +q - 1; let rep = 0, prox = 0
      for (let l = 0; l <= Math.min(j, pos.length - 1); l++) rep += pos[l]
      if (j + 1 < pos.length) prox = p1 + rep + pos[j + 1]
      if (lm.length) {
        if (c < lm.length) {
          num[j] = c
          const v = j >= pos.length || pos[j] !== 0 ? this.junto(r, lm[c], j, p1 + rep, tk, prox) : ['']
          const e = msg.slice(0, b), d = msg.slice(b + 1 + q.length)
          if (v.length === 1) {
            if (!v[0]) {
              if ((e.endsWith(' ') && d.startsWith(FSUG)) || (e.endsWith(' ') && /^[\s,:;.!?]/.test(d))) msg = e.slice(0, -1) + d
              else if (e.endsWith('suggestion>') && d.startsWith(' ')) msg = e + d.slice(1)
              else msg = e + d
              feito = e.length
            } else { msg = e + v[0] + d; feito = e.length + v[0].length }
          } else msg = varias(v, e, d)
          c++; novo = true
        } else lm.push(lm[num[j] || 0])
      }
      if (!novo) { const t = tk[p1 + rep - 1]?.t ?? ''; msg = msg.slice(0, feito) + msg.slice(feito).split('\\' + (j + 1)).join(t); feito = Math.max(feito, b + t.length) }
    }
    return msg.replace(/<suggestion><pleasespellme\/>[^<>()]*?(?:\([^<>()]*?\)|<mistake\/>)[^<>()]*?<\/suggestion>/g, '').split(SUG + SOLETRE).join(SUG)
  }

  junto (r, m, j, i, tk, prox) {
    const um = (x, n) => {
      let s = ''; if (n > 1 && m.is) for (let k = x + 1; k < x + n && tk[k]; k++) { if (tk[k].ea && !(k === x + 1 && m.is === 'FOLLOWING')) s += ' '; s += tk[k].t }
      return this.formata(m, tk[Math.min(x, tk.length - 1)], tk, s, true)
    }
    const len = r.el && j < r.el.length ? r.el[j] : 1
    if (len === 1) return um(i - 1, prox - i)
    let o = ['']
    for (let k = 0; k < len; k++) { const v = um(i - 1 + k, prox - (i + k)); o = o.flatMap((a) => v.map((b) => a + (a && !/^[.,;:!?…]/.test(b) ? ' ' : '') + b)) }
    return o
  }

  preserva (ms, msg) { if (ms?.length && msg) { const i = msg.indexOf(SUG) + SUG.length + (msg.includes(SOLETRE) ? SOLETRE.length : 0); return !ms.some((m) => !m.mo && m.cc && msg[i] === '\\') } return true }

  args (fa, tk, pos) {
    const o = {}
    for (const a of (fa || '').trim().split(/\s+/)) { const i = a.indexOf(':'); if (i < 0) continue; let v = a.slice(i + 1); if (/^\\\d+$/.test(v)) { let c = 0; for (let k = 0; k < +v.slice(1); k++) c += pos[k]; v = tk[c - 1]?.t ?? '' } o[a.slice(0, i)] = v }
    return o
  }

  // ---------- regras ----------
  aplica (r, f) {
    if (r.rx) return this.expressao(r, f)
    let o = this.casos(r, f)
    if (o.length && r.ap) {
      let c = f.copia()
      for (const a of r.ap) c = this.desambigua(a, c)
      if (c.ps.some((p) => p.im)) o = this.casos(r, c)
    }
    return o
  }

  casos (r, f) {
    const tk = f.tk, o = []
    this.procura(r, f, true, this.un, (pos, p1, pu, m1, mu) => {
      const msg = this.mensagem(r, tk, pos, p1, r.m, r.s), fora = this.mensagem(r, tk, pos, p1, r.o, r.so)
      let st = 0; if (r.sc > 0) { for (let l = 0; l <= Math.min(r.sc, pos.length - 1); l++) st += pos[l]; st-- }
      let q = Math.min(p1 + st, tk.length - 1), t1 = tk[q]
      const ws = tk.slice(q, pu + 1).map((p) => p.t), guarda = this.preserva(r.s, r.m) && this.preserva(r.so, r.o), aj = !r.nac
      const tm = aj && guarda && ws.every(tudoMai) && ws.some(letra) && (t1.t.replace(/'/g, '').length > 1 || pu > q)
      let cm = comMai(t1.t) && guarda
      if (t1.ss && tk.length > p1 + st + 1) { t1 = tk[p1 + st + 1]; cm = comMai(t1.t) }
      cm = cm && aj
      if (m1 === -1) m1 = p1
      let a = tk[m1].ini; if (m1 >= 1 && (msg.includes(SUG + ',') || fora.includes(SUG + ','))) a = tk[m1 - 1].fim
      const b = tk[Math.min(mu === -1 ? pu : mu, tk.length - 1)].fim
      if (a >= b || (msg.includes(SOLETRE) && !msg.includes(SUG) && !fora.includes(SUG))) return
      const orig = f.txt.slice(a, b), sg = []
      for (const [, s] of (msg + fora).matchAll(/<suggestion>([\s\S]*?)<\/suggestion>/g)) {
        if (s.includes(ERRO)) continue
        let v = s; if (tm && !(misto(v) && !v.includes(' '))) { if (orig !== v.toUpperCase()) v = v.toUpperCase() } else if (cm) v = cap(v)
        if (!sg.includes(v)) sg.push(v)
      }
      let c = { r, a, b, m: msg.split(SOLETRE).join('').split(ERRO).join(''), s: sg }
      if (r.fl) c = this.filtro(r, c, tk.slice(p1, pu + 1), pos)
      if (c) o.push(c)
    })
    o.sort((x, y) => x.a - y.a || x.b - y.b)
    const l = []; for (let i = 0; i < o.length; i++) { const m = o[i]; while (i + 1 < o.length && m.a <= o[i + 1].a && m.b >= o[i + 1].b) i++; l.push(m) }
    return l
  }

  expressao (r, f) {
    const x = rx(r.rx); x.g2 ||= new RegExp(x.f, x.fl + 'dg'); const o = []; x.g2.lastIndex = 0
    for (const q of f.txt.matchAll(x.g2)) {
      const [a, b] = q.indices[r.mg || 0] || [0, 0]; if (b <= a) continue
      let i = 0; const enche = (t, ms) => {
        return (t || '').replace(/\\(\d)/g, (z, n) => {
          let v = q[+n] ?? ''; const m = ms?.[i++]; if (m?.rr != null) { const w = rx(m.rm); v = this.caixa(m, v.replace(new RegExp(w.f, w.fl), m.rr), v) } return v
        })
      }
      const m = enche(r.m, r.s); i = 0; const n = enche(r.o, r.so), s = []
      for (const [, v] of (m + n).matchAll(/<suggestion>([\s\S]*?)<\/suggestion>/g)) { const w = q.index === 0 && comMai(f.txt) ? cap(v) : v; if (!s.includes(w)) s.push(w) }
      o.push({ r, a, b, m, s })
    }
    return o
  }

  filtro (r, c, pt, pos) {
    const g = this.args(r.fa, pt, pos), poe = (s) => ({ ...c, s: [c.s[0].split('{suggestion}').join(s).split('{Suggestion}').join(cap(s)).split('{SUGGESTION}').join(s.toUpperCase())] })
    if (r.fl === 'PortugueseEnclisisFilter') {
      const v = pt[+g.verbPos], p = pt[+g.pronounPos]; if (!v || !p) return null
      const ts = []
      for (const x of p.r) { if (x.t === 'nos') { ts.push('PP1CPO00'); if (/(m|ão|õe)$/.test(v.t)) ts.push('PP3MPA00'); break } if (x.p?.startsWith('PP')) ts.push(g.convertToAccusative === 'true' && x.p.endsWith('N00') ? x.p.slice(0, -3) + 'A00' : x.p) }
      if (!ts.length) return null
      const x = v.r.find((y) => y.p?.startsWith('V')), s = new Set(); if (x) for (const t of ts) for (const w of this.formas(x.l, x.p + ':' + t)) s.add(capital(v.t) ? cap(w) : tudoMai(v.t) ? w.toUpperCase() : w)
      return { ...c, s: [...s] }
    }
    if (r.fl === 'PortugueseProclisisFilter') {
      const s = new Set()
      for (const x of pt[pt.length - 1].r) {
        if (!x.p?.startsWith('V') || !x.p.includes(':')) continue
        const w = this.formas(x.l, x.p.split(':')[0])[0], [v, n] = x.t.split('-'); if (!w || !n) continue
        const T = { lo: ['o'], no: ['o'], la: ['a'], na: ['a'], los: ['os'], las: ['as'], nas: ['as'], nos: /(m|ão|õe)$/.test(v) ? ['nos', 'os'] : ['nos'] }
        for (const y of T[n] || [n]) s.add(y + ' ' + w)
      }
      return { ...c, s: [...s] }
    }
    if (r.fl === 'RegularIrregularParticipleFilter') {
      const p = pt.find((y) => y.ini === c.a), x = p?.r.filter((y) => y.p?.startsWith('VMP')).pop(); if (!x) return null
      const u = x.p.slice(-1), fs = this.flexiona(x.l, x.p.slice(0, -1) + (u === 'C' ? '[MC]' : `[${u}C]`), true), re = (s) => /(do|dos|da|das)$/i.test(s); if (fs.length < 2) return null
      const irr = /^RegularToIrregular$/i.test(g.direction); if (irr !== re(p.t)) return null
      const s = fs.slice(0, 2).find((y) => re(y) !== irr); return s ? poe(s) : null
    }
    if (r.fl === 'ConfusionCheckFilter') {
      const w = this.confus.get(g.form.toLowerCase()); if (!w || !inteira(g.postag, w.p)) return null
      if (g.gendernumberFrom) {
        const p = pt[+g.gendernumberFrom - 1], G = [['MS', 'V.P..SM', 'M', 'S'], ['MP', 'V.P..PM', 'M', 'P'], ['FS', 'V.P..SF', 'F', 'S'], ['FP', 'V.P..PF', 'F', 'P'], ['CP', 'V.P..P.', 'MF', 'P'], ['CS', 'V.P..S.', 'MF', 'S']].find(([k, v]) => p.re(`[NAPD].+${k}.*|${v}`))
        if (!G || !inteira(`NC[${G[2]}C][${G[3]}N]000|A..[${G[2]}C][${G[3]}N].|V.P..${G[3]}${G[2].length > 1 ? '.' : G[2]}`, w.p)) return null
      }
      return poe(w.t)
    }
    return c
  }

  // Todos os casos de uma frase, sem escolher entre os que se sobrepõem.
  frase (f) {
    const c = new Set(this.idx.sem), o = []
    for (const k of f.formas().keys()) for (const i of this.idx.f.get(k) || []) c.add(i)
    for (const k of f.lemas().keys()) for (const i of this.idx.l.get(k) || []) c.add(i)
    for (const i of [...c].sort((a, b) => a - b)) o.push(...this.aplica(this.d.regras[i], f))
    return o
  }
}
const rx2 = (s, f = '') => { const c = s.startsWith('(?i)'); return new RegExp(s.replace(/^\(\?i\)/, ''), f + (c ? 'iu' : 'u')) }
function varias (v, e, d) {
  const i = e.lastIndexOf(SUG), se = i >= 0 ? e.slice(i + SUG.length) : '', ini = se ? e.slice(0, i) + SUG : e
  const k = d.indexOf(FSUG), sd = k >= 0 ? d.slice(0, k) : '', fim = sd ? d.slice(k) : d, corta = e.indexOf(FSUG) < i
  return ini + v.map((x, z) => se + x + sd + (z < v.length - 1 && corta ? FSUG + ', ' + SUG : '')).join('') + fim
}
