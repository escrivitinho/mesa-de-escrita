// Leitura do texto da Mesa que a Gramática e o Estilo usam em comum.
// Tira as marcas da Mesa (negrito, itálico, fio, anotação, alinhamento) guardando de onde veio cada letra.
export function limpa (bruto) {
  const m = []; let t = '', i = 0
  const s = bruto.match(/^\{[ecdj]\}\s*/); if (s) i = s[0].length
  while (i < bruto.length) {
    const c = bruto[i]
    if (c === '\u2060') { i++; continue }
    if (c === '*' || (c === '=' && bruto[i + 1] === '=') || (c === '+' && bruto[i + 1] === '+')) { i += c === '*' ? 1 : 2; continue }
    if (c === '[' && bruto[i + 1] === '#' && bruto[i - 1] === '=') { const f = bruto.slice(i).match(/^\[#\w+\]/); if (f) { i += f[0].length; continue } }
    if (c === '[' && (bruto[i + 1] === '?' || bruto[i + 1] === '!')) { const f = bruto.indexOf(']', i); if (f > 0) { i = f + 1; if ((!t || t.endsWith(' ')) && bruto[i] === ' ') i++; continue } }
    t += c; m.push(i); i++
  }
  m.push(bruto.length)
  return { t, m }
}

// Trechos de fala de um parágrafo: depois do travessão de abertura, alternando com a narração; e o que está entre aspas.
export function falas (t) {
  const o = [], ab = t.match(/^\s*[—–-]\s*/)
  if (ab) {
    let a = ab[0].length, dentro = true
    for (const q of t.slice(a).matchAll(/\s[—–-](?=[\s,.;:!?])|[—–](?=[,.;:]?\s)/g)) { const p = ab[0].length + q.index; if (dentro) o.push([a, p]); dentro = !dentro; a = p + q[0].length }
    if (dentro) o.push([a, t.length])
  }
  for (const q of t.matchAll(/“[^”]*(?:”|$)|"[^"]*(?:"|$)|«[^»]*(?:»|$)/g)) o.push([q.index, q.index + q[0].length])
  return o
}
