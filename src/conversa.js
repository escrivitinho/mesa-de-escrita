// Conversa com a IA dentro da Mesa, com a chave de API da própria pessoa (Ajustes › Conectar uma IA › Aqui na Mesa).
// As ferramentas são as mesmas do conector (src/conector.js), rodando no livro aberto. Também aqui a IA só propõe:
// as mudanças viram linhas em mesa_propostas e entram no livro pelo Aceitar (src/ia.js).
// A chave fica só neste aparelho (localStorage), presa à conta que a guardou, e some ao sair da conta.
import { esc } from './leitor/texto.js'
import { IAS } from './ias.js'
import { FERRAMENTAS, INSTRUCOES, Erro, usa, confere } from './conector.js'
import { PROVEDORES, explica } from './provedores.js'

const $ = (i) => document.getElementById(i)
const GUARDA = 'mesa-ia-chaves', SESSAO = 'mesa-ia-conversa', PASSOS = 30
const SISTEMA = `${INSTRUCOES}
Você conversa com a pessoa dentro da própria Mesa, num painel ao lado do livro. Cada proposta aparece logo abaixo da sua mensagem, com Aceitar e Recusar, então não repita o conteúdo dela na resposta. Entre colchetes, no fim da mensagem da pessoa, a Mesa pode avisar qual cena está aberta e o que ela decidiu.
Responda em português do Brasil, a não ser que a pessoa escreva em outra língua. Seja direto e chame cenas e fichas pelo nome, nunca pelo id.`
const FAZ = { ver_livro: 'Olhou o mapa do livro', ler_cenas: 'Leu cenas', listar_fichas: 'Olhou a lista de fichas', ler_fichas: 'Leu fichas', ler_plano: 'Leu o plano', buscar: 'Procurou no livro', ler_anotacoes: 'Leu as anotações antigas', ver_propostas: 'Conferiu as propostas', comecar_analise: 'Abriu a análise editorial', anotar_analise: 'Anotou pontos na análise', concluir_analise: 'Concluiu a análise', ver_analises: 'Conferiu as análises', retirar_proposta: 'Retirou uma proposta' }

function md (t) {
  const l = (s) => esc(s).replace(/`([^`]+)`/g, '$1').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^\w*])\*([^\s*][^*]*?)\*(?![\w*])/g, '$1<em>$2</em>')
  const s = []
  let lista = ''
  const fecha = () => { if (lista) { s.push(`</${lista}>`); lista = '' } }
  for (const x of t.split('\n')) {
    const m = /^\s*(?:([-*•])|(\d+)[.)])\s+(.*)/.exec(x)
    if (m) { const k = m[1] ? 'ul' : 'ol'; if (lista !== k) { fecha(); s.push(k === 'ol' ? `<ol start="${m[2]}">` : '<ul>'); lista = k } s.push(`<li>${l(m[3])}</li>`); continue }
    if (!x.trim()) continue
    fecha()
    const h = /^#{1,6}\s+(.*)/.exec(x), q = /^>\s?(.*)/.exec(x)
    s.push(/^\s*([-*_]\s*){3,}$/.test(x) ? '<hr>' : h ? `<p><strong>${l(h[1])}</strong></p>` : q ? `<blockquote>${l(q[1])}</blockquote>` : `<p>${l(x)}</p>`)
  }
  fecha()
  return s.join('')
}

// ia: { proposta(id) → linha ou undefined, cartao(p), atualiza() } vem de src/ia.js
export function iniciaConversa ({ sb, M, usuario, projetoId, ia }) {
  // ---------- chaves ----------
  function lida () {
    let g = null
    try { g = JSON.parse(localStorage.getItem(GUARDA)) } catch (e) {}
    return g?.u && g.u === usuario()?.id ? g : { u: usuario()?.id, qual: '', chaves: {} }
  }
  const poe = (g) => { localStorage.setItem(GUARDA, JSON.stringify(g)); avisaMenu() }
  function avisaMenu () { const t = !!lida().qual; ia.botao(); if (M.cvTem !== t) { M.cvTem = t; M.menu?.() } }
  const chaves = {
    de: (k) => lida().chaves[k], qual: () => lida().qual,
    async guarda (k, chave) {
      const l = await PROVEDORES[k].modelos(chave)
      if (!l.length) throw new Erro('A chave vale, mas a conta não tem nenhum modelo de conversa disponível.')
      const g = lida(), antes = g.chaves[k]?.modelo
      g.chaves[k] = { chave, modelos: l, modelo: [antes, ...PROVEDORES[k].prefere].find((m) => l.some((x) => x.id === m)) || l[0].id }
      g.qual = k; poe(g)
    },
    modelo (k, m) { const g = lida(); if (g.chaves[k]) { g.chaves[k].modelo = m; g.qual = k; poe(g) } },
    usar (k) { const g = lida(); if (g.chaves[k]) { g.qual = k; poe(g) } },
    apaga (k) { const g = lida(); delete g.chaves[k]; if (g.qual === k) g.qual = Object.keys(g.chaves)[0] || ''; if (g.qual) poe(g); else { localStorage.removeItem(GUARDA); avisaMenu() } if (c.ia === k) nova() },
    esquece () { try { localStorage.removeItem(GUARDA); sessionStorage.removeItem(SESSAO) } catch (e) {} }
  }

  // ---------- conversa ----------
  // itens: { q: 'eu' | 'ia' | 'faz' | 'prop' | 'aviso', t, id }. hist: o histórico no formato da API.
  const vazia = () => ({ u: usuario()?.id, livro: projetoId() || null, ia: '', modelo: '', hist: [], itens: [], le: 0, escreve: 0, ditas: {}, base: 0 })
  let c = vazia(), para = null, volta = null, falta = false
  const roda = () => !!para
  function salva () { try { sessionStorage.setItem(SESSAO, JSON.stringify(c)) } catch (e) { try { sessionStorage.removeItem(SESSAO) } catch (x) {} } }
  function nova () { para?.abort(); para = null; c = vazia(); falta = false; salva(); desenha() }
  // a conversa é de um projeto só: ao trocar de projeto ou de conta, começa outra
  function confereProjeto () {
    avisaMenu()
    if (c.livro === (projetoId() || null) && c.u === usuario()?.id) return
    let g = null
    try { g = JSON.parse(sessionStorage.getItem(SESSAO)) } catch (e) {}
    if (!roda() && g?.livro && g.livro === projetoId() && g.u === usuario()?.id) { c = g; falta = false; desenha() } else if (projetoId() || c.itens.length) nova()
    if (!projetoId()) fecha()
  }

  const banco = (livro, origem) => ({
    async propoe (l) {
      if (livro !== projetoId()) throw new Erro('A pessoa trocou de projeto. Pare por aqui.')
      const { data, error } = await sb.from('mesa_propostas').insert(l.map((p) => ({ ...p, user_id: usuario().id, livro_id: livro, origem }))).select('id')
      if (error) throw error
      return data.map((x) => x.id).sort((x, y) => x - y)
    },
    async lista () {
      const { data, error } = await sb.from('mesa_propostas').select('id,tipo,alvo,motivo,estado,resposta,criado_em,trecho:dados->trocas->0->>de,nome:dados->>n,t:dados->>t').eq('livro_id', livro).order('id', { ascending: false }).limit(1000)
      if (error) throw error
      return data
    },
    async anotacoes (n) {
      const q = sb.from('mesa_anotacoes').select(n ? 'id,nome,palavras,criado_em,texto' : 'id,nome,palavras,criado_em').eq('livro_id', livro).order('id')
      const { data, error } = await (n ? q.eq('id', n) : q)
      if (error) throw error
      return data
    },
    async analises (n) {
      const q = sb.from('mesa_analises').select('*,pontos:mesa_analise_pontos(*)').eq('livro_id', livro).order('id', { ascending: false })
      const { data, error } = await (n ? q.eq('id', n) : q)
      if (error) throw error
      for (const x of data) x.pontos.sort((a, b) => a.id - b.id)
      return data
    },
    async analiseCria (tipo, l) {
      const { data, error } = await sb.from('mesa_analises').select('id').eq('livro_id', livro).eq('livro', l).eq('tipo', tipo).eq('estado', 'lendo')
      if (error) throw error
      if (data.length) return data[0].id
      const r = await sb.from('mesa_analises').insert({ livro_id: livro, livro: l, tipo, origem }).select('id').single()
      if (r.error) throw r.error
      return r.data.id
    },
    async analiseMuda (id, m) {
      const { data, error } = await sb.from('mesa_analises').update({ ...m, atualizado_em: new Date().toISOString() }).eq('id', id).eq('livro_id', livro).select('id')
      if (error) throw error
      return data.length > 0
    },
    async analiseLidas (id, l) {
      const { data, error } = await sb.from('mesa_analises').select('lidas').eq('id', id).single()
      if (error) throw error
      return this.analiseMuda(id, { lidas: [...new Set([...data.lidas, ...l])] })
    },
    async analiseAnota (id, l, fora) {
      if (fora.length) { const { error } = await sb.from('mesa_analise_pontos').delete().eq('analise_id', id).eq('estado', 'aberto').in('id', fora); if (error) throw error }
      if (!l.length) return []
      const { data, error } = await sb.from('mesa_analise_pontos').insert(l.map((p) => ({ ...p, analise_id: id }))).select('id')
      if (error) throw error
      return data.map((x) => x.id).sort((x, y) => x - y)
    },
    analiseConclui (id, parecer) { return this.analiseMuda(id, { estado: 'pronta', parecer }) },
    async retira (id) {
      const { data, error } = await sb.from('mesa_propostas').update({ estado: 'retirada', decidido_em: new Date().toISOString() }).eq('id', id).eq('livro_id', livro).eq('estado', 'pendente').select('id')
      if (error) throw error
      return data.length > 0
    }
  })
  async function executa (ch, b) {
    const f = FERRAMENTAS.find((x) => x.name === ch.nome)
    try {
      if (!f) throw new Erro('Essa ferramenta não existe.')
      if (!ch.args) throw new Erro('Os argumentos vieram ilegíveis. Mande de novo, em JSON válido.')
      confere(f.inputSchema, ch.args)
      let feitas = []
      const texto = await usa(ch.nome, ch.args, { dados: M.dados(), versao: 0, atualizado_em: new Date().toISOString() }, { ...b, propoe: async (l) => (feitas = await b.propoe(l)) })
      if (feitas.length) { await ia.atualiza(); for (const id of feitas) c.itens.push({ q: 'prop', id }) } else {
        const t = FAZ[ch.nome], u = c.itens.at(-1)
        if (u?.q !== 'faz') c.itens.push({ q: 'faz', t }); else if (!u.t.split(' · ').includes(t)) u.t += ' · ' + t
        if (ch.nome === 'retirar_proposta') await ia.atualiza()
        if (/analise/.test(ch.nome) || ch.args.analise) M.analiseMudou?.()
      }
      return { ...ch, texto }
    } catch (e) {
      if (!(e instanceof Erro)) console.warn('conversa', e)
      return { ...ch, erro: true, texto: e instanceof Erro ? e.message : 'A Mesa não conseguiu fazer isso agora. Pode ser falta de internet.' }
    }
  }

  async function anda () {
    const k = c.ia, g = chaves.de(k), P = PROVEDORES[k], nome = IAS[k].nome
    if (!g || roda()) return
    const meu = para = new AbortController(), esta = c, b = banco(c.livro, k), viva = () => para === meu && esta === c
    falta = false; desenha()
    let it = null
    try {
      for (let n = 0; ; n++) {
        if (n >= PASSOS) { c.itens.push({ q: 'aviso', t: 'A IA já deu muitos passos seguidos. Toque em Continuar se quiser que ela siga.' }); falta = true; break }
        it = null
        const r = await P.turno({
          chave: g.chave, modelo: c.modelo, max: g.modelos.find((m) => m.id === c.modelo)?.max, sistema: SISTEMA, ferramentas: FERRAMENTAS, hist: esta.hist, sinal: meu.signal,
          texto: (t) => { if (!viva()) return; if (!it) { if (!t) return; c.itens.push(it = { q: 'ia', t }) } else it.t = t; desenha() }
        })
        if (!viva()) return
        c.le += r.uso.le; c.escreve += r.uso.escreve
        if (r.fim === 'recusa') { esta.hist.length = c.base; c.itens.push({ q: 'aviso', t: `O ${nome} não quis responder a este pedido. Tente dizer de outro jeito.` }); break }
        if (r.fim === 'cortada') { c.itens.push({ q: 'aviso', t: 'A resposta ficou longa demais e foi cortada. Peça uma parte de cada vez.' }); break }
        if (r.fim === 'cheia') { c.itens.push({ q: 'aviso', t: 'A conversa ficou longa demais para este modelo. Comece uma nova.' }); break }
        if (!r.chamadas.length) break
        // os resultados entram todos juntos, logo depois do pedido: as APIs não aceitam pedido sem resposta
        const l = []
        for (const ch of r.chamadas) { l.push(await executa(ch, b)); if (viva()) desenha() }
        P.resultados(esta.hist, l)
        if (!viva()) return
        salva()
        if (meu.signal.aborted) throw new Error('parou')
      }
    } catch (e) {
      if (!viva()) return
      falta = true
      if (meu.signal.aborted) c.itens.push({ q: 'aviso', t: 'Você parou a resposta.' })
      else { console.warn('conversa', e.status || '', e.message); c.itens.push({ q: 'aviso', t: explica(e, nome) }) }
    } finally {
      if (viva()) { para = null; salva(); desenha() } else if (para === meu) para = null
    }
  }

  // t: o que vai para a IA; curto: o que aparece na conversa, quando é diferente
  function manda (t, curto = t) {
    const k = chaves.qual(), g = chaves.de(k)
    if (!t || roda() || !g || !projetoId()) return false
    confereProjeto()
    if (c.itens.length && (c.ia !== k || c.modelo !== g.modelo)) { nova(); c.itens.push({ q: 'aviso', t: 'Conversa nova, porque você trocou de IA ou de modelo.' }) }
    c.ia = k; c.modelo = g.modelo
    const partes = [t], D = M.dados(), aqui = M.tela?.() || '', cena = /^Escrever/.test(aqui) && M.posicao?.()?.c, x = cena && D.cenas.find((y) => y.id === cena), notas = []
    if (x) notas.push(`Cena aberta agora: “${x.tit || 'Sem título'}” (id ${x.id}).`)
    for (const i of c.itens) if (i.q === 'prop') { const p = ia.proposta(i.id); if (p && p.estado !== 'pendente' && c.ditas[i.id] !== p.estado) { c.ditas[i.id] = p.estado; notas.push(`Proposta ${i.id}: ${p.estado}${p.resposta ? `, com a resposta “${p.resposta}”` : ''}.`) } }
    if (notas.length) partes.push(`[${notas.join(' ')}]`)
    c.itens.push({ q: 'eu', t: curto }); c.base = c.hist.length; PROVEDORES[k].pessoa(c.hist, partes)
    anda()
    return true
  }

  // ---------- painel ----------
  const mil = (n) => n < 1000 ? n : (n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: n < 10000 ? 1 : 0 }) + ' mil'
  function item (i) {
    if (i.q === 'eu') return `<p>${esc(i.t)}</p>`
    if (i.q === 'ia') return md(i.t)
    if (i.q === 'prop') { const p = ia.proposta(i.id); return p?.estado === 'pendente' ? ia.cartao(p) : `<p>Proposta ${{ aceita: 'aceita', recusada: 'recusada', retirada: 'retirada pela IA' }[p?.estado] || 'já decidida'}.</p>` }
    return `<p>${esc(i.t)}</p>`
  }
  function desenha () {
    const box = $('cv')
    if (!box || box.hidden) return
    const L = $('cvL'), k = chaves.qual(), g = chaves.de(k), fim = L.scrollHeight - L.scrollTop - L.clientHeight < 60
    const mo = g && (g.modelos.find((m) => m.id === g.modelo)?.nome || g.modelo)
    $('cvQ').textContent = !g ? 'Escolher a IA' : mo.toLowerCase().startsWith(IAS[k].nome.toLowerCase()) ? mo : `${IAS[k].nome} · ${mo}`
    const itens = c.itens.length ? c.itens : [{ q: 'vazio' }]
    itens.forEach((i, n) => {
      let e = L.children[n]
      if (!e) { e = document.createElement('div'); L.append(e) }
      if (i.q === 'prop' && e._id === i.id && e.querySelector('.prF') && ia.recusando(i.id)) return // não mexe no motivo que a pessoa está escrevendo
      const h = i.q === 'vazio' ? '<p>Pergunte sobre o livro aberto ou peça uma mudança. A IA lê as cenas, as fichas e o plano. O que ela propuser aparece aqui, e só entra no livro se você aceitar.</p><p>Exemplos: “Leia a cena aberta e diga onde o ritmo cai”, “Que fios ainda estão em aberto?”, “Complete a ficha desta personagem com o que já está nas cenas”.</p>' : item(i)
      if (e._h !== h || e.className !== 'cv-' + i.q) { e.className = 'cv-' + i.q; e.innerHTML = e._h = h; e._id = i.id }
    })
    while (L.children.length > itens.length) L.lastChild.remove()
    const estado = roda() ? `${IAS[c.ia].nome} está trabalhando…` : ''
    if ($('cvE').textContent !== estado) $('cvE').textContent = estado
    $('cvU').textContent = c.le ? `Nesta conversa: ${mil(c.le)} tokens lidos e ${mil(c.escreve)} escritos, cobrados na sua conta da API.` : ''
    $('cvP').hidden = !roda(); $('cvB').hidden = roda(); $('cvC').hidden = !falta || roda(); $('cvN').hidden = !c.itens.length
    if (fim) L.scrollTop = L.scrollHeight
  }
  function abre () {
    if (!usuario() || !projetoId() || !chaves.qual()) return false
    confereProjeto()
    let box = $('cv')
    if (!box) {
      box = document.createElement('aside'); box.id = 'cv'; box.hidden = true; box.setAttribute('aria-label', 'Conversa com a IA')
      box.innerHTML = `<header><h2>Conversa</h2><button class="lnk grow" id="cvQ" data-cv="ajustes" title="Trocar de IA ou de modelo"></button><button data-cv="nova" id="cvN">Nova</button><button data-cv="fecha" aria-label="Fechar a conversa">✕</button></header>
      <div id="cvL" tabindex="0" role="log" aria-label="Mensagens"></div><p class="m iaM" role="status"></p>
      <form id="cvF"><small id="cvE" role="status"></small><textarea id="cvT" rows="2" maxlength="20000" aria-label="Mensagem para a IA" placeholder="Escreva para a IA"></textarea><div class="row"><small id="cvU" class="grow"></small><button type="button" data-cv="continua" id="cvC">Continuar</button><button type="button" data-cv="para" id="cvP">Parar</button><button class="p" id="cvB">Enviar</button></div></form>`
      document.body.append(box)
    }
    if (box.hidden) volta = document.activeElement
    box.hidden = false; $('side')?.classList.remove('on')
    ia.atualiza(); desenha()
    $('cvL').scrollTop = $('cvL').scrollHeight
    $('cvT').focus({ preventScroll: true })
    return true
  }
  function fecha () {
    const b = $('cv')
    if (!b || b.hidden) return
    const dentro = b.contains(document.activeElement)
    b.hidden = true
    if (dentro && volta?.isConnected) volta.focus({ preventScroll: true })
  }
  // em tela estreita o painel cobre o livro
  const saiDaFrente = () => { if (matchMedia('(max-width:1099px)').matches) fecha() }
  M.cvFecha = fecha
  // o mesmo botão abre e fecha; sem chave guardada, leva aos ajustes
  M.conversa = () => { if ($('cv') && !$('cv').hidden) fecha(); else if (!abre()) M.iaChave() }

  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-cv]')
    if (!b) return
    const a = b.dataset.cv
    if (a === 'fecha') fecha()
    else if (a === 'nova') { nova(); $('cvT').focus() }
    else if (a === 'para') para?.abort()
    else if (a === 'continua') anda()
    else if (a === 'ajustes') { saiDaFrente(); M.iaChave() }
  })
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'cvF') return
    e.preventDefault()
    if (!manda($('cvT').value.trim())) return
    $('cvT').value = ''; $('cv').querySelector('.iaM').textContent = ''; $('cvL').scrollTop = $('cvL').scrollHeight
  })
  document.addEventListener('keydown', (e) => {
    if (!e.target.closest?.('#cv') || e.isComposing) return
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fecha() } else if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'cvT' && matchMedia('(hover:hover)').matches) { e.preventDefault(); $('cvF').requestSubmit() }
  }, true)

  return { chaves, abre, manda, saiDaFrente, desenha, confereProjeto, pendente: () => roda() || !!$('cvT')?.value.trim() }
}
