# STRIV 3D demo: sources (all fetched 22 Nov 2026)

- Product catalogue, prices (AUD), descriptions, images: https://strivstore.com/products.json (Shopify)
- Homepage copy ("PRE-WORKOUT IS HERE!!!", "UNDERGROUND AESTHETICS", "TRAIN / CONNECT / EVOLVE", "CULT OF THE GRIND", "Not a brand, a way of life.", "Reviving Underground Aesthetics", reviews from Sarah M., James T. and Emma L., FAQ, the $200 / $250 / $500 cart tiers): https://strivstore.com/
- Fonts used by the store theme: Barlow Condensed (headings) + Inter (body). Self-hosted copies from Google Fonts (OFL).
- Logo: the store header logo image (cdn/shop/files/ChatGPT_Image_Jun_28_2026_12_22_44_AM_...png)
- Hero product: STRIV NITRIC-SHOCK PRE (LIVE), $59.99 AUD, https://strivstore.com/products/fruit-punch-pre-workout
  - Stats in the split animation come from the Supplement Facts panel image on that product page:
    Caffeine 175 mg, Energy/Endurance/Focus Matrix 550 mg, Dicreatine Malate 1500 mg,
    L-Arginine AKG 1500 mg, Beta Alanine 750 mg, serving 10 g (1 scoop), 30 servings, 40 calories.
  - Suggested use + caution text: that product page's description.
  - Label texture on the 3D tub: cropped from the store's own product photo (nitric-shock-pre-workout-powder-fruit-punch image 0).
  - The cross-section "cut" texture (white powder with flecks) is generated for the demo, not a photo.
- Apparel prices/links: products.json handles (heavyweight-striv-cotton-hoodie, longsleeve-compression, snow-washed-pump-cover-new, striv-zipup, sv-compression-1, sv-joggers, women-s-high-rise-flared-yoga-pants-1).
- Collections linked: /collections/all, compressions, beaters (Training Tops), pump-covers-shirts, tracksuits, hoodies; /pages/contact. All returned HTTP 200.

## Known inconsistencies on the store itself
- The product text says "725mg of ENERGY.... 185mg caffine 550mg Natural" (185 + 550 = 735, not 725), and the Supplement Facts panel image shows Caffeine 175 mg. The demo uses the panel numbers.
- The LIVE product's written ingredient list (Protein, Alpha GPC, L-Theanine, ...) doesn't match the panel image (Dicreatine Malate, Arginine AKG, ...). The panel matches the "FERAL PRE 2.0 (coming soon)" description. The demo only quotes the panel.

## Tech
- three.js r149 (UMD build, vendored at vendor/three.min.js, MIT). Textures are embedded in assets/textures.js as data URIs, so index.html also works when double-clicked (file://) and offline.
- Effect: one tub mesh set drawn 3 times, each with 2 local clipping planes (renderer.localClippingEnabled); band i y = (i-1)*0.6*p; rotation.y twist = (i-1)*0.15*p; each cut capped with a disc; leader lines + labels fade in 100 ms apart; numbers = Math.round(target*p) with tabular-nums.

## Apparel section (added 22 Nov 2026)
- All 40 apparel products from https://strivstore.com/products.json?limit=250 (43 products total; excluded the 2 pre-workouts and "Shipping Protection").
- Per product: title, lowest variant price (AUD), compare-at price (shown struck through only when higher than the price), Color and Size option values, availability, first 2 images (compressed to WebP, max 640x800, lazy-loaded), link https://strivstore.com/products/<handle>.
- Category tabs are my grouping by product title (the store's own collections are linked under the grid). "New" badge = the word "New" in the store's own product title.
- Apparel headline copy uses the store's own lines: "Underground Aesthetics", "Serious lifters for people who train hard", "Train / Connect / Evolve".

## v3 immersive rebuild (22 Nov 2026)
- Single fixed WebGL canvas (three.js r149) + Lenis 1.1.13 smooth scroll (vendored, MIT). Scroll position drives one eased timeline.
- Scene 1: Nitric-Shock tub split, unchanged maths. Then the tub closes, flies up, and the camera dollies in to 8 floating hero garments.
- Hero garments (real catalogue, AUD): Heavyweight STRIV Cotton Hoodie (NEW) $79.99 · OG Compression Shirt $29.99 (was $39.99) · Snow Washed Pump cover $54.99 (was $69.99) · Heavyweight Beater $29.99 · STRIV ZipUp (NEW) $74.99 · Training quarter zip $42.92 · STRIV Joggers (3 Colourways) $59.99 · Womens Gym Shorts $39.99.
- Cut-outs: the store's own product photos, background removed with rembg (isnet-general-use model), then the mask was thresholded + hole-filled so dark garments on dark studio backgrounds stay solid; white backgrounds also keyed out (>246 RGB). The STRIV beanie was dropped from the hero set because its black-on-black photo would not cut out cleanly (it is still in the Shop All grid).
- The garment "cloth" is a curved, gently waving plane (vertex shader), with a noise dissolve for transitions (no shattering) and a soft floor shadow.
- Debug only: ?ts=0.2 slows the internal animation clock (used to record the video in a slow headless browser).
