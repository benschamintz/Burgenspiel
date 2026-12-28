// Regeln prüfen, danach spielen Bots ganze Belagerungen in eigenen Threads. Aufruf: node test.mjs
import assert from 'node:assert/strict';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import * as W from './welt.js';

const platz = (w, name) => { const p = W.PLAETZE.find(p => p.name === name), x = Math.sin(p.a * Math.PI / 180) * p.d, z = -Math.cos(p.a * Math.PI / 180) * p.d; return { x, y: W.boden(w, x, z), z }; };
const still = w => w.winde.forEach(q => { q.x = q.z = 0; });
const fall = (w, ev = []) => { let n = 0; while (w.koerper.length) { assert(n++ < 1200, 'Körper fällt ewig'); ev.push(...W.takt(w, 1 / 60)); } return ev; };
const schiess = (w, s, x, y, z, k = 0.85, err = 0, r = Math.random) => { w.schuss = (w.schuss || 0) + 1; const e = () => (r() * 2 - 1) * err, a = W.ziele(w, s, x + e(), y + e(), z + e(), k), b = W.schuss(s, a.yaw, a.pitch, k), ev = []; while (!b.fertig) W.flug(w, b, 1 / 60, ev); fall(w, ev); W.neuerWind(w); return ev; };

const TESTS = {
  'Jedes Gelände: Burg steht von allein, alle Plätze erreichbar, jedes Herz von irgendwo zu sehen'() {
    for (let s = 1; s <= 9; s++) { const w = W.neueWelt(s * 37), ev = []; for (const t of w.teile) if (t.id) w.wund.add(t.id); W.statik(w, ev); assert.deepEqual(ev, [], 'stürzt von allein ein');
      for (const p of W.PLAETZE) { const o = platz(w, p.name); assert.equal(w.weg[W.knotenBei(o.x, o.z)], 2, `${p.name} nicht erreichbar, Gelände ${s * 37}`); }
      for (const h of w.herzen) { let n = 0; for (let k = 0; k < w.weg.length; k += 3) if (w.weg[k] === 2) { const [x, z] = W.punkt(k % W.NF, Math.floor(k / W.NF)); if (W.sichtFrei(w, x, W.boden(w, x, z) + 2.3, z, h)) n++; } assert(n > 4, `${h.name} nirgends zu sehen, Gelände ${s * 37}`); } }
  },
  'Zielen: Kugel trifft, wohin gerechnet wurde, auch bei Wind und steil'() {
    const w = W.neueWelt(7), s = platz(w, 'Südwiese'), h = w.herzen[0];
    for (const [k, hoch] of [[0.6, false], [1, false], [0.45, true]]) { const a = W.ziele(w, s, h.x, h.y, h.z, k, hoch), b = W.schuss(s, a.yaw, a.pitch, k), ev = []; const v = w.m; w.m = new Uint8Array(v.length); let nah = 99; while (!b.fertig && b.t < 13) { W.flug(w, b, 1 / 240, ev); nah = Math.min(nah, Math.hypot(b.x - h.x, b.y - h.y, b.z - h.z)); } w.m = v; assert(nah < 2.5, `daneben um ${nah}`); }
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
function bot(seed, err) {                  // geht dorthin, wo ein Herz frei liegt, und schießt darauf
  const w = W.neueWelt(seed), r = W.rng(seed + 5); let s = platz(w, 'Südwiese'), n = 0, naechte = 0, zuege = 0;
  while (n < 28) { const da = w.herzen.filter(h => h.hp > 0); if (!da.length) break; let h = zuege > 1 ? da[0] : da.find(h => W.sichtFrei(w, s.x, s.y + 2.3, s.z, h));
    if (!h) { const kosten = W.reichweite(w, s.x, s.z, 9999); let b = null; for (let k = 0; k < w.weg.length; k += 2) if (w.weg[k] === 2) { const [x, z] = W.punkt(k % W.NF, Math.floor(k / W.NF)), y = W.boden(w, x, z), q = da.find(h => W.sichtFrei(w, x, y + 2.3, z, h)); if (q && (!b || kosten[k] < b.c)) b = { c: kosten[k], x, y, z }; } zuege++; if (b) { W.flicke(w, Math.round(b.c * 1.1)); naechte += Math.ceil(b.c / 150); s = b; } else h = da[0]; if (!h) continue; }
    n++; zuege = 0; schiess(w, s, h.x, h.y, h.z, 0.7 + r() * 0.3, err, r); }
  return { sieg: w.herzen.every(h => h.hp <= 0), n, naechte, rest: W.stehtNoch(w) };
}
const STREU = [2, 4, 6], JE = 8, AUFGABEN = [...Object.keys(TESTS), ...STREU.flatMap(e => [0, 1].map(t => [e, t]))];
if (!isMainThread) { const a = AUFGABEN[workerData]; if (typeof a === 'string') { TESTS[a](); parentPort.postMessage('✓ ' + a); } else parentPort.postMessage(Array.from({ length: JE / 2 }, (_, i) => bot(100 + i * 2 + a[1], a[0]))); }
else {
  const out = await Promise.all(AUFGABEN.map((_, i) => new Promise((ja, nein) => { const w = new Worker(new URL(import.meta.url), { workerData: i }); w.on('message', m => { if (process.env.ZEIT) console.error(i, AUFGABEN[i].toString().slice(0, 40), performance.now() | 0); ja(m); }); w.on('error', nein); })));
  const q = out.filter(o => typeof o === 'string'); console.log(q.join('\n')); STREU.forEach((e, i) => { const l = [...out[q.length + i * 2], ...out[q.length + i * 2 + 1]], g = l.filter(b => b.sieg), m = f => (g.reduce((n, b) => n + f(b), 0) / Math.max(1, g.length)).toFixed(1); console.log(`Bot, Streuung ±${e}: ${g.length} von ${l.length} gewonnen, im Schnitt ${m(b => b.n)} Schüsse, ${m(b => b.naechte)} Nächte, Burg ${m(b => b.rest * 100)} % übrig`); }); console.log('Regeln in Ordnung');
}
