// Miolo do livro: as páginas como saem no PDF (Publicar › Miolo). O mesmo HTML serve para a prévia, para contar as páginas e para imprimir.
// O navegador quebra o texto em colunas do tamanho da página, com as mesmas regras da impressão; cada coluna é uma página.
const LETRAS = [
  ['georgia', 'Georgia', "Georgia,'Times New Roman',serif"],
  ['garamond', 'EB Garamond', "'EB Garamond',Georgia,serif", 'eb-garamond'],
  ['crimson', 'Crimson Pro', "'Crimson Pro',Georgia,serif", 'crimson-pro'],
  ['literata', 'Literata', "Literata,Georgia,serif", 'literata']
]
const OPC = {
  ab: [['centro', 'No centro'], ['esq', 'À esquerda'], ['filete', 'Com filete']],
  pl: [['', 'Comum'], ['cap', 'Capitular']],
  ini: [['', 'Página seguinte'], ['dir', 'Só na direita']],
  sep: [['ast', '* * *'], ['fio', 'Filete curto'], ['vaz', 'Só espaço']],
  num: [['centro', 'No centro'], ['fora', 'Borda de fora'], ['', 'Sem número']]
}
const PX = 96 / 25.4
const nBr = (v) => String(v).replace('.', ',')
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const lim = (v, a, b, pad) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : pad }

// Os ajustes completos de um livro. f = formato [id, nome, largura, altura]; m = o que a pessoa escolheu.
export function ajustes (m, f) {
  m = m || {}
  const bolso = f[2] < 135, de = (k, pad) => m[k] != null && OPC[k].some((o) => o[0] === m[k]) ? m[k] : pad
  const co = lim(m.co, 7, 18, 11), el = lim(m.el, 1, 2.2, 1.5)
  return {
    w: f[2], h: f[3], ft: LETRAS.find((l) => l[0] === m.ft) || LETRAS[0], co, el,
    mi: lim(m.mi, 8, 40, bolso ? 17 : 20), me: lim(m.me, 8, 40, bolso ? 13 : 16), mt: lim(m.mt, 8, 45, bolso ? 16 : 20), mb: lim(m.mb, 12, 45, bolso ? 18 : 22),
    ab: de('ab', 'centro'), pl: de('pl', ''), ini: de('ini', ''), sep: de('sep', 'ast'), num: de('num', 'centro')
  }
}

// ISBN: true se os números conferem com o dígito verificador.
export function isbnOk (t) {
  const s = String(t || '').replace(/[\s-]/g, '').toUpperCase()
  if (/^97[89]\d{10}$/.test(s)) return [...s].reduce((a, d, i) => a + d * (i % 2 ? 3 : 1), 0) % 10 === 0
  if (/^\d{9}[\dX]$/.test(s)) return [...s].reduce((a, d, i) => a + (d === 'X' ? 10 : +d) * (10 - i), 0) % 11 === 0
  return false
}
// Linhas da página de créditos, em blocos. Vazia se nada foi preenchido.
export function creditos (c, autor) {
  const v = (k) => String(c?.[k] || '').trim(), ln = (t) => t.split(/\n+/).map((x) => x.trim()).filter(Boolean)
  if (!['ano', 'ed', 'edt', 'dir', 'eq', 'isbn', 'isbnE'].some(v)) return []
  const dois = v('isbn') && v('isbnE'), quem = String(autor || '').trim()
  return [
    [v('ano') || quem ? ['©', v('ano'), quem].filter(Boolean).join(' ') : '', ...(v('dir') ? ln(v('dir')) : ['Todos os direitos reservados.'])],
    ln(v('eq')),
    [v('edt'), v('ed')],
    [v('isbn') ? `ISBN ${v('isbn')}${dois ? ' (impresso)' : ''}` : '', v('isbnE') ? `ISBN ${v('isbnE')}${dois ? ' (e-book)' : ''}` : '']
  ].map((b) => b.filter(Boolean)).filter((b) => b.length)
}

// A mancha (área do texto) em mm: largura em pixels inteiros e altura num número inteiro de linhas, com uma folga mínima.
// Sem isso, um arredondamento do navegador muda a última linha de uma página e a contagem deixa de bater com o PDF.
// A sobra vai para a margem de baixo, e as linhas de páginas vizinhas ficam na mesma altura.
export function mancha (a) {
  const l = a.co * a.el * 25.4 / 72, n = Math.max(1, Math.floor((a.h - a.mt - a.mb - .4) / l))
  return { l, n, wc: Math.floor((a.w - a.mi - a.me) * PX) / PX, hc: n * l + .3 }
}

function css (a) {
  const { hc, wc, l, n: nl } = mancha(a), mb = +(a.h - a.mt - hc).toFixed(3), L = (n) => +(n * l).toFixed(4) + 'mm', num = `content:counter(page);font:${Math.max(8, a.co - 1.5)}pt ${a.ft[2]};color:#333`
  const cx = a.num === 'fora' ? `@page:left{@bottom-left{${num}}}@page:right{@bottom-right{${num}}}` : a.num ? `@page{@bottom-center{${num}}}` : ''
  const face = a.ft[3] ? [[400, 'normal'], [400, 'italic'], [700, 'normal'], [700, 'italic']].map(([p, s]) => `@font-face{font-family:'${a.ft[1]}';font-weight:${p};font-style:${s};src:url(${location.origin}/letras/${a.ft[3]}-latin-${p}-${s}.woff2) format('woff2')}`).join('') : ''
  return `${face}@page{size:${a.w}mm ${a.h}mm;margin:${a.mt}mm ${a.me}mm ${mb}mm ${a.mi}mm}@page:left{margin-left:${a.me}mm;margin-right:${a.mi}mm}${cx}@page semn{@bottom-center{content:none}@bottom-left{content:none}@bottom-right{content:none}}
html{font:${a.co}pt/${a.el} ${a.ft[2]};color:#111;text-rendering:geometricPrecision;-webkit-text-size-adjust:none}body{margin:0;width:${wc}mm}
p{margin:0;text-indent:1.5em;text-align:justify;hyphens:auto;-webkit-hyphens:auto;overflow-wrap:break-word;orphans:2;widows:2}p.pr,p.sep,p.rot{text-indent:0}
.sep{text-align:center;margin:${L(1)} 0;letter-spacing:.3em;break-after:avoid}.sep.fio{height:${L(1)};letter-spacing:0}.sep.fio::before{content:'';display:block;width:14mm;margin:0 auto;border-top:.25mm solid #111;transform:translateY(${L(.5)})}.sep.vaz{margin:0;height:${L(1)}}
.rot{font-style:italic;break-after:avoid;margin-bottom:${L(1)}}
h3{break-before:page;break-after:avoid;text-align:${a.ab === 'esq' ? 'left' : 'center'};font-size:1.45em;line-height:${L(1.5)};font-weight:normal;margin:${L(Math.round(nl * .17))} 0 ${L(a.ab === 'filete' ? 1 : 2)}}
${a.ab === 'filete' ? `h3::after{content:'';display:block;box-sizing:border-box;width:18mm;height:${L(1.5)};margin:0 auto;border-bottom:.25mm solid #111}` : ''}
.cap::first-letter{-webkit-initial-letter:3;initial-letter:3;margin-right:.08em}@supports not ((initial-letter:3) or (-webkit-initial-letter:3)){.cap::first-letter{float:left;font-size:${(a.el * 2.75).toFixed(2)}em;line-height:.8;margin:.06em .06em 0 0}}
.tt,.ded,.pt,.cre{height:${hc - 2}mm;display:flex;flex-direction:column;overflow:hidden;page:semn}.tt,.ded,.pt,.cre,.su,.bra{break-before:page}.pt,.tt,.ded,.cre,.su{break-after:page}.su,.bra{page:semn}.bra{height:1mm;break-after:page}
.tt{justify-content:center;text-align:center}.tt h1{font-size:2.2em;line-height:1.2;font-weight:normal;margin:0}.tt p{text-indent:0;text-align:center;margin-top:8mm;font-style:italic}.tt .au{font-style:normal;margin:0 0 10mm;letter-spacing:.05em}
.pt{align-items:center;justify-content:center;text-align:center}.pt h2{font-size:1.65em;font-weight:normal;letter-spacing:.1em;text-transform:uppercase}
.su h4{text-align:center;font-size:1.45em;font-weight:normal;margin:${Math.round(hc * .1)}mm 0 10mm}.su div{display:flex;align-items:baseline;gap:2mm;margin:0 0 2.2mm;break-inside:avoid}.su .sp{font-weight:bold;margin-top:4mm}.su i{flex:1;min-width:6mm;border-bottom:.3mm dotted #888}.su b{font-weight:inherit}.su.sn i{display:none}
.ded{justify-content:center;align-items:flex-end}.ded p{text-indent:0;text-align:right;font-style:italic;max-width:${Math.round(wc * .76)}mm}.epi .ea{font-style:normal;margin-top:4mm}.epi .ea::before{content:'— '}
.cre{justify-content:flex-end;font-size:.82em;line-height:1.45}.cre p{text-indent:0;text-align:left;hyphens:manual;-webkit-hyphens:manual}.cre div+div{margin-top:1.2em}`
}

// data-q = começa em página nova; data-pg = entra no sumário; data-n = página sem número.
function corpo (L, a, fmtH) {
  const AL = { e: 'left', c: 'center', d: 'right', j: 'justify' }
  let ant = '', o = '', abre = false // abre = o próximo parágrafo é o primeiro do capítulo
  for (const x of L) {
    if (x.t === 'h' || x.t === 'pt') abre = true
    const q = ant === 'pt' && (x.t === 'i' || x.t === 'p') ? ' data-q' : '' // parte sem título de capítulo: o texto já começa em página nova
    if (x.t === 'tt') o += `<section class="tt" data-q data-n>${x.au ? `<p class="au">${esc(x.au)}</p>` : ''}<h1>${esc(x.s)}</h1>${x.sub ? `<p>${esc(x.sub)}</p>` : ''}</section>`
    else if (x.t === 'cre') o += `<section class="cre" data-q="v" data-n>${x.b.map((b) => `<div>${b.map((y) => `<p>${esc(y)}</p>`).join('')}</div>`).join('')}</section>`
    else if (x.t === 'ded' || x.t === 'epi') o += `<section class="ded${x.t === 'epi' ? ' epi' : ''}" data-q data-n>${x.s.map((y) => `<p>${esc(y)}</p>`).join('')}${x.a ? `<p class="ea">${esc(x.a)}</p>` : ''}</section>`
    else if (x.t === 'sum') o += `<section class="su" data-q data-n><h4>Sumário</h4>${L.filter((y) => y.t === 'h' || y.t === 'pt').map((y) => `<div${y.t === 'pt' ? ' class="sp"' : ''}><span>${esc(y.s || 'Sem nome')}</span><i></i><b></b></div>`).join('')}</section>`
    else if (x.t === 'pt') o += `<section class="pt" data-q data-n data-pg><h2>${esc(x.s)}</h2></section>`
    else if (x.t === 'h') o += `<h3 data-q data-pg>${esc(x.s)}</h3>`
    else if (x.t === 'sep') o += a.sep === 'ast' ? '<p class="sep">* * *</p>' : `<p class="sep ${a.sep}"></p>`
    else if (x.t === 'i') o += `<p class="rot"${q}>${esc(x.s)}</p>`
    else {
      const pr = ant !== 'p', cap = a.pl && abre && !x.al && x.s.length > 160 && /^\p{L}/u.test(x.s)
      abre = false
      o += `<p${q}${pr ? ` class="pr${cap ? ' cap' : ''}"` : ''}${x.al ? ` style="text-align:${AL[x.al]}${'cd'.includes(x.al) ? ';text-indent:0' : ''}"` : ''}>${fmtH(esc(x.s))}</p>`
    }
    ant = x.t
  }
  return o
}

// Monta as páginas dentro de um iframe já na tela e devolve a contagem. col = folha que só vale na prévia e na medida.
async function monta (f, L, a, nome, fmtH) {
  const d = f.contentDocument
  d.open(); d.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(nome)}</title><style>${css(a)}</style></head><body>${corpo(L, a, fmtH)}</body></html>`); d.close()
  if (a.ft[3]) await Promise.race([Promise.all(['', 'italic ', 'bold ', 'italic bold '].map((s) => d.fonts.load(`${s}12pt '${a.ft[1]}'`, 'ãç'))).catch(() => {}), new Promise((r) => setTimeout(r, 8000))])
  if (!f.isConnected || f.contentDocument !== d) return null
  const { wc, hc } = mancha(a), col = d.createElement('style')
  // Na tela não existe @page, e as quebras de página viram quebras de coluna.
  col.textContent = `html{overflow:hidden;height:100%}body{width:${wc}mm!important;height:${hc}mm!important;column-width:${wc}mm;column-gap:${2 * a.mi}mm;column-fill:auto;overflow:visible}` + css(a).replace(/@font-face\{[^}]*\}/g, '').replace(/@page[^{]*\{(?:[^{}]|\{[^}]*\})*\}/g, '').replace(/(break-(?:before|after)):page/g, '$1:column')
  d.head.append(col)
  const passo = (wc + 2 * a.mi) * PX, x0 = () => d.body.getBoundingClientRect().left, pag = (el, fim) => { const r = el.getClientRects(), q = fim ? r[r.length - 1] : r[0]; return q ? Math.round((q.left - x0()) / passo - .02) + 1 : 1 }
  let qs = [...d.querySelectorAll('[data-q]')]
  // Páginas em branco, para o que precisa cair na direita (ímpar). Os créditos ficam no verso da folha de rosto.
  if (a.ini === 'dir') {
    const ps = qs.map((e) => pag(e)); let mais = 0
    qs.forEach((e, i) => { if (e.dataset.q !== 'v' && (ps[i] + mais) % 2 === 0) { const b = d.createElement('div'); b.className = 'bra'; b.dataset.q = 'b'; b.dataset.n = ''; e.before(b); mais++ } })
    if (mais) qs = [...d.querySelectorAll('[data-q]')]
  }
  const ult = d.body.lastElementChild, total = ult ? pag(ult, true) : 0, ps = qs.map((e) => pag(e)), sem = new Set()
  qs.forEach((e, i) => { if ('n' in e.dataset) for (let p = ps[i]; p < Math.max(ps[i] + 1, ps[i + 1] ?? total + 1); p++) sem.add(p) })
  const caps = qs.map((e, i) => [e, ps[i]]).filter(([e]) => 'pg' in e.dataset).map(([e, p]) => ({ n: e.textContent.trim() || 'Sem nome', p, pt: e.className === 'pt' }))
  d.querySelectorAll('.su b').forEach((b, i) => { b.textContent = caps[i]?.p ?? '' })
  return { d, col, total, sem, caps, passo }
}
const certo = () => / (Chrome|Edg)\//.test(navigator.userAgent)
const quadro = () => { const f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; return f }

// Abre a janela de impressão com o livro inteiro. Fora do Chrome e do Edge o sumário sai sem números, para não mostrar número errado.
export async function imprime (L, a, nome, fmtH, diz) {
  const f = quadro(); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.append(f)
  diz('Montando as páginas…')
  try {
    const r = await monta(f, L, a, nome, fmtH); r.col.remove()
    if (!certo()) { r.d.querySelector('.su')?.classList.add('sn'); r.d.querySelectorAll('.su b').forEach((b) => { b.textContent = '' }) }
    const t0 = document.title; document.title = nome
    diz('Na janela de impressão, escolha “Salvar como PDF”. Deixe a escala em 100% e as margens no padrão.')
    setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print() } catch { diz('Não consegui abrir a impressão neste aparelho.') } setTimeout(() => { document.title = t0; f.remove() }, 1500) }, 300)
  } catch { f.remove(); diz('Não consegui montar o PDF.') }
}

// Prévia. V = o que está na tela: r (contagem), p (página da esquerda), a (ajustes).
let V = null, vez = 0, relogio = 0
const el = (i) => document.getElementById(i)
function mostra () {
  const cx = el('miP'); if (!V || !cx) return
  const { r, a } = V, larg = cx.clientWidth - 24
  if (larg < 60) return
  const dupla = larg >= 560, W = a.w * PX, H = a.h * PX
  let p = Math.min(Math.max(1, V.p), r.total || 1); V.p = p; if (dupla) p -= p % 2
  const vis = dupla ? [p, p + 1] : [p], larguraV = vis.length * W, z = Math.min(larg / larguraV, Math.max(320, innerHeight * .72) / H, 1.4)
  const f = V.f, fo = el('miF'); fo.style.width = larguraV * z + 'px'; fo.style.height = H * z + 'px'
  f.style.width = larguraV + 'px'; f.style.height = H + 'px'; f.style.transform = `scale(${z})`
  const esq = (p % 2 ? a.mi : a.me) * PX - (p - 1) * r.passo
  r.d.body.style.transform = `translate(${esq}px,${a.mt}mm)`
  r.d.querySelectorAll('.miN').forEach((x) => x.remove())
  vis.forEach((n, k) => {
    const s = r.d.createElement('div'); s.className = 'miN'
    if (n < 1 || n > r.total) s.style.cssText = `position:fixed;top:0;left:${k * W}px;width:${W}px;height:100%;background:#d9d6d0`
    else if (a.num && !r.sem.has(n)) { const par = n % 2 === 0, e = par ? a.me : a.mi, dd = par ? a.mi : a.me; s.textContent = n; s.style.cssText = `position:fixed;bottom:0;height:${a.mb}mm;left:calc(${k * W}px + ${e}mm);width:${a.w - e - dd}mm;display:flex;align-items:center;justify-content:${a.num === 'fora' ? (par ? 'flex-start' : 'flex-end') : 'center'};font-size:${Math.max(8, a.co - 1.5)}pt;color:#333` } else return
    r.d.documentElement.append(s)
  })
  if (dupla) { const s = r.d.createElement('div'); s.className = 'miN'; s.style.cssText = `position:fixed;top:0;bottom:0;left:${W - 14}px;width:28px;background:linear-gradient(90deg,transparent,#0002 50%,transparent)`; r.d.documentElement.append(s) }
  const v = vis.filter((n) => n >= 1 && n <= r.total)
  el('miQ').textContent = r.total ? `${v.length > 1 ? `Páginas ${v[0]} e ${v[1]}` : `Página ${v[0]}`} de ${r.total}` : ''
  el('miA').disabled = v[0] <= 1; el('miS').disabled = v.at(-1) >= r.total
  const sel = el('miC'), i = r.caps.findLastIndex((c) => c.p <= v.at(-1)); if (sel) sel.value = i < 0 ? '' : String(i)
  V.passoP = dupla ? 2 : 1
}
async function refaz () {
  const cx = el('miP'); if (!cx) return
  const eu = ++vez, x = window.MESA.mioloDados(), a = ajustes(x.m, x.f), fo = el('miF')
  if (!x.L.some((y) => y.c)) { V = null; cx.hidden = true; el('miV').hidden = false; el('miT').textContent = ''; return }
  const f = quadro(); f.title = 'Prévia das páginas'; f.className = 'miI'; f.style.visibility = 'hidden'; f.style.width = 2 * a.w * PX + 'px'; f.style.height = a.h * PX + 'px'; fo.append(f)
  const r = await monta(f, x.L, a, x.nome, x.fmtH)
  if (eu !== vez || !r || !f.isConnected) { f.remove(); return }
  const antes = V && V.k === x.k ? V.p : 1
  ;[...fo.children].forEach((y) => { if (y !== f) y.remove() }); f.style.visibility = ''
  V = { f, r, a, k: x.k, p: antes }
  el('miC').innerHTML = `<option value="">Começo do livro</option>` + r.caps.map((c, i) => `<option value="${i}">${c.pt ? '' : '\u2003'}${esc(c.n)}, p. ${c.p}</option>`).join('')
  const par = r.total + r.total % 2
  el('miT').innerHTML = `<strong>${r.total} ${r.total === 1 ? 'página' : 'páginas'}</strong> em ${nBr(a.w / 10)} × ${nBr(a.h / 10)} cm, com o que já está escrito. ${+x.pg === par ? 'A lombada já usa esse número.' : `A lombada usa ${x.pg ? x.pg : 'uma estimativa'}. <button class="lnk" data-mib="lomb" data-n="${par}">Usar ${par} páginas na lombada</button>`}`
  mostra()
}
const refazJa = (ms) => { clearTimeout(relogio); relogio = setTimeout(refaz, ms) }

const pick = (k, r, v, L = OPC[k]) => `<label>${r}<select data-mi="${k}">${L.map((o) => `<option value="${o[0]}"${o[0] === v ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`
const num = (k, r, m, a, passo) => `<label>${r}<input type="number" inputmode="decimal" step="${passo}" data-mi="${k}" value="${esc(m?.[k] ?? '')}" placeholder="${nBr(a[k])}"></label>`
// A tela. x = { m, f, fmts, livros, lv }
function tela (x) {
  const a = ajustes(x.m, x.f), m = x.m || {}
  return `${x.livros.length ? `<div class="row" style="align-items:end;margin-bottom:14px"><label style="width:min(320px,100%)">Livro<select id="pC">${x.livros.map((l) => `<option value="${esc(l.id)}"${l.id === x.lv ? ' selected' : ''}>${esc(l.n)}</option>`).join('')}</select></label></div>` : ''}
 <h3 class="sec" style="margin-top:0">Miolo do livro</h3><p class="m">As páginas de dentro, como saem no PDF. O formato é o mesmo de Capa e lombada: mudar aqui muda lá. Cada livro tem os próprios ajustes.</p>
 <div class="mig"><div class="mic"><div class="mif"><label class="mi2">Formato do livro<select data-mi="fmt">${x.fmts.map((o) => `<option value="${o[0]}"${o[0] === x.f[0] ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>
 ${pick('ft', 'Letra', a.ft[0], LETRAS)}${num('co', 'Tamanho (pt)', m, a, .5)}${num('el', 'Entrelinha', m, a, .05)}${pick('num', 'Número da página', a.num)}
 ${pick('ab', 'Abertura do capítulo', a.ab)}${pick('pl', 'Primeira letra', a.pl)}${pick('ini', 'O capítulo começa', a.ini)}${pick('sep', 'Entre as cenas', a.sep)}</div>
 <details class="fsec" style="margin-top:12px"${['mi', 'me', 'mt', 'mb'].some((k) => m[k]) ? ' open' : ''}><summary>Margens (mm)</summary><div class="fsb"><div class="mif">${num('mi', 'De dentro', m, a, 1)}${num('me', 'De fora', m, a, 1)}${num('mt', 'De cima', m, a, 1)}${num('mb', 'De baixo', m, a, 1)}</div><p class="m">A de dentro fica junto da lombada e costuma ser maior, porque a cola come parte da página.</p></div></details>
 <div class="row" style="margin-top:14px"><button class="p" data-mib="pdf">Baixar PDF</button><button data-mib="volta">Voltar ao padrão</button></div><p class="m" id="miM" role="status"></p>
 ${certo() ? '' : '<p class="m">Neste navegador o PDF pode sair em outro tamanho de folha e sem os números no sumário. Para a gráfica, baixe pelo Chrome ou pelo Edge no computador.</p>'}</div>
 <div class="miv"><p class="m" id="miT" role="status">Montando as páginas…</p><p class="m" id="miV" hidden>Este livro ainda não tem texto. A prévia aparece quando houver uma cena escrita.</p><div class="mip" id="miP"><div id="miF" class="mio"></div><div class="row min"><button id="miA" data-mib="ant" disabled>Anterior</button><span id="miQ" class="grow" role="status"></span><button id="miS" data-mib="seg" disabled>Próxima</button></div><label class="mil">Ir para<select id="miC"></select></label></div></div></div>`
}
function liga () { vez++; refazJa(30) }

if (typeof document !== 'undefined') {
  const poe = (e) => {
    const k = e.target.dataset?.mi; if (!k) return
    window.MESA.mioloPoe(k, e.target.value); refazJa(e.type === 'input' ? 600 : 60)
  }
  document.addEventListener('input', (e) => { if (e.target.tagName === 'INPUT') poe(e) })
  document.addEventListener('change', (e) => {
    if (e.target.id === 'miC' && V) { V.p = e.target.value === '' ? 1 : V.r.caps[+e.target.value].p; return mostra() }
    if (e.target.tagName === 'SELECT') poe(e)
  })
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-mib]'); if (!b) return
    const k = b.dataset.mib
    if (k === 'ant' || k === 'seg') { if (V) { const d = V.passoP === 2; V.p = (d ? V.p - V.p % 2 : V.p) + (k === 'ant' ? -V.passoP : V.passoP); mostra() } }
    else if (k === 'lomb') { window.MESA.mioloPoe('pg', b.dataset.n); refazJa(0) }
    else if (k === 'volta') { window.MESA.mioloPoe(''); window.MESA.mioloAbre() }
    else if (k === 'pdf') { const x = window.MESA.mioloDados(); imprime(x.L, ajustes(x.m, x.f), x.nome, x.fmtH, (t) => { const m = el('miM'); if (m) m.textContent = t }) }
  })
  addEventListener('resize', () => { if (V && el('miP')) mostra() })
  window.MIOLO = { ajustes, creditos, isbnOk, imprime, tela, liga }
}
