# APEX Garage (supercar showcase): credits & licences

Demo concept by Hatch Dev, not affiliated with any manufacturer. Porsche, 911, Cayman, Pagani, Zonda, Ferrari, Monza, Lamborghini, Revuelto, McLaren and 570S are trademarks of their owners, used only to describe the cars.

## 3D models
All were modified for this site: rescaled, centred, paint and glass materials replaced at runtime, then compressed with gltf-transform (lightly simplified, Draco geometry, WebP textures at max 1024 px) to fit the 10 MB host limit.

| Car | Model | Author | Licence | Source we downloaded from | Flag |
|---|---|---|---|---|---|
| Porsche 911 Turbo (930) | “FREE 1975 Porsche 911 (930) Turbo” https://sketchfab.com/3d-models/free-1975-porsche-911-930-turbo-8568d9d14a994b9cae59499f0dbed21e | Lionsharp Studios | CC BY 4.0 (embedded in the GLB) | github.com/SebastianDanielFrenz/racing_game (unchanged Sketchfab export) | none |
| Porsche 718 Cayman GT4 RS | “2022 Porsche 718 Cayman GT4 RS” https://skfb.ly/prEsI | Ddiaz Design | FLAT·SIX mirror lists CC BY 4.0; Sketchfab API showed CC BY-NC-SA 4.0 (28 Nov 2026). Description says “based on a CSR2 3d model”. | /workspace/porsche-gt4rs (PorscheFanatics FLAT·SIX mirror) | ⚠️ treat as non-commercial |
| Pagani Zonda Cinque | “Pagani Zonda Cinque” https://sketchfab.com/3d-models/pagani-zonda-cinque-71a48cb9822a4289a90f29f644ee564e | Ajay Gawde | CC BY 4.0 (embedded in the GLB) | github.com/SebastianDanielFrenz/racing_game | low-poly (16k tris) with baked textures |
| Ferrari Monza SP1 | “Ferrari Monza SP1 2019 \| www.vecarz.com” https://sketchfab.com/3d-models/ferrari-monza-sp1-2019-wwwvecarzcom-deda5e18af58418bb4d39e077c4a9469 | vecarz | Download’s license.txt says CC BY 4.0; Sketchfab search now shows CC BY-ND 4.0. Re-upload of Ddiaz Design’s CC BY-NC-SA model, which is itself from CSR2. | github.com/PhucNg2k/Virtual-car-showroom | ⚠️ licence unclear: demo use only |
| Lamborghini Revuelto | “2024 Lamborghini Revuelto” https://skfb.ly/prv6Y | Ddiaz Design | CC BY 4.0 | github.com/supercar3d/supercar_3D_asssets | Ddiaz models are often game-derived |
| McLaren 570S Coupé | “2016 McLaren 570S Coupe” https://skfb.ly/prYpp | Ddiaz Design | CC BY 4.0 | github.com/supercar3d/supercar_3D_asssets | Ddiaz models are often game-derived |

## Engine recordings (Wikimedia Commons)
Trimmed into rev / high-rpm loop / idle clips, loudness-normalised, MP3. A small Web Audio synth layer adds continuous pitch while Rev is held.

| Used for | Commons file | Author | Licence |
|---|---|---|---|
| 911 Turbo (930) | Porsche 992 - engine and exhaust sound (YouTube PqvY5ONBjxw).opus | Mr.Alexandre (YouTube) | CC BY 3.0 (closest available 911 recording; not a 930) |
| Cayman GT4 RS | Porsche 911 GT3 RS (991) - engine and exhaust sound (YouTube otznJ2rBoks).opus | Automotion Media (YouTube) | CC BY 3.0 (closest: GT3 4.0 flat-six family) |
| Zonda Cinque | Pagani Zonda Roadster F.ogg | Edvvc | CC BY-SA 3.0 |
| Monza SP1 | Ferrari 812 Superfast - engine and exhaust sound (YouTube UbQ5e4z5WXc).opus | Hungarian Supercar Spotters (YouTube) | CC BY 3.0 (SP1 V12 is derived from the 812’s) |
| Revuelto | Lamborghini Aventador SVJ - engine and exhaust sound (YouTube zqv9zLtHsUM).opus | ePic eXhaust (YouTube) | CC BY 3.0 (closest V12) |
| 570S | McLaren 675LT - engine and exhaust sound (YouTube Uc0FP4UDuQ0).opus | DREAM CARS (YouTube) | CC BY 3.0 (same twin-turbo V8 family) |

The CC BY-SA 3.0 Zonda clip means the trimmed clip (audio/zonda-*.mp3) stays CC BY-SA 3.0.

## Other assets
- HDRI: “Studio Small 09”, Poly Haven, CC0 (downsampled to 768×384 .hdr).
- Fonts: Archivo, Inter, JetBrains Mono, SIL Open Font License (Google Fonts).
- Code libraries: three.js r170 (MIT), GSAP + ScrollTrigger (GSAP standard licence), Lenis (MIT).
- Liquid-reveal fluid solver: written by Hatch Dev for the LeadHunter demo, recoloured here.

## Specs sources (manufacturer press material)
- 911 Turbo 3.0 (1975): Porsche Newsroom data sheet “911 Turbo 3.0 Coupé” and porsche.com classic model page: 2,994 cc turbo flat-six, 260 PS, 0–100 5.5 s, 250 km/h.
- 718 Cayman GT4 RS: Porsche Newsroom, 17 Nov 2021: 500 PS at 8,400 rpm, 450 Nm, 0–100 3.4 s, 315 km/h, 9,000 rpm, Nordschleife 7:09.300.
- Zonda Cinque: pagani.com + Pagani press release: 7.3 L Mercedes-AMG V12, 678 CV, 780 Nm, 0–100 3.4 s, 0–200 9.6 s, dry 1,210 kg, 5 built.
- Monza SP1: ferrari.com: 6,496 cc 65° V12, 810 cv at 8,500 rpm, 719 Nm at 7,000 rpm, 0–100 2.9 s, 0–200 7.9 s, >300 km/h.
- Revuelto: lamborghini.com: 6.5 L V12 + three electric motors, 1,015 CV, 0–100 2.5 s, >350 km/h.
- 570S Coupé: mclaren.com: 3.8 L twin-turbo V8, 570 PS, 600 Nm, 0–100 3.2 s, 328 km/h.
