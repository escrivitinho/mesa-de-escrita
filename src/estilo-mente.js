// Os três casos em que um advérbio em -mente costuma sobrar. Dentro dos três casos a lista é ampla, porque a tela deve ser rigorosa; fora deles, nada é apontado.
//   red: o verbo já diz (gritou ruidosamente)   emo: emoção explicada junto do verbo de fala (disse tristemente)   ref: reforço vazio (completamente vazio)
const FIM = { a: 'a|am|ou|aram|ava|avam|ar|ando|ei|amos|ara|asse|assem|aria', e: 'e|em|eu|eram|ia|iam|er|endo|i|emos|era|esse|essem|eria', i: 'e|em|iu|iram|ia|iam|ir|indo|i|imos|ira|isse|issem|iria' }
// "grit berr/a corr/e" vira uma expressão com as formas desses verbos. Não entra a forma em -o, que quase sempre é nome (grito, choro).
const verbos = (s) => { const o = []; let l = []; for (const x of s.split(' ')) { const [r, c] = x.split('/'); l.push(r); if (c) { o.push(`(?:${l.join('|')})(?:${FIM[c]})`); l = [] } } return o.join('|') }
const rx = (s) => new RegExp(`^(?:${s})$`)
const sa = (w) => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
// Advérbios comparados sem acento, para valer também o que saiu acentuado por engano (rápidamente).
const mente = (s) => new Set(s.split(' ').map((x) => sa(x.endsWith('mente') ? x : x + 'mente')))

const RED = [
  ['grit berr urr brad vocifer esbravej clam/a rug/i', 'ruidosa alta estrondosa estridente sonora barulhenta forte escandalosa'],
  ['sussurr murmur cochich segred balbuci/a', 'suave baixa silenciosa quieta discreta delicada branda secreta'],
  ['corr/e dispar galop/a fug/i', 'rapida veloz apressada ligeira acelerada'],
  ['apress precipit/a', 'rapida apressada veloz'],
  ['arrast rastej engatinh/a', 'lenta vagarosa devagarosa pesada'],
  ['esmurr espanc esmag arremess soc surr golpe espatif estilhaç/a', 'forte violenta brutal'],
  ['soluç chor lament/a', 'triste dolorosa sentida amarga'],
  ['gargalh/a', 'alegre feliz ruidosa alta sonora'],
  ['festej comemor/a', 'alegre feliz'],
  ['acarici afag acalent embal alis roç/a', 'suave delicada carinhosa gentil terna leve'],
  ['esgueir espreit espion infiltr/a', 'furtiva sorrateira discreta silenciosa secreta cautelosa'],
  ['agarr apert segur/a', 'firme forte'],
  ['desliz flutu plan/a', 'suave leve'],
  ['irromp/e surg/i', 'subita repentina brusca abrupta inesperada'],
  ['explod/i', 'violenta subita repentina brusca'],
  ['despenc desab desmoron/a', 'pesada abrupta brusca violenta'],
  ['repet/i volt retorn recomeç reinici retom reencontr/a', 'nova'],
  ['planej/a', 'antecipada previa'],
  ['suplic implor rog/a', 'desesperada insistente humilde'],
  ['insist/i', 'repetida insistente persistente teimosa'],
  ['silenci/a', 'silenciosa quieta'],
  ['brilh cintil reluz resplandec/e', 'luminosa intensa'],
  ['brilh cintil fulgur/a', 'luminosa intensa'],
  ['exig orden/a', 'autoritaria imperiosa'],
  ['encar fit contempl/a', 'fixa atenta'],
  ['examin inspecion analis/a', 'atenta cuidadosa minuciosa detalhada'],
  ['devor/a', 'avida vorazmente faminta'],
  ['enfurec/e', 'furiosa raivosa'],
  ['odi detest/a', 'profunda intensa'],
  ['tropeç/a', 'desajeitada desastrada'],
  ['vaguei perambul/a', 'errante lenta distraida']
].map(([v, a]) => [rx(verbos(v)), mente(a)])

const FALA = rx('diz|dizem|disse|disseram|dizia|diziam|dizer|dizendo|dissera|pede|pedem|pediu|pediram|pedia|pedindo|' +
  verbos('fal pergunt indag murmur sussurr grit berr exclam coment retruc replic complet acrescent concord afirm confess declar cham explic avis anunci coment balbuci gaguej resmung brinc orden reclam queix desabaf cochich sibil buf implor suplic rosn lembr interrog/a respond promet/e insist admit suger repet/i'))
const EMO = mente('triste alegre feliz nervosa ansiosa raivosa furiosa irritada colérica amarga melancólica desesperada angustiada aflita assustada medrosa temerosa apavorada envergonhada timida tímida orgulhosa irônica ironica sarcástica cínica debochada carinhosa amorosa terna apaixonada entusiasmada entusiástica animada empolgada impaciente calma tranquila serena desconfiada surpresa espantada desanimada resignada chorosa dolorosa preocupada desdenhosa nostálgica saudosa emocionada comovida rancorosa zangada frustrada decepcionada aliviada infeliz contente eufórica radiante eufórica jubilosa exaltada exasperada indignada revoltada enfurecida hostil agressiva ressentida magoada tensa inquieta apreensiva aterrorizada receosa hesitante insegura constrangida encabulada culpada arrependida afetuosa amável cordial compassiva maliciosa sedutora invejosa ciumenta enciumada esperançosa confiante convicta solitária desolada desconsolada lamentosa lastimosa sofrida abatida entediada enfadada indiferente fria seca ríspida áspera grosseira perplexa atônita incrédula curiosa divertida jovial travessa cruel desesperançada desgostosa despreocupada enojada humilde solene severa firme dura doce suave gentil delicada')

const TOTAL = mente('completa total absoluta inteira plena integral')
const ABS = /^(?:vazi|desert|destruíd|destroçad|arruinad|arrasad|aniquilad|devastad|dizimad|mort|sozinh|perfeit|únic|imóve|parad|lotad|chei|idêntic|igua|inúti|impossíve|encharcad|ensopad|exaust|esgotad|congelad|invisíve|aterrorizad|apavorad|imens|enorme|gigantesc|minúscul|essencia|indispensáve|fundamenta|óbvi|evident|inconscient|carbonizad|despedaçad|estraçalhad|abarrotad|infinit|etern|irreversíve|inacreditáve|extint|cert)(?:[oae]?s?|l|is)$/
const EXTREMO = mente('extrema incrivel terrivel imensa profunda'), JA_EXT = /^(?:exaust|imens|enorme|gigantesc|minúscul|essencia|fundamenta|perfeit|únic|furios|apavorad|aterrorizad)(?:[oa]?s?|l|is)$/
const SOME = rx(verbos('desaparec/e destru/i aniquil devast arruin esvazi arras dizim extermin despedaç estraçalh encharc/a') + '|some|somem|sumiu|sumiram|sumia|sumir|sumindo|destruí|destrói|destruía|destruíram')
// Com negação ou "quase" antes, o reforço tem função: "não estava completamente vazio".
const NEGA = new Set('não nem nunca jamais quase sem'.split(' '))
// Palavras que abrem outra oração: o advérbio depois delas não é do verbo de antes.
const CORTA = new Set('que se e ou mas quando enquanto como porque pois ao para onde sem até nem com'.split(' '))
const LEVE = new Set('se me te lhe lhes nos o a os as ele ela eles elas'.split(' '))
const seco = (w) => w.replace(/-.*$/, '')

// ts: palavras do parágrafo, na ordem. i: índice do advérbio. t: o parágrafo. Devolve { tipo, par } ou null.
export function sobra (ts, i, t) {
  const o = ts[i], adv = sa(o.w), entre = (a, b) => t.slice(a.f, b.i), perto = []
  for (let j = i - 1; j >= 0 && j >= i - 4; j--) {
    const v = ts[j]; if (v.fala || /[.!?…;:—–()“”"]/.test(entre(v, o))) break
    perto.push([v, /,/.test(entre(v, o))])
    if (CORTA.has(v.w) || (!v.mai && v.w.length > 3 && /(?:[aeio]u|ava|ia|ndo|[aei]r|aram|eram|iram|avam|iam)$/.test(seco(v.w)))) break
  }
  const d = ts[i + 1], cola = d && !d.fala && /^\s+$/.test(entre(o, d)) ? d : null
  // Advérbio antes do verbo, colado ou só com um pronome no meio: "calmamente respondeu", "lentamente se arrastou".
  let dep = cola; if (dep && LEVE.has(dep.w)) { const e = ts[i + 2]; dep = e && !e.fala && /^\s+$/.test(entre(d, e)) ? e : null }
  const acha = (r, virgula) => { const x = perto.find(([v, vg]) => (virgula || !vg) && r.test(seco(v.w))); return x ? x[0] : dep && r.test(seco(dep.w)) ? dep : null }

  for (const [v, a] of RED) if (a.has(adv)) { const p = acha(v, false); if (p) return { tipo: 'red', par: p } }
  if (EMO.has(adv)) { const p = acha(FALA, true); if (p) return { tipo: 'emo', par: p } }
  const tot = TOTAL.has(adv), ext = EXTREMO.has(adv)
  if (tot || ext) {
    for (let j = i - 1; j >= 0 && j >= i - 4 && !/[.!?…;:,]/.test(entre(ts[j], o)); j--) if (NEGA.has(ts[j].w)) return null
    if (cola && (tot ? ABS : JA_EXT).test(cola.w)) return { tipo: 'ref', par: cola }
    if (tot) { const p = acha(SOME, false); if (p) return { tipo: 'ref', par: p } }
  }
  return null
}
