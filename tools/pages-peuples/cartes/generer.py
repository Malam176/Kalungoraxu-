# Dessine les cartes des pages par peuple (relief, frontières, zoom depuis l'Afrique).
# pip install numpy pillow scipy shapely, puis : python3 tools/pages-peuples/cartes/generer.py, puis node tools/pages-peuples.mjs
# SEUL="yorubas fons" : refait seulement ces cartes. SANS_IMAGES=1 : refait seulement les textes et les tracés. Frontières et fleuves : Natural Earth. Relief : Terrain Tiles (Mapzen, AWS).
import json,math,os,subprocess
import numpy as np
from PIL import Image,ImageDraw,ImageFile
from scipy.ndimage import map_coordinates,gaussian_filter
from shapely.geometry import LineString,shape,box,Polygon,Point
from shapely.ops import unary_union
ICI=os.path.dirname(os.path.abspath(__file__));CACHE=os.environ.get('CACHE_CARTES','/tmp/cartes');SORTIE=ICI+'/../../../peuples/cartes/'
os.makedirs(CACHE+'/tz',exist_ok=True);os.makedirs(SORTIE,exist_ok=True)
def load(n):
    f=f'{CACHE}/{n}.json'
    if not os.path.exists(f):subprocess.run(['curl','-sfL','-o',f,f'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/{n}.geojson'],check=True)
    return json.load(open(f))['features']
C10=[(f['properties']['ADM0_A3'],f['properties']['CONTINENT'],shape(f['geometry']).buffer(0)) for f in load('ne_10m_admin_0_countries')]
C50=[(f['properties']['ADM0_A3'],shape(f['geometry'])) for f in load('ne_50m_admin_0_countries') if f['properties']['CONTINENT']=='Africa']
RIV=[(f['properties'].get('name') or '',f['properties'].get('scalerank') or 9,shape(f['geometry'])) for f in load('ne_10m_rivers_lake_centerlines') if f['geometry']]
LAK=[shape(f['geometry']) for f in load('ne_10m_lakes') if f['geometry']]
AF=(-31,39.5,61.5) # lon gauche, lat haut, lon droite
c=lambda x:np.array([int(x[i:i+2],16) for i in(1,3,5)],float)
def tuiles(z,x0,x1,y1,y0):
    X=lambda l:int((l+180)/360*2**z);Y=lambda a:int((1-math.asinh(math.tan(math.radians(a)))/math.pi)/2*2**z)
    xs=range(X(x0),X(x1)+1);ys=range(Y(y1),Y(y0)+1)
    def bon(x,y):
        try: Image.open(f'{CACHE}/tz/{z}_{x}_{y}.png').load();return True
        except Exception: return False
    for _ in range(6):
        L=[(x,y) for x in xs for y in ys if not bon(x,y)]
        if not L:break
        open(CACHE+'/l','w').write(''.join(f'url=https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png\noutput={CACHE}/tz/{z}_{x}_{y}.png\n' for x,y in L));subprocess.run('curl -s --retry 3 --parallel --parallel-max 12 -K '+CACHE+'/l',shell=True)
    M=np.vstack([np.hstack([np.asarray(Image.open(f'{CACHE}/tz/{z}_{x}_{y}.png').convert('RGB')).astype(float) for x in xs]) for y in ys])
    return M[...,0]*256+M[...,1]+M[...,2]/256-32768,xs[0],ys[0]
def raster(x0,x1,y1,y0,W,jaunes,out,q=70,ex=None,main=None):
    H=round(W*470/560) if out[:3]!='afr' else round(W*(y1-y0)/(x1-x0)/math.cos(math.radians(13)))
    z=min(11,math.ceil(math.log2(W/(x1-x0)*360/256)));E,a,b=tuiles(z,x0,x1,y1,y0)
    lon=x0+(np.arange(W)+.5)/W*(x1-x0);lat=y1-(np.arange(H)+.5)/H*(y1-y0)
    px=((lon+180)/360*2**z-a)*256;py=((1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*2**z-b)*256
    G=np.maximum(gaussian_filter(map_coordinates(E,np.meshgrid(py,px,indexing='ij'),order=1,mode='nearest'),1.2),-5)
    gy,gx=np.gradient(G);p=np.percentile(np.hypot(gx,gy),92);s=min(ex or .3,.75/max(p,.1))
    nz=1/np.sqrt((gx*s)**2+(gy*s)**2+1);sh=np.clip((gx*s*.55+gy*s*.55+.63)*nz/.63,.55,1.28)[...,None]
    def masque(gs):
        m=Image.new('L',(W*2,H*2));d=ImageDraw.Draw(m)
        for g in gs:
            for p in getattr(g,'geoms',[g]):
                b=p.bounds
                if b[2]<x0 or b[0]>x1 or b[3]<y0 or b[1]>y1:continue
                f=lambda r:[((u[0]-x0)/(x1-x0)*W*2,(y1-u[1])/(y1-y0)*H*2) for u in r.coords]
                d.polygon(f(p.exterior),fill=255)
                for h in p.interiors:d.polygon(f(h),fill=0)
        return np.asarray(m.resize((W,H),Image.LANCZOS))[...,None]/255.
    T=masque([g for n,k,g in C10]);A=masque([g for n,k,g in C10 if k=='Africa']);J=masque([g for n,k,g in C10 if n in jaunes]) if jaunes else 0*T;V=masque([g for n,k,g in C10 if n in jaunes and n not in main]) if main else 0*T
    t=np.clip((G-200)/1400,0,1)[...,None];S=1+(sh-1)*(1.15-.4*J)
    bl=((c('#24478A')*(1-t*.5)+c('#4A78C8')*t*.5)*(1-J)+((c('#FFC52E')*(1-t*.6)+c('#F2A51E')*t*.6)*(1-V)+c('#FFE9B0')*V)*J)*S
    nr=gaussian_filter(T[...,0],14)[...,None];mer=c('#0C1F47')*(1-nr*.6)+c('#17366F')*nr*.6
    im=(bl*A+c('#142C5C')*(1-A))*T+mer*(1-T);Image.fromarray(np.clip(im,0,255).astype('uint8')).save(SORTIE+out,quality=q);print(out,W,H,'z',z,'ex %.3f'%s,os.path.getsize(SORTIE+out)//1024,'Ko')
def carte(i,o,t_revoir,t_revoir_long,images):
    main=o.get('main');k=560/(o['x1']-o['x0']);ky=k/math.cos(math.radians(o['lat']));P=lambda a,b:((a-o['x0'])*k,(o['y1']-b)*ky)
    x0,x1,y1=o['x0'],o['x1'],o['y1'];y0=y1-470/ky;w=x1-x0;h=y1-y0;B=box(x0-w*.12,y0-h*.12,x1+w*.12,y1+h*.12)
    def d(g,dec=1):
        s=''
        for p in getattr(g,'geoms',[g]):
            for r,e in ([(p,'')] if p.geom_type=='LineString' else [(r,'Z') for r in [p.exterior,*p.interiors]] if p.geom_type=='Polygon' else []):
                s+='M'+'L'.join('%.*f %.*f'%(dec,x,dec,y) for x,y in (P(*u[:2]) for u in r.coords))+e
        return s
    tol=w/900;reg=[(n,g.intersection(B).simplify(tol)) for n,k_,g in C10 if g.intersects(B)]
    bords=''.join(f'<path d="{d(g)}"/>' for n,g in reg);bj=''.join(f'<path d="{d(g)}"/>' for n,g in reg if n in o['pays'])
    R=[(n,g.intersection(B).simplify(tol)) for n,r,g in RIV if r<=o.get('rang',9) and g.intersects(B)]
    grands=o.get('grands',[]);eau='<g fill="none">'+f'<path d="{d(unary_union([g for n,g in R if n not in grands]))}" stroke-width="1.6" opacity=".75"/><path d="{d(unary_union([g for n,g in R if n in grands]))}" stroke-width="4.5"/></g>'
    L=[g.intersection(B).simplify(tol) for g in LAK if g.intersects(B)]
    if L:eau+=f'<path d="{d(unary_union(L))}"/>'
    terre=unary_union([g for n,g in reg]);Z=unary_union([LineString(z[1]).buffer(z[2]) if z[0]=='l' else Polygon(z).buffer(w*.012) if len(z)>2 else Point(z[0]).buffer(z[1]) for z in o['zones']]).intersection(terre).simplify(tol);z=d(Z)
    # vue Afrique
    ax,ay=P(AF[0],AF[1]);aw=(AF[2]-AF[0])*k;ah=aw*470/560;by=AF[1]-ah/ky
    mid=''
    for j,r in enumerate([2.8,9]):
        if w*r>(AF[2]-AF[0])*.8:continue
        cx,cy=(x0+x1)/2,(y0+y1)/2;m=(cx-w*r/2,cx+w*r/2,cy+h*r/2,cy-h*r/2)
        if images:raster(*m,900,o['pays'],f'{i}-m{j}.webp',66,.21/w/r**.5 if o.get('plat') else None,main)
        X,Y=P(m[0],m[2]);mid=f'<image class="mi" data-r="{r}" data-h="/peuples/cartes/{i}-m{j}.webp" x="{X:.1f}" y="{Y:.1f}" width="{560*r:.0f}" height="{470*r:.0f}" preserveAspectRatio="none" opacity="0" mask="url(#{i}k)"/>'.replace(f'#{i}k',f'#{i}k{j}')+mid
        mid=f'<mask id="{i}k{j}" maskUnits="userSpaceOnUse" x="{X:.0f}" y="{Y:.0f}" width="{560*r:.0f}" height="{470*r:.0f}"><rect x="{X+45*r:.0f}" y="{Y+45*r:.0f}" width="{470*r:.0f}" height="{380*r:.0f}" fill="#fff" filter="url(#{i}b{j})"/></mask><filter id="{i}b{j}"><feGaussianBlur stdDeviation="{20*r:.0f}"/></filter>'+mid
    if images:raster(x0,x1,y1,y0,1120,o['pays'],f'{i}.webp',72,.21/w if o.get('plat') else None,main)
    aj=''.join(f'<path{" fill="+chr(34)+"#FFE9B0"+chr(34) if main and n not in main else ""} d="{d(g.simplify(.06),0)}"/>' for n,g in C50 if n in o['pays']);u=aw/560
    cxy=((560/2),(470/2));anneau='' if w>8 else f'<circle cx="280" cy="235" r="{u*19:.0f}" fill="none" stroke="#FFF3C4" stroke-width="{u*7:.0f}"/><circle cx="280" cy="235" r="{u*19:.0f}" fill="none" stroke="#D81E05" stroke-width="{u*4.5:.0f}"/>'
    t='';F=[];pr=8 if o.get('petit') else 11
    for n,a,b,dx,dy,an,v,tx in o['lieux']:
        x,y=P(a,b);q=len(F);F.append([n,tx])
        if n in o.get('dep',{}):
            u0,v0=x,y;x,y,dx,dy,an=o['dep'][n];t=f'<g class="tr"><path d="M{u0:.0f} {v0:.0f}L{x} {y}"/><path d="M{u0:.0f} {v0:.0f}L{x} {y}"/><circle cx="{u0:.0f}" cy="{v0:.0f}" r="4"/></g>'+t
        t+=f'<g class="q{" gr" if v else ""}" data-i="{q}" role="button" tabindex="0" aria-label="{n}"><circle class="h" cx="{x:.0f}" cy="{y:.0f}" r="{pr}"/><circle class="o" cx="{x:.0f}" cy="{y:.0f}" r="{pr}"/><text x="{x+dx:.0f}" y="{y+dy:.0f}" text-anchor="{an}" class="v" stroke="#FFFDF9">{n}</text></g>'
    pays=''.join(f'<text x="{P(a,b)[0]:.0f}" y="{P(a,b)[1]:.0f}" text-anchor="middle" class="p {k_}">{n}</text>' for n,a,b,k_ in o['noms'])
    nm=''.join(f'<text x="{P(a,b)[0]:.0f}" y="{P(a,b)[1]:.0f}" text-anchor="middle" class="nm{" cl" if o.get("clair") else ""}" transform="rotate({r} {P(a,b)[0]:.0f} {P(a,b)[1]:.0f})">{n}</text>' for n,a,b,r in o['nom'])
    fl=''.join(f'<text x="{P(a,b)[0]:.0f}" y="{P(a,b)[1]:.0f}" text-anchor="middle" class="f">{n}</text>' for n,a,b in o.get('fleuves',[]))
    svg=f'''<svg class="xz{" pt" if o.get("petit") else ""}" viewBox="{ax:.0f} {ay:.0f} {aw:.0f} {ah:.0f}" role="group" aria-label="{o['alt']}"><defs><filter id="{i}f" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.5"/></filter><filter id="{i}d"><feGaussianBlur stdDeviation="7"/></filter><mask id="{i}e" maskUnits="userSpaceOnUse" x="-80" y="-80" width="720" height="630"><rect x="-32" y="-32" width="624" height="534" fill="#fff" filter="url(#{i}d)"/></mask><mask id="{i}g" maskUnits="userSpaceOnUse" x="0" y="0" width="560" height="470"><rect x="14" y="14" width="532" height="442" fill="#fff" filter="url(#{i}d)"/></mask></defs>
<image class="afr" href="/peuples/cartes/afrique.webp" x="{ax:.0f}" y="{ay:.0f}" width="{aw:.0f}" height="{ah:.0f}" preserveAspectRatio="none"/><g class="aj" fill="#FFC93C" stroke="#0C1F47" stroke-width="{u*1.6:.1f}" stroke-linejoin="round">{aj}</g>{mid}<g class="an">{anneau}</g>
<g class="xr" opacity="0"><image class="reg" data-h="/peuples/cartes/{i}.webp" width="560" height="470" preserveAspectRatio="none" mask="url(#{i}g)"/><g mask="url(#{i}e)"><g class="bo">{bords}</g><path d="{z}" fill="#FFF3C4" stroke="#FFF3C4" stroke-width="9" stroke-linejoin="round" opacity=".75" filter="url(#{i}f)"/><path d="{z}" fill="#D81E05" opacity=".93" filter="url(#{i}f)"/><g class="bm">{bj}</g><g class="ea">{eau}</g></g></g>
<g class="xl" opacity="0">{pays}{fl}{nm}{t}</g></svg>'''
    s=max(w,11);mx,my=(x0+x1)/2,-(y0+y1)/2
    mini=f'<button class="xb{" dr" if o.get("mini") else ""}" type="button" aria-label="{t_revoir_long}"><svg viewBox="-24 -40 80 78" aria-hidden="true"><rect x="-24" y="-40" width="80" height="78" fill="#0C1F47"/>'+''.join(f'<path d="{"".join("M"+"L".join("%.1f %.1f"%(a,-b) for a,b,*_ in p.exterior.coords)+"Z" for p in getattr(g.simplify(.4),"geoms",[g.simplify(.4)]) if p.area>.3 or n in o["pays"])}" fill="{"#FFC93C" if n in o["pays"] else "#3560B0"}" stroke="{"#FFC93C" if n in o["pays"] else "#3560B0"}" stroke-width=".3"/>' for n,g in C50)+f'<rect x="{mx-s/2:.1f}" y="{my-s*.42:.1f}" width="{s:.1f}" height="{s*.84:.1f}" fill="none" stroke="#fff" stroke-width="2.2"/></svg><span>{t_revoir}</span></button>'
    return svg+mini,F

from donnees import M
from donnees_en import EN,NOMS,NOM
TX={'fr':("Revoir","Revoir le zoom depuis l’Afrique","Touche un point sur la carte pour découvrir le lieu"),'en':("Replay","Replay the zoom from Africa","Tap a dot on the map to discover the place")}
MAIN='<svg viewBox="0 0 24 24" fill="#FFFDF9" stroke="#1D1611" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11.5V4.8a1.8 1.8 0 0 1 3.6 0v5.700l5 1.100a2.400 2.400 0 0 1 1.800 2.800l-.8 4.100a3.400 3.400 0 0 1-3.300 2.700h-2.900a4 4 0 0 1-3.200-1.600L5 14.600a1.700 1.700 0 0 1 2.600-2.100z"/></svg>'
nb=lambda t:t.replace('« ','«\u00a0').replace(' »','\u00a0»').replace(' :','\u00a0:')
images=not os.environ.get('SANS_IMAGES')
if os.environ.get('SEUL'):M={k:M[k] for k in os.environ['SEUL'].split()}
if images and not os.environ.get('SEUL'):raster(AF[0],AF[2],AF[1],AF[1]-(AF[2]-AF[0])*470/560*math.cos(math.radians(12.4)),1300,[],'afrique.webp',74)
for i,o in M.items():
    for l in('fr','en'):
        p=dict(o)
        if l=='en':
            e=EN[i];tr=lambda n:NOMS.get(n,n);assert len(e['lieux'])==len(o['lieux']),i
            p.update(alt=e['alt'],legende=e['legende'],nom=[(NOM[i],*n[1:]) for n in o['nom']],noms=[(tr(n[0]),*n[1:]) for n in o['noms']],lieux=[(tr(u[0]),*u[1:7],t) for u,t in zip(o['lieux'],e['lieux'])],dep={tr(k):v for k,v in o.get('dep',{}).items()})
        else:p.update(legende=nb(o['legende']),lieux=[(*u[:7],nb(u[7])) for u in o['lieux']])
        h,F=carte(i,p,TX[l][0],TX[l][1],images and l=='fr')
        open(f'{ICI}/{i}.{l}.html','w').write(f'<div class="carte" data-debut="{o["debut"]}"><div class="vue">{h}</div><div class="aide">{MAIN}<span>{TX[l][2]}</span></div><div class="fiche" role="status"><div><b>{F[o["debut"]][0]}</b>{F[o["debut"]][1]}</div></div><p class="legende">{p["legende"]}</p><script type="application/json">{json.dumps(F,ensure_ascii=False)}</script></div>\n')
