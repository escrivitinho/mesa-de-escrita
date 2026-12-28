// Conferência do painel Trajeto: node scripts/trajeto-confere.mjs (lugares inventados; o repositório é público)
import assert from 'node:assert/strict'
import { caminhos, passaPor, atravessa, tempos, dura, compr } from '../src/trajeto.js'
const km = 1 / 110.6 // um quilômetro para o norte
const L = (id, em = '') => ({ id, n: id, em })
const lugares = [L('praca'), L('sala', 'praca'), L('porto'), L('meio'), L('longe'), L('vila'), L('cais', 'vila'), L('ilha')]
const pos = { praca: [0, 0], porto: [10 * km, 0], meio: [4 * km, 0.003], longe: [10 * km, 5 / 111.32], cais: [20 * km, 0], ilha: [30 * km, 0] }
const linha = (...p) => p.map(([k, l]) => [k * km, l / 111.32])
const rotas = [
  { id: 'a', n: 'Estrada', tipo: 'terra', de: 'praca', ate: 'porto', pts: linha([0, 0], [5, 0], [10, 0]) },
  { id: 'b', n: 'Desvio', tipo: 'terra', de: 'porto', ate: 'longe', pts: linha([10, 0], [10, 5]) },
  { id: 'c', n: 'Trilha', tipo: 'pe', de: 'porto', ate: 'cais', pts: linha([10, 0], [20, 0]) },
  { id: 'd', n: 'Barco', tipo: 'mar', de: 'cais', ate: 'ilha', pts: linha([20, 0], [30, 0]) }]
const o = { lugares, pos, rotas }, perto = (a, b) => assert.ok(Math.abs(a - b) < 0.05, `${a} não é ${b}`)
let l = caminhos('praca', 'porto', o); assert.equal(l.length, 1); perto(l[0].km, 10)
l = caminhos('porto', 'praca', o); perto(l[0].km, 10); assert.ok(l[0].pts[0][0] > l[0].pts.at(-1)[0], 'a volta anda no sentido contrário')
perto(caminhos('sala', 'porto', o)[0].km, 10) // o quarto usa o ponto da casa
perto(caminhos('meio', 'porto', o)[0].km, 6) // entra no meio da rota
l = caminhos('praca', 'longe', o); assert.deepEqual(l[0].trechos.map((t) => t.n), ['Estrada', 'Desvio']); perto(l[0].km, 15)
l = caminhos('porto', 'vila', o); perto(l[0].km, 10) // a vila não tem ponto, mas o cais dela tem
assert.deepEqual(tempos(l[0].trechos).map((t) => t[0]), ['A pé'])
l = caminhos('porto', 'ilha', o); assert.deepEqual(tempos(l[0].trechos, { p: 5, b: 10 }), [['A pé e barco', '3h']])
assert.deepEqual(caminhos('praca', 'ilha', o), []); assert.deepEqual(caminhos('sala', 'praca', o), [])
l = caminhos('praca', 'porto', o); assert.deepEqual(passaPor(l[0].pts, 'praca', 'porto', o), ['meio'])
const q = (a, b) => [[a * km, -0.001], [a * km, 0.001], [b * km, 0.001], [b * km, -0.001]]
assert.deepEqual(atravessa(l[0].pts, [{ n: 'Ruína', pts: q(7, 7.3) }, { n: 'Fora', pts: q(12, 13) }]), ['Ruína'])
assert.deepEqual([0.02, 0.5, 1.75, 2, 3.98].map(dura), ['menos de 5 min', '30 min', '1h45', '2h', '4h']); perto(compr(rotas[0].pts), 10)
assert.equal(tempos([{ tipo: 'terra', km: 10 }], { v: 10, c: 0 })[0][1], '1h'); assert.equal(tempos([{ tipo: 'terra', km: 6 }], { c: 0 })[1][1], '1h')
console.log('Tudo certo.')
