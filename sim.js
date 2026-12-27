// Spiellogik der Schussprobe: Burg, Flugbahn, Zerstörung, Statik. Kein DOM, keine Grafik.
// Einheit = 1 Mauerblock. x nach rechts, y nach oben, z vom Spieler weg.

export const RW = 8, RH = 6;            // Raumgröße in Blöcken
export const COLS = 3, ROWS = 3;
export const LEFT = -(COLS * RW) / 2;   // linke Burgkante
export const FOCAL = 320;
// Drei Fassaden; px = Blockgröße auf dem Bildschirm (ganzzahlig), z folgt daraus
export const LAYERS = [8, 7, 6].map(px => ({ px, z: FOCAL / px }));
// Das Rohr dreht sich um PIVOT; die Kugel startet an der Mündung in Rohrrichtung
export const PIVOT = { x: 0, y: 1.05, z: 6 }, BARREL = 4;
export const direction = (yaw, pitch) => ({ x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) });
export const muzzle = (yaw, pitch, len = BARREL) => { const d = direction(yaw, pitch); return { x: PIVOT.x + d.x * len, y: PIVOT.y + d.y * len, z: PIVOT.z + d.z * len }; };
export const LIMIT = { yaw: 0.36, pitchMin: -0.04, pitchMax: 0.52 };
export const SHOTS = 18;
export const CRAG = { z: 38, half: 16, depth: 16 };   // Felskrone unter der Burg
export const GLUT_BLOCKS = 45;                        // so viele Blöcke laden eine Glutkugel

export const TUNE = { speed: 38, gravity: 20, wind: 7, blast: 2.9 };
export const BALL_R = 0.5;

const HP = { stein: 2, holz: 1, glas: 1 };

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Burg ---------------------------------------------------------------

// [Ebene, Spalte, Zeile]
const PLAN = [
  [0, 0, 0], [0, 1, 0], [0, 2, 0], [0, 2, 1],
  [1, 0, 0], [1, 1, 0], [1, 1, 1],
  [2, 1, 0], [2, 1, 1], [2, 1, 2],
];

// Bewehrung: Gitter aus zwei Pfosten und einem Riegel, Schloss in der Mitte
export const isBar = (cx, cy) => cx === 1 || cx === 6 || cy === 2;
export const NODE = { x: 4, y: 2.5 };
// Panzerplatte: 4 × 4 Blöcke, hängt an zwei Bolzen
export const PLATE = { x: 2, y: 1, w: 4, h: 4 };
export const BOLTS = [{ x: 2.7, y: 3 }, { x: 5.3, y: 3 }];

function makeRoom([layer, col, row]) {
  const gate = layer === 0 && col === 1;
  const cells = [];
  for (let y = 0; y < RH; y++) {
    for (let x = 0; x < RW; x++) {
      let m = 'stein';
      if (gate && x > 0 && x < 7 && y < 5) m = 'holz';
      else if (!gate && (x === 3 || x === 4) && y >= 2 && y <= 4) m = 'glas';
      cells.push({ m, hp: HP[m] });
    }
  }
  const r = { id: `${layer}${col}${row}`, layer, col, row, gate, cells, up: true, content: null, brace: null, plate: null };
  r.full = carrying(r);
  return r;
}

export function newGame(seed, level = 0) {   // level = bisherige Siege in Folge
  const rand = rng(seed);
  const rooms = PLAN.map(makeRoom);
  const at = id => rooms.find(r => r.id === id);
  const pick = list => list[Math.floor(rand() * list.length)];

  const heart = at(pick(['100', '110', '211']));
  heart.content = { kind: 'herz', hp: 2 };
  for (const id of ['000', '021', '111']) at(id).content = { kind: 'held', hp: 1 };
  at('020').content = { kind: 'pulver', hp: 1 };

  // Verstärkungen sind begrenzt: anfangs zwei Bewehrungen, je Sieg eine mehr (höchstens fünf), eine Panzerplatte
  heart.brace = { hp: 3, seen: false };
  const spots = ['020', '111', '000', '010', '021', '210'];
  for (let i = 0; i < 1 + Math.min(level, 3); i++) { const id = pick(spots); spots.splice(spots.indexOf(id), 1); at(id).brace ??= { hp: 3, seen: false }; }
  at('020').plate = { hp: 3, bolts: [true, true] };

  const g = { seed, level, max: Math.max(12, SHOTS - level * 2), rooms, shots: 0, wind: 0, glut: 0, over: null, roll: Math.floor(rand() * 1e9) };
  nextWind(g);
  return g;
}

function chance(g) {               // Zufall, der im Spielstand steckt
  g.roll = (g.roll + 0x9e3779b9) >>> 0;
  return rng(g.roll)();
}

export function nextWind(g) {
  const w = g.wind * 0.4 + (chance(g) * 2 - 1) * 0.9;
  g.wind = Math.max(-1, Math.min(1, w));
}

export const roomAt = (g, layer, gx, gy) =>
  g.rooms.find(r => r.up && r.layer === layer && r.col === Math.floor(gx / RW) && r.row === Math.floor(gy / RH));

export const cell = (r, x, y) => r.cells[y * RW + x];
export const roomX = r => LEFT + r.col * RW;
export const roomY = r => r.row * RH;
export const contentPos = r => ({ x: roomX(r) + 4, y: roomY(r) + (r.content?.kind === 'herz' ? 2.8 : 1.6), r: 1.5 });

// ---- Statik -------------------------------------------------------------

// Eine Spalte trägt, solange darin keine zwei Blöcke übereinander fehlen (Glas trägt nicht).
export function carrying(r) {
  let n = 0;
  for (let x = 0; x < RW; x++) {
    let gap = 0, ok = true;
    for (let y = 0; y < RH; y++) {
      const c = cell(r, x, y);
      gap = c.hp > 0 && c.m !== 'glas' ? 0 : gap + 1;
      if (gap >= 2) ok = false;
    }
    if (ok) n++;
  }
  return n;
}
const above = (g, r) => g.rooms.filter(o => o.up && o.layer === r.layer && o.col === r.col && o.row > r.row).length;
export const strength = r => carrying(r) / r.full;
export const needed = (g, r) => 0.3 + 0.09 * above(g, r);

function settle(g, ev) {
  for (let again = true; again;) {
    again = false;
    for (const r of g.rooms) {
      if (!r.up) continue;
      const floating = r.row > 0 && !g.rooms.some(o => o.up && o.layer === r.layer && o.col === r.col && o.row === r.row - 1);
      const weak = strength(r) < needed(g, r);
      if (weak && r.brace && !floating) {
        if (!r.brace.holds) { r.brace.holds = true; ev.push({ t: 'haelt', r }); }
        continue;
      }
      if (weak || floating) { collapse(g, r, ev); again = true; }
    }
  }
}

function collapse(g, r, ev) {
  ev.push({ t: 'einsturz', r, cells: r.cells.map(c => ({ ...c })) });
  r.up = false;
  r.brace = r.plate = null;
  if (r.content) kill(g, r, ev, 9);
  // Herabfallende Steine reißen Löcher in die Seitenwände der Nachbarn
  for (const o of g.rooms) {
    if (!o.up || o.layer !== r.layer || Math.abs(o.col - r.col) !== 1 || o.row > r.row) continue;
    const x = o.col < r.col ? RW - 1 : 0;
    for (let i = 0; i < 2; i++) hurt(g, o, x, Math.floor(chance(g) * RH), 1, ev);
  }
}

// ---- Schaden ------------------------------------------------------------

const covered = (r, x, y) =>
  r.plate && x >= PLATE.x && x < PLATE.x + PLATE.w && y >= PLATE.y && y < PLATE.y + PLATE.h;

function hurt(g, r, x, y, dmg, ev) {
  const c = cell(r, x, y);
  if (c.hp <= 0 || covered(r, x, y)) return;
  c.hp -= dmg;
  if (c.hp > 0) return;
  g.glut = Math.min(1, g.glut + 1 / GLUT_BLOCKS);
  ev.push({ t: 'block', layer: r.layer, x: roomX(r) + x + 0.5, y: roomY(r) + y + 0.5, m: c.m });
  if (r.brace && !r.brace.seen && isBar(x, y)) { r.brace.seen = true; ev.push({ t: 'bewehrung', r }); }
}

function blast(g, layer, x, y, R, ev, power = 3) {
  for (const r of g.rooms) {
    if (!r.up || r.layer !== layer) continue;
    for (let cy = 0; cy < RH; cy++) for (let cx = 0; cx < RW; cx++) {
      const d = Math.hypot(roomX(r) + cx + 0.5 - x, roomY(r) + cy + 0.5 - y);
      if (d < R) hurt(g, r, cx, cy, d < R * 0.75 ? power : 1, ev);
    }
  }
}

function kill(g, r, ev, dmg = 1) {
  const c = r.content, p = contentPos(r);
  c.hp -= dmg;
  ev.push({ t: c.hp > 0 ? 'angeschlagen' : c.kind, r, layer: r.layer, x: p.x, y: p.y });
  if (c.hp > 0) return;
  r.content = null;
  if (c.kind === 'pulver') explode(g, r.layer, p.x, p.y, ev);
}

function explode(g, layer, x, y, ev) {
  for (const r of g.rooms) {
    const dl = Math.abs(r.layer - layer);
    if (!r.up || dl > 1) continue;
    const far = Math.hypot(roomX(r) + 4 - x, roomY(r) + 3 - y);
    if (far < 4 + (1 - dl) * 3) { r.plate = null; if (r.brace && dl === 0) breakBrace(r, ev); }
    if (r.content && far < 7 - dl * 2) kill(g, r, ev, 1);
  }
  blast(g, layer, x, y, 4.6, ev);
  if (layer + 1 < LAYERS.length) blast(g, layer + 1, x, y, 2.6, ev);
  if (layer > 0) blast(g, layer - 1, x, y, 2.6, ev);
}

function breakBrace(r, ev) { r.brace = null; ev.push({ t: 'bruch', r }); }

// ---- Schuss -------------------------------------------------------------

export function fire(g, yaw, pitch) {
  g.shots++;
  const s = TUNE.speed, d = direction(yaw, pitch);
  return { ...muzzle(yaw, pitch), glut: g.glut >= 1, vx: s * d.x, vy: s * d.y, vz: s * d.z, t: 0, done: false };
}

// Bewegt die Kugel um dt, gibt Ereignisse zurück. b.done = Schuss vorbei.
export function step(g, b, dt) {
  const ev = [];
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
  for (let i = 0; i < n && !b.done; i++) {
    const oz = b.z;
    const ax = g.wind * TUNE.wind, ay = -TUNE.gravity;          // gleichmäßig beschleunigte Bewegung: echte Wurfparabel
    b.x += b.vx * h + ax * h * h / 2; b.y += b.vy * h + ay * h * h / 2; b.z += b.vz * h;
    b.vx += ax * h; b.vy += ay * h; b.t += h;
    LAYERS.forEach((L, li) => { if (!b.done && oz < L.z && b.z >= L.z) cross(g, b, li, ev); });
    const onRock = Math.abs(b.x) < CRAG.half;
    if (!b.done && onRock && oz < CRAG.z && b.z >= CRAG.z && b.y < 0 && b.y > -CRAG.depth) { b.done = true; ev.push({ t: 'boden', x: b.x, y: b.y, z: CRAG.z }); }
    if (!b.done && onRock && b.z > CRAG.z && b.z < 58 && b.y < 0.2) { b.done = true; ev.push({ t: 'boden', x: b.x, y: 0, z: b.z }); }
    if (!b.done && (b.z > 75 || b.y < -20)) { b.done = true; ev.push({ t: 'vorbei' }); }
  }
  if (b.done) {
    settle(g, ev);
    if (b.spent) g.glut = 0;               // Glutkugel lädt sich nicht selbst wieder auf
    // Ein wirkungsvoller Treffer kostet kein Pulver
    if (ev.some(e => ['einsturz', 'pulver', 'held', 'angeschlagen'].includes(e.t))) { g.shots--; ev.push({ t: 'geschenkt' }); }
    judge(g, ev);
  }
  return ev;
}

function touching(g, layer, x, y, test) {   // nächster Block unter der Kugel, der test erfüllt
  let best = null;
  const X = x - LEFT;
  for (let gy = Math.floor(y - BALL_R); gy <= Math.floor(y + BALL_R); gy++) {
    for (let gx = Math.floor(X - BALL_R); gx <= Math.floor(X + BALL_R); gx++) {
      const r = roomAt(g, layer, gx, gy);
      if (!r) continue;
      const cx = gx - r.col * RW, cy = gy - r.row * RH;
      if (!test(r, cx, cy)) continue;
      const nx = Math.max(gx, Math.min(X, gx + 1)), ny = Math.max(gy, Math.min(y, gy + 1));
      const d = Math.hypot(nx - X, ny - y);
      if (d < BALL_R && (!best || d < best.d)) best = { r, cx, cy, d };
    }
  }
  return best;
}

function cross(g, b, layer, ev) {
  const { x, y } = b;
  const stop = t => { b.done = true; b.z = LAYERS[layer].z; ev.push({ t, layer, x, y, glut: b.glut }); b.spent = b.glut; };

  let hit = touching(g, layer, x, y, covered);
  if (hit) {
    const { r } = hit, lx = x - roomX(r), ly = y - roomY(r);
    if (b.glut) { stop('treffer'); r.plate = null; ev.push({ t: 'platte', r }); blast(g, layer, x, y, TUNE.blast * 1.4, ev); return; }
    const i = BOLTS.findIndex((o, k) => r.plate.bolts[k] && Math.hypot(o.x - lx, o.y - ly) < 1.15);
    if (i >= 0) r.plate.bolts[i] = false; else r.plate.hp--;
    stop(i >= 0 ? 'bolzen' : 'abprall');
    if (r.plate.hp <= 0 || !r.plate.bolts.some(Boolean)) { r.plate = null; ev.push({ t: 'platte', r }); }
    return;
  }
  hit = touching(g, layer, x, y, (r, cx, cy) => cell(r, cx, cy).hp > 0);
  if (hit) {
    stop('treffer');
    if (b.glut && hit.r.brace) breakBrace(hit.r, ev);
    blast(g, layer, x, y, TUNE.blast * (b.glut ? 1.8 : 1), ev);
    return;
  }
  hit = touching(g, layer, x, y, (r, cx, cy) => r.brace && isBar(cx, cy));
  if (hit) {
    const { r } = hit;
    const weak = b.glut || Math.hypot(x - roomX(r) - NODE.x, y - roomY(r) - NODE.y) < 1.3;
    r.brace.hp -= weak ? 4 : 1;
    stop(weak ? 'schwachstelle' : 'eisen');
    blast(g, layer, x, y, 1.3, ev, 1);
    if (r.brace.hp <= 0) breakBrace(r, ev);
    return;
  }
  const r = roomAt(g, layer, x - LEFT, y);
  if (r?.content) {
    const p = contentPos(r);
    if (Math.hypot(p.x - x, p.y - y) < p.r + BALL_R) { const d = b.glut ? 2 : 1; stop('innen'); kill(g, r, ev, d); }
  }
}

export const heroesLeft = g => g.rooms.filter(r => r.up && r.content?.kind === 'held').length;
export const heartLeft = g => g.rooms.find(r => r.up && r.content?.kind === 'herz')?.content.hp ?? 0;

function judge(g, ev) {
  if (g.over) return;
  if (!heartLeft(g)) g.over = 'herz';
  else if (!heroesLeft(g)) g.over = 'helden';
  else if (g.shots >= g.max) g.over = 'verloren';
  if (g.over) ev.push({ t: 'ende', how: g.over });
}

// Anteil der Mauer, der noch steht
export const intact = g => g.rooms.reduce((n, r) => n + (r.up ? r.cells.filter(c => c.hp > 0).length : 0), 0) / (g.rooms.length * RW * RH);

// Wo der Schuss ohne Wind einschlägt: Fall ist eingerechnet, Wind nicht
export function aimPoint(g, yaw, pitch) {
  const d = direction(yaw, pitch), m = muzzle(yaw, pitch), v = TUNE.speed;
  let p;
  for (let layer = 0; layer < LAYERS.length; layer++) {
    const z = LAYERS[layer].z, t = (z - m.z) / (v * d.z);
    p = { layer, z, x: m.x + v * d.x * t, y: m.y + v * d.y * t - 0.5 * TUNE.gravity * t * t };
    const r = roomAt(g, layer, p.x - LEFT, p.y);
    if (r && (r.content || touching(g, layer, p.x, p.y, (o, x, y) => cell(o, x, y).hp > 0 || (o.brace && isBar(x, y))))) break;
  }
  return p;
}

// Richtung, mit der die Kugel (x, y) auf Ebene layer trifft (für Tests)
export function solve(g, layer, x, y) {
  let yaw = 0, pitch = 0.1;
  for (let i = 0; i < 40; i++) {
    const d = direction(yaw, pitch), m = muzzle(yaw, pitch), v = TUNE.speed, t = (LAYERS[layer].z - m.z) / (v * d.z);
    const px = m.x + v * d.x * t + 0.5 * g.wind * TUNE.wind * t * t;
    const py = m.y + v * d.y * t - 0.5 * TUNE.gravity * t * t;
    yaw += (x - px) / 45; pitch += (y - py) / 45;
  }
  return { yaw, pitch };
}
