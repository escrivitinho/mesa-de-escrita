// Feedback: quem usa a Mesa manda texto e prints, e cada envio vira um chamado (tabela mesa_chamados).
// Cada conta vê só os próprios chamados. Quem está em mesa_admin vê todos e marca Concluído.
// Quem garante isso é o banco (RLS); aqui a tela só mostra o que ele devolve.
const MAX = 5
const PRINT = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/
const TIPO = { p: 'Personagens', l: 'Lugares', o: 'Objetos', m: 'Mundo', i: 'Ideias' }
const ABA = { Inicio: 'Início', Fichas: 'Compêndio', Revisao: 'Revisão', Tempo: 'Linha do tempo' }
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const quando = (t) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const $ = (i) => document.getElementById(i)
const CAMPOS = 'id,user_id,autor,nome,texto,n_prints,onde,aparelho,versao,criado_em,concluido_em'

export function iniciaFeedback ({ sb, M, usuario, versao }) {
  let admin = false
  let lista = null // null = ainda não carregou
  let filtro = 'abertos'
  let prints = [] // os do chamado que está sendo escrito
  let onde = ''
  let enviando = false
  let volta = null // onde estava o foco antes de abrir
  const vistos = new Map() // id do chamado -> prints já baixados

  const msg = (t) => { const e = $('fbMsg'); if (e) e.textContent = t }
  const abertos = () => (lista || []).filter((c) => !c.concluido_em)

  function selo () {
    M.fbN = admin ? abertos().length : 0
    const e = $('fbN')
    if (e) { e.textContent = M.fbN || ''; e.hidden = !M.fbN }
  }

  async function carrega () {
    const u = usuario()
    if (!u) return
    const [a, c] = await Promise.all([
      sb.from('mesa_admin').select('user_id').eq('user_id', u.id),
      sb.from('mesa_chamados').select(CAMPOS).order('criado_em', { ascending: false }).limit(500)
    ])
    if (a.error || c.error) throw a.error || c.error
    admin = !!a.data.length; lista = c.data
    selo()
  }
  async function atualiza () {
    try { await carrega(); desenhaLista() } catch (e) {
      console.warn('feedback', e)
      const l = $('fbL'); if (l && !lista) l.innerHTML = '<p class="m">Não consegui carregar os chamados. Confira a internet e abra de novo.</p>'
    }
  }

  // ---------- tela ----------
  function tela () {
    if (!$('projetos')?.hidden && $('projetos')) return 'Seus projetos'
    const [v, s] = (M.tela?.() || '').split(':')
    return [ABA[v] || v, v === 'Fichas' ? TIPO[s[0]] || s : s].filter(Boolean).join(' › ')
  }
  function abre () {
    if (!usuario()) return
    let box = $('fbk')
    if (!box) {
      box = document.createElement('div'); box.id = 'fbk'; box.hidden = true
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Feedback')
      box.innerHTML = `<div class="pj"><div class="pjt"><h2 class="grow">Feedback</h2><button data-fb="fechar" aria-label="Fechar">✕</button></div>
      <form id="fbF"><label for="fbT">O que aconteceu ou o que você gostaria que mudasse?</label><textarea id="fbT" rows="5" maxlength="5000" placeholder="Conte o que você estava fazendo, o que esperava e o que apareceu."></textarea>
      <div id="fbP" class="fbp"></div>
      <div class="row"><label class="pjimp"><input type="file" id="fbA" accept="image/*" multiple hidden><span>Anexar prints</span></label><small class="grow">Também dá para colar com Ctrl+V ou arrastar para cá. Até ${MAX}.</small><button class="p" id="fbE" type="submit">Enviar</button></div>
      <p class="m" id="fbO"></p><p id="fbMsg" class="m" role="status"></p></form>
      <div id="fbL"><p class="m">Carregando os chamados…</p></div></div>
      <div id="fbZ" hidden data-fb="zoomX"><img alt="Print ampliado"><button data-fb="zoomX" aria-label="Fechar o print">✕</button></div>`
      document.body.append(box)
      liga(box)
    }
    if (box.hidden) { onde = tela(); volta = document.activeElement }
    box.hidden = false
    $('fbO').textContent = `Junto com o texto vão só a tela em que você estava (${onde || 'Início'}), o navegador, o seu nome e o seu e-mail. Nada do livro é enviado, a não ser o que aparecer nos prints.`
    desenhaPrints(); msg('')
    if (lista) desenhaLista()
    atualiza()
    if (matchMedia('(hover:hover)').matches) $('fbT').focus({ preventScroll: true })
  }
  function fecha () {
    if (!$('fbZ').hidden) { $('fbZ').hidden = true; return }
    $('fbk').hidden = true
    if (volta?.isConnected) volta.focus({ preventScroll: true })
  }

  function desenhaPrints () {
    $('fbP').innerHTML = prints.map((u, i) => `<span class="fbi"><button type="button" data-fb="zoom" aria-label="Ampliar o print ${i + 1}"><img src="${u}" alt="Print ${i + 1}"></button><button type="button" class="fbx" data-fb="tira" data-i="${i}" aria-label="Tirar o print ${i + 1}">✕</button></span>`).join('')
  }

  function cartao (c) {
    const feito = !!c.concluido_em
    const quem = admin ? `${esc(c.nome || c.autor || 'Sem nome')}${c.nome && c.autor ? ` (${esc(c.autor)})` : ''} · ` : ''
    const ps = vistos.get(c.id)
    return `<article class="fbc" data-id="${c.id}"><div class="row"><strong>Chamado ${c.id}</strong><span class="regc">${feito ? 'Concluído' : 'Aberto'}</span><small class="grow">${quem}${quando(c.criado_em)}</small></div>
    <p class="fbt">${esc(c.texto)}</p>
    ${c.n_prints ? `<div class="fbp">${ps ? ps.map((u, i) => `<span class="fbi"><button type="button" data-fb="zoom" aria-label="Ampliar o print ${i + 1}"><img src="${u}" alt="Print ${i + 1}"></button></span>`).join('') : `<button type="button" data-fb="ver" data-i="${c.id}">Ver ${c.n_prints === 1 ? 'o print' : `os ${c.n_prints} prints`}</button>`}</div>` : ''}
    ${feito ? `<small>Concluído em ${quando(c.concluido_em)}</small>` : ''}
    ${admin ? `<small>${esc([c.onde, c.aparelho].filter(Boolean).join(' · '))}</small><div class="row">${feito ? `<button data-fb="reabre" data-i="${c.id}">Reabrir</button>` : `<button class="p" data-fb="conclui" data-i="${c.id}">Concluído</button>`}<button data-fb="copia" data-i="${c.id}">Copiar para a Claude</button></div>` : ''}</article>`
  }
  function desenhaLista () {
    const l = $('fbL')
    if (!l || !lista) return
    const na = abertos().length, nf = lista.length - na
    const vis = lista.filter((c) => filtro === 'todos' || !!c.concluido_em === (filtro === 'feitos'))
    const pil = (k, t) => `<button data-fb="filtro" data-i="${k}" class="chip" aria-pressed="${filtro === k}">${t}</button>`
    l.innerHTML = `<h3>${admin ? 'Chamados' : 'Seus chamados'}</h3>${lista.length ? `<div class="row" style="margin:10px 0 4px">${pil('abertos', `Abertos (${na})`)}${pil('feitos', `Concluídos (${nf})`)}</div>` : ''}
    ${vis.map(cartao).join('') || `<p class="m" style="margin-top:8px">${!lista.length ? (admin ? 'Nenhum chamado ainda. O que for enviado por aqui aparece nesta lista.' : 'Você ainda não enviou nada.') : filtro === 'abertos' ? 'Nenhum chamado aberto.' : 'Nenhum chamado concluído ainda.'}</p>`}`
  }

  // ---------- prints ----------
  function reduz (arq) {
    return new Promise((ok, falha) => {
      const url = URL.createObjectURL(arq), im = new Image()
      im.onerror = () => { URL.revokeObjectURL(url); falha(new Error('imagem')) }
      im.onload = () => {
        const faz = (max, q) => {
          const k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas')
          cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k))
          const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height)
          return cv.toDataURL('image/jpeg', q)
        }
        let u = faz(2000, 0.85) // letra pequena precisa continuar legível
        if (u.length > 1.5e6) u = faz(1600, 0.7)
        if (u.length > 1.5e6) u = faz(1200, 0.6)
        URL.revokeObjectURL(url); ok(u)
      }
      im.src = url
    })
  }
  async function junta (arqs) {
    const im = [...arqs].filter((a) => a.type.startsWith('image/'))
    if (!im.length) { if (arqs.length) msg('Só dá para anexar imagens.'); return }
    let falhou = 0, sobrou = 0
    msg('Preparando os prints…')
    for (const a of im) {
      if (prints.length >= MAX) { sobrou++; continue }
      try { const u = await reduz(a); if (prints.length < MAX) prints.push(u); else sobrou++ } catch (e) { falhou++ }
    }
    desenhaPrints()
    msg(falhou ? 'Não consegui abrir uma das imagens.' : sobrou ? `Cada chamado leva até ${MAX} prints. Os outros ficaram de fora.` : '')
  }

  // ---------- ações ----------
  async function envia () {
    if (enviando) return
    const texto = $('fbT').value.trim()
    if (!texto) { msg(prints.length ? 'Escreva uma linha explicando os prints.' : 'Escreva o que aconteceu antes de enviar.'); $('fbT').focus(); return }
    if (!navigator.onLine) { msg('Sem internet. O texto continua aqui; envie quando a conexão voltar.'); return }
    enviando = true; msg(''); const fim = M.ocupa($('fbE'), 'Enviando…')
    try {
      const { data, error } = await sb.from('mesa_chamados').insert({ texto, prints, onde: onde.slice(0, 200), aparelho: `${innerWidth}×${innerHeight} · ${navigator.userAgent}`.slice(0, 400), versao: versao.slice(0, 60) }).select('id').single()
      if (error) throw error
      $('fbT').value = ''; prints = []; desenhaPrints(); filtro = 'abertos'
      await atualiza()
      M.faixa(`Chamado ${data.id} enviado.${admin ? '' : ' Você acompanha por aqui quando ele for concluído.'}`)
    } catch (e) { console.warn('feedback', e); msg('Não consegui enviar. O texto e os prints continuam aqui; tente de novo.') } finally { enviando = false; fim() }
  }
  async function marca (id, feito) {
    const { data, error } = await sb.from('mesa_chamados').update({ concluido_em: feito ? new Date().toISOString() : null }).eq('id', id).select('id,concluido_em')
    if (error || !data.length) { console.warn('feedback', error); M.faixa('Não consegui mudar o chamado. Tente de novo.'); return }
    lista.find((c) => c.id === id).concluido_em = data[0].concluido_em
    selo(); desenhaLista(); M.faixa(feito ? `Chamado ${id} concluído.` : `Chamado ${id} reaberto.`, () => marca(id, !feito), { fora: 1 })
  }
  async function ver (id, b) {
    b.disabled = true; b.textContent = 'Abrindo…'
    const { data, error } = await sb.from('mesa_chamados').select('prints').eq('id', id).single()
    if (error) { b.disabled = false; b.textContent = 'Tentar de novo'; return }
    vistos.set(id, data.prints.filter((u) => PRINT.test(u)))
    desenhaLista()
  }
  async function copia (id, b) {
    const c = lista.find((x) => x.id === id)
    const t = `Resolver o chamado ${c.id} do Feedback da Mesa.\nEnviado por ${c.nome || c.autor || 'sem nome'} em ${quando(c.criado_em)}, na tela ${c.onde || 'não informada'}${c.n_prints ? `, com ${c.n_prints} ${c.n_prints === 1 ? 'print guardado' : 'prints guardados'} no chamado` : ''}.\n\n"${c.texto}"`
    try { await navigator.clipboard.writeText(t); b.textContent = 'Copiado' } catch (e) { b.textContent = 'Não consegui copiar' }
    setTimeout(() => { if (b.isConnected) b.textContent = 'Copiar para a Claude' }, 2500)
  }

  function liga (box) {
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-fb]')
      if (!b) return
      const a = b.dataset.fb, i = b.dataset.i
      if (a === 'fechar') fecha()
      else if (a === 'zoom') { $('fbZ').querySelector('img').src = b.querySelector('img').src; $('fbZ').hidden = false; $('fbZ').querySelector('button').focus() }
      else if (a === 'zoomX') $('fbZ').hidden = true
      else if (a === 'tira') { prints.splice(+i, 1); desenhaPrints() }
      else if (a === 'filtro') { filtro = i; desenhaLista() }
      else if (a === 'ver') ver(+i, b)
      else if (a === 'conclui' || a === 'reabre') { b.disabled = true; marca(+i, a === 'conclui').finally(() => { b.disabled = false }) }
      else if (a === 'copia') copia(+i, b)
    })
    $('fbF').addEventListener('submit', (e) => { e.preventDefault(); envia() })
    $('fbA').addEventListener('change', (e) => { const f = [...e.target.files]; e.target.value = ''; junta(f) })
    box.addEventListener('paste', (e) => { const f = [...(e.clipboardData?.files || [])]; if (f.length) { e.preventDefault(); junta(f) } })
    box.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault() })
    box.addEventListener('drop', (e) => { if (e.dataTransfer?.files.length) { e.preventDefault(); junta(e.dataTransfer.files) } })
  }

  M.feedback = abre
  M.feedbackFecha = fecha
  // com texto ou print ainda não enviado, a Mesa não recarrega sozinha
  M.feedbackPendente = () => enviando || !!(prints.length || $('fbT')?.value.trim())
  addEventListener('beforeunload', (e) => { if (M.feedbackPendente()) e.preventDefault() })
  return { confere: () => carrega().catch((e) => console.warn('feedback', e)) }
}
