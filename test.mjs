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

const sichtplatz = (w, h, von) => { let b = null; for (let k = 0; k < w.weg.length; k += 2) if (w.weg[k] === 2 && (!von || von[k] < 1e9)) { const [x, z] = W.punkt(k % W.NF, Math.floor(k / W.NF)), y = W.boden(w, x, z), c = von ? von[k] : Math.hypot(x, z); if ((!b || c < b.c) && W.sichtFrei(w, x, y + 2.3, z, h)) b = { x, y, z, c }; } return b; };
const waagerecht = (w, t, y, art, seit = 0) => {       /* seit = seitlich versetzt gezielt */ const cx = (t.x0 + t.x1 + 1) / 2, cz = (t.z0 + t.z1 + 1) / 2, frei = (dx, dz) => { let n = 0; for (let r = 12; r < 40; r++) if (!W.fest(w, cx + dx * r, y, cz + dz * r)) n++; return n; }, [dx, dz] = Array.from({ length: 16 }, (_, i) => [Math.sin(i * 0.3927), Math.cos(i * 0.3927)]).sort((a, b) => frei(...b) - frei(...a))[0], b = { x: cx + dx * 40 - dz * seit, y: y + 1.5, z: cz + dz * 40 + dx * seit, vx: -dx * 90, vy: 0, vz: -dz * 90, kraft: 1, art, yaw: 0, pitch: 0, t: 0, fertig: false }, ev = []; w.schuss = (w.schuss || 0) + 1; while (!b.fertig) W.flug(w, b, 1 / 60, ev); return fall(w, ev); };
const TESTS = {
  ...Object.fromEntries(Object.keys(BURGEN).map(o => [`${BURGEN[o].name}: steht von allein, alle Plätze erreichbar, jede Kammer geschlossen und beschießbar, keine leeren Teile`, () => {
    for (let s = 1; s <= 5; s++) { const w = W.neueWelt(s * 37, o), ev = [], da = new Set(w.p); for (const t of w.teile) if (t.id) { assert(da.has(t.id), t.name + ' ist leer'); w.wund.add(t.id); } W.statik(w, ev); assert.deepEqual(ev.map(e => e.k?.name || e.t), [], 'stürzt von allein ein oder Herz sichtbar'); assert.equal(w.herzen.length, 3); assert(w.herzen.every(h => !h.entdeckt)); for (const k of w.kammern) assert(!W.offenesHerz(w, k), w.teile[k.teil].name + ' ist offen');
      for (const a in W.SONDER) assert(w.sonder.some(q => q?.da && q.art === a), a + ' fehlt'); for (const q of w.sonder) if (q?.da) for (const i of q.vox) assert(w.m[i] === W.M[q.art] && w.s[i] === q.id, 'Stein unvollständig');
      for (const p of w.plaetze) { const o = platz(w, p.name); assert.equal(w.weg[W.knotenBei(o.x, o.z)], 2, `${p.name} nicht erreichbar, Gelände ${s * 37}`); }
      for (const h of w.kammern) { let n = 0; for (let k = 0; k < w.weg.length; k += 3) if (w.weg[k] === 2) { const [x, z] = W.punkt(k % W.NF, Math.floor(k / W.NF)); if (W.sichtFrei(w, x, W.boden(w, x, z) + 2.3, z, h)) n++; } assert(n > 4, `${w.teile[h.teil].name} nirgends zu sehen, Gelände ${s * 37}`); } }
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
  'Jedes Geschoss kommt in jeder Burg zur Ruhe, mit und ohne Ausbauten'(burgen) {
    for (const o of burgen) for (const art in GESCHOSSE) for (const alle of [false, true]) { const w = W.neueWelt(9, o); w.skills = alle ? Object.fromEntries(KNOTEN.map(k => [k.id, true])) : {}; const s = platz(w, w.plaetze[0].name), h = w.herzen[2]; for (let i = 0; i < 2; i++) { const l = art === 'lanze' || art === 'kraehe', d = Math.hypot(h.x - s.x, h.z - s.z), a = l ? { yaw: Math.atan2(h.x - s.x, -(h.z - s.z)), pitch: Math.atan2(h.y - s.y - 2.3, d) } : W.ziele(w, s, h.x, h.y, h.z, 1); w.schuss = i + 1; const B = W.salve(w, s, a.yaw, a.pitch, 1, art), ev = []; let n = 0; while (B.some(b => !b.fertig)) { assert(n++ < 1500, art + ' fliegt ewig'); for (const b of B) if (!b.fertig) W.flug(w, b, 1 / 60, ev); } fall(w, ev); W.wachse(w, ev); fall(w, ev); } }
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
  'Herzen: jedes Mal woanders, erst nach einem Loch in der Kammer zu sehen, danach drei Treffer'(burgen) {
    const orte = new Set(); for (const o of burgen) for (const seed of [3, 7, 12]) { const w = W.neueWelt(seed, o), h = w.herzen[seed % 3], s = sichtplatz(w, h); orte.add(o + w.herzen.map(h => h.teil)); let n = 0, vor = 0; while (h.hp > 0 && n < 14) { const da = h.entdeckt, ev = schiess(w, s, h.x, h.y, h.z, 1); n++; if (!da) { vor++; assert(h.hp >= 2, 'ein Schuss löscht zu viel'); } assert(!ev.some(e => e.t === 'entdeckt' && !e.h.entdeckt)); } assert(n >= 3 && n < 14 && vor >= 1, `${h.name}: ${n} Schüsse`); } assert(orte.size > burgen.length, 'immer dieselben Kammern');
    const v = W.neueWelt(7), q = v.herzen[0], t = v.teile[q.teil], y = Math.floor(q.y) - 6; for (let i = 0; i < v.m.length; i++) if (v.p[i] === t.id && W.ort(i)[1] === y) v.m[i] = v.p[i] = 0; v.wund.add(t.id); W.statik(v, []); assert(q.k, 'Herz fällt nicht mit'); fall(v); assert.equal(q.hp, 0);
  },
  'Ein Schuss fällt keinen Turm, auch nicht die Kette; mehrere auf dieselbe Höhe schon'(burgen) {
    let gefallen = 0, n = 0; for (const o of burgen) for (const art of ['kugel', 'kette']) { const alle = W.neueWelt(7, o).teile.filter(t => t.art === 'turm' && t.y0 < 85).filter((_, i) => i % 3 === (art === 'kette' ? 0 : 1)); for (const { id } of alle) { const w = W.neueWelt(7, o), t = w.teile[id], y = Math.floor(t.y1 * 0.6 + Math.max(t.y0, W.boden(w, (t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2)) * 0.4); for (const q of w.sonder) if (q?.art === 'pulver') { q.da = false; for (const i of q.vox) { w.m[i] = W.M.stein; w.s[i] = 0; } } for (let i = 0; i < (art === 'kette' ? 7 : 1); i++) { const ev = waagerecht(w, t, y, art, [0, 3, -3, 5, -5, 1.5, -1.5][i]); if (ev.some(e => e.k?.teil === id && e.k.n0 > 120)) { assert(i > 0, `${t.name} fällt nach einem Schuss (${art})`); gefallen++; break; } } if (art === 'kette') n++; } } assert(gefallen > n * 0.3, `Kette zu schwach: ${gefallen} von ${n}`);
  },
  'Ranken zermürben langsam: Turm steht lange, trägt aber jede Runde weniger'(burgen) {
    for (const o of burgen) { const w = W.neueWelt(7, o), t = w.teile.filter(t => t.art === 'turm' && t.y0 < 85).sort((a, b) => b.n - a.n)[2]; waagerecht(w, t, Math.floor(t.y1 * 0.6 + t.y0 * 0.4), 'ranke'); assert(t.ranke); let alt = W.pruefe(w, t).halt; for (let i = 0; i < 5; i++) { const ev = []; W.wachse(w, ev); assert(!ev.some(e => e.k?.teil === t.id), `${t.name} fällt schon nach Runde ${i + 1}`); fall(w); const h = W.pruefe(w, t).halt; assert(h <= alt + 0.01); alt = h; } assert(alt < 0.7, `${t.name} trägt noch ${alt}`); }
  },
  'Weiches reißt leichter ab: Dach und Holz vor Stein, oben vor unten'() {
    const w = W.neueWelt(7, 'sporn'), mittel = (f, k) => { let s = 0, n = 0; for (let i = 0; i < w.m.length; i += 7) if (w.m[i] === k) { const y = W.ort(i)[1]; if (f(y)) { s += W.weich(w, i, y); n++; } } return s / n; }, S = W.M.stein; assert(mittel(() => true, W.M.dach) > 1.4 && mittel(() => true, W.M.holz) > 1.3); assert(mittel(y => y > 75, S) > mittel(y => y > 36 && y < 42, S) + 0.12);
  },
  'Fallende Teile gleiten nicht durch Gebäude und brechen im Kippen'(burgen) {
    let kippt = 0, bricht = 0; for (const o of burgen) for (const { id } of W.neueWelt(7, o).teile.filter(t => ['turm', 'bruecke'].includes(t.art) && t.n > 300).filter((_, i) => i % 3 === 0)) { const w = W.neueWelt(7, o), t = w.teile[id], ev = [], drin = new Map(), y = Math.floor(t.y1 - (t.y1 - t.y0) * 0.45), cx = (t.x0 + t.x1 + 1) / 2; for (let i = 0; i < w.m.length; i++) if (w.p[i] === id) { const [x, Y] = W.ort(i); if (Y > y - 2 && Y <= y && x > cx - 2) w.m[i] = w.p[i] = 0; } w.wund.add(id); W.statik(w, ev);
      let n = 0; while (W.unruhig(w)) { assert(n++ < 1200); ev.push(...W.takt(w, 1 / 60)); for (const k of w.koerper) if (k.n >= 150) { let a = 0, b = 0; for (let i = 0; i < k.vox.length; i += 4) { const v = k.vox[i]; if (!k.frei && v[1] - k.py < 4) continue; b++; if (W.fest(w, ...W.lage(k, v[0] + 0.5, v[1] + 0.5, v[2] + 0.5))) a++; } const z = b && a / b > 0.25 ? (drin.get(k.id) || 0) + 1 : 0; drin.set(k.id, z); assert(z < 4, `${k.name} steckt in der Burg (${o})`); } } for (const e of ev) if (e.t === 'kippt' && e.k.n0 > 500) { kippt++; if (ev.some(f => f.t === 'spaltet' && f.k === e.k)) bricht++; } }
    assert(kippt > burgen.length && bricht > kippt * 0.6, `${bricht} von ${kippt} brechen`);
  },
  'Besatzung flickt nur, was vorher da war'() {
    const w = W.neueWelt(7), h = w.herzen[2]; W.spreng(w, 14, 80, 1, 6, []); const hp = h.hp; const vor = W.stehtNoch(w), n = W.flicke(w, 90); assert(n > 40 && n <= 90 && W.stehtNoch(w) > vor && W.stehtNoch(w) <= 1); for (let i = 0; i < w.m.length; i++) if (w.m[i] && w.m[i] !== W.M.schutt) assert(w.ur[i]); assert.equal(h.hp, hp);
  },
};
function bot(seed, err, art) {             // weiß nicht, wo die Herzen sind: schießt fensterlose Kammern auf, bis eins schimmert
  const w = W.neueWelt(seed, art), r = W.rng(seed + 5), offen = w.kammern.map(k => ({ ...k, r: r() })).sort((a, b) => a.r - b.r); let s = platz(w, w.plaetze[0].name), n = 0, naechte = 0, suche = 0;
  while (n < w.plan.pulver) { const da = w.herzen.filter(h => h.hp > 0); if (!da.length) break; let z = da.find(h => h.entdeckt), such = !z; if (such) { while (offen.length && (w.herzen.some(h => h.teil === offen[0].teil && (h.entdeckt || h.hp <= 0)) || W.offenesHerz(w, offen[0]) || (offen[0].n || 0) > 5)) offen.shift(); z = offen[0]; if (!z) break; z.n = (z.n || 0) + 1; suche++; }
    if (!W.sichtFrei(w, s.x, s.y + 2.3, s.z, z)) { const b = sichtplatz(w, z, W.reichweite(w, s.x, s.z, 9999)); if (b) { W.flicke(w, Math.round(b.c * 1.1)); naechte += Math.ceil(b.c / 150); s = b; } }
    n++; schiess(w, s, z.x, z.y, z.z, 0.7 + r() * 0.3, err, r); }
  return { sieg: w.herzen.every(h => h.hp <= 0), n, naechte, suche, rest: W.stehtNoch(w) };
}
for (const n of Object.keys(TESTS)) if (TESTS[n].length) { const f = TESTS[n]; delete TESTS[n]; for (const o in BURGEN) TESTS[`${n} (${BURGEN[o].name})`] = () => f([o]); }      // lange Regeln je Burg einzeln
// Aufgaben laufen in so vielen Threads wie Kerne; „node test.mjs regeln“ oder „bots“ macht nur einen Teil
const LAEUFE = [['sporn', 2], ['sporn', 4], ['sporn', 6], ['dom', 4], ['nadeln', 4]], JE = 8, was = process.argv[2], nur = process.argv[3], AUFGABEN = [...(was === 'bots' ? [] : Object.keys(TESTS).filter(n => !nur || n.includes(nur))), ...(was === 'regeln' ? [] : LAEUFE.flatMap(l => Array.from({ length: JE }, (_, t) => [...l, t])))];
if (!isMainThread) parentPort.on('message', a => { if (typeof a === 'string') { const t = performance.now(); let m = '✓ ' + a; try { TESTS[a](); } catch (e) { m = '✗ ' + a + ': ' + (e.message || e) + (e.stack || '').split('\n').filter(z => z.includes('.mjs')).slice(0, 2).join(''); } parentPort.postMessage(`${m} (${((performance.now() - t) / 1000).toFixed(1)} s)`); } else parentPort.postMessage(bot(100 + a[2], a[1], a[0])); });
else {
  const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(availableParallelism(), AUFGABEN.length) }, () => new Promise((ja, nein) => { const w = new Worker(new URL(import.meta.url)); let n; const los = () => { if (i >= AUFGABEN.length) { w.terminate(); return ja(); } n = i++; w.postMessage(AUFGABEN[n]); }; w.on('message', m => { out[n] = m; if (typeof m === 'string') console.log(m); los(); }); w.on('error', nein); los(); })));
  for (const [o, e] of LAEUFE) { const l = out.filter((b, n) => AUFGABEN[n][0] === o && AUFGABEN[n][1] === e && typeof b === 'object'); if (!l.length) continue; const g = l.filter(b => b.sieg), m = f => (g.reduce((n, b) => n + f(b), 0) / Math.max(1, g.length)).toFixed(1); console.log(`Bot, ${BURGEN[o].name}, Streuung ±${e}: ${g.length} von ${l.length} gewonnen, im Schnitt ${m(b => b.n)} Schüsse (${m(b => b.suche)} zum Suchen), ${m(b => b.naechte)} Nächte, Burg ${m(b => b.rest * 100)} % übrig`); }
  const rot = out.filter(m => typeof m === 'string' && m[0] === '✗').length; console.log(rot ? `${rot} Regeln verletzt` : 'Regeln in Ordnung'); if (rot) process.exitCode = 1;
}
