/* TCR Sampling (Tru Creations) · demo concept by Hatch Dev, built with kit3d.
   Every fact/wording below comes from tcrsampling.com (see research/NOTES.md). No invented claims or numbers. */
const I = p => `assets/img/${p}.webp`;
const PALETTES = {
  linen: ['#cdbb9c', '#b9a585', '#8d8473', '#d9cdb5', '#efe8da', '#7d7a55', '#9aa58a', '#5d6670', '#b4694a', '#c8c9c3', '#3f3c38', '#e6dccb'],
  velvet: ['#0f5a43', '#1c2f6b', '#7a1424', '#4b2363', '#b58a2a', '#0e5560', '#5a0f22', '#141a33', '#b05a6c', '#a36a1c', '#21452a', '#3d1238'],
  silk: ['#d8b98a', '#ece3d3', '#e3b7aa', '#f2ead8', '#c79a45', '#8a5a33', '#a9a39a', '#a9c2ae', '#7a3b3b', '#1d2433', '#7c7f86', '#d87f6a'],
  wool: ['#8d8c8a', '#b38b5d', '#232f4d', '#1f4130', '#6b1d26', '#e8e0cf', '#36383c', '#c19a2e', '#9c4a24', '#4a6385', '#8b7d6b', '#5b6136'],
  jacquard: ['#5a0f22', '#b8862b', '#0b3b2e', '#1d2433', '#e6d8bd', '#6b4a2b', '#8c6a1f', '#2a1a2e', '#a9a39a', '#3d1238', '#c9b48a', '#14110e'],
  leather: ['#1a120c', '#4a0e12', '#0b3b2e', '#6b4226', '#2b2522', '#8c5a2b', '#1c2433', '#a07a52', '#3a2a1e', '#5d1a1a', '#272b24', '#c2a27a'],
};
/* fabric library (generic material descriptions, not claims about the client) */
const FABRICS = [
  { key: 'velvet', name: 'Velvet', tex: 'velvet', repeat: [4, 4.9], color: '#0f5a43', palette: PALETTES.velvet, fabric: { roughness: 0.96, sheen: 1, sheenRoughness: 0.5, sheenColor: '#4a4a4a', normalScale: 0.45 }, desc: 'Deep pile that drinks in light, then flares as the cloth turns.' },
  { key: 'silk', name: 'Silk', tex: 'silk', repeat: [6, 7.3], color: '#d8b98a', palette: PALETTES.silk, fabric: { roughness: 0.3, sheen: 0.35, sheenRoughness: 0.3, sheenColor: '#8a7a66', anisotropy: 0.85, anisotropyRotation: 1.57, normalScale: 0.6 }, desc: 'Fluid and lustrous, with a highlight that runs along the weave.' },
  { key: 'linen', name: 'Linen', tex: 'linen', repeat: [6.5, 7.9], color: '#cdbb9c', palette: PALETTES.linen, fabric: { roughness: 0.92, sheen: 0.3, sheenRoughness: 0.8, sheenColor: '#5c5548', normalScale: 1.1 }, desc: 'Slubbed and matte, with a natural, breathable hand.' },
  { key: 'wool', name: 'Wool', tex: 'wool', repeat: [5, 6.1], color: '#232f4d', palette: PALETTES.wool, fabric: { roughness: 0.97, sheen: 0.5, sheenRoughness: 0.9, sheenColor: '#5e5a55', normalScale: 1.5 }, desc: 'Warm and textured, with a soft brushed surface.' },
  { key: 'jacquard', name: 'Jacquard', tex: 'jacquard', repeat: [2, 2.4], clothRepeat: [2.2, 3.2], color: '#7a1424', palette: PALETTES.jacquard, fabric: { roughness: 0.62, sheen: 0.6, sheenRoughness: 0.45, sheenColor: '#6b5a3a', normalScale: 1.2 }, desc: 'A pattern woven into the cloth itself, catching light thread by thread.' },
  { key: 'leather', name: 'Leather', tex: 'leather', repeat: [2.2, 2.6], clothRepeat: [2.4, 3.4], color: '#4a0e12', palette: PALETTES.leather, fabric: { roughness: 0.5, sheen: 0.25, sheenRoughness: 0.6, sheenColor: '#6b5236', clearcoat: 0.35, normalScale: 1 }, desc: 'Fine grain with a soft, waxy sheen.' },
];
export default {
  fabrics: FABRICS,
  meta: {
    title: 'TCR Sampling · Fabric sample books, shade cards & presenters · Sharjah, UAE (concept)',
    description: 'A 3D concept site for Tru Creations (TCR Sampling): custom fabric sample books, shade cards, hangers and presenters, designed and made in-house in Sharjah, UAE.',
  },
  brand: { name: 'TCR Sampling', short: 'TCR', sub: 'Tru Creations', logo: 'assets/logo-light.webp' },
  theme: {
    colors: { bg: '#070605', bg2: '#ece3d2', ink: '#f2eadb', ink2: '#17110b', accent: '#b8862b', accent2: '#e2bb6e', gold3: '#8c6a1f', oxblood: '#4a0e12', emerald: '#0b3b2e', muted: 'rgba(242,234,219,.62)', muted2: 'rgba(23,17,11,.66)' },
    fonts: { display: "'Cormorant Garamond', Georgia, serif", sans: "'Jost', system-ui, sans-serif" },
    radius: '16px',
  },
  stageBg: '#050403',
  effects: { mouseParallax: true },
  nav: {
    links: [{ label: 'The book', href: '#flight' }, { label: 'Fabrics', href: '#fabrics' }, { label: 'Build yours', href: '#builder' }, { label: 'Services', href: '#services' }, { label: 'Facility', href: '#facility' }, { label: 'Work', href: '#gallery' }, { label: 'Contact', href: '#contact' }],
    ctas: [{ label: 'View work', href: '#gallery', style: 'ghost' }, { label: 'Request a quote', href: '#contact' }],
  },

  /* ---------- 3D ---------- */
  scene: {
    type: 'procedural', module: './scene.js',
    toneMapping: 'ACESFilmicToneMapping', exposure: 1.08, envIntensity: 0.42, fov: 30, fovPortrait: 40,
    lights: [
      { type: 'spot', color: '#ffe2b8', intensity: 5.2, pos: [2.6, 3.8, 3.4], angle: 0.55, penumbra: 0.8, target: [-0.3, 0, 0] },
      { type: 'dir', color: '#f6c77a', intensity: 1.6, pos: [-4, 2.4, -3.5] },
      { type: 'dir', color: '#b9c6ff', intensity: 0.25, pos: [-3, -1, 4] },
      { type: 'hemi', sky: '#fff1db', ground: '#1a120a', intensity: 0.35 },
    ],
    shadow: { w: 2.6, d: 1.6, y: -0.98, opacity: 0.55 },
    sway: 0.01,
    particles: {
      threads: { count: 120, countLite: 40, radius: [1.1, 3.6], height: [-1.1, 1.5], size: [0.05, 0.15], thickness: 0.009, drift: 0.07, spin: 1.1, altShare: 0.4, glow: '#3a2810' },
      motes: { count: 110, countLite: 40, radius: [0.6, 3.2], height: [-1.2, 1.7], size: [0.012, 0.045], color: '#ffd59a', opacity: 0.7, rise: 0.05, drift: 0.03 },
    },
  },
  intro: { intro: 1.8, rootRot: -1.25 },
  variants: [
    { name: 'Linen', label: 'Linen', tex: 'linen', repeat: [6.5, 7.9], fabric: { roughness: 0.92, sheen: 0.3, sheenRoughness: 0.8, sheenColor: '#5c5548', normalScale: 1.1 }, palette: PALETTES.linen, chip: '#b9a585', particle: '#d9c7a4', particleAlt: '#c9a45c', g1: '#4a3414', g2: '#080605', thumb: 'assets/thumbs/linen.webp', desc: 'Slubbed and matte, with a natural, breathable hand.' },
    { name: 'Velvet', label: 'Velvet', tex: 'velvet', repeat: [4, 4.9], fabric: { roughness: 0.96, sheen: 1, sheenRoughness: 0.5, sheenColor: '#4a4a4a', normalScale: 0.45 }, palette: PALETTES.velvet, chip: '#0f5a43', particle: '#1f8a66', particleAlt: '#d9b25f', g1: '#0b3b2e', g2: '#030a07', thumb: 'assets/thumbs/velvet.webp', desc: 'Deep pile that catches the light and shifts colour as it moves.' },
    { name: 'Silk', label: 'Silk', tex: 'silk', repeat: [6, 7.3], fabric: { roughness: 0.3, sheen: 0.35, sheenRoughness: 0.3, sheenColor: '#8a7a66', anisotropy: 0.85, anisotropyRotation: 1.57, normalScale: 0.6 }, palette: PALETTES.silk, chip: '#d8b98a', particle: '#f0d9b0', particleAlt: '#e3b7aa', g1: '#4a0e12', g2: '#0b0405', thumb: 'assets/thumbs/silk.webp', desc: 'Fine, fluid and lustrous, with a sheen that runs along the weave.' },
    { name: 'Wool', label: 'Wool', tex: 'wool', repeat: [5, 6.1], fabric: { roughness: 0.97, sheen: 0.5, sheenRoughness: 0.9, sheenColor: '#5e5a55', normalScale: 1.5 }, palette: PALETTES.wool, chip: '#2b3a5c', particle: '#8d9bb8', particleAlt: '#c9a45c', g1: '#2a1f10', g2: '#050403', thumb: 'assets/thumbs/wool.webp', desc: 'Warm, textured and hard-wearing, with a soft brushed surface.' },
  ],
  exit: { set: { fan: 0, open: 0, tilt: 0, lift: 0.25, rootZ: -7 }, dur: 0.95, ease: 'power2.in' },

  /* ---------- sections (order = page order) ---------- */
  sections: [
    {
      type: 'hero', tone: 'dark',
      kicker: 'Tru Creations · Sharjah, UAE · Since 2013',
      giant: ['Exquisite'],
      eyebrow: 'One stop shop sampling',
      lede: 'Custom fabric sample books, shade cards, hangers, gift boxes and presenters, designed and manufactured in-house in our Sharjah facility.',
      ctas: [{ label: 'Request a quote', href: '#contact' }, { label: 'Open the book', href: '#flight', style: 'ghost' }],
      card: { img: I('dsc_0169'), alt: 'An open KAI fabric sample book', title: 'Sample Books', text: 'Short runs to full launches', href: '#services' },
      scrollHint: 'Scroll to open the book', backFade: 0,
      cam: { px: 1.9, py: 0.32, pz: 3.95, tx: 0, ty: 0.02, tz: 0, sx: 0, sy: 0.02, mf: 1 },
      camMobile: { sy: 0.06, mf: 1.15 },
      set: { rootRot: -0.5, open: 0, fan: 0, tilt: 0, lift: 0 },
      out: { cam: { px: 1.3, py: 0.3, pz: 3.6, tx: -0.1, sx: 0.12, sy: 0 }, camMobile: { sx: 0, sy: -0.12, mf: 1.4 }, set: { rootRot: -0.25 } },
    },
    {
      type: 'flight', id: 'flight',
      chapters: [
        { n: '01 / The cover', title: 'Made to be<br><em>opened.</em>', text: 'Long-term planning for pre-planned launches, and urgent production runs for the ranges that need to launch now.',
          cam: { px: -0.15, py: 0.55, pz: 3.95, tx: -0.5, ty: 0, tz: 0, sx: 0.15, sy: 0 }, camMobile: { sx: 0, sy: -0.16, mf: 1.75, px: -0.5 }, set: { open: 1, rootRot: 0, fan: 0.08 } },
        { n: '02 / The detail', title: 'Short runs,<br><em>no shortcuts.</em>', text: 'We produce short runs with utmost urgency without compromising on quality, and scale up with the same attention to detail.',
          cam: { px: 0.78, py: 0.42, pz: 1.45, tx: 0.12, ty: 0.0, tz: 0.1, sx: 0.14, sy: 0 }, camMobile: { sx: 0, sy: -0.12, mf: 1.15, px: 0.5, pz: 1.5 }, set: { open: 1, fan: 0 } },
        { n: '03 / The fan', title: 'Every colourway,<br><em>at a glance.</em>', text: 'Shade cards and fabric hangers are the most cost-effective way to put specific designs and colourways in front of a large audience.',
          cam: { px: 0.6, py: 2.6, pz: 2.75, tx: -0.5, ty: 0.05, tz: 0.1, sx: 0.14, sy: 0 }, camMobile: { sx: 0, sy: -0.14, mf: 1.55 }, set: { fan: 1, open: 1 }, dur: 0.7 },
      ],
      cards: [
        { at: 0.06, depth: 1.3, x: '66%', y: '16%', img: I('dsc_0085'), label: 'Established', value: '2013', note: 'Tru Creations, Sharjah' },
        { at: 0.12, depth: 0.7, x: '76%', y: '64%', label: 'Made here', value: 'Designed & made in-house', note: 'Every product, start to finish' },
        { at: 0.40, depth: 1.1, x: '67%', y: '14%', img: I('a5-03-18'), label: 'Sectors', value: 'Textile & hospitality', note: 'Marketing articles to exact spec' },
        { at: 0.46, depth: 0.6, x: '77%', y: '66%', label: 'Built to last', value: 'Life-span guarantees', note: 'On everything we make' },
        { at: 0.72, depth: 1.25, x: '64%', y: '15%', img: I('untitled-1'), label: 'Our team', value: '6 resident engineers', note: 'and technicians on site' },
        { at: 0.78, depth: 0.8, x: '76%', y: '64%', label: 'Location', value: 'SAIF Zone, Sharjah', note: 'Between east and west' },
      ],
    },
    {
      type: 'stage', id: 'stage', eyebrow: 'Choose a fabric', switchLabel: 'Fabric type',
      specs: [
        { label: 'Sample books', value: 'Fabric, wallpaper & blinds', note: 'Short runs to full launches' },
        { label: 'Shade cards & hangers', value: 'Colourways at scale', note: 'Including mini curtains' },
        { label: 'Presenters', value: 'Gift boxes & menus', note: 'LED and EL menus, laser work' },
      ],
      waypoints: [{ cam: { px: 1.9, py: 1.5, pz: 2.2, tx: -0.45, ty: 0, tz: 0, sx: 0.08 }, camMobile: { sx: 0 } }],
      cam: { px: 0.45, py: 2.05, pz: 3.75, tx: -0.5, ty: -0.08, tz: 0.1, sx: 0.17, sy: 0.02 }, camMobile: { sx: 0, sy: -0.04, mf: 1.3, px: 0.2 },
      set: { fan: 0.93, tilt: 0.12, lift: 0.05, open: 1 },
      orbit: 0.55,
    },
    {
      type: 'fabrics', id: 'fabrics', eyebrow: 'The fabric library', title: 'Feel it <em>through the screen.</em>',
      hint: 'Drag to turn the swatch · hover to see the weave',
      items: [{ key: 'velvet' }, { key: 'silk', color: '#e3c79a' }, { key: 'linen' }, { key: 'wool', color: '#2b3a5c' }, { key: 'jacquard' }, { key: 'leather', color: '#3a1a10' }],
    },
    {
      type: 'drape', id: 'reveal', fabric: 'velvet', color: '#4a0e12', img: I('dsc_0162'), alt: 'Sample books in printed carry cases with rope handles',
      eyebrow: 'Gift boxes & presenters', title: 'Present your brand <em>exactly</em> as you imagined it.',
      text: 'Our ideas are platforms for customers to realise their imagined ideas in physical form.',
    },
    {
      type: 'collage', id: 'collage', eyebrow: 'Books · Hangers · Presenters',
      title: 'What will you put in your customers’ hands?',
      chips: [{ label: 'Sample books', href: '#services' }, { label: 'Shade cards', href: '#services' }, { label: 'Menus & presenters', href: '#gallery' }],
      images: [
        { src: I('dsc_0169'), tx: '-36vw', ty: '-25vh', r: '-8deg' }, { src: I('image-008'), tx: '33vw', ty: '-27vh', r: '7deg' },
        { src: I('untitled-1'), tx: '-30vw', ty: '24vh', r: '6deg' }, { src: I('menu-1'), tx: '31vw', ty: '25vh', r: '-6deg' },
        { src: I('a5-03-18'), tx: '-8vw', ty: '-36vh', r: '3deg' }, { src: I('product'), tx: '10vw', ty: '35vh', r: '-4deg' },
        { src: I('dsc_0106_2'), tx: '-44vw', ty: '-1vh', r: '-3deg' }, { src: I('saampl-1'), tx: '43vw', ty: '1vh', r: '4deg' },
      ],
    },
    {
      type: 'tiles', id: 'services', tone: 'light', eyebrow: 'What we make', title: 'Sampling, <em>crafted.</em>',
      sub: 'Whether it’s custom sample books, gift boxes, binders, portfolios, bags, decks, LED menus for a restaurant, or simply that extra detail, we are your one-stop shop.',
      items: [
        { label: '01 · Sample Books', title: 'Fabric sample books', img: I('dsc_0169'), icon: 'assets/icons/icons-painted-01-1.webp', text: 'Long-term planning for pre-planned launches and urgent runs for hot-on-the-trot ranges. Our production protocols consistently deliver the highest quality fabric sample books.' },
        { label: '02 · Blind Books', title: 'Blind books & selectors', img: I('ww'), icon: 'assets/icons/icons-painted-05.webp', text: 'High capacity binders for window blinds and easily operable wood and aluminium selectors, which can include live demo samples of light-control fabrics.' },
        { label: '03 · Hangers & Shade Cards', title: 'Hangers & shade cards', img: I('a5-03-18'), icon: 'assets/icons/icons-painted-02.webp', text: 'Small pieces of material in large volumes, designed and produced to a very high standard and quickly. We also make mini curtains and individual hanging samples for showrooms.' },
        { label: '04 · Gift Boxes', title: 'Gift boxes & presenters', img: I('product'), icon: 'assets/icons/icons-painted-03.webp', text: 'Our ideas are platforms for customers to realise their imagined ideas in physical form, and present their brands exactly how they imagined them.' },
        { label: '05 · Specialty Items', title: 'Menus & hotel stationery', img: I('menu-1'), icon: 'assets/icons/icons-painted-04.webp', text: 'From conventional menus to ultra-modern LED and EL (electroluminescent) menus, cutlery presenters, lit coasters, wine boxes and luxury in-room presenters.' },
        { label: '06 · Laser', title: 'Laser fabrication', img: I('laser'), icon: 'assets/icons/icons-painted-06.webp', text: 'Customised products and programs tailored to any need. The depth of our toolbox gives us immense capability, and our laser machines go a long way in achieving it.' },
      ],
    },
    {
      type: 'flipbook', id: 'flipbook', eyebrow: 'Turn the pages', title: 'A book that <em>sells the range.</em>', coverText: 'The Collection',
      coverCaption: 'Fabric sample books', sub: 'Long-term planning for pre-planned launches, and urgent runs for the ranges that need to launch now.',
      pages: [
        { fabric: 'velvet', color: '#0f5a43', photo: I('dsc_0169'), photoTitle: 'Fabric sample book', photoSub: 'Books', caption: 'Velvet', text: 'Deep pile that drinks in light, then flares as the board turns.' },
        { fabric: 'jacquard', color: '#7a1424', photo: I('image-006'), photoTitle: 'Carry-case sample books', photoSub: 'Books', caption: 'Jacquard', text: 'A pattern woven into the cloth itself.' },
        { fabric: 'silk', color: '#d8b98a', photo: I('dsc_0094'), photoTitle: 'Colourway sample case', photoSub: 'Books', caption: 'Silk', text: 'Fluid and lustrous, with a highlight along the weave.' },
        { fabric: 'linen', color: '#b9a585', photo: I('dsc_0106_2'), photoTitle: 'Wallpaper books', photoSub: 'Books', caption: 'Linen', text: 'Slubbed and matte, with a natural hand.' },
        { fabric: 'wool', color: '#232f4d', photo: I('dsc_0097'), photoTitle: 'Binder sample book', photoSub: 'Books', caption: 'Wool', text: 'Warm and textured, with a soft brushed surface.' },
        { fabric: 'leather', color: '#4a0e12', caption: 'Leather', text: 'Covers, binders and presenters, made to spec.' },
      ],
    },
    {
      type: 'builder', id: 'builder', eyebrow: 'Build your sample book', title: 'Design it <em>live.</em>',
      sub: 'Choose a fabric and colourway for each page, pick a cover and foil-block your title. A concept preview, not a quote.',
      pages: 6, coverText: 'Your Collection',
      covers: [{ name: 'Black', color: '#141010' }, { name: 'Oxblood', color: '#4a0e12' }, { name: 'Emerald', color: '#0b3b2e' }],
      start: [{ fabric: 'linen', color: '#cdbb9c' }, { fabric: 'linen', color: '#9aa58a' }, { fabric: 'linen', color: '#b4694a' }, { fabric: 'linen', color: '#5d6670' }, { fabric: 'linen', color: '#efe8da' }, { fabric: 'linen', color: '#7d7a55' }],
      demo: [{ tab: 'pages', page: 0, fabric: 'velvet', color: '#0f5a43' }, { page: 1, fabric: 'silk', color: '#d8b98a' }, { page: 2, fabric: 'jacquard', color: '#7a1424' }, { tab: 'cover', cover: '#4a0e12' }, { tab: 'title', text: 'Maison Noir' }],
      ctas: [{ label: 'Request a quote', href: '#contact' }],
    },
    {
      type: 'steps', id: 'process', tone: 'dark', eyebrow: 'How it comes together', title: 'From idea to <em>in hand.</em>',
      items: [
        { title: 'Pen to paper', text: 'Our team has the tools and creative ideas to put pen to paper on your ideas.' },
        { title: 'Sampling tables', text: 'Onwards to our sampling tables, to produce the stuff of your imagination, refined with you.' },
        { title: 'Made in-house', text: 'Every product is designed and manufactured in-house, which is why we can offer specific life span guarantees.' },
        { title: 'Shipped worldwide', text: 'Strong links in logistics mean we can move cargo to and from any part of the world with very little hassle.' },
      ],
    },
    {
      type: 'media', id: 'facility', tone: 'dark', eyebrow: 'Production facilities', title: 'Inside <em>the studio.</em>',
      sub: 'We keep investing in current, fit-for-purpose machinery that improves our efficiency, capacity and quality, and in R&D so our engineers can find solutions specific to our business.',
      video: 'assets/facility.mp4', poster: 'assets/img/facility-poster.jpg',
      counters: [
        { to: 2013, plain: true, label: 'Established in the UAE' },
        { to: 6, label: 'Resident engineers & technicians' },
      ],
    },
    {
      type: 'showcase', id: 'showcase', eyebrow: 'Made in Sharjah', title: 'Up close, <em>in full.</em>',
      items: [
        { src: I('dsc_0169'), title: 'Fabric sample book', sub: 'Books', wide: true },
        { src: I('dsc_0094'), title: 'Colourway sample case', sub: 'Books' },
        { src: I('8n0a2308-1-'), title: 'Hardware presenter case', sub: 'Speciality Items', wide: true },
        { src: I('image-006'), title: 'Carry-case sample books', sub: 'Books' },
        { src: I('menu-1'), title: 'Lounge menu', sub: 'Speciality Items' },
        { src: I('product'), title: 'Gift presenter box', sub: 'Speciality Items' },
        { src: I('img_2640'), title: 'Hanging sample display', sub: 'Hangers & Shade Cards' },
        { src: I('img_1410'), title: 'Our production floor', sub: 'Sharjah facility', wide: true },
      ],
    },
    {
      type: 'gallery', id: 'gallery', tone: 'dark', eyebrow: 'Portfolio', title: 'Our <em>work.</em>',
      filters: [{ key: 'books', label: 'Books' }, { key: 'hangers', label: 'Hangers & Shade Cards' }, { key: 'specialty', label: 'Speciality Items' }, { key: 'laser', label: 'Laser Fabrication' }],
      items: [
        { src: I('dsc_0169'), title: 'Fabric sample book', sub: 'Books', tags: 'books' },
        { src: I('image-006'), title: 'Carry-case sample books', sub: 'Books', tags: 'books' },
        { src: I('a5-03-18'), title: 'Fabric hangers', sub: 'Hangers & Shade Cards', tags: 'hangers' },
        { src: I('dsc_0158'), title: 'Blind book case', sub: 'Books', tags: 'books' },
        { src: I('untitled-1'), title: 'Shade card fan', sub: 'Hangers & Shade Cards', tags: 'hangers' },
        { src: I('menu-1'), title: 'Lounge menu', sub: 'Speciality Items', tags: 'specialty' },
        { src: I('8n0a2308-1-'), title: 'Hardware presenter case', sub: 'Speciality Items', tags: 'specialty' },
        { src: I('laser'), title: 'Laser-cut pieces', sub: 'Laser Fabrication', tags: 'laser' },
        { src: I('saampl-1'), title: 'Rope-handle sample book', sub: 'Books', tags: 'books' },
        { src: I('untitled2'), title: 'Swatch bundle', sub: 'Hangers & Shade Cards', tags: 'hangers' },
        { src: I('product'), title: 'Gift presenter box', sub: 'Speciality Items', tags: 'specialty' },
        { src: I('dsc_0106_2'), title: 'Wallpaper books', sub: 'Books', tags: 'books' },
      ],
    },
    {
      type: 'logos', id: 'clients', tone: 'dark', eyebrow: 'Clients', title: 'Who we have <em>worked with.</em>',
      items: [
        { src: 'assets/logos/al-kilani.webp', name: 'Al Kilani' }, { src: 'assets/logos/ashley-wilde.webp', name: 'Ashley Wilde' }, { src: 'assets/logos/bauman-decor.webp', name: 'Baumann Dekor' },
        { src: 'assets/logos/blindtex.webp', name: 'Blindtex' }, { src: 'assets/logos/hillarys.webp', name: 'Hillarys' }, { src: 'assets/logos/clarke-clarke.webp', name: 'Clarke & Clarke' },
      ],
    },
    {
      type: 'banner', id: 'location', tone: 'dark', eyebrow: 'Our location', title: 'Between east<br><em>and west.</em>',
      text: 'The UAE sits on major shipping routes between the Middle East, Asia, Europe and Africa, so we can take in goods from the far east and the Indian sub-continent and ship finished marketing tools anywhere in the world.',
      img: I('image-017'), ctas: [{ label: 'Request a quote', href: '#contact' }],
    },
    {
      type: 'contact', id: 'contact', tone: 'dark', eyebrow: 'Contact', title: 'Let’s make <em>something exquisite.</em>',
      sub: 'Tell us about your range, your launch date and your quantities.',
      offices: [
        { name: 'UAE', lines: ['Block Q3-10, SAIF Zone', 'PO Box 123712, Sharjah, UAE'], phone: '+971 6 767 5148', email: 'info@tcrsampling.com' },
        { name: 'UK', lines: ['The Great Barn, Whitehouse Farm', 'Gaddesden Row, Hemel Hempstead, Herts'], phone: '+44 1442 262676' },
      ],
      ctas: [{ label: 'Call +971 6 767 5148', href: 'tel:+97167675148' }, { label: 'Email us', href: 'mailto:info@tcrsampling.com', style: 'ghost' }],
      form: { title: 'Request a quote', optionsLabel: 'Interested in', options: ['Sample books', 'Wallpaper books', 'Blinds books', 'Hangers & shade cards'], submit: 'Send request' },
    },
  ],
  footer: {
    disclaimer: 'Demo concept by Hatch Dev. Not affiliated with TCR Sampling.',
    small: ['Company details, wording, photos and client logos come from tcrsampling.com and belong to Tru Creations; they are shown here only to demonstrate a website concept.', 'Designed &amp; built by <b>Hatch Dev</b>.'],
    credits: [
      'Fabric and leather textures: ambientCG (CC0) — Fabric030, Fabric084, Fabric082A, Fabric019, Leather026. The jacquard pattern is generated in code. The 3D sample book and cloth are modelled and simulated in code.',
      'Fonts: Cormorant Garamond, Jost (SIL Open Font License). Libraries: three.js (MIT), GSAP + ScrollTrigger + Flip, Lenis (MIT).',
    ],
  },
  demoToast: 'Demo concept: this form isn’t live. Email info@tcrsampling.com',
};
