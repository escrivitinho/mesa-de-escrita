// As IAs que a Mesa aceita conectar e o endereço para onde cada uma recebe a autorização. Usado pela tela, por /conectar/ e por api/ia.js.
// O código de autorização só volta para estes endereços; é isso que impede outro site de se passar por uma delas.
export const IAS = {
  claude: { nome: 'Claude', volta: /^https:\/\/claude\.(ai|com)\/api\/mcp\/auth_callback$/ },
  chatgpt: { nome: 'ChatGPT', volta: /^https:\/\/chatgpt\.com\/(connector_platform_oauth_redirect|connector\/oauth\/[\w-]{1,200})$/ },
  gemini: { nome: 'Gemini', volta: /^https:\/\/oauth-redirect(-sandbox)?\.googleusercontent\.com\/r\/user_bound_custom-mcp-[\w.-]{1,300}$/ }
}
export const iaDe = (volta) => Object.keys(IAS).find((k) => IAS[k].volta.test(volta || '')) || ''
