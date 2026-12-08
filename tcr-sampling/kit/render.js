/* kit3d · render.js
   Builds the page DOM from site.config.js. Every section type below is optional; the order comes from config.sections.
   Strings in the config are trusted author HTML (so <em>, <br> work). */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const attrs = o => Object.entries(o || {}).filter(([, v]) => v != null && v !== false).map(([k, v]) => v === true ? k : `${k}="${esc(v)}"`).join(' ');
const pill = (c, extra = '') => `<a href="${esc(c.href || '#')}" class="pill ${c.style || 'solid'} ${c.demo ? 'demo-only' : ''} ${extra}" ${c.external ? 'target="_blank" rel="noopener"' : ''}>${c.label}</a>`;
const img = (src, alt = '', extra = {}) => src ? `<img src="${esc(src)}" alt="${esc(alt)}" ${attrs({ loading: 'lazy', decoding: 'async', ...extra })}>` : '';
const head = (s, cls = '') => `<div class="sec-head ${cls}">${s.eyebrow ? `<p class="eyebrow">${s.eyebrow}</p>` : ''}${s.title ? `<h2 class="split">${s.title}</h2>` : ''}${s.sub ? `<p class="sec-sub">${s.sub}</p>` : ''}</div>`;

const T = {
  hero(s, cfg) {
    const giant = (s.giant || [cfg.brand.short || cfg.brand.name]).map(w => `<span>${w}</span>`).join('');
    return `<section id="${s.id || 'hero'}" class="hero" data-tone="${s.tone || 'dark'}">
      <div class="hero-back" aria-hidden="true">
        ${s.kicker ? `<div class="hero-kicker">${s.kicker}</div>` : ''}
        <h1 class="giant">${giant}</h1>
      </div>
      <div class="hero-front">
        <div class="hero-copy">
          ${s.eyebrow ? `<p class="eyebrow">${s.eyebrow}</p>` : ''}
          ${s.lede ? `<p class="lede">${s.lede}</p>` : ''}
          <div class="row">${(s.ctas || []).map(c => pill(c)).join('')}</div>
        </div>
        ${s.card ? `<aside class="mini-card">${img(s.card.img, s.card.alt, { loading: 'eager' })}<div><b>${s.card.title}</b><span>${s.card.text || ''}</span></div>${s.card.href ? `<a href="${esc(s.card.href)}" class="mini-go" aria-label="${esc(s.card.title)}">→</a>` : ''}</aside>` : ''}
        ${s.scrollHint ? `<div class="scroll-hint"><i></i>${s.scrollHint}</div>` : ''}
      </div>
    </section>`;
  },
  flight(s) {
    const n = s.chapters.length;
    return `<section id="${s.id || 'flight'}" class="flight" style="--n:${n}">
      <div class="pin">
        <div class="chapters">${s.chapters.map((c, i) => `<div class="chapter" data-ch="${i}"><span class="ch-n">${c.n || ''}</span><h2 class="ch-h">${c.title}</h2>${c.text ? `<p>${c.text}</p>` : ''}</div>`).join('')}</div>
        ${(s.cards || []).map(c => `<div class="fcard ${c.img ? 'has-img' : ''}" data-at="${c.at}" data-depth="${c.depth || 1}" style="--x:${c.x};--y:${c.y}">${img(c.img, '')}<div><span class="lbl">${c.label}</span><b>${c.value}</b>${c.note ? `<small>${c.note}</small>` : ''}</div></div>`).join('')}
        <div class="flight-progress" aria-hidden="true"><span>01</span><i><b></b></i><span>${String(n).padStart(2, '0')}</span></div>
      </div>
    </section>`;
  },
  stage(s, cfg) {
    const V = cfg.variants || [];
    return `<section id="${s.id || 'stage'}" class="stage" style="--v:${V.length}">
      <div class="pin">
        <div class="st-top">
          ${s.eyebrow ? `<p class="eyebrow">${s.eyebrow}</p>` : ''}
          <h2 class="st-name" aria-live="polite"><span class="st-name-in">${V[0]?.name || ''}</span></h2>
          <p class="st-desc">${V[0]?.desc || ''}</p>
        </div>
        ${s.specs ? `<div class="st-specs">${s.specs.map(x => `<div><span class="lbl">${x.label}</span><b>${x.value}</b>${x.note ? `<small>${x.note}</small>` : ''}</div>`).join('')}</div>` : ''}
        <div class="swatches" role="tablist" aria-label="${esc(s.switchLabel || 'Variant')}">
          ${V.map((v, i) => `<button class="sw ${i ? '' : 'is-on'}" role="tab" aria-selected="${!i}" data-i="${i}" style="--c:${v.chip}">${v.thumb ? `<img src="${esc(v.thumb)}" alt="">` : '<i class="sw-fill"></i>'}<span>${v.label || v.name.replace(/<br>/g, ' ')}</span></button>`).join('')}
        </div>
      </div>
    </section>`;
  },
  collage(s) {
    return `<section id="${s.id || 'collage'}" class="collage-sec">
      <div class="pin">
        <div class="collage" aria-hidden="true">${s.images.map(im => `<img src="${esc(im.src)}" alt="" loading="lazy" style="--tx:${im.tx};--ty:${im.ty};--r:${im.r}">`).join('')}</div>
        <div class="collage-copy">
          ${s.eyebrow ? `<p class="eyebrow">${s.eyebrow}</p>` : ''}
          <h2 class="collage-h split">${s.title}</h2>
          ${s.chips ? `<div class="chips">${s.chips.map(c => `<a href="${esc(c.href)}" class="chip">${c.label}</a>`).join('')}</div>` : ''}
        </div>
      </div>
    </section>`;
  },
  tiles(s) {
    return `<section id="${s.id || 'tiles'}" class="block tiles-sec" data-tone="${s.tone || 'light'}"><div class="wrap">${head(s)}
      <div class="tiles">${s.items.map((t, i) => `<article class="tile" ${t.tint ? `style="--t:${t.tint}"` : ''}>
        <div class="tile-media">${img(t.img, t.alt || t.title)}${t.icon ? `<span class="tile-icon"><img src="${esc(t.icon)}" alt="" loading="lazy"></span>` : ''}</div>
        <div class="tile-body"><span class="lbl">${t.label || String(i + 1).padStart(2, '0')}</span><h3>${t.title}</h3><p>${t.text}</p></div></article>`).join('')}</div>
    </div></section>`;
  },
  steps(s) {
    return `<section id="${s.id || 'steps'}" class="block steps-sec" data-tone="${s.tone || 'dark'}"><div class="wrap">${head(s)}
      <ol class="steps">${s.items.map((t, i) => `<li class="step"><span class="step-n">${t.n || String(i + 1).padStart(2, '0')}</span><h3>${t.title}</h3><p>${t.text}</p>${t.source ? `<small class="src">${t.source}</small>` : ''}</li>`).join('')}</ol>
      <div class="steps-line" aria-hidden="true"><b></b></div>
    </div></section>`;
  },
  media(s) {
    return `<section id="${s.id || 'media'}" class="block media-sec" data-tone="${s.tone || 'dark'}"><div class="wrap media-grid">
      <div class="media-frame">${s.video ? `<video muted playsinline loop preload="none" poster="${esc(s.poster || '')}" data-src="${esc(s.video)}"></video>` : img(s.img, s.alt)}</div>
      <div class="media-copy">${head(s, 'left')}
        ${s.counters ? `<div class="stats">${s.counters.map(c => `<div><b>${c.prefix || ''}<span class="count" data-to="${c.to}" ${c.dec ? `data-dec="${c.dec}"` : ''} ${c.plain ? 'data-plain="1"' : ''}>${c.to}</span>${c.suffix || ''}</b><span>${c.label}</span></div>`).join('')}</div>` : ''}
      </div>
    </div></section>`;
  },
  gallery(s) {
    return `<section id="${s.id || 'gallery'}" class="block gallery-sec" data-tone="${s.tone || 'dark'}"><div class="wrap">
      <div class="row-head">${head(s, 'left')}
        <div class="filters" role="toolbar">${[{ key: 'all', label: s.allLabel || 'All' }, ...s.filters].map((f, i) => `<button class="chip ${i ? '' : 'is-on'}" data-f="${f.key}">${f.label}</button>`).join('')}</div></div>
      <div class="cards">${s.items.map(c => `<figure class="card" data-tags="${esc(c.tags || '')}">${img(c.src, c.alt || c.title)}<figcaption><b>${c.title || ''}</b>${c.sub ? `<span>${c.sub}</span>` : ''}</figcaption></figure>`).join('')}</div>
    </div></section>`;
  },
  logos(s) {
    const row = s.items.map(l => `<li>${img(l.src, l.name)}</li>`).join('');
    return `<section id="${s.id || 'logos'}" class="block logos-sec" data-tone="${s.tone || 'dark'}"><div class="wrap">${head(s)}</div>
      <div class="marquee" aria-label="${esc(s.title || 'Clients')}"><ul>${row}${row.replace(/alt="[^"]*"/g, 'alt="" aria-hidden="true"')}</ul></div></section>`;
  },
  counters(s) {
    return `<section id="${s.id || 'counters'}" class="block counters-sec" data-tone="${s.tone || 'dark'}"><div class="wrap">${head(s)}
      <div class="stats">${s.items.map(c => `<div><b>${c.prefix || ''}<span class="count" data-to="${c.to}" ${c.dec ? `data-dec="${c.dec}"` : ''} ${c.plain ? 'data-plain="1"' : ''}>${c.to}</span>${c.suffix || ''}</b><span>${c.label}</span></div>`).join('')}</div></div></section>`;
  },
  banner(s) {
    return `<section id="${s.id || 'banner'}" class="block banner-sec" data-tone="${s.tone || 'dark'}"><div class="wrap">
      <div class="banner">${img(s.img, '', { class: 'b-img' })}<div class="b-copy">${s.eyebrow ? `<p class="eyebrow">${s.eyebrow}</p>` : ''}<h2 class="b-h">${s.title}</h2>${s.text ? `<p>${s.text}</p>` : ''}<div class="row">${(s.ctas || []).map(c => pill(c)).join('')}</div></div></div>
    </div></section>`;
  },
  contact(s) {
    return `<section id="${s.id || 'contact'}" class="block contact-sec" data-tone="${s.tone || 'dark'}"><div class="wrap contact-grid">
      <div>${head(s, 'left')}
        <div class="offices">${(s.offices || []).map(o => `<div class="office"><span class="lbl">${o.name}</span><p>${o.lines.join('<br>')}</p>
          ${o.phone ? `<a href="tel:${esc(o.phone.replace(/[^+\d]/g, ''))}">${o.phone}</a>` : ''}${o.email ? `<a href="mailto:${esc(o.email)}">${o.email}</a>` : ''}</div>`).join('')}</div>
        <div class="row">${(s.ctas || []).map(c => pill(c)).join('')}</div>
      </div>
      ${s.form ? `<form class="qform demo-form" novalidate><h3>${s.form.title || 'Request a quote'}</h3>
        <label><span>Name</span><input name="n" autocomplete="name"></label><label><span>Email</span><input name="e" type="email" autocomplete="email"></label>
        ${s.form.options ? `<fieldset><legend>${s.form.optionsLabel || 'Interested in'}</legend>${s.form.options.map((o, i) => `<label class="opt"><input type="checkbox" name="o${i}"><i></i>${o}</label>`).join('')}</fieldset>` : ''}
        <label><span>Message</span><textarea name="m" rows="3"></textarea></label><button class="pill solid" type="submit">${s.form.submit || 'Send request'}</button></form>` : ''}
    </div></section>`;
  },
  /* ---- textile showcase sections (3D in core/fabric-sections.js) ---- */
  fabrics(s, cfg) {
    const F = s.items.map(it => ({ ...(cfg.fabrics || []).find(f => f.key === it.key), ...it }));
    return `<section id="${s.id || 'fabrics'}" class="fx-sec" data-tone="dark"><div class="pin">
      <canvas class="fx-gl" aria-hidden="true"></canvas>
      <div class="fx-head">${s.eyebrow ? `<p class="eyebrow">${s.eyebrow}</p>` : ''}<h2 class="split">${s.title || ''}</h2></div>
      <div class="fx-info"><span class="fx-idx"><b>01</b> / ${String(F.length).padStart(2, '0')}</span><h3 class="fx-name">${F[0]?.name || ''}</h3><p class="fx-desc">${F[0]?.desc || ''}</p></div>
      <div class="fx-tabs" role="tablist">${F.map((f, i) => `<button class="fx-tab ${i ? '' : 'is-on'}" role="tab" style="--c:${f.color || f.chip || '#888'}"><i></i>${f.name}</button>`).join('')}</div>
      ${s.hint ? `<p class="fx-hint">${s.hint}</p>` : ''}
      <div class="fx-loupe" aria-hidden="true"><span>×4.5</span></div>
    </div></section>`;
  },
  drape(s) {
    return `<section id="${s.id || 'drape'}" class="dr-sec" data-tone="dark"><div class="pin">
      <figure class="dr-img">${img(s.img, s.alt, { loading: 'eager' })}</figure>
      <canvas class="dr-gl" aria-hidden="true"></canvas>
      <div class="dr-copy">${s.eyebrow ? `<p class="eyebrow">${s.eyebrow}</p>` : ''}<h2>${s.title || ''}</h2>${s.text ? `<p>${s.text}</p>` : ''}</div>
    </div></section>`;
  },
  flipbook(s) {
    const caps = [{ title: s.coverCaption || s.title, text: s.sub }, ...(s.pages || []).map(p => ({ title: p.caption, text: p.text }))];
    return `<section id="${s.id || 'flipbook'}" class="fb-sec" data-tone="dark"><div class="pin">
      <canvas class="fb-gl" aria-hidden="true"></canvas>
      <div class="fb-head">${s.eyebrow ? `<p class="eyebrow">${s.eyebrow}</p>` : ''}<h2 class="split">${s.title || ''}</h2></div>
      <div class="fb-caps">${caps.map((c, i) => `<div class="fb-cap ${i ? '' : 'is-on'}"><span class="lbl">${i ? 'Page ' + String(i).padStart(2, '0') : 'Cover'}</span><b>${c.title || ''}</b>${c.text ? `<small>${c.text}</small>` : ''}</div>`).join('')}</div>
      <div class="fb-bar"><b></b></div>
    </div></section>`;
  },
  builder(s, cfg) {
    const F = cfg.fabrics || [], N = s.pages || 6;
    return `<section id="${s.id || 'builder'}" class="cf-sec" data-tone="dark"><div class="pin">
      <div class="cf-glow" aria-hidden="true"></div>
      <canvas class="cf-gl" aria-hidden="true"></canvas>
      <div class="cf-intro">${s.eyebrow ? `<p class="eyebrow">${s.eyebrow}</p>` : ''}<h2>${s.title || ''}</h2></div>
      <div class="cf-views" role="group" aria-label="View"><button class="cf-view" data-view="cover">Cover</button><button class="cf-view is-on" data-view="pages">Pages</button></div>
      <aside class="cf-panel" aria-label="${esc(s.eyebrow || 'Configurator')}">
        <div class="cf-tabs" role="tablist"><button class="cf-tab is-on" data-t="pages" role="tab">Pages</button><button class="cf-tab" data-t="cover" role="tab">Cover</button><button class="cf-tab" data-t="title" role="tab">Foil title</button><i class="cf-ink"></i></div>
        <div class="cf-body">
          <div class="cf-pane is-on" data-t="pages">
            <div class="cf-row"><span class="cf-lbl">Page</span><span class="cf-val" data-v="page"></span></div>
            <div class="cf-pages">${Array.from({ length: N }, (_, i) => `<button class="cf-page" aria-label="Page ${i + 1}"><i></i><b>${String(i + 1).padStart(2, '0')}</b><small></small></button>`).join('')}</div>
            <div class="cf-row"><span class="cf-lbl">Fabric</span><span class="cf-val" data-v="fabric"></span></div>
            <div class="cf-fabs">${F.map(f => `<button class="cf-fab" data-k="${esc(f.key)}"><i></i><span>${f.name}</span></button>`).join('')}</div>
            <div class="cf-row"><span class="cf-lbl">Colourway</span><span class="cf-val" data-v="col"></span></div>
            <div class="cf-cols"></div>
          </div>
          <div class="cf-pane" data-t="cover">
            <div class="cf-row"><span class="cf-lbl">Leather cover</span><span class="cf-val" data-v="cover"></span></div>
            <div class="cf-covers">${(s.covers || []).map(c => `<button class="cf-cover" data-c="${esc(c.color)}"><i style="background-color:${c.color};background-image:url(${esc(s.coverThumb || 'assets/thumbs/fab-leather.webp')})"></i><b>${c.name}</b><small>Antique gold foil</small></button>`).join('')}</div>
          </div>
          <div class="cf-pane" data-t="title">
            <label class="cf-title"><span class="cf-lbl">Foil-stamped title</span><input class="cf-input" maxlength="22" value="${esc(s.coverText || '')}" spellcheck="false"><span class="cf-count"></span></label>
            <p class="cf-note">Shown in antique gold foil on the cover, beneath the logo.</p>
          </div>
        </div>
        <div class="cf-foot"><div class="cf-sum"><b>Your book</b><span></span></div><div class="cf-actions"><a href="#" class="cf-reset">Reset</a>${(s.ctas || []).map(c => pill(c)).join('')}</div></div>
      </aside>
    </div></section>`;
  },
  showcase(s) {
    return `<section id="${s.id || 'showcase'}" class="sc-sec" data-tone="dark"><div class="pin">
      <div class="sc-head">${s.eyebrow ? `<p class="eyebrow">${s.eyebrow}</p>` : ''}<h2 class="split">${s.title || ''}</h2></div>
      <div class="sc-track">${s.items.map((it, i) => `<figure class="sc-item ${it.wide ? 'wide' : ''}"><div class="sc-frame">${img(it.src, it.alt || it.title)}</div><figcaption><span class="lbl">${String(i + 1).padStart(2, '0')}</span><b>${it.title || ''}</b>${it.sub ? `<small>${it.sub}</small>` : ''}</figcaption></figure>`).join('')}</div>
    </div></section>`;
  },
};

export function render(cfg) {
  const root = document.getElementById('kit-root');
  const b = cfg.brand, n = cfg.nav || {};
  document.title = cfg.meta?.title || b.name;
  const md = document.querySelector('meta[name=description]'); if (md && cfg.meta?.description) md.content = cfg.meta.description;
  const sections = cfg.sections.map(s => { const f = T[s.type]; if (!f) { console.warn('kit3d: unknown section', s.type); return ''; } return f(s, cfg); }).join('\n');
  const f = cfg.footer || {};
  root.innerHTML = `
  <div id="loader" aria-hidden="true"><div class="ld-inner">${b.logo ? `<img class="ld-logo" src="${esc(b.logo)}" alt="">` : `<div class="ld-mark">${b.short || b.name}</div>`}<div class="ld-bar"><i></i></div><div class="ld-pct"><b>0</b>%</div></div></div>
  <div id="bg" aria-hidden="true"><div class="bg-grad"></div><div class="bg-glow"></div><div class="bg-grain"></div></div>
  <canvas id="gl" aria-hidden="true"></canvas>
  <header class="nav">
    <a href="#top" class="brand" aria-label="${esc(b.name)} home">${b.logo ? `<img src="${esc(b.logo)}" alt="" class="brand-logo">` : ''}<span class="brand-mark">${b.short || b.name}</span>${b.sub ? `<span class="brand-sub">${b.sub}</span>` : ''}</a>
    <nav class="links" aria-label="Sections">${(n.links || []).map(l => `<a href="${esc(l.href)}">${l.label}</a>`).join('')}</nav>
    <div class="nav-cta">${(n.ctas || []).map(c => pill(c)).join('')}</div>
  </header>
  <main id="top">${sections}</main>
  <footer class="foot"><div class="wrap">
    ${f.disclaimer ? `<p class="disclaimer"><b>${f.disclaimer}</b></p>` : ''}
    ${(f.small || []).map(x => `<p class="small">${x}</p>`).join('')}
    ${f.credits ? `<details class="credits"><summary>Credits &amp; licences</summary>${f.credits.map(x => `<p>${x}</p>`).join('')}</details>` : ''}
  </div></footer>
  <div class="toast" role="status" aria-live="polite">${esc(cfg.demoToast || 'Demo concept: this button isn\u2019t live.')}</div>`;
  // theme → CSS custom properties
  const st = document.documentElement.style, th = cfg.theme || {};
  Object.entries(th.colors || {}).forEach(([k, v]) => st.setProperty(`--${k}`, v));
  Object.entries(th.fonts || {}).forEach(([k, v]) => st.setProperty(`--f-${k}`, v));
  if (th.radius != null) st.setProperty('--radius', th.radius);
  const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = th.colors?.bg || '#000';
}
