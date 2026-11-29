/*
  Descida das nuvens até a praia, vista de cima. É o fundo da cena do reveal.js.

  São dois desenhos, um sobre o outro:
    - praia: mar com ondas, areia, guarda-sóis e a cidade na beira, com prédios em 3D.
      Chega mais perto conforme a página rola
    - nuvens: transparentes e em baixa resolução. Crescem e passam pelos lados, como em um mergulho

  window.createDescent(praia, nuvens) devolve { resize, draw }, ou null sem WebGL 2.
  Nesse caso, aparece o degradê definido no CSS.

  Para mudar o ritmo, edite os momentos abaixo. Cada unidade equivale a uma altura de tela rolada.
*/
window.createDescent = (beachCanvas, cloudCanvas) => {
  const FALL = [0.2, 2.9];       // a praia se aproxima
  const HEIGHT = 27;             // altura inicial: quantas vezes mais longe que no final
  const DIVE = [0.2, 2.4];       // as nuvens crescem e passam pelos lados
  const INSIDE = [0.62, 1.08, 1.2, 1.6]; // dentro da nuvem: começa, fica tudo branco, abre, termina
  const LAYERS = 6;              // quantas camadas de nuvem passam pela câmera
  const CLEAR = [1.12, 2.4];     // as nuvens se abrem do centro para as bordas
  const BEACH_PIXELS = 1800000;
  const CLOUD_PIXELS = 520000;   // as nuvens são macias, então a resolução pode ser baixa

  const VERTEX = `#version 300 es
  in vec2 corner;
  out vec2 uv; // 0,0 no canto superior esquerdo
  void main() {
    uv = vec2(corner.x * 0.5 + 0.5, 0.5 - corner.y * 0.5);
    gl_Position = vec4(corner, 0.0, 1.0);
  }`;

  const COMMON = `#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 color;
  uniform vec2 shape; // largura e altura, em alturas de tela
  uniform float time;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float sum = 0.0, gain = 0.5;
    for (int i = 0; i < 5; i++) {
      sum += gain * noise(p);
      p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
      gain *= 0.5;
    }
    return sum;
  }`;

  /* ---------- Praia ---------- */

  const BEACH = `${COMMON}
  uniform float height; // 1 perto da areia
  uniform float plain;  // 1 tudo da cor de fundo dos apartamentos
  uniform float laneStart, laneEnd; // coluna por onde o título passa: sem guarda-sóis

  const vec3 SAND = vec3(0.953, 0.941, 0.914); // igual a --sand no CSS
  const vec2 SUN = vec2(-0.55, -0.62);

  // Rede de luz que o sol faz no fundo do mar raso
  float caustic(vec2 p) {
    p += 0.5 * vec2(noise(p * 0.9 + time * 0.22), noise(p * 0.9 + 8.0 - time * 0.19));
    float a = 1.0 - abs(noise(p * 1.7 + time * 0.16) * 2.0 - 1.0);
    float b = 1.0 - abs(noise(p * 2.3 + 5.0 - time * 0.20) * 2.0 - 1.0);
    return pow(a * b, 3.0);
  }

  /* ---------- Cidade ----------
     Medidas: 1 equivale a uns 20 metros. x acompanha a praia e y entra na cidade.
     Os prédios são caixas. Para cada ponto da tela, um raio sai da câmera e anda de
     terreno em terreno até bater em uma delas: é o que dá a perspectiva. */

  const float SAND_WIDTH = 1.80;
  const float FRONT = 1.16;            // do calçadão até a primeira fila de prédios
  const float FLOOR = 0.15;            // altura de um andar
  const float TALL = 30.0 * FLOOR;
  const vec2 SHADOW = vec2(0.20, 0.23); // quanto a sombra anda na tela para cada unidade de altura

  vec2 toSea;  // direção do mar na tela
  float shore;
  vec2 center; // ponto do chão embaixo da câmera

  vec2 turned(vec2 v) { return vec2(dot(v, vec2(toSea.y, -toSea.x)), -dot(v, toSea)); }

  // Terreno ou rua em que o ponto está: começo, fim e número (-1 nas ruas)
  vec3 lotAt(float x, float size, float count, float street) {
    float period = size * count + street;
    float block = floor(x / period);
    float inside = x - block * period;
    if (inside >= size * count) return vec3(block * period + size * count, (block + 1.0) * period, -1.0);
    float i = floor(inside / size);
    return vec3(block * period + i * size, block * period + (i + 1.0) * size, block * count + i + 1000.0);
  }
  vec3 lotX(float x) { return lotAt(x, 1.06, 3.0, 0.52); }
  vec3 lotY(float y) { return lotAt(y, 1.28, 2.0, 0.48); }

  bool isPlaza(vec2 id) { return hash(id + 0.7) > 0.91; }

  struct Hit { float t; vec3 normal, low, high; vec2 id; bool tower; };

  void tryBox(vec3 from, vec3 inverse, vec3 low, vec3 high, vec2 id, bool tower, inout Hit hit) {
    vec3 a = (low - from) * inverse, b = (high - from) * inverse;
    vec3 first = min(a, b), last = max(a, b);
    float enter = max(max(first.x, first.y), first.z);
    float leave = min(min(last.x, last.y), last.z);
    if (enter > leave || enter < 0.0 || enter > hit.t) return;
    vec3 face = step(first.yzx, first.xyz) * step(first.zxy, first.xyz);
    hit = Hit(enter, -sign(inverse) * face, low, high, id, tower);
  }

  Hit trace(vec3 from, vec3 way, float t, float end, int most) {
    Hit hit = Hit(1e6, vec3(0.0), vec3(0.0), vec3(0.0), vec2(0.0), false);
    way += vec3(1e-5, 2e-5, 1e-5);
    vec3 inverse = 1.0 / way;
    for (int i = 0; i < most; i++) {
      vec2 p = from.xy + way.xy * (t + 0.0006);
      if (p.y < 0.0) {
        if (way.y <= 0.0) break;
        t = -from.y * inverse.y + 0.0006;
        if (t > end) break;
        continue;
      }
      vec3 lx = lotX(p.x), ly = lotY(p.y);
      vec2 id = vec2(lx.z, ly.z);
      if (lx.z > 0.0 && ly.z > 0.0 && !isPlaza(id)) {
        float base = FLOOR * (2.0 + floor(hash(id + 2.2) * 2.0));
        // Perto do mar ficam os prédios altos. Mais para dentro, há casas e prédios baixos
        float seaside = 1.0 - smoothstep(1.0, 8.5, ly.x);
        float high = hash(id + 5.1);
        float floors = mix(mix(3.0, 13.0, high * high), mix(13.0, 30.0, high), step(hash(id + 9.3), 0.22 + 0.72 * seaside));
        vec2 inset = vec2(0.17, 0.19) + vec2(0.12, 0.16) * vec2(hash(id + 3.3), hash(id + 6.4));
        tryBox(from, inverse, vec3(lx.x + 0.07, ly.x + 0.06, 0.0), vec3(lx.y - 0.07, ly.y - 0.06, base), id, false, hit);
        tryBox(from, inverse, vec3(vec2(lx.x, ly.x) + inset, 0.0), vec3(vec2(lx.y, ly.y) - inset, floor(floors) * FLOOR), id, true, hit);
        if (hit.t < end) return hit;
      }
      vec2 edge = mix(vec2(lx.x, ly.x), vec2(lx.y, ly.y), step(0.0, way.xy));
      vec2 reach = (edge - from.xy) * inverse.xy;
      t = min(reach.x, reach.y);
      if (t > end) break;
    }
    hit.t = 1e6;
    return hit;
  }

  float inShade(vec3 point) {
    vec3 sunward = vec3(-turned(SHADOW), 1.0);
    return trace(point, sunward, 0.0, TALL - point.z, 7).t < 1e5 ? 1.0 : 0.0;
  }

  float line(float x, float width, float soft) { return 1.0 - smoothstep(width - soft, width + soft, abs(x)); }

  vec3 building(vec3 p, Hit hit, float soft) {
    float pick = hash(hit.id + 4.4);
    vec3 wall = pick < 0.40 ? vec3(0.93, 0.92, 0.89) : pick < 0.58 ? vec3(0.80, 0.77, 0.72)
      : pick < 0.80 ? vec3(0.91, 0.84, 0.73) : vec3(0.66, 0.72, 0.75);
    vec2 middle = p.xy - 0.5 * (hit.low.xy + hit.high.xy);
    vec2 sides = min(p.xy - hit.low.xy, hit.high.xy - p.xy);
    float rim = min(sides.x, sides.y);

    if (hit.normal.z > 0.5) {
      vec3 roof;
      if (hit.tower) {
        roof = mix(vec3(0.60, 0.61, 0.60), vec3(0.78, 0.76, 0.72), hash(hit.id + 7.7));
        roof *= 0.94 + 0.12 * noise(p.xy * 14.0);
        // Casa de máquinas, com sombra, e equipamentos
        vec2 room = abs(middle) - vec2(0.085, 0.12);
        vec2 dark = abs(middle - turned(SHADOW) * 0.22) - vec2(0.085, 0.12);
        roof *= 1.0 - 0.34 * (1.0 - smoothstep(0.0, soft * 2.0, max(dark.x, dark.y)));
        roof = mix(vec3(0.90, 0.89, 0.86), roof, smoothstep(-soft, soft, max(room.x, room.y)));
        // Alguns têm piscina na cobertura
        if (hash(hit.id + 1.9) > 0.62) {
          vec2 pool = abs(middle + vec2(0.0, 0.5 * (hit.high.y - hit.low.y) - 0.115)) - vec2(0.13, 0.045);
          float basin = max(pool.x, pool.y);
          roof = mix(vec3(0.80, 0.68, 0.53), roof, smoothstep(0.022, 0.022 + soft, basin));
          roof = mix(vec3(0.22, 0.72, 0.78), roof, smoothstep(-soft, soft, basin));
        }
      } else {
        // Térreo: jardim, deck e piscina virados para o mar
        roof = mix(vec3(0.74, 0.71, 0.66), vec3(0.36, 0.49, 0.28), smoothstep(0.45, 0.55, noise(p.xy * 4.0 + hit.id)));
        roof *= 0.86 + 0.28 * noise(p.xy * 30.0);
        vec2 pool = abs(middle + vec2(0.18, 0.5 * (hit.high.y - hit.low.y) - 0.105)) - vec2(0.20, 0.045);
        float basin = max(pool.x, pool.y);
        roof = mix(vec3(0.84, 0.77, 0.65), roof, smoothstep(0.03, 0.03 + soft, basin));
        roof = mix(vec3(0.25, 0.75, 0.80), roof, smoothstep(-soft, soft, basin));
      }
      return mix(vec3(0.95, 0.94, 0.91), roof, smoothstep(0.016, 0.016 + soft, rim));
    }

    // Fachada: laje clara, vidro e sacadas
    float across = abs(hit.normal.x) > 0.5 ? p.y : p.x;
    float level = fract(p.z / FLOOR);
    float bay = abs(fract(across / 0.165 + pick * 3.0) - 0.5);
    float blur = clamp(soft / FLOOR * 2.5, 0.03, 0.45);
    float opening = smoothstep(0.34 - blur, 0.34 + blur, level) * (1.0 - smoothstep(0.94 - blur, 0.94 + blur, level))
      * (1.0 - smoothstep(0.40 - blur, 0.40 + blur, bay));
    float lived = hash(vec2(floor(p.z / FLOOR), floor(across / 0.165)) + hit.id);
    vec3 glass = mix(vec3(0.27, 0.41, 0.48), vec3(0.62, 0.77, 0.83), 0.25 + 0.5 * lived * smoothstep(0.0, TALL, p.z + 1.0));
    vec3 face = mix(wall, glass, opening * (pick > 0.80 ? 0.95 : 0.78));
    return face * mix(0.78, 1.0, smoothstep(0.0, 0.5, p.z));
  }

  // Copa de árvore ou coqueiro: devolve a cor e quanto cobre
  vec4 tree(vec2 p, float size, float seed, bool palm, float soft) {
    float far = length(p);
    float angle = atan(p.y, p.x) + seed * 6.28;
    float edge = palm ? size * (0.42 + 0.58 * pow(abs(cos(angle * 4.0)), 0.7)) : size * (0.84 + 0.16 * noise(vec2(angle * 2.0, seed * 9.0)));
    vec3 green = mix(vec3(0.16, 0.32, 0.17), vec3(0.45, 0.58, 0.27), clamp(0.5 - dot(p, turned(SHADOW)) / size * 2.2 + 0.4 * (noise(p * 60.0 + seed) - 0.5), 0.0, 1.0));
    return vec4(green, 1.0 - smoothstep(edge - soft, edge + soft, far));
  }

  vec3 street(vec2 p, float soft) {
    float y = p.y;
    vec3 result;
    float shadeOfTree = 0.0;
    if (y < 0.30) {
      // Calçadão com desenho em ondas
      float wave = fract((y + 0.032 * sin(p.x * 11.0)) / 0.15);
      result = mix(vec3(0.91, 0.88, 0.82), vec3(0.56, 0.52, 0.48), line(wave - 0.5, 0.24, 0.02 + soft * 6.0));
    } else if (y < 0.41) {
      result = mix(vec3(0.71, 0.38, 0.29), vec3(0.95), line(y - 0.355, 0.004, soft) * step(0.5, fract(p.x * 3.0)));
    } else if (y < 0.51) {
      result = vec3(0.36, 0.49, 0.26) * (0.85 + 0.3 * noise(p * 22.0));
    } else if (y < 1.03) {
      // Avenida e carros
      result = vec3(0.335, 0.345, 0.365) * (0.94 + 0.12 * noise(p * 12.0));
      result = mix(result, vec3(0.93), line(y - 0.77, 0.0065, soft) * smoothstep(0.45, 0.55, abs(fract(p.x * 2.2) - 0.5) * 2.0));
      result = mix(result, vec3(0.85), max(line(y - 0.54, 0.005, soft), line(y - 1.0, 0.005, soft)) * 0.8);
      float side = y < 0.77 ? 1.0 : -1.0;
      float road = p.x / 0.82 - side * time * 0.22;
      float car = hash(vec2(floor(road), side + 5.0));
      if (car > 0.45) {
        vec2 body = vec2((fract(road) - 0.5) * 0.82, y - (0.77 - side * 0.12));
        vec2 under = abs(body - vec2(0.012, -0.016)) - vec2(0.100, 0.042);
        result *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.016, max(under.x, under.y)));
        vec2 hull = abs(body) - vec2(0.088, 0.030);
        float shape_ = length(max(hull, 0.0)) - 0.012;
        vec3 paint = car > 0.86 ? vec3(0.72, 0.20, 0.17) : car > 0.72 ? vec3(0.16, 0.20, 0.25) : car > 0.60 ? vec3(0.62, 0.66, 0.70) : vec3(0.95);
        vec2 cabin = abs(body + vec2(side * 0.010, 0.0)) - vec2(0.046, 0.028);
        paint = mix(vec3(0.13, 0.17, 0.20), paint, smoothstep(-soft, soft, max(cabin.x, cabin.y)));
        cabin = abs(body + vec2(side * 0.012, 0.0)) - vec2(0.026, 0.030);
        paint = mix(paint * 0.3 + vec3(0.55), paint, smoothstep(-soft, soft, max(cabin.x, cabin.y)));
        result = mix(paint, result, smoothstep(-soft, soft, shape_));
      }
    } else if (y < FRONT) {
      result = vec3(0.78, 0.765, 0.73);
    } else {
      vec3 lx = lotX(p.x), ly = lotY(y - FRONT);
      if (lx.z < 0.0 || ly.z < 0.0) {
        // Ruas, com calçada dos dois lados e faixa no meio
        bool crossing = lx.z < 0.0 && ly.z < 0.0;
        float middle = lx.z < 0.0 ? p.x - 0.5 * (lx.x + lx.y) : y - FRONT - 0.5 * (ly.x + ly.y);
        float run = lx.z < 0.0 ? y : p.x;
        result = vec3(0.345, 0.355, 0.375) * (0.94 + 0.12 * noise(p * 12.0));
        if (!crossing) {
          result = mix(result, vec3(0.90), line(middle, 0.006, soft) * step(0.5, fract(run * 2.4)) * 0.8);
          result = mix(vec3(0.76, 0.745, 0.71), result, line(middle, 0.175, soft));
          float spot = floor(run / 0.40);
          if (hash(vec2(spot, lx.z + ly.z)) > 0.35) {
            vec2 crown = vec2((fract(run / 0.40) - 0.5) * 0.40, abs(middle) - 0.205);
            vec4 leaves = tree(crown, 0.085, hash(vec2(spot, 3.0)), false, soft);
            result = mix(result * (1.0 - 0.3 * line(length(crown - 0.02), 0.09, 0.02)), leaves.rgb, leaves.a);
          }
        }
      } else if (isPlaza(vec2(lx.z, ly.z))) {
        // Praça arborizada
        result = mix(vec3(0.38, 0.52, 0.28), vec3(0.83, 0.78, 0.68), line(abs(p.x - 0.5 * (lx.x + lx.y)) - abs(y - FRONT - 0.5 * (ly.x + ly.y)), 0.04, soft));
        vec2 grid = floor(p / 0.26);
        vec4 leaves = tree((fract(p / 0.26) - 0.5) * 0.26, 0.11 * step(0.3, hash(grid)), hash(grid + 2.0), false, soft);
        result = mix(result, leaves.rgb, leaves.a);
      } else {
        result = mix(vec3(0.70, 0.685, 0.65), vec3(0.36, 0.48, 0.28), smoothstep(0.4, 0.6, noise(p * 5.0)));
      }
      return result;
    }

    // Coqueiros ao longo da ciclovia
    float place = floor(p.x / 0.62);
    vec2 trunk = vec2((fract(p.x / 0.62) - 0.5 + (hash(vec2(place, 1.0)) - 0.5) * 0.3) * 0.62, y - 0.46);
    float size = 0.120 + 0.035 * hash(vec2(place, 2.0));
    vec2 below = trunk - turned(SHADOW) * 0.42;
    result *= 1.0 - 0.36 * tree(below, size, hash(vec2(place, 4.0)), true, 0.012).a;
    vec4 palm = tree(trunk, size, hash(vec2(place, 4.0)), true, soft);
    return mix(result, palm.rgb, palm.a);
  }

  vec3 city(vec2 q) {
    float soft = 0.0011 * height; // largura de um pixel, para suavizar os desenhos
    vec2 ground = turned(q) + vec2(0.0, shore - SAND_WIDTH - FRONT);
    vec3 from = vec3(turned(center) + vec2(0.0, shore - SAND_WIDTH - FRONT), height * 1.75);
    vec3 way = vec3(ground - from.xy, -from.z);
    vec3 sun = normalize(vec3(-turned(SHADOW), 1.0));

    Hit hit = Hit(1e6, vec3(0.0), vec3(0.0), vec3(0.0), vec2(0.0), false);
    if (ground.y > 0.0) hit = trace(from, way, max(0.0, 1.0 - TALL / from.z), 1.0, 14);

    if (hit.t < 1.0) {
      vec3 p = from + way * hit.t;
      float lit = max(dot(hit.normal, sun), 0.0);
      if (lit > 0.0) lit *= 1.0 - inShade(p + hit.normal * 0.004);
      vec3 sky = mix(vec3(0.76, 0.80, 0.84), vec3(0.60, 0.62, 0.64), hit.normal.z);
      return building(p, hit, soft) * (sky + vec3(0.56, 0.525, 0.46) * lit);
    }
    float shaded = inShade(vec3(ground, 0.001));
    return street(vec2(ground.x, ground.y + FRONT), soft) * mix(vec3(1.06, 1.04, 1.0), vec3(0.50, 0.56, 0.64), shaded);
  }

  void main() {
    bool wide = shape.x > shape.y * 0.9;
    toSea = wide ? vec2(0.60, 0.80) : vec2(0.34, 0.94); // o mar fica embaixo, à direita
    shore = wide ? 0.47 : 0.33;
    // Do alto, a câmera fica mais perto dos prédios. Na descida, ela desliza para a areia
    center = -toSea * min(0.29 * (height - 1.0), 2.4);
    vec2 q = (uv - 0.5) * shape * height + center;
    vec2 spread = q + vec2(43.37, 57.71); // longe do zero, onde o sorteio falha e forma uma linha
    float along = dot(q, vec2(toSea.y, -toSea.x));
    float near = 1.0 / height; // 1 perto, 0 longe: controla os detalhes finos

    // Distância da água: positiva no mar, negativa na areia
    float bends = (noise(vec2(along * 0.11, 3.0)) - 0.5) * 1.1 * smoothstep(1.5, 7.0, height)
      + (noise(vec2(along * 0.85 + 20.0, 1.0)) - 0.5) * 0.20
      + (noise(vec2(along * 3.1, 7.0)) - 0.5) * 0.045;
    float d = dot(q, toSea) - shore + bends;

    // A água sobe e desce na areia
    float reach = 0.055 * sin(time * 0.55 + noise(vec2(along * 0.9, time * 0.05)) * 5.0)
      + 0.030 * (noise(vec2(along * 5.0, time * 0.22)) - 0.5);
    float water = d + reach;

    /* Areia */
    float dunes = fbm(spread * 1.15 + 4.0);
    vec2 rippled = vec2(dot(q, toSea), along) * vec2(34.0, 7.0) + (dunes - 0.5) * 9.0 + 300.0;
    float ripple = noise(rippled) - noise(rippled + SUN * 0.55);
    float grain = hash(floor(spread * 620.0)) - 0.5;
    vec3 dry = mix(vec3(0.905, 0.855, 0.755), vec3(0.965, 0.935, 0.870), smoothstep(0.25, 0.75, dunes));
    dry *= 1.0 + (ripple * 0.085 + grain * 0.050) * smoothstep(0.12, 0.8, near);
    dry *= 1.0 + (fbm(spread * 4.0) - 0.5) * 0.09;
    // Faixa molhada, mais escura e lisa, até onde a última onda chegou
    float wetEdge = -0.115 - 0.05 * noise(vec2(along * 2.2, 2.0));
    float wet = smoothstep(wetEdge - 0.05, wetEdge + 0.035, d);
    vec3 damp = mix(vec3(0.800, 0.730, 0.610), vec3(0.830, 0.790, 0.700), smoothstep(-0.12, 0.02, d));
    vec3 result = mix(dry, damp * (1.0 + grain * 0.02), wet);

    /* Guarda-sóis e toalhas */
    vec2 spot = vec2(along, shore - dot(q, toSea) - 0.20) / 0.46;
    vec2 cell = floor(spot);
    float chance = hash(cell + 3.7);
    if (chance > 0.42 && cell.y >= 0.0 && cell.y < 3.0) {
      vec2 from = (fract(spot) - 0.5 - (vec2(hash(cell + 1.3), hash(cell + 8.1)) - 0.5) * 0.26) * 0.46;
      vec2 local = from.x * vec2(toSea.y, -toSea.x) - from.y * toSea; // de volta aos eixos da tela
      vec2 middle = q - local;
      bool free = middle.x > laneStart && middle.x < laneEnd && abs(middle.y) < 0.9;
      float size = free ? -1.0 : 0.050 + 0.010 * hash(cell + 5.5);
      if (size > 0.0) {
      float soft = 0.0016 * height + 0.0012;
      // Toalha ao lado
      float lean = (hash(cell + 2.2) - 0.5) * 0.9;
      vec2 t = mat2(cos(lean), -sin(lean), sin(lean), cos(lean)) * (local - vec2(0.086, -0.020));
      float towel = max(abs(t.x) - 0.016, abs(t.y) - 0.040);
      result *= 1.0 - 0.26 * (1.0 - smoothstep(0.0, 0.010, towel - 0.002));
      vec3 cloth = mix(vec3(0.16, 0.42, 0.44), vec3(0.86, 0.52, 0.36), step(0.5, hash(cell + 6.6)));
      cloth = mix(cloth, vec3(0.97, 0.95, 0.90), smoothstep(0.42, 0.58, abs(fract(t.y * 58.0) - 0.5) * 2.0) * 0.8);
      result = mix(result, cloth, 1.0 - smoothstep(-soft, soft, towel));
      // Sombra e lona com gomos
      float shade = length(local - vec2(0.030, 0.034)) - size;
      result *= 1.0 - 0.40 * (1.0 - smoothstep(-0.012, 0.014, shade));
      float angle = atan(local.y, local.x) + hash(cell) * 6.28;
      float far = length(local);
      float round = far - size * (0.965 + 0.035 * abs(cos(angle * 4.0)));
      float slice = smoothstep(-0.10, 0.10, sin(angle * 4.0));
      vec3 tone = chance > 0.80 ? vec3(0.83, 0.43, 0.29) : chance > 0.61 ? vec3(0.13, 0.40, 0.42) : vec3(0.90, 0.74, 0.46);
      vec3 canvas = mix(tone, vec3(0.985, 0.97, 0.93), slice);
      canvas *= 0.93 + 0.20 * dot(local / size, SUN) - 0.06 * smoothstep(0.75, 1.0, abs(cos(angle * 4.0)));
      canvas = mix(vec3(0.99, 0.97, 0.92), canvas, smoothstep(0.003, 0.007, far));
      result = mix(result, canvas, 1.0 - smoothstep(-soft, soft, round));
      }
    }

    /* Cidade atrás da areia. Dois pontos por pixel, para as quinas dos prédios ficarem lisas */
    float inland = shore - dot(q, toSea) - SAND_WIDTH;
    if (inland > 0.0) {
      vec2 half_pixel = 0.25 * height * fwidth(uv) * shape;
      result = 0.5 * (city(q + half_pixel * vec2(1.0, -0.6)) + city(q + half_pixel * vec2(-1.0, 0.6)));
    } else {
      result *= 1.0 - 0.28 * smoothstep(-0.07, 0.0, inland); // degrau do calçadão
    }

    /* Mar */
    if (water > -0.03) {
      float depth = max(water + (fbm(spread * 0.9 + 12.0) - 0.5) * 0.35 * smoothstep(0.1, 0.8, water), 0.0);
      vec3 sea = mix(vec3(0.60, 0.845, 0.815), vec3(0.235, 0.665, 0.690), smoothstep(0.0, 0.50, depth));
      sea = mix(sea, vec3(0.075, 0.440, 0.555), smoothstep(0.35, 1.9, depth));
      sea = mix(sea, vec3(0.055, 0.300, 0.430), smoothstep(1.6, 8.0, depth));
      sea += vec3(0.75, 0.95, 0.85) * caustic(spread * 5.5) * 0.34 * near * (1.0 - smoothstep(0.15, 1.1, depth));
      float swell = noise(vec2(dot(q, toSea) * 8.0 + time * 0.45, along * 1.7 + time * 0.1))
                  - noise(vec2(dot(q, toSea) * 8.0 + time * 0.45 + 0.5, along * 1.7 + time * 0.1 + 0.1));
      sea *= 1.0 + swell * 0.13 * smoothstep(0.05, 0.6, near) * smoothstep(0.05, 0.5, depth);
      float clear = smoothstep(-0.004, 0.30, water);
      result = mix(result, sea, (0.20 + 0.80 * clear) * smoothstep(-0.004, 0.004 * height, water));

      // Espuma rendada
      vec2 f = vec2(dot(q, toSea) * 1.15, along);
      vec2 bend = vec2(noise(f * 6.0 + time * 0.10), noise(f * 6.0 + 4.0 - time * 0.08)) - 0.5;
      float net = abs(noise(f * 23.0 + bend * 3.0) - 0.5) * 2.0;
      float fine = abs(noise(f * 54.0 + bend * 5.0) - 0.5) * 2.0;
      float bubbles = noise(f * 95.0 + bend * 6.0);
      float lace = (1.0 - smoothstep(0.02, 0.40, min(net * 1.15, fine))) * (0.45 + 0.75 * bubbles);
      float foam = 0.0;

      // Ondas que vêm do mar, quebram e somem na areia
      for (int i = 0; i < 4; i++) {
        float turn = time * 0.045 + float(i) / 4.0;
        float age = fract(turn);
        float seed = floor(turn) * 1.7 + float(i) * 5.3;
        float line = mix(0.92, 0.0, age) + (noise(vec2(along * 1.25 + seed, seed)) - 0.5) * 0.15
          + (noise(vec2(along * 6.0, seed + time * 0.1)) - 0.5) * 0.028;
        float behind = water - line;
        float power = smoothstep(0.06, 0.42, age) * (1.0 - smoothstep(0.86, 1.0, age))
          * smoothstep(0.22, 0.55, noise(vec2(along * 0.75 - seed, seed + 2.0)) + 0.35 * age);
        // Face escura da onda, logo à frente da crista
        result *= 1.0 - 0.17 * exp(-pow((behind + 0.022) / 0.020, 2.0)) * power * near;
        float crest = smoothstep(-0.004 * height, 0.004, behind) * exp(-max(behind, 0.0) * 46.0);
        float trail = smoothstep(0.0, 0.012, behind) * exp(-max(behind, 0.0) * mix(9.0, 5.5, age));
        foam = max(foam, power * max(crest * (0.72 + 0.28 * lace), trail * lace * 0.80));
      }
      // Borda da água na areia
      foam = max(foam, exp(-abs(water - 0.004) * mix(150.0, 60.0, smoothstep(1.0, 5.0, height))) * 0.85);
      foam = max(foam, lace * (1.0 - smoothstep(0.0, 0.085, water)) * smoothstep(0.0, 0.01, water)
        * smoothstep(0.35, 0.75, noise(vec2(along * 3.4, d * 5.0 - time * 0.1))) * 0.75);
      // De longe, as ondas viram riscos brancos perto da areia
      float streaks = smoothstep(0.60, 0.80, noise(vec2(d * 5.0 - time * 0.12, along * 0.9))) * smoothstep(0.0, 0.2, d) * (1.0 - smoothstep(0.5, 1.5, d));
      foam = max(foam, streaks * smoothstep(1.5, 5.0, height) * 0.55 * smoothstep(0.35, 0.75, fbm(f * 5.0 + 3.0)));
      result = mix(result, vec3(0.985, 0.990, 0.975), clamp(foam, 0.0, 1.0));
    }

    // Do alto, o ar deixa tudo mais azulado
    result = mix(result, vec3(0.50, 0.69, 0.765), 0.42 * smoothstep(1.4, 13.0, height));
    result = mix(result, SAND, plain);
    result += (hash(gl_FragCoord.xy) - 0.5) / 255.0; // evita faixas nos degradês
    color = vec4(result, 1.0);
  }`;

  /* ---------- Nuvens ---------- */

  const CLOUDS = `${COMMON}
  uniform float scroll;
  uniform float dive;   // quantas camadas de nuvem já passaram
  uniform float inside; // 1 dentro da nuvem: tudo branco
  uniform float clearing;

  float cloud(vec2 p) {
    vec2 bend = vec2(fbm(p + time * 0.012), fbm(p + vec2(5.2, 1.3) - time * 0.010));
    return fbm(p + bend * 1.5);
  }

  void main() {
    vec2 r = (uv - vec2(0.5, 0.47)) * shape;
    float edge = length(r / max(shape, vec2(0.75))) * 2.0; // 0 no centro, perto de 1 nas bordas
    vec4 result = vec4(0.0);

    // Camadas em fila: cada uma nasce pequena, cresce, passa pela câmera e dá lugar a outra
    for (int i = 0; i < 3; i++) {
      float n = float(i);
      float close = (n + fract(dive)) / 3.0;        // 0 longe, 1 passando pela câmera
      float id = n - floor(dive);
      float zoom = 2.5 * exp(-close * 1.9);
      float shown = smoothstep(0.0, 0.22, close) * (1.0 - smoothstep(0.74, 1.0, close));
      vec2 p = r * zoom + vec2(1.7 + id * 9.1 + time * 0.010, 3.4 + id * 4.7 + scroll * 0.22);
      float body = cloud(p);
      float light = clamp(0.50 + (body - cloud(p + vec2(-0.16, -0.20))) * 2.2, 0.0, 1.0);
      float cover = 0.50 - 0.46 * inside
        + clearing * (0.62 - 0.52 * edge) + pow(clearing, 4.0) * 0.6;
      float alpha = smoothstep(cover, cover + 0.25, body) * 0.94 * shown;
      vec3 tone = mix(mix(vec3(0.69, 0.77, 0.81), vec3(0.86, 0.90, 0.91), inside), vec3(1.0, 0.994, 0.975), light);
      result = vec4(tone * alpha + result.rgb * (1.0 - alpha), alpha + result.a * (1.0 - alpha));
    }

    float white = inside * inside;
    result = mix(result, vec4(0.965, 0.972, 0.966, 1.0), white * 0.85);
    color = result;
  }`;

  /* ---------- WebGL ---------- */

  function layer(canvas, fragment, names, pixels, alpha) {
    const gl = canvas.getContext('webgl2', { alpha, antialias: false, depth: false });
    if (!gl) throw new Error('sem WebGL 2');
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]].forEach(([type, code]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    });
    gl.bindAttribLocation(program, 0, 'corner');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const at = {};
    ['shape', 'time', ...names].forEach((name) => { at[name] = gl.getUniformLocation(program, name); });
    let lost = false;
    canvas.addEventListener('webglcontextlost', () => {
      lost = true;
      canvas.remove();
    });

    return {
      resize(width, height, lane, quality) {
        const ratio = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(pixels / (width * height))) * quality;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(at.shape, width / height, 1);
        gl.uniform1f(at.laneStart, (lane.left - width / 2) / height - 0.10);
        gl.uniform1f(at.laneEnd, (lane.right - width / 2) / height + 0.08);
      },
      draw(values) {
        canvas.style.visibility = values ? 'visible' : 'hidden';
        if (!values || lost) return;
        Object.entries(values).forEach(([name, value]) => gl.uniform1f(at[name], value));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  }

  let beach;
  let clouds;
  try {
    beach = layer(beachCanvas, BEACH, ['height', 'plain', 'laneStart', 'laneEnd'], BEACH_PIXELS, false);
    clouds = layer(cloudCanvas, CLOUDS, ['scroll', 'dive', 'inside', 'clearing'], CLOUD_PIXELS, true);
  } catch (error) {
    console.warn('Descida desativada:', error);
    return null;
  }

  const clamp = (value) => Math.min(1, Math.max(0, value));
  const between = (value, from, to) => clamp((value - from) / (to - from));
  const smooth = (t) => t * t * (3 - 2 * t);

  return {
    // lane: posição do título na tela (left e right), onde não pode haver guarda-sóis
    resize(width, height, lane, quality = 1) {
      beach.resize(width, height, lane, quality);
      clouds.resize(width, height, lane, quality);
    },
    // now: quanto a página rolou | plain: 1 quando a praia já virou a cor de fundo
    draw(now, time, plain) {
      const fall = smooth(between(now, ...FALL));
      beach.draw(plain < 1 && { time, plain, height: HEIGHT ** (1 - fall) });
      clouds.draw(now < CLEAR[1] && {
        time,
        scroll: now,
        dive: between(now, ...DIVE) ** 1.5 * LAYERS,
        inside: smooth(between(now, INSIDE[0], INSIDE[1])) * (1 - smooth(between(now, INSIDE[2], INSIDE[3]))),
        clearing: smooth(between(now, ...CLEAR)),
      });
    },
  };
};
