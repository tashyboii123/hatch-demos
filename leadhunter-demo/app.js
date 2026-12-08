/* LeadHunter AI demo: entrance + client-side dashboard. All data below is fictional. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const Q = new URLSearchParams(location.search);
  const LITE = window.__LITE__, QA = Q.get('qa') === '1';
  const mobile = () => innerWidth < 760;
  gsap.registerPlugin(ScrollTrigger, Flip);
  const root = document.documentElement;
  let entered = root.classList.contains('entered');

  /* ---------- wordmark (drawn to a canvas, used as the fluid's hidden layer) ---------- */
  function roundRect(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  function drawWord(x, W, H, dpr) {
    x.clearRect(0, 0, W, H);
    const portrait = W / H < 0.9;
    const fs = portrait ? Math.min(W * 0.112, H * 0.08) : Math.min(W * 0.085, H * 0.17);
    const cx = W / 2, cy = H / 2;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const glowText = (t, X, Y, fill, glow, blur) => { x.save(); x.globalAlpha = .9; x.shadowColor = glow; x.shadowBlur = blur * .5; x.fillStyle = fill; x.fillText(t, X, Y); x.globalAlpha = 1; x.shadowBlur = blur * .12; x.fillText(t, X, Y); x.restore(); };
    // logo tile
    const ls = fs * (portrait ? .95 : .78), ly = cy - fs * (portrait ? 1.75 : 1.25);
    x.save(); x.shadowColor = 'rgba(84,230,255,.7)'; x.shadowBlur = fs * .25;
    roundRect(x, cx - ls / 2, ly - ls / 2, ls, ls, ls * .24); x.fillStyle = 'rgba(8,40,52,.9)'; x.fill();
    x.lineWidth = Math.max(1.5, ls * .03); x.strokeStyle = 'rgba(84,230,255,.85)'; x.stroke();
    x.beginPath(); x.arc(cx, ly, ls * .27, 0, Math.PI * 2); x.lineWidth = ls * .065; x.strokeStyle = '#7ff0ff'; x.stroke();
    x.beginPath(); x.arc(cx, ly, ls * .1, 0, Math.PI * 2); x.fillStyle = '#bff8ff'; x.fill(); x.restore();
    // name
    x.font = `700 ${fs}px "Space Grotesk", system-ui, sans-serif`;
    if ('letterSpacing' in x) x.letterSpacing = `${fs * .04}px`;
    if (portrait) {
      glowText('LEADHUNTER', cx, cy, '#eaf6ff', 'rgba(84,230,255,.95)', fs * .6);
      const g = x.createLinearGradient(cx - fs, 0, cx + fs, 0); g.addColorStop(0, '#579cff'); g.addColorStop(1, '#54e6ff');
      x.font = `700 ${fs * 1.5}px "Space Grotesk", system-ui, sans-serif`;
      glowText('AI', cx, cy + fs * 1.3, g, 'rgba(87,156,255,.95)', fs * .7);
    } else {
      const a = 'LEADHUNTER', b = ' AI'; const wa = x.measureText(a).width, wb = x.measureText(b).width, x0 = cx - (wa + wb) / 2;
      x.textAlign = 'left';
      glowText(a, x0, cy, '#eaf6ff', 'rgba(84,230,255,.95)', fs * .55);
      const g = x.createLinearGradient(x0 + wa, 0, x0 + wa + wb, 0); g.addColorStop(0, '#579cff'); g.addColorStop(1, '#54e6ff');
      glowText(b, x0 + wa, cy, g, 'rgba(87,156,255,.95)', fs * .6);
      x.textAlign = 'center';
    }
    // tagline + hud marks
    const ts = Math.max(10 * dpr, fs * .17), ty = cy + fs * (portrait ? 2.45 : 1.05);
    x.font = `400 ${ts}px "Share Tech Mono", monospace`; if ('letterSpacing' in x) x.letterSpacing = `${ts * .25}px`;
    glowText(portrait ? 'FIND YOUR NEXT CLIENT' : 'FIND BUSINESSES THAT COULD BENEFIT FROM A BETTER WEBSITE', cx, ty, '#9fe9ff', 'rgba(84,230,255,.8)', ts);
    x.save(); x.strokeStyle = 'rgba(84,230,255,.55)'; x.lineWidth = Math.max(1, dpr);
    const bw = portrait ? W * .42 : fs * 4.2, bh = portrait ? fs * 2.6 : fs * 1.25, bt = fs * .35;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { const X = cx + sx * bw, Y = (portrait ? cy + fs * .55 : cy) + sy * bh; x.beginPath(); x.moveTo(X, Y - sy * bt); x.lineTo(X, Y); x.lineTo(X - sx * bt, Y); x.stroke(); });
    x.restore();
  }

  /* ---------- boot terminal ---------- */
  const BOOT = ['LH-OS 4.2 · HATCH DEV DEMO BUILD', '> mounting lead graph ............ ok', '> linking map index .............. ok', '> website-check daemon ........... ok', '> demo-data sandbox .............. isolated', '> awaiting operator signal'];
  function boot(fast) {
    const el = $('#boot');
    if (fast) { el.textContent = BOOT.join('\n') + '_'; return Promise.resolve(); }
    return new Promise((res) => {
      let li = 0, ci = 0, out = '';
      const tick = () => {
        if (li >= BOOT.length) { el.textContent = out + '_'; return res(); }
        const line = BOOT[li]; ci += 3;
        el.textContent = out + line.slice(0, ci) + '▌';
        if (ci >= line.length) { out += line + '\n'; li++; ci = 0; setTimeout(tick, 120); } else setTimeout(tick, 16);
      };
      tick();
    });
  }

  /* ---------- entrance ---------- */
  let fluid = null, entering = false;
  const meterBar = $('#meterBar'), meterPct = $('#meterPct'), hint = $('#hint');
  function setMeter(v) { const p = Math.round(Math.min(1, v) * 100); meterBar.style.transform = `scaleX(${Math.min(1, v)})`; meterPct.textContent = String(p).padStart(3, '0') + '%'; }
  let shown = 0;
  function startHero() {
    if (mobile()) hint.textContent = 'DRAG TO REVEAL';
    if (!LITE) {
      try {
        fluid = LHFluid.start($('#fluid'), {
          drawWord, preserve: QA,
          onPointer(x, y) { $('#coords').textContent = `X ${String(Math.round(x)).padStart(4, '0')} · Y ${String(Math.round(y)).padStart(4, '0')}`; },
          onCoverage(c, travel) {
            shown += (c - shown) * .35; setMeter(shown / .62);
            if (!entering && travel > 4 && c > .62) { hint.textContent = 'SIGNAL LOCKED · ACCESS GRANTED'; enter(); }
            else if (c > .3) hint.textContent = mobile() ? 'SIGNAL ACQUIRED' : 'SIGNAL ACQUIRED · KEEP GOING';
          }
        });
      } catch (e) { console.warn('fluid failed, lite mode', e); fluid = null; }
      if (!fluid) { root.classList.add('lite'); }
    }
    if (!fluid) liteHero();
  }
  function liteHero() {
    const st = $('.lite-stage');
    const move = (e) => { st.style.setProperty('--mx', e.clientX + 'px'); st.style.setProperty('--my', e.clientY + 'px'); };
    $('#hero').addEventListener('pointermove', move, { passive: true });
    setMeter(1); hint.textContent = 'SIGNAL READY';
  }
  function enter() {
    if (entering) return; entering = true;
    const app = $('#app'), hero = $('#hero');
    $('#enterBtn').classList.add('go');
    const tl = gsap.timeline({ onComplete: () => { hero.style.display = 'none'; fluid && fluid.stop(); app.style.clipPath = 'none'; root.classList.add('entered'); entered = true; ScrollTrigger.refresh(); startApp(); } });
    if (fluid) {
      fluid.burst(); fluid.state.dyeDiss = 0.1;
      tl.to(fluid.state, { reveal: 1, duration: .8, ease: 'power2.inOut' }, 0)
        .to('.hud > *:not(.scanbar)', { opacity: 0, y: (i) => (i % 2 ? 14 : -14), duration: .5, stagger: .03, ease: 'power2.in' }, .15)
        .to(fluid.state, { warp: 1, duration: 1.25, ease: 'power3.in' }, .55);
    } else {
      tl.to('.lite-word', { scale: 1.15, opacity: 0, duration: .7, ease: 'power2.in' }, 0).to('.hud', { opacity: 0, duration: .4 }, 0);
    }
    root.classList.add('entering');
    tl.set(app, { visibility: 'visible', clipPath: 'circle(0% at 50% 50%)' }, fluid ? 1.45 : .45)
      .to(app, { clipPath: 'circle(150% at 50% 50%)', duration: 1.1, ease: 'power3.inOut' }, fluid ? 1.45 : .45)
      .from('.topbar, .dash-head > *, .grid > *', { y: 40, opacity: 0, duration: .8, stagger: .06, ease: 'power3.out' }, fluid ? 1.8 : .7);
  }

  /* ---------- fictional demo data ---------- */
  const NAMES = {
    barber: ['Example Fade Co.', 'Sample Street Barbers', 'Demo Cuts & Shaves', 'Placeholder Barber Lounge', 'Test Fade Studio', 'Mock Blade Barbers', 'Example Gents Grooming', 'Sample Clippers Club', 'Demo Sharp Lines', 'Dummy Kings Barbers'],
    hair: ['Example Hair Studio', 'Sample Salon & Co.', 'Demo Curl House', 'Placeholder Hair Lab', 'Test Tresses Salon', 'Mock Colour Bar', 'Example Blow Dry Bar', 'Sample Locks Studio', 'Demo Hair Loft', 'Dummy Waves Salon'],
    nails: ['Example Nail Bar', 'Sample Nails & Spa', 'Demo Gloss Lounge', 'Placeholder Nail Studio', 'Test Tips Nail Bar', 'Mock Acrylic Room', 'Example Polish Club', 'Sample Lacquer Lab', 'Demo Nail Loft', 'Dummy Shine Nails']
  };
  const IDEAS = { barber: ['Online booking', 'Services & pricing', 'Recent work gallery', 'Opening hours & location'], hair: ['Online booking', 'Services & pricing', 'Photo gallery', 'Location and opening hours'], nails: ['Online booking', 'Services & pricing', 'Photo gallery', 'Contact & location'] };
  const STAGES = ['Found', 'Demo built', 'Pitched', 'Replied', 'Won'];
  let rng = 7; const rand = () => ((rng = (rng * 16807) % 2147483647) / 2147483647);
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  let leads = [], cat = 'barber';
  function makeLeads(loc, c) {
    rng = [...(loc + c)].reduce((a, ch) => a + ch.charCodeAt(0) * 31, 9) % 2147483646 + 1;
    const areas = ['City Centre', 'North Quarter', 'Riverside', 'Old Town', 'West End', 'Station Road', 'High Street', 'Market Square'];
    return NAMES[c].slice(0, 8).map((n, i) => ({
      id: c + i, name: n, area: `${areas[Math.floor(rand() * areas.length)]}, ${loc}`, cat: c,
      email: `hello@${slug(n).slice(0, 18)}.example`, phone: `07700 900${String(100 + Math.floor(rand() * 899))}`,
      fit: 62 + Math.floor(rand() * 36), stage: i < 3 ? 0 : i < 5 ? 1 : i < 7 ? 2 : 3,
      check: ['No website URL listed in the map listing', 'Phone listed for contact', rand() > .5 ? 'Social page only' : 'No online booking found']
    })).sort((a, b) => b.fit - a.fit);
  }
  const stageBadge = (s) => `<span class="stage s${s}">${STAGES[s]}</span>`;
  function renderTable() {
    const tb = $('#leads tbody');
    tb.innerHTML = leads.map((l) => `<tr data-id="${l.id}"><td><b>${l.name}</b><span class="demo-tag">DEMO</span></td><td>${l.area.split(',')[0]}</td><td><span class="warn">No website</span></td><td class="mono small">Email listed</td><td><div class="fit"><i style="width:${l.fit}%"></i></div><span class="mono small">${l.fit}</span></td><td>${stageBadge(l.stage)}</td><td><button class="ghost sm" type="button" data-review="${l.id}">Review lead</button></td></tr>`).join('');
    $('#count').textContent = `${leads.length} leads`; $('#empty').style.display = leads.length ? 'none' : '';
  }
  function renderBoard(flip) {
    const st = flip ? Flip.getState('.lead-card') : null;
    const b = $('#board');
    b.innerHTML = STAGES.map((s, i) => `<div class="col" data-s="${i}"><div class="col-h"><span>${s}</span><b class="mono">${leads.filter((l) => l.stage === i).length}</b></div>${leads.filter((l) => l.stage === i).map((l) => `<div class="lead-card" data-flip-id="${l.id}"><b>${l.name}</b><span class="mono small">${l.area.split(',')[0]} · fit ${l.fit}</span>${i < 4 ? `<button type="button" class="adv" data-adv="${l.id}" aria-label="Move ${l.name} to ${STAGES[i + 1]}">→</button>` : '<span class="won mono">★</span>'}</div>`).join('')}</div>`).join('');
    if (st) Flip.from(st, { duration: .6, ease: 'power3.inOut', absolute: true, targets: '.lead-card' });
    const n = (k) => leads.filter(k).length;
    stats({ pitched: n((l) => l.stage >= 2) });
  }
  const statVals = { found: 0, nosite: 0, email: 0, pitched: 0 };
  function stats(v) {
    for (const k in v) { const el = $(`[data-k="${k}"]`); const o = { n: statVals[k] }; statVals[k] = v[k]; gsap.to(o, { n: v[k], duration: 1, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.n)) }); }
  }
  function advance(id) { const l = leads.find((x) => x.id === id); if (l && l.stage < 4) { l.stage++; renderTable(); renderBoard(true); if ($('#drawer').classList.contains('open')) openDrawer(id); } }
  function openDrawer(id) {
    const l = leads.find((x) => x.id === id); if (!l) return;
    $('#drName').textContent = l.name; $('#drMeta').textContent = `${l.area} · fit ${l.fit} · ${STAGES[l.stage]} · demo data`;
    $('#drCheck').innerHTML = l.check.map((c, i) => `<li class="${i ? '' : 'bad'}">${c}</li>`).join('');
    $('#drIdeas').innerHTML = IDEAS[l.cat].map((c) => `<li>${c}</li>`).join('');
    $('#drContact').innerHTML = `${l.email}<br>${l.phone}`;
    $('#drAdvance').textContent = l.stage < 4 ? `Move to “${STAGES[l.stage + 1]}”` : 'Won ★'; $('#drAdvance').dataset.id = l.id;
    const d = $('#drawer'); d.classList.add('open'); d.setAttribute('aria-hidden', 'false');
  }
  function hunt() {
    const loc = ($('#loc').value.trim() || 'Manchester').replace(/[<>&"]/g, '');
    const log = $('#log'), btn = $('#hunt'); btn.disabled = true; $('#search').classList.add('scanning');
    const total = 90 + Math.floor(Math.random() * 80), nos = Math.round(total * .27), em = Math.round(nos * .45);
    const steps = ['Searching the map and checking websites…', `${total} businesses found in ${loc}`, `${nos} have no website listed`, `${em} have a public email · building list`];
    steps.forEach((s, i) => setTimeout(() => (log.textContent = s), i * 520));
    setTimeout(() => {
      leads = makeLeads(loc, cat); renderTable(); renderBoard(false);
      stats({ found: total, nosite: nos, email: em });
      gsap.from('#leads tbody tr', { opacity: 0, x: -20, duration: .5, stagger: .05, ease: 'power2.out' });
      gsap.from('.lead-card', { opacity: 0, y: 16, duration: .5, stagger: .03, ease: 'power2.out' });
      btn.disabled = false; $('#search').classList.remove('scanning'); log.textContent = `Done · ${leads.length} example leads shown (demo data, nothing saved)`;
    }, steps.length * 520 + 200);
  }

  /* ---------- cylinder carousel ---------- */
  const MODS = [['01', 'Map search', 'Scans a town for salons, barbers and nail bars in seconds.'], ['02', 'Website check', 'Flags who has no site, a broken one or just a social page.'], ['03', 'Contact finder', 'Pulls the public phone and email from each listing.'], ['04', 'Website ideas', 'Suggests what each business’s site should include.'], ['05', 'Saved prospects', 'Keeps every target you lock on to, ready for later.'], ['06', 'Demo builder', 'Turns a lead into a demo site to pitch with.'], ['07', 'Pitch pipeline', 'Tracks each lead from found to won.'], ['08', 'Reply radar', 'Morning sweep for replies and bounces.']];
  function buildCyl() {
    const c = $('#cyl'); const N = MODS.length;
    c.innerHTML = MODS.map((m, i) => `<div class="panel" style="--i:${i}"><span class="mono">${m[0]} / 08</span><h3>${m[1]}</h3><p>${m[2]}</p><i class="pglow"></i></div>`).join('');
    const setR = () => { const pw = mobile() ? 230 : 320; c.style.setProperty('--r', `${Math.round(pw / 2 / Math.tan(Math.PI / N) + 18)}px`); c.style.setProperty('--pw', pw + 'px'); };
    setR(); addEventListener('resize', setR);
    if (LITE) return;
    gsap.to(c, { rotateY: -360 + 360 / N, ease: 'none', scrollTrigger: { trigger: '#features', start: 'top top', end: () => '+=' + innerHeight * 2.2, scrub: .8, pin: '.cyl-pin', anticipatePin: 1 } });
  }

  /* ---------- particle target lock (scatter from cursor, reform) ---------- */
  function particles() {
    const cv = $('#particles'), x = cv.getContext('2d'); let W, H, D = Math.min(devicePixelRatio || 1, 1.5), pts = [], on = false, mx = -1e4, my = -1e4;
    function targets() {
      const o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d');
      const cx = W * (mobile() ? .5 : .68), cy = H * (mobile() ? .62 : .5), R = Math.min(W, H) * (mobile() ? .3 : .3);
      g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = R * .09;
      g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); g.lineWidth = R * .07; g.beginPath(); g.arc(cx, cy, R * .55, 0, 7); g.stroke();
      g.beginPath(); g.arc(cx, cy, R * .16, 0, 7); g.fill();
      g.lineWidth = R * .04; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { g.beginPath(); g.moveTo(cx + a * R * 1.12, cy + b * R * 1.12); g.lineTo(cx + a * R * 1.45, cy + b * R * 1.45); g.stroke(); });
      const d = g.getImageData(0, 0, W, H).data, out = [], stepPx = Math.round((mobile() ? 5 : 6) * D);
      for (let y = 0; y < H; y += stepPx) for (let X = 0; X < W; X += stepPx) if (d[(y * W + X) * 4 + 3] > 128) out.push([X + (Math.random() - .5) * stepPx, y + (Math.random() - .5) * stepPx]);
      return out;
    }
    function size() {
      W = cv.width = Math.round(cv.clientWidth * D); H = cv.height = Math.round(cv.clientHeight * D);
      pts = targets().map(([tx, ty]) => ({ tx, ty, x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, c: Math.random() }));
    }
    size(); addEventListener('resize', () => { clearTimeout(size.t); size.t = setTimeout(size, 200); });
    const host = $('#lock');
    host.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) * D; my = (e.clientY - r.top) * D; }, { passive: true });
    host.addEventListener('pointerleave', () => { mx = my = -1e4; });
    function draw() {
      x.clearRect(0, 0, W, H);
      const R2 = (120 * D) ** 2;
      x.fillStyle = '#54e6ff';
      for (const p of pts) {
        if (!LITE) {
          const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
          if (d2 < R2) { const f = (1 - d2 / R2) * 7; const d = Math.sqrt(d2) + .01; p.vx += dx / d * f; p.vy += dy / d * f; }
          p.vx += (p.tx - p.x) * .012; p.vy += (p.ty - p.y) * .012; p.vx *= .88; p.vy *= .88; p.x += p.vx; p.y += p.vy;
        } else { p.x = p.tx; p.y = p.ty; }
        const sp = Math.min(1, Math.hypot(p.vx, p.vy) / 6);
        x.globalAlpha = .45 + p.c * .45; x.fillStyle = sp > .3 ? '#cfe6ff' : (p.c > .8 ? '#579cff' : '#54e6ff');
        x.fillRect(p.x, p.y, 2 * D + sp * 2 * D, 2 * D);
      }
      x.globalAlpha = 1;
      if (on && !LITE) requestAnimationFrame(draw);
    }
    new IntersectionObserver(([e]) => {
      const was = on; on = e.isIntersecting;
      if (on && !was) { if (!LITE) pts.forEach((p) => { p.x = Math.random() * W; p.y = Math.random() * H; }); requestAnimationFrame(draw); }
    }).observe(cv);
    if (!LITE) gsap.fromTo('#lockClip', { clipPath: 'circle(8% at 68% 50%)' }, { clipPath: 'circle(85% at 50% 50%)', ease: 'none', scrollTrigger: { trigger: '#lock', start: 'top bottom', end: 'top 15%', scrub: .6 } });
  }

  /* ---------- wiring ---------- */
  let appStarted = false;
  function startApp() {
    if (appStarted) return; appStarted = true;
    buildCyl(); particles();
    leads = makeLeads('Manchester', 'barber'); renderTable(); renderBoard(false); stats({ found: 128, nosite: 34, email: 15 });
    gsap.utils.toArray('#pipeline').forEach((el) => !LITE && gsap.from(el, { opacity: 0, y: 50, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } }));
    ScrollTrigger.refresh();
  }
  $$('.seg button').forEach((b) => b.addEventListener('click', () => { $$('.seg button').forEach((x) => x.classList.toggle('on', x === b)); cat = b.dataset.cat; }));
  $('#hunt').addEventListener('click', hunt);
  document.addEventListener('click', (e) => {
    const r = e.target.closest('[data-review]'); if (r) openDrawer(r.dataset.review);
    const a = e.target.closest('[data-adv]'); if (a) advance(a.dataset.adv);
  });
  $('.dr-x').addEventListener('click', () => { $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); });
  $('#drAdvance').addEventListener('click', (e) => advance(e.currentTarget.dataset.id));
  $('#copyIdeas').addEventListener('click', (e) => { const t = $$('#drIdeas li').map((l) => '• ' + l.textContent).join('\n'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => (e.target.textContent = 'Copied'), () => (e.target.textContent = 'Could not copy')); setTimeout(() => (e.target.textContent = 'Copy ideas'), 1600); });
  $('#replay').addEventListener('click', () => { location.href = location.pathname + (LITE && Q.get('lite') ? '?lite=1' : ''); });
  $('#enterBtn').addEventListener('click', enter);
  addEventListener('keydown', (e) => { if (!entered && (e.key === 'Enter')) enter(); });

  window.__lh = { enter, get fluid() { return fluid; }, hunt, openDrawer, advance };
  const go = () => {
    if (entered) { $('#hero').style.display = 'none'; $('#app').style.visibility = 'visible'; startApp(); window.__READY__ = true; return; }
    startHero();
    boot(LITE || Q.get('fastboot') === '1').then(() => { window.__READY__ = true; });
  };
  (document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 40px "Space Grotesk"'), document.fonts.load('400 20px "Share Tech Mono"')]).catch(() => {}) : Promise.resolve()).then(go);
})();
