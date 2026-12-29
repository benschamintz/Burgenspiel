// Urgewalten: Kolosskatapult, Meteorit und Erdbeben. Frei auf dem Übungsplatz und wenn alle Magier verbannt sind. Ohne Grafik.
import * as W from './welt.js';

export const URGEWALT = {
  koloss: { knapp: 'Schlägt von oben bis zum Boden durch.', name: 'Kolosskatapult', kurz: 'Koloss', icon: '3c7effffffff7e3c', farbe: '#e0b25a', text: 'Eine Steinkugel, viel größer als deine Kanone, fliegt über dich hinweg und stürzt steil von oben auf die Zone. Sie schlägt sich durch alle Stockwerke.' },
  meteor: { knapp: 'Kommt flach von der Seite.', name: 'Meteorit', icon: '030f3c7cfefe7c38', farbe: '#f0906a', text: 'Kommt flach von der Seite, pflügt sich durch alles auf seinem Weg und explodiert in der Zone.' },
  beben: { knapp: 'Heile Mauern halten stand, Breschen reißen weiter auf, Wankendes stürzt ein.', name: 'Erdbeben', icon: '0810207f04081010', farbe: '#c28d57', text: 'Erschüttert die ganze Burg. Heile Mauern halten stand, aber jede Bresche reißt weiter auf, und was schon wankt, stürzt ein.' },
};
export const WINKEL = 40, AUSHOLEN = 0.8, LENKBAR = 35, ZONE = { koloss: 10, meteor: 11 };
const STEIL = 2.25, RAD = Math.PI / 180, lang = (x, z) => Math.hypot(x, z) || 1;

// Höchster fester Punkt über x, z
export function oben(w, x, z) { const g = W.flaeche(w, x, z); for (let y = W.Y0 + W.NY - 1; y > g; y--) if (W.fest(w, x, y, z)) return y + 1; return g; }
// Steinkugel: hoher Bogen von der Angreiferseite, fällt mindestens 65° steil in die Zone
export function koloss(w, s, x, z) {
  const k = 1 + 42 / lang(s.x, s.z), von = [s.x * k, W.boden(w, s.x, s.z) + 18, s.z * k], y = oben(w, x, z), T = 3.7, D = Math.hypot(x - von[0], z - von[2]), v = D / T, g = 2 * (y - von[1] + STEIL * D) / (T * T);
  return { gewalt: true, art: 'koloss', x: von[0], y: von[1], z: von[2], vx: (x - von[0]) / T, vz: (z - von[2]) / T, vy: g * T - STEIL * v, g, r: 6.5, druck: 10.5, kraft: 1, wucht: 16000, ziel: [x, y, z], mitte: [x, z], dauer: T, warte: AUSHOLEN, t: 0, fertig: false };
}
const tief = (w, x, z) => Math.min(oben(w, x, z), W.boden(w, x, z) + 30);      // der Meteorit zielt in die Burg hinein, nicht auf die Turmspitze
// Meteorit: seite 1 = von rechts, -1 = von links, vom Angreifer aus gesehen. Nur wenn ein Berg im Weg steht, fällt er steiler.
export function meteor(w, s, x, z, seite = 1) {
  const l = lang(s.x, s.z), dx = -s.z / l * -seite, dz = s.x / l * -seite, y = tief(w, x, z), weit = 250; let a = WINKEL;      // dx, dz = Flugrichtung
  const frei = a => { for (let t = 70; t < weit; t += 5) if (y + t * Math.tan(a * RAD) < W.flaeche(w, x - dx * t, z - dz * t) + 6) return false; return true; }; while (a < 60 && !frei(a)) a += 2;
  const v = 105, h = weit * Math.tan(a * RAD); return { gewalt: true, art: 'meteor', winkel: a, x: x - dx * weit, y: y + h, z: z - dz * weit, vx: dx * v * Math.cos(a * RAD), vy: -v * Math.sin(a * RAD), vz: dz * v * Math.cos(a * RAD), g: 0, r: 4.4, kraft: 1, wucht: 3600, ziel: [x, y, z], mitte: [x, z], dauer: weit / (v * Math.cos(a * RAD)), t: 0, fertig: false };
}
export const himmelsrichtung = (s, seite) => { const l = lang(s.x, s.z); return Math.atan2(-s.z / l * seite, -s.x / l * seite); };      // woher er kommt, 0 = Norden
// Im Flug nachlenken: Die Zone wandert um dx, dz (höchstens LENKBAR weit), die Bahn biegt sich so, dass die Ankunftszeit bleibt
export function lenke(w, b, dx, dz) {
  const rest = b.dauer - b.t; if (!b.ziel || b.drin || b.fertig || rest < 0.3) return false; let x = b.ziel[0] + dx, z = b.ziel[2] + dz; const l = Math.hypot(x - b.mitte[0], z - b.mitte[1]); if (l > LENKBAR) { x = b.mitte[0] + (x - b.mitte[0]) / l * LENKBAR; z = b.mitte[1] + (z - b.mitte[1]) / l * LENKBAR; }
  const y = b.art === 'meteor' ? tief(w, x, z) : oben(w, x, z); b.ziel = [x, y, z]; b.vx = (x - b.x) / rest; b.vz = (z - b.z) / rest; b.vy = (y - b.y) / rest + b.g * rest / 2; return true;
}
export const beben = () => ({ gewalt: true, art: 'beben', x: 0, y: 40, z: 0, vx: 0, vy: 0, vz: 0, puls: 0, kraft: 1, t: 0, fertig: false });

export const HEIL = 0.06, PULSE = 6;
// Alle beschädigten Bauteile; d = Anteil, der in der schwächsten Schicht fehlt, y = diese Schicht
export function wankt(w) {
  const zahl = new Uint16Array(w.teile.length * W.NY), S = W.NX * W.NZ; for (let i = 0; i < w.p.length; i++) { const id = w.p[i]; if (id && w.m[i]) zahl[id * W.NY + (i / S | 0)]++; }
  const l = []; for (const t of w.teile) if (t.id && t.voll) { let d = 0, h = 0, da = false; for (let y = t.y0; y <= t.y1; y++) { const voll = t.voll[y - t.y0], n = zahl[t.id * W.NY + y - W.Y0]; if (n) da = true; if (y > t.y0 && voll > 5 && (voll - n) / voll > d) { d = (voll - n) / voll; h = y; } } if (da && d > HEIL) l.push({ t, d, y: h }); } return l;
}
// Ein Stoß: An jeder Bresche lösen sich die Randsteine, je größer der Schaden, desto mehr. Danach trägt angeschlagenes Mauerwerk weniger.
function stoss(w, ev) {
  const N = [1, -1, W.NX, -W.NX, W.NX * W.NZ, -W.NX * W.NZ]; for (const { t, d } of wankt(w)) {
    const l = []; for (let y = t.y0; y <= t.y1; y++) for (let z = t.z0; z <= t.z1; z++) { let i = W.idx(t.x0, y, z); for (let x = t.x0; x <= t.x1; x++, i++) if (w.p[i] === t.id && w.m[i] && !w.s[i] && N.some(o => w.ur[i + o] && !w.m[i + o]) && W.chance(w) < 0.12 + d * 0.4) l.push(i); }
    const max = Math.ceil(t.n * (0.008 + 0.03 * d)); for (let k = l.length - 1; k > 0; k--) { const j = Math.floor(W.chance(w) * (k + 1)); [l[k], l[j]] = [l[j], l[k]]; }
    const weg = l.slice(0, max).map(i => W.nimmWeg(w, i)); if (weg.length) ev.push({ t: 'bloecke', x: weg[0].x, y: weg[0].y, z: weg[0].z, weg, leise: true }); w.wund.add(t.id);
  }
  w.beben = 1.9; W.statik(w, ev); w.beben = 0;
}

export function flieg(w, b, dt, ev) {
  if (b.warte > 0) { b.warte -= dt; if (b.warte <= 0) ev.push({ t: 'schleudert', x: b.x, y: b.y, z: b.z }); return; }
  if (b.art === 'beben') { b.t += dt; while (b.puls < PULSE && b.t > 0.5 + b.puls * 0.5) { b.puls++; stoss(w, ev); ev.push({ t: 'bebt', puls: b.puls }); } if (b.t > 0.8 + PULSE * 0.5) b.fertig = true; return; }
  const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; for (let i = 0; i < n && !b.fertig; i++) {
    b.t += h; b.x += b.vx * h; b.y += b.vy * h - b.g * h * h / 2; b.z += b.vz * h; b.vy -= b.g * h; const v = Math.hypot(b.vx, b.vy, b.vz), nah = Math.hypot(b.x - b.ziel[0], b.z - b.ziel[2]) < 95, grund = nah && b.y - b.r * 0.4 < W.boden(w, b.x, b.z);
    if (!b.drin && b.vy < 0 && nah && !grund) { for (const [p, q, r] of FUEHLER) if (W.fest(w, b.x + p * b.r, b.y + q * b.r, b.z + r * b.r)) { b.drin = true; w.einschlag = [b.x, b.y, b.z]; ev.push({ t: 'aufprall', art: b.art, x: b.x, y: b.y, z: b.z, R: b.r }); break; } }
    if (b.drin && b.druck) { const q = Math.exp(-h * 5); b.vx *= q; b.vz *= q; }      // Mauerwerk nimmt dem Koloss die seitliche Fahrt, das Gewicht zieht ihn weiter nach unten
    if (b.drin) { b.weg = (b.weg || 0) + v * h; if (b.weg > (b.druck ? 3 : 1.6)) { b.weg = 0; const m = W.spreng(w, b.x, b.y, b.z, b.druck || b.r, ev, 2, true, true); b.wucht -= m; if (m) ev.push({ t: 'pfluegt', art: b.art, x: b.x, y: b.y, z: b.z }); } }
    const vorbei = b.art === 'meteor' && b.drin && (b.x - b.ziel[0]) * b.vx + (b.z - b.ziel[2]) * b.vz > 0; if (!grund && b.wucht > 0 && !vorbei && b.y > -60) continue;
    b.fertig = true; const met = b.art === 'meteor', R = met ? 14 : 15; w.einschlag ||= [b.x, b.y, b.z]; ev.push({ t: 'einschlag', art: b.art, x: b.x, y: b.y, z: b.z, R }); W.spreng(w, b.x, b.y, b.z, R, ev, 2, true); if (met) { const u = [b.vx / v, b.vz / v]; for (const [q, s] of [[8, 8], [8, -8], [16, 0], [2, 13], [2, -13]]) w.zuender.push({ t: 0.18 + W.chance(w) * 0.4, x: b.x + u[0] * q - u[1] * s, y: b.y + 2, z: b.z + u[1] * q + u[0] * s, R: 7 }); glut(w, b, R); } else welle(w, b); W.statik(w, ev);
  }
}
const FUEHLER = [[0, 0, 0], [0, -1, 0], [0.7, -0.7, 0], [-0.7, -0.7, 0], [0, -0.7, 0.7], [0, -0.7, -0.7], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
// Die Druckwelle läuft vom Krater nach außen und schlägt den Türmen und Mauern ringsum den Fuß weg
const REICHT = 40;
function welle(w, b) {
  for (const t of w.teile) if (t.id && (t.art === 'turm' || t.art === 'mauer' || t.art === 'halle')) {
    const x = W.clamp(b.x, t.x0 + 1, t.x1), z = W.clamp(b.z, t.z0 + 1, t.z1), d = Math.hypot(x - b.x, z - b.z); if (d > REICHT || t.y0 > b.y + 26) continue; const k = 1 - d / REICHT, dx = (t.x0 + t.x1) / 2 - x, dz = (t.z0 + t.z1) / 2 - z, l = lang(dx, dz);
    w.zuender.push({ t: 0.05 + d / 55, x: x + dx / l * 2, y: Math.max(t.y0 + 5, Math.min(b.y, t.y1 - 5)), z: z + dz / l * 2, R: 3.5 + 6 * k, welle: true });
  }
}
// Am Rand des Kraters glühen Steine nach
function glut(w, b, R) { for (let k = 0; k < 900; k++) { const x = b.x + (W.chance(w) - 0.5) * R * 3, y = b.y + (W.chance(w) - 0.5) * R * 3, z = b.z + (W.chance(w) - 0.5) * R * 3; if (Math.hypot(x - b.x, y - b.y, z - b.z) > R * 1.5 || !W.fest(w, x, y, z)) continue; const i = W.idx(Math.floor(x), Math.floor(y), Math.floor(z)); if (!w.s[i] && w.p[i] && [1, 2, 4].some(o => !w.m[i + (o === 1 ? 1 : o === 2 ? -1 : W.NX)])) { w.m[i] = W.M.feuer; W.beruehrt(w, Math.floor(x), Math.floor(y), Math.floor(z)); } } }
