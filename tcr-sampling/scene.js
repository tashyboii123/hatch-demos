/* TCR Sampling · procedural 3D fabric sample book (kit3d procedural scene module).
   Upright book: leather covers with the TCR foil logo and gold corners, gilt-edged board pages, each carrying a
   pinked-edge fabric swatch (PBR cloth, CC0 ambientCG maps + a generated jacquard) on both faces.
   Scroll/state: open (front cover), fan (rolodex spread), flip (turn pages one by one), tilt, lift.
   API: setVariant(i) (hero stage), setPages([{fabric, color, photo?}]) (flipbook / builder), setCover({color, text}).
   Re-usable: the flipbook and builder sections create extra instances with opts { pages, coverText, photos }. */
export default async function create(ctx, opts = {}) {
  const { THREE, root, cfg, lite, renderer, loadTexture } = ctx;
  const gsap = window.gsap;
  const V = cfg.variants || [];
  const FAB = Object.fromEntries((cfg.fabrics || []).map(f => [f.key, f]));
  V.forEach(v => { if (!FAB[v.tex]) FAB[v.tex] = { key: v.tex, tex: v.tex, repeat: v.repeat, fabric: v.fabric }; });
  const N = opts.pages || (lite ? 8 : 12);
  const W = 1.0, H = 1.36, BT = 0.006, GAP = N <= 8 ? 0.026 : 0.018;
  const CW = W + 0.035, CH = H + 0.05, CT = 0.024;
  const SW = 0.82, SH = 1.0, SY = 0.085;

  /* ---------- textures (cached per renderer so extra instances share uploads) ---------- */
  const cache = renderer.__tcrTex || (renderer.__tcrTex = {});
  const tex = async (url, srgb) => cache[url] || (cache[url] = loadTexture(url, { srgb }));
  const T = {};
  const texKeys = [...new Set(Object.values(FAB).map(f => f.tex)), 'leather'];
  await Promise.all(texKeys.flatMap(n => ['c', 'n', 'r'].map(async m => { T[`${n}_${m}`] = await tex(`assets/tex/${n}_${m}.webp`, m === 'c'); })));
  const logoTex = await tex('assets/logo-light.webp', true); logoTex.wrapS = logoTex.wrapT = THREE.ClampToEdgeWrapping;
  Object.values(FAB).forEach(f => { const rep = f.repeat || [5, 6]; ['c', 'n', 'r'].forEach(m => T[`${f.tex}_${m}`]?.repeat.set(rep[0], rep[1])); });

  function pinkedAlpha() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 624; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 624); g.fillStyle = '#fff'; g.beginPath();
    const z = 10, m = 6, d = z * 0.85; const pts = [];
    const edge = (len, f) => { const n = Math.round((len - 2 * m) / z); for (let k = 0; k <= n; k++) f(m + k * (len - 2 * m) / n, k % 2 ? d : 0); };
    edge(512, (x, o) => pts.push([x, m + o])); edge(624, (y, o) => pts.push([512 - m - o, y]));
    edge(512, (x, o) => pts.push([512 - x, 624 - m - o])); edge(624, (y, o) => pts.push([m + o, 624 - y]));
    pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
    return new THREE.CanvasTexture(c);
  }
  const alpha = cache.__alpha || (cache.__alpha = pinkedAlpha());
  function labelTex(text, i) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 72; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#8c6a1f'); gr.addColorStop(0.5, '#ecc77e'); gr.addColorStop(1, '#9a7426');
    g.fillStyle = gr; g.textBaseline = 'middle';
    g.font = '500 24px Jost, sans-serif'; g.letterSpacing = '7px'; g.fillText(text.toUpperCase(), 6, 36);
    g.font = 'italic 400 36px "Cormorant Garamond", serif'; g.letterSpacing = '0px'; g.textAlign = 'right'; g.fillText('No. ' + String(i + 1).padStart(2, '0'), 506, 38);
    g.fillRect(6, 66, 500, 1.5);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function coverTextTex(text) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#8c6a1f'); gr.addColorStop(0.45, '#f1d494'); gr.addColorStop(0.6, '#c9993d'); gr.addColorStop(1, '#8c6a1f');
    g.fillStyle = gr; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 120; g.font = `italic 400 ${fs}px "Cormorant Garamond", serif`;
    while (g.measureText(text).width > 960 && fs > 40) { fs -= 6; g.font = `italic 400 ${fs}px "Cormorant Garamond", serif`; }
    g.fillText(text, 512, 120); g.font = '500 30px Jost, sans-serif'; g.letterSpacing = '12px'; g.fillText('SAMPLE COLLECTION', 512, 220);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  /* ---------- materials ---------- */
  const gold = new THREE.MeshStandardMaterial({ color: '#c08f35', metalness: 1, roughness: 0.3, envMapIntensity: 1.5 });
  const goldDS = gold.clone(); goldDS.side = THREE.DoubleSide;
  const board = new THREE.MeshStandardMaterial({ color: '#100c09', roughness: 0.82, metalness: 0 });
  const lining = new THREE.MeshStandardMaterial({ color: '#3a0d12', roughness: 0.9, normalMap: T.leather_n, normalScale: new THREE.Vector2(0.3, 0.3) });
  const leather = new THREE.MeshPhysicalMaterial({ color: opts.coverColor || '#17110c', map: T.leather_c, normalMap: T.leather_n, roughnessMap: T.leather_r, roughness: 0.62, clearcoat: 0.35, clearcoatRoughness: 0.45, sheen: 0.3, sheenColor: new THREE.Color('#6b5236'), sheenRoughness: 0.6 });
  T.leather_c?.repeat.set(2, 2.6); T.leather_n?.repeat.set(2, 2.6); T.leather_r?.repeat.set(2, 2.6);
  const logoMat = new THREE.MeshStandardMaterial({ map: logoTex, transparent: true, metalness: 0.75, roughness: 0.3, envMapIntensity: 1.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const mats = {};
  function fabricMat(key) {
    if (mats[key]) return mats[key];
    const F = FAB[key] || FAB[Object.keys(FAB)[0]], f = F.fabric || {};
    const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, alphaMap: alpha, alphaTest: 0.5, side: THREE.DoubleSide,
      map: T[`${F.tex}_c`], normalMap: T[`${F.tex}_n`], roughnessMap: T[`${F.tex}_r`],
      roughness: f.roughness ?? 0.9, sheen: f.sheen ?? 0.2, sheenRoughness: f.sheenRoughness ?? 0.8, sheenColor: new THREE.Color(f.sheenColor || '#555'),
      anisotropy: f.anisotropy ?? 0, anisotropyRotation: f.anisotropyRotation || 0, normalScale: new THREE.Vector2(f.normalScale ?? 1, f.normalScale ?? 1),
      metalness: f.metalness ?? 0, clearcoat: f.clearcoat ?? 0, clearcoatRoughness: 0.5 });
    return (mats[key] = m);
  }

  /* ---------- geometry ---------- */
  const book = new THREE.Group(); book.position.x = -W / 2; root.add(book);
  const z0 = -(N * GAP) / 2;
  const segX = lite ? 10 : 18, segY = lite ? 12 : 22;
  const baseGeo = new THREE.PlaneGeometry(SW, SH, segX, segY);
  const pos = baseGeo.attributes.position; const rest = Float32Array.from(pos.array);
  for (let i = 0; i < pos.count; i++) { const x = rest[i * 3], y = rest[i * 3 + 1]; rest[i * 3 + 2] = 0.0016 * (1 + Math.sin(x * 9 + y * 4) * Math.cos(y * 7)) + 0.0025 * (1 - (x / SW * 2) ** 2) * (1 - (y / SH * 2) ** 2); }
  pos.array.set(rest); pos.needsUpdate = true; baseGeo.computeVertexNormals();
  const pages = [];
  const boxMats = [gold, board, gold, gold, board, board];
  const boardGeo = new THREE.BoxGeometry(W - 0.02, H, BT);
  const lg = new THREE.PlaneGeometry(SW, SW * 72 / 512);
  const photoGeo = new THREE.PlaneGeometry(SW, SH);
  for (let i = 0; i < N; i++) {
    const pivot = new THREE.Group(); pivot.position.z = z0 + (i + 0.5) * GAP; book.add(pivot);
    const b = new THREE.Mesh(boardGeo, boxMats); b.position.x = (W - 0.02) / 2 + 0.012; pivot.add(b);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('normal', baseGeo.attributes.normal); g.setAttribute('uv', baseGeo.attributes.uv); g.setIndex(baseGeo.index);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3));
    const front = new THREE.Mesh(g, fabricMat(Object.keys(FAB)[0])); front.position.set(b.position.x, SY, BT / 2 + 0.0008); pivot.add(front);
    const back = new THREE.Mesh(g, front.material); back.position.set(b.position.x, SY, -BT / 2 - 0.0008); back.rotation.y = Math.PI; pivot.add(back);
    const lm = new THREE.MeshStandardMaterial({ map: labelTex(opts.label || 'Tru Creations', i), transparent: true, metalness: 0.8, roughness: 0.35, envMapIntensity: 1.2, depthWrite: false });
    const lf = new THREE.Mesh(lg, lm); lf.position.set(b.position.x, -H / 2 + 0.085, BT / 2 + 0.001); pivot.add(lf);
    const lb = new THREE.Mesh(lg, lm); lb.position.set(b.position.x, -H / 2 + 0.085, -BT / 2 - 0.001); lb.rotation.y = Math.PI; pivot.add(lb);
    pivot.userData = { front, back, lf, lb, g, key: null, color: new THREE.Color('#888'), photo: null };
    pages.push(pivot);
  }
  let coverTextMesh = null;
  function cover(front) {
    const pivot = new THREE.Group(); pivot.position.z = front ? z0 + N * GAP + CT / 2 + 0.002 : z0 - CT / 2 - 0.002;
    const mm = front ? [leather, leather, leather, leather, leather, lining] : [leather, leather, leather, leather, lining, leather];
    const m = new THREE.Mesh(new THREE.BoxGeometry(CW, CH, CT), mm); m.position.x = CW / 2 - 0.01; pivot.add(m);
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(-0.12, 0); tri.lineTo(0, -0.12); tri.closePath();
    const tg = new THREE.ExtrudeGeometry(tri, { depth: CT + 0.006, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.003, bevelSegments: 2 });
    tg.translate(0, 0, -(CT + 0.006) / 2);
    [1, -1].forEach(sy => { const c = new THREE.Mesh(tg, goldDS); c.position.set(CW / 2 - 0.01, sy * CH / 2, 0); c.scale.set(1, sy, 1); m.add(c); });
    if (front) {
      const lw = 0.62, lh = lw * 306 / 520;
      const logo = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), logoMat); logo.position.set(0, 0.16, CT / 2 + 0.0015); m.add(logo);
      const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(CW - 0.14, CH - 0.14)), new THREE.LineBasicMaterial({ color: '#b8862b' })); frame.position.z = CT / 2 + 0.001; m.add(frame);
      const ct = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.2), new THREE.MeshStandardMaterial({ transparent: true, metalness: 0.8, roughness: 0.3, envMapIntensity: 1.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      ct.position.set(0, -0.3, CT / 2 + 0.0015); ct.visible = false; m.add(ct); coverTextMesh = ct;
    }
    book.add(pivot); return pivot;
  }
  const frontCover = cover(true); cover(false);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.03, CH, N * GAP + CT * 2 + 0.006), leather); spine.position.set(-0.012, 0, z0 + N * GAP / 2); book.add(spine);
  const screwGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.012, lite ? 12 : 24);
  [-0.42, 0, 0.42].forEach(y => { const s = new THREE.Mesh(screwGeo, gold); s.rotation.z = Math.PI / 2; s.position.set(-0.03, y, z0 + N * GAP / 2); book.add(s); });

  /* ---------- page content ---------- */
  const tmpC = new THREE.Color();
  function paint(p, c) { const a = p.userData.g.attributes.color; for (let k = 0; k < a.count; k++) a.setXYZ(k, c.r, c.g, c.b); a.needsUpdate = true; }
  const photoMats = {};
  async function setPage(i, spec, animate = true) {
    const p = pages[i]; if (!p) return; const u = p.userData;
    if (spec.fabric && spec.fabric !== u.key) { u.key = spec.fabric; u.front.material = fabricMat(spec.fabric); if (!u.photo) u.back.material = u.front.material; }
    if (spec.color) {
      tmpC.set(spec.color).convertSRGBToLinear();
      if (animate) { const from = u.color.clone(), to = tmpC.clone(), o = { t: 0 }; gsap.to(o, { t: 1, duration: 0.8, ease: 'power2.inOut', onUpdate: () => { u.color.copy(from).lerp(to, o.t); paint(p, u.color); } }); }
      else { u.color.copy(tmpC); paint(p, u.color); }
    }
    if (spec.photo) {
      if (!photoMats[spec.photo]) { const t = await tex(spec.photo, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; const ia = (t.image?.width || 1) / (t.image?.height || 1), pa = SW / SH; if (ia > pa) { t.repeat.set(pa / ia, 1); t.offset.set((1 - pa / ia) / 2, 0); } else { t.repeat.set(1, ia / pa); t.offset.set(0, (1 - ia / pa) / 2); } photoMats[spec.photo] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }); }
      if (!u.photo) { u.photo = new THREE.Mesh(photoGeo, photoMats[spec.photo]); u.photo.position.set(u.back.position.x, SY, -BT / 2 - 0.0012); u.photo.rotation.y = Math.PI; p.add(u.photo); u.back.visible = false; }
      else u.photo.material = photoMats[spec.photo];
    }
  }
  function setPages(list, animate = true) { list.forEach((s, i) => setPage(i, s, animate)); }
  function setCover({ color, text } = {}) {
    if (color) { const c = new THREE.Color(color); gsap.to(leather.color, { r: c.r, g: c.g, b: c.b, duration: 0.8, ease: 'power2.inOut' }); }
    if (text != null && coverTextMesh) { const m = coverTextMesh.material; m.map?.dispose(); m.map = text ? coverTextTex(text) : null; m.needsUpdate = true; coverTextMesh.visible = !!text; }
  }

  let ripple = 0, rippleT = 0, pendingSwap = null;
  function variantPages(v) { return Array.from({ length: N }, (_, i) => ({ fabric: v.tex, color: v.palette[i % v.palette.length] })); }
  function setVariant(i, instant) {
    const v = V[i]; if (!v) return;
    if (instant) { setPages(variantPages(v), false); return; }
    pendingSwap = v; rippleT = 0; ripple = 1;
    pages.forEach((p, k) => setPage(k, { color: v.palette[k % v.palette.length] }, true));
  }
  // initial content + pre-compile every fabric material so switching never hitches
  if (opts.pagesSpec) setPages(opts.pagesSpec, false); else if (V[0]) setPages(variantPages(V[0]), false);
  if (opts.coverText) setCover({ text: opts.coverText });
  const probe = pages[0].userData.front; const keep = probe.material;
  Object.keys(FAB).forEach(k => { probe.material = fabricMat(k); renderer.compile(ctx.scene, ctx.camera); }); probe.material = keep;

  /* ---------- per-frame ---------- */
  const A0 = 0.07 * Math.PI, A1 = 0.9 * Math.PI;
  const state = { open: 0, fan: 0, flip: 0, tilt: 0, lift: 0 };
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  function update(C, time, dt) {
    const open = Math.max(C.open, Math.min(1, C.flip));
    frontCover.rotation.y = -Math.PI * ease(Math.min(1, open)) * 0.985;
    const coverA = -frontCover.rotation.y;
    for (let i = 0; i < N; i++) {
      const t = N > 1 ? i / (N - 1) : 0, fromFront = N - 1 - i;
      const fa = C.fan * (A0 + (A1 - A0) * Math.pow(t, 1.05)) + Math.sin(time * 0.7 + i) * 0.006 * C.fan;
      const fl = Math.PI * (0.965 - fromFront * 0.011) * ease(Math.max(0, Math.min(1, C.flip - 1 - fromFront)));
      pages[i].rotation.y = -Math.min(Math.max(fa, fl), coverA - 0.03 * (N - i) / N);
    }
    for (let i = 0; i < N; i++) {
      const a = -pages[i].rotation.y, up = i < N - 1 ? -pages[i + 1].rotation.y : coverA, dn = i > 0 ? -pages[i - 1].rotation.y : 0;
      const u = pages[i].userData; u.front.visible = u.lf.visible = up - a > 0.006;
      const bv = a - dn > 0.006; u.lb.visible = bv; if (u.photo) u.photo.visible = bv; else u.back.visible = bv;
    }
    book.rotation.x = -C.tilt;
    book.position.y = C.lift + Math.sin(time * 0.8) * 0.018;
    if (ripple > 0.001) {
      rippleT += dt; ripple = Math.max(0, 1 - rippleT / 1.3);
      if (pendingSwap && rippleT > 0.35) { const v = pendingSwap; pendingSwap = null; pages.forEach(p => { p.userData.key = null; }); setPages(variantPages(v).map(s => ({ fabric: s.fabric })), false); }
      const ph = rippleT * 9, amp = 0.03 * Math.sin(Math.min(1, rippleT / 1.3) * Math.PI);
      for (let k = 0; k < pos.count; k++) { const x = rest[k * 3], y = rest[k * 3 + 1]; pos.array[k * 3 + 2] = rest[k * 3 + 2] + Math.abs(amp) * 0.5 + amp * 0.5 * Math.sin((x + SW / 2) * 7 - ph + y * 2) * (0.4 + (x / SW + 0.5) * 0.6); }
      pos.needsUpdate = true;
    }
  }
  return { state, update, setVariant, setPages, setPage, setCover, pages: N, shadow: 1, degrade() {} };
}
