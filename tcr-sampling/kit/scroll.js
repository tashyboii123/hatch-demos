/* kit3d · scroll.js
   Lenis smooth scroll + one master GSAP ScrollTrigger timeline (hero → flight chapters → variant stage → exit)
   + independent section effects (collage burst, word reveals, tiles, gallery filters, counters, banner, steps, media, toast). */
import { BASE_STATE } from './scene.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function smoothScroll(record) {
  const { gsap, ScrollTrigger } = window;
  if (record || !window.Lenis || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update); window.__lenis = lenis;
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return; const el = $(id); if (!el) return;
    e.preventDefault(); lenis.scrollTo(el, { duration: 1.6 });
  }));
  return lenis;
}

export function splitWords(el) {
  if (el.dataset.split) return el; el.dataset.split = 1;
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) { const parts = c.textContent.split(/(\s+)/); const f = document.createDocumentFragment(); parts.forEach(p => { if (!p) return; if (/^\s+$/.test(p)) f.append(' '); else { const s = document.createElement('span'); s.className = 'w'; s.innerHTML = `<i>${p}</i>`; f.append(s); } }); c.replaceWith(f); }
    else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
  });
  walk(el); return el;
}

/* camera key for the current viewport: desktop key merged with its mobile override */
const shot = (cfg, o, mobile) => o ? { ...(o.cam || {}), ...(mobile && o.camMobile ? o.camMobile : {}) } : {};

export function buildIntro(cfg, stage, record) {
  const { gsap } = window; const { S, C } = stage; const m = innerWidth < 760;
  const hero = cfg.sections.find(s => s.type === 'hero') || {};
  const k = { ...shot(cfg, hero, m), ...(hero.set || {}) }; Object.assign(S, k); Object.assign(C, k);
  const intro = cfg.intro || { intro: 1.9, rootRot: -0.9 };
  Object.entries(intro).forEach(([key, v]) => { C[key] = v; });
  const tl = gsap.timeline({ delay: record ? 0 : 0.35 });
  tl.from('.giant span', { yPercent: 60, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08 })
    .from('.hero-kicker', { opacity: 0, y: 10, duration: 0.8 }, '<0.2')
    .from('.hero-copy > *', { opacity: 0, y: 24, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, '<0.2')
    .from('.mini-card', { opacity: 0, y: 40, rotate: 4, duration: 1, ease: 'power3.out' }, '<0.15')
    .from('.nav > *', { opacity: 0, y: -14, duration: 0.8, stagger: 0.06 }, '<');
  gsap.to('.mini-card', { y: -10, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.6 });
}

export function buildMaster(cfg, stage, ui, record) {
  const { gsap, ScrollTrigger } = window; const { S } = stage; const m = innerWidth < 760;
  const fl = cfg.sections.find(s => s.type === 'flight');
  const st = cfg.sections.find(s => s.type === 'stage');
  const V = cfg.variants || [];
  const n = fl ? fl.chapters.length : 0;
  const tStage = fl ? 2 + n : 1;              // stage section reaches the top
  const H = st ? stageHeight(V.length) : 0;  // stage section height in viewports
  const END = st ? tStage + H : (fl ? 2 + n : 1);
  const bgEl = $('#bg'), grad = $('.bg-grad'), nav = $('.nav');
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  const hero = cfg.sections.find(s => s.type === 'hero') || {};
  const to = (o, at, dur, ease = 'power1.inOut') => { const k = { ...shot(cfg, o, m), ...(o.set || {}) }; if (Object.keys(k).length) tl.to(S, { ...k, duration: dur, ease }, at); };

  // hero scroll-out
  tl.to('.hero-back', { yPercent: -28, opacity: hero.backFade ?? 0.15, duration: 1 }, 0);
  tl.to('.hero-front', { yPercent: -18, opacity: 0, duration: 0.7 }, 0);
  if (hero.out) to(hero.out, 0, 0.85);
  if (cfg.stageBg) tl.to(bgEl, { backgroundColor: cfg.stageBg, duration: 0.55 }, 0.45);
  if (hero.glowOut !== false) tl.to('.bg-glow', { opacity: 0.35, duration: 0.8 }, 0.2);

  // flight chapters
  if (fl) {
    fl.chapters.forEach((c, i) => to(c, i ? 1 + i - 0.12 : 0.9, c.dur || 0.55));
    tl.to('.flight-progress b', { scaleX: 1, duration: n }, 1);
    $$('.chapter').forEach((ch, i) => {
      const a = 1 + i;
      tl.fromTo(ch, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.18, ease: 'power2.out' }, a + 0.04)
        .to(ch, { autoAlpha: 0, y: -50, duration: 0.15, ease: 'power2.in' }, a + (i === n - 1 ? 1.05 : 0.82));
    });
    $$('.fcard').forEach(c => {
      const at = 1 + parseFloat(c.dataset.at) * n, d = parseFloat(c.dataset.depth);
      tl.fromTo(c, { y: 160 * d, opacity: 0, scale: 0.88 }, { y: 0, opacity: 1, scale: 1, duration: 0.22, ease: 'power2.out' }, at)
        .to(c, { y: -60 * d, duration: 0.4 }, at + 0.22)
        .to(c, { y: -200 * d, opacity: 0, duration: 0.2, ease: 'power2.in' }, at + 0.62);
    });
  }

  // into the stage (waypoints spread over the unit before it pins), particles + gradient up
  let stepAt = 0, stepLen = 1;
  if (st) {
    const w = st.waypoints || [], t0 = tStage - 1;
    w.forEach((p, i) => to(p, t0 + i * (0.65 / Math.max(1, w.length)), 0.65 / Math.max(1, w.length), i ? 'none' : 'power1.in'));
    to(st, t0 + 0.65, 0.45, 'power2.out');
    tl.to(S, { part: 1, duration: 0.7 }, t0 + 0.3);
    tl.to(grad, { opacity: 1, duration: 0.6 }, t0 + 0.3);
    tl.from('.st-top, .st-specs, .swatches', { opacity: 0, y: 60, duration: 0.5, stagger: 0.08, ease: 'power2.out' }, t0 + 0.5);
    const hold = END - 1 - tStage;
    tl.to(S, { orbit: st.orbit ?? 0.85, duration: hold + 0.4 }, tStage);
    (st.during || []).forEach(d => tl.to(S, { ...d.set, duration: d.dur || 1, ease: d.ease || 'power1.inOut' }, tStage + (d.at || 0) * hold));
    stepAt = tStage + 0.15; stepLen = (hold - 0.15) / Math.max(1, V.length);
    // exit: whatever the site wants (fly away, close the book…), particles out, canvas fades under the next section
    const ex = cfg.exit || { set: { rootZ: 9 } };
    if (ex.set) tl.to(S, { ...ex.set, duration: ex.dur || 0.9, ease: ex.ease || 'power2.in' }, END - 1);
    tl.to(S, { part: 0, duration: 0.6 }, END - 0.8);
    tl.to(S, { glo: 0, duration: 0.15 }, END - 0.15);
  } else tl.to(S, { glo: 0, duration: 0.2 }, END - 0.2);
  tl.to({}, { duration: 0.001 }, END);

  let lastAuto = -1;
  const endEl = st ? $('#' + (st.id || 'stage')).nextElementSibling : null;
  ScrollTrigger.create({
    animation: tl, trigger: '.hero', start: 'top top',
    end: () => '+=' + END * innerHeight,
    scrub: record ? true : 0.7, invalidateOnRefresh: true,
    onUpdate(self) {
      const t = self.progress * END;
      nav.classList.toggle('on-stage', t > 0.75 && t < END - 0.1);
      if (st && V.length) {
        const idx = Math.max(0, Math.min(V.length - 1, Math.floor((t - stepAt) / stepLen)));
        if (idx !== lastAuto) { lastAuto = idx; if (t > tStage - 0.5 || idx === 0) ui.setVariant(idx); }
      }
    },
  });
  return { END, endEl };
}
export const stageHeight = v => Math.max(3, 1.4 + v * 0.6 + 1);

export function buildSections(cfg, stage, ui, record) {
  const { gsap, ScrollTrigger, Flip } = window; const m = () => innerWidth < 760; const scrub = record ? true : 0.7;
  $$('.sw').forEach(b => b.addEventListener('click', () => ui.setVariant(+b.dataset.i, false, true)));

  // nav tone follows the section under it
  $$('[data-tone=light]').forEach(sec => ScrollTrigger.create({ trigger: sec, start: 'top 40px', end: 'bottom 40px', toggleClass: { targets: '.nav', className: 'on-light' } }));

  // collage burst
  $$('.collage-sec').forEach(sec => {
    const imgs = $$('.collage img', sec);
    const px = v => { v = v.trim(); const n = parseFloat(v); return v.endsWith('vw') ? n * innerWidth / 100 : v.endsWith('vh') ? n * innerHeight / 100 : n; };
    const ctl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 60%', end: 'bottom bottom', scrub: record ? true : 0.8, invalidateOnRefresh: true } });
    imgs.forEach((im, i) => ctl.fromTo(im, { xPercent: -50, yPercent: -50, x: 0, y: 40, rotate: 0, scale: 0.35, opacity: 0 }, {
      x: () => px(getComputedStyle(im).getPropertyValue('--tx')) * (m() ? 0.8 : 1), y: () => px(getComputedStyle(im).getPropertyValue('--ty')),
      rotate: () => parseFloat(getComputedStyle(im).getPropertyValue('--r')), scale: 1, opacity: 1, duration: 1, ease: 'power3.out' }, i * 0.06));
    ctl.to({}, { duration: 0.6 });
    gsap.from($$('.collage-h .w > i', sec), { yPercent: 110, duration: 1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: sec, start: 'top 35%' } });
    gsap.from($$('.chips .chip', sec), { y: 20, opacity: 0, duration: 0.6, stagger: 0.07, scrollTrigger: { trigger: sec, start: 'top 20%' } });
  });

  // word reveals + sub fades
  $$('.sec-head h2.split').forEach(h => gsap.from($$('.w > i', h), { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: h, start: 'top 88%' } }));
  $$('.sec-sub, .sec-head .eyebrow').forEach(el => gsap.from(el, { opacity: 0, y: 20, duration: 0.8, scrollTrigger: { trigger: el, start: 'top 92%' } }));

  // tiles, cards, steps rise with stagger
  ScrollTrigger.batch('.tile', { start: 'top 90%', onEnter: b => gsap.from(b, { y: 70, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1 }) });
  ScrollTrigger.batch('.card', { start: 'top 94%', onEnter: b => gsap.from(b, { y: 60, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07 }) });
  ScrollTrigger.batch('.step', { start: 'top 88%', onEnter: b => gsap.from(b, { y: 50, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12 }) });
  $$('.steps-sec').forEach(sec => gsap.fromTo($('.steps-line b', sec), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top 70%', end: 'bottom 70%', scrub } }));
  ScrollTrigger.batch('.office, .qform', { start: 'top 92%', onEnter: b => gsap.from(b, { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1 }) });

  // media: clip-path reveal scrubbed to scroll, video plays only while visible
  $$('.media-sec').forEach(sec => {
    const fr = $('.media-frame', sec), v = $('video', sec);
    gsap.fromTo(fr, { clipPath: 'inset(14% 18% 14% 18% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 18px)', ease: 'none', scrollTrigger: { trigger: sec, start: 'top 85%', end: 'center 55%', scrub } });
    gsap.fromTo($('img, video', fr), { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub } });
    if (v) ScrollTrigger.create({ trigger: sec, start: 'top 90%', end: 'bottom 10%', onToggle: s => { if (s.isActive) { if (!v.src) v.src = v.dataset.src; if (!record) v.play().catch(() => {}); } else v.pause(); } });
  });

  // counters
  $$('.count').forEach(el => {
    const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), plain = el.dataset.plain; const o = { v: 0 };
    const fmt = v => plain ? v.toFixed(dec) : v.toLocaleString('en-GB', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    gsap.to(o, { v: to, duration: 1.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' },
      onUpdate: () => { el.textContent = fmt(o.v); }, onComplete: () => { el.textContent = fmt(to); } });
  });

  // gallery filters (GSAP Flip)
  $$('.gallery-sec').forEach(sec => {
    const cards = $$('.card', sec);
    $$('.filters .chip', sec).forEach(btn => btn.addEventListener('click', () => {
      $$('.filters .chip', sec).forEach(b => b.classList.toggle('is-on', b === btn));
      const f = btn.dataset.f, state = Flip.getState(cards);
      cards.forEach(c => c.classList.toggle('is-hidden', f !== 'all' && !c.dataset.tags.split(' ').includes(f)));
      Flip.from(state, { duration: 0.6, ease: 'power3.inOut', scale: true, absolute: false, onEnter: el => gsap.fromTo(el, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.5 }), onLeave: el => gsap.to(el, { opacity: 0, scale: 0.9, duration: 0.3 }) });
    }));
  });

  // banner
  $$('.banner-sec').forEach(sec => {
    gsap.from($('.b-h', sec), { yPercent: 40, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: sec, start: 'top 75%' } });
    const bi = $('.b-img', sec); if (bi) gsap.fromTo(bi, { rotate: -14, xPercent: 18 }, { rotate: m() ? -4 : -7, xPercent: 0, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'center center', scrub } });
  });

  // demo-only buttons + form
  const toast = $('.toast'); let tt;
  const show = e => { e.preventDefault(); toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2600); };
  $$('.demo-only').forEach(a => a.addEventListener('click', show));
  $$('.demo-form').forEach(f => f.addEventListener('submit', show));
}
