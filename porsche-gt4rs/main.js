/* GT4 RS concept · Hatch Dev
   Scroll-driven 3D storytelling: three.js scene + GSAP ScrollTrigger master timeline + Lenis smooth scroll. */
import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/meshopt_decoder.module.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const RECORD = /[?&]record=1/.test(location.search);
const { gsap, ScrollTrigger, Flip } = window;
gsap.registerPlugin(ScrollTrigger, Flip);
const mobile = () => innerWidth < 760;
if (RECORD) gsap.ticker.lagSmoothing(0);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!RECORD && window.Lenis && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const el = $(id); if (!el) return; e.preventDefault();
    lenis.scrollTo(el, { duration: 1.6 });
  }));
}

/* ---------------- paints ---------------- */
const PAINTS = [
  { name: 'Guards<br>Red', desc: 'The classic. Loud before it even starts.', car: '#8a0a13', g1: '#9a1019', g2: '#2b0407', chip: '#c3121f' },
  { name: 'Python<br>Green', desc: 'The colour of a very good lap time.', car: '#16782c', g1: '#15702a', g2: '#03200b', chip: '#38b04f' },
  { name: 'Shark<br>Blue', desc: 'Electric, a little bit unreasonable.', car: '#183c9e', g1: '#1d43a8', g2: '#040e30', chip: '#3a6cf0' },
  { name: 'Racing<br>Yellow', desc: 'For people who want to be seen at 9,000 rpm.', car: '#dba200', g1: '#b88d00', g2: '#2e2200', chip: '#ffd21f' },
];

/* ---------------- renderer / scene ---------------- */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(RECORD ? (window.devicePixelRatio || 1) : Math.min(window.devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.62;

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 8, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0xffffff, 0.9); rim.position.set(-6, 3, -6); scene.add(rim);
scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 0.35));

const world = new THREE.Group(); scene.add(world);
const carRoot = new THREE.Group(); world.add(carRoot);

/* soft contact shadow */
function radialTex(inner = 'rgba(0,0,0,0.85)') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 64, 4, 128, 64, 124);
  gr.addColorStop(0, inner); gr.addColorStop(0.45, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const shadowMat = new THREE.MeshBasicMaterial({ map: radialTex(), transparent: true, depthWrite: false, opacity: 0.75, toneMapped: false });
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.4), shadowMat);
shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.004; carRoot.add(shadow);

/* paint material (replaces the model's palette paint so it can be recoloured) */
const paintMat = new THREE.MeshPhysicalMaterial({ color: PAINTS[0].car, metalness: 0.05, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.4 });
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0d10, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1 });

/* ---------------- particles: floating carbon & paint flakes ---------------- */
function weaveTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const v = ((x + y) % 2) ? 200 : 140; g.fillStyle = `rgb(${v},${v},${v})`;
    if ((x + y) % 2) g.fillRect(x * 8, y * 8 + 1, 8, 6); else g.fillRect(x * 8 + 1, y * 8, 6, 8);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
}
const PCOUNT = mobile() ? 70 : 120;
const pGeo = new THREE.BoxGeometry(1, 1, 0.08);
const pMat = new THREE.MeshStandardMaterial({ map: weaveTex(), metalness: 0.55, roughness: 0.35 });
const particles = new THREE.InstancedMesh(pGeo, pMat, PCOUNT);
particles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
const pData = [];
const rnd = (a, b) => a + Math.random() * (b - a);
let seed = 7; const srand = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // deterministic for recording
for (let i = 0; i < PCOUNT; i++) {
  const a = srand() * Math.PI * 2, r = 2.7 + srand() * 3.2;
  pData.push({
    a, r, y: -0.3 + srand() * 3.0, s: 0.045 + Math.pow(srand(), 2.2) * 0.12,
    rx: srand() * 6, ry: srand() * 6, vx: (srand() - 0.5) * 1.6, vy: (srand() - 0.5) * 1.6,
    drift: 0.04 + srand() * 0.12, ph: srand() * 6.28, carbon: srand() < 0.45,
  });
}
const tmpO = new THREE.Object3D(); const tmpC = new THREE.Color();
function tintParticles(hex) {
  const chip = new THREE.Color(hex);
  pData.forEach((p, i) => { tmpC.copy(p.carbon ? new THREE.Color('#2a2a2e') : chip); particles.setColorAt(i, tmpC); });
  particles.instanceColor.needsUpdate = true;
}
tintParticles(PAINTS[0].chip);
world.add(particles);

/* ---------------- state driven by scroll ---------------- */
const S = { mf: 1, px: 5.6, py: 1.35, pz: 6.6, tx: 0, ty: 0.6, tz: 0, sx: 0, sy: 0.1, orbit: 0, part: 0, burst: 0, carZ: 0, carRot: 0, intro: 1, glo: 1 };
const C = { ...S }; // smoothed copy
const mouse = { x: 0, y: 0, cx: 0, cy: 0 };
if (!RECORD) addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });

/* desktop / mobile key frames: camera position, look target, screen shift (fraction of viewport) */
function K() {
  const m = mobile();
  return {
    hero:  { mf: m ? 1 : 1, px: 5.6, py: 1.35, pz: 6.6, tx: 0, ty: 0.6, tz: 0, sx: 0, sy: m ? 0.04 : 0.13 },
    hero2: { mf: m ? 1.25 : 1, px: 4.6, py: 1.05, pz: 6.2, tx: 0, ty: 0.55, tz: 0.4, sx: m ? 0 : 0.08, sy: m ? -0.08 : 0.02 },
    nose:  { mf: m ? 1.5 : 1, px: 2.5, py: 0.72, pz: 4.7, tx: 0.15, ty: 0.42, tz: 1.3, sx: m ? 0 : 0.17, sy: m ? -0.14 : 0 },
    side:  { mf: m ? 1.45 : 1, px: 6.3, py: 0.9, pz: -0.5, tx: 0, ty: 0.55, tz: -0.45, sx: m ? 0 : 0.16, sy: m ? -0.12 : 0 },
    rear:  { mf: m ? 1.45 : 1, px: 3.3, py: 2.15, pz: -5.0, tx: 0, ty: 0.95, tz: -1.4, sx: m ? 0 : 0.16, sy: m ? -0.12 : 0 },
    way1:  { mf: m ? 1.3 : 1, px: 7.2, py: 2.0, pz: -0.5, tx: 0, ty: 0.55, tz: 0, sx: m ? 0 : 0.0, sy: m ? -0.05 : 0 },
    way2:  { mf: m ? 1.3 : 1, px: 3.2, py: 1.7, pz: 7.6, tx: 0, ty: 0.5, tz: 0, sx: m ? 0 : 0.1, sy: m ? 0 : 0.02 },
    stage: { mf: m ? 1.3 : 1, px: -5.4, py: 1.45, pz: 5.6, tx: 0, ty: 0.5, tz: 0, sx: m ? 0 : 0.17, sy: m ? 0.02 : 0.03 },
  };
}

/* ---------------- model ---------------- */
const ldBar = $('.ld-bar i'), ldPct = $('.ld-pct b');
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
loader.load('models/gt4rs.glb', gltf => {
  const m = gltf.scene;
  m.scale.setScalar(100); // source is in hm-ish units → metres (4.45 m long)
  const box = new THREE.Box3().setFromObject(m); const ctr = box.getCenter(new THREE.Vector3());
  m.position.set(-ctr.x, -box.min.y, -ctr.z);
  m.traverse(o => {
    if (!o.isMesh) return;
    const mt = o.material;
    if (/Paint/i.test(o.name)) o.material = paintMat;
    else if (/Window|GLASS/i.test(o.name)) o.material = glassMat;
    else { mt.side = THREE.DoubleSide; if (mt.transmission) { mt.transmission = 0; mt.transparent = true; mt.opacity = 0.5; } }
    o.frustumCulled = false;
  });
  carRoot.add(m);
  renderer.compile(scene, camera);
  boot();
}, e => {
  const p = e.total ? e.loaded / e.total : Math.min(0.95, e.loaded / 2.9e6);
  ldBar.style.width = (p * 100).toFixed(0) + '%'; ldPct.textContent = (p * 100).toFixed(0);
}, err => { console.error(err); boot(); });

/* ---------------- resize ---------------- */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 40 : 30;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

/* ---------------- render loop ---------------- */
const v3 = new THREE.Vector3(), tgt = new THREE.Vector3();
let last = performance.now(), time = 0, visible = true;
function frame() {
  const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
  if (RECORD) ScrollTrigger.update();
  const k = 1 - Math.exp(-dt * (RECORD ? 9 : 6));
  for (const key in S) C[key] += (S[key] - C[key]) * k;
  mouse.cx += (mouse.x - mouse.cx) * k; mouse.cy += (mouse.y - mouse.cy) * k;

  visible = C.glo > 0.01;
  canvas.style.opacity = C.glo.toFixed(3);
  if (!visible) return;

  // distance multiplier for portrait screens so the whole car fits
  const asp = camera.aspect; const fit = asp < 1 ? THREE.MathUtils.clamp(0.95 / asp * 0.62, 1, 1.9) * C.mf : (asp < 1.3 ? 1.15 : 1);
  tgt.set(C.tx, C.ty, C.tz);
  v3.set(C.px - C.tx, C.py - C.ty, C.pz - C.tz).multiplyScalar(fit * C.intro);
  v3.applyAxisAngle(THREE.Object3D.DEFAULT_UP, C.orbit + mouse.cx * 0.25);
  v3.y += mouse.cy * -0.4;
  camera.position.copy(tgt).add(v3);
  camera.lookAt(tgt);
  const w = innerWidth, h = innerHeight;
  camera.setViewOffset(w, h, -C.sx * w, -C.sy * h, w, h);

  carRoot.position.z = C.carZ;
  carRoot.rotation.y = C.carRot + Math.sin(time * 0.6) * 0.012;

  // particles
  const pa = C.part;
  particles.visible = pa > 0.01;
  if (particles.visible) {
    for (let i = 0; i < PCOUNT; i++) {
      const p = pData[i];
      const rr = p.r * (1 + C.burst * 0.55);
      const aa = p.a + time * p.drift;
      tmpO.position.set(Math.cos(aa) * rr, p.y + Math.sin(time * 0.8 + p.ph) * 0.12 + C.burst * 0.4 * Math.sin(p.ph), Math.sin(aa) * rr + C.carZ * 0.4);
      tmpO.rotation.set(p.rx + time * p.vx, p.ry + time * p.vy, 0);
      tmpO.scale.setScalar(p.s * pa * (1 + C.burst * 0.5));
      tmpO.updateMatrix(); particles.setMatrixAt(i, tmpO.matrix);
    }
    particles.instanceMatrix.needsUpdate = true;
  }
  shadowMat.opacity = 0.75 * Math.min(1, C.intro < 1.2 ? 1 : 0);
  if (!window.__noRender) renderer.render(scene, camera);
}
gsap.ticker.add(frame);
// recording: drive GSAP from our own rAF so a virtual clock can step it frame by frame
if (RECORD) window.__startLoop = () => { const loop = () => { gsap.ticker.tick(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); };

/* ---------------- helpers ---------------- */
function splitWords(el) {
  if (el.dataset.split) return el; el.dataset.split = 1;
  el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w"><i>${w}</i></span>`).join(' ');
  return el;
}
const bgEl = $('#bg'), grad = $('.bg-grad'), nav = $('.nav');
let paintIdx = 0;
function setPaint(i, instant = false) {
  if (i === paintIdx && !instant) return;
  paintIdx = i; const P = PAINTS[i];
  if (window.__nameTl) window.__nameTl.kill();
  gsap.to(paintMat.color, { overwrite: true, r: new THREE.Color(P.car).r, g: new THREE.Color(P.car).g, b: new THREE.Color(P.car).b, duration: instant ? 0 : 0.9, ease: 'power2.inOut' });
  gsap.to(grad, { overwrite: true, '--g1': P.g1, '--g2': P.g2, duration: instant ? 0 : 0.9, ease: 'power2.inOut' });
  tintParticles(P.chip);
  if (!instant) gsap.fromTo(S, { burst: 1 }, { burst: 0, duration: 1.4, ease: 'power3.out', overwrite: 'auto' });
  const nameIn = $('.c-name-in'), desc = $('.c-desc');
  if (instant) { nameIn.innerHTML = P.name; desc.textContent = P.desc; gsap.set([nameIn, desc], { yPercent: 0, opacity: 1 }); }
  else {
    window.__nameTl = gsap.timeline()
      .to([nameIn, desc], { yPercent: -110, opacity: 0, duration: 0.35, ease: 'power2.in', stagger: 0.04 })
      .add(() => { nameIn.innerHTML = P.name; desc.textContent = P.desc; })
      .fromTo([nameIn, desc], { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'power3.out', stagger: 0.05 });
  }
  $$('.sw').forEach((b, j) => { b.classList.toggle('is-on', j === i); b.setAttribute('aria-selected', j === i); });
  document.querySelector('meta[name=theme-color]').content = P.g2;
}
window.__setPaint = setPaint;

/* ---------------- boot / timelines ---------------- */
let booted = false;
function boot() {
  if (booted) return; booted = true;
  ldBar.style.width = '100%'; ldPct.textContent = '100';
  setTimeout(() => $('#loader').classList.add('done'), RECORD ? 0 : 250);

  $$('.split').forEach(splitWords);
  buildIntro();
  buildMaster();
  buildSections();
  ScrollTrigger.refresh();
  window.__HATCH_READY__ = true;
}

function buildIntro() {
  const kk = K().hero; Object.assign(S, kk); Object.assign(C, kk);
  const tl = gsap.timeline({ delay: RECORD ? 0 : 0.35 });
  C.intro = 1.9; S.intro = 1; C.carRot = -0.9; S.carRot = 0;
  tl.from('.giant span', { yPercent: 60, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08 })
    .from('.hero-kicker', { opacity: 0, y: 10, duration: 0.8 }, '<0.2')
    .from('.hero-copy > *', { opacity: 0, y: 24, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, '<0.2')
    .from('.mini-card', { opacity: 0, y: 40, rotate: 4, duration: 1, ease: 'power3.out' }, '<0.15')
    .from('.nav > *', { opacity: 0, y: -14, duration: 0.8, stagger: 0.06 }, '<');
  gsap.to('.mini-card', { y: -10, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.6 });
}

function buildMaster() {
  const vh = () => innerHeight;
  // master timeline: 1 unit = 1 viewport of scroll, from hero top (0) to mood top (8)
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  const k = K();
  const cam = (to, at, dur, ease = 'power1.inOut') => tl.to(S, { ...to, duration: dur, ease }, at);

  // hero scroll-out: giant type lifts away, background darkens, camera starts to move
  tl.to('.hero-back', { yPercent: -28, opacity: 0.15, duration: 1 }, 0);
  tl.to('.hero-front', { yPercent: -18, opacity: 0, duration: 0.7 }, 0);
  cam(k.hero2, 0, 0.85);
  tl.to(bgEl, { backgroundColor: '#0d0d0f', duration: 0.55 }, 0.45);

  // drive (sticky 1 → 4): nose → side → rear
  cam(k.nose, 0.9, 0.5); cam(k.side, 1.85, 0.55); cam(k.rear, 2.85, 0.55);
  tl.to('.drive-progress b', { scaleX: 1, duration: 3 }, 1);
  $$('.chapter').forEach((ch, i) => {
    const a = 1 + i;
    tl.fromTo(ch, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.18, ease: 'power2.out' }, a + 0.04)
      .to(ch, { autoAlpha: 0, y: -50, duration: 0.15, ease: 'power2.in' }, a + (i === 2 ? 1.05 : 0.82));
  });
  $$('.fcard').forEach(c => {
    const at = 1 + parseFloat(c.dataset.at) * 3, d = parseFloat(c.dataset.depth);
    tl.fromTo(c, { y: 160 * d, opacity: 0, scale: 0.88 }, { y: 0, opacity: 1, scale: 1, duration: 0.22, ease: 'power2.out' }, at)
      .to(c, { y: -60 * d, duration: 0.4 }, at + 0.22)
      .to(c, { y: -200 * d, opacity: 0, duration: 0.2, ease: 'power2.in' }, at + 0.62);
  });

  // into colours (4 → 5): stage camera, particles in, gradient up
  cam(k.way1, 4.0, 0.35, 'power1.in'); cam(k.way2, 4.35, 0.3, 'none'); cam(k.stage, 4.65, 0.45, 'power2.out');
  tl.to(S, { part: 1, duration: 0.7 }, 4.3);
  tl.to(grad, { opacity: 1, duration: 0.6 }, 4.3);
  tl.from('.c-top, .c-specs, .swatches', { opacity: 0, y: 60, duration: 0.5, stagger: 0.08, ease: 'power2.out' }, 4.5);
  // colours sticky (5 → 7): slow orbit
  tl.to(S, { orbit: 0.85, duration: 2.6 }, 5.0);
  // exit (7 → 8): car launches forward and the canvas fades as the mood section covers it
  tl.to(S, { carZ: 9, duration: 0.9, ease: 'power2.in' }, 7.0);
  tl.to(S, { part: 0, duration: 0.6 }, 7.2);
  tl.to(S, { glo: 0, duration: 0.15 }, 7.85);

  let lastAuto = -1;
  ScrollTrigger.create({
    animation: tl, trigger: '#hero', start: 'top top', endTrigger: '#mood', end: 'top top',
    scrub: RECORD ? true : 0.7, invalidateOnRefresh: true,
    onUpdate(self) {
      const t = self.progress * 8;
      nav.classList.toggle('on-dark', t > 0.75 && t < 7.9);
      // scroll steps through the paints while the colour stage is pinned; clicks override until the next step
      const idx = t < 5.6 ? 0 : t < 6.15 ? 1 : t < 6.7 ? 2 : 3;
      if (idx !== lastAuto) { lastAuto = idx; if (t > 4.5 || idx === 0) setPaint(idx); }
    },
  });
}

function buildSections() {
  // swatch clicks
  $$('.sw').forEach(b => b.addEventListener('click', () => setPaint(+b.dataset.i)));

  // collage: photos burst out of the centre and scatter
  const imgs = $$('.collage img');
  const px = (v) => { v = v.trim(); const n = parseFloat(v); return v.endsWith('vw') ? n * innerWidth / 100 : v.endsWith('vh') ? n * innerHeight / 100 : n; };
  const ctl = gsap.timeline({ scrollTrigger: { trigger: '#mood', start: 'top 60%', end: 'bottom bottom', scrub: RECORD ? true : 0.8, invalidateOnRefresh: true } });
  imgs.forEach((im, i) => {
    const cs = getComputedStyle(im);
    ctl.fromTo(im, { xPercent: -50, yPercent: -50, x: 0, y: 40, rotate: 0, scale: 0.35, opacity: 0 }, {
      x: () => px(getComputedStyle(im).getPropertyValue('--tx')) * (mobile() ? 0.8 : 1),
      y: () => px(getComputedStyle(im).getPropertyValue('--ty')),
      rotate: () => parseFloat(getComputedStyle(im).getPropertyValue('--r')),
      scale: 1, opacity: 1, duration: 1, ease: 'power3.out',
    }, i * 0.06);
  });
  ctl.to({}, { duration: 0.6 });
  gsap.from('.mood-h .w > i', { yPercent: 110, duration: 1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: '#mood', start: 'top 35%' } });
  gsap.from('.mood .chips .chip', { y: 20, opacity: 0, duration: 0.6, stagger: 0.07, scrollTrigger: { trigger: '#mood', start: 'top 20%' } });

  // word reveals for section titles
  $$('.sec-head h2.split').forEach(h => gsap.from($$('.w > i', h), { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: h, start: 'top 85%' } }));
  $$('.sec-sub, .sec-head .eyebrow').forEach(el => gsap.from(el, { opacity: 0, y: 20, duration: 0.8, scrollTrigger: { trigger: el, start: 'top 90%' } }));

  // tiles + cards rise with stagger
  ScrollTrigger.batch('.tile', { start: 'top 88%', onEnter: b => gsap.from(b, { y: 70, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1 }) });
  ScrollTrigger.batch('.card', { start: 'top 92%', onEnter: b => gsap.from(b, { y: 60, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07 }) });

  // performance: rev bar + rpm read-out scrubbed to scroll, counters on enter
  const rpm = $('.rpm');
  gsap.timeline({ scrollTrigger: { trigger: '.rev', start: 'top 85%', end: 'top 30%', scrub: RECORD ? true : 0.6 } })
    .fromTo('.rev-fill', { scaleX: 0 }, { scaleX: 1, ease: 'power2.in', onUpdate() { rpm.textContent = Math.round(this.progress() ** 2 * 9000).toLocaleString('en-GB'); } });
  $$('.count').forEach(el => {
    const to = el.dataset.to;
    if (to.includes(':')) { // stopwatch: 0:00.000 → 7:04.511
      const [m, s] = to.split(':'); const total = +m * 60 + parseFloat(s); const o = { v: 0 };
      gsap.to(o, { v: total, duration: 2.2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' },
        onUpdate: () => { const mm = Math.floor(o.v / 60), ss = (o.v - mm * 60); el.textContent = `${mm}:${ss.toFixed(3).padStart(6, '0')}`; } });
    } else {
      const dec = +(el.dataset.dec || 0); const o = { v: 0 };
      gsap.to(o, { v: parseFloat(to), duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' },
        onUpdate: () => { el.textContent = o.v.toFixed(dec); } });
    }
  });

  // gallery filters (GSAP Flip)
  const cards = $$('.card');
  $$('.filters .chip').forEach(btn => btn.addEventListener('click', () => {
    $$('.filters .chip').forEach(b => b.classList.toggle('is-on', b === btn));
    const f = btn.dataset.f; const state = Flip.getState(cards);
    cards.forEach(c => c.classList.toggle('is-hidden', f !== 'all' && !c.dataset.tags.includes(f)));
    Flip.from(state, { duration: 0.6, ease: 'power3.inOut', scale: true, absolute: false, onEnter: el => gsap.fromTo(el, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.5 }), onLeave: el => gsap.to(el, { opacity: 0, scale: 0.9, duration: 0.3 }) });
  }));

  // banner
  gsap.from('.b-h', { yPercent: 40, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.banner', start: 'top 75%' } });
  gsap.fromTo('.b-car', { rotate: -14, xPercent: 18 }, { rotate: mobile() ? -5 : -7, xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.banner', start: 'top bottom', end: 'center center', scrub: RECORD ? true : 0.6 } });

  // demo-only buttons
  const toast = $('.toast'); let tt;
  $$('.demo-only').forEach(a => a.addEventListener('click', e => { e.preventDefault(); toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2400); }));
}
