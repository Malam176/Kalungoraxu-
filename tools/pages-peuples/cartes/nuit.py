# Cartes en image pour Samsung Internet : son mode nuit change les couleurs des tracés et des textes SVG, mais pas celles des images.
# À relancer après generer.py et pages-peuples.mjs :  python3 tools/pages-peuples/cartes/nuit.py [lubas peuls …]
# pip install playwright pillow. Il faut Google Chrome et internet (polices). Fabrique peuples/cartes/<peuple>-nuit.webp (région), -nuit-fr.webp et -nuit-en.webp (noms), -nuit-pays.webp (pays jaune du début).
import functools,glob,http.server,io,os,re,sys,threading
from PIL import Image
from playwright.sync_api import sync_playwright
ICI=os.path.dirname(os.path.abspath(__file__));RACINE=os.path.abspath(ICI+'/../../..');S=RACINE+'/peuples/cartes/'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=RACINE));threading.Thread(target=srv.serve_forever,daemon=True).start()
voulus=sys.argv[1:] or sorted(os.path.basename(f)[:-8] for f in glob.glob(ICI+'/*.fr.html'))
CSS='html,body,#page,.carte,.vue{background:none!important}body *{visibility:hidden}.vue{width:560px!important;max-width:none!important;position:fixed!important;left:0;top:0;z-index:99}.xz,.xz mask,.xz mask *,%s{visibility:visible!important}.h{display:none}'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
    def prise(page,sel,out,dsf,q,prep=''):
        c=b.new_context(viewport={'width':900,'height':600},device_scale_factor=dsf,reduced_motion='reduce',ignore_https_errors=True);g=c.new_page()
        g.goto(f'http://127.0.0.1:{srv.server_port}/{page}',wait_until='load');g.evaluate('document.fonts.ready');g.wait_for_timeout(1200)
        g.add_style_tag(content=CSS%sel);g.evaluate(prep or '0');g.wait_for_timeout(250)
        i=Image.open(io.BytesIO(g.screenshot(omit_background=True,clip=dict(x=0,y=0,width=560,height=470))));i.save(S+out,quality=q,method=6);print(out,i.size,os.path.getsize(S+out)//1024,'Ko');c.close()
    for i in voulus:
        en=re.search(r'hreflang="en" href="/(en/[^"]+)"',open(f'{RACINE}/{i}.html').read()).group(1)
        prise(i+'.html','.xr,.xr *',i+'-nuit.webp',2,74)
        for l,u in(('fr',i+'.html'),('en',en)):prise(u,'.xl,.xl *',f'{i}-nuit-{l}.webp',3,80)
        prise(i+'.html','.aj,.aj *',i+'-nuit-pays.webp',2,70,"{const z=document.querySelector('.xz'),a=z.querySelector('.afr');z.setAttribute('viewBox',['x','y','width','height'].map(k=>a.getAttribute(k)).join(' '));z.querySelector('.aj').setAttribute('opacity',1)}")
    b.close()
