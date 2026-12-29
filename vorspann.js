// Titelbild: der Ritter in der Wiese. Ein Bild in Ebenen (bilder/vorspann.png), Himmel, Gras und Blumen bewegen sich im Pixelraster.
// Aufbau der Datei, 384 breit: 512 Grundbild ohne Blumen, 182 Wiese ohne Ritter, 182 Wiese mit Blumen, 512 Maske, 80 Himmel (192 breit, halbe Auflösung)
const B = 384, H = 512, WH = 182, W0 = H - WH, HB = 192, HH = 80, TAKT = 1 / 12, { sin, round, max, min, floor, ceil, abs, tanh } = Math;
export const ZEILEN = [
  'Sieben Burgen standen in diesem Land, und ihre Herren hielten Frieden.',
  'Dann kamen die Magier. In jede Burg nistete sich einer ein, mitten in die Mauern.',
  'Seitdem wird gebaut, bei Tag und bei Nacht. Wer eine Burg niederreißt, sieht sie größer wieder aufstehen.',
  'Burgherren und Bewohner spüren weder Hunger noch Schlaf. Sie hören nur noch die Hämmer.',
  'Einer hört hin, bis er weiß, wo die Herzen schlagen. Dann steht er auf und lädt seine Kanone.',
];
const ADRESSE = new URL('bilder/vorspann.png', import.meta.url).href;
// Als Datei geholt, damit die Pixel auch dort lesbar sind, wo die Seite in einem abgeschotteten Rahmen läuft
async function hole() { const b = new Image(); try { b.src = URL.createObjectURL(await (await fetch(ADRESSE)).blob()); await b.decode(); } catch { b.crossOrigin = 'anonymous'; b.src = ADRESSE; await b.decode(); } return b; }
let D = null;
async function lade() {
  if (D) return D; const b = await hole(), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0);
  const t = (y, h, w = B) => new Uint32Array(x.getImageData(0, y, w, h).data.buffer), grund = t(0, H), boden = t(H, WH), voll = t(H + WH, WH), maske = t(H + 2 * WH, H), himmel = t(2 * H + 2 * WH, HH, HB), gras = [], luft = [], blumen = new Map();
  for (let i = 0; i < B * H; i++) { const m = maske[i], a = m & 255, id = (m >> 8 & 255) + (m >> 16 & 255) * 256; if (a > 60 && a < 140) gras.push(i); if (a > 150 && !(i % 2) && !(floor(i / B) % 2)) luft.push(i); if (id) { if (!blumen.has(id)) blumen.set(id, { x: 0, y: 0, p: [] }); const q = blumen.get(id); q.p.push(i); q.x += i % B; q.y = max(q.y, floor(i / B)); } }
  for (const q of blumen.values()) q.x /= q.p.length;
  return D = { grund, boden, voll, himmel, gras: Int32Array.from(gras), luft: Int32Array.from(luft), blumen: [...blumen.values()], farben: [...new Set(himmel)].map(f => [f & 255, f >> 8 & 255, f >> 16 & 255, f]), nah: new Map() };
}
// nächste Himmelsfarbe, damit beim Überblenden keine neuen Töne entstehen
function rast(d, r, g, b) { const k = (r >> 2) << 12 | (g >> 2) << 6 | b >> 2; let f = d.nah.get(k); if (f === undefined) { let n = 1e9; for (const q of d.farben) { const e = (q[0] - r) ** 2 + (q[1] - g) ** 2 * 1.5 + (q[2] - b) ** 2; if (e < n) { n = e; f = q[3]; } } d.nah.set(k, f); } return f; }
const boe = (x, y, t) => { const a = sin(x * 0.021 - t * 1.25 + y * 0.011), b = sin(x * 0.055 - t * 2.3 + y * 0.03); return max(0, a * 0.75 + 0.35) + b * 0.35; };      // Böen ziehen von links über die Wiese
export function male(d, aus, t) {
  aus.set(d.grund);
  // Wolken: links nach links oben, rechts nach rechts oben. Zwei versetzte Durchläufe lösen sich ab, so zieht der Himmel endlos.
  const T = 26, weg = 19, u = t / T % 1, v = (t / T + 0.5) % 1, g = 1 - abs(u * 2 - 1), k = g * g * (3 - 2 * g);
  for (const i of d.luft) {
    const x = (i % B) / 2, y = floor(i / B) / 2, s = tanh((x - 100) / 34), vx = s * weg, vy = -(0.25 + 0.4 * abs(s)) * weg, q = p => { const a = max(0, min(HB - 1, round(x - vx * (p - 0.5)))), b = max(0, min(HH - 1, round(y - vy * (p - 0.5)))); return d.himmel[b * HB + a]; }, m = q(u), n = q(v), w = (a, b) => (a & 255) * k + (b & 255) * (1 - k), f = m === n ? m : rast(d, w(m, n), w(m >> 8, n >> 8), w(m >> 16, n >> 16));
    aus[i] = aus[i + 1] = aus[i + B] = aus[i + B + 1] = f;
  }
  // Gras: jede Zeile neigt sich mit der Böe, vorn stärker. Blumen wippen als Ganzes.
  for (const i of d.gras) { const x = i % B, y = floor(i / B), n = (y - W0) / WH, s = round(boe(x, y, t) * n * 1.7); aus[i] = d.boden[(y - W0) * B + max(0, min(B - 1, x - s))]; }
  for (const q of d.blumen) { const n = (q.y - W0) / WH, w = boe(q.x, q.y, t) * n, sx = round(w * 3), sy = w * 3 > 2.2 ? 1 : 0; for (const i of q.p) { const x = i % B + sx, y = floor(i / B) + sy; if (x >= 0 && x < B && y < H) aus[y * B + x] = d.voll[i - W0 * B]; } }
}
// Zeigt das Titelbild über allem. kurz: gleich die letzte Zeile. fertig() beim Schließen, beruehrt() beim ersten Antippen (Ton)
export async function vorspann({ kurz = false, ruhig = false, fertig, beruehrt = () => {} }) {      // i = -1: nur Bild und Schriftzug
  const $ = id => document.getElementById(id), rahmen = $('vorspann'), flaeche = $('vorspannbild'), kasten = $('vorspanntext'); rahmen.hidden = false; rahmen.focus?.(); let d; try { d = await lade(); } catch { rahmen.hidden = true; return fertig(); }
  flaeche.width = B; flaeche.height = H; const x = flaeche.getContext('2d'), bild = x.createImageData(B, H), aus = new Uint32Array(bild.data.buffer); const logo = $('schriftzug'), ENDE = ZEILEN.length - 1; let i = kurz ? ENDE : -1, ort = kurz ? 1 : 0, zeit = 4, alt = 0, takt = 1, seit = 0, offen = true;
  const zeige = () => { $('vorspannzeile').textContent = ZEILEN[max(0, i)]; const letzte = i === ENDE; logo.hidden = i >= 0 && !letzte; kasten.toggleAttribute('data-aus', i < 0); $('weiter').textContent = letzte ? 'Zu den Burgen' : 'Weiter'; $('ueberspringen').hidden = letzte; seit = 0; kasten.classList.remove('da'); void kasten.offsetWidth; kasten.classList.add('da'); };
  const zu = () => { if (!offen) return; offen = false; rahmen.hidden = true; removeEventListener('keydown', taste, true); fertig(); }, vor = () => { beruehrt(); if (++i >= ZEILEN.length) zu(); else zeige(); }, taste = e => { if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab') return; e.stopImmediatePropagation(); if (e.key === 'Escape') { beruehrt(); zu(); } else if (['Enter', ' ', 'ArrowRight'].includes(e.key) && !e.repeat) { e.preventDefault(); vor(); } };
  addEventListener('keydown', taste, true); rahmen.onclick = e => { if (e.target === $('ueberspringen')) { beruehrt(); zu(); } else vor(); }; zeige();
  const lauf = n => {
    if (!offen) return; requestAnimationFrame(lauf); if (document.hidden) { alt = n; return; } const dt = min(0.1, (n - alt) / 1000); alt = n; takt += dt; if (!ruhig) zeit += dt; seit += dt; if (seit > (i < 0 ? 5 : 8.5) && i < ENDE) { i++; zeige(); }
    if (takt >= TAKT) { takt %= TAKT; male(d, aus, zeit); x.putImageData(bild, 0, 0); }
    // Ganzzahlige Vergrößerung in Gerätepixeln; die Fahrt geht vom Himmel zum Ritter, sein Helm bleibt immer im Bild
    const r = devicePixelRatio || 1, breit = rahmen.clientWidth, hoch = rahmen.clientHeight, schmal = breit < hoch, frei = schmal ? hoch - kasten.offsetHeight : hoch, q = max(1, ceil(max(breit * r / B, hoch * r / H) - 0.02)) / r, ziel = max(0, i) / ENDE; ort += (ziel - ort) * (ruhig ? 1 : 1 - Math.exp(-dt * 0.55)); if (abs(ziel - ort) < 0.002) ort = ziel;
    // Der Schriftzug lässt Turm und Ritter frei (Ritter ab Spalte 146, Helm ab Zeile 316)
    const kh = kasten.offsetHeight, p = max(1, floor((schmal ? min(breit * 0.92 / 248, 136 * q / 168) : i < 0 ? min(breit * 0.46 / 248, hoch * 0.8 / 168) : min((146 * q - 16) / 248, (hoch - kh - 44) / 168)) * r)) / r, lb = 248 * p, lh = 168 * p;
    const px = schmal ? min(0, max(breit - B * q, breit / 2 - B * q * 0.55)) : 0, py = min(0, max(frei - H * q, schmal ? lh + 26 - 314 * q : -310 * q)) * ort; if (!logo.hidden) { const vorn = i < 0, lx = schmal ? (breit - lb) / 2 : vorn ? breit * 0.035 : 14, ly = schmal ? (vorn ? 183 * q : 14) : vorn ? (hoch - lh) / 2 : max(8, hoch - kh - lh - 32); logo.style.setProperty('--p', p); logo.style.transform = `translate(${round(lx * r) / r}px,${round(ly * r) / r}px)`; } flaeche.style.width = B * q + 'px'; flaeche.style.height = H * q + 'px'; flaeche.style.transform = `translate(${round(px * r) / r}px,${round(py * r) / r}px)`;
  }; requestAnimationFrame(n => { alt = n; lauf(n); });
}
