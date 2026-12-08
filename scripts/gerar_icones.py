# Gera os ícones (favicon, iOS, Android) e o logótipo das páginas a partir de
# assets/images/logo/original.png. Requer Python 3 e Pillow (pip install pillow).
# Uso, na raiz do projeto: python3 scripts/gerar_icones.py
# Depois aumente "v" em views/partials/favicon.ejs e em site.webmanifest.
from PIL import Image, ImageDraw
AZUL=(15,42,67,255)
src=Image.open('assets/images/logo/original.png').convert('RGBA')

# compõe sobre o azul e apaga as manchas escuras deixadas pelo recorte do fundo
base=Image.new('RGBA',src.size,AZUL); base.alpha_composite(src)
px=base.load()
for y in range(base.size[1]):
    for x in range(base.size[0]):
        r,g,b,_=px[x,y]
        if r+g+b<150: px[x,y]=AZUL

def quadrado(img, conteudo):
    w,h=img.size; lado=round(max(w,h)/conteudo)
    q=Image.new('RGBA',(lado,lado),AZUL); q.alpha_composite(img,((lado-w)//2,(lado-h)//2)); return q

def arredondar(img, raio):
    m=Image.new('L',img.size,0); ImageDraw.Draw(m).rounded_rectangle((0,0,img.size[0]-1,img.size[1]-1),radius=round(img.size[0]*raio),fill=255)
    out=img.copy(); out.putalpha(m); return out

emblema=base.crop((194,0,806,612))
logo=base.crop((112,0,912,745))

quadrado(emblema,0.90).resize((192,192),Image.LANCZOS).convert('RGB').save('assets/images/logo/emblema.webp',quality=90,method=6)
quadrado(logo,0.94).resize((360,360),Image.LANCZOS).convert('RGB').save('assets/images/logo/logo.webp',quality=90,method=6)

F='assets/images/favicon/'
tab=arredondar(quadrado(emblema,0.92),0.2)
tab.resize((96,96),Image.LANCZOS).save(F+'favicon-96x96.png',optimize=True)
tab.resize((256,256),Image.LANCZOS).save(F+'favicon.ico',sizes=[(16,16),(32,32),(48,48)])
quadrado(emblema,0.80).resize((180,180),Image.LANCZOS).convert('RGB').save(F+'apple-touch-icon.png',optimize=True)
mask=quadrado(emblema,0.62)
for lado in (192,512):
    mask.resize((lado,lado),Image.LANCZOS).convert('RGB').save(F+f'web-app-manifest-{lado}x{lado}.png',optimize=True)
print('ok')
