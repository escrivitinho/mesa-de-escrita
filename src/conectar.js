// Página /conectar/: a pessoa escolhe o projeto que a IA vai poder ler e permite. O resto do caminho está em api/ia.js.
import { createClient } from '@supabase/supabase-js'
import { IAS, iaDe } from './ias.js'

const sb = createClient('https://uhbfvodsujwuvlbypvrl.supabase.co', 'sb_publishable_4VfUJjBuCKgNk1Pq2oRBQg_5bZhQBLO', { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'mesa-sessao' } })
const q = new URLSearchParams(location.search), tela = document.getElementById('tela')
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
const volta = q.get('redirect_uri')
const ia = iaDe(volta), nome = IAS[ia]?.nome
const vale = ia && q.get('client_id') === 'mesa-' + ia && q.get('response_type') === 'code' && q.get('code_challenge_method') === 'S256' && /^[\w-]{43}$/.test(q.get('code_challenge') || '')

function sai (campos) {
  const u = new URL(volta)
  for (const k in campos) u.searchParams.set(k, campos[k])
  u.searchParams.set('iss', location.origin)
  if (q.has('state')) u.searchParams.set('state', q.get('state'))
  location.replace(u)
}
async function abre () {
  if (window.top !== window.self) { tela.innerHTML = '<p>Abra esta página direto no navegador.</p>'; return }
  if (!vale) { tela.innerHTML = '<h1>Conectar uma IA</h1><p>Esta página se abre sozinha quando você liga a Mesa a uma IA. O endereço e o passo a passo estão na Mesa, em Ajustes › Conectar uma IA.</p><p><a class="bt p" href="/">Abrir a Mesa</a></p>'; return }
  const { data: { session } } = await sb.auth.getSession()
  if (!session) {
    tela.innerHTML = '<h1>Entre na Mesa primeiro</h1><p>Abra a Mesa neste mesmo navegador, entre na sua conta e volte para esta aba.</p><div class="b"><a class="bt p" href="/" target="_blank">Abrir a Mesa</a><button id="de">Já entrei</button></div>'
    document.getElementById('de').onclick = () => location.reload()
    return
  }
  const { data, error } = await sb.from('mesa_livros').select('id,titulo').is('apagado_em', null)
  if (error) { tela.innerHTML = '<h1>Não consegui abrir seus projetos</h1><p>Confira a internet e tente de novo.</p><button id="de" class="p">Tentar de novo</button>'; document.getElementById('de').onclick = () => location.reload(); return }
  if (!data.length) { tela.innerHTML = '<h1>Nenhum projeto ainda</h1><p>Crie um projeto na Mesa e conecte de novo.</p><a class="bt p" href="/">Abrir a Mesa</a>'; return }
  data.sort((a, b) => (a.titulo || '').localeCompare(b.titulo || '', 'pt-BR', { numeric: true, sensitivity: 'base' }))
  tela.innerHTML = `<h1>Conectar o ${nome} à Mesa</h1><p class="m">Conta ${esc(session.user.email)}</p>
  <ul><li>O ${nome} vai ler um projeto só: textos, fichas e plano. O que ele ler segue as regras de privacidade da sua conta no ${nome}.</li><li>Ele propõe mudanças, e nada entra no livro sem você aceitar.</li><li>Você pode desligar quando quiser, em Ajustes › Conectar uma IA.</li></ul>
  <form id="f"><fieldset><legend>Qual projeto?</legend>${data.map((l) => `<label><input type="radio" name="l" value="${esc(l.id)}" required>${esc(l.titulo || 'Sem título')}</label>`).join('')}</fieldset><p id="m" role="alert"></p><div class="b"><button class="p">Permitir</button><button type="button" id="nao">Cancelar</button></div></form>`
  document.getElementById('nao').onclick = () => sai({ error: 'access_denied' })
  document.getElementById('f').onsubmit = async (e) => {
    e.preventDefault()
    const b = e.target.querySelector('.p'), livro = new FormData(e.target).get('l')
    b.disabled = true
    const codigo = hex(crypto.getRandomValues(new Uint8Array(32)))
    const { error } = await sb.from('mesa_conexoes').insert({ livro_id: livro, codigo_hash: hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codigo))), desafio: q.get('code_challenge'), volta })
    if (error) { console.warn(error); b.disabled = false; document.getElementById('m').textContent = 'Não deu certo. Confira a internet e tente de novo.'; return }
    sai({ code: codigo })
  }
}
abre()
