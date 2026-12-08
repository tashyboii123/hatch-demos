/* APEX Garage — supercar showcase demo by Hatch Dev.
   three.js r170 · GSAP ScrollTrigger · Lenis · Web Audio. No build step. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { CARS } from './cars.js';
import { EngineAudio } from './audio.js';

const { gsap, ScrollTrigger } = window; gsap.registerPlugin(ScrollTrigger);
const Q = new URLSearchParams(location.search);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const MOBILE = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer:coarse)').matches && innerWidth < 900;
const probe = document.createElement('canvas').getContext('webgl2');
const LITE = Q.get('lite') === '1' || !probe || (navigator.deviceMemory && navigator.deviceMemory <= 2);
const RECORD = Q.get('qa') === '1';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
if (LITE) root.classList.add('lite');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------------- state ---------------- */
const S = { active: 0, shown: -1, bayCar: 0, mode: 'hero', show: 0, warp: 0, pt: 0, bayOpen: 0, pickerCar: 0, entered: false, rpm: 0, shake: 0, flash: 0, mouse: { x: 0, y: 0 } };
const audio = new EngineAudio();

/* ---------------- renderer ---------------- */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: LITE, powerPreference: 'high-performance', alpha: false, preserveDrawingBuffer: RECORD });
let DPR_MAX = LITE ? 1 : Math.min(window.devicePixelRatio || 1, 2);
let dpr = DPR_MAX;
renderer.setPixelRatio(dpr);
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = !LITE; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const fieldCol = new THREE.Color(CARS[0].field); renderer.setClearColor(fieldCol);
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 400);
camera.position.set(8.5, 2.2, 8.5);
scene.add(camera);

/* environment: Poly Haven HDRI (CC0) */
const pmrem = new THREE.PMREMGenerator(renderer);
new RGBELoader().load('env/studio_small_09_768.hdr', (hdr) => {
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = pmrem.fromEquirectangular(hdr).texture; scene.environmentIntensity = 0.9; hdr.dispose(); progress('hdr');
});
const key = new THREE.DirectionalLight(0xffffff, 0.8); key.position.set(3, 9, 4); key.castShadow = !LITE;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); key.shadow.bias = -0.0004; key.shadow.radius = 6;
scene.add(key, key.target);
const rim = new THREE.SpotLight(0xffffff, 40, 30, 0.5, 0.8); rim.position.set(-6, 5, -5); scene.add(rim, rim.target);

/* floor: mirror reflection under a field-coloured satin overlay that fades it out with distance */
const floorGroup = new THREE.Group(); scene.add(floorGroup);
/* backdrop dome: same colour pipeline as the floor so the horizon melts away */
const domeMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uCol: { value: fieldCol.clone() } },
  vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 uCol; varying vec3 vP; void main(){ float h=normalize(vP).y; vec3 c=uCol*mix(1.15,0.55,smoothstep(0.,.6,h)); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });
const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 24), domeMat); dome.renderOrder = -1; scene.add(dome);
let mirror = null;
if (!LITE) {
  mirror = new Reflector(new THREE.CircleGeometry(40, 64), { textureWidth: Math.round(innerWidth * dpr * 0.6), textureHeight: Math.round(innerHeight * dpr * 0.6), color: 0x8a8a8a });
  mirror.rotation.x = -Math.PI / 2; floorGroup.add(mirror);
}
const floorMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uCol: { value: fieldCol.clone() }, uInk: { value: new THREE.Color('#efeae2') }, uMirror: { value: LITE ? 0 : 1 }, uT: { value: 0 } },
  vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform vec3 uCol,uInk; uniform float uMirror,uT; varying vec3 vW;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){ float d=length(vW.xz);
      float a=mix(mix(.62,.86,1.-uMirror),1.,smoothstep(2.5,15.,d));
      vec3 c=uCol*(1.+.55*exp(-d*d*.045));            // soft spotlight pool
      float ring=smoothstep(.03,0.,abs(d-3.6))*.18*exp(-d*.1);
      c+=uInk*ring*.25;
      c+=(h(vW.xz*80.)-.5)*.012;
      gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
    }`
});
const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; floorGroup.add(floor);
const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.45 })); shadowPlane.rotation.x = -Math.PI / 2; shadowPlane.position.y = 0.004; shadowPlane.receiveShadow = true; floorGroup.add(shadowPlane);
/* contact blob */
const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(.55, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); return t; })();
const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.006; floorGroup.add(blob);

/* ---------------- post ---------------- */
let composer = null, bloom = null, smaa = null;
if (!LITE) {
  composer = new EffectComposer(renderer);
  composer.setPixelRatio(dpr); composer.setSize(innerWidth, innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.32, 0.55, 0.93); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  smaa = new SMAAPass(innerWidth * dpr, innerHeight * dpr); composer.addPass(smaa);
}

/* ---------------- cars ---------------- */
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const draco = new DRACOLoader(); draco.setDecoderPath('vendor/three/addons/libs/draco/gltf/'); draco.setDecoderConfig({ type: 'wasm' }); loader.setDRACOLoader(draco);
const stage = new THREE.Group(); scene.add(stage);      // turntable
const models = new Array(CARS.length).fill(null);
const loading = {};
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0a0c10, metalness: 0, roughness: 0.04, transmission: 0, transparent: true, opacity: 0.5, clearcoat: 1, envMapIntensity: 1.2 });
function paintMaterial(hex) { return new THREE.MeshPhysicalMaterial({ color: hex, metalness: 0.35, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.25 }); }
function loadCar(i) {
  if (loading[i]) return loading[i];
  const car = CARS[i];
  loading[i] = new Promise((res, rej) => loader.load(car.model, (g) => {
    const o = g.scene; const lights = [];
    const paint = car.paint != null ? paintMaterial(car.paint) : null;
    o.traverse((m) => {
      if (!m.isMesh) return;
      m.castShadow = !LITE; m.receiveShadow = false;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const nn = (m.name + ' ' + mats.map(x => x.name).join(' '));
      if (paint && /paint/i.test(nn) && !/trim|black_paint|carbon|piano/i.test(nn)) m.material = paint;
      else if (/window|glass/i.test(nn) && !/red_glass|light|lamp|orange/i.test(nn)) m.material = glassMat;
      else mats.forEach((x) => { if (x.isMeshStandardMaterial) { x.envMapIntensity = 1.1; if (car.id === 'zonda' && /Material|Details/.test(x.name)) { const p = new THREE.MeshPhysicalMaterial({ name: x.name, map: x.map, normalMap: x.normalMap, roughnessMap: x.roughnessMap, metalnessMap: x.metalnessMap, aoMap: x.aoMap, emissiveMap: x.emissiveMap, emissive: x.emissive, color: x.color, roughness: x.roughness, metalness: x.metalness, clearcoat: 0.9, clearcoatRoughness: 0.06, envMapIntensity: 1.1, side: x.side }); m.material = p; } } });
      const mm = Array.isArray(m.material) ? m.material[0] : m.material;
      if (/red_glass|brake|tail/i.test(nn) && mm && mm.color) { const e = mm.clone(); e.emissive = new THREE.Color(0xff1a10); e.emissiveIntensity = 0.4; m.material = e; lights.push(e); }
    });
    // normalise: longest horizontal axis -> x, length -> car.len, sit on floor, centred
    let box = new THREE.Box3().setFromObject(o); const sz = box.getSize(new THREE.Vector3());
    const wrap = new THREE.Group(); wrap.add(o);
    if (sz.z > sz.x) o.rotation.y = Math.PI / 2;
    o.rotation.y += car.rotY || 0;
    o.updateMatrixWorld(true); box = new THREE.Box3().setFromObject(o); box.getSize(sz);
    const s = car.len / Math.max(sz.x, sz.z); o.scale.multiplyScalar(s);
    o.updateMatrixWorld(true); box = new THREE.Box3().setFromObject(o); const c = box.getCenter(new THREE.Vector3());
    o.position.x -= c.x; o.position.z -= c.z; o.position.y -= box.min.y;
    o.updateMatrixWorld(true); box = new THREE.Box3().setFromObject(o); box.getSize(sz);
    // exhaust glow sprites at the rear
    const ex = new THREE.Group();
    const gl = new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(car.accent).lerp(new THREE.Color(0xff6a20), 0.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    [-1, 1].forEach((k) => { const sp = new THREE.Sprite(gl); sp.position.set(box.min.x - 0.05, sz.y * 0.28, k * sz.z * 0.17); sp.scale.setScalar(0.6); ex.add(sp); });
    const pl = new THREE.PointLight(0xff7a30, 0, 4, 2); pl.position.set(box.min.x - 0.3, 0.4, 0); ex.add(pl);
    wrap.add(ex);
    wrap.userData = { car, size: sz.clone(), lights, glow: gl, pl, paint };
    wrap.visible = false; stage.add(wrap); models[i] = wrap; res(wrap);
  }, (e) => { if (i === 0 && e.total) progress('car', e.loaded / e.total); }, (err) => { console.warn('model failed', car.id, err); rej(err); }));
  return loading[i];
}
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,200,140,.6)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();

function showCar(i) {
  if (S.shown === i) return;
  const m = models[i]; if (!m) { loadCar(i).then(() => { if (S.wantCar === i) showCar(i); }); S.wantCar = i; return; }
  models.forEach((x, k) => { if (x) x.visible = k === i; });
  S.shown = i; S.flash = 1;
  const sz = m.userData.size; blob.scale.set(sz.x * 1.25, sz.z * 1.6, 1);
}

/* ---------------- theme (one accent per car) ---------------- */
const themeNow = { field: new THREE.Color(CARS[0].field), ink: new THREE.Color(CARS[0].ink), acc: new THREE.Color(CARS[0].accent) };
function themeMix(i, j, t) {
  const a = CARS[i], b = CARS[j];
  themeNow.field.set(a.field).lerp(new THREE.Color(b.field), t);
  themeNow.ink.set(a.ink).lerp(new THREE.Color(b.ink), t);
  themeNow.acc.set(t < 0.5 ? a.accent : b.accent);
}
let lastCss = '';
function applyTheme() {
  const f = '#' + themeNow.field.getHexString(), k = '#' + themeNow.ink.getHexString(), a = '#' + themeNow.acc.getHexString();
  const key = f + k + a; if (key === lastCss) return; lastCss = key;
  root.style.setProperty('--field', f); root.style.setProperty('--ink', k); root.style.setProperty('--acc', a);
  root.style.setProperty('--acc-ink', f);
  fieldCol.copy(themeNow.field); renderer.setClearColor(fieldCol); floorMat.uniforms.uCol.value.copy(themeNow.field).multiplyScalar(1.15); domeMat.uniforms.uCol.value.copy(themeNow.field); floorMat.uniforms.uInk.value.copy(themeNow.ink);
}

/* ---------------- warp tunnel ---------------- */
const WARP_N = LITE ? 400 : 1100;
const warpMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false });
warpMat.uniforms = { uT: { value: 0 }, uAmt: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() } };
const warp = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), warpMat, WARP_N); warp.frustumCulled = false; warp.visible = false; camera.add(warp);
const wSeed = []; for (let i = 0; i < WARP_N; i++) wSeed.push({ a: Math.random() * Math.PI * 2, r: 1.0 + Math.pow(Math.random(), 0.6) * 9, z: Math.random(), k: Math.random() });
const wObj = new THREE.Object3D(), wCol = new THREE.Color();
for (let i = 0; i < WARP_N; i++) warp.setColorAt(i, new THREE.Color(0, 0, 0));
function updateWarp(amt, t, dt) {
  const sp = 0.06 + amt * 0.9;
  for (let i = 0; i < WARP_N; i++) {
    const s = wSeed[i]; s.z = (s.z + dt * sp * (0.6 + s.k)) % 1;
    const z = -170 + s.z * 172, len = 0.3 + amt * amt * 22 * (0.4 + s.k), w = 0.01 + 0.018 * s.k;
    wObj.position.set(Math.cos(s.a) * s.r, Math.sin(s.a) * s.r, z); wObj.scale.set(w, w, len); wObj.updateMatrix(); warp.setMatrixAt(i, wObj.matrix);
    const fade = clamp(s.z * 1.2) * amt * 0.32 * (0.4 + s.k);
    wCol.copy(warpMat.uniforms.uA.value).lerp(warpMat.uniforms.uB.value, s.k > 0.85 ? 1 : 0).multiplyScalar(fade); warp.setColorAt(i, wCol);
  }
  warp.instanceMatrix.needsUpdate = true; if (warp.instanceColor) warp.instanceColor.needsUpdate = true;
}

/* ---------------- particles: car -> dust -> logo ---------------- */
const PN = LITE ? 9000 : MOBILE ? 18000 : 42000;
const ptGeo = new THREE.BufferGeometry();
const pA = new Float32Array(PN * 3), pB = new Float32Array(PN * 3), pR = new Float32Array(PN * 4);
for (let i = 0; i < PN; i++) { pR[i * 4] = Math.random(); pR[i * 4 + 1] = Math.random(); pR[i * 4 + 2] = Math.random(); pR[i * 4 + 3] = Math.random(); }
ptGeo.setAttribute('position', new THREE.BufferAttribute(pA, 3)); ptGeo.setAttribute('aB', new THREE.BufferAttribute(pB, 3)); ptGeo.setAttribute('aR', new THREE.BufferAttribute(pR, 4));
const ptMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uP: { value: 0 }, uT: { value: 0 }, uSize: { value: (MOBILE ? 2.0 : 1.6) * dpr }, uInk: { value: new THREE.Color() }, uAcc: { value: new THREE.Color() } },
  vertexShader: `attribute vec3 aB; attribute vec4 aR; uniform float uP,uT,uSize; varying float vA; varying float vK;
    vec3 curl(vec3 p){ return vec3(sin(p.y*1.3+uT*.4)+cos(p.z*1.7), sin(p.z*1.1+uT*.3)+cos(p.x*1.5), sin(p.x*1.2-uT*.35)+cos(p.y*1.9)); }
    void main(){
      float s1=smoothstep(0.,1.,clamp(uP*1.0-aR.x*.25,0.,1.)), s2=smoothstep(0.,1.,clamp((uP-1.)*1.2-aR.y*.2,0.,1.));
      vec3 dir=normalize(vec3(aR.x-.5,aR.y-.35,aR.z-.5)+1e-3);
      vec3 sc=position*1.15+dir*(0.5+aR.w*2.0)+curl(position*.7)*0.45+vec3(0.,.35,0.);
      vec3 p=mix(position,sc,s1); p=mix(p,aB,s2);
      p+=curl(p*.8+aR.xyz*3.)*.03*(1.-s2*.8);
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
      gl_PointSize=uSize*(0.6+aR.w*0.9)*(10./-mv.z);
      vA=0.55+0.45*sin(uT*2.+aR.z*20.); vK=aR.w; }`,
  fragmentShader: `uniform vec3 uInk,uAcc; varying float vA; varying float vK;
    void main(){ vec2 c=gl_PointCoord-.5; float d=dot(c,c); if(d>.25) discard; float a=smoothstep(.25,0.,d);
      vec3 col=vK>.9?uAcc:uInk; gl_FragColor=vec4(col*a*vA*.42,1.); }`
});
const points = new THREE.Points(ptGeo, ptMat); points.frustumCulled = false; points.visible = false; scene.add(points);
let ptSampledFor = -1;
function samplePoints(i) {
  const m = models[i]; if (!m || ptSampledFor === i) return; ptSampledFor = i;
  const meshes = []; let total = 0;
  const ps = m.scale.clone(), pp = m.position.clone(), rr = stage.rotation.y; m.scale.setScalar(1); m.position.set(0, 0, 0); stage.rotation.y = 0; stage.updateMatrixWorld(true);
  m.traverse((o) => { if (o.isMesh && o.geometry.attributes.position && !(o.parent && o.parent.isSprite)) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); if (!g.index) { } g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()); const area = s.x * s.y + s.y * s.z + s.x * s.z; meshes.push({ g, area }); total += area; } });
  let k = 0; const v = new THREE.Vector3();
  for (const { g, area } of meshes) {
    const n = Math.round(PN * area / total); if (!n) continue;
    let sampler; try { sampler = new MeshSurfaceSampler(new THREE.Mesh(g)).build(); } catch (e) { continue; }
    for (let j = 0; j < n && k < PN; j++, k++) { sampler.sample(v); pA[k * 3] = v.x; pA[k * 3 + 1] = v.y; pA[k * 3 + 2] = v.z; }
  }
  m.scale.copy(ps); m.position.copy(pp); stage.rotation.y = rr; stage.updateMatrixWorld(true);
  for (; k < PN; k++) { const j = Math.floor(Math.random() * Math.max(1, k)); pA[k * 3] = pA[j * 3]; pA[k * 3 + 1] = pA[j * 3 + 1]; pA[k * 3 + 2] = pA[j * 3 + 2]; }
  ptGeo.attributes.position.needsUpdate = true;
}
(function logoPoints() {
  const c = document.createElement('canvas'); const W = 1000, H = 300; c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.font = '900 230px Archivo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('APEX', W / 2, H / 2 + 8);
  const d = x.getImageData(0, 0, W, H).data; const pts = [];
  for (let y = 0; y < H; y += 2) for (let xx = 0; xx < W; xx += 2) if (d[(y * W + xx) * 4 + 3] > 128) pts.push([xx, y]);
  for (let i = 0; i < PN; i++) { const p = pts[Math.floor(Math.random() * pts.length)] || [W / 2, H / 2]; pB[i * 3] = (p[0] - W / 2) / W * 6.2 + (Math.random() - .5) * .01; pB[i * 3 + 1] = (H / 2 - p[1]) / W * 6.2 + 1.35; pB[i * 3 + 2] = (Math.random() - .5) * 0.25; }
  ptGeo.attributes.aB.needsUpdate = true;
})();
document.fonts && document.fonts.ready.then(() => { /* regenerate logo once Archivo is ready */
  const c = document.createElement('canvas'); const W = 1000, H = 300; c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.font = '900 230px Archivo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('APEX', W / 2, H / 2 + 8);
  const d = x.getImageData(0, 0, W, H).data; const pts = [];
  for (let y = 0; y < H; y += 2) for (let xx = 0; xx < W; xx += 2) if (d[(y * W + xx) * 4 + 3] > 128) pts.push([xx, y]);
  if (!pts.length) return;
  for (let i = 0; i < PN; i++) { const p = pts[Math.floor(Math.random() * pts.length)]; pB[i * 3] = (p[0] - W / 2) / W * 6.2; pB[i * 3 + 1] = (H / 2 - p[1]) / W * 6.2 + 1.35; pB[i * 3 + 2] = (Math.random() - .5) * 0.25; }
  ptGeo.attributes.aB.needsUpdate = true;
});

/* ---------------- cones (click to knock about) ---------------- */
const cones = []; const coneGroup = new THREE.Group(); coneGroup.visible = false; scene.add(coneGroup);
(function makeCones() {
  const prof = [[0, 0], [0.24, 0], [0.24, 0.035], [0.15, 0.04], [0.035, 0.72], [0, 0.73]].map(p => new THREE.Vector2(p[0], p[1]));
  const geo = new THREE.LatheGeometry(prof, 40); geo.computeVertexNormals();
  const base = new THREE.BoxGeometry(0.5, 0.035, 0.5); base.translate(0, 0.0175, 0);
  const matA = new THREE.MeshPhysicalMaterial({ color: 0x9d988f, roughness: 0.55, clearcoat: 0.3 });
  const matB = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.7 });
  const spots = [[-3.5, -0.4], [-4.3, 0.9], [3.7, -0.3], [4.4, 1.1], [-2.7, -2.6], [2.5, -2.8], [0.1, -3.4]];
  spots.forEach(([x, z]) => {
    const g = new THREE.Group(); const c = new THREE.Mesh(geo, matA); c.castShadow = !LITE; const b = new THREE.Mesh(base, matB); b.castShadow = !LITE;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.12, 40, 1, true), matB); band.position.y = 0.38; g.add(c, b, band);
    g.position.set(x, 0, z); coneGroup.add(g);
    cones.push({ g, p: new THREE.Vector3(x, 0, z), v: new THREE.Vector3(), tilt: new THREE.Vector3(), w: new THREE.Vector3(), home: new THREE.Vector3(x, 0, z) });
  });
})();
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function knock(clientX, clientY) {
  if (S.mode !== 'bay') return false;
  ndc.set(clientX / innerWidth * 2 - 1, -(clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(coneGroup.children, true); if (!hits.length) return false;
  let g = hits[0].object; while (g.parent !== coneGroup) g = g.parent;
  const c = cones.find(k => k.g === g); const dir = new THREE.Vector3().subVectors(c.p, camera.position).setY(0).normalize();
  dir.x += (Math.random() - .5) * .6; c.v.addScaledVector(dir, 5 + Math.random() * 3); c.v.y = 3.2 + Math.random() * 2; c.w.set((Math.random() - .5) * 14, (Math.random() - .5) * 8, (Math.random() - .5) * 14);
  return true;
}
function stepCones(dt) {
  const car = models[S.shown]; const hx = car ? car.userData.size.x / 2 + 0.25 : 2.5, hz = car ? car.userData.size.z / 2 + 0.25 : 1.2;
  for (const c of cones) {
    c.v.y -= 12 * dt; c.p.addScaledVector(c.v, dt);
    if (c.p.y < 0) { c.p.y = 0; if (c.v.y < -1.2) { c.v.y *= -0.35; } else c.v.y = 0; c.v.x *= 0.9; c.v.z *= 0.9; c.w.multiplyScalar(0.9); }
    if (c.p.y === 0) { c.v.x *= Math.pow(0.12, dt); c.v.z *= Math.pow(0.12, dt); }
    // keep off the car (local box; turntable is rotated)
    const lp = c.p.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -stage.rotation.y);
    if (Math.abs(lp.x) < hx && Math.abs(lp.z) < hz) { const ox = hx - Math.abs(lp.x), oz = hz - Math.abs(lp.z); if (ox < oz) lp.x += Math.sign(lp.x) * ox; else lp.z += Math.sign(lp.z) * oz; const np = lp.applyAxisAngle(new THREE.Vector3(0, 1, 0), stage.rotation.y); c.p.x = np.x; c.p.z = np.z; c.v.x *= -0.5; c.v.z *= -0.5; }
    const r = Math.hypot(c.p.x, c.p.z); if (r > 7) { c.p.x *= 7 / r; c.p.z *= 7 / r; c.v.x *= -0.4; c.v.z *= -0.4; }
    // tumble: tilt grows with spin, settles back upright when resting
    const moving = c.v.lengthSq() > 0.05 || c.p.y > 0.01;
    if (moving) { c.tilt.addScaledVector(c.w, dt); } else { c.tilt.multiplyScalar(Math.pow(0.02, dt)); c.w.multiplyScalar(0.8); }
    c.g.position.copy(c.p); c.g.rotation.set(c.tilt.x, c.tilt.y, c.tilt.z);
  }
  for (let i = 0; i < cones.length; i++) for (let j = i + 1; j < cones.length; j++) {
    const a = cones[i], b = cones[j]; const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z; const d = Math.hypot(dx, dz);
    if (d < 0.5 && d > 1e-4) { const o = (0.5 - d) / 2, nx = dx / d, nz = dz / d; a.p.x -= nx * o; a.p.z -= nz * o; b.p.x += nx * o; b.p.z += nz * o;
      const rv = (b.v.x - a.v.x) * nx + (b.v.z - a.v.z) * nz; if (rv < 0) { a.v.x += rv * nx * .9; a.v.z += rv * nz * .9; b.v.x -= rv * nx * .9; b.v.z -= rv * nz * .9; b.w.y += rv * 3; } }
  }
}

/* ---------------- UI: panels, dots, drum, credits ---------------- */
const panels = $('#carPanels'), dots = $('#dots');
CARS.forEach((c, i) => {
  const rest = c.name.replace(c.word, '').trim();
  const el = document.createElement('article'); el.className = 'car-panel'; el.dataset.i = i;
  el.innerHTML = `<p class="make deboss">${c.make} · <span>${String(i + 1).padStart(2, '0')}/${String(CARS.length).padStart(2, '0')}</span></p>
    <h2 class="emb-text"><em>${c.word}</em>${rest ? `<span class="rest">${rest}</span>` : ''}</h2>
    <p class="yr">${c.year}</p><p class="desc">${c.desc}</p>
    <ul class="specs deboss-plate leather">${c.specs.map(s => `<li><span>${s[0]}</span><b>${s[1]}</b></li>`).join('')}</ul>
    <div class="rev-row"><button class="btn-accent btn-press rev-btn" type="button" data-i="${i}"><span>Rev</span></button><span class="rev-hint">Tap to rev · hold to hit the redline</span></div>
    <p class="method">Colour: ${c.method}</p>`;
  panels.appendChild(el);
  const d = document.createElement('button'); d.type = 'button'; d.setAttribute('role', 'tab'); d.setAttribute('aria-label', `${c.make} ${c.name}`); d.dataset.i = i; dots.appendChild(d);
  d.addEventListener('click', () => gotoShowroomCar(i));
});
dots.classList.add('emb-plate');
function gotoShowroomCar(i) {
  const st = showST; if (!st) return; const y = st.start + (st.end - st.start) * ((i + 0.5) / CARS.length);
  lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' });
}
/* rev buttons: tap = blip, hold = climb to redline */
function bindRev(btn, getCar) {
  let down = false;
  const start = (e) => { e.preventDefault(); if (down) return; down = true; btn.classList.add('pressed'); try { btn.setPointerCapture(e.pointerId); } catch (_) {} const car = getCar(); audio.press(car); if (audio.muted) toast('Sound is muted. Tap the sound button to hear it.'); };
  const end = () => { if (!down) return; down = false; btn.classList.remove('pressed'); audio.release(getCar()); };
  btn.addEventListener('pointerdown', start); btn.addEventListener('pointerup', end); btn.addEventListener('pointercancel', end); btn.addEventListener('lostpointercapture', end);
  btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); });
  btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') end(); });
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
}
$$('.car-panel .rev-btn').forEach((b) => bindRev(b, () => CARS[+b.dataset.i]));
bindRev($('#bayRev'), () => CARS[S.bayCar]);
$('#muteBtn').addEventListener('click', (e) => { const m = !audio.muted; audio.setMuted(m); e.currentTarget.setAttribute('aria-pressed', m); $('.lbl', e.currentTarget).textContent = m ? 'Muted' : 'Sound on'; });
let toastT; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }

/* cylinder drum */
const drum = $('#drum'); const N = CARS.length; let drumRot = 0, drumTarget = 0;
CARS.forEach((c, i) => {
  const el = document.createElement('button'); el.type = 'button'; el.className = 'card leather'; el.dataset.i = i;
  el.style.setProperty('--cf', c.field); el.style.setProperty('--ci', c.ink);
  el.innerHTML = `<span class="c-badge">${c.make.slice(0, 3).toUpperCase()}</span><span><span class="c-make">${c.make}</span><span class="c-name" style="display:block;margin-top:10px">${c.word}</span></span><span class="c-plate">${c.specs.filter(s => /Power|0–100/.test(s[0])).map(s => `${s[0]}: ${s[1]}`).join('<br>')}</span>`;
  el.setAttribute('aria-label', `Send the ${c.make} ${c.name} to the rev bay`);
  el.addEventListener('click', () => { if (drag.moved) return; selectBay(i, true); });
  drum.appendChild(el);
});
const cards = $$('.card', drum);
function layoutDrum() {
  const w = cards[0].offsetWidth; const R = Math.round((w + 40) / 2 / Math.tan(Math.PI / N));
  cards.forEach((el, i) => { el.style.transform = `rotateY(${i * 360 / N}deg) translateZ(${R}px)`; });
  drum.style.setProperty('--R', R + 'px'); drum.dataset.r = R;
}
const drag = { on: false, x: 0, moved: false };
$('#drumStage').addEventListener('pointerdown', (e) => { drag.on = true; drag.x = e.clientX; drag.moved = false; drag.start = drumTarget; });
addEventListener('pointermove', (e) => { if (!drag.on) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true; drumTarget = drag.start + dx * 0.25; });
addEventListener('pointerup', () => { if (!drag.on) return; drag.on = false; drumTarget = Math.round(drumTarget / (360 / N)) * (360 / N); setTimeout(() => drag.moved = false, 30); });
$('#drumPrev').addEventListener('click', () => { drumTarget += 360 / N; });
$('#drumNext').addEventListener('click', () => { drumTarget -= 360 / N; });
function drumFront() { return ((Math.round(-drumRot / (360 / N)) % N) + N) % N; }
function selectBay(i, go) {
  S.bayCar = i; cards.forEach((c, k) => c.classList.toggle('sel', k === i));
  drumTarget = -i * 360 / N + Math.round((drumRot + i * 360 / N) / 360) * 360;
  $('#bayMake').textContent = CARS[i].make; $('#bayName').textContent = CARS[i].name; $('#baySound').textContent = `Sound: ${CARS[i].sound.label} (Wikimedia Commons).`;
  loadCar(i);
  if (go) { const st = bayST; const y = st.start + (st.end - st.start) * 0.5; lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: 'smooth' }); }
}
/* tach ticks */
(() => { const g = $('#tachTicks'); let s = ''; for (let i = 0; i <= 10; i++) { const a = (-135 + i * 27) * Math.PI / 180; const r1 = 70, r2 = i % 2 ? 64 : 58; s += `<line x1="${100 + Math.sin(a) * r1}" y1="${100 - Math.cos(a) * r1}" x2="${100 + Math.sin(a) * r2}" y2="${100 - Math.cos(a) * r2}"/>`; } g.innerHTML = s; })();
const tachLen = $('#tachFill').getTotalLength();
const bayRevealEl = $('#bayReveal');

/* credits */
$('#credits').innerHTML = `<h4>3D models (all modified: rescaled, re-materialised, compressed)</h4><ul>
<li>“FREE 1975 Porsche 911 (930) Turbo” by Lionsharp Studios, <a href="https://sketchfab.com/3d-models/free-1975-porsche-911-930-turbo-8568d9d14a994b9cae59499f0dbed21e">Sketchfab</a>, CC BY 4.0.</li>
<li>“2022 Porsche 718 Cayman GT4 RS” by Ddiaz Design, <a href="https://skfb.ly/prEsI">Sketchfab</a>. Licence listed as CC BY 4.0 by the FLAT·SIX mirror, but Sketchfab now shows CC BY-NC-SA 4.0. Treated as non-commercial.</li>
<li>“Pagani Zonda Cinque” by Ajay Gawde, <a href="https://sketchfab.com/3d-models/pagani-zonda-cinque-71a48cb9822a4289a90f29f644ee564e">Sketchfab</a>, CC BY 4.0.</li>
<li>“Ferrari Monza SP1 2019 | www.vecarz.com” by vecarz, <a href="https://sketchfab.com/3d-models/ferrari-monza-sp1-2019-wwwvecarzcom-deda5e18af58418bb4d39e077c4a9469">Sketchfab</a>. Downloaded with a CC BY 4.0 licence file; the Sketchfab page now shows CC BY-ND 4.0.</li>
<li>“2024 Lamborghini Revuelto” by Ddiaz Design, <a href="https://skfb.ly/prv6Y">Sketchfab</a>, CC BY 4.0.</li>
<li>“2016 McLaren 570S Coupe” by Ddiaz Design, <a href="https://skfb.ly/prYpp">Sketchfab</a>, CC BY 4.0.</li></ul>
<h4>Engine recordings (Wikimedia Commons, trimmed and level-matched)</h4><ul>
<li>Porsche 992 engine and exhaust sound, Mr.Alexandre (YouTube), CC BY 3.0. Used for the 911 Turbo.</li>
<li>Porsche 911 GT3 RS (991) engine and exhaust sound, Automotion Media (YouTube), CC BY 3.0. Used for the GT4 RS.</li>
<li>Pagani Zonda Roadster F, Edvvc, CC BY-SA 3.0.</li>
<li>Ferrari 812 Superfast engine and exhaust sound, Hungarian Supercar Spotters (YouTube), CC BY 3.0. Used for the Monza SP1.</li>
<li>Lamborghini Aventador SVJ engine and exhaust sound, ePic eXhaust (YouTube), CC BY 3.0. Used for the Revuelto.</li>
<li>McLaren 675LT engine and exhaust sound, DREAM CARS (YouTube), CC BY 3.0. Used for the 570S.</li></ul>
<h4>Other</h4><ul><li>HDRI “Studio Small 09” by Poly Haven, CC0.</li><li>Fonts: Archivo, Inter, JetBrains Mono (SIL OFL).</li><li>three.js, GSAP, Lenis (MIT / GSAP standard licence).</li><li>Specs from manufacturer press material: Porsche Newsroom, Pagani, Ferrari, Lamborghini and McLaren.</li></ul>`;

/* ---------------- scroll ---------------- */
let lenis = null;
if (!RECORD && !REDUCED && window.Lenis) { lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); lenis.stop(); }
let showST, warpST, ptST, bayST, pickST;
function setupScroll() {
  showST = ScrollTrigger.create({ trigger: '#showroom', start: 'top top', end: 'bottom bottom', onUpdate: (s) => { S.show = s.progress; } });
  warpST = ScrollTrigger.create({ trigger: '#warp', start: 'top bottom', end: 'bottom top', onUpdate: (s) => { S.warp = s.progress; } });
  ptST = ScrollTrigger.create({ trigger: '#particles', start: 'top bottom', end: 'bottom bottom', onUpdate: (s) => { S.pt = s.progress; } });
  pickST = ScrollTrigger.create({ trigger: '#picker', start: 'top 60%', end: 'bottom 40%' });
  bayST = ScrollTrigger.create({ trigger: '#bay', start: 'top bottom', end: 'bottom bottom', onUpdate: (s) => { S.bayOpen = s.progress; } });
}

/* ---------------- intro: liquid reveal ---------------- */
let fluid = null;
const intro = $('#intro');
function drawWord(x, W, H, dpr) {
  x.clearRect(0, 0, W, H);
  const m = Math.min(W, H); const fs = Math.min(W * 0.26, H * 0.42);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `900 ${fs}px Archivo, sans-serif`;
  try { x.fontStretch = 'ultra-expanded'; } catch (e) {}
  const g = x.createLinearGradient(0, H / 2 - fs / 2, 0, H / 2 + fs / 2); g.addColorStop(0, '#fffaf2'); g.addColorStop(.48, '#cfc7bb'); g.addColorStop(.52, '#8f877c'); g.addColorStop(1, '#efe6d8');
  x.shadowColor = 'rgba(255,140,60,.55)'; x.shadowBlur = 40 * dpr; x.fillStyle = g; x.fillText('APEX', W / 2, H * 0.46);
  x.shadowBlur = 0; x.font = `500 ${Math.max(12 * dpr, fs * 0.075)}px "JetBrains Mono", monospace`; x.fillStyle = '#efeae2';
  const sp = 'S I X   S U P E R C A R S   ·   O N E   G A R A G E'; x.fillText(sp, W / 2, H * 0.46 + fs * 0.62);
}
function startIntro() {
  document.body.classList.add('locked');
  if (!LITE && window.HFluid && !REDUCED) {
    try {
      fluid = window.HFluid.start($('#fluid'), { drawWord, accent: [1.0, 0.45, 0.16], maxDpr: 1.5, preserve: RECORD, onCoverage: (c) => { if (c > 0.32) $('#introHint').textContent = 'Nice. Now enter the garage'; } });
    } catch (e) { fluid = null; }
  }
  if (!fluid) { intro.classList.add('lite-intro'); const w = document.createElement('div'); w.className = 'lite-word emb-text'; w.textContent = 'APEX'; intro.prepend(w); $('#introHint').textContent = 'Six supercars · one garage'; }
  document.fonts && document.fonts.ready.then(() => fluid && fluid.rebuildWord());
}
function enter() {
  if (S.entered) return; S.entered = true; audio.ensure();
  const tl = gsap.timeline({ onComplete: () => { intro.style.display = 'none'; fluid && fluid.stop(); document.body.classList.remove('locked'); lenis && lenis.start(); ScrollTrigger.refresh(); } });
  if (fluid) { fluid.burst(); fluid.state.dyeDiss = 0.1; tl.to(fluid.state, { reveal: 1, duration: .7, ease: 'power2.inOut' }, 0).to(fluid.state, { warp: 1, duration: 1.1, ease: 'power3.in' }, .45).to(fluid.state, { fade: 0, duration: .4 }, 1.35); }
  tl.to('.intro-ui', { opacity: 0, duration: .4 }, 0).to(intro, { opacity: 0, duration: .5 }, fluid ? 1.4 : .3);
  tl.fromTo(S, { introCam: 1 }, { introCam: 0, duration: 2.2, ease: 'expo.out' }, fluid ? 1.1 : .2);
  tl.from('.hero-copy > *', { y: 40, opacity: 0, stagger: .08, duration: .9, ease: 'power3.out' }, fluid ? 1.5 : .4);
}
S.introCam = 1;
$('#enterBtn').addEventListener('click', enter);
const loadState = { hdr: 0, car: 0 };
function progress(k, v = 1) { loadState[k] = v; $('#loadBar').style.width = Math.round((loadState.hdr * .3 + loadState.car * .7) * 100) + '%'; }

/* ---------------- adaptive quality ---------------- */
const perf = { t: 0, n: 0, acc: 0, level: 0 };
function adapt(dt) {
  if (LITE || RECORD) return; perf.acc += dt; perf.n++;
  if (perf.acc > 2.5) { const ft = perf.acc / perf.n * 1000; perf.acc = 0; perf.n = 0;
    if (ft > 24 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); resize(); }
    else if (ft > 30 && smaa && smaa.enabled) { smaa.enabled = false; }
    else if (ft < 13 && dpr < DPR_MAX) { dpr = Math.min(DPR_MAX, dpr + 0.25); resize(); } }
}
function resize() {
  const w = innerWidth, h = innerHeight; camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  if (composer) { composer.setPixelRatio(dpr); composer.setSize(w, h); }
  if (mirror) mirror.getRenderTarget().setSize(Math.round(w * dpr * 0.6), Math.round(h * dpr * 0.6));
  ptMat.uniforms.uSize.value = (MOBILE ? 2.0 : 1.6) * dpr;
  if (cards.length) layoutDrum();
}
addEventListener('resize', resize);
addEventListener('pointermove', (e) => { S.mouse.x = e.clientX / innerWidth * 2 - 1; S.mouse.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
addEventListener('pointerdown', (e) => { if (e.target.closest('button,a')) return; knock(e.clientX, e.clientY); });

/* ---------------- frame ---------------- */
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmpV = new THREE.Vector3();
const lookNow = new THREE.Vector3(0, 0.6, 0);
let panelShown = -1, t0 = performance.now(), elapsed = 0;
function setPanel(i, vis) {
  const want = vis ? i : -1; if (want === panelShown) return;
  $$('.car-panel').forEach((el, k) => { const on = k === want; gsap.to(el, { autoAlpha: on ? 1 : 0, x: on ? 0 : -24, duration: on ? .6 : .3, ease: 'power3.out', overwrite: true }); });
  $$('#dots button').forEach((d, k) => d.setAttribute('aria-selected', k === i));
  panelShown = want;
}
function frame(now) {
  const dt = Math.min(0.05, (now - t0) / 1000); t0 = now; elapsed += dt; adapt(dt);
  const W = innerWidth, H = innerHeight, narrow = W < 820;
  // which part of the page are we in?
  const inBay = S.bayOpen > 0.45, inPick = pickST && pickST.isActive && !inBay;
  const warpAmt = sstep(0.08, 0.36, S.warp) * (1 - sstep(0.5, 0.66, S.warp));
  const ptOn = S.pt > 0.02 && S.pt < 1 && !inPick && !inBay && S.warp > 0.55;
  let mode = 'show'; if (S.show <= 0) mode = 'hero'; if (warpAmt > 0.02 && S.warp < 0.999) mode = 'warp'; if (ptOn) mode = 'pt'; if (inPick) mode = 'pick'; if (inBay) mode = 'bay';
  S.mode = mode;
  // car index + theme
  let idx = 0, f = 0.5, angle = 0, H0 = -0.62;
  if (mode === 'hero') { idx = 0; angle = H0 + elapsed * 0.12 + S.mouse.x * 0.15; themeMix(0, 0, 0); }
  else if (mode === 'show' || mode === 'warp' || mode === 'pt') {
    const p = clamp(S.show, 0, 0.99999) * CARS.length; idx = Math.floor(p); f = p - idx;
    const out = sstep(0.8, 1, f), inn = 1 - sstep(0, 0.2, f), X = Math.PI - 0.4;
    angle = H0 + (f - 0.5) * 0.8 + out * X - inn * X + S.mouse.x * 0.06;
    if (idx === 0) angle += inn * X * 0; // first car arrives from the hero without a spin
    const nxt = Math.min(CARS.length - 1, idx + 1); themeMix(idx, nxt, idx === CARS.length - 1 ? 0 : out);
    if (idx === 0 && f < 0.2) angle = H0 + (f - 0.5) * 0.8;
    if (mode !== 'show') { idx = CARS.length - 1; angle = H0 + elapsed * 0.25; themeMix(idx, idx, 0); }
  } else if (mode === 'pick') { idx = drumFront(); angle = elapsed * 0.3; themeMix(idx, idx, 0); }
  else if (mode === 'bay') { idx = S.bayCar; angle = 2.35 + S.mouse.x * 0.12; themeMix(idx, idx, 0); }
  S.active = idx; showCar(idx); applyTheme();
  // panels
  setPanel(idx, mode === 'show' && f > 0.1 && f < 0.92);
  // swap pulse (MANA-style mid-turn swap): scale dip + light flash near the boundary
  const near = mode === 'show' ? Math.max(sstep(0.86, 1, f), 1 - sstep(0, 0.14, f)) * (idx === 0 && f < .5 ? 0 : 1) : 0;
  const carScale = 1 - near * 0.12;
  S.flash = Math.max(0, S.flash - dt * 2.5);
  { let d = angle - stage.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); stage.rotation.y += d * (mode === 'show' ? 0.25 : 0.08); }
  const m = models[S.shown];
  // rpm-driven visuals
  const rpm = audio.tick(dt); S.rpm = rpm; root.style.setProperty('--rpm', rpm.toFixed(3));
  if (m) {
    const gone = mode === 'warp' ? sstep(0.05, 0.45, S.warp) * (1 - sstep(0.62, 0.9, S.warp)) : 0;
    const hide = mode === 'pt' ? 1 : gone;
    m.visible = hide < 0.98; m.scale.setScalar(carScale * (1 - hide * 0.4)); m.position.z = -hide * 6;
    m.userData.glow.opacity = Math.min(1, rpm * 1.3) * (0.6 + Math.random() * 0.4); m.userData.pl.intensity = rpm * 18;
    m.userData.lights.forEach((e) => e.emissiveIntensity = 0.4 + rpm * 4);
    if (m.userData.paint) m.userData.paint.clearcoatRoughness = 0.03;
    m.position.y = Math.sin(elapsed * 60) * 0.004 * rpm;
  }
  blob.visible = mode !== 'pt' && mode !== 'warp';
  // camera rig per mode
  const dist = narrow ? Math.max(12.4, 6.8 / Math.max(camera.aspect, 0.3)) : 9.4;
  let fov = narrow ? 38 : 30; let off = narrow ? [0, -0.17] : [0.16, 0];
  if (mode === 'hero') { camPos.set(Math.sin(0.9) * dist * 0.88, 1.5 + S.introCam * 3, Math.cos(0.9) * dist * 0.88).multiplyScalar(1 + S.introCam * 0.6); camLook.set(0, 0.55, 0); off = narrow ? [0, -0.1] : [0.2, 0.03]; }
  else if (mode === 'show') { camPos.set(0, 1.55, dist); camLook.set(0, 0.6, 0); }
  else if (mode === 'warp') { camPos.set(0, 1.3, dist * (1 - warpAmt * 0.35)); camLook.set(0, 0.8, -4); fov += warpAmt * 34; off = [0, 0]; }
  else if (mode === 'pt') { camPos.set(Math.sin(elapsed * .1) * 1.5, 2.0, (narrow ? 15 : 11)); camLook.set(0, 1.0, 0); off = [0, narrow ? -0.05 : 0]; }
  else if (mode === 'pick') { camPos.set(0, 3.2, dist * 1.25); camLook.set(0, 0.4, 0); off = [0, 0.12]; }
  else if (mode === 'bay') { const r = narrow ? 10 : 6.9; camPos.set(Math.sin(0.55) * r, 1.05, Math.cos(0.55) * r); camLook.set(0, 0.55, 0); off = narrow ? [0.06, -0.06] : [-0.06, 0.02]; fov = narrow ? 42 : 34; }
  camPos.x += S.mouse.x * 0.25; camPos.y -= S.mouse.y * 0.12;
  // rev shake
  if (rpm > 0.02) { const k = rpm * rpm * 0.035; camPos.x += (Math.random() - .5) * k; camPos.y += (Math.random() - .5) * k; }
  const ease = 1 - Math.pow(0.0015, dt);
  camera.position.lerp(camPos, ease); lookNow.lerp(camLook, ease); camera.lookAt(lookNow);
  camera.fov = lerp(camera.fov, fov, ease); camera.updateProjectionMatrix();
  camera.setViewOffset(W, H, -off[0] * W, -off[1] * H, W, H);
  // warp
  warp.visible = warpAmt > 0.01; warpMat.uniforms.uA.value.copy(themeNow.ink); warpMat.uniforms.uB.value.copy(themeNow.acc); if (warp.visible) updateWarp(warpAmt, elapsed, dt);
  const wt = $('#warpText'); wt.style.opacity = (sstep(0.3, 0.45, S.warp) * (1 - sstep(0.55, 0.7, S.warp))).toFixed(3); wt.style.transform = `scale(${0.9 + S.warp * 0.3})`;
  // particles
  points.visible = mode === 'pt' || (mode === 'warp' && S.warp > 0.6);
  if (points.visible) { samplePoints(S.shown); const q = clamp(S.pt); ptMat.uniforms.uP.value = mode === 'pt' ? sstep(0.12, 0.42, q) + sstep(0.48, 0.85, q) : 0; ptMat.uniforms.uT.value = elapsed; ptMat.uniforms.uInk.value.copy(themeNow.ink); ptMat.uniforms.uAcc.value.copy(themeNow.acc); const side = mode === 'pt' ? sstep(0.0, 0.14, q) : 0; points.rotation.y = (stage.rotation.y * (1 - side) + (0.8 + elapsed * 0.12) * side) * (1 - sstep(0.5, 0.85, q)); }
  // cones
  coneGroup.visible = mode === 'bay'; if (mode === 'bay') stepCones(dt);
  // bay shape reveal: a hexagon window grows through a solid curtain
  const hole = sstep(0.46, 0.76, S.bayOpen); bayRevealEl.style.setProperty('--hole', (hole * 340).toFixed(2) + 'vmax'); bayRevealEl.style.setProperty('--ui', sstep(0.6, 0.8, S.bayOpen).toFixed(3));
  // tach
  const car = CARS[S.bayCar]; const rpmAbs = Math.round(car.engine.idle + (car.engine.red - car.engine.idle) * (S.mode === 'bay' ? rpm : 0)) * (rpm > 0.01 ? 1 : 0);
  $('#tachNeedle').style.transform = `rotate(${-135 + 270 * (rpmAbs / 10000)}deg)`; $('#tachFill').style.strokeDasharray = `${tachLen * 0.75 * (rpmAbs / 10000) / 0.75} 999`; $('#tachRpm').textContent = rpmAbs;
  // drum
  drumRot = lerp(drumRot, drumTarget, 1 - Math.pow(0.002, dt)); drum.style.transform = `translateZ(calc(var(--R) * -1)) rotateY(${drumRot}deg)`;
  // bloom pulse with the revs and the swap flash
  if (bloom) { bloom.strength = 0.3 + rpm * 0.55 + near * 0.5 + (mode === 'warp' ? warpAmt * 0.15 : 0) + (mode === 'pt' ? 0.35 : 0); }
  renderer.toneMappingExposure = 1.0 + near * 0.35 + rpm * 0.08;
  floorMat.uniforms.uT.value = elapsed;
  floorGroup.visible = mode !== 'pt' && !(mode === 'warp' && warpAmt > 0.25);
  if (composer) composer.render(); else renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

/* ---------------- boot ---------------- */
startIntro();
layoutDrum(); selectBay(0, false);
setupScroll();
loadCar(0).then(() => { showCar(0); progress('car', 1); $('#enterBtn').disabled = false;
  // load the rest in order in the background
  CARS.forEach((_, i) => i && setTimeout(() => loadCar(i), 300 * i));
});
requestAnimationFrame(frame);
if (Q.get('skipintro') === '1' || RECORD) { S.entered = true; S.introCam = 0; intro.style.display = 'none'; fluid && fluid.stop(); document.body.classList.remove('locked'); lenis && lenis.start(); }
window.__app = { S, CARS, models, loadCar, audio, get ready() { return models.filter(Boolean).length; }, setScroll: (y) => { window.scrollTo(0, y); ScrollTrigger.update(); }, sts: () => ({ show: showST, warp: warpST, pt: ptST, bay: bayST, pick: pickST }) };
