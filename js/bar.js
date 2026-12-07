/*
  Menu pequeno, no pé da tela.
  Aparece quando a tela inicial sai de vista e marca a parte em que a pessoa está.
  Fica à vista durante a viagem. A partir do link com data-quiet (os cartões), some ao descer,
  para não cobrir os botões, e volta ao subir ou no fim da página.
  Para criar um atalho, basta pôr um link .bar-link para uma seção que já exista.
*/
(() => {
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const bar = document.querySelector('.bar');
  if (!hero || !bar) return;

  const links = [...bar.querySelectorAll('.bar-link')]
    .map((link) => ({ link, target: document.querySelector(link.hash) }))
    .filter(({ target }) => target);

  const stays = document.querySelector('.stays');
  const calm = links.find(({ link }) => 'quiet' in link.dataset);
  let queued = false;
  let lastScroll = scrollY;
  let goingUp = false;

  // Uma parte começa quando passa do meio da tela. Os cartões, se estiverem em pilha (stays.js),
  // só começam quando as informações aparecem
  function reached(item) {
    const { top } = item.target.getBoundingClientRect();
    if (item === calm && stays?.classList.contains('is-piled')) {
      return top < innerHeight && stays.classList.contains('is-arriving');
    }
    return top <= innerHeight / 2;
  }

  function update() {
    queued = false;
    if (Math.abs(scrollY - lastScroll) > 6) {
      goingUp = scrollY < lastScroll;
      lastScroll = scrollY;
    }
    const atEnd = scrollY + innerHeight > root.scrollHeight - 40;
    bar.classList.toggle('is-quiet', Boolean(calm) && reached(calm) && !goingUp && !atEnd);

    let current = null;
    let nearest = -Infinity;
    links.forEach((item) => {
      const { top } = item.target.getBoundingClientRect();
      if (top < nearest || !reached(item)) return;
      nearest = top;
      current = item.link;
    });
    links.forEach(({ link }) => {
      if (link === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }

  new IntersectionObserver((entries) => {
    root.classList.toggle('bar-on', !entries.at(-1).isIntersecting);
    queue();
  }, { rootMargin: '-1px 0px' }).observe(hero);

  // Um salto por link, ou o ajuste da página ao carregar, não conta como subir
  function land() {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      lastScroll = scrollY;
      goingUp = false;
      update();
    }));
  }

  addEventListener('load', land);
  addEventListener('click', (event) => {
    if (event.target.closest('a[href^="#"]')) land();
  });
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  stays?.addEventListener('stays:arriving', queue);
})();
