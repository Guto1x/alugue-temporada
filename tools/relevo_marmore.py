"""
Esculpe o relevo do fundo de mármore e gera js/marble-relief.js.

Uso:  python tools/relevo_marmore.py [previa.png]

O relevo vira um mosaico cinza com 4 quadros (normal x, normal y, altura e sombra),
embutido como texto em um arquivo .js. O painel se repete na vertical sem emenda:
o que sai por baixo continua em cima. Assim o WebGL consegue ler o mosaico
mesmo com o site aberto direto do disco. Precisa só de numpy e Pillow.
"""
import base64, io, pathlib, sys
import numpy as np
from PIL import Image

W, H = 1792, 1008
ROOT = pathlib.Path(__file__).resolve().parent.parent
rng = np.random.default_rng(11)
height = np.zeros((H, W))
TAU = 2 * np.pi


# ---------- utilidades ----------

def blur(a, sigma):
    pad = int(sigma * 4) + 2
    b = np.pad(a, ((pad, pad), (0, 0)), mode="wrap")   # na vertical, o painel se repete
    b = np.pad(b, ((0, 0), (pad, pad)), mode="edge")
    fy = np.fft.fftfreq(b.shape[0])[:, None]
    fx = np.fft.rfftfreq(b.shape[1])[None, :]
    g = np.exp(-2 * (np.pi * sigma) ** 2 * (fx ** 2 + fy ** 2))
    return np.fft.irfft2(np.fft.rfft2(b) * g, b.shape)[pad:-pad, pad:-pad]


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


noise_a = blur(rng.standard_normal((H, W)), 26); noise_a /= noise_a.std()
noise_b = blur(rng.standard_normal((H, W)), 26); noise_b /= noise_b.std()
noise_c = blur(rng.standard_normal((H, W)), 7);  noise_c /= noise_c.std()


def area(cx, cy, r, warp=3.0):
    """Recorte em volta de um ponto, com leve deformação para parecer feito à mão."""
    xs = np.arange(max(0, int(cx - r)), min(W, int(cx + r) + 1))
    ys = np.arange(int(cy - r), int(cy + r) + 1)
    if not len(xs) or len(ys) >= H:
        return None
    s = np.ix_(ys % H, xs)
    yy, xx = np.meshgrid(ys.astype(float), xs.astype(float), indexing="ij")
    return s, xx - cx + noise_a[s] * warp, yy - cy + noise_b[s] * warp


def turn(x, y, deg):
    a = np.radians(deg)
    return x * np.cos(a) + y * np.sin(a), -x * np.sin(a) + y * np.cos(a)


front = False


def place(s, h, inside):
    """Coloca a peça. As da frente cobrem o que está atrás; as do fundo se fundem."""
    if front:
        height[s] = np.where(inside, h, height[s])
    else:
        height[s] = np.where(inside, np.maximum(height[s], h), height[s])


def round_edge(d, w):
    """Perfil arredondado: 0 na borda (d = 0) e 1 a partir de w para dentro."""
    t = np.clip(d / w, 0, 1)
    return np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1))


# ---------- peças ----------

def scallop(cx, cy, size, rot, base=0, ribs=9):
    """Concha em leque. A base da concha fica embaixo; rot gira a peça."""
    got = area(cx, cy, size * 1.25)
    if not got: return
    s, x, y = got
    x, y = turn(x, y, rot)
    hx, hy = x, -(y - size * 0.82)
    rho = np.hypot(hx, hy)
    phi = np.arctan2(hx, hy)
    span = 1.12
    k = np.clip(phi / span, -1, 1)
    wave = np.abs(np.cos(k * ribs * np.pi / 2))
    R = size * 1.72 * (1 - 0.30 * np.abs(k) ** 2.6) * (0.965 + 0.05 * wave)
    t = rho / R
    inside = (t < 1) & (np.abs(phi) < span)
    side = np.clip((span - np.abs(phi)) * rho, 0, None)
    edge = round_edge(np.minimum((1 - t) * R, side), size * 0.20)
    dome = np.sin(np.clip(t, 0, 1) ** 0.8 * np.pi * 0.80 + 0.25)
    rib = (wave ** 0.75 - 0.5) * smooth(0.06, 0.6, t) * (1 - 0.35 * np.abs(k))
    rings = np.sin(t ** 1.6 * 34) * 0.013 * smooth(0.25, 0.6, t)
    h = size * edge * (0.16 + 0.26 * np.clip(dome, 0, 1) + 0.15 * rib + rings)
    # orelhas junto da base
    ear_x, ear_y = np.abs(hx), hy
    ear_d = np.minimum.reduce([size * 0.40 - ear_x, ear_y + size * 0.02, size * 0.30 - ear_y - ear_x * 0.12])
    ear = size * (0.10 * round_edge(ear_d, size * 0.08) + 0.018 * np.sin(ear_x / size * 60))
    place(s, base + ear, ear_d > 0)
    place(s, base + h, inside)


def starfish(cx, cy, size, rot, base=0):
    got = area(cx, cy, size * 1.15, warp=4.5)
    if not got: return
    s, x, y = got
    x, y = turn(x, y, rot)
    total = np.zeros_like(x)
    dots = np.zeros_like(x)
    for i in range(5):
        bend = [10, -7, 6, -12, 8][i]
        ax, ay = turn(x, y, i * 72 + bend * np.clip(np.hypot(x, y) / size, 0, 1))
        t = np.clip(ax / size, 0, 1)
        w = size * (0.245 * (1 - t) ** 0.8 + 0.055)
        dist = np.where(ax < 0, np.hypot(ax, ay), np.where(ax > size, np.hypot(ax - size, ay), np.abs(ay)))
        arm = np.sqrt(np.clip(1 - (dist / w) ** 2, 0, 1)) * w * 0.92
        total += arm ** 5
        for row, off in ((0, 0.0), (1, 0.5), (-1, 0.5)):
            gap = size * 0.088
            u = (ax / gap + off) % 1 - 0.5
            v = (ay - row * w * 0.46) / gap
            near = np.clip(1 - (u * u + v * v) / 0.10, 0, 1) * (ax > size * 0.08) * (ax < size * 0.96)
            dots = np.maximum(dots, near * (arm > w * 0.25))
    body = total ** 0.2
    place(s, base + body + dots * size * 0.022, body > 0.4)


def snail(cx, cy, size, rot, base=0, flip=1):
    """Caracol em espiral logarítmica."""
    got = area(cx, cy, size * 1.2, warp=2.0)
    if not got: return
    s, x, y = got
    x, y = turn(x * flip, y, rot)
    r = np.hypot(x, y) + 1e-6
    th = np.arctan2(y, x) % TAU
    grow = 0.185
    k = np.log(r / size) / (grow * TAU) - th / TAU + 1
    turn_id = np.ceil(k)
    f = k - np.floor(k)
    inside = (turn_id <= 0) & (r > size * 0.012)
    tube = np.sqrt(np.clip(1 - (2 * f - 1) ** 2, 0, 1))
    along = th + turn_id * TAU
    rib = np.sin(along * 15 + (f - 0.5) ** 2 * 5) * 0.035 * tube
    h = r * (0.40 * tube ** 0.8 + rib) + size * 0.16 * np.clip(1 - r / size, 0, 1) ** 1.3
    mouth = smooth(0, 0.16, (TAU - th) * (turn_id == 0) + (turn_id < 0))
    place(s, base + h * (0.55 + 0.45 * mouth), inside)


def flower(cx, cy, size, rot, base=0):
    """Flor de cinco pétalas sobrepostas em cata-vento."""
    got = area(cx, cy, size * 1.2, warp=3.5)
    if not got: return
    s, x0, y0 = got
    layers = []
    for i in range(5):
        x, y = turn(x0, y0, rot + i * 72)
        t = x / size
        w = size * 0.43 * np.sin(np.clip(t, 0, 1) ** 0.72 * np.pi) ** 0.62
        c = size * 0.10 * np.sin(np.clip(t, 0, 1) * np.pi)
        v = (y - c) / np.maximum(w, 1e-3)
        inside = (t > 0.0) & (t < 1) & (np.abs(v) < 1)
        d = np.minimum((1 - np.abs(v)) * w, (1 - t) * size * 0.8)
        edge = round_edge(d, size * 0.085)
        tilt = 0.13 * v * smooth(0.05, 0.5, t)
        cup = 0.20 * smooth(0.0, 0.75, t) - 0.10 * smooth(0.7, 1.0, t)
        curl = 0.07 * smooth(0.55, 1, np.abs(v)) * smooth(0.2, 0.6, t)
        veins = 0.008 * np.sin(v * 15) * smooth(0.15, 0.5, t) * (1 - smooth(0.8, 1, t))
        groove = -0.030 * np.exp(-(v / 0.10) ** 2) * (1 - smooth(0.6, 0.95, t))
        h = size * edge * (0.13 + cup + tilt + curl + veins + groove)
        layers.append((h, inside))
    for h, inside in layers:
        place(s, base + h, inside)
    r = np.hypot(x0, y0)
    place(s, base + size * (0.12 + 0.10 * np.sqrt(np.clip(1 - (r / (size * 0.10)) ** 2, 0, 1))), r < size * 0.10)


def monstera(cx, cy, size, rot, base=0):
    """Folha de costela-de-adão, com recortes e nervuras."""
    got = area(cx, cy, size * 1.25, warp=3.0)
    if not got: return
    s, x, y = got
    x, y = turn(x, y, rot)
    t = (x + size * 0.72) / (size * 1.75)          # 0 no cabo, 1 na ponta
    tc = np.clip(t, 0, 1)
    w = size * 0.86 * np.sin(np.pi * tc ** 0.62) ** 0.72 * (1 - 0.22 * tc)
    ay = np.abs(y)
    inside = (t > 0) & (t < 1) & (ay < w)
    heart = np.hypot(x + size * 0.74, ay * 0.55) < size * 0.10
    inside &= ~heart
    d = np.minimum((w - ay) * 0.8, np.where(inside, size, 0))
    vein_h = np.zeros_like(x)
    pillow = np.zeros_like(x)
    slope = 0.62
    along = (x - ay * slope) / size                # constante ao longo de cada nervura lateral
    step = 0.245
    phase = (along + 0.80) / step
    f = phase - np.floor(phase)
    across = np.minimum(f, 1 - f) * step * size * 0.85
    vein_h = np.exp(-(across / (size * 0.013)) ** 2) * smooth(0, 0.12, w / size) * (1 - smooth(0.75, 1, ay / np.maximum(w, 1)))
    pillow = np.sin(f * np.pi) ** 0.6
    # recortes entre as nervuras, da borda para dentro
    q = ay / np.maximum(w, 1)
    cut_w = step * size * 0.19 * smooth(0.42, 0.75, q)
    cut = cut_w - np.abs(f - 0.5) * step * size * 0.85
    valid = (along > -0.62) & (along < 0.55)
    cutting = (cut > 0) & valid
    d = np.where(valid, np.minimum(d, np.where(q > 0.40, -cut, size)), d)
    # furos perto do meio
    hole = np.hypot((f - 0.5) * step * size * 0.85 / 0.42, (q - 0.27) * w / 1.15) - size * 0.062
    holes = (hole < 0) & (along > -0.45) & (along < 0.35)
    d = np.where((along > -0.45) & (along < 0.35), np.minimum(d, hole * 0.6), d)
    inside &= ~cutting & ~holes
    edge = round_edge(np.clip(d, 0, None), size * 0.05)
    mid = np.exp(-(ay / (size * 0.020)) ** 2)
    droop = 0.20 - 0.10 * q ** 2 + 0.05 * np.sin(tc * np.pi)
    h = size * (edge * (droop + 0.045 * pillow * smooth(0.05, 0.4, q)) + 0.030 * mid * edge + 0.016 * vein_h * edge)
    stem = (x < -size * 0.62) & (x > -size * 1.1)
    sw = size * 0.032
    sd = np.abs(y - size * 0.10 * ((x + size * 0.62) / size) ** 2 * 3)
    place(s, base + size * 0.10 * np.sqrt(np.clip(1 - (sd / sw) ** 2, 0, 1)), stem & (sd < sw))
    place(s, base + h, inside)


def palm(cx, cy, size, rot, base=0, bend=0.35, pairs=17):
    """Folha de palmeira: haste curva e folíolos em V."""
    def spine(t):
        a = np.radians(rot)
        px, py = t * size, bend * size * t * t
        return cx + px * np.cos(a) - py * np.sin(a), cy + px * np.sin(a) + py * np.cos(a)

    for i in range(pairs, 0, -1):
        t = 0.10 + 0.88 * i / pairs
        x0, y0 = spine(t)
        direction = np.degrees(np.arctan2(2 * bend * t, 1)) + rot
        length = size * 0.46 * np.sin(np.pi * (0.16 + 0.78 * t)) ** 0.8 * (0.94 + 0.12 * rng.random())
        for side in (-1, 1):
            angle = direction + side * (62 - 34 * t) + rng.uniform(-3, 3)
            got = area(x0, y0, length * 1.06, warp=1.5)
            if not got: continue
            s, x, y = got
            x, y = turn(x, y, angle)
            u = np.clip(x / length, 0, 1)
            y = y - side * length * 0.13 * u * u
            w = size * 0.030 * np.sin(np.pi * np.clip(u * 0.94 + 0.06, 0, 1) ** 0.6) ** 0.8 + 0.4
            v = np.abs(y) / w
            inside = (x > 0) & (x < length) & (v < 1)
            lift = 0.018 + 0.026 * np.sin(np.pi * u) + (0.006 if side > 0 else 0)
            h = size * lift * round_edge(1 - v, 0.6) + w * 0.34 * (1 - v)
            place(s, base + h, inside)
    for t in np.linspace(0, 1, 150):
        x0, y0 = spine(t)
        w = size * 0.026 * (1 - 0.75 * t)
        got = area(x0, y0, w + 1, warp=0)
        if not got: continue
        s, x, y = got
        r = np.hypot(x, y) / w
        place(s, base + size * 0.040 + w * 0.8 * np.sqrt(np.clip(1 - r * r, 0, 1)), r < 1)


def coral(cx, cy, size, rot, base=0, depth=5):
    """Coral ramificado."""
    field = {}

    def stroke(x0, y0, x1, y1, w0, w1):
        n = int(np.hypot(x1 - x0, y1 - y0) / 1.5) + 2
        for t in np.linspace(0, 1, n):
            w = w0 + (w1 - w0) * t
            got = area(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w + 1, warp=0)
            if not got: continue
            s, x, y = got
            r = np.hypot(x, y) / w
            bump = 1 + 0.10 * np.clip(noise_c[s], -1, 1)
            place(s, base + w * 1.25 * np.sqrt(np.clip(1 - r * r, 0, 1)) * bump, r < 1)

    def grow(x, y, angle, length, w, level):
        a = np.radians(angle)
        nx, ny = x + np.cos(a) * length, y + np.sin(a) * length
        tip = w * (0.78 if level else 1.05)
        stroke(x, y, nx, ny, w, tip)
        if level:
            for side in (-1, 1):
                grow(nx, ny, angle + side * rng.uniform(17, 33), length * rng.uniform(0.70, 0.88), tip * 0.92, level - 1)

    grow(cx, cy, rot, size * 0.30, size * 0.062, depth - 1)


def pearl(cx, cy, r, base=0):
    got = area(cx, cy, r + 2, warp=0.6)
    if not got: return
    s, x, y = got
    d = np.hypot(x, y) / r
    place(s, base + r * 1.15 * np.sqrt(np.clip(1 - d * d, 0, 1)), d < 1)


# ---------- composição ----------

def compose():
    global front
    # fundo: folhas e corais
    palm(30, 400, 380, -42, bend=0.30)
    palm(590, 250, 340, -12, bend=-0.28)
    palm(1770, 640, 400, 212, bend=0.28)
    palm(1130, 895, 350, 196, bend=-0.25)
    monstera(1540, 170, 170, -38)
    monstera(160, 820, 170, 35)
    monstera(1080, 640, 150, -62)
    coral(395, 660, 230, -82)
    coral(1330, 700, 220, -100)
    coral(1730, 1010, 210, -108)
    coral(1010, 330, 190, -70)
    coral(70, 180, 170, -70)

    # frente: conchas, estrelas, caracóis e flores
    front = True
    b = 13
    scallop(1270, 235, 112, -18, base=b)
    scallop(440, 850, 118, 22, base=b)
    scallop(690, 420, 96, -30, base=b)
    scallop(1560, 880, 106, 14, base=b)
    starfish(1440, 455, 138, 14, base=4)
    starfish(250, 160, 118, -8, base=b)
    starfish(700, 720, 132, 30, base=4)
    snail(1120, 440, 96, 20, base=4)
    snail(150, 560, 98, 200, base=4, flip=-1)
    snail(1290, 880, 98, -30, base=4)
    snail(1720, 110, 88, 130, base=6, flip=-1)
    flower(470, 150, 112, 10, base=b)
    flower(1640, 600, 122, 40, base=b)
    flower(1080, 120, 100, 25, base=4)
    flower(890, 520, 112, 50, base=4)
    flower(60, 965, 92, 30, base=b)
    flower(400, 420, 86, 5, base=4)
    flower(915, 815, 90, 20, base=b)
    for x, y, r in [(800, 290, 13), (826, 308, 9), (1225, 500, 13), (1248, 517, 9), (305, 690, 12), (327, 675, 8),
                    (1245, 655, 12), (560, 600, 12), (542, 620, 8), (1420, 800, 12), (265, 985, 12),
                    (288, 998, 8), (1180, 330, 9), (560, 330, 11), (1420, 310, 10), (1200, 770, 11)]:
        pearl(x, y, r)
    front = False


# ---------- acabamento ----------

def shade_map(h):
    """Sombra projetada (luz do alto, à esquerda) e oclusão nos cantos."""
    occlusion = np.zeros_like(h)
    for sigma, weight in ((3, 0.16), (9, 0.30), (26, 0.34)):
        occlusion += weight * np.clip((blur(h, sigma) - h) / sigma, 0, 1.2)
    occlusion = np.clip(1 - occlusion, 0, 1)

    cast = np.zeros_like(h)
    dx, dy, rise = 0.62, 0.78, 0.80
    for step in range(2, 84, 2):
        ox, oy = int(round(dx * step)), int(round(dy * step))
        moved = np.roll(h, oy, axis=0)
        moved = np.hstack([np.zeros((H, ox)), moved[:, :W - ox]])
        cast = np.maximum(cast, np.clip((moved - step * rise - h) / (5 + step * 0.30), 0, 1))
    cast = blur(cast, 2.6)
    return np.clip(occlusion * (1 - 0.30 * cast), 0, 1)


def main():
    compose()
    h = blur(height, 1.7) * 0.60
    h = h + noise_c * 0.16 * smooth(2, 12, h)      # leve marca de cinzel
    gy, gx = np.gradient(np.pad(h, ((1, 1), (0, 0)), mode="wrap"))
    gy, gx = gy[1:-1], gx[1:-1]
    nz = 1 / np.sqrt(1 + gx ** 2 + gy ** 2)
    nx, ny = -gx * nz, -gy * nz
    shade = shade_map(h)
    top = h.max()
    print("altura máxima (px):", round(float(top), 1), "| área esculpida:", round(float((h > 2).mean()) * 100), "%")

    byte = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8)
    atlas = np.vstack([
        np.hstack([byte(128 + nx * 127), byte(128 + ny * 127)]),
        np.hstack([byte(h / top * 255), byte(shade * 255)]),
    ])
    buffer = io.BytesIO()
    Image.fromarray(atlas).convert("RGB").save(buffer, "WEBP", quality=86, method=6)
    data = base64.b64encode(buffer.getvalue()).decode()
    (ROOT / "js/marble-relief.js").write_text(
        "// Gerado por tools/relevo_marmore.py. Não editar à mão.\n"
        f"window.MARBLE_RELIEF = {{ width: {W}, height: {H}, depth: {top:.2f}, "
        f"src: 'data:image/webp;base64,{data}' }};\n", encoding="utf-8", newline="\n")
    print("marble-relief.js:", len(data) // 1024, "KB")

    if len(sys.argv) > 1:
        light = np.array([-0.50, -0.62, 0.95]); light /= np.linalg.norm(light)
        lit = (nx * light[0] + ny * light[1] + nz * light[2]) / light[2]
        out = 200 * (1 + 0.55 * (np.clip(lit, 0, 1.6) - 1)) * shade
        Image.fromarray(byte(np.vstack([out, out]))).save(sys.argv[1])  # dois painéis, para ver a emenda


main()
