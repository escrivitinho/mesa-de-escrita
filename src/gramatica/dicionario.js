// Leitor dos dicionários do LanguageTool (autômato CFSA2 do Morfologik), direto no navegador.
// Trecho portado de morfologik-fsa (licença BSD, Dawid Weiss e Marcin Miłkowski).
const te = new TextEncoder(), td = new TextDecoder()
const SEP = 95 // "_"

export class Dicionario {
  constructor (buf) {
    const b = new Uint8Array(buf)
    if (b[0] !== 0x5c || b[4] !== 0xc6) throw new Error('dicionário inválido')
    const n = b[7]
    this.mapa = b.subarray(8, 8 + n)
    this.a = b.subarray(8 + n)
    this.raiz = this.destino(0)
  }

  rotulo (i) { const x = this.a[i] & 31; return x ? this.mapa[x] : this.a[i + 1] }
  final (i) { return (this.a[i] & 32) !== 0 }
  ultimo (i) { return (this.a[i] & 64) !== 0 }
  salta (i) {
    const f = this.a[i++]
    if (!(f & 31)) i++
    if (!(f & 128)) while (this.a[i++] & 128);
    return i
  }

  proximo (i) { return this.ultimo(i) ? 0 : this.salta(i) }
  destino (i) {
    if (this.a[i] & 128) { while (!this.ultimo(i)) i = this.salta(i); return this.salta(i) }
    let p = i + (this.a[i] & 31 ? 1 : 2), v = 0, s = 0, x
    do { x = this.a[p++]; v |= (x & 127) << s; s += 7 } while (x & 128)
    return v
  }

  arco (no, r) { for (let i = no; i || i === no; i = this.proximo(i)) { if (this.rotulo(i) === r) return i; if (this.ultimo(i)) return -1 } return -1 }

  anda (bytes) {
    let no = this.raiz
    for (const x of bytes) {
      const i = this.arco(no, x); if (i < 0) return 0
      no = this.destino(i); if (!no) return 0
    }
    return no
  }

  // Tudo que vem depois de "palavra_", em bytes.
  resto (palavra) {
    if (palavra.includes('_')) return []
    const no = this.anda(te.encode(palavra + '_')); if (!no) return []
    const out = [], pilha = []
    const desce = (n) => {
      for (let i = n; ; i = this.salta(i)) {
        pilha.push(this.rotulo(i))
        if (this.final(i)) out.push(Uint8Array.from(pilha))
        const d = this.destino(i); if (d) desce(d)
        pilha.pop()
        if (this.ultimo(i)) break
      }
    }
    desce(no)
    return out
  }

  // Pares [radical, etiqueta]: a primeira letra diz quantos bytes tirar do fim (A=0).
  consulta (palavra) {
    const b = te.encode(palavra)
    return this.resto(palavra).map((r) => {
      const tira = (r[0] - 65) & 255, k = r.indexOf(SEP, 1), fim = k < 0 ? r.length : k
      const base = tira === 255 ? new Uint8Array(0) : b.subarray(0, b.length - tira)
      const j = new Uint8Array(base.length + fim - 1); j.set(base); j.set(r.subarray(1, fim), base.length)
      return [td.decode(j), k < 0 ? '' : td.decode(r.subarray(k + 1))]
    })
  }
}
