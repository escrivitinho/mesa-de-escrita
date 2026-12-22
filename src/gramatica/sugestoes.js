// Sugestões para palavra desconhecida: percorre o dicionário aceitando poucas diferenças, com acento trocado valendo quase nada.
const td = new TextDecoder(), base = (c) => c.normalize('NFD')[0]
const VIZ = { s: 'çzx', ç: 's', z: 'sx', x: 'zs', c: 'sqk', q: 'ck', k: 'cq', j: 'g', g: 'j', i: 'e', e: 'i', o: 'u', u: 'ol', l: 'u', m: 'n', n: 'm', v: 'b', b: 'v' }
const custo = (a, b) => a === b ? 0 : base(a) === base(b) ? 0.25 : (VIZ[a] || '').includes(b) ? 0.7 : 1
// Erros comuns de ouvido, em que a forma certa fica longe na conta das letras.
const FIXO = { oque: 'o que', derrepente: 'de repente', derepente: 'de repente', concerteza: 'com certeza', comcerteza: 'com certeza', menas: 'menos', seje: 'seja', sejem: 'sejam', esteje: 'esteja', estejem: 'estejam', teje: 'esteja', porisso: 'por isso', apartir: 'a partir', denovo: 'de novo', oquê: 'o quê', porfavor: 'por favor', poriço: 'por isso', excessão: 'exceção', exitou: 'hesitou', exitar: 'hesitar', iorgute: 'iogurte', mendingo: 'mendigo', mortandela: 'mortadela', cabelereiro: 'cabeleireiro', cabeleleiro: 'cabeleireiro', asterístico: 'asterisco', beneficiente: 'beneficente', reinvindicar: 'reivindicar', previlégio: 'privilégio', impecilho: 'empecilho', largatixa: 'lagartixa', entertido: 'entretido' }
const SOM = [['ch', 'x'], ['x', 'ch'], ['ss', 'ç'], ['ç', 'ss'], ['ss', 'sc'], ['c', 'sc'], ['ss', 'xc'], ['c', 'xc'], ['s', 'x'], ['x', 's'], ['h', ''], ['z', 's'], ['s', 'z'], ['rr', 'r'], ['r', 'rr'], ['j', 'g'], ['g', 'j'], ['o', 'ou'], ['ou', 'o'], ['ão', 'am'], ['am', 'ão'], ['l', 'u'], ['u', 'l'], ['s', 'ss'], ['s', 'c'], ['c', 's']]

export function sugere (dic, palavra, quantas = 5) {
  const lo = palavra.toLowerCase(); if (Object.hasOwn(FIXO, lo)) return [FIXO[lo]]
  const w = [...palavra.toLowerCase()], n = w.length; if (n < 2 || n > 24) return []
  const max = n <= 3 ? 1 : n <= 6 ? 1.5 : 2, achou = new Map(), seg = []
  const freq = (no) => { let i = dic.arco(no, 95), m = -1; if (i < 0) return m; for (i = dic.destino(i); i; i = dic.proximo(i)) m = Math.max(m, dic.rotulo(i) - 65); return m }
  const desce = (no, ant, ant2, uc) => {
    for (let i = no; i; i = dic.proximo(i)) {
      const r = dic.rotulo(i); if (r === 95) continue
      const d = dic.destino(i); if (!d) continue
      seg.push(r)
      const falta = r < 128 ? 0 : seg.length && (() => { let k = seg.length - 1; while (k > 0 && (seg[k] & 192) === 128) k--; return ((seg[k] & 224) === 192 ? 2 : (seg[k] & 240) === 224 ? 3 : 4) - (seg.length - k) })()
      if (falta > 0) desce(d, ant, ant2, uc)
      else {
        let k = seg.length - 1; while (k > 0 && (seg[k] & 192) === 128) k--
        const c0 = td.decode(Uint8Array.from(seg.slice(k))), c = c0.toLowerCase(), l = [ant[0] + 1]; let min = l[0]
        for (let j = 1; j <= n; j++) {
          let v = Math.min(ant[j - 1] + custo(w[j - 1], c), ant[j] + (uc === c ? 0.6 : 1), l[j - 1] + (j > 1 && w[j - 2] === w[j - 1] ? 0.6 : w[j - 1] === '-' ? 0.6 : 1))
          if (ant2 && j > 1 && w[j - 1] === uc && w[j - 2] === c) v = Math.min(v, ant2[j - 2] + 0.8)
          l.push(v); if (v < min) min = v
        }
        if (l[n] <= max) { const f = freq(d); if (f >= 0) { const s = td.decode(Uint8Array.from(seg)), nota = l[n] - f * 0.045 + (w[0] !== base(c0) && seg.length - 1 === k && k === 0 ? 0.3 : 0); if (!achou.has(s) || achou.get(s) > nota) achou.set(s, nota) } }
        if (min <= max) desce(d, l, ant, c)
      }
      seg.pop()
    }
  }
  desce(dic.raiz, w.map((_, i) => i).concat(n), null, '')
  // duas palavras coladas
  const f1 = (s) => { const r = dic.resto(s); return r.length ? Math.max(...r.map((x) => x[0] - 65)) : -1 }
  for (let k = 1; k < n; k++) {
    const a = w.slice(0, k).join(''), b = w.slice(k).join(''); if ((k === 1 && !/[aeoàé]/.test(a)) || (n - k === 1 && !/[aeoàé]/.test(b))) continue
    const x = f1(a), y = f1(b); if (Math.min(x, y) >= 8) achou.set(a + ' ' + b, 1.3 - Math.min(x, y) * 0.045)
  }
  // trocas de som parecido (mecher, mexer)
  for (const [x, y] of SOM) for (let k = lo.indexOf(x); k >= 0; k = lo.indexOf(x, k + 1)) { const v = lo.slice(0, k) + y + lo.slice(k + x.length), f = v !== lo ? f1(v) : -1; if (f >= 0) { const nota = 0.45 - f * 0.045; if (!achou.has(v) || achou.get(v) > nota) achou.set(v, nota) } }
  // nome próprio só serve quando não há palavra comum
  if (palavra === lo && [...achou.keys()].some((s) => s === s.toLowerCase())) for (const s of [...achou.keys()]) if (s !== s.toLowerCase()) achou.delete(s)
  const l = [...achou].sort((a, b) => a[1] - b[1]); if (!l.length) return []
  return l.filter((x) => x[1] <= l[0][1] + 0.8).slice(0, quantas).map((x) => x[0])
}
