// Conferência da aba Estilo: node scripts/estilo-confere.mjs (frases inventadas; o repositório é público)
import assert from 'node:assert/strict'
import { leCena } from '../src/estilo.js'
const adv = (t) => leCena(t).adv.map((o) => (o.fala ? 'fala:' : '') + o.w).join(' ')
const rep = (t, g) => leCena(t, new Set(g)).rep.map((x) => `${x.k}${x.os.length}${x.forte ? '!' : ''}`).join(' ')

assert.equal(adv('Ela andou lentamente e, finalmente, parou.'), 'lentamente finalmente')
assert.equal(adv('Somente a semente importa. Que aumente, comente e experimente: a mente é veemente.'), '')
assert.equal(adv('— Sinceramente, não sei — disse ela, calmamente. — Realmente não sei.'), 'fala:sinceramente calmamente fala:realmente')
assert.equal(leCena('Rapidamente, silenciosamente e cuidadosamente, saiu.').acum.length, 1)
assert.equal(leCena('Rapidamente saiu.\nCalmamente voltou.\nFinalmente dormiu.').acum.length, 0)
assert.equal(leCena('— Realmente, sinceramente, francamente.').acum.length, 0)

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
