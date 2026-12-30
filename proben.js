// Die zwei Lektionen vor den Burgen: Kreistor (Zielen) und Drei Male (Herzjagd). Aufbau wie ein Eintrag in BURGEN, läuft in Node.
import { bauer, verstecke } from './burgen.js';
import { M, boden, hash, mix, stufe } from './welt.js';
import { um } from './land.js';

const TOR = [44, -14], OBEN = 24;      // Höhe des Gipfels, Mitte des Tors in z, Halbmesser der ebenen Kuppe
const rampe = z => mix(TOR[0], 13, Math.max(0, Math.min(1, (z - 2) / 62)));

// Hohe Steinscheibe mit rundem Loch und schmalem Schlitz darunter, Wurzeln am Fuß, Mauern entlang der Klippe, lange Rampe
function kreistor(w) {
  const b = bauer(w), [y0, zt] = TOR, H = 60, B = 17, K = { x: 0.5, y: y0 + 41.5, z: zt, r: 10.5 }; w.kreis = K;
  const id = b.teil('Kreistor', 'mal', 0.12);
  for (let x = -B - 9; x <= B + 9; x++) for (let z = zt - 9; z < zt + 9; z++) {
    const q = Math.abs(x), tief = Math.abs(z + 0.5 - zt), wurzel = 9; let da = false;
    for (let y = 0; y < H; y++) {
      const fuss = Math.max(0, 1 - y / 26) ** 2.4, breit = B + 1 + fuss * wurzel * (0.6 + hash(z, 3) * 0.4), dick = 3.6 + (q > B - 4 ? 1.4 : 0) + fuss * 5 * (hash(Math.floor(x / 3), 9) > 0.45 ? 1 : 0.25);
      if (q >= breit || tief >= dick || Math.hypot(x + 0.5 - K.x, y0 + y + 0.5 - K.y) < K.r || q < 2 && y < 25 || y > H - 3 && (x + 40) % 4 > 1) continue;
      const rand = Math.hypot(x + 0.5 - K.x, y0 + y + 0.5 - K.y) < K.r + 1.8, rille = tief > dick - 1 && !rand && hash(Math.floor(x / 2), 5) > 0.62 && y < H - 6 + hash(x, 6) * 4; da = true;
      b.set(x, y0 + y, z, rand || y > H - 6 && y < H - 3 ? M.hell : rille ? M.schutt : M.stein);
    }
    if (da) b.sockel(x, z, y0);
  }
  // Mauern mit Zinnen und Pfeilern, eckig, folgen dem Hang
  const wall = (ax, az, bx, bz, h) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 12)); for (let s = 0; s < n; s++) {
      b.teil('Klippenmauer', 'mauer', 0.2); for (let t = L * s / n; t < L * (s + 1) / n; t += 0.5) for (let q = -1; q <= 1; q++) { const x = Math.floor(ax + (bx - ax) * t / L - (bz - az) / L * q), z = Math.floor(az + (bz - az) * t / L + (bx - ax) / L * q), g = Math.floor(boden(w, x + 0.5, z + 0.5)), pf = t % 14 < 4, o = Math.round((g + h + (pf ? 5 : 0)) / 2) * 2 + (q && Math.floor(t / 2) % 2 ? 2 : 0); if (!b.get(x, g, z)) for (let y = g - 3; y < o; y++) b.set(x, y, z, y > o - 2 ? M.hell : M.stein); }
    }
  };
  wall(-19, -10, -34, 4, 9); wall(-34, 4, -52, 14, 11); wall(-52, 14, -60, 34, 10); wall(-60, 34, -44, 42, 8); wall(-44, 42, -26, 40, 7); wall(20, -12, 46, -16, 7); wall(46, -16, 60, -26, 7);
  // Stufen und Brüstung der Rampe
  for (const s of [-1, 1]) for (let z = 4; z < 60; z += 14) { b.teil('Brüstung', 'mauer', 0.2); for (let q = z; q < z + 14; q++) for (let k = 0; k < 2; k++) { const x = s > 0 ? 7 + k : -8 - k, g = Math.floor(boden(w, x + 0.5, q + 0.5)), pf = q % 28 > 23; for (let y = g - 2; y < g + (pf ? 7 : 2); y++) b.set(x, y, q, y > g + (pf ? 5 : 0) ? M.hell : M.stein); } }
  b.teil('Treppe', 'deko', 0); for (let z = 5; z < 59; z += 3) for (let x = -5; x < 6; x++) if (hash(x, z, 8) > 0.16) { const g = Math.floor(boden(w, x + 0.5, z + 0.5)); b.set(x, g - 1, z, M.stein); b.set(x, g, z, M.hell); }
  // Reste kleiner Häuser auf der Wiese hinter der Mauer
  for (const [x, z, u, v] of [[-36, 18, 7, 5], [-46, 26, 5, 6], [-24, 22, 6, 5], [-30, 32, 8, 4]]) { b.teil('Ruine', 'mauer', 0.2); for (let i = 0; i < u; i++) for (let k = 0; k < v; k++) if (!i || !k || i === u - 1 || k === v - 1) { const g = Math.floor(boden(w, x + i + 0.5, z + k + 0.5)), h = 2 + Math.floor(hash(x + i, z + k) * 3); for (let y = g - 2; y < g + h; y++) b.set(x + i, y, z + k, y === g + h - 1 ? M.hell : M.stein); } }
}

// Ein Mal: Stufensockel, Kammer ohne Fenster, Gesims und verschneites Spitzdach. Genau ein Raum.
const MALE = [['Westmal', -58, 6, 20], ['Mittelmal', -6, -26, 30], ['Ostmal', 46, 2, 23]];
function dreiMale(w) {
  const b = bauer(w); for (const [name, X, Z, y0] of MALE) {
    const id = b.teil(name, 'mal', 0.14), an = (x, z) => Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5));
    for (let x = -10; x < 10; x++) for (let z = -10; z < 10; z++) {
      const q = an(x, z); if (q < 9.6) b.sockel(X + x, Z + z, y0);
      for (let y = 0; y < 30; y++) {
        const r = y < 2 ? 9.6 : y < 4 ? 8.6 : y < 6 ? 7.6 : y < 17 ? 6.6 : y < 19 ? 7.6 : y < 21 ? 6.2 : 0, giebel = y >= 21 && Math.abs(z + 0.5) < 6.2 && Math.abs(x + 0.5) < (30 - y) * 0.7 + 0.2; if (q >= r && !giebel) continue;
        if (y >= 7 && y < 16 && q < 3.6) continue;      // die Kammer
        const wand = q > r - 1 && y >= 6 && y < 17, u = Math.abs(Math.abs(x + 0.5) > Math.abs(z + 0.5) ? z + 0.5 : x + 0.5), tafel = wand && y < 16 && u < 5 && (u > 4 || y === 7 || y === 15 || Math.abs(u + Math.abs(y - 11) - 2.6) < 0.7);
        const schnee = giebel ? Math.abs(x + 0.5) > (30 - y) * 0.7 - 0.9 : y === 18 || (y === 1 || y === 3 || y === 5) && q > r - 1 && hash(x, z, y) > 0.3; b.set(X + x, y0 + y, Z + z, schnee ? M.hell : tafel ? M.prunk : M.stein);
      }
    }
    w.kammern.push({ teil: id, x: X, y: y0 + 11, z: Z, boden: y0 + 7 });
  }
  verstecke(w, b); Object.assign(w.herzen[0], { hp: 3, voll: 3 });
}

export const PROBEN = {
  ring: {
    probe: true, name: 'Kreistor', lektion: 'Lektion 1: Zielen', text: 'Schieß dreimal durch den steinernen Kreis, jedes Mal von woanders. Es schießt niemand zurück.', pulver: 99, land: 'wiesen', blick: [172, 26], frei: 70, baue: kreistor, glyphe: '7ec38181c3e7e7e7',
    sperr: (x, z) => (x > 72 || Math.abs(x) < 11 && z < 66 ? 1 : Math.hypot((x + 4) / 60, z / 50)),
    form(x, z, y, r) {
      const e = Math.hypot(x * 0.85, z - TOR[1]) + (r(x * 0.06, z * 0.06, 3) - 0.5) * 14, west = Math.hypot((x + 40) / 27, (z - 22) / 24) + (r(x * 0.07 + 9, z * 0.07, 3) - 0.5) * 0.24;
      y = Math.max(y, mix(y, 31 + (r(x * 0.04, z * 0.04) - 0.5) * 4, stufe(1.16, 1, west)));                      // Terrasse mit den Ruinen, außen Klippe
      y = Math.max(y, mix(y, TOR[0], stufe(OBEN + 34, OBEN, e) ** 1.2)); if (Math.hypot(x * 0.9, z - TOR[1]) < OBEN) y = mix(y, TOR[0], stufe(OBEN, OBEN - 5, Math.hypot(x * 0.9, z - TOR[1])));
      if (z > 0) y = mix(y, Math.max(y * 0.4 + rampe(z) * 0.6, rampe(z) - 3), stufe(40, 14, Math.abs(x - 3)) * stufe(84, 60, z));      // sanfte Wiesen neben der Rampe
      if (z > 0 && z < 72) y = mix(y, rampe(z), stufe(17, 9, Math.abs(x)) * stufe(72, 64, z)); return y;
    },
    plaetze: [{ name: 'Treppenfuß', a: 181, d: 92, y: 13 }, { name: 'Hirtenhügel', a: 146, d: 126, y: 32 }, { name: 'Küstenwiese', a: 197, d: 158, y: 19 }],
  },
  mal: {
    probe: true, name: 'Drei Male', lektion: 'Lektion 2: Herzjagd', text: 'In einem von drei Malen steckt ein Herz. Schieß die Kammern auf und jag es von Mal zu Mal, bis es erlischt.', pulver: 99, land: 'firn', blick: [180, 24], frei: 66, baue: dreiMale, glyphe: '183c3c3c3c7e7eff', leben: 3,
    sperr: (x, z) => Math.min(...MALE.map(([, X, Z]) => Math.hypot(x - X, z - Z) / 17), z < -70 ? 1 : 9),
    form(x, z, y, r) { for (const [, X, Z, h] of MALE) { const d = Math.max(Math.abs(x - X), Math.abs(z - Z)) + (r(x * 0.1, z * 0.1, 3) - 0.5) * 8; y = d < 11 || Math.max(Math.abs(x - X), Math.abs(z - Z)) < 11 ? h : mix(y, h, stufe(38, 11, d)); } return y; },
    plaetze: [{ name: 'Sternwacht', a: 180, d: 112, y: 24 }, { name: 'Wolfspfad', a: 226, d: 124, y: 28 }, { name: 'Ostgrat', a: 122, d: 122, y: 32 }, { name: 'Eiszunge', a: 262, d: 128, y: 36 }],
  },
};

// Lektion 1: drei Aufgaben an drei Plätzen, die dritte mit Seitenwind
export const AUFGABEN = [
  { platz: 0, wind: null, t: tippen => `Schieß eine Kugel durch den Kreis im Tor. ${tippen ? 'Zieh über das Bild' : 'Zieh mit der Maus oder nimm die Pfeiltasten'}, bis das Kreuz mitten darin steht. Halt dann Feuer gedrückt und lass bei vollem Pegel los.` },
  { platz: 1, wind: null, t: () => 'Jetzt weiter weg und schräg von der Seite. Die Striche unter dem Kreuz zeigen, wo die Kugel mit weniger Pulver landet. Weiß heißt: Da steht Mauerwerk. Grau heißt: nur Gelände.' },
  { platz: 2, wind: { a: 0, s: 0.42 }, t: () => 'Zuletzt mit Seitenwind. Der Pfeil oben zeigt, wohin er weht. Das Kreuz rechnet ihn nicht mit, also halt ein Stück dagegen.' },
];
export const probenOrt = (plan, i) => um(plan.plaetze[i].a, plan.plaetze[i].d);
// Was ging schief? Aus Sicht des Schützen, k = w.kreis nach dem Schuss
export function ratschlag(k, s, wind) {
  const wo = k.wo; if (!wo) return 'Zu kurz. Lade mehr Pulver oder ziel höher.'; const seit = (wo[0] - k.x) * Math.sign(s.z - k.z), hoch = wo[1] - k.y, l = [];
  if (Math.abs(hoch) > k.r * 0.7) l.push(hoch > 0 ? 'zu hoch' : 'zu tief'); if (Math.abs(seit) > k.r * 0.6 || !l.length) l.push(seit > 0 ? 'zu weit rechts' : 'zu weit links');
  return `Das war ${l.join(' und ')}. ` + (wind && l.length && Math.abs(seit) > k.r * 0.6 ? `Der Wind schiebt sie nach ${wind.x * Math.sign(s.z - k.z) > 0 ? 'rechts' : 'links'}, halt dagegen.` : hoch > k.r * 0.7 ? 'Ziel tiefer oder nimm weniger Pulver.' : hoch < -k.r * 0.7 ? 'Ziel höher oder lade mehr.' : `Ziel etwas weiter nach ${seit > 0 ? 'links' : 'rechts'}.`);
}
