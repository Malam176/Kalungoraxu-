# Petites images des cases de peuples.html, tirées des thèmes : python3 tools/pages-peuples/cases.py [lubas …]   (pip install pillow)
import glob,os,sys
from PIL import Image,ImageOps
P=os.path.dirname(os.path.abspath(__file__))+'/../../peuples/'
for i in sys.argv[1:] or [os.path.basename(f)[5:-5] for f in glob.glob(P+'fond-*.webp')]:
    ImageOps.fit(Image.open(P+f'fond-{i}.webp').convert('RGB'),(520,400),Image.LANCZOS,centering=(.5,0)).save(P+f'case-{i}.webp',quality=52,method=6)
