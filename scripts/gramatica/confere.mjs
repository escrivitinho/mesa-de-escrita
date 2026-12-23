// Conferência rápida da revisão gramatical: node scripts/gramatica/confere.mjs
// Cada frase com erro tem de ser apontada no trecho marcado com «»; as frases certas não podem gerar aviso.
import fs from 'fs'
import { Revisor } from '../../src/gramatica/revisor.js'
const le = (n) => fs.readFileSync(new URL('../../public/gramatica/' + n, import.meta.url))
const R = new Revisor(JSON.parse(le('regras.json')), le('classes.dict'), le('formas.dict'), le('ortografia.dict'))
const ERROS = `As casas «estava» vazia.
As casas da ladeira «estava» fechada.
O barulho dos carros «incomodavam» a rua.
Eles se «amava» muito.
Os olhos dela «era» verdes.
Se eu «ver» ele, eu aviso.
«Fazem dois anos» que não chove.
Ele foi «à pé» até a igreja.
Ela ficou «meia» cansada.
«Aquele» janela estava aberta.
Ela «mim» deu um presente.
Não sei «oque» dizer.
«Derrepente», a porta abriu.
«A» muito tempo não chove.
Maria«,» abriu a porta.
Ele «ele» voltou cedo.
O carro tinha «saido» da garagem.
A vice«» coordenadora falou.
O garçom «escolhei» a mesa.
A moça se «surpreendeu a ver» o mar.
«Minha mão» disse que ia chover.
— Vou resolver «uma dúvidas» na rua.
— Não sei «oque» fazer — ele disse.
Vamos «se» encontrar amanhã.
— Vou sair agora«—» ele disse.
A casa«—»velha e triste — caiu.`.split('\n')
const CERTAS = `— Tu assinou o papel, foi? — Zuleiko perguntou.
— Cê chegou agora? Tô indo praí, painho.
— Os menino tudo foi pra praia, véi.
— Me diga uma coisa, tu vai ou não vai?
Ela apagou a luz e desceu a ladeira sem pressa.
Se ele vier, eu aviso. Quando puder, volte.
Às vezes, à noite, ela ia a pé até o mar.
A banda tocou um *medley* e foi embora.
A maioria das pessoas foram embora cedo.
As casas da ladeira estavam fechadas e a porta da rua batia.
O dono das terras chegou.
A maioria das pessoas foi embora antes da chuva.
— Deixa comigo — ela respondeu, se virando e fechando a janela — Amanhã eu resolvo.
Maria, vem cá. Maria, disse ele, vem cá.
Daqui a dois dias ela chega.
“— Vou agora”, ele disse.
Não era nada demais.
— Não foi nada demais, relaxe.
Não era nada de mais.
Era tarde demais e havia gente demais na rua.
Os demais ficaram calados.`.split('\n')
let ruim = 0
const vistos = (t) => R.cena(t, new Set(['zuleiko'])).filter((x) => !(x.fala && !x.ok))
for (const l of ERROS) { const t = l.replace(/[«»]/g, ''), a = l.indexOf('«'), b = l.indexOf('»') - 1; if (!vistos(t).some((x) => x.a <= b && x.b >= a)) { ruim++; console.log('NÃO PEGOU:', l) } }
for (const l of CERTAS) for (const x of vistos(l)) { ruim++; console.log('ALARME FALSO:', l, '→', x.id, x.e) }
console.log(ruim ? ruim + ' problemas' : `Tudo certo: ${ERROS.length} erros apontados, ${CERTAS.length} frases certas sem aviso.`)
process.exit(ruim ? 1 : 0)
