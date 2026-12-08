# Genera app/img/relleu-espanya.jpg i relleu-catalunya.jpg: el relleu ombrejat que es fon (overlay) sobre els mapes.
# Només s'executa en preparar la app (la app no es connecta a cap servei).
#
# Font (cal descarregar-la a mà): Natural Earth, «Gray Earth with Shaded Relief, Hydro» 1:10m (domini públic)
#   GRAY_HR_SR.tif  ->  https://www.naturalearthdata.com/downloads/10m-raster-data/
# Requereix: Pillow.   Ús:  python herramientas/relleu.py <carpeta>/GRAY_HR_SR.tif
#
# El retall fa servir els mateixos límits que les projeccions de mapes.py (lon/lat lineals): estirat a tot
# el mapa amb preserveAspectRatio="none", quadra exactament. El gris pla queda a 128 (neutre en overlay).
import os
import sys
from PIL import Image, ImageFilter

Image.MAX_IMAGE_PIXELS = None
OUT = os.path.join(os.path.dirname(__file__), '..', 'app', 'img')
# nom: (lon0, lat1, lon1, lat0, escala)   = Proj(lon0, lon1, lat0, lat1) de mapes.py
TALLS = {
    'espanya': (-10.5, 44.2, 4.5, 35.75, 1),
    'catalunya': (0.1, 42.92, 3.4, 40.48, 2),
}

src = Image.open(sys.argv[1]).convert('L')
W, H = src.size
px = lambda lon, lat: ((lon + 180) / 360 * W, (90 - lat) / 180 * H)
for nom, (lon0, lat1, lon1, lat0, k) in TALLS.items():
    x0, y0 = px(lon0, lat1)
    x1, y1 = px(lon1, lat0)
    im = src.crop((round(x0), round(y0), round(x1), round(y1)))
    if k != 1:
        im = im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.LANCZOS)
    im = im.filter(ImageFilter.GaussianBlur(0.5))
    vals = sorted(im.getdata())
    pla = vals[len(vals) // 2]  # el valor més comú: mar i plana
    im = im.point(lambda v: max(0, min(255, round(128 + (v - pla) * 1.15))))
    out = os.path.join(OUT, f'relleu-{nom}.jpg')
    im.save(out, quality=80, optimize=True, progressive=True)
    print(out, im.size)
