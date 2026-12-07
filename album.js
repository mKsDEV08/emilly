/* Emilly & Pedro: álbum (usado na página inicial e em album.html)
   - mais recente primeiro (dias e fotos de cada dia)
   - cada dia é um card que passa as fotos sozinho, como um slide
   - clicar no card abre o dia com todas as fotos; clicar numa foto amplia
*/
(() => {
  'use strict';

  const DIAS_NA_HOME = 3;          // quantos dias aparecem na página inicial
  const TEMPO_SLIDE = 3200;        // ms que cada foto fica no card
  const DIA_ESPECIAL = '2026-12-06';

  const root = document.querySelector('[data-album]');
  if (!root) return;
  const modo = root.dataset.album;          // "home" ou "pagina"

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = n => String(n).padStart(2, '0');
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const parse = iso => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return { y, m, d, wd: new Date(y, m - 1, d).getDay() }; };
  const hora = iso => { const [h, mi] = iso.slice(11, 16).split(':'); return `${+h}h${mi}`; };
  const longDate = iso => { const p = parse(iso); return `${SEMANA[p.wd]}, ${p.d} de ${MESES[p.m - 1]} de ${p.y}`; };
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // ── dados: mais recente primeiro ───────────────────────────
  const data = window.ALBUM || { fotos: [], notas: {} };
  const fotos = (data.fotos || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  const notas = data.notas || {};
  const byDay = new Map();
  for (const f of fotos) { const k = f.date.slice(0, 10); (byDay.get(k) || byDay.set(k, []).get(k)).push(f); }
  const dias = [...byDay.keys()];                     // já em ordem decrescente
  const notaDo = dia => notas[dia] || (dia === DIA_ESPECIAL ? 'O dia do sim.' : '');

  const meta = document.getElementById('album-meta');
  if (meta && fotos.length) meta.textContent = `${plural(fotos.length, 'foto', 'fotos')} em ${plural(dias.length, 'dia', 'dias')}`;

  // ── slides dos cards ───────────────────────────────────────
  const players = new Set();
  const io = new IntersectionObserver(entries => {
    for (const e of entries) e.target._player && e.target._player.visible(e.isIntersecting);
  }, { rootMargin: '0px 0px -10% 0px' });

  function player(card, imgs, bars, i0) {
    let i = 0, timer = null, isVisible = false, hover = false;
    const n = imgs.length;
    const load = k => { const im = imgs[k]; if (!im.src) im.src = im.dataset.src; return im; };
    const paint = () => {
      imgs.forEach((im, k) => im.classList.toggle('is-on', k === i));
      bars.forEach((b, k) => { b.classList.toggle('is-past', k < i); b.classList.remove('is-on'); });
      if (bars[i]) { void bars[i].offsetWidth; bars[i].classList.add('is-on'); }
      load((i + 1) % n);
    };
    const next = () => {
      const nxt = load((i + 1) % n);
      const go = () => { i = (i + 1) % n; paint(); };
      nxt.complete ? go() : (nxt.onload = nxt.onerror = () => { nxt.onload = null; go(); });
    };
    const run = () => {
      clearInterval(timer); timer = null;
      card.classList.toggle('is-paused', !(isVisible && !hover));
      if (isVisible && !hover && n > 1 && !reduced) timer = setInterval(next, TEMPO_SLIDE);
    };
    load(0); paint();
    const p = {
      visible(v) {
        if (v && !isVisible && !p.started) {   // começa um pouquinho defasado pra não virarem todos juntos
          p.started = true; isVisible = true;
          setTimeout(run, (i0 % 4) * 700);
          return;
        }
        isVisible = v; run();
      },
      destroy() { clearInterval(timer); io.unobserve(card); players.delete(p); },
    };
    card.addEventListener('pointerenter', () => { hover = true; run(); });
    card.addEventListener('pointerleave', () => { hover = false; run(); });
    card._player = p; players.add(p); io.observe(card);
    return p;
  }

  function dayCard(dia, idx, href) {
    const lista = byDay.get(dia), p = parse(dia);
    const a = el('a', 'dcard' + (dia === DIA_ESPECIAL ? ' dcard--special' : ''));
    a.href = href; a.dataset.dia = dia;
    a.setAttribute('aria-label', `${longDate(dia)}, ${plural(lista.length, 'foto', 'fotos')}. Ver todas`);
    const slides = el('div', 'dcard__slides');
    const imgs = lista.map((f, k) => {
      const im = new Image();
      im.alt = ''; im.decoding = 'async'; im.dataset.src = f.thumb;
      if (k === 0) im.loading = idx < 4 ? 'eager' : 'lazy';
      slides.appendChild(im);
      return im;
    });
    a.appendChild(slides);
    let bars = [];
    if (lista.length > 1 && lista.length <= 14 && !reduced) {
      const wrap = el('div', 'dcard__bars');
      wrap.style.setProperty('--slide', TEMPO_SLIDE + 'ms');
      bars = lista.map(() => wrap.appendChild(el('span')));
      a.appendChild(wrap);
    }
    const nota = notaDo(dia);
    a.appendChild(el('div', 'dcard__info',
      `<span class="dcard__num">${pad(p.d)}</span>` +
      `<span class="dcard__month">${MESES[p.m - 1]}${p.y !== new Date().getFullYear() ? ' ' + p.y : ''}</span>` +
      `<span class="dcard__sub">${SEMANA[p.wd]} · ${plural(lista.length, 'foto', 'fotos')}</span>` +
      (nota ? `<span class="dcard__note">${nota.replace(/</g, '&lt;')}</span>` : '')));
    player(a, imgs, bars, idx);
    return a;
  }

  function moreCard() {
    const restoDias = dias.length - DIAS_NA_HOME;
    const restoFotos = dias.slice(DIAS_NA_HOME).reduce((s, d) => s + byDay.get(d).length, 0);
    const a = el('a', 'dcard dcard--more');
    a.href = 'album.html';
    a.innerHTML =
      `<span class="dcard__more-top">${restoDias > 0 ? `+ ${plural(restoDias, 'dia', 'dias')} · ${plural(restoFotos, 'foto', 'fotos')}` : 'Todos os dias'}</span>` +
      `<span class="dcard__more-title">Ver o álbum <em>inteiro</em></span>` +
      `<span class="dcard__arrow" aria-hidden="true">→</span>`;
    const sky = el('span', 'lanterns');
    sky.setAttribute('aria-hidden', 'true');
    a.prepend(sky);
    if (window.Lanternas) window.Lanternas.fill(sky, 6);
    return a;
  }

  // ── visualizador ───────────────────────────────────────────
  const viewer = document.getElementById('viewer');
  if (viewer) {
  const vImg = document.getElementById('viewer-img');
  const vDate = document.getElementById('viewer-date');
  const vCount = document.getElementById('viewer-count');
  let lista = [], atual = 0, lastFocus = null;

  function show(i) {
    atual = (i + lista.length) % lista.length;
    const f = lista[atual];
    vImg.classList.remove('swap'); void vImg.offsetWidth; vImg.classList.add('swap');
    vImg.src = f.src;
    vImg.alt = `Foto de ${longDate(f.date)}, ${hora(f.date)}`;
    vDate.textContent = f.legenda || `${longDate(f.date)} · ${hora(f.date)}`;
    vCount.textContent = (f.legenda ? `${hora(f.date)} · ` : '') + `${atual + 1} de ${lista.length}`;
    [atual + 1, atual - 1].forEach(j => { const n = lista[(j + lista.length) % lista.length]; if (n) new Image().src = n.src; });
  }
  function openViewer(l, i, from) { lista = l; lastFocus = from; show(i); viewer.showModal(); }

  viewer.addEventListener('click', e => {
    const go = e.target.closest('[data-go]');
    if (go) { show(atual + +go.dataset.go); return; }
    if (e.target.closest('[data-close]') || e.target === viewer || e.target.classList.contains('viewer__fig')) viewer.close();
  });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(atual + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(atual - 1); }
  });
  viewer.addEventListener('close', () => { if (lastFocus) lastFocus.focus({ preventScroll: true }); });
  let tx = null, ty = null;
  viewer.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  viewer.addEventListener('touchend', e => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(atual + (dx < 0 ? 1 : -1));
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) viewer.close();
    tx = null;
  });
  window.AlbumViewer = openViewer;
  }

  // ── página inicial: só os últimos dias ─────────────────────
  if (modo === 'home') {
    const box = document.getElementById('album-dias');
    if (!fotos.length) { document.getElementById('album-vazio').hidden = false; return; }
    const grid = el('div', 'dcards dcards--home');
    dias.slice(0, DIAS_NA_HOME).forEach((d, i) => grid.appendChild(dayCard(d, i, `album.html#dia-${d}`)));
    grid.appendChild(moreCard());
    box.appendChild(grid);
    return;
  }

  // ── album.html: todos os dias, ou um dia aberto ────────────
  const box = document.getElementById('album-dias');
  const head = document.getElementById('album-head');
  let ultimoDia = null;

  function clear() { players.forEach(p => p.destroy()); box.innerHTML = ''; }

  const headTodos = head.innerHTML;

  function renderTodos() {
    clear();
    head.innerHTML = headTodos;
    const m = document.getElementById('album-meta');
    if (m && fotos.length) m.textContent = `${plural(fotos.length, 'foto', 'fotos')} em ${plural(dias.length, 'dia', 'dias')}`;
    document.title = 'Nosso álbum · Emilly & Pedro';
    if (!fotos.length) { document.getElementById('album-vazio').hidden = false; return; }
    let mes = '', grid = null;
    dias.forEach((d, i) => {
      const k = d.slice(0, 7);
      if (k !== mes) {
        mes = k;
        const p = parse(d);
        box.appendChild(el('h2', 'month', `${MESES[p.m - 1][0].toUpperCase() + MESES[p.m - 1].slice(1)} de ${p.y}`));
        grid = box.appendChild(el('div', 'dcards'));
      }
      grid.appendChild(dayCard(d, i, `#dia-${d}`));
    });
    if (ultimoDia) {
      const c = box.querySelector(`[data-dia="${ultimoDia}"]`);
      if (c) { c.scrollIntoView({ block: 'center' }); c.focus({ preventScroll: true }); }
    } else scrollTo(0, 0);
  }

  function renderDia(dia) {
    const lista = byDay.get(dia);
    if (!lista) { location.hash = ''; return; }
    clear();
    ultimoDia = dia;
    const p = parse(dia);
    document.title = `${p.d} de ${MESES[p.m - 1]} · Emilly & Pedro`;
    const wrap = el('article', 'dayview');
    const nota = notaDo(dia);
    head.innerHTML =
      `<a class="back" href="#">← Todos os dias</a>` +
      `<h1 class="pagehead__title"><span class="dayview__num">${pad(p.d)}</span> <em>${MESES[p.m - 1]}</em></h1>` +
      `<p class="pagehead__meta">${SEMANA[p.wd]}, ${p.y} · ${plural(lista.length, 'foto', 'fotos')}</p>`;
    if (nota) head.appendChild(el('p', 'pagehead__note')).textContent = nota;
    const grid = el('div', 'grid' + (lista.length === 1 ? ' grid--1' : lista.length === 2 ? ' grid--2' : ''));
    lista.forEach((f, k) => {
      const b = el('button', 'ph');
      b.type = 'button'; b.dataset.k = k;
      b.setAttribute('aria-label', `Ampliar foto das ${hora(f.date)}`);
      const im = new Image();
      im.src = f.thumb; im.width = f.w; im.height = f.h; im.loading = k < 6 ? 'eager' : 'lazy'; im.decoding = 'async';
      im.alt = `Foto de ${p.d} de ${MESES[p.m - 1]} de ${p.y}, ${hora(f.date)}`;
      im.style.aspectRatio = `${f.w} / ${f.h}`;
      const done = () => im.classList.add('loaded');
      im.addEventListener('load', done); im.addEventListener('error', done);
      if (im.complete && im.naturalWidth) done();
      b.appendChild(im); grid.appendChild(b);
    });
    grid.addEventListener('click', e => { const b = e.target.closest('.ph'); if (b && window.AlbumViewer) window.AlbumViewer(lista, +b.dataset.k, b); });

    // dia anterior / seguinte
    const pos = dias.indexOf(dia);
    const nav = el('nav', 'dayview__nav');
    nav.setAttribute('aria-label', 'Outros dias');
    if (dias[pos + 1]) { const q = parse(dias[pos + 1]); nav.appendChild(el('a', 'chip', `← ${q.d} de ${MESES[q.m - 1]}`)).href = `#dia-${dias[pos + 1]}`; }
    else nav.appendChild(el('span'));
    if (dias[pos - 1]) { const q = parse(dias[pos - 1]); nav.appendChild(el('a', 'chip', `${q.d} de ${MESES[q.m - 1]} →`)).href = `#dia-${dias[pos - 1]}`; }

    wrap.append(grid, nav);
    box.appendChild(wrap);
    scrollTo(0, 0);
  }

  function route() {
    const m = location.hash.match(/^#dia-(\d{4}-\d{2}-\d{2})$/);
    m ? renderDia(m[1]) : renderTodos();
  }
  addEventListener('hashchange', route);
  route();

})();
