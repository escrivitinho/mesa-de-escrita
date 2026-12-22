// Regras próprias da Mesa: erros comuns em português do Brasil que o LanguageTool deixa passar.
// Cada achado: { id, a, b, t (tipo), m (explicação), s (sugestões), f (1 = vale também dentro de fala) }.
const L = '\\p{L}', FI = `(?![${L}\\d-])`, IN = `(?<![${L}\\d-])`
const re = (s) => new RegExp(IN + '(?:' + s + ')' + FI, 'giu')

// Expressões fixas: [padrão, troca, tipo, explicação, vale em fala]
const FIXAS = [
  ['oque', 'o que', 'orto', '"O que" se escreve separado.', 1],
  ['afim de(?= \\p{L}+[aeiou]r)', 'a fim de', 'troca', '"A fim de" (com a finalidade de) se escreve separado.', 1],
  ['ao invez', 'ao invés', 'orto', '"Invés" leva acento e s.', 1],
  ['(?:a|à) medida em que', 'à medida que', 'conc', 'As formas da língua são "à medida que" (proporção) e "na medida em que" (causa).'],
  ['hajam vista', 'haja vista', 'conc', '"Haja vista" não varia.'],
  ['mal humor', 'mau humor', 'troca', '"Mau" (adjetivo) é o contrário de "bom".', 1],
  ['mau humorad([oa]s?)', 'mal-humorad$1', 'troca', '"Mal-humorado" é o contrário de "bem-humorado".', 1],
  ['menas', 'menos', 'conc', '"Menos" não varia.'],
  ['em baixo de', 'embaixo de', 'orto', '"Embaixo" se escreve junto.', 1],
  ['em baixo d([oa]s?)', 'embaixo d$1', 'orto', '"Embaixo" se escreve junto.', 1],
  ['encima (d[eoa]s?|del[ea]s?|dess[ea]s?|dest[ea]s?)', 'em cima $1', 'orto', '"Em cima" se escreve separado.', 1],
  ['por cima e em baixo', 'por cima e embaixo', 'orto', '"Embaixo" se escreve junto.', 1],
  ['com migo', 'comigo', 'orto', '"Comigo" se escreve junto.', 1],
  ['de mais(?= (?:da conta|pra mim|para mim))', 'demais', 'orto', '"Demais" (em excesso) se escreve junto.', 1],
  ['(vice|ex) ((?:prefeit|governador|president|diretor|coordenador|reitor|marid|mulher|espos|namorad|alun|combatent|polici|soldad|padr|goleir|campe|ministr|sogr|cunhad|noiv|chef|patr|colega|sóci|amig|líder)\\p{L}*)', '$1-$2', 'orto', 'Este prefixo se liga à palavra com hífen.', 1],
  ['(surpreend\\p{L}+|assust\\p{L}+|emocion\\p{L}+|alegr\\p{L}+|espant\\p{L}+|arrepi\\p{L}+) a (ver|ouvir|perceber|saber|encontrar|descobrir|sentir|notar)', '$1 ao $2', 'troca', 'No sentido de "quando viu", "quando ouviu", usa-se "ao".', 1],
  ['(a|minha|sua|tua|nossa) mão(?= (?:disse|falou|olhou|perguntou|respondeu|riu|sorriu|chorou|gritou|suspirou|chamou|contou|explicou|cozinhava|trabalhava)(?!\\p{L}))', '$1 mãe', 'troca', 'Pelo verbo, talvez a palavra seja "mãe".', 1],
  ['se cada (uma?)(?=\\s*[.;!?])', 'de cada $1', 'troca', 'Aqui parece ser "de".', 1],
  ['nada haver', 'nada a ver', 'troca', 'Quando não há relação entre as coisas, é "nada a ver".', 1],
  ['tudo haver', 'tudo a ver', 'troca', 'Quando há relação entre as coisas, é "tudo a ver".', 1],
  ['à pé', 'a pé', 'crase', 'Não há crase antes de palavra masculina.', 1],
  ['à cavalo', 'a cavalo', 'crase', 'Não há crase antes de palavra masculina.', 1],
  ['à partir', 'a partir', 'crase', 'Não há crase antes de verbo.', 1],
  ['à (mim|ti|ele|eles|ela|elas|você|vocês|ninguém|alguém|quem|cada|toda|todas|todo|todos|isso|isto|esse|essa|esses|essas|este|esta|estes|estas|uma|um|qualquer)', 'a $1', 'crase', 'Não há crase antes desta palavra, porque ela não aceita o artigo "a".', 1],
  ['as vezes(?=,| (?:eu|ele|ela|você|a gente|nós|eles|elas|não|me|se|parecia|penso|acho|até|ainda|tenho|fico|ficava))', 'às vezes', 'crase', '"Às vezes" (de vez em quando) leva crase.', 1],
  ['(?<=(?:sentou|sentado|sentada|sentados|ficou|disse|falou|chorou|riu|entrou|saiu|pensou|respondeu) )as pressas', 'às pressas', 'crase', '"Às pressas" leva crase.', 1],
  ['as (pressas|escondidas|avessas|cegas)(?=[.,;!?])', 'às $1', 'crase', 'Esta expressão leva crase.', 1],
  ['tinha chego', 'tinha chegado', 'conc', 'O particípio de "chegar" é "chegado".'],
  ['(tinha|tinham|havia|tivesse|tenho|tem) chego', '$1 chegado', 'conc', 'O particípio de "chegar" é "chegado".'],
  ['(tinha|tinham|havia|tivesse|tenho|tem) trago', '$1 trazido', 'conc', 'O particípio de "trazer" é "trazido".'],
  ['(vamos|vamo|íamos) se(?= \\p{L}+[aei]r)', '$1 nos', 'conc', 'Com "nós", o pronome é "nos".'],
  ['(vou|vai|vamos|vão|ia|iam) ir', '$1', 'conc', '"Ir" já está dito no primeiro verbo.'],
  ['houveram', 'houve', 'conc', '"Haver" no sentido de existir ou acontecer fica no singular. Se quer dizer "tiveram", ignore.'],
  ['o por que(?= (?:de|do|da|dos|das|disso|disto|daquilo|dess\\p{L}+|dest\\p{L}+|daquel\\p{L}+))', 'o porquê', 'troca', 'Quando vem com artigo e quer dizer "o motivo", é "porquê".', 1],
  ['daqui (há)', 'daqui a', 'troca', 'Para tempo que ainda vai passar, usa-se "a".', 1],
  ['mim(?= (?:deu|deram|disse|disseram|falou|contou|pediu|pediram|mandou|olhou|chamou|abraçou|beijou|deixou|fez|viu|levou|trouxe|perguntou|mostrou|parece|parecia|lembro|lembrei|sinto|senti)(?!\\p{L}))', 'me', 'troca', 'Antes do verbo, o pronome é "me".', 0, /(?:^|[.,;!?—–"“] ?|(?<!\p{L})(?:ela|ele|você|que|não|já|eles|elas|também|só|nunca|quando) )$/iu]
].map(([p, r, t, m, f, antes]) => ({ q: re(p), r, t, m, f, antes, id: 'mesa-' + p.replace(/[^\p{L}]+/gu, '-').slice(0, 30) }))

// Futuro do subjuntivo dos verbos irregulares: "se eu fazer" → "se eu fizer".
const SUBJ = { fazer: 'fizer', ter: 'tiver', ver: 'vir', pôr: 'puser', por: 'puser', dizer: 'disser', trazer: 'trouxer', querer: 'quiser', saber: 'souber', poder: 'puder', estar: 'estiver', ser: 'for', ir: 'for', haver: 'houver', vim: 'vier', manter: 'mantiver', propor: 'propuser', compor: 'compuser', caber: 'couber', desfazer: 'desfizer', refazer: 'refizer', conter: 'contiver', deter: 'detiver', obter: 'obtiver', prever: 'previr', rever: 'revir' }
const PESSOA = { nós: 'mos', eles: 'em', elas: 'em', vocês: 'em' }
const DIZER = /^(?:dizer|falar|perguntar|responder|gritar|sussurrar|murmurar|pedir|contar|explicar|continuar|completar|retrucar|insistir|afirmar|concordar|exclamar|repetir|acrescentar|pensar|avisar|chamar|cantar|rir|sorrir|começar|prosseguir|interromper|dever|ordenar|implorar|confessar|admitir|anunciar|brincar|provocar|resmungar|berrar|suspirar|garantir|prometer|lembrar|comentar|observar|concluir|cochichar|reclamar|mentir|ironizar|corrigir|protestar)$/
const PONTO = /^[.,;:!?…—–"“”'()«»-]$/, LIGA = /^(?:que|quando|enquanto|porque|mas|se|onde|como|embora|pois|porém|então|depois|ainda|ali|lá|aqui|hoje|ontem)$/i
const maius = (s) => s[0] !== s[0].toLowerCase()
const como = (orig, s) => maius(orig) ? s[0].toUpperCase() + s.slice(1) : s

export function regrasMesa (M, f, fim) {
  const o = [], txt = f.txt, tk = f.tk, n = tk.length
  const poe = (id, a, b, t, m, s, fala) => o.push({ id: 'mesa-' + id, a, b, t, m, s: [].concat(s || []), f: fala ? 1 : 0 })
  for (const x of FIXAS) {
    x.q.lastIndex = 0
    for (const q of txt.matchAll(x.q)) {
      if (x.antes && !x.antes.test(txt.slice(0, q.index))) continue
      const de = q[0].trimEnd(), v = x.r.replace(/\$(\d)/g, (_, k) => q[k] || '').trimEnd()
      o.push({ id: x.id, a: q.index, b: q.index + de.length, t: x.t, m: x.m, s: [como(de, v)], f: x.f ? 1 : 0 })
    }
  }

  const cru = new Map(), lei = (i) => { const w = tk[i]?.t; if (!w) return []; let v = cru.get(w); if (!v) cru.set(w, v = M.classes(w).filter((x) => x.p)); return v }
  const so = (i, r) => { const l = w(i) === 'era' ? lei(i).filter((x) => x.p[0] === 'V') : lei(i); return l.length > 0 && l.every((x) => r.test(x.p)) }
  const tem = (i, r) => lei(i).some((x) => r.test(x.p))
  const w = (i) => tk[i]?.t.toLowerCase() ?? ''
  const abre = (i) => i <= 1 || PONTO.test(tk[i - 1].t) || LIGA.test(tk[i - 1].t)
  const abreSo = (i) => i <= 1 || (PONTO.test(tk[i - 1].t) && tk[i - 1].t !== ',') || LIGA.test(tk[i - 1].t)
  const conj = (i, de, para, s) => { const v = new Set(); for (const x of lei(i)) if (de.test(x.p)) for (const y of M.flexiona(x.l, x.p.slice(0, 4) + para + '0', false)) v.add(como(tk[i].t, y)); return [...v].slice(0, 3) }
  const V3S = /^V.[IS].[13]S/, V3P = /^V.[IS].3P/, IMPESS = /^(?:haver|fazer|chover|bastar|tratar|existir|dar|poder|dever|ser)$/

  for (let i = 1; i < n; i++) {
    const p = tk[i], x = w(i)
    // se eu fazer → se eu fizer
    if ((x === 'se' || x === 'quando' || x === 'enquanto') && /^(?:eu|tu|ele|ela|você|a|eles|elas|vocês|nós|alguém|ninguém|isso|aquilo)$/.test(w(i + 1))) {
      let j = i + 2; if (w(i + 1) === 'a') { if (w(j) !== 'gente') j = 0; else j++ }
      while (j && /^(?:não|me|te|se|lhe|o|a|nos|também|já|só)$/.test(w(j))) j++
      const v = j && w(j), suj = w(i + 1), b = v && (SUBJ[v] || SUBJ[v.replace(/(?:em|mos)$/, '')])
      if (b && !(v === 'por') && x !== 'enquanto') { const s = b + (PESSOA[suj] || (suj === 'tu' ? 'es' : '')); poe('futuro-subjuntivo', tk[j].ini, tk[j].fim, 'conc', `Depois de "${x}", falando de algo que ainda pode acontecer, o verbo vai para o futuro do subjuntivo.`, s) }
    }
    // sujeito no plural, verbo no singular (e o contrário)
    if (/^(?:eles|elas|vocês)$/.test(x) && abre(i)) {
      let j = i + 1; while (/^(?:se|não|já|me|te|lhe|nunca|também|só|ainda|sempre|nos|mesmos|mesmas)$/.test(w(j))) j++
      if (so(j, /^V.[IS].[123]S/) && tem(j, V3S) && w(j + 1) !== 'que') poe('sujeito-plural', tk[j].ini, tk[j].fim, 'conc', `"${p.t}" pede o verbo no plural.`, conj(j, V3S, '3P'))
    }
    if (/^(?:ele|ela)$/.test(x) && abreSo(i) && w(i - 1) !== 'como') {
      let j = i + 1; while (/^(?:se|não|já|me|te|lhe|nunca|também|só|ainda|sempre)$/.test(w(j))) j++
      if (so(j, V3P)) poe('sujeito-singular', tk[j].ini, tk[j].fim, 'conc', `"${p.t}" pede o verbo no singular.`, conj(j, V3P, '3S'))
    }
    if (tem(i, /^D[AIDP]/) && so(i, /^(?:D|P|SPS00|NC|AP|AQ)/) && i + 2 < n) {
      const pl = /^(?:os|as|uns|umas|meus|minhas|teus|tuas|seus|suas|nossos|nossas|esses|essas|estes|estas|aqueles|aquelas|alguns|algumas|muitos|muitas|vários|várias)$/.test(x), sg = /^(?:o|a|um|uma|meu|minha|teu|tua|seu|sua|nosso|nossa|esse|essa|este|esta|aquele|aquela)$/.test(x)
      let k = i + 1; if (/^(?:meus?|minhas?|teus?|tuas?|seus?|suas?|nossos?|nossas?|dois|duas|três|outros?|outras?)$/.test(w(k))) k++
      const minus = tk[k] && !maius(tk[k].t)
      // os livro
      if (pl && minus && tk[k].t.length > 2 && so(k, /^NC.S/) && !/[sx]$/.test(tk[k].t) && !/^[\d-]/.test(tk[k + 1]?.t || '')) { const s = new Set(); for (const y of lei(k)) for (const z of M.formas(y.l, y.p.replace(/^(NC.)S/, '$1P'))) s.add(z); if (s.size) poe('artigo-plural', tk[i].ini, tk[k].fim, 'conc', `"${p.t}" pede a palavra seguinte no plural.`, [...s].slice(0, 2).map((z) => txt.slice(tk[i].ini, tk[k].ini) + z)) }
      if ((pl || sg) && abreSo(i) && minus) {
        const nome = pl ? /^NC.P/ : /^NC.S/; let j = k + 1
        if (tem(k, nome) && !tem(k, pl ? /^NC.[SN]/ : /^NC.[PN]/)) {
          if (/^(?:dele|dela|deles|delas|aqui|ali|lá)$/.test(w(j))) j++
          else if (/^(?:de|d[oa]s?)$/.test(w(j)) && tk[j + 1] && tem(j + 1, /^N..?[SPN]/) && (w(j) !== 'de' || !tem(j + 1, /^V/)) && !tk[j + 1].t.includes('-')) j += 2
          else if (so(j, pl ? /^A..[MFC]P/ : /^A..[MFC]S/)) j++
          while (/^(?:se|não|já|me|te|lhe|nunca|também|só|ainda|sempre)$/.test(w(j))) j++
          const cole = /^(?:maioria|minoria|metade|parte|gente|casal|grupo|bando|par|dupla|resto|maior|série|multidão|turma|pessoal|número|dúzia|centena|milhar|monte|porção|quantidade|trio)$/.test(w(k)), tempo = /^(?:anos|dias|horas|meses|semanas|minutos|segundos|vezes|metros|quilômetros|reais)$/.test(w(k))
          if (pl && !tempo && so(j, /^V.[IS].[123]S/) && tem(j, V3S) && !lei(j).every((y) => IMPESS.test(y.l) && y.l !== 'ser')) poe('nome-plural-verbo', tk[j].ini, tk[j].fim, 'conc', `O sujeito parece ser "${txt.slice(p.ini, tk[k].fim)}", no plural, e o verbo está no singular.`, conj(j, V3S, '3P'))
          else if (sg && !cole && so(j, V3P) && !lei(j).some((y) => /^(?:ser|poder|dever)$/.test(y.l)) && !(w(k + 1) !== '' && /^(?:e|ou|nem|com)$/.test(w(k + 1)))) poe('nome-singular-verbo', tk[j].ini, tk[j].fim, 'conc', `O sujeito parece ser "${txt.slice(p.ini, tk[k].fim)}", no singular, e o verbo está no plural.`, conj(j, V3P, '3S'))
        }
      }
    }
    // aquele janela
    if (/^(?:[nd]?aquele|[nd]?aquela|[nd]?aqueles|[nd]?aquelas|àquele|àquela)$/.test(x) && tk[i + 1] && !maius(tk[i + 1].t) && tem(i + 1, /^NC/) && !tem(i + 1, /^NCC/)) {
      const fem = /a(?:s)?$/.test(x), g = lei(i + 1).filter((y) => /^(?:NC|A)/.test(y.p)).map((y) => y.p[y.p[0] === 'N' ? 2 : 3])
      if (g.every((y) => y === (fem ? 'M' : 'F')) && !tem(i + 1, /^(?:RG|SP|C|P|DI)/)) poe('aquele-genero', p.ini, p.fim, 'conc', `"${tk[i + 1].t}" é palavra ${fem ? 'masculina' : 'feminina'}.`, fem ? p.t.replace(/a(s?)$/, 'e$1') : p.t.replace(/e(s?)$/, 'a$1'))
    }
    // ela mesmo
    if (/^(?:ela|eles|elas)$/.test(x) && w(i + 1) === 'mesmo' && (/^[.,;!?…]$/.test(tk[i + 2]?.t || '') || (so(i + 2, /^V.[IS]/) && !/^(?:sendo|estando)$/.test(w(i + 2))))) poe('ela-mesma', tk[i + 1].ini, tk[i + 1].fim, 'conc', `Aqui "mesmo" concorda com "${p.t}".`, x === 'ela' ? 'mesma' : x === 'elas' ? 'mesmas' : 'mesmos')
    // meia cansada
    if (x === 'meia' && /^(?:está|estava|estou|fica|ficou|ficava|parecia|parece|era|é|sou|tô|tava|fiquei|andava)$/.test(w(i - 1)) && tem(i + 1, /^A..FS|^V.P..SF/) && !/^(?:entrada|noite|hora|volta|luz|dúzia|água|idade|estação|boca|calça|verdade|quadra)$/.test(w(i + 1))) poe('meio-cansada', p.ini, p.fim, 'conc', '"Meio" no sentido de "um pouco" não varia.', 'meio')
    // a muito tempo
    if (x === 'a' && /^(?:muito|muitos|muitas|pouco|poucos|poucas|tanto|tantos|alguns|algumas|vários|várias|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|vinte|trinta|anos|dias|meses|séculos|uns|umas)$/.test(w(i + 1)) && !/^(?:daqui|dali|daí|de|até|graças|devido|em|entre|desde|sobreviveu|sobreviver|condenado|condenada|equivale|chega|chegou|igual|levou|reduzido|reduzida|resistiu)$/.test(w(i - 1))) {
      const j = /^(?:anos|dias|meses|séculos)$/.test(w(i + 1)) ? i + 1 : i + 2
      if (/^(?:anos?|dias?|m[eê]s|meses|semanas?|horas?|minutos?|tempo|séculos?)$/.test(w(j)) && !/^(?:de|do|da|dali|daqui|depois|por|antes|e|ou|mais)$/.test(w(j + 1))) poe('ha-tempo', p.ini, p.fim, 'troca', 'Para tempo que já passou, usa-se "há" (faz). "A" vale para distância ou futuro.', como(p.t, 'há'), 1)
    }
    // escolhei: forma de "vós" num texto que não usa "vós"
    if (p.t.length > 4 && so(i, /^V...2P/) && !p.t.includes('-') && !/(?<!\p{L})(?:vós|vos|voss[oa]s?|deus|senhor|irmãos|nos)(?!\p{L})/iu.test(txt)) poe('forma-vos', p.ini, p.fim, 'orto', `"${p.t}" só existe como forma de "vós". Pode ser erro de digitação.`, null, 1)
    // porque no fim, porque em pergunta
    if (x === 'porque' && /^[.?!…]$/.test(tk[i + 1]?.t || '') && !/^(?:e|mas|só|é|o|um|sim)$/.test(w(i - 1)) && i > 1) poe('por-que-fim', p.ini, p.fim, 'troca', 'No fim da frase, escreve-se "por quê".', 'por quê', 1)
    if (x === 'porque' && w(i - 1) === 'o' && !tem(i + 1, /^(?:V|P)/)) poe('o-porque', p.ini, p.fim, 'troca', 'Quando vem com artigo e quer dizer "o motivo", é "porquê".', 'porquê', 1)
    if (x === 'porque' && (i === 1 || /^[—–"“-]$/.test(tk[i - 1].t)) && /^(?:você|vocês|tu|cê|não|ele|ela|eles|elas|a|o|isso|está|tá|tu)$/.test(w(i + 1)) && txt.trimEnd().endsWith('?') && !txt.slice(p.fim).includes(',')) poe('porque-pergunta', p.ini, p.fim, 'troca', 'Em pergunta, escreve-se "por que". Se é uma resposta em tom de dúvida, está certo como está.', como(p.t, 'por que'), 1)
    // Mais ele não veio
    if (x === 'mais' && (i === 1 || tk[i - 1].t === ',' || /^[—–]$/.test(tk[i - 1].t)) && /^(?:ele|ela|eu|você|eles|elas|nós|isso|aquilo|não|nunca|quando|como|se)$/.test(w(i + 1)) && !/^(?:do|que)$/.test(w(i + 2)) && !(w(i + 1) === 'não' && i === 1)) poe('mas-mais', p.ini, p.fim, 'troca', '"Mas" indica contraste. "Mais" indica quantidade.', como(p.t, 'mas'), 1)
  }

  // Maria, abriu a porta.
  if (n > 5) {
    let i = 1, j = 0; if (PONTO.test(tk[1].t)) i = 2
    if (maius(tk[i].t) && (tem(i, /^NP/) || !lei(i).length)) j = i + 1
    else if (/^(?:o|a|os|as|meu|minha)$/.test(w(i)) && tem(i + 1, /^NC/) && !tem(i + 1, /^V/)) j = i + 2
    if (j && tk[j]?.t === ',' && so(j + 1, /^V.I[SI]3[SP]/) && !lei(j + 1).some((y) => DIZER.test(y.l)) && !tem(j + 2, /^(?:NP|PP.N)/) && txt.indexOf(',', tk[j].fim) < 0) poe('virgula-sujeito', tk[j].ini, tk[j].fim, 'pont', 'Não se separa o sujeito do verbo com vírgula.', '')
    // Oi Maria
    const s = txt.match(/^(?:[—–"“-]\s*)?([Oo]i|[Oo]lá|[Tt]chau|[Bb]om dia|[Bb]oa tarde|[Bb]oa noite|[Oo]brigad[oa]|[Dd]esculpa|[Dd]esculpe|[Pp]arabéns|[Ee]scuta|[Cc]alma) (?=\p{Lu}\p{Ll})/u)
    if (s) { const b = s[0].length - 1; poe('virgula-vocativo', b - s[1].length, b, 'pont', 'O nome de quem está sendo chamado vem separado por vírgula.', s[1] + ',', 1) }
  }
  return o
}
