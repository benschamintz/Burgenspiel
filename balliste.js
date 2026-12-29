// Die Besatzung als kleine, bewegliche Modelle aus wenigen groben Formen: Balliste, Katapult, Meisterschütze.
// Alle drehen sich zur Stellung des Spielers und spannen sichtbar, je näher der nächste Schuss rückt. Vorn ist -z.
import * as T from './lib/three.js';
import * as W from './welt.js';
import { POSTEN, steht } from './wehr.js';
import { verschmelze } from './natur.js';

const { sin, cos, max, min, abs, hypot, exp, PI } = Math, B = (x, y, z) => new T.BoxGeometry(x, y, z);
const F = { stein: 1, licht: 5, eisen: 7, holz: 8, robe: 9, bronze: 10 };
export const HOEHE = 3.7;      // Drehpunkt über dem Mauerstein
const VORN = -1.6, SEITE = 0.95, ARM = [2.55, 0.35], ZIEHT = 2.5;      // Bogen vor dem Drehpunkt, Gelenk neben der Mitte, Armspitze, Weg der Sehne
let formen = null; const alle = [];

function baueFormen() {      // wenige grobe Formen, passend zu den Blöcken der Burg
  const arm = s => [[B(1.5, 0.55, 0.5), F.bronze, 0.3, s * 0.7, 0, 0], [B(1.45, 0.45, 0.45), F.bronze, 0.4, s * 1.95, 0, 0.2, 0, -s * 0.25]];
  return Object.fromEntries(Object.entries({
    fuss: [[B(2.4, 0.5, 2.4), F.holz, 0.06, 0, 0.25, 0], [B(0.9, 2.8, 0.9), F.holz, 0.12, 0, 1.6, 0], [B(2.8, 0.4, 2.8), F.holz, 0.24, 0, 3, 0]],
    kopf: [[B(0.75, 0.6, 5.4), F.holz, 0.3, 0, 0, 0.4], [B(2.7, 0.35, 0.9), F.holz, 0.1, 0, 0.85, VORN], [B(0.6, 1.1, 0.8), F.robe, 0.3, SEITE, 0.2, VORN], [B(0.6, 1.1, 0.8), F.robe, 0.3, -SEITE, 0.2, VORN]],
    rechts: arm(1), links: arm(-1), bolzen: [[B(0.2, 0.2, 4.2), F.holz, 0.45]], spitze: [[new T.ConeGeometry(0.36, 1.1, 4), F.eisen, 0.4, 0, 0, -2.5, -PI / 2]], glut: [[new T.ConeGeometry(0.4, 1.2, 4), F.licht, 0.85, 0, 0, -2.5, -PI / 2]], sehne: [[B(1, 1, 1), F.licht, 0.7]],
    // Katapult: Rahmen auf Rädern, Bock mit Querbalken, Wurfarm mit Löffel
    rahmen: [...[1, -1].flatMap(s => [[B(0.6, 0.6, 6), F.holz, 0.12, s * 1.5, 1, 0], [B(0.5, 3.4, 0.6), F.holz, 0.24, s * 1.5, 2.8, -0.7], [B(0.45, 2.9, 0.45), F.holz, 0.1, s * 1.5, 2.3, 0.7, 0.75], [B(0.4, 1.7, 1.7), F.holz, 0.32, s * 2.1, 0.85, 1.9], [B(0.4, 1.7, 1.7), F.holz, 0.32, s * 2.1, 0.85, -1.9], [B(0.5, 0.6, 0.6), F.bronze, 0.4, s * 2.15, 0.85, 1.9], [B(0.5, 0.6, 0.6), F.bronze, 0.4, s * 2.15, 0.85, -1.9]]), [B(3.6, 0.6, 0.6), F.holz, 0.1, 0, 1, 2.6], [B(3.6, 0.6, 0.6), F.holz, 0.1, 0, 1, -2.6], [B(3.7, 0.7, 0.7), F.robe, 0.35, 0, 4.5, -0.7]],
    arm: [[B(0.55, 5.2, 0.55), F.holz, 0.4, 0, 2.4, 0], [B(1.7, 0.5, 1.5), F.bronze, 0.35, 0, 5, 0.3], [B(1.1, 1.1, 1.1), F.robe, 0.2, 0, 0, 0]], last: [[B(1.25, 1.25, 1.25), F.stein, 0.3, 0, 5.1, 1.1]], brand: [[B(1.4, 1.4, 1.4), F.licht, 0.85, 0, 5.1, 1.1]],
    // Schütze: Beine und Umhang, darüber Kapuze; Arme mit Bogen kippen zum Zielen
    leib: [[B(1, 1.3, 0.8), F.holz, 0.05, 0, 0.65, 0], [B(1.5, 1.7, 1), F.robe, 0.4, 0, 2.1, 0], [B(1.7, 1.1, 0.5), F.robe, 0.2, 0, 2.3, 0.6], [B(0.8, 0.8, 0.8), F.bronze, 0.75, 0, 3.35, -0.1], [B(1.15, 0.6, 1.1), F.robe, 0.55, 0, 3.8, 0.1], [B(1.15, 0.9, 0.35), F.robe, 0.3, 0, 3.4, 0.5], [B(0.4, 1.7, 0.4), F.holz, 0.5, 0.5, 2.9, 1, 0.2]],
    arme: [[B(0.35, 0.35, 1.6), F.robe, 0.5, 0.35, 0, -0.8], [B(0.22, 1.5, 0.35), F.bronze, 0.6, 0, 0.7, -1.55, -0.25], [B(0.22, 1.5, 0.35), F.bronze, 0.6, 0, -0.7, -1.55, 0.25]], pfeil: [[B(0.16, 0.16, 2), F.licht, 0.55, 0, 0, -1]], pfeilglut: [[B(0.4, 0.4, 0.5), F.licht, 0.95, 0, 0, -2.1]],
  }).map(([k, v]) => [k, verschmelze(v.map(t => (t[0].index ? t : [mitIndex(t[0]), ...t.slice(1)])))]));
}
function mitIndex(g) { g.setIndex([...Array(g.attributes.position.count).keys()]); return g; }

// Jede Bauart: Formen zusammensetzen und je Bild ausrichten. zug = wie weit gespannt (0…1), heiss = der nächste Schuss trifft dich
const netz = (k, stoff) => new T.Mesh(formen[k], stoff), gruppe = (...l) => { const g = new T.Group(); g.add(...l); g.rotation.order = 'YXZ'; return g; };
const ARTEN = {
  balliste: { hoehe: HOEHE, mass: 1.25, flink: 2.2, baue(stoff) {
    const n = k => netz(k, stoff), rechts = n('rechts'), links = n('links'), sehnen = [n('sehne'), n('sehne')], glut = n('glut'), spitze = n('spitze'), pfeil = gruppe(n('bolzen'), spitze, glut), kopf = gruppe(n('kopf'), rechts, links, pfeil, ...sehnen);
    kopf.position.y = HOEHE; rechts.position.set(SEITE, 0.25, VORN); links.position.set(-SEITE, 0.25, VORN); pfeil.position.y = 0.45; return { g: gruppe(n('fuss'), kopf), kopf, rechts, links, sehnen, pfeil, glut, spitze };
  }, bewege(a, zug, heiss, zeit) {
    const arm = zug * 0.42 + sin(zeit * 70) * a.beben * 0.12, ende = s => [s * (SEITE + ARM[0] * cos(arm) - ARM[1] * sin(arm)), 0.3, VORN + ARM[0] * sin(arm) + ARM[1] * cos(arm)], z = VORN + ARM[1] + zug * ZIEHT, nuss = [0, 0.45, z];
    a.kopf.rotation.set(a.neig, a.yaw, 0); a.rechts.rotation.y = -arm; a.links.rotation.y = arm; spanne(a.sehnen[0], ende(1), nuss, 0.13); spanne(a.sehnen[1], ende(-1), nuss, 0.13);
    a.pfeil.visible = zug > 0.08; a.pfeil.position.z = z - 2.1; a.glut.visible = heiss; a.spitze.visible = !heiss;
  } },
  katapult: { hoehe: 3, mass: 1.15, flink: 1.1, baue(stoff) { const last = netz('last', stoff), brand = netz('brand', stoff), arm = gruppe(netz('arm', stoff), last, brand); arm.position.set(0, 1.2, 0.4); return { g: gruppe(netz('rahmen', stoff), arm), arm, last, brand }; },
    bewege(a, zug, heiss, zeit) { a.g.rotation.y = a.yaw; a.arm.rotation.x = 1.35 * zug - 0.12 + sin(zeit * 40) * a.beben * 0.12; a.last.visible = zug > 0.4 && !heiss; a.brand.visible = heiss; } },
  schuetze: { hoehe: 2.6, mass: 1.1, flink: 3.5, baue(stoff) { const sehnen = [netz('sehne', stoff), netz('sehne', stoff)], glut = netz('pfeilglut', stoff), pfeil = gruppe(netz('pfeil', stoff), glut), arme = gruppe(netz('arme', stoff), pfeil, ...sehnen); arme.position.set(0, 2.6, -0.3); return { g: gruppe(netz('leib', stoff), arme), arme, sehnen, pfeil, glut }; },
    bewege(a, zug, heiss) { const z = -1.2 + zug * 1.3, nuss = [0, 0, z]; a.g.rotation.y = a.yaw; a.arme.rotation.x = a.neig - (1 - zug) * 0.5; spanne(a.sehnen[0], [0, 1.4, -1.3], nuss, 0.09); spanne(a.sehnen[1], [0, -1.4, -1.3], nuss, 0.09); a.pfeil.visible = zug > 0.15; a.pfeil.position.z = z; a.glut.visible = heiss; } },
};
const spanne = (m, a, b, d) => { const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), v.normalize()); m.scale.set(l, d, d); };

// Neue Burg: alte Modelle weg, je Posten eines auf seinen Stein stellen
export function stelleAuf(w, ort, stoff) {
  formen ||= baueFormen(); for (const a of alle) ort.remove(a.g); alle.length = 0;
  for (const b of w.wehr.posten) { const art = ARTEN[b.typ], a = Object.assign(art.baue(stoff), { b, art, da: true, wuchs: 1, zug: 0, yaw: Math.atan2(-b.q.x, -b.q.z), neig: 0.2, beben: 0 }); a.g.position.set(...b.q.fuss); a.g.scale.setScalar(art.mass); ort.add(a.g); alle.push(a); }
}
// Ein Bild weiter. wartet(q) = Schuss steht in dieser Runde noch aus, scharf = Gegenwehr ist an, fort(a) = Posten ist gerade gefallen
export function bewege(w, ort, dt, zeit, wartet, scharf, fort) {
  let anders = false; for (const a of alle) {
    const q = a.b.q, lebt = steht(w, q); if (a.da && !lebt) { a.da = a.g.visible = false; anders = true; fort(a); } else if (!a.da && lebt) { a.da = a.g.visible = true; a.wuchs = 0; a.zug = 0; } if (!a.da) continue;
    if (a.wuchs < 1) { a.wuchs = min(1, a.wuchs + dt / 1.3); const s = a.art.mass * max(0.01, a.wuchs); a.g.scale.set(s, a.art.mass * max(0.01, Math.floor(a.wuchs * 5) / 5), s); anders = true; }
    const dx = ort.x - q.fuss[0], dz = ort.z - q.fuss[2], l = hypot(dx, dz) || 1, soll = Math.atan2(-dx, -dz), d = Math.atan2(sin(soll - a.yaw), cos(soll - a.yaw)), k = 1 - exp(-dt * a.art.flink), h = W.boden(w, ort.x, ort.z) - q.fuss[1] - a.art.hoehe * a.art.mass, neig = max(-0.35, min(0.6, Math.atan2(h + 15 * (l / 105) ** 2, l)));
    if (abs(d) > 0.02) anders = true; a.yaw += d * k; a.neig += (neig - a.neig) * k; const bereit = scharf ? wartet(q) ? 1 : max(0, min(1, 1 - (a.b.takt - 1) / (POSTEN[a.b.typ].takt - 1))) : 0.15; if (a.schuss) { a.schuss = false; a.zug = 0; a.beben = 1; } a.zug += (bereit - a.zug) * (1 - exp(-dt * 1.6)); a.beben *= exp(-dt * 5); a.art.bewege(a, a.zug, scharf && a.zug > 0.8, zeit);
  }
  return anders;
}
export const schuss = q => { const a = alle.find(a => a.b.q === q); if (a) a.schuss = true; };
