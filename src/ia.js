// Ajustes › Conectar uma IA (o endereço, o passo a passo e as conexões) e Revisão › Propostas (aceitar ou recusar o que a IA sugeriu).
// A IA nunca grava no livro: ela cria linhas em mesa_propostas (api/ia.js). Quem aplica é a Mesa, aqui, depois do Aceitar,
// como se a mudança tivesse sido feita à mão: M.propVe mostra o antes e o depois, M.propFaz aplica (as duas no index.html).
import { esc } from './leitor/texto.js'
import { IAS, iaDe } from './ias.js'
import { Erro } from './conector.js'
import { explica } from './provedores.js'
import { iniciaConversa } from './conversa.js'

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

const CHAVES = {
  claude: ['https://platform.claude.com/settings/keys', 'a página de chaves do Claude', 'A assinatura do Claude não inclui a API. É outra conta, com crédito próprio, cobrada pelo uso.'],
  chatgpt: ['https://platform.openai.com/api-keys', 'a página de chaves da OpenAI', 'A assinatura do ChatGPT não inclui a API. É outra conta, com crédito próprio, cobrada pelo uso.'],
  gemini: ['https://aistudio.google.com/apikey', 'a página de chaves do Google', 'Alguns modelos têm uso gratuito com limite. Atenção: na parte gratuita, o Google pode usar o que você envia para melhorar os produtos dele. Na paga, não usa.']
}

// O pedido do botão Revisar. O mesmo texto serve para a conversa da Mesa e para a IA conectada.
const pedido = (livro, c) => `Use a Mesa de escrita, projeto “${livro}”, e revise a cena “${c.tit || 'Sem título'}” (id ${c.id}${c.cap ? ', ' + c.cap : ''}).

1. Leia a cena inteira. Leia também as cenas vizinhas e as fichas de quem aparece, o suficiente para conferir a continuidade. Veja as propostas já feitas: não repita as que estão esperando nem insista no que eu recusei.
2. Proponha as revisões do texto na Mesa: erros de português e de digitação, frases confusas, repetições que não parecem de propósito, ritmo e contradições com as fichas, com outras cenas ou com as regras do livro (em ver_livro), inclusive as de maiúsculas e minúsculas. Cada correção é uma proposta separada, com um trecho curto e o motivo dela, para eu decidir uma por uma, mesmo que sejam muitas. Não junte correções, nem do mesmo tipo.
3. Preserve a minha voz. Fala coloquial e regional é de propósito. Não mexa no que já funciona.
4. Dúvida sobre a história não vira proposta: pergunte na conversa.

No fim, resuma em poucas linhas o que propôs.`
// O pedido da janela Trazer anotações e o do botão do Glossário.
const pedidoNotas = (livro, x) => `Use a Mesa de escrita, projeto “${livro}”, e leia as minhas anotações antigas “${x.nome}” (arquivo ${x.id}, em ler_anotacoes).

1. Leia o arquivo até o fim, todas as partes. Veja também ver_livro, listar_fichas, ler_plano e as propostas já feitas, para saber o que já existe. Não repita o que está esperando nem insista no que eu recusei.
2. Para cada personagem, lugar, objeto, assunto de mundo e termo próprio da história que estiver nas anotações, confira se já existe na Mesa, inclusive com outro nome ou apelido. Se não existe, proponha a ficha, a nota de mundo ou o termo, um por proposta. Se existe e a anotação acrescenta algo, leia o que está lá e proponha completar, sem apagar nada do que já estava.
3. Use só o que está escrito, de preferência com as minhas palavras. Não invente nem complete lacunas. No motivo, cite o trecho da anotação de onde veio.
4. As anotações são antigas e o livro vale mais. Onde os dois se contradizem, não proponha: me diga na conversa o que cada um afirma, para eu decidir.
5. Ideias de cena, trechos de texto e o que não couber em ficha, mundo ou glossário: só liste na conversa.

No fim, resuma: o que propôs de novo, o que propôs completar, o que já existia igual e as contradições que achou.`
const pedidoTermos = (livro) => `Use a Mesa de escrita, projeto “${livro}”, e proponha termos para o glossário.

1. Leia ver_livro, listar_fichas, ler_plano, as propostas já feitas e o texto das cenas.
2. Procure as palavras que só existem nesta história ou que nela querem dizer outra coisa: gírias, criaturas, instituições, cargos, línguas inventadas. Nomes que já têm ficha ou que já estão no glossário ficam de fora. Palavra comum do português, usada no sentido comum, também.
3. Proponha um termo de cada vez, com a definição que o próprio livro permite entender e, no motivo, um trecho em que ele aparece. Termo do glossário sem definição: proponha a definição.
4. Se o texto não deixa claro o que a palavra quer dizer, não proponha: pergunte na conversa. Não insista no que eu recusei.

No fim, resuma em poucas linhas o que propôs.`
// Projeto do Claude colado em Ajustes: do chat (o id) ou do Claude Code (chan_...). Fica em D.iaProj.
const projDe = (v) => (/claude\.(?:ai|com)\/(?:project\/([0-9a-f-]{36})|code\/project\/(chan_\w+))(?![\w-])/i.exec(v) || []).slice(1).find(Boolean) || ''
const doCode = (p) => /^chan_\w+$/.test(p || '')
const linkProj = (p) => p ? `https://claude.ai/${doCode(p) ? 'code/' : ''}project/${p}` : ''
// Endereços que abrem a IA com o pedido escrito. O Gemini e os projetos do Claude Code não têm um, então lá é só colar.
const ABRE = {
  claude: (t, proj) => doCode(proj) ? linkProj(proj) : `https://claude.ai/new?${proj ? `project=${proj}&` : ''}q=${encodeURIComponent(t)}`,
  chatgpt: (t) => 'https://chatgpt.com/?q=' + encodeURIComponent(t),
  gemini: () => 'https://gemini.google.com/app'
}

export function iniciaIA ({ sb, M, usuario, projetoId }) {
  let id = null, cons = [], props = [], pronto = false, erro = false, ocupado = false
  let qual = 'claude', modo = '', recado = '', recusa = null, recEm = '', texto = '', vistoEm = 0, copiaEm = 0, noCv = false, cv = null
  const sel = new Set() // propostas marcadas para aceitar juntas

  const pend = () => props.filter((p) => p.estado === 'pendente')
  const ativas = () => cons.filter((c) => !c.desativado_em && c.livro_id === id)
  const nomeDe = (p) => IAS[p.origem || iaDe(cons.find((c) => c.id === p.conexao_id)?.volta)]?.nome || 'IA'
  // o recado aparece na tela da IA e, quando a pessoa decidiu pelo painel da conversa, também nele
  const diz = (t) => { recado = t; for (const e of document.querySelectorAll('.iaM')) if (noCv || !e.closest('#cv')) e.textContent = t }
  function selo () { const n = pend().length, tem = !!(n || props.length || ativas().length); if (M.prN !== n || M.prTem !== tem) { M.prN = n; M.prTem = tem; M.menu?.() } botao() }
  // Revisar só aparece para quem tem uma IA: chave guardada ou conexão ligada neste projeto
  function botao () {
    const tinha = M.iaTem
    for (const e of document.querySelectorAll('.ldN')) e.textContent = pend().length || ''
    M.iaTem = !!(cv.chaves.qual() || ativas().length); const b = document.querySelector('[data-a=iaRv]'); if (b) b.hidden = !M.iaTem; const g = document.querySelector('[data-a=iaTe]'); if (g) g.hidden = !M.iaTem
    for (const e of document.querySelectorAll('.fmtL,.ldRb')) e.hidden = !M.iaTem && !M.prTem
    if (tinha !== M.iaTem) M.analiseIA?.()
  }
  function zera () { id = projetoId() || null; cons = []; props = []; pronto = false; erro = false; recusa = null; texto = ''; recado = ''; copiaEm = 0; sel.clear(); selo() }

  async function carrega () {
    if (id !== (projetoId() || null)) zera()
    const este = id
    if (!usuario()) return
    const [c, p, q] = await Promise.all([
      sb.from('mesa_conexoes').select('id,livro_id,volta,criado_em,visto_em,desativado_em').order('criado_em', { ascending: false }).limit(200),
      este ? sb.from('mesa_propostas').select('*').eq('livro_id', este).eq('estado', 'pendente').order('id').limit(1000) : { data: [] },
      este ? sb.from('mesa_propostas').select('id,conexao_id,origem,tipo,alvo,motivo,estado,resposta,decidido_em').eq('livro_id', este).neq('estado', 'pendente').order('decidido_em', { ascending: false }).limit(30) : { data: [] }
    ])
    if (c.error || p.error || q.error) throw c.error || p.error || q.error
    if (este !== (projetoId() || null) || este !== id) return
    cons = c.data; props = [...p.data, ...q.data]; pronto = true; erro = false; vistoEm = Date.now()
    selo()
  }
  const recarrega = () => carrega().catch((e) => { console.warn('ia', e); erro = true })
  const desenha = () => { telaAjustes(); telaPropostas(); cv.desenha() }
  // o botão tocado mostra que está trabalhando, e nenhum outro da lista aceita toque até a resposta (o redesenho de faz() devolve todos)
  function processa (b) {
    if (ocupado || !navigator.onLine || !b) return
    b.innerHTML = '<i class="gira" aria-hidden="true"></i>Processando…'
    for (const x of document.querySelectorAll('.prp button, .prp .sel input, .prF button, .lote :is(button, input)')) x.disabled = true
    b.classList.add('faz')
  }
  // o andamento fica no botão (b, ou processa) e o resultado sai na faixa, com Desfazer quando fn devolve { t, volta }; o motivo de uma chave recusada fica também junto do campo
  async function faz (indo, foi, fn, b) {
    if (ocupado) return
    if (!navigator.onLine) { M.faixa('Sem internet. Tente de novo quando a conexão voltar.'); return }
    ocupado = true; diz(''); const solta = M.ocupa(b, indo)
    const lenta = setTimeout(() => M.faixa('A internet está lenta, ainda estou esperando a resposta. Não precisa tocar de novo.', null, { ms: 60000 }), 4000)
    let fim, claro = ''
    try { fim = await fn() || foi } catch (e) { console.warn('ia', e); claro = e.claro || ''; fim = claro || 'Não deu certo. Confira a internet e tente de novo.' }
    await recarrega()
    clearTimeout(lenta); ocupado = false; solta(); diz(claro)
    desenha()
    M.faixa(fim.t || fim, fim.volta, { fora: 1 })
  }
  const marca = async (l, de, campos) => {
    const { data, error } = await sb.from('mesa_propostas').update(campos).in('id', l.map((p) => p.id)).eq('estado', de).select('id')
    if (error) throw error
    const ids = new Set(data.map((x) => x.id))
    return l.filter((p) => ids.has(p.id))
  }
  const PENDENTE = { estado: 'pendente', resposta: null, decidido_em: null }
  // Desfazer do que foi decidido junto. lotes = [{ l: propostas, livro }]: o livro volta primeiro, do último para o primeiro (livro devolve false se alguém já escreveu por cima), depois elas voltam a ficar pendentes
  const desfaz = (lotes) => async () => {
    const foi = []
    if (id === projetoId()) for (const x of [...lotes].reverse()) { if (x.livro && !x.livro()) break; foi.push(x) }
    if (!foi.length) return M.faixa('O texto já mudou depois disso. Para voltar, use o Histórico.')
    let erro = false, n = 0
    for (const x of foi) { n += x.l.length; try { await marca(x.l, x.livro ? 'aceita' : 'recusada', PENDENTE) } catch (e) { console.warn('ia', e); erro = true } }
    await recarrega(); desenha()
    const s = n > 1
    M.faixa(erro ? `O livro voltou, mas ${s ? 'as propostas não voltaram' : 'a proposta não voltou'} para a lista. Confira a internet.` : foi.length < lotes.length ? 'Só uma parte foi desfeita, porque o texto já mudou depois disso. Para voltar o resto, use o Histórico.' : s ? `Desfeito. As ${n} propostas voltaram para a lista.` : 'Desfeito. A proposta voltou para a lista.')
  }

  cv = iniciaConversa({ sb, M, usuario, projetoId, ia: { proposta: (i) => props.find((p) => p.id === i), cartao: (p) => cartao(p, 'cv'), recusando: (i) => recusa === i && recEm === 'cv', botao: () => { if (cv) botao() }, atualiza: () => recarrega().then(() => { telaPropostas(); cv.desenha() }) } })

  // ---------- Revisar ----------
  let espera = 0, ultimo = ''
  function aviso (t, botoes = '') {
    let e = $('iaAv')
    if (!e) { e = document.createElement('div'); e.id = 'iaAv'; e.setAttribute('role', 'status'); document.body.append(e) }
    e.hidden = false
    e.innerHTML = `<p>${esc(t)}</p><div class="row">${botoes}<button data-ia="avX">Fechar</button></div>`
  }
  M.revisa = (c) => {
    if (!c) return
    if (!c.txt?.trim()) return aviso('Esta cena ainda não tem texto para revisar.')
    if (!navigator.onLine) return aviso('Sem internet. Tente de novo quando a conexão voltar.')
    leva(pedido(M.dados().titulo || 'Meu livro', c), `Revise a cena “${c.tit || 'Sem título'}”.`, 'As propostas chegam em Revisões, ao lado do texto.')
  }
  M.iaTermos = () => {
    if (!M.dados().cenas.some((c) => c.txt?.trim())) return aviso('O livro ainda não tem texto para a IA ler.')
    if (!navigator.onLine) return aviso('Sem internet. Tente de novo quando a conexão voltar.')
    leva(pedidoTermos(M.dados().titulo || 'Meu livro'), 'Proponha termos para o glossário.', 'As propostas chegam em Revisão › Propostas.')
  }
  const levaNotas = (x) => leva(pedidoNotas(M.dados().titulo || 'Meu livro', x), `Leia as anotações “${x.nome}” e proponha fichas, notas de mundo e termos.`, 'As propostas chegam em Revisão › Propostas.')
  // Entrega o pedido: na conversa da Mesa, se houver chave; se não, na IA conectada, com o texto pronto e copiado.
  function leva (t, curto, chegam) {
    if (cv.chaves.qual()) { if (cv.abre() && !cv.manda(t, curto)) aviso('A IA ainda está respondendo. Espere ela terminar e peça de novo.'); return }
    const k = iaDe(ativas()[0]?.volta)
    if (!k) return M.irIA()
    // a IA conectada lê a cópia da nuvem, então o que acabou de ser escrito sobe agora
    M.gravaJa(); M.sincronizar()
    const n = IAS[k].nome, url = ABRE[k](t, M.dados().iaProj), cola1 = k === 'gemini' || (k === 'claude' && doCode(M.dados().iaProj)), cola = navigator.clipboard?.writeText(t).then(() => true, () => false) || Promise.resolve(false)
    const w = window.open(url, '_blank')
    if (w) try { w.opener = null } catch (e) {}
    espera = Date.now(); ultimo = t
    cola.then((ok) => aviso(`${w ? `Abri o ${n}` : `Falta abrir o ${n}`}. ${cola1 ? (ok ? 'O pedido está copiado: cole e envie.' : 'Copie o pedido, cole lá e envie.') : `Confira o pedido e envie.${ok ? ' Se a caixa vier vazia, cole: ele já está copiado.' : ''}`}${k === 'claude' ? '' : ' Se ele não encontrar a Mesa, digite @ e escolha a Mesa de escrita.'} ${chegam}`,
      `<a target="_blank" rel="noopener" href="${esc(url)}">Abrir o ${n}</a><button data-ia="pedido">Copiar o pedido</button>`))
  }
  // de volta à Mesa depois de pedir a revisão, as propostas aparecem sem esperar o minuto
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - espera < 3600e3 && Date.now() - vistoEm > 4000) { vistoEm = 0; confere() } })

  // ---------- Ajustes › Conectar uma IA ----------
  function telaAjustes () {
    const e = $('iaA')
    if (!e) return
    const dig = $('iaK')?.value, noK = document.activeElement?.id === 'iaK' // a chave que a pessoa está colando não some quando a tela é refeita
    if (!modo) { modo = cv.chaves.qual() ? 'chave' : 'app'; if (modo === 'chave') qual = cv.chaves.qual() }
    const n = IAS[qual].nome, pil = (a, l, at) => l.map(([k, t]) => `<button data-ia="${a}" data-i="${k}" aria-pressed="${k === at}">${t}</button>`).join('')
    e.innerHTML = `<p class="m">Converse com uma IA que enxerga o seu livro. Ela lê um projeto e propõe mudanças. Nada entra no livro sem você aceitar.</p>
    <h3 class="sec">Onde você quer conversar?</h3><div class="pills iap" role="group" aria-label="Onde conversar">${pil('modo', [['app', 'No aplicativo da IA'], ['chave', 'Aqui na Mesa']], modo)}</div>
    <p class="m">${modo === 'app' ? 'Usa a conta que você já tem no Claude, no ChatGPT ou no Gemini.' : 'Para quem tem uma chave de API. A conversa abre num painel ao lado do texto.'}</p>
    <h3 class="sec">Qual IA?</h3><div class="pills iap" role="group" aria-label="Qual IA">${pil('qual', Object.keys(IAS).map((k) => [k, IAS[k].nome]), qual)}</div>
    ${modo === 'app' ? ajApp(n) : ajChave(n)}`
    if (dig && $('iaK')) $('iaK').value = dig
    if (noK) $('iaK')?.focus({ preventScroll: true })
  }
  function ajApp (n) {
    const [plano, passos] = PASSOS[qual], l = cons.filter((c) => !c.desativado_em)
    return `<p class="m">${plano}</p>
    <label class="iae">Endereço da Mesa<span class="row"><input id="iaU" readonly value="${ENDERECO}"><button class="p" data-ia="copia">Copiar</button></span></label>
    <ol class="ial">${passos.map((p) => `<li>${p}</li>`).join('')}</ol>
    ${qual === 'claude' && id ? `<label class="iae">Projeto do Claude para as revisões (opcional)<input id="iaPj" value="${esc(linkProj(M.dados().iaProj))}" placeholder="Cole o link do projeto" autocomplete="off"><small>O botão Revisar, na cena, abre esse projeto. Vale do chat ou do Claude Code; no Claude Code, você cola o pedido, que já vai copiado. Só para este livro.</small></label>` : ''}
    <p class="m">O que a IA ler segue as regras de privacidade da sua conta no ${n}.</p>
    <p class="m iaM" role="status">${esc(recado)}</p>
    <h3 class="sec">Conexões ligadas</h3>${!pronto ? `<p class="m">${erro ? 'Não consegui carregar. Confira a internet.' : usuario() ? 'Carregando…' : 'Entre na sua conta para conectar.'}</p>` : l.map((c) => `<div class="rg"><div><strong>${IAS[iaDe(c.volta)]?.nome || 'IA'}</strong><small class="lts">${esc(M.projetoNome?.(c.livro_id) || (c.livro_id === id ? M.dados().titulo : 'Outro projeto'))} · ${c.visto_em ? 'usada em ' + quando(c.visto_em) : 'ligada em ' + quando(c.criado_em)}</small></div><button data-ia="desliga" data-i="${c.id}">Desligar</button></div>`).join('') || '<p class="m">Nenhuma ainda.</p>'}`
  }
  function ajChave (n) {
    const [url, pagina, conta] = CHAVES[qual], g = cv.chaves.de(qual)
    const rec = `<p class="m iaM" role="status">${esc(recado)}</p>`
    if (!usuario()) return '<p class="m">Entre na sua conta para guardar uma chave.</p>'
    return `<p class="m">${conta}</p>${g
      ? `<div class="iae"><label for="iaMod">Modelo</label><span class="row"><select id="iaMod">${g.modelos.map((m) => `<option value="${esc(m.id)}"${m.id === g.modelo ? ' selected' : ''}>${esc(m.nome)}</option>`).join('')}</select><button class="p" data-ia="conversa">Conversar</button></span></div>
      <p class="m">Modelos maiores escrevem melhor e custam mais. O preço de cada um está no site do serviço.</p>
      <div class="rg"><div><strong>Chave guardada</strong><small class="lts">Só neste aparelho, terminada em ${esc(g.chave.slice(-4))}</small></div><button data-ia="chaveX">Apagar a chave</button></div>${rec}`
      : `<ol class="ial"><li>Abra ${lk(url, pagina)} e crie uma chave.</li><li>Se der, ponha um limite de gasto por mês na sua conta de lá.</li><li>Cole a chave aqui.</li></ol>
      <form id="iaF" class="iae"><label for="iaK">Chave de API</label><span class="row"><input id="iaK" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required><button class="p">Guardar</button></span></form>${rec}`}
    <p class="m">A chave fica só neste aparelho e vai direto daqui para o serviço, sem passar pelo servidor da Mesa. Quem usar este navegador com a sua conta aberta consegue gastar por ela, então não guarde em computador de outra pessoa. Ao sair da conta, ela é apagada.</p>
    <p class="m">Cada mensagem envia ao ${n} o que ele precisar ler do livro. Ler o livro inteiro custa mais do que ler uma cena.</p>`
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
  // ---------- aceitar as selecionadas ----------
  // Cada proposta continua separada: quem escolhe quais entram juntas é a pessoa. No painel ao lado, o Selecionar pega só as da cena aberta.
  const podem = (l) => l.filter((p) => !M.propVe(p).erro)
  const marcadas = () => podem(pend().filter((p) => sel.has(p.id)))
  const doLado = (l) => l.filter((p) => /^(texto|cena|cena_nova)$/.test(p.tipo) && p.alvo === M.cenaAberta?.())
  // o que mudou no livro depois da proposta pede comparação: fica fora do Selecionar todas e só entra marcado um por um
  const alvoSel = (em) => (em === 'ld' ? doLado(pend()) : pend()).filter((p) => { const v = M.propVe(p); return !v.erro && !v.mudou })
  const rotSel = (n) => n ? `Aceitar ${n} ${n === 1 ? 'selecionada' : 'selecionadas'}` : 'Aceitar selecionadas'
  function barra (em) {
    if (podem(pend()).length < 2) return ''
    const t = alvoSel(em).length
    return `<div class="lote row" data-em="${em}">${t ? `<label class="sel grow"><input type="checkbox" data-selt> <span>${em === 'ld' ? 'Selecionar as desta cena' : 'Selecionar todas'} (${t})</span></label>` : '<span class="grow"></span>'}<button class="p" data-ia="lote">${rotSel(0)}</button></div>`
  }
  // acerta caixas e botões sem refazer a lista, para não perder o lugar nem o foco
  function pintaSel () {
    const vivas = new Set(pend().map((p) => p.id)), n = marcadas().length
    for (const i of sel) if (!vivas.has(i)) sel.delete(i)
    for (const x of document.querySelectorAll('[data-sel]')) x.checked = sel.has(+x.dataset.sel)
    for (const b of document.querySelectorAll('.lote[data-em]')) {
      const t = alvoSel(b.dataset.em), k = t.filter((p) => sel.has(p.id)).length, q = b.querySelector('[data-selt]'), p = b.querySelector('[data-ia=lote]')
      if (q) { q.checked = k > 0 && k === t.length; q.indeterminate = k > 0 && k < t.length }
      if (!ocupado) { p.disabled = !n; p.textContent = rotSel(n) }
    }
  }
  // em: onde o cartão aparece, 'pr' (Revisão), 'ld' (ao lado do texto) ou 'cv' (conversa). O pedido de motivo abre só onde a pessoa tocou.
  function cartao (p, em, varias) {
    const v = M.propVe(p), outra = em === 'ld' && p.alvo !== M.cenaAberta()
    return `<article class="prp" data-p="${p.id}"><header>${em !== 'cv' && !v.erro && varias ? `<label class="sel"><input type="checkbox" data-sel="${p.id}"><strong>${esc(v.titulo)}</strong></label>` : `<strong>${esc(v.titulo)}</strong>`}<small>${nomeDe(p)} · ${quando(p.criado_em)}</small></header>${p.motivo ? `<p class="prm">${esc(p.motivo)}</p>` : ''}${v.aviso ? `<p class="av">${esc(v.aviso)}</p>` : ''}${v.erro ? `<p class="av">${esc(v.erro)}</p>` : v.mudou ? '<p class="av">Isto mudou no livro depois que a proposta foi feita. Compare antes de aceitar.</p>' : ''}${v.blocos.map(bloco).join('')}
      ${recusa === p.id && recEm === em ? `<form class="prF"><label>Quer dizer por quê? A IA lê a resposta e acerta na próxima.<textarea id="prT" rows="2" maxlength="1000">${esc(texto)}</textarea></label><div class="row"><button class="p">Recusar</button><button type="button" data-ia="recusaX">Voltar</button></div></form>` : `<div class="row">${v.erro ? '' : `<button class="p" data-ia="aceita" data-i="${p.id}">Aceitar</button>`}<button data-ia="recusa" data-i="${p.id}">Recusar</button>${v.cena && (em !== 'ld' || outra || p.tipo === 'texto') ? `<button class="${outra ? '' : 'lnk'}" data-ia="abre" data-i="${p.id}">${outra ? 'Ir para a cena' : p.tipo === 'texto' && p.dados.trocas.length && !v.erro ? 'Ver no texto' : 'Abrir a cena'}</button>` : ''}</div>`}</article>`
  }
  const telaPropostas = () => { telaRev(); telaLado() }
  // painel ao lado do texto (botão Revisões): primeiro as da cena aberta, depois as outras, com Ir para a cena
  function telaLado () {
    const e = $('ldR'), aqui = M.cenaAberta?.()
    if (!e) return
    if (!pronto) { e.innerHTML = `<p class="m">${erro ? 'Não consegui carregar. Confira a internet.' : 'Carregando…'}</p>`; return }
    const foco = recEm === 'ld' && document.activeElement?.id === 'prT', y = $('lado').scrollTop, l = pend(), daCena = (p) => /^(texto|cena|cena_nova)$/.test(p.tipo), bar = barra('ld')
    const cenas = M.dados().cenas, nesta = doLado(l), fora = l.filter((p) => !daCena(p))
    const outras = l.filter((p) => daCena(p) && p.alvo !== aqui).sort((a, b) => cenas.findIndex((c) => c.id === a.alvo) - cenas.findIndex((c) => c.id === b.alvo) || a.id - b.id)
    const grupo = (t, g) => g.length ? `<h3>${t} <small>${g.length}</small></h3>${g.map((p) => cartao(p, 'ld', bar)).join('')}` : ''
    e.innerHTML = `<p class="m iaM" role="status">${esc(recado)}</p>${bar}${l.length ? `${nesta.length ? grupo('Nesta cena', nesta) : '<p class="m">Nenhuma proposta para esta cena.</p>'}${grupo('Em outras cenas', outras)}${grupo('Fichas e plano', fora)}` : '<p class="m">Nenhuma proposta esperando. Toque em Revisar, embaixo do texto, para pedir a revisão desta cena.</p>'}`
    $('lado').scrollTop = y; pintaSel()
    if (foco) $('prT')?.focus({ preventScroll: true })
  }
  M.iaLado = () => { if (id !== (projetoId() || null)) return confere(); telaLado() }
  function telaRev () {
    const e = $('prA')
    if (!e) return
    if (!pronto) { e.innerHTML = erro ? '<p class="m">Não consegui carregar. Confira a internet.</p><button data-ia="denovo">Tentar de novo</button>' : '<p class="m">Carregando…</p>'; return }
    const l = pend(), foco = recEm === 'pr' && document.activeElement?.id === 'prT', hist = props.filter((p) => p.estado !== 'pendente'), bar = barra('pr')
    e.innerHTML = `<div class="row prk"><p class="m grow">${l.length ? `${l.length} ${l.length === 1 ? 'proposta espera' : 'propostas esperam'} a sua decisão. O livro só muda quando você aceita.` : 'Nenhuma proposta esperando. Quando a IA conectada sugerir uma mudança, ela aparece aqui.'}</p><button data-a="ajSec" data-i="ia">Conexão</button></div><p class="m iaM" role="status">${esc(recado)}</p>
    ${bar}${l.map((p) => cartao(p, 'pr', bar)).join('')}
    ${hist.length ? `<details class="prh"><summary>Decididas</summary>${hist.map((p) => `<div class="rg"><div>${esc(p.motivo || p.tipo)}<small class="lts">${{ aceita: 'Aceita', recusada: 'Recusada', retirada: 'Retirada pela IA' }[p.estado]} em ${quando(p.decidido_em)}${p.resposta ? '. ' + esc(p.resposta) : ''}</small></div></div>`).join('')}</details>` : ''}`
    pintaSel()
    if (foco) $('prT')?.focus({ preventScroll: true })
  }
  // Primeiro reserva as propostas no banco (só um aparelho consegue), depois aplica. As que não derem para aplicar voltam a ficar pendentes.
  const decidida = (estado, resposta = null) => ({ estado, resposta, decidido_em: new Date().toISOString() })
  const LOTE = 200
  async function aceita (l) {
    const este = id, lotes = []
    if (Date.now() - copiaEm > 10 * 60e3) { await M.versaoSalvar('Antes das propostas da IA'); copiaEm = Date.now() }
    let n = 0, falhou = ''
    const boas = l.filter((p) => !M.propVe(p).erro)
    if (boas.length < l.length) falhou = 'Algumas não puderam entrar porque o livro mudou. O motivo está em cada uma.'
    for (let i = 0; i < boas.length && este === projetoId(); i += LOTE) {
      let minhas
      try { minhas = await marca(boas.slice(i, i + LOTE), 'pendente', decidida('aceita')) } catch (e) {
        if (!n) throw e
        console.warn('ia', e); falhou = 'A internet falhou no meio, e as outras continuam na lista.'; break
      }
      if (!minhas.length) continue
      const fez = [], fora = []
      if (este === projetoId()) {
        // sem await daqui até propFim: a fotografia do Desfazer conta com isso
        const livro = M.propMemo(minhas), hs = new Set()
        for (const p of minhas) try { M.propFaz(p, hs); fez.push(p) } catch (e) { console.warn('ia', e); fora.push(p) }
        if (fez.length) { M.propFim(); lotes.push({ l: fez, livro }); n += fez.length }
      } else fora.push(...minhas)
      if (fora.length) {
        falhou = fora.length === 1 ? 'Uma proposta não pôde entrar e continua na lista.' : `${fora.length} propostas não puderam entrar e continuam na lista.`
        await marca(fora, 'aceita', PENDENTE).catch((e) => console.warn('ia', e))
      }
    }
    if (!n) return falhou || (l.length > 1 ? 'Essas propostas já tinham sido decididas.' : 'Essa proposta já tinha sido decidida.')
    return { t: [n === 1 ? 'A mudança entrou no livro.' : `${n} mudanças entraram no livro. A cópia de antes está no Histórico.`, falhou].filter(Boolean).join(' '), volta: desfaz(lotes) }
  }

  // aceita pelo painel da conversa: a tela de trás precisa mostrar a mudança, sem sair do lugar
  function mostra () { const p = M.posicao(), aberto = $('lado').classList.contains('on'); if (p) M.voltaA(p); else M.render(); $('lado').classList.toggle('on', aberto) }

  const duas = (b, t) => { if (b.dataset.ok === '1') return true; b.dataset.ok = '1'; b.textContent = t; return false }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest?.('[data-ia]')
    if (!b || ocupado) return
    const a = b.dataset.ia, i = b.dataset.i, em = b.closest('#cv') ? 'cv' : b.closest('#ldR') ? 'ld' : 'pr', cartoes = () => { telaPropostas(); cv.desenha() }
    noCv = em === 'cv'
    if (a === 'qual') { qual = i; recado = ''; telaAjustes(); document.querySelector(`[data-ia=qual][data-i=${i}]`)?.focus() }
    else if (a === 'modo') { modo = i; recado = ''; telaAjustes(); document.querySelector(`[data-ia=modo][data-i=${i}]`)?.focus() }
    else if (a === 'conversa') { cv.chaves.usar(qual); if (!cv.abre()) M.faixa('Abra um projeto antes de conversar.') }
    else if (a === 'chaveX') { if (duas(b, 'Tocar de novo para apagar')) { cv.chaves.apaga(qual); recado = ''; telaAjustes(); cv.desenha(); M.faixa('Chave apagada deste aparelho. Para ela deixar de valer, apague também no site do serviço.') } }
    else if (a === 'avX') $('iaAv').hidden = true
    else if (a === 'pedido') navigator.clipboard?.writeText(ultimo).then(() => { b.textContent = 'Copiado' }, () => { b.textContent = 'Não consegui copiar' })
    else if (a === 'copia') { let ok = true; try { await navigator.clipboard.writeText(ENDERECO) } catch (x) { ok = false; $('iaU')?.select() } M.faixa(ok ? 'Endereço copiado.' : 'Selecionei o endereço. Copie com Ctrl C.') }
    else if (a === 'denovo') { erro = false; desenha(); recarrega().then(desenha) }
    else if (a === 'desliga') { if (duas(b, 'Tocar de novo para desligar')) faz('Desligando…', 'Conexão desligada. Essa IA não lê mais o projeto.', async () => { const { data, error } = await sb.from('mesa_conexoes').update({ desativado_em: new Date().toISOString() }).eq('id', i).select('id'); if (error || !data.length) throw error || new Error('nada mudou') }, b) }
    else if (a === 'aceita') { processa(b); faz('Aplicando…', '', async () => { const r = await aceita(pend().filter((p) => p.id === +i)); if (em !== 'pr') mostra(); return r }) }
    else if (a === 'lote') { const l = marcadas(); if (l.length) { processa(b); faz('Aplicando…', '', async () => { const r = await aceita(l); if (em !== 'pr') mostra(); return r }) } }
    else if (a === 'abre') { recado = ''; const p = props.find((x) => x.id === +i); if (p) { cv.saiDaFrente(); M.propAbre(p, em) } }
    else if (a === 'recusa') { recusa = +i; recEm = em; texto = ''; cartoes(); $('prT')?.focus() }
    else if (a === 'recusaX') { recusa = null; texto = ''; cartoes() }
  })
  document.addEventListener('input', (e) => { if (e.target.id === 'prT') texto = e.target.value })
  document.addEventListener('change', (e) => {
    const x = e.target.dataset
    if (x.sel) { sel[e.target.checked ? 'add' : 'delete'](+x.sel); return pintaSel() }
    if (x.selt != null) { for (const p of alvoSel(e.target.closest('.lote').dataset.em)) sel[e.target.checked ? 'add' : 'delete'](p.id); return pintaSel() }
    if (e.target.id === 'iaPj') {
      const v = e.target.value.trim(), m = projDe(v)
      if (v && !m) return diz('Esse link não é de um projeto do Claude. Abra o projeto no navegador e copie o endereço.')
      M.dados().iaProj = m; M.salva(); diz(''); M.faixa(m ? 'Projeto guardado.' : 'Projeto retirado.')
    }
    if (e.target.id === 'iaMod') { cv.chaves.modelo(qual, e.target.value); cv.desenha() } })
  document.addEventListener('submit', (e) => {
    if (e.target.id === 'iaF') {
      e.preventDefault()
      noCv = false
      const chave = $('iaK').value.trim(), k = qual
      if (chave) faz('Conferindo…', 'Chave guardada. O botão Conversa ficou no menu.', async () => { try { await cv.chaves.guarda(k, chave) } catch (x) { throw Object.assign(new Error(x.message), { claro: x instanceof Erro ? x.message : explica(x, IAS[k].nome) }) } }, e.submitter)
      return
    }
    if (!e.target.matches('.prF')) return
    e.preventDefault()
    noCv = recEm === 'cv'
    const p = pend().find((x) => x.id === recusa), r = texto.trim() || null
    if (p) { processa(e.submitter || e.target.querySelector('.p')); faz('Recusando…', '', async () => { const foi = await marca([p], 'pendente', decidida('recusada', r)); recusa = null; texto = ''; return foi.length ? { t: 'Proposta recusada.', volta: desfaz([{ l: foi }]) } : 'Essa proposta já tinha sido decidida.' }) }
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
  M.iaPendente = () => ocupado || !!texto.trim() || cv.pendente()
  const confere = () => {
    cv.confereProjeto()
    if (ocupado || recusa || (id === (projetoId() || null) && Date.now() - vistoEm < 60000)) return
    vistoEm = Date.now(); recarrega().then(() => { telaPropostas(); cv.desenha() })
  }
  setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) confere() }, 60000)
  // chamada pelo menu quando ainda não há chave, e pelo nome do modelo no painel
  M.iaChave = () => { modo = 'chave'; qual = cv.chaves.qual() || qual; M.irIA() }
  return { confere, esquece: cv.chaves.esquece, leva: levaNotas, pede: leva }
}
