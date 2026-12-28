// Porta de entrada do mapa: o desenho e os dados (public/mapa/) só são baixados quando a tela é aberta.
window.MAPA = () => import('./mapa-salvador.js')
// Painel Trajeto, ao lado da cena: as contas e, junto, as posições e a busca de caminho do mapa.
window.TRAJETO = () => Promise.all([import('./trajeto.js'), import('./mapa-salvador.js')]).then(([t, m]) => ({ ...t, posicoes: m.posicoes, busca: m.buscaCaminho, cobre: m.cobre }))
