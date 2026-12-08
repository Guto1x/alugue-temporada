/*
  Galeria curva.
  Todas as fotos têm a mesma largura; a altura cresce do centro para as bordas
  numa parábola, e a foto estica junto, como uma parede curva.
  Desenhada em Canvas 2D (e não WebGL) para funcionar também com o arquivo aberto direto do disco.
  Sem JavaScript, a lista de fotos do HTML vira uma faixa com rolagem lateral.
*/
(() => {
  // Formato da faixa para cada largura de tela
  function shape(width) {
    const phone = width <= 760;
    // No celular: fotos menores e curva mais suave, e a foto não estica (stretch: false).
    // A curva mostra mais da foto, em vez de puxá-la para cima e para baixo
    const card = phone ? width * 0.43 : Math.max(220, width * 0.179);
    return { phone, card, center: card * (phone ? 1.22 : 0.745), curve: phone ? 0.26 : 0.88, stretch: !phone };
  }

  const gallery = document.querySelector('.gallery-strip');
  const canvas = gallery && document.createElement('canvas');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;

  const SPEED = -90;          // px/s. Negativo: para a esquerda. Positivo: para a direita
  const GLIDE = 0.3;          // s. Quanto a faixa desliza depois de solta
  const SCROLL_BOOST = 0.35;  // quanto a rolagem da página acelera a faixa
  const MAX_BOOST = 450;      // px/s
  const MAX_FLING = 3500;     // px/s

  const images = [...gallery.querySelectorAll('img')];
  const label = gallery.querySelector('.gallery-label');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const view = {};            // medidas, refeitas a cada mudança de tamanho
  const textures = new Map(); // cada foto já reduzida ao tamanho de uso
  let offset = 0;
  let fling = 0;
  let boost = 0;
  let drag = null;
  let pointer = null;         // posição do mouse dentro da galeria
  let labelAt = null;
  let labelWidth = 0;
  let running = false;
  let lastTime = 0;
  let lastScroll = scrollY;
  let dirty = true;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const modulo = (value, size) => ((value % size) + size) % size;

  /* ---------- Medidas e fotos ---------- */

  function measure() {
    const width = gallery.clientWidth;
    if (!width) return;
    const { phone, card, center, curve, stretch } = shape(width);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const gap = phone ? 10 : Math.max(10, width * 0.0074);
    const pitch = card + gap;

    // Mantém a mesma foto no centro quando a tela muda de tamanho
    offset = view.pitch ? (offset / view.pitch) * pitch : (width - card) / 2 - 2 * pitch;

    Object.assign(view, {
      width, dpr, card, gap, pitch,
      center,
      curve,
      stretch,
      radius: 5,
    });
    view.height = Math.ceil(heightAt(0)) + 2;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(view.height * dpr);
    canvas.style.height = `${view.height}px`;

    textures.clear();
    images.forEach(makeTexture);
    labelWidth = label.offsetWidth;
    dirty = true;
  }

  function heightAt(x) {
    const u = (x - view.width / 2) / (view.width / 2);
    return view.center * (1 + view.curve * u * u);
  }

  function makeTexture(image) {
    if (!view.width || !image.complete || !image.naturalWidth) return;
    const texture = document.createElement('canvas');
    texture.width = Math.round(view.card * view.dpr);
    // Sem esticar, a foto precisa cobrir a altura das pontas
    texture.height = Math.round((view.stretch ? view.center * 1.12 : view.height) * view.dpr);

    // Preenche a área toda, cortando o excesso
    const scale = Math.max(texture.width / image.naturalWidth, texture.height / image.naturalHeight);
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    const context = texture.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, (texture.width - w) / 2, (texture.height - h) / 2, w, h);
    textures.set(image, texture);
    dirty = true;
  }

  /* ---------- Desenho ---------- */

  function traceCard(left) {
    const { card, radius, height } = view;
    const middle = height / 2;
    const right = left + card;
    const steps = 20;
    const top = (x) => middle - heightAt(x) / 2;
    const bottom = (x) => middle + heightAt(x) / 2;
    const x = (i) => left + radius + ((card - radius * 2) * i) / steps;

    ctx.beginPath();
    ctx.moveTo(left, top(left) + radius);
    ctx.quadraticCurveTo(left, top(left), x(0), top(x(0)));
    for (let i = 1; i <= steps; i++) ctx.lineTo(x(i), top(x(i)));
    ctx.quadraticCurveTo(right, top(right), right, top(right) + radius);
    ctx.lineTo(right, bottom(right) - radius);
    ctx.quadraticCurveTo(right, bottom(right), x(steps), bottom(x(steps)));
    for (let i = steps - 1; i >= 0; i--) ctx.lineTo(x(i), bottom(x(i)));
    ctx.quadraticCurveTo(left, bottom(left), left, bottom(left) - radius);
    ctx.closePath();
  }

  function drawCard(image, left) {
    const texture = textures.get(image);
    const { dpr, card, height, width } = view;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    traceCard(left);
    if (!texture) {
      ctx.fillStyle = '#e2ddd0';
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.clip();

    // Fatias verticais, em pixels inteiros da tela para não aparecer emenda entre elas
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const slice = 2;
    const start = Math.max(0, Math.floor(left * dpr));
    const end = Math.min(Math.ceil((left + card) * dpr), Math.round(width * dpr));
    const middle = (height * dpr) / 2;
    for (let x = start; x < end; x += slice) {
      const sliceHeight = heightAt((x + slice / 2) / dpr) * dpr + 2;
      const sourceX = clamp(x - left * dpr, 0, texture.width - slice);
      const sourceHeight = view.stretch ? texture.height : Math.min(texture.height, sliceHeight);
      ctx.drawImage(texture, sourceX, (texture.height - sourceHeight) / 2, slice, sourceHeight,
        x, middle - sliceHeight / 2, slice, sliceHeight);
    }
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const first = Math.floor(-offset / view.pitch);
    const last = Math.floor((view.width - offset) / view.pitch);
    for (let i = first; i <= last; i++) {
      drawCard(images[modulo(i, images.length)], offset + i * view.pitch);
    }
  }

  /* ---------- Etiqueta que segue o mouse ---------- */

  function updateLabel(dt) {
    label.classList.toggle('is-visible', Boolean(pointer));
    if (!pointer) return;

    const index = Math.floor((pointer.x - offset + view.gap / 2) / view.pitch);
    const name = images[modulo(index, images.length)].dataset.name;
    if (label.textContent !== name) {
      label.textContent = name;
      labelWidth = label.offsetWidth;
    }

    const target = {
      x: clamp(pointer.x + 34, 8, view.width - labelWidth - 8),
      y: pointer.y + 16,
    };
    if (!labelAt || reducedMotion.matches) {
      labelAt = target;
    } else {
      const follow = 1 - Math.exp(-dt / 0.07);
      labelAt = {
        x: labelAt.x + (target.x - labelAt.x) * follow,
        y: labelAt.y + (target.y - labelAt.y) * follow,
      };
    }
    label.style.transform = `translate(${labelAt.x}px, ${labelAt.y}px)`;
  }

  /* ---------- Movimento ---------- */

  function frame(time) {
    if (!running) return;
    const dt = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;

    if (dt > 0) {
      const scrolled = Math.abs(scrollY - lastScroll) / dt;
      lastScroll = scrollY;
      const boostTarget = Math.min(scrolled * SCROLL_BOOST, MAX_BOOST);
      boost += (boostTarget - boost) * (1 - Math.exp(-dt / 0.25));
      const decay = Math.exp(-dt / GLIDE);

      // Com o dedo na faixa, ela segue só o dedo. Com foco do teclado, só as setas
      if (!drag && !reducedMotion.matches) {
        const automatic = gallery.matches(':focus-visible') ? 0 : SPEED + Math.sign(SPEED) * boost;
        // Distância exata do deslize no intervalo, igual em telas de 60 ou 120 Hz
        const move = automatic * dt + fling * GLIDE * (1 - decay);
        fling *= decay;
        if (move) {
          offset += move;
          dirty = true;
        }
      }
    }

    // Evita que o número cresça sem limite
    const loop = view.pitch * images.length;
    if (!drag && Math.abs(offset) > loop) offset %= loop;

    if (dirty) {
      draw();
      dirty = false;
    }
    updateLabel(dt);
    requestAnimationFrame(frame);
  }

  /* ---------- Arrastar ---------- */

  function place(event) {
    const box = gallery.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  gallery.addEventListener('pointerdown', (event) => {
    if (drag || event.button !== 0) return;
    gallery.setPointerCapture(event.pointerId);
    fling = 0;
    drag = { id: event.pointerId, x: event.clientX, samples: [{ x: event.clientX, t: event.timeStamp }] };
    gallery.classList.add('is-dragging');
  });

  gallery.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') pointer = place(event);
    if (!drag || event.pointerId !== drag.id) return;
    offset += event.clientX - drag.x;
    drag.x = event.clientX;
    drag.samples.push({ x: event.clientX, t: event.timeStamp });
    while (drag.samples.length > 2 && event.timeStamp - drag.samples[0].t > 100) drag.samples.shift();
    dirty = true;
  });

  function release(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const { samples } = drag;
    const first = samples[0];
    const last = samples[samples.length - 1];
    const time = (last.t - first.t) / 1000;
    const stopped = event.timeStamp - last.t > 80;
    const velocity = stopped || time <= 0 ? 0 : (last.x - first.x) / time;

    // Desconta o movimento automático, para sair do dedo na mesma velocidade
    fling = reducedMotion.matches || event.type === 'pointercancel'
      ? 0
      : clamp(velocity, -MAX_FLING, MAX_FLING) - SPEED;
    drag = null;
    gallery.classList.remove('is-dragging');
  }

  gallery.addEventListener('pointerup', release);
  gallery.addEventListener('pointercancel', release);
  gallery.addEventListener('lostpointercapture', release);

  gallery.addEventListener('pointerleave', () => {
    pointer = null;
    labelAt = null;
  });

  /* ---------- Teclado ---------- */

  gallery.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    fling = 0;
    offset += event.key === 'ArrowRight' ? -view.pitch : view.pitch;
    dirty = true;
  });

  /* ---------- Início ---------- */

  canvas.setAttribute('aria-hidden', 'true');
  gallery.prepend(canvas);
  gallery.classList.add('is-ready');
  gallery.tabIndex = 0;

  images.forEach((image) => {
    image.addEventListener('load', () => makeTexture(image));
  });

  new ResizeObserver(measure).observe(gallery);

  // Baixa as fotos quando a seção está chegando
  const loader = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    images.forEach((image) => { image.loading = 'eager'; });
    loader.disconnect();
  }, { rootMargin: '100% 0px' });
  loader.observe(gallery);

  // Só gasta processamento com a galeria na tela
  new IntersectionObserver((entries) => {
    const entry = entries.at(-1); // o aviso mais recente
    if (entry.isIntersecting === running) return;
    running = entry.isIntersecting;
    if (!running) return;
    lastTime = performance.now();
    lastScroll = scrollY;
    requestAnimationFrame(frame);
  }).observe(gallery);
})();
