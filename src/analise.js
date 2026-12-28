// Publicar › Análise editorial: pede à IA conectada uma das três leituras (src/leituras.js) e mostra o parecer.
// A IA grava em mesa_analises e mesa_analise_pontos (src/conector.js), fora do livro. Aqui a pessoa lê, vai ao trecho e diz o que resolveu ou com o que não concorda.
import { esc } from './leitor/texto.js'
import { LEITURAS, GRAVES, VEREDITOS, situacao, cenasDe, acha, semMarcas } from './leituras.js'

const $ = (i) => document.getElementById(i)
const dia = (t) => new Date(t).toLocaleDateString('pt-BR')
const num = (n, um, mais) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : mais}`
const FILTROS = [['aberto', 'Em aberto'], ['resolvido', 'Resolvidos'], ['recusado', 'Não concordo']]

export function iniciaAnalise ({ sb, M, usuario, projetoId, leva }) {
  let l = [], de = null, pronto = false, erro = false, vistoEm = 0, ocupado = false
  let aberta = null, filtro = 'aberto', cat = '', nega = null, texto = '', pedida = 0

  const tela = () => $('aeA')
  const livro = () => M.livroPub()
  const minhas = () => l.filter((a) => a.livro === (livro()?.id || ''))
  const ultima = (t) => minhas().find((a) => a.tipo === t)
  const em = (a, e) => a.pontos.filter((p) => p.estado === e)
  const lidas = (a) => { const s = new Set(a.lidas); return cenasDe(M.dados(), a.livro).filter((c) => s.has(c.id)).length }

  async function carrega () {
    const este = projetoId() || null
    if (este !== de) { l = []; pronto = false; erro = false; aberta = null; nega = null; texto = ''; de = este }
    if (!usuario() || !este) return
    vistoEm = Date.now()
    const { data, error } = await sb.from('mesa_analises').select('*,pontos:mesa_analise_pontos(*)').eq('livro_id', este).order('id', { ascending: false }).limit(60)
    if (este !== projetoId() || este !== de) return
    erro = !!error
    if (error) return console.warn('analise', error)
    for (const a of data) a.pontos.sort((x, y) => x.id - y.id)
    l = data; pronto = true
  }
  const recarrega = () => carrega().catch((e) => { console.warn('analise', e); erro = true }).then(() => { if (!ocupado) desenha() })

  // ---------- pedido ----------
  const pedido = (t, a) => {
    const b = livro(), x = LEITURAS[t]
    return `Use a Mesa de escrita, projeto “${M.dados().titulo || 'Meu livro'}”, e ${a ? 'continue' : 'faça'} a análise editorial “${x.nome}”${b ? ` do livro “${b.n}”` : ''}.

1. Comece por comecar_analise, com leitura ${x.id}${b ? ` e livro ${b.id}` : ''}. Ela devolve o roteiro completo e a lista de cenas${a ? ', com as que já foram lidas' : ''}. Siga o roteiro.
2. Leia todas as cenas, na ordem, até o fim. Anote os pontos na análise enquanto lê, cada um com o trecho que o sustenta.
3. Quero crítica franca, não elogio. Não crie propostas de mudança agora.
4. Termine com concluir_analise e me diga aqui o que mais importa.`
  }
  // pede ajuda com um ponto; aqui, sim, a resposta pode virar proposta
  const pedidoPonto = (a, p) => `Use a Mesa de escrita, projeto “${M.dados().titulo || 'Meu livro'}”. Quero resolver o ponto ${p.id} da análise ${a.id} (ver_analises com analise=${a.id}): “${p.titulo}”.

1. Leia o ponto e as cenas citadas, e o que mais for preciso para não criar outro problema.
2. Se der para resolver com trocas curtas no texto, proponha na Mesa, uma por proposta, com o motivo. Preserve a minha voz.
3. Se a solução depender de uma escolha minha sobre a história, não proponha: me dê duas ou três saídas na conversa, com o que cada uma muda no resto do livro, e diga qual você escolheria.
4. Se, olhando de novo, você achar que o ponto está errado, diga.`

  // ---------- tela ----------
  function cartao (t) {
    const x = LEITURAS[t], a = ultima(t), lendo = a?.estado === 'lendo', ab = a ? em(a, 'aberto').length : 0
    const est = !a ? 'Ainda não feita' : lendo ? `Em andamento: ${lidas(a)} de ${num(cenasDe(M.dados(), a.livro).length, 'cena lida', 'cenas lidas')}` : `Feita em ${dia(a.atualizado_em)} · ${ab ? num(ab, 'ponto em aberto', 'pontos em aberto') : 'nada em aberto'}`
    return `<article class="aec${aberta === a?.id && a ? ' on' : ''}"><h3>${x.nome}</h3><p>${x.faz}</p><p class="m">${est}</p><div class="row">${a && (!lendo || a.pontos.length) ? `<button class="p" data-ae="abre" data-i="${a.id}" aria-pressed="${aberta === a.id}">Ler o parecer</button>` : ''}${M.iaTem ? `<button class="${a && (!lendo || a.pontos.length) ? '' : 'p'}" data-ae="pede" data-i="${t}">${!a ? 'Pedir a leitura' : lendo ? 'Continuar a leitura' : 'Ler de novo'}</button>` : ''}</div></article>`
  }
  function ponto (a, p) {
    const D = M.dados(), B = D.livros?.length > 1
    const provas = p.provas.map((o, i) => {
      const c = D.cenas.find((x) => x.id === o.cena), some = c && o.trecho && !acha(c.txt, o.trecho)
      const onde = c ? [B && c.lv && c.lv !== a.livro && D.livros.find((x) => x.id === c.lv)?.n, c.cap, c.tit !== c.cap && c.tit].filter(Boolean).join(' › ') || 'Sem título' : 'Cena apagada'
      return `<div class="aeq">${o.trecho ? `<blockquote>${esc(semMarcas(o.trecho))}</blockquote>` : ''}<p class="m">${esc(onde)}${some ? '. Este trecho mudou depois da leitura.' : ''}${c ? ` <button class="lnk" data-ae="ver" data-i="${p.id}" data-n="${i}">${o.trecho && !some ? 'Ver no texto' : 'Abrir a cena'}</button>` : ''}</p></div>`
    }).join('')
    const bot = p.estado !== 'aberto' ? `${p.resposta ? `<p class="m">Você disse: ${esc(p.resposta)}</p>` : ''}<div class="row"><button data-ae="volta" data-i="${p.id}">Voltar para em aberto</button></div>`
      : nega === p.id ? `<form class="prF aeF"><label>Quer dizer por quê? A IA lê a resposta e não insiste na próxima leitura.<textarea id="aeT" rows="2" maxlength="1000">${esc(texto)}</textarea></label><div class="row"><button class="p">Não concordo</button><button type="button" data-ae="negaX">Voltar</button></div></form>`
        : `<div class="row"><button data-ae="ok" data-i="${p.id}">Resolvido</button><button data-ae="nega" data-i="${p.id}">Não concordo</button>${M.iaTem ? `<button data-ae="ajuda" data-i="${p.id}">Pedir ajuda para resolver</button>` : ''}</div>`
    return `<article class="prp aep"><header><strong>${esc(p.titulo)}</strong><small><span class="aeg ${p.grav}">${GRAVES[p.grav]}</span> ${esc(LEITURAS[a.tipo].cats[p.cat] || p.cat)}</small></header><p class="aet">${esc(p.texto)}</p>${provas}${p.sugestao ? `<div class="aes"><strong>Sugestão</strong><p class="aet">${esc(p.sugestao)}</p></div>` : ''}${bot}</article>`
  }
  function parecer (a) {
    const q = a.parecer || {}, tot = cenasDe(M.dados(), a.livro).length, cats = Object.entries(LEITURAS[a.tipo].cats).map(([k, n]) => [k, n, a.pontos.filter((p) => p.estado === filtro && p.cat === k).length]).filter((x) => x[2])
    if (cat && !cats.some((x) => x[0] === cat)) cat = ''
    const vis = a.pontos.filter((p) => p.estado === filtro && (!cat || p.cat === cat)), ant = minhas().filter((x) => x.tipo === a.tipo)
    const cobre = a.estado === 'lendo' ? `Leitura em andamento: ${lidas(a)} de ${num(tot, 'cena', 'cenas')}. O parecer sai no fim; os pontos já anotados estão abaixo.`
      : q.faltam ? `A IA não leu tudo: ficaram ${q.faltam} de ${q.cenas} cenas de fora. ${esc(q.fora || '')}` : `A Mesa entregou à IA todas as ${q.cenas} cenas do livro.`
    return `<section class="aer" id="aeR"><div class="row"><h3 class="grow" id="aeH" tabindex="-1">${LEITURAS[a.tipo].nome}</h3>${ant.length > 1 ? `<label class="aev">Leitura de <select id="aeV">${ant.map((x) => `<option value="${x.id}"${x === a ? ' selected' : ''}>${dia(x.criado_em)}${x.estado === 'lendo' ? ' (em andamento)' : ''}</option>`).join('')}</select></label>` : ''}</div>
      ${q.v ? `<p class="aeve ${q.v}">${VEREDITOS[q.v]}</p>` : ''}<p class="m">${cobre}</p>
      ${q.t ? `<div class="aetx">${q.t.split(/\n+/).filter((x) => x.trim()).map((x) => `<p>${esc(x.replace(/\*\*/g, ''))}</p>`).join('')}</div>` : ''}
      ${q.prio?.length ? `<h4>Por onde começar</h4><ol class="aeo">${q.prio.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
      ${q.fortes?.length ? `<h4>O que funciona e deve ficar</h4><ul class="aeo">${q.fortes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <h4>Pontos</h4><div class="pills aepl" role="group" aria-label="Mostrar pontos">${FILTROS.map(([k, n]) => `<button data-ae="filtro" data-i="${k}" aria-pressed="${filtro === k}">${n} <small>${em(a, k).length}</small></button>`).join('')}</div>
      ${cats.length > 1 ? `<div class="pills aepl" role="group" aria-label="Assunto"><button data-ae="cat" data-i="" aria-pressed="${!cat}">Todos os assuntos</button>${cats.map(([k, n, t]) => `<button data-ae="cat" data-i="${k}" aria-pressed="${cat === k}">${n} <small>${t}</small></button>`).join('')}</div>` : ''}
      ${Object.keys(GRAVES).flatMap((g) => vis.filter((p) => p.grav === g)).map((p) => ponto(a, p)).join('') || `<p class="m">${filtro === 'aberto' ? 'Nenhum ponto em aberto.' : 'Nenhum ponto aqui.'}</p>`}
      <div class="row aex"><button class="perigo-l" data-ae="apaga" data-i="${a.id}">Apagar esta análise</button></div></section>`
  }
  function desenha () {
    const e = tela()
    if (!e) return
    const D = M.dados(), b = livro()
    const topo = `<p class="aei">Uma IA lê o livro inteiro e escreve um parecer, com o trecho que sustenta cada ponto. É opinião para você decidir: nada muda no livro. Ela não substitui leitores nem um editor de verdade, mas mostra o que vale arrumar antes de chegar a eles.</p>${b ? `<label class="aeb">Livro<select id="pC">${D.livros.map((x) => `<option value="${x.id}"${x.id === b.id ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</select></label>` : ''}`
    if (!usuario() || !projetoId()) { e.innerHTML = topo + '<p class="av">Entre na sua conta para pedir uma análise.</p>'; return }
    const s = situacao(D, b?.id), foco = document.activeElement?.id, a = minhas().find((x) => x.id === aberta)
    const cedo = [s.vazias && num(s.vazias, 'cena sem texto', 'cenas sem texto'), s.abertas && `${num(s.abertas, 'cena que ainda não está', 'cenas que ainda não estão')} como Pronta`].filter(Boolean).join(' e ')
    e.innerHTML = `${topo}
      <p class="m">${num(s.cenas, 'cena', 'cenas')} para ler, ${num(s.palavras, 'palavra', 'palavras')}.${s.cenas && M.ajustes().partes.revisao ? ' <button class="lnk" data-a="mnRv" data-i="numeros">Ver as palavras por capítulo</button>' : ''}${cedo ? ` Há ${cedo}. A leitura rende mais com o livro fechado: num rascunho, ela aponta como defeito o que você ainda ia escrever.` : ''}</p>
      ${M.iaTem ? '' : '<div class="row av"><p class="grow">Para pedir uma análise, falta ligar uma IA a este projeto.</p><button data-ae="ia">Conectar uma IA</button></div>'}
      ${!s.cenas ? '<p class="m">Este livro ainda não tem texto para ler.</p>' : erro && !pronto ? '<p class="m">Não consegui carregar as análises. Confira a internet.</p><button data-ae="denovo">Tentar de novo</button>' : !pronto ? '<p class="m">Carregando…</p>' : `
      <div class="aeg3">${Object.keys(LEITURAS).map(cartao).join('')}</div>
      <p class="m">Faça nesta ordem. Mudar a estrutura depois da preparação final desfaz o que ela conferiu. É a leitura mais longa que a IA faz aqui: se ela parar no meio, Continuar a leitura segue de onde parou. ${M.cvTem ? 'Com chave de API, ler o livro inteiro custa bem mais do que revisar uma cena.' : 'Ela consome bastante do limite de uso do seu plano.'}</p>
      ${a ? parecer(a) : ''}`}`
    if (foco === 'aeT') $('aeT')?.focus({ preventScroll: true })
  }

  async function decide (p, m, t) {
    const antes = { estado: p.estado, resposta: p.resposta, decidido_em: p.decidido_em }
    const { data, error } = await sb.from('mesa_analise_pontos').update(m).eq('id', p.id).select('id')
    if (error || !data.length) { M.faixa('Não consegui guardar. Confira a internet e tente de novo.'); return false }
    Object.assign(p, m)
    M.faixa(t, async () => { const r = await sb.from('mesa_analise_pontos').update(antes).eq('id', p.id).select('id'); if (r.error || !r.data.length) return M.faixa('Não consegui desfazer. Confira a internet.'); Object.assign(p, antes); desenha() }, { fora: 1 })
    return true
  }
  async function faz (b, indo, fn) {
    if (ocupado) return
    if (!navigator.onLine) return M.faixa('Sem internet. Tente de novo quando a conexão voltar.')
    ocupado = true
    const solta = M.ocupa(b, indo)
    try { await fn() } catch (e) { console.warn('analise', e); M.faixa('Não deu certo. Confira a internet e tente de novo.') }
    ocupado = false; solta(); desenha()
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-ae]')
    if (!b || ocupado) return
    const k = b.dataset.ae, i = b.dataset.i, a = minhas().find((x) => x.id === aberta), p = a?.pontos.find((x) => x.id === +i)
    if (k === 'ia') M.irIA()
    else if (k === 'denovo') { erro = false; desenha(); recarrega() }
    else if (k === 'abre') { aberta = +i; filtro = 'aberto'; cat = ''; nega = null; desenha(); $('aeR')?.scrollIntoView({ block: 'start' }); $('aeH')?.focus({ preventScroll: true }) }
    else if (k === 'pede') {
      if (!navigator.onLine) return M.faixa('Sem internet. Tente de novo quando a conexão voltar.')
      const u = ultima(i), vai = u?.estado === 'lendo' ? u : null
      pedida = Date.now()
      leva(pedido(i, vai), `${vai ? 'Continue' : 'Faça'} a análise “${LEITURAS[i].nome}”${livro() ? ` de “${livro().n}”` : ''}.`, 'O parecer aparece em Publicar › Análise editorial.')
    } else if (k === 'filtro') { filtro = i; cat = ''; nega = null; desenha() }
    else if (k === 'cat') { cat = i; desenha() }
    else if (k === 'ver' && p) { const o = p.provas[+b.dataset.n], c = M.dados().cenas.find((x) => x.id === o.cena); if (c) M.trechoAbre(c, o.trecho && acha(c.txt, o.trecho), `${GRAVES[p.grav]}: ${p.titulo}`) }
    else if (k === 'ok' && p) faz(b, 'Guardando…', () => decide(p, { estado: 'resolvido', resposta: null, decidido_em: new Date().toISOString() }, 'Ponto resolvido.'))
    else if (k === 'volta' && p) faz(b, 'Guardando…', () => decide(p, { estado: 'aberto', resposta: null, decidido_em: null }, 'O ponto voltou para em aberto.'))
    else if (k === 'nega' && p) { nega = p.id; texto = ''; desenha(); $('aeT')?.focus() }
    else if (k === 'negaX') { nega = null; texto = ''; desenha() }
    else if (k === 'ajuda' && p) { if (!navigator.onLine) return M.faixa('Sem internet. Tente de novo quando a conexão voltar.'); leva(pedidoPonto(a, p), `Ajude a resolver: ${p.titulo}`, 'O que ela propuser chega em Revisão › Propostas.') }
    else if (k === 'apaga' && a) {
      if (b.dataset.ok !== '1') { b.dataset.ok = '1'; b.textContent = 'Tocar de novo para apagar'; return }
      faz(b, 'Apagando…', async () => {
        const { data, error } = await sb.from('mesa_analises').delete().eq('id', a.id).select('id')
        if (error || !data.length) throw error || new Error('nada mudou')
        l = l.filter((x) => x !== a); aberta = null; M.faixa('Análise apagada.')
      })
    }
  })
  document.addEventListener('input', (e) => { if (e.target.id === 'aeT') texto = e.target.value })
  document.addEventListener('change', (e) => { if (e.target.id === 'aeV') { aberta = +e.target.value; filtro = 'aberto'; cat = ''; nega = null; desenha(); $('aeV')?.focus() } })
  document.addEventListener('submit', (e) => {
    if (!e.target.matches('.aeF')) return
    e.preventDefault()
    const p = minhas().find((x) => x.id === aberta)?.pontos.find((x) => x.id === nega)
    if (p) faz(e.submitter, 'Guardando…', async () => { if (await decide(p, { estado: 'recusado', resposta: texto.trim() || null, decidido_em: new Date().toISOString() }, 'Anotado: você não concorda.')) { nega = null; texto = '' } })
  })
  // chamada por publicar() no index.html a cada vez que a aba é desenhada
  M.analiseTela = () => { if (de !== (projetoId() || null)) { l = []; pronto = false; aberta = null; nega = null; texto = '' } desenha(); recarrega() }
  // a conversa da Mesa avisa quando a IA leu ou anotou; o menu, quando uma IA é ligada ou desligada
  M.analiseMudou = () => { if (tela()) recarrega() }
  M.analiseIA = () => { if (tela() && !nega) desenha() }
  const olha = () => { if (tela() && !ocupado && !nega && document.visibilityState === 'visible' && navigator.onLine) recarrega() }
  document.addEventListener('visibilitychange', () => { if (Date.now() - pedida < 6 * 3600e3 && Date.now() - vistoEm > 4000) olha() })
  setInterval(() => { if (Date.now() - vistoEm > 55000) olha() }, 60000)
  const pendente = M.iaPendente
  M.iaPendente = () => pendente() || ocupado || !!texto.trim()
}
