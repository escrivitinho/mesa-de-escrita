// Confere o aviso do que já existe e as propostas de termo, nota e ficha do conector: node scripts/parecidos-confere.mjs
import assert from 'node:assert/strict'
import { parecidos } from '../src/parecidos.js'
import { usa, confere, FERRAMENTAS } from '../src/conector.js'

const D = {
  titulo: 'Teste', cenas: [{ id: 'c1', txt: 'O Clarão veio.', cap: '1' }], regras: [{ k: 'mai', v: 'Vigília' }],
  fichas: [{ id: 'p1', t: 'p', n: 'Rita Teles', al: 'Rita, Ritinha', d: 'Pescadora' }, { id: 'l1', t: 'l', n: 'Casa da Rita', al: 'Casa da Rita' }, { id: 'l2', t: 'l', n: 'Farol Velho', al: 'Farol Velho' }],
  mundo: [{ id: 'm1', cat: 'História', n: 'A Grande Seca', txt: 'Durou três anos.' }], gloss: [{ id: 'g1', n: 'Clarão', v: '', d: '', mai: '' }]
}
const nomes = (n, t) => parecidos(n, D, t).map((p) => p.nome)
assert.deepEqual(nomes('rita téles', 'p'), ['Rita Teles'])
assert.deepEqual(nomes('Ritinha', 'p'), ['Rita Teles'])
assert.deepEqual(nomes('Rita Telles', 'p'), ['Rita Teles'])
assert.deepEqual(nomes('Rita de Souza', 'p'), ['Rita Teles'])
assert.deepEqual(nomes('Casa', 'l'), [])
assert.deepEqual(nomes('Grande Seca'), ['A Grande Seca'])
assert.deepEqual(nomes('Bento', 'p'), [])

let fila = [], id = 0
const banco = { propoe: async (l) => l.map((p) => (fila.push({ ...p, id: ++id, estado: 'pendente', criado_em: '2026-12-25', nome: p.dados.n, t: p.dados.t }), id)), lista: async () => fila, retira: async () => true, anotacoes: async (n) => n ? (n === 7 ? [{ nome: 'Caderno', texto: 'x'.repeat(50001) }] : []) : [{ id: 7, nome: 'Caderno', palavras: 3, criado_em: '2026-12-25' }] }
const faz = async (n, a) => { confere(FERRAMENTAS.find((f) => f.name === n).inputSchema, a); return usa(n, a, { dados: D, atualizado_em: '' }, banco) }
const nega = (n, a, rx) => assert.rejects(faz(n, a), rx)
const motivo = 'Está nas anotações.'

await faz('propor_termo', { termo: 'Maré Morta', definicao: 'Dia sem pesca.', motivo })
assert.deepEqual(fila.at(-1).dados, { n: 'Maré Morta', v: '', d: 'Dia sem pesca.', mai: '' })
await nega('propor_termo', { termo: 'maré morta', definicao: 'x', motivo }, /já espera/)
await nega('propor_termo', { termo: 'Clarão', definicao: 'x', motivo }, /já está no glossário/)
await nega('propor_termo', { termo: 'Ritinha', definicao: 'x', motivo }, /já tem ficha/)
await nega('propor_termo', { termo: 'Novo', motivo }, /o que o termo quer dizer/)
assert.match(await faz('propor_termo', { termo: 'Vigília', definicao: 'x', maiusculas: 'sempre', motivo }), /regra do livro/)
let antes = fila.length
await faz('propor_termo', { id: 'g1', definicao: 'Luz que cega.', outras_formas: 'Clareira', motivo })
assert.equal(fila.length, antes + 2, 'uma proposta por campo')
assert.deepEqual(fila.at(-2), { ...fila.at(-2), tipo: 'termo_muda', alvo: 'g1', dados: { campos: { d: 'Luz que cega.' }, antes: { d: '' } } })

await nega('propor_ficha_nova', { tipo: 'personagem', nome: 'Rita de Souza', motivo }, /algo parecido.*Rita Teles/s)
await faz('propor_ficha_nova', { tipo: 'personagem', nome: 'Rita de Souza', e_outra: 'É a avó.', motivo })
assert.match(fila.at(-1).motivo, /Não é o mesmo que Rita Teles: É a avó\./)
await nega('propor_ficha_nova', { tipo: 'personagem', nome: 'Rita de Souza', e_outra: 'É a avó.', motivo }, /já espera/)
await nega('propor_anotacao', { onde: 'mundo', titulo: 'Grande Seca', texto: 'x', motivo }, /nota de mundo A Grande Seca/)
await faz('propor_anotacao', { onde: 'mundo', nota: 'm1', texto: 'Durou três anos. Matou o gado.', motivo })
assert.deepEqual(fila.at(-1).dados.campos, { txt: 'Durou três anos. Matou o gado.' })
await nega('propor_anotacao', { onde: 'mundo', motivo }, /Escreva o texto/)

assert.match(await faz('ler_anotacoes', {}), /Arquivo 7: Caderno/)
assert.match(await faz('ler_anotacoes', { arquivo: 7 }), /inicio=50000/)
await nega('ler_anotacoes', { arquivo: 8 }, /Não existe arquivo/)
console.log('Tudo certo.')
