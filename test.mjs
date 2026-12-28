// Regeln prüfen, danach spielen Bots ganze Belagerungen in eigenen Threads. Aufruf: node test.mjs
import assert from 'node:assert/strict';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import * as W from './welt.js';
import { BURGEN } from './burgen.js';
import { GESCHOSSE, KNOTEN } from './arsenal.js';

const platz = (w, name) => { const p = w.plaetze.find(p => p.name === name), x = Math.sin(p.a * Math.PI / 180) * p.d, z = -Math.cos(p.a * Math.PI / 180) * p.d; return { x, y: W.boden(w, x, z), z }; };
const still = w => w.winde.forEach(q => { q.x = q.z = 0; });
const fall = (w, ev = []) => { let n = 0; while (W.unruhig(w)) { assert(n++ < 1200, 'Körper fällt ewig'); ev.push(...W.takt(w, 1 / 60)); } return ev; };
const schiess = (w, s, x, y, z, k = 0.85, err = 0, r = Math.random) => { w.schuss = (w.schuss || 0) + 1; const e = () => (r() * 2 - 1) * err, a = W.ziele(w, s, x + e(), y + e(), z + e(), k), b = W.schuss(s, a.yaw, a.pitch, k), ev = []; while (!b.fertig) W.flug(w, b, 1 / 60, ev); fall(w, ev); W.neuerWind(w); return ev; };

const TESTS = {
  ...Object.fromEntries(Object.keys(BURGEN).map(o => [`${BURGEN[o].name}: steht von allein, alle Plätze erreichbar, jedes Herz zu sehen, keine leeren Teile`, () => {
    for (let s = 1; s <= 5; s++) { const w = W.neueWelt(s * 37, o), ev = [], da = new Set(w.p); for (const t of w.teile) if (t.id) { assert(da.has(t.id), t.name + ' ist leer'); w.wund.add(t.id); } W.statik(w, ev); assert.deepEqual(ev.map(e => e.k?.name), [], 'stürzt von allein ein'); assert.equal(w.herzen.length, 3);
      for (const a in W.SONDER) assert(w.sonder.some(q => q?.da && q.art === a), a + ' fehlt'); for (const q of w.sonder) if (q?.da) for (const i of q.vox) assert(w.m[i] === W.M[q.art] && w.s[i] === q.id, 'Stein unvollständig');
      for (const p of w.plaetze) { const o = platz(w, p.name); assert.equal(w.weg[W.knotenBei(o.x, o.z)], 2, `${p.name} nicht erreichbar, Gelände ${s * 37}`); }
      for (const h of w.herzen) { let n = 0; for (let k = 0; k < w.weg.length; k += 3) if (w.weg[k] === 2) { const [x, z] = W.punkt(k % W.NF, Math.floor(k / W.NF)); if (W.sichtFrei(w, x, W.boden(w, x, z) + 2.3, z, h)) n++; } assert(n > 4, `${h.name} nirgends zu sehen, Gelände ${s * 37}`); } }
  }])),
  'Sonderbausteine: Quader hält zwei Treffer, Eisen wirft Kugeln zurück, Bombarde bricht es'() {
    const vor = (w, q, art, k = 0.9) => { const l = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, c]) => { for (let i = 2; i < 40; i++) if (W.fest(w, q.x + a * i, q.y, q.z + c * i)) return false; return true; }); if (!l) return null; const b = { x: q.x + l[0] * 30, y: q.y, z: q.z + l[1] * 30, vx: -l[0] * 90, vy: 2, vz: -l[1] * 90, kraft: k, art, yaw: 0, pitch: 0, t: 0, fertig: false }, ev = []; w.schuss = (w.schuss || 0) + 1; while (!b.fertig) W.flug(w, b, 1 / 60, ev); return fall(w, ev); };
    let w = W.neueWelt(7), q = w.sonder.find(q => q?.art === 'platte'), e = vor(w, q, 'kugel'); assert(e.some(e => e.t === 'abprall') && q.da); e = vor(w, q, 'bombe'); assert(!q.da, 'Eisen hält Bombarde');
    w = W.neueWelt(7); const f = w.sonder.filter(q => q?.art === 'quader'); let ok = false; for (const q of f) { const e = vor(w, q, 'kugel', 0); if (!e) continue; if (e.some(e => e.t === 'riss' && e.q === q)) { assert(q.da); vor(w, q, 'kugel', 0); assert(!q.da); ok = true; break; } } assert(ok, 'kein Quader frei');
  },
  'Sonderbausteine: Schwebestein, Schlussstein, Pulverfass und Glocke wirken'() {
    const haue = (o, art, name) => { const w = W.neueWelt(7, o), q = w.sonder.find(q => q?.art === art && (!name || w.teile[q.teil].name === name)), ev = [], licht = w.m.filter(m => m === W.M.licht).length; for (let i = 0; i < 2 && q.da; i++) W.spreng(w, q.x, q.y, q.z, 1.7, ev); W.statik(w, ev); fall(w, ev); return { w, ev, q, licht }; };
    for (const o in BURGEN) { let r = haue(o, 'schwebe'); assert(r.ev.some(e => (e.t === 'faellt' || e.t === 'kippt') && e.k.name === r.w.teile[r.q.teil].name), o + ': schwebt weiter'); r = haue(o, 'schluss'); assert(r.ev.some(e => e.t === 'faellt' || e.t === 'kippt'), o + ': Bogen hält'); r = haue(o, 'pulver'); assert(r.ev.some(e => e.t === 'zuend')); r = haue(o, 'glocke'); assert(r.w.m.filter(m => m === W.M.licht).length < r.licht - 20, o + ': Fenster heil'); }
  },
  'Jedes Geschoss kommt in jeder Burg zur Ruhe, mit und ohne Ausbauten'() {
    for (const o in BURGEN) for (const art in GESCHOSSE) for (const alle of [false, true]) { const w = W.neueWelt(9, o); w.skills = alle ? Object.fromEntries(KNOTEN.map(k => [k.id, true])) : {}; const s = platz(w, w.plaetze[0].name), h = w.herzen[2]; for (let i = 0; i < 2; i++) { const l = art === 'lanze' || art === 'kraehe', d = Math.hypot(h.x - s.x, h.z - s.z), a = l ? { yaw: Math.atan2(h.x - s.x, -(h.z - s.z)), pitch: Math.atan2(h.y - s.y - 2.3, d) } : W.ziele(w, s, h.x, h.y, h.z, 1); w.schuss = i + 1; const B = W.salve(w, s, a.yaw, a.pitch, 1, art), ev = []; let n = 0; while (B.some(b => !b.fertig)) { assert(n++ < 1500, art + ' fliegt ewig'); for (const b of B) if (!b.fertig) W.flug(w, b, 1 / 60, ev); } fall(w, ev); W.wachse(w, ev); fall(w, ev); } }
  },
  'Zielen: Kugel trifft, wohin gerechnet wurde, auch bei Wind und steil'() {
    const w = W.neueWelt(7), s = platz(w, 'Südwiese'), h = w.herzen[0];
    for (const [k, hoch] of [[0.6, false], [1, false], [0.15, true]]) { const a = W.ziele(w, s, h.x, h.y, h.z, k, hoch), b = W.schuss(s, a.yaw, a.pitch, k), ev = []; const v = w.m; w.m = new Uint8Array(v.length); let nah = 99; while (!b.fertig && b.t < 13) { W.flug(w, b, 1 / 240, ev); nah = Math.min(nah, Math.hypot(b.x - h.x, b.y - h.y, b.z - h.z)); } w.m = v; assert(nah < 2.5, `daneben um ${nah}`); }
    still(w); w.herzen = []; const b = W.schuss(s, 0.1, 0.4, 0.5), o = { ...b }; w.m = new Uint8Array(w.m.length); while (b.t < 2 && !b.fertig) W.flug(w, b, 1 / 60, []); assert(Math.hypot(b.x - o.x - o.vx * b.t, b.y - o.y - o.vy * b.t + W.SCHWER * b.t ** 2 / 2) < 1e-6, 'ohne Wind eine Parabel');
  },
  'Turm kippt dorthin, wo die Mauer fehlt'() {
    for (const g of [0, 90, 180, 270]) { const w = W.neueWelt(7), t = w.teile.find(t => t.name === 'Ostturm'), a = g * Math.PI / 180, cx = (t.x0 + t.x1 + 1) / 2, cz = (t.z0 + t.z1 + 1) / 2, ev = [];
      for (let i = 0; i < w.m.length; i++) if (w.p[i] === t.id) { const [x, y, z] = W.ort(i); if (y > 50 && y < 55 && (x + 0.5 - cx) * Math.sin(a) - (z + 0.5 - cz) * Math.cos(a) > -2.4) { w.m[i] = 0; w.p[i] = 0; } }
      w.wund.add(t.id); W.statik(w, ev); const k = ev.find(e => e.t === 'kippt')?.k; assert(k && k.dx * Math.sin(a) - k.dz * Math.cos(a) > 0.9, 'falsche Richtung ' + g); const e = fall(w); assert(e.some(e => e.t === 'zerschellt') && (g !== 270 || e.some(e => e.t === 'schlag')), 'trifft nichts'); }
  },
  'Ein einzelner Schuss fällt keinen Turm und löscht kein Herz'() {
    for (const [p, n] of [['Südwiese', 0], ['Galgenhöhe', 1], ['Falkenjoch', 2]]) { const w = W.neueWelt(7), h = w.herzen[n], ev = schiess(w, platz(w, p), h.x, h.y, h.z, 1); assert(!ev.some(e => e.k?.n > 300) && h.hp >= 2, p); }
  },
  'Herz: drei Treffer oder ein gefallener Turm'() {
    const w = W.neueWelt(7), s = platz(w, 'Südwiese'), h = w.herzen[0]; let n = 0; while (h.hp > 0 && n < 9) { n++; schiess(w, s, h.x, h.y, h.z); } assert(n >= 2 && n <= 6, n + ' Schüsse'); assert(W.pruefe(w, w.teile[h.teil]) === null || W.pruefe(w, w.teile[h.teil]).N < 900, 'Turm steht ohne Herz');
    const v = W.neueWelt(7), q = v.herzen[0], t = v.teile[q.teil]; for (let i = 0; i < v.m.length; i++) if (v.p[i] === t.id && W.ort(i)[1] === 45) v.m[i] = v.p[i] = 0; v.wund.add(t.id); W.statik(v, []); assert(q.k); fall(v); assert.equal(q.hp, 0);
  },
  'Besatzung flickt nur, was vorher da war'() {
    const w = W.neueWelt(7), h = w.herzen[2]; W.spreng(w, 14, 80, 1, 6, []); const vor = W.stehtNoch(w), n = W.flicke(w, 90); assert(n > 40 && n <= 90 && W.stehtNoch(w) > vor && W.stehtNoch(w) <= 1); for (let i = 0; i < w.m.length; i++) if (w.m[i] && w.m[i] !== W.M.schutt) assert(w.ur[i]); assert.equal(h.hp, 3);
  },
};
function bot(seed, err, art) {                  // geht dorthin, wo ein Herz frei liegt, und schießt darauf
  const w = W.neueWelt(seed, art), r = W.rng(seed + 5); let s = platz(w, w.plaetze[0].name), n = 0, naechte = 0, zuege = 0;
  while (n < w.plan.pulver) { const da = w.herzen.filter(h => h.hp > 0); if (!da.length) break; let h = zuege > 1 ? da[0] : da.find(h => W.sichtFrei(w, s.x, s.y + 2.3, s.z, h));
    if (!h) { const kosten = W.reichweite(w, s.x, s.z, 9999); let b = null; for (let k = 0; k < w.weg.length; k += 2) if (w.weg[k] === 2) { const [x, z] = W.punkt(k % W.NF, Math.floor(k / W.NF)), y = W.boden(w, x, z), q = da.find(h => W.sichtFrei(w, x, y + 2.3, z, h)); if (q && (!b || kosten[k] < b.c)) b = { c: kosten[k], x, y, z }; } zuege++; if (b) { W.flicke(w, Math.round(b.c * 1.1)); naechte += Math.ceil(b.c / 150); s = b; } else h = da[0]; if (!h) continue; }
    n++; zuege = 0; schiess(w, s, h.x, h.y, h.z, 0.7 + r() * 0.3, err, r); }
  return { sieg: w.herzen.every(h => h.hp <= 0), n, naechte, rest: W.stehtNoch(w) };
}
// Aufgaben laufen in so vielen Threads wie Kerne; „node test.mjs regeln“ oder „bots“ macht nur einen Teil
const LAEUFE = [['sporn', 2], ['sporn', 4], ['sporn', 6], ['dom', 4], ['nadeln', 4]], JE = 8, was = process.argv[2], AUFGABEN = [...(was === 'bots' ? [] : Object.keys(TESTS)), ...(was === 'regeln' ? [] : LAEUFE.flatMap(l => Array.from({ length: JE }, (_, t) => [...l, t])))];
if (!isMainThread) parentPort.on('message', a => { if (typeof a === 'string') { TESTS[a](); parentPort.postMessage('✓ ' + a); } else parentPort.postMessage(bot(100 + a[2], a[1], a[0])); });
else {
  const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(availableParallelism(), AUFGABEN.length) }, () => new Promise((ja, nein) => { const w = new Worker(new URL(import.meta.url)); let n; const los = () => { if (i >= AUFGABEN.length) { w.terminate(); return ja(); } n = i++; w.postMessage(AUFGABEN[n]); }; w.on('message', m => { out[n] = m; if (typeof m === 'string') console.log(m); los(); }); w.on('error', nein); los(); })));
  for (const [o, e] of LAEUFE) { const l = out.filter((b, n) => AUFGABEN[n][0] === o && AUFGABEN[n][1] === e && typeof b === 'object'); if (!l.length) continue; const g = l.filter(b => b.sieg), m = f => (g.reduce((n, b) => n + f(b), 0) / Math.max(1, g.length)).toFixed(1); console.log(`Bot, ${BURGEN[o].name}, Streuung ±${e}: ${g.length} von ${l.length} gewonnen, im Schnitt ${m(b => b.n)} Schüsse, ${m(b => b.naechte)} Nächte, Burg ${m(b => b.rest * 100)} % übrig`); }
  console.log('Regeln in Ordnung');
}
