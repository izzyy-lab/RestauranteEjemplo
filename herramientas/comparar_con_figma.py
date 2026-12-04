"""Capturas del sitio con Chrome headless (movimiento reducido = todo visible), recortadas por sección
y puestas al lado de la captura de Figma.
Uso: python shots.py <url> <carpeta_proyecto> <ancho> [ancho ...]"""
import subprocess, sys, tempfile
from pathlib import Path
from PIL import Image

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
url, root = sys.argv[1], Path(sys.argv[2])
out = root / "docs" / "comparacion"; out.mkdir(parents=True, exist_ok=True)
NOMBRES = ["01-hero", "02-presentacion", "03-marquesina", "04-hamburguesas", "05-perros", "06-papas", "07-bebidas", "09-redes", "11-footer"]
CORTES = {"escritorio": (1440, [0, 960, 1740, 2120, 2950, 3780, 4610, 5440, 6200, 6760]),
          "movil": (390, [0, 760, 1680, 1910, 2640, 3370, 4100, 4850, 5410, 6030])}

for w in map(int, sys.argv[3:]):
    vista = "escritorio" if w >= 768 else "movil"
    lienzo, ys = CORTES[vista]
    u = min(w, 1440 if vista == "escritorio" else 480) / lienzo
    alto = round(ys[-1] * u)
    full = out / f"sitio-{w}.png"
    destino = url
    if w < 500:   # Chrome headless no baja de 500 px de ventana: se mete el sitio en un iframe del ancho exacto
        envoltura = Path(tempfile.mkdtemp()) / "marco.html"
        envoltura.write_text(f'<body style="margin:0"><iframe src="{url}" width="{w}" height="{alto}" '
                             f'style="border:0;display:block"></iframe></body>', encoding="utf-8")
        destino = envoltura.as_uri()
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-prefers-reduced-motion",
                    f"--user-data-dir={tempfile.mkdtemp()}", f"--window-size={max(w, 500)},{alto}", "--virtual-time-budget=8000",
                    f"--screenshot={full}", destino], capture_output=True, timeout=180)
    sitio = Image.open(full).convert("RGB").crop((0, 0, w, alto))
    sitio.save(full)
    print(f"{w}px -> {sitio.size}, escala {u:.3f}")
    if w not in (375, 1440):
        continue                                   # solo comparamos con Figma en los anchos del diseño
    for nombre, y0, y1 in zip(NOMBRES, ys, ys[1:]):
        a = Image.open(root / f"docs/figma/{vista}-{nombre}.png").convert("RGB")
        b = sitio.crop((0, round(y0 * u), w, round(y1 * u)))
        a = a.resize(b.size) if a.size != b.size else a
        lado = Image.new("RGB", (a.width * 2 + 24, a.height), "white")
        lado.paste(a, (0, 0)); lado.paste(b, (a.width + 24, 0))
        lado.save(out / f"{vista}-{nombre}.png", optimize=True)
