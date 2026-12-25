// Presente x citado: lê o texto da cena e diz se a pessoa está ali ou só é lembrada. Aqui fica só a leitura; quem marca é o index.html (papC).
// Regra: na narração, vale presente, a não ser que a frase deixe claro que é lembrança, parente, objeto ou hipótese (“lembrou de Lívia”, “a mãe de Lívia”,
// “Lívia teria rido”). Dentro da fala, o nome é só citado, a não ser que alguém esteja falando com a pessoa (“— Vem cá, Lívia.”).
const sem = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const DET = '(?:(?:o|a|os|as|seu|sua|meu|minha|dona|tal)\\s+)*'
const L = '(?<![a-z])'
const LEMBRA = '(?:pens(?!ion|ao)[a-z]+|lembr[a-z]+|record[a-z]+|sonh[a-z]+|esquec[a-z]+|saudades?|falta|memorias?|noticias?|nome|apelido|assunto|fal(?:a|ar|am|ou|aram|ava|avam|ado|ando)|convers(?:a|ar|aram|ou|avam|ando)|ouvi[a-z]*|soub[a-z]+|sab(?:er|ia|iam|e)|pergunt[a-z]+|desconfi[a-z]+|culp[a-z]+)'
const PARENTE = '(?:mae|pai|pais|irma|irmao|irmaos|irmas|filh[oa]s?|avo|avos|ti[oa]s?|prim[oa]s?|sobrinh[oa]s?|net[oa]s?|espos[oa]|marido|mulher|viuv[ao]|noiv[oa]|namorad[oa]|cunhad[oa]|sogr[oa]|padrinho|madrinha|amig[oa]s?|colegas?|vizinh[oa]s?|chefe|familia)'
const COISA = '(?:casa|quarto|apartamento|predio|sala|escritorio|fot[oa]s?|fotografias?|retratos?|imagem|cartas?|bilhetes?|mensage(?:m|ns)|recados?|email|livros?|diario|tumulo|enterro|velorio|morte|aniversario|ausencia|desaparecimento|sumico|passado|infancia|roupas?|carro|cadeira|caso)'
const ANTES = new RegExp(`${L}(?:${LEMBRA}(?:-[a-z]+)?\\s+(?:(?!voz|pass|risad|grit|chor|chamad)[a-z]+\\s+){0,2}?(?:em|de|do|da|no|na|sobre|por|pelo|pela|que|se|como)|(?:${PARENTE}|${COISA})\\s+(?:[a-z]+\\s+)?(?:de|do|da)|sem|como|igual\\s+(?:a|ao)|em\\s+vez\\s+(?:de|do|da)|gracas\\s+(?:a|ao))\\s+${DET}$|${L}(?:mencion|cit)(?:ou|aram|ava|avam|ar|ado|ada|ando)\\s+${DET}$`)
const DEPOIS = /^\s+(?:(?:ja|tambem|nunca|sempre|ainda|so|nao)\s+)*(?:teria|teriam|seria|estaria|diria|faria|ficaria|gostaria|poderia|saberia|costumava|costumavam|vivia\s+dizendo|dizia\s+sempre)(?![a-z])|^\s+sempre\s+(?:dizia|falava|contava|repetia)(?![a-z])|^\s+nao\s+(?:estava|veio|viria|apareceu|tinha\s+vindo|tinha\s+aparecido)(?![a-z])/
const SE = new RegExp(`${L}(?:se|caso|talvez|como\\s+se)\\s+${DET}$`)
const HIPOTESE = /^\s+(?:(?:nao|ja|ainda)\s+)?[a-z]+(?:asse|esse|isse|osse|assem|essem|issem|ossem)(?![a-z])/
// Chamar alguém: o nome entre pausas. “Vi Lívia, Rui e Bento” é lista, não chamado.
const CHAMA = new RegExp(`${L}(?:oi|ola|ei|bom dia|boa tarde|boa noite|obrigad[oa]|calma|desculpa|tchau|adeus|escuta|vem|venha|vamos)\\s+${DET}$`)

function chamado (a, d, vizA, vizD) {
  // Com artigo ninguém chama: “a Lívia ligou”, “o Rui, a Lívia, todo mundo”.
  if (vizA || vizD || new RegExp(`${L}[oa]s?\\s+$`).test(a) || !/^\s*(?:[,.!?…:;]|$)/.test(d)) return false
  return /^[\s"“¿¡]*$/.test(a.replace(new RegExp(DET + '$'), '')) ? /^\s*[,!?…]/.test(d) : new RegExp(`[,.!?…:;]\\s*${DET}$`).test(a) && !/[.!?…]\s*$/.test(a) || CHAMA.test(a)
}

/* p: um parágrafo sem as marcas de formatação; nomes(trecho) → [{ i, w, id }].
   Devolve { id: true (está na cena) ou false (só citado) }. */
export function paragrafo (p, nomes) {
  const o = {}
  p = p.normalize('NFC').trim()
  const tr = /^[—–-]\s*/.exec(p)
  // Pedaços alternados: na fala com travessão, fala e narração; fora dela, narração e o que está entre aspas.
  const ps = tr ? p.slice(tr[0].length).split(/\s[—–-](?=[\s,.;:!?])\s?/) : p.split(/["“”]/)
  ps.forEach((t, k) => {
    const fala = tr ? k % 2 === 0 : k % 2 === 1
    const ns = nomes(t)
    ns.forEach((n, j) => {
      const de = n.i + n.w.length, s = t.slice(0, n.i), d = sem(t.slice(de))
      const a = sem(s.slice(Math.max(0, ...['. ', '! ', '? ', '… '].map((x) => s.lastIndexOf(x) + 1))))
      let on
      if (fala && /(?<!\p{L})[ôó]\s+$/iu.test(s)) on = true // “Ô Lívia”
      else if (fala) {
        const an = ns[j - 1], pr = ns[j + 1], liga = /^\s*(?:,|e|ou)\s*$/
        on = chamado(a, d, !!an && liga.test(sem(t.slice(an.i + an.w.length, n.i))), !!pr && liga.test(sem(t.slice(de, pr.i))))
      } else on = !(ANTES.test(a) || DEPOIS.test(d) || (SE.test(a) && HIPOTESE.test(d)))
      o[n.id] = !!o[n.id] || on
    })
  })
  return o
}
if (typeof window !== 'undefined') window.PRESENCA = { paragrafo }
