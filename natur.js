// Landschaft im Bild: Bewuchs, Häuser, Boote … als Instanzen verstreut. Jede Form ist ein Netz aus Grundkörpern mit eigener Farbrampe.
import * as T from './lib/three.js';
import * as W from './welt.js';
import { noise } from './stil.js';

const { sin, cos, abs, max, min, floor, hypot, PI } = Math, H = W.hash;
const F = { fels: 3, licht: 5, eisen: 7, holz: 8, robe: 9, ranke: 11, stein: 1, dach: 2, wiese: 13, schnee: 14 };
// Teile [Form, Rampe, Helligkeit, x, y, z, rx, ry, rz, sx, sy, sz] zu einem Netz verschmelzen
export function verschmelze(teile) {
  const P = [], C = [], I = [], m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
  for (const [g, r, p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1] of teile) {
    q.setFromAxisAngle(Y, ry).multiply(new T.Quaternion().setFromAxisAngle(X, rx)).multiply(new T.Quaternion().setFromAxisAngle(Z, rz)); m.compose(new T.Vector3(x, y, z), q, new T.Vector3(sx, sy, sz)); const a = g.attributes.position, o = P.length / 3;
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); P.push(v.x, v.y, v.z); C.push(r, p); } for (let i = 0; i < g.index.count; i++) I.push(o + g.index.getX(i)); g.dispose();
  }
  const n = new T.BufferGeometry(); n.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); n.setAttribute('farbe', new T.BufferAttribute(new Float32Array(C), 2)); n.setIndex(I); return n;
}
const kegel = (r, h, n = 6) => new T.ConeGeometry(r, h, n, 1, false), stab = (a, b, h, n = 5) => new T.CylinderGeometry(a, b, h, n, 1, false), kiste = (x, y, z) => new T.BoxGeometry(x, y, z);
const klumpen = (r, h, n = 6) => new T.LatheGeometry([[0, -h], [r * 0.8, -h * 0.55], [r, h * 0.1], [r * 0.62, h * 0.72], [0, h]].map(([a, b]) => new T.Vector2(a, b)), n), dach = (b, h, l) => new T.CylinderGeometry(0.001, b * 0.7071, h, 4, 1, false).rotateY(PI / 4).scale(1, 1, l / b);
const haus = (b, h, l, d, wand = F.stein, ziegel = F.dach) => [[kiste(b, h, l), wand, 0.1, 0, h / 2, 0], [kiste(b * 0.98, 0.35, l * 1.02), F.holz, 0.05, 0, h * 0.62, 0], ...[-1, 1].map(s => [kiste(b * 0.74, 0.35, l * 1.16), ziegel, 0.06, s * b * 0.29, h + d * 0.46, 0, 0, 0, -s * Math.atan2(d, b * 0.55)]), [kiste(0.9, d * 1.5, 0.9), F.stein, 0, b * 0.2, h + d * 0.8, l * 0.25], [kiste(0.9, 1, 0.15), F.licht, 0.6, b * 0.18, h * 0.4, l / 2 + 0.05], [kiste(0.15, 1, 0.9), F.licht, 0.55, b / 2 + 0.05, h * 0.4, -l * 0.2], [kegel(b * 0.5, d * 0.95, 4), wand, 0.08, 0, h + d * 0.42, 0, 0, PI / 4, 0, 0.86, 1, l / b * 0.8]];
const ast = (x, y, z, l, ry, rz, d = 0.16) => [stab(d * 0.35, d, l, 4), F.holz, -0.02, x + -sin(rz) * cos(ry) * l / 2, y + cos(rz) * l / 2, z + sin(rz) * sin(ry) * l / 2, 0, ry, rz];

const FORM = {
  tanne: () => [[stab(0.25, 0.4, 2.4), F.holz, 0, 0, 1, 0], [kegel(2.3, 3.4, 7), F.wiese, -0.12, 0, 3, 0], [kegel(1.8, 3.1, 7), F.wiese, -0.08, 0, 4.9, 0, 0, 0.5], [kegel(1.25, 2.9, 6), F.wiese, -0.04, 0, 6.7, 0, 0, 1.1], [kegel(0.6, 2.1, 5), F.wiese, 0, 0, 8.3, 0]],
  laub: () => [[stab(0.3, 0.55, 3.6), F.holz, 0, 0, 1.7, 0], [klumpen(2.5, 1.9, 7), F.wiese, -0.05, 0, 4.7, 0], [klumpen(1.8, 1.5), F.wiese, 0.02, 1.5, 5.4, 0.7, 0, 1], [klumpen(1.6, 1.4), F.wiese, -0.02, -1.4, 5.2, -0.8, 0, 2], [klumpen(1.5, 1.3), F.wiese, 0.06, 0, 6.6, 0.1]],
  pappel: () => [[stab(0.22, 0.35, 2.4), F.holz, 0, 0, 1, 0], [klumpen(1.15, 5, 6), F.wiese, -0.03, 0, 6.4, 0]],
  toter: () => [[stab(0.2, 0.55, 5.5, 5), F.holz, -0.05, 0.1, 2.6, 0, 0, 0, 0.05], ast(0, 3, 0, 3, 0.4, 0.9, 0.24), ast(0, 4, 0, 2.8, 2.6, 0.75, 0.2), ast(0, 4.6, 0, 2.4, 4.4, 0.6, 0.18), ast(0, 5.2, 0, 2, 1.4, 0.35), ast(-2, 4.7, 0.9, 1.5, 0.2, 0.1, 0.1), ast(1.6, 5.8, 0.9, 1.4, 3.2, 0.2, 0.1), ast(0.3, 6, 1.1, 1.2, 5.4, 0.8, 0.1)],
  busch: () => [[klumpen(1.1, 0.8, 6), F.wiese, -0.06, 0, 0.6, 0], [klumpen(0.8, 0.65, 5), F.wiese, 0.03, 0.8, 0.5, 0.4, 0, 1], [klumpen(0.7, 0.55, 5), F.wiese, -0.02, -0.6, 0.45, 0.6]],
  fels: () => [[klumpen(1.4, 1.1, 5), F.fels, 0.02, 0, 0.5, 0, 0.3, 0.4, 0.2], [klumpen(0.8, 0.6, 5), F.fels, 0.08, 1.3, 0.25, 0.5, 0.5, 1, 0], [klumpen(0.5, 0.4, 4), F.fels, 0, -1.1, 0.2, 0.9]],
  zacke: () => [[kegel(1.5, 9, 5), F.fels, 0, 0, 3.6, 0, 0.1, 0, 0.07], [kegel(1.1, 6, 5), F.fels, 0.04, 1.5, 2, 0.6, 0.05, 1, -0.16], [kegel(1, 4.4, 4), F.fels, -0.03, -1.3, 1.4, 0.7, 0.15, 2, 0.2], [klumpen(1.6, 0.9, 5), F.fels, 0.05, 0.4, 0.2, 1.5]],
  halm: () => Array.from({ length: 6 }, (_, i) => [kegel(0.11, 1.1 + i % 3 * 0.35, 3), F.wiese, 0.12 + i % 2 * 0.08, sin(i * 2.4) * 0.5, 0.5, cos(i * 2.4) * 0.5, sin(i) * 0.3, i, cos(i * 1.7) * 0.35]),
  schilf: () => Array.from({ length: 7 }, (_, i) => [kegel(0.1, 2.4 + i % 3 * 0.6, 3), i % 4 ? F.wiese : F.holz, 0.1, sin(i * 2.4) * 0.8, 1, cos(i * 2.4) * 0.8, sin(i) * 0.12, i, cos(i * 1.7) * 0.14]),
  stumpf: () => [[stab(0.55, 0.75, 1.1, 7), F.holz, 0.02, 0, 0.45, 0], [stab(0.35, 0.4, 3.4, 6), F.holz, 0, 1.9, 0.35, 0.6, PI / 2, 1.1, 0]],
  huette: () => [...haus(4.6, 2.4, 5.6, 2.8, F.holz, F.holz), ...[0, 1, 2].map(i => [stab(0.3, 0.3, 2.6, 5), F.holz, 0.08, 3.2, 0.3 + (i === 2 ? 0.5 : 0), -1 + (i % 2) * 0.62 + (i === 2 ? 0.3 : 0), PI / 2])],
  haus: () => haus(5, 3.4, 7, 3.2), scheune: () => [...haus(7, 4, 11, 4.4, F.holz, F.holz), [kiste(2.6, 2.8, 0.2), F.eisen, -0.05, 0, 1.4, 5.6]],
  muehle: () => [[stab(1.9, 2.9, 8.5, 8), F.stein, 0.12, 0, 4.2, 0], [kegel(2.4, 2.8, 8), F.dach, 0.06, 0, 9.8, 0], [stab(0.25, 0.25, 1.6), F.holz, 0, 0, 8.4, 2.4, PI / 2], ...[0, 1, 2, 3].flatMap(i => { const a = i * PI / 2 + 0.5; return [[kiste(0.25, 6.4, 0.2), F.holz, 0.1, -sin(a) * 3.2, 8.4 + cos(a) * 3.2, 3.1, 0, 0, a], [kiste(1.3, 4.6, 0.08), F.robe, 0.2, -sin(a + 0.13) * 4, 8.4 + cos(a + 0.13) * 4, 3.15, 0, 0, a]]; }), [kiste(1, 1.6, 0.2), F.licht, 0.5, 0, 2.2, 2.65]],
  kapelle: () => [...haus(4.6, 4, 8, 3.6), [kiste(2.8, 8, 2.8), F.stein, 0.13, 0, 4, 4.6], [kegel(2.3, 5.4, 4), F.dach, 0.05, 0, 10.6, 4.6, 0, PI / 4], [kiste(0.2, 1.8, 0.2), F.eisen, 0.2, 0, 14, 4.6], [kiste(1, 0.2, 0.2), F.eisen, 0.2, 0, 14.2, 4.6]],
  marterl: () => [[stab(0.13, 0.16, 2.8, 5), F.holz, 0.05, 0, 1.4, 0], [kiste(1.1, 0.16, 0.16), F.holz, 0.1, 0, 2.2, 0], [kiste(0.85, 0.12, 0.7), F.dach, 0.1, 0, 2.95, 0, 0, 0, 0.1], [kiste(0.24, 0.3, 0.24), F.licht, 0.7, 0, 0.6, 0.35]],
  grab: () => [[kiste(1.1, 1.7, 0.3), F.stein, 0.06, 0, 0.7, 0, 0.12, 0, 0.08], [kiste(1.4, 0.24, 2.4), F.stein, -0.05, 0, 0.1, 1.2]],
  saeule: () => [[stab(0.7, 0.85, 5, 8), F.stein, 0.1, 0, 2.3, 0, 0.03, 0, 0.04], [kiste(2, 0.5, 2), F.stein, 0.05, 0, 0.2, 0], [stab(0.7, 0.7, 3, 8), F.stein, 0.06, 2.6, 0.6, 0.6, PI / 2, 0.7]],
  ruine: () => [...[-3, 3].map(s => [kiste(1.6, 7.5, 1.6), F.stein, 0.08, s, 3.7, 0]), ...[0, 1, 2, 3, 4, 5].map(i => { const a = PI * (i + 0.5) / 6; return [kiste(1.8, 1.25, 1.5), F.stein, 0.12, cos(a) * 3, 7.2 + sin(a) * 3, 0, 0, 0, a - PI / 2]; }), [kiste(7, 3.4, 1.2), F.stein, 0.03, 7, 1.5, 0, 0, 0, 0.05], [kiste(2.2, 5.4, 1.2), F.stein, 0.06, 9.6, 2.6, 0], [kiste(1.6, 1.2, 1.4), F.stein, 0, 1, 0.4, 2.4, 0.3, 0.6]],
  boot: () => [[kiste(1.7, 0.7, 4.4), F.holz, 0.05, 0, 0.35, 0], [kegel(1.15, 1.8, 4), F.holz, 0.05, 0, 0.35, 3, PI / 2, PI / 4, 0, 1, 1, 0.42], [stab(0.1, 0.12, 5.5), F.holz, 0.1, 0, 3, 0.3], [kiste(0.08, 3.2, 2.2), F.robe, 0.2, 0.1, 3.6, -0.7]],
  zaun: () => [...[-2.6, 0, 2.6].map(x => [stab(0.14, 0.17, 1.6, 4), F.holz, 0.05, x, 0.7, 0]), [kiste(5.4, 0.16, 0.14), F.holz, 0.12, 0, 1.15, 0, 0, 0, 0.02], [kiste(5.4, 0.16, 0.14), F.holz, 0.08, 0, 0.6, 0, 0, 0, -0.03]],
  heu: () => [[klumpen(1.2, 1.3, 7), F.schnee, -0.32, 0, 0.8, 0]], garbe: () => [[kegel(0.6, 1.8, 6), F.wiese, 0.25, 0, 0.8, 0], [kegel(0.55, 0.8, 6), F.wiese, 0.3, 0, 1.8, 0, PI]],
  schober: () => [[stab(2.1, 1.8, 2.4, 9), F.wiese, 0.2, 0, 1.2, 0], [kegel(2.4, 2.2, 9), F.wiese, 0.12, 0, 3.4, 0], [stab(0.1, 0.1, 1.4, 4), F.holz, 0.1, 0, 4.8, 0]],
  dorn: () => Array.from({ length: 5 }, (_, i) => { const a = i * 1.257; return [kegel(0.34, 5 + i % 3 * 1.6, 5), F.ranke, -0.02 + i % 2 * 0.08, sin(a) * 1.1, 2, cos(a) * 1.1, cos(a) * 0.5, 0, -sin(a) * 0.5]; }),
};
const GROSS = { zacke: [1, 2.1], fels: [0.5, 1.5], tanne: [0.6, 1.3], laub: [0.7, 1.25], pappel: [0.8, 1.2], halm: [0.7, 1.3], busch: [0.6, 1.4], ruine: [0.8, 1.2], toter: [0.7, 1.35] }, LEICHT = new Set(['halm', 'schilf', 'garbe']);
const HAEUSER = new Set(['haus', 'scheune', 'muehle', 'kapelle', 'huette', 'ruine', 'schober']), STEIL = { fels: 1.2, zacke: 1.6, busch: 0.8, tanne: 0.95, toter: 0.8, halm: 0.5 };

const AM_HANG = { tanne: 90, laub: 60, toter: 60, busch: 130, fels: 110, halm: 260, stumpf: 14, grab: 24, schilf: 0 };      // zusätzlich auf dem Burghügel, solange er nicht voll bebaut ist
export function streue(w, stoff, sparsam = 1) {          // → Netze für diese Welt
  const netze = [], land = w.land, wege = land.weg(), belegt = [], frei = (x, z, r) => !belegt.some(b => hypot(b[0] - x, b[1] - z) < b[2] + r), dorf = Array.from({ length: 5 }, (_, i) => { for (let v = 0; v < 60; v++) { const p = wege[floor(H(i, v, 71) * wege.length)], a = H(i, v, 72) * 6.28, d = 14 + H(i, v, 73) * 26, x = p[0] + sin(a) * d, z = p[1] + cos(a) * d; if (hypot(x, z) > 100 && hypot(x, z) < 205 && W.boden(w, x, z) > w.wasser + 2) return [x, z]; } return [0, 190]; });
  const m = new T.Matrix4(), q = new T.Quaternion(), hoch = new T.Vector3(0, 1, 0);
  Object.entries(land.bewuchs).sort((a, b) => HAEUSER.has(b[0]) - HAEUSER.has(a[0])).forEach(([art, soll], nr) => {
    const hang = w.riss && AM_HANG[art], n = Math.ceil(soll * (HAEUSER.has(art) ? 1 : sparsam) + (hang || 0)), l = [], [g0, g1] = GROSS[art] || [0.9, 1.1], bau = HAEUSER.has(art), steil = STEIL[art] || 0.22;
    for (let i = 0; i < n * 14 && l.length < n; i++) {
      let x, z, dreh = H(i, nr, 5) * 2 * PI; const oben = hang && i % 3 === 0, a = H(i, nr, 1) * 2 * PI, d = oben ? Math.sqrt(H(i, nr, 2)) * 82 : 62 + Math.sqrt(H(i, nr, 2)) * 172;
      if (art === 'haus' || art === 'kapelle') { const c = dorf[i % 5]; x = c[0] + (H(i, nr, 3) - 0.5) * 46; z = c[1] + (H(i, nr, 4) - 0.5) * 46; dreh = Math.round(dreh / PI * 2) * PI / 2 + 0.3; }
      else if (art === 'zaun' || art === 'marterl') { const k = floor(H(floor(i / 5), nr, 3) * (wege.length - 8)) + (art === 'zaun' ? i % 5 : 0), p = wege[k], s = wege[k + 1], u = Math.atan2(s[0] - p[0], s[1] - p[1]), v = H(floor(i / 5), nr, 4) < 0.5 ? 7 : -7; x = p[0] + cos(u) * v; z = p[1] - sin(u) * v; dreh = u + PI / 2; } else { x = sin(a) * d; z = cos(a) * d; }
      if (abs(x) > 234 || abs(z) > 234) continue; const y = W.boden(w, x, z), nass = y - w.wasser, s = max(abs(W.boden(w, x + 2, z) - y), abs(W.boden(w, x, z + 2) - y), abs(W.boden(w, x - 2, z) - y)) / 2, k = W.knotenBei(x, z), dd = hypot(x, z);
      if (art === 'boot') { if (nass > -2.5 || !frei(x, z, 5)) continue; } else if (art === 'schilf') { if (nass < -1.2 || nass > 1.4) continue; } else if (nass < 1.3) continue;
      if (oben && W.abstand(w, x, z) < (LEICHT.has(art) ? 1.5 : 4)) continue; if (s > (oben ? max(steil, 0.8) : steil) || W.fest(w, x, y + 1, z)) continue; if (art !== 'boot' && art !== 'zaun' && art !== 'halm' && [0, 1, -1, W.NF, -W.NF, 2, -2, 2 * W.NF, -2 * W.NF].some(o => w.pfad[k + o])) continue; if (w.pfad[k]) continue;
      if (art !== 'halm' && w.plaetze.some(p => hypot(x - sin(p.a * PI / 180) * p.d, z + cos(p.a * PI / 180) * p.d) < (bau || art === 'zacke' ? 24 : 18))) continue;
      const wald = noise(x + 128, z + 128); if (['tanne', 'laub', 'toter'].includes(art) && (!oben && wald < land.dicht || y > land.schnee + 14 + H(i, 8) * 12)) continue; if (['halm', 'garbe', 'schober', 'heu'].includes(art) && (!oben && wald > land.dicht + 0.06 || y > land.schnee - 4)) continue;
      if (art === 'zacke' && (dd < 150 && s < 0.5 || dd < 105)) continue; if (bau && (dd < 96 || !frei(x, z, 5))) continue; if (!bau && !LEICHT.has(art) && !frei(x, z, 1.5)) continue; if (bau) belegt.push([x, z, 5]); if (art === 'boot') belegt.push([x, z, 5]);
      const g = (g0 + H(i, nr, 6) * (g1 - g0)) * (art === 'zacke' && dd > 170 ? 1.6 : 1); l.push([x, art === 'boot' ? w.wasser - 0.15 : y - 0.15 - s * (bau ? 1.5 : 0.7), z, g, dreh, g * (0.88 + H(i, nr, 7) * 0.3)]);
    }
    if (!l.length) return; const b = new T.InstancedMesh(verschmelze(FORM[art]()), stoff, l.length); l.forEach(([x, y, z, g, r, h], i) => b.setMatrixAt(i, m.compose(new T.Vector3(x, y, z), q.setFromAxisAngle(hoch, r), new T.Vector3(g, h, g)))); b.frustumCulled = false; b.userData.ohneSchatten = LEICHT.has(art) || art === 'boot'; b.userData.art = art; netze.push(b);
  });
  return netze;
}
export function haufen(w, stoff, z, art) {               // zerstörte Stellung: Dornen, Felsbrocken oder verkohlte Stümpfe
  const f = { dornen: 'dorn', fels: 'fels', brand: 'stumpf', glas: 'fels' }[art], n = { dornen: 60, fels: 90, brand: 8, glas: 5 }[art], b = new T.InstancedMesh(verschmelze(FORM[f]()), stoff, n), m = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) { const a = H(i, 3, floor(z.x) & 255) * 6.28, d = Math.sqrt(H(i, 4, floor(z.z) & 255)) * z.R * 0.95, x = z.x + sin(a) * d, c = z.z + cos(a) * d, g = art === 'fels' ? 0.8 + H(i, 5) ** 3 * 3.4 : 0.6 + H(i, 5) * 0.8; b.setMatrixAt(i, m.compose(new T.Vector3(x, W.boden(w, x, c) - 0.3, c), q.setFromAxisAngle(Y, i), new T.Vector3(g, g, g))); } b.frustumCulled = false; b.userData.narbe = true; return b;
}
