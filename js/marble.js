/*
  Mármore reativo da seção de fotos e da parte que quebra, logo abaixo.
  A pedra fica lisa; por onde o mouse ou o dedo passa, o relevo sobe e depois afunda de volta.

  Cada <canvas class="marble"> cobre o elemento onde está. Juntos, formam uma pedra só:
  cada um começa a desenhar no ponto em que o anterior terminou (origin), com os mesmos
  veios e o mesmo relevo, e todos seguem o mesmo ponteiro. Por isso a divisa não aparece.

  Três etapas no WebGL, em cada canvas:
    1. stone  desenha a pedra uma única vez e guarda o resultado
    2. trail  guarda o rastro do ponteiro em baixa resolução
    3. light  levanta o relevo onde há rastro e calcula luz e sombra

  O canvas com data-breaks também quebra conforme a página rola. Nele, a etapa 3 desenha
  cada pedaço (js/shards.js) com o mesmo mármore, e uma quarta etapa acende a luz de fim de tarde atrás das rachaduras.
  Isso só acontece com a classe .is-breaking em .passage, colocada pelo reveal.js.
  A frase de .passage-words é copiada para uma imagem (letters) e gravada na pedra: cada pedaço leva
  o trecho de letra que estava nele. As palavras aparecem uma a uma conforme a frase sobe na tela.

  O relevo vem de js/marble-relief.js, gerado por tools/relevo_marmore.py.
  Sem WebGL 2, as seções ficam com a cor lisa definida no CSS.
*/
(() => {
  const canvases = [...document.querySelectorAll('.marble')];
  if (!canvases.length) return;

  const RADIUS = { desktop: 190, phone: 120 }; // px. Tamanho da área revelada
  const RISE = 0.32;                           // s. Rapidez com que o relevo sobe
  const FALL = 2.3;                            // s. Tempo até afundar por completo
  const REST = 3500;                           // ms parado até economizar processamento
  const MAX_PIXELS = 2600000;                  // limite de pixels de cada canvas
  const MAX_PIXELS_BREAK = 3600000;            // o que quebra é mais alto que a tela
  const MIN_SCALE = 0.66;                      // menor tamanho do relevo, usado no celular
  const MAX_QUIET = 2;                         // áreas de texto por canvas

  // Quebra. A rolagem conta em alturas de tela, a partir do momento em que a parte que quebra chega ao topo
  const BREAK = {
    from: -0.72,       // quando surgem as primeiras rachaduras
    to: 0.58,          // quando o último pedaço termina de se soltar
    top: 0.1,          // começo e fim da faixa que racha, em alturas de tela
    bottom: 0.9,       // igual à altura de .passage.is-breaking no CSS
    size: { desktop: 250, phone: 140 },     // tamanho das placas. Grandes: pedra nobre se abrindo, não demolição
    thickness: { desktop: 90, phone: 54 },  // espessura da pedra
  };
  const FOLLOW = 0.09;                         // s. Suaviza os saltos da roda do mouse
  // Luz atrás das rachaduras, na mesma escala da quebra (0 a 1,5)
  const GLOW_IN = [0.06, 0.34];                // acende enquanto as rachaduras se abrem
  const GLOW_OUT = [0.04, 0.26];               // depois da primeira placa cair: apaga e mostra a cidade
  // Frase gravada. Quando o meio dela passa de "show" da tela (0 topo, 1 base), as palavras aparecem
  // sozinhas em "time" segundos e ficam. Abaixo de "hide", ela se apaga para aparecer de novo
  const SPELL = { show: 0.82, hide: 1.0, time: 1.3 };
  const MAX_WORDS = 8;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Shaders ---------- */

  const VERTEX = `#version 300 es
  in vec2 corner;
  out vec2 uv; // 0,0 no canto superior esquerdo
  uniform float flip;
  void main() {
    uv = corner * 0.5 + 0.5;
    if (flip > 0.5) uv.y = 1.0 - uv.y;
    gl_Position = vec4(corner, 0.0, 1.0);
  }`;

  const NOISE = `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float sum = 0.0, gain = 0.5;
    for (int i = 0; i < 6; i++) {
      sum += gain * noise(p);
      p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
      gain *= 0.5;
    }
    return sum;
  }`;

  const STONE = `#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 color;
  uniform vec2 size;
  uniform float density; // pixels da tela por pixel de CSS
  uniform float origin;  // altura, na pedra inteira, em que este canvas começa

${NOISE}
  // Veio: linha fina onde o ruído cruza o meio, aparecendo só em alguns trechos
  // Onde o ruído quase não varia, o veio viraria mancha, então ele some
  float vein(vec2 p, float width) {
    vec2 bend = vec2(fbm(p * 1.3 + 3.1), fbm(p * 1.3 + 17.7)) - 0.5;
    float value = noise(p + bend * 2.6) - 0.5;
    float change = length(vec2(dFdx(value), dFdy(value))) * density;
    return (1.0 - smoothstep(0.0, width, abs(value)))
      * smoothstep(0.42, 0.68, fbm(p * 0.8 + 41.0))
      * smoothstep(0.0012, 0.0040, change);
  }

  void main() {
    vec2 p = (uv * size + vec2(0.0, origin)) / 620.0 + vec2(11.3, 4.6); // a soma escolhe o trecho da pedra
    vec3 stone = vec3(0.815, 0.803, 0.775);
    stone *= 1.0 + (fbm(p * 1.1) - 0.5) * 0.10;
    stone *= 1.0 + (fbm(p * 7.0 + 9.0) - 0.5) * 0.055;
    vec2 q = mat2(0.82, 0.57, -0.57, 0.82) * p;
    float veins = vein(q * vec2(0.55, 1.15), 0.030) * 0.60
                + vein(q * vec2(1.10, 2.10) + 13.0, 0.022) * 0.36;
    stone = mix(stone, vec3(0.585, 0.570, 0.545), veins * 0.55);
    stone += (hash(uv * size * 2.0) - 0.5) / 170.0;
    color = vec4(stone, 1.0);
  }`;

  // r: rastro recente | g: quanto o relevo subiu
  const TRAIL = `#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 color;
  uniform sampler2D previous;
  uniform vec2 size, from, to;
  uniform float radius, press, rise, fall;
  void main() {
    vec2 state = texture(previous, uv).rg;
    vec2 p = uv * size, line = to - from;
    float along = clamp(dot(p - from, line) / max(dot(line, line), 1e-4), 0.0, 1.0);
    float reach = 1.0 - smoothstep(radius * 0.35, radius, distance(p, from + line * along));
    float brush = max(reach * press, state.r - rise * 0.45);
    float up = brush > state.g ? mix(state.g, brush, rise) : max(brush, state.g - fall);
    color = vec4(max(brush, 0.0), up, 0.0, 1.0);
  }`;

  const LIGHT = `
  precision highp float;
  in vec2 uv;
  out vec4 color;
  uniform sampler2D stone, trail, relief;
  uniform vec2 size, trailSize, tile;
  uniform float depth, scale, origin;
  uniform vec4 quiet[${MAX_QUIET}]; // áreas de texto (esquerda, topo, direita, base), onde o relevo sobe menos

  const vec3 SUN = normalize(vec3(-0.50, -0.62, 0.95));

  // Cada quadro do mosaico ocupa um quarto da imagem
  float tileAt(vec2 p, vec2 index) {
    vec2 edge = 1.0 / tile;
    return texture(relief, (clamp(p, edge, 1.0 - edge) + index) * 0.5).r;
  }
  // Leitura suave do rastro, que tem baixa resolução
  float lift(vec2 p) {
    vec2 px = 0.75 / trailSize;
    float strength = 1.0;
    for (int i = 0; i < ${MAX_QUIET}; i++) {
      vec2 away = max(max(quiet[i].xy - p * size, p * size - quiet[i].zw), 0.0);
      strength = min(strength, mix(0.36, 1.0, smoothstep(0.0, 90.0, length(away))));
    }
    return strength * 0.25 * (texture(trail, p + px * vec2(-1, -1)).g + texture(trail, p + px * vec2(1, -1)).g
                 + texture(trail, p + px * vec2(-1, 1)).g + texture(trail, p + px * vec2(1, 1)).g);
  }

  vec3 marble() {
    vec3 base = texture(stone, uv).rgb;
    float m = lift(uv);
    if (m < 0.003) return base;

    // Centralizado na largura e repetido na altura, contando desde o começo da pedra
    vec2 r = vec2((uv.x - 0.5) * size.x / (tile.x * scale) + 0.5,
                  fract((uv.y * size.y + origin) / (tile.y * scale)));
    vec2 n = (vec2(tileAt(r, vec2(0, 0)), tileAt(r, vec2(1, 0))) * 255.0 - 128.0) / 127.0;
    float h = tileAt(r, vec2(0, 1));
    float shade = tileAt(r, vec2(1, 1));
    vec2 slope = -n / sqrt(max(1.0 - dot(n, n), 0.02));

    // As partes altas rompem a pedra primeiro, e as bordas nascem macias
    float rising = smoothstep(0.0, 1.0, m);
    float line = (1.0 - rising) * 0.55;
    float emerge = smoothstep(line - 0.16, line + 0.16, h + 0.10 * rising);
    float amount = rising * mix(emerge, 1.0, rising);

    // A pedra em volta também se levanta um pouco, acompanhando o rastro
    vec2 px = 3.0 / size;
    vec2 swell = vec2(lift(uv + vec2(px.x, 0)) - lift(uv - vec2(px.x, 0)),
                      lift(uv + vec2(0, px.y)) - lift(uv - vec2(0, px.y))) / 6.0;
    vec2 total = slope * amount + swell * h * depth * scale * 0.8;

    vec3 normal = normalize(vec3(-total, 1.0));
    float lit = dot(normal, SUN) / SUN.z;
    float light = 1.0 + 0.47 * (clamp(lit, 0.0, 1.40) - 1.0);
    float shadow = mix(1.0, shade, amount * 0.92);

    // Sombras levemente quentes e um brilho discreto de pedra polida
    vec3 result = base * light * mix(vec3(0.80, 0.765, 0.72), vec3(1.0), shadow) * mix(0.70, 1.0, shadow);
    vec3 middle = normalize(SUN + vec3(0.0, 0.0, 1.0));
    float gloss = pow(max(dot(normal, middle), 0.0), 42.0) - pow(middle.z, 42.0);
    result += max(gloss, 0.0) * 0.022 * amount * shadow;

    // Toque dourado logo atrás do ponteiro, só onde há relevo
    float fresh = texture(trail, uv).r;
    float carved = smoothstep(0.02, 0.18, h) * amount;
    result *= mix(vec3(1.0), vec3(1.012, 1.0, 0.968), fresh * carved);
    return result;
  }`;

  const WHOLE = `#version 300 es
  ${LIGHT}
  void main() { color = vec4(marble(), 1.0); }`;

  /* ---------- Shaders da quebra ---------- */

  const SHARD_VERTEX = `#version 300 es
  in vec2 rest, center;
  in vec4 seed;
  in vec2 times; // quando cai, quando racha
  in vec2 shape; // profundidade (0 a -1), distância da borda (-1 nas paredes)
  in vec2 wall;  // para onde a parede aponta
  uniform vec2 size;
  uniform float progress, time, screen, thickness;
  out vec2 uv;
  out vec3 normal;
  out float edge, crack, deep, away;
  flat out float isWall; // sem interpolar: na borda suavizada, "edge" passaria do limite

  vec3 turn(vec3 v, vec3 axis, float angle) {
    float c = cos(angle), s = sin(angle);
    return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1.0 - c);
  }

  void main() {
    crack = smoothstep(times.y, times.y + 0.24, progress);
    float fall = max(progress - times.x, 0.0) * 2.2; // 2.2: as placas caem rápido, quase juntas, e liberam a cidade
    float loose = smoothstep(0.0, 0.12, fall);
    vec2 side = normalize(seed.xy - 0.5);

    // Antes de cair, o pedaço só se mexe um pouco e abre a rachadura. Solto, gira devagar e flutua
    float angle = crack * (seed.z - 0.5) * 0.09 * (0.25 + 0.75 * smoothstep(-0.16, 0.0, progress - times.x))
      + fall * mix(0.6, 2.0, seed.w) * sign(seed.z - 0.5)
      + loose * 0.10 * sin(time * 0.55 + seed.x * 6.3);
    vec3 axis = normalize(vec3(seed.x - 0.5, seed.y - 0.5, 0.30 * (seed.w - 0.5)));
    vec3 local = vec3(rest - center, shape.x * thickness);
    vec3 spun = turn(local, axis, angle);
    normal = turn(shape.y < 0.0 ? vec3(wall, 0.0) : vec3(0.0, 0.0, 1.0), axis, angle);

    vec2 move = side * crack * thickness * 0.08; // a rachadura abre o bastante para a luz passar
    move += screen * vec2((seed.x - 0.5) * 0.40 * fall, 0.10 * fall + (0.90 + 0.50 * seed.y) * fall * fall);
    move += loose * 7.0 * vec2(sin(time * 0.50 + seed.y * 6.3), cos(time * 0.42 + seed.z * 6.3));

    // Solto, a placa cai e se afasta em direção à cidade: encolhe devagar e se aproxima um pouco de um ponto abaixo dela
    float distant = fall * (2.4 + 1.8 * seed.z);
    float reduce = 1.0 / (1.0 + distant);
    vec2 vanish = vec2(mix(center.x, size.x * 0.5, 0.5), center.y + screen * 0.5);
    vec2 middle = vanish + (center + move - vanish) * mix(1.0, reduce, 0.4);
    // A pedra é vista um pouco de baixo: a espessura aparece na borda inferior
    vec2 place = middle + spun.xy * reduce;
    place.y -= spun.z * 0.62 * reduce;

    uv = rest / size;
    edge = shape.y;
    deep = -shape.x;
    away = 1.0 - reduce; // 0 no lugar, perto de 1 quando está bem longe
    float layer = (distant * screen - spun.z) / (screen * 4.0);
    isWall = shape.y < 0.0 ? 1.0 : 0.0;
    layer += isWall * 0.0012; // as paredes ficam logo atrás das faces
    if (times.y > 97.0 && times.y < 98.5 && fall <= 0.0) layer = 3.0; // lascas: só existem depois da quebra
    gl_Position = vec4(place.x / size.x * 2.0 - 1.0, 1.0 - place.y / size.y * 2.0, layer > 2.0 ? layer : clamp(layer, -0.9, 0.99), 1.0);
  }`;

  const SHARD = `#version 300 es
  ${LIGHT}
  in vec3 normal;
  in float edge, crack, deep, away;
  flat in float isWall;
  uniform float unit; // espessura da pedra, em pixels
  uniform float glow; // luz de fim de tarde atrás das rachaduras, de 0 a 1
  // Frase: r letra, g número da palavra (1 a 8, de 16 em 16), b letra borrada, que dá a forma do corte
  uniform sampler2D letters;
  uniform vec4 wordsBox;               // esquerda, topo, largura, altura, em pixels de CSS
  uniform float wordsShow[${MAX_WORDS}]; // quanto cada palavra já apareceu, de 0 a 1
  ${NOISE}
  const vec3 WARM = vec3(1.0, 0.82, 0.56);
  const vec3 PAINT = vec3(0.075, 0.135, 0.14); // a cor do fundo da abertura, um pouco aberta pela pedra

  // Letras gravadas e pintadas. Tudo acontece dentro da letra, para a borda ficar nítida:
  // a tinta é escura e lisa, e só a borda voltada para a luz ganha um fio claro
  vec3 engrave(vec3 base) {
    vec2 local = (uv * size - wordsBox.xy) / wordsBox.zw;
    if (any(lessThan(local, vec2(0.0))) || any(greaterThan(local, vec2(1.0)))) return base;
    vec2 cells = vec2(textureSize(letters, 0));
    int word = int(texelFetch(letters, ivec2(local * cells), 0).g * 255.0 / 16.0 + 0.5) - 1;
    if (word < 0) return base;
    float show = wordsShow[min(word, ${MAX_WORDS - 1})];
    if (show <= 0.0) return base;

    vec2 px = 1.5 / cells;
    vec4 mark = texture(letters, local);
    vec2 slope = vec2(texture(letters, local + vec2(px.x, 0.0)).b - texture(letters, local - vec2(px.x, 0.0)).b,
                      texture(letters, local + vec2(0.0, px.y)).b - texture(letters, local - vec2(0.0, px.y)).b);
    vec3 cut = normalize(vec3(slope * 9.0, 1.0));
    float edge = clamp(dot(cut, SUN) / SUN.z - 1.0, 0.0, 0.6);
    float ink = mark.r * smoothstep(0.0, 1.0, show);
    return mix(base, PAINT * (1.0 + edge * 1.1), ink);
  }

  void main() {
    float lit = max(dot(normalize(normal), SUN), 0.0) / SUN.z;
    vec3 result;
    if (isWall > 0.5) {
      // Parede: pedra recém-partida, áspera, mais escura embaixo
      vec2 p = uv * size;
      float grain = fbm(vec2(p.x + p.y * 0.35, deep * unit * 1.8 + p.y * 0.4) / (unit * 0.34));
      float flakes = noise(vec2(p.x * 0.5 + p.y * 0.3, deep * unit) / (unit * 0.05));
      result = vec3(0.845, 0.825, 0.785) * (0.66 + 0.24 * lit) * (0.72 + 0.56 * grain) * (0.90 + 0.20 * flakes);
      result *= mix(vec3(1.12), vec3(0.70, 0.735, 0.76), smoothstep(0.0, 1.0, deep)); // a base reflete o céu
      result += 0.13 * (1.0 - smoothstep(0.0, 0.09, deep));
      result += WARM * glow * 0.45 * smoothstep(0.2, 1.0, deep); // a luz bate no fundo da parede
    } else {
      result = engrave(marble()) * mix(1.0, 0.45 + 0.55 * min(lit, 1.5), min(1.0, crack * 0.6 + away * 4.0));
      // Quina lascada: clara de um lado, escura do outro, e a linha da rachadura
      vec2 inward = vec2(dFdx(edge), -dFdy(edge));
      inward /= max(length(inward), 1e-4);
      float bevel = (1.0 - smoothstep(0.0, unit * 0.07, edge)) * crack;
      result *= 1.0 + bevel * (0.10 - 0.32 * dot(inward, SUN.xy));
      // A rachadura escura acende com a luz que vem de trás, e um brilho leve se espalha pela borda
      float line = 1.0 - smoothstep(0.35, 1.5, max(edge, 0.0) / (0.35 + crack));
      result = mix(result, mix(vec3(0.33, 0.315, 0.29), WARM * 1.08, glow), line * crack * 0.85);
      result += WARM * 0.22 * glow * crack * (1.0 - smoothstep(0.0, unit * 0.22, max(edge, 0.0)));
    }

    // Longe, a placa ganha uma sombra leve e só some quando já está pequena. Sem clarear nem ficar transparente antes
    result *= mix(vec3(1.0), vec3(0.74, 0.72, 0.69), smoothstep(0.2, 0.8, away));
    float alpha = (1.0 - smoothstep(0.62, 0.78, away)) * smoothstep(0.0, 90.0, gl_FragCoord.y);
    color = vec4(result, 1.0) * alpha;
  }`;

  // Luz de fim de tarde atrás da pedra. Fica embaixo das placas e só aparece pelas rachaduras.
  // Quando as placas caem, ela se apaga e revela a cidade
  const GLOW = `#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 color;
  uniform vec2 size;
  uniform float top, bottom, strength, time;
  ${NOISE}
  void main() {
    vec2 q = uv * size;
    float band = smoothstep(top - 20.0, top + 80.0, q.y) * (1.0 - smoothstep(bottom, bottom + 160.0, q.y));
    float shift = fbm(q / 320.0 + vec2(time * 0.025, 0.0));
    vec3 light = mix(vec3(1.0, 0.74, 0.44), vec3(1.0, 0.95, 0.84), shift);
    color = vec4(light, 1.0) * band * strength;
  }`;

  const LIGHT_UNIFORMS = ['stone', 'trail', 'relief', 'size', 'trailSize', 'tile', 'depth', 'scale', 'origin', 'quiet'];

  /* ---------- Uma parte da pedra ---------- */

  function createSurface(canvas) {
    const host = canvas.parentElement;
    const section = canvas.closest('.gallery, .passage');
    const breaks = canvas.hasAttribute('data-breaks') && section.classList.contains('is-breaking');
    const view = {};
    const surface = { canvas, host, visible: false, brush: null, breaks };
    let gl, programs, stone, trails, relief, plane, shards, letters;
    let current = 0;
    let broken = null; // andamento da quebra: 0 inteira, 1 terminada
    let spelled = null; // andamento da frase: 0 sem palavras, 1 completa
    let clock = 0;
    const words = breaks ? section.querySelector('.passage-words') : null;
    const shown = new Float32Array(MAX_WORDS);

    function program(source, names, vertex = VERTEX) {
      const item = gl.createProgram();
      [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, source]].forEach(([type, code]) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, code);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(item, shader);
      });
      (vertex === VERTEX ? ['corner'] : ['rest', 'center', 'seed', 'times', 'shape', 'wall'])
        .forEach((name, i) => gl.bindAttribLocation(item, i, name));
      gl.linkProgram(item);
      if (!gl.getProgramParameter(item, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(item));
      const at = {};
      ['flip', ...names].forEach((name) => { at[name] = gl.getUniformLocation(item, name); });
      return { item, at };
    }

    function texture() {
      const item = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, item);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return item;
    }

    function target([internal, format, type]) {
      const item = { texture: texture(), frame: gl.createFramebuffer() };
      item.resize = (width, height) => {
        gl.bindTexture(gl.TEXTURE_2D, item.texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, format, type, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, item.frame);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, item.texture, 0);
        gl.viewport(0, 0, width, height);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
      };
      return item;
    }

    function pass(shader, frame, width, height, setUniforms) {
      gl.bindVertexArray(plane);
      gl.useProgram(shader.item);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.viewport(0, 0, width, height);
      gl.uniform1f(shader.at.flip, frame ? 0 : 1);
      setUniforms(shader.at);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function bind(unit, item, location) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, item);
      gl.uniform1i(location, unit);
    }

    surface.setup = (image) => {
      gl = canvas.getContext('webgl2', { alpha: breaks, antialias: breaks, depth: breaks });
      if (!gl) return false;

      // Precisão de 16 bits para o relevo afundar sem degraus. Sem ela, usa 8 bits
      const precise = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
      const trailFormat = precise
        ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT]
        : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];

      programs = {
        stone: program(STONE, ['size', 'density', 'origin']),
        trail: program(TRAIL, ['previous', 'size', 'from', 'to', 'radius', 'press', 'rise', 'fall']),
        light: breaks
          ? program(SHARD, [...LIGHT_UNIFORMS, 'progress', 'time', 'screen', 'thickness', 'unit', 'glow', 'letters', 'wordsBox', 'wordsShow'], SHARD_VERTEX)
          : program(WHOLE, LIGHT_UNIFORMS),
        glow: breaks && program(GLOW, ['size', 'top', 'bottom', 'strength', 'time']),
      };

      // Um triângulo que cobre a tela toda
      plane = gl.createVertexArray();
      gl.bindVertexArray(plane);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      if (breaks) {
        shards = { array: gl.createVertexArray(), buffer: gl.createBuffer(), count: 0 };
        gl.bindVertexArray(shards.array);
        gl.bindBuffer(gl.ARRAY_BUFFER, shards.buffer);
        let offset = 0;
        [2, 2, 4, 2, 2, 2].forEach((floats, i) => {
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i, floats, gl.FLOAT, false, 14 * 4, offset * 4);
          offset += floats;
        });
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }

      // O mosaico é cinza, então basta um canal: ocupa um quarto da memória
      relief = texture();
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image);

      stone = target([gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]);
      trails = [target(trailFormat), target(trailFormat)];
      if (breaks) {
        letters = texture();
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      }
      surface.ready = true;
      return true;
    };

    // Área ocupada pelas letras, e não pela caixa inteira do elemento
    function textArea(element, box) {
      const area = [Infinity, Infinity, -Infinity, -Infinity];
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      while (walker.nextNode()) {
        if (!walker.currentNode.data.trim()) continue;
        range.selectNodeContents(walker.currentNode);
        [...range.getClientRects()].forEach((line) => {
          area[0] = Math.min(area[0], line.left - box.left);
          area[1] = Math.min(area[1], line.top - box.top);
          area[2] = Math.max(area[2], line.right - box.left);
          area[3] = Math.max(area[3], line.bottom - box.top);
        });
      }
      return area;
    }

    // Copia a frase para a imagem letters, com cada letra no mesmo lugar em que o HTML a coloca
    function drawLetters(box, ratio) {
      const spans = [...words.querySelectorAll('[data-word]')].slice(0, MAX_WORDS);
      const area = words.getBoundingClientRect();
      const style = getComputedStyle(words);
      const size = parseFloat(style.fontSize);
      const pad = Math.ceil(size * 0.3);
      const left = area.left - box.left - pad;
      const top = area.top - box.top - pad;
      const width = area.width + pad * 2;
      const height = area.height + pad * 2;
      const paper = document.createElement('canvas');
      paper.width = Math.ceil(width * ratio);
      paper.height = Math.ceil(height * ratio);
      const ink = paper.getContext('2d');
      ink.fillStyle = '#000';
      ink.fillRect(0, 0, paper.width, paper.height);
      ink.scale(ratio, ratio);

      // A linha de base é a mesma para as duas fontes: é ela que separa as linhas da frase
      const range = document.createRange();
      const lines = spans.map((span) => {
        const look = getComputedStyle(span);
        ink.font = `${look.fontStyle} ${look.fontWeight} ${look.fontSize} ${look.fontFamily}`;
        const descent = ink.measureText('Hg').fontBoundingBoxDescent;
        const rect = span.getBoundingClientRect();
        return { span, look, descent, rect, line: Math.round(rect.bottom - descent) };
      });

      // Verde: a área de cada palavra, até o meio do espaço que a separa das vizinhas na mesma linha.
      // Na altura, uma faixa do tamanho da entrelinha, para não invadir a linha de cima
      lines.forEach(({ rect, line }, i) => {
        const before = lines[i - 1] && lines[i - 1].line === line ? (lines[i - 1].rect.right + rect.left) / 2 : rect.left - size * 0.4;
        const after = lines[i + 1] && lines[i + 1].line === line ? (rect.right + lines[i + 1].rect.left) / 2 : rect.right + size * 0.4;
        ink.fillStyle = `rgb(0 ${(i + 1) * 16} 0)`;
        ink.fillRect(before - area.left + pad, line - size * 0.84 - area.top + pad, after - before, size * 1.06);
      });

      // Vermelho: as letras. Azul: as mesmas letras borradas, desenhadas pela sombra de uma cópia fora da imagem
      ink.globalCompositeOperation = 'lighter';
      const blur = size * 0.025;
      lines.forEach(({ span, look, descent }) => {
        ink.font = `${look.fontStyle} ${look.fontWeight} ${look.fontSize} ${look.fontFamily}`;
        const upper = look.textTransform === 'uppercase';
        const text = span.firstChild;
        for (let i = 0; i < text.length; i++) {
          range.setStart(text, i);
          range.setEnd(text, i + 1);
          const rect = range.getBoundingClientRect();
          const letter = upper ? text.data[i].toLocaleUpperCase('pt-BR') : text.data[i];
          const x = rect.left - area.left + pad;
          const y = rect.bottom - area.top + pad - descent;
          ink.fillStyle = 'rgb(255 0 0)';
          ink.fillText(letter, x, y);
          ink.save();
          ink.shadowColor = 'rgb(0 0 255)';
          ink.shadowBlur = blur * 2 * ratio;
          ink.shadowOffsetX = 100000 * ratio;
          ink.fillStyle = '#000';
          ink.fillText(letter, x - 100000, y);
          ink.restore();
        }
      });

      gl.bindTexture(gl.TEXTURE_2D, letters);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, paper);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      view.words = [left, top, width, height];
      view.count = spans.length;
    }

    // Muda quando as fontes chegam ou a frase quebra a linha em outro lugar
    function wordsLayout() {
      if (!words) return '';
      return [...words.querySelectorAll('[data-word]')].map((span) => {
        const rect = span.getBoundingClientRect();
        return `${Math.round(rect.width)}x${Math.round(rect.height)}`;
      }).join() + document.fonts.status;
    }

    surface.measure = (origin) => {
      const box = host.getBoundingClientRect();
      const { width, height } = box;
      if (!surface.ready || !width || !height) return;
      const layout = wordsLayout();
      if (width === view.width && height === view.height && origin === view.origin && layout === view.layout) return;
      view.layout = layout;

      const tile = window.MARBLE_RELIEF;
      const most = breaks ? MAX_PIXELS_BREAK : MAX_PIXELS;
      const ratio = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(most / (width * height)));
      Object.assign(view, {
        width,
        height,
        origin,
        pixelWidth: Math.round(width * ratio),
        pixelHeight: Math.round(height * ratio),
        trailWidth: Math.ceil(width / 5),
        trailHeight: Math.ceil(height / 5),
        radius: width <= 760 ? RADIUS.phone : RADIUS.desktop * Math.min(1, Math.max(0.75, width / 1600)),
        // Só depende da largura, para ser igual em todos os canvas
        scale: Math.max(width / tile.width, MIN_SCALE),
      });

      // Sem texto, a área fica longe da tela e não muda nada
      const areas = [...section.querySelectorAll('[data-quiet]')].map((element) => textArea(element, box));
      while (areas.length < MAX_QUIET) areas.push([-9999, -9999, -9998, -9998]);
      view.quiet = new Float32Array(areas.slice(0, MAX_QUIET).flat());

      canvas.width = view.pixelWidth;
      canvas.height = view.pixelHeight;
      stone.resize(view.pixelWidth, view.pixelHeight);
      trails.forEach((item) => item.resize(view.trailWidth, view.trailHeight));

      pass(programs.stone, stone.frame, view.pixelWidth, view.pixelHeight, (at) => {
        gl.uniform2f(at.size, width, height);
        gl.uniform1f(at.density, ratio);
        gl.uniform1f(at.origin, origin);
      });
      if (breaks) buildShards();
      if (words) drawLetters(box, ratio);
      render();
      if (canvas.classList.contains('is-ready')) return;
      canvas.classList.add('is-ready');
      // Com a pedra desenhada, o fundo liso da seção sai: o céu aparece pela quebra
      if (breaks) setTimeout(() => section.classList.toggle('is-stone', surface.ready), 700);
    };

    /* ---------- Quebra ---------- */

    function buildShards() {
      const phone = view.width <= 760;
      const screen = section.offsetHeight / BREAK.bottom;
      const size = phone ? BREAK.size.phone : BREAK.size.desktop * Math.min(1.25, Math.max(0.75, view.width / 1600));
      const thickness = phone ? BREAK.thickness.phone : BREAK.thickness.desktop;
      const top = screen * BREAK.top;
      const bottom = screen * BREAK.bottom;
      const mesh = window.stoneShards({ width: view.width, top, bottom, size });

      // A parte de cima nunca quebra: um retângulo que passa um pouco por baixo dos primeiros pedaços
      const solid = [];
      [[0, -4], [1, -4], [0, top + size * 0.16], [1, -4], [1, top + size * 0.16], [0, top + size * 0.16]].forEach(([x, y]) => {
        solid.push(x * view.width, y, x * view.width, y, 0.4, 0.4, 0.5, 0.5, 99, 99, 0, 999, 0, 0);
      });

      const vertices = new Float32Array(mesh.vertices.length + solid.length);
      vertices.set(mesh.vertices);
      vertices.set(solid, mesh.vertices.length);
      gl.bindBuffer(gl.ARRAY_BUFFER, shards.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      shards.count = vertices.length / mesh.floats;
      Object.assign(view, { screen, top, bottom, thickness, release: mesh.release });
      broken = null;
    }

    function stepBreak(dt) {
      clock += dt;
      const scrolled = -section.getBoundingClientRect().top / view.screen;
      const goal = Math.min(1.5, Math.max(0, (scrolled - BREAK.from) / (BREAK.to - BREAK.from)));
      if (broken === null) broken = goal;
      broken += (goal - broken) * (1 - Math.exp(-dt / FOLLOW));
      if (Math.abs(goal - broken) < 0.0005) broken = goal;
      // Durante a quebra, os pedaços flutuam e a luz se move mesmo sem rolar
      surface.alive = broken !== goal || (broken > 0.03 && scrolled < BREAK.bottom + 0.6);
      if (words) spell(dt);
    }

    // As palavras aparecem uma a uma, no próprio ritmo: parar de rolar nunca deixa uma palavra pela metade
    function spell(dt) {
      const [, top, , height] = view.words;
      const middle = (host.getBoundingClientRect().top + top + height / 2) / innerHeight;
      if (spelled === null) spelled = middle < SPELL.show ? 1 : 0; // chegou pelo link ou recarregou ali
      const goal = middle < SPELL.show ? 1 : middle > SPELL.hide ? 0 : Math.round(spelled);
      spelled = goal > spelled ? Math.min(goal, spelled + dt / SPELL.time) : Math.max(goal, spelled - dt / 0.4);
      if (spelled !== goal) surface.alive = true;
      const gap = 0.55 / Math.max(1, view.count - 1);
      for (let i = 0; i < MAX_WORDS; i++) {
        const t = Math.min(1, Math.max(0, (spelled - i * gap) / 0.45));
        shown[i] = t * t * (3 - 2 * t);
      }
    }

    function drawShards() {
      const now = broken || 0;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, view.pixelWidth, view.pixelHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);

      // Primeiro tempo: as rachaduras se abrem e a luz acende. Segundo: as placas caem juntas e ela se apaga
      const [start] = view.release;
      const glow = Math.min(1, Math.max(0, (now - GLOW_IN[0]) / (GLOW_IN[1] - GLOW_IN[0])))
        * (1 - Math.min(1, Math.max(0, (now - start - GLOW_OUT[0]) / (GLOW_OUT[1] - GLOW_OUT[0]))));
      if (glow > 0) {
        pass(programs.glow, null, view.pixelWidth, view.pixelHeight, (at) => {
          gl.uniform2f(at.size, view.width, view.height);
          gl.uniform1f(at.top, view.top);
          gl.uniform1f(at.bottom, view.bottom);
          gl.uniform1f(at.strength, glow * 0.92);
          gl.uniform1f(at.time, clock);
        });
      }
      gl.enable(gl.DEPTH_TEST);

      gl.useProgram(programs.light.item);
      gl.bindVertexArray(shards.array);
      lightUniforms(programs.light.at);
      bind(3, letters, programs.light.at.letters);
      if (view.words) gl.uniform4f(programs.light.at.wordsBox, ...view.words);
      else gl.uniform4f(programs.light.at.wordsBox, -9999, -9999, 1, 1);
      gl.uniform1fv(programs.light.at.wordsShow, shown);
      gl.uniform1f(programs.light.at.progress, now);
      gl.uniform1f(programs.light.at.time, clock);
      gl.uniform1f(programs.light.at.screen, view.screen);
      gl.uniform1f(programs.light.at.thickness, view.thickness);
      gl.uniform1f(programs.light.at.unit, view.thickness);
      gl.uniform1f(programs.light.at.glow, glow);
      gl.drawArrays(gl.TRIANGLES, 0, shards.count);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
    }

    function lightUniforms(at) {
      const tile = window.MARBLE_RELIEF;
      bind(0, stone.texture, at.stone);
      bind(1, trails[current].texture, at.trail);
      bind(2, relief, at.relief);
      gl.uniform2f(at.size, view.width, view.height);
      gl.uniform2f(at.trailSize, view.trailWidth, view.trailHeight);
      gl.uniform2f(at.tile, tile.width, tile.height);
      gl.uniform1f(at.depth, tile.depth);
      gl.uniform1f(at.scale, view.scale);
      gl.uniform1f(at.origin, view.origin);
      gl.uniform4fv(at.quiet, view.quiet);
    }

    function render() {
      if (breaks) drawShards();
      else pass(programs.light, null, view.pixelWidth, view.pixelHeight, lightUniforms);
    }

    function stepTrail(dt, from, to, press) {
      const next = 1 - current;
      pass(programs.trail, trails[next].frame, view.trailWidth, view.trailHeight, (at) => {
        bind(0, trails[current].texture, at.previous);
        gl.uniform2f(at.size, view.width, view.height);
        gl.uniform2f(at.from, from.x, from.y);
        gl.uniform2f(at.to, to.x, to.y);
        gl.uniform1f(at.radius, view.radius);
        gl.uniform1f(at.press, press);
        gl.uniform1f(at.rise, 1 - Math.exp(-dt / RISE));
        gl.uniform1f(at.fall, dt / FALL);
      });
      current = next;
    }

    surface.active = () => surface.ready && view.width && surface.visible;

    // goal: ponto da tela que o pincel persegue, com um leve atraso. Pode estar fora deste
    // canvas: é assim que o relevo atravessa a divisa
    surface.step = (dt, goal) => {
      let from = { x: 0, y: 0 };
      let to = from;
      if (goal) {
        const box = host.getBoundingClientRect();
        const point = { x: goal.x - box.left, y: goal.y - box.top };
        const { brush } = surface;
        const jumped = !brush || Math.hypot(point.x - brush.x, point.y - brush.y) > 1200;
        from = jumped ? point : brush;
        const follow = 1 - Math.exp(-dt / 0.09);
        to = { x: from.x + (point.x - from.x) * follow, y: from.y + (point.y - from.y) * follow };
      }
      surface.brush = goal ? to : null;
      stepTrail(dt, from, to, goal ? 1 : 0);
      if (breaks) stepBreak(dt);
      render();
    };

    return surface;
  }

  const surfaces = canvases.map(createSurface);
  const first = surfaces[0];

  // Cada parte começa onde a anterior termina
  function measureAll() {
    let origin = 0;
    surfaces.forEach((surface) => {
      surface.measure(origin);
      origin += surface.host.getBoundingClientRect().height;
    });
    wake();
  }

  /* ---------- Ponteiro e animação ---------- */

  let pointer = null;       // onde o mouse ou o dedo está na tela
  let running = false;
  let lastTime = 0;
  let lastActive = 0;
  let greeting = 'waiting'; // waiting | playing | done
  let greetingStart = 0;

  function wake() {
    lastActive = performance.now();
    if (running || !surfaces.some((surface) => surface.active())) return;
    running = true;
    lastTime = lastActive;
    requestAnimationFrame(frame);
  }

  // Na primeira vez que a pedra aparece, uma passada sozinha mostra que ela reage
  function greetingPoint(time) {
    const t = (time - greetingStart) / 1900;
    if (t >= 1) {
      greeting = 'done';
      return null;
    }
    const ease = t * t * (3 - 2 * t);
    const box = first.host.getBoundingClientRect();
    const phone = box.width <= 760;
    return {
      x: box.left + box.width * (phone ? 1.05 - 0.75 * ease : 1.02 - 0.34 * ease),
      y: box.top + box.height * (phone ? 0.16 : 0.12 + 0.12 * Math.sin(ease * Math.PI)),
    };
  }

  function frame(time) {
    const dt = Math.min(Math.max((time - lastTime) / 1000, 0.001), 0.05);
    lastTime = time;

    const goal = pointer || (greeting === 'playing' ? greetingPoint(time) : null);
    if (goal && !pointer) lastActive = time;

    const active = surfaces.filter((surface) => surface.active());
    active.forEach((surface) => surface.step(dt, goal));

    running = active.length > 0 && (time - lastActive < REST || active.some((surface) => surface.alive));
    if (running) requestAnimationFrame(frame);
  }

  function follow(x, y) {
    pointer = { x, y };
    greeting = 'done';
    wake();
  }

  function leave() {
    if (!pointer) return;
    pointer = null;
    wake();
  }

  function listen() {
    const onStone = (event) => event.target.closest && event.target.closest('.gallery, .passage');

    // Ouve a página inteira: passar de uma parte da pedra para a outra não interrompe o rastro
    addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      if (onStone(event)) follow(event.clientX, event.clientY);
      else leave();
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'touch') leave();
    });

    // Eventos de toque continuam chegando enquanto a página rola
    const touch = (event) => {
      if (onStone(event)) follow(event.touches[0].clientX, event.touches[0].clientY);
    };
    addEventListener('touchstart', touch, { passive: true });
    addEventListener('touchmove', touch, { passive: true });
    addEventListener('touchend', leave);
    addEventListener('touchcancel', leave);

    // Com a página rolando, o ponteiro parado passa por outro ponto da pedra
    // e a quebra acompanha a rolagem
    addEventListener('scroll', () => {
      if (pointer || surfaces.some((surface) => surface.breaks && surface.visible)) wake();
    }, { passive: true });

    const resize = new ResizeObserver(measureAll);
    surfaces.forEach((surface) => {
      resize.observe(surface.host);
      surface.canvas.addEventListener('webglcontextlost', () => {
        surface.ready = false;
        surface.host.parentElement.classList.remove('is-stone'); // volta ao fundo liso
        surface.canvas.remove();
      });
      new IntersectionObserver((entries) => {
        const entry = entries.at(-1); // o aviso mais recente
        surface.visible = entry.isIntersecting;
        if (surface.visible) wake();
      }).observe(surface.host);
    });

    new IntersectionObserver((entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (greeting !== 'waiting' || reducedMotion.matches) return;
      greeting = 'playing';
      greetingStart = performance.now();
      wake();
    }, { threshold: 0.45 }).observe(first.host);

    // As letras podem mudar de lugar quando as fontes chegam
    document.fonts.ready.then(measureAll);
  }

  /* ---------- Início ---------- */

  function start() {
    const image = new Image();
    image.onload = () => {
      surfaces.forEach((surface) => {
        try {
          surface.setup(image);
        } catch (error) {
          console.warn('Mármore desativado:', error);
          surface.canvas.remove();
        }
      });
      if (!surfaces.some((surface) => surface.ready)) return;
      measureAll();
      listen();
    };
    image.src = window.MARBLE_RELIEF.src;
  }

  // O relevo só é baixado quando alguma parte da pedra está chegando
  const loader = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    loader.disconnect();
    const script = document.createElement('script');
    script.src = 'js/marble-relief.js';
    script.onload = start;
    document.head.append(script);
  }, { rootMargin: '60% 0px' });
  surfaces.forEach((surface) => loader.observe(surface.host));
})();
