// Confere a trama proposta pela IA no conector: node scripts/tramas-confere.mjs
import assert from 'node:assert/strict'
import { usa, confere, FERRAMENTAS } from '../src/conector.js'

const D = { titulo: 'Teste', tramas: [{ id: 't1', n: 'O farol' }, { id: 't2', n: 'A dívida' }], cenas: [{ id: 'a', tit: 'A', cap: 'Capítulo 1', txt: 'Um.', tr: ['t1'] }, { id: 'b', tit: 'B', cap: 'Capítulo 1', txt: '' }] }
let fila = [], enviou = []
const banco = { lista: async () => fila, propoe: async (l) => { enviou = l; return l.map((_, i) => i + 1) } }
const faz = (f, a) => { confere(FERRAMENTAS.find((x) => x.name === f).inputSchema, a); return usa(f, a, { id: 'p1', dados: D, atualizado_em: '2026-12-28T10:00:00Z' }, banco) }

// uma proposta por trama, junto dos outros campos, sem repetir a que a cena já tem
await faz('propor_cena', { cena: 'a', tramas: ['t1', 't2', 't2'], resumo: 'Novo', motivo: 'Porque sim.' })
assert.deepEqual(enviou.map((x) => x.dados), [{ campos: { res: 'Novo' }, antes: { res: '' } }, { campos: {}, antes: {}, trama: 't2', n: 'A dívida' }])
await faz('propor_cena', { cena: 'b', tramas: ['t1', 't2'], motivo: 'Porque sim.' }) // cena antiga, sem tr
assert.equal(enviou.length, 2)
await assert.rejects(faz('propor_cena', { cena: 'a', tramas: ['t1'], motivo: 'x' }), /Nada muda/)
await assert.rejects(faz('propor_cena', { cena: 'a', tramas: ['zz'], motivo: 'x' }), /Não existe trama/)
fila = [{ id: 9, estado: 'pendente', tipo: 'cena', alvo: 'a', nome: 'A dívida' }]
await assert.rejects(faz('propor_cena', { cena: 'a', tramas: ['t2'], motivo: 'x' }), /proposta 9/)
fila = []
assert.match(await faz('ver_livro', {}), /- A \(id a\): .*trama O farol/)
assert.match(await faz('ler_plano', {}), /- O farol \(id t1\): 1 cena\n- A dívida \(id t2\): 0 cenas/)
console.log('tramas: tudo certo')
