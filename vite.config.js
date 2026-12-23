import { defineConfig } from 'vite'

// Versão publicada: o commit que a Vercel está montando. Vai para dentro do app e para /versao.json,
// que o app consulta para saber se saiu versão nova (src/nuvem.js, "atualizar sozinho").
const VERSAO = process.env.VERCEL_GIT_COMMIT_SHA || ''

export default defineConfig({
  define: { __VERSAO__: JSON.stringify(VERSAO) },
  // três páginas: a Mesa, a leitura dos convidados (/ler/) e a autorização de uma IA (/conectar/)
  build: { rollupOptions: { input: ['index.html', 'ler/index.html', 'conectar/index.html'] } },
  plugins: [{
    name: 'versao-json',
    generateBundle () { this.emitFile({ type: 'asset', fileName: 'versao.json', source: JSON.stringify({ versao: VERSAO }) }) }
  }]
})
