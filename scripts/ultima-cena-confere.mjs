// Confere a última cena escrita no conector: node scripts/ultima-cena-confere.mjs
import assert from 'node:assert/strict'
import { usa } from '../src/conector.js'

const cenas = [
  { id: 'a', lv: 'l1', cap: 'Capítulo 1', tit: 'A', txt: 'Um.\n{c}O *farol* apagou. [?Quem?]\n\n— Era ==noite==[#x1].' },
  { id: 'b', lv: 'l2', cap: 'Capítulo 2', tit: 'B', txt: 'palavra '.repeat(300) },
  { id: 'v', lv: 'l2', cap: 'Capítulo 3', tit: '', txt: '' }
]
const D = { titulo: 'Teste', livros: [{ id: 'l1', n: 'Livro um' }, { id: 'l2', n: 'Livro dois' }], cenas }
const ve = async (d, id = 'p1') => JSON.parse(await usa('ultima_cena', {}, { id, dados: d, atualizado_em: '2026-12-26T10:00:00Z' }, {}))

assert.deepEqual(await ve({ ...D, onde: 'a' }), {
  projeto: 'Teste', livro: 'Livro um', capitulo: 'Capítulo 1',
  cena: { id: 'a', titulo: 'A', palavras: 8, fim: 'Um.\nO farol apagou.\n— Era noite.' },
  salvo_em: '2026-12-26T10:00:00Z', abrir: 'https://mesa-de-escrita.vercel.app/?escrever=p1'
})
const b = await ve(D, null) // sem registro, a última com texto
assert.equal(b.cena.id, 'b'); assert.ok(b.cena.fim.startsWith('…palavra') && b.cena.fim.length <= 601); assert.ok(!('abrir' in b))
assert.equal((await ve({ ...D, onde: 'sumiu' })).cena.id, 'b')
assert.equal((await ve({ ...D, onde: 'v' })).cena.titulo, 'Sem título')
assert.equal((await ve({ titulo: 'Vazio', cenas: [] })).cena, null)
console.log('ultima cena: tudo certo')
