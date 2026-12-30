// Manual da Mesa (menu, embaixo de Ajustes). O texto mora aqui; a tela é montada por manual() no index.html.
// Mudou como algo funciona? Mude também o assunto dele aqui. Fale só da Mesa, sem citar outros programas de escrita.
// ir(texto, tela) leva a uma tela do projeto aberto. ex(texto, botão, ação, id) aponta para algo do projeto de exemplo (src/exemplo.js).
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const ir = (t, i, a = 'ver') => `<button class="mnl" data-a="${a}" data-i="${i}">${t}</button>`
const as = (t, i) => `<button class="mnl" data-a="mn" data-i="${i}">${t}</button>`
const ex = (t, b, a, i = '') => `<div class="mnx"><p><strong>No exemplo.</strong> ${t}</p><button data-a="mnEx" data-i="${a}" data-d="${i}">${b}</button></div>`
const ul = (...l) => `<ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul>`
const ol = (...l) => `<ol>${l.map((x) => `<li>${x}</li>`).join('')}</ol>`
const tab = (c, l) => `<div class="mnt"><table><thead><tr>${c.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${l.map((r) => `<tr>${r.map((x, i) => `<td data-c="${c[i]}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
const k = (t) => `<kbd>${t}</kbd>`

// [grupo, [[id, título, texto]]]. Cada <h3> separa um bloco, que a busca mostra sozinho.
export const MANUAL = [
  ['Começar', [
    ['inicio', 'Por onde começar', `<p>A Mesa junta o texto do livro e tudo o que você precisa lembrar sobre ele. Você escreve em <strong>cenas</strong>. Personagens, lugares e objetos têm <strong>fichas</strong>. A Mesa liga uma coisa à outra pelos nomes que aparecem no texto.</p>
    <h3>Os primeiros passos</h3>${ol(
      `Dê um nome ao livro em ${ir('Ajustes › Conta', 'conta', 'ajSec')}.`,
      `Cadastre dois ou três personagens em ${ir('Compêndio › Personagens', 'Fichas')}. Só o nome já basta.`,
      `Escreva a primeira cena em ${ir('Escrever', 'Escrever')}. Quando você digitar o nome de um personagem, ele entra na cena sozinho.`,
      `Toque em Editar, no painel ao lado do texto, e ponha a data e o lugar da cena.`,
      `Veja o livro inteiro em ${ir('Plano', 'Plano')}.`)}
    <p>Nenhum campo é obrigatório. O que ficar em branco não atrapalha: a Mesa só confere o que foi preenchido.</p>
    <h3>O que tem no menu</h3>${tab(['Item', 'Para que serve'], [
      ['Seus projetos', 'Toque no cartão com a capa, no alto do menu. Abrir, criar, importar e apagar projetos. Continuar escrita vai direto à última cena em que você escreveu.'],
      ['Início', 'Voltar à última cena em que você escreveu (correções feitas pela Revisão não contam), ver a meta do dia e o que está pendente.'],
      ['Escrever', 'O texto, cena por cena.'],
      ['Plano', 'Quadro, lista, tramas, linha do tempo, sinopse e estrutura.'],
      ['Compêndio', 'Personagens, lugares, objetos, mundo, glossário e ideias.'],
      ['Revisão', 'Avisos de contradição, fios, regras, gramática, estilo e análise.'],
      ['Publicar', 'Baixar em Word, PDF, ePub ou texto, capa, dedicatória e leitores convidados.'],
      ['Cenas', 'Os capítulos ficam recolhidos e só o da cena aberta vem expandido. Toque num capítulo para abrir ou fechar. O número é a quantidade de palavras, no capítulo e em cada cena, e o ! avisa que há algo a resolver ali. + Nova cria uma cena.'],
      ['Buscar', `A lupa no pé do menu e, no celular, também no alto da tela. Achar cena, ficha, nota de Mundo, característica ou trecho do texto (${k('Ctrl K')}). Se você está escrevendo, a ficha ou a nota abre ao lado da cena, sem sair do texto.`],
      ['Ajustes', 'A engrenagem. Editor, aparência, acessibilidade, backup e atalhos.'],
      ['Manual', 'A interrogação. Este manual.'],
      ['Feedback', 'O balão. Contar um problema ou uma ideia, com prints.']])}
    <p>No celular, Início, Escrever, Plano e Compêndio ficam numa barra embaixo da tela, e Mais abre o menu inteiro, com Seus projetos no alto. Na tela de escrever a barra sai, para sobrar espaço para o texto, e o menu abre em ☰ Menu, no topo.</p>
    <h3>Como funciona</h3><p>Várias telas têm uma explicação curta no topo. Ela aparece aberta na primeira visita e depois fica recolhida em <strong>Como funciona</strong>. Toque para abrir.</p>
    <h3>Desfazer</h3><p>Depois de apagar, remover, arquivar ou aceitar algo, uma faixa embaixo da tela diz o que mudou e oferece <strong>Desfazer</strong> por dez segundos. Com o mouse em cima, ela espera. Só volta o que aquela ação mudou; o que você escreveu depois fica.</p>
    <h3>Como voltar</h3><p>${k('Esc')} fecha o que estiver aberto por cima. Sem nada aberto, volta à tela anterior. No celular, use o menu.</p><p>Quando você passa de uma ficha a outra por um link, uma relação ou um ponto da planta, <strong>Voltar para</strong>, com o nome da anterior, aparece no alto da ficha. Ele refaz o caminho, uma ficha por vez. Fechar sai de todas de uma vez.</p>`],
    ['onde', 'Onde cadastrar cada coisa', `${tab(['Quero cadastrar', 'Onde fica'], [
      ['Uma cena', `${ir('Escrever', 'Escrever')}, em Mais › Nova cena depois desta. Também no ${ir('Quadro', 'quadro', 'pv')}, em + Cena, e em + Nova, no menu.`],
      ['Um capítulo', `${ir('Plano › Quadro', 'quadro', 'pv')}, em + Capítulo. O nome se muda no topo da coluna.`],
      ['Prólogo, partes e epílogo', `Em Parte ▾, no topo da coluna do Quadro, ou em ${ir('Plano › Estrutura', 'livros', 'pv')}.`],
      ['Um texto que já está no Word', `${ir('Plano › Estrutura', '', 'wdIr')}, em Importar do Word.`],
      ['Os livros de uma série', `${ir('Plano › Estrutura', 'livros', 'pv')}, em Livros da série.`],
      ['Data, lugar, resumo e quem está na cena', `Botão Editar ao lado do texto ou no cartão do Quadro. Veja ${as('Detalhes da cena', 'detalhes')}.`],
      ['Um personagem', `${ir('Compêndio › Personagens', 'Fichas')}, em Novo personagem. Dá para criar também de dentro da cena, digitando @ e o nome.`],
      ['Parentesco, amizade, rivalidade', 'Na ficha do personagem, na aba Relações.'],
      ['Uma família, turma ou equipe', 'Compêndio › Personagens › Grupos.'],
      ['O que muda no personagem', 'Na ficha: escolha o livro embaixo do nome, ou use Como muda ao longo da história, na aba Na história.'],
      ['Uma cidade, uma casa, um quarto', `${ir('Compêndio › Lugares', 'Lugares')}. A casa fica dentro da cidade e o quarto dentro da casa.`],
      ['Onde o lugar fica em Salvador', `${ir('Compêndio › Lugares', 'Lugares')}, em Mapa.`],
      ['Onde cada cômodo fica na planta', 'Na ficha da casa, em Imagens: abra a planta e toque em Pôr pontos. Vale também para um mapa que você desenhou.'],
      ['Quanto se leva de um lugar a outro', 'Guarde a rota no Mapa e abra Mais › Trajeto entre lugares, na tela de escrever.'],
      ['Um objeto importante', `${ir('Compêndio › Objetos', 'Objetos')}.`],
      ['Costumes, história, crenças', `${ir('Compêndio › Mundo', 'Mundo')}.`],
      ['Anotações antigas do livro, num arquivo', `${ir('Compêndio', 'Compendio')}, em Trazer anotações. É preciso ter uma IA conectada.`],
      ['Uma palavra que só existe no seu livro', `${ir('Compêndio › Glossário', 'Glossario')}.`],
      ['Uma ideia solta', `${ir('Compêndio › Ideias', 'Ideias')}.`],
      ['Um fato que acontece fora das cenas', `${ir('Plano › Linha do tempo', 'Tempo')}, em Adicionar acontecimento. Se durou mais de um dia, ponha também o fim.`],
      ['Uma trama', `${ir('Plano › Tramas', 'grade', 'pv')}, em + Nova trama.`],
      ['Uma pergunta em aberto para o leitor', `No próprio texto, com [?pergunta], ou em ${ir('Revisão › Fios', 'Fios')}.`],
      ['Uma regra que o livro não pode quebrar', `${ir('Revisão › Regras', 'regras', 'mnRv')}.`],
      ['Premissa, tema e sinopse', `${ir('Plano › Sinopse', 'sinopse', 'pv')}.`],
      ['Autor, dedicatória, epígrafe', `${ir('Publicar › Antes e depois', 'extras', 'mnPub')}.`],
      ['Ano, edição e ISBN', `${ir('Publicar › Antes e depois', 'extras', 'mnPub')}, em Página de créditos.`],
      ['Letra, margens e formato do PDF', `${ir('Publicar › Miolo', 'miolo', 'mnPub')}.`],
      ['A capa', `No ${ir('Início', 'Inicio')}, em Enviar capa ou Trocar capa. Numa série, o botão fica embaixo de cada livro. Para remover a capa ou calcular a lombada, ${ir('Publicar › Capa e lombada', 'capa', 'mnPub')}.`],
      ['A meta de palavras', `No ${ir('Início', 'Inicio')}, tocando no anel. A meta do livro e o prazo ficam em ${ir('Revisão › Análise', 'numeros', 'mnRv')}.`]])}`],
    ['reflete', 'O que se reflete onde', `<p>Você preenche uma vez e a informação aparece nos outros lugares. Esta tabela mostra o caminho de cada uma.</p>${tab(['Quando você', 'A Mesa'], [
      ['Escreve o nome de um personagem na cena', 'Colore o nome, mostra a ficha ao lado e põe a pessoa em Presentes, se ela age ou fala, ou em Citados, se só é lembrada. Só as cenas em que está presente contam na ficha, nos Arcos de personagem e nas contradições.'],
      ['Apaga a última menção a ele', 'Tira a pessoa da cena depois de uma pausa. Ficam o ponto de vista e quem você marcou à mão.'],
      ['Escreve o nome de um objeto', 'Mostra o objeto em Nesta cena e conta a cena na ficha dele.'],
      ['Põe data e horário na cena', 'Coloca a cena na Linha do tempo, calcula a idade de cada um naquele dia, escolhe o que a ficha pode mostrar e confere contradições de data.'],
      ['Preenche o Nascimento do personagem', 'Põe o nascimento na Linha do tempo e o ano na Árvore da família, mostra a idade em cada cena com data, confere a idade escrita no texto e, com hora e cidade, monta o mapa astral.'],
      ['Cria uma relação', 'Escreve o outro lado na ficha da outra pessoa e desenha a ligação no Mapa de relações. As de família montam também a Árvore. Apagar de um lado apaga do outro.'],
      ['Escreve o nome de alguém noutra ficha ou nota', 'Transforma o nome em link, em Ler, e mostra a frase em Citado em, na ficha de quem foi citado.'],
      ['Troca o nome de um personagem', 'Muda o nome em todas as telas e pergunta se você quer trocar também no texto do livro inteiro.'],
      ['Preenche Olhos, Cabelo ou Idade', 'Compara com o que o texto diz e avisa quando não bate.'],
      ['Registra uma mudança a partir de uma cena', 'Mostra o dado novo na ficha só daquela cena em diante. Antes dela, a ficha continua como era.'],
      ['Muda a ficha num livro ou numa parte', 'Usa essa versão nas cenas daquele livro em diante, ou só naquela parte.'],
      ['Diz que alguém morre ou vai embora', 'Avisa se a pessoa aparecer numa cena depois dessa.'],
      ['Põe a cena num quarto', 'Conta a cena também para a casa e para a cidade.'],
      ['Escreve o resumo da cena', 'Mostra o mesmo resumo no Quadro, na Lista, no Início, ao lado do texto e no contorno. Pode editar em qualquer um deles.'],
      ['Marca uma trama na cena', 'Põe a cena na linha da trama em Plano › Tramas, a cor no cartão do Quadro e o nome na Linha do tempo.'],
      ['Põe uma etiqueta na cena', 'Cria um filtro no Plano.'],
      ['Escreve [?pergunta] no texto', 'Abre um fio em Revisão › Fios e no Início. [!pergunta] fecha. Quem for citado na pergunta entra como personagem do fio. As marcas não saem no livro.'],
      ['Põe um prazo em Resolver até', 'Marca o prazo na linha do fio e avisa em vermelho, em Revisão › Fios e no Início, quando você escreve além dele sem responder.'],
      ['Marca um trecho para rever', 'Junta o trecho em Revisão › Análise › Trechos marcados.'],
      ['Escreve uma anotação num trecho', 'Põe um lápis no texto e lista a anotação ao lado da cena e em Revisão › Análise › Trechos marcados. Não conta como palavra, não sai no livro nem para os leitores.'],
      ['Cria uma regra', 'Confere o livro inteiro e avisa na cena, na Revisão e no número ao lado do menu.'],
      ['Cria um acontecimento', 'Mostra na Linha do tempo e na ficha de quem participou. Se ele tem começo e fim, aparece em Durante, ao lado das cenas com data naquele período.'],
      ['Põe um termo no glossário', 'Sublinha o termo no texto, com a definição ao parar o mouse, e a Gramática deixa de estranhar a palavra. Se você pedir, ela confere também as maiúsculas.'],
      ['Move uma cena no Quadro', 'Muda a ordem do livro: o menu, a Lista, as Tramas e os arquivos baixados seguem a ordem nova.'],
      ['Preenche Antes e depois', 'Põe folha de rosto, dedicatória, epígrafe e o resto no Word, no PDF e no ePub.'],
      ['Muda o formato do livro', 'Vale para o Miolo, para Capa e lombada e para a contagem de páginas do Leia o livro.'],
      ['Troca a capa', 'Atualiza o Início, que também pega a cor dela no fundo, o menu, Seus projetos e o ePub.']])}
    <h3>O que não se reflete</h3>${ul(
      'Citar um lugar no texto não muda o lugar da cena, porque dá para falar de um lugar estando em outro. Quem decide é você, ou o botão Ler a cena e marcar.',
      'Trocar o nome de um lugar ou de um objeto não mexe no texto. Use Buscar e substituir.',
      'Apagar uma ficha não apaga o nome do texto.',
      'A idade escrita no texto não muda a ficha: a Mesa só avisa quando as duas não combinam.',
      'Notas, recado, sinopse, Mundo, Glossário e Ideias nunca entram no livro baixado.')}`],
    ['exemplo', 'O projeto de exemplo', '']
  ]],
  ['Escrever', [
    ['escrever', 'Escrever a cena', `<p>${ir('Escrever', 'Escrever')} abre direto no fim do texto, pronto para continuar, mesmo que você tenha saído pelo Ler ou escrito em outro aparelho. O quadro do texto fica fixo e só o texto rola dentro dele. Ao voltar de outra tela com Esc, você cai no ponto em que estava. Tudo é salvo sozinho, neste aparelho e na nuvem.</p>
    <h3>A barra embaixo do texto</h3>${ul(
      '<strong>Anterior e Próxima</strong> levam à cena vizinha e passam de um capítulo para o outro. Na última cena do projeto, Próxima vira Nova cena.',
      `<strong>Ler</strong> mostra a cena pronta. Toque em Escrever para voltar. Para o livro inteiro, veja ${as('Leia o livro', 'leia')}.`,
      `<strong>Revisar</strong> pede à IA que leia a cena e proponha a revisão. Só aparece se você tiver ${as('uma IA conectada', 'ia')}.`,
      `<strong>Foco</strong> deixa só o texto e, embaixo, a meta do dia. A barra de formatar aparece quando você seleciona um trecho, e os atalhos continuam valendo. Para sair, toque em Sair do foco ou aperte ${k('Esc')}.`,
      '<strong>Mais</strong> guarda o resto: Ouvir a cena, Ditar, Letra e largura, Histórico, Nova cena depois desta, Leia o livro a partir daqui, Outra cena ao lado, Trajeto entre lugares e Arquivar esta cena. Enquanto você dita ou ouve, o botão de parar aparece na própria barra. As arquivadas ficam no fim de Plano › Lista.')}
    <h3>Formatar</h3><p>Acima do texto ficam negrito, itálico, sublinhado, alinhamento e Marcar, que destaca um trecho para rever depois. O destaque não sai no livro.</p>
    <h3>Anotar num trecho</h3><p>Selecione um trecho e toque em <strong>Anotar</strong> para escrever um recado só seu, preso àquele ponto. O trecho ganha um lápis: toque nele para ler, mudar ou apagar a anotação. Todas as anotações da cena ficam listadas ao lado do texto. Elas não contam como palavras, não saem nos arquivos e os leitores não veem. Uma IA conectada por você consegue ler as anotações.</p>
    <h3>Outra cena ao lado</h3><p>Em Mais › Outra cena ao lado, você lê uma cena enquanto escreve outra. Escolha na lista ou passe com as setas. O painel continua aberto quando você muda de cena, e <strong>Abrir para editar</strong> troca as duas de lugar. Feche em Fechar ou com ${k('Esc')}.</p>
    <h3>Sinônimos e significado</h3><p>Ponha o cursor numa palavra e toque em <strong>Sinônimos</strong>. As opções já vêm no mesmo tempo, gênero e número, e tocar numa delas faz a troca. Quando a opção é de outro gênero, aparece fem. ou masc. ao lado, para você acertar o artigo. O dicionário não conhece a frase, então confira o sentido. A aba <strong>Significado</strong> traz a definição do Wikcionário e precisa de internet: só a palavra procurada é enviada.</p>
    <h3>Chamar ou criar uma ficha com @</h3><p>Digite @ e o começo de um nome. A lista mostra personagens, lugares e objetos, com quem já está na cena primeiro. Escolha com as setas e ${k('Enter')}, ou tocando, e o nome entra no texto sem o @. Se ele ainda não existe, a mesma lista oferece Novo personagem, Novo lugar e Novo objeto: a ficha nasce só com o nome e você completa depois. ${k('Esc')} fecha a lista e deixa o @ no texto.</p>
    <h3>Enquanto você digita</h3>${ul(
      'Dois hifens viram travessão. No meio da frase, o espaço antes dele entra sozinho.',
      'Aspas retas viram curvas, três pontos viram reticências e acentos esquecidos são corrigidos.',
      `Se a correção saiu errada, aperte ${k('Backspace')} logo depois e ela é desfeita.`,
      `Digite o começo de um nome e aperte ${k('Tab')} para completar.`,
      `Suas abreviações, como “vc”, viram a palavra inteira. A lista fica em ${ir('Ajustes › Editor', 'editor', 'ajSec')}, onde cada correção pode ser desligada.`)}
    <h3>O rodapé</h3><p>Mostra as palavras da cena e de hoje. Recado pra amanhã deixa um bilhete que aparece no Início. Sprint conta 15 minutos e diz quantas palavras saíram. No celular, tudo isso fica em Mais, para sobrar espaço para o texto.</p>
    ${ex('A cena O diário de bordo tem itálico, linha centralizada e um fio aberto no texto.', 'Abrir a cena', 'cena', 'xcdiario')}`],
    ['detalhes', 'Detalhes da cena', `<p>Ao lado do texto, o painel <strong>Nesta cena</strong> mostra o que já está preenchido. O botão <strong>Editar</strong> abre a janela com todos os campos. A mesma janela abre pelo botão Editar do cartão, no Quadro. No celular, toque nos botões que ficam abaixo do título.</p>
    <h3>Os campos</h3>${ul(
      '<strong>Data e horário:</strong> alimentam a Linha do tempo, a idade e os avisos.',
      '<strong>Estado:</strong> Rascunho, Revisar ou Pronta. Nas listas de cenas ele aparece como uma bolinha: cinza para rascunho, laranja para revisar e verde para pronta. Vermelho é só para problema a resolver, como o “!” ao lado da cena.',
      '<strong>Lugar:</strong> um por cena. Escolha o mais preciso, como a cozinha em vez da casa.',
      '<strong>Ponto de vista:</strong> quem conta a cena. A pessoa entra na cena automaticamente.',
      '<strong>Presentes e citados:</strong> presente é quem está ali; citado é quem só é lembrado ou mencionado. Toque num nome para passar de um para o outro, aqui ou ao lado do texto. O que você escolhe a Mesa não muda.',
      '<strong>Resumo:</strong> uma ou duas frases, usadas em várias telas.',
      '<strong>Notas:</strong> lembretes só seus.',
      '<strong>Etiquetas e tramas:</strong> servem para filtrar e enxergar o livro no Plano.',
      `<strong>Campos seus:</strong> crie em ${ir('Plano › Estrutura', 'livros', 'pv')} e eles aparecem em todas as cenas.`)}
    <h3>Dois atalhos para não preencher tudo</h3>${ul(
      '<strong>Ler a cena e marcar</strong> lê o texto já escrito e separa os presentes dos citados. O lugar é preenchido se estiver vazio e o texto citar só um. Com mais de um, a Mesa pergunta.',
      '<strong>Copiar da cena anterior</strong> traz data, horário, lugar, ponto de vista, personagens, tramas e etiquetas. O que você já preencheu não muda.')}
    <p>Os dois têm Desfazer.</p>
    ${ex('O café do avô está com quase tudo preenchido, inclusive a nota e um campo criado para o livro.', 'Abrir a cena', 'cena', 'xccafe')}`],
    ['leia', 'Leia o livro', `<p>${ir('Leia o livro', '', 'lrAbre')} mostra o livro inteiro em sequência, como quem lê: capa, folha de rosto, partes e capítulos, sem menus em volta. O botão fica no Início, ao lado de Continuar escrevendo, e em Publicar.</p>${ul(
      '<strong>Sumário</strong> leva a qualquer capítulo. Está na página antes do texto e no botão da barra, sempre à mão. Numa série, é ali que se troca de livro: cada um se lê separado.',
      '<strong>A− e A+</strong> mudam o tamanho da letra, que é o mesmo do editor. No celular, ficam dentro do Sumário.',
      `<strong>O número de páginas</strong> é uma estimativa pelo que já está escrito, com o formato e a letra escolhidos em ${ir('Miolo', 'miolo', 'mnPub')}. Não muda com o tamanho da letra na tela.`,
      '<strong>O lápis</strong> abre o editor no trecho que está na tela. Esc volta à leitura.',
      'Para começar de uma cena, abra-a em Escrever e toque em Mais › Leia o livro a partir daqui.')}
    <p>A leitura continua de onde você parou. Esse ponto fica guardado em cada aparelho, então o celular e o computador têm cada um o seu.</p>
    <p>Cenas ainda sem texto não aparecem, e o sumário diz quantas são. Fios, trechos marcados e notas também ficam de fora. A capa vem de ${ir('Publicar › Capa e lombada', 'capa', 'mnPub')}; dedicatória e epígrafe, de ${ir('Antes e depois', 'extras', 'mnPub')}.</p>
    ${ex('Os dois livros do exemplo podem ser lidos do começo ao fim.', 'Ler o exemplo', 'lrAbre')}`],
    ['nomes', 'Nomes no texto', `<p>Quando um nome do texto é igual ao de uma ficha, ele ganha cor e vira um atalho para ela. Personagens, lugares e objetos têm cores diferentes.</p>
    <h3>O que dá para fazer com um nome</h3>${ul(
      '<strong>Parar o mouse</strong> em cima mostra um cartão com nome, idade, cargo e o resumo da ficha. O cargo é preenchido em Quem é, na ficha. No celular, toque no nome no modo Ler. O botão <strong>Editar</strong> do cartão muda os dados ali mesmo; numa série, você escolhe se vale para todos os livros ou só daquele em diante, e também pode mudar só daquela cena em diante. Clicar fora guarda, Cancelar descarta.',
      '<strong>Clicar</strong> abre a ficha ao lado do texto, do jeito que ela está naquela cena.')}
    <h3>Quais nomes são reconhecidos</h3><p>Nos personagens, valem o nome, o nome de exibição, os apelidos e, se você deixar marcado, só o primeiro nome. Nos lugares e objetos, vale o que estiver em <strong>Como aparece no texto</strong>.</p><p>O resto a Mesa deduz sozinha:</p>${ul(
      '<strong>MAIÚSCULAS</strong>: um grito com o nome inteiro em maiúsculas conta como o nome.',
      '<strong>Título com minúscula</strong>: “dona Zulmira” e “capitão Souza” valem o mesmo que Dona Zulmira e Capitão Souza.',
      '<strong>Sobrenome e nome sem título</strong>, só em personagens: Capitã Ana Vasques também é reconhecida como Ana, Vasques e Capitã Vasques. Ficam de fora o sobrenome que aparece em mais de uma ficha e o que também é palavra comum, como Dias ou Cruz. A ficha mostra as formas que valem.')}<p>Para mudar, toque em <strong>Editar</strong> ao lado de <strong>Reconhecido no texto como</strong>, na ficha. Ali dá para acrescentar outra forma, corrigir ou tirar as suas e desmarcar as que a Mesa deduziu. O que você acrescenta aparece também em Apelidos. Se a mesma forma estiver em duas fichas, a janelinha avisa qual delas o nome abre no texto.</p><p>Se quiser que “farol” com minúscula também conte, escreva as duas formas: Farol, farol. Acento diferente não impede o reconhecimento.</p>
    <h3>Quando a Mesa se engana</h3>${ul(
      'O nome ali é outra coisa? Selecione-o e toque em <strong>Retirar marcação</strong>. Vale só naquele ponto.',
      'O nome está escrito diferente da ficha? Ele aparece com sublinhado ondulado, e o aviso acima do texto oferece trocar no texto, mudar a ficha ou confirmar que está certo.')}
    <p>As cores e a marcação automática podem ser desligadas em ${ir('Ajustes › Editor', 'editor', 'ajSec')}.</p>
    ${ex('Em Quatro xícaras, “Janaina” está sem acento de propósito.', 'Ver o aviso', 'cena', 'xcsemavo')}`]
  ]],
  ['Planejar', [
    ['plano', 'Quadro, lista e tramas', `<h3>Quadro</h3><p>Uma coluna por capítulo e um cartão por cena. Arraste o cartão para mudar a ordem ou o capítulo. No celular, segure um instante antes de arrastar, ou use Mover. No próprio cartão dá para escrever o resumo e tocar na bolinha ao lado do nome para mudar o estado: cinza é rascunho, laranja é revisar e verde é pronta. A bolinha do capítulo fica verde quando todas as cenas dele estão prontas.</p><p>O nome do livro e o da parte ficam uma vez só, por cima dos capítulos deles. O lápis muda o nome da parte, e Parte ▾, em cada coluna, passa aquele capítulo para outra.</p><p>A cena em que você está tem moldura. A que tem contradição mostra um triângulo e a palavra <strong>Contradição</strong>, também na Lista e na Linha do tempo. O motivo aparece ao parar o mouse e está em ${ir('Revisão › Avisos', 'Canone')}.</p>
    <h3>Lista</h3><p>As cenas em sequência, com setas para subir e descer. No fim fica o <strong>Arquivo</strong>, com as cenas que saíram do livro e podem voltar.</p>
    <h3>Tramas</h3><p>Uma linha colorida por trama e uma coluna por capítulo. A linha vai da primeira à última cena: onde ela passa sem cartão, a trama ficou parada. A bolinha no cartão é o estado da cena. Arrastar a cena para outra linha troca a trama. Com ${k('Ctrl')} apertado, a cena fica nas duas.</p>
    <h3>Arcos de personagem</h3><p>Dentro de Tramas, troque as linhas para Arcos de personagem. PV marca as cenas narradas por ele, e a linha mostra quando alguém some por vários capítulos antes de voltar.</p>
    <h3>Filtros</h3><p>No topo, filtre por estado, por etiqueta e, numa série, por livro.</p>
    ${ex('O livro tem três tramas, etiquetas e cenas nos três estados.', 'Abrir o Quadro', 'pv', 'quadro')}${ex('Veja em quais capítulos cada trama aparece.', 'Abrir as Tramas', 'pv', 'grade')}`],
    ['tempo', 'Linha do tempo', `<p>${ir('Plano › Linha do tempo', 'Tempo')} põe tudo na ordem em que acontece, mesmo que o livro conte em outra ordem. Entram três coisas: cenas com data, acontecimentos e nascimentos que vêm das fichas.</p>
    <h3>Acontecimentos</h3><p>São fatos de fora das cenas, como um casamento antes do começo do livro. Cadastre em Adicionar acontecimento, com data e participantes. Eles aparecem também na ficha de quem participou.</p><p>Um cerco, uma obra ou uma viagem têm começo e fim: preencha as duas datas. Os dois momentos entram na linha, e as cenas com data nesse período mostram o acontecimento em Durante, no painel ao lado do texto.</p>
    <h3>Volta no tempo</h3><p>Se uma cena acontece antes da anterior, a Mesa avisa. Toque em <strong>É volta no tempo</strong> e ela não pergunta de novo.</p>
    <p>Cena sem data não aparece aqui. A tela diz quantas estão assim.</p>
    ${ex('O dia do retrato é uma volta a 1986, no meio de 1998.', 'Abrir a linha do tempo', 'ver', 'Tempo')}`],
    ['serie', 'Partes, livros e séries', `<p>Tudo isso fica em ${ir('Plano › Estrutura', 'livros', 'pv')}.</p>
    <h3>Partes</h3><p>Crie prólogo, partes e epílogo e diga em qual parte fica cada capítulo. A seta ↓ aplica a escolha a todos os capítulos dali em diante. No Quadro, a parte se escolhe em Parte ▾, no topo da coluna.</p>
    <h3>Série</h3><p>Uma série inteira cabe num projeto só. Crie os livros e diga onde começa cada um. Personagens, lugares, tramas, regras e linha do tempo valem para todos. Sinopse e capa são de cada livro. No Início, os livros ficam logo abaixo de Continuar, e a lombada engrossa conforme você escreve. A capa de cada livro leva à última cena em que você escreveu nele; se o livro ainda está vazio, cria a primeira. O botão embaixo envia ou troca a capa. Ao baixar, escolha o livro que quer.</p>
    <p>Livros sem relação entre si ficam melhor em projetos separados.</p>
    <h3>Sinopse</h3><p>${ir('Plano › Sinopse', 'sinopse', 'pv')} guarda premissa, tema e sinopse, com contagem de palavras e botão de copiar.</p>
    <h3>Trazer um texto do Word</h3><p>Para pôr capítulos no projeto aberto, use ${ir('Plano › Estrutura', '', 'wdIr')}, em Importar do Word. Eles entram no fim. Para começar um projeto com o arquivo, use A partir do Word, em ${ir('Seus projetos', '', 'projetos')}.</p><p>O arquivo precisa ser .docx. Títulos e linhas que começam com “Capítulo” viram capítulos, e *** ou ••• separa cenas. Se no arquivo o Título 1 for o ato ou a parte (“Primeiro ato”, “Parte 2”) e o Título 2 for o capítulo, a Mesa cria as partes e põe cada capítulo na sua. Você confere antes de confirmar. Se as fichas já existirem no projeto, quem está em cada cena já vem marcado.</p>
    ${ex('São dois livros, com prólogo, duas partes e epílogo no primeiro.', 'Abrir a Estrutura', 'pv', 'livros')}`]
  ]],
  ['Compêndio', [
    ['personagens', 'Personagens', `<p>Em ${ir('Compêndio › Personagens', 'Fichas')}, toque em Novo personagem. Só o nome é preciso para salvar.</p>
    <h3>A lista e a janela da ficha</h3><p>Cada personagem é um botão com foto, nome e cargo. O cargo vem do campo Cargo, em Quem é. Toque nele e a ficha abre numa janela, que salva sozinha. <strong>Anterior</strong> e <strong>Próxima</strong> passam para as outras fichas na ordem da lista. Feche com Fechar, com ${k('Esc')} ou tocando fora, e a lista volta no mesmo ponto. Lugares e Objetos funcionam do mesmo jeito; em Lugares, os espaços e ambientes aparecem dentro do lugar deles.</p>
    <h3>Nome e nome de exibição</h3><p>O nome é o completo. O <strong>nome de exibição</strong> é como a pessoa aparece nas telas: Otávio Teles pode aparecer como Seu Otávio.</p>
    <h3>Foto</h3><p>Na ficha, a foto aparece grande e inteira, com o texto ao lado. No computador, ela fica parada enquanto você rola o texto. Nas listas, no mapa e no painel da cena entra só o pedaço que você escolher. Toque em <strong>Enquadrar</strong>, na foto da ficha ou do painel ao lado da cena. Arraste para mover e aproxime com o controle, a roda do mouse ou dois dedos. O mesmo enquadramento vale em todas essas telas. Trocar a foto começa um enquadramento novo.</p>
    <h3>Outras imagens</h3><p>Além da foto principal, cada ficha guarda quantas imagens você quiser, com legenda: na aba <strong>Imagens</strong> do personagem e na seção Imagens de lugares e objetos. Um lugar pode ter fachada, planta e referências. Toque em + Imagens ou arraste os arquivos para lá. Tocar numa imagem abre ela grande; toque de novo para aproximar. Ali você também a transforma na foto principal, e a antiga fica no lugar dela. Ao escrever, elas aparecem na ficha ao lado do texto. Não entram no livro baixado, mas vão no backup.</p>
    <h3>Pontos na planta ou no mapa</h3><p>Nas imagens de um lugar, toque em <strong>Pôr pontos</strong>, depois na imagem, e escolha qual lugar fica ali. Se ele ainda não existe, crie na hora. Fora desse modo, tocar num ponto abre a ficha do lugar; se você está escrevendo, ela abre ao lado da cena. Em Mudar pontos, arraste para mover ou toque num ponto para tirar. Os pontos valem nas imagens da seção Imagens, não na foto principal.</p>
    <h3>Editar e Ler</h3><p>No alto da janela, <strong>Ler</strong> mostra a ficha como texto, sem os campos vazios, com as mudanças ao longo da história ao lado. No fim de cada bloco fica o que falta preencher: toque num item para ir direto ao campo. Vale para personagens, lugares e objetos.</p><p>Em Ler, o nome de outra ficha é um link: toque para abrir. Embaixo das mudanças fica <strong>Citado em</strong>, com as fichas, notas de Mundo e acontecimentos que falam dessa pessoa, lugar ou objeto, e a frase de cada um.</p>
    <h3>As abas da ficha</h3><p>A foto, o nome e a escolha do livro ficam sempre em cima. O número ao lado de cada aba conta o que já está preenchido.</p>${ul(
      '<strong>Quem é, Aparência, Jeito de ser, Motivação e passado:</strong> campos prontos. Preencha os que ajudarem.',
      '<strong>Nascimento e mapa astral</strong>, em Quem é: com data, hora e cidade, a Mesa calcula o mapa. A idade sai da data de nascimento; o campo Idade só aparece quando não há data.',
      '<strong>Na história:</strong> como começa e como termina, o que muda no caminho e as cenas em que a pessoa está ou é citada.',
      '<strong>Falas:</strong> tudo o que a Mesa reconheceu como dito pela pessoa, na ordem do livro. Vale o nome na narração, como em “— Vem — chamou Helena”. Quando o texto não diz quem falou, a Mesa deduz pela conversa e marca como provável, então confira. Toque numa fala para abrir no texto.',
      '<strong>Outros:</strong> campos que só esse personagem tem, pesquisa e referências, que ficam recolhidas ao lado do texto, e Apagar personagem.',
      '<strong>Arquétipo</strong>, em Jeito de ser: toque em Escolher e marque um ou dois, com um parágrafo inicial para você editar.')}
    <h3>Quando o personagem muda</h3><p>Há dois jeitos, e eles podem ser usados juntos.</p>${ul(
      '<strong>Em cada livro:</strong> embaixo do nome, escolha o livro ou a parte e mude os campos. O que você não mudar continua igual.',
      '<strong>Como muda ao longo da história:</strong> para o que muda numa cena certa. Acrescenta uma informação ou substitui um campo daquela cena em diante, ou a partir de uma data, se a cena ainda não existe. Para o cargo, há o atalho Muda com o tempo; no cartão do nome, use Editar e Desta cena em diante.')}
    <p>Ao lado do texto, a ficha mostra só o que já aconteceu até ali e diz quantas mudanças estão escondidas.</p>
    <h3>Sai da história?</h3><p>Em Na história, marque se a pessoa morre ou vai embora e em qual cena. Se ela aparecer depois, a Mesa avisa.</p>
    <h3>Achar alguém</h3><p>O campo em cima da lista aceita nome, apelido ou característica, como “olhos verdes” ou “engraçado”. Ao lado dele, você filtra por papel na história e por grupo.</p>
    ${ex('Janaína tem relações, mudanças por cena e uma versão diferente no segundo livro.', 'Abrir a ficha', 'abreFicha', 'xpjana')}`],
    ['relacoes', 'Relações, grupos e árvore', `<h3>Relações</h3><p>Na ficha, abra Relações e leia assim: na ficha da Janaína, “Com Celeste, tipo mãe” quer dizer que Celeste é mãe da Janaína. O outro lado aparece sozinho na ficha da Celeste, como “filha”. Para acertar o feminino e o masculino, a Mesa usa o campo Gênero.</p>
    <h3>Mapa de relações</h3><p>Mostra um personagem no centro e as ligações dele. Dá para ver um grupo ou todos, e esconder tipos de relação. Em Um grupo e em Todos, arraste para mover o mapa e aproxime com a roda do mouse, com dois dedos ou com os botões + e −. O terceiro botão mostra tudo de uma vez. Conflito aparece em linha tracejada. Quando o tipo da relação não cabe entre os nomes, ele some e volta ao destacar a pessoa.</p>
    <h3>Árvore da família</h3><p>Montada só com as relações de família: pai, mãe, filho, irmão, marido, esposa, avô, neto e as parecidas. Cada pessoa aparece com o rosto, ou a inicial se não houver foto, e o ano de nascimento. Ela também se move e se aproxima, como o mapa.</p>
    <h3>Grupos</h3><p>Família, turma, equipe. O mesmo personagem pode estar em vários. A ficha mostra só os grupos dele. Toque em <strong>Escolher</strong> para marcar outros ou criar um novo. Na tela Grupos, cada grupo é um cartão que abre numa janela, e o mesmo botão marca quem participa.</p>
    ${ex('Três gerações da família Teles, montadas a partir das fichas.', 'Abrir a árvore', 'mnPm', 'arv')}${ex('Janaína no centro, com família, amizade, amor e conflito.', 'Abrir o mapa', 'mpVer', 'xpjana')}`],
    ['lugares', 'Lugares, objetos, mundo, glossário e ideias', `<h3>Lugares</h3><p>Têm três níveis: <strong>lugar</strong>, <strong>espaço</strong> e <strong>ambiente</strong>. Por exemplo: a vila, a casa, a cozinha. Escolha em Fica dentro de, ou acrescente os de dentro na ficha do maior. Uma cena na cozinha conta também para a casa e para a vila.</p><p>Apagar um lugar não apaga o que está dentro. Os de dentro sobem um nível.</p>
    <h3>Mapa</h3><p>Para histórias que se passam em Salvador e arredores. A aba aparece quando o projeto tem algum lugar de lá, como Pelourinho, Itapuã ou a própria Salvador. Em Compêndio › Lugares, toque em <strong>Mapa</strong>. O lugar com nome de bairro aparece sozinho; se o ponto não for aquele, use Mudar o ponto. Os outros ficam na lista Fora do mapa: toque em Pôr no mapa e depois no ponto certo. O que está dentro de um lugar fica junto dele até ganhar um ponto próprio. Tocar num lugar mostra a descrição, o que fica dentro e as cenas.</p><p>Aproxime com os botões, a roda do mouse ou dois dedos. De perto aparecem as ruas e os nomes delas.</p><h3>Regiões</h3><p>Um bairro, uma vila ou um quartel pode ser uma área em vez de um alfinete. No Mapa, toque no lugar e em <strong>Desenhar uma região</strong>. Arraste os pontos grandes para ajustar o contorno; arraste um ponto pequeno, no meio de um lado, para criar um canto novo; toque num canto e em Apagar canto para tirá-lo. No fim, toque em Concluir. O que fica dentro do lugar continua com o próprio alfinete. Ajustar o contorno e Tirar a região ficam no mesmo painel.</p><h3>Rotas</h3><p>Uma rota é um caminho entre dois pontos do mapa: uma estrada, a ronda de uma patrulha, uma travessia de barco. Em <strong>Rotas</strong>, ao lado do mapa, toque em Nova rota e marque a saída e a chegada: toque num lugar, em qualquer ponto do mapa ou escolha na lista. A Mesa busca o caminho pelas ruas de Salvador e arredores, de carro ou a pé, sem contar a mão das ruas. Pelo mar, ou fora dessa região, a linha é reta. Para mudar um trecho, arraste os pontos da linha e aproxime o mapa para ver mais pontos. No fim, toque em Guardar rota.</p><p>Em <strong>Áreas a evitar</strong>, na mesma aba, marque onde ninguém passa. A busca desvia dali e diz do que desviou. As rotas já guardadas não mudam: para refazer uma, toque em Ajustar a rota e em Buscar caminho pelas ruas.</p><p> Por terra a linha é cheia; a pé e pelo mar, tracejada. Toque numa rota para ler a descrição e a distância, ajustar ou apagar. Onde várias rotas passam juntas, cada toque mostra a seguinte. Esconder no mapa tira todas da vista sem apagar.</p><h3>Trajeto ao lado da cena</h3><p>Enquanto escreve, toque em <strong>Mais › Trajeto entre lugares</strong> ou em <strong>Trajeto até aqui</strong>, embaixo do lugar da cena. O painel já vem com o lugar da última cena e o desta, e você pode trocar os dois. Ele mostra a distância, o tempo e por quais lugares do livro se passa, e avisa se o caminho atravessa uma área a evitar.</p><p>Valem as rotas guardadas no Mapa, inteiras ou só um pedaço delas, e a Mesa emenda duas que se encontram. Se nenhuma serve, Buscar caminho pelas ruas procura um em Salvador e arredores. Esse caminho não fica guardado: para isso, crie a rota no Mapa.</p><p>O tempo é uma estimativa. Em <strong>Mudar os ritmos</strong>, diga quantos quilômetros se anda por hora na sua história, já contando paradas e estrada ruim. Vale para o projeto inteiro. A Mesa não compara o tempo com o horário das cenas.</p><h3>Google Maps</h3><p>Se você guardar uma chave do Google em ${ir('Ajustes › Google Maps', 'gmapa', 'ajSec')}, o Mapa passa a ser o do Google e serve para qualquer cidade: a aba aparece em todo projeto com lugares. Ao tocar em Pôr no mapa, a Mesa procura o nome da ficha no Google e mostra os resultados; escolha o certo, mude a pesquisa ou toque direto no mapa. O mapa mostra só os lugares do seu livro: o botão Nomes liga os nomes e os comércios do Google, que também aparecem sozinhos enquanto você escolhe um ponto. O botão Satélite mostra a foto vista de cima. Em histórias de Salvador, dá para voltar ao mapa da Mesa quando quiser. A chave de teste do Google é grátis e não pede cartão, com limite de uso por dia.</p>
    <h3>Objetos</h3><p>Só os que importam para a história: uma carta, uma chave, uma arma. A ficha já vem com Dono e Onde está, que podem mudar a partir de uma cena.</p>
    <h3>Mundo</h3><p>Notas sobre o que não é pessoa, lugar nem objeto: história, costumes, crenças, instituições. As categorias são suas. Cada nota é um cartão: toque nele e ela abre numa janela, que salva sozinha. Ao lado do texto ficam as fichas citadas na nota e as cenas em que o título dela aparece, e um toque leva até lá. Enquanto escreve, ache a nota pela busca (${k('Ctrl K')}): ela abre ao lado da cena, e Editar aqui muda o texto ali mesmo.</p>
    <h3>Glossário</h3><p>As palavras que só existem no seu livro, ou que nele querem dizer outra coisa. Em ${ir('Compêndio › Glossário', 'Glossario')}, toque em Novo termo e escreva o que quer dizer. Cada termo abre numa janela, com as cenas em que ele aparece. No texto, o termo ganha um sublinhado pontilhado: pare o mouse em cima para ler a definição. No celular, toque nele no modo Ler.</p>${ul(
      'Escreva o termo como deve aparecer. Com maiúscula, só vale com maiúscula: Clarão não marca “um clarão”. O plural entra sozinho; feminino e outras variações vão em Outras formas.',
      'A Gramática deixa de estranhar a palavra. Em Maiúsculas e minúsculas, você escolhe se ela também confere a grafia. Se o termo já está em Revisão › Regras, vale a regra de lá.',
      'Se você guardou termos em Mundo, na categoria Glossário, um botão passa todos para cá de uma vez. A nota sai de Mundo, e Desfazer volta tudo. Título com vírgula vira termo e outras formas.',
      'Termos das suas regras de maiúsculas aparecem como sugestão, para você só escrever a definição.',
      'Com uma IA conectada, <strong>Pedir termos à IA</strong> faz ela ler o livro e propor termos com definição. Cada um espera o seu Aceitar em Revisão › Propostas.',
      'O sublinhado pode ser desligado em Ajustes › Editor.')}
    <h3>Ideias</h3><p>Uma folha solta para o que ainda não virou cena.</p>
    ${ex('Ponta do Sal guarda o farol, a casa, o armazém e o cais, cada um com seus ambientes.', 'Abrir os Lugares', 'ver', 'Lugares')}${ex('A chave do farol troca de dono no epílogo.', 'Abrir a chave', 'abreFicha', 'xochave')}`]
  ]],
  ['Revisar', [
    ['avisos', 'Avisos, fios e regras', `<h3>Avisos</h3><p>A Mesa compara o texto com as fichas, as datas e as regras. O número ao lado de Revisão, no menu, diz quantas contradições estão pendentes. Ela confere sempre:</p>${ul(
      'cenas fora da ordem das datas;',
      'alguém em dois lugares no mesmo dia e horário;',
      'alguém que aparece depois de morrer ou ir embora;',
      'olhos e cabelo diferentes da ficha;',
      'idade que não combina com o Nascimento da ficha no dia da cena ou, sem ele, com o campo Idade;',
      'nome escrito diferente da ficha;',
      'fio resolvido antes de abrir.')}
    <p>Quando o aviso vem de uma palavra do texto, ele mostra a frase com a palavra grifada, e <strong>Ver no texto</strong> leva direto a ela.</p>
    <h3>Idade no texto</h3><p>Precisa do Nascimento na ficha e da data na cena. A Mesa lê frases em que a idade é claramente de alguém: “Helena tinha 12 anos”, “Helena, de 12 anos,”, “— Tenho 12 anos — disse Helena”. Lembranças (“quando Helena tinha 12 anos”), prazos (“dez anos depois”) e frases em que não dá para saber de quem é a idade ficam de fora, então a falta de aviso não garante que está tudo certo.</p>
    <p>Embaixo ficam os avisos de presença: gente que some por muitos capítulos, cena cheia e gente marcada como presente que parece só citada. Nesse último, <strong>Conferir</strong> mostra a frase de cada caso e você marca quem é só citado. Esses são lembretes, não erros, e não entram no número do menu.</p>
    <h3>Quem gera aviso de sumiço</h3><p>Depende do Papel na história, na ficha. Você escolhe a partir de quantos capítulos avisar.</p>${ul(
      '<strong>Protagonista e antagonista:</strong> avisa quando some e volta e quando não volta mais;',
      '<strong>Coadjuvante:</strong> avisa só quando não volta mais;',
      '<strong>Secundário, Mencionado e sem papel:</strong> não avisa. Podem aparecer uma vez e nunca mais.')}
    <p>Para fugir da regra com alguém, use <strong>Não avisar sobre</strong> no próprio aviso ou Avisar se sumir da história, na ficha. Capítulo sem texto não conta como ausência, e marcar o personagem numa cena futura, mesmo vazia, já vale como volta. Numa série, cada livro é contado em separado.</p>
    <h3>O aviso está errado?</h3><p>Toque em <strong>Está certo</strong>. Ele sai das pendências e vai para Confirmados por você, no fim da tela, de onde pode voltar.</p>
    <h3>Fios</h3><p>São as perguntas que o leitor espera ver respondidas. Escreva [?quem abriu a porta?] no ponto em que a dúvida nasce e [!quem abriu a porta?] onde ela se resolve, com a mesma pergunta. Também dá para cadastrar em ${ir('Revisão › Fios', 'Fios')}. Eles aparecem do mais antigo para o mais novo, em Abertos, Resolvidos ou Todos.</p><p>A linha de cada fio atravessa o livro, ou todos os livros da série. A bolinha cheia é a cena em que ele abre, o traço vai até onde você já escreveu e o anel é onde ele se resolve. Embaixo da pergunta está quanto o leitor espera, em capítulos e palavras. Capítulo sem texto não conta.</p><p>Em <strong>Editar</strong> você muda a pergunta, e as marcas dela no texto mudam junto, com Desfazer. Ali também escolhe os personagens do fio e, em <strong>Resolver até</strong>, um capítulo ou o fim de um livro. O fio só fica vermelho quando já existe texto depois desse prazo. Sem prazo, ele nunca fica: há pergunta que é feita para durar.</p>
    ${ex('Um dos fios do exemplo passou do prazo de propósito.', 'Abrir os fios', 'ver', 'Fios')}
    <h3>Regras</h3><p>Em ${ir('Revisão › Regras', 'regras', 'mnRv')}: personagem que só aparece a partir de uma data ou até uma data, palavra proibida e anotação, que a Mesa guarda sem conferir.</p><p><strong>Maiúscula ou minúscula:</strong> escreva os termos do jeito que devem aparecer, separados por vírgula. O plural entra sozinho. Se a palavra também existe com outro sentido, escolha Só quando é nome: a regra passa a valer em “um ferido” e deixa “foi ferido” em paz. Dá para limitar a regra a uma parte do livro e listar expressões que ficam como estão. O que fugir aparece em Gramática e estilo, no filtro Maiúsculas.</p><p><strong>Maiúsculas nas falas:</strong> o que acompanha a fala começa com minúscula, mesmo depois de ? ou !, e a fala que volta depois de uma pergunta ou exclamação começa com maiúscula.</p><p>A Mesa não entende a frase. Quando só o sentido decide (a mesma palavra como nome de uma criatura e como coisa comum), guarde uma Anotação e confira na leitura. A IA conectada também lê as regras e as anotações.</p>
    ${ex('Os avisos do exemplo foram postos de propósito. Resolva um deles para ver como funciona.', 'Abrir os avisos', 'ver', 'Canone')}`],
    ['gramatica', 'Gramática, estilo e análise', `<h3>Gramática</h3><p>${ir('Revisão › Gramática e estilo', 'Revisao')}, na parte Gramática, lê o livro, um capítulo ou uma cena e aponta concordância, crase, acento, pontuação e ortografia. Cada ponto tem botão para trocar, abrir no texto ou dizer que está certo. Nas falas, ela só cobra o que é erro em qualquer registro, e uma caixa liga a norma culta também ali.</p><p><strong>Várias de uma vez:</strong> marque a caixa ao lado do tipo de erro, ou Selecionar tudo o que aparece, e toque em Aceitar selecionadas. Só entra o que está à vista: use os filtros para juntar, por exemplo, só as de Pontuação. Quando há mais de uma sugestão, entra a primeira, a do botão colorido. Desfazer, na faixa embaixo, volta todas, e o texto de antes fica no Histórico da cena.</p><p>Tudo roda no seu aparelho, sem enviar o texto. Na primeira vez precisa de internet para baixar o dicionário. Ela não substitui um revisor.</p>
    <h3>Estilo</h3><p>Na ${ir('mesma aba', 'estilo', 'mnRv')}, em Escolhas de estilo, ficam dois hábitos que pesam na leitura. Nada ali é erro.</p>${ul(
      '<strong>Advérbios em -mente:</strong> só os que costumam sobrar na narração. São três casos: o verbo já diz (gritou ruidosamente), a emoção vem explicada junto do verbo de fala (disse tristemente) e o reforço é vazio (completamente vazio). Os outros não aparecem;',
      '<strong>Palavras repetidas:</strong> a mesma palavra a poucas linhas de distância, na mesma cena. Nomes próprios, palavras de ligação, verbos muito comuns e falas não contam. As repetições mais leves ficam escondidas até você marcar a caixa.')}
    <p><strong>Abrir no texto</strong> leva à cena com todas as ocorrências daquele aviso destacadas em azul, na gramática e no estilo. O destaque acompanha enquanto você edita, some de cada palavra que você troca e não entra no texto nem nos arquivos. Nas palavras repetidas, o botão Sinônimos mostra opções para a que está em vista. Para tirar, use Tirar destaque ou saia da cena. <strong>Voltar à Gramática e estilo</strong> leva de novo à lista, no ponto em que você estava. Os outros avisos da Revisão também têm o seu Voltar acima do texto.</p><p>Usou de propósito? Toque em <strong>Aceitar como está</strong>. Para vários, marque as caixas, ou Selecionar tudo o que aparece, e use o botão no alto da lista. O texto não muda, e Desfazer volta todos. Nas repetições, um termo próprio da história pode ser liberado no projeto todo. O que você aceita sai da lista e pode voltar em Aceitos por você, no fim da tela.</p>
    <h3>Análise</h3><p>${ir('Revisão › Análise', 'numeros', 'mnRv')} mostra as palavras por capítulo, metas, presença e falas de cada personagem, quem narra cada parte e os trechos que você marcou.</p><p><strong>Palavras por capítulo:</strong> um gráfico na ordem de leitura, com a média do livro na linha tracejada, e a lista em números, com cenas, palavras e a fatia de cada capítulo no livro. Numa série, cada livro tem o seu, todos na mesma escala. Capítulo ainda sem texto aparece com zero e não entra na média. Toque num capítulo para abrir a primeira cena dele.</p><p>Na presença, cada personagem tem uma bolinha por capítulo, maior quando o nome aparece mais vezes. O anel vazio é quem está na cena sem ter o nome no texto. O círculo tracejado é quem só foi citado, e não conta como presença. Quem está sumido há mais tempo vem primeiro, e o vermelho segue os avisos de sumiço. Toque no rosto para abrir a ficha.</p>
    ${ex('A água no armazém tem erros de propósito para a Gramática achar.', 'Revisar o exemplo', 'ver', 'Revisao')}`]
  ]],
  ['Guardar e publicar', [
    ['publicar', 'Baixar o livro', `<h3>Baixar o livro</h3><p>${ir('Publicar', 'Publicar')} gera Word, PDF, ePub e texto. Numa série, escolha o livro antes. Fios, trechos marcados, notas e resumos não saem no arquivo.</p>
    <p>Word, PDF e ePub levam uma página de sumário antes do texto. Ao abrir o Word, ele pode perguntar se deve atualizar os campos do documento: responda Sim, para conferir os números das páginas. No PDF, os números saem pelo Chrome ou pelo Edge; em outros navegadores, como o do iPhone, o sumário vai sem eles.</p>
    <h3>Miolo</h3><p>${ir('Publicar › Miolo', 'miolo', 'mnPub')} mostra as páginas como elas saem no PDF. Escolha o formato, a letra, o tamanho, a entrelinha, as margens, a abertura do capítulo e o que separa as cenas, e a prévia acompanha. O formato é o mesmo de Capa e lombada. Numa série, cada livro tem os próprios ajustes.</p>${ul(
      '<strong>Capitular</strong> aumenta a primeira letra do capítulo. Ela não aparece quando ele abre com uma fala ou com um parágrafo muito curto.',
      '<strong>Só na direita</strong> faz o capítulo começar sempre na página da direita e põe páginas em branco onde for preciso, inclusive na dedicatória e no sumário.',
      '<strong>Usar na lombada</strong> leva o número de páginas da prévia para o cálculo da capa. Se você continuar escrevendo, toque de novo no fim.')}<p>Para a gráfica, baixe o PDF pelo Chrome ou pelo Edge no computador, com a escala em 100% e as margens no padrão. O Word continua em folha A4, para revisão.</p>
    <h3>Página de créditos</h3><p>Em ${ir('Publicar › Antes e depois', 'extras', 'mnPub')}, preencha ano, edição, editora, ISBN e quem fez o livro. A página sai no verso da folha de rosto, e só existe se algum campo tiver algo. A Mesa avisa quando os números de um ISBN não conferem. O impresso e o e-book usam ISBNs diferentes.</p>
    <h3>Antes de publicar</h3><p>Com uma IA conectada, ${ir('Publicar › Análise editorial', 'analise', 'mnPub')} traz o parecer de um leitor beta, de um editor e de quem prepara o original. Veja em Análise editorial, neste manual.</p>
    <h3>Contorno</h3><p>É o plano em texto corrido: resumo, data, lugar, personagens e tramas de cada cena.</p>
    <h3>Capa e lombada</h3><p>Envie a imagem da frente aqui ou direto no Início. Para a gráfica, a Mesa calcula a lombada pelo papel e pelas páginas e baixa um gabarito no tamanho certo.</p>`],
    ['analise', 'Análise editorial', `<p>${ir('Publicar › Análise editorial', 'analise', 'mnPub')} pede à IA conectada que leia o livro inteiro e escreva um parecer. Numa série, escolha o livro. Precisa de uma IA ligada em ${ir('Ajustes › Conectar uma IA', 'ia', 'ajSec')}.</p>
    <h3>As três leituras</h3>${ul(
      '<strong>Leitor beta:</strong> lê na ordem, sem ver fichas, plano, resumos nem o título interno das cenas. Conta onde se perdeu, o que não convenceu, os furos que achou e onde largaria o livro.',
      '<strong>Editor sênior:</strong> conhece o plano e as fichas e compara a intenção com o que está na página: estrutura, trama, personagens, ponto de vista, ritmo, diálogo, prosa, abertura e final.',
      '<strong>Preparação final:</strong> confere continuidade, fios abertos, nomes e termos escritos de dois jeitos, fatos do mundo real, citações e riscos, e o que ainda está vazio na Mesa, como sinopse, créditos e ISBN.')}
    <p>Faça nesta ordem e resolva cada parecer antes do seguinte. A preparação final perde o valor se a história mudar depois dela.</p>
    <h3>Pedir</h3><p>Toque em <strong>Pedir a leitura</strong>. Com chave de API, ela acontece na conversa da Mesa e custa bem mais do que revisar uma cena. Sem chave, a Mesa abre a IA conectada com o pedido escrito, e você só envia. Numa conversa que já estava aberta, a IA pode não enxergar a análise: comece outra. Se a leitura parar no meio, toque em <strong>Continuar a leitura</strong>. O que já foi anotado fica guardado.</p>
    <h3>Ler o parecer</h3><p>Ele traz um veredito, por onde começar, o que funciona e os pontos, do mais grave ao detalhe. Cada ponto cita o trecho, e a Mesa só aceita trecho que existe mesmo no texto. <strong>Ver no texto</strong> abre a cena com ele destacado, e Voltar ao parecer, acima do texto, ou Esc leva de volta. Se você já mudou o trecho, o ponto avisa. A Mesa diz também se alguma cena ficou de fora da leitura.</p>
    <h3>Decidir</h3><p>Marque <strong>Resolvido</strong> ou <strong>Não concordo</strong>, com o motivo se quiser: a próxima leitura conhece a sua resposta. <strong>Pedir ajuda para resolver</strong> leva aquele ponto à IA. O que ela propuser chega em Revisão › Propostas e espera o seu Aceitar.</p><p>O parecer é a opinião de uma máquina, que também erra e às vezes estranha o que é estilo. Use para preparar o livro antes dos leitores e do editor, não no lugar deles.</p>`],
    ['leitores', 'Leitores convidados', `<p>${ir('Publicar › Leitores', 'leitores', 'mnPub')} abre o livro para quem você convidar, com comentários em cada parágrafo.</p>
    <h3>Publicar cenas</h3><p>Em Cenas aparecem só as cenas marcadas como Pronta. Publique uma por uma ou o capítulo de uma vez. Se uma cena publicada voltar para Rascunho ou Revisar, ela continua no ar até você tocar em Retirar, e só volta a ser atualizada quando estiver Pronta. O convidado só vê o que estiver publicado, nunca as fichas, as notas, o plano ou o título interno da cena. O que vai para o ar é uma cópia: se você mexer no texto depois, a Mesa avisa que a cena mudou, e os leitores só recebem a versão nova quando você tocar em Atualizar. Retirar tira a cena do ar e guarda os comentários.</p>
    <h3>Convidar</h3><p>Em Convidados, escreva o nome da pessoa e mande o link que a Mesa copia. Ela não precisa de conta. Cada link é de uma pessoa só e vale para o projeto inteiro, então numa série ele mostra todos os livros com cenas publicadas. Quem recebe o link consegue entrar; se ele se espalhar, desative.</p>
    <h3>Reações</h3><p>No mesmo balão, o leitor pode só tocar num sinal, sem escrever: amei, ri, que surpresa, que triste ou não entendi. É uma reação por pessoa em cada parágrafo, e ela pode trocar ou tirar. Você vê quem reagiu em Comentários, junto do trecho, e em Ver como leitor. Um convidado não vê a reação do outro. Reações não entram no número de novos do menu.</p>
    <h3>Comentários</h3><p>O leitor toca no balão ao lado do parágrafo. Só você lê: um convidado nunca vê o comentário nem o nome de outro. Ele vê os próprios comentários e as suas respostas a eles. Em Comentários você lê tudo junto do trecho comentado, responde, apaga e abre a cena naquele ponto. O número no menu Publicar mostra quantos são novos.</p><p>Se você editar o parágrafo e atualizar a cena, os comentários continuam nele. Se o parágrafo sair do texto, só você continua vendo o que foi dito ali.</p>
    <h3>Ver como leitor</h3><p>Abre a página de leitura, com os comentários de todos à vista só para você. O que você comentar por ali num parágrafo aparece para todos os convidados, marcado como autor. Serve para deixar uma pergunta. Se responder dentro desse seu comentário, todos também veem; para falar com uma pessoa só, responda no comentário dela.</p>`],
    ['ia', 'Conectar uma IA', `<p>Em ${ir('Ajustes › Conectar uma IA', 'ia', 'ajSec')} você põe o Claude, o ChatGPT ou o Gemini para conversar sobre o seu livro. Há dois jeitos: no aplicativo da IA, com a conta que você já tem lá, ou aqui na Mesa, com uma chave de API.</p>
    <h3>No aplicativo da IA</h3><p>Escolha a IA, copie o endereço da Mesa e siga os passos da tela. No fim, a Mesa abre uma página para você escolher <strong>um projeto</strong> e permitir. Cada serviço decide em quais planos e países isso funciona. Para trocar de projeto, desligue e conecte de novo.</p>
    <h3>Aqui na Mesa, com chave de API</h3><p>A chave é criada no site do serviço, numa conta separada da assinatura e cobrada pelo uso. Cole em Aqui na Mesa, escolha o modelo e toque em Conversar. O botão Conversa, no pé do menu, abre e fecha o painel ao lado do texto. A IA lê o projeto aberto e sabe qual cena está na tela. No fim do painel aparece quanto a conversa já consumiu. Nova começa do zero, o que também sai mais barato, porque a cada mensagem a conversa inteira é enviada de novo. A conversa não fica guardada: ela some quando você fecha a aba, troca de projeto ou troca de modelo.</p><p>A chave fica só neste aparelho e é apagada quando você sai da conta. No celular ou em outro computador, é preciso colar de novo.</p>
    <h3>Revisar uma cena</h3><p>Na tela de escrever, o botão Revisar pede à IA que leia a cena e proponha correções e ajustes. Com chave de API, tudo acontece no painel da conversa, e cada revisão é cobrada na sua conta da API. Sem chave, a Mesa abre a IA conectada com o pedido escrito, e você só envia; no Gemini, é preciso colar. Para o Claude, dá para indicar em Conectar uma IA o projeto que deve abrir, do chat ou do Claude Code; no Claude Code, também é preciso colar o pedido, que já vai copiado.</p>
    <h3>O que ela pode fazer</h3><p>Ler as cenas, as fichas e o plano do projeto, e propor mudanças: trocar um trecho, acrescentar texto, criar cena em rascunho, mudar detalhes da cena, pôr a cena numa trama, completar ou criar ficha, anotar em Mundo e Ideias, completar uma nota de mundo, pôr ou corrigir um termo do glossário, abrir fio e escrever premissa, tema e sinopse. Pergunte onde você parou, e ela diz qual foi a última cena em que você escreveu, com um link que abre a Mesa direto nela. Ela não apaga cenas nem fichas e não vê os outros projetos.</p>
    <h3>Trazer anotações antigas</h3><p>Em ${ir('Compêndio', 'Compendio')}, toque em <strong>Trazer anotações</strong> e guarde o arquivo: Word (.docx), .txt, .md ou texto colado. Depois toque em <strong>Pedir que leia</strong>. Com chave de API, a leitura acontece na conversa da Mesa. Sem chave, a Mesa abre a IA conectada com o pedido escrito, e você só envia. A IA procura o que já existe, inclusive com outro nome, e propõe completar em vez de repetir. Se a anotação contradiz o livro, ela pergunta na conversa.</p><p>O cartão de cada proposta avisa quando já existe algo com nome parecido. O arquivo fica guardado na sua conta, fora do livro, e a IA conectada a este projeto pode ler. Quando terminar, apague ali mesmo.</p>
    <h3>Você decide</h3><p>O que ela propõe aparece na conversa, se você estiver usando o painel, e sempre em ${ir('Revisão › Propostas', '', 'prIr')}. Cada correção vem separada, com o próprio Aceitar e Recusar. Você vê o motivo, o que está no livro agora e como ficaria. Na tela de escrever, o botão Revisões mostra a mesma lista ao lado do texto, começando pela cena aberta; nas propostas de outras cenas, Ir para a cena leva até lá. Ver no texto abre a cena com o trecho destacado em azul e a troca escrita acima. <strong>Voltar às propostas</strong>, ali mesmo, devolve você à lista no ponto em que estava. Aceite ou recuse uma por uma, ou marque as caixas e toque em <strong>Aceitar selecionadas</strong>. Selecionar todas deixa de fora as que mudaram no livro depois da proposta, para você comparar antes; no painel ao lado do texto, ele pega só as da cena aberta. Desfazer, na faixa embaixo, volta o lote inteiro. Ao recusar, dá para dizer por quê, e a IA lê a resposta. Antes de aplicar, a Mesa guarda uma cópia no Histórico. Se o trecho mudou depois da proposta, ela avisa e não deixa aceitar.</p>
    <h3>Desligar</h3><p>No aplicativo da IA: em Conexões ligadas, toque em Desligar, e ela perde o acesso na hora. Aqui na Mesa: toque em Apagar a chave. O que ela já leu fica nas conversas da sua conta naquele serviço.</p>`],
    ['guardar', 'Onde fica guardado', `<h3>Nuvem e aparelho</h3><p>O projeto fica neste aparelho e na sua conta. Sem internet dá para continuar, e as mudanças sobem quando a conexão volta. Se dois aparelhos mudarem o mesmo projeto sem se falar, a Mesa pergunta qual versão manter e baixa a outra.</p>
    <h3>Voltar a uma versão antiga</h3><p>No editor, toque em Mais › Histórico. <strong>Esta cena</strong> guarda as oito últimas versões dela. <strong>Comparar</strong> põe a versão antiga ao lado do texto de agora, com as diferenças destacadas: escolha os trechos que quer de volta e toque em Aplicar. O texto de antes continua no Histórico. <strong>Livro inteiro</strong> guarda cópias automáticas, permite salvar uma com nome e restaurar um capítulo ou tudo. Nele, Comparar a cena aparece nas cenas que mudaram.</p>
    <h3>Cópias suas</h3><p>Em ${ir('Ajustes › Backup', 'backup', 'ajSec')} você baixa o projeto completo num arquivo e pode ligar a cópia automática no Google Drive. Para abrir um backup sem mexer no que já existe, use A partir de um backup, em ${ir('Seus projetos', '', 'projetos')}.</p>
    <h3>Apaguei sem querer</h3>${ul(
      '<strong>Uma cena:</strong> está no Arquivo, no fim de Plano › Lista.',
      '<strong>Um trecho:</strong> Histórico › Esta cena › Comparar.',
      '<strong>Uma ficha:</strong> restaure uma cópia em Histórico › Livro inteiro. Isso volta o projeto todo, então salve antes uma versão com nome.',
      '<strong>Um projeto:</strong> está na Lixeira, no fim de Seus projetos.')}`],
    ['ajustes', 'Ajustes e atalhos', `<h3>O que dá para mudar</h3>${ul(
      `${ir('Editor', 'editor', 'ajSec')}: letra, espaçamento e correções automáticas.`,
      `${ir('Partes do programa', 'partes', 'ajSec')}: esconda o que você não usa. Nada é apagado.`,
      `${ir('Aparência', 'aparencia', 'ajSec')}: tema, claro ou escuro e cores.`,
      `${ir('Acessibilidade', 'acess', 'ajSec')}: tamanho de tudo, contraste e letra para dislexia.`,
      `${ir('Instalar o app', 'instalar', 'ajSec')}: para abrir a Mesa como programa no computador ou no celular.`)}
    <p>Editor, partes e aparência ficam guardados em cada projeto. Acessibilidade vale para o aparelho.</p>
    <h3>Os atalhos mais úteis</h3>${tab(['Tecla', 'O que faz'], [
      ['@', 'No texto: chamar uma ficha ou criar outra'], [k('Ctrl K'), 'Buscar cena, ficha, nota de Mundo, tela, assunto deste manual ou trecho'], [k('Ctrl H'), 'Buscar e substituir no livro inteiro'], [k('Ctrl E'), 'Alternar entre escrever e ler'], [k('Ctrl Shift F'), 'Foco'], [k('Ctrl M'), 'Marcar o trecho selecionado'], [k('Ctrl Alt M'), 'Anotar no trecho selecionado'], [k('Ctrl Alt D'), 'Sinônimos e significado da palavra'], [k('Ctrl Alt ↓') + ' ' + k('↑'), 'Próxima cena e cena anterior'], [k('Ctrl Alt N'), 'Nova cena depois desta']])}
    <p>No Mac, use Cmd no lugar de Ctrl. A lista completa está em ${ir('Ajustes › Atalhos de teclado', 'atalhos', 'ajSec')}.</p>`],
    ['duvidas', 'Dúvidas comuns', `<h3>Escrevi o nome e ele não ficou colorido</h3><p>Confira se existe ficha com esse nome e se o apelido usado está nela. Um sobrenome que serve para mais de uma ficha, ou que também é palavra comum, só vale se estiver em Apelidos. Em lugares e objetos, veja o campo Como aparece no texto: um nome todo em minúsculas não conta.</p>
    <h3>O personagem ficou como citado, mas está na cena</h3><p>A Mesa lê a frase e às vezes erra, ou você já o passou para citado uma vez, e ela não desfaz a sua escolha. Toque em <strong>Está presente?</strong>, ao lado do nome, em Nesta cena.</p>
    <h3>A idade não aparece</h3><p>Faltam o Nascimento na ficha ou a data na cena.</p>
    <h3>A cena não está na Linha do tempo</h3><p>Ela está sem data, ou há um filtro ligado no topo da tela.</p>
    <h3>Mudei a ficha e a cena mostra o dado antigo</h3><p>A ficha ao lado do texto mostra como a pessoa é <em>naquela cena</em>. Veja se a mudança foi feita em outro livro, em outra parte ou a partir de uma cena posterior.</p>
    <h3>Uma tela sumiu do menu</h3><p>Ela pode estar desligada em ${ir('Ajustes › Partes do programa', 'partes', 'ajSec')}.</p>
    <h3>Não achei a resposta</h3><p>Mande em ${ir('Feedback', '', 'feedback')}, com prints se ajudar. Você acompanha por lá quando for resolvido.</p>`]
  ]]
]
// O que está errado de propósito no exemplo, para mostrar os avisos.
const AVISOS = [
  ['Seu Otávio aparece depois de morrer', 'Ele só é lembrado em A ponte. É o caso de tocar em Está certo, ou de tirá-lo de Quem está na cena.'],
  ['Tomás em dois lugares', 'Em 9 de janeiro, ele está no depósito às 16h e no cais às 16h20. Mude o horário de uma das cenas.'],
  ['Olhos azuis', 'A ficha da Janaína diz castanhos, e A planta escondida diz azuis.'],
  ['A palavra “celular”', 'Há uma regra que proíbe celular na vila, e Quatro xícaras usa a palavra.'],
  ['“Janaina” sem acento', 'O aviso oferece trocar no texto.']
]
const exemploH = (aberto) => `<p>É uma série pequena, inventada para mostrar a Mesa funcionando: dois livros, treze cenas, personagens, lugares, objetos, tramas e avisos. Mexa à vontade. Ele é um projeto separado e nada do que você fizer nele chega aos seus livros.</p>
  <div class="row mnb">${aberto ? '<button class="p" data-a="ver" data-i="Inicio">Ir para o Início do exemplo</button><button data-a="mnZera">Voltar o exemplo ao começo</button>' : '<button class="p" data-a="mnEx" data-i="ver" data-d="Inicio">Abrir o projeto de exemplo</button>'}<button data-a="projetos">Seus projetos</button></div><p class="m" id="mnM" role="status"></p>
  <p>${aberto ? 'Você está nele agora. Para voltar ao seu livro, abra Seus projetos.' : 'O seu projeto é salvo antes, e você volta a ele por Seus projetos.'}</p>
  <h3>Um passeio de cinco minutos</h3>${ol(
    `<button class="mnl" data-a="mnEx" data-i="cena" data-d="xccafe">O café do avô</button>: clique no nome da Janaína e veja a ficha abrir ao lado, com a idade dela naquele dia.`,
    `<button class="mnl" data-a="mnEx" data-i="cena" data-d="xcponte">A ponte</button>: clique de novo no nome dela. É o segundo livro, e a mesma ficha agora mostra 22 anos, cabelo curto e outro cargo.`,
    `<button class="mnl" data-a="mnEx" data-i="pv" data-d="quadro">Quadro</button>: arraste um cartão para outro capítulo e veja o menu mudar junto.`,
    `<button class="mnl" data-a="mnEx" data-i="mnPm" data-d="arv">Árvore da família</button>: ninguém desenhou, ela saiu das relações nas fichas.`,
    `<button class="mnl" data-a="mnEx" data-i="ver" data-d="Tempo">Linha do tempo</button>: cenas, acontecimentos e nascimentos na ordem da história.`,
    `<button class="mnl" data-a="mnEx" data-i="ver" data-d="Canone">Avisos</button>: resolva um e veja o número do menu diminuir.`)}
  <h3>Os erros que estão lá de propósito</h3>${ul(...AVISOS.map(([a, b]) => `<strong>${a}.</strong> ${b}`))}<p>A cena A água no armazém também tem erros de português, para testar a Gramática.</p>`

const TODOS = MANUAL.flatMap(([, l]) => l)
const texto = (id, h, aberto) => id === 'exemplo' ? exemploH(aberto) : h.replaceAll('<div class="mnx"><p>', aberto ? '<div class="mnx"><p>' : '<div class="mnx" title="Abre o projeto de exemplo. O seu continua guardado."><p>')
const sem = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const limpo = (h) => sem(h.replace(/<[^>]+>/g, ' ').replace(/&\w+;/g, ' '))
// Busca: cada bloco (título e o que vem até o próximo) ou linha de tabela que tenha todas as palavras.
function busca (q, aberto) {
  const ws = sem(q).split(/\s+/).filter(Boolean), tem = (h) => { const t = limpo(h); return ws.every((w) => t.includes(w)) }, out = []
  for (const [id, t, h0] of TODOS) {
    const h = texto(id, h0, aberto), bl = h.split(/(?=<h3>)/), ach = []
    for (const b of bl) {
      const tb = b.match(/<tbody>(.*?)<\/tbody>/s)
      if (tb) {
        const ls = tb[1].split(/(?=<tr>)/).filter(tem)
        if (ls.length) { ach.push(b.replace(tb[0], `<tbody>${ls.join('')}</tbody>`)); continue }
        if (tem(b.replace(tb[0], ''))) ach.push(b)
      } else if (tem(b)) ach.push(b)
    }
    if (ach.length || tem(t)) out.push(`<section class="mnr"><h2><button class="mnl" data-a="mn" data-i="${id}">${t}</button></h2>${ach.join('')}</section>`)
  }
  return out.join('') || `<p class="m">Nada com “${esc(q)}” no manual. Tente outra palavra, ou pergunte em ${ir('Feedback', '', 'feedback')}.</p>`
}
export const manualTemas = () => TODOS.map(([id, t]) => [id, t])
// Miolo (só a parte da direita), para a busca não redesenhar o campo em que se digita.
export function manualC (sec, q, aberto) {
  if (q.trim().length > 1) return `<div class="mnc">${busca(q, aberto)}</div>`
  const i = Math.max(0, TODOS.findIndex(([id]) => id === sec)), [id, t, h] = TODOS[i], an = TODOS[i - 1], pr = TODOS[i + 1]
  return `<div class="mnc"><h2>${t}</h2>${texto(id, h, aberto)}<div class="mnp">${an ? `<button data-a="mn" data-i="${an[0]}">← ${an[1]}</button>` : '<span></span>'}${pr ? `<button data-a="mn" data-i="${pr[0]}">${pr[1]} →</button>` : ''}</div></div>`
}
export function manualH (sec, q, aberto) {
  const s = TODOS.some(([id]) => id === sec) ? sec : TODOS[0][0]
  return `<div class="aj mn"><nav class="aji" aria-label="Assuntos do manual"><input id="mnQ" type="search" autocomplete="off" aria-label="Buscar no manual" placeholder="Buscar no manual" value="${esc(q)}"><select id="mnS" aria-label="Assunto do manual">${MANUAL.map(([g, l]) => `<optgroup label="${g}">${l.map(([id, t]) => `<option value="${id}"${id === s ? ' selected' : ''}>${t}</option>`).join('')}</optgroup>`).join('')}</select>${MANUAL.map(([g, l]) => `<h4>${g}</h4>${l.map(([id, t]) => `<button data-a="mn" data-i="${id}" aria-current="${id === s}">${t}</button>`).join('')}`).join('')}</nav><div class="ajc" id="mnC">${manualC(s, q, aberto)}</div></div>`
}
window.MESA = Object.assign(window.MESA || {}, { manualH, manualC, manualTemas })
