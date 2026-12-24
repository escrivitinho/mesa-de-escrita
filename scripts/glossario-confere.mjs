// Conferência do glossário: node scripts/glossario-confere.mjs (frases inventadas; o repositório é público)
import assert from 'node:assert/strict'
import { acha, regras, sugere, temRegra } from '../src/glossario.js'
import { cena } from '../src/maiusculas.js'
const G = [{ id: 'a', n: 'Clarão', v: '', d: '' }, { id: 'b', n: 'meia volta', v: 'meio giro' }, { id: 'c', n: 'Rastejante', v: 'Rastejadora', mai: '1' }, { id: 'd', n: 'Noite do Clarão' }, { id: 'e', n: 'Afundado', mai: 'nome' }, { id: 'f', n: '', v: '' }]
const v = (t) => acha(t, G).map((x) => { assert.equal(t.slice(x.i, x.i + x.w.length), x.w); return x.id + ':' + x.w }).join(' ')
for (const [t, e] of [
  ['Veio o Clarão, e um clarão qualquer.', 'a:Clarão'], ['Os Clarões. CLARÃO!', 'a:Clarões a:CLARÃO'], ['Na Noite do Clarão.', 'd:Noite do Clarão'],
  ['Meia volta. Deu meia volta e meio giro.', 'b:Meia volta b:meia volta b:meio giro'], ['Duas Rastejadoras e um rastejante.', 'c:Rastejadoras'],
  ['Clarãozinho, semi-Clarão, \u2060Clarão.', ''], ['', '']
]) assert.equal(v(t), e, t)
assert.deepEqual(acha('Clarão', []), [])
const m = (t, o = []) => cena(t, regras(G, o)).map((x) => x.e + '>' + x.s[0]).join(' ')
assert.equal(m('Um rastejante. Foi afundado por um afundado. Um clarão.'), 'rastejante>Rastejante afundado>Afundado')
const R = [{ id: '1', k: 'mai', v: 'rastejante, Maré Alta, Clarão, capitão, Farol' }, { id: '2', k: 'termo', v: 'Nada' }]
assert.equal(m('Um Rastejante.', R), '') // a regra manda
assert.equal(temRegra(G[2], R), true); assert.equal(temRegra(G[4], R), false)
assert.deepEqual(sugere(G, R, ['Farol']), ['Maré Alta'])
console.log('Tudo certo.')
