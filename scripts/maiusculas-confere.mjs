// Conferência das regras de maiúsculas: node scripts/maiusculas-confere.mjs (frases inventadas; o repositório é público)
import assert from 'node:assert/strict'
import { cena, texto } from '../src/maiusculas.js'
const R = [
  { id: '1', k: 'mai', v: 'Rastejante, Rastejador, Conselho do Farol, depois da Cheia, ORLA' },
  { id: '2', k: 'mai', v: 'Afundado, Afundada', q: 'nome', onde: '-pro' },
  { id: '3', k: 'mai', v: 'afundado, afundada', onde: '+pro' },
  { id: '4', k: 'mai', v: 'capitão, capitã, faroleiro, civil', ex: 'Defesa Civil' },
  { id: '5', k: 'mai', v: 'Regente', q: 'nome', ex: 'regente Lauro, cadeira de regente' },
  { id: '6', k: 'mai', v: 'regente Lauro' },
  { id: '7', k: 'fala' }
]
const v = (t, pt = '') => cena(t, R, pt, new Set(['abreu'])).map((x) => { assert.equal(t.slice(x.a, x.b).replace(/[*]/g, ''), x.e); return `${x.e}>${x.s[0]}` }).join(' ')
const casos = [
  ['Um rastejante e dois Rastejadores.', 'rastejante>Rastejante'], ['Os rastejadores vieram depois da cheia.', 'rastejadores>Rastejadores depois da cheia>depois da Cheia'],
  ['Depois da Cheia, o conselho do Farol caiu.', 'conselho do Farol>Conselho do Farol'], ['Soldado da Orla.', 'Orla>ORLA'], ['UM RASTEJANTE!', ''],
  ['Matou um afundado. O barco afundado e a área afundada. Foi afundado.', 'afundado>Afundado'], ['Três afundados subiram.', 'afundados>Afundados'],
  ['Matou um afundado.', '', 'pro'], ['Matou um Afundado.', 'Afundado>afundado', 'pro'],
  ['O Capitão Lauro e os Capitães. Capitão Lauro saiu. — Capitão, venha.', 'Capitão>capitão Capitães>capitães'], ['A Defesa Civil ajudou um Civil.', 'Civil>civil'],
  ['Falou com o regente. O regente Lauro riu. A cadeira de regente ficou.', 'regente>Regente'], ['— Boa notícia, regente.', 'regente>Regente'], ['Veio o Regente Lauro.', 'Regente Lauro>regente Lauro'],
  ['— E a barca? — Perguntou o velho.', 'Perguntou>perguntou'], ['— Nada — O velho respondeu — e tu?', 'O>o'], ['— Nada — Abreu disse.', ''], ['— Vieram? — perguntou — de onde?', 'de>De'],
  ['— Vieram? — perguntou — De onde?', ''], ['— Não, não — ela disse — e tu?', ''], ['— Vou. — Ela saiu.', ''], ['Viu um *rastejante* ali.', 'rastejante>Rastejante'], ['O vice-regente e o semicivil.', '']
]
for (const [t, e, pt] of casos) assert.equal(v(t, pt), e, t)
assert.equal(cena('Um rastejante.', [], '').length, 0)
assert.match(texto(R[1], () => 'Prólogo'), /Não vale em: Prólogo/)
console.log(`Tudo certo: ${casos.length} casos.`)
