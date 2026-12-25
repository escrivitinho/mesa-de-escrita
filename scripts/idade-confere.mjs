// Conferência da idade escrita no texto: node scripts/idade-confere.mjs (frases inventadas; o repositório é público)
import assert from 'node:assert/strict'
import { le, faixa, bate } from '../src/idade.js'
const P = { 'Rui Prado': 'r', Rui: 'r', Lia: 'l', Nando: 'n' }
const nomes = (s) => [...s.matchAll(/(?<!\p{L})(?:Rui Prado|Rui|Lia|Nando)(?!\p{L})/gu)].map((m) => ({ i: m.index, w: m[0], id: P[m[0]] }))
const quem = (p) => /disse Lia/.test(p) ? 'l' : /^[—–]/.test(p) ? '' : 'n'
const v = (t) => le(t, { nomes, quem, genero: (i) => i === 'l' ? 'f' : 'm' }).map((x) => { assert.equal(x.f.slice(x.j, x.j + x.t.length).length, x.t.length); return `${x.id}${x.n}${x.k === 'tem' ? '' : x.k}` }).join(' ')
for (const [t, e] of [
  // lê
  ['Lia tinha 12 anos.', 'l12'], ['A Lia já tinha doze anos e meio.', 'l12'], ['Lia, filha de Rui, tinha trinta e dois anos.', 'l32'],
  ['Rui olhou para Lia, que tinha vinte anos.', 'l20'], ['Lia, de 12 anos, correu.', 'l12'], ['Rui Prado, 46 anos, morava ali.', 'r46'], ['Rui (46 anos) saiu.', 'r46'],
  ['Rui disse que Lia tem 9 anos.', 'l9'], ['Lia tem cento e dois anos de idade.', 'l102'], ['Lia completou dezoito anos em março.', 'l18fez'],
  ['Entre eles estava Rui, que tinha feito dezesseis anos dois meses antes dele.', 'r16fez'], ['Lia completa 15 anos hoje.', 'l15faz'],
  ['— Eu tenho 12 anos — disse Lia.', 'l12'], ['— Tenho doze anos, Rui — disse Lia.', 'l12'], ['Tenho 40 anos.', 'n40'],
  ['— Rui Prado. Dezesseis anos. Vila do Cais.', 'r16'], ['Lia entrou na sala. Tinha doze anos.', 'l12'], ['Lia sorriu. Ela tinha só doze anos.', 'l12'],
  // não lê
  ['Quando Lia tinha 12 anos, tudo mudou.', ''], ['Lia tinha 12 anos naquela época.', ''], ['O filho de Lia tinha 3 anos.', ''], ['Rui e Lia tinham 12 anos.', ''],
  ['Lia tinha dez anos de casa.', ''], ['Lia, dez anos depois, voltou.', ''], ['Lia, dez anos mais velha, riu.', ''], ['Lia tem dez anos na profissão.', ''],
  ['Lia sabia que ela tinha 12 anos.', ''], ['Lia não tinha 12 anos.', ''], ['Se Lia tem 12 anos, não entra.', ''], ['Lia tinha quase 12 anos.', ''],
  ['Faz dez anos que Lia sumiu.', ''], ['Lia fez dez anos de casada.', ''], ['Lia casou com 20 anos.', ''], ['Aos 12 anos, Lia fugiu.', ''],
  ['Lia viu uma menina. Tinha cinco anos.', ''], ['Lia sorriu. Ele tinha doze anos.', ''], ['— Você tem 12 anos, Lia.', ''], ['— Se eu tenho 12 anos — disse Lia.', ''],
  ['Rui contou a verdade para Lia. Tinha 12 anos.', ''], ['Lia tinha doze.', ''], ['Lia. Dez anos depois, voltou.', ''], ['Os planos de Lia, de 12 planos.', ''], ['', '']
]) assert.equal(v(t), e, t)
const N = { a: 2000, m: 6, d: 15 }
assert.deepEqual(faixa(N, '2020-06-14'), [19, 19]); assert.deepEqual(faixa(N, '2020-06-15'), [20, 20]); assert.deepEqual(faixa({ a: 2000 }, '2020-01-01'), [19, 20])
assert.equal(bate('tem', 19, [20, 20]), false); assert.equal(bate('fez', 16, [20, 20]), true); assert.equal(bate('fez', 21, [20, 20]), false)
assert.equal(bate('faz', 21, [20, 20]), true); assert.equal(bate('tem', 0, [-2, -2]), false); assert.equal(bate('tem', 19, faixa({ a: 2000 }, '2020-01-01')), true)
console.log('Tudo certo.')
