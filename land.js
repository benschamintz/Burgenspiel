// Landschaften: Höhenform, Hauptweg, Wasserstand und Bewuchs je Ort. Ohne Grafik, läuft in Node.
// x nach Osten, z nach Süden, d = Abstand zur Burg, r(x, z, Oktaven) = Rauschen 0…1.
const { sin, cos, abs, max, min, floor, hypot, PI } = Math;
const klemm = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, stufe = (a, b, v) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const um = (a, d) => [sin(a * PI / 180) * d, -cos(a * PI / 180) * d];

// Gebirge mit scharfen Graten: Oktaven aus umgeklapptem Rauschen, die feinen sitzen nur auf den groben
function grate(x, z, r) {
  let u = x + (r(x * 0.012 + 11, z * 0.012 + 3, 2) - 0.5) * 70, v = z + (r(x * 0.012 + 51, z * 0.012 + 23, 2) - 0.5) * 70, s = 0, a = 1, g = 1; u *= 0.0125; v *= 0.0125;
  for (let i = 0; i < 4; i++) { let n = 1 - abs(r(u + i * 19, v + i * 7, 1) * 2 - 1); n *= n * g; g = klemm(n * 2.2, 0, 1); s += n * a; a *= 0.5; u *= 2.13; v *= 2.13; } return s / 1.7;
}
// Schichtfels: Stufen mit steilen Wänden, dazwischen schmale Absätze, jede Schicht leicht verworfen
function schichten(y, x, z, r, S = 8) { const kipp = (r(x * 0.008 + 90, z * 0.008 + 14, 2) - 0.5) * 9, q = (y + kipp) / S, f = q - floor(q), steil = 0.1 + r(x * 0.03 + 70, z * 0.03) * 0.75; return S * (floor(q) + stufe(0.5 - steil * 0.5, 0.5 + steil * 0.5, f)) - kipp + r(x * 0.12, z * 0.12, 2) * 1.6 + r(x * 0.31 + 5, z * 0.31, 1) * 0.7; }
function kessel(x, z, d, r) {
  let y = 5 + r(x * 0.02, z * 0.02) * 12 + stufe(70, 125, d) * (6 + grate(x, z, r) * 44) * (0.45 + r(x * 0.009 + 3, z * 0.009) * 1.1); y = schichten(y, x, z, r);
  if (d < 168) return y; const ex = x / d, ez = z / d, wucht = stufe(0.3, 0.72, r(ex * 2.1 + 7, ez * 2.1 + 3, 2)), fuss = 172 + r(ex * 5 + 40, ez * 5 + 9, 2) * 34;      // Bergkranz mit Gipfeln, Scharten und offenen Tälern
  const berg = stufe(fuss, fuss + 95, d) * (16 + wucht * 118) * (0.3 + grate(x * 0.62 + 300, z * 0.62, r) * 1.15); return (berg > 3 ? schichten(y + berg, x, z, r, 11) : y + berg) + stufe(330, 700, d) * grate(x * 0.3 + 90, z * 0.3, r) * 170;
}
const RINGE = a => 99 + sin(a * 0.052) * 6 + sin(a * 0.123 + 1) * 4, ringweg = (von = 0, bis = 360) => { const l = []; for (let a = von; a < bis; a += 2) l.push(um(a, RINGE(a))); return l; };
const strom = x => 70 + sin(x * 0.018) * 7 + sin(x * 0.043 + 1) * 3, UFER = 17;            // Mitte und halbe Breite des Flusses
const klamm = x => sin(x * 0.021 + 1) * 11 * stufe(35, 110, abs(x + 5));                        // Achse der Schlucht

// Einzelne Felsnadeln: steiler, zerfurchter Kegel
const nadel = (x, z, r, X, Z, R, H) => { const d = hypot(x - X, z - Z) / R + (r(x * 0.035 + X, z * 0.035, 3) - 0.5) * 0.34; return d > 1 ? 0 : H * 0.74 * (1 - d) ** 1.55 * (0.86 + r(x * 0.11, z * 0.11 + X, 2) * 0.28); };
const GIPFEL = [[-18, -262, 130, 330], [34, -282, 100, 250], [-66, -250, 88, 225], [92, -240, 92, 190], [-128, -214, 80, 150], [150, -196, 86, 160], [-196, -160, 90, 150], [204, -110, 80, 135], [10, -196, 62, 96], [-232, -60, 90, 130], [248, 0, 90, 130]];

export const LAND = {
  // Lektion 1: grüne Hügel über dem Meer, helle Kalkklippen im Osten
  wiesen: {
    hoehe(x, z, d, r) {
      const huegel = 8 + r(x * 0.014, z * 0.014) * 24 + stufe(150, 420, d) * grate(x * 0.5, z * 0.5, r) * 60, klippe = stufe(0, 9, (x - 58) * 0.9 - z * 0.42 - 16 + (r(x * 0.03 + 5, z * 0.03, 3) - 0.5) * 46);
      const y = huegel + klippe * (30 + r(x * 0.02 + 40, z * 0.02) * 26), see = stufe(-128, -190, x * 0.95 - z * 0.12 + (r(x * 0.012 + 80, z * 0.012, 3) - 0.5) * 60); return mix(klippe > 0.02 ? schichten(y, x, z, r, 13) : y, -8, see);
    },
    weg: () => { const l = []; for (let a = 236; a > 124; a -= 2) l.push(um(a, RINGE(a))); return l; }, tief: 11, hoch: 17, sektor: [30, 17],
    wasser: 5, schnee: 999, wiese: 0.97, nebel: -0.2, bewuchs: { laub: 330, busch: 900, halm: 1100, fels: 210, heu: 6, schilf: 60 }, dicht: 0.5,
  },
  // Lektion 2: verschneites Hochtal bei Nacht, dahinter Felsnadeln unter einem hellen Stern
  firn: {
    hoehe(x, z, d, r) { let y = 13 + r(x * 0.018, z * 0.018) * 15 + stufe(90, 200, d) * grate(x, z, r) * 34; const g = stufe(0.62, 0.8, grate(x * 1.5 + 40, z * 1.5, r)) * 9 * stufe(80, 125, d); y += g; y = mix(y, 22 + (-34 - z) * 0.46 + r(x * 0.03, z * 0.03, 2) * 7, stufe(-32, -62, z) * stufe(-176, -140, z) * stufe(190, 120, abs(x)));      /* glattes Schneefeld hinter den Malen, davor heben sie sich ab */ let n = 0; for (const p of GIPFEL) n = max(n, nadel(x, z, r, ...p)); return n > 2 ? schichten(y + n, x, z, r, 7) : y; },
    weg: () => { const l = []; for (let a = 276; a > 104; a -= 2) l.push(um(a, RINGE(a))); return l; }, tief: 14, hoch: 26,
    schnee: 6, wiese: 0.1, nebel: 0.05, bewuchs: { fels: 640, zacke: 60, tanne: 90, toter: 60 }, dicht: 0.56,
  },
  alpen: { hoehe: kessel, weg: () => ringweg(), rund: true, schnee: 58, wiese: 0.75, nebel: 0, bewuchs: { tanne: 1150, busch: 260, fels: 420, zacke: 46, halm: 500, stumpf: 50, huette: 9, marterl: 8 }, dicht: 0.47 },
  moor: { hoehe: (x, z, d, r) => { const y = kessel(x, z, d, r); return y - stufe(0.52, 0.68, r(x * 0.022 + 60, z * 0.022 + 9)) * stufe(30, 12, y) * 7; }, weg: () => ringweg(), rund: true, wasser: 7.5, schnee: 999, wiese: 0.85, nebel: 0.25, bewuchs: { toter: 420, tanne: 330, schilf: 620, fels: 300, zacke: 40, grab: 150, halm: 520, saeule: 34, ruine: 11, busch: 160 }, dicht: 0.42 },
  // Aschenkessel: Basalt, Lavaseen, am Horizont ein rauchender Vulkan
  asche: { hoehe: (x, z, d, r) => { const y = kessel(x, z, d, r), v = hypot(x + 330, z + 420), kegel = 260 * max(0, 1 - v / 330) ** 1.5; return y - stufe(0.5, 0.62, r(x * 0.017 + 33, z * 0.017 + 71)) * stufe(44, 18, y) * stufe(58, 78, d) * 16 + (v < 60 ? min(kegel, 170 - (60 - v) * 0.5) : kegel); }, weg: () => ringweg(), rund: true, wasser: 10, lava: 1, schnee: 999, wiese: 0.35, nebel: 0.15, bewuchs: { toter: 330, fels: 760, zacke: 170, stumpf: 190, busch: 90, saeule: 26, ruine: 9, halm: 200, marterl: 4 }, dicht: 0.5 },
  see: { hoehe: kessel, weg: () => ringweg(), rund: true, wasser: 10, schnee: 74, wiese: 0.7, nebel: 0.1, bewuchs: { tanne: 820, laub: 230, busch: 300, fels: 480, zacke: 70, halm: 520, schilf: 260, boot: 9, huette: 10 }, dicht: 0.47 },
  // Breiter Strom vor der Burg, dahinter Steilwände: Beschuss nur vom Südufer
  fluss: {
    hoehe(x, z, d, r) {
      const s = z - strom(x), b = UFER + (r(x * 0.05, 3, 2) - 0.5) * 7; let y;
      if (s > 0) y = 3 + stufe(b - 9, b + 5, s) * 11 + stufe(b + 6, b + 70, s) * (r(x * 0.018, z * 0.018) * 15 + grate(x, z, r) * 17) + min(70, max(0, s - 95) ** 1.1 * (0.12 + grate(x + 70, z, r) * 0.7));
      else y = 3 + stufe(b - 7, b + 3, -s) * 13 + stufe(b + 4, b + 40, -s) * (16 + grate(x, z, r) * 26) + stufe(20, 110, -z) * (26 + grate(x + 40, z + 9, r) * 62) + stufe(60, 130, abs(x)) * stufe(b, b + 34, -s) * 22;
      return abs(s) < b - 6 ? y : schichten(y, x, z, r, s > 0 ? 6 : 9);
    },
    weg: () => { const l = []; for (let x = 158; x > -160; x -= 3.5) l.push([x, strom(x) + 41 + sin(x * 0.05) * 3]); return l; }, tief: 14, hoch: 19,
    wasser: 11, stroemung: 1, schnee: 104, wiese: 0.95, nebel: -0.1, bewuchs: { laub: 520, pappel: 150, tanne: 240, busch: 420, schilf: 700, halm: 900, fels: 300, zacke: 26, haus: 26, zaun: 60, boot: 14, heu: 26, muehle: 3 }, dicht: 0.44,
  },
  // Letzter Ausläufer einer Bergkette, ringsum flaches Land mit Feldern und Dörfern
  ebene: {
    hoehe(x, z, d, r) {
      const grat = sin(z * 0.017 + 0.6) * 22 * stufe(40, 130, -z), q = abs(x - grat) + (r(x * 0.03, z * 0.03, 2) - 0.5) * 16, lang = stufe(-16, -42, z), hoch = 62 + stufe(50, 240, -z) * 62 + grate(x, z, r) * 34, breit = 20 + stufe(18, 62, -z) * 40 + stufe(60, 260, -z) * 60;      // der Kamm wächst bis an die Rückwand der Burg
      const huegel = 9 + r(x * 0.011 + 6, z * 0.011) * 9 + stufe(0.63, 0.8, r(x * 0.017 + 31, z * 0.017)) * 11, fern = stufe(330, 900, d) * grate(x * 0.3, z * 0.3, r) * 46, berg = lang * hoch * stufe(1, 0.12, q / breit) ** 1.15;
      return berg > 4 ? schichten(huegel + berg, x, z, r, 9) + fern : huegel + r(x * 0.1, z * 0.1, 2) * 1.2 + berg + fern;
    },
    weg: () => ringweg(62, 300), tief: 10, hoch: 20, felder: 1, schnee: 96, wiese: 1, nebel: -0.2,
    bewuchs: { halm: 1500, busch: 330, laub: 330, pappel: 210, tanne: 190, haus: 58, scheune: 14, muehle: 6, heu: 120, zaun: 190, garbe: 150, fels: 230, zacke: 22, kapelle: 2, marterl: 14, schober: 16 }, dicht: 0.55,
  },
  // Enge Klamm, die Burg sperrt sie wie ein Damm: Beschuss nur von Westen, vom Grund oder von den Felsbändern
  schlucht: {
    hoehe(x, z, d, r) {
      const w = abs(z - klamm(x)), h = 37 + (r(x * 0.035 + 4, z > 0 ? 2 : 40, 3) - 0.5) * 17 + stufe(95, 165, -x) * 9, g = 11 + r(x * 0.04, z * 0.04) * 4 + stufe(30, 90, x) * 15, rau = grate(x, z, r);
      if (w < 9) return mix(4, g, stufe(3.5, 9, w)); const wand = stufe(h, h + 9, w) * 27 + stufe(h + 15, h + 25, w) * 24 + stufe(h + 34, h + 50, w) * (22 + rau * 24) + stufe(h + 60, h + 150, w) * rau * 40;
      return wand < 1 ? g + rau * 2 : schichten(g + wand, x, z, r, 10);
    },
    weg: () => { const l = []; for (let x = -172; x < -66; x += 3) l.push([x, klamm(x) + 19 + sin(x * 0.08) * 2]); return l; }, tief: 12, hoch: 17, sektor: [11, 6],
    wasser: 8.5, stroemung: 2, schnee: 88, wiese: 0.55, nebel: 0.2, bewuchs: { tanne: 780, toter: 110, busch: 420, fels: 780, zacke: 95, halm: 420, saeule: 12, ruine: 6, stumpf: 60, marterl: 9 }, dicht: 0.45,
  },
};
