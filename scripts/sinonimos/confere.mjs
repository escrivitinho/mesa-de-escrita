// Conferência de src/palavras.js com os dicionários de verdade: node scripts/sinonimos/confere.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Dicionario } from '../../src/gramatica/dicionario.js'
import { indice, sinonimos, separa, junta } from '../../src/palavras.js'
const le = (f) => new Dicionario(new Uint8Array(readFileSync('public/gramatica/' + f)).buffer)
const d = { ix: indice(readFileSync('public/sinonimos/sinonimos.txt', 'utf8')), classes: le('classes.dict'), formas: le('formas.dict') }
const tem = (w, s, n = 25) => { const l = sinonimos(d, w).flatMap((g) => g.l.slice(0, n).map((x) => x.t)); assert.ok(l.includes(s), `${w}: esperava ${s}, veio ${l.join(', ')}`) }
tem('caminhava', 'andava'); tem('tristes', 'melancólicos'); tem('bonita', 'bela'); tem('gritou', 'berrou'); tem('medo', 'susto'); tem('casas', 'residências'); tem('rapidamente', 'depressa')
assert.deepEqual(separa('olhou-a'), ['olhou', '-a']); assert.deepEqual(separa('mostrá-lo'), ['mostrar', '-lo']); assert.deepEqual(separa('guarda-chuva'), ['guarda-chuva', ''])
assert.equal(junta('exibir', '-lo'), 'exibi-lo'); assert.equal(junta('apontar', '-lo'), 'apontá-lo'); assert.equal(junta('fitou', '-a'), 'fitou-a')
if (process.argv[2]) for (const w of process.argv.slice(2)) for (const g of sinonimos(d, w)) console.log(w, '→', g.lema, g.classe, '\n  ', g.l.map((x) => x.t + (x.g ? `(${x.g})` : '')).join(', '), '\n   fora:', g.fora.join(', '))
console.log('sinônimos conferidos')
