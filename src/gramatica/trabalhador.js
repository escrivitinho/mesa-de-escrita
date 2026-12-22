// Corre a revisão fora da tela, para o texto não travar. Só fala com o próprio aplicativo: nada sai do aparelho.
import { Revisor } from './revisor.js'
let rev = null, vez = 0
const baixa = (f) => fetch(f).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r })
async function abre (base, v) {
  const [d, a, b, c] = await Promise.all([baixa(`${base}regras.json?v=${v}`).then((r) => r.json()), ...['classes', 'formas', 'ortografia'].map((n) => baixa(`${base}${n}.dict?v=${v}`).then((r) => r.arrayBuffer()))])
  return new Revisor(d, a, b, c)
}
self.onmessage = async ({ data: { n, cenas, nomes, base, v } }) => {
  vez = n
  try {
    rev ||= abre(base, v).catch((e) => { rev = null; throw e })
    const R = await rev, N = new Set(nomes)
    for (const c of cenas) {
      if (vez !== n) return
      const l = R.cena(c.txt, N)
      for (const x of l) if (x.w && !x.s) x.s = R.sugestoes(x.w).slice(0, 4)
      self.postMessage({ n, id: c.id, txt: c.txt, l })
      await new Promise((resolve) => setTimeout(resolve))
    }
    if (vez === n) self.postMessage({ n, fim: true })
  } catch (e) { self.postMessage({ n, erro: String(e?.message || e) }) }
}
