(() => {
  const root = document.documentElement;
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.getElementById('menu');

  // Tudo o que fica atrás do menu aberto. Continua na tela, mas não recebe cliques nem foco
  const behind = document.querySelectorAll(
    'main > :not(.hero), .hero-content, .header > :not(.logo, .menu-toggle, .nav)',
  );

  function setOpen(open) {
    root.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    behind.forEach((element) => { element.inert = open; });
  }

  toggle.addEventListener('click', () => setOpen(!root.classList.contains('menu-open')));
  menu.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link || !root.classList.contains('menu-open')) return;
    setOpen(false);
    // Se a seção ainda não existe, o foco volta para o botão em vez de se perder
    if (!document.getElementById(link.hash.slice(1))) toggle.focus();
  });
  addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !root.classList.contains('menu-open')) return;
    setOpen(false);
    toggle.focus();
  });
  matchMedia('(min-width: 1101px)').addEventListener('change', () => setOpen(false));
})();
