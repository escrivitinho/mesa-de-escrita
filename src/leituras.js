// As três leituras da análise editorial (Publicar › Análise editorial): o que cada uma procura e o roteiro que a IA recebe em comecar_analise.
// Usado pelo conector (src/conector.js) e pela tela (src/analise.js). O parecer é opinião: fica em mesa_analises, fora do livro, e nunca o altera.
import { limpa } from './gramatica/texto.js'

export const LEITURAS = {
  beta: {
    id: 'leitor_beta', nome: 'Leitor beta',
    faz: 'Lê na ordem, sem ver fichas nem plano, como quem comprou o livro. Aponta furos, trechos confusos, onde o interesse cai e o que não convenceu.',
    cats: { furo: 'Furo', confusao: 'Confusão', interesse: 'Interesse', personagem: 'Personagem', credibilidade: 'Não convenceu', final: 'Final' }
  },
  editor: {
    id: 'editor_senior', nome: 'Editor sênior',
    faz: 'Avalia estrutura, arcos, ponto de vista, ritmo, diálogo e prosa, e diz o que cortar, mover ou reescrever, por ordem de importância.',
    cats: { estrutura: 'Estrutura', trama: 'Trama', personagem: 'Personagem', ponto_de_vista: 'Ponto de vista', ritmo: 'Ritmo', dialogo: 'Diálogo', prosa: 'Prosa', mundo: 'Mundo', tema: 'Tema', abertura: 'Abertura', final: 'Final' }
  },
  final: {
    id: 'preparacao_final', nome: 'Preparação final',
    faz: 'Confere continuidade, padronização, fatos do mundo real, direitos e riscos, e o que falta preencher para o livro sair.',
    cats: { continuidade: 'Continuidade', fio_aberto: 'Fio aberto', padronizacao: 'Padronização', fato: 'Fato a conferir', direitos: 'Direitos e riscos', publicacao: 'Falta para publicar' }
  }
}
export const GRAVES = { grave: 'Grave', importante: 'Importante', detalhe: 'Detalhe' }
export const VEREDITOS = { pronto: 'Pronto para publicar', quase: 'Quase pronto', nao: 'Ainda não está pronto' }

const palavras = (t) => (String(t || '').match(/[\p{L}\p{N}]+/gu) || []).length
export const temTexto = (c) => !!String(c.txt || '').trim()
const doLivro = (D, c) => D.livros?.length ? (D.livros.find((l) => l.id === c.lv) || D.livros[0]).id : ''
// As cenas de um livro que têm texto, na ordem de leitura. livro = id do livro da série, ou ''.
export const cenasDe = (D, livro) => (D.cenas || []).filter((c) => temTexto(c) && doLivro(D, c) === (livro || ''))
export function situacao (D, livro) {
  const l = (D.cenas || []).filter((c) => doLivro(D, c) === (livro || '')), com = l.filter(temTexto)
  return { cenas: com.length, palavras: com.reduce((n, c) => n + palavras(limpa(c.txt).t), 0), vazias: l.length - com.length, abertas: com.filter((c) => c.st !== 'ok').length }
}

const plana = (t) => t.replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/\s/g, ' ')
// Onde o trecho está no texto da cena, aceitando que venha sem as marcas da Mesa e com outras aspas. Devolve [começo, fim] ou null.
export function acha (txt, trecho) {
  const bruto = String(txt || ''), i = bruto.indexOf(trecho)
  if (trecho && i >= 0) return [i, i + trecho.length]
  // espaços seguidos e quebras valem um espaço só, dos dois lados
  const junta = (x) => { let t = '', m = []; for (let k = 0; k < x.t.length; k++) { const c = plana(x.t[k]); if (c === ' ' && (!t || t.endsWith(' '))) continue; t += c; m.push(x.m[k]) } return { t, m } }
  const inteiro = bruto.split('\n').reduce((o, l) => { const x = limpa(l); for (let k = 0; k < x.t.length; k++) { o.t += x.t[k]; o.m.push(o.n + x.m[k]) } o.t += '\n'; o.m.push(o.n + l.length); o.n += l.length + 1; return o }, { t: '', m: [], n: 0 })
  const a = junta(inteiro), q = junta({ t: String(trecho).split('\n').map((l) => limpa(l).t).join('\n'), m: [] }).t.trim()
  if (!q) return null
  const p = a.t.indexOf(q)
  return p < 0 ? null : [a.m[p], a.m[p + q.length - 1] + 1]
}
export const semMarcas = (t) => String(t || '').split('\n').map((l) => limpa(l).t).join('\n')
// O que o leitor beta recebe: o texto sem as perguntas dos fios, as anotações e os destaques, que são de quem escreve.
export const semBastidor = (t) => String(t || '').replace(/(?<===)\[#\w+\]/g, '').replace(/==(.+?)==/g, '$1').replace(/[ \t]?\[[?!][^\]\n]*\]/g, '')

const COMUM = `COMO REGISTRAR
- Leia com ler_cenas, sempre com o número desta análise. É assim que a Mesa sabe o que foi lido. Leia todas as cenas da lista, na ordem, até o fim de cada parte. Se a leitura for interrompida, comecar_analise com os mesmos dados continua de onde parou.
- Anote com anotar_analise enquanto lê, a cada poucos capítulos. Não deixe para o fim.
- Cada ponto tem um problema só, a explicação do efeito que ele causa e o lugar: cena e trecho copiado do texto. Contradição precisa dos dois trechos. A Mesa confere cada trecho e devolve o que não encontrar.
- Se o mesmo problema se repete, faça um ponto só, com até seis exemplos.
- Antes de acusar um furo ou uma ausência, procure com buscar. Se uma cena posterior resolver um ponto já anotado, retire o ponto com retirar.
- Gravidade: grave é o que compromete a história ou impede a publicação; importante é o que um leitor atento nota e enfraquece o livro; detalhe é o resto. Não infle: se tudo é grave, nada é.
- Na sugestão, diga o caminho e dê ao menos uma saída concreta. Não reescreva a cena. Se houver mais de uma saída boa, dê as opções e o que se perde em cada uma.
- Seja franco e específico. Nada de elogio de cortesia nem de conselho que serviria para qualquer livro. Se algo funciona, diga o quê e por quê, em fortes, para não ser estragado na revisão. Não invente problema para encher a lista.
- Separe defeito de gosto. Escolha de estilo clara e constante não é erro. Fala coloquial e regional é de propósito.
- Não crie propostas de mudança agora. Isto é um parecer: a pessoa decide depois o que quer mexer.
- No fim, use concluir_analise. Se não leu tudo, diga ali o que ficou de fora e por quê. Nunca afirme que leu o que não leu.
- Depois, na conversa, resuma em até dez linhas: o veredito, os três pontos que mais importam e por onde começar.`

const ROTEIRO = {
  beta: `VOCÊ É UM LEITOR BETA
Você gosta de ler, comprou este livro e não conhece quem escreveu. Leia uma vez, do começo ao fim, e conte com honestidade o que aconteceu com você durante a leitura.
Não consulte ver_livro, fichas, plano, anotações nem propostas: um leitor não tem nada disso, e saber o que o autor quis dizer esconde o que não está no texto. Use buscar só para conferir algo que você já leu.
Procure:
- Furo: algo impossível, contraditório ou sem explicação; personagem que sabe o que não podia saber; solução que cai do céu; regra do mundo que muda quando convém; pergunta que o livro abre e esquece.
- Confusão: onde você releu, não soube quem falava, onde estava ou quanto tempo passou, ou confundiu dois personagens.
- Interesse: onde você pularia páginas ou largaria o livro, e onde não conseguiria parar. Diga em que ponto a história de fato pegou.
- Personagem: com quem você se importou, com quem devia se importar e não conseguiu, quem agiu só porque a trama precisava.
- Não convenceu: reação, fala ou coincidência em que você deixou de acreditar.
- Final: se pagou o que o começo prometeu, se a virada era previsível (e desde qual cena você já sabia) ou se veio sem preparo.
Anote conforme lê, com o que você sabia até ali. Uma dúvida que o livro resolve depois só fica se atrapalhou a leitura; nesse caso, diga onde ela se resolve.
Fale como leitor: "aqui eu me perdi", não termos técnicos. No parecer, conte a experiência inteira e diga se recomendaria o livro, para quem e por quê.`,
  editor: `VOCÊ É UM EDITOR SÊNIOR DE FICÇÃO
Alguém vai decidir com o seu parecer se este original está pronto e o que precisa mudar. Leia primeiro ver_livro, ler_plano e as fichas principais, para conhecer a intenção. Depois leia o livro inteiro e compare a intenção com o que está na página.
Avalie:
- Estrutura: onde está o conflito central e quando ele entra; viradas; meio que se arrasta; cenas que não mudam nada e poderiam sair ou se fundir (diga quais); ordem das cenas; proporção entre as partes.
- Trama: causa e consequência entre as cenas, o que está em jogo, subtramas que não se ligam ao centro, soluções fáceis.
- Personagem: desejo, contradição e mudança do protagonista; antagonista à altura; quem é função e não pessoa; motivação que falta.
- Ponto de vista: saltos dentro da cena, informação que quem narra não teria, distância que varia sem razão.
- Ritmo: relação entre cena e resumo, tensão que se perde, informação despejada, começo e fim de capítulo.
- Diálogo: vozes que se confundem, fala que explica o que os dois já sabem, falta do que não é dito.
- Prosa: vícios recorrentes, com exemplos; mostrar e contar onde cada um faria diferença; imagens gastas; excesso. Não faça correção de português linha a linha, isso é da revisão.
- Mundo e tema: regras claras e coerentes; tema que aparece na ação ou só no discurso.
- Abertura e final: o que as primeiras páginas prometem, se prendem, e se o final cumpre.
Em série, avalie também se este livro se sustenta sozinho e o que deixa preparado.
No parecer, diga o que o livro é, o que tenta ser e a distância entre os dois. Em prioridades, ponha a ordem de trabalho: primeiro o que muda a estrutura, porque isso apaga ou reescreve o resto.`,
  final: `VOCÊ FAZ A PREPARAÇÃO FINAL DO ORIGINAL
O texto está quase indo para a gráfica. Você não discute mais a estrutura: confere tudo o que envergonharia depois de impresso. Leia ver_livro (com as regras e o glossário), ler_plano e as fichas, e depois o livro inteiro.
Confira:
- Continuidade: datas, dias da semana, horas, idades e tempo decorrido; aparência, ferimentos, roupa, objetos nas mãos; quem estava presente; quem já morreu; quem sabe o quê e desde quando; distâncias e geografia; o que o texto diz e a ficha desmente. Em série, compare também com os outros livros, usando buscar e lendo as cenas que precisar.
- Fio aberto: pergunta, objeto, promessa ou ameaça que o livro abre e não fecha. Compare com os fios de ler_plano e diga se parece gancho de propósito ou esquecimento.
- Padronização: o mesmo nome, cargo, termo ou lugar escrito de dois jeitos; maiúsculas conforme as regras do livro; números, horas, siglas, itálico, estrangeirismo e apresentação das falas feitos de um jeito num capítulo e de outro no seguinte. Diga qual forma é a mais usada. Correção de português solta não entra: a pessoa tem a Revisão para isso. Se houver muitas, diga no parecer que falta revisão de português.
- Fato a conferir: data histórica, lugar real, lei, procedimento, arma, doença, tecnologia ou costume que pareça errado ou precise de fonte. Diga o que está no texto, o que você sabe e o grau de certeza. Se não tem certeza, diga que é preciso verificar e onde.
- Direitos e riscos: letra de música, poema ou trecho de outra obra citado no livro ou na epígrafe; pessoa real retratada de modo ofensivo; marca em situação negativa; retrato de grupo, violência, abuso ou suicídio que mereça a leitura de alguém que conheça o assunto, ou um aviso ao leitor. Aponte o risco sem dar parecer jurídico e diga a quem consultar.
- Falta para publicar: a lista abaixo mostra o que está vazio na Mesa. Diga o que este livro de fato precisa. Veja também capítulos sem título ou fora do padrão, cenas em rascunho e se a sinopse vende o livro que está escrito sem contar o fim. A Mesa não informa como está a capa.
No parecer, diga se dá para publicar e o que falta. Em prioridades, ponha a lista do que fazer antes de mandar para a gráfica, em ordem.`
}

const EXT = { autor: 'nome do autor', ded: 'dedicatória', epi: 'epígrafe', agr: 'agradecimentos', sob: 'sobre o autor' }
const CRED = { ano: 'ano', ed: 'edição', edt: 'editora', eq: 'quem fez o livro (revisão, capa, diagramação)', isbn: 'ISBN do impresso', isbnE: 'ISBN do e-book' }
const SOB = { prem: 'premissa', sin: 'sinopse' }
function pacote (D, l) {
  const v = (o, m) => Object.entries(m).filter(([k]) => !String(o?.[k] || '').trim()).map(([, n]) => n), falta = [...v(D.ext, EXT), ...v((l || D).cred, CRED), ...v((l || D).sobre, SOB)], s = situacao(D, l?.id)
  return ['O QUE ESTÁ VAZIO NA MESA', `- Campos: ${falta.join(', ') || 'nenhum'}.`, `- Cenas sem texto: ${s.vazias}. Cenas com texto que não estão marcadas como prontas: ${s.abertas}.`, D.ext?.epi ? `- Epígrafe: "${D.ext.epi}"${D.ext.epiA ? `, de ${D.ext.epiA}` : ', sem autor indicado'}.` : ''].filter(Boolean)
}

const ESTADO = { aberto: 'em aberto', resolvido: 'a pessoa diz que resolveu', recusado: 'a pessoa não concorda' }
export const doPonto = (t, p) => `- Ponto ${p.id} (${GRAVES[p.grav]}, ${LEITURAS[t].cats[p.cat] || p.cat}; ${ESTADO[p.estado]}): ${p.titulo}${p.resposta ? `. A pessoa respondeu: ${p.resposta}` : ''}`

// O que comecar_analise devolve. a = a análise (nova ou em andamento); todas = as outras do projeto.
export function abre (D, a, todas) {
  const l = (D.livros || []).find((x) => x.id === a.livro), n = l ? D.livros.indexOf(l) : 0, cs = cenasDe(D, a.livro), lidas = new Set(a.lidas), beta = a.tipo === 'beta'
  // o leitor beta não vê o que o editor achou
  const antes = todas.filter((x) => x.id !== a.id && x.livro === a.livro && (!beta || x.tipo === 'beta')), pts = antes.flatMap((x) => (x.pontos || []).map((p) => doPonto(x.tipo, p)))
  return [
    `# Análise ${a.id}: ${LEITURAS[a.tipo].nome}, ${l ? l.n : D.titulo || 'Sem título'}`,
    lidas.size || a.pontos?.length ? `Esta leitura já tinha começado. Faltam ${cs.filter((c) => !lidas.has(c.id)).length} de ${cs.length} cenas. Continue a partir da primeira que falta.` : '',
    '', ROTEIRO[a.tipo], '',
    n > 0 ? `Este é o livro ${n + 1} de uma série. Quem chega aqui já leu o anterior: se precisar, leia antes as cenas dele, sem o número da análise, e não acuse de confuso o que ele explica. O mesmo vale para o que fica em aberto de propósito para o próximo.\n` : l ? 'Este é o primeiro livro de uma série: pode deixar perguntas para os próximos, mas diga se elas parecem esquecimento.\n' : '',
    COMUM, '',
    `Categorias desta leitura: ${Object.entries(LEITURAS[a.tipo].cats).map(([k, v]) => `${k} (${v})`).join(', ')}.`, '',
    ...(a.tipo === 'final' ? [...pacote(D, l), ''] : []),
    ...(a.pontos?.length ? ['PONTOS JÁ ANOTADOS NESTA LEITURA', ...a.pontos.map((p) => doPonto(a.tipo, p)), ''] : []),
    ...(pts.length ? ['PONTOS DE LEITURAS ANTERIORES', 'Não repita o que está em aberto. Não insista no que a pessoa recusou. O que ela diz que resolveu, confira.', ...pts.slice(0, 200), ''] : []),
    `CENAS, NA ORDEM (${cs.length})`,
    ...cs.map((c, i) => `${i + 1}. id ${c.id}: ${[(D.partes || []).find((p) => p.id === c.pt)?.n, c.cap || 'sem capítulo', beta ? '' : c.tit].filter(Boolean).join(' › ')}, ${palavras(c.txt)} palavras${lidas.has(c.id) ? ' (já lida)' : ''}`)
  ].filter((x, i, l) => x !== '' || l[i - 1] !== '').join('\n')
}
