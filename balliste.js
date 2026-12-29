// Balliste als kleines, bewegliches Modell aus wenigen groben Formen: Podest, Schaft, Bogen mit Sehne, Bolzen.
// Dreht sich zur Stellung des Spielers und spannt sichtbar, je näher der nächste Schuss rückt. Vorn ist -z.
import * as T from './lib/three.js';
import * as W from './welt.js';
import { verschmelze } from './natur.js';

const { sin, cos, max, min, abs, hypot, exp, PI } = Math, B = (x, y, z) => new T.BoxGeometry(x, y, z);
const F = { licht: 5, eisen: 7, holz: 8, robe: 9, bronze: 10 };
export const HOEHE = 3.7;      // Drehpunkt über dem Mauerstein
const VORN = -1.6, SEITE = 0.95, ARM = [2.55, 0.35], ZIEHT = 2.5;      // Bogen vor dem Drehpunkt, Gelenk neben der Mitte, Armspitze, Weg der Sehne
let formen = null; const alle = [];

function baueFormen() {      // wenige grobe Formen, passend zu den Blöcken der Burg
  const arm = s => [[B(1.5, 0.55, 0.5), F.bronze, 0.3, s * 0.7, 0, 0], [B(1.45, 0.45, 0.45), F.bronze, 0.4, s * 1.95, 0, 0.2, 0, -s * 0.25]];
  return Object.fromEntries(Object.entries({
    fuss: [[B(2.4, 0.5, 2.4), F.holz, 0.06, 0, 0.25, 0], [B(0.9, 2.8, 0.9), F.holz, 0.12, 0, 1.6, 0], [B(2.8, 0.4, 2.8), F.holz, 0.24, 0, 3, 0]],
    kopf: [[B(0.75, 0.6, 5.4), F.holz, 0.3, 0, 0, 0.4], [B(2.7, 0.35, 0.9), F.holz, 0.1, 0, 0.85, VORN], [B(0.6, 1.1, 0.8), F.robe, 0.3, SEITE, 0.2, VORN], [B(0.6, 1.1, 0.8), F.robe, 0.3, -SEITE, 0.2, VORN]],
    rechts: arm(1), links: arm(-1), bolzen: [[B(0.2, 0.2, 4.2), F.holz, 0.45]], spitze: [[new T.ConeGeometry(0.36, 1.1, 4), F.eisen, 0.4, 0, 0, -2.5, -PI / 2]], glut: [[new T.ConeGeometry(0.4, 1.2, 4), F.licht, 0.85, 0, 0, -2.5, -PI / 2]], sehne: [[B(1, 1, 1), F.licht, 0.7]],
  }).map(([k, v]) => [k, verschmelze(v.map(t => (t[0].index ? t : [mitIndex(t[0]), ...t.slice(1)])))]));
}
function mitIndex(g) { g.setIndex([...Array(g.attributes.position.count).keys()]); return g; }

function baue(stoff) {
  const n = k => new T.Mesh(formen[k], stoff), g = new T.Group(), kopf = new T.Group(), pfeil = new T.Group(), rechts = n('rechts'), links = n('links'), sehnen = [n('sehne'), n('sehne')], glut = n('glut'), spitze = n('spitze');
  kopf.rotation.order = 'YXZ'; kopf.position.y = HOEHE; rechts.position.set(SEITE, 0.25, VORN); links.position.set(-SEITE, 0.25, VORN); pfeil.position.y = 0.45; pfeil.add(n('bolzen'), spitze, glut); kopf.add(n('kopf'), rechts, links, pfeil, ...sehnen); g.add(n('fuss'), kopf); g.scale.setScalar(1.25);
  return { g, kopf, rechts, links, sehnen, pfeil, glut, spitze };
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
    const dx = ort.x - q.fuss[0], dz = ort.z - q.fuss[2], l = hypot(dx, dz) || 1, soll = Math.atan2(-dx, -dz), d = Math.atan2(sin(soll - a.yaw), cos(soll - a.yaw)), k = 1 - exp(-dt * 2.2), h = W.boden(w, ort.x, ort.z) - q.fuss[1] - HOEHE * 1.25, neig = max(-0.35, min(0.6, Math.atan2(h + 15 * (l / 105) ** 2, l)));
    if (abs(d) > 0.02) anders = true; a.yaw += d * k; a.neig += (neig - a.neig) * k; const bereit = scharf ? wartet(q) ? 1 : max(0, min(1, 1.34 - a.b.takt / 3)) : 0.15; if (a.schuss) { a.schuss = false; a.zug = 0; a.beben = 1; } a.zug += (bereit - a.zug) * (1 - exp(-dt * 1.6)); a.beben *= exp(-dt * 5);
    const zug = a.zug, arm = zug * 0.42 + sin(zeit * 70) * a.beben * 0.12, ende = s => [s * (SEITE + ARM[0] * cos(arm) - ARM[1] * sin(arm)), 0.3, VORN + ARM[0] * sin(arm) + ARM[1] * cos(arm)], z = VORN + ARM[1] + zug * ZIEHT, nuss = [0, 0.45, z];
    a.kopf.rotation.set(a.neig, a.yaw, 0); a.rechts.rotation.y = -arm; a.links.rotation.y = arm; spanne(a.sehnen[0], ende(1), nuss, 0.13); spanne(a.sehnen[1], ende(-1), nuss, 0.13);
    a.pfeil.visible = zug > 0.08; a.pfeil.position.z = z - 2.1; const heiss = scharf && zug > 0.8; a.glut.visible = heiss; a.spitze.visible = !heiss;
  }
  return anders;
}
export const schuss = q => { const a = alle.find(a => a.b.q === q); if (a) a.schuss = true; };
