// Google Maps em Compêndio › Lugares › Mapa, com a chave da própria pessoa (Ajustes › Google Maps).
// A chave fica em mesa_mapa_chave (RLS, só a própria conta) para valer no computador e no celular; o aparelho guarda uma cópia.
// Regras do Google que mandam no desenho disto: o id do lugar (f.gid) pode ficar no livro para sempre, a posição que veio dele só
// pode ficar guardada 30 dias (por isso mora no aparelho, em PONTOS, e nunca no livro) e não pode aparecer em mapa que não seja o do Google.
const GUARDA = 'mesa-gm-chave', PONTOS = 'mesa-gm-pontos', ESCOLHA = 'mesa-gm-mapa', NOMES = 'mesa-gm-nomes', PRAZO = 29 * 864e5
const API = 'https://places.googleapis.com/v1/'
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
const le = (k) => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }
const grava = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }
const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`

// Erro com frase pronta para a tela
export class ErroG extends Error {}
function explica (st, j) {
  const e = j?.error || {}, m = e.details?.find((d) => d.reason)?.reason || ''
  if (m === 'API_KEY_INVALID' || /API key not valid/i.test(e.message)) return 'O Google não reconheceu essa chave. Copie de novo, inteira, e tente outra vez.'
  if (m === 'API_KEY_HTTP_REFERRER_BLOCKED') return 'A chave está limitada a outros sites. Na página da chave, no Google, libere https://mesa-de-escrita.vercel.app/*.'
  if (m === 'SERVICE_DISABLED' || m === 'API_KEY_SERVICE_BLOCKED') return 'Esta chave não tem a pesquisa de lugares ligada. No Google, ative a “Places API (New)” para ela.'
  if (st === 429 || e.status === 'RESOURCE_EXHAUSTED') return 'O limite de uso do Google acabou por enquanto. Com a chave de teste, ele volta amanhã.'
  if (m === 'BILLING_DISABLED' || /billing/i.test(e.message)) return 'O Google pede uma conta de cobrança para esta chave. Com a chave de teste, não precisa.'
  return 'O Google recusou o pedido. Tente de novo daqui a pouco.'
}

export function iniciaGoogle ({ sb, M, usuario }) {
  let recado = '', ocupado = false, promessa = null, carregada = ''
  const chave = () => { const g = le(GUARDA); return g?.u && g.u === usuario()?.id ? g.c : '' }

  async function pede (cam, op = {}, c = chave()) {
    let r
    try { r = await fetch(API + cam, { ...op, headers: { 'X-Goog-Api-Key': c, 'X-Goog-FieldMask': op.campos, ...(op.body ? { 'Content-Type': 'application/json' } : {}) } }) } catch (e) { throw new ErroG('Não consegui falar com o Google. Confira a internet.') }
    const j = await r.json().catch(() => null)
    if (!r.ok) throw Object.assign(new ErroG(explica(r.status, j)), { st: r.status })
    return j
  }
  // o que passou do prazo sai do aparelho na leitura
  function pontos () {
    const p = le(PONTOS) || {}, n = Object.keys(p).length
    for (const k in p) if (!(Date.now() - p[k][2] < PRAZO)) delete p[k]
    if (Object.keys(p).length !== n) grava(PONTOS, p)
    return p
  }
  const lembra = (id, g) => grava(PONTOS, { ...pontos(), [id]: [...g, Date.now()] })
  const indo = new Map()

  M.gm = {
    chave,
    // a pessoa pode ter a chave e preferir o mapa da Mesa
    ligado: () => !!chave() && le(ESCOLHA) !== 'mesa',
    // o mapa abre limpo, só com os lugares do livro; a pessoa pode ligar os nomes do Google
    nomes: () => le(NOMES) === 1,
    poeNomes (s) { grava(NOMES, s ? 1 : null) },
    escolhe (g) { grava(ESCOLHA, g ? null : 'mesa') },
    async procura (q, perto) {
      const j = await pede('places:searchText', { method: 'POST', campos: 'places.id,places.displayName,places.formattedAddress,places.location', body: JSON.stringify({ textQuery: q, languageCode: 'pt-BR', regionCode: 'BR', pageSize: 6, ...(perto ? { locationBias: { circle: { center: { latitude: perto[0], longitude: perto[1] }, radius: 50000 } } } : {}) }) })
      return (j?.places || []).filter((p) => p.location).map((p) => ({ id: p.id, n: p.displayName?.text || '', e: p.formattedAddress || '', g: [p.location.latitude, p.location.longitude] }))
    },
    lembra,
    guardado: (id) => pontos()[id]?.slice(0, 2) || null,
    onde (id) {
      const g = M.gm.guardado(id); if (g) return Promise.resolve(g)
      if (!indo.has(id)) indo.set(id, pede('places/' + encodeURIComponent(id), { campos: 'location' }).then((j) => { const g = [j.location.latitude, j.location.longitude]; lembra(id, g); return g }).finally(() => indo.delete(id)))
      return indo.get(id)
    },
    // O programa do Google só entra na página quando o mapa é aberto, e só uma vez: outra chave pede recarregar.
    carrega () {
      const c = chave()
      if (carregada && carregada !== c) return Promise.reject(Object.assign(new ErroG('A chave mudou. Recarregue a página para abrir o Google Maps com ela.'), { recarrega: 1 }))
      if (M.gm.recusou) return Promise.reject(new ErroG(M.gm.recusou))
      return promessa ||= new Promise((resolve, reject) => {
        const s = document.createElement('script'), t = setTimeout(() => falha(), 20000)
        const falha = () => { clearTimeout(t); s.remove(); promessa = null; carregada = ''; reject(new ErroG('O Google Maps não abriu. Confira a internet.')) }
        carregada = c
        window.gm_authFailure = () => { M.gm.recusou = 'O Google recusou a chave para o mapa. Confira em Ajustes › Google Maps se ela ainda vale e se a “Maps JavaScript API” está ligada.'; M.gm.aoRecusar?.() }
        window.mesaGmPronto = () => { clearTimeout(t); google.maps.importLibrary('maps').then(resolve, falha) }
        s.onerror = falha; s.async = true
        s.src = 'https://maps.googleapis.com/maps/api/js?' + new URLSearchParams({ key: c, v: 'quarterly', loading: 'async', language: 'pt-BR', region: 'BR', callback: 'mesaGmPronto' })
        document.head.append(s)
      })
    }
  }

  // ---------- Ajustes › Google Maps ----------
  M.gmTela = () => {
    const e = document.getElementById('gmA')
    if (!e) return
    if (!usuario()) { e.innerHTML = '<p class="m">Entre na sua conta para usar o Google Maps.</p>'; return }
    const c = chave(), dig = document.getElementById('gmK')?.value || ''
    e.innerHTML = `<p class="m">Com uma chave do Google, o mapa de Compêndio › Lugares passa a ser o Google Maps: dá para pesquisar um lugar pelo nome e ver por satélite. Sem chave, continua o mapa da Mesa.</p>
    ${c ? `<div class="rg"><div><strong>Chave guardada</strong><small class="lts">Na sua conta, terminada em ${esc(c.slice(-4))}. Vale em todos os seus aparelhos.</small></div><button data-gm="apaga">Apagar a chave</button></div><p class="m iaM" role="status">${esc(recado)}</p><button class="p" data-gm="abre">Abrir o mapa</button>`
    : `<h3 class="sec">Como conseguir a chave</h3><ol class="ial"><li>Abra ${lk('https://console.cloud.google.com/google/maps-hosted/tos', 'a página da chave de teste do Google')} e entre com a sua conta pessoal.</li><li>Leia e aceite os termos. A chave aparece na tela.</li><li>Copie a chave e cole aqui.</li></ol>
      <form id="gmF" class="iae"><label for="gmK">Chave do Google Maps</label><span class="row"><input id="gmK" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required><button class="p"${ocupado ? ' disabled' : ''}>Guardar</button></span></form><p class="m iaM" role="status">${esc(recado)}</p>`}
    <h3 class="sec">Custo e limites</h3><p class="m">A chave de teste não pede cartão e não cobra. Ela aceita 100 aberturas do mapa e 100 pesquisas por dia; passou disso, para até o dia seguinte. O Google a oferece para testes e pode mudar as regras. ${lk('https://developers.google.com/maps/documentation/javascript/demo-key', 'Regras da chave de teste')}.</p>
    <p class="m">Para uso definitivo, o Google pede uma chave ligada a uma conta de cobrança, com uma parte grátis por mês. Se criar uma dessas, limite a chave ao site mesa-de-escrita.vercel.app e ponha um teto de uso. ${lk('https://developers.google.com/maps/billing-and-pricing/pricing', 'Preços do Google')}.</p>
    <h3 class="sec">O que vai para o Google</h3><p class="m">A região do mapa que você olha e o que você pesquisa. Ao pôr um lugar no mapa, a Mesa pesquisa o nome da ficha. O texto do livro e o resto das fichas não vão.</p>`
    const k = document.getElementById('gmK'); if (k) k.value = dig
  }
  const diz = (t) => { recado = t; M.gmTela() }
  document.addEventListener('submit', async (e) => {
    if (e.target.id !== 'gmF') return
    e.preventDefault()
    const c = document.getElementById('gmK').value.trim(), u = usuario()?.id
    if (!c || ocupado || !u) return
    ocupado = true; diz(''); M.ocupa(document.querySelector('#gmF .p'), 'Conferindo…')
    try {
      if (!/^[\w-]{10,200}$/.test(c)) throw new ErroG('Isso não parece uma chave. Ela é uma sequência só de letras, números e traços, sem espaços.')
      await pede('places:searchText', { method: 'POST', campos: 'places.id', body: JSON.stringify({ textQuery: 'Salvador, Bahia', pageSize: 1 }) }, c)
      const { error } = await sb.from('mesa_mapa_chave').upsert({ user_id: u, chave: c, criado_em: new Date().toISOString() })
      if (error) throw new ErroG('A chave vale, mas não consegui guardar. Tente de novo.')
      grava(GUARDA, { u, c }); grava(ESCOLHA, null); if (M.gm.recusou) { M.gm.recusou = ''; carregada = 'recusada' } // o mapa já recusado só volta com a página recarregada
      const k = document.getElementById('gmK'); if (k) k.value = ''
      ocupado = false; diz(''); M.faixa('Chave guardada.')
    } catch (x) { ocupado = false; diz(x instanceof ErroG ? x.message : 'Não deu certo. Tente de novo.') }
  })
  document.addEventListener('click', async (e) => {
    const b = e.target.closest?.('[data-gm]')
    if (!b) return
    if (b.dataset.gm === 'abre') return M.abreMapa()
    if (b.dataset.ok !== '1') { b.dataset.ok = '1'; b.textContent = 'Tocar de novo para apagar'; return }
    M.ocupa(b, 'Apagando…')
    const { error } = await sb.from('mesa_mapa_chave').delete().eq('user_id', usuario()?.id)
    if (error) { diz(''); return M.faixa('Não consegui apagar. Tente de novo.') }
    esquece(); diz(''); M.faixa('Chave apagada da Mesa. Para ela deixar de valer, apague também no Google.')
  })

  function esquece () { for (const k of [GUARDA, PONTOS, ESCOLHA, NOMES]) grava(k, null) }
  // a chave guardada em outro aparelho chega aqui ao entrar; a apagada lá some daqui
  async function confere () {
    const u = usuario()?.id; if (!u) return
    const { data, error } = await sb.from('mesa_mapa_chave').select('chave').maybeSingle()
    if (error || u !== usuario()?.id || (data?.chave || '') === chave()) return
    if (data) grava(GUARDA, { u, c: data.chave }); else esquece()
    M.gmTela()
  }
  return { confere, esquece }
}
