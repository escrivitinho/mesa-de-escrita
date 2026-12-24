// Regras de maiúsculas e minúsculas que quem escreve cadastra em Revisão › Regras. Valem só para o projeto. Roda no aparelho, sem dicionário.
// Regra { k: 'mai', v, q, onde, ex, m }:
//   v     palavras ou expressões como devem aparecer, separadas por vírgula (o plural entra sozinho);
//   q     '' = sempre; 'nome' = só quando a palavra dá nome a alguém ou a alguma coisa ("um infectado", não "foi infectado");
//   onde  '' = no livro inteiro; '+id' = só nessa parte; '-id' = menos nessa parte;
//   ex    expressões que ficam como estão; m = observação.
// Regra { k: 'fala' }: o que acompanha a fala começa com minúscula, mesmo depois de ? ou !, e a fala que volta depois de ? ou ! começa com maiúscula.
import { limpa } from './gramatica/texto.js'

const lista = (s) => String(s || '').split(',').map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean)
const foge = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')
const baixa = (s) => s.toLowerCase().replace(/\s+/g, ' ')
const sobe = (s) => s[0].toUpperCase() + s.slice(1)
export const plurais = (w) => {
  const l = w.toLowerCase(), M = w.length > 1 && w === w.toUpperCase()
  if (/[\s-]/.test(w) || M || w.length < 3) return []
  if (/ão$/.test(l)) return ['ões', 'ães', 'ãos'].map((f) => w.slice(0, -2) + f)
  if (/m$/.test(l)) return [w.slice(0, -1) + 'ns']
  if (/[rz]$/.test(l)) return [w + 'es']
  if (/[aeiou]l$/.test(l)) return [w.slice(0, -1) + 'is'].concat(/il$/.test(l) ? [w.slice(0, -1) + 's'] : [])
  return /[aeiouáéíóúâêôã]$/.test(l) ? [w + 's'] : []
}
// Antes de um nome vêm artigo, preposição, pronome ou número.
const ANTES = /(?:^|[^\p{L}-])(?:[oa]s?|uns|uma?s?|d[eoa]s?|n[oa]s?|a[oà]s?|às?|pel[oa]s?|pr[oa]s?|n?uns|n?d?uma?s?|[nd]?es[st][ea]s?|[nd]?aquel[ea]s?|àquel[ea]s?|outr[oa]s?|cada|algum|alguma|alguns|algumas|nenhum|nenhuma|qualquer|muit[oa]s?|pouc[oa]s?|vári[oa]s|mais|meus?|minhas?|teus?|tuas?|seus?|suas?|noss[oa]s?|doi[s]|duas|três|quatro|cinco|seis|sete|oito|nove|dez|cem|\d+|primeir[oa]|segund[oa]|terceir[oa]|últim[oa]|próxim[oa]|com|sem|contra|entre|para|por|como|sobre)\s+$/iu
const COMECO = /(?:^|[.!?…:]["”’»')\]]*\s+|[—–]\s*|["“«]\s*)[\s"“‘«'([]*$/u
const vocativo = (antes, depois) => /,\s*$/.test(antes) && /^\s*(?:[.,!?…]|[—–]|$)/u.test(depois)

const mem = new Map()
function prepara (r) {
  const k = [r.v, r.ex].join('\n'); let p = mem.get(k)
  if (!p) {
    const f = new Map(), rx = (l) => l.length ? new RegExp(`(?<![\\p{L}\\d-])(?:${l.sort((a, b) => b.length - a.length).map(foge).join('|')})(?![\\p{L}\\d-])`, 'giu') : null
    for (const v of lista(r.v)) for (const w of [v, ...plurais(v)]) if (!f.has(baixa(w))) f.set(baixa(w), w)
    if (mem.size > 200) mem.clear()
    mem.set(k, p = { f, rx: rx([...f.values()]), ex: rx(lista(r.ex)) })
  }
  return p
}
const cabe = (r, pt) => !r.onde || (r.onde[0] === '+' ? r.onde.slice(1) === pt : r.onde.slice(1) !== pt)

function palavras (t, r, poe) {
  const { f, rx, ex } = prepara(r); if (!rx) return
  const fora = ex ? [...t.matchAll(ex)].map((q) => [q.index, q.index + q[0].length]) : []
  for (const q of t.matchAll(rx)) {
    const g = q[0], a = q.index, b = a + g.length, e = f.get(baixa(g)); if (!e) continue
    const lido = g.replace(/\s+/g, ' ')
    if (lido === e || (lido.length > 1 && lido === lido.toUpperCase())) continue // certo, ou grito em caixa alta
    const antes = t.slice(0, a), ini = COMECO.test(antes)
    if (ini && lido === sobe(e)) continue
    if (r.q === 'nome' && !ANTES.test(antes) && !vocativo(antes, t.slice(b))) continue
    if (fora.some(([x, y]) => a < y && b > x)) continue
    const s = ini ? sobe(e) : e
    poe({ id: 'mai-' + r.id, a, b, m: `Pela regra do livro, aqui é “${s}”.${r.m ? ` ${r.m.replace(/\.$/, '')}.` : ''}`, s: [s] })
  }
}

const ABRE = /^(?:[oa]s?|el[ea]s?|uma?|seus?|suas?)$/, VERBO = /(?:[oei]u|[aei]ram|disse|disseram|fez|quis|falava|dizia|perguntava|respondia|gritava)$/
function fala (t, r, nomes, poe) {
  const ab = t.match(/^\s*[—–]\s*/); if (!ab) return
  const s = []; let a = ab[0].length
  for (const q of t.slice(a).matchAll(/\s[—–](?=[\s,.;:!?])\s*/g)) { const p = ab[0].length + q.index; s.push([a, p]); a = p + q[0].length }
  s.push([a, t.length])
  for (let i = 1; i < s.length; i++) {
    const [x, y] = s[i], w = (t.slice(x, y).match(/^\p{L}+/u) || [''])[0]; if (!w) continue
    const l = w.toLowerCase(), ant = t.slice(...s[i - 1]).trimEnd()
    if (i % 2) {
      if (w[0] !== l[0] && !/[^.]\.$/.test(ant) && (ABRE.test(l) || (l.length > 3 && VERBO.test(l) && !nomes.has(l)))) poe({ id: 'mai-' + r.id, a: x, b: x + w.length, m: 'O que acompanha a fala começa com minúscula, mesmo depois de ? ou !.', s: [l] })
    } else if (w[0] === l[0] && /[?!]$/.test(t.slice(...s[i - 2]).trimEnd()) && !/[,;:]$/.test(ant)) poe({ id: 'mai-' + r.id, a: x, b: x + w.length, m: 'A fala que recomeça depois do narrador, em frase nova, leva maiúscula.', s: [sobe(w)] })
  }
}

const corta = (s, lado) => { if (s.length <= 70) return s; if (lado < 0) { const p = s.slice(-70); return '…' + p.slice(p.indexOf(' ') + 1) } const p = s.slice(0, 70); return p.slice(0, p.lastIndexOf(' ')) + '…' }

// Uma cena inteira. pt = id da parte do livro; nomes = nomes das fichas, em minúsculas. Devolve no formato dos achados da Gramática.
export function cena (txt, regras, pt = '', nomes = new Set()) {
  const rs = regras.filter((r) => (r.k === 'mai' || r.k === 'fala') && cabe(r, pt)), o = []; if (!rs.length) return o
  let base = 0
  for (const linha of txt.split('\n')) {
    const { t, m } = limpa(linha), l = []
    for (const r of rs) { const poe = (x) => { if (!l.some((y) => x.a < y.b && x.b > y.a)) l.push(x) }; r.k === 'fala' ? fala(t, r, nomes, poe) : palavras(t, r, poe) }
    for (const x of l.sort((p, q) => p.a - q.a)) {
      const a = m[x.a], b = m[x.b - 1] + 1
      o.push({ ...x, t: 'mai', ok: 1, a: base + a, b: base + b, sujo: b - a !== x.b - x.a, antes: corta(t.slice(0, x.a), -1), e: t.slice(x.a, x.b), depois: corta(t.slice(x.b), 1) })
    }
    base += linha.length + 1
  }
  return o
}

// A regra em palavras, para a tela e para a IA conectada. parte = função que dá o nome da parte pelo id.
export function texto (r, parte) {
  if (r.k === 'fala') return 'O que acompanha a fala começa com minúscula, mesmo depois de ? ou !. Quando a fala volta em frase nova, começa com maiúscula'
  const p = r.onde && parte(r.onde.slice(1))
  return `Escrever assim: ${lista(r.v).join(', ')}${r.q === 'nome' ? ' (só quando dá nome a alguém ou a alguma coisa)' : ''}${p ? `. ${r.onde[0] === '+' ? 'Só vale' : 'Não vale'} em: ${p}` : ''}${lista(r.ex).length ? `. Ficam como estão: ${lista(r.ex).join(', ')}` : ''}${r.m ? `. ${r.m}` : ''}`
}
if (typeof window !== 'undefined') window.MAI = { cena, texto }
