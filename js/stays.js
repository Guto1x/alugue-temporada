/*
  Apartamentos.
  1. Monta os cartões com os dados de apartamentos.js e o modelo #stay-template do HTML.
  2. Empilha as capas no centro da tela. Com a tela presa, a rolagem leva cada foto até
     o seu cartão; as informações aparecem quando a foto chega. Depois a página segue normal.

  Com movimento reduzido, os cartões já aparecem prontos.
*/
(() => {
  const section = document.querySelector('.stays');
  const template = document.getElementById('stay-template');
  if (!section || !template || !window.APARTAMENTOS) return;
  const grid = section.querySelector('.stays-grid');

  /* ---------- Cartões ---------- */

  function buildPhotos(card, stay) {
    const track = card.querySelector('.stay-track');
    const status = card.querySelector('.stay-status');
    const [previous, next] = card.querySelectorAll('.stay-arrow');
    const total = stay.fotos.length;

    stay.fotos.forEach(({ arquivo, descricao }, i) => {
      const image = document.createElement('img');
      image.loading = 'lazy';
      image.width = 960;
      image.height = 1080;
      image.alt = descricao;
      image.draggable = false;
      image.src = arquivo;
      image.className = i === 0 ? 'stay-cover' : '';
      track.append(image);
    });

    if (total < 2) {
      previous.remove();
      next.remove();
      track.removeAttribute('tabindex');
      return;
    }

    // O destino fica guardado para cliques rápidos não se perderem no meio da rolagem
    let index = 0;
    let settle;
    track.addEventListener('scroll', () => {
      clearTimeout(settle);
      settle = setTimeout(() => { index = Math.round(track.scrollLeft / track.clientWidth); }, 120);
    }, { passive: true });

    const go = (step) => {
      index = (index + step + total) % total;
      track.scrollTo({ left: index * track.clientWidth });
      status.textContent = `Foto ${index + 1} de ${total}`;
    };
    previous.setAttribute('aria-label', `Foto anterior, ${stay.nome}`);
    next.setAttribute('aria-label', `Próxima foto, ${stay.nome}`);
    track.setAttribute('aria-label', `Fotos, ${stay.nome}`);
    previous.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
  }

  function buildCard(stay, i) {
    const card = template.content.firstElementChild.cloneNode(true);
    card.id = `apartamento-${i + 1}`;
    card.querySelectorAll('[data-field]').forEach((element) => {
      element.textContent = stay[element.dataset.field];
    });
    card.querySelectorAll('[data-link]').forEach((link) => {
      const address = stay[link.dataset.link];
      if (address) link.href = address;
      else link.setAttribute('aria-disabled', 'true');
      link.setAttribute('aria-label', `${link.textContent.trim()}, ${stay.nome}`);
    });
    buildPhotos(card, stay);
    return card;
  }

  grid.append(...window.APARTAMENTOS.map(buildCard));

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* ---------- Pilha que se espalha ---------- */

  const TRAVEL = 1.5;             // alturas de tela em que a página fica presa
  const SPREAD = [0.06, 0.84];    // parte da rolagem em que as fotos se movem
  const STAGGER = 0.022;          // atraso entre uma foto e outra
  const DETAILS = [0.66, 0.94];   // parte da rolagem em que as informações aparecem
  const FOLLOW = 0.09;            // s. Suaviza os saltos da roda do mouse

  // Lugar de cada foto na pilha, em larguras de foto a partir do centro. A última fica na frente
  const PILE = [
    [-0.50, -0.46], [0.36, -0.52], [-0.88, -0.10], [0.90, -0.16],
    [-0.36, 0.06], [0.60, 0.22], [-0.66, 0.44], [0.14, 0.36],
  ];

  const clamp = (value) => Math.min(1, Math.max(0, value));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const between = (value, from, to) => clamp((value - from) / (to - from));

  const cards = [...grid.children].map((card, i) => ({
    photos: card.querySelector('.stay-photos'),
    details: card.querySelector('.stay-details'),
    pile: PILE[i % PILE.length],
  }));

  let screen = 0;
  let travel = 0;
  let progress = null;
  let visible = false;
  let running = false;
  let lastTime = 0;

  section.classList.add('is-piled');

  function measure() {
    const probe = section.querySelector('.stays-screen');
    screen = probe.offsetHeight;
    travel = screen * TRAVEL;
    section.style.setProperty('--travel', `${travel}px`);

    // Mede os lugares finais sem as transformações
    cards.forEach(({ photos }) => { photos.style.transform = 'none'; });
    const box = grid.getBoundingClientRect();
    const size = Math.min(box.width * (box.width <= 760 ? 0.31 : 0.165), screen * 0.33);
    cards.forEach((card) => {
      const slot = card.photos.getBoundingClientRect();
      card.scale = size / slot.width;
      // O deslocamento vertical usa a altura da foto já reduzida, para a pilha manter o formato
      card.x = box.width / 2 + card.pile[0] * size - (slot.left - box.left + slot.width / 2);
      card.y = screen / 2 + card.pile[1] * size - (slot.top - box.top + slot.height / 2);
    });
    progress = null;
    wake();
  }

  function draw(now) {
    const step = SPREAD[1] - SPREAD[0] - STAGGER * (cards.length - 1);
    const shown = between(now, ...DETAILS);

    cards.forEach(({ photos, details, x, y, scale }, i) => {
      const start = SPREAD[0] + STAGGER * i;
      const t = ease(between(now, start, start + step));
      const away = 1 - t;
      photos.style.transform = t === 1 ? 'none'
        : `translate(${x * away}px, ${y * away}px) scale(${1 + (scale - 1) * away})`;
      photos.style.zIndex = t === 1 ? '' : i + 1;

      const d = 1 - (1 - shown) ** 3;
      details.style.opacity = d;
      details.style.transform = d === 1 ? 'none' : `translateY(${(1 - d) * 28}px)`;
    });

    section.classList.toggle('is-open', now >= DETAILS[1]);
  }

  function frame(time) {
    const dt = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;

    const goal = clamp(-section.getBoundingClientRect().top / travel);
    if (progress === null) progress = goal;
    progress += (goal - progress) * (1 - Math.exp(-dt / FOLLOW));
    if (Math.abs(goal - progress) < 0.0005) progress = goal;
    draw(progress);

    running = visible && progress !== goal;
    if (running) requestAnimationFrame(frame);
  }

  function wake() {
    if (running || !visible || !travel) return;
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(frame);
  }

  addEventListener('scroll', wake, { passive: true });

  // Quem navega pelo teclado chega direto aos cartões abertos
  grid.addEventListener('focusin', () => {
    if (section.classList.contains('is-open')) return;
    // Espera a rolagem que o próprio navegador faz ao mudar o foco
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const top = section.getBoundingClientRect().top;
      if (-top < travel) scrollTo({ top: scrollY + top + travel, behavior: 'instant' });
      const focused = document.activeElement.getBoundingClientRect();
      if (focused.bottom > innerHeight) scrollBy({ top: focused.bottom - innerHeight + 24, behavior: 'instant' });
      progress = null;
      wake();
    }));
  });

  new ResizeObserver(measure).observe(grid);
  new ResizeObserver(measure).observe(section.querySelector('.stays-screen'));

  new IntersectionObserver((entries) => {
    const entry = entries.at(-1); // o aviso mais recente
    visible = entry.isIntersecting;
    if (!visible) progress = null;
    wake();
  }, { rootMargin: '10% 0px' }).observe(section);

  // Baixa as capas antes de a pilha aparecer
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    grid.querySelectorAll('.stay-cover').forEach((image) => { image.loading = 'eager'; });
  }, { rootMargin: '150% 0px' }).observe(section);
})();
