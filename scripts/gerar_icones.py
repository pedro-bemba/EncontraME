# Gera os ícones do site a partir de dois originais:
#   assets/images/logo/icone.svg     → favicon, ícones de iOS e Android, marca das páginas
#   assets/images/logo/original.png  → logótipo completo do rodapé (logo.webp)
# Requer Python 3, Pillow (pip install pillow) e Google Chrome ou Chromium.
# Uso, na raiz do projeto: python3 scripts/gerar_icones.py
# Depois aumente "v" em views/partials/favicon.ejs e em assets/images/favicon/site.webmanifest.
import io, shutil, subprocess, tempfile
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
LOGO = RAIZ / 'assets/images/logo'
FAVICON = RAIZ / 'assets/images/favicon'
AZUL = (15, 42, 67, 255)
LADO = 1024

CHROME = next((c for c in ('google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser') if shutil.which(c)), None)
if not CHROME:
    raise SystemExit('É preciso o Google Chrome ou o Chromium para converter o SVG.')


def rasterizar(svg: str) -> Image.Image:
    """converte o SVG num PNG de LADO×LADO com fundo transparente"""
    with tempfile.TemporaryDirectory() as pasta:
        pasta = Path(pasta)
        (pasta / 'icone.svg').write_text(svg)
        (pasta / 'pagina.html').write_text(
            f'<html><body style="margin:0;background:transparent">'
            f'<img src="icone.svg" width="{LADO}" height="{LADO}"></body></html>')
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
                        f'--user-data-dir={pasta / "perfil"}', '--default-background-color=00000000',
                        f'--window-size={LADO},{LADO}', f'--screenshot={pasta / "icone.png"}',
                        (pasta / 'pagina.html').as_uri()],
                       check=True, capture_output=True)
        return Image.open(pasta / 'icone.png').convert('RGBA').copy()


def reduzir(img, lado):
    return img.resize((lado, lado), Image.LANCZOS)


svg = (LOGO / 'icone.svg').read_text()
arredondado = rasterizar(svg)
# iOS e Android aplicam a sua própria máscara: fundo quadrado, sem cantos
quadrado = rasterizar(svg.replace('rx="14"', 'rx="0"'))
# Android (maskable): a marca tem de caber no círculo central de 80%
maskable = rasterizar(svg.replace('rx="14"', 'rx="0"')
                      .replace('<g id="marca">', '<g id="marca" transform="translate(32 32) scale(.76) translate(-32 -32)">'))

shutil.copyfile(LOGO / 'icone.svg', FAVICON / 'favicon.svg')
reduzir(arredondado, 96).save(FAVICON / 'favicon-96x96.png', optimize=True)
reduzir(arredondado, 256).save(FAVICON / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
reduzir(quadrado, 180).convert('RGB').save(FAVICON / 'apple-touch-icon.png', optimize=True)
for lado in (192, 512):
    reduzir(maskable, lado).convert('RGB').save(FAVICON / f'web-app-manifest-{lado}x{lado}.png', optimize=True)

# logótipo completo: composto sobre o azul do site, sem as manchas escuras do recorte original
original = Image.open(LOGO / 'original.png').convert('RGBA')
base = Image.new('RGBA', original.size, AZUL)
base.alpha_composite(original)
px = base.load()
for y in range(base.size[1]):
    for x in range(base.size[0]):
        r, g, b, _ = px[x, y]
        if r + g + b < 150:
            px[x, y] = AZUL
logo = base.crop((112, 0, 912, 745))
fundo = Image.new('RGBA', (round(800 / .94),) * 2, AZUL)
fundo.alpha_composite(logo, ((fundo.size[0] - 800) // 2, (fundo.size[1] - 745) // 2))
reduzir(fundo, 360).convert('RGB').save(LOGO / 'logo.webp', quality=90, method=6)

print('Ícones gerados.')
