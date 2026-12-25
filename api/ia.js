// Conector de IA (Claude, ChatGPT, Gemini): servidor MCP em /mcp e a autorização dele (OAuth 2.1 com PKCE). Rotas em vercel.json.
//
// 1. A IA recebe 401 em /mcp, lê os /.well-known e manda a pessoa para /conectar/.
// 2. Em /conectar/ (src/conectar.js), com a conta da Mesa aberta, ela escolhe UM projeto e permite. Isso grava uma linha em
//    mesa_conexoes com o resumo (sha-256) de um código de uso único.
// 3. Aqui, /oauth/token troca o código pelo token. O banco guarda só o resumo dele.
// 4. Em cada chamada o banco confere o token e devolve só aquele projeto (funções mesa_ia_*). Esta função não tem
//    chave de administrador: sem token válido ela não lê nada, e com ele só lê o projeto e cria propostas.
import { IAS, iaDe } from '../src/ias.js'
import { FERRAMENTAS, INSTRUCOES, Erro, usa, confere } from '../src/conector.js'

const BASE = process.env.MESA_BASE || 'https://mesa-de-escrita.vercel.app'
const URL_SB = process.env.MESA_SB || 'https://uhbfvodsujwuvlbypvrl.supabase.co'
const CHAVE_SB = 'sb_publishable_4VfUJjBuCKgNk1Pq2oRBQg_5bZhQBLO'
const VERSOES = ['2025-11-25', '2025-06-18', '2025-03-26']

async function rpc (fn, args) {
  const r = await fetch(`${URL_SB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: CHAVE_SB, 'Content-Type': 'application/json' }, body: JSON.stringify(args) })
  if (!r.ok) { const j = await r.json().catch(() => ({})); if (j.code === 'P0001') throw new Erro(j.message); throw new Error(`${fn} ${r.status} ${j.code || ''}`) }
  return r.json()
}

const rotas = {
  recurso: (req, res) => res.json({ resource: BASE + '/mcp', authorization_servers: [BASE], bearer_methods_supported: ['header'], scopes_supported: ['projeto'], resource_name: 'Mesa de escrita' }),
  servidor: (req, res) => res.json({ issuer: BASE, authorization_response_iss_parameter_supported: true, authorization_endpoint: BASE + '/conectar/', token_endpoint: BASE + '/oauth/token', registration_endpoint: BASE + '/oauth/registrar', response_types_supported: ['code'], grant_types_supported: ['authorization_code'], code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none'], scopes_supported: ['projeto'] }),
  // Não guarda nada: o cliente é a própria IA, reconhecida pelo endereço de volta. Quem prova a posse do código é o PKCE, sem segredo.
  registrar (req, res) {
    if (req.method !== 'POST') return res.status(405).end()
    const v = req.body?.redirect_uris, ia = Array.isArray(v) && iaDe(v[0])
    if (!ia || !v.every((u) => iaDe(u) === ia)) { console.warn('volta recusada', JSON.stringify(v)?.slice(0, 500)); return res.status(400).json({ error: 'invalid_redirect_uri' }) }
    res.status(201).json({ client_id: 'mesa-' + ia, client_name: IAS[ia].nome, client_id_issued_at: Math.floor(Date.now() / 1000), redirect_uris: v, grant_types: ['authorization_code'], response_types: ['code'], token_endpoint_auth_method: 'none' })
  },
  async token (req, res) {
    if (req.method !== 'POST') return res.status(405).end()
    const b = req.body || {}
    if (b.grant_type !== 'authorization_code') return res.status(400).json({ error: b.grant_type === 'refresh_token' ? 'invalid_grant' : 'unsupported_grant_type' })
    const t = typeof b.code === 'string' && typeof b.code_verifier === 'string' && iaDe(b.redirect_uri) && await rpc('mesa_ia_troca', { p_codigo: b.code, p_verificador: b.code_verifier, p_volta: String(b.redirect_uri || '') })
    if (!t) return res.status(400).json({ error: 'invalid_grant' })
    res.json({ access_token: t, token_type: 'Bearer', expires_in: 365 * 86400, scope: 'projeto' })
  },
  async mcp (req, res) {
    const nega = () => res.status(401).setHeader('WWW-Authenticate', `Bearer resource_metadata="${BASE}/.well-known/oauth-protected-resource/mcp", scope="projeto"`).json({ error: 'invalid_token' })
    const token = /^Bearer (\S{20,200})$/i.exec(req.headers.authorization || '')?.[1]
    if (!token || !await rpc('mesa_ia_vale', { p_token: token })) return nega()
    if (req.method !== 'POST') return res.status(405).setHeader('Allow', 'POST').end()
    const m = req.body
    if (!m || typeof m !== 'object' || Array.isArray(m) || m.jsonrpc !== '2.0') return res.status(400).json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Pedido inválido' } })
    if (m.id === undefined || m.id === null || !m.method) return res.status(202).end() // aviso, sem resposta
    const ok = (result) => res.json({ jsonrpc: '2.0', id: m.id, result })
    const erro = (code, message) => res.json({ jsonrpc: '2.0', id: m.id, error: { code, message } })
    if (m.method === 'initialize') return ok({ protocolVersion: VERSOES.includes(m.params?.protocolVersion) ? m.params.protocolVersion : VERSOES[0], capabilities: { tools: {} }, serverInfo: { name: 'mesa-de-escrita', title: 'Mesa de escrita', version: '1.0.0', icons: [{ src: BASE + '/icone-luminaria-v2-192.png', mimeType: 'image/png', sizes: ['192x192'] }] }, instructions: INSTRUCOES })
    if (m.method === 'ping') return ok({})
    if (m.method === 'tools/list') return ok({ tools: FERRAMENTAS })
    if (m.method !== 'tools/call') return erro(-32601, 'Método desconhecido')
    const f = FERRAMENTAS.find((x) => x.name === m.params?.name), a = m.params?.arguments || {}
    if (!f) return erro(-32602, 'Ferramenta desconhecida')
    try {
      confere(f.inputSchema, a)
      const livro = await rpc('mesa_ia_livro', { p_token: token })
      if (!livro) return nega()
      const text = await usa(f.name, a, livro, {
        propoe: (l) => rpc('mesa_ia_propoe_varias', { p_token: token, p_itens: l }),
        lista: () => rpc('mesa_ia_lista', { p_token: token }),
        anotacoes: (id) => rpc('mesa_ia_anotacoes', { p_token: token, p_id: id ?? null }),
        analises: (id) => rpc('mesa_ia_analises', { p_token: token, p_id: id ?? null }),
        analiseCria: (tipo, l) => rpc('mesa_ia_analise_cria', { p_token: token, p_tipo: tipo, p_livro: l }),
        analiseLidas: (id, l) => rpc('mesa_ia_analise_lidas', { p_token: token, p_id: id, p_lidas: l }),
        analiseAnota: (id, l, fora) => rpc('mesa_ia_analise_anota', { p_token: token, p_id: id, p_pontos: l, p_retirar: fora }),
        analiseConclui: (id, p) => rpc('mesa_ia_analise_conclui', { p_token: token, p_id: id, p_parecer: p }),
        retira: (id) => rpc('mesa_ia_retira', { p_token: token, p_id: id })
      })
      return ok({ content: [{ type: 'text', text }] })
    } catch (e) {
      if (!(e instanceof Erro)) console.error(e)
      return ok({ isError: true, content: [{ type: 'text', text: e instanceof Erro ? e.message : 'A Mesa não respondeu. Tente de novo em instantes.' }] })
    }
  }
}

export default async function handler (req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const r = Object.hasOwn(rotas, req.query.r || '') && rotas[req.query.r]
  if (!r) return res.status(404).end()
  try { return await r(req, res) } catch (e) { console.error(e); return res.status(503).json({ error: 'temporarily_unavailable' }) }
}
