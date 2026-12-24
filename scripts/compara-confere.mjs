// Conferência de src/compara.js: node scripts/compara-confere.mjs
import assert from 'node:assert/strict'
import { linhas, monta, pedacos } from '../src/compara.js'
const nada = new Set(), todas = (l) => new Set(l.keys())
const casos = [
  ['a\nb\nc', 'a\nb\nc'], ['', 'x'], ['x', ''], ['um dois três\nfim', 'um dois quatro\nfim'],
  ['A porta abriu devagar.\nEla entrou.\nNinguém falou.', 'Chovia.\nA porta abriu de repente.\nNinguém falou.\nFim.'],
  ['a\n\nb\n\nc', 'a\n\nc\n\nd']
]
for (let n = 0; n < 400; n++) { const g = () => Array.from({ length: Math.random() * 9 | 0 }, () => ['a b c', 'a b d', 'x y', '', 'z'][Math.random() * 5 | 0]).join('\n'); casos.push([g(), g()]) }
for (const [a, b] of casos) { const l = linhas(a, b); assert.equal(monta(l, nada), b); assert.equal(monta(l, todas(l)), a); assert.equal(l.filter((x) => x.a !== undefined).map((x) => x.a).join('\n'), a) }
assert.deepEqual(linhas(casos[4][0], casos[4][1]).map((x) => x.k), ['novo', 'mudou', 'saiu', 'igual', 'novo'])
// Anotação nova ou apagada não é mudança de texto, e o parágrafo de agora fica como está.
assert.deepEqual(linhas('o ==mar==', 'o ==mar==[#ab1]'), [{ k: 'igual', a: 'o ==mar==', b: 'o ==mar==[#ab1]' }])
const [x, y] = pedacos('Ela disse sim.', 'Ela gritou sim.')
assert.equal(x.filter((p) => p[1]).map((p) => p[0]).join(''), 'disse'); assert.equal(y.filter((p) => p[1]).map((p) => p[0]).join(''), 'gritou')
console.log(casos.length, 'comparações conferidas')
