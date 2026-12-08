# TCR Sampling demo: credits and sources

Demo concept by Hatch Dev. Not affiliated with TCR Sampling / Tru Creations FZE.

## Client's own imagery (for demo use only)
All photos, the logo, client logos, line icons and the facility video are **the client's own material**. They were downloaded on 28 Nov 2026 from their public website https://tcrsampling.com (`/wp-content/uploads/…`). They're used only to show the client what their site could look like, and are not for any other use.
- `assets/img/*.webp`: product and portfolio photos from the home, services, projects and portfolio pages (resized and converted to WebP).
- `assets/img/img_1355|1393|1410|1420.webp`: production-floor photos (about-us / updates pages).
- `assets/facility.mp4`, `assets/img/facility-poster.jpg`: their video `VID-20200708-WA0000.mp4` (restaurant-and-bar-menus page). Audio removed and re-encoded at 640 px.
- `assets/new-logo-2020-02*.webp`: their logo. `assets/logo-light.webp` and `logo-mark.webp` are a reversed version for dark backgrounds, where the black lettering is recoloured ivory.
- `assets/logos/*.webp`: the "Who We Have Worked With" client logos from their home page (Al Kilani, Ashley Wilde, Baumann Dekor, Blindtex, Hillarys, Clarke & Clarke).
- `assets/icons/*.webp`: their painted line icons (tinted gold in CSS).

Social media: the icons on their site point to placeholder URLs (facebook.com / instagram.com). A web search found Instagram @tru.creations, but its posts are behind Instagram's login wall, so no images were taken from it. No public Facebook or LinkedIn company page was found.

## Third-party assets
- Cloth and leather PBR textures from **ambientCG** (CC0 1.0, public domain), downscaled to 512 px WebP:
  Fabric030 (linen), Fabric084 (velvet), Fabric082A (silk), Fabric019 (wool), Leather026 (cover).
  The colour maps were desaturated so each colourway tints them. `assets/thumbs/*` are made from them.
- The 3D sample book (covers, gilt-edged pages, pinked swatches, labels, corners, spine screws) is modelled procedurally in `scene.js`.
- Fonts: Cormorant Garamond, Jost (SIL OFL 1.1). Libraries: three.js r170 (MIT), GSAP 3 + ScrollTrigger + Flip (GSAP standard licence), Lenis (MIT).

## Text
All company facts and wording come from tcrsampling.com: the about-us, services, service sub-pages, restaurant-and-bar-menus and contact pages, plus the home page. They were lightly shortened. See `research/NOTES.md`. The theme's placeholder pages (lorem ipsum, "architects", team, FAQ, pricing) were ignored. Fabric-type descriptions in the switcher are generic descriptions of the cloth, not claims about TCR.


## Upgrade (textile showcase)
- Jacquard pattern texture (assets/tex/jacquard_*) is generated procedurally by Hatch Dev; no third-party source.
- Cloth drape/ripple is a vertex shader in kit/cloth.js; swatches use the same CC0 ambientCG maps listed above.
- Photos in the flipbook, drape reveal and showcase are the client's own (tcrsampling.com), used for demo purposes only.
