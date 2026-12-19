// Cópia do livro no Google Drive da própria pessoa.
//
// O navegador nunca vê o segredo do Google nem o refresh token. Fluxo:
// 1. "Conectar": o navegador abre o consentimento do Google (Google Identity Services, código em popup)
//    e manda o código para cá. Aqui ele vira refresh token, que é cifrado (AES-256-GCM, chave só na Vercel)
//    e guardado na tabela mesa_drive, com o login da própria pessoa (RLS: cada conta só vê a sua linha).
// 2. "token": quando a Mesa vai copiar, pede aqui um access token de 1 hora e envia os arquivos direto ao Drive.
// 3. "desconectar": revoga a permissão no Google e apaga a linha.
//
// Variáveis na Vercel: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, MESA_DRIVE_CHAVE (32 bytes em base64).
import crypto from 'node:crypto'

const URL_SB = 'https://uhbfvodsujwuvlbypvrl.supabase.co'
const CHAVE_SB = 'sb_publishable_4VfUJjBuCKgNk1Pq2oRBQg_5bZhQBLO'
const ESCOPO = 'https://www.googleapis.com/auth/drive.file'

const env = (k) => (process.env[k] || '').trim()

function cifra (txt) {
  const k = Buffer.from(env('MESA_DRIVE_CHAVE'), 'base64')
  const iv = crypto.randomBytes(12)
  const c = crypto.createCipheriv('aes-256-gcm', k, iv)
  const x = Buffer.concat([c.update(txt, 'utf8'), c.final()])
  return [iv, c.getAuthTag(), x].map((b) => b.toString('base64')).join('.')
}
function decifra (s) {
  const k = Buffer.from(env('MESA_DRIVE_CHAVE'), 'base64')
  const [iv, tag, x] = s.split('.').map((p) => Buffer.from(p, 'base64'))
  const d = crypto.createDecipheriv('aes-256-gcm', k, iv)
  d.setAuthTag(tag)
  return Buffer.concat([d.update(x), d.final()]).toString('utf8')
}

async function sb (jwt, caminho, init = {}) {
  return fetch(URL_SB + caminho, { ...init, headers: { apikey: CHAVE_SB, Authorization: 'Bearer ' + jwt, 'Content-Type': 'application/json', ...(init.headers || {}) } })
}
async function quem (jwt) {
  if (!jwt) return null
  const r = await sb(jwt, '/auth/v1/user')
  if (!r.ok) return null
  return r.json()
}
async function linha (jwt) {
  const r = await sb(jwt, '/rest/v1/mesa_drive?select=email,token_cifrado,conectado_em&limit=1')
  if (!r.ok) throw new Error('supabase ' + r.status)
  return (await r.json())[0] || null
}
async function google (params) {
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: env('GOOGLE_CLIENT_ID'), client_secret: env('GOOGLE_CLIENT_SECRET'), ...params }) })
  return { ok: r.ok, j: await r.json().catch(() => ({})) }
}
const revoga = (t) => fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(t), { method: 'POST' }).catch(() => {})
function emailDoIdToken (t) {
  try { return JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).email || '' } catch (e) { return '' }
}

export default async function handler (req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ erro: 'metodo' })
  const pronto = env('GOOGLE_CLIENT_ID') && env('GOOGLE_CLIENT_SECRET') && env('MESA_DRIVE_CHAVE')
  const corpo = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  const acao = corpo.acao

  if (acao === 'config') return res.json({ pronto: !!pronto, client_id: env('GOOGLE_CLIENT_ID') })
  if (!pronto) return res.status(503).json({ erro: 'nao_configurado' })

  const jwt = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  const u = await quem(jwt)
  if (!u?.id) return res.status(401).json({ erro: 'login' })

  try {
    if (acao === 'estado') {
      const l = await linha(jwt)
      return res.json({ conectado: !!l, email: l?.email || '', desde: l?.conectado_em || null })
    }

    if (acao === 'conectar') {
      if (!corpo.code) return res.status(400).json({ erro: 'code' })
      const { ok, j } = await google({ code: corpo.code, grant_type: 'authorization_code', redirect_uri: 'postmessage' })
      if (!ok) return res.status(400).json({ erro: 'google', detalhe: j.error || '' })
      if (!(j.scope || '').split(' ').includes(ESCOPO)) {
        revoga(j.access_token)
        return res.status(400).json({ erro: 'sem_permissao' })
      }
      if (!j.refresh_token) {
        // O Google só entrega o refresh token no primeiro consentimento. Revoga para o próximo "Conectar" pedir de novo.
        await revoga(j.access_token)
        return res.status(409).json({ erro: 'tente_de_novo' })
      }
      const email = emailDoIdToken(j.id_token || '')
      const r = await sb(jwt, '/rest/v1/mesa_drive?on_conflict=user_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ user_id: u.id, email, token_cifrado: cifra(j.refresh_token), conectado_em: new Date().toISOString() })
      })
      if (!r.ok) { await revoga(j.refresh_token); throw new Error('gravar ' + r.status + ' ' + await r.text()) }
      return res.json({ conectado: true, email, access_token: j.access_token, expira: Date.now() + (j.expires_in - 120) * 1000 })
    }

    if (acao === 'token') {
      const l = await linha(jwt)
      if (!l) return res.status(410).json({ erro: 'desconectado' })
      const { ok, j } = await google({ refresh_token: decifra(l.token_cifrado), grant_type: 'refresh_token' })
      if (!ok) {
        if (j.error === 'invalid_grant') { // a pessoa tirou a permissão no Google
          await sb(jwt, '/rest/v1/mesa_drive?user_id=eq.' + u.id, { method: 'DELETE' })
          return res.status(410).json({ erro: 'desconectado' })
        }
        return res.status(502).json({ erro: 'google', detalhe: j.error || '' })
      }
      return res.json({ access_token: j.access_token, expira: Date.now() + (j.expires_in - 120) * 1000, email: l.email })
    }

    if (acao === 'desconectar') {
      const l = await linha(jwt)
      if (l) { try { await revoga(decifra(l.token_cifrado)) } catch (e) {} }
      await sb(jwt, '/rest/v1/mesa_drive?user_id=eq.' + u.id, { method: 'DELETE' })
      return res.json({ conectado: false })
    }

    return res.status(400).json({ erro: 'acao' })
  } catch (e) {
    console.error(e)
    return res.status(500).json({ erro: 'interno' })
  }
}
