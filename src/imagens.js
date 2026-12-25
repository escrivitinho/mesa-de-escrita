// Fotos das fichas e capas guardadas na nuvem, fora do livro.
// No livro fica só "img:<id>", e a imagem fica uma vez na tabela mesa_imagens (RLS: só a própria conta lê).
// O id é o SHA-256 do conteúdo, então uma imagem nunca muda e a mesma foto não é guardada duas vezes.
// Regra: o livro só troca a imagem pela referência depois que a nuvem confirmou que a recebeu. Sem internet,
// a foto nova fica dentro do livro, como antes, e passa para a nuvem na próxima sincronização.
// As já vistas ficam numa cópia temporária deste aparelho (IndexedDB), para abrir rápido e sem internet.
const REF = /^img:([0-9a-f]{64})$/
const INTEIRA = /^data:image\/(jpeg|png|webp);base64,/

// chama fn(valor, troca) para cada imagem do livro
function cada (d, fn) {
  const v = (o, k) => { if (o && typeof o[k] === 'string' && o[k]) fn(o[k], (n) => { o[k] = n }) }
  for (const f of d?.fichas || []) { v(f, 'foto'); for (const x of f.imgs || []) v(x, 'u') }
  v(d, 'capaImg')
  for (const l of d?.livros || []) v(l, 'capaImg')
}
const refs = (d) => { const s = new Set(); cada(d, (u) => { const m = REF.exec(u); if (m) s.add(m[1]) }); return [...s] }
const inteiras = (d) => { const s = new Set(); cada(d, (u) => { if (INTEIRA.test(u)) s.add(u) }); return [...s] }

export function iniciaImagens ({ sb, M, logado }) {
  // ---------- cópia temporária do aparelho ----------
  let banco = null
  function abre () {
    return banco ??= new Promise((ok, falha) => {
      const r = indexedDB.open('mesa-imagens', 1)
      r.onupgradeneeded = () => r.result.createObjectStore('i')
      r.onsuccess = () => ok(r.result)
      r.onerror = () => falha(r.error)
    }).catch((e) => { banco = null; throw e })
  }
  async function daqui (ids) {
    const achadas = {}
    try {
      const s = (await abre()).transaction('i').objectStore('i')
      await Promise.all(ids.map((id) => new Promise((ok) => { const r = s.get(id); r.onsuccess = () => { if (r.result) achadas[id] = r.result; ok() }; r.onerror = ok })))
    } catch (e) {} // navegador sem IndexedDB (janela anônima): busca sempre na nuvem
    return achadas
  }
  async function guarda (novas) {
    try { const s = (await abre()).transaction('i', 'readwrite').objectStore('i'); for (const id in novas) s.put(novas[id], id) } catch (e) {}
  }
  async function limpa () { try { (await abre()).transaction('i', 'readwrite').objectStore('i').clear() } catch (e) {} }

  // ---------- mostrar ----------
  // Devolve {id: imagem} e avisa a tela. Lança erro se faltou alguma por não conseguir falar com a nuvem;
  // a que não existe na nuvem só fica de fora.
  const vindo = new Map() // id -> promessa, para não pedir duas vezes
  async function busca (ids) {
    const novos = ids.filter((id) => !M.imgTem(id) && !vindo.has(id))
    if (novos.length) {
      const p = traz(novos).finally(() => novos.forEach((id) => vindo.delete(id)))
      novos.forEach((id) => vindo.set(id, p))
    }
    const res = await Promise.allSettled([...new Set(ids.map((id) => vindo.get(id)).filter(Boolean))])
    const erro = res.find((r) => r.status === 'rejected')
    if (erro) throw erro.reason
    return Object.fromEntries(ids.map((id) => [id, M.imgTem(id)]).filter((x) => x[1]))
  }
  async function traz (ids) {
    const aqui = await daqui(ids)
    if (Object.keys(aqui).length) M.imgPoe(aqui)
    const faltam = ids.filter((id) => !aqui[id])
    if (!faltam.length) return
    if (!logado() || !navigator.onLine) throw new Error('sem nuvem')
    for (let i = 0; i < faltam.length; i += 12) {
      const { data, error } = await sb.from('mesa_imagens').select('id,dados').in('id', faltam.slice(i, i + 12))
      if (error) throw error
      const novas = Object.fromEntries(data.filter((x) => INTEIRA.test(x.dados)).map((x) => [x.id, x.dados]))
      M.imgPoe(novas); guarda(novas)
    }
  }
  const tenta = (ids) => { if (ids.length) busca(ids).catch((e) => console.warn('imagens', e)) }

  // ---------- passar para a nuvem ----------
  async function idDe (u) {
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(u))
    return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  // Envia as imagens que ainda estão dentro do livro e troca cada uma pela referência. Devolve quantas trocou.
  async function passa (d, aindaEsse) {
    const us = inteiras(d), foi = new Map()
    for (let i = 0; i < us.length; i += 4) {
      await Promise.all(us.slice(i, i + 4).map(async (u) => {
        try {
          const id = await idDe(u)
          const { error } = await sb.from('mesa_imagens').upsert({ id, dados: u }, { onConflict: 'user_id,id', ignoreDuplicates: true })
          if (error) throw error
          foi.set(u, id)
        } catch (e) { console.warn('imagem', e) } // continua dentro do livro e tenta de novo depois
      }))
    }
    if (!foi.size || !aindaEsse()) return 0
    const novas = Object.fromEntries([...foi].map(([u, id]) => [id, u]))
    M.imgPoe(novas); guarda(novas)
    let n = 0
    cada(d, (u, troca) => { const id = foi.get(u); if (id) { troca('img:' + id); n++ } })
    return n
  }

  // Guarda na nuvem uma imagem que ainda nem entrou no livro. Devolve a referência, ou '' se não deu: aí ela entra inteira e passa() cuida depois.
  async function sobe (u) {
    if (!INTEIRA.test(u) || !logado() || !navigator.onLine) return ''
    try {
      const id = await idDe(u)
      const { error } = await sb.from('mesa_imagens').upsert({ id, dados: u }, { onConflict: 'user_id,id', ignoreDuplicates: true })
      if (error) throw error
      M.imgPoe({ [id]: u }); guarda({ [id]: u })
      return 'img:' + id
    } catch (e) { console.warn('imagem', e); return '' }
  }

  // ---------- backup ----------
  // Cópia do livro com as imagens dentro, para o arquivo valer sozinho. Com tolera, salva mesmo que falte alguma.
  async function completo (d, tolera) {
    const c = structuredClone(d)
    try { await busca(refs(c)) } catch (e) { if (!tolera) throw e }
    let falta = 0
    cada(c, (u, troca) => { const m = REF.exec(u); if (!m) return; const t = M.imgTem(m[1]); if (t) troca(t); else falta++ })
    return { livro: c, falta }
  }

  M.imgBusca = tenta
  M.completo = completo
  M.imgSobe = sobe
  tenta(M.imgFaltam())
  return { passa, completo, espera: (ids) => busca(ids).catch(() => {}), limpa, tenta: () => tenta(M.imgFaltam()), temInteira: (d) => inteiras(d).length, temRef: (d) => refs(d).length }
}
