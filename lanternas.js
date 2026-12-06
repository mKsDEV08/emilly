/* Lanternas flutuantes (o elemento principal do site)
   Qualquer elemento com data-lanterns="N" ganha N lanternas subindo (no celular, um pouco menos).
   Elas só animam quando estão na tela e param quando a aba fica em segundo plano.
   Um botão com data-lanterns-toggle pausa/solta todas.
*/
window.Lanternas = (() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 640px)').matches;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const boxes = new Set();
  let pausedByUser = false;

  // depth: 0 = longe (pequena, lenta, fraca) · 1 = meio · 2 = perto (grande, brilha mais)
  function make(depth, opts = {}) {
    const l = document.createElement('span');
    const sizes = [[5, 9], [11, 18], [20, 34]][depth];
    const s = opts.s || sizes[0] + rnd() * (sizes[1] - sizes[0]);
    const dur = opts.d || [46, 32, 22][depth] + rnd() * 12;
    l.className = 'lantern lantern--' + depth;
    l.style.setProperty('--s', s.toFixed(1) + 'px');
    l.style.left = (opts.left ?? 2 + rnd() * 94).toFixed(1) + '%';
    l.style.setProperty('--d', dur.toFixed(1) + 's');
    l.style.setProperty('--delay', (opts.delay ?? -rnd() * dur).toFixed(1) + 's');
    l.style.setProperty('--o', ([.5, .75, .95][depth] - rnd() * .15).toFixed(2));
    l.style.setProperty('--sway', ((rnd() - .5) * [30, 60, 90][depth]).toFixed(0) + 'px');
    l.style.setProperty('--rest', (6 + rnd() * 80).toFixed(0) + '%');
    l.style.setProperty('--fl', (1.6 + rnd() * 1.6).toFixed(2) + 's');
    return l;
  }

  function fill(box, n) {
    const count = phone ? Math.max(3, Math.round(n * 0.75)) : n;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const r = i / count;
      frag.appendChild(make(r < 0.45 ? 0 : r < 0.8 ? 1 : 2));
    }
    box.appendChild(frag);
    watch(box);
  }

  const io = new IntersectionObserver(entries => {
    for (const e of entries) { e.target._visible = e.isIntersecting; sync(e.target); }
  });
  function watch(box) { if (!boxes.has(box)) { boxes.add(box); box._visible = false; io.observe(box); } sync(box); }
  function sync(box) { box.classList.toggle('paused', pausedByUser || !box._visible || document.hidden); }
  document.addEventListener('visibilitychange', () => boxes.forEach(sync));

  // várias lanternas de uma vez, subindo uma vez só (quando o relógio vira)
  function burst(box, n = 24) {
    if (reduced) return;
    const layer = document.createElement('div');
    layer.className = 'lanterns lanterns--burst';
    layer.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < (phone ? Math.round(n * .7) : n); i++) {
      const l = make(i % 3 === 0 ? 2 : 1, { d: 8 + rnd() * 6, delay: rnd() * 2.5 });
      l.style.animationIterationCount = '1';
      layer.appendChild(l);
    }
    box.appendChild(layer);
    setTimeout(() => layer.remove(), 17000);
  }

  function setPaused(p) {
    pausedByUser = p;
    boxes.forEach(sync);
    document.querySelectorAll('[data-lanterns-toggle]').forEach(b => {
      b.setAttribute('aria-pressed', String(p));
      b.textContent = p ? 'Soltar as lanternas' : 'Pausar as lanternas';
    });
  }

  function init() {
    document.querySelectorAll('[data-lanterns]').forEach(el => fill(el, +el.dataset.lanterns || 12));
    document.querySelectorAll('[data-lanterns-toggle]').forEach(b => b.addEventListener('click', () => setPaused(!pausedByUser)));
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();

  return { fill, burst, make };
})();
