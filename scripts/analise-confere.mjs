// Confere a análise editorial no conector (roteiro, cenas lidas, trechos e conclusão): node scripts/analise-confere.mjs
import assert from 'node:assert/strict'
import { usa, confere, FERRAMENTAS } from '../src/conector.js'
import { acha } from '../src/leituras.js'

const D = {
  titulo: 'Teste', livros: [{ id: 'l1', n: 'Um', sobre: { sin: 'x' } }, { id: 'l2', n: 'Dois' }], partes: [], fichas: [], ext: { autor: 'Fulano', epi: 'Verso', epiA: 'Alguém' },
  cenas: [
    { id: 'a', lv: 'l1', cap: 'Capítulo 1', tit: 'O assassino é Bento', res: 'Bento mata.', nota: 'segredo', st: 'ok', txt: '— *Vem* — disse ela.\nO “farol” apagou. [?Quem apagou?] Era ==noite==[#x1].', nts: { x1: 'foi Bento' } },
    { id: 'b', lv: 'l1', cap: 'Capítulo 2', tit: 'B', st: 'rasc', txt: 'y'.repeat(60000) },
    { id: 'v', lv: 'l1', cap: 'Capítulo 3', tit: 'Vazia', txt: '' },
    { id: 'c', lv: 'l2', cap: 'Capítulo 1', tit: 'C', st: 'ok', txt: 'Outro livro.' }
  ]
}
const t0 = D.cenas[0].txt, corta = (q) => { const x = acha(t0, q); return x && t0.slice(...x) }
assert.equal(corta('Vem — disse ela'), 'Vem* — disse ela')
assert.equal(corta('O "farol" apagou. Era noite'), 'O “farol” apagou. [?Quem apagou?] Era ==noite')
assert.equal(corta('— Vem - disse ela. O "farol" apagou'), '— *Vem* — disse ela.\nO “farol” apagou')
assert.equal(corta('não está aqui'), null)
assert.equal(corta('  '), null)

let as = [], id = 0
const banco = {
  lista: async () => [], analises: async (n) => structuredClone(n ? as.filter((x) => x.id === n) : [...as].reverse()),
  analiseCria: async (tipo, livro) => { let a = as.find((x) => x.tipo === tipo && x.livro === livro && x.estado === 'lendo'); if (!a) as.push(a = { id: ++id, tipo, livro, estado: 'lendo', lidas: [], parecer: {}, pontos: [], atualizado_em: '2026-12-25' }); return a.id },
  analiseLidas: async (n, l) => { const a = as.find((x) => x.id === n); a.lidas = [...new Set([...a.lidas, ...l])] },
  analiseAnota: async (n, l, fora) => { const a = as.find((x) => x.id === n); a.pontos = a.pontos.filter((p) => !fora.includes(p.id)); return l.map((p) => { a.pontos.push({ ...p, id: ++id, estado: 'aberto' }); return id }) },
  analiseConclui: async (n, p) => { Object.assign(as.find((x) => x.id === n), { estado: 'pronta', parecer: p }); return true }
}
const faz = async (n, a) => { confere(FERRAMENTAS.find((f) => f.name === n).inputSchema, a); return usa(n, a, { dados: D, atualizado_em: '' }, banco) }
const nega = (n, a, rx) => assert.rejects(faz(n, a), rx)
const ponto = (m) => ({ gravidade: 'grave', categoria: 'furo', titulo: 'T', explicacao: 'E', onde: [{ cena: 'a', trecho: 'O farol' }], ...m })

await nega('comecar_analise', { leitura: 'leitor_beta' }, /diga o livro/)
const r = await faz('comecar_analise', { leitura: 'leitor_beta', livro: 'l1' })
assert.match(r, /CENAS, NA ORDEM \(2\)/)
assert.doesNotMatch(r, /assassino|Bento/, 'o leitor beta não vê o título interno nem o resumo')
await nega('anotar_analise', { analise: 1, pontos: [ponto({ onde: [{ cena: 'a', trecho: 'O "farol" apagou' }] })] }, /ainda não foi lida/)
const lido = await faz('ler_cenas', { cenas: ['a', 'b', 'c'], analise: 1 })
assert.doesNotMatch(lido, /assassino|Bento|segredo|Quem apagou/)
assert.deepEqual(as[0].lidas, ['a'], 'a cena cortada no meio ainda não conta, nem a de outro livro')
await faz('ler_cenas', { cenas: ['a', 'b', 'c'], analise: 1, inicio: 50000 })
assert.deepEqual(as[0].lidas, ['a', 'b'])
await nega('anotar_analise', { analise: 1, pontos: [ponto(), ponto({ categoria: 'estrutura' })] }, /Ponto 1: este trecho.*Ponto 2: a categoria/s)
await nega('anotar_analise', { analise: 1, pontos: [ponto({ onde: [] })] }, /diga onde/)
assert.equal(as[0].pontos.length, 0)
await faz('anotar_analise', { analise: 1, pontos: [ponto({ onde: [{ cena: 'a', trecho: 'O "farol" apagou' }] })] })
assert.equal(as[0].pontos[0].provas[0].trecho, 'O “farol” apagou')
await faz('concluir_analise', { analise: 1, veredito: 'nao', parecer: 'P', prioridades: ['x'] })
assert.equal(as[0].parecer.faltam, 0)
assert.match(await faz('ver_analises', { analise: 1 }), /Ainda não está pronto[\s\S]*O “farol” apagou/)

// a mesma leitura pela metade continua; sem ler tudo, só conclui dizendo o que faltou
as[0].pontos[0].estado = 'recusado'; as[0].pontos[0].resposta = 'É de propósito'
const f = await faz('comecar_analise', { leitura: 'preparacao_final', livro: 'l1' })
assert.match(f, /A pessoa respondeu: É de propósito/)
assert.match(f, /Campos: dedicatória/)
const n = as.at(-1).id
await faz('ler_cenas', { cenas: ['a'], analise: n })
assert.match(await faz('comecar_analise', { leitura: 'preparacao_final', livro: 'l1' }), /Faltam 1 de 2 cenas[\s\S]*\(já lida\)/)
assert.equal(as.length, 2)
await nega('concluir_analise', { analise: n, veredito: 'quase', parecer: 'P', prioridades: ['x'] }, /Ainda faltam 1 cenas: b/)
await faz('concluir_analise', { analise: n, veredito: 'quase', parecer: 'P', prioridades: ['x'], ficou_de_fora: 'Sem limite.' })
assert.equal(as.at(-1).parecer.faltam, 1)
const e = await faz('comecar_analise', { leitura: 'editor_senior', livro: 'l2' })
assert.match(e, /livro 2 de uma série/)
assert.match(await faz('ler_cenas', { cenas: ['a'] }), /Resumo: Bento mata/, 'sem análise, nada muda em ler_cenas')
console.log('Tudo certo.')
