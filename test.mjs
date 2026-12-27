// node test.mjs – prüft die Regeln und spielt Burgen mit unterschiedlich genauen Bots durch
import assert from 'node:assert/strict';
import * as S from './sim.js';
import { KNOTEN, offen, knoten } from './skills.js';

const shoot = (g, layer, x, y, err = 0, rand = Math.random, art = 'kugel') => {
  if (!S.ready(g, art)) art = 'kugel';
  const a = S.solve(g, layer, x + (rand() * 2 - 1) * err, y + (rand() * 2 - 1) * err, art);
  const balls = S.fire(g, a.yaw, a.pitch, art), ev = [];
  for (let i = 0; balls.some(b => !b.done); i++) { assert(i < 900, 'Geschoss hört nicht auf: ' + art); for (const b of balls) ev.push(...S.step(g, b, 1 / 60)); }
  if (!g.over) ev.push(...S.turn(g));
  return ev;
};
const room = (g, id) => g.rooms.find(r => r.id === id);
const has = (ev, t) => ev.some(e => e.t === t);
const strip = g => g.rooms.forEach(r => { r.brace = r.plate = null; });

{ // Zielen trifft, wohin gerechnet wurde
  const g = S.newGame(1); const h = shoot(g, 0, -8, 1).find(e => e.t === 'treffer');
  assert(Math.hypot(h.x + 8, h.y - 1) < 0.35, 'Zielfehler');
  assert(g.rooms.every(r => r.up), 'ein Schuss darf nichts einstürzen lassen');
}
{ // Ohne Bewehrung fällt der Raum samt dem darüber, mit Bewehrung hält er bis zum Schloss
  const run = braced => {
    const g = S.newGame(2); strip(g); const r = room(g, '020'); r.content = null;
    if (braced) r.brace = { hp: 4, seen: false };
    const ev = []; for (const x of [5.5, 10.5]) ev.push(...shoot(g, 0, x, 1.2));
    return { g, r, ev };
  };
  const a = run(false); assert(!a.r.up && !room(a.g, '021').up, 'Einsturz fehlt');
  const b = run(true); assert(b.r.up && has(b.ev, 'haelt') && has(b.ev, 'bewehrung'), 'Bewehrung hält nicht');
  b.g.glut = 0; const ev = []; for (let i = 0; i < 3 && b.r.up; i++) { b.g.glut = 0; ev.push(...shoot(b.g, 0, 8, 2.5)); }
  assert(!b.r.up, 'Schloss getroffen, Raum steht noch ' + JSON.stringify(ev.map(e => e.t)));
}
{ // Panzerplatte: Mitte prallt ab, zwei Bolzen lösen sie
  const g = S.newGame(3); const r = room(g, '020');
  assert(has(shoot(g, 0, 8, 1.6), 'abprall'));
  assert(has(shoot(g, 0, 6.7, 3), 'bolzen')); assert(r.plate);
  assert(has(shoot(g, 0, 9.3, 3), 'platte')); assert(!r.plate);
}
{ // Glutkugel: bricht Platte sofort, wird bei Fehlschuss nicht verbraucht
  const g = S.newGame(3); g.glut = 1; shoot(g, 0, -40, 5); assert.equal(g.glut, 1);
  shoot(g, 0, 8, 1.6); assert(!room(g, '020').plate && g.glut === 0);
}
{ // Fadenkreuz zeigt bei Windstille den echten Einschlag
  const g = S.newGame(6); g.wind = 0; const a = S.solve(g, 0, -8, 2), p = S.aimPoint(g, a.yaw, a.pitch);
  assert(Math.hypot(p.x + 8, p.y - 2) < 0.1);
}
{ // Flugbahn: Start an der Mündung in Rohrrichtung, ohne Wind eine exakte Parabel
  const g = S.newGame(1); g.wind = 0; g.rooms.forEach(r => { r.up = false; }); const yaw = 0.1, pitch = 0.3, [b] = S.fire(g, yaw, pitch), m = S.muzzle(yaw, pitch), d = S.direction(yaw, pitch);
  while (!b.done) { S.step(g, b, 1 / 60); const v = S.TUNE.speed, e = Math.hypot(b.x - m.x - v * d.x * b.t, b.y - m.y - v * d.y * b.t + S.TUNE.gravity * b.t ** 2 / 2, b.z - m.z - v * d.z * b.t); assert(e < 1e-6, 'Bahn weicht ab ' + e); }
}
{ // Beide Siegwege
  const g = S.newGame(4); strip(g);
  const h = g.rooms.find(r => r.content?.kind === 'herz'); h.content.hp = 1;
  h.cells.forEach(c => { c.hp = 0; }); h.brace = { hp: 4 };
  g.rooms.filter(r => r.layer < h.layer).forEach(r => { r.up = false; });
  shoot(g, h.layer, S.roomX(h) + 4, 2.5 + S.roomY(h)); assert.equal(g.over, 'herz');
  const k = S.newGame(5); strip(k);
  k.rooms.forEach(r => { if (r.content?.kind === 'held' && r.id !== '000') r.content = null; });
  shoot(k, 0, -8, 1.6); shoot(k, 0, -8, 1.6); assert.equal(k.over, 'helden');
}

{ // Skillbaum: jeder Knoten erreichbar, Brücken brauchen beide Reiche
  const sk = {}; let n = -1; while (n !== Object.keys(sk).length) { n = Object.keys(sk).length; for (const k of KNOTEN) if (offen(sk, k.id)) sk[k.id] = true; }
  assert.equal(n, 30); assert(!offen({ bombe: 1 }, 'pa')); assert(offen({ bombe: 1, lanze: 1 }, 'pa')); assert(offen({ drohne: 1, bombe: 1 }, 'up'));
  for (const k of KNOTEN) assert.match(k.icon, /^[0-9a-f]{16}$/, k.id);
}
{ // Titanenburg: groß, steht von allein, drei Herzen; ein Herz reißt sein Bollwerk mit
  for (let s = 0; s < 40; s++) {
    const g = S.newGame(s, s % 6, 'titan'); assert(g.rooms.length > 90); assert.equal(g.herzen, 12); assert.equal(g.helden, 7);
    assert(g.rooms.every(r => S.strength(r) >= S.needed(g, r)), 'Burg steht nicht von allein');
    for (const r of g.rooms) if (r.content) { const p = S.contentPos(r), a = S.solve(g, r.layer, p.x, p.y); assert(Math.abs(a.yaw) < S.LIMIT.yaw && a.pitch < S.LIMIT.pitchMax && a.pitch > S.LIMIT.pitchMin, 'Ziel nicht erreichbar'); }
  }
  const g = S.newGame(1, 0, 'titan'), h = g.rooms.find(r => r.content?.kind === 'herz'); h.content.hp = 1; h.brace = null; h.cells.forEach(c => { c.hp = 0; });
  g.rooms.forEach(r => { if (r.teil !== h.teil) r.brace = brace(); }); const ev = shoot(g, h.layer, S.contentPos(h).x, S.contentPos(h).y);
  assert(has(ev, 'bollwerk')); assert(g.rooms.filter(r => r.teil === h.teil).every(r => !r.up)); assert(!g.over);
}
function brace() { return { hp: 3, seen: false }; }
{ // Jeder Skill macht messbar etwas
  const base = (art, seed) => ({ g: S.newGame(seed, 0, 'titan', art === 'kugel' ? {} : { [art]: true }), art });
  const gone = (art, extra = [], turns = 0, prep, seed = 3) => {
    const { g } = base(art, seed); for (const e of extra) g.skills[e] = true;
    g.wind = 0; g.rooms.forEach(r => { r.brace = r.plate = null; r.content = null; }); g.rooms[0].content = { kind: 'herz', hp: 9 }; g.rooms.at(-1).content = { kind: 'held', hp: 1 }; prep?.(g);
    const before = S.intact(g), ev = shoot(g, 1, S.LEFT + 12, 10, 0, Math.random, art); for (let i = 0; i < turns; i++) ev.push(...S.turn(g));
    return { n: before - S.intact(g), ev, g, layers: new Set(ev.filter(e => e.t === 'block').map(e => e.layer)).size };
  };
  const k = gone('kugel');
  assert(gone('bombe').n > k.n * 1.5, 'Bombarde'); assert(gone('kugel', ['p1']).n > k.n, 'p1'); assert.equal(k.layers, 1); assert.equal(gone('kugel', ['p2']).layers, 2, 'p2');
  assert(gone('kugel', ['p3']).g.glut > k.g.glut * 1.8, 'p3'); assert(gone('kugel', ['u1']).ev.filter(e => e.t === 'treffer').length === 2 || gone('kugel', ['u1']).n > k.n, 'u1');
  const l = gone('lanze'); assert(l.ev.filter(e => e.t === 'treffer').length >= 2, 'Lanze durchbohrt'); assert(gone('lanze', ['a3']).n > l.n, 'a3'); assert(gone('lanze', ['pa']).n > l.n, 'pa');
  assert(gone('fels').n > 0 && has(gone('fels').ev, 'schacht'), 'Fels'); assert(gone('kugel', ['s2']).n >= k.n, 's2');
  const w = gone('samen', [], 6); assert(w.n > gone('samen').n && w.ev.some(e => e.t === 'wuchs'), 'Ranken'); assert(gone('samen', ['w1'], 9).ev.filter(e => e.t === 'wuchs').length > gone('samen', [], 9).ev.filter(e => e.t === 'wuchs').length, 'w1'); const mean = e => { let n = 0; for (let i = 0; i < 25; i++) n += gone('samen', e, 6, null, i).n; return n; }; assert(mean(['w2']) > mean([]) * 1.2, 'w2');
  const hops = r => r.ev.filter(e => e.art === 'schaedel' && e.t === 'treffer').length; assert.equal(hops(gone('schaedel')), 3); assert.equal(hops(gone('schaedel', ['g1'])), 5); assert(has(gone('schaedel', ['wg']).ev, 'keim'), 'wg');
  assert(gone('drohne').n > 0, 'Drohne'); assert.equal(S.newGame(1, 0, 'titan', { w3: true }).max, 35);
  const braced = (extra, hit) => gone('lanze', extra, 0, g => { g.rooms.forEach(r => { r.brace = brace(); }); }); assert(!has(braced([]).ev, 'bruch') && has(braced(['as']).ev, 'bruch'), 'as');
  const roots = e => gone('samen', e, 3, g => { g.rooms.forEach(r => { r.brace = brace(); }); }); assert(!has(roots([]).ev, 'bruch') && has(roots(['sw']).ev, 'bruch'), 'sw');
  const cd = e => { const g = S.newGame(1, 0, 'titan', { bombe: true, ...e }); S.fire(g, 0, 0.3, 'bombe'); let n = 0; while (!S.ready(g, 'bombe')) { S.fire(g, 0, 0.3); n++; } return n; }; assert.equal(cd({}), 3); assert.equal(cd({ u3: true }), 2);
  const wind = S.newGame(1, 0, 'titan'); const v = S.windOf(wind); wind.skills = { u2: true }; assert.equal(S.windOf(wind), v / 2);
  const held = e => { const g = S.newGame(2, 0, 'titan', e), r = g.rooms.find(r => r.content?.kind === 'held' && r.layer === 0); r.cells.forEach(c => { c.hp = 0; }); r.brace = r.plate = null; const m = g.max; const p = S.contentPos(r); shoot(g, 0, p.x, p.y); return g.max - m; }; assert(held({}) === 0 && held({ g2: true }) >= 2, 'g2');
  const fluch = e => { const g = S.newGame(2, 0, 'titan', e), r = g.rooms.find(r => r.content?.kind === 'herz'); r.cells.forEach(c => { c.hp = 0; }); r.brace = r.plate = null; const p = S.contentPos(r), a = S.solve(g, r.layer, p.x, p.y), [b] = S.fire(g, a.yaw, a.pitch), ev = []; while (!b.done) ev.push(...S.step(g, b, 1 / 60)); return S.heartLeft(g); }; assert.equal(fluch({}), 11); assert.equal(fluch({ g3: true }), 10);
}
{ // Stürzt der Raum eines Herzens ein, flieht es angeschlagen im selben Bollwerk
  const g = S.newGame(4, 0, 'titan'), h = g.rooms.find(r => r.content?.kind === 'herz'), n = S.heartLeft(g); h.brace = null; h.plate = null; h.cells.forEach(c => { c.hp = 0; }); g.fliegt = 1;
  const b = S.fire(g, 0, 0.9)[0], ev = []; while (!b.done) ev.push(...S.step(g, b, 1 / 60)); const f = ev.find(e => e.t === 'flucht');
  assert(f && f.r.teil === h.teil && f.r.content.kind === 'herz'); assert.equal(S.heartLeft(g), n - 1);
}
{ // Drohne lässt sich lenken, Geisterflug geht durch die vorderste Ebene
  const fly = (sk, push) => { const g = S.newGame(5, 0, 'titan', { drohne: true, ...sk }), [b] = S.fire(g, 0, 0.1, 'drohne'), ev = []; while (!b.done) { if (push) S.steer(b, push, 0); ev.push(...S.step(g, b, 1 / 60)); } return { b, ev }; };
  assert(fly({}, 0.5).b.x > fly({}).b.x + 5); assert.equal(fly({}).ev.find(e => e.layer != null).layer, 0); assert.equal(fly({ gu: true }).ev.find(e => e.layer != null).layer, 1);
}

// Bot: kennt den Grundriss, schießt nur auf Ziele, die von vorn erreichbar sind. Lernt Skills in zufälliger Folge.
function bot(seed, err, level, ort = 'mark', learn = false) {
  const skills = {}, g = S.newGame(seed, level, ort, skills), rand = S.rng(seed + 99); let points = learn ? 3 : 0;
  while (!g.over) {
    for (; points > 0; points--) { const open = KNOTEN.filter(k => !skills[k.id] && offen(skills, k.id)); if (!open.length) break; skills[open[Math.floor(rand() * open.length)].id] = true; }
    const goals = g.rooms.filter(r => r.up && ['held', 'herz'].includes(r.content?.kind)).sort((a, b) => (ort === 'titan' ? (b.content.kind === 'herz') - (a.content.kind === 'herz') : 0) || a.layer - b.layer);
    const r = goals[0], p = S.contentPos(r), arts = Object.keys(skills).filter(id => knoten(id).art && S.ready(g, id));
    for (const e of shoot(g, r.layer, p.x, Math.max(p.y, S.roomY(r) + 1.2), err, rand, arts[Math.floor(rand() * arts.length)])) if (e.t === 'punkt' && learn) points += e.n;
  }
  return { g, points: Object.keys(skills).length };
}
for (const [ort, level, err, learn, N] of [['mark', 0, 1.8, false, 200], ['mark', 0, 2.6, false, 200], ['mark', 3, 2.6, false, 200], ['titan', 0, 1.5, false, 60], ['titan', 0, 3, false, 60], ['titan', 0, 1.5, true, 60], ['titan', 0, 3, true, 60], ['titan', 0, 4.5, true, 60], ['titan', 4, 3, true, 60]]) {
  let win = 0, shots = 0, pts = 0, fired = 0;
  for (let s = 0; s < N; s++) { const { g, points } = bot(s, err, level, ort, learn); pts += points; if (g.over !== 'verloren') { win++; shots += g.shots; fired += g.salve; } }
  console.log(`${S.ORTE[ort].name} ${level + 1}, Streuung ±${err}${learn ? ', mit Skills' : ''}: ${Math.round(win / N * 100)} % gewonnen, im Schnitt ${(shots / Math.max(win, 1)).toFixed(1)} Schüsse (${(fired / Math.max(win, 1)).toFixed(0)} abgefeuert)${learn ? `, ${(pts / N).toFixed(0)} Knoten gelernt` : ''}`);
}
console.log('Regeln in Ordnung');
