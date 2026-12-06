/* Emilly & Pedro: comportamento da página
   - contador de namoro (começa domingo, 6/12/2026, 14h, horário de Brasília)
   - frase que acende palavra por palavra
   - revoada de lanternas quando o relógio vira (as lanternas ficam em lanternas.js)
   (o álbum e o visualizador ficam em album.js)
*/
(() => {
  'use strict';

  // ── data de início do namoro ───────────────────────────────
  const INICIO = new Date('2026-12-06T14:00:00-03:00');

  // Para testar: index.html?simular=2026-12-07T15:30 (finge que "agora" é essa data, no horário de Brasília)
  const params = new URLSearchParams(location.search);
  let offset = 0;
  if (params.get('simular')) {
    const s = params.get('simular');
    const fake = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + (s.length <= 16 ? ':00' : '') + '-03:00');
    if (!isNaN(fake)) offset = fake - Date.now();
  }
  const agora = () => new Date(Date.now() + offset);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = n => String(n).padStart(2, '0');

  // ── entrada da abertura ─────────────────────────────────────
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('is-entered')));

  // ── contador ────────────────────────────────────────────────
  const clock = document.getElementById('contador');
  const nums = Object.fromEntries([...clock.querySelectorAll('[data-u]')].map(el => [el.dataset.u, el]));
  const yearsUnit = clock.querySelector('.unit--years');
  const antes = clock.querySelector('[data-antes]');
  const depois = clock.querySelector('[data-depois]');
  let wasLive = null;

  function setNum(key, val) {
    const el = nums[key];
    if (el.textContent === val) return;
    el.textContent = val;
    if (wasLive && !reduced) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
  }

  function updateClock() {
    const now = agora();
    const live = now >= INICIO;
    if (live !== wasLive) {
      clock.classList.toggle('is-waiting', !live);
      clock.classList.toggle('is-live', live);
      antes.hidden = live;
      depois.hidden = !live;
      if (live && wasLive === false) {            // virou agora, com a página aberta
        clock.classList.add('just-started');
        setTimeout(() => clock.classList.remove('just-started'), 1200);
        burstLanterns();
      }
    }
    if (!live) {
      for (const k in nums) nums[k].textContent = '??';
      yearsUnit.hidden = true;
      wasLive = false;
      return;
    }
    // anos completos (aniversários de namoro), depois o resto
    let anos = 0;
    const aniv = new Date(INICIO);
    while (true) {
      const next = new Date(INICIO); next.setUTCFullYear(INICIO.getUTCFullYear() + anos + 1);
      if (next > now) break;
      anos++; aniv.setTime(next.getTime());
    }
    let rest = Math.floor((now - aniv) / 1000);
    const dias = Math.floor(rest / 86400); rest -= dias * 86400;
    const horas = Math.floor(rest / 3600); rest -= horas * 3600;
    const min = Math.floor(rest / 60);
    const seg = rest - min * 60;

    yearsUnit.hidden = anos < 1;
    if (anos >= 1) { setNum('anos', String(anos)); yearsUnit.querySelector('.u').textContent = anos === 1 ? 'ano' : 'anos'; }
    setNum('dias', dias >= 100 ? String(dias) : pad(dias));
    nums.dias.nextElementSibling.textContent = dias === 1 ? 'dia' : 'dias';
    setNum('horas', pad(horas));
    setNum('min', pad(min));
    setNum('seg', pad(seg));
    wasLive = true;
  }
  updateClock();
  setInterval(updateClock, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateClock(); });

  // ── frase que acende ────────────────────────────────────────
  const quote = document.querySelector('[data-highlight]');
  if (quote) {
    const words = [];
    const walk = node => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement('span'); s.className = 'w'; s.textContent = part;
            words.push(s); frag.appendChild(s);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) walk(child);
      }
    };
    walk(quote);
    if (reduced) words.forEach(w => w.classList.add('on'));
    else {
      let last = -1, ticking = false;
      const paint = () => {
        ticking = false;
        const r = quote.getBoundingClientRect(), vh = innerHeight;
        const start = vh * 0.85, end = vh * 0.45;
        let t = (start - r.top) / Math.max(1, (start - end) + r.height);
        t = Math.min(1, Math.max(0, t));
        const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
        const k = atEnd ? words.length : Math.round(t * words.length);
        if (k === last) return;
        last = k;
        words.forEach((w, i) => w.classList.toggle('on', i < k));
      };
      addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
      addEventListener('resize', paint);
      paint();
    }
  }

  // quando o relógio vira (às 14h de domingo, com a página aberta), sobe uma revoada de lanternas na abertura
  function burstLanterns() {
    const scene = document.querySelector('.hero .scene');
    if (scene && window.Lanternas) window.Lanternas.burst(scene, 26);
  }
})();
