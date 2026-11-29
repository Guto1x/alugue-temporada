/*
  Cena que fica embaixo do mármore: descida das nuvens até a praia, fotos dos apartamentos e mapa.

  A tela fica presa antes de o mármore começar a quebrar. O mármore continua subindo
  por cima dela, com as fotos curvas, e revela esta cena pela quebra (marble.js):
    1. a descida: atravessa as nuvens e chega perto da praia (descent.js)
    2. o título e as fotos dos apartamentos sobem, em volta da miniatura do mapa
    3. as fotos saem pelos lados e a miniatura cresce. É o mapa de verdade, reduzido
    4. com o mapa aberto, aparecem os botões dele (o mapa.html recebe os avisos "mapa:...")

  As fotos pequenas são as capas de js/apartamentos.js.
  Sem JavaScript, ou com movimento reduzido, aparecem só o título e o mapa, parados.
*/
(() => {
  const section = document.querySelector('.reveal');
  const passage = document.querySelector('.passage');
  if (!section || !passage || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Momentos da rolagem. Cada unidade equivale a uma altura de tela
  const ARRIVE = [2.1, 3.0];     // o título e as fotos sobem. A descida termina junto (descent.js)
  const LEAVE = [3.3, 3.9];      // as fotos saem pelos lados
  const GROW = [3.4, 4.25];     // a miniatura do mapa cresce
  const PLAIN = [3.65, 4.2];     // atrás do mapa, a praia vira a cor de fundo dos apartamentos
  const LENGTH = 4.85;           // quanto tempo a tela fica presa
  const FOLLOW = 0.09;           // s. Suaviza os saltos da roda do mouse

  // Fotos pequenas: centro (x, y) e largura em partes da tela, proporção e inclinação em graus.
  // A ordem é a dos apartamentos
  const PLACES = {
    wide: [
      { x: 0.105, y: 0.335, w: 0.235, ratio: 1.28, turn: -4 },
      { x: 0.612, y: 0.120, w: 0.165, ratio: 1.50, turn: -5 },
      { x: 0.893, y: 0.315, w: 0.220, ratio: 1.45, turn: 7 },
      { x: 0.120, y: 0.765, w: 0.195, ratio: 1.50, turn: 3 },
      { x: 0.385, y: 0.850, w: 0.190, ratio: 1.55, turn: -3 },
      { x: 0.640, y: 0.855, w: 0.170, ratio: 1.45, turn: 4 },
      { x: 0.882, y: 0.765, w: 0.205, ratio: 1.25, turn: -5 },
      { x: 0.806, y: 0.040, w: 0.130, ratio: 1.50, turn: 3 },
    ],
    tall: [
      { x: 0.130, y: 0.303, w: 0.400, ratio: 1.12, turn: -5 },
      { x: 0.780, y: 0.095, w: 0.400, ratio: 1.30, turn: 5 },
      { x: 0.860, y: 0.290, w: 0.390, ratio: 1.12, turn: 6 },
      { x: 0.120, y: 0.730, w: 0.380, ratio: 1.15, turn: 4 },
      { x: 0.500, y: 0.735, w: 0.290, ratio: 0.95, turn: -3 },
      { x: 0.880, y: 0.728, w: 0.380, ratio: 1.15, turn: -5 },
      { x: 0.270, y: 0.905, w: 0.390, ratio: 1.35, turn: -4 },
      { x: 0.740, y: 0.905, w: 0.390, ratio: 1.35, turn: 4 },
    ],
  };

  // Parte do mapa que aparece na miniatura, de 0 (esquerda, topo) a 1 (direita, base)
  const FOCUS = { wide: [0.5, 1], tall: [0.5, 0.8] };

  const stage = section.querySelector('.reveal-stage');
  const sky = section.querySelector('.reveal-sky');
  const collage = section.querySelector('.reveal-collage');
  const title = section.querySelector('.reveal-title');
  const slot = section.querySelector('.reveal-slot');
  const map = section.querySelector('.reveal-map');
  const frameElement = map.querySelector('iframe');
  const opener = map.querySelector('.reveal-open');
  const anchor = section.querySelector('#destinos');

  const clamp = (value) => Math.min(1, Math.max(0, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const between = (value, [from, to]) => clamp((value - from) / (to - from));

  section.style.setProperty('--length', LENGTH);
  section.classList.add('is-pinned');
  passage.classList.add('is-breaking');

  /* ---------- Fotos dos apartamentos ---------- */

  const items = window.APARTAMENTOS.slice(0, PLACES.wide.length).map(({ fotos }, i) => {
    const image = document.createElement('img');
    image.src = fotos[0].arquivo;
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    collage.append(image);
    return { image, wide: PLACES.wide[i], tall: PLACES.tall[i] };
  });

  /* ---------- Medidas ---------- */

  let descent = null;
  let lane = null;   // coluna do título, sem guarda-sóis atrás
  let quality = 1;   // diminui se o aparelho não acompanhar
  let width = 0;
  let height = 0;
  let home = null;   // lugar da miniatura no meio das fotos
  let full = null;   // lugar do mapa aberto
  let focus = FOCUS.wide;

  function measure() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;

    const layout = width / height < 0.9 ? 'tall' : 'wide';
    // Quando a altura é pouca para a largura, as fotos encolhem para não cobrir as vizinhas
    const unit = Math.min(width, height * (layout === 'tall' ? 0.53 : 2.15));
    items.forEach((item) => {
      const { x, y, w, ratio: shape, turn } = item[layout];
      const itemWidth = w * unit;
      item.height = itemWidth / shape;
      item.x = x * width - itemWidth / 2;
      item.y = y * height - item.height / 2;
      item.turn = turn;
      item.start = mix(ARRIVE[0], ARRIVE[1] - 0.42, clamp(item.y / height));
      // Cada foto sai para o lado em que está
      const side = x - 0.5;
      item.exit = { x: (Math.sign(side) * 0.16 + side * 0.55) * width, y: (y - 0.46) * height * 0.28 };
      item.image.style.width = `${itemWidth}px`;
      item.image.style.height = `${item.height}px`;
    });

    focus = FOCUS[layout];
    home = { x: slot.offsetLeft, y: slot.offsetTop, w: slot.offsetWidth, h: slot.offsetHeight };
    full = { x: map.offsetLeft, y: map.offsetTop, w: map.offsetWidth, h: map.offsetHeight };

    lane = { left: title.offsetLeft, right: title.offsetLeft + title.offsetWidth };
    if (descent) descent.resize(width, height, lane, quality);
    progress = null;
    wake();
  }

  /* ---------- Mapa ---------- */

  let mapOpen = false;

  function tellMap(message) {
    if (frameElement.contentWindow) frameElement.contentWindow.postMessage(message, '*');
  }

  // O mapa avisa quando termina de carregar. Só então dá para dizer em que ponto a cena está
  addEventListener('message', (event) => {
    if (event.source !== frameElement.contentWindow) return;
    if (event.data === 'mapa:pronto') tellMap(mapOpen ? 'mapa:abrir' : 'mapa:miniatura');
    if (event.data === 'mapa:desenhado') map.classList.add('is-drawn');
  });

  // Clicar na miniatura rola até o mapa aberto, passando pela animação
  opener.addEventListener('click', (event) => {
    event.preventDefault();
    scrollTo({ top: scrollY + anchor.getBoundingClientRect().top, behavior: 'smooth' });
  });

  /* ---------- Desenho ---------- */

  function draw(now, time) {
    const plain = smooth(between(now, PLAIN));
    if (descent) {
      sky.style.visibility = plain < 1 ? 'visible' : 'hidden'; // depois, vale a cor de fundo
      if (now > -0.6) descent.draw(now, time, plain);
    } else {
      sky.style.opacity = 1 - smooth(between(now, [0.3, ARRIVE[0]]));
    }

    // As fotos sobem na velocidade da página e param no lugar
    const lift = (1 - between(now, ARRIVE)) * (ARRIVE[1] - ARRIVE[0]) * height;
    const leaving = between(now, LEAVE);
    const gone = leaving ** 2;
    const here = now > ARRIVE[0] && leaving < 1;
    collage.style.visibility = here ? 'visible' : 'hidden';
    title.style.visibility = here ? 'visible' : 'hidden';

    if (here) {
      items.forEach(({ image, x, y, turn, start, exit }) => {
        const shown = smooth(between(now, [start, start + 0.34]));
        image.style.opacity = shown * (1 - leaving);
        image.style.transform = `translate(${x + exit.x * gone}px, ${y + lift + exit.y * gone}px) rotate(${turn * (1 + gone * 0.6)}deg)`;
      });
      title.style.opacity = smooth(between(now, [ARRIVE[0] + 0.1, ARRIVE[0] + 0.5])) * (1 - between(now, [LEAVE[0], LEAVE[0] + 0.35]));
      title.style.transform = `translateY(${lift - gone * height * 0.06}px)`;
    }

    // Mapa: uma janela que vai do lugar da miniatura até a tela quase toda
    const t = ease(between(now, GROW));
    const x = mix(home.x, full.x, t) - full.x;
    const y = mix(home.y + lift, full.y, t) - full.y;
    const w = mix(home.w, full.w, t);
    const h = mix(home.h, full.h, t);
    const round = mix(width <= 760 ? 10 : 14, width <= 760 ? 14 : 22, t);
    map.style.opacity = smooth(between(now, [ARRIVE[0] + 0.14, ARRIVE[0] + 0.56]));
    map.style.clipPath = `inset(${y}px ${full.w - x - w}px ${full.h - y - h}px ${x}px round ${round}px)`;

    // Sombra da miniatura na areia, que some quando ela começa a crescer
    slot.style.transform = `translateY(${lift}px)`;
    slot.style.opacity = map.style.opacity * (1 - between(t, [0, 0.12]));

    // O mapa inteiro encolhe junto e cobre a janela em todos os momentos, sem deformar
    const scale = Math.max(w / full.w, h / full.h);
    const left = x - (full.w * scale - w) * focus[0];
    const top = y - (full.h * scale - h) * focus[1];
    frameElement.style.transform = t === 1 ? 'none' : `translate(${left}px, ${top}px) scale(${scale})`;

    const open = t > 0.995;
    opener.style.visibility = now > ARRIVE[0] + 0.4 && !open ? 'visible' : 'hidden';
    if (open !== mapOpen) {
      mapOpen = open;
      map.classList.toggle('is-open', open);
      frameElement.inert = !open; // na miniatura, o mapa não recebe cliques nem foco
      tellMap(open ? 'mapa:abrir' : 'mapa:miniatura');
    }
  }

  /* ---------- Rolagem ---------- */

  let progress = null;
  let visible = false;
  let running = false;
  let lastTime = 0;
  let clock = 0;

  function frame(time) {
    const dt = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    clock += dt;

    const goal = Math.min(LENGTH, Math.max(-1, -section.getBoundingClientRect().top / height));
    if (progress === null) progress = goal;
    progress += (goal - progress) * (1 - Math.exp(-dt / FOLLOW));
    if (Math.abs(goal - progress) < 0.0005) progress = goal;
    draw(progress, clock);

    // As nuvens e o mar se movem sozinhos enquanto aparecem
    const drifting = descent && progress > -0.4 && progress < PLAIN[1];
    if (drifting) checkSpeed(dt);
    running = visible && (progress !== goal || drifting);
    if (running) requestAnimationFrame(frame);
  }

  let slow = 0;

  // Vários quadros lentos seguidos: desenha o fundo com menos pontos
  function checkSpeed(dt) {
    slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 1);
    if (slow < 24 || quality < 0.6) return;
    slow = 0;
    quality *= 0.75;
    descent.resize(width, height, lane, quality);
  }

  function wake() {
    if (running || !visible || !height) return;
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(frame);
  }

  frameElement.inert = true;
  addEventListener('scroll', wake, { passive: true });

  new IntersectionObserver((entries) => {
    const entry = entries.at(-1); // o aviso mais recente
    visible = entry.isIntersecting;
    if (!visible) progress = null; // ao voltar, começa direto na posição certa
    wake();
  }, { rootMargin: '10% 0px' }).observe(section);

  const resize = new ResizeObserver(measure);
  resize.observe(stage);
  resize.observe(slot);
  resize.observe(title);
  resize.observe(map);

  // Prepara o céu e baixa as fotos antes de a cena chegar
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    descent = window.createDescent(...sky.querySelectorAll('canvas'));
    sky.classList.toggle('is-ready', !!descent);
    section.querySelectorAll('img, iframe').forEach((item) => { item.loading = 'eager'; });
    measure();
  }, { rootMargin: '100% 0px' }).observe(section);
})();
