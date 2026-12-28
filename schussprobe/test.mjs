// node test.mjs – prüft die Regeln und spielt Burgen mit unterschiedlich genauen Bots durch
import assert from 'node:assert/strict';
import * as S from './sim.js';
import { KNOTEN, offen, knoten } from './skills.js';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';

const shoot = (g, layer, x, y, err = 0, rand = Math.random, art = 'kugel', kraft = 0.85, kerr = 0) => {
  if (!S.ready(g, art)) art = 'kugel';
  const a = S.solve(g, layer, x + (rand() * 2 - 1) * err, y + (rand() * 2 - 1) * err, art, 0, kraft);
  const balls = S.fire(g, a.yaw, a.pitch, art, Math.min(1, Math.max(0, kraft + (rand() * 2 - 1) * kerr))), ev = [];
  for (let i = 0; balls.some(b => !b.done); i++) { assert(i < 900, 'Geschoss hört nicht auf: ' + art); for (const b of balls) ev.push(...S.step(g, b, 1 / 60)); }
  for (let i = 0; g.koerper.length; i++) { assert(i < 900, 'Turm fällt ewig'); ev.push(...S.tick(g, 1 / 60)); }
  if (!g.over) ev.push(...S.turn(g));
  for (const e of ev) if (e.t === 'beschuss' && !g.over && rand() < 0.5) S.strafe(g);     // jede zweite feindliche Kugel wird abgewehrt
  return ev;
};
const room = (g, id) => g.rooms.find(r => r.id === id);
const has = (ev, t) => ev.some(e => e.t === t);
const strip = g => g.rooms.forEach(r => { r.brace = r.plate = null; });

if (isMainThread) regeln(); else parentPort.postMessage(lauf(LAUF_()[workerData]));
function regeln() {
const still = g => { g.wind = 0; if (g.winde) g.winde = [0, 0, 0, 0]; };
{ // Zielen trifft, wohin gerechnet wurde, auch mit Höhenwind und halber Ladung
  for (const k of [0.4, 0.7, 1]) { const g = S.newGame(1), h = shoot(g, 0, -16, 3, 0, Math.random, 'kugel', k).find(e => e.t === 'treffer'); assert(Math.hypot(h.x + 16, h.y - 3) < 0.5, 'Zielfehler bei Ladung ' + k); assert(g.rooms.every(r => r.up), 'ein Schuss darf nichts einstürzen lassen'); }
  const g = S.newGame(1); still(g); assert(S.solve(g, 0, 0, 3, 'kugel', 0, 0.3).pitch > S.solve(g, 0, 0, 3, 'kugel', 0, 1).pitch + 0.1, 'wenig Pulver braucht einen höheren Bogen');
  const [a, b] = [0.2, 1].map(k => { const g = S.newGame(1), [b] = S.fire(g, 0, 0.2, 'kugel', k); return Math.hypot(b.vx, b.vy, b.vz); }); assert(b > a * 1.5);
}
{ // Wind ist je Höhe verschieden und geht dazwischen fließend über
  const g = S.newGame(9); assert.equal(g.winde.length, 4); g.winde = [-1, 0, 1, 1]; assert.equal(S.windBei(g, 0), -1); assert.equal(S.windBei(g, 5), -0.5); assert.equal(S.windBei(g, 20), 1); assert.equal(S.windBei(g, 99), 1);
}
const leer = (seed, ...weg) => { const g = S.newGame(seed); g.max = 99; still(g); strip(g); g.rooms.forEach(r => { r.content = null; if (weg.includes(r.layer)) r.up = false; }); const v = g.rooms.filter(r => r.up); v.at(-1).content = { kind: 'herz', hp: 9 }; v.at(-2).content = { kind: 'held', hp: 1 }; return g; };
const kerbe = (r, seite, g) => { g.seiten[`${r.layer}|${r.col + (seite > 0 ? 1 : 0)}|${r.row}`].fill(0); r.cells.forEach((c, i) => { if ((i % 8 < 4) === (seite < 0)) c.hp = 0; }); r.back.forEach((_, i) => { if ((i % 8 < 4) === (seite < 0)) r.back[i] = 0; }); };
const fall = g => { const ev = []; g.fliegt = 1; const [b] = S.fire(g, 0.6, 0.98, 'kugel', 0); while (!b.done) ev.push(...S.step(g, b, 1 / 60)); while (g.koerper.length) ev.push(...S.tick(g, 1 / 60)); return ev; };
{ // Türme kippen zu der Seite, auf der die Mauern fehlen, und erschlagen, was dort steht
  for (const s of [-1, 1]) {
    const g = leer(3, 0), r = room(g, '110'); kerbe(r, s, g); assert(Math.sign(S.neigung(g, r)) === s); const vor = S.sturz(g, r), ev = fall(g), k = ev.find(e => e.t === 'kippt')?.k;
    assert(k && k.s === s && vor.s === s, 'kippt zur falschen Seite'); assert(!room(g, '113').up && has(ev, 'zerschellt')); assert(has(ev, 'schlag'), 'trifft nichts'); assert(room(g, '140').up === (s < 0) || !room(g, '120').up);
  }
  const g = leer(3, 0), r = room(g, '110'); r.cells.forEach(c => { c.hp = 0; }); r.back.fill(0); const ev = fall(g); assert(!has(ev, 'kippt') && !r.up && !room(g, '113').up, 'gleichmäßig zerstört sackt der Turm in sich zusammen');
  const h = leer(3); h.rooms.forEach(q => { q.content = null; }); room(h, '002').content = { kind: 'held', hp: 1 }; room(h, '041').content = { kind: 'held', hp: 1 }; room(h, '222').content = { kind: 'herz', hp: 3 }; kerbe(room(h, '000'), 1, h); const e = fall(h); assert(has(e, 'held') && S.heroesLeft(h) === 1, 'Held im kippenden Turm überlebt nicht'); assert(!h.over && !JSON.stringify(h).includes('"k":{'));
}
{ // Burg steht von allein, Ziele sind erreichbar
  for (let s = 0; s < 60; s++) { const g = S.newGame(s, s % 5); assert.equal(g.rooms.length, 28); assert.equal(g.helden, 3); assert.equal(g.herzen, 3); assert(g.rooms.every(r => S.strength(g, r) >= S.needed(g, r) && !fallen(g, r)), 'steht nicht'); for (const r of g.rooms) if (r.content) { const p = S.contentPos(r), a = S.solve(g, r.layer, p.x, p.y, 'kugel', 0, 0.8); assert(Math.abs(a.yaw) < S.LIMIT.yaw && a.pitch < S.LIMIT.pitchMax && a.pitch > S.LIMIT.pitchMin, 'Ziel nicht erreichbar ' + r.id); } }
}
function fallen(g, r) { const [b] = S.fire(g, 0.6, 0.98, 'kugel', 0), ev = []; g.shots = 0; while (!b.done) ev.push(...S.step(g, b, 1 / 30)); return ev.some(e => ['einsturz', 'kippt'].includes(e.t)); }
{ // Bewehrung hält einen geschwächten Raum, bis das Schloss bricht
  const g = leer(2, 0), r = room(g, '110'); r.brace = { hp: 4, seen: false }; kerbe(r, 1, g); const ev = fall(g); assert(r.up && has(ev, 'haelt'), 'Bewehrung hält nicht');
  const e = []; for (let i = 0; i < 4 && r.up; i++) { still(g); g.glut = 0; e.push(...shoot(g, 1, S.mid(r).x, 2.5)); } assert(!r.up && has(e, 'bruch'), 'Schloss getroffen, Raum steht noch');
}
{ // Panzerplatte: Mitte prallt ab, zwei Bolzen lösen sie. Glutkugel bricht sie sofort, bei Fehlschuss bleibt die Glut
  const neu = () => { const g = leer(3), r = room(g, '030'); r.plate = { hp: 3, bolts: [true, true] }; return { g, r, x: S.roomX(r) }; }, a = neu();
  assert(has(shoot(a.g, 0, a.x + 4, 1.6), 'abprall')); still(a.g); assert(has(shoot(a.g, 0, a.x + 2.7, 3), 'bolzen')); assert(a.r.plate); still(a.g); assert(has(shoot(a.g, 0, a.x + 5.3, 3), 'platte')); assert(!a.r.plate);
  const b = neu(); b.g.glut = 1; shoot(b.g, 0, -60, 9); assert.equal(b.g.glut, 1); still(b.g); shoot(b.g, 0, b.x + 4, 1.6); assert(!b.r.plate && b.g.glut === 0);
}
{ // Fadenkreuz zeigt nur die Rohrrichtung, mit Sternenbahn auf der Titanenburg den Einschlag
  const g = S.newGame(6, 0, 'titan', { a1: true }); still(g); const r = g.rooms.find(r => r.layer === 0), m = S.mid(r), a = S.solve(g, 0, m.x, m.y), p = S.aimPoint(g, a.yaw, a.pitch); assert(Math.hypot(p.x - m.x, p.y - m.y) < 0.1); assert(S.lineOfSight(0, 0.2).y > S.aimPoint(g, 0, 0.2).y);
}
{ // Flugbahn: Start an der Mündung in Rohrrichtung, ohne Wind eine exakte Parabel
  const g = S.newGame(1); still(g); g.rooms.forEach(r => { r.up = false; }); const yaw = 0.1, pitch = 0.3, [b] = S.fire(g, yaw, pitch), m = S.muzzle(yaw, pitch), d = S.direction(yaw, pitch);
  while (!b.done) { S.step(g, b, 1 / 60); const v = S.TUNE.speed, e = Math.hypot(b.x - m.x - v * d.x * b.t, b.y - m.y - v * d.y * b.t + S.TUNE.gravity * b.t ** 2 / 2, b.z - m.z - v * d.z * b.t); assert(e < 1e-6, 'Bahn weicht ab ' + e); }
}
{ // Beide Siegwege
  for (const [kind, over] of [['herz', 'herz'], ['held', 'helden']]) { const g = leer(4, 0), r = room(g, '110'); g.rooms.forEach(q => { if (q.content?.kind === kind) q.content = null; }); r.content = { kind, hp: 1 }; if (kind === 'held') room(g, '222').content = { kind: 'herz', hp: 3 }; else room(g, '222').content = { kind: 'held', hp: 1 }; for (let i = 0; i < 6 && !g.over; i++) { still(g); shoot(g, 1, S.contentPos(r).x, S.contentPos(r).y); } assert.equal(g.over, over); }
}
{ // Vier Wände: Nachbarn teilen sich die Seitenwand, durch die Bresche geht es bis zur Rückwand
  const g = S.newGame(3, 0, 'titan'); g.wind = 0; strip(g); g.rooms.forEach(r => { r.content = null; }); g.rooms[0].content = { kind: 'herz', hp: 9 }; g.rooms.at(-1).content = { kind: 'held', hp: 1 };
  const r = g.rooms.find(r => r.layer === 1 && r.col === 3 && r.row === 0), o = g.rooms.find(o => o.layer === 1 && S.deckt(o, 4, 0)), m = S.mid(r), v = [S.carrying(g, r), S.carrying(g, o)];
  g.rooms.forEach(q => { if (!q.layer) q.up = false; }); g.seiten['1|4|0'].fill(0); assert(S.carrying(g, r) === v[0] - S.D && S.carrying(g, o) === v[1] - S.D, 'Seitenwand ist nicht geteilt');
  shoot(g, 1, m.x, m.y); g.wind = 0; const vorn = S.bresche(r); assert(vorn > 8 && r.back.every(h => h > 0), 'erster Schuss darf nur die Vorderwand öffnen');
  const a = S.solve(g, 1, m.x, m.y, 'kugel', S.D), [b] = S.fire(g, a.yaw, a.pitch), ev = []; while (!b.done) ev.push(...S.step(g, b, 1 / 60));
  assert(ev.find(e => e.t === 'treffer')?.tief === S.D && r.back.some(h => h <= 0), 'zweiter Schuss trifft die Rückwand'); assert(r.up);
}
{ // Kein einzelner Treffer reißt einen Turm um
  let most = 0; for (let s = 0; s < 30; s++) for (const art of ['kugel', 'bombe']) { const g = S.newGame(s, 0, 'titan', { bombe: true }); g.wind = 0; strip(g); g.rooms.forEach(r => { r.content = null; }); g.rooms[0].content = { kind: 'herz', hp: 9 }; g.rooms.at(-1).content = { kind: 'held', hp: 1 }; const r = g.rooms[Math.floor(S.rng(s)() * g.rooms.length)], m = S.mid(r); shoot(g, r.layer, m.x, m.y, 0, () => 0.9, art); most = Math.max(most, g.rooms.filter(r => !r.up && r.wand !== 'bruecke').length); }
  assert.equal(most, 0, 'Räume durch einen Schuss: ' + most);
}
{ // Raummodule: Säle, Brücken, Verteidigungsanlagen
  const g = S.newGame(5, 2, 'titan'), arten = new Set(g.rooms.map(r => r.wand)), kinds = new Set(g.rooms.map(r => r.content?.kind));
  for (const w of ['saal', 'dom', 'bruecke', 'tor']) assert(arten.has(w), w); for (const k of S.MODULE) assert(kinds.has(k), k); assert(g.rooms.some(r => r.w >= 3 && r.h >= 2), 'großer Saal');
  const br = g.rooms.find(r => r.wand === 'bruecke'), n = g.rooms.find(o => o.layer === br.layer && S.deckt(o, br.col - 1, br.row)); n.faellt = true; const [b] = S.fire(g, 0.9, 0.98); while (!b.done) S.step(g, b, 1 / 60); assert(!br.up, 'Brücke hängt in der Luft');
  const k = S.newGame(6, 0, 'titan'); k.wind = 0; const s = k.rooms.find(r => r.content?.kind === 'schild'); k.rooms.forEach(r => { if (r.layer < s.layer) r.up = false; }); const p = S.mid(s);
  assert(has(shoot(k, s.layer, p.x, p.y), 'schirm') && S.bresche(s) === 0); k.wind = 0; assert(has(shoot(k, s.layer, p.x, p.y), 'schirm')); k.wind = 0; assert(has(shoot(k, s.layer, p.x, p.y), 'treffer'), 'Schild nach zwei Treffern noch da');
  k.wind = 0; const f = S.newGame(6, 0, 'titan'), q = f.rooms.find(r => r.content?.kind === 'geschuetz'); let warn = 0; for (let i = 0; i < 12; i++) warn += S.turn(f).filter(e => e.t === 'beschuss').length; assert(warn >= 3 && q); const mx = f.max; S.strafe(f); assert.equal(f.max, mx - 1);
  const w = S.newGame(6, 0, 'titan'), h = w.rooms.find(r => r.content?.kind === 'werkstatt'), o = w.rooms.filter(r => r !== h && r.layer === h.layer && r.w === 1 && r.wand !== 'bruecke').sort((a, b) => Math.hypot(S.mid(a).x - S.mid(h).x, S.mid(a).y - S.mid(h).y) - Math.hypot(S.mid(b).x - S.mid(h).x, S.mid(b).y - S.mid(h).y))[0]; o.cells.slice(0, 6).forEach(c => { c.hp = 0; }); assert(has(S.turn(w), 'flick') && S.bresche(o) === 0, 'Werkstatt flickt nicht');
}
{ // Skillbaum: jeder Knoten erreichbar, Brücken brauchen beide Reiche
  const sk = {}; let n = -1; while (n !== Object.keys(sk).length) { n = Object.keys(sk).length; for (const k of KNOTEN) if (offen(sk, k.id)) sk[k.id] = true; }
  assert.equal(n, 30); assert(!offen({ bombe: 1 }, 'pa')); assert(offen({ bombe: 1, lanze: 1 }, 'pa')); assert(offen({ drohne: 1, bombe: 1 }, 'up'));
  for (const k of KNOTEN) assert.match(k.icon, /^[0-9a-f]{16}$/, k.id);
}
{ // Titanenburg: groß, steht von allein, drei Herzen; ein Herz reißt seinen Turm mit, nicht das ganze Bollwerk
  for (let s = 0; s < 40; s++) {
    const g = S.newGame(s, s % 6, 'titan'); assert(g.rooms.length > 85, 'Räume ' + g.rooms.length); assert.equal(g.herzen, 12); assert.equal(g.helden, 7);
    assert(g.rooms.every(r => S.strength(g, r) >= S.needed(g, r)), 'Burg steht nicht von allein');
    for (const r of g.rooms) if (r.content) { const p = S.contentPos(r), a = S.solve(g, r.layer, p.x, p.y); assert(Math.abs(a.yaw) < S.LIMIT.yaw && a.pitch < S.LIMIT.pitchMax && a.pitch > S.LIMIT.pitchMin, 'Ziel nicht erreichbar'); }
  }
  const g = S.newGame(1, 0, 'titan'), h = g.rooms.find(r => r.content?.kind === 'herz'); h.content.hp = 1; h.brace = null; h.cells.forEach(c => { c.hp = 0; });
  g.rooms.forEach(r => { if (r.layer < h.layer) r.up = false; if (r.content?.kind === 'schild') r.content = null; }); g.wind = 0; const vor = g.rooms.filter(r => r.up).length, ev = innen(g, h);
  const weg = vor - g.rooms.filter(r => r.up).length; assert(has(ev, 'bollwerk') && !h.up); assert(weg >= 2 && weg < 30, 'Turmfall: ' + weg); assert(!g.over);
}
function innen(g, r, art) { const p = S.contentPos(r), a = S.solve(g, r.layer, p.x, p.y, art, S.TIEF), [b] = S.fire(g, a.yaw, a.pitch, art), ev = []; while (!b.done) ev.push(...S.step(g, b, 1 / 60)); return ev; }
function brace() { return { hp: 3, seen: false }; }
{ // Jeder Skill macht messbar etwas
  const base = (art, seed) => ({ g: S.newGame(seed, 0, 'titan', art === 'kugel' ? {} : { [art]: true }), art });
  const gone = (art, extra = [], turns = 0, prep, seed = 3) => {
    const { g } = base(art, seed); for (const e of extra) g.skills[e] = true;
    g.wind = 0; g.rooms.forEach(r => { r.brace = r.plate = null; r.content = null; }); g.rooms.forEach(r => { if (!r.layer) r.up = false; }); const hinten = g.rooms.filter(r => r.layer === 2 && r.row > 6); hinten[0].content = { kind: 'herz', hp: 9 }; hinten[1].content = { kind: 'held', hp: 1 }; prep?.(g);
    const q = g.rooms.find(r => r.layer === 1 && S.deckt(r, 3, 1)), m = S.mid(q), before = S.intact(g), ev = shoot(g, 1, m.x, m.y + 1.4, 0, Math.random, art); for (let i = 0; i < turns; i++) ev.push(...S.turn(g));
    return { n: before - S.intact(g), ev, g, layers: new Set(ev.filter(e => e.t === 'block').map(e => e.layer)).size };
  };
  const k = gone('kugel');
  assert(gone('bombe').n > k.n * 1.5, 'Bombarde'); assert(gone('kugel', ['p1']).n > k.n, 'p1'); const rueck = r => r.ev.some(e => e.t === 'block' && e.tief === S.D); assert(!rueck(k) && rueck(gone('kugel', ['p2'])), 'p2');
  assert(gone('kugel', ['p3']).g.glut > k.g.glut * 1.8, 'p3'); assert(gone('kugel', ['u1']).ev.filter(e => e.t === 'treffer').length === 2 || gone('kugel', ['u1']).n > k.n, 'u1');
  const l = gone('lanze'); assert(l.ev.filter(e => e.t === 'treffer').length >= 2, 'Lanze durchbohrt'); assert(gone('lanze', ['a3']).n > l.n, 'a3'); assert(gone('lanze', ['pa']).n > l.n, 'pa');
  assert(gone('fels').n > 0 && has(gone('fels').ev, 'schacht'), 'Fels'); assert(gone('kugel', ['s2']).n >= k.n, 's2');
  const w = gone('samen', [], 6); assert(w.n > gone('samen').n && w.ev.some(e => e.t === 'wuchs'), 'Ranken'); assert(gone('samen', ['w1'], 9).ev.filter(e => e.t === 'wuchs').length > gone('samen', [], 9).ev.filter(e => e.t === 'wuchs').length, 'w1'); const mean = e => { let n = 0; for (let i = 0; i < 25; i++) n += gone('samen', e, 6, null, i).n; return n; }; { const a = mean(['w2']), b = mean([]); assert(a > b * 1.1, 'w2 ' + a + ' ' + b); }
  const hops = r => r.ev.filter(e => e.art === 'schaedel' && e.t === 'treffer').length; assert.equal(hops(gone('schaedel')), 3); assert.equal(hops(gone('schaedel', ['g1'])), 5); assert(has(gone('schaedel', ['wg']).ev, 'keim'), 'wg');
  assert(gone('drohne').n > 0, 'Drohne'); assert.equal(S.newGame(1, 0, 'titan', { w3: true }).max, 39);
  const braced = (extra, hit) => gone('lanze', extra, 0, g => { g.rooms.forEach(r => { r.brace = brace(); }); }); assert(!has(braced([]).ev, 'bruch') && has(braced(['as']).ev, 'bruch'), 'as');
  const roots = e => gone('samen', e, 3, g => { g.rooms.forEach(r => { r.brace = brace(); }); }); assert(!has(roots([]).ev, 'bruch') && has(roots(['sw']).ev, 'bruch'), 'sw');
  const cd = e => { const g = S.newGame(1, 0, 'titan', { bombe: true, ...e }); S.fire(g, 0, 0.3, 'bombe'); let n = 0; while (!S.ready(g, 'bombe')) { S.fire(g, 0, 0.3); n++; } return n; }; assert.equal(cd({}), 3); assert.equal(cd({ u3: true }), 2);
  const wind = S.newGame(1, 0, 'titan'); const v = S.windOf(wind); wind.skills = { u2: true }; assert.equal(S.windOf(wind), v / 2);
  const held = e => { const g = S.newGame(2, 0, 'titan', e), r = g.rooms.find(r => r.content?.kind === 'held' && r.layer === 0); r.cells.forEach(c => { c.hp = 0; }); r.brace = r.plate = null; const m = g.max; innen(g, r); return g.max - m; }; assert(held({}) === 0 && held({ g2: true }) >= 2, 'g2');
  const fluch = e => { const g = S.newGame(2, 0, 'titan', e), r = g.rooms.find(r => r.content?.kind === 'herz'); r.cells.forEach(c => { c.hp = 0; }); r.brace = r.plate = null; g.rooms.forEach(o => { if (o.layer < r.layer) o.up = false; }); g.wind = 0; innen(g, r); return S.heartLeft(g); }; assert.equal(fluch({}), 11); assert.equal(fluch({ g3: true }), 10);
}
{ // Fliehen kann ein Herz nur, solange sein Raum steht. Stürzt der Raum ein, ist es verloren
  const mk = () => { const g = S.newGame(4, 0, 'titan'), h = g.rooms.find(r => r.content?.kind === 'herz'); h.brace = h.plate = null; return { g, h, n: S.heartLeft(g) }; };
  const a = mk(); assert(!has(S.turn(a.g), 'flucht'), 'flieht aus heilem Raum'); a.h.cells.slice(0, 6).forEach(c => { c.hp = 0; }); const f = S.turn(a.g).find(e => e.t === 'flucht');
  assert(f && a.h.up && f.von === a.h && f.r.content.kind === 'herz'); assert.equal(S.heartLeft(a.g), a.n); f.r.cells.slice(0, 6).forEach(c => { c.hp = 0; }); assert(!has(S.turn(a.g), 'flucht'), 'braucht zwei Schüsse Ruhe');
  const b = mk(); b.h.faellt = true; const [q] = S.fire(b.g, 0.9, 0.98), ev = []; while (!q.done) ev.push(...S.step(b.g, q, 1 / 60)); assert(!b.h.up && has(ev, 'herz') && !has(ev, 'flucht')); assert.equal(S.heartLeft(b.g), b.n - 4);
}
{ // Drohne im Raum: zündet durch die Bresche innen und trifft mehrere Wände
  const g = S.newGame(3, 0, 'titan', { drohne: true }); g.wind = 0; strip(g); g.rooms.forEach(r => { r.content = null; }); g.rooms[0].content = { kind: 'herz', hp: 9 }; g.rooms.at(-1).content = { kind: 'held', hp: 1 };
  const r = g.rooms.find(r => r.layer === 1 && r.col === 3 && r.row === 0); g.rooms.forEach(q => { if (!q.layer) q.up = false; }); r.cells.forEach((c, i) => { if (i % 8 > 1 && i % 8 < 6) c.hp = 0; }); const ev = innen(g, r, 'drohne'), tiefen = new Set(ev.filter(e => e.t === 'block').map(e => (e.tief === 0 ? 'vorn' : e.tief === S.D ? 'hinten' : 'seite')));
  assert.equal(tiefen.size, 3, 'Drohne trifft ' + [...tiefen]);
}
{ // Drohne lässt sich lenken, Geisterflug geht durch die vorderste Ebene
  const fly = (sk, push) => { const g = S.newGame(5, 0, 'titan', { drohne: true, ...sk }), [b] = S.fire(g, 0, 0.1, 'drohne'), ev = []; while (!b.done) { if (push) S.steer(b, push, 0); ev.push(...S.step(g, b, 1 / 60)); } return { b, ev }; };
  assert(fly({}, 0.5).b.x > fly({}).b.x + 5); assert.equal(fly({}).ev.find(e => e.layer != null).layer, 0); assert.equal(fly({ gu: true }).ev.find(e => e.layer != null).layer, 1);
}

}
// Bot: kennt den Grundriss, schießt nur auf Ziele, die von vorn erreichbar sind. Lernt Skills in zufälliger Folge.
function bot(seed, err, level, ort = 'mark', learn = false) {
  const skills = {}, g = S.newGame(seed, level, ort, skills), rand = S.rng(seed + 99); let points = learn ? 3 : 0;
  while (!g.over) {
    for (; points > 0; points--) { const open = KNOTEN.filter(k => !skills[k.id] && offen(skills, k.id)); if (!open.length) break; skills[open[Math.floor(rand() * open.length)].id] = true; }
    const goals = g.rooms.filter(r => r.up && ['held', 'herz'].includes(r.content?.kind)).sort((a, b) => (ort === 'titan' ? (b.content.kind === 'herz') - (a.content.kind === 'herz') : 0) || a.layer - b.layer);
    const r = goals[0], p = S.contentPos(r), auf = r.cells.some((c, i) => c.hp <= 0 && Math.abs(i % r.W + 0.5 - r.W / 2) < 1 && Math.floor(i / r.W) < 4), arts = Object.keys(skills).filter(id => knoten(id).art && S.ready(g, id));
    for (const e of shoot(g, r.layer, p.x, Math.max(p.y, S.roomY(r) + 1.2), err, rand, arts[Math.floor(rand() * arts.length)], 0.8, ort === 'mark' ? 0.05 : 0)) if (e.t === 'punkt' && learn) points += e.n;
  }
  return { g, points: Object.keys(skills).length };
}
function LAUF_() { return [['mark', 0, 2.6, false, 100], ['mark', 0, 5, false, 100], ['mark', 3, 5, false, 100], ['titan', 0, 1.5, false, 60], ['titan', 0, 3, false, 60], ['titan', 0, 3, true, 60], ['titan', 0, 4.5, true, 60], ['titan', 4, 3, true, 60]]; }
function lauf([ort, level, err, learn, N]) {
  let win = 0, shots = 0, pts = 0, fired = 0, kipp = 0;
  for (let s = 0; s < N; s++) { const { g, points } = bot(s, err, level, ort, learn); pts += points; kipp += g.gekippt || 0; if (g.over !== 'verloren') { win++; shots += g.shots; fired += g.salve; } }
  return `${S.ORTE[ort].name} ${level + 1}, Streuung ±${err}${learn ? ', mit Skills' : ''}: ${Math.round(win / N * 100)} % gewonnen, im Schnitt ${(shots / Math.max(win, 1)).toFixed(1)} Schüsse (${(fired / Math.max(win, 1)).toFixed(0)} abgefeuert)${learn ? `, ${(pts / N).toFixed(0)} Knoten gelernt` : ''}${kipp ? `, ${(kipp / N).toFixed(1)} Türme gekippt` : ''}`;
}
// Die Bots laufen gleichzeitig in eigenen Threads
if (isMainThread) {
const zeilen = await Promise.all(LAUF_().map((_, i) => new Promise((ja, nein) => { const w = new Worker(new URL(import.meta.url), { workerData: i }); w.on('message', ja); w.on('error', nein); })));
console.log(zeilen.join('\n')); console.log('Regeln in Ordnung');
}
