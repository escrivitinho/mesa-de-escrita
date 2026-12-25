// Cópia automática no Google Drive da própria pessoa (Ajustes > Backup e sincronização).
// Pasta "Mesa de escrita" > uma pasta por projeto > "Título AAAA-MM-DD.json" (backup que a Mesa restaura,
// um por dia, atualizado ao longo do dia) e "Título (texto).md" (o livro para ler, sempre o mais recente).
// Copia no máximo a cada 10 minutos, só quando houve mudança. Guarda as cópias diárias dos últimos 30 dias
// e a primeira de cada mês para sempre. Com a permissão drive.file a Mesa só enxerga o que ela mesma criou.
const API = '/api/drive'
const GD = 'https://www.googleapis.com/drive/v3'
const UP = 'https://www.googleapis.com/upload/drive/v3'
const ESCOPO = 'https://www.googleapis.com/auth/drive.file openid email'
const KD = 'mesa-drive'
const INTERVALO = 10 * 60e3

export function iniciaDrive ({ sb, M, projetoId }) {
  let st = ler() // {uid, email, conectado, raiz, pastas:{proj:id}, ult:{proj:ts}, hash:{proj:str}, erro}
  let token = null // {t, expira}
  let copiando = false
  let cfg = null
  const $ = (i) => document.getElementById(i)

  function ler () { try { return JSON.parse(localStorage.getItem(KD)) || {} } catch (e) { return {} } }
  function grava () { try { localStorage.setItem(KD, JSON.stringify(st)) } catch (e) {} }

  async function api (acao, extra = {}) {
    const { data: { session } } = await sb.auth.getSession()
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(session ? { Authorization: 'Bearer ' + session.access_token } : {}) }, body: JSON.stringify({ acao, ...extra }) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) { const e = new Error(j.erro || 'http ' + r.status); e.cod = j.erro; e.status = r.status; throw e }
    return j
  }
  async function config () { if (!cfg) cfg = await api('config'); return cfg }

  // ---------- conectar (popup do Google) ----------
  function carregaGis () {
    if (window.google?.accounts?.oauth2) return Promise.resolve()
    return new Promise((ok, falha) => {
      const s = document.createElement('script')
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true
      s.onload = ok; s.onerror = () => falha(new Error('gis'))
      document.head.append(s)
    })
  }
  async function conectar () {
    msg('Abrindo o Google…')
    let c
    try { c = await config(); await carregaGis() } catch (e) { return msg('Não consegui falar com o Google. Confira a internet.') }
    if (!c.pronto) return msg('A ligação com o Google Drive ainda está sendo configurada. Tente mais tarde.')
    const { data: { user } } = await sb.auth.getUser()
    const cliente = window.google.accounts.oauth2.initCodeClient({
      client_id: c.client_id,
      scope: ESCOPO,
      ux_mode: 'popup',
      login_hint: user?.email || undefined,
      callback: async (r) => {
        if (r.error) return msg(r.error === 'access_denied' ? 'Você não autorizou. Nada mudou.' : 'O Google não concluiu a conexão. Tente de novo.')
        msg('Conectando…')
        try {
          const j = await api('conectar', { code: r.code })
          Object.assign(st, { uid: user?.id, email: j.email, conectado: true, erro: '' }); grava()
          token = { t: j.access_token, expira: j.expira }
          desenha()
          await copiar(true)
        } catch (e) {
          if (e.cod === 'sem_permissao') msg('Para copiar, marque a caixa de acesso ao Google Drive na tela do Google. Tente de novo.')
          else if (e.cod === 'tente_de_novo') msg('O Google pediu uma confirmação nova. Toque em Conectar mais uma vez.')
          else msg('Não consegui conectar. Tente de novo em instantes.')
        }
      },
      error_callback: (e) => msg(e?.type === 'popup_closed' ? 'A janela do Google foi fechada. Nada mudou.' : 'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente de novo.')
    })
    cliente.requestCode()
  }
  async function desconectar () {
    msg('Desconectando…')
    try { await api('desconectar') } catch (e) { return msg('Não consegui desconectar. Confira a internet.') }
    st = { uid: st.uid }; grava(); token = null
    desenha(); msg('Desconectado. As cópias que já estão no seu Drive continuam lá.')
  }

  // ---------- Drive ----------
  async function tk () {
    if (token && Date.now() < token.expira) return token.t
    try {
      const j = await api('token')
      token = { t: j.access_token, expira: j.expira }
      if (j.email && j.email !== st.email) { st.email = j.email; grava() }
      return token.t
    } catch (e) {
      if (e.cod === 'desconectado') { st = { uid: st.uid, erro: 'A permissão do Google Drive foi retirada. Conecte de novo para voltar a copiar.' }; grava(); desenha() }
      throw e
    }
  }
  async function gd (url, init = {}) {
    const r = await fetch(url, { ...init, headers: { Authorization: 'Bearer ' + await tk(), ...(init.headers || {}) } })
    if (r.status === 401) { token = null; throw new Error('401') }
    return r
  }
  const q = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
  async function existe (id) {
    if (!id) return false
    const r = await gd(`${GD}/files/${id}?fields=id,trashed`)
    if (!r.ok) return false
    return !(await r.json()).trashed
  }
  async function pasta (nome, pai) {
    const qq = `name='${q(nome)}' and mimeType='application/vnd.google-apps.folder' and trashed=false` + (pai ? ` and '${pai}' in parents` : '') // a pasta principal pode ter sido movida para dentro de outra no Drive
    const r = await gd(`${GD}/files?q=${encodeURIComponent(qq)}&fields=files(id)&spaces=drive`)
    const f = r.ok ? (await r.json()).files : []
    if (f[0]) return f[0].id
    const c = await gd(`${GD}/files?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nome, mimeType: 'application/vnd.google-apps.folder', ...(pai ? { parents: [pai] } : {}) }) })
    if (!c.ok) throw new Error('pasta ' + c.status)
    return (await c.json()).id
  }
  async function acha (nome, pai) {
    const qq = `name='${q(nome)}' and '${pai}' in parents and trashed=false`
    const r = await gd(`${GD}/files?q=${encodeURIComponent(qq)}&fields=files(id)&spaces=drive`)
    return r.ok ? (await r.json()).files[0]?.id : null
  }
  async function envia (nome, pai, tipo, conteudo) {
    const id = await acha(nome, pai)
    if (id) {
      const r = await gd(`${UP}/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': tipo }, body: conteudo })
      if (!r.ok) throw new Error('atualizar ' + r.status)
      return
    }
    const b = 'mesa' + Math.random().toString(36).slice(2)
    const corpo = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: nome, parents: [pai], mimeType: tipo })}\r\n--${b}\r\nContent-Type: ${tipo}\r\n\r\n${conteudo}\r\n--${b}--`
    const r = await gd(`${UP}/files?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: new Blob([corpo]) })
    if (!r.ok) throw new Error('enviar ' + r.status)
  }
  async function poda (pai, titulo) {
    const qq = `'${pai}' in parents and trashed=false and mimeType='application/json'`
    const r = await gd(`${GD}/files?q=${encodeURIComponent(qq)}&fields=files(id,name)&pageSize=1000&spaces=drive`)
    if (!r.ok) return
    const limite = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10)
    const meses = new Set()
    const fs = (await r.json()).files.map((f) => ({ ...f, d: (f.name.match(/(\d{4}-\d{2}-\d{2})\.json$/) || [])[1] })).filter((f) => f.d).sort((a, b) => a.d < b.d ? -1 : 1)
    for (const f of fs) {
      const mes = f.d.slice(0, 7)
      if (!meses.has(mes)) { meses.add(mes); continue } // primeira cópia de cada mês fica
      if (f.d >= limite) continue
      await gd(`${GD}/files/${f.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) })
    }
  }

  const nomeArq = (t) => (t || 'Meu livro').replace(/[\\/:*?"<>|\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Meu livro'
  const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  function assinatura (s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return s.length + ':' + h }

  async function copiar (forcar) {
    const proj = projetoId()
    if (forcar && !navigator.onLine) return msg('Sem internet. Tente de novo quando a conexão voltar.')
    if (!st.conectado || !proj || copiando || !navigator.onLine) return
    const { data: { user } } = await sb.auth.getUser()
    if (!user || (st.uid && st.uid !== user.id)) return
    if (!forcar && Date.now() - ((st.ult || {})[proj] || 0) < INTERVALO) return
    const d = M.dados()
    const h = assinatura(JSON.stringify(d))
    if (!forcar && (st.hash || {})[proj] === h) return
    copiando = true
    if (forcar) msg('Copiando…')
    try {
      const { livro } = await M.completo(d) // com as imagens dentro, para o arquivo valer sozinho
      const json = JSON.stringify({ app: 'mesa-de-escrita', versao: 1, em: new Date().toISOString(), livro, ajustes: M.ajustes?.() }, null, 1)
      if (!(await existe(st.raiz))) st.raiz = await pasta('Mesa de escrita')
      st.pastas = st.pastas || {}
      const nome = nomeArq(d.titulo)
      let p = st.pastas[proj]
      if (!(await existe(p))) p = st.pastas[proj] = await pasta(nome, st.raiz)
      else await gd(`${GD}/files/${p}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nome }) })
      await envia(`${nome} ${hoje()}.json`, p, 'application/json', json)
      await envia(`${nome} (texto).md`, p, 'text/markdown', M.textoLivro ? M.textoLivro(d) : '')
      st.ult = Object.assign(st.ult || {}, { [proj]: Date.now() })
      st.hash = Object.assign(st.hash || {}, { [proj]: h })
      st.erro = ''; grava()
      poda(p).catch(() => {})
      if (forcar) msg('Cópia salva no Google Drive.')
    } catch (e) {
      console.warn('drive', e)
      if (st.conectado) { st.erro = 'A última cópia não foi. A Mesa tenta de novo sozinha.'; grava() }
      if (forcar) msg('A cópia não foi. Confira a internet e tente de novo.')
    } finally { copiando = false; desenha() }
  }

  // ---------- tela (Ajustes > Backup) ----------
  const quando = (t) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
  // o andamento aparece no botão tocado e o resultado, na faixa; a cópia automática não avisa nada
  let msg = () => {}
  function desenha () {
    const box = $('drvL')
    if (!box) return
    const proj = projetoId(), ult = (st.ult || {})[proj]
    const texto = st.conectado
      ? `Conectado${st.email ? ' a ' + esc(st.email) : ''}. Uma cópia vai para a pasta <b>Mesa de escrita</b> a cada 10 minutos de escrita: um .json para restaurar e um .md para ler. Guarda uma por dia dos últimos 30 dias e a primeira de cada mês.<br>Última cópia deste projeto: ${ult ? quando(ult) : 'ainda nenhuma'}.`
      : 'Uma cópia automática do livro na sua própria conta do Google, fora da nuvem da Mesa. A Mesa só enxerga os arquivos que ela mesma cria lá.'
    const botoes = st.conectado
      ? `<button class="p" data-drv="copiar">Copiar agora</button>${st.raiz ? '<button data-drv="abrir">Abrir no Drive</button>' : ''}<button data-drv="desconectar">Desconectar</button>`
      : '<button class="p" data-drv="conectar">Conectar Google Drive</button>'
    box.innerHTML = `<div><strong>Google Drive</strong><small class="m">${texto}</small>${st.erro ? `<small class="m" style="color:var(--warn)">${esc(st.erro)}</small>` : ''}</div><div class="row">${botoes}</div>`
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-drv]')
    if (!b) return
    const a = b.dataset.drv
    if (a !== 'abrir') msg = M.resposta(b)
    if (a === 'conectar') conectar()
    else if (a === 'desconectar') desconectar()
    else if (a === 'copiar') copiar(true)
    else if (a === 'abrir') window.open('https://drive.google.com/drive/folders/' + encodeURIComponent((st.pastas || {})[projetoId()] || st.raiz), '_blank', 'noopener')
  })

  // confere no servidor se a conexão ainda vale (outro aparelho pode ter conectado ou desconectado)
  async function confere (uid) {
    if (st.uid && st.uid !== uid) st = {}
    st.uid = uid
    try {
      const j = await api('estado')
      if (j.conectado !== !!st.conectado || j.email !== st.email) { st.conectado = j.conectado; st.email = j.email; if (!j.conectado) token = null; grava(); desenha() }
    } catch (e) {}
  }

  M.driveUI = desenha
  M.driveCopiar = copiar
  return { copiar, confere }
}
