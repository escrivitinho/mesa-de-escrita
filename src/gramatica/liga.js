// Ponte entre a tela Revisão (index.html) e o revisor, que só é carregado quando a aba Gramática é aberta.
// VERSAO_DADOS: aumentar sempre que os arquivos de public/gramatica/ mudarem, porque o aparelho guarda cópia deles.
export const VERSAO_DADOS = 2
let w = null, n = 0
if (typeof window !== 'undefined') window.GRAM = {
  pede (cenas, nomes, ouve) {
    if (!w) w = new Worker(new URL('./trabalhador.js', import.meta.url), { type: 'module' })
    const eu = ++n
    w.onmessage = (e) => { if (e.data.n === n) ouve(e.data) }
    w.onerror = () => { w = null; ouve({ erro: 'o revisor não abriu' }) }
    w.postMessage({ n: eu, cenas, nomes, base: new URL('/gramatica/', location.href).href, v: VERSAO_DADOS })
  }
}
