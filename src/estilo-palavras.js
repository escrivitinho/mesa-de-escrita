// Listas da aba Estilo.
// NAO_ADV: palavras que terminam em -mente e não são advérbio de modo (nomes, adjetivos e verbos em -mentar), tiradas do dicionário da Gramática.
export const NAO_ADV = new Set(`
  mente somente semente tão-somente acondimente adormente ajuramente alimente amamente amente aparamente apimente argumente arregimente atormente
  aumente autocomplemente autoexperimente bem-temente bissegmente casamente cemente cimente clemente coagmente comente compartimente complemente
  comprimente condimente contra-argumente cumprimente demente deprimente desadormente desamamente descimente desfragmente desmamente desmente
  desornamente desparamente despavimente despigmente desregulamente dirimente documente dormente emente escarmente experimente fermente fomente
  fragmente fremente fundamente gemente humente implemente inclemente incremente indumente instrumente intemente juramente lamente medicamente movimente
  oprimente ornamente orçamente paramente parlamente pavimente pigmente predicamente premente reaumente recomente reexperimente refermente regimente
  regulamente repavimente retremente sacramente salpimente sedimente segmente sobrealimente subalimente superalimente suplemente temente tremente
  tumente umente veemente
`.trim().split(/\s+/))
// LIGA: palavras de ligação, pronomes, números e termos tão comuns que a repetição passa despercebida.
export const LIGA = new Set(`
  a o as os um uma uns umas ao aos à às de do da dos das dum duma num numa nuns numas em no na nos nas por pelo pela pelos pelas para pra pro pras pros
  com sem sob sobre entre até desde contra perante após ante trás durante conforme segundo mediante exceto salvo
  e ou nem mas porém contudo todavia entretanto portanto logo pois porque porquanto que se como quando enquanto embora conquanto caso quanto quanta
  quantos quantas onde aonde donde então assim
  eu tu ele ela nós vós eles elas você vocês cê gente me te lhe lhes vos mim ti si comigo contigo consigo conosco meu minha meus minhas teu tua teus
  tuas seu sua seus suas nosso nossa nossos nossas dele dela deles delas nele nela neles nelas
  este esta estes estas esse essa esses essas isto isso aquele aquela aqueles aquelas aquilo deste desta destes destas desse dessa desses dessas disto
  disso daquele daquela daqueles daquelas daquilo neste nesta nestes nestas nesse nessa nesses nessas nisto nisso naquele naquela naqueles naquelas
  naquilo àquele àquela àqueles àquelas àquilo
  qual quais quem cujo cuja cujos cujas algo alguém ninguém nada tudo todo toda todos todas algum alguma alguns algumas nenhum nenhuma outro outra
  outros outras outrem certo certa certos certas cada qualquer quaisquer tal tais mesmo mesma mesmos mesmas próprio própria próprios próprias ambos
  ambas demais vários várias
  não sim já ainda também só apenas mais menos muito muita muitos muitas pouco pouca poucos poucas tão tanto tanta tantos tantas bem mal quase sempre
  nunca jamais talvez aqui ali aí lá cá acolá agora antes depois hoje ontem amanhã cedo tarde dentro fora perto longe acima abaixo diante atrás embaixo
  cima baixo frente lado meio redor através além aquém enfim aliás inclusive até sequer eis
  dois duas três quatro cinco seis sete oito nove dez onze doze vinte trinta cem cento mil primeiro primeira segunda terceiro terceira último última
  vez vezes coisa coisas dia dias hora horas parte jeito modo forma maior menor melhor pior ah oh ó ei oi
`.trim().split(/\s+/))
// VERBOS: formas dos verbos mais comuns (ser, estar, ter, haver, ir, vir, fazer, poder, dever, querer, ficar, dizer, perguntar, responder, falar, dar, ver, saber).
export const VERBOS = new Set(`
  dais damos dando dar darei darem daremos dares daria dariam darias darmos dará darás darão daríamos dava davam davas deem dei demos der dera deram
  deras derem deres dermos desse dessem desses deste deu deva devais devam devamos devas deve devei devem devemos devendo dever devera deveram deveras
  deverei deverem deveremos deveres deveria deveriam deverias devermos deverá deverás deverão deveríamos deves devesse devessem devesses deveste deveu
  devi devia deviam devias devida devidas devido devidos devo devêramos devêssemos devíamos diga digais digam digamos digas digo direi diremos diria
  diriam dirias dirá dirás dirão diríamos disse dissemos disser dissera disseram disseras disserem disseres dissermos dissesse dissessem dissesses
  disseste disséramos disséssemos dita ditas dito ditos diz dize dizei dizem dizemos dizendo dizer dizerem dizeres dizermos dizes dizia diziam dizias
  dizíamos dou dá dás dávamos dão déramos déssemos dê dêmos dês era eram eras estada estadas estais estamos estando estar estarei estarem estaremos
  estares estaria estariam estarias estarmos estará estarás estarão estaríamos estava estavam estavas esteja estejais estejam estejamos estejas esteve
  estive estivemos estiver estivera estiveram estiveras estiverem estiveres estivermos estivesse estivessem estivesses estiveste estivéramos
  estivéssemos estou está estás estávamos estão fala falada faladas falado falados falais falam falamos falando falar falara falaram falaras falarei
  falarem falaremos falares falaria falariam falarias falarmos falará falarás falarão falaríamos falasse falassem falasses falaste falava falavam
  falavas fale falei falem falemos fales falo falou faláramos falássemos falávamos farei faremos faria fariam farias fará farás farão faríamos faz faze
  fazei fazem fazemos fazendo fazer fazerem fazeres fazermos fazes fazia faziam fazias fazíamos faça façais façam façamos faças faço feita feitas feito
  feitos fez fica ficada ficadas ficado ficados ficais ficam ficamos ficando ficar ficara ficaram ficaras ficarei ficarem ficaremos ficares ficaria
  ficariam ficarias ficarmos ficará ficarás ficarão ficaríamos ficas ficasse ficassem ficasses ficaste ficava ficavam ficavas fico ficou ficáramos
  ficássemos ficávamos fique fiquei fiquem fiquemos fiques fiz fizemos fizer fizera fizeram fizeras fizerem fizeres fizermos fizesse fizessem fizesses
  fizeste fizéramos fizéssemos foi fomos for fora foram foras forem fores formos fosse fossem fosses foste fui fôramos fôssemos haja hajais hajam
  hajamos hajas havei havemos havendo haver haverei haverem haveremos haveria haveriam haverias havermos haverá haverás haverão haveríamos havia haviam
  havias havida havidas havido havidos havíamos hei houve houvemos houver houvera houveram houveras houverem houveres houvermos houvesse houvessem
  houvesses houveste houvéramos houvéssemos há hás hão ia iam ias ida idas ide ido idos indo ir irei irem iremos ires iria iriam irias irmos irá irás
  irão iríamos perguntada perguntadas perguntado perguntados perguntais perguntam perguntamos perguntando perguntar perguntara perguntaram perguntaras
  perguntarei perguntarem perguntaremos perguntares perguntaria perguntariam perguntarias perguntarmos perguntará perguntarás perguntarão perguntaríamos
  perguntasse perguntassem perguntasses perguntaste perguntava perguntavam perguntavas pergunte perguntei perguntem perguntemos perguntes pergunto
  perguntou perguntáramos perguntássemos perguntávamos pode podei podem podemos podendo poder poderei poderem poderemos poderia poderiam poderias
  podermos poderá poderás poderão poderíamos podia podiam podias podida podidas podido podidos podíamos possa possais possam possamos possas posso pude
  pudemos puder pudera puderam puderas puderem puderes pudermos pudesse pudessem pudesses pudeste pudéramos pudéssemos pôde queira queirais queiram
  queiramos queiras quer quere querei querem queremos querendo querer quererei quererem quereremos quereres quereria quereriam quererias querermos
  quererá quererás quererão quereríamos queres queria queriam querias quero queríamos quis quisemos quiser quisera quiseram quiseras quiserem quiseres
  quisermos quisesse quisessem quisesses quiseste quiséramos quiséssemos responda respondais respondam respondamos respondas responde respondei
  respondem respondemos respondendo responder respondera responderam responderas responderei responderem responderemos responderes responderia
  responderiam responderias respondermos responderá responderás responderão responderíamos respondesse respondessem respondesses respondeste respondeu
  respondi respondia respondiam respondias respondida respondidas respondido respondidos respondo respondêramos respondêssemos respondíamos sabe sabei
  sabem sabemos sabendo saber saberei saberem saberemos saberes saberia saberiam saberias sabermos saberá saberás saberão saberíamos sabes sabia sabiam
  sabias sabida sabidas sabido sabidos sabíamos saiba saibais saibam saibamos saibas sei seja sejais sejam sejamos sejas sendo ser serei serem seremos
  seria seriam serias sermos será serás serão seríamos sido sidos sois somos sou soube soubemos souber soubera souberam souberas souberem souberes
  soubermos soubesse soubessem soubesses soubeste soubéramos soubéssemos são sê tem temos tende tendo tenha tenhais tenham tenhamos tenhas tenho tens
  ter terei terem teremos teria teriam terias termos terá terás terão teríamos teve tida tidas tido tidos tinha tinham tinhas tive tivemos tiver tivera
  tiveram tiveras tiverem tiveres tivermos tivesse tivessem tivesses tiveste tivéramos tivéssemos têm tínhamos vais vamos vede veem veio veja vejais
  vejam vejamos vejas vejo vem vemos vendo venha venhais venham venhamos venhas venho vens ver verei verem veremos veres veria veriam verias vermos verá
  verás verão veríamos vi via viam vias viemos vier viera vieram vieras vierem vieres viermos viesse viessem viesses vieste vim vimos vinda vinde vindo
  vindos vinha vinham vinhas vir vira viram viras virei virem viremos vires viria viriam virias virmos virá virás virão viríamos visse vissem visses
  vista vistas viste visto vistos viu viéramos viéssemos vou vá vás vão vê vêm vês víamos vínhamos víramos víssemos é éramos és íamos
`.trim().split(/\s+/))
