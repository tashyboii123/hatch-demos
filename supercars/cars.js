/* Car data. Specs: only manufacturer-published figures (sources in CREDITS.md). */
export const CARS = [
  {
    id: 'p911', make: 'Porsche', name: '911 Turbo (930)', word: '911', year: 'Turbo 3.0 · 1975',
    model: 'models/p911.glb', paint: 0x1f4fae, rotY: 0, len: 4.29,
    method: 'Complementary', field: '#0a1226', ink: '#e9eef7', accent: '#ffb21a',
    desc: 'The original 911 Turbo. A turbocharged flat-six, wide hips and a whale-tail spoiler turned the 911 into a supercar in 1975.',
    specs: [['Engine', '3.0 L turbo flat-six'], ['Power', '260 PS · 191 kW'], ['0–100 km/h', '5.5 s'], ['Top speed', '250 km/h']],
    engine: { cyl: 6, idle: 900, red: 7000 },
    sound: { id: 'p911', label: 'Porsche 911 (992) recording, closest available 911 flat-six' }
  },
  {
    id: 'gt4rs', make: 'Porsche', name: '718 Cayman GT4 RS', word: 'GT4 RS', year: '982 · 2021',
    model: 'models/gt4rs.glb', paint: 0x3a9a4c, rotY: Math.PI, len: 4.48,
    method: 'Split-complementary', field: '#08150f', ink: '#eaf1ea', accent: '#ff5c8a',
    desc: 'The flagship of the 718 family. A free-revving 4.0-litre flat-six from the 911 GT3 sits behind the seats, screaming to 9,000 rpm.',
    specs: [['Engine', '4.0 L naturally aspirated flat-six'], ['Power', '500 PS at 8,400 rpm'], ['Torque', '450 Nm'], ['0–100 km/h', '3.4 s'], ['Top speed', '315 km/h'], ['Nordschleife', '7:09.300']],
    engine: { cyl: 6, idle: 950, red: 9000 },
    sound: { id: 'gt4rs', label: 'Porsche 911 GT3 RS (991) recording, closest match to the GT4 RS 4.0 flat-six' }
  },
  {
    id: 'zonda', make: 'Pagani', name: 'Zonda Cinque', word: 'Zonda', year: '2009 · 5 built',
    model: 'models/zonda.glb', paint: null, rotY: 0, len: 4.4,
    method: 'Accent pop', field: '#0d0d0f', ink: '#efe8dc', accent: '#e8c35a',
    desc: 'Built for five owners as the most extreme road-legal Zonda. Carbon-titanium chassis, a Mercedes-AMG V12 and a six-speed sequential gearbox.',
    specs: [['Engine', '7.3 L Mercedes-AMG V12'], ['Power', '678 CV'], ['Torque', '780 Nm'], ['0–100 km/h', '3.4 s'], ['0–200 km/h', '9.6 s'], ['Dry weight', '1,210 kg']],
    engine: { cyl: 12, idle: 850, red: 7500 },
    sound: { id: 'zonda', label: 'Pagani Zonda Roadster F recording' }
  },
  {
    id: 'sp1', make: 'Ferrari', name: 'Monza SP1', word: 'SP1', year: 'Icona · 2018',
    model: 'models/sp1.glb', paint: 0xa30d16, rotY: 0, len: 4.66,
    method: 'Split-complementary', field: '#170608', ink: '#f5ece0', accent: '#2fe0c9',
    desc: 'A single-seat barchetta inspired by 1950s racers, and the first of Ferrari\u2019s Icona series. Its V12 is derived from the 812 Superfast.',
    specs: [['Engine', '6.5 L V12 · 65°'], ['Power', '810 cv at 8,500 rpm'], ['Torque', '719 Nm at 7,000 rpm'], ['0–100 km/h', '2.9 s'], ['0–200 km/h', '7.9 s'], ['Top speed', '> 300 km/h']],
    engine: { cyl: 12, idle: 900, red: 8900 },
    sound: { id: 'sp1', label: 'Ferrari 812 Superfast recording, closest match (the SP1 V12 is derived from it)' }
  },
  {
    id: 'revuelto', make: 'Lamborghini', name: 'Revuelto', word: 'Revuelto', year: 'HPEV · 2023',
    model: 'models/revuelto.glb', paint: 0xff4d00, rotY: 0, len: 4.95,
    method: 'Complementary', field: '#061a21', ink: '#e8f2f1', accent: '#ff6a1f',
    desc: 'Lamborghini\u2019s first V12 plug-in hybrid. A naturally aspirated 6.5-litre V12 works with three electric motors for 1,015 CV in total.',
    specs: [['Engine', '6.5 L V12 + 3 electric motors'], ['Power', '1,015 CV combined'], ['0–100 km/h', '2.5 s'], ['Top speed', '> 350 km/h']],
    engine: { cyl: 12, idle: 950, red: 9500 },
    sound: { id: 'revuelto', label: 'Lamborghini Aventador SVJ recording, closest V12 match' }
  },
  {
    id: 'm570s', make: 'McLaren', name: '570S Coupé', word: '570S', year: 'Sports Series · 2015',
    model: 'models/m570s.glb', paint: 0xf2c200, rotY: 0, len: 4.53,
    method: 'Triadic', field: '#150c26', ink: '#f1ecf8', accent: '#f5cc00',
    desc: 'A carbon-tubbed McLaren with a 3.8-litre twin-turbo V8 behind the cabin and dihedral doors.',
    specs: [['Engine', '3.8 L twin-turbo V8'], ['Power', '570 PS'], ['Torque', '600 Nm'], ['0–100 km/h', '3.2 s'], ['Top speed', '328 km/h']],
    engine: { cyl: 8, idle: 900, red: 8500 },
    sound: { id: 'm570s', label: 'McLaren 675LT recording, closest match (same twin-turbo V8 family)' }
  }
];
