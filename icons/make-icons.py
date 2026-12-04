"""Genera los iconos de la app a partir del logo exportado de Canva.

Uso: python3 icons/make-icons.py ruta/al/logo.png
El logo debe ser cuadrado (idealmente 1024 px o más).
"""
import sys
from pathlib import Path
from PIL import Image

src = Image.open(sys.argv[1]).convert("RGB")
w, h = src.size
s = min(w, h)
src = src.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
out = Path(__file__).parent
bg = src.getpixel((2, 2))  # color de fondo del logo


def sized(px):
    return src.resize((px, px), Image.LANCZOS)


for px, name in [(192, "icon-192.png"), (512, "icon-512.png"), (180, "icon-180.png"),
                 (256, "logo.png"), (32, "favicon-32.png")]:
    sized(px).save(out / name, optimize=True)

# Maskable: el logo dentro de la zona segura (80 %) sobre su propio fondo.
m = Image.new("RGB", (512, 512), bg)
inner = src.resize((410, 410), Image.LANCZOS)
m.paste(inner, ((512 - 410) // 2, (512 - 410) // 2))
m.save(out / "icon-maskable-512.png", optimize=True)

sized(64).save(out / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
print("Iconos generados en", out)
