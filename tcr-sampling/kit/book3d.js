/* kit3d · book3d.js — a heavy, lying-open sample book built from bendable leaves.
   Each leaf (front cover + fabric boards) is bent in the vertex shader along a circular-arc curve around the spine,
   so boards flex believably while turning (stiffer cover, slight corner lead), with gilt edges, turn shadows on the
   facing page, a gutter shadow, a contact shadow and an embossed gold-foil cover title.
   Motion: book.target (in leaves) is followed by a critically-damped spring with a speed cap → no snapping or jitter,
   and every leaf turn is eased with rests in between. */
import { fabricLib, applyLook } from './cloth.js';

const BEND = /* glsl */`
uniform float uTheta, uK, uBase, uTwist, uH;
vec3 leafBend(vec3 p, inout vec3 n) {
  float s = max(p.x, 0.0);
  float th = uTheta + uTwist * (p.y / uH);
  float phi = th + uK * s;
  float X; float Z;
  if (abs(uK) < 1e-4) { X = s * cos(th); Z = s * sin(th); }
  else { X = (sin(phi) - sin(th)) / uK; Z = (cos(th) - cos(phi)) / uK; }
  vec3 T = vec3(cos(phi), 0.0, sin(phi)); vec3 N = vec3(-sin(phi), 0.0, cos(phi));
  n = normalize(T * n.x + vec3(0.0, n.y, 0.0) + N * n.z);
  return vec3(X, p.y, Z + uBase) + N * p.z;
}`;
function bendify(m, U) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + BEND + '\n')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal); leafBend(position, objectNormal);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif\n')
      .replace('#include <begin_vertex>', 'vec3 lbN = vec3(0.0, 0.0, 1.0); vec3 transformed = leafBend(position, lbN);');
  };
  m.customProgramCacheKey = () => 'kit3d-leaf';
  return m;
}
const easeIO = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const loadImg = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });

export async function createLeafBook(gl, cfg, o = {}) {
  const { THREE, renderer } = gl; const lite = !!o.lite;
  const P = o.pages || []; const L = 1 + P.length;
  const W = 1, H = 1.32, WC = W + 0.035, HC = H + 0.05, TP = 0.010, TC = 0.024;
  const segX = lite ? 22 : 48, segY = lite ? 3 : 8;
  const group = new THREE.Group(); group.rotation.x = -Math.PI / 2;
  const maxA = renderer.capabilities.getMaxAnisotropy();
  const canvasTex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxA); return t; };

  /* ---------- assets ---------- */
  const fdefs = cfg.fabrics || [];
  const looks = await fabricLib(gl, fdefs.map(f => ({ ...f, clothRepeat: [(f.repeat?.[0] || 5) * 0.9, (f.repeat?.[1] || 6) * 0.9] })));
  const [lc, ln, lr] = await Promise.all(['c', 'n', 'r'].map(m => gl.loadTexture(`assets/tex/leather_${m}.webp`, { srgb: m === 'c' })));
  [lc, ln, lr].forEach(t => t && t.repeat.set(2.2, 2.9));
  const logoImg = o.logo ? await loadImg(o.logo) : null;
  const photos = {}; await Promise.all(P.filter(p => p.photo).map(async p => { photos[p.photo] = await loadImg(p.photo); }));

  /* ---------- canvases ---------- */
  const CW = lite ? 384 : 640, CH = Math.round(CW * H / W);
  const grain = (g, w, h, a = 0.05) => { const id = g.getImageData(0, 0, w, h), d = id.data; let s = 1234; for (let i = 0; i < d.length; i += 4) { s = (s * 16807) % 2147483647; const n = ((s / 2147483647) - 0.5) * 255 * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(id, 0, 0); };
  const goldGrad = (g, x0, x1) => { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#8c6a1f'); gr.addColorStop(0.45, '#e9c47c'); gr.addColorStop(0.6, '#b8862b'); gr.addColorStop(1, '#8c6a1f'); return gr; };
  function boardCanvas(side, i, photoSpec) {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d'), k = CW / 640;
    const bg = g.createLinearGradient(0, 0, 0, CH); bg.addColorStop(0, '#15110d'); bg.addColorStop(1, '#0c0907'); g.fillStyle = bg; g.fillRect(0, 0, CW, CH); grain(g, CW, CH, 0.035);
    // gutter shadow on the spine side (front: left edge, back: right edge because the back is mirrored)
    const gx = side === 'front' ? 0 : CW; const gg = g.createLinearGradient(gx, 0, side === 'front' ? CW * 0.16 : CW * 0.84, 0); gg.addColorStop(0, 'rgba(0,0,0,.75)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gg; g.fillRect(0, 0, CW, CH);
    g.strokeStyle = 'rgba(184,134,43,.75)'; g.lineWidth = 1.6 * k; g.strokeRect(22 * k, 22 * k, CW - 44 * k, CH - 44 * k);
    g.strokeStyle = 'rgba(184,134,43,.35)'; g.lineWidth = 1 * k; g.strokeRect(30 * k, 30 * k, CW - 60 * k, CH - 60 * k);
    g.textBaseline = 'middle'; g.fillStyle = goldGrad(g, 50 * k, CW - 50 * k);
    if (side === 'front') {
      g.font = `500 ${16 * k}px Jost, sans-serif`; g.letterSpacing = `${6 * k}px`; g.fillText((o.label || 'Sample').toUpperCase(), 58 * k, CH - 70 * k);
      g.letterSpacing = '0px'; g.textAlign = 'right'; g.font = `italic 400 ${30 * k}px "Cormorant Garamond", serif`; g.fillText('No. ' + String(i).padStart(2, '0'), CW - 58 * k, CH - 72 * k);
      g.fillRect(58 * k, CH - 50 * k, CW - 116 * k, 1.2 * k);
    } else if (photoSpec && photos[photoSpec.photo]) {
      const im = photos[photoSpec.photo], x = 58 * k, y = 70 * k, w = CW - 116 * k, h = CH - 210 * k;
      const ia = im.width / im.height, ra = w / h; let sw = im.width, sh = im.height, sx = 0, sy = 0;
      if (ia > ra) { sw = im.height * ra; sx = (im.width - sw) / 2; } else { sh = im.width / ra; sy = (im.height - sh) / 2; }
      g.drawImage(im, sx, sy, sw, sh, x, y, w, h);
      g.strokeStyle = 'rgba(226,187,110,.9)'; g.lineWidth = 2 * k; g.strokeRect(x - 6 * k, y - 6 * k, w + 12 * k, h + 12 * k);
      g.font = `italic 400 ${30 * k}px "Cormorant Garamond", serif`; g.fillText(photoSpec.photoTitle || '', 58 * k, CH - 96 * k);
      g.font = `500 ${13 * k}px Jost, sans-serif`; g.letterSpacing = `${5 * k}px`; g.fillText((photoSpec.photoSub || '').toUpperCase(), 58 * k, CH - 62 * k);
    } else {
      g.textAlign = 'center'; g.font = `italic 400 ${34 * k}px "Cormorant Garamond", serif`; g.fillText(o.label || '', CW / 2, CH / 2);
    }
    return canvasTex(c);
  }
  function liningCanvas() {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d'), k = CW / 640;
    const bg = g.createRadialGradient(CW * 0.5, CH * 0.45, 10, CW * 0.5, CH * 0.5, CW); bg.addColorStop(0, '#3a0c11'); bg.addColorStop(1, '#170406'); g.fillStyle = bg; g.fillRect(0, 0, CW, CH);
    g.globalAlpha = 0.08; g.strokeStyle = '#e2bb6e'; g.lineWidth = 1;
    for (let y = -CH; y < CH * 2; y += 18 * k) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(CW * 0.3, y + 20 * k, CW * 0.7, y - 20 * k, CW, y); g.stroke(); }
    g.globalAlpha = 1; grain(g, CW, CH, 0.04);
    g.strokeStyle = 'rgba(184,134,43,.7)'; g.lineWidth = 1.5 * k; g.strokeRect(26 * k, 26 * k, CW - 52 * k, CH - 52 * k);
    return canvasTex(c);
  }
  const pinked = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; g.beginPath();
    const z = 9, m = 6, d = 8; const pts = []; const edge = (len, f) => { const n = Math.round((len - 2 * m) / z); for (let q = 0; q <= n; q++) f(m + q * (len - 2 * m) / n, q % 2 ? d : 0); };
    edge(512, (x, of) => pts.push([x, m + of])); edge(512, (y, of) => pts.push([512 - m - of, y])); edge(512, (x, of) => pts.push([512 - x, 512 - m - of])); edge(512, (y, of) => pts.push([m + of, 512 - y]));
    pts.forEach(([x, y], q) => q ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); return new THREE.CanvasTexture(c);
  })();

  /* embossed foil (cover): mask → gold colour+alpha, normal map from blurred height, soft deboss shadow */
  const FW = lite ? 512 : 900, FH = Math.round(FW * HC / WC);
  function foilMaps(title) {
    const mk = () => { const c = document.createElement('canvas'); c.width = FW; c.height = FH; return [c, c.getContext('2d')]; };
    const [mc, m] = mk(), k = FW / 900;
    m.fillStyle = '#fff'; m.strokeStyle = '#fff';
    m.lineWidth = 3 * k; m.strokeRect(46 * k, 46 * k, FW - 92 * k, FH - 92 * k); m.lineWidth = 1.4 * k; m.strokeRect(60 * k, 60 * k, FW - 120 * k, FH - 120 * k);
    if (logoImg) { const lw = 380 * k, lh = lw * logoImg.height / logoImg.width; const [lcv, lg] = mk(); lg.drawImage(logoImg, (FW - lw) / 2, FH * 0.2, lw, lh); lg.globalCompositeOperation = 'source-in'; lg.fillStyle = '#fff'; lg.fillRect(0, 0, FW, FH); m.drawImage(lcv, 0, 0); }
    m.textAlign = 'center'; m.textBaseline = 'middle';
    if (title) { let fs = 104 * k; m.font = `italic 400 ${fs}px "Cormorant Garamond", serif`; while (m.measureText(title).width > FW * 0.76 && fs > 40 * k) { fs -= 4 * k; m.font = `italic 400 ${fs}px "Cormorant Garamond", serif`; } m.fillText(title, FW / 2, FH * 0.6); }
    m.fillRect(FW / 2 - 70 * k, FH * 0.6 + 70 * k, 140 * k, 2 * k);
    m.font = `500 ${22 * k}px Jost, sans-serif`; m.letterSpacing = `${10 * k}px`; m.fillText('SAMPLE COLLECTION', FW / 2 + 5 * k, FH * 0.6 + 116 * k);
    // colour
    const [cc, c] = mk(); const gr = c.createLinearGradient(0, 0, FW, FH); gr.addColorStop(0, '#9a7426'); gr.addColorStop(0.35, '#f0d18e'); gr.addColorStop(0.5, '#c39237'); gr.addColorStop(0.7, '#e7c27a'); gr.addColorStop(1, '#8c6a1f');
    c.fillStyle = gr; c.fillRect(0, 0, FW, FH); c.globalCompositeOperation = 'destination-in'; c.drawImage(mc, 0, 0);
    // height → normals
    const [hc, h] = mk(); h.fillStyle = '#000'; h.fillRect(0, 0, FW, FH); h.filter = `blur(${2.2 * k}px)`; h.drawImage(mc, 0, 0); h.filter = 'none';
    const src = h.getImageData(0, 0, FW, FH).data, [nc, n] = mk(), out = n.createImageData(FW, FH), od = out.data, S = 3.0;
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const i = (y * FW + x) * 4, xl = x > 0 ? i - 4 : i, xr = x < FW - 1 ? i + 4 : i, yu = y > 0 ? i - FW * 4 : i, yd = y < FH - 1 ? i + FW * 4 : i;
      const dx = (src[xr] - src[xl]) / 255 * S, dy = (src[yd] - src[yu]) / 255 * S, l = Math.hypot(dx, dy, 1);
      od[i] = (-dx / l * 0.5 + 0.5) * 255; od[i + 1] = (dy / l * 0.5 + 0.5) * 255; od[i + 2] = (1 / l * 0.5 + 0.5) * 255; od[i + 3] = 255;
    }
    n.putImageData(out, 0, 0);
    // deboss shadow
    const [sc, s] = mk(); s.filter = `blur(${5 * k}px)`; s.drawImage(mc, 4 * k, 6 * k); s.filter = 'none'; s.globalCompositeOperation = 'source-in'; s.fillStyle = '#000'; s.fillRect(0, 0, FW, FH);
    const map = canvasTex(cc), nor = new THREE.CanvasTexture(nc), sh = canvasTex(sc); nor.anisotropy = Math.min(8, maxA);
    return { map, nor, sh };
  }

  /* ---------- materials ---------- */
  const goldM = () => new THREE.MeshStandardMaterial({ color: '#c39237', metalness: 1, roughness: 0.32, envMapIntensity: 1.5 });
  const leatherM = new THREE.MeshPhysicalMaterial({ color: o.coverColor || '#141010', map: lc, normalMap: ln, roughnessMap: lr, roughness: 0.6, clearcoat: 0.3, clearcoatRoughness: 0.5, sheen: 0.35, sheenColor: new THREE.Color('#6b5236'), sheenRoughness: 0.6 });
  const lining = liningCanvas();

  /* ---------- geometry helpers (flat leaf space: x from spine 0→W, y up, z = offset along the page normal) ---------- */
  const face = (w, h, z, back, x0 = 0, y0 = 0, sx = segX, sy = segY) => { const g = new THREE.PlaneGeometry(w, h, sx, sy); if (back) g.rotateY(Math.PI); g.translate(x0 + w / 2, y0, z); return g; };
  const edgeTip = (w, h, t) => { const g = new THREE.PlaneGeometry(t, h, 1, segY); g.rotateY(Math.PI / 2); g.translate(w, 0, 0); return g; };
  const edgeTB = (w, h, t, top) => { const g = new THREE.PlaneGeometry(w, t, segX, 1); g.rotateX(top ? -Math.PI / 2 : Math.PI / 2); g.translate(w / 2, top ? h / 2 : -h / 2, 0); return g; };
  const mesh = (g, m, ro = 0) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = ro; return x; };
  const leaves = [];
  function makeLeaf(k) {
    const cover = k === 0, w = cover ? WC : W, h = cover ? HC : H, t = cover ? TC : TP;
    const U = { uTheta: { value: 0 }, uK: { value: 0 }, uBase: { value: 0 }, uTwist: { value: 0 }, uH: { value: h } };
    const lf = { k, cover, w, h, t, U, flex: cover ? 0.28 : 1, theta: 0, vel: 0, meshes: [] };
    const add = (g, m, ro) => { bendify(m, U); const x = mesh(g, m, ro); group.add(x); lf.meshes.push(x); return x; };
    if (cover) {
      const lm = leatherM.clone(); lm.color = leatherM.color; // shared colour object → one tween recolours all leather
      lf.leather = lm;
      add(face(w, h, t / 2, false), lm); add(edgeTip(w, h, t), lm); add(edgeTB(w, h, t, true), lm); add(edgeTB(w, h, t, false), lm);
      add(face(w, h, -t / 2, true), new THREE.MeshStandardMaterial({ map: lining, roughness: 0.8 }));
      lf.foilSh = add(face(w, h, t / 2 + 0.0008, false, 0, 0, 12, 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false, color: '#000' }), 1);
      const fm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 1, roughness: 0.26, clearcoat: 0.5, clearcoatRoughness: 0.2, transparent: true, alphaTest: 0.08, envMapIntensity: 1.6, normalScale: new THREE.Vector2(1.4, 1.4) });
      lf.foil = add(face(w, h, t / 2 + 0.0014, false, 0, 0, 12, 2), fm, 2);
    } else {
      const p = P[k - 1];
      add(face(w, h, t / 2, false), new THREE.MeshStandardMaterial({ map: boardCanvas('front', k, p), roughness: 0.82 }));
      add(face(w, h, -t / 2, true), new THREE.MeshStandardMaterial({ map: boardCanvas('back', k, p), roughness: 0.7 }));
      const gm = goldM(); add(edgeTip(w, h, t), gm); add(edgeTB(w, h, t, true), gm); add(edgeTB(w, h, t, false), gm);
      lf.sw = { x0: w * 0.085, y0: 0.07, sw: w * 0.83, sh: h * 0.7 };
      lf.swatch = makeSwatch(lf, p.fabric, p.color, 1); lf.fabric = p.fabric; lf.color = p.color;
    }
    return lf;
  }
  function makeSwatch(lf, key, color, op) {
    const L0 = looks[key] || looks[fdefs[0].key]; const m = new THREE.MeshPhysicalMaterial({ alphaMap: pinked, alphaTest: 0.5, transparent: op < 1, opacity: op });
    applyLook(m, L0); m.color.set(color); m.alphaMap = pinked; bendify(m, lf.U);
    const g = face(lf.sw.sw, lf.sw.sh, lf.t / 2 + 0.0016 + (op < 1 ? 0.0006 : 0), false, lf.sw.x0, lf.sw.y0, Math.round(segX * 0.8), segY);
    const x = mesh(g, m, op < 1 ? 1 : 0); group.add(x); return x;
  }
  for (let k = 0; k < L; k++) leaves.push(makeLeaf(k));

  // back cover (static, right side, under everything) + spine
  const BU = { uTheta: { value: 0 }, uK: { value: 0 }, uBase: { value: TC / 2 }, uTwist: { value: 0 }, uH: { value: HC } };
  const backLM = leatherM.clone(); backLM.color = leatherM.color;
  [[face(WC, HC, TC / 2, false), new THREE.MeshStandardMaterial({ map: lining, roughness: 0.8 })], [face(WC, HC, -TC / 2, true), backLM], [edgeTip(WC, HC, TC), backLM], [edgeTB(WC, HC, TC, true), backLM], [edgeTB(WC, HC, TC, false), backLM]]
    .forEach(([g, m]) => { bendify(m, BU); group.add(mesh(g, m)); });
  const total = TC * 2 + TP * P.length + 0.004;
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(total / 2, total / 2, HC, 24, 1, true, Math.PI, Math.PI), backLM.clone()); spine.material.onBeforeCompile = () => {}; spine.material.color = leatherM.color;
  spine.position.set(0, 0, total / 2); group.add(spine);

  // rest heights (centre of each leaf) on the right and left stacks
  const thick = k => (k === 0 ? TC : TP) + 0.0012;
  const zr = leaves.map((_, k) => { let z = TC; for (let j = L - 1; j > k; j--) z += thick(j); return z + thick(k) / 2; });
  const zl = leaves.map((_, k) => { let z = 0; for (let j = 0; j < k; j++) z += thick(j); return z + thick(k) / 2; });

  // shadows: contact under the book + soft turn shadows on the facing page
  const radial = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(0.6, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: radial, transparent: true, depthWrite: false, opacity: 0.9 })); contact.position.z = -0.002; contact.renderOrder = -1; group.add(contact);
  const strip = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 64); const v = g.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = v; g.fillRect(0, 0, 256, 64); return new THREE.CanvasTexture(c); })();
  const shGeo = new THREE.PlaneGeometry(1, H * 0.98); shGeo.translate(0.5, 0, 0);
  const shR = new THREE.Mesh(shGeo, new THREE.MeshBasicMaterial({ map: strip, transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide })), shL = shR.clone(); shL.material = shR.material.clone(); shL.scale.x = -1;
  shR.renderOrder = shL.renderOrder = 3; group.add(shR, shL);

  /* ---------- content API ---------- */
  let foilA = null;
  function setTitle(text) {
    const lf = leaves[0], f = foilMaps(text);
    const old = { map: lf.foil.material.map, nor: lf.foil.material.normalMap, sh: lf.foilSh.material.map };
    lf.foil.material.map = f.map; lf.foil.material.normalMap = f.nor; lf.foil.material.needsUpdate = true;
    lf.foilSh.material.map = f.sh; lf.foilSh.material.needsUpdate = true;
    [old.map, old.nor, old.sh].forEach(t => t?.dispose());
    if (window.gsap && foilA !== null) window.gsap.fromTo(lf.foil.material, { opacity: 0.15 }, { opacity: 1, duration: 0.7, ease: 'power2.out' });
    foilA = text;
  }
  setTitle(o.coverText || '');
  function setCover({ color, text } = {}) {
    if (color) { const c = new THREE.Color(color); window.gsap.to(leatherM.color, { r: c.r, g: c.g, b: c.b, duration: 0.9, ease: 'power2.inOut' }); }
    if (text != null && text !== foilA) setTitle(text);
  }
  function setPage(i, { fabric, color }) {
    const lf = leaves[i + 1]; if (!lf) return;
    const nf = fabric || lf.fabric, nc = color || lf.color;
    if (nf !== lf.fabric) {
      const nx = makeSwatch(lf, nf, nc, 0.001), old = lf.swatch; lf.swatch = nx; lf.fabric = nf; lf.color = nc;
      window.gsap.to(nx.material, { opacity: 1, duration: 0.75, ease: 'power2.inOut', onComplete: () => { group.remove(old); old.material.dispose(); old.geometry.dispose(); nx.material.transparent = false; nx.material.needsUpdate = true; } });
      lf.pulse = 1;
    } else if (nc !== lf.color) {
      lf.color = nc; const c = new THREE.Color(nc); window.gsap.to(lf.swatch.material.color, { r: c.r, g: c.g, b: c.b, duration: 0.7, ease: 'power2.inOut' }); lf.pulse = 0.6;
    }
  }

  /* ---------- motion ---------- */
  const st = { f: o.start || 0, v: 0, target: o.start || 0, speed: o.speed || 1.1, omega: o.omega || 3.2 };
  function update(dt, time) {
    dt = Math.min(dt, 0.05);
    // critically damped spring with a speed cap (weighty, never snaps)
    const a = st.omega * st.omega * (st.target - st.f) - 2 * st.omega * st.v; st.v += a * dt; st.v = clamp(st.v, -st.speed, st.speed); st.f += st.v * dt;
    let turning = null, tw = 0;
    leaves.forEach((lf, k) => {
      const t = clamp((st.f - k - 0.1) / 0.8, 0, 1), e = easeIO(t), th = Math.PI * e;
      const vel = (th - lf.theta) / Math.max(dt, 1e-3); lf.theta = th; lf.vel += (Math.abs(vel) - lf.vel) * (1 - Math.exp(-dt * 6));
      const s = Math.sin(th), bend = (0.42 + 0.4 * Math.min(1, lf.vel / 2.2)) * lf.flex;
      lf.U.uTheta.value = th;
      lf.U.uK.value = -bend / lf.w * s;
      lf.U.uTwist.value = 0.2 * lf.flex * s * s;
      lf.U.uBase.value = zr[k] + (zl[k] - zr[k]) * e + 0.025 * s * lf.flex;
      if (lf.pulse) { lf.pulse = Math.max(0, lf.pulse - dt * 1.4); lf.U.uBase.value += 0.012 * Math.sin(lf.pulse * Math.PI); }
      if (s > tw) { tw = s; turning = { lf, th, k }; }
    });
    // turn shadows
    shR.material.opacity = 0; shL.material.opacity = 0;
    if (turning && tw > 0.02) {
      const { lf, th, k } = turning, kk = lf.U.uK.value, w = lf.w, tip = Math.abs(kk) < 1e-4 ? w * Math.cos(th) : (Math.sin(th + kk * w) - Math.sin(th)) / kk;
      if (th < Math.PI / 2) { shR.material.opacity = 0.55 * Math.pow(Math.sin(2 * th), 0.6); shR.scale.x = Math.max(0.12, tip + 0.1); shR.position.z = (zr[k + 1] ?? TC) + TP / 2 + 0.0016; }
      else { shL.material.opacity = 0.6 * Math.pow(Math.sin(th), 0.7); shL.scale.x = -Math.max(0.12, -tip + 0.1); shL.position.z = (k > 0 ? zl[k - 1] + thick(k - 1) / 2 : 0) + 0.0016; }
    }
    const open = clamp((st.f - 0.1) / 0.8, 0, 1), oe = easeIO(open);
    spine.scale.x = Math.max(0.001, 1 - oe * 1.2); spine.visible = oe < 0.8;
    contact.scale.set(WC * (1.25 + oe * 1.1), HC * 1.25, 1); contact.position.x = WC / 2 * (1 - oe);
    return oe;
  }
  return { group, leaves, update, setPage, setCover, get f() { return st.f; }, set target(v) { st.target = clamp(v, 0, P.length); }, get target() { return st.target; }, state: st, W, H, pages: P.length };
}
