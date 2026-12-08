/* kit3d · cloth.js — shared pieces for the fabric sections.
   sectionGL(): a renderer bound to one section's canvas that only renders while the section is on screen.
   clothMaterial(): MeshPhysicalMaterial + vertex-shader drape (hang, wind, ripple, gather into folds, pointer push),
   normals rebuilt by finite differences so light rakes correctly across the folds. */
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

export function sectionGL(canvas, { lite, record, exposure = 1.05, env = 0.45, fov = 30 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(record ? (window.devicePixelRatio || 1) : Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = env;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.02, 60);
  let w = 0, h = 0;
  const size = () => { const r = canvas.getBoundingClientRect(); if (r.width !== w || r.height !== h) { w = r.width; h = r.height; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } };
  const visible = () => { const r = canvas.getBoundingClientRect(); return r.bottom > -50 && r.top < innerHeight + 50 && r.height > 0; };
  const loadTexture = (url, { srgb = false } = {}) => new Promise(res => new THREE.TextureLoader().load(url, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(lite ? 2 : 8, renderer.capabilities.getMaxAnisotropy()); res(t); }, undefined, () => res(null)));
  return { THREE, renderer, scene, camera, size, visible, loadTexture, get w() { return w; }, get h() { return h; } };
}

const DRAPE = /* glsl */`
uniform float uTime, uAmp, uWind, uGather, uFreq, uTop, uLen, uPin, uPushS, uFall;
uniform vec2 uPush;
vec3 drape(vec3 p) {
  float hang = clamp((uTop - p.y) / uLen, 0.0, 1.0);
  float pin = mix(1.0, pow(hang, 1.25), uPin);
  float t = uTime;
  vec3 q = p;
  // gather: compress towards x=0-edge and fold (curtain)
  float g = uGather;
  q.x = mix(p.x, p.x * 0.42, g);
  float folds = sin(p.x * uFreq) * (0.03 + 0.11 * g);
  float wave = sin(p.x * 3.1 + t * 1.3) * 0.055 + sin(p.y * 4.7 - t * 1.7 + p.x * 1.3) * 0.035 + sin(p.x * 7.0 + p.y * 3.0 + t * 2.3) * 0.012;
  q.z += pin * (folds + uAmp * wave) + pin * uWind * 0.25 * hang;
  q.x += pin * uWind * 0.08 * sin(p.y * 2.0 + t);
  float d = distance(p.xy, uPush);
  q.z -= uPushS * exp(-d * d / 0.05) * 0.12 * (0.3 + pin);
  q.y -= uFall * (1.0 - hang * 0.4) * 1.0;
  q.z += uFall * sin(p.y * 3.0 + t * 3.0) * 0.1 * hang;
  return q;
}`;
export function clothMaterial(params = {}) {
  const m = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, ...params });
  const u = { uTime: { value: 0 }, uAmp: { value: 1 }, uWind: { value: 0 }, uGather: { value: 0 }, uFreq: { value: 14 }, uTop: { value: 1 }, uLen: { value: 2 }, uPin: { value: 1 }, uPushS: { value: 0 }, uPush: { value: new THREE.Vector2(9, 9) }, uFall: { value: 0 } };
  m.userData.u = u;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + DRAPE + '\n')
      .replace('#include <beginnormal_vertex>', `
        vec3 dp0 = drape(position);
        vec3 dpx = drape(position + vec3(0.01, 0.0, 0.0));
        vec3 dpy = drape(position + vec3(0.0, 0.01, 0.0));
        vec3 objectNormal = normalize(cross(dpx - dp0, dpy - dp0));
        #ifdef USE_TANGENT
          vec3 objectTangent = normalize(dpx - dp0);
        #endif`)
      .replace('#include <begin_vertex>', 'vec3 transformed = dp0;');
  };
  m.customProgramCacheKey = () => 'kit3d-drape';
  return m;
}
export function shareUniforms(src, dst) { dst.userData.u = src.userData.u; }

/* fabric definitions (cfg.fabrics) → physical material params + textures */
export async function fabricLib(gl, defs) {
  const T = {}; const out = {};
  await Promise.all(defs.flatMap(f => ['c', 'n', 'r'].map(async m => { const k = `${f.tex}_${m}`; if (!T[k]) T[k] = gl.loadTexture(`assets/tex/${k}.webp`, { srgb: m === 'c' }); })));
  for (const k in T) T[k] = await T[k];
  defs.forEach(f => {
    const p = f.fabric || {}, rep = f.clothRepeat || [(f.repeat?.[0] || 5) * 1.6, (f.repeat?.[1] || 6) * 1.7];
    const map = T[`${f.tex}_c`]?.clone(), nor = T[`${f.tex}_n`]?.clone(), rou = T[`${f.tex}_r`]?.clone();
    [map, nor, rou].forEach(t => { if (t) { t.repeat.set(rep[0], rep[1]); t.needsUpdate = true; } });
    out[f.key] = { map, normalMap: nor, roughnessMap: rou, color: new THREE.Color(f.color || '#888'), roughness: p.roughness ?? 0.9, sheen: p.sheen ?? 0.2, sheenRoughness: p.sheenRoughness ?? 0.8,
      sheenColor: new THREE.Color(p.sheenColor || '#555'), anisotropy: p.anisotropy ?? 0, anisotropyRotation: p.anisotropyRotation || 0, normalScale: new THREE.Vector2(p.normalScale ?? 1, p.normalScale ?? 1), metalness: p.metalness ?? 0, clearcoat: p.clearcoat ?? 0, clearcoatRoughness: 0.45 };
  });
  return out;
}
export function applyLook(m, L) {
  ['map', 'normalMap', 'roughnessMap', 'roughness', 'sheen', 'sheenRoughness', 'anisotropy', 'anisotropyRotation', 'metalness', 'clearcoat', 'clearcoatRoughness'].forEach(k => { m[k] = L[k]; });
  m.sheenColor.copy(L.sheenColor); m.normalScale.copy(L.normalScale); m.color.copy(L.color); m.needsUpdate = true;
}
