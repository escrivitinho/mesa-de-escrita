// Página de leitura para convidados (/ler/#<token do convite>). Não usa conta nem carrega nada da Mesa.
// O endereço é #token (lista de capítulos) ou #token/<id da primeira cena do capítulo>. O token vai depois do #, que o navegador não envia ao servidor.
// Tudo passa pelas funções mesa_leitor_* do banco, que conferem o convite e só devolvem cenas publicadas.
import { esc, marcas, semMarcas, conversas, REACOES, juntaReacoes } from './texto.js'

const URL_SB = 'https://uhbfvodsujwuvlbypvrl.supabase.co'
const CHAVE = 'sb_publishable_4VfUJjBuCKgNk1Pq2oRBQg_5bZhQBLO'
const $ = (i) => document.getElementById(i)
const tudo = $('tudo')
const ALINHA = { e: 'left', c: 'center', d: 'right', j: 'justify' }
const ic = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${d}</svg>`
const BALAO = ic('<path d="M20 4H4v12h4v4l5-4h7z"/>')

let token = ''
let L = null // o que mesa_leitor_abre devolve
let capas = {}
let caps = [] // [{id, lv, parte, cap, cenas: [...]}]
let cap = null // capítulo aberto
let cenas = [] // textos e comentários do capítulo aberto
let sel = null // {cena, par} com o painel aberto
let resp = null // id do comentário que está sendo respondido
let vez = 0 // descarta respostas de uma tela que já saiu
let enviando = false
let reagindo = false
const rascunhos = new Map() // o que foi digitado e não enviado, por parágrafo

async function chama (fn, dados = {}) {
  const r = await fetch(`${URL_SB}/rest/v1/rpc/mesa_leitor_${fn}`, { method: 'POST', headers: { apikey: CHAVE, 'content-type': 'application/json' }, body: JSON.stringify({ p_token: token, ...dados }), referrerPolicy: 'no-referrer' })
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || 'rede')
  return r.json()
}

// ---------- o que fica só neste aparelho: letra, tema, cenas já lidas e onde parou ----------
const le = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {} } catch (e) { return {} } }
const poe = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }
let gosto = le('mesa-leitor')
const meu = () => le('mesa-leitor:' + token)
function aplica () {
  document.documentElement.style.setProperty('--es', (gosto.tam || 18) + 'px')
  if (gosto.tema) document.documentElement.dataset.tema = gosto.tema
}
aplica()

const aviso = (t, p, b = '') => { tudo.innerHTML = `<div class="aviso"><h1>${t}</h1><p>${p}</p>${b}</div>` }
const quando = (t) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const nCap = (c) => c.cap || 'Sem título'
const capa = (id) => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(capas[id] || '') ? `<img class="capa" src="${capas[id]}" alt="Capa">` : ''
const barra = (volta, nome) => `<header class="barra">${volta ? `<button data-a="casa" aria-label="Voltar aos capítulos" title="Capítulos">${ic('<path d="M15 5l-7 7 7 7"/>')}</button>` : ''}<span class="nome">${esc(nome)}</span><button data-a="tam" data-i="-1" aria-label="Diminuir a letra">A−</button><button data-a="tam" data-i="1" aria-label="Aumentar a letra">A+</button><button data-a="tema" aria-label="Trocar entre claro e escuro" title="Claro ou escuro">${ic('<circle cx="12" cy="12" r="8"/><path d="M12 4v16a8 8 0 0 0 0-16z" fill="currentColor"/>')}</button></header>`

function agrupa () {
  caps = []
  for (const c of L.cenas) {
    const u = caps.at(-1)
    if (u && u.lv === c.lv && u.parte === c.parte && u.cap === c.cap) u.cenas.push(c)
    else caps.push({ id: c.id, lv: c.lv, parte: c.parte, cap: c.cap, cenas: [c] })
  }
}

// ---------- lista de capítulos ----------
function casa () {
  fecha(); cap = null
  document.title = L.titulo
  const m = meu(), lidas = m.lidas || {}, ult = caps.find((c) => c.cenas.some((s) => s.id === m.pos?.cena))
  const varios = L.livros.length > 1
  let lv, parte
  const itens = caps.map((c) => {
    let h = ''
    if (varios && c.lv !== lv) { h += `<li class="livro">${capa(c.lv)}<h2>${esc(L.livros.find((l) => l.id === c.lv)?.n || '')}</h2></li>`; parte = '' }
    lv = c.lv
    if (c.parte && c.parte !== parte && c.parte !== c.cap) h += `<li class="pt">${esc(c.parte)}</li>`
    parte = c.parte
    const n = c.cenas.reduce((s, x) => s + x.n, 0)
    return h + `<li><button data-a="cap" data-i="${esc(c.id)}"><span class="t">${esc(nCap(c))}</span>${c.cenas.some((s) => !lidas[s.id]) ? '<span class="nova">novo</span>' : ''}${n ? `<small>${n} ${n === 1 ? 'comentário' : 'comentários'}</small>` : ''}</button></li>`
  }).join('')
  const um = varios ? '' : capa(L.livros[0]?.id || '')
  tudo.innerHTML = barra(false, '') + `<main class="casa"><div class="rosto">${um}<div><h1>${esc(L.titulo)}</h1>${L.por ? `<p class="por">${esc(L.por)}</p>` : ''}${caps.length ? `<button class="p" data-a="cap" data-i="${esc((ult || caps[0]).id)}">${ult ? 'Continuar: ' + esc(nCap(ult)) : 'Começar a ler'}</button>` : ''}</div></div>
  <p class="nota">${L.autor ? 'Este é o seu link de autor. Aqui você vê os comentários de todos; cada convidado só vê os dele e as suas respostas. O que você comentar num parágrafo aparece para todos, marcado como autor.' : `Olá, ${esc(L.nome)}. Para reagir ou comentar, toque no balão ao lado do parágrafo. Só quem escreve o livro vê as suas reações e os seus comentários, e as respostas aparecem aqui. Este link é só seu: não repasse.`}</p>
  ${caps.length ? `<ul class="caps">${itens}</ul>` : '<p class="m">Nenhuma cena foi publicada ainda. Quando sair a primeira, ela aparece aqui, neste mesmo link.</p>'}</main>`
}

// ---------- capítulo ----------
async function abreCap (id) {
  const v = ++vez
  fecha()
  cap = caps.find((c) => c.id === id || c.cenas.some((s) => s.id === id))
  if (!cap) { location.replace('#' + token); return }
  document.title = `${nCap(cap)} · ${L.titulo}`
  tudo.innerHTML = barra(true, nCap(cap)) + '<p class="aviso">Abrindo…</p>'
  scrollTo(0, 0)
  let r
  try { r = await chama('cenas', { p_cenas: cap.cenas.map((c) => c.id) }) } catch (e) {
    if (v === vez) tudo.innerHTML = barra(true, nCap(cap)) + '<div class="aviso"><p>Não consegui abrir este capítulo. Confira a internet.</p><button data-a="denovo">Tentar de novo</button></div>'
    return
  }
  if (v !== vez) return
  if (!r) return semConvite()
  cenas = r
  const k = caps.indexOf(cap), prox = caps[k + 1], ant = caps[k - 1]
  const livro = L.livros.length > 1 ? L.livros.find((l) => l.id === cap.lv)?.n : ''
  tudo.innerHTML = barra(true, [livro, nCap(cap)].filter(Boolean).join(' · ')) + `<main><article class="texto" id="texto"><h2>${esc(nCap(cap))}</h2>${cenas.map(cenaH).join('<p class="sep" role="separator">* * *</p>')}</article>
  <nav class="fim" aria-label="Capítulos">${prox ? '' : '<p>Você chegou ao fim do que foi publicado.</p>'}${ant ? `<button data-a="cap" data-i="${esc(ant.id)}">Anterior</button>` : ''}<button data-a="casa">Capítulos</button>${prox ? `<button class="p" data-a="cap" data-i="${esc(prox.id)}">Próximo: ${esc(nCap(prox))}</button>` : ''}</nav></main>`
  const pos = meu().pos
  const e = pos && cap.cenas.some((c) => c.id === pos.cena) && parE(pos.cena, pos.par)
  if (e && e !== document.querySelector('.par')) e.scrollIntoView({ block: 'start' })
  if (e) scrollBy(0, -80)
  anota()
}
const cenaH = (c) => (c.rot ? `<p class="rot">${esc(c.rot)}</p>` : '') + c.pars.map((p, i) => `<div class="par${i ? '' : ' pr'}" data-c="${esc(c.id)}" data-p="${esc(p.id)}"><p${ALINHA[p.al] ? ` style="text-align:${ALINHA[p.al]}${'cd'.includes(p.al) ? ';text-indent:0' : ''}"` : ''}>${marcas(esc(p.s))}</p>${balao(c, p)}</div>`).join('')
const reacoes = (c, par) => (c.rea || []).filter((r) => r.par === par)
function balao (c, p) {
  const n = c.com.filter((x) => x.par === p.id && x.texto !== null).length
  const re = juntaReacoes(reacoes(c, p.id)).sort((a, b) => b.nomes.length - a.nomes.length), q = re.reduce((s, x) => s + x.nomes.length, 0)
  const diz = n ? `Ver ${n} ${n === 1 ? 'comentário' : 'comentários'} neste parágrafo` : L.autor ? 'Comentar este parágrafo' : 'Reagir ou comentar este parágrafo'
  return `<button class="bal${n ? ' tem' : ''}${q ? ' rea' : ''}" data-a="abre" aria-label="${diz}${q ? L.autor ? `, ${q} ${q === 1 ? 'reação' : 'reações'}` : `. Sua reação: ${re[0].n}` : ''}">${BALAO}<b>${n || '+'}</b>${q ? `<i aria-hidden="true">${re[0].s}${q > 1 ? `<small>${q}</small>` : ''}</i>` : ''}</button>`
}
const parE = (c, p) => [...document.querySelectorAll('.par')].find((e) => e.dataset.c === c && e.dataset.p === p)

// ---------- comentários ----------
const chaveR = () => sel ? sel.cena + '/' + sel.par : ''
function guardaR () { const t = $('novo'); if (t && sel) rascunhos.set(chaveR(), t.value) }
function fecha () {
  guardaR()
  $('painel')?.remove(); document.body.classList.remove('comp')
  document.querySelector('.par.on')?.classList.remove('on')
  const e = sel && parE(sel.cena, sel.par)?.querySelector('.bal')
  sel = null; resp = null
  return e
}
function abre (e) {
  const igual = sel && sel.cena === e.dataset.c && sel.par === e.dataset.p
  const b = fecha()
  if (igual) { b?.focus({ preventScroll: true }); return }
  sel = { cena: e.dataset.c, par: e.dataset.p }
  e.classList.add('on'); document.body.classList.add('comp')
  const p = document.createElement('aside')
  p.id = 'painel'; p.setAttribute('aria-label', 'Reações e comentários do parágrafo')
  p.innerHTML = `<div class="pc"><h3>Reações e comentários</h3><button data-a="fecha" aria-label="Fechar os comentários">✕</button></div><div id="reas"></div><div class="pl" id="lista"></div>
  <form class="pf" id="forma"><div class="row" id="aQuem" hidden></div><textarea id="novo" maxlength="2000" aria-label="Seu comentário" placeholder="Escreva um comentário"></textarea><div class="row"><span class="m" id="msg" role="status"></span><button class="p" id="envia">Comentar</button></div></form>`
  document.body.append(p)
  $('novo').value = rascunhos.get(chaveR()) || ''
  lista()
  if (matchMedia('(hover:hover)').matches) $('novo').focus({ preventScroll: true })
  // no celular o painel cobre a parte de baixo: sobe o parágrafo para ele continuar visível
  const r = e.getBoundingClientRect(), topo = p.getBoundingClientRect().top
  if (topo > 80 && r.bottom > topo - 12) scrollBy({ top: Math.min(r.bottom - topo + 24, r.top - 70), behavior: 'smooth' })
}
function lista () {
  const c = cenas.find((x) => x.id === sel.cena), p = c.pars.find((x) => x.id === sel.par), cs = conversas(c.com.filter((x) => x.par === sel.par))
  const um = (x, r) => `<div class="com"><div class="q">${x.texto === null ? '' : `<strong>${esc(x.nome)}</strong>${x.autor ? '<span class="au">autor</span>' : ''}`}<small>${quando(x.em)}</small></div><p class="x${x.texto === null ? ' m' : ''}">${x.texto === null ? 'Comentário apagado' : esc(x.texto)}</p>${x.texto === null ? '' : `<div>${r ? '' : `<button class="lk" data-a="resp" data-i="${x.id}">Responder</button>`}${x.meu ? `<button class="lk" data-a="apaga" data-i="${x.id}">Apagar</button>` : ''}</div>`}${r || !x.resp.length ? '' : `<div class="r">${x.resp.map((y) => um(y, true)).join('')}</div>`}</div>`
  reasH(c)
  $('lista').innerHTML = `<p class="cita">${esc(semMarcas(p.s))}</p>${cs.map((x) => um(x)).join('') || `<p class="m">${L.autor ? 'Ninguém comentou' : 'Você ainda não comentou'} este parágrafo${L.autor ? ' ainda' : ''}.</p>`}`
  const q = resp && c.com.find((x) => x.id === resp && x.texto !== null)
  if (!q) resp = null
  $('aQuem').hidden = !q
  $('aQuem').innerHTML = q ? `<span class="m">Respondendo a ${esc(q.nome)}</span><button type="button" class="lk" data-a="respX">Cancelar</button>` : ''
  $('envia').textContent = q ? 'Responder' : 'Comentar'
}
// O convidado escolhe a dele; o autor só vê quem reagiu.
function reasH (c) {
  const l = reacoes(c, sel.par), foco = document.activeElement?.closest?.('#reas [data-i]')?.dataset.i
  $('reas').innerHTML = L.autor
    ? juntaReacoes(l).map((x) => `<span title="${x.n}">${x.s} ${x.nomes.map(esc).join(', ')}</span>`).join('')
    : `<div role="group" aria-label="Sua reação">${REACOES.map(([t, s, n]) => `<button data-a="reage" data-i="${t}" aria-pressed="${l.some((r) => r.tipo === t)}" aria-label="${n}" title="${n}">${s}<small>${n}</small></button>`).join('')}</div>`
  if (foco) $('reas').querySelector(`[data-i=${foco}]`)?.focus({ preventScroll: true })
}
// Muda na tela na hora; se o servidor recusar, volta como estava. Tocar na mesma reação tira.
async function reage (tipo) {
  if (reagindo) return
  const c = cenas.find((x) => x.id === sel.cena), par = sel.par, k = chaveR(), era = c.rea || [], tira = era.some((r) => r.par === par && r.tipo === tipo)
  const diz = (x) => { if (sel && chaveR() === k) $('msg').textContent = x }
  reagindo = true; diz('')
  c.rea = era.filter((r) => r.par !== par).concat(tira ? [] : [{ par, tipo, nome: L.nome }])
  redesenha()
  try { await chama('reage', { p_cena: c.id, p_par: par, p_tipo: tira ? null : tipo }) } catch (e) {
    c.rea = era; redesenha()
    diz(ERRO[e.message] || 'Não consegui guardar a reação. Tente de novo.')
  } finally { reagindo = false }
}
function redesenha () {
  for (const e of document.querySelectorAll('.par')) {
    const c = cenas.find((x) => x.id === e.dataset.c), p = c?.pars.find((x) => x.id === e.dataset.p)
    if (p) { const b = e.querySelector('.bal'), t = document.createElement('template'); t.innerHTML = balao(c, p); if (b.outerHTML !== t.innerHTML) { const f = document.activeElement === b; b.replaceWith(t.content); if (f) e.querySelector('.bal').focus({ preventScroll: true }) } }
  }
  if (sel) lista()
}
// Busca de novo só os comentários do capítulo aberto. O texto na tela não muda no meio da leitura.
async function atualiza () {
  if (!cap) return
  const v = vez, r = await chama('cenas', { p_cenas: cap.cenas.map((c) => c.id) })
  if (v !== vez || !cap) return
  if (!r) return semConvite()
  for (const c of cenas) { const n = r.find((x) => x.id === c.id); if (n) { c.com = n.com; if (!reagindo) c.rea = n.rea } }
  redesenha()
}
const ERRO = { limite: 'Foram muitos comentários seguidos. Espere alguns minutos.', paragrafo: 'Este trecho mudou ou saiu do ar. Se escreveu algo, copie antes de recarregar a página.', resposta: 'O comentário que você ia responder foi apagado.', convite: 'Este convite não vale mais.' }
async function envia () {
  const t = $('novo'), texto = t.value.trim(), aqui = { ...sel }, k = chaveR(), diz = (x) => { if (sel && chaveR() === k) $('msg').textContent = x }
  if (enviando) return
  if (!texto) { diz('Escreva antes de enviar.'); t.focus(); return }
  enviando = true; $('envia').disabled = true; diz('Enviando…')
  try {
    await chama('comenta', { p_cena: aqui.cena, p_par: aqui.par, p_texto: texto, p_pai: resp })
    rascunhos.delete(k)
    if (sel && chaveR() === k) { if ($('novo').value.trim() === texto) $('novo').value = ''; resp = null }
    diz('')
    await atualiza().catch(() => diz('Enviado. Recarregue a página para ver.'))
    if (sel && chaveR() === k) $('lista').scrollTop = $('lista').scrollHeight
  } catch (e) { diz(ERRO[e.message] || 'Não consegui enviar. O texto continua aqui; tente de novo.') } finally { enviando = false; if ($('envia')) $('envia').disabled = false }
}

// ---------- o que já foi lido ----------
let relogio = 0
function anota () {
  if (!cap || !cenas.length) return
  const es = [...document.querySelectorAll('.par')]
  if (!es.length) return
  const m = meu(); m.lidas ??= {}
  const topo = es.find((e) => e.getBoundingClientRect().bottom > 70) || es.at(-1)
  m.pos = { cena: topo.dataset.c, par: topo.dataset.p }
  // a cena conta como lida quando o fim dela aparece na tela
  for (const c of cenas) { const u = es.findLast((e) => e.dataset.c === c.id); if (!u || u.getBoundingClientRect().top < innerHeight) m.lidas[c.id] = 1 }
  poe('mesa-leitor:' + token, m)
}
addEventListener('scroll', () => { clearTimeout(relogio); relogio = setTimeout(anota, 300) }, { passive: true })

// ---------- caminhos ----------
const semConvite = () => { fecha(); cap = null; aviso('Este convite não vale mais', 'O link está incompleto ou foi desativado. Peça um novo a quem te convidou.') }
async function rota () {
  const [t, id] = location.hash.slice(1).split('/')
  if (t !== token || !L) {
    token = t; L = null; vez++
    if (!/^[0-9a-f]{32}$/.test(t)) return semConvite()
    const v = vez
    try { const r = await chama('abre'); if (v !== vez) return; if (!r) return semConvite(); L = r } catch (e) {
      if (v === vez) aviso('Não consegui abrir o livro', 'Confira a internet e tente de novo.', '<button data-a="denovo">Tentar de novo</button>')
      return
    }
    agrupa()
    chama('capas').then((c) => { if (t === token) { capas = c || {}; if (!cap && L) { const y = scrollY; casa(); scrollTo(0, y) } } }).catch(() => {})
  }
  if (id) { let c = id; try { c = decodeURIComponent(id) } catch (e) {} abreCap(c) } else { vez++; casa(); scrollTo(0, 0) }
}
addEventListener('hashchange', rota)
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && L && !enviando) atualiza().catch(() => {}) })
addEventListener('keydown', (e) => { if (e.key === 'Escape' && sel) fecha()?.focus({ preventScroll: true }) })
document.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.id === 'forma') envia() })
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-a]')
  if (!b) return
  const a = b.dataset.a, i = b.dataset.i
  if (a === 'casa') { L = null; location.hash = token } // relê a lista: podem ter saído cenas novas
  else if (a === 'cap') { const h = `#${token}/${encodeURIComponent(i)}`; if (location.hash === h) rota(); else location.hash = h }
  else if (a === 'denovo') rota()
  else if (a === 'tam') { gosto = { ...gosto, tam: Math.min(28, Math.max(14, (gosto.tam || 18) + 2 * i)) }; poe('mesa-leitor', gosto); aplica() }
  else if (a === 'tema') { const escuro = gosto.tema ? gosto.tema === 'escuro' : matchMedia('(prefers-color-scheme:dark)').matches; gosto = { ...gosto, tema: escuro ? 'claro' : 'escuro' }; poe('mesa-leitor', gosto); aplica() }
  else if (a === 'abre') abre(b.closest('.par'))
  else if (a === 'fecha') fecha()?.focus({ preventScroll: true })
  else if (a === 'reage') reage(i)
  else if (a === 'resp') { resp = +i; lista(); $('novo').focus() }
  else if (a === 'respX') { resp = null; lista() }
  else if (a === 'apaga') {
    if (b.dataset.ok !== '1') { b.dataset.ok = '1'; b.textContent = 'Tocar de novo para apagar'; return }
    b.disabled = true
    try { await chama('apaga', { p_id: +i }); await atualiza() } catch (x) { if ($('msg')) $('msg').textContent = 'Não consegui apagar. Tente de novo.'; b.disabled = false }
  }
})
rota()
