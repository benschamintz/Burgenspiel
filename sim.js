// Spiellogik: Burg, Flugbahn, Zerstörung, Statik, Geschosse. Kein DOM, keine Grafik.
// Einheit = 1 Mauerblock. x nach rechts, y nach oben, z vom Spieler weg.
import { ARTEN } from './skills.js';

export const RW = 8, RH = 6;            // Raumgröße in Blöcken
export const FOCAL = 320, BALL_R = 0.5;
export const GLUT_BLOCKS = 45;          // so viele Blöcke laden eine Glutkugel

// ---- Schauplätze --------------------------------------------------------
// px = Blockgröße je Ebene auf dem Bildschirm (ganzzahlig), z folgt daraus. crag = Felskrone unter der Burg.
export const ORTE = {
  mark: { name: 'Grenzmark', cols: 3, rows: 3, px: [8, 7, 6], shots: 18, least: 12, pan: 0.6, tilt: 60, hor: 0.475, top: 17,
    limit: { yaw: 0.36, pitchMin: -0.04, pitchMax: 0.52 }, crag: { z: 38, half: 16, depth: 16, back: 58 },
    tune: { speed: 38, gravity: 20, wind: 7, blast: 2.9 } },
  titan: { name: 'Titanenburg', cols: 11, rows: 9, px: [7, 6, 5], shots: 30, least: 22, pan: 0.85, tilt: 120, hor: 0.55, top: 27,
    limit: { yaw: 0.92, pitchMin: -0.06, pitchMax: 0.98 }, crag: { z: 43, half: 48, depth: 18, back: 70 },
    tune: { speed: 58, gravity: 20, wind: 9, blast: 2.9 } },
};
export let ORT, COLS, ROWS, LEFT, LAYERS, LIMIT, CRAG;
export const TUNE = {};
export function use(id) {               // schaltet Maße und Startwerte auf einen Schauplatz um
  if (ORT === ORTE[id]) return;
  ORT = ORTE[id]; COLS = ORT.cols; ROWS = ORT.rows; LEFT = -(COLS * RW) / 2;
  LAYERS = ORT.px.map(px => ({ px, z: FOCAL / px })); LIMIT = ORT.limit; CRAG = ORT.crag; Object.assign(TUNE, ORT.tune);
}
use('mark');

// Das Rohr dreht sich um PIVOT; das Geschoss startet an der Mündung in Rohrrichtung
export const PIVOT = { x: 0, y: 1.05, z: 6 }, BARREL = 4;
export const direction = (yaw, pitch) => ({ x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) });
export const muzzle = (yaw, pitch, len = BARREL) => { const d = direction(yaw, pitch); return { x: PIVOT.x + d.x * len, y: PIVOT.y + d.y * len, z: PIVOT.z + d.z * len }; };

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
// Bewehrung: Gitter aus zwei Pfosten und einem Riegel, Schloss in der Mitte
export const isBar = (cx, cy) => cx === 1 || cx === 6 || cy === 2;
export const NODE = { x: 4, y: 2.5 };
// Panzerplatte: 4 × 4 Blöcke, hängt an zwei Bolzen
export const PLATE = { x: 2, y: 1, w: 4, h: 4 };
export const BOLTS = [{ x: 2.7, y: 3 }, { x: 5.3, y: 3 }];

// Wandarten: fenster, tor, rose (Rosette), schlitz (zwei schmale Lanzetten), blind (zugemauert)
const GLAS = {
  fenster: (x, y) => (x === 3 || x === 4) && y >= 2 && y <= 4,
  rose: (x, y) => x >= 2 && x <= 5 && y >= 1 && y <= 4,
  schlitz: (x, y) => (x === 2 || x === 5) && y >= 2 && y <= 4,
};
function makeRoom(layer, col, row, wand = 'fenster', spire = null) {
  const cells = [];
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
    const m = wand === 'tor' ? (x > 0 && x < 7 && y < 5 ? 'holz' : 'stein') : GLAS[wand]?.(x, y) ? 'glas' : 'stein';
    cells.push({ m, hp: HP[m] });
  }
  const r = { id: COLS > 9 ? `${layer}.${col}.${row}` : `${layer}${col}${row}`, layer, col, row, wand, cells, up: true, content: null, brace: null, plate: null, spire, teil: 0 };
  r.full = carrying(r);
  return r;
}

export function newGame(seed, level = 0, ort = 'mark', skills = {}) {   // level = bisherige Siege in Folge
  use(ort);
  const rand = rng(seed), pick = list => list[Math.floor(rand() * list.length)];
  const g = { seed, level, ort, skills, max: Math.max(ORT.least, ORT.shots - level * 2), rooms: ort === 'mark' ? mark(pick, level) : titan(rand, pick, level),
    shots: 0, wind: 0, glut: 0, over: null, fliegt: 0, frei: false, cd: {}, ranken: [], gefallen: 0, roll: Math.floor(rand() * 1e9) };
  if (has(g, 'w3')) g.max += 5;
  g.helden = heroesLeft(g); g.herzen = heartLeft(g);
  nextWind(g);
  return g;
}
const brace = () => ({ hp: 3, seen: false }), plate = () => ({ hp: 3, bolts: [true, true] });

function mark(pick, level) {
  const spires = { 212: [14, 2.7], 111: [7, 2.3], '021': [9, 2.7] };
  const rooms = [[0, 0, 0], [0, 1, 0], [0, 2, 0], [0, 2, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1], [2, 1, 0], [2, 1, 1], [2, 1, 2]]
    .map(([l, c, r]) => makeRoom(l, c, r, l === 0 && c === 1 ? 'tor' : 'fenster', spires[`${l}${c}${r}`]));
  const at = id => rooms.find(r => r.id === id), heart = at(pick(['100', '110', '211']));
  heart.content = { kind: 'herz', hp: 2 };
  for (const id of ['000', '021', '111']) at(id).content = { kind: 'held', hp: 1 };
  at('020').content = { kind: 'pulver', hp: 1 };
  // Verstärkungen sind begrenzt: anfangs zwei Bewehrungen, je Sieg eine mehr (höchstens fünf), eine Panzerplatte
  heart.brace = brace();
  const spots = ['020', '111', '000', '010', '021', '210'];
  for (let i = 0; i < 1 + Math.min(level, 3); i++) { const id = pick(spots); spots.splice(spots.indexOf(id), 1); at(id).brace ??= brace(); }
  at('020').plate = plate();
  return rooms;
}

// Titanenburg: rund hundert Räume in drei Bollwerken (Westwerk, Hochburg, Ostwerk), jedes mit eigenem Herz
const teilOf = col => (col < 4 ? 0 : col < 7 ? 1 : 2);
function titan(rand, pick, level) {
  const high = [[3, 1, 2, 1, 2, 2, 2, 1, 2, 1, 3], [2, 5, 3, 3, 4, 3, 4, 3, 3, 5, 2], [0, 3, 4, 6, 5, 9, 5, 6, 4, 3, 0]];
  for (const [l, c] of [[0, 0], [0, 10], [1, 1], [1, 9], [2, 3], [2, 7], [1, 4], [1, 6], [2, 2], [2, 8]]) high[l][c] += Math.floor(rand() * 3) - 1;
  const peak = { '2.5': [25, 3.5], '2.3': [16, 3], '2.7': [16, 3], '1.1': [13, 2.9], '1.9': [13, 2.9], '0.0': [9, 2.7], '0.10': [9, 2.7], '1.4': [8, 2.3], '1.6': [8, 2.3], '2.2': [8, 2.3], '2.8': [8, 2.3] };
  const rooms = [];
  high.forEach((cols, l) => cols.forEach((n, c) => {
    for (let r = 0; r < n; r++) {
      const wand = l === 0 && c === 5 && r === 0 ? 'tor' : l === 1 && c === 5 && r === 2 ? 'rose' : ['fenster', 'schlitz', 'blind', 'fenster', 'schlitz'][Math.floor(rand() * 5)];
      const room = makeRoom(l, c, r, wand, r === n - 1 ? peak[`${l}.${c}`] || null : null); room.teil = teilOf(c); rooms.push(room);
    }
  }));
  const seen = r => !rooms.some(o => o.layer < r.layer && o.col === r.col && o.row === r.row);   // von vorn zu sehen
  const free = f => rooms.filter(r => !r.content && r.wand !== 'tor' && f(r));
  const put = (r, kind, hp) => { r.content = { kind, hp }; return r; };
  for (let t = 0; t < 3; t++) {
    const h = pick(free(r => r.teil === t && seen(r) && (t === 1 ? r.layer === 2 && r.col === 5 && r.row > 3 && r.row < 8 : r.layer === 1 && r.row > 0)));
    put(h, 'herz', 4); h.brace = brace(); if (h.wand !== 'fenster') { h.wand = 'fenster'; h.cells = makeRoom(h.layer, h.col, h.row).cells; h.full = carrying(h); }
    if (level > t) h.plate = plate();
    for (let i = 0; i < 2 + (t === 1 ? 1 : 0); i++) put(pick(free(r => r.teil === t && seen(r) && (i ? r.layer > 0 : r.layer === 0))), 'held', 1);
    const p = put(pick(free(r => r.teil === t && r.layer < 2 && r.row === 0)), 'pulver', 1); if (seen(p)) p.plate = plate();
  }
  for (let i = 0; i < Math.min(12, 5 + level * 2); i++) pick(rooms.filter(r => !r.brace && r.row < 3 && r.wand !== 'tor')).brace = brace();
  return rooms;
}

function chance(g) {               // Zufall, der im Spielstand steckt
  g.roll = (g.roll + 0x9e3779b9) >>> 0;
  return rng(g.roll)();
}
export const has = (g, id) => !!g.skills?.[id];
export function nextWind(g) {
  const w = g.wind * 0.4 + (chance(g) * 2 - 1) * 0.9;
  g.wind = Math.max(-1, Math.min(1, w));
}
export const windOf = g => g.wind * TUNE.wind * (has(g, 'u2') ? 0.5 : 1);

export const roomAt = (g, layer, gx, gy) => {
  const c = Math.floor(gx / RW), w = Math.floor(gy / RH);
  return g.rooms.find(r => r.up && r.col === c && r.row === w && r.layer === layer);
};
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
export const needed = (g, r) => Math.min(0.66, 0.3 + 0.09 * above(g, r)) + (has(g, 's2') ? 0.12 : 0);

function settle(g, ev) {
  for (let again = true; again;) {
    again = false;
    for (const r of g.rooms) {
      if (!r.up) continue;
      const floating = r.faellt || (r.row > 0 && !g.rooms.some(o => o.up && o.layer === r.layer && o.col === r.col && o.row === r.row - 1));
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
  if (g.ort === 'titan' && !r.faellt && ++g.gefallen % 10 === 0) ev.push({ t: 'punkt', n: 1 });
  if (r.content) kill(g, r, ev, 9);
  if (r.faellt) return;                    // ein ganzes Bollwerk sackt in sich zusammen
  // Herabfallende Steine reißen Löcher in die Seitenwände der Nachbarn
  for (const o of g.rooms) {
    if (!o.up || o.layer !== r.layer || Math.abs(o.col - r.col) !== 1 || o.row > r.row) continue;
    const west = o.col < r.col, heavy = has(g, 's1');
    for (let i = 0; i < (heavy ? 9 : 2); i++) { const d = heavy ? Math.floor(chance(g) * 3) : 0; hurt(g, o, west ? RW - 1 - d : d, Math.floor(chance(g) * RH), heavy ? 2 : 1, ev); }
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
  g.glut = Math.min(1, g.glut + (has(g, 'p3') ? 2 : 1) / GLUT_BLOCKS / (g.ort === 'titan' ? 1.6 : 1));
  ev.push({ t: 'block', layer: r.layer, x: roomX(r) + x + 0.5, y: roomY(r) + y + 0.5, m: c.m });
  if (r.brace && !r.brace.seen && isBar(x, y)) { r.brace.seen = true; ev.push({ t: 'bewehrung', r }); }
}

function blast(g, layer, x, y, R, ev, power = 3) {
  if (has(g, 'p1')) R *= 1.2;
  for (const r of g.rooms) {
    if (!r.up || r.layer !== layer || Math.abs(roomX(r) + 4 - x) > R + 4 || Math.abs(roomY(r) + 3 - y) > R + 3) continue;
    for (let cy = 0; cy < RH; cy++) for (let cx = 0; cx < RW; cx++) {
      const d = Math.hypot(roomX(r) + cx + 0.5 - x, roomY(r) + cy + 0.5 - y);
      if (d < R) hurt(g, r, cx, cy, d < R * 0.75 ? power : 1, ev);
    }
  }
}

function kill(g, r, ev, dmg = 1) {
  const c = r.content, p = contentPos(r), titan = g.ort === 'titan';
  if (titan && c.kind === 'herz') {        // je Schuss höchstens eine Wunde; stürzt der Raum ein, flieht das Herz
    const falls = dmg >= 9;
    if (c.salve === g.salve && !falls) return;
    if (falls) dmg = c.salve === g.salve ? 0 : 1;
    c.salve = g.salve;
    const to = falls && c.hp > dmg && g.rooms.filter(o => o.up && !o.faellt && !o.content && o.teil === r.teil && o.wand !== 'tor').sort((a, b) => b.row - a.row || b.layer - a.layer)[0];
    if (to) { c.hp -= dmg; r.content = null; to.content = c; ev.push({ t: 'flucht', r: to, von: r, layer: to.layer, x: p.x, y: p.y }); return; }
    if (falls) dmg = 9;
  }
  c.hp -= dmg;
  ev.push({ t: c.hp > 0 ? 'angeschlagen' : c.kind, r, layer: r.layer, x: p.x, y: p.y });
  if (c.hp > 0) return;
  r.content = null;
  if (c.kind === 'pulver') explode(g, r.layer, p.x, p.y, ev);
  if (g.ort !== 'titan') return;
  if (c.kind === 'held') { ev.push({ t: 'punkt', n: 1 }); if (has(g, 'g2')) { g.max += 2; ev.push({ t: 'ernte' }); } }
  if (c.kind === 'herz') {
    ev.push({ t: 'punkt', n: 2 }, { t: 'bollwerk', teil: r.teil, r });
    for (const o of g.rooms) if (o.teil === r.teil) o.faellt = true;
  }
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
function breakPlate(r, ev) { r.plate = null; ev.push({ t: 'platte', r }); }

// ---- Ranken -------------------------------------------------------------
function plant(g, r, x, y, ev) {
  const at = [Math.floor(x - LEFT), Math.max(0, Math.floor(y))], n = has(g, 'w2') ? 6 : 3;
  g.ranken.push({ layer: r.layer, left: has(g, 'w1') ? 7 : 4, tips: Array.from({ length: n }, () => [...at]), weg: [at] });
  ev.push({ t: 'keim', layer: r.layer, x, y });
}
function grow(g, ev) {
  for (const v of g.ranken) {
    if (v.left <= 0) continue;
    v.left--;
    v.tips.forEach((tip, i) => {
      for (let s = 0; s < 2; s++) {
        const side = i % 2 ? 1 : -1, w = chance(g), to = w < 0.62 ? [side, 0] : w < 0.86 ? [0, 1] : w < 0.94 ? [0, -1] : [-side, 0];
        const x = tip[0] + to[0], y = tip[1] + to[1], r = roomAt(g, v.layer, x, y);
        if (!r) continue;
        tip[0] = x; tip[1] = y; v.weg.push([x, y]);
        if (r.brace && has(g, 'sw')) breakBrace(r, ev);
        const cx = x - r.col * RW, cy = y - r.row * RH;
        hurt(g, r, cx, cy, 2, ev); if (cy + 1 < RH) hurt(g, r, cx, cy + 1, 2, ev);
      }
    });
    ev.push({ t: 'wuchs', layer: v.layer });
  }
}
// Zwischen zwei Schüssen: Ranken wachsen, der Wind dreht
export function turn(g) {
  const ev = [];
  grow(g, ev);
  if (ev.length) { settle(g, ev); judge(g, ev); }
  nextWind(g);
  return ev;
}

// ---- Schuss -------------------------------------------------------------
export const known = (g, art) => art === 'kugel' || has(g, art);
export const ready = (g, art) => known(g, art) && !(g.cd[art] > 0);

export function fire(g, yaw, pitch, art = 'kugel') {   // gibt alle Geschosse dieses Schusses zurück
  if (!ready(g, art)) art = 'kugel';
  g.shots++; g.frei = false; g.salve = (g.salve || 0) + 1;
  for (const k in g.cd) if (g.cd[k] > 0) g.cd[k]--;
  const A = ARTEN[art]; if (A.cd) g.cd[art] = A.cd - (has(g, 'u3') ? 1 : 0);
  const make = (dy = 0, dp = 0, wait = 0) => {
    const s = TUNE.speed * A.tempo, d = direction(yaw + dy, pitch + dp);
    return { ...muzzle(yaw, pitch), art, glut: g.glut >= 1 && !dy && !wait, vx: s * d.x, vy: s * d.y, vz: s * d.z, t: 0, wait, hops: 0, done: false };
  };
  const b = [make()];
  if (art === 'kugel' && has(g, 'u1')) b.push(make(0, -0.05, 0.14));
  if ((art === 'lanze' && has(g, 'a3')) || (art === 'bombe' && has(g, 'up'))) b.push(make(-0.06), make(0.06));
  if (art === 'bombe' && b.length > 1) b.forEach(o => { o.klein = true; });
  if (art === 'schaedel') b[0].hops = has(g, 'g1') ? 4 : 2;
  g.fliegt = b.length;
  return b;
}
export function steer(b, dx, dy) {       // nur die Drohne lässt sich im Flug lenken
  if (b.art !== 'drohne' || b.done) return;
  const m = TUNE.speed * 0.42, c = v => Math.max(-m, Math.min(m, v));
  b.vx = c(b.vx + dx); b.vy = c(b.vy + dy);
}

// Bewegt ein Geschoss um dt, gibt Ereignisse zurück. b.done = vorbei.
export function step(g, b, dt) {
  const ev = [];
  if (b.done) return ev;
  if (b.wait > 0 && (b.wait -= dt) > 0) return ev;
  const A = ARTEN[b.art], n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n, end = LAYERS.at(-1).z + 22;
  const ax = windOf(g) * A.wind, ay = -TUNE.gravity * A.fall;    // gleichmäßig beschleunigte Bewegung: Wurfparabel
  for (let i = 0; i < n && !b.done; i++) {
    b.t += h;
    if (b.hop) { hop(g, b, h, ev); continue; }
    const oz = b.z;
    b.x += b.vx * h + ax * h * h / 2; b.y += b.vy * h + ay * h * h / 2; b.z += b.vz * h;
    b.vx += ax * h; b.vy += ay * h;
    LAYERS.forEach((L, li) => { if (!b.done && !b.hop && oz < L.z && b.z >= L.z) cross(g, b, li, ev); });
    if (b.done || b.hop) continue;
    const onRock = Math.abs(b.x) < CRAG.half;
    if (onRock && oz < CRAG.z && b.z >= CRAG.z && b.y < 0 && b.y > -CRAG.depth) { b.done = true; ev.push({ t: 'boden', x: b.x, y: b.y, z: CRAG.z }); }
    else if (onRock && b.z > CRAG.z && b.z < CRAG.back && b.y < 0.2) { b.done = true; ev.push({ t: 'boden', x: b.x, y: 0, z: b.z }); }
    else if (b.z > end || b.y < -20) { b.done = true; if (!b.traf) ev.push({ t: 'vorbei' }); }
  }
  if (b.done) {
    g.fliegt--;
    settle(g, ev);
    if (b.spent) g.glut = 0;               // Glutkugel lädt sich nicht selbst wieder auf
    // Ein wirkungsvoller Treffer kostet kein Pulver
    if (!g.frei && ev.some(e => (g.ort === 'titan' ? ['held', 'herz', 'angeschlagen', 'flucht', 'pulver'] : ['einsturz', 'pulver', 'held', 'angeschlagen']).includes(e.t))) { g.frei = true; g.shots--; ev.push({ t: 'geschenkt' }); }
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
const wound = (g, b) => (b.glut ? 2 : 1) * (has(g, 'g3') ? 2 : 1);

function cross(g, b, layer, ev) {
  const { x, y, art } = b, bite = has(g, 's3') ? 2 : 1;
  if (art === 'drohne' && layer === 0 && has(g, 'gu')) return;
  if (art === 'lanze') return pierce(g, b, layer, ev);
  const heavy = b.glut || art === 'bombe';
  const stop = t => { b.done = true; b.traf = true; b.z = LAYERS[layer].z; ev.push({ t, layer, x, y, art, glut: b.glut, heavy }); b.spent = b.glut; };

  let hit = touching(g, layer, x, y, covered);
  if (hit && !heavy) {
    const { r } = hit, lx = x - roomX(r), ly = y - roomY(r);
    const i = BOLTS.findIndex((o, k) => r.plate.bolts[k] && Math.hypot(o.x - lx, o.y - ly) < 1.15);
    if (i >= 0) r.plate.bolts[i] = false; else r.plate.hp -= bite;
    stop(i >= 0 ? 'bolzen' : 'abprall');
    if (r.plate.hp <= 0 || !r.plate.bolts.some(Boolean)) breakPlate(r, ev);
    return;
  }
  hit ||= touching(g, layer, x, y, (r, cx, cy) => cell(r, cx, cy).hp > 0);
  if (hit) {
    const { r } = hit; stop('treffer');
    if (heavy && r.plate) breakPlate(r, ev);
    if (b.glut && r.brace) breakBrace(r, ev);
    impact(g, b, r, layer, ev);
    return;
  }
  hit = touching(g, layer, x, y, (r, cx, cy) => r.brace && isBar(cx, cy));
  if (hit) {
    const { r } = hit;
    const weak = heavy || Math.hypot(x - roomX(r) - NODE.x, y - roomY(r) - NODE.y) < 1.3;
    r.brace.hp -= weak ? 4 : bite;
    stop(weak ? 'schwachstelle' : 'eisen');
    if (r.brace.hp <= 0) breakBrace(r, ev);
    if (art === 'kugel') blast(g, layer, x, y, 1.3, ev, 1); else impact(g, b, r, layer, ev);
    return;
  }
  const r = roomAt(g, layer, x - LEFT, y);
  if (r?.content) {
    const p = contentPos(r);
    if (Math.hypot(p.x - x, p.y - y) < p.r + BALL_R) { const d = wound(g, b); stop('innen'); kill(g, r, ev, d); if (art !== 'kugel') impact(g, b, r, layer, ev); }
  }
}

// Wirkung im Ziel, je nach Geschoss
function impact(g, b, r, layer, ev) {
  const { x, y, art } = b, k = b.glut ? 1.8 : 1, R = TUNE.blast;
  if (art === 'kugel') {
    blast(g, layer, x, y, R * k, ev);
    if (has(g, 'p2') && layer + 1 < LAYERS.length) blast(g, layer + 1, x, y, 2, ev);
  } else if (art === 'bombe') {
    const s = b.klein ? 0.8 : 1;
    for (const o of g.rooms) if (o.up && o.content && Math.abs(o.layer - layer) < 2) { const p = contentPos(o); if (Math.hypot(p.x - x, p.y - y) < 4.6 * s) kill(g, o, ev, wound(g, b)); }
    blast(g, layer, x, y, R * 1.75 * s * (b.glut ? 1.3 : 1), ev);
    if (layer + 1 < LAYERS.length) blast(g, layer + 1, x, y, 2.6 * s, ev);
  } else if (art === 'fels') {
    blast(g, layer, x, y, 2 * k, ev);
    const X = Math.floor(x - LEFT);
    for (let gy = Math.floor(y); gy >= Math.max(0, y - 20); gy--) for (let d = -2; d <= 2; d++) { const o = roomAt(g, layer, X + d, gy); if (o) hurt(g, o, X + d - o.col * RW, gy - o.row * RH, 2, ev); }
    ev.push({ t: 'schacht', layer, x, y });
  } else if (art === 'samen') {
    blast(g, layer, x, y, 1.5 * k, ev); plant(g, r, x, y, ev);
  } else if (art === 'drohne') {
    blast(g, layer, x, y, 2.6 * k, ev);
  } else if (art === 'schaedel') {
    blast(g, layer, x, y, 1.4 * k, ev);
    if (has(g, 'wg')) plant(g, r, x, y, ev);
    b.war = [r.id]; next(g, b, r);
  }
}
function pierce(g, b, layer, ev) {        // Lichtlanze: durch alle Ebenen
  const { x, y } = b, r = roomAt(g, layer, x - LEFT, y), last = layer === LAYERS.length - 1;
  if (!r) { if (last) { b.done = true; if (!b.traf) ev.push({ t: 'vorbei' }); } return; }
  const cx = Math.floor(x - LEFT) - r.col * RW, cy = Math.floor(y) - r.row * RH, hard = has(g, 'as');
  b.traf = true; b.spent = b.glut;
  if (covered(r, cx, cy) && !hard) { b.done = true; r.plate.hp -= has(g, 's3') ? 2 : 1; ev.push({ t: 'abprall', layer, x, y }); if (r.plate.hp <= 0) breakPlate(r, ev); return; }
  ev.push({ t: 'treffer', layer, x, y, art: 'lanze', glut: b.glut });
  if (hard) { if (r.plate) breakPlate(r, ev); if (r.brace) breakBrace(r, ev); }
  if (r.brace && Math.hypot(x - roomX(r) - NODE.x, y - roomY(r) - NODE.y) < 1.5) breakBrace(r, ev);
  if (r.content) { const p = contentPos(r); if (Math.hypot(p.x - x, p.y - y) < p.r + 0.7) kill(g, r, ev, wound(g, b)); }
  blast(g, layer, x, y, (has(g, 'pa') ? 2.7 : 1.7) * (b.glut ? 1.5 : 1), ev);
  if (last) b.done = true;
}
// Springschädel: sucht den nächsten Raum, Räume mit Inhalt zuerst
function next(g, b, from) {
  b.done = true; b.hop = null;
  if (b.hops-- <= 0) return;
  const far = o => Math.hypot(roomX(o) - roomX(from), roomY(o) - roomY(from)) + Math.abs(o.layer - from.layer) * 5;
  const near = (list, max) => list.filter(o => o.up && !b.war.includes(o.id) && far(o) < max).sort((p, q) => far(p) - far(q))[0];
  const to = near(g.rooms.filter(o => o.content), 30) || near(g.rooms, 12);
  if (!to) return;
  const p = contentPos(to);
  b.done = false; b.war.push(to.id); b.hop = { x: b.x, y: b.y, z: b.z, to: { x: p.x, y: p.y, z: LAYERS[to.layer].z }, id: to.id, k: 0 };
}
function hop(g, b, h, ev) {
  const o = b.hop; o.k = Math.min(1, o.k + h / 0.38);
  for (const a of ['x', 'y', 'z']) b[a] = o[a] + (o.to[a] - o[a]) * o.k;
  b.y += 18 * o.k * (1 - o.k);
  if (o.k < 1) return;
  const r = g.rooms.find(q => q.id === o.id);
  ev.push({ t: 'treffer', layer: r.layer, x: b.x, y: b.y, art: 'schaedel' });
  if (r.content) kill(g, r, ev, wound(g, b));
  blast(g, r.layer, b.x, b.y, 1.9, ev);
  next(g, b, r);
}

export const heroesLeft = g => g.rooms.filter(r => r.up && r.content?.kind === 'held').length;
export const heartLeft = g => g.rooms.reduce((n, r) => n + (r.up && r.content?.kind === 'herz' ? r.content.hp : 0), 0);

function judge(g, ev) {
  if (g.over) return;
  if (!heartLeft(g)) g.over = 'herz';
  else if (!heroesLeft(g)) g.over = 'helden';
  else if (g.shots >= g.max && g.fliegt <= 0) g.over = 'verloren';
  if (g.over) ev.push({ t: 'ende', how: g.over });
}

// Anteil der Mauer, der noch steht
export const intact = g => g.rooms.reduce((n, r) => n + (r.up ? r.cells.filter(c => c.hp > 0).length : 0), 0) / (g.rooms.length * RW * RH);

// Ort nach t Sekunden; wind = Anteil des Windes, der eingerechnet wird
export function place(g, yaw, pitch, art, t, wind = 0) {
  const A = ARTEN[art], d = direction(yaw, pitch), m = muzzle(yaw, pitch), v = TUNE.speed * A.tempo;
  return { x: m.x + v * d.x * t + windOf(g) * A.wind * wind * t * t / 2, y: m.y + v * d.y * t - TUNE.gravity * A.fall * t * t / 2, z: m.z + v * d.z * t };
}
// Wo der Schuss einschlägt: Fall ist eingerechnet, Wind nur mit der Sternenbahn
export function aimPoint(g, yaw, pitch, art = 'kugel') {
  const v = TUNE.speed * ARTEN[art].tempo * direction(yaw, pitch).z, z0 = muzzle(yaw, pitch).z, w = has(g, 'a1') ? 1 : 0;
  let p;
  for (let layer = 0; layer < LAYERS.length; layer++) {
    const t = (LAYERS[layer].z - z0) / v;
    p = { layer, t, ...place(g, yaw, pitch, art, t, w) };
    const r = roomAt(g, layer, p.x - LEFT, p.y);
    if (r && (r.content || touching(g, layer, p.x, p.y, (o, x, y) => cell(o, x, y).hp > 0 || (o.brace && isBar(x, y))))) break;
  }
  return p;
}

// Richtung, mit der das Geschoss (x, y) auf Ebene layer trifft (für Tests)
export function solve(g, layer, x, y, art = 'kugel') {
  let yaw = 0, pitch = 0.1;
  for (let i = 0; i < 60; i++) {
    const t = (LAYERS[layer].z - muzzle(yaw, pitch).z) / (TUNE.speed * ARTEN[art].tempo * direction(yaw, pitch).z), p = place(g, yaw, pitch, art, t, 1);
    yaw += (x - p.x) / 75; pitch += (y - p.y) / 75;
  }
  return { yaw, pitch };
}
