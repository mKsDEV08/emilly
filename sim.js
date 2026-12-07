/* A área do sim (página inicial)
   Mostra as fotos escolhidas em sim.json: uma grande em destaque e as outras como polaroides,
   na ordem do dia. Para trocar fotos ou legendas, edite sim.json e rode o script.
*/
(() => {
  'use strict';
  const box = document.querySelector('[data-sim]');
  if (!box) return;
  const DIA = '2026-12-06';
  const data = window.ALBUM || {};
  const doDia = (data.fotos || []).filter(f => f.date.startsWith(DIA));
  let sim = (data.sim || []).slice();
  if (!sim.length) sim = doDia.slice(0, 7);          // sem sim.json: pega as do dia
  if (!sim.length) return;                           // ainda sem fotos: a área fica escondida
  box.hidden = false;

  const hora = iso => { const [h, mi] = iso.slice(11, 16).split(':'); return `${+h}h${mi}`; };
  const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  const img = (f, eager) => {
    const im = new Image();
    im.src = f.thumb; im.width = f.w; im.height = f.h; im.decoding = 'async';
    im.loading = eager ? 'eager' : 'lazy';
    im.alt = f.legenda ? `${f.legenda} (${hora(f.date)})` : `Foto das ${hora(f.date)}`;
    return im;
  };

  const destaque = sim.find(f => f.destaque) || sim[0];
  const resto = sim.filter(f => f !== destaque);

  // a foto grande
  const hero = document.getElementById('sim-destaque');
  const hb = el('button', 'sim__hero-btn');
  hb.type = 'button';
  hb.setAttribute('aria-label', 'Ampliar: ' + (destaque.legenda || 'foto do dia'));
  const big = img(destaque, true);
  big.src = destaque.src;                            // essa merece a versão grande
  hb.appendChild(big);
  hero.appendChild(hb);
  if (destaque.legenda) {
    const cap = el('figcaption', 'sim__hero-cap');
    cap.innerHTML = `<span>${destaque.legenda}</span><small>${hora(destaque.date)}</small>`;
    hero.appendChild(cap);
  }
  hb.addEventListener('click', () => window.AlbumViewer && window.AlbumViewer(sim, sim.indexOf(destaque), hb));

  // as polaroides, na ordem do dia
  const list = document.getElementById('sim-fotos');
  resto.forEach((f, k) => {
    const li = el('li', 'polaroid');
    li.style.setProperty('--tilt', `${[-2.5, 2, -1.5, 2.5, -2, 1.5][k % 6]}deg`);
    const b = el('button', 'polaroid__btn');
    b.type = 'button';
    b.setAttribute('aria-label', 'Ampliar: ' + (f.legenda || `foto das ${hora(f.date)}`));
    const frame = el('span', 'polaroid__img');
    frame.appendChild(img(f, false));
    const cap = el('span', 'polaroid__cap');
    cap.innerHTML = `<span>${f.legenda || ''}</span><small>${hora(f.date)}</small>`;
    b.append(frame, cap);
    b.addEventListener('click', () => window.AlbumViewer && window.AlbumViewer(sim, sim.indexOf(f), b));
    li.appendChild(b);
    list.appendChild(li);
  });

  // link para o dia inteiro
  const all = document.getElementById('sim-todas');
  if (all && doDia.length > sim.length) all.textContent = `Ver as ${doDia.length} fotos do dia →`;
  else if (all) all.textContent = 'Ver o dia no álbum →';

  // as polaroides entram suavemente ao rolar
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  box.querySelectorAll('.polaroid, .sim__hero').forEach(n => io.observe(n));
})();
