/* kit3d · fabric-sections.js — the textile showcase sections (loaded only when a config uses them).
   fabrics  : pinned full-screen gallery of hanging PBR cloth swatches (drape shader, light sweep, drag-rotate, hover push, macro loupe)
   drape    : velvet curtain that gathers open on scroll to reveal a large photo
   flipbook : the site's 3D book (cfg.scene.module) turning page by page on scroll: fabric pages and photo pages
   builder  : "build your sample book" — pick fabric + colour per page, cover colour and foil text; the 3D book updates live
   showcase : pinned horizontal run of large photos
   Every GL section owns a small renderer that only draws while its section is on screen. */
import { sectionGL, clothMaterial, fabricLib, applyLook } from './cloth.js';
import { createLeafBook } from './book3d.js';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function fabricSectionTypes() { return ['fabrics', 'drape', 'flipbook', 'builder', 'showcase']; }

export async function initFabricSections(cfg, { lite, record, mobile }) {
  const { gsap, ScrollTrigger } = window;
  const jobs = [];
  cfg.sections.forEach(s => {
    const el = document.getElementById(s.id || s.type); if (!el) return;
    const f = { fabrics, drape, flipbook, builder, showcase }[s.type];
    if (f) jobs.push(f(el, s, cfg, { lite, record, mobile, gsap, ScrollTrigger }).catch(e => console.error('kit3d: section', s.type, e)));
  });
  await Promise.all(jobs);
}

function loop(gl, fn) {
  let last = performance.now(), t = 0;
  window.gsap.ticker.add(() => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!gl.visible()) return; t += dt; gl.size(); fn(t, dt);
    if (!window.__noRender) gl.renderer.render(gl.scene, gl.camera);
  });
}
function lights(gl, THREE, sweep = true) {
  const key = new THREE.SpotLight('#ffe0b0', 32, 14, 0.5, 0.85, 1.4); key.position.set(1.5, 3.2, 3.5); gl.scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#f3c376', 1.4); rim.position.set(-3, 2, -2.5); gl.scene.add(rim);
  const fill = new THREE.HemisphereLight('#fff1dc', '#140c06', 0.32); gl.scene.add(fill);
  const sw = new THREE.PointLight('#ffd89a', sweep ? 9 : 0, 6, 1.6); sw.position.set(0, 0.6, 1.4); gl.scene.add(sw);
  return { key, rim, fill, sw };
}

/* ---------------- fabrics gallery ---------------- */
async function fabrics(el, s, cfg, o) {
  const { gsap, ScrollTrigger, lite, record } = o;
  const defs = (s.items || []).map(k => ({ ...(cfg.fabrics || []).find(f => f.key === k.key), ...k }));
  const n = defs.length; el.style.height = (100 + n * (o.mobile ? 70 : 60)) + 'vh';
  const tabs = $$('.fx-tab', el), name = $('.fx-name', el), desc = $('.fx-desc', el), idx = $('.fx-idx b', el);
  const loupe = $('.fx-loupe', el), canvas = $('canvas', el);
  let focus = 0, focusT = 0, shown = -1;
  const st = ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: self => { focusT = clamp(self.progress * n - 0.5, 0, n - 1); } });
  tabs.forEach((b, i) => b.addEventListener('click', () => { const y = st.start + (st.end - st.start) * ((i + 0.5) / n); window.__lenis ? window.__lenis.scrollTo(y, { duration: 1.2 }) : scrollTo({ top: y, behavior: 'smooth' }); }));
  const showInfo = i => {
    if (i === shown) return; shown = i; const d = defs[i];
    tabs.forEach((b, j) => b.classList.toggle('is-on', j === i));
    if (idx) idx.textContent = String(i + 1).padStart(2, '0');
    gsap.timeline().to([name, desc], { yPercent: -60, opacity: 0, duration: 0.25, ease: 'power2.in' })
      .add(() => { name.innerHTML = d.name; desc.innerHTML = d.desc || ''; })
      .fromTo([name, desc], { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out', stagger: 0.05 });
  };
  showInfo(0);

  const gl = sectionGL(canvas, { lite, record, fov: 28 }); const { THREE, scene, camera, renderer } = gl;
  const looks = await fabricLib(gl, defs);
  const L = lights(gl, THREE);
  camera.position.set(0, 0.05, 4.2); camera.lookAt(0, 0.05, 0);
  const SW = 1.05, SHt = 1.55, segX = lite ? 22 : 44, segY = lite ? 30 : 64;
  const geo = new THREE.PlaneGeometry(SW, SHt, segX, segY); geo.translate(0, -SHt / 2, 0); // pinned along the top edge (y = 0)
  const gold = new THREE.MeshStandardMaterial({ color: '#b8862b', metalness: 1, roughness: 0.28, envMapIntensity: 1.6 });
  const items = defs.map((d, i) => {
    const g = new THREE.Group(); scene.add(g);
    const m = clothMaterial(); applyLook(m, looks[d.key]); if (d.color) m.color.set(d.color);
    Object.assign(m.userData.u, {}); m.userData.u.uTop.value = 0; m.userData.u.uLen.value = SHt; m.userData.u.uFreq.value = 9; m.userData.u.uAmp.value = 0.55;
    const cloth = new THREE.Mesh(geo, m); cloth.position.y = 0.72; g.add(cloth);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, SW + 0.14, 20), gold); rod.rotation.z = Math.PI / 2; rod.position.y = 0.73; g.add(rod);
    [-1, 1].forEach(sx => { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.032, 20, 14), gold); cap.position.set(sx * (SW / 2 + 0.08), 0.73, 0); g.add(cap); });
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.006, 8, 24, Math.PI * 1.2), gold); hook.position.set(0, 0.81, 0); hook.rotation.z = -Math.PI * 0.1; g.add(hook);
    return { g, cloth, m, spin: 0, vel: 0 };
  });
  renderer.compile(scene, camera);

  // drag rotate (inertia) + hover push + loupe
  const ptr = { x: 0, y: 0, in: false, down: false, lx: 0, last: performance.now() }; const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener('pointerdown', e => { ptr.down = true; ptr.lx = e.clientX; canvas.setPointerCapture(e.pointerId); el.classList.add('is-drag'); });
  addEventListener('pointerup', () => { ptr.down = false; el.classList.remove('is-drag'); });
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.in = true; ptr.last = performance.now();
    if (ptr.down) { const it = items[Math.round(focus)]; const d = (e.clientX - ptr.lx) * 0.01; it.spin += d; it.vel = d * 30; ptr.lx = e.clientX; }
  });
  canvas.addEventListener('pointerleave', () => { ptr.in = false; });
  const rt = new THREE.WebGLRenderTarget(256, 256, { samples: lite ? 0 : 4, type: THREE.HalfFloatType });
  const lensCam = camera.clone(); const ZOOM = 4.5;
  const oScene = new THREE.Scene(), oCam = new THREE.OrthographicCamera(0, 1, 0, -1, -1, 1);
  const lensMesh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 64), new THREE.MeshBasicMaterial({ map: rt.texture })); oScene.add(lensMesh);
  const touch = matchMedia('(pointer:coarse)').matches;

  let lt = 0;
  const posFor = (i, f) => { const d = i - f, a = Math.abs(d); return { x: d * (o.mobile ? 0.95 : 1.25) + Math.sign(d) * Math.min(a, 1) * (o.mobile ? 0.2 : 0.55), z: -a * 0.9, ry: -clamp(d, -1.4, 1.4) * 0.55, s: a < 0.5 ? 1 : 0.92 }; };
  let lastF = 0;
  loop(gl, (t, dt) => {
    lt = t; focus += (focusT - focus) * (1 - Math.exp(-dt * 6)); const fi = Math.round(focus); showInfo(clamp(fi, 0, n - 1));
    const moving = Math.abs(focus - lastF) / Math.max(dt, 1e-3); lastF = focus;
    const fit = camera.aspect < 1 ? clamp(1.3 / camera.aspect, 1.2, 2.6) * 0.55 + 0.45 : 1;
    camera.position.set(0, o.mobile ? 0.0 : 0.05, 4.2 * fit); camera.lookAt(0, o.mobile ? -0.05 : 0.05, 0);
    // light sweep across the cloth (drives the sheen)
    L.sw.position.set(Math.sin(t * 0.55) * 2.0, 0.5 + Math.sin(t * 0.33) * 0.4, 1.3);
    L.key.position.x = 1.5 + Math.sin(t * 0.21) * 1.2;
    items.forEach((it, i) => {
      const p = posFor(i, focus); it.g.position.set(p.x + (o.mobile ? 0 : 0.32), 0, p.z); it.g.scale.setScalar(p.s);
      if (i !== fi || !ptr.down) { it.spin += it.vel * dt; it.vel *= Math.exp(-dt * 2.5); if (Math.abs(it.vel) < 0.05) it.spin *= Math.exp(-dt * 1.2); }
      if (record && i === fi) it.spin = Math.sin(t * 0.6) * 0.5;
      it.g.rotation.y = p.ry + it.spin + Math.sin(t * 0.4 + i) * 0.04;
      const u = it.m.userData.u; u.uTime.value = t + i * 3.1;
      u.uWind.value = Math.min(1.5, moving * 0.25) + Math.min(1, Math.abs(it.vel) * 0.2);
      u.uPushS.value += ((i === fi && ptr.in && !touch ? 1 : 0) - u.uPushS.value) * (1 - Math.exp(-dt * 5));
    });
    // hover push: pointer → swatch-local coordinates
    const cur = items[clamp(fi, 0, n - 1)];
    if (ptr.in && cur) { ndc.set(ptr.x / gl.w * 2 - 1, -(ptr.y / gl.h) * 2 + 1); ray.setFromCamera(ndc, camera); const hit = ray.intersectObject(cur.cloth)[0]; if (hit) { const lp = cur.cloth.worldToLocal(hit.point.clone()); cur.m.userData.u.uPush.value.set(lp.x, lp.y); } }
    // macro loupe
    const auto = touch || record || performance.now() - ptr.last > 2500 || !ptr.in;
    let lx = ptr.x, ly = ptr.y;
    if (auto) { lx = gl.w * (0.5 + Math.sin(t * 0.5) * 0.08); ly = gl.h * (o.mobile ? 0.5 : 0.48) + Math.cos(t * 0.37) * gl.h * 0.08; }
    const R = Math.round(Math.min(gl.w, gl.h) * (o.mobile ? 0.17 : 0.13));
    const showL = !lite && !ptr.down && (!auto || moving < 0.2) && cur;
    loupe.style.opacity = showL ? 1 : 0; loupe.style.transform = `translate(${lx - R}px,${ly - R}px)`; loupe.style.width = loupe.style.height = 2 * R + 'px';
    gl.__lens = showL ? { lx, ly, R } : null;
  });
  // second pass (after the main render) — the loupe: re-render a zoomed view into a render target, composite it as a disc
  const baseRender = renderer.render.bind(renderer);
  renderer.render = (sc, cam) => {
    baseRender(sc, cam);
    const L2 = gl.__lens; if (sc !== scene || !L2) return;
    const { lx, ly, R } = L2, w = gl.w, h = gl.h, pr = renderer.getPixelRatio(), size = Math.round(2 * R * pr);
    if (rt.width !== size) rt.setSize(size, size);
    lensCam.copy(camera); const vw = 2 * R / ZOOM; lensCam.aspect = w / h; lensCam.setViewOffset(w, h, lx - vw / 2, ly - vw / 2, vw, vw);
    renderer.setRenderTarget(rt); renderer.setClearColor('#0a0806', 1); renderer.clear(); baseRender(scene, lensCam); renderer.setRenderTarget(null); renderer.setClearColor(0, 0);
    oCam.left = 0; oCam.right = w; oCam.top = 0; oCam.bottom = -h; oCam.updateProjectionMatrix();
    lensMesh.position.set(lx, -ly, 0); lensMesh.scale.set(2 * R - 4, 2 * R - 4, 1);
    renderer.autoClear = false; baseRender(oScene, oCam); renderer.autoClear = true;
  };
}

/* ---------------- drape (curtain reveal) ---------------- */
async function drape(el, s, cfg, o) {
  const { gsap, ScrollTrigger, lite, record } = o;
  el.style.height = (o.mobile ? 220 : 250) + 'vh';
  const canvas = $('canvas', el), copy = $('.dr-copy', el), img = $('.dr-img img', el);
  const state = { g: 0 };
  gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: record ? true : 0.8 } })
    .to(state, { g: 1, duration: 1, ease: 'power2.inOut' }, 0.1)
    .fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.3, ease: 'none' }, 0)
    .fromTo(copy, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.35 }, 0.75);
  const gl = sectionGL(canvas, { lite, record, fov: 30 }); const { THREE, scene, camera } = gl;
  const def = { ...(cfg.fabrics || []).find(f => f.key === (s.fabric || 'velvet')) };
  const looks = await fabricLib(gl, [def]); const look = looks[def.key];
  lights(gl, THREE);
  const D = 3; camera.position.set(0, 0, D);
  const seg = lite ? [28, 24] : [64, 48];
  const mk = side => {
    const g = new THREE.PlaneGeometry(1, 1, ...seg); g.translate(side * 0.5, -0.5, 0);
    const m = clothMaterial(); applyLook(m, look); m.color.set(s.color || '#4a0e12'); m.userData.u.uTop.value = 0; m.userData.u.uLen.value = 1; m.userData.u.uPin.value = 0.35; m.userData.u.uFreq.value = 22; m.userData.u.uAmp.value = 0.25;
    if (m.map) { m.map = m.map.clone(); m.map.repeat.set(6, 6); m.normalMap = m.normalMap.clone(); m.normalMap.repeat.set(6, 6); m.roughnessMap = m.roughnessMap?.clone(); m.roughnessMap?.repeat.set(6, 6); }
    const mesh = new THREE.Mesh(g, m); scene.add(mesh); return mesh;
  };
  const Lc = mk(1), Rc = mk(-1);
  const gold = new THREE.MeshStandardMaterial({ color: '#b8862b', metalness: 1, roughness: 0.3 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 20), gold); rod.rotation.z = Math.PI / 2; scene.add(rod);
  loop(gl, t => {
    const vh = 2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), vw = vh * camera.aspect;
    const top = vh / 2 - 0.02, H = vh * 1.05, half = vw / 2 + 0.06, g = state.g;
    [Lc, Rc].forEach((c, k) => {
      const side = k ? 1 : -1; c.position.set(side * half, top, 0); c.scale.set(half * 1.04 * (1 - g * 0.72), H, 1);
      const u = c.material.userData.u; u.uTime.value = t + k * 2; u.uGather.value = 0; u.uWind.value = Math.sin(g * Math.PI) * 0.8; u.uFreq.value = 22 + g * 30;
    });
    rod.position.set(0, top + 0.01, 0.02); rod.scale.y = vw + 0.3;
    canvas.style.opacity = g > 0.985 ? 0 : 1;
  });
}

/* ---------------- shared lighting for the leaf book ---------------- */
function bookLights(gl, THREE) {
  const key = new THREE.SpotLight('#ffe3bd', 40, 16, 0.55, 0.9, 1.3); key.position.set(-1.4, 4.2, 2.6); gl.scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#f0bf6e', 1.1); rim.position.set(3, 2.2, -2.5); gl.scene.add(rim);
  const fill = new THREE.HemisphereLight('#fff2de', '#120a05', 0.38); gl.scene.add(fill);
  return { key, rim, fill };
}
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));

/* ---------------- flipbook: a heavy sample book that turns with the scroll ---------------- */
async function flipbook(el, s, cfg, o) {
  const { ScrollTrigger, lite, record } = o; const P = s.pages || [];
  el.style.height = (100 + (P.length + 0.6) * (o.mobile ? 70 : 78)) + 'vh';
  const caps = $$('.fb-cap', el), bar = $('.fb-bar b', el);
  let target = 0;
  ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: self => { target = clamp(self.progress * (P.length + 0.55) - 0.2, 0, P.length); if (bar) bar.style.transform = `scaleX(${self.progress})`; } });
  const gl = sectionGL($('canvas', el), { lite, record, fov: 30, env: 0.5 }); const { THREE, scene, camera } = gl;
  bookLights(gl, THREE);
  const book = await createLeafBook(gl, cfg, { pages: P, coverText: s.coverText, logo: cfg.brand.logo, label: s.label || cfg.brand.sub || cfg.brand.name, lite, speed: 0.95, omega: 2.6 });
  scene.add(book.group);
  const cam = { tx: book.W / 2, D: 3.4 }; let capOn = -1;
  loop(gl, (t, dt) => {
    book.target = target; const oe = book.update(dt, t);
    const port = camera.aspect < 1; camera.fov = port ? 40 : 30;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), needW = port ? 1.6 + 0.82 * oe : (1.3 + 1.0 * oe) * 1.75;
    const D = Math.max(needW / (2 * tan * camera.aspect), (port ? 1.9 : 2.3) / (2 * tan));
    cam.tx = damp(cam.tx, (book.W / 2 + 0.02) * (1 - oe) + (port ? 0 : 0.22), 3, dt); cam.D = damp(cam.D, D, 3, dt);
    const pitch = port ? 1.22 : 0.98, tz = port ? 0.02 : -0.16;
    camera.position.set(cam.tx, cam.D * Math.sin(pitch), tz + cam.D * Math.cos(pitch)); camera.lookAt(cam.tx, 0, tz); camera.updateProjectionMatrix();
    const ci = clamp(Math.round(book.f), 0, P.length);
    if (ci !== capOn) { capOn = ci; caps.forEach((c, j) => c.classList.toggle('is-on', j === ci)); }
  });
}

/* ---------------- builder: premium sample-book configurator ---------------- */
async function builder(el, s, cfg, o) {
  const { gsap, ScrollTrigger, lite, record } = o;
  const FAB = cfg.fabrics || [], N = s.pages || 6, COV = s.covers || [];
  el.style.height = (o.mobile ? 250 : 270) + 'vh';
  const pages = (s.start || []).slice(0, N).map(p => ({ ...p })); while (pages.length < N) pages.push({ fabric: FAB[0].key, color: FAB[0].palette[0] });
  let sel = 0, tab = 'pages', touched = false, cover = COV[0]?.color, title = s.coverText || '';
  const tabs = $$('.cf-tab', el), panes = $$('.cf-pane', el), ink = $('.cf-ink', el), pageBtns = $$('.cf-page', el), fabBtns = $$('.cf-fab', el), cols = $('.cf-cols', el),
    covBtns = $$('.cf-cover', el), input = $('.cf-input', el), count = $('.cf-count', el), sum = $('.cf-sum span', el), V = k => $(`[data-v="${k}"]`, el), views = $$('.cf-view', el);
  const fab = k => FAB.find(f => f.key === k) || FAB[0];
  const thumb = k => `url(assets/thumbs/fab-${k}.webp)`;
  function setTab(t, quiet) {
    tab = t; tabs.forEach(b => b.classList.toggle('is-on', b.dataset.t === t)); panes.forEach(p => p.classList.toggle('is-on', p.dataset.t === t));
    const b = tabs.find(x => x.dataset.t === t); if (b && ink) { ink.style.width = b.offsetWidth + 'px'; ink.style.transform = `translateX(${b.offsetLeft}px)`; }
    if (!quiet) { const p = panes.find(x => x.dataset.t === t); if (p) gsap.fromTo(p.children, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out', stagger: 0.04 }); }
    setView(t === 'pages' ? 'pages' : 'cover');
  }
  let view = 'pages';
  function setView(v) { view = v; views.forEach(b => b.classList.toggle('is-on', b.dataset.view === v)); }
  function paint() {
    const p = pages[sel], f = fab(p.fabric);
    pageBtns.forEach((b, i) => { const q = pages[i]; b.classList.toggle('is-on', i === sel); const ch = b.querySelector('i'); ch.style.backgroundColor = q.color; ch.style.backgroundImage = thumb(q.fabric); b.querySelector('small').textContent = fab(q.fabric).name; });
    fabBtns.forEach(b => { b.classList.toggle('is-on', b.dataset.k === f.key); const ch = b.querySelector('i'); ch.style.backgroundColor = fab(b.dataset.k).color || p.color; ch.style.backgroundImage = thumb(b.dataset.k); });
    const pal = f.palette.slice(0, 12), ci = pal.indexOf(p.color);
    cols.innerHTML = pal.map((c, i) => `<button class="cf-col ${c === p.color ? 'is-on' : ''}" data-c="${c}" aria-label="Colourway ${i + 1}" style="background-color:${c};background-image:${thumb(f.key)}"></button>`).join('');
    V('page').textContent = 'Page ' + String(sel + 1).padStart(2, '0'); V('fabric').textContent = f.name; V('col').textContent = ci >= 0 ? 'No. ' + String(ci + 1).padStart(2, '0') : 'Custom';
    const cv = COV.find(c => c.color === cover); covBtns.forEach(b => b.classList.toggle('is-on', b.dataset.c === cover)); V('cover').textContent = cv ? cv.name : '';
    if (count && input) count.textContent = `${input.value.length} / ${input.maxLength}`;
    if (sum) sum.textContent = `${N} pages · ${new Set(pages.map(q => q.fabric)).size} fabrics · ${cv ? cv.name : ''} cover`;
  }
  const gl = sectionGL($('canvas', el), { lite, record, fov: 30, env: 0.55 }); const { THREE, scene, camera } = gl;
  bookLights(gl, THREE);
  // plinth
  const plinth = new THREE.Group(); scene.add(plinth);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.48, 0.09, lite ? 48 : 96), new THREE.MeshPhysicalMaterial({ color: '#0e0b09', roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.25, metalness: 0.1 }));
  top.position.y = -0.045; plinth.add(top);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.425, 0.007, 8, lite ? 64 : 160), new THREE.MeshStandardMaterial({ color: '#c39237', metalness: 1, roughness: 0.3 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.0005; plinth.add(rim);
  const book = await createLeafBook(gl, cfg, { pages, coverText: title, coverColor: cover, logo: cfg.brand.logo, label: s.label || cfg.brand.sub || cfg.brand.name, lite, start: 1, speed: 2.2, omega: 4 });
  book.group.position.y = 0.001; scene.add(book.group);
  // interactions
  const touch = () => { touched = true; };
  tabs.forEach(b => b.addEventListener('click', () => { touch(); setTab(b.dataset.t); }));
  views.forEach(b => b.addEventListener('click', () => { touch(); setView(b.dataset.view); }));
  pageBtns.forEach((b, i) => b.addEventListener('click', () => { touch(); sel = i; setView('pages'); paint(); }));
  fabBtns.forEach(b => b.addEventListener('click', () => { touch(); const f = fab(b.dataset.k), p = pages[sel]; p.fabric = f.key; if (!f.palette.includes(p.color)) p.color = f.palette[0]; book.setPage(sel, p); setView('pages'); paint(); }));
  cols.addEventListener('click', e => { const d = e.target.closest('.cf-col'); if (!d) return; touch(); pages[sel].color = d.dataset.c; book.setPage(sel, pages[sel]); setView('pages'); paint(); });
  covBtns.forEach(b => b.addEventListener('click', () => { touch(); cover = b.dataset.c; book.setCover({ color: cover }); setView('cover'); paint(); }));
  let tt; input?.addEventListener('input', () => { touch(); setView('cover'); paint(); clearTimeout(tt); tt = setTimeout(() => book.setCover({ text: input.value }), 180); });
  $('.cf-reset', el)?.addEventListener('click', e => { e.preventDefault(); touch(); (s.start || []).forEach((p, i) => { pages[i] = { ...p }; book.setPage(i, pages[i]); }); sel = 0; cover = COV[0]?.color; book.setCover({ color: cover, text: s.coverText || '' }); if (input) input.value = s.coverText || ''; setTab('pages'); paint(); });
  setTab('pages', true); paint();
  addEventListener('resize', () => setTab(tab, true));
  // scripted demo while scrolling (stops as soon as the visitor touches anything)
  const script = s.demo || []; let done = -1;
  ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom bottom', onUpdate: self => {
    if (touched && !record) return; const k = Math.floor(self.progress * (script.length + 0.6)) - 1;
    while (done < k && done < script.length - 1) { done++; const a = script[done];
      if (a.tab && a.tab !== tab) setTab(a.tab);
      if (a.page != null) { sel = a.page; Object.assign(pages[sel], { fabric: a.fabric || pages[sel].fabric, color: a.color || pages[sel].color }); book.setPage(sel, pages[sel]); setView('pages'); }
      if (a.cover) { cover = a.cover; book.setCover({ color: cover }); setView('cover'); }
      if (a.text != null && input) { input.value = a.text; book.setCover({ text: a.text }); setView('cover'); }
      paint();
    } } });
  // camera + render
  const C = { az: 0, el: 1.0, D: 3.6, tx: 0, tz: 0, sh: 0 };
  loop(gl, (t, dt) => {
    book.target = view === 'cover' ? 0 : sel + 1;
    const oe = book.update(dt, t);
    const m = o.mobile || camera.aspect < 1.2;
    const panelPx = m ? 0 : Math.min(470, gl.w * 0.36);
    const areaAsp = (gl.w - panelPx) / gl.h; camera.fov = m ? 34 : 30;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const T = view === 'cover'
      ? { az: 0.42 + Math.sin(t * 0.25) * 0.08, el: 0.62, D: Math.max(2.5 / (2 * tan * Math.min(areaAsp, 1.2)), 3.1), tx: book.W / 2, tz: 0 }
      : { az: Math.sin(t * 0.2) * 0.04, el: m ? 1.12 : 0.95, D: Math.max((m ? 2.45 : 3.0) / (2 * tan * areaAsp), (m ? 1.9 : 2.2) / (2 * tan)), tx: 0, tz: 0.05 };
    for (const k in T) C[k] = damp(C[k], T[k], 2.4, dt);
    C.sh = damp(C.sh, panelPx / 2, 4, dt);
    camera.position.set(C.tx + Math.sin(C.az) * Math.cos(C.el) * C.D, Math.sin(C.el) * C.D, C.tz + Math.cos(C.az) * Math.cos(C.el) * C.D);
    camera.lookAt(C.tx, 0.02, C.tz);
    if (gl.w) camera.setViewOffset(gl.w, gl.h, C.sh, 0, gl.w, gl.h);
  });
}

/* ---------------- showcase (horizontal photo run) ---------------- */
async function showcase(el, s, cfg, o) {
  const { gsap, record } = o; const track = $('.sc-track', el);
  const dist = () => Math.max(0, track.scrollWidth - innerWidth + (o.mobile ? 24 : 80));
  el.style.height = `calc(100vh + ${Math.round(dist())}px)`;
  const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: () => '+=' + dist(), scrub: record ? true : 0.8, invalidateOnRefresh: true, onRefresh: () => { el.style.height = `calc(100vh + ${Math.round(dist())}px)`; } } });
  tl.to(track, { x: () => -dist(), ease: 'none' }, 0);
  $$('.sc-item img', el).forEach((im, i) => tl.fromTo(im, { xPercent: -8 }, { xPercent: 8, ease: 'none' }, 0));
}
