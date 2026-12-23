// Monta public/gramatica/ a partir do LanguageTool 6.8 (LGPL 2.1). Uso, com Java e Maven instalados:
//   node scripts/gramatica/gera.mjs <pasta com language-pt e portuguese-pos-dict descompactados> <pasta com languagetool-core descompactado> <bruto.json feito por Exporta.java>
import fs from 'node:fs'
import path from 'node:path'
const [, , PT, CORE, BRUTO] = process.argv
const SAI = new URL('../../public/gramatica/', import.meta.url).pathname
const ler = (p) => fs.readFileSync(p, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && l[0] !== '#')
const res = (f) => path.join(PT, 'org/languagetool/resource/pt', f), reg = (f) => path.join(PT, 'org/languagetool/rules/pt', f)

// Só gramática e ortografia. Ficam de fora estilo, formalidade, clareza e "encurte a frase": isso é voz do autor.
const CATS = new Set(['GRAMMAR', 'SYNTAX', 'CASING', 'MISC', 'CONTRACTIONS', 'PUNCTUATION', 'CONFUSED_WORDS', 'SEMANTICS', 'EGGCORNS', 'TRANSLATION_ERRORS', 'MISSPELLING', 'COMPOUNDING', 'TYPOGRAPHY', 'BR_SPELLING', 'GENERAL'])
// Implicâncias de estilo e regras de texto técnico, que só fariam barulho num romance.
const FORA = new Set(`A_MAIORIA_SINGULAR LOCUCOES_ADVERBIAIS_REDUPLICADAS GREETING_COMMA REGARDS_COMMA ET_AL TRADEMARK SERVICEMARK R_SYMBOL COPYRIGHT ARROWS EQUAL_OR_X PLUS_MINUS SPACES_BETWEEN_OPERATORS
 CHEMICAL_FORMULAS_TYPOGRAPHY KELVIN GRAU_KELVIN URL_VALIDATION FOLHA_A_4 YEAR_NUMBER_FORMAT SPACE_GAMA_TEMPORAL SPACE_AFTER_ARCAIC_CONTRACTION MULHER_CARTEIRO MULHER_MÚSICO PARASITO_BR PARASITOS_BR
 ACABAR_COM_O_NAMORO PÔR_PERGUNTAS CAPTURAR_IMAGENS AMOR_PELA_LÍNGUA APELAR_À_LUTA-FÉ OVELHA_RANHOSA CONDICIONAR_EM_MUITO BOLOS-REI ANDARES-MODELOS A_QUE_SERVE_ISTO_ISSO DAR_OS_BONS_DIAS PERFILHAR_DA_DOUTRINA_DE
 ASSUNTO_ASSUNTOS_A_ESCLARECER ATREVIMENTO_A SERVIR_A_FAZER AJUDAR_QUE_SE_FAÇA MINORIAS_ÉTNICAS VOTOS_BRANCOS WEEKDAY_TO_WEEKDAY O_QUANTO_ANTES_BR A_NIVEL PIZZA_MARGARITA PHILLIPS UM_MIL_BR
 VERB_COMMA_CONJUNCTION ALTERNATIVE_CONJUNCTIONS_COMMA ENUMERATION_COMMAS UPPERCASE_AFTER_COMMA ESQUECER_VERB POSSIVELMENTE_CONJUNTIVO AO90_CARDINAL_POINTS_CASING LOWERCASE_RARE_WORDS_GEOGRAPHICAL
 CONTRACOES_OBRIGATORIAS MELHOR_EDUCADO MAIS_BEM_MELHORES CONFUSÃO_NADA_DEMAIS`.split(/\s+/))
const FILTROS = new Set(['RegularIrregularParticipleFilter', 'PortugueseEnclisisFilter', 'PortugueseProclisisFilter', 'ConfusionCheckFilter', 'NoDisambiguationPortuguesePartialPosTagFilter'])

// Expressão regular do Java para a do navegador (modo "u"). (?i) no começo vira o prefixo "(?i)", que o motor entende.
// Quando só um pedaço ignora maiúsculas, esse pedaço é escrito com as duas formas de cada letra.
const duas = (s) => s.replace(/\\.|\p{L}/gu, (x) => x[0] === '\\' || x.toLowerCase() === x.toUpperCase() ? x : `[${x.toLowerCase()}${x.toUpperCase()}]`)
export function rx (s) {
  if (s == null) return s
  const meio = s.search(/(?!^)\(\?i\)/)
  if (meio > 0 && !s.startsWith('(?i)')) s = s.slice(0, meio) + s.slice(meio).split('(?i)').map(duas).join('')
  let ci = false, m
  while ((m = s.match(/^\(\?(-?)([iu]+)\)/))) { if (m[2].includes('i')) ci = !m[1]; s = s.slice(m[0].length) }
  let o = '', cl = 0
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '\\') {
      const n = s[++i]
      if (/[A-Za-z0-9]/.test(n)) { o += '\\' + n; if ((n === 'p' || n === 'P' || n === 'u') && s[i + 1] === '{') { const f = s.indexOf('}', i); o += s.slice(i + 1, f + 1); i = f } } else if (/[\^$\\.*+?()[\]{}|/]/.test(n) || (n === '-' && cl)) o += '\\' + n
      else o += n
      continue
    }
    if (c === '[') { if (cl++) continue; o += c; if (s[i + 1] === '^') { o += '^'; i++ } if (s[i + 1] === ']') { o += '\\]'; i++ } continue }
    if (c === ']') { if (!cl) { o += '\\]'; continue } if (--cl) continue; o += c; continue }
    if (cl) { o += /[(){}|/]/.test(c) ? '\\' + c : c; continue }
    if (c === '{' && !/^\{\d+(,\d*)?\}/.test(s.slice(i))) { o += '\\{'; continue }
    if (c === '}' && !/\{\d+(,\d*)?$/.test(o)) { o += '\\}'; continue }
    if (c === '+' && /[*+?}]$/.test(o) && !/\\([*+?}]|[pPu]\{[^}]*\})$/.test(o)) continue
    o += c
  }
  return (ci ? '(?i)' : '') + o
}
const vale = (s) => { try { RegExp('^(?:' + s.replace(/^\(\?i\)/, '') + ')$', 'u'); return true } catch { return false } }

const b = JSON.parse(fs.readFileSync(BRUTO))
const T = [], TI = new Map(), M = [], MI = new Map(), fora = []
let ruim = false
const RX = (s) => { const r = rx(s); if (r != null && !vale(r)) ruim = true; return r }
const guarda = (A, I, o) => { const k = JSON.stringify(o); let i = I.get(k); if (i == null) { I.set(k, i = A.length); A.push(o) } return i }
const mat = (m) => { const o = { ...m }; if (o.pr) o.p = RX(o.p); if (o.rm != null) o.rm = RX(o.rm); if (o.rr != null) o.rr = troca(o.rr); if (o.pp != null) o.pp = troca(o.pp); return guarda(M, MI, o) }
const troca = (s) => s.replace(/\\(.)/g, '$1')
const tok = (t) => {
  const o = { ...t }; delete o.or; delete o.ph; delete o.c; delete o.cr
  if (o.r && (o.t.startsWith('(?-i)') || o.t.lastIndexOf('(?i)') > 0)) o.cs = 1
  if (o.r) { if (o.ref) o.t = rx(o.t); else o.t = RX(o.t) }
  if (o.pr) o.p = RX(o.p)
  for (const k of ['x', 'xp', 'and']) if (o[k]) o[k] = o[k].map(tok)
  if (o.ref) o.ref = mat(o.ref)
  return guarda(T, TI, o)
}
function regra (r) {
  ruim = false
  const o = { id: r.id }
  if (r.id && FORA.has(nome(r))) { fora.push(r.id + ' (dispensada)'); return null }
  if (r.fl && !FILTROS.has(r.fl)) { fora.push(r.id + ' ' + r.fl); return null }
  for (const k of ['h', 'a', 'sc', 'ec', 'tu', 'gu', 'ss', 'fl', 'fa', 'el', 'nac', 'ac']) if (r[k] != null) o[k] = r[k]
  if (o.a && o.h && JSON.stringify(o.a) === JSON.stringify(o.h)) o.h = 1
  if (r.rx != null) { o.rx = RX(r.rx); if (r.mg) o.mg = r.mg } else o.tk = r.tk.map(tok)
  if (r.dp != null) o.dp = RX(r.dp)
  if (r.me) o.me = mat(r.me)
  if (r.nr) o.nr = r.nr
  if (r.ap) { o.ap = r.ap.map(regra).filter(Boolean) }
  if (r.msg != null) { o.c = r.cat; o.m = r.msg; if (r.out) o.o = r.out; if (r.sm?.length) o.s = r.sm.map(mat); if (r.smo?.length) o.so = r.smo.map(mat); if (r.pri) o.pri = r.pri; o.d = r.d }
  if (ruim) { fora.push(r.id + ' regex'); return null }
  return o
}
const nome = (x) => x.id.replace(/\[.*/, '')
const regras = b.regras.filter((r) => CATS.has(r.cat) && !r.off && !r.pk).map(regra).filter(Boolean)
const des = b.des.map(regra).filter(Boolean)
const un = (u) => ({ f: u.f, t: Object.fromEntries(Object.entries(u.t).map(([k, v]) => [k, tok(v)])) })
const srx = fs.readFileSync(path.join(CORE, 'org/languagetool/resource/segment.srx'), 'utf8')
const xml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
const frases = []
for (const n of ['GeneralImportant', 'Portuguese', 'Default']) {
  const m = srx.match(new RegExp(`<languagerule languagerulename="${n}">([\\s\\S]*?)</languagerule>`))
  for (const r of m[1].replace(/<!--[\s\S]*?-->/g, '').matchAll(/<rule break="(yes|no)">\s*<beforebreak>([\s\S]*?)<\/beforebreak>\s*<afterbreak>([\s\S]*?)<\/afterbreak>/g)) {
    const a = rx(xml(r[2])), d = rx(xml(r[3])); if (!vale(a) || !vale(d)) { fora.push('frase ' + a); continue }
    frases.push([r[1] === 'yes' ? 1 : 0, a, d])
  }
}
const pares = (f) => ler(f).map((l) => l.split('#')[0].trim())
const saida = {
  versao: 'LanguageTool 6.8', T, M, regras, des, un: un(b.un), und: un(b.und), frases,
  mais: ler(res('added.txt')).map((l) => l.split('\t')), menos: ler(res('removed.txt')).map((l) => l.split('\t')),
  tags: ler(res('portuguese_tags.txt')),
  multi: pares(res('multiwords.txt')).map((l) => l.split('\t')).filter((x) => x.length === 2),
  global: pares(path.join(CORE, 'org/languagetool/resource/spelling_global.txt')),
  troca: Object.fromEntries(pares(reg('replace_orthography.txt')).map((l) => { const [a, c] = l.split('='); return a.split('|').map((x) => [x, c.split('|')]) }).flat()),
  confus: [...pares(reg('confusion_pairs.txt')), ...pares(reg('pt-BR/confusion_pairs.txt'))].map((l) => l.split(';')),
  contexto: pares(reg('wrongWordInContext.txt')).map((l) => l.split('\t').map((x, i) => (i < 2 || i === 4 || i === 5) ? rx(x) : x)),
  dialeto: Object.fromEntries(pares(res('dialect_alternations.txt')).map((l) => { const [br, pt] = l.split('='); return [pt.toLowerCase(), br] })),
  ignora: [...pares(res('spelling.txt')), ...pares(res('ignore.txt'))], naoSugere: pares(res('do_not_suggest.txt')), abrev: pares(res('abbreviations.txt'))
}
fs.writeFileSync(SAI + 'regras.json', JSON.stringify(saida))
fs.copyFileSync(res('portuguese.dict'), SAI + 'classes.dict')
fs.copyFileSync(res('portuguese_synth.dict'), SAI + 'formas.dict')
fs.copyFileSync(res('spelling/pt-BR.dict'), SAI + 'ortografia.dict')
console.log(regras.length, 'regras,', new Set(regras.map(nome)).size, 'grupos;', des.length, 'de desambiguação; frases', frases.length, '; fora:', fora.length)
console.log(fora.join('\n'))
