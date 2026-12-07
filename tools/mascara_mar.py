"""
Recorta o mar da foto da tela inicial e gera js/sea-mask.js.

Uso:  python tools/mascara_mar.py [previa.png]

O recorte usa a cor da água, só dentro das janelas. Cortinas, metais, luminária, móveis
e o vidro dobrado ficam de fora. Ele vai embutido como texto em um arquivo .js, para o WebGL
conseguir ler mesmo com o site aberto direto do disco. Precisa só de numpy e Pillow.

Se a foto mudar, refaça WINDOWS, GLASS, HORIZON e BAND. As medidas são da foto de 2400 x 1800.
"""
import base64, io, pathlib, sys
import numpy as np
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
PHOTO = ROOT / "assets/img/sala.webp"
HORIZON = 881                  # linha em que o mar começa
BAND = (872, 1172)             # faixa da foto que tem mar
WINDOWS = [                    # esquerda, topo, direita, base
    (165, 887, 443, 1066),   # embaixo da mesa, não
    (833, 884, 1187, 1086),
    (1318, 884, 1622, 1168),
    (1932, 884, 2342, 1100),
]
GLASS = (1535, 0, 1640, 1014)  # vidro dobrado
WIDTH = 1800                   # largura do recorte

photo = Image.open(PHOTO).convert("RGB")
assert photo.size == (2400, 1800), "A foto mudou de tamanho: refaça as medidas"
hue, saturation, value = (np.asarray(c).astype(int) for c in photo.convert("HSV").split())

water = (hue > 124) & (hue < 153) & (saturation > 58) & (value > 165)
inside = np.zeros(water.shape, bool)
for left, top, right, bottom in WINDOWS:
    inside[top:bottom, left:right] = True
left, top, right, bottom = GLASS
inside[top:bottom, left:right] = False

mask = Image.fromarray(((water & inside) * 255).astype(np.uint8))
mask = mask.filter(ImageFilter.MedianFilter(5))       # tira pontos soltos
mask = mask.filter(ImageFilter.MinFilter(3))          # afasta o recorte das bordas
mask = mask.filter(ImageFilter.GaussianBlur(1.1))
mask = mask.crop((0, BAND[0], photo.width, BAND[1]))
small = mask.resize((WIDTH, round(mask.height * WIDTH / mask.width)), Image.LANCZOS)

data = io.BytesIO()
small.save(data, "PNG", optimize=True)
text = base64.b64encode(data.getvalue()).decode()
(ROOT / "js/sea-mask.js").write_text(
    "// Gerado por tools/mascara_mar.py. Não edite à mão\n"
    "window.SEA_MASK = {\n"
    f"  photo: [{photo.width}, {photo.height}],\n"
    f"  band: [{BAND[0]}, {BAND[1]}],\n"
    f"  horizon: {HORIZON},\n"
    f"  boxes: {[list(box) for box in WINDOWS]},\n"
    f"  image: 'data:image/png;base64,{text}',\n"
    "};\n", encoding="utf-8", newline="\n")
print(f"js/sea-mask.js: {len(text) // 1024} KB")

if len(sys.argv) > 1:
    band = photo.crop((0, BAND[0], photo.width, BAND[1]))
    pink = Image.new("RGB", band.size, (255, 0, 120))
    Image.composite(pink, band, mask.point(lambda v: int(v * 0.75))).save(sys.argv[1])
