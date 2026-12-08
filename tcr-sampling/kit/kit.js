/* kit3d · kit.js — entry point. Usage (in a site's index.html):
     import config from './site.config.js'; import { start } from './kit/kit.js'; start(config);
   URL flags: ?lite=1 force light mode · ?lite=0 force full quality · ?record=1 frame-by-frame capture mode */
import { render } from './render.js';
import { createStage } from './scene.js';
import { smoothScroll, splitWords, buildIntro, buildMaster, buildSections, stageHeight } from './scroll.js';

export async function start(cfg) {
  const q = new URLSearchParams(location.search);
  const record = q.get('record') === '1';
  const mobile = innerWidth < 760;
  const nav = navigator;
  const autoLite = (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) || (nav.deviceMemory && nav.deviceMemory <= 3) || nav.connection?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = q.get('lite') === '1' || (q.get('lite') !== '0' && !record && !!autoLite);
  document.documentElement.classList.toggle('is-lite', lite);
  document.documentElement.classList.toggle('is-record', record);

  render(cfg);
  const { gsap, ScrollTrigger, Flip } = window;
  gsap.registerPlugin(ScrollTrigger, Flip);
  gsap.config({ nullTargetWarn: false }); // sections are optional, so some selectors may be absent
  if (record) gsap.ticker.lagSmoothing(0);
  // section heights that depend on the config
  const st = cfg.sections.find(s => s.type === 'stage');
  if (st) document.getElementById(st.id || 'stage').style.height = stageHeight((cfg.variants || []).length) * 100 + 'vh';

  const ldBar = document.querySelector('.ld-bar i'), ldPct = document.querySelector('.ld-pct b');
  const progress = p => { ldBar.style.width = (p * 100).toFixed(0) + '%'; ldPct.textContent = (p * 100).toFixed(0); };
  let fake = 0; const fakeTimer = setInterval(() => { fake = Math.min(0.9, fake + 0.06); progress(fake); }, 120);

  let stage;
  try { stage = await createStage(cfg, { record, lite, mobile, onProgress: progress }); }
  catch (e) { console.error('kit3d: 3D stage failed', e); document.documentElement.classList.add('no-gl'); }
  clearInterval(fakeTimer); progress(1);
  setTimeout(() => document.getElementById('loader').classList.add('done'), record ? 0 : 250);

  // variant switching (UI + 3D)
  const V = cfg.variants || []; let cur = -1, nameTl;
  const $ = s => document.querySelector(s);
  const ui = {
    setVariant(i, instant = false) {
      if (i === cur && !instant) return; const first = cur < 0; cur = i; const P = V[i]; if (!P) return;
      stage?.subject.setVariant(i, instant || first);
      stage?.tintParticles(P.particle || P.chip, P.particleAlt);
      if (stage && !instant && !first) gsap.fromTo(stage.S, { burst: 1 }, { burst: 0, duration: 1.4, ease: 'power3.out', overwrite: 'auto' });
      const g = $('.bg-grad'); if (g) gsap.to(g, { overwrite: 'auto', '--g1': P.g1, '--g2': P.g2, duration: instant || first ? 0 : 0.9, ease: 'power2.inOut' });
      const nameIn = $('.st-name-in'), desc = $('.st-desc');
      if (nameIn) {
        nameTl?.kill();
        if (instant || first) { nameIn.innerHTML = P.name; desc.innerHTML = P.desc; gsap.set([nameIn, desc], { yPercent: 0, opacity: 1 }); }
        else nameTl = gsap.timeline().to([nameIn, desc], { yPercent: -110, opacity: 0, duration: 0.35, ease: 'power2.in', stagger: 0.04 })
          .add(() => { nameIn.innerHTML = P.name; desc.innerHTML = P.desc; })
          .fromTo([nameIn, desc], { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'power3.out', stagger: 0.05 });
      }
      document.querySelectorAll('.sw').forEach((b, j) => { b.classList.toggle('is-on', j === i); b.setAttribute('aria-selected', j === i); });
    },
  };
  window.__setVariant = ui.setVariant;

  smoothScroll(record);
  document.querySelectorAll('.split, .ch-h').forEach(splitWords);
  if (stage) {
    buildIntro(cfg, stage, record);
    gsap.ticker.add(() => { if (record) ScrollTrigger.update(); stage.frame(); });
  }
  const fakeStage = stage || { S: {}, C: {}, subject: { setVariant() {} } };
  buildMaster(cfg, fakeStage, ui, record);
  buildSections(cfg, fakeStage, ui, record);
  ui.setVariant(0, true);
  // textile showcase sections (separate module, loaded only when used)
  const FX = ['fabrics', 'drape', 'flipbook', 'builder', 'showcase'];
  if (cfg.sections.some(s => FX.includes(s.type))) {
    try { const m = await import('./fabric-sections.js'); await m.initFabricSections(cfg, { lite, record, mobile }); }
    catch (e) { console.error('kit3d: fabric sections failed', e); }
    ScrollTrigger.sort(); ScrollTrigger.refresh();
  }
  if (record) window.__startLoop = () => { const loop = () => { gsap.ticker.tick(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); };
  await document.fonts.ready; ScrollTrigger.refresh();
  window.__KIT__ = { cfg, stage, ui };
  window.__HATCH_READY__ = true;
}
