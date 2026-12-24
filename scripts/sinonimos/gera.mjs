// Gera public/sinonimos/sinonimos.txt a partir do dicionário de sinônimos do VERO (LibreOffice, pt_BR; LGPL 3 e MPL).
// Uso: node scripts/sinonimos/gera.mjs th_pt_BR.dat
// Origem: https://raw.githubusercontent.com/LibreOffice/dictionaries/master/pt_BR/th_pt_BR.dat
// Cada linha da saída é um grupo: "palavra-guia|sinônimo|sinônimo…". O original repete o grupo inteiro para cada membro; aqui ele aparece uma vez.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const grupos = new Map()
for (const l of readFileSync(process.argv[2], 'utf8').normalize('NFC').split(/\r?\n/)) {
  const m = l.match(/^\((.*?)\)(.*)$/)
  if (!m) continue
  const [guia, ...r] = m[2].split('|').map((x) => x.trim()).filter(Boolean)
  if (!guia) continue
  const s = grupos.get(guia) || new Set()
  for (const x of r) if (x !== guia) s.add(x)
  grupos.set(guia, s)
}
const linhas = [...grupos].filter(([, s]) => s.size).map(([g, s]) => [g, ...s].join('|')).sort()
mkdirSync('public/sinonimos', { recursive: true })
writeFileSync('public/sinonimos/sinonimos.txt', linhas.join('\n') + '\n')
console.log(linhas.length, 'grupos')
