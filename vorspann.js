// Vorspann: Die Geschichte spielt an der Burg (Licht auf der Brücke, Fenster, wachsende Türme), dann schwenkt die Kamera einmal zum Ritter.
// Drei Ebenen bewegen sich beim Schwenk verschieden schnell: Ferne, Burgberg, Wiese. Alles bleibt im Pixelraster des Bildes.
// Aufbau von bilder/vorspann.png, 384 breit: 512 Grundbild ohne Blumen, 182 Wiese ohne Ritter, 182 Wiese mit Blumen,
// 512 Maske (rot: Himmel/Gras, grün: Blume, blau: Ebene), 80 Himmel (192 breit, halbe Auflösung), 330 Ferne ohne Burg, 200 Burgberg unter der Wiese
const B = 384, H = 512, WH = 182, W0 = H - WH, HB = 192, HH = 80, FH = 330, U0 = 250, UH = 200, TAKT = 1 / 12, { sin, cos, round, max, min, floor, ceil, abs, tanh, hypot, exp } = Math, klemm = (v, a = 0, b = 1) => max(a, min(b, v)), weich = t => t * t * t * (t * (6 * t - 15) + 10), wurf = n => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
export const ZEILEN = [
  'Sieben Burgen standen in diesem Land, und ihre Herren hielten Frieden.',
  'Dann kamen die Magier, jeder allein, über die letzte Brücke.',
  'Sie legten ihre Herzen in die Mauern, und in den Fenstern brannte ein fremdes Licht.',
  'Seitdem wächst der Stein. Burgherren und Bewohner bauen bei Tag und bei Nacht, ohne Hunger, ohne Schlaf.',
  'Wer eine Burg niederreißt, sieht sie größer wieder aufstehen.',
  'Einer hört hin, bis er weiß, wo die Herzen schlagen. Dann steht er auf und lädt seine Kanone.',
];
const DAUER = [7.5, 9, 8.5, 12, 9], SCHWENK = 5.2, ADRESSE = new URL('bilder/vorspann.png', import.meta.url).href;
// Als Datei geholt, damit die Pixel auch dort lesbar sind, wo die Seite in einem abgeschotteten Rahmen läuft
async function hole() { const b = new Image(); try { b.src = URL.createObjectURL(await (await fetch(ADRESSE)).blob()); await b.decode(); } catch { b.crossOrigin = 'anonymous'; b.src = ADRESSE; await b.decode(); } return b; }

// ---- Was an der Burg geschieht (Maße in Bildpunkten) ------------------------------------------------------------
const HAUPT = [218, 14, 49, 192], ECK = [317, 114, 22, 90];                      // Ausschnitte, aus denen die neuen Türme bestehen
const TUERME = [      // q Ausschnitt, x und Spitze am Ziel, fuss: ab hier verdeckt, von–bis im Bauverlauf
  { q: HAUPT, x: 277, y: 50, fuss: 214, von: 0, bis: 0.72, spiegel: true }, { q: ECK, x: 196, y: 112, fuss: 222, von: 0.14, bis: 0.82, spiegel: true },
  { q: ECK, x: 337, y: 92, fuss: 226, von: 0.3, bis: 0.92 }, { q: ECK, x: 171, y: 158, fuss: 240, von: 0.44, bis: 1, spiegel: true },
];
const MEHR = 24, HEBER = [{ x: 216, x2: 268, y: 97, hub: 10, von: 0.05, bis: 0.6, muster: 104 }, { x: 316, x2: 338, y: 149, hub: 16, von: 0.25, bis: 0.85, muster: 152 }];      // vorhandene Türme bekommen ein Stockwerk dazu
const FENSTER = [[234, 106, 2, 8], [234, 124, 2, 12], [250, 104, 2, 6], [258, 104, 2, 6], [250, 122, 2, 6], [258, 122, 2, 6], [252, 140, 2, 6], [236, 58, 2, 6], [246, 66, 2, 6], [228, 76, 2, 4], [238, 76, 2, 4], [326, 152, 2, 6], [326, 170, 2, 6], [208, 166, 2, 4], [190, 192, 2, 4]];
const TURMFENSTER = new Map([[HAUPT, [[32, 90, 2, 6], [40, 90, 2, 6], [16, 92, 2, 8], [16, 112, 2, 10], [34, 112, 2, 6], [18, 46, 2, 6], [28, 58, 2, 6]]], [ECK, [[9, 38, 2, 6], [9, 56, 2, 6]]]]);
const DORF = [[230, 188], [229, 212], [243, 208], [266, 211], [256, 223], [280, 218], [290, 226], [272, 240], [224, 220], [302, 236], [212, 276], [172, 284], [200, 283], [226, 268], [252, 260]];
const WEG = [[372, 214, 0], [350, 192, 0.2], [338, 176, 0.3], [326, 156, 0.4], [316, 155, 0.46], [280, 155, 0.86], [262, 152, 1]], RUNE = [122, 238, 226], VIOLETT = [186, 118, 255], GLUT = [255, 196, 92];
const wegpunkt = t => { let i = 0; while (i < WEG.length - 2 && t > WEG[i + 1][2]) i++; const a = WEG[i], b = WEG[i + 1], k = klemm((t - a[2]) / (b[2] - a[2])); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
// Gebaut wird im Takt der Hämmer: kurzer Ruck, dann Pause
const ruck = (p, n = 6) => { const k = klemm(p) * n, f = k - floor(k); return p >= 1 ? 1 : (floor(k) + (f < 0.45 ? weich(f / 0.45) : 1)) / n; };
export const neueBuehne = fertig => ({ licht: fertig ? 1 : 0, fenster: fertig ? 1 : 0, bau: fertig ? 1 : 0, sturz: fertig ? 1 : 0, schlag: 0 });
// Der Reihe nach: Licht, Fenster, Bau. Wer vorklickt, sieht den Rest schneller.
export function buehneTakt(E, i, dt, klang = () => {}) {
  if (i >= 1 && E.licht < 1) { if (!E.licht) klang('lernen'); E.licht = min(1, E.licht + dt / 7.5 * (i > 1 ? 5 : 1)); if (E.licht >= 1) klang('geladen'); }
  if (i >= 2 && E.licht >= 1) { if (!E.fenster) klang('glut'); E.fenster = min(1, E.fenster + dt / 5.5 * (i > 2 ? 4 : 1)); }
  if (i >= 3 && E.fenster > 0.85) { E.bau = min(1, E.bau + dt / 11 * (i > 4 ? 3 : 1)); const s = floor(E.bau * 9); if (s !== E.schlag && E.bau < 1) { E.schlag = s; klang(s % 3 ? 'boden' : 'knarren'); } }
  if (i >= 4 && E.bau >= 1 && E.sturz < 1) { if (!E.sturz) klang('einsturz'); const v = E.sturz; E.sturz = min(1, v + dt / 7.5 * (i > 4 ? 2 : 1)); if (floor(v * 6) !== floor(E.sturz * 6) && E.sturz > 0.4) klang('boden'); }
}

let D = null;
export async function lade() {
  if (D) return D; const b = await hole(), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0);
  let o = 0; const t = (h, w = B) => { const q = new Uint32Array(x.getImageData(0, o, w, h).data.buffer); o += h; return q; }, grund = t(H), boden = t(WH), voll = t(WH), maske = t(H), himmel = t(HH, HB), fern = t(FH), unten = t(UH), gras = [], luft = [], blumen = new Map(), burg = new Uint32Array(B * H), nah = new Uint32Array(B * H), berge = new Uint32Array(B * H);
  for (let i = 0; i < B * H; i++) {
    const m = maske[i], a = m & 255, id = m >> 8 & 255, e = m >> 16 & 255, y = floor(i / B); if (a > 60 && a < 140) gras.push(i); if (e === 1) burg[i] = grund[i]; else if (e === 2) { nah[i] = grund[i]; if (y >= U0 && y < U0 + UH) burg[i] = unten[i - U0 * B]; }
    if (y < FH) { if ((fern[i] & 0xffffff) === 0xff00ff) { if (!(i % 2) && !(y % 2)) luft.push(i); } else berge[i] = fern[i]; }
    if (id) { if (!blumen.has(id)) blumen.set(id, { x: 0, y: 0, p: [] }); const q = blumen.get(id); q.p.push(i); q.x += i % B; q.y = max(q.y, y); }
  }
  for (const q of blumen.values()) q.x /= q.p.length;
  // Neue Türme: Ausschnitt der Burg, etwas in den Dunst gerückt
  const tuerme = TUERME.map(T => { const [sx, sy, w, h] = T.q, p = new Uint32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const f = (maske[(sy + j) * B + sx + i] >> 16 & 255) === 1 ? burg[(sy + j) * B + sx + i] : 0; if (f) p[j * w + (T.spiegel ? w - 1 - i : i)] = mische(f, [96, 108, 122], 0.16); } return { ...T, w, h, p, f: TURMFENSTER.get(T.q).map(([a, b, c, d]) => [T.spiegel ? w - a - c : a, b, c, d]) }; });
  return D = { grund, boden, voll, himmel, burg, nah, berge, tuerme, gras: Int32Array.from(gras), luft: Int32Array.from(luft), blumen: [...blumen.values()], farben: [...new Set(himmel)].map(f => [f & 255, f >> 8 & 255, f >> 16 & 255, f]), dicht: new Map() };
}
const mische = (f, z, k) => (255 << 24 | round((f >> 16 & 255) * (1 - k) + z[2] * k) << 16 | round((f >> 8 & 255) * (1 - k) + z[1] * k) << 8 | round((f & 255) * (1 - k) + z[0] * k)) >>> 0;
// nächste Himmelsfarbe, damit beim Überblenden keine neuen Töne entstehen
function rast(d, r, g, b) { const k = (r >> 2) << 12 | (g >> 2) << 6 | b >> 2; let f = d.dicht.get(k); if (f === undefined) { let n = 1e9; for (const q of d.farben) { const e = (q[0] - r) ** 2 + (q[1] - g) ** 2 * 1.5 + (q[2] - b) ** 2; if (e < n) { n = e; f = q[3]; } } d.dicht.set(k, f); } return f; }
const boe = (x, y, t) => { const a = sin(x * 0.021 - t * 1.25 + y * 0.011), b = sin(x * 0.055 - t * 2.3 + y * 0.03); return max(0, a * 0.75 + 0.35) + b * 0.35; };      // Böen ziehen von links über die Wiese

// Ferne: Wolken ziehen links nach links oben, rechts nach rechts oben. Zwei versetzte Durchläufe lösen sich ab, so zieht der Himmel endlos.
export function maleFerne(d, aus, t) {
  aus.set(d.berge); const T = 26, weg = 19, u = t / T % 1, v = (t / T + 0.5) % 1, g = 1 - abs(u * 2 - 1), k = g * g * (3 - 2 * g);
  for (const i of d.luft) {
    const x = (i % B) / 2, y = floor(i / B) / 2, s = tanh((x - 100) / 34), vx = s * weg, vy = -(0.25 + 0.4 * abs(s)) * weg, q = p => { const a = max(0, min(HB - 1, round(x - vx * (p - 0.5)))), b = max(0, min(HH - 1, round(y - vy * (p - 0.5)))); return d.himmel[b * HB + a]; }, m = q(u), n = q(v), w = (a, b) => (a & 255) * k + (b & 255) * (1 - k), f = m === n ? m : rast(d, w(m, n), w(m >> 8, n >> 8), w(m >> 16, n >> 16));
    for (const j of [i, i + 1, i + B, i + B + 1]) if (!aus[j]) aus[j] = f;
  }
}
// Wiese: jede Zeile neigt sich mit der Böe, vorn stärker. Blumen wippen als Ganzes.
export function maleWiese(d, aus, t) {
  aus.set(d.nah); for (const i of d.gras) { const x = i % B, y = floor(i / B), n = (y - W0) / WH, s = round(boe(x, y, t) * n * 1.7); aus[i] = d.boden[(y - W0) * B + max(0, min(B - 1, x - s))]; }
  for (const q of d.blumen) { const n = (q.y - W0) / WH, w = boe(q.x, q.y, t) * n, sx = round(w * 3), sy = w * 3 > 2.2 ? 1 : 0; for (const i of q.p) { const x = i % B + sx, y = floor(i / B) + sy; if (x >= 0 && x < B && y < H) aus[y * B + x] = d.voll[i - W0 * B]; } }
}
// Burgberg mit allem, was dort geschieht. E = Bühne (licht, fenster, bau je 0…1)
export function maleBurg(d, aus, t, E) {
  aus.fill(0); const setze = (x, y, f) => { x = round(x); y = round(y); if (x >= 0 && x < B && y >= 0 && y < H) aus[y * B + x] = f; };
  // Leuchten: über Mauerwerk hellt es auf, vor dem Himmel ist es ein gerasterter Schein
  const schein = (cx, cy, r, z, k, frei = true) => { for (let y = floor(cy - r); y <= cy + r; y++) for (let x = floor(cx - r); x <= cx + r; x++) { if (x < 0 || x >= B || y < 0 || y >= H) continue; const l = hypot(x - cx, y - cy) / r; if (l >= 1) continue; const a = (1 - l) ** 1.6 * k, i = y * B + x, s = ((x & 1) * 2 + (y & 1) * 3 & 3) / 4 * 0.1, q = min(0.95, max(0, floor((a + s) * 7) / 7)); if (q <= 0) continue; if (aus[i] >>> 24 === 255) aus[i] = mische(aus[i], z, q); else if (frei) aus[i] = (max(aus[i] >>> 24, round(q * 215)) << 24 | z[2] << 16 | z[1] << 8 | z[0]) >>> 0; } };
  const hub = HEBER.map(h => round(h.hub * ruck((E.bau - h.von) / (h.bis - h.von), 4))), pulst = 0.8 + 0.2 * sin(t * 2.6), lichter = [];
  // neue Türme hinter dem Berg
  for (const [n, T] of d.tuerme.entries()) {
    const p = ruck((E.bau - T.von) / (T.bis - T.von)); if (p <= 0) continue; // Der große Turm stürzt zum fünften Satz ein und steht höher wieder auf
    const st = n ? 0 : E.sturz, faellt = st > 0 && st < 0.3, tief = T.fuss - T.y + 4, oben = !st ? T.y + round(tief * (1 - p)) : faellt ? T.y + round(tief * (st / 0.3) ** 2) : T.y - MEHR + round((tief + MEHR) * (1 - ruck((st - 0.36) / 0.6, 7)));
    for (let y = max(0, oben); y < T.fuss; y++) { const j = y - oben, z = j < T.h ? j : T.h - 24 + (j - T.h) % 24; for (let i = 0; i < T.w; i++) { const f = T.p[z * T.w + i]; if (f && !(faellt && j < wurf(floor(i / 3)) * st * 190)) setze(T.x + i + (faellt ? round(sin(y * 0.3 + t * 40) * 0.8) : 0), y, f); } }
    for (const [a, b, w, h] of T.f) if (!faellt && oben + b + h < T.fuss - 6) lichter.push([T.x + a, oben + b, w, h, 1, (a + n) % 3 === 1 ? VIOLETT : RUNE]);
  }
  for (const [x, y, w, h, k, z] of lichter) male(x, y, w, h, z, k * E.fenster);
  // Bestand, angehobene Turmteile und das eingeschobene Stockwerk
  for (let i = 0; i < d.burg.length; i++) { const f = d.burg[i]; if (!f) continue; const x = i % B, y = floor(i / B); let z = y; for (let n = 0; n < HEBER.length; n++) { const h = HEBER[n]; if (hub[n] && x >= h.x && x < h.x2 && y < h.y) z -= hub[n]; } if (z >= 0) aus[z * B + x] = f; }
  HEBER.forEach((h, n) => { for (let j = 0; j < hub[n]; j++) for (let x = h.x; x < h.x2; x++) { const f = d.burg[(h.muster + j % 12) * B + x]; aus[(h.y - hub[n] + j) * B + x] = f && d.burg[(h.y - 1) * B + x] ? f : 0; } });
  function male(x, y, w, h, z, k) { if (k <= 0.02) return; const c = [0, 1, 2].map(i => min(255, z[i] + 60)); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = round(y + j) * B + round(x + i); if (aus[q]) aus[q] = mische(aus[q], j < h * 0.6 ? c : z, min(1, k * (0.75 + pulst * 0.25))); } schein(x + w / 2 - 0.5, y + h / 2, 5 + h * 0.6, z, 0.42 * k * pulst, false); }
  // Dorf und Fenster: erst Kerzenlicht, dann das fremde Leuchten von unten nach oben
  DORF.forEach(([x, y], n) => { const f = sin(t * 7 + n * 2.1) * 0.12 + 0.88, an = klemm(E.fenster * 2.2 - wurf(n)), z = GLUT.map((c, i) => c * (1 - an) + RUNE[i] * an); male(x, y, 2, 2, z, f); });
  FENSTER.forEach(([x, y, w, h], n) => { let o = 0; HEBER.forEach((q, i) => { if (x >= q.x && x < q.x2 && y < q.y) o = hub[i]; }); const an = klemm(E.fenster * 1.5 - (205 - y) / 190 * 0.5) ** 0.7, alt = n % 3 ? 0 : 0.7 * (1 - klemm(E.licht * 1.4 - 0.4)); if (alt > 0.02 && an < 0.1) male(x, y - o, w, h, GLUT, alt * (0.85 + 0.15 * sin(t * 8 + n))); male(x, y - o, w, h, n % 4 === 2 ? VIOLETT : RUNE, an); });
  if (E.fenster > 0.7) { const k = (E.fenster - 0.7) / 0.3; schein(239, 16 - hub[0], 17 + pulst * 3, RUNE, 0.5 * k * pulst); setze(239, 13 - hub[0], 0xffffffff); }
  // Der Magier: ein schimmerndes Licht wandert über die Brücke in den Turm
  if (E.licht > 0 && E.licht < 1) {
    const [x, y0] = wegpunkt(E.licht), y = y0 + sin(t * 5) * 0.8, an = klemm(E.licht / 0.08) * (1 - klemm((E.licht - 0.93) / 0.07)), hinter = x > 317 && x < 338; if (hinter) { male(326, 152, 2, 6, RUNE, an); schein(x, y, 9, RUNE, 0.3, true); } else {
      for (let n = 0; n < 16; n++) { const a = (t * 0.9 + n / 16) % 1, [sx, sy] = wegpunkt(max(0, E.licht - a * 0.13)); if (sx > 317 && sx < 338) continue; const px = sx + (wurf(n) - 0.5) * 7 * (0.4 + a), py = sy - a * 11 * wurf(n + 40) + 3, i = round(py) * B + round(px); if (px > 0 && px < B) aus[i] = (round(255 * (1 - a) * an) << 24 | (n % 3 ? 0xe2ee7a : 0xffa0c8)) >>> 0; }
      schein(x, y, 15 + pulst * 3, RUNE, 0.62 * an); schein(x, y, 5, [240, 255, 252], 0.95 * an); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [0, 2], [0, -2]]) setze(x + a, y + b, (round(255 * an) << 24 | 0xffffff) >>> 0); const l = 3 + round(2 * abs(sin(t * 6))); for (let a = 3; a <= l; a++) for (const [p, q] of [[a, 0], [-a, 0], [0, a], [0, -a]]) setze(x + p, y + q, (round(230 * an) << 24 | 0xf4fbdc) >>> 0);
    }
  }
  if (E.licht >= 1 && E.fenster < 0.5) schein(250, 156 - E.fenster * 120, 26, RUNE, 0.55 * (1 - E.fenster * 2), false);
  // Staub und Brocken, wo gebaut wird
  const sturz = E.sturz > 0 && E.sturz < 0.97; if (E.bau > 0 && E.bau < 1 || sturz) {
    const T0 = d.tuerme[0], stellen = sturz ? [[T0.x + T0.w / 2, T0.fuss - 12, T0.w], ...(E.sturz < 0.42 ? [0, 1, 2, 3].map(n => [T0.x + T0.w / 2 + (n % 2 ? 12 : -10), T0.fuss - 26 - n * 24 * (1 - E.sturz / 0.42), T0.w * 1.3]) : [])] : [...d.tuerme.filter(T => E.bau > T.von && E.bau < T.bis).map(T => [T.x + T.w / 2, T.fuss - 10, T.w]), ...HEBER.filter(h => E.bau > h.von && E.bau < h.bis).map((h, n) => [(h.x + h.x2) / 2, h.y, h.x2 - h.x])];
    stellen.forEach(([x, y, w], s) => { for (let n = 0; n < 13; n++) { const a = (t * 0.7 + wurf(n + s * 20)) % 1, px = x + (wurf(n * 3 + s) - 0.5) * w * (1 + a * 0.5), py = y - a * 15 + wurf(n) * 8, r = 1 + round(a * (sturz && E.sturz < 0.42 ? 5 : 3)), k = round(170 * (1 - a) ** 1.3); for (let j = 0; j <= r; j++) for (let i = 0; i <= r; i++) { if ((i + j + n) % 2 && a > 0.4) continue; const q = round(py + j) * B + round(px + i); if (round(px + i) < 0 || round(px + i) >= B || q < 0) continue; if (aus[q] >>> 24 === 255) aus[q] = mische(aus[q], [176, 158, 134], k / 210); else aus[q] = (min(255, k * 1.3) << 24 | 0x6a7f8e) >>> 0; } }
      for (let n = 0; n < 5; n++) { const a = (t * 0.9 + wurf(n + s * 7 + 90)) % 1; setze(x + (wurf(n + s) - 0.5) * w * 1.1, y - 6 + a * a * 44, 0xff2c2622); } });
  }
}

// Zeigt den Vorspann über allem. kurz: gleich das Schlussbild. fertig() beim Schließen, beruehrt() beim ersten Antippen (Ton), klang(name) für Geräusche
export async function vorspann({ kurz = false, ruhig = false, fertig, beruehrt = () => {}, klang = () => {} }) {      // i = -1: nur Bild und Schriftzug
  const $ = id => document.getElementById(id), rahmen = $('vorspann'), kasten = $('vorspanntext'), logo = $('schriftzug'), ENDE = ZEILEN.length - 1; rahmen.hidden = false; let d; try { d = await lade(); } catch { rahmen.hidden = true; return fertig(); }
  const ebenen = ['vorspannfern', 'vorspannburg', 'vorspannbild'].map(id => { const c = $(id); c.width = B; c.height = H; const x = c.getContext('2d'), bild = x.createImageData(B, H); return { c, x, bild, aus: new Uint32Array(bild.data.buffer) }; }), male = [maleFerne, maleBurg, maleWiese], E = neueBuehne(kurz);
  let i = kurz ? ENDE : -1, fahrt = kurz ? 1 : 0, zeit = 4, alt = 0, takt = 1, seit = 0, offen = true, blick = 0, blickZiel = 0;
  const da = () => i !== ENDE || fahrt >= 0.94, zeige = () => { $('vorspannzeile').textContent = ZEILEN[max(0, i)]; const letzte = i === ENDE; logo.hidden = i >= 0 && !(letzte && da()); kasten.toggleAttribute('data-aus', i < 0 || !da()); kasten.toggleAttribute('data-schwenk', !da()); $('weiter').textContent = letzte ? 'Zu den Burgen' : 'Weiter'; $('ueberspringen').hidden = letzte; seit = 0; kasten.classList.remove('da'); void kasten.offsetWidth; kasten.classList.add('da'); };
  const zu = () => { if (!offen) return; offen = false; rahmen.hidden = true; removeEventListener('keydown', taste, true); fertig(); }, vor = () => { beruehrt(); if (!da()) { fahrt = 0.94; zeige(); } else if (++i >= ZEILEN.length) zu(); else { if (i === ENDE && ruhig) { fahrt = 1; Object.assign(E, neueBuehne(true)); } zeige(); } }, taste = e => { if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab') return; e.stopImmediatePropagation(); if (e.key === 'Escape') { beruehrt(); zu(); } else if (['Enter', ' ', 'ArrowRight'].includes(e.key) && !e.repeat) { e.preventDefault(); vor(); } };
  addEventListener('keydown', taste, true); rahmen.onclick = e => { if (e.target === $('ueberspringen')) { beruehrt(); zu(); } else vor(); }; zeige();
  const lauf = n => {
    if (!offen) return; requestAnimationFrame(lauf); if (document.hidden) { alt = n; return; } const dt = min(0.1, (n - alt) / 1000); alt = n; takt += dt; if (!ruhig) zeit += dt; seit += dt; if (i < ENDE && seit > (i < 0 ? 5 : DAUER[i])) { i++; if (i === ENDE && ruhig) fahrt = 1; zeige(); }
    if (ruhig) Object.assign(E, { licht: i > 1 ? 1 : i > 0 ? 0.65 : 0, fenster: i > 1 ? 1 : 0, bau: i > 2 ? 1 : 0, sturz: i > 3 ? 1 : 0 }); else buehneTakt(E, i, dt, klang);
    if (i === ENDE && fahrt < 1) { const vorher = da(); fahrt = min(1, fahrt + dt / SCHWENK); if (!vorher && da()) zeige(); }
    // Ganzzahlige Vergrößerung in Gerätepixeln
    const r = devicePixelRatio || 1, breit = rahmen.clientWidth, hoch = rahmen.clientHeight, schmal = breit < hoch, kh = kasten.offsetHeight, frei = schmal ? hoch - kh : hoch, q = max(1, ceil(max(breit * r / B, hoch * r / H) - 0.02)) / r, s = weich(fahrt);
    // Der Schriftzug lässt Turm und Ritter frei (Ritter ab Spalte 146, Helm ab Zeile 316)
    const p = max(1, floor((schmal ? min(breit * 0.92 / 248, 136 * q / 168) : i < 0 ? min(breit * 0.46 / 248, hoch * 0.8 / 168) : min((146 * q - 16) / 248, (hoch - kh - 44) / 168)) * r)) / r, lb = 248 * p, lh = 168 * p;
    if (!logo.hidden) { const vorn = i < 0, lx = schmal ? (breit - lb) / 2 : vorn ? breit * 0.035 : 14, ly = schmal ? (vorn ? 183 * q : 14) : vorn ? (hoch - lh) / 2 : max(8, hoch - kh - lh - 32); logo.style.setProperty('--p', p); logo.style.transform = `translate(${round(lx * r) / r}px,${round(ly * r) / r}px)`; }
    // Schwenk: ein Zug, sanft an und aus. Die Ferne bleibt etwas zurück, die Wiese kommt schneller herauf.
    // Im Hochformat beginnt sie rechts bei der Brücke; auf flachen Bildschirmen senkt sie sich kurz, damit die Brücke im Bild ist.
    const soll = schmal || i < 1 || i === 2 ? 0 : max(0, min(46, 206 - hoch / q)) * (i === 1 ? 1 : 0.5), zug = ruhig ? 1 : 1 - exp(-dt * 1.6); blickZiel += (soll - blickZiel) * zug; blick += (blickZiel - blick) * zug;
    const rand = breit - B * q, px0 = min(0, max(rand, breit / 2 - 268 * q)), px1 = min(0, max(rand, breit / 2 - B * q * 0.55)), px = schmal ? px0 + (px1 - px0) * s : 0, ziel = min(0, max(frei - H * q, schmal ? lh + 26 - 314 * q : -310 * q)), oben = -blick * q, py = oben + (ziel - oben) * s, tiefe = [26 * s, 0, (schmal ? 78 : 44) * (1 - s)], stoss = !ruhig && (E.bau > 0 && E.bau < 1 && E.bau * 9 % 1 < 0.12 || E.sturz > 0.04 && E.sturz < 0.3) ? (floor(n / 45) % 2 ? 1 : -1) : 0;
    ebenen.forEach((e, k) => { e.c.style.width = B * q + 'px'; e.c.style.height = H * q + 'px'; e.c.style.transform = `translate3d(${round(px * r) / r}px,${round((py + tiefe[k] * q) * r) / r + (k === 1 ? stoss : 0)}px,0)`; });
    if (takt >= TAKT) { takt %= TAKT; ebenen.forEach((e, k) => { if (k === 2 && !schmal && s === 0) return; male[k](d, e.aus, zeit, E); e.x.putImageData(e.bild, 0, 0); }); }
  }; requestAnimationFrame(n => { alt = n; lauf(n); });
}
