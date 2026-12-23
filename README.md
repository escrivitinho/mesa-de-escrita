# Mesa de escrita

Programa de escrita de romances em português: cenas, fichas com mudanças por livro, por parte e por cena, linha do tempo, cânone (contradições, regras e fios), revisão e metas.

- Front: página única em HTML e JavaScript (`index.html`), empacotada com Vite.
- Login e nuvem: Supabase (tabela `mesa_livros`, com RLS: cada conta só lê os próprios livros). Código em `src/nuvem.js`.
- Fotos das fichas e capas: tabela `mesa_imagens` (RLS, só a própria conta), fora do livro, que guarda só `img:<sha256>`. O aparelho mantém uma cópia temporária das já vistas (IndexedDB). Backup, cópia no Drive e ePub levam as imagens dentro. Código em `src/imagens.js`.
- Mapa astral dos personagens: calculado no aparelho com `astronomy-engine` (`src/mapa-astral.js`), sem serviço externo. A lista de cidades (`src/cidades.js`, IBGE e GeoNames, CC BY 4.0) é gerada por `scripts/gera-cidades.mjs`.
- Mapa de Salvador (Compêndio > Lugares, `src/mapa-salvador.js`): desenhado no aparelho com dados do OpenStreetMap (ODbL, via Overture Maps) guardados em `public/mapa/`, gerados por `scripts/mapa/`. A posição de cada lugar fica em `f.geo`. Ao mudar os dados, aumente `VERSAO_DADOS`.
- Revisão gramatical (Revisão > Gramática e estilo): roda no aparelho, numa tarefa separada, sem IA e sem enviar o texto (`src/gramatica/`). Usa as regras e os dicionários do [LanguageTool](https://languagetool.org) (LGPL 2.1, `public/gramatica/LICENCA.txt`), convertidos por `scripts/gramatica/`, mais regras próprias em `src/gramatica/regras-mesa.js`. Conferência: `node scripts/gramatica/confere.mjs`. Ao mudar arquivos de `public/gramatica/`, aumente `VERSAO_DADOS` em `src/gramatica/liga.js`.
- Estilo (mesma aba, em Escolhas de estilo, `src/estilo.js`): advérbios em -mente que podem sobrar (três casos, em `src/estilo-mente.js`) e palavras repetidas a poucas linhas, sem dicionário e sem rede. As listas de exceção ficam em `src/estilo-palavras.js`. Conferência: `node scripts/estilo-confere.mjs`.
- Feedback (`src/feedback.js`): chamados com texto e prints na tabela `mesa_chamados`. Cada conta vê os próprios; quem está em `mesa_admin` vê todos e marca Concluído (RLS).
- Leitores convidados (Publicar > Leitores, `src/leitores.js`): cada cena publicada é uma cópia em `mesa_publicadas`; o leitor nunca lê `mesa_livros`. A página de leitura (`ler/`, `src/leitor/`) não usa conta: o convite é um token depois do `#` do link, e ela só fala com as funções `mesa_leitor_*` do banco, que conferem o token. Um leitor não recebe comentário de outro (`mesa_leitor_ve`). O comentário fica preso ao id do parágrafo, que `herdaIds` (`src/leitor/texto.js`) mantém quando a cena é editada e publicada de novo.
- Conectar uma IA (Ajustes, `src/ia.js`): a Mesa é um servidor MCP em `/mcp` (`api/ia.js`, rotas em `vercel.json`, ferramentas em `src/conector.js`). A autorização é OAuth com PKCE: a página `conectar/` grava em `mesa_conexoes` um código de uso único ligado a UM projeto, e o banco guarda só o resumo do token. O código só volta para os endereços de `src/ias.js`. A IA lê pelas funções `mesa_ia_*` e nunca grava no livro: cria linhas em `mesa_propostas`, que `prVe` e `prFaz` (`index.html`) mostram e aplicam depois do Aceitar em Revisão > Propostas.
- Manual (botão no menu): texto em `src/manual.js`. Mudou como algo funciona, mude também o assunto dele ali. Projeto de exemplo em `src/exemplo.js`: vira um projeto comum na conta, marcado com `exemplo: 1`, e os avisos que ele mostra são de propósito.
- Registro de atualizações (Seus projetos e Ajustes > Novidades): lista única em `src/registro.js`. Toda mudança visível ganha uma linha ali.
- Funciona sem internet (service worker em `public/sw.js`) e pode ser instalada como app.
- Hospedagem: Vercel. Build `npm run build`, saída `dist`.

O livro fica guardado neste aparelho e na nuvem. Ao abrir em outro aparelho, a versão mais nova é baixada; se os dois lados mudaram, a Mesa pergunta qual manter e baixa a outra como backup.
