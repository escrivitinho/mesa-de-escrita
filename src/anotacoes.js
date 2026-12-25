// Compêndio › Trazer anotações: a pessoa guarda um arquivo antigo (Word, .txt, .md ou texto colado) e pede que a IA leia.
// O texto fica em mesa_anotacoes, fora do livro. A IA lê por ler_anotacoes (src/conector.js) e só propõe:
// fichas, notas e termos entram pelo Aceitar, em Revisão › Propostas (src/ia.js).
import { esc } from './leitor/texto.js'

const $ = (i) => document.getElementById(i)
const MAX = 2e6
const conta = (t) => (t.match(/[\p{L}\p{N}]+/gu) || []).length
const plural = (n) => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'palavra' : 'palavras'}`
class Claro extends Error {}

// Arquivo antigo de texto nem sempre é UTF-8.
export function decifra (buf) {
  const u = new Uint8Array(buf)
  if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf)
  if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder('utf-16be').decode(buf)
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf) } catch (e) { return new TextDecoder('windows-1252').decode(buf) }
}

export function iniciaAnotacoes ({ sb, M, usuario, projetoId, leva }) {
  let l = null, erro = false, ocupado = false, recado = '', colar = false, de = null

  async function carrega () {
    const este = projetoId()
    const { data, error } = await sb.from('mesa_anotacoes').select('id,nome,palavras,criado_em').eq('livro_id', este).order('id', { ascending: false })
    if (este !== projetoId()) return
    erro = !!error
    if (error) console.warn('anotacoes', error); else { l = data; de = este }
  }
  const diz = (t) => { recado = t; if ($('anM')) $('anM').textContent = t }

  function desenha () {
    const d = $('anD')
    if (!d.open) return
    const texto = $('anC')?.value || '', nome = $('anN')?.value || '', noC = document.activeElement?.id, trava = ocupado ? ' disabled' : ''
    const n = M.prN || 0
    d.innerHTML = `<div><header><h2 id="anT">Trazer anotações</h2><button data-an="fecha">Fechar</button></header><div class="dlr anR">
      <p>Tem fichas, ideias e notas do livro num arquivo antigo? Guarde aqui e peça à IA que leia. Ela propõe fichas, notas de mundo e termos do glossário, e avisa o que já existe. Nada entra no livro sem você aceitar, um por um.</p>
      ${!usuario() || !projetoId() ? '<p class="av">Entre na sua conta e abra um projeto para trazer anotações.</p>' : `
      <h3>1. Guarde o arquivo</h3>
      <div class="row"><button class="${l?.length ? '' : 'p'}" data-an="escolhe"${trava}>${ocupado ? '<i class="gira" aria-hidden="true"></i>Guardando…' : 'Escolher arquivo'}</button><button data-an="colar" aria-expanded="${colar}"${trava}>Colar o texto</button><input type="file" id="anF" accept=".docx,.txt,.md,.markdown,text/plain,text/markdown" multiple hidden></div>
      <p class="m">Word (.docx), .txt ou .md. De PDF ou de outro programa, copie e cole o texto.</p>
      ${colar ? `<form id="anP"><label>Nome<input id="anN" maxlength="120" placeholder="Caderno de 2019" autocomplete="off"></label><label>Texto<textarea id="anC" rows="7" required></textarea></label><button class="p"${trava}>Guardar</button></form>` : ''}
      <p class="m" id="anM" role="status">${esc(recado)}</p>
      <h3>2. Peça à IA que leia</h3>
      ${M.iaTem ? '' : '<div class="row"><p class="m grow">Falta ligar uma IA a este projeto.</p><button data-an="ia">Conectar uma IA</button></div>'}
      ${erro ? '<p class="m">Não consegui carregar os arquivos. Confira a internet.</p>' : !l ? '<p class="m">Carregando…</p>' : l.map((x) => `<div class="rg"><div>${esc(x.nome)}<small class="lts">${plural(x.palavras)} · guardado em ${new Date(x.criado_em).toLocaleDateString('pt-BR')}</small></div>${M.iaTem ? `<button class="p" data-an="pede" data-i="${x.id}">Pedir que leia</button>` : ''}<button data-an="apaga" data-i="${x.id}" aria-label="Apagar ${esc(x.nome)}">Apagar</button></div>`).join('') || '<p class="m">Nenhum arquivo guardado ainda.</p>'}
      ${n ? `<h3>3. Decida</h3><div class="row"><p class="m grow">${n === 1 ? 'Uma proposta espera' : `${n} propostas esperam`} a sua decisão.</p><button data-an="props">Ver propostas</button></div>` : ''}
      <p class="m">O arquivo fica na sua conta, fora do livro, e a IA conectada a este projeto pode ler. Depois de aceitar o que interessa, você pode apagá-lo daqui.</p>`}</div></div>`
    if ($('anC')) { $('anC').value = texto; $('anN').value = nome }
    if (noC === 'anC' || noC === 'anN') $(noC)?.focus()
  }

  async function guarda (nome, texto) {
    const este = projetoId(), t = texto.replace(/\u0000/g, '').replace(/\r\n?/g, '\n').trim()
    if (!t) throw new Claro(`Não encontrei texto em “${nome}”.`)
    if (t.length > MAX) throw new Claro(`“${nome}” é grande demais. Divida em partes de até 2 milhões de letras.`)
    const { error } = await sb.from('mesa_anotacoes').insert({ livro_id: este, nome: nome.slice(0, 200), texto: t, palavras: conta(t) })
    if (error) throw error
  }
  async function le (f) {
    if (/\.docx$/i.test(f.name)) {
      let r
      try { r = await M.lerDocx(f) } catch (e) { throw new Claro(`“${f.name}”: ${e.message}`) }
      return r.ps.map((p) => p.h && p.t ? '# ' + p.t : p.t).join('\n').replace(/\n{3,}/g, '\n\n')
    }
    if (/\.(txt|md|markdown)$/i.test(f.name)) return decifra(await f.arrayBuffer())
    throw new Claro(`“${f.name}” não é .docx, .txt nem .md. Abra o arquivo, copie e use Colar o texto.`)
  }
  // itens: [{ nome, texto() }]. Um arquivo com problema não impede os outros.
  async function traz (itens) {
    if (ocupado || !itens.length) return false
    if (!navigator.onLine) { diz('Sem internet. Tente de novo quando a conexão voltar.'); return false }
    ocupado = true; recado = ''; desenha()
    const falhas = []
    let n = 0
    for (const x of itens) {
      try { await guarda(x.nome, await x.texto()); n++ } catch (e) {
        if (!(e instanceof Claro)) console.warn('anotacoes', e)
        falhas.push(e instanceof Claro ? e.message : `Não consegui guardar “${x.nome}”. Confira a internet e tente de novo.`)
      }
    }
    await carrega()
    ocupado = false
    recado = [n ? (n === 1 ? 'Arquivo guardado.' : `${n} arquivos guardados.`) + (M.iaTem ? ' Agora toque em Pedir que leia.' : '') : '', ...falhas].filter(Boolean).join(' ')
    desenha()
    return n > 0 && !falhas.length
  }

  M.anotacoes = () => {
    const d = $('anD')
    if (de !== projetoId()) { l = null; recado = ''; colar = false }
    if (!d.open) d.showModal()
    desenha()
    if (usuario() && projetoId()) carrega().then(desenha)
  }
  const pendente = M.iaPendente
  M.iaPendente = () => pendente() || ocupado || !!$('anC')?.value.trim()

  document.addEventListener('click', async (e) => {
    const b = e.target.closest?.('[data-an]')
    if (!b) return
    const a = b.dataset.an, d = $('anD'), x = l?.find((y) => y.id === +b.dataset.i)
    if (a === 'fecha') d.close()
    else if (a === 'escolhe') $('anF').click()
    else if (a === 'colar') { colar = !colar; desenha(); $('anN')?.focus() }
    else if (a === 'ia') { d.close(); M.irIA() }
    else if (a === 'props') { d.close(); M.irPropostas() }
    else if (a === 'pede' && x) { if (!navigator.onLine) return diz('Sem internet. Tente de novo quando a conexão voltar.'); d.close(); leva(x) }
    else if (a === 'apaga' && x) {
      if (b.dataset.ok !== '1') { b.dataset.ok = '1'; b.textContent = 'Tocar de novo para apagar'; return }
      b.disabled = true
      const { data, error } = await sb.from('mesa_anotacoes').delete().eq('id', x.id).select('id')
      if (error || !data.length) recado = 'Não consegui apagar. Confira a internet e tente de novo.'
      else { recado = 'Arquivo apagado. O que você já aceitou continua no livro.'; l = l.filter((y) => y !== x) }
      desenha()
    }
  })
  document.addEventListener('change', (e) => { if (e.target.id === 'anF') traz([...e.target.files].map((f) => ({ nome: f.name.replace(/\.\w+$/, ''), texto: () => le(f) }))) })
  document.addEventListener('submit', async (e) => {
    if (e.target.id !== 'anP') return
    e.preventDefault()
    const t = $('anC').value, nome = $('anN').value.trim() || 'Texto colado em ' + new Date().toLocaleDateString('pt-BR')
    if (await traz([{ nome, texto: async () => t }])) { colar = false; $('anC').value = ''; desenha() }
  })
}
