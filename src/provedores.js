// Conversa com as APIs do Claude, do ChatGPT e do Gemini, direto do navegador, com a chave da própria pessoa.
// A chave não passa pelo servidor da Mesa. Cada provedor tem o mesmo formato:
//   modelos(chave) → [{ id, nome, max }]
//   pessoa(hist, partes) põe a fala da pessoa no histórico; resultados(hist, lista) põe o que as ferramentas devolveram
//   turno({ chave, modelo, max, sistema, ferramentas, hist, texto, sinal }) → { chamadas, fim, uso }, e guarda a resposta no histórico
// O histórico fica no formato de cada API e só cresce: as respostas voltam inteiras, como vieram, porque levam assinaturas do raciocínio.
const MAX = 32000 // tokens por resposta, contando o raciocínio

export class ErroIA extends Error { constructor (msg, status = 0) { super(msg); this.status = status } }

async function pede (url, o) {
  const r = await fetch(url, o)
  if (r.ok) return r
  let m = ''
  try { const j = await r.json(); m = (Array.isArray(j) ? j[0] : j)?.error?.message || '' } catch (e) {}
  throw new ErroIA(m || 'erro ' + r.status, r.status)
}
async function * eventos (r) {
  const leitor = r.body.pipeThrough(new TextDecoderStream()).getReader()
  let resto = ''
  const dado = (l) => l.startsWith('data:') && l.slice(5).trim()
  try {
    for (;;) {
      const { done, value } = await leitor.read()
      const linhas = (resto + (value || '')).split(/\r?\n/)
      resto = done ? '' : linhas.pop()
      for (const l of linhas) { const d = dado(l); if (d && d !== '[DONE]') yield JSON.parse(d) }
      if (done) return
    }
  } finally { leitor.cancel().catch(() => {}) }
}

// ---------- Claude ----------
let sdk = null
async function claude (chave) {
  const { default: Anthropic } = await (sdk ??= import('@anthropic-ai/sdk').catch((e) => { sdk = null; throw e }))
  return [new Anthropic({ apiKey: chave, dangerouslyAllowBrowser: true }), Anthropic]
}
// modelos em que a própria API troca de modelo quando o filtro de segurança recusa um pedido
const RESERVA = /^claude-(fable-5-[12]|opus-5(-[56])?|sonnet-5-[56])$/
const doClaude = {
  async modelos (chave) {
    const [c] = await claude(chave), l = []
    try {
      for await (const m of c.models.list({ limit: 100 })) l.push({ id: m.id, nome: m.display_name || m.id, max: m.max_tokens || 0 })
    } catch (e) { throw e.status ? new ErroIA(e.error?.error?.message || e.message, e.status) : e }
    return l
  },
  prefere: ['claude-opus-5-6'],
  pessoa (hist, partes) { hist.push({ role: 'user', content: partes.map((text) => ({ type: 'text', text })) }) },
  resultados (hist, l) { hist.push({ role: 'user', content: l.map((r) => ({ type: 'tool_result', tool_use_id: r.id, content: r.texto, ...(r.erro && { is_error: true }) })) }) },
  async turno ({ chave, modelo, max, sistema, ferramentas, hist, texto, sinal }) {
    const [c, Anthropic] = await claude(chave)
    let r
    for (let falhas = 0; ;) {
      let t = ''
      const s = c.beta.messages.stream({
        model: modelo, max_tokens: Math.min(MAX, max || MAX), system: sistema, messages: hist, cache_control: { type: 'ephemeral' },
        tools: ferramentas.map((f) => ({ name: f.name, description: f.description, input_schema: f.inputSchema, eager_input_streaming: true })),
        ...(RESERVA.test(modelo) && { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })
      }, { signal: sinal })
      s.on('text', (d) => texto(t += d))
      try { r = await s.finalMessage(); break } catch (e) {
        if (e instanceof Anthropic.APIUserAbortError || sinal.aborted) throw e
        if (e instanceof Anthropic.APIConnectionError) throw new Error('sem conexão')
        if (e instanceof Anthropic.APIError) throw new ErroIA(e.error?.error?.message || e.message, e.status || 0)
        if (falhas++ >= 2) throw e // argumento ilegível ou conexão caída no meio: pede de novo
        texto('')
      }
    }
    const u = r.usage, uso = { le: u.input_tokens + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0), escreve: u.output_tokens }
    const usos = r.content.filter((b) => b.type === 'tool_use')
    if (r.stop_reason === 'refusal') return { fim: 'recusa', chamadas: [], uso }
    if (usos.length && r.stop_reason !== 'tool_use') return { fim: 'cortada', chamadas: [], uso } // o pedido pode ter vindo pela metade
    hist.push({ role: 'assistant', content: r.content })
    return { fim: { max_tokens: 'cortada', model_context_window_exceeded: 'cheia' }[r.stop_reason] || 'ok', uso, chamadas: usos.map((b) => ({ id: b.id, nome: b.name, args: b.input })) }
  }
}

// ---------- ChatGPT (Responses API) ----------
const OA = 'https://api.openai.com/v1/'
const doGpt = {
  async modelos (chave) {
    const { data } = await (await pede(OA + 'models', { headers: { authorization: 'Bearer ' + chave } })).json()
    return data.filter((m) => /^(gpt-([5-9]|\d\d)|o\d)/.test(m.id) && !/audio|realtime|image|search|transcribe|tts|codex|deep-research|chat-latest|\d{4}-\d\d-\d\d/.test(m.id))
      .sort((a, b) => b.created - a.created).map((m) => ({ id: m.id, nome: m.id, max: 0 }))
  },
  prefere: ['gpt-6.3-astra', 'gpt-6.1-terra'],
  pessoa (hist, partes) { hist.push({ role: 'user', content: partes.map((text) => ({ type: 'input_text', text })) }) },
  resultados (hist, l) { for (const r of l) hist.push({ type: 'function_call_output', call_id: r.id, output: r.erro ? 'Erro: ' + r.texto : r.texto }) },
  async turno ({ chave, modelo, sistema, ferramentas, hist, texto, sinal }) {
    const r = await pede(OA + 'responses', {
      method: 'POST', signal: sinal, headers: { authorization: 'Bearer ' + chave, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: modelo, instructions: sistema, input: hist, stream: true, store: false, include: ['reasoning.encrypted_content'], max_output_tokens: MAX,
        tools: ferramentas.map((f) => ({ type: 'function', name: f.name, description: f.description, parameters: f.inputSchema, strict: false }))
      })
    })
    let t = '', fim = null
    for await (const e of eventos(r)) {
      if (e.type === 'response.output_text.delta') texto(t += e.delta)
      else if (e.type === 'response.completed' || e.type === 'response.incomplete') fim = e.response
      else if (e.type === 'response.failed') throw new ErroIA(e.response?.error?.message || 'a resposta falhou')
      else if (e.type === 'error') throw new ErroIA(e.message || e.error?.message || 'a resposta falhou')
    }
    if (!fim) throw new ErroIA('a resposta parou no meio')
    const uso = { le: fim.usage?.input_tokens || 0, escreve: fim.usage?.output_tokens || 0 }
    if (fim.status === 'incomplete') return { fim: fim.incomplete_details?.reason === 'content_filter' ? 'recusa' : 'cortada', chamadas: [], uso }
    hist.push(...fim.output)
    if (!t) { const n = fim.output.flatMap((o) => o.content || []).filter((c) => c.type === 'refusal').map((c) => c.refusal).join('\n'); if (n) texto(n) }
    return { fim: 'ok', uso, chamadas: fim.output.filter((o) => o.type === 'function_call').map((o) => ({ id: o.call_id, nome: o.name, args: le(o.arguments) })) }
  }
}
const le = (s) => { try { return JSON.parse(s || '{}') } catch (e) { return null } }

// ---------- Gemini ----------
const GM = 'https://generativelanguage.googleapis.com/v1beta/'
const doGemini = {
  async modelos (chave) {
    const { models = [] } = await (await pede(GM + 'models?pageSize=1000', { headers: { 'x-goog-api-key': chave } })).json()
    return models.filter((m) => /^models\/gemini-/.test(m.name) && m.supportedGenerationMethods?.includes('generateContent') && !/image|tts|audio|live|embedding|robotics|computer-use/.test(m.name))
      .map((m) => ({ id: m.name.slice(7), nome: m.displayName || m.name.slice(7), max: m.outputTokenLimit || 0 })).reverse()
  },
  prefere: ['gemini-3.8-flash'],
  pessoa (hist, partes) { hist.push({ role: 'user', parts: partes.map((text) => ({ text })) }) },
  resultados (hist, l) { hist.push({ role: 'user', parts: l.map((r) => ({ functionResponse: { ...(r.idApi && { id: r.idApi }), name: r.nome, response: r.erro ? { error: r.texto } : { result: r.texto } } })) }) },
  async turno ({ chave, modelo, max, sistema, ferramentas, hist, texto, sinal }) {
    const r = await pede(`${GM}models/${encodeURIComponent(modelo)}:streamGenerateContent?alt=sse`, {
      method: 'POST', signal: sinal, headers: { 'x-goog-api-key': chave, 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sistema }] }, contents: hist, generationConfig: { maxOutputTokens: Math.min(MAX, max || MAX) },
        tools: [{ functionDeclarations: ferramentas.map((f) => ({ name: f.name, description: f.description, parametersJsonSchema: f.inputSchema })) }]
      })
    })
    const parts = []
    let t = '', motivo = '', uso = { le: 0, escreve: 0 }
    for await (const e of eventos(r)) {
      if (e.error) throw new ErroIA(e.error.message, e.error.code)
      const c = e.candidates?.[0]
      for (const p of c?.content?.parts || []) { parts.push(p); if (p.text && !p.thought) texto(t += p.text) }
      motivo = c?.finishReason || (e.promptFeedback?.blockReason ? 'SAFETY' : motivo)
      if (e.usageMetadata) uso = { le: e.usageMetadata.promptTokenCount || 0, escreve: (e.usageMetadata.candidatesTokenCount || 0) + (e.usageMetadata.thoughtsTokenCount || 0) }
    }
    if (motivo === 'MAX_TOKENS') return { fim: 'cortada', chamadas: [], uso }
    if (motivo === 'MALFORMED_FUNCTION_CALL' || motivo === 'UNEXPECTED_TOOL_CALL') throw new ErroIA('a IA se atrapalhou ao usar uma ferramenta da Mesa')
    if (!motivo) throw new ErroIA('a resposta parou no meio')
    if (motivo !== 'STOP') return { fim: 'recusa', chamadas: [], uso }
    if (!parts.length) throw new ErroIA('a resposta veio vazia')
    hist.push({ role: 'model', parts })
    return { fim: 'ok', uso, chamadas: parts.filter((p) => p.functionCall).map(({ functionCall: f }, i) => ({ id: f.id || String(i), idApi: f.id, nome: f.name, args: f.args || {} })) }
  }
}

export const PROVEDORES = { claude: doClaude, chatgpt: doGpt, gemini: doGemini }

export function explica (e, nome) {
  const s = e.status || 0, m = String(e.message || ''), det = m && !/^erro \d+$/.test(m) ? ` O serviço respondeu: “${m.slice(0, 240)}”` : ''
  if (s === 401 || /api key not valid|API_KEY_INVALID/i.test(m)) return `${nome} não reconheceu a chave. Confira se copiou inteira ou crie outra.`
  if (s === 402 || /credit balance|insufficient_quota|exceeded your current quota|billing/i.test(m)) return `A conta da API do ${nome} está sem saldo ou sem cota.${det}`
  if (s === 403) return `Essa chave não tem permissão para isso.${det}`
  if (s === 404) return `Esse modelo não está disponível para a sua chave. Escolha outro em Ajustes.${det}`
  if (s === 429) return `Muitos pedidos em pouco tempo para a sua conta do ${nome}. Espere um minuto e tente de novo.${det}`
  if (s >= 500) return `O serviço do ${nome} está com problema agora. Tente de novo em alguns minutos.`
  if (e instanceof ErroIA) return `Não deu certo.${det}`
  return `Não consegui falar com o ${nome}. Confira a internet e tente de novo.`
}
