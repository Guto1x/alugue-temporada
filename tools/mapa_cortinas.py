"""
Prepara as cortinas da foto da tela inicial e gera js/curtains-map.js.

Uso:  python tools/mapa_cortinas.py [previa.png]

O arquivo gerado tem três imagens, embutidas como texto para o WebGL conseguir ler
mesmo com o site aberto direto do disco:
  - photo:  a parte da foto com as cortinas
  - motion: quanto cada ponto pode se mover (vermelho) e onde há tecido (verde)
  - cover:  onde o desenho pode aparecer. Mantém os móveis na frente

O movimento é zero no trilho e aumenta para baixo. Dos lados, diminui até parar.
Embaixo, o tecido passa por trás do sofá, da mesa e das cadeiras. Perto deles, a foto tem
um brilho claro na borda. Esse brilho e o pedaço escondido são trocados pelo tecido logo acima.
Precisa só de numpy e Pillow. Se a foto mudar, refaça BAND e CURTAINS. As medidas são da foto de 2400 x 1800.
"""
import base64, io, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
PHOTO = ROOT / "assets/img/sala.webp"
BAND = (490, 1275)    # faixa da foto com as cortinas
BEHIND = 70           # quanto o tecido continua atrás dos móveis
HOLD = 40             # distância em que o movimento diminui até parar. Menor que isso, o tecido dobra sobre si mesmo
HALO = 6              # largura do brilho claro em volta dos móveis
WIDTH = 1200          # largura do mapa de movimento

# fabric: contorno do tecido, inclusive a parte atrás dos móveis.
# free:   área ao lado que pode acompanhar a borda solta. Só pode ter mar, céu, parede lisa
#         ou linhas na horizontal, que não mudam quando a imagem vai para os lados.
# front:  móveis que ficam na frente, contornados na foto ampliada.
# force:  quanto se move. A do meio fica ao lado da janela aberta.
CURTAINS = [
    dict(force=0.42, top=735, bottom=1060,
         fabric=[(54, 730), (163, 736), (163, 1176), (54, 1176)],
         free=[[(160, 815), (194, 815), (194, 1060), (160, 1060)]],
         front=[(126, 1047), (200, 1037), (200, 1190), (97, 1190), (99, 1140), (85, 1139), (86, 1131), (105, 1129),
                (107, 1116), (102, 1084), (120, 1085.5), (130, 1084)]),
    dict(force=0.48, top=752, bottom=1030,
         fabric=[(448, 752), (616, 753), (616, 1060), (448, 1060)], free=[],
         front=[(440, 1042), (557, 1042), (561, 1024), (625, 1025.5), (625, 1120), (440, 1120)]),
    dict(force=0.60, top=775, bottom=1140,
         fabric=[(667, 784), (829, 764), (833, 960), (838, 1030), (838, 1140), (667, 1144)],
         free=[[(826, 820), (868, 820), (868, 1040), (826, 1040)]],
         front=[(792, 1022), (880, 1021.5), (880, 1160), (757, 1160), (758, 1120), (760, 1073), (757, 1072.5),
                (756, 1067.5), (768, 1067), (771, 1062), (775, 1055), (780, 1051.5), (788, 1050), (790, 1036)]),
    dict(force=1.00, top=722, bottom=1080,
         fabric=[(1187, 714), (1298, 724), (1305, 780), (1316, 850), (1327, 940), (1328, 1000), (1318, 1050),
                 (1313, 1125), (1187, 1125)],
         free=[[(1168, 815), (1190, 815), (1190, 1114), (1168, 1114)],
               [(1296, 800), (1374, 800), (1374, 1130), (1310, 1130)]],
         front=[(1160, 1119), (1182, 1118), (1204, 1097.5), (1226, 1081), (1232, 1079.5), (1253, 1084), (1267, 1087),
                (1283, 1090), (1296, 1093.5), (1312, 1096), (1343, 1102), (1390, 1111), (1390, 1200), (1160, 1200)]),
    dict(force=0.62, top=612, bottom=1150,
         fabric=[(1747, 612), (1928, 590), (1931, 1205), (1704, 1205), (1705, 1147)],
         free=[[(1672, 700), (1750, 700), (1750, 1205), (1672, 1205)]],
         front=[(1660, 1142.5), (1696, 1150), (1708, 1152), (1725, 1155), (1740, 1158), (1759, 1162), (1769, 1166),
                (1785, 1168), (1798, 1170), (1813, 1173), (1825, 1175), (1839, 1178), (1855, 1181.5), (1867, 1183.5),
                (1885, 1186.5), (1901, 1189.5), (1913, 1190.5), (1918, 1187.5), (1945, 1189), (1945, 1300), (1660, 1300)]),
    dict(force=0.50, top=510, bottom=1230,
         fabric=[(2353, 508), (2399, 500), (2399, 1274), (2313, 1274), (2315, 1238), (2323, 1100), (2336, 1000),
                 (2345, 850), (2351, 700)],
         free=[[(2288, 735), (2354, 735), (2354, 1274), (2288, 1274)]],
         front=[(2275, 1242), (2285, 1243.5), (2318, 1249), (2352, 1256), (2385, 1263), (2400, 1266), (2400, 1300), (2275, 1300)]),
]

photo = Image.open(PHOTO).convert("RGB")
assert photo.size == (2400, 1800), "A foto mudou de tamanho: refaça as medidas"
width, height = photo.size


def distance(allowed, limit):
    """Distância de cada ponto até a parte que fica parada, até o limite."""
    total = np.zeros(allowed.shape, np.float32)
    current = allowed.copy()
    for step in range(limit):
        total += current
        p = np.pad(current, 1)                 # fora da foto conta como parado
        cross = p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
        if step % 2:                           # alterna cruz e quadrado, para ficar quase redondo
            cross &= p[:-2, :-2] & p[:-2, 2:] & p[2:, :-2] & p[2:, 2:]
        current = cross
    return total


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


rows = np.arange(height, dtype=np.float32)[:, None]
motion = np.zeros((height, width), np.float32)
fabric = Image.new("L", photo.size)
cover = Image.new("L", photo.size)
clean = np.asarray(photo).astype(np.float32).copy()
boxes = []


def outline(polygon, soft=False):
    """Área dentro do contorno. Com soft, a borda é suave, para acompanhar frações de pixel."""
    if not soft:
        image = Image.new("L", photo.size)
        ImageDraw.Draw(image).polygon(polygon, fill=255)
        return image
    xs, ys = [x for x, _ in polygon], [y for _, y in polygon]
    left, top, right, bottom = int(min(xs)) - 2, int(min(ys)) - 2, int(max(xs)) + 3, int(max(ys)) + 3
    big = Image.new("L", ((right - left) * 8, (bottom - top) * 8))
    ImageDraw.Draw(big).polygon([((x - left + 0.5) * 8, (y - top + 0.5) * 8) for x, y in polygon], fill=255)
    image = Image.new("L", photo.size)
    image.paste(big.resize((right - left, bottom - top), Image.BOX), (left, top))
    return image


for curtain in CURTAINS:
    shape = outline(curtain["fabric"])
    ImageDraw.Draw(fabric).polygon(curtain["fabric"], fill=255)
    for side in curtain["free"]:
        ImageDraw.Draw(shape).polygon(side, fill=255)
    allowed = np.asarray(shape) > 0
    front = outline(curtain["front"], soft=True)
    seen = np.where(allowed, 255 - np.asarray(front).astype(int), 0).astype(np.uint8)
    cover = Image.fromarray(np.maximum(np.asarray(cover), seen))
    ys, xs = np.nonzero(seen)
    boxes.append([int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1])

    # O tecido continua atrás dos móveis
    allowed = allowed.copy()
    for x in range(xs.min(), xs.max() + 1):
        column = np.nonzero(allowed[:, x])[0]
        if len(column):
            allowed[column.max():column.max() + BEHIND, x] = True

    # Troca os móveis e o brilho em volta deles pelo tecido limpo logo acima, coluna por coluna
    dirty = np.asarray(front.point(lambda v: 255 if v > 0 else 0).filter(ImageFilter.MaxFilter(HALO * 2 + 1))) > 0
    for x in range(max(0, xs.min() - 30), min(width, xs.max() + 31)):
        rows_dirty = np.nonzero(dirty[:, x])[0]
        if not len(rows_dirty):
            continue
        for run in np.split(rows_dirty, np.nonzero(np.diff(rows_dirty) > 1)[0] + 1):
            clean[run, x] = clean[run[0] - 5:run[0], x].mean(0)

    hold = smooth(distance(allowed, HOLD) / HOLD)
    fall = smooth((rows - curtain["top"]) / (curtain["bottom"] - curtain["top"]) * 0.85 + 0.08)
    motion = np.maximum(motion, hold * fall * curtain["force"])

red = Image.fromarray((motion * 255).round().astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))
red = Image.fromarray(np.where(motion > 0, np.asarray(red), 0).astype(np.uint8))
green = fabric.filter(ImageFilter.GaussianBlur(3))
crop = (0, BAND[0], width, BAND[1])
maps = Image.merge("RGB", (red, green, Image.new("L", photo.size))).crop(crop)
maps = maps.resize((WIDTH, round(maps.height * WIDTH / width)), Image.BILINEAR)

# Guarda só o entorno das cortinas. O resto fica liso, para o arquivo ser pequeno
keep = Image.new("L", photo.size)
for left, top, right, bottom in boxes:
    ImageDraw.Draw(keep).rectangle((left - 24, top - 24, right + 24, bottom + 24), fill=255)
piece = Image.composite(Image.fromarray(clean.round().astype(np.uint8)), Image.new("RGB", photo.size, (150, 160, 160)), keep).crop(crop)


def embed(image, kind, **options):
    data = io.BytesIO()
    image.save(data, kind, **options)
    return f"data:image/{kind.lower()};base64,{base64.b64encode(data.getvalue()).decode()}"


piece_text = embed(piece, "WEBP", quality=94, method=6)
maps_text = embed(maps, "PNG", optimize=True)
cover_text = embed(cover.crop(crop), "PNG", optimize=True)
(ROOT / "js/curtains-map.js").write_text(
    "// Gerado por tools/mapa_cortinas.py. Não edite à mão\n"
    "window.CURTAINS_MAP = {\n"
    f"  band: [{BAND[0]}, {BAND[1]}],\n"
    f"  boxes: {boxes},\n"
    f"  photo: '{piece_text}',\n"
    f"  motion: '{maps_text}',\n"
    f"  cover: '{cover_text}',\n"
    "};\n", encoding="utf-8", newline="\n")
print(f"js/curtains-map.js: {len(piece_text) // 1024} KB de foto, "
      f"{len(maps_text) // 1024} KB de mapa e {len(cover_text) // 1024} KB de contorno")

if len(sys.argv) > 1:
    pink = Image.new("RGB", photo.size, (255, 0, 120))
    Image.composite(pink, photo, cover.point(lambda v: v // 2)).save(sys.argv[1])
    piece.save(sys.argv[1].replace(".png", "-tecido.png"))
