// Idade escrita no texto x idade pelo Nascimento da ficha. Aqui fica só a leitura das frases; quem compara e avisa é o index.html (idConf).
// Regra: na dúvida, não lê. Só vale a idade que a frase dá claramente a uma pessoa: “Lívia tinha 12 anos”, “Lívia, de 12 anos,”, “— Tenho 12 anos — disse Lívia”.
// Lembrança (“quando Lívia tinha 12 anos”), prazo (“dez anos de casa”, “dez anos depois”) e parente (“o filho de Lívia tinha 3 anos”) ficam de fora.
const NUM = { um: 1, dois: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100 }
const NW = Object.keys(NUM).join('|')
const sem = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const numero = (t) => /^\d+$/.test(t) ? +t : t.split(' e ').reduce((s, x) => s + NUM[x], 0)

const ADV = '(?:ja|ainda|agora|hoje|so|apenas|entao|tambem|mal|exatos)\\s+'
const FEZ = '(?:tinha|havia)\\s+(?:feito|completado)|completou|completara|fez'
const RX = new RegExp(`(?<![a-z0-9-])(?:(${FEZ}|completava|completa|faz|tinha|tem|tenho|com|de)\\s+(?:${ADV})?)?(\\d{1,3}|(?:${NW})(?: e (?:${NW}))*) anos?(?![a-z0-9-])`, 'g')
// O que pode vir depois de “12 anos” sem mudar o sentido.
const FIM = /^\s*(?:$|[.,;:!?…)"”—–]|(?:de idade|completos|agora|hoje|e|mas)(?![a-z]))/
const MEMORIA = /(?<![a-z])(?:epoca|naquel[a-z]+|lembr[a-z]+|record[a-z]+|crianca|infancia|desde|antes|atras|passado|um dia)(?![a-z])/
const DEPENDE = /(?<![a-z])(?:quando|se|caso|talvez)\s+(?:[oa]\s+)?$/
const PREP = /(?<![a-z])(?:ao|aos|as|para|pra|pro|com|de|do|da|dos|das|em|no|na|por|pelo|pela|sobre|contra|entre|e|ou|como)\s+(?:(?:o|a|seu|sua|meu|minha)\s+)?$/
const PARENTE = /(?<![a-z])(?:de|do|da|dos|das|e|ou)\s+(?:(?:o|a|seu|sua|meu|minha)\s+)?$/
const ENTRE = new RegExp(`^(?:\\s*,[^,;:()—–]{1,60},|\\s*\\([^)]{1,60}\\))?\\s+(?:${ADV})*$`)
const QUE = new RegExp(`^\\s*,\\s*que\\s+(?:${ADV})*$`)
const GENTE = /(?<![a-z])(?:menin|garot|homem|homens|mulher|rapaz|moc[ao]|senhor|filh|irma|crianca|velh|jovem|mae|pai|bebe|pesso|soldad|recrut|ele|ela)/

/* txt: texto da cena já sem as marcas de formatação.
   nomes(frase) → [{ i, w, id }] das pessoas citadas; quem(parágrafo) → id de quem fala nele, ou de quem narra em primeira pessoa; genero(id) → 'f', 'm' ou ''.
   Devolve [{ id, n, k, f, j, t }]: k = 'tem', 'fez' (aniversário que já passou) ou 'faz' (de agora); f e j = frase sem acento e onde está t, o trecho lido. */
export function le (txt, { nomes, quem = () => '', genero = () => '' }) {
  const o = []
  if (!/anos?(?![\p{L}])/iu.test(txt)) return o
  for (const par of txt.normalize('NFC').split(/\n+/)) {
    let antes = ''
    for (const parte of par.split(/(?<=[.!?…])\s+/)) {
      const v = parte.trim(), q = sem(v), ant = antes
      antes = v
      if (q.length !== v.length) continue
      for (const m of q.matchAll(RX)) {
        const vb = m[1] || '', ini = m.index, fim = ini + m[0].length, pre = q.slice(0, ini), pos = q.slice(fim)
        const k = !vb || /^(?:tinha|tem|tenho|com|de)$/.test(vb) ? 'tem' : /^(?:completava|completa|faz)$/.test(vb) ? 'faz' : 'fez'
        if (k === 'fez' ? /^\s*(?:que|de (?!idade))/.test(pos) : !FIM.test(pos) || MEMORIA.test(q) || /(?<![a-z])quando(?![a-z])/.test(pre)) continue
        if (k === 'fez' && /(?<![a-z])(?:quando|se|caso)(?![a-z])/.test(pre)) continue
        let id = ''
        if (vb === 'tenho') {
          if (/(?:^|[—–,;:-]\s*|(?<![a-z])e\s+|(?<![a-z])eu\s+)$/.test(pre.replace(new RegExp(`(?:${ADV})+$`), '')) && !/(?<![a-z])(?:se|caso|nao)\s+(?:eu\s+)?$/.test(pre)) id = quem(par.trim())
        } else {
          const N = nomes(v), solto = !vb || vb === 'com' || vb === 'de'
          for (const x of N) {
            const a = x.i + x.w.length
            if (a > ini) continue
            const vao = q.slice(a, ini), frente = q.slice(0, x.i)
            if (solto ? (/^\s*,\s*$/.test(vao) || (!vb && /^\s*\($/.test(vao))) && !PARENTE.test(frente)
              : (ENTRE.test(vao) && !PREP.test(frente) || QUE.test(vao) && !PARENTE.test(frente)) && !DEPENDE.test(frente)) id = x.id
          }
          // “Lívia entrou na sala. Tinha doze anos.” e a ficha lida em voz alta: “Lívia Falcão. Doze anos.”
          if (!id && ant) {
            const A = nomes(ant), um = A.length === 1 && A[0], ini0 = ant.replace(/^[—–-]\s*/, ''), so = um && ini0.replace(/[.!?…]+$/, '') === um.w
            const c = um && /^(?:tinha|tem)$/.test(vb) && !/^[—–-]/.test(par.trim()) && new RegExp(`^(?:(ele|ela)\\s+)?(?:${ADV})*$`).exec(pre)
            if (so && !vb && !pre.trim() && /^\s*[.!?…]*$/.test(pos)) id = um.id
            else if (c && ini0.startsWith(um.w) && !GENTE.test(sem(ant.replace(um.w, ''))) && !(c[1] && genero(um.id) && genero(um.id) !== (c[1] === 'ela' ? 'f' : 'm'))) id = um.id
          }
        }
        if (id) o.push({ id, n: numero(m[2]), k, f: q, j: ini, t: v.slice(ini, fim) })
      }
    }
  }
  return o
}

// Idades possíveis no dia da cena: [menor, maior]. nasc = { a, m, d } ou só { a } (e ap, se o ano é aproximado). Abaixo de zero, ainda não nasceu.
export function faixa (nasc, data) {
  const [a, m, d] = data.split('-').map(Number), x = a - nasc.a
  if (nasc.m) return [x - (m < nasc.m || (m === nasc.m && d < nasc.d) ? 1 : 0)].flatMap((y) => [y, y])
  return nasc.ap ? [x - 3, x + 2] : [x - 1, x]
}
// “Fez 16” cabe em quem já passou dos 16; “completa 16” cabe na véspera do aniversário.
export const bate = (k, n, [lo, hi]) => hi >= 0 && (k === 'fez' ? n <= hi : n >= lo && n <= hi + (k === 'faz' ? 1 : 0))
if (typeof window !== 'undefined') window.IDADE = { le, faixa, bate }
