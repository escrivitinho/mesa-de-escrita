# Mesa de escrita

Programa de escrita de romances em português: cenas, fichas com mudanças por livro, por parte e por cena, linha do tempo, cânone (contradições, regras e fios), revisão e metas.

- Front: página única em HTML e JavaScript (`index.html`), empacotada com Vite.
- Login e nuvem: Supabase (tabela `mesa_livros`, com RLS: cada conta só lê os próprios livros). Código em `src/nuvem.js`.
- Mapa astral dos personagens: calculado no aparelho com `astronomy-engine` (`src/mapa-astral.js`), sem serviço externo. A lista de cidades (`src/cidades.js`, IBGE e GeoNames, CC BY 4.0) é gerada por `scripts/gera-cidades.mjs`.
- Funciona sem internet (service worker em `public/sw.js`) e pode ser instalada como app.
- Hospedagem: Vercel. Build `npm run build`, saída `dist`.

O livro fica guardado neste aparelho e na nuvem. Ao abrir em outro aparelho, a versão mais nova é baixada; se os dois lados mudaram, a Mesa pergunta qual manter e baixa a outra como backup.
