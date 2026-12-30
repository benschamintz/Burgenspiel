// Kanone und Geschosse: gedrehte Profile und feine Einzelteile, je Stück zu einem Netz verschmolzen.
// farbe = Rampe und Grundhelligkeit je Ecke (Nummern wie R in bild.js). Lauf und Flug zeigen nach -z.
import * as T from './lib/three.js';
const { sin, cos, PI } = Math, halter = new T.Object3D();
const LICHT = 5, HERZ = 6, EISEN = 7, HOLZ = 8, ROBE = 9, BRONZE = 10, RANKE = 11, NEBEL = 4, FELS = 3;

// Ein Teil: [Form, Rampe, Helligkeit, Ort, Drehung, Maß]. guss() setzt alle an ihren Platz und legt sie zusammen.
const t = (g, r, h, o = [0, 0, 0], d = [0, 0, 0], m = [1, 1, 1]) => ({ g, r, h, o, d, m });
export function guss(teile) {
  const P = [], N = [], F = [];
  for (const { g, r, h, o, d, m } of teile) {
    halter.position.set(...o); halter.rotation.set(...d); halter.scale.set(...m); halter.updateMatrix(); const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(halter.matrix);
    const p = q.attributes.position.array, n = q.attributes.normal.array; for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); } for (let i = 0; i < p.length / 3; i++) F.push(r, h);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('farbe', new T.BufferAttribute(new Float32Array(F), 2)); return g;
}
// Grundformen
const dreh = (p, n = 24) => new T.LatheGeometry(p.map(([r, y]) => new T.Vector2(r, y)), n);
const rund = (r, n = 20) => dreh(Array.from({ length: 13 }, (_, i) => [Math.max(0, sin(i / 12 * PI) * r), -cos(i / 12 * PI) * r]), n);
const reif = (r, d, n = 28, k = 6, bogen = PI * 2) => new T.TorusGeometry(r, d, k, n, bogen);
const stab = (a, b, l, n = 8) => new T.CylinderGeometry(a, b, l, n), quader = (x, y, z) => new T.BoxGeometry(x, y, z), kegel = (r, l, n = 6) => new T.ConeGeometry(r, l, n);
const ring = (i, a, b, n = 28) => dreh([[i, -b], [a, -b], [a, b], [i, b], [i, -b]], n);      // Reif mit eckigem Querschnitt
function platte(p, d) {      // flaches Vieleck in der z-y-Ebene, d dick, vom Schwerpunkt aus gefächert
  const V = [], m = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]), e = (x, q) => [x, q[1], q[0]]; let um = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; um += a[0] * b[1] - b[0] * a[1]; }); const l = um > 0 ? p : [...p].reverse();
  l.forEach((a, i) => { const b = l[(i + 1) % l.length], x = d / 2; V.push(...e(-x, m), ...e(-x, a), ...e(-x, b), ...e(x, m), ...e(x, b), ...e(x, a), ...e(-x, a), ...e(x, a), ...e(x, b), ...e(-x, a), ...e(x, b), ...e(-x, b)); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(V), 3)); g.computeVertexNormals(); return g;
}
function schlauch(punkte, r, n = 5) {      // dünner Stab entlang von Punkten: Lunte, Ranken, Rippen
  const l = []; for (let i = 0; i + 1 < punkte.length; i++) { const a = punkte[i], b = punkte[i + 1], d = b.map((v, k) => v - a[k]), w = Math.hypot(...d), s = Array.isArray(r) ? r : [r, r], k = i / (punkte.length - 1), q = (i + 1) / (punkte.length - 1); l.push([stab(s[0] + (s[1] - s[0]) * q, s[0] + (s[1] - s[0]) * k, w * 1.06, n), a.map((v, j) => (v + b[j]) / 2), [0, Math.atan2(d[0], d[2]), 0], Math.acos(d[1] / w)]); }
  return (ramp, h) => l.map(([g, o, d, kipp]) => { const q = g.clone(); halter.position.set(0, 0, 0); halter.scale.set(1, 1, 1); halter.rotation.set(kipp, 0, 0); halter.updateMatrix(); q.applyMatrix4(halter.matrix); return t(q, ramp, h, o, d); });
}
const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n * PI * 2)).flat(), LAENGS = [-PI / 2, 0, 0], QUER = [0, 0, PI / 2];

// ---- Rohr: Traube, Bodenstück mit Zündloch, zwei Verstärkungen, langes Feld, Mündungskopf -------------
export const rohrForm = () => guss([
  t(dreh([[0, -3.6], [0.2, -3.56], [0.33, -3.42], [0.36, -3.28], [0.3, -3.12], [0.16, -3], [0.15, -2.9], [0.42, -2.82], [0.78, -2.66], [0.98, -2.5], [1.08, -2.44], [1.1, -2.34], [1.08, -2.22], [0.99, -2.16], [0.96, -2.05], [0.92, -0.72], [0.96, -0.66], [0.96, -0.5], [0.89, -0.44], [0.83, 1.18], [0.87, 1.24], [0.87, 1.38], [0.79, 1.44], [0.63, 3.9], [0.67, 3.95], [0.67, 4.06], [0.62, 4.12], [0.64, 4.4], [0.73, 4.72], [0.8, 4.86], [0.8, 4.98], [0.72, 5.04], [0.5, 5.04], [0.46, 4.98], [0.45, 3.6], [0, 3.6]], 32), EISEN, 0.02, undefined, LAENGS),
  ...[[2.28, 1.1, 0.045], [0.74, 0.95, 0.035], [0.42, 0.93, 0.035], [-1.16, 0.86, 0.035], [-1.46, 0.82, 0.035], [-3.9, 0.66, 0.03], [-4.1, 0.65, 0.03], [-4.92, 0.79, 0.045]].map(([z, r, d]) => t(reif(r, d, 32), BRONZE, 0.14, [0, 0, z])),
  ...reihe(14, (_, a) => t(rund(0.055, 6), BRONZE, 0.3, [cos(a) * 1.1, sin(a) * 1.1, 2.33])),      // Nieten am Bodenreif
  t(quader(0.42, 0.06, 0.7), BRONZE, 0.18, [0, 0.96, 1.65], [0.03, 0, 0]), t(dreh([[0.06, 0], [0.13, 0], [0.13, 0.09], [0.06, 0.09]], 10), EISEN, -0.12, [0, 0.99, 1.65]),      // Zündpfanne
  ...[-1, 1].map(s => t(reif(0.24, 0.05, 12, 6, PI), BRONZE, 0.2, [s * 0.4, 0.74, 0.1], [0, PI / 2, 0], [1, 1.15, 1])),      // Delfine: Henkel zum Heben
  ...[-1, 1].flatMap(s => [0, 1].map(i => t(rund(0.08, 7), BRONZE, 0.2, [s * 0.4, 0.8, 0.1 + (i ? 0.25 : -0.25)]))),
  t(quader(0.05, 0.1, 0.14), BRONZE, 0.35, [0, 0.84, -4.92]), t(quader(0.3, 0.07, 0.06), BRONZE, 0.25, [0, 1.15, 2.33]), t(quader(0.05, 0.13, 0.05), BRONZE, 0.35, [-0.1, 1.2, 2.33]), t(quader(0.05, 0.13, 0.05), BRONZE, 0.35, [0.1, 1.2, 2.33]),      // Korn und Kimme
  t(stab(0.24, 0.24, 2.9, 14), EISEN, 0.04, undefined, QUER), ...[-1, 1].flatMap(s => [t(reif(0.24, 0.035, 14), BRONZE, 0.15, [s * 1.44, 0, 0], [0, PI / 2, 0]), t(rund(0.1, 8), BRONZE, 0.25, [s * 1.46, 0, 0])]),
  ...reihe(5, i => t(quader(0.34 - i * 0.03, 0.03, 0.05), BRONZE, 0.1, [0, 0.8 - i * 0.027, -1.75 - i * 0.16], [0.07, 0, PI / 4]))]);      // Zierband auf dem langen Feld

// ---- Lafette: geschweifte Wangen, Riegel, Beschläge, Speichenräder --------------------------------------
export function lafetteForm() {
  const rad = s => { const x = s * 1.92, y = 1.62, o = (a, r, dx = 0) => [x + dx, y + cos(a) * r, sin(a) * r]; return [
    t(ring(1.3, 1.52, 0.13, 36), HOLZ, 0.06, [x, y, 0], QUER), t(ring(1.5, 1.6, 0.15, 36), EISEN, -0.02, [x, y, 0], QUER),
    ...reihe(12, (_, a) => [t(stab(0.055, 0.08, 1.12, 6), HOLZ, 0.12, o(a, 0.82), [a, 0, 0]), t(rund(0.045, 5), EISEN, 0.3, o(a + PI / 12, 1.61))]), ...reihe(6, (_, a) => t(quader(0.3, 0.3, 0.035), EISEN, 0.02, o(a + PI / 12, 1.43), [a + PI / 12, 0, 0])),
    t(dreh([[0, -0.36], [0.16, -0.36], [0.2, -0.3], [0.2, -0.2], [0.3, -0.14], [0.32, 0], [0.3, 0.14], [0.2, 0.2], [0.2, 0.3], [0.16, 0.36], [0, 0.36]], 16), HOLZ, 0.02, [x, y, 0], QUER), ...[-0.27, 0.27].map(k => t(reif(0.2, 0.035, 16), BRONZE, 0.14, [x + k, y, 0], [0, PI / 2, 0])), t(rund(0.1, 8), BRONZE, 0.25, [x + s * 0.38, y, 0])]; };
  const wange = [[-1.05, 1.55], [-0.9, 2.05], [-0.3, 2.2], [0.35, 2.2], [0.6, 1.95], [1.3, 1.85], [1.55, 1.6], [2.4, 1.45], [2.7, 1.15], [4.3, 0.5], [4.45, 0.2], [4.1, 0.06], [3.3, 0.35], [1.2, 1.05], [-0.7, 1.2]];
  const stueck = (a, b) => wange.filter(([z]) => z >= a && z <= b);
  return guss([...[-1, 1].flatMap(s => [
    t(platte([...stueck(-1.05, 0.6), [0.6, 1.12]], 0.3), HOLZ, 0.06, [s * 1.2, 0, 0]), t(platte([[0.6, 1.95], [1.3, 1.85], [1.55, 1.6], [2.4, 1.45], [2.4, 0.66], [1.2, 1.05], [0.6, 1.12]], 0.3), HOLZ, 0.06, [s * 1.2, 0, 0]), t(platte([[2.4, 1.45], [2.7, 1.15], [4.3, 0.5], [4.45, 0.2], [4.1, 0.06], [3.3, 0.35], [2.4, 0.66]], 0.3), HOLZ, 0.06, [s * 1.2, 0, 0]),
    t(reif(0.29, 0.05, 12, 6, PI), EISEN, 0.08, [s * 1.2, 2.28, 0], [0, PI / 2, 0], [1, 1, 3]), ...[-0.62, 0.62].map(z => t(quader(0.34, 0.06, 0.4), EISEN, 0.04, [s * 1.2, 2.2 - (z > 0 ? 0.2 : 0.06), z * 0.85])),      // Schildzapfendeckel
    ...[[-0.55, 1.7, 1.02], [0.95, 1.5, 0.8], [2.1, 1.1, 0.72], [3.55, 0.56, 0.5]].flatMap(([z, y, h], i) => [t(quader(0.35, h, 0.09), EISEN, 0.0, [s * 1.2, y, z], [i > 1 ? -0.35 : 0, 0, 0]), ...[-0.32, 0, 0.32].map(k => t(rund(0.05, 6), BRONZE, 0.25, [s * 1.39, y + k * h, z - (i > 1 ? 0.35 * k * h : 0)]))]), ...rad(s)]),
    t(stab(0.13, 0.13, 4.5, 10), EISEN, -0.02, [0, 1.62, 0], QUER), t(quader(2.6, 0.3, 0.34), HOLZ, -0.02, [0, 1.5, 0]), t(quader(2.2, 0.42, 0.16), HOLZ, 0, [0, 1.5, 1.5]), t(quader(2.2, 0.3, 0.3), HOLZ, 0, [0, 0.35, 3.8]), t(reif(0.22, 0.05, 14), EISEN, 0.1, [0, 0.35, 4.15], [PI / 2, 0, 0]),      // Achse, Riegel, Protzring
    t(platte([[1.0, 1.55], [2.2, 1.3], [2.3, 1.42], [2.3, 1.7]], 0.7), HOLZ, 0.14, [0, 0, 0]), t(stab(0.03, 0.03, 0.5, 6), HOLZ, 0.2, [0, 1.62, 2.5], LAENGS)]);      // Richtkeil mit Griff
}

// ---- Geschosse --------------------------------------------------------------------------------------------
const glieder = (n, a, b, r) => reihe(n, i => t(reif(r, r * 0.27, 10, 5), EISEN, i % 2 ? 0.16 : 0.24, [a + (b - a) * (i + 0.5) / n, 0, 0], [i % 2 ? PI / 2 : 0, 0, 0], [1.45, 0.82, 1]));
const kreuzband = (r, d, h) => [t(ring(r - 0.03, r + 0.03, d, 28), BRONZE, h), t(ring(r - 0.03, r + 0.03, d, 28), BRONZE, h, undefined, QUER)];
export const GESCHOSSFORM = {
  kugel: () => guss([t(rund(0.8, 24), EISEN, 0.08), t(reif(0.8, 0.022, 28, 4), EISEN, -0.12, undefined, [0.5, 0.4, 0]), t(stab(0.09, 0.11, 0.06, 8), EISEN, -0.06, [0.38, 0.71, 0], [0, 0, -0.49])]),      // Gussnaht und Angusszapfen
  bombe: () => { const l = [[0, 1.42, 0], [0.04, 1.66, 0.02], [0.14, 1.86, 0.06], [0.3, 1.98, 0.08], [0.46, 1.98, 0.04]]; return guss([t(rund(1.22, 26), EISEN, -0.02), ...kreuzband(1.22, 0.09, 0.08), ...reihe(12, (_, a) => t(rund(0.06, 6), BRONZE, 0.35, [cos(a) * 1.25, 0, sin(a) * 1.25])),
    t(dreh([[0.42, 1.1], [0.42, 1.24], [0.34, 1.28], [0.34, 1.42], [0.4, 1.45], [0.4, 1.5], [0.12, 1.5]], 16), BRONZE, 0.12), ...schlauch(l, 0.055)(HOLZ, 0.3), t(rund(0.12, 7), LICHT, 0.85, l[4]), ...reihe(5, (_, a) => t(kegel(0.03, 0.26, 4), LICHT, 0.95, [0.46 + cos(a) * 0.2, 1.98 + sin(a) * 0.2, 0.04], [0, 0, a - PI / 2])),
    ...[-1, 1].map(s => t(reif(0.2, 0.04, 14), EISEN, 0.14, [s * 1.3, 0.42, 0.42], [0.3, s * 0.8, 0]))]); },
  kette: () => guss([...[-1, 1].flatMap(s => [t(rund(0.62, 22), EISEN, 0.08, [s * 2, 0, 0]), t(ring(0.6, 0.65, 0.07, 24), BRONZE, 0.1, [s * 2, 0, 0], QUER), t(reif(0.14, 0.045, 12), EISEN, 0.2, [s * 1.32, 0, 0]), ...reihe(6, (_, a) => t(kegel(0.08, 0.2, 5), EISEN, 0.2, [s * 2.32, cos(a) * 0.55, sin(a) * 0.55], [a, 0, 0]))]), ...glieder(9, -1.22, 1.22, 0.15)]),
  ranke: () => { const wende = (p, q) => Array.from({ length: 13 }, (_, i) => { const k = i / 12, a = p + k * PI * 1.5 * q, r = 0.1 + 0.68 * sin(PI * (0.08 + k * 0.84)); return [cos(a) * r, sin(a) * r, 1 - k * 2.1]; }); return guss([t(dreh([[0, -1.05], [0.2, -0.95], [0.46, -0.62], [0.62, -0.2], [0.62, 0.2], [0.48, 0.6], [0.24, 0.95], [0.07, 1.2], [0, 1.45]], 14), RANKE, 0.05, undefined, LAENGS), ...reihe(3, (_, a) => schlauch(wende(a, 1), 0.07)(HOLZ, 0.06)), ...reihe(2, (_, a) => schlauch(wende(a + 1, -1), 0.05)(RANKE, 0.24)),
    ...reihe(15, i => { const a = i * 2.4, z = 0.75 - i * 0.1, r = 0.3 + 0.42 * sin(PI * (0.15 + i / 15 * 0.7)); return t(kegel(0.055, 0.36, 5), HOLZ, 0.28, [cos(a) * r, sin(a) * r, z], [0, 0, a - PI / 2]); }), ...reihe(5, (_, a) => t(platte([[0, -0.16], [0.35, -0.02], [0.6, 0], [0.35, 0.02], [0, 0.16], [-0.2, 0]], 0.03), RANKE, 0.3, [cos(a) * 0.3, sin(a) * 0.3, 1.1], [0.4 * -sin(a), 0.4 * cos(a), a])), ...reihe(3, (_, a) => t(rund(0.07, 6), HERZ, 0.8, [cos(a + 0.5) * 0.6, sin(a + 0.5) * 0.6, -0.15]))]); },
  bohrer: () => { const P = [], n = 84; for (let i = 0; i < n; i++) for (const k of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const f = (i + k[0]) / n, a = f * PI * 9, r = 0.74 * (1 - f) + 0.03, q = k[1] ? r + 0.13 * (1 - f * 0.7) : r * 0.92; P.push(cos(a) * q, sin(a) * q, 0.45 - f * 2.9 + (k[1] ? 0.05 : 0)); }
    const wendel = new T.BufferGeometry(); wendel.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); wendel.computeVertexNormals();
    const zahn = (z, r, k, h) => [t(dreh([[0.1, -0.07], [r, -0.07], [r, 0.07], [0.1, 0.07]], 24), BRONZE, h, [0, 0, z], LAENGS), ...reihe(k, (_, a) => t(quader(0.09, 0.13, 0.12), BRONZE, h + 0.06, [cos(a) * (r + 0.05), sin(a) * (r + 0.05), z], [0, 0, a - PI / 2]))];
    return guss([t(dreh([[0, 2.55], [0.06, 2.35], [0.7, -0.35], [0.72, -0.45], [0, -0.45]], 24), EISEN, 0.1, undefined, LAENGS), t(wendel, BRONZE, 0.3), ...zahn(0.6, 0.78, 18, 0.12), ...zahn(1.0, 0.56, 13, 0.2), ...zahn(1.35, 0.7, 16, 0.06).slice(1), t(ring(0.52, 0.72, 0.07, 24), BRONZE, 0.1, [0, 0, 1.35], LAENGS), ...reihe(3, (_, a) => t(quader(1.1, 0.12, 0.08), EISEN, 0.12, [0, 0, 1.36], [0, 0, a / 2])), t(stab(0.16, 0.16, 1.4, 10), EISEN, 0.05, [0, 0, 1.1], LAENGS), t(rund(0.17, 10), LICHT, 0.75, [0, 0, 1.85]), ...reihe(4, (_, a) => t(stab(0.035, 0.035, 0.85, 5), EISEN, 0.2, [cos(a) * 0.42, sin(a) * 0.42, 0.98], LAENGS))]); },
  lanze: () => guss([t(dreh([[0, -8], [0.16, -6.6], [0.24, -4], [0.2, 1], [0.34, 2.4], [0.2, 3], [0.08, 5], [0, 8]], 6), LICHT, 0.86, undefined, LAENGS), ...[-1.4, -2.4, 0.4].map((z, i) => t(reif(0.62 - i * 0.12, 0.03, 24, 4), LICHT, 0.7, [0, 0, z], [0.12 * (i - 1), 0, 0])), ...reihe(4, (_, a) => t(dreh([[0, -1.1], [0.09, -0.2], [0, 1.3]], 4), LICHT, 0.95, [cos(a) * 0.62, sin(a) * 0.62, -0.6 + (_ % 2) * 1.2], LAENGS))]),
};
// Knochenkrähe: Schädel, Wirbel, Rippen, Schwanzfedern. Die Schwingen bleiben eigene Netze, damit sie schlagen
export const kraeheForm = () => guss([
  t(dreh([[0, -0.36], [0.2, -0.3], [0.29, -0.08], [0.25, 0.14], [0.12, 0.3], [0, 0.34]], 14), NEBEL, 0.5, [0, 0.22, -1.05], LAENGS), t(kegel(0.13, 0.75, 6), BRONZE, 0.1, [0, 0.16, -1.65], [-PI / 2 - 0.14, 0, 0]), t(kegel(0.08, 0.5, 5), BRONZE, -0.02, [0, 0.03, -1.48], [-PI / 2 + 0.1, 0, 0]), ...[-1, 1].map(s => t(rund(0.075, 7), HERZ, 0.85, [s * 0.21, 0.29, -1.2])),
  ...reihe(9, i => t(rund(0.1 - i * 0.004, 7), NEBEL, 0.42, [0, 0.16 + sin(i * 0.4) * 0.06, -0.72 + i * 0.2])), ...reihe(5, i => t(reif(0.34 - Math.abs(i - 1.5) * 0.05, 0.035, 16, 5), NEBEL, 0.46, [0, -0.1, -0.45 + i * 0.2], [0.25, 0, 0], [0.8, 1, 1])), t(rund(0.17, 9), HERZ, 0.7, [0, -0.08, -0.15]),
  ...reihe(5, i => t(platte([[0, -0.09], [0.9, -0.13], [1.15, 0], [0.9, 0.13], [0, 0.09]], 0.03), ROBE, 0.02 + (i % 2) * 0.1, [(i - 2) * 0.09, 0.14, 0.95], [0, (i - 2) * 0.22, PI / 2])), ...[-1, 1].flatMap(s => schlauch([[s * 0.12, -0.36, 0.2], [s * 0.18, -0.6, 0.45], [s * 0.18, -0.55, 0.8]], 0.035)(NEBEL, 0.3))]);
export const schwinge = s => { const k = [[0.1, 0.1, -0.25], [s * 0.95, 0.24, -0.5], [s * 1.9, 0.16, -0.2], [s * 2.6, 0.08, 0.1]]; return guss([...schlauch(k, [0.075, 0.035], 6)(NEBEL, 0.46), ...k.slice(1, 3).map(o => t(rund(0.1, 7), NEBEL, 0.52, o)),
  ...reihe(9, i => { const f = (i + 0.6) / 9 * 3, j = Math.min(2, f | 0), a = k[j], b = k[j + 1], o = a.map((v, n) => v + (b[n] - v) * (f - j)), l = 0.95 + i * 0.07; return t(platte([[0, -0.08], [l * 0.7, -0.14], [l, -0.02], [l * 0.8, 0.12], [0, 0.08]], 0.03), ROBE, (i % 2) * 0.12 - 0.02, [o[0], o[1] - 0.03 - (i % 2) * 0.02, o[2]], [0, s * (i * 0.085), PI / 2]); })]); };

// ---- Lager rund um die Kanone: Pulverfass, Schanzkorb, Munitionskiste --------------------------------------
export const LAGERFORM = {
  fass: () => guss([t(dreh([[0, -0.85], [0.56, -0.85], [0.66, -0.4], [0.7, 0], [0.66, 0.4], [0.56, 0.85], [0.5, 0.85], [0.5, 0.78], [0, 0.78]], 22), HOLZ, 0.06), ...[-0.68, -0.32, 0.32, 0.68].map(y => t(ring(0.56, 0.715 - y * y * 0.24, 0.045, 22), EISEN, 0, [0, y, 0])), ...reihe(14, (_, a) => t(quader(0.02, 1.3, 0.03), HOLZ, -0.22, [cos(a) * 0.695, 0, sin(a) * 0.695], [0, -a, 0], [1, 0.42, 1])), t(rund(0.06, 7), BRONZE, 0.2, [0, 0.8, 0.2])]),
  korb: () => guss([t(dreh([[0, -1.2], [1, -1.2], [1.12, 1.1], [0.95, 1.1], [0.9, 0.95], [0, 1.15]], 22), HOLZ, -0.12), ...reihe(9, i => t(reif(1.03 + i * 0.013, 0.085, 26, 5), HOLZ, i % 2 ? 0.02 : 0.12, [0, -1.05 + i * 0.25, 0], LAENGS)), ...reihe(13, (_, a) => t(stab(0.05, 0.06, 2.75, 5), HOLZ, 0.18, [cos(a) * 1.12, 0.1, sin(a) * 1.12])), ...reihe(9, i => { const a = i * 2.4, q = 0.25 + (i % 3) * 0.24; return t(rund(0.17 + (i % 2) * 0.06, 6), FELS, 0.08, [cos(a) * q, 1.1, sin(a) * q]); })]),
  kiste: () => guss([t(quader(1.78, 1.13, 1.78), HOLZ, -0.14), ...[-0.42, 0, 0.42].flatMap(y => [t(quader(1.86, 0.36, 1.8), HOLZ, 0.06, [0, y, 0]), t(quader(1.8, 0.36, 1.86), HOLZ, 0.06, [0, y, 0])]), ...[-1, 1].flatMap(a => [-1, 1].map(b => t(quader(0.2, 1.25, 0.2), HOLZ, 0.14, [a * 0.88, 0, b * 0.88]))), ...reihe(4, (_, a) => [-1, 1].flatMap(k => [-1, 1].map(y => t(rund(0.045, 5), EISEN, 0.25, [cos(a) * 0.99 - sin(a) * k * 0.88, y * 0.42, sin(a) * 0.99 + cos(a) * k * 0.88])))), ...[-1, 1].map(s => t(reif(0.17, 0.035, 10, 5, PI), EISEN, 0.12, [s * 0.95, 0.12, 0], [PI, PI / 2, 0]))]),
};
