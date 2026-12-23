# Baixa o recorte de Salvador e arredores do Overture Maps (dados do OpenStreetMap, ODbL).
# Uso: pip install pyarrow requests shapely; numa pasta temporária: python baixa.py base/type=water base/type=land base/type=land_use transportation/type=segment divisions/type=division divisions/type=division_area; depois monta.py <essa pasta>
# Se a versão abaixo já não existir, troque pela mais nova em https://docs.overturemaps.org/release/latest/
import requests,re,io,time,sys
import pyarrow.parquet as pq,pyarrow as pa,pyarrow.compute as pc
from concurrent.futures import ThreadPoolExecutor as T
VERSAO='2026-12-16.0'
H='https://overturemaps-us-west-2.s3.amazonaws.com/';S=requests.Session()
S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=40,max_retries=5))
X0,X1,Y0,Y1=-38.80,-38.25,-13.15,-12.65
class F(io.RawIOBase):
  def __init__(s,k,n):s.k,s.n,s.p=k,n,0;s.tail=None
  def readable(s):return True
  def seekable(s):return True
  def tell(s):return s.p
  def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
  def get(s,a,b):
    r=S.get(H+s.k,headers={'Range':f'bytes={a}-{b-1}'},timeout=60);assert r.status_code==206,r.status_code;return r.content
  def read(s,n=-1):
    a=s.p;b=s.n if n<0 else min(s.n,a+n)
    if b<=a:return b''
    t0=max(0,s.n-2000000)
    if a>=t0:
      if s.tail is None:s.tail=s.get(t0,s.n)
      d=s.tail[a-t0:b-t0]
    else:d=s.get(a,b)
    s.p=b;return d
  def readinto(s,b):d=s.read(len(b));b[:len(d)]=d;return len(d)
def ls(p):
  o=[];tok=''
  while 1:
    t=S.get(H,params={'list-type':2,'prefix':p,**({'continuation-token':tok} if tok else {})}).text
    o+=[(a,int(b)) for a,b in re.findall(r'<Key>(.*?)</Key>.*?<Size>(\d+)</Size>',t)]
    m=re.search('<NextContinuationToken>(.*?)<',t)
    if not m:return o
    tok=m[1]
def one(a):
  k,n=a;f=pq.ParquetFile(F(k,n));md=f.metadata;ix={md.schema.column(i).path:i for i in range(len(md.schema))};g=[]
  for i in range(md.num_row_groups):
    r=md.row_group(i);s=lambda c:r.column(ix['bbox.'+c]).statistics
    if s('xmin').min<X1 and s('xmax').max>X0 and s('ymin').min<Y1 and s('ymax').max>Y0:g.append(i)
  if not g:return None
  t=f.read_row_groups(g);b=t['bbox'].combine_chunks()
  q=lambda c:pc.struct_field(b,c)
  return t.filter(pc.and_(pc.and_(pc.less(q('xmin'),X1),pc.greater(q('xmax'),X0)),pc.and_(pc.less(q('ymin'),Y1),pc.greater(q('ymax'),Y0))))
for t in sys.argv[1:]:
  s=time.time();fs=ls('release/'+VERSAO+'/theme='+t+'/')
  with T(24) as e:R=[x for x in e.map(one,fs) if x is not None and len(x)]
  n=t.split('=')[1]
  if R:
    R=pa.concat_tables(R,promote_options='permissive');pq.write_table(R,n+'.parquet');print(n,len(fs),len(R),round(time.time()-s),flush=True)
  else:print(n,len(fs),'nada',flush=True)
