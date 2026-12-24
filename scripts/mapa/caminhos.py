# Monta public/mapa/caminhos.json, a malha de ruas que src/caminho.js usa para buscar um caminho.
# Uso: python caminhos.py <pasta com o segment.parquet de baixa.py>
# n: cruzamentos, em polyline (1e5). e: por classe de via, trechos em sequência: cruzamento de saída (diferença para o anterior),
# cruzamento de chegada (diferença para o de saída), quantos pontos no meio e os pontos (diferenças a partir da saída).
import sys,os,json,math,collections
import pyarrow.parquet as pq
from shapely import from_wkb
from shapely.geometry import LineString
E=sys.argv[1];S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/mapa');M=1/111000
X0,X1,Y0,Y1=-38.80,-38.25,-13.15,-12.65
CL={'motorway':0,'trunk':0,'primary':1,'secondary':2,'tertiary':3,'residential':4,'unclassified':4,'living_street':4,'pedestrian':5,'footway':6,'steps':6,'path':7,'track':7}
L=[]
for x in pq.read_table(f'{E}/segment.parquet',columns=['geometry','class','subtype']).to_pylist():
  if x['subtype']!='road' or x['class'] not in CL:continue
  g=from_wkb(x['geometry'])
  if g.geom_type!='LineString':continue
  p=[(round(a*1e5),round(b*1e5)) for a,b in g.coords]
  if all(X0*1e5<=a<=X1*1e5 and Y0*1e5<=b<=Y1*1e5 for a,b in p):L.append((CL[x['class']],p))
usos=collections.Counter()
for c,p in L:
  for q in p:usos[q]+=1
  usos[p[0]]+=1;usos[p[-1]]+=1
T=[]
for c,p in L:
  i=0
  for j in range(1,len(p)):
    if usos[p[j]]>1 or j==len(p)-1:
      if p[i]!=p[j]:T.append((c,p[i:j+1]))
      i=j
# Junta trechos da mesma classe onde só passam dois.
V=collections.defaultdict(set)
for k,(c,p) in enumerate(T):V[p[0]].add(k);V[p[-1]].add(k)
T=dict(enumerate(T))
for q in list(V):
  if len(V[q])!=2:continue
  a,b=V[q]
  if T[a][0]!=T[b][0]:continue
  pa,pb=T[a][1],T[b][1]
  if pa[0]==pa[-1] or pb[0]==pb[-1]:continue
  if pa[-1]!=q:pa=pa[::-1]
  if pb[0]!=q:pb=pb[::-1]
  if pa[0]==pb[-1]:continue
  T[a]=(T[a][0],pa+pb[1:]);V[pb[-1]].discard(b);V[pb[-1]].add(a);del T[b];V[q]=set()
# Só a malha ligada: pedaços soltos com menos de 60 cruzamentos saem.
ad=collections.defaultdict(list)
for c,p in T.values():ad[p[0]].append(p[-1]);ad[p[-1]].append(p[0])
vis=set();bons=set()
for q in ad:
  if q in vis:continue
  f=[q];vis.add(q);g=[]
  while f:
    u=f.pop();g.append(u)
    for v in ad[u]:
      if v not in vis:vis.add(v);f.append(v)
  if len(g)>=60:bons|=set(g)
N=sorted(bons,key=lambda q:(q[0]//400,q[1]));ix={q:i for i,q in enumerate(N)}
def num(o,v):
  v=~(v<<1) if v<0 else v<<1
  while v>=32:o.append(chr((32|v&31)+63));v>>=5
  o.append(chr(v+63))
nn=[];a=b=0
for x,y in N:num(nn,y-b);num(nn,x-a);a,b=x,y
cl=[[] for _ in range(8)]
for c,p in T.values():
  if p[0] not in ix:continue
  if ix[p[0]]>ix[p[-1]]:p=p[::-1]
  s=[(round(x),round(y)) for x,y in LineString(p).simplify(4*M*1e5).coords] if len(p)>2 else p
  cl[c].append((ix[p[0]],ix[p[-1]],s[1:-1],p[0]))
es=[]
for l in cl:
  o=[];u=0
  for i,j,m,q in sorted(l,key=lambda t:t[:2]):
    num(o,i-u);num(o,j-i);num(o,len(m));u=i;x0,y0=q
    for x,y in m:num(o,y-y0);num(o,x-x0);x0,y0=x,y
  es.append(''.join(o))
d={'n':''.join(nn),'e':es};json.dump(d,open(f'{S}/caminhos.json','w'),separators=(',',':'))
print(len(N),'cruzamentos',[len(l) for l in cl],'trechos')
