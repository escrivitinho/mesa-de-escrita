// Conferência da aba Estilo: node scripts/estilo-confere.mjs (frases inventadas; o repositório é público)
import assert from 'node:assert/strict'
import { leCena } from '../src/estilo.js'
const adv = (t) => leCena(t).adv.map((o) => (o.fala ? 'fala:' : '') + o.w).join(' ')
const rep = (t, g) => leCena(t, new Set(g)).rep.map((x) => `${x.k}${x.os.length}${x.forte ? '!' : ''}`).join(' ')

assert.equal(adv('Ela andou lentamente e, finalmente, parou.'), 'lentamente finalmente')
assert.equal(adv('Somente a semente importa. Que aumente, comente e experimente: a mente é veemente.'), '')
assert.equal(adv('— Sinceramente, não sei — disse ela, calmamente. — Realmente não sei.'), 'fala:sinceramente calmamente fala:realmente')

const mente = (t) => leCena(t).mente.map((x) => `${x.tipo}:${x.par.w}+${x.o.w}`).join(' ')
const SOBRA = {
  'Ele gritou ruidosamente.': 'red:gritou+ruidosamente',
  'Ela sussurrou-lhe suavemente ao ouvido.': 'red:sussurrou-lhe+suavemente',
  'O velho lentamente se arrastou.': 'red:arrastou+lentamente',
  'Rita voltou novamente ao cais.': 'red:voltou+novamente',
  '— Vou embora — disse ela, tristemente.': 'emo:disse+tristemente',
  '— Vou embora — respondeu Maria calmamente.': 'emo:respondeu+calmamente',
  '— Vou embora — nervosamente perguntou o rapaz.': 'emo:perguntou+nervosamente',
  'A sala estava completamente vazia.': 'ref:vazia+completamente',
  'O barco desapareceu completamente.': 'ref:desapareceu+completamente'
}
for (const [t, e] of Object.entries(SOBRA)) assert.equal(mente(t), e, t)
for (const t of ['Ela sorriu tristemente.', 'Andou lentamente até a porta.', 'Finalmente, a chuva parou.', 'Provavelmente ele sabia.', 'Rapidamente, silenciosamente e cuidadosamente, saiu.',
  'A sala não estava completamente vazia.', 'A sala estava quase completamente vazia.', 'Ela gritou e fechou a porta ruidosamente.', '— Fica — disse ela, olhando tristemente o mar.',
  'Disse que a mãe andava tristemente pela casa.', '— Ele gritou ruidosamente, a sala estava completamente vazia!', 'Falou. Calmamente, abriu a carta.', 'Era completamente diferente.',
  '— Fica — disse ela, e sorriu tristemente.']) assert.equal(mente(t), '', t)

assert.equal(rep('Abriu a janela devagar. Pela janela entrava o vento.'), 'janela2!')
assert.equal(rep('As janelas batiam. Fechou a janela.'), 'janela2!')
assert.equal(rep('Helena saiu. Depois Helena voltou, e Helena dormiu.'), '')
assert.equal(rep('O painho riu. O painho chorou. O painho saiu.', ['painho']), '')
assert.equal(rep('Ele foi porque disse que foi, mas quando foi, disse que não foi.'), '')
assert.equal(rep('Foi de porta a porta, dia após dia.'), '')
assert.equal(rep('— A janela, fecha a janela — pediu ela. — A janela!'), '')
assert.equal(rep('A janela rangeu.' + ' Um pássaro distante cantava bonito.'.repeat(1) + ' x'.repeat(60) + ' A janela fechou.'), '')

// As posições têm de bater com o texto original, mesmo com as marcas da Mesa.
const t = '{c}O *vento* batia [?quem abriu?] na ==porta==.\nA **porta** cedeu lentamente.', r = leCena(t)
assert.deepEqual(r.rep[0].os.map((o) => t.slice(o.a, o.b)), ['porta', 'porta'])
assert.equal(t.slice(r.adv[0].a, r.adv[0].b), 'lentamente')
console.log('Estilo: tudo certo.')
