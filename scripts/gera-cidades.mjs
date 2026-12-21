// Gera src/cidades.js, a lista de cidades do mapa astral. Só precisa rodar de novo para atualizar a lista:
//   npm i --no-save --ignore-scripts all-the-cities municipios-brasil geo-tz && node scripts/gera-cidades.mjs
// Brasil: todos os municípios (IBGE). Mundo: cidades com 15 mil habitantes ou mais e as capitais (GeoNames, CC BY 4.0).
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
import { carregarMunicipios } from 'municipios-brasil'
const require = createRequire(import.meta.url)
const mundo = require('all-the-cities')
const { find } = require('geo-tz/all')

// Nome em português, por país + nome no GeoNames.
const PT = {
  AE: 'Dubai=Dubai|Abu Dhabi=Abu Dhabi', AF: 'Kabul=Cabul', AT: 'Vienna=Viena|Salzburg=Salzburgo', AU: 'Sydney=Sydney', AZ: 'Baku=Baku',
  BE: 'Brussels=Bruxelas|Antwerpen=Antuérpia|Brugge=Bruges|Gent=Gante', BG: 'Sofia=Sófia', BY: 'Minsk=Minsk', CD: 'Kinshasa=Quinxassa',
  CH: 'Zürich=Zurique|Genève=Genebra|Bern=Berna|Basel=Basileia|Lausanne=Lausanne|Luzern=Lucerna', CN: 'Beijing=Pequim|Shanghai=Xangai|Guangzhou=Cantão|Nanjing=Nanquim',
  CO: 'Cartagena=Cartagena', CU: 'Havana=Havana', CY: 'Nicosia=Nicósia', CZ: 'Prague=Praga',
  DE: 'Berlin=Berlim|München=Munique|Munich=Munique|Köln=Colônia|Hamburg=Hamburgo|Frankfurt am Main=Frankfurt|Nürnberg=Nuremberg|Dresden=Dresden|Leipzig=Leipzig',
  DK: 'Copenhagen=Copenhague', DZ: 'Algiers=Argel', EG: 'Cairo=Cairo|Alexandria=Alexandria', ES: 'Sevilla=Sevilha|Barcelona=Barcelona|Zaragoza=Saragoça|Córdoba=Córdoba|Donostia / San Sebastián=San Sebastián',
  ET: 'Addis Ababa=Adis Abeba', FI: 'Helsinki=Helsinque', FR: 'Marseille=Marselha|Lyon=Lyon|Strasbourg=Estrasburgo|Nice=Nice', GB: 'London=Londres|Edinburgh=Edimburgo', GE: 'Tbilisi=Tbilisi', GH: 'Accra=Acra',
  GR: 'Athens=Atenas|Thessaloníki=Tessalônica', GT: 'Guatemala City=Cidade da Guatemala', HR: 'Zagreb=Zagreb', HT: 'Port-au-Prince=Porto Príncipe', HU: 'Budapest=Budapeste', ID: 'Jakarta=Jacarta',
  IE: 'Dublin=Dublin', IL: 'Jerusalem=Jerusalém', IN: 'New Delhi=Nova Délhi|Delhi=Délhi|Kolkata=Calcutá|Mumbai=Mumbai', IQ: 'Baghdad=Bagdá', IR: 'Tehran=Teerã', IS: 'Reykjavík=Reykjavik',
  IT: 'Rome=Roma|Milan=Milão|Milano=Milão|Naples=Nápoles|Napoli=Nápoles|Turin=Turim|Torino=Turim|Venice=Veneza|Venezia=Veneza|Florence=Florença|Firenze=Florença|Genoa=Gênova|Genova=Gênova|Bologna=Bolonha|Padova=Pádua|Syracuse=Siracusa',
  JO: 'Amman=Amã', JP: 'Tokyo=Tóquio|Kyoto=Quioto|Hiroshima=Hiroshima', KE: 'Nairobi=Nairóbi', KR: 'Seoul=Seul', KW: 'Kuwait City=Cidade do Kuwait', LB: 'Beirut=Beirute', LU: 'Luxembourg=Luxemburgo',
  LY: 'Tripoli=Trípoli', MA: 'Marrakesh=Marrakech|Fès=Fez|Tangier=Tânger', MC: 'Monaco=Mônaco', MO: 'Macau=Macau', MX: 'Mexico City=Cidade do México', NL: 'Amsterdam=Amsterdã|The Hague=Haia|Rotterdam=Roterdã',
  NP: 'Kathmandu=Katmandu', PA: 'Panamá=Cidade do Panamá', PE: 'Cusco=Cusco', PH: 'Manila=Manila', PL: 'Warsaw=Varsóvia|Kraków=Cracóvia|Gdańsk=Gdansk', PS: 'Bethlehem=Belém',
  PT: 'Lisbon=Lisboa|Porto=Porto', PY: 'Asunción=Assunção', RO: 'Bucharest=Bucareste', RS: 'Belgrade=Belgrado', RU: 'Moscow=Moscou|Saint Petersburg=São Petersburgo', SA: 'Riyadh=Riad|Mecca=Meca',
  SE: 'Stockholm=Estocolmo|Göteborg=Gotemburgo', SG: 'Singapore=Singapura', SN: 'Dakar=Dacar', SY: 'Damascus=Damasco|Aleppo=Alepo', TH: 'Bangkok=Bangcoc', TN: 'Tunis=Túnis', TR: 'Istanbul=Istambul|Ankara=Ancara',
  UA: 'Kyiv=Kiev|Odessa=Odessa', US: 'New York City=Nova York|Philadelphia=Filadélfia|New Orleans=Nova Orleans|Washington, D.C.=Washington', UY: 'Montevideo=Montevidéu', VA: 'Vatican City=Cidade do Vaticano',
  VN: 'Hanoi=Hanói|Ho Chi Minh City=Ho Chi Minh', ZA: 'Cape Town=Cidade do Cabo|Johannesburg=Joanesburgo'
}
const pt = {}
for (const [cc, s] of Object.entries(PT)) for (const par of s.split('|')) { const [a, b] = par.split('='); pt[cc + a] = b }

const nomes = new Intl.DisplayNames(['pt-BR'], { type: 'region' })
const paises = { BR: 'Brasil' }, fusos = [], linhas = [], vistos = new Set()
const limpa = (s) => s.replace(/[|\n`\\$]/g, '').trim()
function poe (nome, regiao, lat, lon) {
  const chave = (nome + '|' + regiao).toLowerCase()
  if (vistos.has(chave)) return // nome repetido no mesmo país: fica a cidade maior
  vistos.add(chave)
  const z = find(lat, lon)[0]
  let i = fusos.indexOf(z); if (i < 0) i = fusos.push(z) - 1
  linhas.push([limpa(nome), regiao, Math.round(lat * 100), Math.round(lon * 100), i].join('|'))
}
// População só serve para ordenar: quem digita "Salvador" quer a maior.
const pop = {}
for (const c of mundo) if (c.country === 'BR') pop[c.name] = Math.max(pop[c.name] || 0, c.population)
const api = await carregarMunicipios()
const br = api.listar ? api.listar() : api.todos
const item = (n, r, la, lo, p) => ({ n, r, la, lo, p })
const lista = [
  ...br.map((m) => item(m.nome, 'BR-' + m.uf, m.latitude, m.longitude, 2e5 + (m.capital ? 1e5 : 0) + (pop[m.nome] || 0))),
  ...mundo.filter((c) => c.country !== 'BR' && (c.population >= 15000 || c.featureCode === 'PPLC')).map((c) => {
    paises[c.country] ||= nomes.of(c.country)
    return item(pt[c.country + c.name] || c.name, c.country + (c.country === 'US' ? '-' + c.adminCode : ''), c.loc.coordinates[1], c.loc.coordinates[0], c.population + (c.featureCode === 'PPLC' ? 1e6 : 0))
  })
].sort((a, b) => b.p - a.p)
for (const c of lista) poe(c.n, c.r, c.la, c.lo)
writeFileSync(new URL('../src/cidades.js', import.meta.url), `// Arquivo gerado por scripts/gera-cidades.mjs; não editar à mão.
// Municípios do Brasil: IBGE. Cidades do mundo: GeoNames (geonames.org), licença CC BY 4.0.
// Cada linha: nome|país ou país-estado|latitude x100|longitude x100|índice do fuso. Da maior para a menor.
export const PAISES = ${JSON.stringify(paises)}
export const FUSOS = ${JSON.stringify(fusos)}
export const CIDADES = \`${linhas.join('\n')}\`
`)
console.log(br.length, 'municípios,', linhas.length, 'cidades,', fusos.length, 'fusos')
