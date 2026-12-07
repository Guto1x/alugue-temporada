/*
  Pedaços em que o mármore se quebra. Aqui ficam só as formas: quem desenha é o marble.js.

  A faixa de pedra entre "top" e "bottom" é dividida em células (diagrama de Voronoi).
  As bordas são irregulares e iguais nos dois vizinhos, para a pedra parecer inteira
  até o momento da quebra. Cada pedaço tem uma face e paredes, que dão a espessura.

  O sorteio é sempre o mesmo: a pedra quebra do mesmo jeito em todas as visitas.
*/
window.stoneShards = ({ width, top, bottom, size }) => {
  const KEEP = [0.2, 0.46];   // parte de cima da faixa que nunca cai (varia ao longo da largura)
  // Dois tempos: primeiro as rachaduras se abrem (com a luz de marble.js), depois as placas caem quase juntas
  const RELEASE = [0.40, 0.64]; // quando cai a placa mais baixa e quando cai a mais alta
  const CRACK = [0.06, 0.34];   // quando racha a placa mais baixa e quando racha a mais alta

  /* ---------- Sorteio ---------- */

  let state = 20260;
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const hash = (...values) => {
    const n = Math.sin(values.reduce((sum, value, i) => sum + value * [12.9898, 78.233, 37.719, 91.17, 53.11][i], 0)) * 43758.5453;
    return n - Math.floor(n);
  };
  const wave = (x) => 0.5 + 0.28 * Math.sin(x * 5.1 + 0.6) + 0.22 * Math.sin(x * 11.7 + 2.2);

  /* ---------- Centros das células: menores embaixo, maiores em cima ---------- */

  const seeds = [];
  let y = bottom + size * 0.4;
  let row = size * 0.72;
  while (y > top - size * 1.5) {
    const columns = Math.ceil((width + size * 3) / (row * 1.12));
    const step = (width + size * 3) / columns;
    for (let i = 0; i < columns; i += 1) {
      const x = -size * 1.5 + (i + 0.5) * step + (random() - 0.5) * step * 0.95;
      seeds.push([x, y + (random() - 0.5) * row * 0.95]);
    }
    y -= row;
    row *= 1.13;
  }

  /* ---------- Células ---------- */

  const round = (value) => Math.round(value * 100) / 100;
  const box = [[-size, top], [width + size, top], [width + size, bottom], [-size, bottom]];

  function cell([sx, sy]) {
    let shape = box;
    for (const [ox, oy] of seeds) {
      const dx = ox - sx;
      const dy = oy - sy;
      if ((!dx && !dy) || Math.hypot(dx, dy) > size * 6) continue;
      const limit = (ox * ox + oy * oy - sx * sx - sy * sy) / 2;
      const side = ([px, py]) => px * dx + py * dy - limit;
      const next = [];
      shape.forEach((a, i) => {
        const b = shape[(i + 1) % shape.length];
        const sa = side(a);
        const sb = side(b);
        if (sa <= 0) next.push(a);
        if ((sa < 0 && sb > 0) || (sa > 0 && sb < 0)) {
          const t = sa / (sa - sb);
          next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      });
      shape = next;
      if (shape.length < 3) return null;
    }
    const points = shape.map(([px, py]) => [round(px), round(py)]);
    const clean = points.filter((p, i) => {
      const before = points[(i + points.length - 1) % points.length];
      return p[0] !== before[0] || p[1] !== before[1];
    });
    return clean.length > 2 ? clean : null;
  }

  // Linha quebrada entre dois cantos. Sorteada pelos cantos, então sai igual nos dois vizinhos
  function jagged(a, b) {
    const flip = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
    const [p, q] = flip ? [b, a] : [a, b];
    const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const steps = Math.max(1, Math.round(length / (size * 0.1)));
    const nx = -(q[1] - p[1]) / length;
    const ny = (q[0] - p[0]) / length;
    const reach = Math.min(length * 0.16, size * 0.1);
    const bow = hash(p[0], p[1], q[0], q[1]) - 0.5;
    const points = [];
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const rough = hash(p[0], p[1], q[0], q[1], i) - 0.5;
      const offset = reach * Math.sin(Math.PI * t) * (bow * 1.5 + rough * 1.1);
      points.push([p[0] + (q[0] - p[0]) * t + nx * offset, p[1] + (q[1] - p[1]) * t + ny * offset]);
    }
    if (flip) points.reverse();
    return [a, ...points];
  }

  /* ---------- Triângulos ---------- */

  const pieces = [];

  function addPiece(outline, release, crack, thickness) {
    const count = outline.length;
    const cx = outline.reduce((sum, p) => sum + p[0], 0) / count;
    const cy = outline.reduce((sum, p) => sum + p[1], 0) / count;
    const inner = outline.reduce((least, p) => Math.min(least, Math.hypot(p[0] - cx, p[1] - cy)), Infinity);
    const seed = [random(), random(), random(), random()];
    const data = [];
    const vertex = (px, py, z, edge, nx, ny) => {
      data.push(px, py, cx, cy, ...seed, release, crack, z * thickness, edge, nx, ny);
    };
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % count];
      vertex(cx, cy, 0, inner, 0, 0);
      vertex(a[0], a[1], 0, 0, 0, 0);
      vertex(b[0], b[1], 0, 0, 0, 0);

      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (b[1] - a[1]) / length;
      const ny = -(b[0] - a[0]) / length;
      vertex(a[0], a[1], 0, -1, nx, ny);
      vertex(b[0], b[1], 0, -1, nx, ny);
      vertex(a[0], a[1], -1, -1, nx, ny);
      vertex(b[0], b[1], 0, -1, nx, ny);
      vertex(b[0], b[1], -1, -1, nx, ny);
      vertex(a[0], a[1], -1, -1, nx, ny);
    });
    pieces.push({ release, data });
  }

  seeds.forEach((seed) => {
    const corners = cell(seed);
    if (!corners) return;
    const outline = corners.flatMap((corner, i) => jagged(corner, corners[(i + 1) % corners.length]));
    const cx = corners.reduce((sum, p) => sum + p[0], 0) / corners.length;
    const cy = corners.reduce((sum, p) => sum + p[1], 0) / corners.length;

    const along = cx / width;
    const down = (cy - top) / (bottom - top); // 0 em cima, 1 embaixo
    const keep = KEEP[0] + (KEEP[1] - KEEP[0]) * wave(along);
    const order = (1 - down) / (1 - KEEP[0]);
    const timing = RELEASE[0] + (RELEASE[1] - RELEASE[0]) * order
      + (wave(along + 0.37) - 0.5) * 0.06 + (random() - 0.5) * 0.04;

    const falls = down > keep;
    const cracking = CRACK[0] + (CRACK[1] - CRACK[0]) * Math.min(1, order) + random() * 0.05;
    const crack = falls ? cracking : timing - 0.12 + (keep - down) * 1.6;
    addPiece(outline, falls ? timing : 99, crack, 1);

    // Poucas lascas pequenas se soltam junto com a placa
    if (!falls) return;
    const chips = random() < 0.25 ? 1 : 0;
    for (let i = 0; i < chips; i += 1) {
      const corner = corners[Math.floor(random() * corners.length)];
      const radius = size * (0.035 + random() * 0.075);
      const sides = 4 + Math.floor(random() * 3);
      const turn = random() * 6.28;
      const chip = [];
      for (let n = 0; n < sides; n += 1) {
        const angle = turn + (n / sides) * 6.2832;
        const reach = radius * (0.6 + random() * 0.6);
        chip.push([corner[0] + Math.cos(angle) * reach, corner[1] + Math.sin(angle) * reach]);
      }
      addPiece(chip, timing + random() * 0.05, 98, 0.3);
    }
  });

  // Quem cai antes está mais longe e é desenhado primeiro
  pieces.sort((a, b) => a.release - b.release);
  const total = pieces.reduce((sum, piece) => sum + piece.data.length, 0);
  const vertices = new Float32Array(total);
  let offset = 0;
  pieces.forEach(({ data }) => {
    vertices.set(data, offset);
    offset += data.length;
  });
  return { vertices, floats: 14, count: total / 14, release: RELEASE };
};
