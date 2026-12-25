// Publicar › Leitores: o lado de quem escreve na versão para convidados (a página de leitura está em ler/ e src/leitor/).
// O leitor nunca lê o projeto: ao publicar, uma cópia da cena vai para mesa_publicadas, e é ela que aparece no link.
// Só cena marcada como Pronta pode ser publicada ou atualizada. A que já está no ar e deixa de ser Pronta continua na lista, para dar para retirar.
// Mudou a cena depois? Fica valendo a cópia antiga até tocar em Atualizar. Retirar esconde a cena e guarda os comentários.
import { esc, semMarcas, herdaIds, conversas, juntaReacoes } from './leitor/texto.js'

const $ = (i) => document.getElementById(i)
const quando = (t) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const n = (x, um, mais) => `${x.toLocaleString('pt-BR')} ${x === 1 ? um : mais}`
const REF = /^img:([0-9a-f]{64})$/

export function iniciaLeitores ({ sb, M, usuario, projetoId }) {
  let id = null // projeto a que os dados abaixo pertencem
  let pub = null, cenas = [], convites = [], coms = [], reas = []
  let pronto = false, erro = false
  let sub = 'cenas'
  let soNovos = false
  let resp = null // comentário que está sendo respondido
  let texto = '' // resposta digitada e ainda não enviada
  let ocupado = false
  let recado = ''
  let vistoEm = 0
  const eramNovos = new Set() // continuam marcados como novos até sair da tela

  const novos = () => coms.filter((c) => !c.autor && !c.lido_em && !c.apagado_em)
  const link = (t) => `${location.origin}/ler/#${t}`
  const aberta = () => !!$('ltA') && !$('vPublicar').hidden
  function selo () { const q = novos().length; if (M.ltN !== q) { M.ltN = q; M.menu?.() } }
  function diz (t) { recado = t; const e = $('ltM'); if (e) e.textContent = t }

  async function todas (tabela, campos, ordem) { // o servidor devolve no máximo mil linhas por vez
    const tudo = []
    for (let de = 0; ; de += 500) {
      const { data, error } = await sb.from(tabela).select(campos).eq('livro_id', projetoId()).order(ordem).range(de, de + 499)
      if (error) throw error
      tudo.push(...data)
      if (data.length < 500) return tudo
    }
  }
  function zera () { id = projetoId() || null; pub = null; cenas = []; convites = []; coms = []; reas = []; pronto = false; erro = false; resp = null; texto = ''; recado = ''; eramNovos.clear(); selo() }
  async function carrega () {
    if (id !== (projetoId() || null)) zera()
    const este = id
    if (!usuario() || !este) return
    const [p, c, v, m, r] = await Promise.all([
      sb.from('mesa_publicacoes').select('livro_id,titulo,autor,livros').eq('livro_id', este),
      todas('mesa_publicadas', 'cena_id,ordem,lv,parte,cap,rot,pars,publicado_em,atualizado_em,retirada_em', 'cena_id'),
      todas('mesa_convites', 'id,nome,token,autor,criado_em,visto_em,desativado_em', 'id'),
      todas('mesa_comentarios', 'id,cena_id,par,trecho,convite_id,autor,nome,pai,texto,criado_em,lido_em,apagado_em', 'id'),
      todas('mesa_reacoes', 'convite_id,cena_id,par,trecho,tipo,criado_em', 'criado_em')
    ])
    if (p.error) throw p.error
    if (este !== projetoId() || este !== id) return
    pub = p.data[0] || null; cenas = c; convites = v; coms = m; reas = r.map((x) => ({ ...x, nome: v.find((y) => y.id === x.convite_id)?.nome || 'Convidado' })); pronto = true; erro = false; vistoEm = Date.now()
    selo()
  }
  const recarrega = () => carrega().catch((e) => { console.warn('leitores', e); erro = true })

  // ---------- publicar ----------
  const igual = (a, b) => a.length === b.length && a.every((p, i) => p.s === b[i].s && (p.al || '') === (b[i].al || ''))
  // Campo a campo: o banco devolve o JSON com as chaves em outra ordem, então comparar o texto dele acusaria mudança sempre.
  const livrosIguais = (a, b) => (a || []).length === b.length && b.every((l, i) => ['id', 'n', 'capa'].every((k) => (a[i][k] || '') === (l[k] || '')))
  const mesmoLivro = (L) => pub.titulo === L.titulo && pub.autor === L.autor && livrosIguais(pub.livros, L.livros)
  let semCapa = false // a última publicação foi sem alguma capa, que não carregou
  function situacao () {
    const L = M.paraLeitores(), tem = new Map(cenas.map((c) => [c.cena_id, c]))
    const lista = L.cenas.map((c) => {
      const p = tem.get(c.id), no = !!p && !p.retirada_em
      return { ...c, p, no, mudou: no && !(p.lv === c.lv && p.parte === c.parte && p.cap === c.cap && p.rot === c.rot && igual(p.pars, c.pars)) }
    })
    const daqui = new Set(L.cenas.map((c) => c.id))
    const noAr = lista.filter((c) => c.no)
    const ordem = noAr.some((c, i) => i && noAr[i - 1].p.ordem >= c.p.ordem)
    const livro = !!pub && !!noAr.length && !mesmoLivro(L)
    return { L, lista, noAr, geral: ordem || livro, sumidas: cenas.filter((c) => !c.retirada_em && !daqui.has(c.cena_id)) }
  }
  // Título, autor, livros da série e capas. As capas só vão quando mudam.
  async function mandaLivro (L) {
    semCapa = false
    if (pub && mesmoLivro(L)) return
    const linha = { livro_id: id, titulo: L.titulo, autor: L.autor, livros: L.livros, atualizado_em: new Date().toISOString() }
    const assin = (l) => JSON.stringify((l || []).map((x) => [x.id, x.capa]))
    if (!pub || assin(pub.livros) !== assin(L.livros)) {
      await M.imgEspera?.(L.livros.map((l) => REF.exec(l.capa)?.[1]).filter(Boolean))
      const capas = {}
      let falta = false
      for (const l of L.livros) if (l.capa) { const u = M.imgU(l.capa); if (/^data:image\/(jpeg|png|webp);base64,/.test(u)) capas[l.id] = u; else falta = true }
      semCapa = falta
      if (falta) linha.livros = L.livros.map((l) => ({ ...l, capa: capas[l.id] ? l.capa : '' })) // tenta de novo na próxima
      linha.capas = capas
    }
    const { error } = await sb.from('mesa_publicacoes').upsert(linha, { onConflict: 'livro_id' })
    if (error) throw error
  }
  async function publica (ids) {
    const S = situacao(), quais = new Set(ids), agora = new Date().toISOString()
    await mandaLivro(S.L)
    const linhas = []
    S.lista.forEach((c, i) => {
      if (quais.has(c.id) && c.pars.length && c.st === 'ok') linhas.push({ livro_id: id, cena_id: c.id, ordem: i, lv: c.lv, parte: c.parte, cap: c.cap, rot: c.rot, pars: herdaIds(c.p?.pars || [], c.pars), atualizado_em: agora, retirada_em: null })
      else if (c.no && c.p.ordem !== i) linhas.push({ livro_id: id, cena_id: c.id, ordem: i, lv: c.p.lv, parte: c.p.parte, cap: c.p.cap, rot: c.p.rot, pars: c.p.pars, atualizado_em: c.p.atualizado_em, retirada_em: null })
    })
    for (let i = 0; i < linhas.length; i += 40) {
      const { error } = await sb.from('mesa_publicadas').upsert(linhas.slice(i, i + 40), { onConflict: 'livro_id,cena_id' })
      if (error) throw error
    }
  }
  async function muda (tabela, campos, filtro) {
    let q = sb.from(tabela).update(campos)
    for (const k in filtro) q = q.eq(k, filtro[k])
    const { data, error } = await q.select('livro_id')
    if (error) throw error
    if (!data.length) throw new Error('nada mudou')
  }
  // Toda ação passa por aqui: uma por vez, com o andamento no botão tocado (b), a tela relida no fim e o resultado na faixa. volta: o que Desfazer faz.
  async function faz (indo, foi, fn, b, volta) {
    if (ocupado) return false
    if (!navigator.onLine) { M.faixa('Sem internet. Tente de novo quando a conexão voltar.'); return false }
    const este = id
    ocupado = true; diz(''); const fim = M.ocupa(b, indo); $('ltA')?.setAttribute('aria-busy', 'true')
    let bem = false
    try { await fn(); bem = true } catch (e) { console.warn('leitores', e) }
    await recarrega()
    ocupado = false; fim()
    if (este !== id) return bem
    desenha()
    const t = bem ? typeof foi === 'function' ? foi() : foi : 'Não deu certo. Confira a internet e tente de novo.'
    if (t) M.faixa(t, bem ? volta : null, { fora: 1 })
    return bem
  }
  async function garanteLivro () { if (!pub) await mandaLivro(M.paraLeitores()) }

  // ---------- telas ----------
  function cenasH () {
    const S = situacao(), mud = S.noAr.filter((c) => c.mudou && c.st === 'ok')
    const mostra = S.lista.filter((c) => c.no || c.st === 'ok'), prontas = S.lista.filter((c) => c.st === 'ok').length, fora = S.lista.length - mostra.length
    if (!S.lista.length) return '<p class="m">O projeto ainda não tem cenas.</p>'
    const nc = new Map()
    for (const c of coms) if (!c.apagado_em) nc.set(c.cena_id, (nc.get(c.cena_id) || 0) + 1)
    const nr = new Map()
    for (const r of reas) nr.set(r.cena_id, (nr.get(r.cena_id) || 0) + 1)
    const gs = []
    for (const c of mostra) { const u = gs.at(-1); if (u && u.lv === c.lv && u.parte === c.parte && u.cap === c.cap) u.cs.push(c); else gs.push({ lv: c.lv, parte: c.parte, cap: c.cap, cs: [c] }) }
    let lv
    return `<p class="m">${S.noAr.length ? `${n(S.noAr.length, 'cena publicada', 'cenas publicadas')}.` : 'Nenhuma cena publicada ainda.'} ${fora ? `Aqui só aparecem cenas marcadas como Pronta; ${n(fora, 'cena em rascunho ou revisão ficou', 'cenas em rascunho ou revisão ficaram')} de fora. ` : ''}Os convidados só veem o que você publicar aqui, e o que mudar no texto depois só chega a eles quando você tocar em Atualizar.</p>
    ${prontas ? '' : '<p style="margin-top:12px">Nenhuma cena está marcada como Pronta. Para mudar o estado, toque na bolinha da cena em <button class="lnk" data-a="pv" data-i="quadro">Plano › Quadro</button>.</p>'}
    ${mud.length || S.geral ? `<div class="av ltv"><p>${mud.length ? `${n(mud.length, 'cena mudou', 'cenas mudaram')} depois de publicada${mud.length === 1 ? '' : 's'}.` : 'O título, a capa ou a ordem das cenas mudou.'} Os convidados ainda veem a versão anterior.</p><button data-lt="atualiza">Atualizar ${mud.length > 1 ? 'todas' : ''}</button></div>` : ''}
    ${S.sumidas.map((c) => `<div class="av ltv"><p>Uma cena de “${esc(c.cap || 'Sem título')}” foi apagada do projeto e continua publicada.</p><button data-lt="retira" data-i="${esc(c.cena_id)}">Retirar</button></div>`).join('')}
    ${gs.map((g) => {
      const h = g.lv !== lv && S.L.livros.length > 1 ? `<h3 class="sec">${esc(S.L.livros.find((l) => l.id === g.lv)?.n || '')}</h3>` : ''
      lv = g.lv
      const falta = g.cs.filter((c) => !c.no && c.pars.length), todas = S.lista.filter((c) => c.lv === g.lv && c.parte === g.parte && c.cap === g.cap).length
      return `${h}<div class="ltg"><h4>${esc(g.cap || 'Sem título')}${g.parte && g.parte !== g.cap ? ` <small>${esc(g.parte)}</small>` : ''}</h4>${falta.length > 1 ? `<button data-lt="publica" data-i="${esc(falta.map((c) => c.id).join(' '))}">Publicar ${falta.length === todas ? 'o capítulo' : 'as ' + falta.length + (g.cs.some((c) => c.no) ? ' que faltam' : ' prontas')}</button>` : ''}</div>
      ${g.cs.map((c) => `<div class="rg"><div>${M.bolinha(c.st)} ${esc(c.tit || 'Sem título')}<small class="lts">${c.no ? `<b>Publicada</b> em ${quando(c.p.publicado_em)}${c.mudou ? ', mudou depois' : ''}${c.st === 'ok' ? '' : '. Não está mais como Pronta, mas os convidados continuam vendo'}${nc.get(c.id) ? ' · ' + n(nc.get(c.id), 'comentário', 'comentários') : ''}${nr.get(c.id) ? ' · ' + n(nr.get(c.id), 'reação', 'reações') : ''}` : c.pars.length ? (c.p ? 'Retirada' : 'Só você vê') : 'Sem texto'}</small></div>${c.mudou && c.st === 'ok' ? `<button class="p" data-lt="publica" data-i="${esc(c.id)}">Atualizar</button>` : ''}${c.no ? `<button data-lt="retira" data-i="${esc(c.id)}">Retirar</button>` : c.pars.length ? `<button data-lt="publica" data-i="${esc(c.id)}">Publicar</button>` : ''}</div>`).join('')}`
    }).join('')}`
  }
  function convitesH () {
    const v = convites.filter((c) => !c.autor).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base', numeric: true }))
    return `<p class="m">Cada pessoa tem um link só dela, sem conta nem senha. O nome que você escrever aqui é o que aparece nos comentários. Quem tiver o link entra, então mande um para cada um e desative se precisar.</p>
    <form id="ltF" class="row ltf"><label class="grow">Nome do convidado<input id="ltNome" maxlength="60" autocomplete="off" required></label><button class="p">Criar link</button></form>
    ${v.map((c) => `<div class="rg"><div><strong>${esc(c.nome)}</strong><small class="lts">${c.desativado_em ? 'Link desativado' : c.visto_em ? 'Última visita em ' + quando(c.visto_em) : 'Ainda não abriu o link'}${(() => { const q = coms.filter((x) => x.convite_id === c.id && !x.apagado_em).length; return q ? ' · ' + n(q, 'comentário', 'comentários') : '' })()}</small></div>${c.desativado_em ? `<button data-lt="reativa" data-i="${c.id}">Reativar</button>` : `<button data-lt="copia" data-i="${c.id}">Copiar link</button><button data-lt="desativa" data-i="${c.id}">Desativar</button>`}</div>`).join('') || '<p class="m">Nenhum convidado ainda.</p>'}`
  }
  function comentariosH () {
    const S = situacao(), vivos = coms.filter((c) => !c.apagado_em || coms.some((r) => r.pai === c.id && !r.apagado_em))
    if (!vivos.length && !reas.length) return '<p class="m">Nenhum comentário nem reação ainda. Eles aparecem aqui, junto do parágrafo.</p>'
    const novo = (c) => eramNovos.has(c.id)
    const um = (c, r) => `<div class="ltc${novo(c) ? ' novo' : ''}"><div>${c.apagado_em ? '' : `<strong>${esc(c.nome)}</strong>${c.autor ? ' <span class="tag">autor</span>' : ''}${novo(c) ? ' <span class="tag">novo</span>' : ''} `}<small>${quando(c.criado_em)}</small></div><p class="ltx">${c.apagado_em ? '<span class="m">Comentário apagado</span>' : esc(c.texto)}</p>${c.apagado_em ? '' : `<div class="row">${r ? '' : `<button class="lnk" data-lt="resp" data-i="${c.id}">Responder</button>`}<button class="lnk" data-lt="apaga" data-i="${c.id}">Apagar</button></div>`}
      ${resp === c.id ? `<form id="ltR" class="ltr"><textarea id="ltT" rows="3" maxlength="2000" aria-label="Resposta para ${esc(c.nome)}">${esc(texto)}</textarea><div class="row"><button class="p">Responder</button><button type="button" data-lt="respX">Cancelar</button></div></form>` : ''}${r || !c.resp.length ? '' : `<div class="ltq">${c.resp.map((x) => um(x, true)).join('')}</div>`}</div>`
    const ordem = [...S.lista.map((c) => ({ id: c.id, tit: c.tit, cap: c.cap, p: c.p, viva: true })), ...cenas.filter((c) => !S.lista.some((x) => x.id === c.cena_id)).map((c) => ({ id: c.cena_id, tit: 'Cena apagada', cap: c.cap, p: c }))]
    const blocos = ordem.map((c) => {
      const cs = vivos.filter((x) => x.cena_id === c.id)
      const rs = soNovos ? [] : reas.filter((x) => x.cena_id === c.id)
      if (!cs.length && !rs.length) return ''
      const pars = c.p?.pars || [], ps = [...new Set([...cs, ...rs].map((x) => x.par))].map((q) => { const i = pars.findIndex((p) => p.id === q); return { q, i, s: i < 0 ? [...cs, ...rs].findLast((x) => x.par === q).trecho : pars[i].s } }).sort((a, b) => (a.i < 0 ? 1e6 : a.i) - (b.i < 0 ? 1e6 : b.i))
      const h = ps.map((p) => {
        const conv = conversas(cs.filter((x) => x.par === p.q)).filter((x) => !soNovos || novo(x) || x.resp.some(novo))
        const re = juntaReacoes(rs.filter((x) => x.par === p.q)).map((x) => `<span title="${x.n}">${x.s} ${x.nomes.map(esc).join(', ')}</span>`).join('')
        return conv.length || re ? `<div class="ltp"><blockquote>${esc(semMarcas(p.s))}</blockquote>${p.i < 0 ? '<small>Este trecho não está mais na versão publicada.</small>' : c.viva ? `<button class="lnk" data-a="cena" data-i="${esc(c.id)}" data-d="${esc(semMarcas(p.s).slice(0, 60).trim())}">Abrir no texto</button>` : ''}${re ? `<p class="ltre">${re}</p>` : ''}${conv.map((x) => um(x)).join('')}</div>` : ''
      }).join('')
      return h && `<h3 class="sec">${esc(c.cap || 'Sem título')} <small>${esc(c.tit || '')}</small></h3>${h}`
    }).join('')
    return `<div class="pills ltn" role="group" aria-label="Quais comentários"><button data-lt="novos" data-i="" aria-pressed="${!soNovos}">Todos</button><button data-lt="novos" data-i="1" aria-pressed="${soNovos}">Novos</button></div>${blocos || '<p class="m">Nenhum comentário novo.</p>'}`
  }
  function desenha () {
    const e = $('ltA')
    if (!e) return
    e.removeAttribute('aria-busy')
    if (!id) { e.innerHTML = '<p class="m">A versão para leitores aparece quando o projeto estiver salvo na nuvem.</p>'; return }
    if (!pronto) { e.innerHTML = erro ? '<p class="m">Não consegui carregar. Confira a internet.</p><button data-lt="denovo">Tentar de novo</button>' : '<p class="m">Carregando…</p>'; return }
    const q = novos().length, foco = document.activeElement?.id === 'ltT'
    e.innerHTML = `<div class="row ltk"><div class="pills" role="group" aria-label="Leitores">${[['cenas', 'Cenas'], ['convites', 'Convidados'], ['coms', 'Comentários']].map(([k, t]) => `<button data-lt="sub" data-i="${k}" aria-pressed="${sub === k}">${t}${k === 'coms' && q ? ` (${q})` : ''}</button>`).join('')}</div>${pub ? '<button data-lt="espia">Ver como leitor</button>' : ''}</div><p class="m" id="ltM" role="status">${esc(recado)}</p>${sub === 'cenas' ? cenasH() : sub === 'convites' ? convitesH() : comentariosH()}`
    if (foco) $('ltT')?.focus({ preventScroll: true })
    if (sub === 'coms' && q) marca()
  }
  // Abrir a lista já conta como lido; na tela eles seguem com a etiqueta "novo" até sair dela.
  async function marca () {
    const ns = novos(), agora = new Date().toISOString()
    let mais = false
    for (const c of ns) { if (!eramNovos.has(c.id)) mais = true; eramNovos.add(c.id); c.lido_em = agora }
    selo()
    if (mais) desenha()
    for (let i = 0; i < ns.length; i += 100) {
      const { error } = await sb.from('mesa_comentarios').update({ lido_em: agora }).in('id', ns.slice(i, i + 100).map((c) => c.id))
      if (error) { console.warn('leitores', error); break }
    }
  }
  async function copia (t) {
    try { await navigator.clipboard.writeText(t); return true } catch (e) { return false }
  }
  const passaLink = async (c, antes = '') => { const l = link(c.token), ok = await copia(l); diz(ok ? '' : `${antes}Copie o link de ${c.nome}: ${l}`); if (ok) M.faixa(`${antes}Link de ${c.nome} copiado. É só colar na conversa com a pessoa.`) }
  async function espia (b) {
    // a janela abre já no toque; se esperasse o banco, o navegador bloquearia
    const a = convites.find((c) => c.autor), w = window.open(a ? link(a.token) : 'about:blank', '_blank')
    if (a) { if (!w) M.faixa('O navegador bloqueou a janela nova.'); return }
    const ok = await faz('Abrindo…', '', async () => {
      const { error } = await sb.from('mesa_convites').insert({ livro_id: id, nome: (M.paraLeitores().autor || 'Autor').slice(0, 60), autor: true })
      if (error) throw error
    }, b)
    const c = ok && convites.find((x) => x.autor)
    if (w) { if (c) w.location.replace(link(c.token)); else w.close() } else M.faixa('O navegador bloqueou a janela nova. Toque de novo em Ver como leitor.')
  }

  const duas = (b, t) => { if (b.dataset.ok === '1') return true; b.dataset.ok = '1'; b.textContent = t; return false }
  $('vPublicar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-lt]')
    if (!b || ocupado) return
    const a = b.dataset.lt, i = b.dataset.i
    if (a === 'sub') { if (sub === 'coms' && i !== 'coms') eramNovos.clear(); sub = i; recado = ''; desenha() }
    else if (a === 'denovo') { erro = false; desenha(); recarrega().then(desenha) }
    else if (a === 'publica') { const q = i.split(' '); faz('Publicando…', q.length > 1 ? `${q.length} cenas no ar.` : 'A cena está no ar.', () => publica(q), b) }
    else if (a === 'atualiza') faz('Atualizando…', () => semCapa ? 'O texto foi atualizado, mas uma capa não carregou e ficou de fora. Confira a internet e toque em Atualizar de novo.' : 'Os convidados já veem a versão nova.', () => publica(situacao().noAr.filter((c) => c.mudou).map((c) => c.id)), b)
    else if (a === 'retira') faz('Retirando…', 'Cena retirada. Os comentários ficam guardados e voltam se você publicar de novo.', () => muda('mesa_publicadas', { retirada_em: new Date().toISOString() }, { livro_id: id, cena_id: i }), b)
    else if (a === 'copia') passaLink(convites.find((c) => c.id === i))
    else if (a === 'desativa') { if (duas(b, 'Tocar de novo para desativar')) faz('Desativando…', 'Link desativado. Os comentários da pessoa continuam.', () => muda('mesa_convites', { desativado_em: new Date().toISOString() }, { id: i }), b) }
    else if (a === 'reativa') faz('Reativando…', 'O mesmo link voltou a valer.', () => muda('mesa_convites', { desativado_em: null }, { id: i }), b)
    else if (a === 'novos') { soNovos = !!i; desenha() }
    else if (a === 'resp') { resp = +i; texto = ''; desenha(); $('ltT')?.focus() }
    else if (a === 'respX') { resp = null; texto = ''; desenha() }
    else if (a === 'apaga') { if (duas(b, 'Tocar de novo para apagar')) faz('Apagando…', 'Comentário apagado.', () => muda('mesa_comentarios', { apagado_em: new Date().toISOString() }, { id: +i }), b, () => faz('', 'Comentário de volta.', () => muda('mesa_comentarios', { apagado_em: null }, { id: +i }))) }
    else if (a === 'espia') espia(b)
  })
  $('vPublicar').addEventListener('input', (e) => { if (e.target.id === 'ltT') texto = e.target.value })
  $('vPublicar').addEventListener('submit', async (e) => {
    if (e.target.id === 'ltF') {
      e.preventDefault()
      const nome = $('ltNome').value.trim()
      if (!nome) return
      let nova = null
      const ok = await faz('Criando o link…', '', async () => {
        await garanteLivro()
        const { data, error } = await sb.from('mesa_convites').insert({ livro_id: id, nome }).select('id,nome,token').single()
        if (error) throw error
        nova = data
      }, e.submitter)
      if (ok) passaLink(nova)
      else if ($('ltNome')) $('ltNome').value = nome
    } else if (e.target.id === 'ltR') {
      e.preventDefault()
      const c = coms.find((x) => x.id === resp), t = $('ltT').value.trim()
      if (!t || !c) return
      const ok = await faz('Enviando…', 'Resposta enviada.', async () => {
        const { error } = await sb.from('mesa_comentarios').insert({ livro_id: id, cena_id: c.cena_id, par: c.par, trecho: c.trecho, autor: true, nome: (M.paraLeitores().autor || 'Autor').slice(0, 60), pai: c.id, texto: t, lido_em: new Date().toISOString() })
        if (error) throw error
      }, e.submitter)
      if (ok) { resp = null; texto = ''; desenha() }
    }
  })

  // chamada por publicar() no index.html a cada vez que a aba é desenhada
  M.leitoresTela = () => {
    if (id !== (projetoId() || null)) zera()
    desenha()
    if (!ocupado) recarrega().then(() => { if (!ocupado) desenha() })
  }
  M.leitoresPendente = () => ocupado || !!texto.trim()
  // depois de cada sincronização: atualiza o número de comentários novos no menu, no máximo a cada dois minutos
  return { confere: () => { if (ocupado || aberta() || (id === projetoId() && Date.now() - vistoEm < 120000)) return; vistoEm = Date.now(); recarrega() } }
}
