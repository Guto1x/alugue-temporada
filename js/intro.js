/*
  Abertura, em quatro momentos (tempos em ms):
    1. letters  as letras sobem e acendem em onda, da esquerda para a direita
    2. split    as duas palavras se afastam até as bordas
    3. open     ALUGUEL sobe, TEMPORADA desce e a cápsula abre a foto, tudo junto
    4. dock     as palavras encolhem e encaixam na logo enquanto o conteúdo entra
  Clique, toque, rolagem ou qualquer tecla pula direto para o final.
*/
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('intro')) return;
  clearTimeout(window.introFallback);

  const T = {
    letters: { at: 150, duration: 800, stagger: 42 },
    split:   { at: 1500, duration: 1200 },
    open:    { at: 2650, duration: 1400 },
    dock:    { at: 4250, duration: 1000 },
    content: { at: 4700 },
  };
  const END = T.dock.at + T.dock.duration;

  const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
  const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)';
  const EASE_IN_OUT_EXPO = 'cubic-bezier(0.87, 0, 0.13, 1)';

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  const animations = [];
  const skipEvents = ['pointerdown', 'wheel', 'touchmove', 'keydown', 'resize'];
  let finished = false;

  const animate = (element, keyframes, options) => {
    const animation = element.animate(keyframes, { fill: 'both', ...options });
    animations.push(animation);
    return animation;
  };

  function finish() {
    if (finished) return;
    finished = true;
    skipEvents.forEach((type) => removeEventListener(type, finish));
    root.classList.remove('intro', 'intro-running');
    animations.forEach((animation) => animation.cancel());
    $('.intro-words').remove();
  }

  function splitLetters(word) {
    word.replaceChildren(...[...word.textContent].map((letter) => {
      const span = document.createElement('span');
      span.textContent = letter;
      return span;
    }));
  }

  // Calcula onde cada palavra fica em cada momento
  function measure(first, second) {
    const width = root.clientWidth;
    const height = innerHeight;
    const gutter = parseFloat(getComputedStyle($('.header')).paddingLeft);
    const a = first.getBoundingClientRect();
    const b = second.getBoundingClientRect();
    const stacked = width <= 760;
    const gap = a.height * 0.42;

    const left = gutter;
    const right = width - gutter - b.width;
    const middle = (height - a.height) / 2;
    const rowStart = (width - a.width - gap - b.width) / 2;

    const firstRow = stacked ? middle - a.height / 2 : middle;
    const secondRow = stacked ? middle + a.height / 2 : middle;

    const dock = (word, rect) => {
      const target = $(`[data-dock="${word.dataset.word}"]`).getBoundingClientRect();
      return { x: target.left, y: target.top, scale: target.width / rect.width };
    };

    return [
      {
        start: { x: stacked ? (width - a.width) / 2 : rowStart, y: firstRow },
        split: { x: left, y: firstRow },
        open:  { x: left, y: gutter },
        dock:  dock(first, a),
      },
      {
        start: { x: stacked ? (width - b.width) / 2 : rowStart + a.width + gap, y: secondRow },
        split: { x: right, y: secondRow },
        open:  { x: right, y: height - gutter - b.height },
        dock:  dock(second, b),
      },
    ];
  }

  function animateWord(word, position) {
    const at = (ms) => ms / END;
    const place = ({ x, y, scale = 1 }) => `translate(${x}px, ${y}px) scale(${scale})`;
    const { start, split, open, dock } = position;

    return animate(word, [
      { offset: 0, transform: place(start) },
      { offset: at(T.split.at), transform: place(start), easing: EASE_IN_OUT },
      { offset: at(T.split.at + T.split.duration), transform: place(split) },
      // "open" começa no instante em que "split" termina de assentar
      { offset: at(openStart), transform: place(split), easing: EASE_IN_OUT_EXPO },
      { offset: at(openStart + T.open.duration), transform: place(open) },
      { offset: at(T.dock.at), transform: place(open), easing: EASE_IN_OUT },
      { offset: 1, transform: place(dock) },
    ], { duration: END });
  }

  const openStart = Math.max(T.open.at, T.split.at + T.split.duration);

  function play() {
    if (finished) return;
    const words = $$('.intro-word');
    words.forEach(splitLetters);
    const positions = measure(...words);

    // 1. Letras: os intervalos diminuem, para ler como onda e não como fila
    const letters = $$('.intro-word span');
    letters.forEach((letter, i) => {
      const progress = i / (letters.length - 1);
      const delay = T.letters.at + T.letters.stagger * i * (1.15 - 0.3 * progress);
      animate(letter, [
        { opacity: 0, transform: 'translateY(0.55em)' },
        { opacity: 1, transform: 'none' },
      ], { delay, duration: T.letters.duration, easing: EASE_OUT });
    });

    // 2, 3 e 4. Trajeto das palavras
    const [lead] = words.map((word, i) => animateWord(word, positions[i]));

    // 3. Cápsula, zoom da foto e luz, no mesmo tempo das palavras
    const open = { delay: openStart, duration: T.open.duration, easing: EASE_IN_OUT_EXPO };
    animate($('.hero-media'), [
      { clipPath: 'inset(50% 50% 50% 50% round 45vh)' },
      { clipPath: 'inset(0% 0% 0% 0% round 0vh)' },
    ], open);
    animate($('.hero-photo'), [{ transform: 'scale(1.25)' }, { transform: 'none' }], {
      ...open, duration: T.open.duration + 500,
    });
    animate($('.hero-veil'), [{ opacity: 0.85 }, { opacity: 0 }], {
      delay: openStart + 150, duration: T.open.duration, easing: 'ease-in-out',
    });

    // 4. Conteúdo: título lidera, o resto acompanha
    $$('[data-rise]').forEach((line, i) => {
      animate(line, [{ transform: 'translateY(115%)' }, { transform: 'none' }], {
        delay: T.content.at + [0, 110, 200][i], duration: 900, easing: EASE_OUT,
      });
    });
    const fades = $$('[data-fade]').map((element) => {
      const inHeader = element.closest('.header');
      // Só anima até a opacidade própria do elemento (o menu do celular fica fechado)
      return animate(element, [{ opacity: 0 }, {}], {
        delay: T.content.at + (inHeader ? 0 : 320), duration: 600, easing: EASE_OUT,
      });
    });

    root.classList.add('intro-running');

    // Assim que a palavra encaixa, a logo de verdade assume e a página é liberada
    lead.finished.then(() => {
      if (finished) return;
      root.classList.remove('intro');
      $('.intro-words').style.display = 'none';
    }, () => {});

    Promise.all(animations.map((animation) => animation.finished)).then(finish, () => {});
  }

  skipEvents.forEach((type) => addEventListener(type, finish, { passive: true }));

  // Espera fontes e foto, no máximo 2,5 s, para a cápsula nunca abrir vazia
  const ready = Promise.all([
    document.fonts.load('1em Marcellus'),
    document.fonts.load('1em "Inter Tight"'),
    document.fonts.load('italic 1em "Bodoni Moda"'),
    $('.hero-photo').decode(),
  ]).catch(() => {});
  const limit = new Promise((resolve) => setTimeout(resolve, 2500));
  Promise.race([ready, limit]).then(play);
})();
