// Projeto de exemplo do Manual: uma série pequena, inventada para isto, com um pouco de tudo o que a Mesa faz.
// Regras: nada aqui vem dos livros de quem usa a Mesa. Os avisos da Revisão são de propósito (AVISOS no manual.js explica cada um);
// ao mudar um texto, confira se eles continuam aparecendo. As datas de escrita são contadas a partir de hoje, para o Início e as metas terem o que mostrar.
const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const longa = (s) => { const t = new Date(s + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1) }
const pal = (s) => (s.match(/[\p{L}\p{N}]+/gu) || []).length

const T = {
  luz: `A lâmpada do farol girava devagar, e a cada volta o mar aparecia e sumia de novo.

Seu Otávio contou as voltas, como fazia desde moço. Na décima segunda, viu a *Boa Hora* passar pela ponta das pedras com uma lanterna só na proa.

— Isso é hora de sair, Joaquim? — ele disse, embora o filho não pudesse ouvir.

O barco ficou parado um instante no clarão. Depois a luz girou, o escuro voltou, e quando a lâmpada passou outra vez não havia mais nada em cima da água.

Seu Otávio esperou mais doze voltas. Esperou até amanhecer. [?o que aconteceu com Joaquim?]`,
  cafe: `Janaína desceu a escada ainda de meia. A cozinha cheirava a café e a querosene, como sempre.

— Você ainda nem fez vinte e anda feito alma penada — disse Seu Otávio, sem tirar os olhos do bule.

— Bom dia pro senhor também.

Celeste estava de pé junto da janela com um envelope aberto na mão. Bento, do outro lado da mesa, molhava o pão no café e fingia que não estava vendo.

— É do Dário — ela disse. — Ele quer comprar o farol.

Seu Otávio pôs o bule na mesa com cuidado, como se fosse de vidro. ==Ninguém falou o nome de Joaquim, mas todos olharam para a cadeira vazia.==

— O farol não é meu para vender — disse ele, por fim. — É de quem está no mar.`,
  proposta: `Dário Falcão recebia as pessoas no fundo do armazém, atrás de uma mesa grande demais para a sala.

— Um hotel, Celeste. Trinta quartos, emprego para a vila inteira. O farol virou enfeite, você sabe disso.

Lívia ouvia da porta, com o caderno de contas contra o peito. O pai usava a voz de quem já tinha decidido. [?Dário vai derrubar o farol?]

— Meu sogro não assina — disse Celeste.

— Seu sogro tem setenta e quatro anos. Eu sei esperar.

Celeste saiu sem apertar a mão dele. Ao passar por Lívia, parou.

— Você sabia?

Lívia abriu a boca e não disse nada.`,
  mapa: `O depósito não tinha janela. Lívia acendeu a luz e afastou duas caixas de sardinha até aparecer a gaveta de mapas.

— Se o meu pai me pega aqui, eu morro — ela disse.

Janaína já estava ajoelhada no chão. Havia uma planta do terreno do farol com carimbo da prefeitura, e em cima dela, a lápis, um retângulo do tamanho de um hotel.

— Olha a data — disse Janaína. — Ele fez isso antes de o meu pai sumir.

Tomás, encostado na porta, tirou o boné.

— Então ele já sabia que ia precisar do terreno.

A luz bateu no rosto de Janaína, nos olhos azuis muito parados. Lívia nunca tinha visto a amiga calada por tanto tempo.`,
  cais: `Tomás e Bento pescavam no cais desde o começo da tarde, sem pegar nada.

— Você gosta da minha irmã — disse Bento.

— Eu gosto é de silêncio pra pescar.

— Gosta, sim. Quando ela passa você esquece a isca.

Tomás olhou o anzol. Estava vazio. Bento riu tanto que quase derrubou o balde.`,
  diario: `Janaína esperou o avô dormir para subir. Eram cento e doze degraus até a sala da lanterna, e ela sabia de cor quais rangiam.

A chave do farol abria também o armário de ferro. Lá dentro, embrulhado num pano, estava o diário de bordo da *Boa Hora*.

Ela virou as páginas devagar. Vento, maré, quantidade de peixe. A letra do pai era pequena e deitada. Em vinte de agosto de 1989 havia só uma linha:

{c}*Levo os papéis para Cabo Frio. Dário não pode saber.*

A folha seguinte tinha sido arrancada. [?quem arrancou a página do diário?]

A lâmpada passou por cima dela uma vez, duas, três. Janaína fechou o diário e percebeu que estava contando as voltas, igual ao avô.`,
  retrato: `O fotógrafo tinha vindo de Cabo Frio e cobrava por chapa, então ninguém podia piscar.

— Janaína, olha para o passarinho — disse Joaquim.

— Que passarinho?

Celeste riu, e foi nessa hora que a máquina disparou. É por isso que, na única fotografia em que os três aparecem juntos, a mãe está rindo, o pai está olhando para a mãe e a menina procura no céu um passarinho que não existe.`,
  ressaca: `O mar subiu pela escada do cais antes das dez. Às onze, a vila inteira estava sem luz, menos o farol.

Seu Otávio girava a manivela com as duas mãos. O motor tinha afogado, e a lâmpada só rodava se alguém rodasse por ela.

— Vô, deixa comigo.

— Conta, menina. Conta as voltas em voz alta.

Foi assim que Dário os encontrou, encharcado, com o chapéu na mão. Tomás vinha atrás, segurando o lampião.

— Meu barco está lá fora — disse Dário. — Com seis homens.

Seu Otávio não parou de girar.

— Então conta também.

Contaram os quatro. Na volta duzentos e nove, a primeira luz apareceu na ponta das pedras. Na trezentos e quarenta, Seu Otávio sentou no degrau, disse que ia só descansar o braço e entregou a manivela para a neta.

Dário tirou do bolso uma folha dobrada em quatro, amarela de tão velha.

— Fui eu que arranquei — disse. — Achei que ela me culpava. [!quem arrancou a página do diário?]

Quando o motor voltou, já de manhã, ninguém conseguiu acordar o velho.`,
  acesa: `No sétimo dia, Celeste subiu os cento e doze degraus pela primeira vez em nove anos.

Janaína tinha limpado a lente. Bento segurava o pano e o balde, muito sério.

— Quem vai acender? — perguntou ele.

Celeste olhou a chave de latão na palma da mão. Depois a entregou à filha.

— Conta para mim — ela disse.

A luz varreu a água, a pedra, a vila. *Uma.*`,
  ponte: `A ponte nova encurtava o caminho em quarenta minutos e tirava toda a graça de chegar.

Janaína desceu do ônibus com uma mala só. O cabelo curto deixava a nuca exposta ao vento, e ela tinha se esquecido daquele vento.

Tomás estava encostado na caminhonete da prefeitura.

— Você demorou cinco anos — ele disse.

— Você contou?

— Alguém tinha que contar.

Ela procurou o farol por cima do ombro dele. Estava apagado. Seu Otávio teria dito que um farol apagado é só uma parede.`,
  semavo: `Celeste ainda punha quatro xícaras na mesa. Janaína guardou uma no armário sem dizer nada.

— O Bento não vem? — perguntou.

— Seu irmão trabalha para o Dário agora.

O café estava fraco. Do lado de fora, alguém batia estacas no terreno do farol, uma pancada a cada seis segundos, no tempo exato de meia volta da lâmpada.

— Ele mandou um recado pelo celular do capataz — disse Celeste. — Quer conversar com você. Só com você, Janaina.`,
  agua: `Choveu tres dias seguidos e no quarto houveram duas enchentes, uma de manhã e outra de noite.

A água entrou no armazém pela porta dos fundos. Lívia tirou os livros de contas da prateleira de baixo, mas as caixa já estavam boiando.

— Deixa isso — disse Dário. — Pega o cofre.

Fazem dez anos que ninguém abre aquele cofre, ela pensou.`
}

const ID = { jana: 'xpjana', otavio: 'xpotavio', celeste: 'xpceleste', joaquim: 'xpjoaquim', bento: 'xpbento', zulmira: 'xpzulmira', dario: 'xpdario', livia: 'xplivia', tomas: 'xptomas', rute: 'xprute' }
const F = 'xlfarol', L = { ponta: 'xlponta', farol: F, lanterna: 'xllanterna', casa: 'xlcasa', cozinha: 'xlcozinha', armazem: 'xlarmazem', deposito: 'xldeposito', cais: 'xlcais', cabo: 'xlcabo' }

function cena (id, cap, tit, data, hora, lug, pov, pres, x = {}) {
  return { id: 'xc' + id, lv: 'xv1', pt: '', cap, tit, data, hora, rot: data ? longa(data) : '', per: '', lug, pov, pres, txt: (T[id] || '').replace(/\n\n+/g, '\n'), st: 'ok', res: '', tr: [], tags: [], cx: {}, hist: [], ...x }
}
function pessoa (id, n, ex, papel, d, x) {
  const { campos = {}, ...r } = x
  const f = { id, t: 'p', n, papel, d, pn: true, apel: '', grupos: [], arq: [], tags: '', rel: [], prog: [], ent: {}, notas: '', links: [], sai: { k: '', cena: '' }, campos: Object.entries(campos).map(([k, v]) => ({ k, v })), ...r }
  if (ex) f.ex = ex
  f.al = [...new Set([n, f.pn ? n.split(' ')[0] : '', ex, ...f.apel.split(',')].map((a) => (a || '').trim()).filter(Boolean))].join(', ')
  return f
}
const coisa = (id, t, n, al, d, x = {}) => { const { campos = {}, ...r } = x; return { id, t, n, al, d, tags: '', rel: [], prog: [], ent: {}, notas: '', links: [], campos: Object.entries(campos).map(([k, v]) => ({ k, v })), ...r } }
const rel = (l) => l.map(([p, r]) => ({ p, r })) // a Mesa escreve sozinha o outro lado de cada relação ao abrir

export function exemplo () {
  const P1 = 'Capítulo 1: O envelope', P2 = 'Capítulo 2: O depósito', P3 = 'Capítulo 3: O diário', P4 = 'Capítulo 4: A ressaca'
  const cenas = [
    cena('luz', 'Prólogo', 'A última luz', '1989-08-20', '21:40', L.lanterna, ID.otavio, [ID.otavio, ID.joaquim], { pt: 'xtpro', res: 'Do alto do farol, Seu Otávio vê o filho sair de barco à noite. O barco não volta.', tr: ['xrpai'], cx: { xxobj: 'Abrir o mistério do livro', xxgan: 'O barco some entre uma volta e outra da luz' } }),
    cena('cafe', P1, 'O café do avô', '1998-01-05', '06:30', L.cozinha, ID.jana, [ID.jana, ID.otavio, ID.celeste, ID.bento], { pt: 'xt1', res: 'A família recebe a proposta de compra do farol. Seu Otávio recusa.', tr: ['xrvenda'], fora: [ID.joaquim, ID.dario], cx: { xxobj: 'Apresentar a família e a ameaça' }, nota: 'A cadeira vazia volta no último capítulo da série. Não explicar aqui.', hist: [{ t: Date.now() - 6 * 864e5, txt: T.cafe.split('\n\n').slice(0, 4).join('\n\n') }] }),
    cena('proposta', P1, 'A proposta', '1998-01-05', '10:00', L.armazem, ID.livia, [ID.dario, ID.celeste, ID.livia], { pt: 'xt1', res: 'Dário explica o plano do hotel. Lívia descobre que a amiga não sabia de nada.', tr: ['xrvenda'], cx: { xxobj: 'Dar uma boa razão ao antagonista' } }),
    cena('mapa', P2, 'A planta escondida', '1998-01-09', '16:00', L.deposito, ID.livia, [ID.livia, ID.jana, ID.tomas], { pt: 'xt1', st: 'rev', res: 'As duas amigas acham uma planta do hotel mais antiga que o sumiço de Joaquim.', tr: ['xrvenda', 'xrpai'], tags: ['conferir datas'] }),
    cena('cais', P2, 'Isca nenhuma', '1998-01-09', '16:20', L.cais, '', [ID.tomas, ID.bento], { pt: 'xt1', res: 'Bento percebe que Tomás gosta de Janaína.', tr: ['xramor'], tags: ['respiro'] }),
    cena('diario', P3, 'O diário de bordo', '1998-02-14', '23:10', L.lanterna, ID.jana, [ID.jana], { pt: 'xt2', res: 'Janaína acha o diário do pai com uma página arrancada.', tr: ['xrpai'], tags: ['tensão alta'], fora: [ID.dario], cx: { xxgan: 'A página arrancada' } }),
    cena('retrato', P3, 'O dia do retrato', '1986-06-02', '15:00', L.casa, '', [ID.joaquim, ID.celeste, ID.jana], { pt: 'xt2', volta: true, res: 'Volta no tempo: a única fotografia da família completa.', tr: ['xrpai'], tags: ['respiro'] }),
    cena('ressaca', P4, 'A noite da ressaca', '1998-03-21', '22:00', L.lanterna, ID.jana, [ID.jana, ID.otavio, ID.dario, ID.tomas], { pt: 'xt2', res: 'O motor para e quatro pessoas giram a lâmpada à mão. Dário confessa. Seu Otávio morre.', tr: ['xrpai', 'xrvenda'], tags: ['tensão alta'], cx: { xxobj: 'Juntar inimigos no mesmo trabalho', xxgan: 'O que dizia a página?' } }),
    cena('acesa', 'Epílogo', 'A luz acesa', '1998-03-28', '18:30', L.lanterna, ID.celeste, [ID.celeste, ID.jana, ID.bento], { pt: 'xtepi', res: 'Celeste sobe ao farol e entrega a chave à filha.', tr: ['xrvenda'] }),
    cena('ponte', 'Capítulo 1: De volta', 'A ponte', '2003-11-10', '08:15', L.ponta, ID.jana, [ID.jana, ID.tomas, ID.otavio], { lv: 'xv2', st: 'rev', res: 'Cinco anos depois, Janaína volta à vila e encontra o farol apagado.', tr: ['xramor', 'xrvenda'] }),
    cena('semavo', 'Capítulo 1: De volta', 'Quatro xícaras', '2003-11-10', '13:00', L.cozinha, ID.jana, [ID.jana, ID.celeste], { lv: 'xv2', st: 'rasc', res: 'Celeste conta que Bento trabalha para Dário.', tr: ['xrvenda'], fora: [ID.dario, ID.bento] }),
    cena('agua', 'Capítulo 2: A enchente', 'A água no armazém', '2003-11-14', '', L.armazem, ID.livia, [ID.livia, ID.dario], { lv: 'xv2', st: 'rasc', res: 'A enchente chega ao armazém e ao cofre de Dário.', tr: ['xrpai'], tags: ['conferir datas'] }),
    cena('nome', 'Capítulo 2: A enchente', 'O que dizia a página', '', '', '', '', [], { lv: 'xv2', st: 'rasc', res: 'Janaína lê a página arrancada. Ainda não sei se o leitor lê junto.' })
  ]
  const fichas = [
    pessoa(ID.jana, 'Janaína Teles', 'Janaína', 'prot', 'Cresceu dentro do farol e conta tudo: degraus, voltas da luz, dias sem o pai. É direta com todo mundo, menos quando o assunto é Joaquim.', {
      apel: 'Jana', grupos: ['xgteles', 'xgcais'], arq: ['heroi', 'expl'], tags: 'teimosa, observadora, impaciente',
      campos: { Gênero: 'feminino', 'Onde mora': 'Casa do faroleiro', Cargo: 'Estudante', Nascimento: '14/03/1981', 'Hora de nascimento': '05:20', 'Local de nascimento': 'Cabo Frio, RJ', Olhos: 'castanhos', Cabelo: 'preto, comprido', 'Papel no grupo': 'a que decide', 'Do que precisa e não percebe': 'Parar de esperar que alguém volte do mar.' },
      ent: { d1: 'Saber o que aconteceu com o pai.', d2: 'Descobrir que ele foi embora porque quis.', p1: 'Conta em voz baixa até passar.' },
      rel: rel([[ID.celeste, 'mãe'], [ID.joaquim, 'pai'], [ID.bento, 'irmão'], [ID.otavio, 'avô'], [ID.zulmira, 'avó'], [ID.livia, 'melhor amiga'], [ID.tomas, 'namorado'], [ID.dario, 'inimigo']]),
      prog: [{ cena: 'xcdiario', modo: 'add', campo: '', m: 'Sabe que o pai escondia papéis de Dário.' }, { cena: 'xcressaca', modo: 'add', campo: '', m: 'Passa a ser responsável pelo farol.' }, { cena: 'xcressaca', modo: 'sub', campo: 'Cargo', m: 'Estudante e faroleira' }],
      var: { xv2: { __d: 'Voltou depois de cinco anos em Cabo Frio, formada e sem saber o que fazer com o diploma. Ainda conta tudo.', Cabelo: 'preto, curto', 'Onde mora': 'Cabo Frio, de passagem pela vila', Cargo: 'Engenheira recém-formada' } },
      notas: 'Pesquisar como era a rotina de um faroleiro nos anos 90.', links: [{ t: 'Faróis do Brasil', u: 'https://pt.wikipedia.org/wiki/Farol' }]
    }),
    pessoa(ID.otavio, 'Otávio Teles', 'Seu Otávio', 'coad', 'Faroleiro de Ponta do Sal há mais de quarenta anos. Fala pouco e responde pergunta com tarefa.', {
      grupos: ['xgteles'], arq: ['ment', 'guard'], tags: 'paciente, teimoso, supersticioso', sai: { k: 'morre', cena: 'xcressaca' },
      campos: { Gênero: 'masculino', Cargo: 'Faroleiro', Nascimento: '1923', Cabelo: 'branco', Manias: 'Conta as voltas da lâmpada.' },
      rel: rel([[ID.zulmira, 'esposa'], [ID.joaquim, 'filho'], [ID.celeste, 'nora']]), var: { '|xtpro': { Cabelo: 'grisalho', __d: 'Ainda trabalha com o filho e acredita que o farol vai ficar com ele.' } }
    }),
    pessoa(ID.celeste, 'Celeste Teles', '', 'coad', 'Criou os dois filhos sozinha e nunca disse a palavra viúva.', { grupos: ['xgteles'], arq: ['cuid'], tags: 'reservada, prática', campos: { Gênero: 'feminino', Nascimento: '02/09/1958', Olhos: 'castanhos', Cargo: 'Costureira' }, ent: { d3: 'Recebeu uma carta de Joaquim e escondeu da família.' }, rel: rel([[ID.joaquim, 'marido'], [ID.bento, 'filho']]) }),
    pessoa(ID.joaquim, 'Joaquim Teles', '', 'men', 'Pescador. Saiu de barco na noite de 20 de agosto de 1989 e não voltou.', { grupos: ['xgteles'], tags: 'sonhador', campos: { Gênero: 'masculino', Nascimento: '1955' }, rel: rel([[ID.bento, 'filho'], [ID.zulmira, 'mãe'], [ID.dario, 'sócio']]) }),
    pessoa(ID.bento, 'Bento Teles', '', 'sec', 'O caçula. Vê tudo e comenta metade.', { grupos: ['xgteles', 'xgcais'], arq: ['bobo'], tags: 'engraçado, curioso', campos: { Gênero: 'masculino', Nascimento: '30/01/1987', 'Papel no grupo': 'o engraçado' }, var: { xv2: { __d: 'Dezesseis anos, um salário e uma briga com a mãe. Trabalha na obra de Dário.', __t: 'engraçado, ressentido' } } }),
    pessoa(ID.zulmira, 'Zulmira Teles', 'Dona Zulmira', 'men', 'Morreu antes de a história começar. A receita do café é dela.', { grupos: ['xgteles'], campos: { Gênero: 'feminino' } }),
    pessoa(ID.dario, 'Dário Falcão', '', 'ant', 'Dono do armazém e de metade da vila. Acredita de verdade que o hotel vai salvar Ponta do Sal.', { grupos: ['xgfalcao'], arq: ['gov'], tags: 'educado, calculista', campos: { Gênero: 'masculino', Nascimento: '1946', Cargo: 'Comerciante' }, ent: { d3: 'Arrancou a página do diário da Boa Hora.', d2: 'Que descubram que ele viu o barco afundar.' }, rel: rel([[ID.livia, 'filha']]) }),
    pessoa(ID.livia, 'Lívia Falcão', '', 'coad', 'Faz as contas do pai e sabe mais do que gostaria.', { grupos: ['xgfalcao', 'xgcais'], arq: ['camal'], tags: 'leal, ansiosa', campos: { Gênero: 'feminino', Nascimento: '08/11/1980', Olhos: 'verdes' }, rel: rel([[ID.tomas, 'primo']]) }),
    pessoa(ID.tomas, 'Tomás Nunes', '', 'coad', 'Filho de pescador. Fala pouco e lembra de tudo.', { grupos: ['xgcais'], tags: 'calmo, leal', campos: { Gênero: 'masculino', Nascimento: '1979', Cargo: 'Pescador' }, var: { xv2: { Cargo: 'Motorista da prefeitura' } } }),
    pessoa(ID.rute, 'Rute Amaral', 'Professora Rute', 'sec', 'Ainda não apareceu em nenhuma cena. Deve entrar no segundo livro.', { campos: { Gênero: 'feminino' }, rel: rel([[ID.jana, 'aluna']]) }),
    coisa(L.ponta, 'l', 'Ponta do Sal', 'Ponta do Sal', 'Vila de pescadores no litoral do Rio, inventada para o exemplo.', { tags: 'litoral', campos: { Habitantes: 'Pouco mais de 800' } }),
    coisa(L.farol, 'l', 'Farol', 'Farol, farol', 'Torre branca de cento e doze degraus, na ponta das pedras.', { em: L.ponta, tags: 'mar', prog: [{ cena: 'xcponte', modo: 'add', campo: '', m: 'Está apagado e cercado de tapumes.' }] }),
    coisa(L.lanterna, 'l', 'Sala da lanterna', 'Sala da lanterna, sala da lanterna', 'No topo da torre. A lâmpada dá uma volta a cada doze segundos.', { em: L.farol }),
    coisa(L.casa, 'l', 'Casa do faroleiro', 'Casa do faroleiro, casa do faroleiro', 'Colada à torre. Quatro cômodos e uma escada que range.', { em: L.ponta }),
    coisa(L.cozinha, 'l', 'Cozinha', 'Cozinha, cozinha', 'Cheira a café e a querosene.', { em: L.casa }),
    coisa(L.armazem, 'l', 'Armazém Falcão', 'Armazém Falcão, armazém', 'Vende de anzol a geladeira. O escritório fica nos fundos.', { em: L.ponta }),
    coisa(L.deposito, 'l', 'Depósito', 'Depósito, depósito', 'Sem janela. A gaveta de mapas fica atrás das caixas de sardinha.', { em: L.armazem }),
    coisa(L.cais, 'l', 'Cais', 'Cais, cais', 'Madeira velha, água funda.', { em: L.ponta }),
    coisa(L.cabo, 'l', 'Cabo Frio', 'Cabo Frio', 'A cidade grande mais próxima.', {}),
    coisa('xodiario', 'o', 'Diário de bordo', 'Diário de bordo, diário de bordo, diário', 'Caderno de capa dura da Boa Hora. Falta uma página.', { campos: { Dono: 'Joaquim', 'Onde está': 'Armário de ferro do farol' }, rel: rel([[ID.joaquim, 'dono']]), prog: [{ cena: 'xcressaca', modo: 'sub', campo: 'Onde está', m: 'Com Janaína, junto da página arrancada' }] }),
    coisa('xochave', 'o', 'Chave do farol', 'Chave do farol, chave do farol, chave de latão', 'Abre a torre e o armário de ferro.', { campos: { Dono: 'Seu Otávio', 'Onde está': 'No prego da cozinha' }, prog: [{ cena: 'xcacesa', modo: 'sub', campo: 'Dono', m: 'Janaína' }] }),
    coisa('xobarco', 'o', 'Boa Hora', 'Boa Hora', 'O barco de Joaquim.', { campos: { Dono: 'Joaquim', 'Onde está': 'Desaparecido desde 1989' } })
  ]
  const tot = {}, total = cenas.reduce((s, c) => s + pal(c.txt), 0)
  // cinco semanas de escrita terminando ontem, com folgas
  const ritmo = [1, 2, 0, 3, 2, 0, 0, 2, 4, 1, 0, 3, 2, 0, 1, 3, 0, 2, 5, 2, 0, 1, 2, 3, 0, 0, 4, 2, 1, 0, 3, 2, 2, 3, 2], soma = ritmo.reduce((a, b) => a + b)
  let ac = 0
  tot[dia(-ritmo.length - 1)] = 0
  ritmo.forEach((n, i) => { ac += n; tot[dia(i - ritmo.length)] = Math.round(total * ac / soma) })
  return {
    exemplo: 1, titulo: 'O Farol de Ponta do Sal (exemplo)', onde: 'xcagua', cenas, fichas, tot,
    livros: [
      { id: 'xv1', n: 'O Farol', sobre: { prem: 'Quando o homem mais rico da vila tenta comprar o farol, a neta do faroleiro descobre que a proposta tem a ver com o sumiço do pai.', tema: 'Esperar também é um jeito de não viver.', sin: 'Em 1989, o pescador Joaquim sai de barco à noite e desaparece. Nove anos depois, a filha dele, Janaína, vive com a mãe, o irmão e o avô faroleiro em Ponta do Sal quando Dário Falcão oferece dinheiro pelo farol.\n\nCom a ajuda de Lívia, filha de Dário, ela encontra uma planta antiga e o diário do pai, com uma página arrancada. Numa noite de ressaca, inimigos e família precisam girar a lâmpada à mão. Dário confessa que arrancou a página, e Seu Otávio morre depois de salvar o barco do rival. Janaína acende o farol.' } },
      { id: 'xv2', n: 'A Enchente', sobre: { prem: 'Cinco anos depois, Janaína volta para uma vila que está afundando e para uma página que ainda não leu.', tema: '', sin: '' } }
    ],
    partes: [{ id: 'xtpro', n: 'Prólogo', k: 'pro' }, { id: 'xt1', n: 'Parte 1: Maré baixa' }, { id: 'xt2', n: 'Parte 2: Maré alta' }, { id: 'xtepi', n: 'Epílogo', k: 'epi' }],
    grupos: [{ id: 'xgteles', n: 'Família Teles', d: 'Os moradores do farol. O assunto proibido é Joaquim.' }, { id: 'xgfalcao', n: 'Família Falcão', d: 'Os donos do armazém.' }, { id: 'xgcais', n: 'Turma do cais', d: 'Janaína, Lívia, Tomás e Bento, quando os adultos não estão olhando.' }],
    tramas: [{ id: 'xrvenda', n: 'A venda do farol', cor: '#0d6475' }, { id: 'xrpai', n: 'O sumiço de Joaquim', cor: '#b8321a' }, { id: 'xramor', n: 'Janaína e Tomás', cor: '#c2418a' }],
    fios: [{ q: 'o que aconteceu com Joaquim?', abre: 'xcluz', fecha: '', ate: 'l:xv2', ps: [ID.joaquim, ID.otavio] }, { q: 'Dário vai derrubar o farol?', abre: 'xcproposta', fecha: '', ate: 'l:xv1' }, { q: 'quem arrancou a página do diário?', abre: 'xcdiario', fecha: 'xcressaca', ps: [ID.joaquim, ID.dario] }],
    evs: [{ id: 'xe1', data: '1951-04-02', t: 'começa a trabalhar no farol', pres: [ID.otavio] }, { id: 'xe2', data: '1995-07-03', t: 'morre de pneumonia', pres: [ID.zulmira] }, { id: 'xe3', data: '1999-02-01', t: 'vai estudar em Cabo Frio', pres: [ID.jana] }, { id: 'xe5', data: '2003-08-04', ate: '2004-06-30', t: 'constrói o hotel', pres: [ID.dario] }, { id: 'xe4', data: '', t: 'A prefeitura aprova o hotel', pres: [ID.dario] }],
    gloss: [{ id: 'xk1', n: 'meia volta', v: 'meias voltas', d: 'Seis segundos: metade do giro da lâmpada do farol. Na vila, é medida de tempo curto.', mai: '' }, { id: 'xk2', n: 'ponta das pedras', v: '', d: 'O fim da enseada, onde os barcos somem de vista. Quem passa dela já está em mar aberto.', mai: '' }],
    regras: [{ id: 'xq1', k: 'ate', p: ID.joaquim, data: '1989-08-20' }, { id: 'xq2', k: 'termo', v: 'celular', m: 'A vila só ganhou antena em 2006' }, { id: 'xq3', k: 'nota', m: 'A lâmpada dá uma volta a cada doze segundos' }],
    mundo: [{ id: 'xm1', cat: 'Costumes', n: 'Contar as voltas', txt: 'Quem espera alguém do mar conta as voltas da luz em voz alta. Parar de contar é admitir que a pessoa não volta.' }, { id: 'xm2', cat: 'História', n: 'A construção do farol', txt: 'Erguido em 1902, depois de três naufrágios no mesmo inverno.' }, { id: 'xm3', cat: 'Instituições e poder', n: 'Quem manda na vila', txt: 'No papel, a prefeitura. Na prática, quem dá fiado no armazém.' }],
    camposC: [{ id: 'xxobj', n: 'Objetivo da cena' }, { id: 'xxgan', n: 'Gancho' }],
    arq: [cena('corte', P2, 'Lívia conta tudo (versão antiga)', '1998-01-10', '', L.cais, '', [ID.livia, ID.jana], { st: 'rasc', arqEm: dia(-9), txt: '— Meu pai quer o farol desde antes de você nascer — disse Lívia.\nJanaína riu, porque pensou que fosse brincadeira.', res: 'Entregava o segredo cedo demais. Virou a cena da planta.' })],
    conf: [{ k: 'cit|xccafe|' + ID.joaquim, t: 'Joaquim Teles é só citado em “O café do avô”.' }],
    notas: 'E se a carta de Joaquim estiver no cofre de Dário?\nA Professora Rute pode ter sido a última a ver o barco.\nTestar o capítulo da enchente contado pela Lívia.',
    recado: 'Terminar “A água no armazém”: parar quando Lívia abre o cofre.',
    meta: { total: 60000, prazo: dia(180), dia: 300 }, sumN: 3,
    ext: { autor: 'Seu nome aqui', ded: 'Para quem ficou contando.', epi: 'O mar não devolve o que não foi pedido.', epiA: 'dito de Ponta do Sal', agr: '', sob: '' },
    capa: {}
  }
}

// Capa simples desenhada na hora, para o Início, a lista de projetos e o ePub terem o que mostrar. A Mesa a guarda na nuvem como qualquer capa.
export function capaExemplo () {
  const cv = document.createElement('canvas'), W = cv.width = 480, H = cv.height = 720, g = cv.getContext('2d')
  const ceu = g.createLinearGradient(0, 0, 0, H); ceu.addColorStop(0, '#10232e'); ceu.addColorStop(0.62, '#2c5560'); ceu.addColorStop(1, '#0c1a21')
  g.fillStyle = ceu; g.fillRect(0, 0, W, H)
  g.fillStyle = '#f2c67a30'; g.beginPath(); g.moveTo(318, 318); g.lineTo(0, 196); g.lineTo(0, 372); g.closePath(); g.fill()
  g.fillStyle = '#efe6d2'; g.beginPath(); g.moveTo(300, 345); g.lineTo(336, 345); g.lineTo(350, 590); g.lineTo(286, 590); g.closePath(); g.fill()
  g.fillStyle = '#b5532c'; g.fillRect(295, 420, 46, 38); g.fillRect(290, 505, 57, 38)
  g.fillStyle = '#0c1a21'; g.fillRect(292, 338, 52, 8); g.fillRect(300, 288, 36, 8); g.beginPath(); g.moveTo(302, 288); g.lineTo(318, 266); g.lineTo(334, 288); g.fill()
  g.fillStyle = '#f2c67a'; g.fillRect(305, 296, 26, 42)
  g.fillStyle = '#0c1a21'; g.beginPath(); g.moveTo(210, 620); g.lineTo(262, 580); g.lineTo(400, 584); g.lineTo(480, 612); g.lineTo(480, 720); g.lineTo(0, 720); g.lineTo(0, 640); g.closePath(); g.fill()
  g.fillStyle = '#efe6d2'; g.textAlign = 'left'; g.font = '600 62px Fraunces, Georgia, serif'; g.fillText('O Farol', 40, 100)
  g.font = '500 25px Fraunces, Georgia, serif'; g.fillText('de Ponta do Sal', 43, 138)
  return cv.toDataURL('image/jpeg', 0.85)
}
