# Monta public/mapa/salvador.json (costa, verde, vias maiores, bairros) e public/mapa/ruas.json (ruas menores)
# a partir dos arquivos de baixa.py. Uso: python monta.py <pasta com os .parquet>
import sys,os,json,re,math,collections
import pyarrow.parquet as pq
from shapely import from_wkb,box,make_valid
from shapely.ops import unary_union,linemerge
E=sys.argv[1];S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/mapa')
CX=box(-38.80,-13.15,-38.25,-12.65);M=1/111000   # 1 metro em graus, aproximado
def ler(n,cols):
  for x in pq.read_table(f'{E}/{n}.parquet',columns=cols+['geometry','names']).to_pylist():
    x['g']=from_wkb(x['geometry']);x['n']=(x['names'] or {}).get('primary') or '';yield x
# Linha em texto, no formato polyline (1e5): diferenças entre pontos, em base 64
def cod(ps):
  o=[];a=b=0
  for x,y in ps:
    X,Y=round(x*1e5),round(y*1e5)
    for v in(Y-b,X-a):
      v=~(v<<1) if v<0 else v<<1
      while v>=32:o.append(chr((32|v&31)+63));v>>=5
      o.append(chr(v+63))
    a,b=X,Y
  return''.join(o)
def pols(g,tol,minA):
  g=make_valid(g).intersection(CX).simplify(tol*M);o=[]
  for p in getattr(g,'geoms',[g]):
    if p.geom_type!='Polygon' or p.area<minA*M*M:continue
    o.append([cod(p.exterior.coords)]+[cod(i.coords) for i in p.interiors if abs(box(*i.bounds).area)>minA*M*M*.5])
  return o
def linhas(gs,tol):
  g=linemerge([l for x in gs for l in getattr(x,'geoms',[x])]) if len(gs)>1 else gs[0]
  g=g.intersection(CX).simplify(tol*M);return[cod(l.coords) for l in getattr(g,'geoms',[g]) if l.geom_type=='LineString' and l.length>8*M]
B={}
ag=list(ler('water',['class']))
pg=lambda c,a=0:unary_union([make_valid(x['g']) for x in ag if x['class'] in c and x['g'].geom_type in('Polygon','MultiPolygon') and x['g'].area>a*M*M])
B['mar']=pols(pg(('ocean',)),5,900)
B['agua']=pols(pg(('lake','pond','reservoir','river','water','lagoon'),2500),6,2500)
B['rio']=linhas([x['g'] for x in ag if x['class']=='river' and x['g'].geom_type=='LineString'],8)
te=list(ler('land',['class']));us=list(ler('land_use',['class','subtype']))
P=('Polygon','MultiPolygon')
B['verde']=pols(unary_union([make_valid(x['g']).buffer(4*M) for x in te if x['class'] in('wood','forest','wetland','scrub') and x['g'].geom_type in P]+[make_valid(x['g']) for x in us if x['class'] in('park','garden','cemetery') and x['g'].geom_type in P and x['g'].area>4000*M*M]).buffer(-3*M),9,9000)
B['areia']=pols(unary_union([make_valid(x['g']) for x in te if x['class'] in('beach','sand') and x['g'].geom_type in P]),5,1500)
seg=[x for x in ler('segment',['class','subtype']) if x['g'].geom_type=='LineString']
G=collections.defaultdict(list)
for x in seg:
  if x['subtype']=='road':G[x['class'],x['n']].append(x['g'])
  elif x['class'] in('subway','standard_gauge'):G['trilho',''].append(x['g'])
def vias(cl,tol):
  o={}
  for (c,n),g in G.items():
    if c in cl:
      l=linhas(g,tol)
      if l:o.setdefault(n,[]).extend(l)
  return sorted(([n,l] for n,l in o.items()),key=lambda t:t[0])
B['v1']=vias(('motorway','trunk'),4);B['v2']=vias(('primary',),4);B['v3']=vias(('secondary',),4);B['trilho']=linhas(G['trilho',''],5)
R={'t':vias(('tertiary',),4),'r':vias(('residential','living_street','unclassified','pedestrian'),4)}
# Limites de município
B['lim']=[]
for x in ler('division_area',['subtype','class']):
  if x['subtype']=='locality' and x['n'] in('Salvador','Lauro de Freitas','Simões Filho') and x['class']=='land':
    mar=pg(('ocean',));b=x['g'].boundary.difference(mar.buffer(60*M));B['lim']+=linhas(list(getattr(b,'geoms',[b])),10)
# Bairros: nível 0 cidades, 1 os mais conhecidos, 2 bairros, 3 partes de bairro. O nome serve de rótulo e para achar os lugares das fichas.
C1='Barra|Pituba|Itapuã|Rio Vermelho|Liberdade|Brotas|Cabula|Paripe|Periperi|Cajazeiras|Valéria|São Cristóvão|Bonfim|Ribeira|Centro Histórico|São Tomé de Paripe|Centro Administrativo da Bahia|Pirajá|Plataforma|Pernambués|Ondina|Imbuí|Boca do Rio|Piatã|Itaigara|Mussurunga|Ilha de Maré|São Caetano|Federação|Stella Maris|Comércio|Mar Grande'.split('|')
RUIM=re.compile(r"^(Vila (?!Laura|Canária|São Tomé)|Praça|praça|Condom|Loteamento|Gleba|Phoc|Ficam|Bairro do|Embasa|Parque |Rio Vemelho|Conjunto|Centro$|João de|Reserva|COHAB|Cine$|General|Triângulo|Natal$)")
bs={}
for x in ler('division',['subtype','class']):
  n=x['n'];c=x['g'].centroid
  if not n or RUIM.search(n) or not CX.contains(c):continue
  nv=0 if x['class'] in('city','town') or n=='Vera Cruz' else 1 if n in C1 else 2 if x['subtype'] in('macrohood','locality') else 3
  if n=='Mar Grande' and x['class']!='village':continue
  if n=='Valéria' and x['subtype']!='macrohood':continue
  if n in bs and bs[n][3]<=nv:continue
  bs[n]=[n,round(c.y,5),round(c.x,5),nv]
bs['Pelourinho']=['Pelourinho',-12.9716,-38.5085,2]
# Pontos que não são bairro, para achar pelo nome: [nomes, lat, lon] (conferidos nos dados de lugares e de uso do solo)
B['pontos']=[['São Tomé|Vila de São Tomé',-12.8176,-38.4854],['Base Naval|Base Naval de Aratu',-12.8019,-38.4897],['CAB|Centro Administrativo',-12.9491,-38.4310],['Assembleia Legislativa|Assembleia Legislativa da Bahia|ALBA',-12.9466,-38.4303],['Palácio de Ondina',-13.0077,-38.5070]]
B['bairros']=sorted(bs.values(),key=lambda b:(b[3],b[0]))
os.makedirs(S,exist_ok=True)
for n,d in(('salvador',B),('ruas',R)):
  json.dump(d,open(f'{S}/{n}.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:len(json.dumps(v)) for k,v in{**B,**R}.items()})
