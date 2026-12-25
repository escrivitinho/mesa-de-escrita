// Conferência de presente x citado: node scripts/presenca-confere.mjs (frases inventadas; o repositório é público)
import assert from 'node:assert/strict'
import { paragrafo } from '../src/presenca.js'
const nomes = (s) => [...s.matchAll(/(?<!\p{L})(?:Rui|Lia|Nando)(?!\p{L})/gu)].map((m) => ({ i: m.index, w: m[0], id: m[0][0].toLowerCase() }))
const v = (t) => Object.entries(paragrafo(t, nomes)).map(([k, x]) => k + (x ? '+' : '-')).join(' ')
let ruim = 0
for (const [t, e] of [
  // está na cena
  ['Lia entrou na sala.', 'l+'], ['Rui olhou para Lia.', 'r+ l+'], ['A mão de Lia tremia.', 'l+'], ['Os olhos de Lia brilharam.', 'l+'], ['Lia tinha limpado a lente.', 'l+'],
  ['Rui conversava com Lia.', 'r+ l+'], ['Lia não respondeu.', 'l+'], ['— Vem — chamou Lia.', 'l+'], ['— Vem cá, Lia.', 'l+'], ['— Lia, vem cá.', 'l+'], ['— Lia!', 'l+'],
  ['— Bom dia, seu Rui.', 'r+'], ['— Oi Lia, tudo bem?', 'l+'], ['— Você viu, Rui? — perguntou Lia.', 'r+ l+'], ['“Corre, Lia!”, gritou Rui.', 'l+ r+'], ['Lia lembrou de Rui.', 'l+ r-'],
  ['Pensou em Rui. Lia riu.', 'r- l+'], ['Lia perguntou se Rui queria café.', 'l+ r-'], ['Falou com Lia.', 'l+'], ['Lia esqueceu a bolsa e Rui correu.', 'l+ r+'],
  ['— Rui, a Lia ligou.', 'r+ l-'], ['Ouviu a voz de Lia.', 'l+'], ['Lembrou-se de Rui.', 'r-'], ['— Ô Lia, espera.', 'l+'],
  // só citado
  ['Pensou em Lia a noite inteira.', 'l-'], ['Sentia saudade de Lia.', 'l-'], ['Ninguém falou o nome de Lia.', 'l-'], ['A mãe de Lia abriu a porta.', 'l-'], ['A casa de Rui ficava longe.', 'r-'],
  ['Guardou a foto de Lia.', 'l-'], ['Lia teria rido.', 'l-'], ['Rui sempre dizia aquilo.', 'r-'], ['Rui não veio.', 'r-'], ['Se Rui estivesse ali, seria pior.', 'r-'], ['Seguiu sem Rui.', 'r-'],
  ['— Lia ligou ontem.', 'l-'], ['— Você viu Rui?', 'r-'], ['— É do Rui.', 'r-'], ['— Vi Rui, Lia e Nando na feira.', 'r- l- n-'], ['— O Rui, a Lia, todo mundo.', 'r- l-'], ['— Ela gosta de Rui — disse Nando.', 'r- n+'],
  ['“Rui morreu”, disse Lia.', 'r- l+'], ['Falaram muito sobre Rui.', 'r-'], ['Ele mencionou Rui.', 'r-'], ['Lembrou que Rui odiava café.', 'r-'], ['', '']
]) if (v(t) !== e) { ruim++; console.log(`esperado ${e} | veio ${v(t)} | ${t}`) }
assert.equal(ruim, 0)
console.log('Tudo certo.')
