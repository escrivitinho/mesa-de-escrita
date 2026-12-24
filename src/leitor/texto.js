// Usado pelos dois lados da versão para leitores: a aba Leitores da Mesa (src/leitores.js) e a página de leitura (src/leitor/leitor.js).
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
// Mesmas marcas do editor: ++sublinhado++, **negrito**, *itálico*. Recebe texto já escapado.
export const marcas = (h) => h.replace(/\+\+(?=\S)([^+\n]+?)(?<=\S)\+\+/g, '<u>$1</u>').replace(/\*\*(?=\S)([^*\n]+?)(?<=\S)\*\*/g, '<strong>$1</strong>').replace(/\*(?=\S)([^*\n]+?)(?<=\S)\*/g, '<em>$1</em>')
export const semMarcas = (t) => String(t ?? '').replace(/\+\+(?=\S)([^+\n]+?)(?<=\S)\+\+/g, '$1').replace(/\*\*(?=\S)([^*\n]+?)(?<=\S)\*\*/g, '$1').replace(/\*(?=\S)([^*\n]+?)(?<=\S)\*/g, '$1')

// Reações do leitor a um parágrafo: [chave no banco, sinal, nome]. Uma por pessoa em cada parágrafo.
export const REACOES = [['amei', '❤️', 'Amei'], ['riso', '😄', 'Ri'], ['susto', '😮', 'Que surpresa'], ['triste', '😢', 'Que triste'], ['duvida', '🤔', 'Não entendi']]
// Reações de um parágrafo juntas por tipo: [{ t, s, n, nomes }]
export const juntaReacoes = (l) => REACOES.map(([t, s, n]) => ({ t, s, n, nomes: l.filter((r) => r.tipo === t).map((r) => r.nome) })).filter((x) => x.nomes.length)

const novoId = () => 'p' + crypto.randomUUID().replace(/-/g, '').slice(0, 12)
const palavras = (t) => t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []
// Quanto dois parágrafos têm em comum, de 0 a 1 (palavras repetidas contam).
function parecido (a, b) {
  const x = palavras(a), y = palavras(b)
  if (!x.length || !y.length) return 0
  const n = new Map()
  for (const p of x) n.set(p, (n.get(p) || 0) + 1)
  let igual = 0
  for (const p of y) { const k = n.get(p); if (k) { igual++; n.set(p, k - 1) } }
  return 2 * igual / (x.length + y.length)
}
// O comentário fica preso ao id do parágrafo. Ao publicar de novo uma cena editada, cada parágrafo novo herda o id
// do antigo que ele continua: primeiro os iguais, depois o mais parecido entre os que sobraram. O resto ganha id novo.
export function herdaIds (antigos, novos) {
  const livres = new Map(antigos.map((p, i) => [p.id, { ...p, i }]))
  const saida = novos.map((p) => ({ ...p }))
  const porTexto = new Map()
  for (const p of livres.values()) { if (!porTexto.has(p.s)) porTexto.set(p.s, []); porTexto.get(p.s).push(p) }
  for (const p of saida) { const a = porTexto.get(p.s)?.shift(); if (a) { p.id = a.id; livres.delete(a.id) } }
  const pares = []
  saida.forEach((p, i) => { if (!p.id) for (const a of livres.values()) { const s = parecido(a.s, p.s); if (s >= 0.5) pares.push([s, Math.abs(a.i - i), p, a.id]) } })
  pares.sort((x, y) => y[0] - x[0] || x[1] - y[1])
  for (const [, , p, id] of pares) if (!p.id && livres.has(id)) { p.id = id; livres.delete(id) }
  for (const p of saida) p.id ||= novoId()
  return saida
}
// Comentários em conversas: cada um com as suas respostas embaixo.
export function conversas (coms) {
  const raiz = coms.filter((c) => !c.pai)
  return raiz.map((c) => ({ ...c, resp: coms.filter((r) => r.pai === c.id) }))
}
