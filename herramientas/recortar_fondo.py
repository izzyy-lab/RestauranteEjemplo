"""Recorta fondos con rembg, ajusta al contenido y guarda PNG con alfa.
Uso: python cutout.py <entrada.png> <salida.png> [ancho_max]"""
import sys
from PIL import Image, ImageFilter
from rembg import remove, new_session

src, dst = sys.argv[1], sys.argv[2]
max_w = int(sys.argv[3]) if len(sys.argv) > 3 else 1600

session = new_session("isnet-general-use")
out = remove(Image.open(src).convert("RGB"), session=session, post_process_mask=True)
# erosiona 1 px el alfa para evitar halos crema (food-asset-pipeline)
r, g, b, a = out.split()
a = a.filter(ImageFilter.MinFilter(3))
out = Image.merge("RGBA", (r, g, b, a))
bbox = a.getbbox()
assert bbox, "el recorte quedó vacío"
out = out.crop(bbox)
if out.width > max_w:
    out = out.resize((max_w, round(out.height * max_w / out.width)), Image.LANCZOS)
out.save(dst, optimize=True)
opaque = sum(1 for p in out.getchannel("A").getdata() if p > 200) / (out.width * out.height)
print(f"{dst}: {out.width}x{out.height}, cobertura opaca {opaque:.0%}")
