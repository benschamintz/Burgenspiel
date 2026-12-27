// node test.mjs – prüft die Regeln und spielt Burgen mit unterschiedlich genauen Bots durch
import assert from 'node:assert/strict';
import * as S from './sim.js';

const shoot = (g, layer, x, y, err = 0, rand = Math.random) => {
  const a = S.solve(g, layer, x + (rand() * 2 - 1) * err, y + (rand() * 2 - 1) * err);
  const b = S.fire(g, a.yaw, a.pitch); const ev = [];
  while (!b.done) ev.push(...S.step(g, b, 1 / 60));
  S.nextWind(g);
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
  const g = S.newGame(1); g.wind = 0; g.rooms.forEach(r => { r.up = false; }); const yaw = 0.1, pitch = 0.3, b = S.fire(g, yaw, pitch), m = S.muzzle(yaw, pitch), d = S.direction(yaw, pitch);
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

// Bot: kennt den Grundriss, schießt nur auf Ziele, die von vorn erreichbar sind
function bot(seed, err, level) {
  const g = S.newGame(seed, level), rand = S.rng(seed + 99);
  while (!g.over) {
    const goals = g.rooms.filter(r => r.up && ['held', 'herz'].includes(r.content?.kind))
      .sort((a, b) => a.layer - b.layer || (a.content.kind === 'herz' ? -1 : 1));
    const r = goals[0], p = S.contentPos(r);
    shoot(g, r.layer, p.x, Math.max(p.y, S.roomY(r) + 1.2), err, rand);
  }
  return g;
}
for (const [level, err] of [[0, 1], [0, 1.8], [0, 2.6], [3, 1], [3, 1.8], [3, 2.6]]) {
  let win = 0, shots = 0; const N = 400;
  for (let s = 0; s < N; s++) { const g = bot(s, err, level); if (g.over !== 'verloren') { win++; shots += g.shots; } }
  console.log(`Burg ${level + 1}, Streuung ±${err} Blöcke: ${Math.round(win / N * 100)} % gewonnen, im Schnitt ${(shots / Math.max(win, 1)).toFixed(1)} Schüsse`);
}
console.log('Regeln in Ordnung');
