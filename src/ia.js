// Ajustes › Conectar uma IA (o endereço, o passo a passo e as conexões) e Revisão › Propostas (aceitar ou recusar o que a IA sugeriu).
// A IA nunca grava no livro: ela cria linhas em mesa_propostas (api/ia.js). Quem aplica é a Mesa, aqui, depois do Aceitar,
// como se a mudança tivesse sido feita à mão: M.propVe mostra o antes e o depois, M.propFaz aplica (as duas no index.html).
import { esc } from './leitor/texto.js'
import { IAS, iaDe } from './ias.js'

const $ = (i) => document.getElementById(i)
const quando = (t) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const ENDERECO = 'https://mesa-de-escrita.vercel.app/mcp'
const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`
const PASSOS = {
  claude: ['Funciona em todos os planos. No gratuito, cabe um conector próprio por conta.', [
    `Abra ${lk('https://claude.ai/customize/connectors', 'os conectores do Claude')} e toque em Adicionar, depois em Adicionar conector personalizado.`,
    'Cole o endereço da Mesa e confirme. Não mude as opções de login que ele detectar.',
    'Toque em Conectar. A Mesa abre uma página para você escolher o projeto e permitir.']],
  chatgpt: ['Depende do plano. A OpenAI só garante o uso completo no Business, no Enterprise e no Edu; no Pro, a IA lê o livro mas pode não conseguir propor mudanças. Nos outros, a opção pode nem aparecer. É preciso ligar pelo site, no computador.', [
    `Abra ${lk('https://chatgpt.com/plugins', 'os plugins do ChatGPT')}, toque no + e em Adicionar servidor MCP personalizado.`,
    'Dê o nome Mesa de escrita, cole o endereço, escolha OAuth e crie.',
    'Instale o plugin e conecte. A Mesa abre uma página para você escolher o projeto e permitir.',
    'Na conversa, digite @ e escolha a Mesa.']],
  gemini: ['O Google ainda restringe: pela página de ajuda dele, só para maiores de 18 anos, nos Estados Unidos, em inglês e com conta pessoal. Se a opção não aparecer, ainda não chegou à sua conta.', [
    `No computador, abra ${lk('https://gemini.google.com', 'o Gemini')} e vá em Settings › Connected Apps › Add a custom app.`,
    'Cole o endereço da Mesa e continue. Deixe em branco os campos avançados.',
    'A Mesa abre uma página para você escolher o projeto e permitir.',
    'Na conversa, digite @ e escolha a Mesa.']]
}

export function iniciaIA ({ sb, M, usuario, projetoId }) {
  let id = null, cons = [], props = [], pronto = false, erro = false, ocupado = false
  let qual = 'claude', recado = '', recusa = null, texto = '', vistoEm = 0, copiaEm = 0

  const pend = () => props.filter((p) => p.estado === 'pendente')
  const ativas = () => cons.filter((c) => !c.desativado_em && c.livro_id === id)
  const nomeDe = (p) => IAS[iaDe(cons.find((c) => c.id === p.conexao_id)?.volta)]?.nome || 'IA'
  const diz = (t) => { recado = t; for (const e of document.querySelectorAll('.iaM')) e.textContent = t }
  function selo () { const n = pend().length, tem = !!(n || props.length || ativas().length); if (M.prN !== n || M.prTem !== tem) { M.prN = n; M.prTem = tem; M.menu?.() } }
  function zera () { id = projetoId() || null; cons = []; props = []; pronto = false; erro = false; recusa = null; texto = ''; recado = ''; copiaEm = 0; selo() }

  async function carrega () {
    if (id !== (projetoId() || null)) zera()
    const este = id
    if (!usuario()) return
    const [c, p, q] = await Promise.all([
      sb.from('mesa_conexoes').select('id,livro_id,volta,criado_em,visto_em,desativado_em').order('criado_em', { ascending: false }).limit(200),
      este ? sb.from('mesa_propostas').select('*').eq('livro_id', este).eq('estado', 'pendente').order('id').limit(200) : { data: [] },
      este ? sb.from('mesa_propostas').select('id,conexao_id,tipo,alvo,motivo,estado,resposta,decidido_em').eq('livro_id', este).neq('estado', 'pendente').order('decidido_em', { ascending: false }).limit(30) : { data: [] }
    ])
    if (c.error || p.error || q.error) throw c.error || p.error || q.error
    if (este !== (projetoId() || null) || este !== id) return
    cons = c.data; props = [...p.data, ...q.data]; pronto = true; erro = false; vistoEm = Date.now()
    selo()
  }
  const recarrega = () => carrega().catch((e) => { console.warn('ia', e); erro = true })
  const desenha = () => { telaAjustes(); telaPropostas() }
  async function faz (indo, foi, fn) {
    if (ocupado) return
    if (!navigator.onLine) { diz('Sem internet. Tente de novo quando a conexão voltar.'); return }
    ocupado = true; diz(indo)
    let fim
    try { fim = await fn() || foi } catch (e) { console.warn('ia', e); fim = e.claro || 'Não deu certo. Confira a internet e tente de novo.' }
    await recarrega()
    ocupado = false; recado = fim
    desenha()
  }

  // ---------- Ajustes › Conectar uma IA ----------
  function telaAjustes () {
    const e = $('iaA')
    if (!e) return
    const [plano, passos] = PASSOS[qual], n = IAS[qual].nome, l = cons.filter((c) => !c.desativado_em)
    e.innerHTML = `<p class="m">Ligue a Mesa à IA que você já usa e converse por lá sobre o seu livro. Ela lê um projeto só, o que você escolher, e propõe mudanças. Nada entra no livro sem você aceitar em Revisão › Propostas.</p>
    <h3 class="sec">Qual IA você usa?</h3><div class="pills iap" role="group" aria-label="Qual IA">${Object.keys(IAS).map((k) => `<button data-ia="qual" data-i="${k}" aria-pressed="${k === qual}">${IAS[k].nome}</button>`).join('')}</div>
    <p class="m">${plano}</p>
    <label class="iae">Endereço da Mesa<span class="row"><input id="iaU" readonly value="${ENDERECO}"><button class="p" data-ia="copia">Copiar</button></span></label>
    <ol class="ial">${passos.map((p) => `<li>${p}</li>`).join('')}</ol>
    <p class="m">O que a IA ler segue as regras de privacidade da sua conta no ${n}.</p>
    <p class="m iaM" role="status">${esc(recado)}</p>
    <h3 class="sec">Conexões ligadas</h3>${!pronto ? `<p class="m">${erro ? 'Não consegui carregar. Confira a internet.' : usuario() ? 'Carregando…' : 'Entre na sua conta para conectar.'}</p>` : l.map((c) => `<div class="rg"><div><strong>${IAS[iaDe(c.volta)]?.nome || 'IA'}</strong><small class="lts">${esc(M.projetoNome?.(c.livro_id) || (c.livro_id === id ? M.dados().titulo : 'Outro projeto'))} · ${c.visto_em ? 'usada em ' + quando(c.visto_em) : 'ligada em ' + quando(c.criado_em)}</small></div><button data-ia="desliga" data-i="${c.id}">Desligar</button></div>`).join('') || '<p class="m">Nenhuma ainda.</p>'}`
  }

  // ---------- Revisão › Propostas ----------
  // Marca só o miolo que muda: o começo e o fim iguais ficam em letra normal.
  function dif (de, para) {
    const a = de.split(/(\s+)/), b = para.split(/(\s+)/)
    let i = 0, j = 0
    while (i < a.length && i < b.length && a[i] === b[i]) i++
    while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++
    const m = (x, t) => { const c = x.slice(i, x.length - j).join(''); return esc(x.slice(0, i).join('')) + (c ? `<${t}>${esc(c)}</${t}>` : '') + esc(x.slice(x.length - j).join('')) }
    return [m(a, 'del'), m(b, 'ins')]
  }
  function bloco (b) {
    const [de, para] = b.de ? dif(b.de, b.para) : ['', esc(b.para)]
    return `<div class="prb">${b.rotulo ? `<strong>${esc(b.rotulo)}</strong>` : ''}${b.de ? `<div><small>Agora</small><p>${de}</p></div>` : ''}<div><small>${b.de ? 'Proposta' : 'Entra'}</small><p>${b.para ? para : '<em class="m">(fica vazio)</em>'}</p></div></div>`
  }
  function telaPropostas () {
    const e = $('prA')
    if (!e) return
    if (!pronto) { e.innerHTML = erro ? '<p class="m">Não consegui carregar. Confira a internet.</p><button data-ia="denovo">Tentar de novo</button>' : '<p class="m">Carregando…</p>'; return }
    const l = pend(), foco = document.activeElement?.id === 'prT', hist = props.filter((p) => p.estado !== 'pendente')
    e.innerHTML = `<div class="row prk"><p class="m grow">${l.length ? `${l.length} ${l.length === 1 ? 'proposta espera' : 'propostas esperam'} a sua decisão. O livro só muda quando você aceita.` : 'Nenhuma proposta esperando. Quando a IA conectada sugerir uma mudança, ela aparece aqui.'}</p>${l.length > 1 ? '<button data-ia="todas">Aceitar todas</button>' : ''}<button data-a="ajSec" data-i="ia">Conexão</button></div><p class="m iaM" role="status">${esc(recado)}</p>
    ${l.map((p) => {
      const v = M.propVe(p)
      return `<article class="prp"><header><strong>${esc(v.titulo)}</strong><small>${nomeDe(p)} · ${quando(p.criado_em)}</small></header>${p.motivo ? `<p class="prm">${esc(p.motivo)}</p>` : ''}${v.erro ? `<p class="av">${esc(v.erro)}</p>` : v.mudou ? '<p class="av">Isto mudou no livro depois que a proposta foi feita. Compare antes de aceitar.</p>' : ''}${v.blocos.map(bloco).join('')}
      ${recusa === p.id ? `<form id="prF"><label>Quer dizer por quê? A IA lê a resposta e acerta na próxima.<textarea id="prT" rows="2" maxlength="1000">${esc(texto)}</textarea></label><div class="row"><button class="p">Recusar</button><button type="button" data-ia="recusaX">Voltar</button></div></form>` : `<div class="row">${v.erro ? '' : `<button class="p" data-ia="aceita" data-i="${p.id}">Aceitar</button>`}<button data-ia="recusa" data-i="${p.id}">Recusar</button>${v.cena ? `<button class="lnk" data-a="cena" data-i="${esc(v.cena)}">Abrir a cena</button>` : ''}</div>`}</article>`
    }).join('')}
    ${hist.length ? `<details class="prh"><summary>Decididas</summary>${hist.map((p) => `<div class="rg"><div>${esc(p.motivo || p.tipo)}<small class="lts">${{ aceita: 'Aceita', recusada: 'Recusada', retirada: 'Retirada pela IA' }[p.estado]} em ${quando(p.decidido_em)}${p.resposta ? '. ' + esc(p.resposta) : ''}</small></div></div>`).join('')}</details>` : ''}`
    if (foco) $('prT')?.focus({ preventScroll: true })
  }
  // Primeiro reserva a proposta no banco (só um aparelho consegue), depois aplica. Se não der para aplicar, ela volta a ficar pendente.
  async function decide (p, estado, resposta = null) {
    const { data, error } = await sb.from('mesa_propostas').update({ estado, resposta, decidido_em: new Date().toISOString() }).eq('id', p.id).eq('estado', 'pendente').select('id')
    if (error) throw error
    return data.length > 0
  }
  async function aceita (l) {
    const este = id
    if (Date.now() - copiaEm > 10 * 60e3) { await M.versaoSalvar('Antes das propostas da IA'); copiaEm = Date.now() }
    let n = 0, falhou = ''
    for (const p of l) {
      if (este !== projetoId()) break
      if (M.propVe(p).erro) { falhou = 'Algumas não puderam entrar porque o livro mudou. O motivo está em cada uma.'; continue }
      if (!await decide(p, 'aceita')) continue
      try {
        if (este !== projetoId()) throw new Error('o projeto mudou')
        M.propFaz(p); n++
      } catch (e) {
        console.warn('ia', e); falhou = 'Uma proposta não pôde entrar e continua na lista.'
        await sb.from('mesa_propostas').update({ estado: 'pendente', decidido_em: null }).eq('id', p.id)
      }
    }
    return [n ? (n === 1 ? 'A mudança entrou no livro.' : `${n} mudanças entraram no livro.`) + ' Para desfazer, use o Histórico.' : '', falhou].filter(Boolean).join(' ') || 'Essa proposta já tinha sido decidida.'
  }

  const duas = (b, t) => { if (b.dataset.ok === '1') return true; b.dataset.ok = '1'; b.textContent = t; return false }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest?.('[data-ia]')
    if (!b || ocupado) return
    const a = b.dataset.ia, i = b.dataset.i
    if (a === 'qual') { qual = i; recado = ''; telaAjustes(); document.querySelector(`[data-ia=qual][data-i=${i}]`)?.focus() }
    else if (a === 'copia') { let ok = true; try { await navigator.clipboard.writeText(ENDERECO) } catch (x) { ok = false; $('iaU')?.select() } diz(ok ? 'Endereço copiado.' : 'Selecionei o endereço. Copie com Ctrl C.') }
    else if (a === 'denovo') { erro = false; desenha(); recarrega().then(desenha) }
    else if (a === 'desliga') { if (duas(b, 'Tocar de novo para desligar')) faz('Desligando…', 'Conexão desligada. Essa IA não lê mais o projeto.', async () => { const { data, error } = await sb.from('mesa_conexoes').update({ desativado_em: new Date().toISOString() }).eq('id', i).select('id'); if (error || !data.length) throw error || new Error('nada mudou') }) }
    else if (a === 'aceita') faz('Aplicando…', '', () => aceita(pend().filter((p) => p.id === +i)))
    else if (a === 'todas') { if (duas(b, `Tocar de novo aceita as ${pend().length}`)) faz('Aplicando…', '', () => aceita(pend())) }
    else if (a === 'recusa') { recusa = +i; texto = ''; telaPropostas(); $('prT')?.focus() }
    else if (a === 'recusaX') { recusa = null; texto = ''; telaPropostas() }
  })
  document.addEventListener('input', (e) => { if (e.target.id === 'prT') texto = e.target.value })
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'prF') return
    e.preventDefault()
    const p = pend().find((x) => x.id === recusa), r = texto.trim() || null
    if (p) faz('Recusando…', 'Proposta recusada.', async () => { await decide(p, 'recusada', r); recusa = null; texto = '' })
  })

  // chamada por ajustes() e revisao() no index.html a cada vez que a tela é desenhada
  let onde = ''
  M.iaTela = () => {
    const aqui = $('iaA') ? 'aj' : 'pr'
    if (aqui !== onde) { onde = aqui; if (!ocupado) recado = '' }
    if (id !== (projetoId() || null)) zera()
    desenha()
    if (!ocupado) recarrega().then(() => { if (!ocupado) desenha() })
  }
  M.iaPendente = () => ocupado || !!texto.trim()
  const confere = () => {
    if (ocupado || recusa || (id === (projetoId() || null) && Date.now() - vistoEm < 60000)) return
    vistoEm = Date.now(); recarrega().then(telaPropostas)
  }
  setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) confere() }, 60000)
  return { confere }
}
