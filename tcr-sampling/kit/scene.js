/* kit3d · scene.js
   One transparent full-screen WebGL canvas that sits between the giant hero type (behind) and the UI (in front).
   - camera rig: the scroll timeline tweens a plain state object S; the render loop eases the real camera toward it (C)
   - subject: a glTF model (cfg.scene.type = 'gltf') or a site-supplied procedural module (cfg.scene.type = 'procedural')
   - particles: instanced 'flakes' (woven chips), 'threads' (curled fibres) and soft light 'motes', tinted per variant
   - quality: full / lite (fewer particles, capped pixel ratio, no MSAA); auto-drops to lite if the frame rate sags */
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

export const BASE_STATE = { mf: 1, px: 5, py: 1.3, pz: 6, tx: 0, ty: 0.5, tz: 0, sx: 0, sy: 0, orbit: 0, part: 0, burst: 0, rootZ: 0, rootRot: 0, intro: 1, glo: 1 };

export async function createStage(cfg, { record, lite, mobile, onProgress }) {
  const sc = cfg.scene || {};
  const canvas = document.getElementById('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite && !/[?&]aa=0/.test(location.search), alpha: true, powerPreference: 'high-performance' });
  const maxDpr = record ? (window.devicePixelRatio || 1) : (lite ? 1.25 : (sc.maxDpr || 1.75));
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE[sc.toneMapping || 'NeutralToneMapping'];
  renderer.toneMappingExposure = sc.exposure ?? 0.95;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = sc.envIntensity ?? 0.6;
  const camera = new THREE.PerspectiveCamera(sc.fov || 30, 1, 0.05, 100);
  (sc.lights || [
    { type: 'dir', color: '#ffffff', intensity: 1.6, pos: [4, 8, 5] },
    { type: 'dir', color: '#ffffff', intensity: 0.9, pos: [-6, 3, -6] },
    { type: 'hemi', sky: '#ffffff', ground: '#222222', intensity: 0.35 },
  ]).forEach(L => {
    let l;
    if (L.type === 'hemi') l = new THREE.HemisphereLight(L.sky, L.ground, L.intensity);
    else if (L.type === 'spot') { l = new THREE.SpotLight(L.color, L.intensity, 0, L.angle || 0.5, L.penumbra ?? 0.6, 0); l.target.position.set(...(L.target || [0, 0, 0])); scene.add(l.target); }
    else if (L.type === 'point') l = new THREE.PointLight(L.color, L.intensity, 0, 0);
    else l = new THREE.DirectionalLight(L.color, L.intensity);
    if (L.pos) l.position.set(...L.pos);
    scene.add(l);
  });

  const world = new THREE.Group(); scene.add(world);
  const root = new THREE.Group(); world.add(root);

  /* soft contact shadow */
  const sh = sc.shadow ?? { w: 3.4, d: 6.4, y: 0.004, opacity: 0.75 };
  let shadowMat = null;
  if (sh) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 64, 4, 128, 64, 124);
    gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    shadowMat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: sh.opacity, toneMapped: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sh.w, sh.d), shadowMat);
    m.rotation.x = -Math.PI / 2; m.position.y = sh.y; root.add(m);
  }

  /* deterministic random (identical frames when recording) */
  let seed = 7; const srand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------------- particles ---------------- */
  const P = sc.particles || {};
  const tmpO = new THREE.Object3D(), tmpC = new THREE.Color();
  const systems = [];
  function makeSystem(kind) {
    const spec = P[kind]; if (!spec) return;
    const count = Math.round((lite ? (spec.countLite ?? spec.count * 0.4) : spec.count) * (mobile ? (spec.mobileFactor ?? 0.7) : 1));
    if (!count) return;
    let geo, mat;
    if (kind === 'flakes') {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
      g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = ((x + y) % 2) ? 200 : 140; g.fillStyle = `rgb(${v},${v},${v})`; if ((x + y) % 2) g.fillRect(x * 8, y * 8 + 1, 8, 6); else g.fillRect(x * 8 + 1, y * 8, 6, 8); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      geo = new THREE.BoxGeometry(1, 1, 0.08); mat = new THREE.MeshStandardMaterial({ map: t, metalness: spec.metalness ?? 0.55, roughness: 0.35 });
    } else if (kind === 'threads') {
      // one curled fibre, instanced: a short Catmull-Rom curve swept into a thin tube
      const pts = []; for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push(new THREE.Vector3((u - 0.5), Math.sin(u * 5.2) * 0.12, Math.cos(u * 3.7) * 0.1)); }
      geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), lite ? 10 : 18, spec.thickness || 0.012, lite ? 3 : 5, false);
      mat = new THREE.MeshStandardMaterial({ metalness: spec.metalness ?? 0.3, roughness: 0.45, emissive: new THREE.Color(spec.glow || '#000'), emissiveIntensity: 0.25 });
    } else if (kind === 'motes') {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(c);
      geo = new THREE.PlaneGeometry(1, 1); mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: spec.color || '#ffd9a0', opacity: spec.opacity ?? 0.6, toneMapped: false });
    }
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false;
    const [r0, r1] = spec.radius || [2.7, 5.9], [y0, y1] = spec.height || [-0.3, 2.7], [s0, s1] = spec.size || [0.045, 0.165];
    const data = [];
    for (let i = 0; i < count; i++) data.push({ a: srand() * Math.PI * 2, r: r0 + srand() * (r1 - r0), y: y0 + srand() * (y1 - y0), s: s0 + Math.pow(srand(), 2.2) * (s1 - s0), rx: srand() * 6, ry: srand() * 6, vx: (srand() - 0.5) * (spec.spin ?? 1.6), vy: (srand() - 0.5) * (spec.spin ?? 1.6), drift: (spec.drift ?? 0.08) * (0.5 + srand()), ph: srand() * 6.28, alt: srand() < (spec.altShare ?? 0.45), rise: (spec.rise || 0) * (0.5 + srand()) });
    if (kind !== 'motes') { data.forEach((p, i) => mesh.setColorAt(i, tmpC.set('#ffffff'))); }
    world.add(mesh);
    systems.push({ kind, spec, mesh, data, count });
  }
  ['flakes', 'threads', 'motes'].forEach(makeSystem);
  function tintParticles(hex, alt) {
    const chip = new THREE.Color(hex), other = new THREE.Color(alt || '#2a2a2e');
    systems.forEach(s => { if (s.kind === 'motes') return; s.data.forEach((p, i) => s.mesh.setColorAt(i, p.alt ? other : chip)); s.mesh.instanceColor.needsUpdate = true; });
  }

  /* ---------------- subject ---------------- */
  const S = { ...BASE_STATE }, C = { ...BASE_STATE };
  const ctx = { THREE, scene, world, root, renderer, camera, cfg, lite, mobile, record, srand, S, C,
    loadTexture: (url, { srgb = false, repeat } = {}) => new Promise(res => new THREE.TextureLoader().load(url, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.set(...repeat); t.anisotropy = Math.min(lite ? 2 : 8, renderer.capabilities.getMaxAnisotropy()); res(t); }, undefined, () => res(null))) };
  let subject = { update() {}, setVariant() {} };
  if (sc.type === 'gltf') subject = await loadGltf(ctx, sc, onProgress);
  else if (sc.type === 'procedural') { const mod = await import(new URL(sc.module, location.href).href); subject = await mod.default(ctx); }
  Object.assign(S, subject.state || {}); Object.assign(C, subject.state || {});

  /* ---------------- resize / loop ---------------- */
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w / h < 0.8 ? (sc.fovPortrait || 40) : (sc.fov || 30);
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  const mouse = { x: 0, y: 0, cx: 0, cy: 0 };
  if (!record && cfg.effects?.mouseParallax !== false && matchMedia('(pointer:fine)').matches) addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  const v3 = new THREE.Vector3(), tgt = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let last = performance.now(), time = 0;
  // adaptive quality: if the first seconds run slow, drop the pixel ratio (and particles) once
  const perf = { frames: 0, acc: 0, done: record || lite };
  function frame() {
    const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
    if (!perf.done && time > 1.5) { perf.frames++; perf.acc += dt; if (perf.acc > 2.5) { perf.done = true; if (perf.frames / perf.acc < 42) degrade(); } }
    const k = 1 - Math.exp(-dt * (record ? 9 : 6));
    for (const key in S) C[key] += (S[key] - C[key]) * k;
    mouse.cx += (mouse.x - mouse.cx) * k; mouse.cy += (mouse.y - mouse.cy) * k;
    canvas.style.opacity = C.glo.toFixed(3);
    if (C.glo < 0.01) return;
    const asp = camera.aspect; const fit = asp < 1 ? THREE.MathUtils.clamp(0.95 / asp * 0.62, 1, 1.9) * C.mf : (asp < 1.3 ? 1.15 : 1);
    tgt.set(C.tx, C.ty, C.tz);
    v3.set(C.px - C.tx, C.py - C.ty, C.pz - C.tz).multiplyScalar(fit * C.intro);
    v3.applyAxisAngle(UP, C.orbit + mouse.cx * (sc.mouseOrbit ?? 0.25));
    v3.y += mouse.cy * -(sc.mouseLift ?? 0.4);
    camera.position.copy(tgt).add(v3); camera.lookAt(tgt);
    const w = innerWidth, h = innerHeight; camera.setViewOffset(w, h, -C.sx * w, -C.sy * h, w, h);
    root.position.z = C.rootZ;
    root.rotation.y = C.rootRot + Math.sin(time * 0.6) * (sc.sway ?? 0.012);
    subject.update(C, time, dt);
    const pa = C.part;
    systems.forEach(s => {
      s.mesh.visible = pa > 0.01; if (!s.mesh.visible) return;
      const { data, spec } = s;
      for (let i = 0; i < s.count; i++) {
        const p = data[i], rr = p.r * (1 + C.burst * 0.55), aa = p.a + time * p.drift;
        let y = p.y + Math.sin(time * 0.8 + p.ph) * 0.12 + C.burst * 0.4 * Math.sin(p.ph);
        if (p.rise) { const span = (spec.height[1] - spec.height[0]); y = spec.height[0] + ((p.y - spec.height[0] + time * p.rise) % span + span) % span; }
        tmpO.position.set(Math.cos(aa) * rr, y, Math.sin(aa) * rr + C.rootZ * 0.4);
        if (s.kind === 'motes') { tmpO.quaternion.copy(camera.quaternion); const tw = 0.6 + 0.4 * Math.sin(time * 1.7 + p.ph * 3); tmpO.scale.setScalar(p.s * pa * tw); }
        else { tmpO.rotation.set(p.rx + time * p.vx, p.ry + time * p.vy, 0); tmpO.scale.setScalar(p.s * pa * (1 + C.burst * 0.5)); }
        tmpO.updateMatrix(); s.mesh.setMatrixAt(i, tmpO.matrix);
      }
      s.mesh.instanceMatrix.needsUpdate = true;
    });
    if (shadowMat) shadowMat.opacity = (sh.opacity ?? 0.75) * (C.intro < 1.2 ? 1 : 0) * (subject.shadow ?? 1);
    if (!window.__noRender) renderer.render(scene, camera);
  }
  function degrade() {
    document.documentElement.classList.add('is-lite');
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1)); resize();
    systems.forEach(s => { s.count = Math.round(s.count * 0.5); s.mesh.count = s.count; });
    subject.degrade?.();
    console.info('kit3d: low frame rate, switched to lite quality');
  }
  renderer.compile(scene, camera);
  return { THREE, renderer, scene, camera, S, C, frame, subject, tintParticles, resize, degrade };
}

/* glTF subject with recolourable 'variant' material (e.g. car paint) */
async function loadGltf(ctx, sc, onProgress) {
  const { THREE, root, cfg } = ctx;
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('./vendor/GLTFLoader.js'), import('./vendor/meshopt_decoder.module.js')]);
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const M = sc.materials || {};
  const variantMat = new THREE.MeshPhysicalMaterial({ color: cfg.variants?.[0]?.color || '#888', metalness: 0.05, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.4, ...(M.variant || {}) });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0d10, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1 });
  const gltf = await new Promise((res, rej) => loader.load(sc.url, res, e => onProgress?.(e.total ? e.loaded / e.total : Math.min(0.95, e.loaded / (sc.bytes || 3e6))), rej));
  const m = gltf.scene; m.scale.setScalar(sc.scale || 1);
  const box = new THREE.Box3().setFromObject(m); const ctr = box.getCenter(new THREE.Vector3());
  m.position.set(-ctr.x, -box.min.y, -ctr.z);
  const vre = new RegExp(sc.variantMatch || 'Paint', 'i'), gre = new RegExp(sc.glassMatch || 'Window|GLASS', 'i');
  m.traverse(o => {
    if (!o.isMesh) return;
    if (vre.test(o.name)) o.material = variantMat;
    else if (gre.test(o.name)) o.material = glassMat;
    else { o.material.side = THREE.DoubleSide; if (o.material.transmission) { o.material.transmission = 0; o.material.transparent = true; o.material.opacity = 0.5; } }
    o.frustumCulled = false;
  });
  root.add(m);
  const gsap = window.gsap;
  return {
    setVariant(i, instant) { const c = new THREE.Color(cfg.variants[i].color); gsap.to(variantMat.color, { overwrite: true, r: c.r, g: c.g, b: c.b, duration: instant ? 0 : 0.9, ease: 'power2.inOut' }); },
    update() {},
  };
}
