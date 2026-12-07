/*
  Mar vivo e cortinas com brisa, na foto da tela inicial.
  1. Quando a abertura termina, a luz surge no horizonte e vem até a sala.
  2. As ondas e os brilhos seguem devagar.
  3. A brisa chega logo depois. Entra pela janela aberta e passa de uma cortina para a outra.

  O mar é só luz desenhada por cima da foto, dentro do recorte de js/sea-mask.js
  (gerado por tools/mascara_mar.py). As cortinas usam um pedaço da foto e o mapa de
  js/curtains-map.js (tools/mapa_cortinas.py), que diz quanto cada ponto pode se mover.
  O recorte do mar acompanha o tecido. Assim, os brilhos nunca passam por cima dele.

  Com movimento reduzido (o CSS esconde o desenho) ou sem WebGL 2, a foto fica parada.
  Fora da tela, o desenho para.
*/
(() => {
  const canvas = document.querySelector('.hero-sea');
  const photo = document.querySelector('.hero-photo');
  const mask = window.SEA_MASK;
  const curtains = window.CURTAINS_MAP;
  if (!canvas || !photo || !mask || !curtains) return;

  const WAKE = 2400;          // ms que a luz leva do horizonte até a sala
  const SPEED = 1;            // ritmo das ondas. 0.5 é metade, 2 é o dobro
  const BREEZE = 1;           // força da brisa. 0 deixa as cortinas paradas. Acima de 1.1, o tecido pode dobrar sobre si mesmo
  const BREEZE_AT = 1.9;      // s depois que a luz começa. A brisa chega logo atrás dela
  const MAX_PIXELS = 2800000; // limite de pixels do desenho

  const root = document.documentElement;
  const media = canvas.parentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // Só desenha os retângulos com mar ou cortina. As medidas são em pixels da foto
  const VERTEX = `#version 300 es
  in vec2 point;
  out vec2 at;
  uniform vec4 view;    // parte visível da foto: x, y, largura e altura
  void main() {
    at = point;
    vec2 place = (point - view.xy) / view.zw;
    gl_Position = vec4(place.x * 2.0 - 1.0, 1.0 - place.y * 2.0, 0.0, 1.0);
  }`;

  const FRAGMENT = `#version 300 es
  precision highp float;
  in vec2 at;
  out vec4 color;
  uniform sampler2D mask;     // recorte do mar
  uniform sampler2D piece;    // pedaço da foto com as cortinas
  uniform sampler2D motion;   // vermelho: quanto se move. verde: onde há tecido
  uniform sampler2D cover;    // onde as cortinas aparecem. Mantém os móveis na frente
  uniform vec2 size;          // tamanho da foto
  uniform vec3 seaBand;       // começo e fim da faixa do mar, e o horizonte
  uniform vec2 clothBand;     // começo e fim da faixa das cortinas
  uniform float time;
  uniform float wake;         // quanto a luz já avançou, de 0 a 1
  uniform float breeze;       // s desde que a brisa começou
  uniform float force;
  uniform float soft;         // deixa o pedaço da foto tão nítido quanto a foto da página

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

  // x: deslocamento do tecido, de -1 a 1. y: quanto a dobra pega luz.
  // z: entrada da cortina. Termina antes de o movimento ficar visível
  vec3 wind() {
    vec2 p = at / size;
    float away = abs(p.x - 0.56);               // distância da cortina ao lado da janela aberta
    float t = breeze - away * 4.5;              // a brisa chega primeiro nela
    float begin = smoothstep(0.0, 3.2, t);
    if (begin <= 0.0) return vec3(0);

    float gust = 0.30 + 0.70 * smoothstep(0.15, 0.85, noise(vec2(t * 0.22, 4.0)));
    float fall = p.y * 7.0;                     // a parte de baixo do tecido se move depois
    float sway = 0.6 * sin(t * 0.95 - fall) + 0.4 * sin(t * 0.57 - fall * 0.6 + 1.3);
    float fold = p.x * 150.0 + fall * 0.5 - t * 1.25;
    float push = gust * (0.30 + 0.50 * sway + 0.20 * sin(fold));
    return vec3(vec2(push, gust * cos(fold)) * begin, smoothstep(0.0, 0.45, t));
  }

  void main() {
    vec2 clothAt = vec2(at.x / size.x, (at.y - clothBand.x) / (clothBand.y - clothBand.x));
    bool inCloth = clothAt.y > 0.0 && clothAt.y < 1.0;
    float shown = inCloth ? texture(cover, clothAt).r : 0.0;
    float loose = shown > 0.004 ? texture(motion, clothAt).r : 0.0;

    vec2 from = at;
    vec4 room = vec4(0);
    if (loose > 0.002 && breeze > 0.0 && force > 0.0) {
      vec3 air = wind();
      float shift = air.x * loose * 20.0 * force;   // 20 pixels da foto, no máximo
      from.x -= shift;
      vec2 source = vec2(from.x / size.x, clothAt.y);
      float fabric = texture(motion, source).g;
      vec3 cloth = texture(piece, source, soft).rgb;
      cloth *= 1.0 + air.y * fabric * loose * 0.11 * min(force, 1.2);
      float visible = smoothstep(0.002, 0.03, loose) * shown * air.z;
      room = vec4(cloth * visible, visible);
    }

    float seaY = (from.y - seaBand.x) / (seaBand.y - seaBand.x);
    float sea = seaY > 0.0 && seaY < 1.0 ? texture(mask, vec2(from.x / size.x, seaY)).r : 0.0;
    float depth = (at.y - seaBand.z) / (seaBand.y - seaBand.z); // 0 no horizonte, 1 perto da sala
    if (sea < 0.01 || depth <= 0.0) { color = room; return; }

    // Perto do horizonte, as ondas ficam menores e mais juntas
    float far = depth + 0.07;
    float across = (at.x / size.x - 0.5) * size.x / (seaBand.y - seaBand.x);
    vec2 water = vec2(across / pow(far, 0.55), log(far) * 9.0);

    // Ondas largas, que vêm devagar na direção da sala
    float bend = noise(water * vec2(0.7, 0.5) + vec2(time * 0.05, 0.0)) * 1.6;
    float swell = noise(vec2(water.x * 1.1 + time * 0.07, water.y * 1.5 - time * 0.42 + bend));
    float ripple = noise(vec2(water.x * 3.4 - time * 0.16, water.y * 4.2 - time * 0.85 + bend * 2.0));
    float wave = swell * 0.62 + ripple * 0.38;

    // Brilhos: onde duas ondas pequenas se encontram. Manchas de vento dizem onde há mais
    float a = noise(vec2(water.x * 8.0 + time * 0.55, water.y * 8.5 - time * 1.1));
    float b = noise(vec2(water.x * 9.5 - time * 0.70, water.y * 7.0 - time * 0.7 + 17.0));
    float patches = smoothstep(0.35, 0.8, noise(vec2(water.x * 0.45 - time * 0.08, water.y * 0.5 + time * 0.05)));
    float glint = smoothstep(0.50, 0.74, a * b) * (0.25 + 0.75 * patches);

    float near = smoothstep(0.0, 0.14, depth);
    float light = smoothstep(0.54, 0.80, wave) * 0.34 * near;
    float shade = (1.0 - smoothstep(0.20, 0.46, wave)) * 0.26 * near;
    glint *= 0.85 * smoothstep(0.0, 0.08, depth);

    // A luz chega do horizonte. A frente é um pouco mais clara
    float front = wake * 1.35;
    float lit = 1.0 - smoothstep(front - 0.35, front, depth);
    float edge = (1.0 - smoothstep(0.0, 0.22, abs(depth - front + 0.16))) * (1.0 - wake) * 0.30;

    float bright = clamp(light + glint + edge, 0.0, 0.9) * lit * sea;
    float dark = shade * lit * sea * (1.0 - bright);
    vec4 shine = vec4(vec3(1.0, 0.985, 0.94) * bright + vec3(0.02, 0.33, 0.45) * dark, bright + dark);
    color = shine + room * (1.0 - shine.a);
  }`;

  // Faixa da foto que o desenho ocupa, e os retângulos com mar ou cortina
  const [photoWidth, photoHeight] = mask.photo;
  const BAND = [Math.min(mask.band[0], curtains.band[0]), Math.max(mask.band[1], curtains.band[1])];
  const boxes = [...mask.boxes, ...curtains.boxes];

  let gl = null;
  let uniforms = null;
  let box = null;        // parte visível do mar, ou null se ele não aparece nesta tela
  let visible = false;
  let running = false;
  let failed = false;
  let lastTime = 0;
  let clock = 0;         // s
  let awake = 0;         // ms desde que a luz começou a chegar
  let slow = 0;
  let sharpness = 2;     // pontos por pixel, no máximo. Diminui se o aparelho não acompanhar
  let halfSpeed = false; // se ainda assim não acompanhar, desenha um quadro sim e outro não
  let skipped = false;

  /* ---------- WebGL ---------- */

  function build(images) {
    gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return false;

    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    });
    gl.bindAttribLocation(program, 0, 'point');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(boxes.flatMap(
      ([left, top, right, bottom]) => [left, top, right, top, left, bottom, left, bottom, right, top, right, bottom],
    )), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    uniforms = Object.fromEntries(
      ['view', 'size', 'mask', 'piece', 'motion', 'cover', 'soft', 'seaBand', 'clothBand', 'time', 'wake', 'breeze', 'force']
        .map((name) => [name, gl.getUniformLocation(program, name)]),
    );

    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); // os mapas são números, e não cores
    ['mask', 'piece', 'motion', 'cover'].forEach((name, i) => {
      const [inside, format] = name === 'mask' || name === 'cover' ? [gl.R8, gl.RED] : [gl.RGB8, gl.RGB];
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, inside, format, gl.UNSIGNED_BYTE, images[i]);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, name === 'piece' ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (name === 'piece') gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(uniforms[name], i);
    });

    gl.uniform2f(uniforms.size, photoWidth, photoHeight);
    gl.uniform3f(uniforms.seaBand, ...mask.band, mask.horizon);
    gl.uniform2f(uniforms.clothBand, ...curtains.band);
    gl.uniform1f(uniforms.force, BREEZE);
    return true;
  }

  /* ---------- Medidas ---------- */

  // Encontra a faixa das janelas na tela. Repete a conta do object-fit: cover e do object-position da foto
  function measure() {
    const width = media.clientWidth;
    const height = media.clientHeight;
    if (!gl || !width || !height) return;

    const scale = Math.max(width / photoWidth, height / photoHeight);
    const [alignX, alignY] = getComputedStyle(photo).objectPosition.split(' ').map((value) => parseFloat(value) / 100);
    // O navegador arredonda a foto para pixels inteiros da tela. Aqui também, para não haver desvio
    const pixel = 1 / (devicePixelRatio || 1);
    const snap = (value) => Math.round(value / pixel) * pixel;
    const exactLeft = (width - photoWidth * scale) * alignX;
    const exactTop = (height - photoHeight * scale) * alignY;
    const left = snap(exactLeft);
    const scaleX = (snap(exactLeft + photoWidth * scale) - left) / photoWidth;
    const photoTop = snap(exactTop);
    const scaleY = (snap(exactTop + photoHeight * scale) - photoTop) / photoHeight;

    const x = Math.max(0, left);
    const y = Math.max(0, Math.floor((photoTop + BAND[0] * scaleY) / pixel) * pixel);
    const w = Math.min(width, left + photoWidth * scaleX) - x;
    const h = Math.min(height, Math.ceil((photoTop + BAND[1] * scaleY) / pixel) * pixel) - y;
    box = w > 0 && h > 0 ? { x, y, w, h } : null;
    canvas.hidden = !box;
    if (!box) return;

    const ratio = Math.min(devicePixelRatio || 1, sharpness, Math.sqrt(MAX_PIXELS / (w * h)));
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    Object.assign(canvas.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform4f(uniforms.view, (x - left) / scaleX, (y - photoTop) / scaleY, w / scaleX, h / scaleY);
    gl.uniform1f(uniforms.soft, softness());
    draw(); // mudar o tamanho apaga o desenho
    start();
  }

  // A página pode usar a foto menor (sala-1200). O pedaço das cortinas vem sempre da maior
  function softness() {
    return photo.currentSrc.includes('sala-1200') ? -0.18 : -1.2;
  }

  /* ---------- Desenho ---------- */

  function draw() {
    const t = Math.min(1, awake / WAKE);
    gl.uniform1f(uniforms.time, clock * SPEED);
    gl.uniform1f(uniforms.wake, 1 - (1 - t) ** 3);
    gl.uniform1f(uniforms.breeze, Math.max(0, clock - BREEZE_AT));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, boxes.length * 6);
  }

  // A foto ainda se move na abertura. O movimento só começa depois que ela para
  const ready = () => gl && box && visible && !failed && !reducedMotion.matches && !root.classList.contains('intro');

  function frame(time) {
    if (!ready()) { running = false; return; }
    requestAnimationFrame(frame);
    skipped = halfSpeed && !skipped;
    if (skipped) return;
    const gap = (time - lastTime) / 1000;
    const dt = Math.max(0, Math.min(gap, 0.05));
    lastTime = time;
    clock += dt;
    awake += dt * 1000;
    draw();
    if (!halfSpeed) checkSpeed(dt);
  }

  // Vários quadros lentos seguidos: primeiro desenha com menos pontos e depois com menos quadros.
  // Nunca usa menos de um ponto por pixel, para o tecido não ficar borrado ao lado da foto
  function checkSpeed(dt) {
    slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 1);
    if (slow < 24) return;
    slow = 0;
    const now = Math.min(devicePixelRatio || 1, sharpness);
    if (now > 1) {
      sharpness = Math.max(1, now - 0.5);
      measure();
    } else {
      halfSpeed = true;
    }
  }

  function start() {
    if (running || !ready()) return;
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(frame);
  }

  canvas.addEventListener('webglcontextlost', () => {
    failed = true; // fica só a foto
    canvas.style.visibility = 'hidden';
  });

  /* ---------- Começo ---------- */

  const load = (source) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = source;
  });

  Promise.all([mask.image, curtains.photo, curtains.motion, curtains.cover].map(load)).then((images) => {
    if (!build(images)) { canvas.hidden = true; return; }
    new ResizeObserver(measure).observe(media);
    new IntersectionObserver((entries) => {
      visible = entries.at(-1).isIntersecting;
      start();
    }).observe(media);
    new MutationObserver(start).observe(root, { attributeFilter: ['class'] }); // fim da abertura
    reducedMotion.addEventListener('change', start);
    start();
  }).catch(() => { canvas.hidden = true; });
})();
