// Balliste als bewegliches Modell: Podest, Drehkranz, geschwungener Bogen mit Sehne, Bolzen, Winde und Schütze.
// Dreht sich zur Stellung des Spielers und spannt sichtbar, je näher der nächste Schuss rückt. Vorn ist -z.
import * as T from './lib/three.js';
import * as W from './welt.js';
import { verschmelze } from './natur.js';

const { sin, cos, max, min, abs, hypot, exp, PI } = Math, B = (x, y, z) => new T.BoxGeometry(x, y, z), Z = (r, h, n = 8, o = r) => new T.CylinderGeometry(o, r, h, n);
const F = { stein: 1, akzent: 2, licht: 5, eisen: 7, holz: 8, robe: 9, bronze: 10 };
export const HOEHE = 6.3;      // Drehpunkt über dem Mauerstein
const ZIEHT = 3.4;             // so weit wandert die Sehne beim Spannen nach hinten
let formen = null; const alle = [];

function baueFormen() {
  const fuss = [[B(6.4, 0.45, 6.4), F.holz, 0.26, 0, 4.1, 0], [B(6.9, 0.3, 0.6), F.holz, 0.05, 0, 3.75, 3], [B(6.9, 0.3, 0.6), F.holz, 0.05, 0, 3.75, -3], [Z(1.7, 0.6, 10), F.eisen, 0.12, 0, 4.6, 0], [Z(0.75, 1.5, 8), F.holz, 0.12, 0, 5.4, 0]];
  for (const s of [-1, 1]) for (const t of [-1, 1]) fuss.push([B(0.6, 4.6, 0.6), F.holz, 0.08, s * 2.6, 1.8, t * 2.6]); for (const s of [-1, 1]) { fuss.push([B(0.35, 5.6, 0.35), F.holz, 0.16, s * 2.75, 2, 0, 0.85], [B(0.35, 5.6, 0.35), F.holz, 0.16, 0, 2, s * 2.75, 0, 0, 0.85]); }
  // Lafette mit Spannrahmen, Führung und Winde
  const kopf = [[B(1.15, 0.95, 10.4), F.holz, 0.3, 0, 0, 0.9], [B(0.28, 0.3, 9.4), F.bronze, 0.3, 0.42, 0.6, 0.7], [B(0.28, 0.3, 9.4), F.bronze, 0.3, -0.42, 0.6, 0.7], [B(5.2, 0.45, 1.7), F.holz, 0.12, 0, 1.75, -3.4], [B(5.2, 0.45, 1.7), F.holz, 0.12, 0, -0.95, -3.4], [B(5.4, 0.16, 1.9), F.bronze, 0.25, 0, 2.02, -3.4], [B(5.4, 0.16, 1.9), F.bronze, 0.25, 0, -1.22, -3.4]];
  for (const s of [-1, 1]) { kopf.push([Z(0.72, 2.4), F.robe, 0.3, s * 1.75, 0.4, -3.4], [Z(0.5, 0.5), F.bronze, 0.35, s * 1.75, 2.3, -3.4], [Z(0.5, 0.5), F.bronze, 0.35, s * 1.75, -1.5, -3.4], [Z(0.12, 1.1, 5), F.eisen, 0.2, s * 0.9, 0.1, 5.3, 0, 0, PI / 2], [new T.TorusGeometry(0.95, 0.14, 5, 12), F.bronze, 0.25, s * 1.5, 0.1, 5.3, 0, PI / 2]); for (let i = 0; i < 3; i++) kopf.push([B(0.16, 2.9, 0.2), F.holz, 0.25, s * 1.5, 0.1, 5.3, i * PI / 3]); }
  kopf.push([Z(0.42, 1.6), F.holz, 0.05, 0, 0.1, 5.3, 0, 0, PI / 2]);
  // Rotes Tuch vor dem Podest, hängt am Drehkranz und zeigt immer zum Spieler
  const kranz = [[B(3.4, 3, 0.18), F.robe, 0.24, 0, -3.5, -3.5], [B(4, 0.3, 0.4), F.bronze, 0.3, 0, -2, -3.5], [new T.ConeGeometry(1.2, 1.3, 3), F.robe, 0.24, 0, -5.4, -3.5, 0, 0, PI, 1.4, 1, 0.14], [B(0.4, 1.7, 0.1), F.bronze, 0.4, 0, -3.5, -3.66], [B(1.5, 0.4, 0.1), F.bronze, 0.4, 0, -3.2, -3.66]];
  // Arm entlang +x, zur Spitze hin nach hinten geschwungen; der Gelenkpunkt liegt im Spannrahmen
  const arm = [[B(2.7, 0.95, 0.75), F.bronze, 0.16, 1.25, 0, 0, 0, -0.02], [B(2.5, 0.75, 0.6), F.bronze, 0.24, 3.55, 0.08, 0.3, 0, -0.28], [B(2, 0.55, 0.5), F.bronze, 0.3, 5.4, 0.16, 0.65, 0, -0.08], [B(0.7, 0.9, 0.7), F.eisen, 0.3, 6.3, 0.16, 0.6]], spiegel = arm.map(([g, r, p, x, y, z, a = 0, b = 0]) => [g.clone(), r, p, -x, y, z, a, -b]);
  const bolzen = [[Z(0.2, 8.6, 6), F.holz, 0.45, 0, 0, 0, PI / 2], [B(1.5, 0.12, 1.5), F.robe, 0.35, 0, 0, 3.4], [B(0.12, 1.5, 1.5), F.robe, 0.35, 0, 0, 3.4]], spitze = [[new T.ConeGeometry(0.62, 2.1, 4), F.eisen, 0.4, 0, 0, -5, -PI / 2]], glut = [[new T.ConeGeometry(0.7, 2.3, 4), F.licht, 0.85, 0, 0, -5, -PI / 2]];
  const mann = [[new T.ConeGeometry(0.85, 2.5, 7), F.robe, -0.08, 0, 1.25, 0], [new T.CylinderGeometry(0.3, 0.62, 1.05, 6), F.robe, -0.12, 0, 2.6, 0], [B(0.75, 0.42, 0.3), F.eisen, -0.3, 0, 2.6, -0.45], [B(0.17, 0.17, 0.1), F.licht, 0.8, 0.18, 2.66, -0.62], [B(0.17, 0.17, 0.1), F.licht, 0.8, -0.18, 2.66, -0.62], [B(0.3, 0.3, 1.8), F.robe, 0, 0.6, 1.8, -0.8, 0.3], [B(0.3, 0.3, 1.8), F.robe, 0, -0.6, 1.8, -0.8, 0.3]];
  return Object.fromEntries(Object.entries({ fuss, kopf, kranz, rechts: arm, links: spiegel, bolzen, spitze, glut, mann, sehne: [[B(1, 1, 1), F.licht, 0.72]] }).map(([k, v]) => [k, verschmelze(v.map(t => (t[0].index ? t : [mitIndex(t[0]), ...t.slice(1)])))]));
}
function mitIndex(g) { g.setIndex([...Array(g.attributes.position.count).keys()]); return g; }

function baue(stoff) {
  const n = k => new T.Mesh(formen[k], stoff), g = new T.Group(), kranz = new T.Group(), kopf = new T.Group(), pfeil = new T.Group(), rechts = n('rechts'), links = n('links'), mann = n('mann'), sehnen = [n('sehne'), n('sehne')], glut = n('glut'), spitze = n('spitze');
  kranz.position.y = HOEHE; mann.position.set(0, -1.9, 7.1); mann.scale.setScalar(1.15); rechts.position.set(1.75, 0.4, -3.4); links.position.set(-1.75, 0.4, -3.4); pfeil.position.set(0, 0.95, 0); pfeil.add(n('bolzen'), spitze, glut); kopf.add(n('kopf'), rechts, links, pfeil, ...sehnen); kranz.add(kopf, n('kranz'), mann); g.add(n('fuss'), kranz); mann.position.z = 4.6; mann.position.x = 2.6;
  return { g, kranz, kopf, rechts, links, sehnen, pfeil, glut, spitze, mann };
}
const spanne = (m, a, b, d) => { const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), v.normalize()); m.scale.set(l, d, d); };

// Neue Burg: alte Modelle weg, je Balliste eines auf ihren Stein stellen
export function stelleAuf(w, gruppe, stoff) {
  formen ||= baueFormen(); for (const a of alle) gruppe.remove(a.g); alle.length = 0;
  for (const b of w.wehr.ballisten) { const a = Object.assign(baue(stoff), { b, da: true, zug: 0, yaw: Math.atan2(-b.q.x, -b.q.z), neig: 0.2, beben: 0 }); a.g.position.set(b.q.fuss[0], b.q.fuss[1], b.q.fuss[2]); gruppe.add(a.g); alle.push(a); }
}
// Ein Bild weiter. wartet(q) = Schuss steht in dieser Runde noch aus, scharf = Gegenwehr ist an, fort(a) = Balliste ist gerade gefallen
export function bewege(w, ort, dt, zeit, wartet, scharf, fort) {
  let anders = false; for (const a of alle) {
    const q = a.b.q; if (!a.da) continue; if (!q.da || !q.vox.some(i => w.s[i] === q.id)) { a.da = a.g.visible = false; anders = true; fort(a); continue; }
    const dx = ort.x - q.fuss[0], dz = ort.z - q.fuss[2], l = hypot(dx, dz) || 1, soll = Math.atan2(-dx, -dz), d = Math.atan2(sin(soll - a.yaw), cos(soll - a.yaw)), k = 1 - exp(-dt * 2.2), h = W.boden(w, ort.x, ort.z) - q.fuss[1] - HOEHE, neig = max(-0.35, min(0.6, Math.atan2(h + 15 * (l / 105) ** 2, l)));
    if (abs(d) > 0.02) anders = true; a.yaw += d * k; a.neig += (neig - a.neig) * k; const bereit = scharf ? wartet(q) ? 1 : max(0, min(1, 1.34 - a.b.takt / 3)) : 0.15; if (a.schuss) { a.schuss = false; a.zug = 0; a.beben = 1; } a.zug += (bereit - a.zug) * (1 - exp(-dt * 1.6)); a.beben *= exp(-dt * 5);
    const zug = a.zug, arm = zug * 0.42 + sin(zeit * 70) * a.beben * 0.12, spitze = s => [s * (1.75 + 6.3 * cos(arm) - 0.6 * sin(arm)), 0.56, -3.4 + 6.3 * sin(arm) + 0.6 * cos(arm)], z = -2.5 + 0.55 + zug * (ZIEHT + 1.6), nuss = [0, 0.95, z];
    a.kranz.rotation.y = a.yaw; a.kopf.rotation.x = a.neig; a.kopf.position.z = a.beben * 0.9; a.rechts.rotation.y = -arm; a.links.rotation.y = arm; spanne(a.sehnen[0], spitze(1), nuss, 0.2); spanne(a.sehnen[1], spitze(-1), nuss, 0.2);
    a.pfeil.visible = zug > 0.08; a.pfeil.position.z = z - 4.4; const heiss = scharf && zug > 0.8; a.glut.visible = heiss; a.spitze.visible = !heiss; a.mann.position.y = -1.9 + abs(sin(zeit * (heiss ? 1.2 : 5) + q.id)) * (heiss ? 0.08 : 0.28);
  }
  return anders;
}
export const schuss = q => { const a = alle.find(a => a.b.q === q); if (a) a.schuss = true; };
