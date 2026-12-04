'use strict';
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const HAS_GSAP = !!(window.gsap && window.ScrollTrigger);
const { categorias, ING } = window.MENU;
const CAT = Object.fromEntries(categorias.map(c => [c.id, c]));
const state = {};            // modelo: { hamburguesas: 0, perros: 1, papas: 1, bebidas: 0 } = plato activo
const running = new Map();   // <section.cat> → timeline de cambio en curso
let current = null;          // <section.cat> que cruza el centro de la pantalla (teclado)
let marqTweens = [];

// Red de seguridad: si algo falla, nada se queda invisible.
addEventListener('error', () => document.documentElement.classList.remove('js'));
if (!HAS_GSAP) document.documentElement.classList.remove('js');

renderMenu();
initNav();
initMenuControls();
if (HAS_GSAP) initMotion();
document.fonts?.ready.then(() => $$('.cat').forEach(sec => centerPill(sec, state[sec.id], false)));

function renderMenu() {
  const tpl = $('#tpl-cat');
  categorias.forEach((cat, ci) => {
    const sec = document.getElementById(cat.id);
    sec.dataset.tema = cat.tema;
    sec.append(tpl.content.cloneNode(true));
    const h = $('.cat__title', sec);
    h.id = 't-' + cat.id;
    h.textContent = cat.titulo;
    $('.cat__wm', sec).textContent = cat.marcaDeAgua;
    const pills = $('.pills', sec);
    pills.setAttribute('aria-label', 'Platos de ' + cat.titulo);
    pills.innerHTML = cat.platos.map((p, i) => `
      <button class="pill" type="button" data-i="${i}" aria-pressed="false">
        <span class="pill__thumb"><img src="${p.miniatura.src}" width="${p.miniatura.width}" height="${p.miniatura.height}" alt="" loading="lazy" decoding="async"></span>
        <span class="pill__txt"><span class="pill__name">${p.nombre}</span><span class="pill__sub">${p.subtitulo}</span></span>
        <span class="pill__price">${p.precio}</span>
      </button>`).join('');
    $('.dots', sec).innerHTML = categorias.map((c, j) =>
      `<a class="dots__dot" href="#${c.id}" aria-label="Ir a ${c.titulo}"${j === ci ? ' aria-current="true"' : ''}></a>`).join('');
    state[cat.id] = cat.activoInicial;
    applyDish(sec, cat.activoInicial);
    centerPill(sec, cat.activoInicial, false);
  });
}

function applyDish(sec, i) {
  const d = CAT[sec.id].platos[i];
  Object.assign($('.dish__img', sec), { width: d.imagen.width, height: d.imagen.height, src: d.imagen.src, alt: d.imagen.alt });
  $$('.slot__img', sec).forEach((img, k) => {
    const g = ING[d.imagenesIngredientes[k]];
    Object.assign(img, { width: g.w, height: g.h, src: g.src });
  });
  $('.bubble--l .globo__txt', sec).textContent = d.etiquetas[0];
  $('.bubble--r .globo__txt', sec).textContent = d.etiquetas[1];
  $('.cat__line', sec).textContent = d.ingredientes.join(' · ');
  $('.cat__ph', sec).hidden = !d.imagen.placeholder;
  $('.ph', sec).textContent = 'PLACEHOLDER · ' + d.nombre.toLowerCase();
  $$('.pill', sec).forEach((p, k) => p.setAttribute('aria-pressed', String(k === i)));
}

function centerPill(sec, i, smooth) {
  const box = $('.pills', sec), p = box.children[i];
  if (!p || box.scrollWidth <= box.clientWidth) return;            // escritorio: no hay scroll
  box.scrollTo({ left: p.offsetLeft - (box.clientWidth - p.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
}

function announce(sec, i) {
  const d = CAT[sec.id].platos[i];
  $('.cat__live', sec).textContent = `${d.nombre}, ${d.subtitulo}, ${d.precio}`;
}

function step(sec, d) { goTo(sec, state[sec.id] + d, d); }

function goTo(sec, i, dir) {
  const n = CAT[sec.id].platos.length;
  i = ((i % n) + n) % n;                                  // las flechas dan la vuelta
  if (i === state[sec.id]) return;
  running.get(sec)?.progress(1);                          // termina el cambio anterior (ejecuta su .call)
  state[sec.id] = i;
  centerPill(sec, i, !RM.matches);
  announce(sec, i);
  if (!HAS_GSAP) return applyDish(sec, i);

  const dish  = $('.dish__img', sec);
  const ings  = $$('.slot__img', sec);
  const fades = $$('.globo, .cat__line, .ph', sec);       // crossfade de globos, línea y etiqueta
  let tl;
  if (RM.matches) {                                       // reduced-motion: fundido de 0.2 s
    tl = gsap.timeline()
      .to([dish, ...ings, ...fades], { opacity: 0, duration: .1 })
      .call(() => applyDish(sec, i))
      .to([dish, ...ings, ...fades], { opacity: 1, duration: .1 });
  } else {                                                // 0.7 s, power3.out
    tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      .to(dish,  { xPercent: -30 * dir, scale: .9, opacity: 0, filter: 'blur(8px)', duration: .25 }, 0)
      .to(ings,  { scale: .4, opacity: 0, duration: .2, stagger: .01 }, 0)
      .to(fades, { opacity: 0, duration: .2 }, 0)
      .call(() => applyDish(sec, i), null, .25)
      .fromTo(dish, { xPercent: 30 * dir, scale: .9, opacity: 0, filter: 'blur(8px)' },
                    { xPercent: 0, scale: 1, opacity: 1, filter: 'blur(0px)', duration: .45, immediateRender: false }, .25)
      .fromTo(ings, { scale: .4, opacity: 0 },
                    { scale: 1, opacity: 1, duration: .35, stagger: .02, immediateRender: false }, .25)
      .to(fades, { opacity: 1, duration: .3 }, .4)
      .set(dish, { clearProps: 'filter' });
  }
  running.set(sec, tl);
  tl.eventCallback('onComplete', () => running.delete(sec));
}

function initMenuControls() {
  $$('.cat').forEach(sec => {
    sec.addEventListener('click', e => {
      const pill = e.target.closest('.pill');
      if (pill) { const i = +pill.dataset.i; goTo(sec, i, i > state[sec.id] ? 1 : -1); return; }
      if (e.target.closest('.arrow--prev')) step(sec, -1);
      if (e.target.closest('.arrow--next')) step(sec, 1);
    });
    // Swipe: solo táctil o lápiz; umbral de 50 px y gesto más horizontal que vertical.
    // .cat__scene tiene touch-action: pan-y, así el scroll vertical sigue siendo nativo.
    const scene = $('.cat__scene', sec);
    let s = null;
    scene.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') s = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
    scene.addEventListener('pointerup', e => {
      if (!s || e.pointerId !== s.id) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      s = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) step(sec, dx < 0 ? 1 : -1);
    });
    scene.addEventListener('pointercancel', () => { s = null; });
  });

  // Bloque "en pantalla" = el que cruza la línea central del viewport
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) current = e.target;
    else if (current === e.target) current = null;
  }), { rootMargin: '-50% 0px -50% 0px' });
  $$('.cat').forEach(sec => io.observe(sec));

  // Teclado ← →: el bloque con foco o, si no hay, el que está en pantalla
  document.addEventListener('keydown', e => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.target.closest('input, textarea, select, .nav, .stories')) return;
    const sec = e.target.closest('.cat') || current;
    if (!sec) return;
    e.preventDefault();
    const onPill = e.target.classList.contains('pill');
    step(sec, e.key === 'ArrowRight' ? 1 : -1);
    if (onPill) $('.pills', sec).children[state[sec.id]].focus();   // el foco sigue a la píldora activa
  });
}

function initNav() {
  const nav = $('#nav'), burger = $('.nav__burger', nav), ddBtn = $('.nav__dd-btn', nav), dd = ddBtn.parentElement;
  const setDD = open => { dd.classList.toggle('is-open', open); ddBtn.setAttribute('aria-expanded', String(open)); };
  const setPanel = open => {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  };
  ddBtn.addEventListener('click', () => setDD(ddBtn.getAttribute('aria-expanded') !== 'true'));
  burger.addEventListener('click', () => setPanel(burger.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', e => { if (e.target.closest('a')) { setDD(false); setPanel(false); } });
  dd.addEventListener('focusout', e => { if (!dd.contains(e.relatedTarget)) setDD(false); });
  nav.addEventListener('focusout', e => { if (!nav.contains(e.relatedTarget)) setPanel(false); });
  document.addEventListener('click', e => {
    if (!dd.contains(e.target)) setDD(false);
    if (!nav.contains(e.target)) setPanel(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (ddBtn.getAttribute('aria-expanded') === 'true') { setDD(false); ddBtn.focus(); }
    else if (nav.classList.contains('is-open')) { setPanel(false); burger.focus(); }
  });
  // Scroll suave para enlaces internos (respeta scroll-padding-top del nav fijo)
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]:not(.skip)'), id = a?.getAttribute('href');
    const t = id && id.length > 1 && document.getElementById(id.slice(1));
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth' });
    history.replaceState(null, '', id);
  });
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 40);   // nativo: funciona sin GSAP
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function initMotion() {
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  const run = fns => { const offs = fns.map(f => f()).filter(Boolean); return () => offs.forEach(off => off()); };
  const MOTION = '(prefers-reduced-motion: no-preference)';
  const HOVER  = MOTION + ' and (hover: hover) and (pointer: fine)';
  mm.add(MOTION, () => run([heroIntro, heroScroll, reveals, marquee, menuColors, floats, moto]));
  mm.add(HOVER, () => run([heroMouse, menuMouse, marqueeHover]));
  mm.add(HOVER + ' and (min-width: 1024px)', () => run([fan]));
}

function heroIntro() {
  const h = $('#inicio');
  gsap.timeline({ defaults: { ease: 'power3.out', duration: .8 } })
    .fromTo($$('.hero__title .line', h), { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: .1 }, 0)
    .fromTo($('.hero__script > span', h), { y: 40, opacity: 0 }, { y: 0, opacity: 1 }, .2)
    .from($('.hero__plate img', h), { scale: .92, duration: 1.2 }, 0)
    .fromTo($$('.hero__ing img', h), { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, stagger: .06 }, .3)
    .fromTo($$('.hero__sello .sello, .hero__cta > div', h), { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: .1 }, .5)
    .fromTo($('.pill--hero', h), { opacity: 0 }, { opacity: 1 }, .6);
  // La píldora flota ±6 px en bucle. Usa y; la entrada solo usa opacity, así que no chocan.
  gsap.fromTo($('.pill--hero', h), { y: -6 }, { y: 6, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
}

function heroScroll() {
  const h = $('#inicio');
  [['blur', -20], ['plate', -6], ['sharp', -40]].forEach(([layer, yp]) =>
    gsap.to($$(`[data-layer="${layer}"] > img`, h), { yPercent: yp, ease: 'none',
      scrollTrigger: { trigger: h, start: 'top top', end: 'bottom top', scrub: true } }));
}

function heroMouse() {
  const h = $('#inicio'), D = { blur: 10, plate: 15, sharp: 25 };
  const items = $$('[data-layer]', h).map(w => ({ d: D[w.dataset.layer],
    x: gsap.quickTo(w.firstElementChild, 'x', { duration: .8, ease: 'power3' }),
    y: gsap.quickTo(w.firstElementChild, 'y', { duration: .8, ease: 'power3' }) }));
  const move = e => {
    const b = h.getBoundingClientRect();
    const nx = (e.clientX - b.left) / b.width * 2 - 1, ny = (e.clientY - b.top) / b.height * 2 - 1;
    items.forEach(it => { it.x(nx * it.d); it.y(ny * it.d); });
  };
  const leave = () => items.forEach(it => { it.x(0); it.y(0); });
  h.addEventListener('pointermove', move);
  h.addEventListener('pointerleave', leave);
  return () => { h.removeEventListener('pointermove', move); h.removeEventListener('pointerleave', leave); };
}

function reveals() {
  $$('.sec').forEach(sec => {
    const els = $$('[data-reveal]', sec), pops = $$('[data-pop]', sec);
    if (els.length) gsap.fromTo(els, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'power3.out', stagger: .1,
      scrollTrigger: { trigger: sec, start: 'top 75%', once: true } });
    if (pops.length) gsap.fromTo(pops, { scale: .3, rotation: -12, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1,
      duration: .7, ease: 'back.out(2)', stagger: .12, scrollTrigger: { trigger: sec, start: 'top 70%', once: true } });
  });
}

function marquee() {
  const sec = $('.marq');
  marqTweens = [
    gsap.fromTo($('.marq__row--1 .marq__track', sec), { xPercent: -50 }, { xPercent: 0,   duration: 40, ease: 'none', repeat: -1, paused: true }), // →
    gsap.fromTo($('.marq__row--2 .marq__track', sec), { xPercent: 0 },   { xPercent: -50, duration: 40, ease: 'none', repeat: -1, paused: true }), // ←
  ];
  ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top',
    onToggle: s => marqTweens.forEach(t => t.paused(!s.isActive)) });
}

function marqueeHover() {
  const sec = $('.marq');
  const over = () => gsap.to(marqTweens, { timeScale: 0, duration: .4, overwrite: true });
  const out  = () => gsap.to(marqTweens, { timeScale: 1, duration: .4, overwrite: true });
  sec.addEventListener('pointerenter', over);
  sec.addEventListener('pointerleave', out);
  return () => { sec.removeEventListener('pointerenter', over); sec.removeEventListener('pointerleave', out); };
}

function menuColors() {
  const menu = $('#menu'), cats = $$('.cat', menu);
  const bg = el => getComputedStyle(el).getPropertyValue('--bg').trim();   // "#F5B50F"…
  menu.classList.add('is-blend');
  gsap.set(menu, { backgroundColor: bg(cats[0]) });
  cats.slice(1).forEach((sec, i) => gsap.fromTo(menu, { backgroundColor: bg(cats[i]) }, {
    backgroundColor: bg(sec), ease: 'none', immediateRender: false,
    scrollTrigger: { trigger: sec, start: 'top 60%', end: 'top 20%', scrub: true } }));
  return () => menu.classList.remove('is-blend');
}

function floats() {
  const P = [[5.2, 4.1], [6.3, 7.4], [4.4, 6.0], [7.8, 5.1], [5.6, 7.0], [6.8, 4.6]];  // periodos x/y en s por hueco b1…s4
  $$('.cat').forEach(sec => {
    const tws = $$('.slot__img', sec).flatMap((img, k) => [
      gsap.fromTo(img, { x: -4 }, { x: 4, duration: P[k][0] / 2, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true }),
      gsap.fromTo(img, { y: -4 }, { y: 4, duration: P[k][1] / 2, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true }).progress(.5), // desfase = coseno
    ]);
    ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: s => tws.forEach(t => t.paused(!s.isActive)) });
  });
}

function menuMouse() {
  const offs = $$('.cat').map(sec => {
    const items = $$('.slot', sec).map(s => ({ f: s.matches('.slot--b1, .slot--b2') ? 6 : 14,   // px máximos
      x: gsap.quickTo(s.firstElementChild, 'x', { duration: 1.2, ease: 'power3' }),            // .slot__m, con retraso
      y: gsap.quickTo(s.firstElementChild, 'y', { duration: 1.2, ease: 'power3' }) }));
    const move = e => {
      const b = sec.getBoundingClientRect();
      const nx = (e.clientX - b.left) / b.width * 2 - 1, ny = (e.clientY - b.top) / b.height * 2 - 1;
      items.forEach(it => { it.x(nx * it.f); it.y(ny * it.f); });
    };
    const leave = () => items.forEach(it => { it.x(0); it.y(0); });
    sec.addEventListener('pointermove', move);
    sec.addEventListener('pointerleave', leave);
    return () => { sec.removeEventListener('pointermove', move); sec.removeEventListener('pointerleave', leave); };
  });
  return () => offs.forEach(f => f());
}

function moto() {
  const img = $('.pres__moto img');
  gsap.fromTo(img, { xPercent: -80, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.1, ease: 'power3.out',
    scrollTrigger: { trigger: '#presentacion', start: 'top 70%', once: true } });
  const vib = gsap.fromTo(img, { y: -1.5, rotation: -.5 }, { y: 1.5, rotation: .5, duration: .08, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true });
  ScrollTrigger.create({ trigger: '#presentacion', start: 'top bottom', end: 'bottom top', onToggle: s => vib.paused(!s.isActive) });
}

function fan() {
  const sec = $('#redes');
  const qs = $$('.story', sec).map((c, i) => ({ k: i - 5,
    x: gsap.quickTo(c, 'x', { duration: .6, ease: 'power3' }),
    r: gsap.quickTo(c, 'rotation', { duration: .6, ease: 'power3' }) }));
  const move = e => {
    const b = sec.getBoundingClientRect();
    const m = gsap.utils.clamp(-1, 1, (e.clientX - b.left) / b.width * 2 - 1), a = Math.abs(m);
    qs.forEach(q => { q.x(q.k * 14 * a + m * 24); q.r(q.k * 1.5 * a + m * 4); });
  };
  const leave = () => qs.forEach(q => { q.x(0); q.r(0); });
  sec.addEventListener('pointermove', move);
  sec.addEventListener('pointerleave', leave);
  return () => { sec.removeEventListener('pointermove', move); sec.removeEventListener('pointerleave', leave); };
}
