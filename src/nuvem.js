import { createClient } from '@supabase/supabase-js'
import { iniciaDrive } from './drive.js'
import { iniciaImagens } from './imagens.js'
import { registroH } from './registro.js'
import { iniciaFeedback } from './feedback.js'
import { iniciaLeitores } from './leitores.js'
import { iniciaIA } from './ia.js'
import { iniciaAnotacoes } from './anotacoes.js'
import { iniciaAnalise } from './analise.js'
import { iniciaGoogle } from './google.js'
import { exemplo, capaExemplo } from './exemplo.js'

const URL_SB = 'https://uhbfvodsujwuvlbypvrl.supabase.co'
const CHAVE = 'sb_publishable_4VfUJjBuCKgNk1Pq2oRBQg_5bZhQBLO'
const sb = createClient(URL_SB, CHAVE, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'mesa-sessao' } })

const M = window.MESA
const KM = 'mesa-nuvem'
const $ = (i) => document.getElementById(i)
let meta = ler() // {uid, id, versao, sujo, soAj}; soAj = só as configurações do projeto mudaram desde o último envio
let usuario = null
let timer = null
let enviando = false
let mudancas = 0 // conta as gravações, para notar o que mudou durante um envio
const drive = iniciaDrive({ sb, M, projetoId: () => meta.id })
const imagens = iniciaImagens({ sb, M, logado: () => !!usuario })
const feedback = iniciaFeedback({ sb, M, usuario: () => usuario, versao: __VERSAO__ })
const leitores = iniciaLeitores({ sb, M, usuario: () => usuario, projetoId: () => meta.id })
const ia = iniciaIA({ sb, M, usuario: () => usuario, projetoId: () => meta.id })
iniciaAnotacoes({ sb, M, usuario: () => usuario, projetoId: () => meta.id, leva: ia.leva })
iniciaAnalise({ sb, M, usuario: () => usuario, projetoId: () => meta.id, leva: ia.pede })
const gmapa = iniciaGoogle({ sb, M, usuario: () => usuario })
M.imgEspera = (ids) => imagens.espera(ids)

function ler () { try { return JSON.parse(localStorage.getItem(KM)) || {} } catch (e) { return {} } }
function grava () { try { localStorage.setItem(KM, JSON.stringify(meta)) } catch (e) {} }
function estado (t) { M.estado = t; M.estadoMuda?.(t) }
const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

// ---------- login ----------
let criando = false
// Quando o login com Google é recusado, o motivo volta no endereço da página.
const volta = new URLSearchParams(location.hash.slice(1) || location.search)
const recusa = volta.get('error') ? traduz({ message: volta.get('error_description') || volta.get('error') }) : ''
if (recusa) history.replaceState(null, '', location.pathname)
function telaEntrar (msg) {
  $('entrar').hidden = false
  $('eMsg').textContent = msg || ''
  modo()
}
function modo () {
  $('eBtn').textContent = criando ? 'Criar conta' : 'Entrar'
  $('eModo').textContent = criando ? 'Já tenho conta' : 'Criar conta'
  $('eSub').textContent = criando ? 'Crie sua conta. Você vai receber um e-mail para confirmar.' : 'Entre para abrir seu livro.'
  $('eSenha').autocomplete = criando ? 'new-password' : 'current-password'
}
$('eGoogle').addEventListener('click', async () => {
  $('eMsg').textContent = 'Abrindo o Google…'
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/' } })
  if (error) $('eMsg').textContent = traduz(error)
})
$('eModo').addEventListener('click', () => { criando = !criando; modo(); $('eMsg').textContent = '' })
$('eEsq').addEventListener('click', async () => {
  const email = $('eMail').value.trim()
  if (!email) { $('eMsg').textContent = 'Escreva seu e-mail primeiro.'; return }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/?nova-senha=1' })
  $('eMsg').textContent = error ? traduz(error) : 'Se o e-mail tiver conta, chega um link para criar uma senha nova.'
})
$('fEntrar').addEventListener('submit', async (e) => {
  e.preventDefault()
  const email = $('eMail').value.trim(), senha = $('eSenha').value
  $('eBtn').disabled = true; $('eMsg').textContent = criando ? 'Criando…' : 'Entrando…'
  try {
    if (criando) {
      const { data, error } = await sb.auth.signUp({ email, password: senha, options: { emailRedirectTo: location.origin } })
      if (error) throw error
      if (!data.session) { $('eMsg').textContent = 'Conta criada. Abra o e-mail de confirmação e depois entre aqui.'; criando = false; modo(); return }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password: senha })
      if (error) throw error
    }
  } catch (err) { $('eMsg').textContent = traduz(err) } finally { $('eBtn').disabled = false }
})
function traduz (e) {
  const m = (e?.message || '').toLowerCase()
  if (m.includes('invalid login')) return 'E-mail ou senha errados.'
  if (m.includes('email not confirmed')) return 'Falta confirmar o e-mail. Procure a mensagem na caixa de entrada.'
  if (m.includes('signups not allowed') || m.includes('signup is disabled')) return 'Esta conta ainda não foi liberada na Mesa. Peça a liberação para quem te convidou.'
  if (m.includes('logins are disabled') || m.includes('signups are disabled') || m.includes('provider is not enabled')) return 'A entrada com e-mail e senha está desligada. Use Entrar com Google.'
  if (m.includes('already registered')) return 'Esse e-mail já tem conta. Use Entrar.'
  if (m.includes('password')) return 'A senha precisa ter pelo menos 6 caracteres.'
  if (m.includes('rate limit')) return 'Muitas tentativas. Espere alguns minutos.'
  if (m.includes('fetch')) return 'Sem internet. Tente de novo quando a conexão voltar.'
  return 'Não deu certo: ' + (e?.message || 'erro desconhecido')
}

// ---------- sincronização ----------
const vazio = (d) => !d || (d.cenas.length <= 1 && !d.cenas.some((c) => c.txt) && !d.fichas.length)

async function puxa () {
  if (!meta.id) return null
  const { data, error } = await sb.from('mesa_livros').select('id,versao,atualizado_em').eq('id', meta.id).limit(1)
  if (error) throw error
  return data[0] || null
}
async function baixaLivro (id) {
  const { data, error } = await sb.from('mesa_livros').select('id,versao,dados').eq('id', id).single()
  if (error) throw error
  return data
}

function prepConta () {
  if (meta.uid === usuario.id) return
  // aparelho novo para esta conta, ou outra conta neste aparelho
  const antigaDeOutro = meta.uid && meta.uid !== usuario.id
  meta = { uid: usuario.id, sujo: !antigaDeOutro && !vazio(M.dados()) }
  grava()
  if (antigaDeOutro) { M.usar(M.base()); imagens.limpa() }
}

async function sincronizar (forcar) {
  if (!usuario) return
  if (!navigator.onLine) { estado(meta.sujo ? 'Sem internet: salvo neste aparelho' : 'Sem internet'); return }
  if (enviando) return
  enviando = true
  try {
    estado('Sincronizando…')
    prepConta()
    if (!meta.id && !meta.sujo && !forcar) { estado('Escolha um projeto'); return }
    const r = await puxa()
    if (!r) {
      await passaImagens()
      const d = M.dados()
      const { data, error } = await sb.from('mesa_livros').insert({ titulo: d.titulo || 'Meu livro', dados: d }).select('id,versao').single()
      if (error) throw error
      Object.assign(meta, { id: data.id, versao: data.versao, sujo: false }); grava()
    } else if (r.id !== meta.id || r.versao > (meta.versao || 0)) {
      // a nuvem tem algo que este aparelho não tem
      if (meta.sujo && meta.soAj) {
        await juntaAjustes(r.id)
        await envia()
      } else if (meta.sujo && !vazio(M.dados())) {
        conflito(r)
        return
      } else {
        const l = await baixaLivro(r.id)
        if (meta.sujo) { clearTimeout(timer); timer = setTimeout(() => sincronizar(), 2500); return } // escreveu enquanto baixava: a próxima decide
        Object.assign(meta, { id: l.id, versao: l.versao, sujo: false }); grava()
        M.usar(l.dados)
      }
    } else {
      await passaImagens()
      if (meta.sujo || forcar) await envia()
    }
    imagens.tenta()
    estado('Salvo na nuvem às ' + hora())
    fotoAuto()
    leitores.confere()
    ia.confere()
    drive.copiar()
  } catch (e) {
    console.warn(e)
    estado(meta.sujo ? 'Não consegui falar com a nuvem: salvo neste aparelho' : 'Não consegui falar com a nuvem')
  } finally { enviando = false }
}

// Fotos e capas que ainda estão dentro do livro vão para a tabela de imagens, e o livro fica só com a referência.
// Só roda com o livro daqui em dia com a nuvem. Num livro antigo, com várias imagens, guarda antes uma cópia no Histórico.
async function passaImagens () {
  const d = M.dados(), id = meta.id, n = imagens.temInteira(d)
  if (!n) return
  if (id && n > 2 && !imagens.temRef(d)) {
    try { await versaoSalvar('Antes de guardar as imagens fora do livro') } catch (e) { console.warn('imagens: sem cópia, fica para depois', e); return }
  }
  if (!await imagens.passa(d, () => M.dados() === d && meta.id === id)) return
  mudancas++; meta.sujo = true; meta.soAj = false; grava()
  M.regrava()
}

// O texto da nuvem é mais novo e aqui só mudaram as configurações: fica o texto da nuvem com as configurações daqui, sem perguntar nada.
async function juntaAjustes (id) {
  const l = await baixaLivro(id)
  if (!meta.soAj) throw new Error('o texto mudou enquanto baixava')
  l.dados.aj = M.dados().aj
  Object.assign(meta, { id: l.id, versao: l.versao }); grava()
  M.usar(l.dados)
}

async function envia () {
  const d = M.dados(), antes = mudancas
  const { data, error } = await sb.from('mesa_livros').update({ titulo: d.titulo || 'Meu livro', dados: d, versao: meta.versao + 1 }).eq('id', meta.id).eq('versao', meta.versao).select('versao')
  if (error) throw error
  if (!data.length) { // outro aparelho salvou antes
    const r = await puxa()
    if (r && !meta.soAj) conflito(r) // só configurações: a próxima sincronização junta as duas
    throw new Error('conflito')
  }
  meta.versao = data[0].versao; meta.sujo = mudancas !== antes; grava()
  if (meta.sujo) { clearTimeout(timer); timer = setTimeout(() => sincronizar(), 2500) }
}

function conflito (r) {
  estado('Há duas versões do livro')
  const q = (t) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
  const box = document.createElement('div')
  box.id = 'conflito'
  box.innerHTML = `<div><h2>Duas versões do livro</h2><p>Este aparelho tem mudanças que não chegaram à nuvem, e a nuvem tem uma versão salva em outro aparelho em ${q(r.atualizado_em)}.</p><p class="m">A versão que você não escolher é baixada como arquivo de backup, para nada se perder.</p><div class="row" style="margin-top:14px"><button class="p" data-v="nuvem">Usar a da nuvem</button><button data-v="local">Usar a deste aparelho</button></div></div>`
  box.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0008;display:grid;place-items:center;padding:20px'
  box.firstChild.style.cssText = 'background:var(--card);border-radius:16px;padding:24px;max-width:480px;display:grid;gap:10px'
  document.body.append(box)
  box.addEventListener('click', async (e) => {
    const v = e.target.dataset?.v
    if (!v) return
    box.remove()
    const l = await baixaLivro(r.id)
    const fora = (await imagens.completo(v === 'nuvem' ? M.dados() : l.dados, true)).livro
    if (v === 'nuvem') {
      salvaArquivo('mesa-versao-deste-aparelho', fora)
      Object.assign(meta, { id: l.id, versao: l.versao, sujo: false }); grava()
      M.usar(l.dados)
    } else {
      salvaArquivo('mesa-versao-da-nuvem', fora)
      Object.assign(meta, { id: l.id, versao: l.versao, sujo: true }); grava()
    }
    enviando = false
    sincronizar()
  })
}
function salvaArquivo (nome, dados) {
  const u = URL.createObjectURL(new Blob([JSON.stringify({ app: 'mesa-de-escrita', versao: 1, em: new Date().toISOString(), livro: dados }, null, 1)]))
  const a = document.createElement('a'); a.href = u; a.download = `${nome}-${new Date().toISOString().slice(0, 16).replace(':', 'h')}.json`
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000)
}

M.aoSalvar = (soAj) => {
  if (!usuario) return
  if (soAj && !meta.id) return // sem projeto aberto, mexer nas configurações não cria um
  mudancas++
  meta.soAj = !!soAj && (!meta.sujo || !!meta.soAj)
  meta.sujo = true; grava()
  estado(navigator.onLine ? 'Salvando…' : 'Sem internet: salvo neste aparelho')
  clearTimeout(timer)
  timer = setTimeout(() => sincronizar(), 2500)
}
M.sincronizar = sincronizar

// ---------- histórico do livro inteiro ----------
const contaPal = (d) => (d.cenas || []).reduce((n, c) => n + ((c.txt || '').replace(/\[#\w+\]/g, '').match(/[\p{L}\p{N}]+/gu) || []).length, 0)
// Com o livro daqui igual ao da nuvem, a cópia é feita lá mesmo: reenviar o livro inteiro leva muitos segundos numa internet lenta.
async function copiaNaNuvem (nome, d) {
  if (meta.sujo || !meta.versao) return false
  const { data, error } = await sb.rpc('mesa_versao_copia', { p_livro: meta.id, p_versao: meta.versao, p_nome: nome || null, p_palavras: contaPal(d) })
  if (error) console.warn('histórico: cópia na nuvem', error)
  return !error && data === true
}
async function versaoSalvar (nome) {
  if (!usuario || !meta.id) throw new Error('sem projeto')
  const d = M.dados()
  if (!await copiaNaNuvem(nome, d)) {
    const { error } = await sb.from('mesa_versoes').insert({ livro_id: meta.id, nome: nome || null, palavras: contaPal(d), dados: d })
    if (error) throw error
  }
  meta.snap = Object.assign(meta.snap || {}, { [meta.id]: Date.now() }); grava()
  poda().catch(() => {})
}
async function fotoAuto () {
  try {
    if (!usuario || !meta.id || !navigator.onLine) return
    const ult = (meta.snap || {})[meta.id] || 0
    if (Date.now() - ult < 10 * 60e3) return
    await versaoSalvar(null)
  } catch (e) { console.warn('histórico', e) }
}
async function poda () {
  const { data, error } = await sb.from('mesa_versoes').select('id,criado_em,nome').eq('livro_id', meta.id).order('criado_em', { ascending: false }).limit(2000)
  if (error || !data) return
  const agora = Date.now(), vistos = new Set(), fora = []
  for (const v of data) {
    if (v.nome) continue
    const t = new Date(v.criado_em), idade = agora - t
    let chave
    if (idade < 864e5) continue
    else if (idade < 7 * 864e5) chave = 'h' + t.toISOString().slice(0, 13)
    else if (idade < 30 * 864e5) chave = 'd' + t.toISOString().slice(0, 10)
    else chave = 'w' + Math.floor(t / (7 * 864e5))
    if (vistos.has(chave)) fora.push(v.id); else vistos.add(chave)
  }
  for (let i = 0; i < fora.length; i += 100) await sb.from('mesa_versoes').delete().in('id', fora.slice(i, i + 100))
}
M.versaoSalvar = versaoSalvar
M.versoesListar = async () => {
  if (!usuario || !meta.id) return null
  const { data, error } = await sb.from('mesa_versoes').select('id,criado_em,nome,palavras').eq('livro_id', meta.id).order('criado_em', { ascending: false }).limit(500)
  if (error) throw error
  return data
}
M.versaoLer = async (id) => {
  const { data, error } = await sb.from('mesa_versoes').select('dados').eq('id', id).single()
  if (error) throw error
  return data.dados
}
M.versaoNome = async (id, nome) => {
  const { error } = await sb.from('mesa_versoes').update({ nome: nome || null }).eq('id', id)
  if (error) throw error
}
M.projetos = () => projetos()
M.sair = async () => {
  if (meta.sujo && navigator.onLine) await sincronizar()
  if (meta.sujo && !confirm('Há mudanças que ainda não foram para a nuvem. Sair mesmo assim?')) return
  await sb.auth.signOut()
  ia.esquece()
  gmapa.esquece()
  M.largaGrava?.() // senão a gravação pendente devolveria o livro ao aparelho ao recarregar
  try { localStorage.removeItem('mesa-livro-1') } catch (e) {}
  await imagens.limpa()
  meta = {}; grava()
  location.reload()
}
addEventListener('online', () => sincronizar())
addEventListener('offline', () => estado(meta.sujo ? 'Sem internet: salvo neste aparelho' : 'Sem internet'))
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && meta.sujo) { clearTimeout(timer); sincronizar() }
  if (document.visibilityState === 'hidden' && !meta.sujo) drive.copiar()
  if (document.visibilityState === 'visible') sincronizar()
})

// nova senha a partir do link do e-mail
sb.auth.onAuthStateChange(async (ev, sess) => {
  if (ev === 'PASSWORD_RECOVERY') {
    const s = prompt('Escreva a senha nova (pelo menos 6 caracteres):')
    if (s) { const { error } = await sb.auth.updateUser({ password: s }); alert(error ? traduz(error) : 'Senha trocada.') }
  }
  const novo = sess?.user || null
  if (novo && novo.id !== usuario?.id) { usuario = novo; M.email = novo.email; $('entrar').hidden = true; M.render(); imagens.tenta(); projetos(); drive.confere(novo.id); feedback.confere(); gmapa.confere() }
  if (!novo && ev === 'SIGNED_OUT') { usuario = null; telaEntrar() }
})

sb.auth.getSession().then(({ data: { session } }) => {
  if (session?.user) { usuario = session.user; M.email = usuario.email; imagens.tenta(); projetos(); drive.confere(usuario.id); feedback.confere(); gmapa.confere() }
  else if (!navigator.onLine && meta.uid) { estado('Sem internet: salvo neste aparelho') }
  else telaEntrar(recusa)
})

if ('serviceWorker' in navigator && location.hostname !== 'localhost') navigator.serviceWorker.register('/sw.js').catch(() => {})

// ---------- atualizar sozinho (mesma regra do MONEO) ----------
// Quando sai versão nova com a página aberta, recarrega assim que for seguro: tudo enviado para a nuvem,
// nenhum campo em edição, nenhum aviso de conflito aberto e 90 s sem mexer (ou ao voltar para a aba).
// O cursor parado no texto da cena não segura para sempre: depois de 1 min fora da aba ou 10 min sem mexer, recarrega
// e volta à mesma cena, no mesmo ponto (sessionStorage 'mesa-volta'). No celular o cursor fica no texto por horas.
// Enquanto não for seguro, mostra um aviso com o botão. Confere a cada minuto e ao voltar para a aba.
// Uma tentativa automática por versão; sem versão conhecida (ambiente local), não faz nada.
const VERSAO = __VERSAO__
if (VERSAO) {
  const OCIOSO = 90 * 1000
  let achada = ''
  let mexeu = Date.now()
  const tentada = () => { try { return sessionStorage.getItem('mesa-auto-update') || '' } catch (e) { return '' } }
  let saiu = 0, fora = 0 // quando a aba foi escondida e quanto tempo ficou assim
  const editando = (voltando) => { const el = document.activeElement; if (el?.id === 'ed' && (voltando ? fora >= 60 * 1000 : Date.now() - mexeu >= 10 * 60 * 1000)) return false; return !!(el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))) }
  const lendo = () => /^Leia/.test(M.tela?.() || '') // quem lê fica minutos sem tocar em nada
  const seguro = (voltando) => !meta.sujo && !enviando && !$('conflito') && !M.feedbackPendente() && !M.leitoresPendente() && !M.iaPendente() && !editando(voltando) && !lendo() && (voltando || Date.now() - mexeu >= OCIOSO)
  const recarrega = (voltando = false) => {
    if (!achada || tentada() === achada || !seguro(voltando)) return
    try { sessionStorage.setItem('mesa-auto-update', achada) } catch (e) { return }
    vai()
  }
  const vai = () => {
    M.gravaJa?.()
    try { const p = M.posicao?.(); if (p && meta.id) sessionStorage.setItem('mesa-volta', JSON.stringify({ ...p, id: meta.id, em: Date.now() })) } catch (e) {}
    location.reload()
  }
  const aviso = () => {
    if ($('novaVersao')) return
    const d = document.createElement('div')
    d.id = 'novaVersao'; d.setAttribute('role', 'status')
    d.style.cssText = 'position:fixed;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:12px;width:min(460px,calc(100% - 24px));padding:8px 8px 8px 16px;border-radius:999px;background:var(--bg);color:var(--ink);border:1px solid var(--line);box-shadow:0 8px 28px rgba(0,0,0,.18);font:var(--t2) var(--uf)'
    d.innerHTML = '<span style="flex:1">Nova versão da Mesa. Atualiza sozinha quando você parar de editar.</span><button type="button" style="border-radius:999px;background:var(--pri);color:var(--on);border:0;padding:7px 14px;font-weight:600">Atualizar agora</button>'
    d.querySelector('button').onclick = async () => { if (meta.sujo && navigator.onLine) await sincronizar(); vai() }
    document.body.append(d)
  }
  const confere = async (voltando = false) => {
    if (document.visibilityState !== 'visible') return
    if (!achada) {
      try {
        const r = await fetch('/versao.json', { cache: 'no-store' })
        if (!r.ok) return
        const { versao } = await r.json()
        if (versao && versao !== VERSAO) { achada = versao; aviso() }
      } catch (e) { return }
    }
    // ao voltar para a aba, a sincronização começa junto: espera terminar, e desiste se ele já voltou a mexer
    if (voltando) { const t = mexeu; for (let i = 0; i < 40 && (enviando || meta.sujo); i++) await new Promise((r) => setTimeout(r, 250)); if (mexeu !== t) return }
    recarrega(voltando)
  }
  confere()
  for (const n of ['pointerdown', 'keydown', 'input', 'wheel', 'touchstart']) addEventListener(n, () => { mexeu = Date.now() }, { passive: true })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { fora = saiu ? Date.now() - saiu : 0; confere(true) } else saiu = Date.now() })
  setInterval(() => confere(), 60 * 1000)
  // Com a Mesa parada e tudo salvo, busca o que mudou em outro aparelho, para a próxima edição não virar conflito.
  setInterval(async () => {
    const quieto = () => usuario && meta.id && navigator.onLine && document.visibilityState === 'visible' && seguro(false) && $('projetos')?.hidden !== false && !document.querySelector('dialog[open]')
    if (!quieto() || achada) return
    try { const r = await puxa(); if (r && r.versao > (meta.versao || 0) && quieto()) await sincronizar() } catch (e) {}
  }, 60 * 1000)
}


// ---------- projetos (tela inicial) ----------
let abrindoLista = false
let pjB = null, pjD = null // botão tocado na tela de projetos: mostra o andamento; o resultado sai na faixa
const pjDiz = (t) => { if (!t.endsWith('…')) { pjD?.(''); return t && M.faixa(t) } pjD = M.resposta(pjB); pjD(t) }
let nomes = new Map() // título de cada projeto, para a lista de conexões
M.projetoNome = (i) => i === meta.id ? M.dados().titulo : nomes.get(i)
const quando = (t) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const escH = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
// Depois de uma atualização, volta direto à cena em que ele estava, sem passar pela lista de projetos.
let reabre = null
try { reabre = JSON.parse(sessionStorage.getItem('mesa-volta')); sessionStorage.removeItem('mesa-volta') } catch (e) {}
// Link de fora que abre direto no texto, na última cena escrita: /?escrever=<id do projeto> (ultima_cena, em src/conector.js).
// Fica guardado na aba porque entrar com o Google recarrega a página.
let direto = new URLSearchParams(location.search).get('escrever')
try { if (direto) sessionStorage.setItem('mesa-direto', direto); else direto = sessionStorage.getItem('mesa-direto') } catch (e) {}
if (/[?&]escrever=/.test(location.search)) history.replaceState(null, '', location.pathname)
async function projetos () {
  if (!usuario || abrindoLista) return
  if (reabre) {
    if (reabre === true) return // a sessão avisa duas vezes ao abrir
    const v = reabre; reabre = null
    if (v.id === meta.id && meta.uid === usuario.id && Date.now() - v.em < 120000 && M.voltaA?.(v)) { reabre = true; setTimeout(() => { reabre = null }, 3000); sincronizar(); return }
  }
  abrindoLista = true
  try {
    prepConta()
    let box = $('projetos')
    if (!box) { box = document.createElement('div'); box.id = 'projetos'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Seus projetos'); document.body.append(box) }
    box.hidden = false
    box.innerHTML = '<div class="pj"><p class="m">Carregando seus projetos…</p></div>'
    if (direto) {
      const id = direto; direto = null
      try { sessionStorage.removeItem('mesa-direto') } catch (e) {}
      box.innerHTML = '<div class="pj"><p class="m">Abrindo sua última cena…</p></div>'
      await abrir(id, true)
      if (box.hidden) { reabre = true; setTimeout(() => { reabre = null }, 3000); return } // não abriu: segue para a lista
    }
    let lista = null, lixo = []
    if (navigator.onLine) {
      // antes de listar, manda o que estiver pendente do projeto aberto
      if (meta.sujo && meta.id) { try { await sincronizar() } catch (e) {} }
      const { data, error } = await sb.from('mesa_livros').select('id,titulo,atualizado_em,apagado_em,capa:dados->>capaImg,exemplo:dados->>exemplo').order('atualizado_em', { ascending: false })
      const nome = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' })
      data?.sort((a, b) => nome.compare((a.titulo || 'Sem título').trim(), (b.titulo || 'Sem título').trim()))
      if (!error) { nomes = new Map(data.map((p) => [p.id, p.titulo])); lista = data.filter((p) => !p.apagado_em); lixo = data.filter((p) => p.apagado_em) }
    }
    if (lista && !lista.length && !lixo.length && !vazio(M.dados())) {
      // primeira vez nesta conta: o que estiver neste aparelho vira o primeiro projeto
      box.hidden = true
      meta.id = null; meta.sujo = true; grava()
      await sincronizar(true)
      return
    }
    desenha(box, lista, lixo)
  } finally { abrindoLista = false }
}
const capaP = (c) => { const u = M.imgU(c); return /^data:image\/(jpeg|gif);base64,[A-Za-z0-9+/=]+(#[0-9a-f]{64})?$/.test(u) ? ` style="background:url('${u}') center/cover"` : '' }
const icP = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`
// Abrir leva ao Início do projeto; Continuar escrita, direto ao editor, na última cena alterada
const botoesP = (id, t) => `<div class="pjb"><button data-pj="abrir" data-id="${id}" aria-label="Abrir ${t}">Abrir</button><button class="pjk" data-pj="escrever" data-id="${id}" aria-label="Continuar escrita de ${t}">Continuar escrita</button></div>`
const cartaoP = (p) => {
  const aberto = p.id === meta.id, t = escH(p.titulo || 'Sem título')
  return `<div class="pjc${aberto ? ' at' : ''}"><div class="pja" data-pj="abrir" data-id="${p.id}"><span class="capa" aria-hidden="true"${capaP(p.capa)}></span><div class="pji">${aberto ? '<em>Aberto neste aparelho</em>' : ''}<strong>${t}</strong><small>Atualizado ${quando(p.atualizado_em)}</small>${botoesP(p.id, t)}</div></div><button class="pjx" data-pj="lixeira" data-id="${p.id}" title="Mandar para a lixeira" aria-label="Mandar ${t} para a lixeira">${icP('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>')}</button></div>`
}
const comecoP = (a, titulo, texto, icone) => `<button class="pjo" data-pj="${a}">${icP(icone)}<span><strong>${titulo}</strong><small>${texto}</small></span></button>`
function desenha (box, lista, lixo = []) {
  const atual = M.dados()
  const comecos = [
    ['novo', 'Projeto em branco', 'Dê um nome e comece a escrever.', '<path d="M12 5v14M5 12h14"/>'],
    ['word', 'A partir do Word', 'Um arquivo .docx vira capítulos e cenas.', '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>'],
    ['backup', 'A partir de um backup', 'Abre um arquivo .json da Mesa como projeto novo.', '<path d="M12 4v11M8 11l4 4 4-4M5 16v4h14v-4"/>'],
    // com o exemplo já na lista, ele se abre pelo cartão; na conta vazia, pelo convite do topo
    ...(lista?.length && !lista.some((p) => p.exemplo) ? [['exemplo', 'Projeto de exemplo', 'Uma série pequena, já preenchida, para explorar.', '<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13"/>']] : [])
  ]
  box.innerHTML = `<div class="pj"><div class="pjt"><img class="logo" src="/icone-luminaria-v2.svg" alt=""><div class="grow"><h2>Seus projetos</h2><p class="m">${escH(M.email || '')}</p></div>${meta.id ? '<button class="pjf" data-pj="fechar" aria-label="Fechar">✕</button>' : ''}</div>
  ${lista ? '' : `<p class="av" style="padding:10px 12px;border-radius:10px">Sem internet. Dá para continuar no projeto que está neste aparelho${atual?.titulo ? `, "${escH(atual.titulo)}"` : ''}; a lista volta quando a conexão voltar.</p>${meta.id ? `<div class="at" style="margin-top:14px">${botoesP(meta.id, escH(atual?.titulo || 'o projeto'))}</div>` : ''}`}
  ${lista && !lista.length ? '<div class="mnx"><p><strong>Primeira vez aqui?</strong> Abra o projeto de exemplo para ver a Mesa funcionando, com um passeio pelo manual. Ou comece direto pelo seu livro, logo abaixo.</p><div class="row"><button class="p" data-pj="exemplo">Abrir o projeto de exemplo</button></div></div>' : ''}
  ${lista?.length ? `<div class="pjg">${lista.map(cartaoP).join('')}</div>` : ''}
  ${lista ? `<h3 class="pjh">Começar um projeto</h3><div class="pjos">${comecos.map((c) => comecoP(...c)).join('')}</div><input type="file" accept=".json,application/json" id="pjF" hidden><input type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" id="pjW" hidden>` : ''}
  <div id="pjWd" role="status"></div>
  <div class="pjr"><button data-pj="log">Atualizações</button><button data-pj="feedback">Feedback</button>${lixo.length ? `<button data-pj="lixo" aria-expanded="false" aria-controls="pjLx">Lixeira (${lixo.length})</button>` : ''}<button class="pjs" data-pj="sair">Sair da conta</button></div>
  ${lixo.length ? `<div class="pjl" id="pjLx" hidden><p class="m">Projetos apagados ficam aqui até você restaurar ou apagar de vez.</p>${lixo.map((p) => `<div class="rg"><div><strong>${escH(p.titulo || 'Sem título')}</strong><br><small>Apagado ${quando(p.apagado_em)}</small></div><button data-pj="restaurar" data-id="${p.id}">Restaurar</button><button data-pj="apagar" data-id="${p.id}">Apagar de vez</button></div>`).join('')}</div>` : ''}</div>
  <div class="pj" id="pjLog" hidden><div class="pjt"><button data-pj="voltar">← Seus projetos</button><h2 class="grow">Atualizações da Mesa</h2></div>${registroH()}</div>`
}
async function abrir (id, escrever) {
  const entra = () => { pjDiz(''); M.ir?.('Inicio'); if (escrever) M.escrever?.(); $('projetos').hidden = true }
  pjDiz('Abrindo…')
  if (id === meta.id) {
    // antes de entrar, busca o que outro aparelho tiver salvo: a última cena pode ser de lá. Sem resposta em 4 s, entra assim mesmo
    await Promise.race([sincronizar(), new Promise((r) => setTimeout(r, 4000))])
    if (!$('projetos').hidden) entra()
    return
  }
  try {
    if (meta.sujo && meta.id) await sincronizar()
    if (meta.sujo && meta.id) { pjDiz('O projeto aberto ainda não foi salvo na nuvem. Tente de novo em instantes.'); return }
    const l = await baixaLivro(id)
    meta = { uid: usuario.id, id: l.id, versao: l.versao, sujo: false }; grava()
    M.usar(l.dados); entra()
    ia.confere()
    estado('Salvo na nuvem às ' + hora())
    if (imagens.temInteira(l.dados)) setTimeout(() => sincronizar(), 1500)
  } catch (e) { console.warn(e); pjDiz('Não consegui abrir. Confira a internet e tente de novo.') }
}
async function criar (dados, aviso) {
  pjDiz(aviso || 'Criando…')
  try {
    if (meta.sujo && meta.id) await sincronizar()
    if (meta.sujo && meta.id) { pjDiz('O projeto aberto ainda não foi salvo na nuvem. Tente de novo em instantes.'); return }
    const { data, error } = await sb.from('mesa_livros').insert({ titulo: dados.titulo || 'Novo projeto', dados }).select('id,versao').single()
    if (error) throw error
    meta = { uid: usuario.id, id: data.id, versao: data.versao, sujo: false }; grava()
    pjDiz(''); M.usar(dados); M.ir?.('Inicio')
    if ($('projetos')) $('projetos').hidden = true
    estado('Salvo na nuvem às ' + hora())
    if (imagens.temInteira(dados)) setTimeout(() => sincronizar(), 1500)
  } catch (e) { console.warn(e); pjDiz('Não consegui criar. Confira a internet e tente de novo.') }
}
// Projeto de exemplo (src/exemplo.js): um por conta. Abre o que já existe ou cria. Devolve '' quando abriu, ou o motivo de não ter aberto.
M.exemploNovo = () => { const d = exemplo(); d.capaImg = capaExemplo(); return d }
M.exemplo = async () => {
  if (!usuario) return 'Entre na sua conta para abrir o exemplo.'
  if (!navigator.onLine) return 'O exemplo precisa de internet para abrir. Tente de novo quando a conexão voltar.'
  try {
    const { data, error } = await sb.from('mesa_livros').select('id').eq('dados->>exemplo', '1').is('apagado_em', null).order('atualizado_em', { ascending: false }).limit(1)
    if (error) throw error
    if (data.length) await abrir(data[0].id); else await criar(M.exemploNovo(), 'Preparando o exemplo…')
  } catch (e) { console.warn('exemplo', e) }
  return M.dados()?.exemplo ? '' : meta.sujo && meta.id ? 'O projeto aberto ainda não foi salvo na nuvem. Tente de novo em instantes.' : 'Não consegui abrir o exemplo. Confira a internet e tente de novo.'
}
let apagarConfirma = null
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-pj]')
  if (!b || !b.closest('#projetos')) return
  const a = b.dataset.pj, id = b.dataset.id
  pjB = b.tagName === 'BUTTON' ? b : b.querySelector('.pjb [data-pj=abrir]')
  if (a === 'fechar') { $('projetos').hidden = true; if (meta.id) sincronizar(); return }
  if (a === 'log' || a === 'voltar') { // a página das atualizações entra no lugar da lista de projetos
    const box = $('projetos'), log = a === 'log'
    box.firstElementChild.hidden = log; $('pjLog').hidden = !log; box.scrollTop = 0
    box.querySelector(log ? '[data-pj=voltar]' : '[data-pj=log]').focus({ preventScroll: true })
    return
  }
  if (a === 'feedback') return M.feedback()
  if (a === 'word' || a === 'backup') return $(a === 'word' ? 'pjW' : 'pjF').click()
  if (a === 'lixo') {
    const lx = $('pjLx'); lx.hidden = !lx.hidden; b.setAttribute('aria-expanded', String(!lx.hidden))
    if (!lx.hidden) lx.scrollIntoView({ block: 'nearest' })
    return
  }
  if (a === 'abrir' || a === 'escrever') return abrir(id, a === 'escrever')
  if (a === 'exemplo') {
    pjDiz('Abrindo…')
    const er = await M.exemplo()
    if (er) pjDiz(er)
    return
  }
  if (a === 'sair') return M.sair()
  if (a === 'novo') {
    const t = prompt('Nome do projeto:', 'Novo projeto')
    if (t === null) return
    const d = M.base(); d.titulo = t.trim() || 'Novo projeto'
    return criar(d)
  }
  if (a === 'wdNao') { wd = null; $('pjWd').innerHTML = ''; return }
  if (a === 'wdOk') {
    if (!wd) return
    const d = M.base(); d.titulo = $('pjWt').value.trim() || 'Novo projeto'
    d.partes ??= []
    d.cenas = M.wdCenas(wd, null, [], (n) => { const id = 'pt' + Date.now().toString(36) + d.partes.length; const k = /^pr[óo]logo$/i.test(n) ? 'pro' : /^ep[íi]logo$/i.test(n) ? 'epi' : ''; d.partes.push(k ? { id, n, k } : { id, n }); return id })
    return criar(d) // se não der certo, a prévia continua ali para tentar de novo
  }
  if (a === 'lixeira' || a === 'restaurar') {
    const solta = M.ocupa(b, a === 'lixeira' ? '' : 'Restaurando…')
    try {
      const { error } = await sb.from('mesa_livros').update({ apagado_em: a === 'lixeira' ? new Date().toISOString() : null }).eq('id', id)
      if (error) throw error
      if (a === 'lixeira' && id === meta.id) { meta = { uid: usuario.id, sujo: false }; grava() }
      await projetos()
      if (a === 'restaurar') pjDiz('Projeto restaurado.')
      else M.faixa('Projeto foi para a lixeira.', async () => {
        const { error } = await sb.from('mesa_livros').update({ apagado_em: null }).eq('id', id)
        if (error) return pjDiz('Não deu certo. Restaure pela Lixeira, no fim desta tela.')
        await projetos(); pjDiz('Projeto restaurado.')
      }, { fora: 1 })
    } catch (err) { console.warn(err); solta(); pjDiz('Não deu certo. Confira a internet e tente de novo.') }
    return
  }
  if (a === 'apagar') {
    if (apagarConfirma !== id) {
      apagarConfirma = id; b.textContent = 'Tocar de novo apaga'; b.classList.add('perigo')
      setTimeout(() => { if (apagarConfirma === id) { apagarConfirma = null; if (b.isConnected) { b.textContent = 'Apagar de vez'; b.classList.remove('perigo') } } }, 4000)
      return
    }
    apagarConfirma = null
    try {
      pjDiz('Apagando…')
      const l = await baixaLivro(id)
      l.dados = (await imagens.completo(l.dados)).livro // o arquivo vai com as imagens dentro
      salvaArquivo('backup-antes-de-apagar-' + (l.dados?.titulo || 'projeto').replace(/[^\w\u00C0-\u017F-]+/g, '-').slice(0, 40), l.dados)
      const { error } = await sb.from('mesa_livros').delete().eq('id', id)
      if (error) throw error
      await projetos()
      pjDiz('Projeto apagado de vez. Uma cópia foi baixada como backup.')
    } catch (err) { console.warn(err); pjDiz('Não consegui apagar. Nada foi perdido.') }
  }
})
let wd = null // capítulos lidos do Word, à espera da confirmação
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'pjW') return
  const x = e.target.files[0]; e.target.value = ''
  if (!x) return
  const box = $('pjWd'); wd = null
  box.innerHTML = '<p class="m" style="margin-top:12px">Lendo o arquivo…</p>'
  try {
    const r = await M.lerDocx(x)
    if (!box.isConnected) return
    wd = r.cs
    box.innerHTML = `<div class="av" style="background:var(--side);margin-top:14px"><label>Nome do projeto<input id="pjWt" value="${escH(x.name.replace(/\.docx$/i, '').replace(/_+/g, ' ').trim())}"></label>${M.wdPrevia(r)}<div class="row"><button class="p" data-pj="wdOk">Criar projeto</button><button data-pj="wdNao">Cancelar</button></div></div>`
    box.scrollIntoView({ block: 'nearest' }); $('pjWt').select()
  } catch (err) { box.innerHTML = `<p class="m" style="margin-top:12px">${escH(err.message)}</p><button data-pj="wdNao" style="margin-top:8px">Fechar</button>` }
})
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'pjF') return
  const x = e.target.files[0]; e.target.value = ''
  if (!x) return
  let o; try { o = JSON.parse(await x.text()) } catch (_) {}
  const d = o?.livro
  if (!d || !Array.isArray(d.cenas) || !Array.isArray(d.fichas)) return pjDiz('Esse arquivo não é um backup da Mesa de escrita.')
  if (!d.aj && o.ajustes) d.aj = M.ajDeBackup(o.ajustes)
  pjB = document.querySelector('[data-pj=backup]'); criar(d, 'Importando…')
})
