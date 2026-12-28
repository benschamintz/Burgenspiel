// Spiellogik: Burg, Flugbahn, Zerstörung, Statik, Geschosse. Kein DOM, keine Grafik.
// Einheit = 1 Mauerblock. x nach rechts, y nach oben, z vom Spieler weg.
import { ARTEN } from './skills.js';

export const RW = 8, RH = 6, D = 5;     // Rasterfeld in Blöcken: Breite, Höhe, Raumtiefe
export const FOCAL = 320, BALL_R = 0.5;
export const GLUT_BLOCKS = 45;          // so viele Blöcke laden eine Glutkugel

// ---- Schauplätze --------------------------------------------------------
// px = Blockgröße je Ebene auf dem Bildschirm (ganzzahlig), z folgt daraus. crag = Felskrone unter der Burg.
export const ORTE = {
  // physik: Pulver wird geladen, Wind weht je Höhe anders, Türme kippen. Erprobung, bevor die Titanenburg folgt.
  mark: { name: 'Grenzmark', physik: true, cols: 5, rows: 5, px: [7, 6, 5], shots: 18, least: 12, pan: 0.75, tilt: 90, hor: 0.52, top: 20,
    limit: { yaw: 0.6, pitchMin: -0.06, pitchMax: 0.98 }, crag: { z: 43, half: 24, depth: 18, back: 70 },
    tune: { speed: 62, gravity: 20, wind: 11, blast: 2.9 } },
  titan: { name: 'Titanenburg', cols: 11, rows: 10, px: [7, 6, 5], shots: 34, least: 28, pan: 0.85, tilt: 120, hor: 0.55, top: 27,
    limit: { yaw: 0.92, pitchMin: -0.06, pitchMax: 0.98 }, crag: { z: 43, half: 48, depth: 18, back: 70 },
    tune: { speed: 58, gravity: 20, wind: 11, blast: 2.9 } },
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

// Ein Raum ist w × h Rasterfelder groß und hat vier Wände: cells = Vorderwand, back = Rückwand, dazu links und rechts
// Seitenwände (g.seiten), die er sich mit dem Nachbarraum teilt.
// Wandarten: fenster, tor, rose (Rosette), schlitz (zwei schmale Lanzetten), blind (zugemauert), saal, dom, bruecke
const DECK = (x, y, W) => y > 2 || (y === 2 && (x < 3 || x > W - 4)) || (y === 1 && (x < 1 || x > W - 2));
const GLAS = {
  fenster: (x, y) => (x === 3 || x === 4) && y >= 2 && y <= 4,
  schlitz: (x, y) => (x === 2 || x === 5) && y >= 2 && y <= 4,
  saal: (x, y, W, H) => x > 1 && x < W - 2 && x % 4 % 3 === 0 && y >= 2 && y < H - 2,
  dom: (x, y, W, H) => (Math.abs(x + 0.5 - W / 2) < 4 ? Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2) < 3.6 : GLAS.saal(x, y, W, H)),
};
function makeRoom(layer, col, row, wand = 'fenster', spire = null, w = 1, h = 1) {
  const W = w * RW, H = h * RH, cells = [], back = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const m = wand === 'tor' ? (x > 0 && x < 7 && y < 5 ? 'holz' : 'stein') : wand === 'bruecke' && !DECK(x, y, W) ? 'leer' : GLAS[wand]?.(x, y, W, H) ? 'glas' : 'stein';
    cells.push({ m, hp: HP[m] || 0 }); back.push(m === 'leer' ? 0 : 2);
  }
  return { id: COLS > 9 ? `${layer}.${col}.${row}` : `${layer}${col}${row}`, layer, col, row, w, h, W, H, wand, cells, back, up: true, content: null, brace: null, plate: null, spire, teil: 0, voll: 0 };
}

export function newGame(seed, level = 0, ort = 'mark', skills = {}) {   // level = bisherige Siege in Folge
  use(ort);
  const rand = rng(seed), pick = list => list[Math.floor(rand() * list.length)];
  const g = { v: 3, seed, level, ort, skills, max: Math.max(ORT.least, ORT.shots - level * 2), koerper: [], rooms: ort === 'mark' ? mark(rand, pick, level) : titan(rand, pick, level), seiten: {},
    shots: 0, wind: 0, glut: 0, over: null, fliegt: 0, frei: false, cd: {}, ranken: [], gefallen: 0, roll: Math.floor(rand() * 1e9) };
  for (const r of g.rooms) if (r.wand !== 'bruecke') for (const k of kanten(r)) g.seiten[k] ??= Array(D * RH).fill(2);
  for (const r of g.rooms) r.voll = carrying(g, r);
  if (has(g, 'w3')) g.max += 5;
  g.helden = heroesLeft(g); g.herzen = heartLeft(g);
  nextWind(g);
  return g;
}
// Schlüssel der Seitenwände: je Stockwerk eine links und eine rechts
const kante = (layer, col, row) => `${layer}|${col}|${row}`;
const kanten = r => Array.from({ length: r.h * 2 }, (_, i) => kante(r.layer, r.col + (i % 2) * r.w, r.row + (i >> 1)));
const brace = () => ({ hp: 3, seen: false }), plate = () => ({ hp: 3, bolts: [true, true] });

// Grenzmark: Türme neben Mauern und einem Saal, damit etwas zum Umwerfen und zum Draufwerfen da ist
const MARK = [
  ['T...T', 'T...T', 'TMOMT'],
  ['.T...', '.TBBT', '.THHT', 'MTHHT'],
  ['..T..', '..T..', '..T..', '.MTT.', '.MTT.'],
];
function mark(rand, pick, level) {
  const rooms = bauplan(MARK, rand, () => 0);
  for (const r of rooms) if (r.spire) r.spire = r.layer === 2 && r.col === 2 ? [16, 3] : r.layer === 0 ? [9, 2.7] : [11, 2.8];
  const at = id => rooms.find(r => r.id === id), put = (id, kind, hp) => { at(id).content = { kind, hp }; };
  const heart = pick(['222', '223', '112']); put(heart, 'herz', 3); at(heart).cells = makeRoom(0, 0, 0).cells; at(heart).wand = 'fenster';
  put(pick(['001', '041']), 'held', 1); put(pick(['120', '142']), 'held', 1); put(pick(['210', '230'].filter(id => at(id))), 'held', 1);
  put('030', 'pulver', 1); at('030').plate = plate();
  // Bewehrungen im Fuß der Türme: anfangs zwei, je Sieg eine mehr (höchstens fünf)
  const spots = ['000', '040', '110', '140', '220', '221'];
  for (let i = 0; i < Math.min(5, 1 + level); i++) { const id = pick(spots); spots.splice(spots.indexOf(id), 1); at(id).brace = brace(); }
  at(heart).brace ??= brace();
  return rooms;
}

// Titanenburg: rund hundert Räume in drei Bollwerken (Westwerk, Hochburg, Ostwerk), jedes mit eigenem Herz
const teilOf = r => { const c = r.col + r.w / 2; return c < 4 ? 0 : c > 7 ? 2 : 1; };
// Grundrisse von oben nach unten, je Zeichen ein Rasterfeld. T Turm, M Mauer, O Tor, B Brücke; gleiche Buchstaben H J K P = ein Saal.
// Kleinbuchstaben stehen nur manchmal.
const PLAN = [
  ['t.........t', 'T.HH.M.JJ.T', 'TMHHMOMJJMT'],
  ['.t.......t.', '.TBBT.TBBT.', '.T..T.T..T.', '.TMMKKKMMT.', 'MTMMKKKMMTM', 'MTMMMMMMMTM'],
  ['.....T.....', '.....T.....', '...t.T.t...', '...TBTBT...', '...T.T.T...', '..mT.T.Tm..', '.MMTPPPTMM.', '.MMTPPPTMM.', '.MMTMMMTMM.', '.MMTMMMTMM.'],
];
function bauplan(plaene, rand, teil) {
  const rooms = [];
  plaene.forEach((plan, l) => {
    const n = plan.length, seen = new Set(), at = (c, r) => plan[n - 1 - r]?.[c] ?? '.';
    for (let c = 0; c < COLS; c++) for (let r = 0; r < n; r++) {
      const q = at(c, r); if (q === '.' || seen.has(c + ',' + r)) continue;
      if (q >= 'a' && rand() < 0.4) continue;
      let w = 1, h = 1;
      if ('HJKPB'.includes(q)) { while (at(c + w, r) === q) w++; while (at(c, r + h) === q) h++; }
      for (let i = 0; i < w * h; i++) seen.add((c + i % w) + ',' + (r + Math.floor(i / w)));
      const wand = q === 'O' ? 'tor' : q === 'B' ? 'bruecke' : q === 'K' ? 'dom' : w > 1 ? 'saal' : ['fenster', 'schlitz', 'blind', 'fenster', 'schlitz'][Math.floor(rand() * 5)];
      const room = makeRoom(l, c, r, wand, null, w, h); room.turm = q === 'T' || q === 't'; room.teil = teil(room); rooms.push(room);
    }
  });
  for (const r of rooms) if (r.turm && !rooms.some(o => o.layer === r.layer && o.col === r.col && o.row === r.row + 1)) r.spire = l3(r);
  return rooms;
}
function titan(rand, pick, level) {
  const rooms = bauplan(PLAN, rand, teilOf);
  const seen = (r, luft = 0) => !rooms.some(o => o.layer < r.layer && o.col < r.col + r.w && o.col + o.w > r.col && o.row < r.row + r.h && o.row + o.h + luft > r.row);   // von vorn zu sehen
  const klar = list => { const k = list.filter(r => seen(r, 1)); return k.length ? k : list; };       // am liebsten ganz frei über den Zinnen davor
  const free = f => rooms.filter(r => !r.content && !['tor', 'bruecke'].includes(r.wand) && f(r));
  const put = (r, kind, hp) => { r.content = { kind, hp }; return r; };
  for (let t = 0; t < 3; t++) {
    const h = pick(klar(free(r => r.teil === t && seen(r) && r.w === 1 && (t === 1 ? r.layer === 2 && r.row > 3 && r.row < 9 : r.layer === 1 && r.row > 0))));
    put(h, 'herz', 4); h.brace = brace(); if (h.wand !== 'fenster') { h.wand = 'fenster'; h.cells = makeRoom(h.layer, h.col, h.row).cells; }
    if (level > t) h.plate = plate();
    for (let i = 0; i < 2 + (t === 1 ? 1 : 0); i++) put(pick(free(r => r.teil === t && seen(r) && (i ? r.layer > 0 : r.layer === 0))), 'held', 1);
    const p = put(pick(free(r => r.teil === t && r.layer < 2 && r.row === 0 && r.w === 1)), 'pulver', 1); if (seen(p)) p.plate = plate();
  }
  // Verteidigungsanlagen: Geschütze feuern zurück, der Runenschild fängt Kugeln ab, die Werkstatt flickt
  for (let i = 0; i < 2 + Math.min(2, level >> 1); i++) put(pick(klar(free(r => seen(r) && r.w === 1 && r.layer < 2 && r.teil === (i % 2) * 2))), 'geschuetz', 1).content.t = 3 + i * 2;
  for (const t of level > 1 ? [1, 0, 2] : [1]) put(pick(klar(free(r => r.teil === t && seen(r) && r.w === 1 && r.layer === (t === 1 ? 2 : 1)))), 'schild', 1).content.kraft = 2;
  for (let i = 0; i < 1 + (level > 2 ? 1 : 0); i++) put(pick(klar(free(r => seen(r) && r.w === 1 && r.layer > 0))), 'werkstatt', 1);
  for (let i = 0; i < Math.min(12, 5 + level * 2); i++) pick(rooms.filter(r => !r.brace && r.row < 3 && r.w === 1 && r.wand !== 'tor')).brace = brace();
  return rooms;
}
const l3 = r => (r.col === 5 ? [25, 3.5] : r.layer === 2 ? [16, 3] : r.layer === 0 ? [9, 2.7] : r.col === 1 || r.col === 9 ? [13, 2.9] : [9, 2.5]);

function chance(g) {               // Zufall, der im Spielstand steckt
  g.roll = (g.roll + 0x9e3779b9) >>> 0;
  return rng(g.roll)();
}
export const has = (g, id) => !!g.skills?.[id];
export function nextWind(g) {
  const w = g.wind * 0.4 + (chance(g) * 2 - 1) * 0.9;
  g.wind = Math.max(-1, Math.min(1, w));
  if (ORT.physik) {                        // vier Luftschichten, oben meist kräftiger; die untere treibt Rauch und Asche
    const alt = g.winde || [0, 0, 0, 0]; g.winde = alt.map((v, i) => Math.max(-1, Math.min(1, v * 0.35 + (i ? g.wind * 0.35 : 0) + (chance(g) * 2 - 1) * (0.55 + i * 0.15)))); g.wind = g.winde[0];
  }
}
export const SCHICHT = 10;                 // Höhe einer Luftschicht in Blöcken
export const windBei = (g, y) => {         // −1…1, zwischen den Schichten fließend
  if (!g.winde) return g.wind;
  const k = Math.max(0, Math.min(g.winde.length - 1, y / SCHICHT)), i = Math.min(g.winde.length - 2, Math.floor(k));
  return g.winde[i] + (g.winde[i + 1] - g.winde[i]) * (k - i);
};
export const windOf = (g, y = 0) => windBei(g, y) * TUNE.wind * (has(g, 'u2') ? 0.5 : 1);

export const deckt = (r, c, w) => r.up && c >= r.col && c < r.col + r.w && w >= r.row && w < r.row + r.h;
export const roomAt = (g, layer, gx, gy) => {
  const c = Math.floor(gx / RW), w = Math.floor(gy / RH);
  return g.rooms.find(r => r.layer === layer && deckt(r, c, w));
};
export const cell = (r, x, y) => r.cells[y * r.W + x];
export const roomX = r => LEFT + r.col * RW;
export const roomY = r => r.row * RH;
export const mid = r => ({ x: roomX(r) + r.W / 2, y: roomY(r) + r.H / 2 });
export const contentPos = r => ({ ...gekippt(r.k, roomX(r) + r.W / 2, roomY(r) + (r.content?.kind === 'herz' ? 2.8 : 1.6)), r: 1.5 });
export function gekippt(k, x, y) {        // wo ein Punkt eines kippenden Turms gerade ist
  if (!k) return { x, y };
  const a = k.s * k.th, c = Math.cos(a), n = Math.sin(a), X = x - k.px, Y = y - k.py;
  return { x: k.px + X * c + Y * n, y: k.py - X * n + Y * c };
}
export const TIEF = D / 2;                // so weit hinter der Vorderwand steht der Inhalt

// ---- Statik -------------------------------------------------------------
// Alle vier Wände tragen. Eine Mauerspalte trägt, solange darin keine zwei Blöcke übereinander fehlen (Glas trägt nicht).
function spalten(n, h, fest) {
  let sum = 0;
  for (let x = 0; x < n; x++) { let gap = 0, ok = true; for (let y = 0; y < h; y++) { gap = fest(x, y) ? 0 : gap + 1; if (gap >= 2) ok = false; } if (ok) sum++; }
  return sum;
}
export function carrying(g, r) {
  if (r.wand === 'bruecke') { let n = 0; for (let x = 0; x < r.W; x++) for (const f of [y => cell(r, x, y).hp, y => r.back[y * r.W + x]]) if (f(3) > 0 || f(4) > 0) n++; return n; }
  let n = spalten(r.W, r.H, (x, y) => cell(r, x, y).hp > 0 && cell(r, x, y).m !== 'glas') + spalten(r.W, r.H, (x, y) => r.back[y * r.W + x] > 0);
  for (const c of [r.col, r.col + r.w]) n += spalten(D, r.H, (d, y) => g.seiten[kante(r.layer, c, r.row + Math.floor(y / RH))][(y % RH) * D + d] > 0);
  return n;
}
const above = (g, r) => g.rooms.filter(o => o.up && o.layer === r.layer && o.col < r.col + r.w && o.col + o.w > r.col && o.row > r.row).length;
export const strength = (g, r) => carrying(g, r) / r.voll * (ORT.physik ? 1 - 0.7 * Math.abs(neigung(g, r)) : 1);   // schiefe Last trägt schlechter
export const needed = (g, r) => (r.wand === 'bruecke' ? 0.8 : Math.min(0.62, (g.ort === 'titan' ? 0.45 : 0.5) + 0.03 * above(g, r)) + (r.w > 1 ? 0.04 : 0) - (ORT.physik && r.row === 0 ? 0.08 : 0)) + (has(g, 's2') ? 0.08 : 0);

const neben = (g, r, west) => g.rooms.find(o => o.layer === r.layer && deckt(o, west ? r.col - 1 : r.col + r.w, r.row));
const unten = (g, r) => { let n = 0; for (let c = r.col; c < r.col + r.w; c++) if (r.row === 0 || g.rooms.some(o => o.layer === r.layer && deckt(o, c, r.row - 1))) n++; return n; };
// Ohne Boden darunter hält ein Raum nur noch zwischen zwei Nachbarn, die selbst stehen. Brücken hängen immer so.
function haltlos(g, r) {
  if (r.faellt) return true;
  if (r.wand !== 'bruecke' && unten(g, r) >= r.w / 2) return false;
  const a = neben(g, r, true), b = neben(g, r, false);
  return !(a && b && (r.wand === 'bruecke' || (r.w === 1 && unten(g, a) && unten(g, b))));
}
function settle(g, ev) {
  for (let again = true; again;) {
    again = false;
    for (const r of g.rooms) {
      if (!r.up) continue;
      const floating = haltlos(g, r), weak = strength(g, r) < needed(g, r);
      if (weak && r.brace && !floating) {
        if (!r.brace.holds) { r.brace.holds = true; ev.push({ t: 'haelt', r }); }
        continue;
      }
      if (weak || floating) { ORT.physik ? stuerze(g, r, ev) : collapse(g, r, ev); again = true; }
    }
  }
}

// ---- Kippende Türme -----------------------------------------------------
// Wohin sich ein Raum neigt: −1 links … 1 rechts. Er fällt zu der Seite, auf der die Mauern fehlen.
export function neigung(g, r) {
  if (r.wand === 'bruecke') return 0;
  let sum = 0, n = 0; const da = (x, ok) => { if (ok) { sum += x; n++; } };
  const steht = (h, fest) => { let gap = 0; for (let y = 0; y < h; y++) if ((gap = fest(y) ? 0 : gap + 1) > 1) return false; return true; };
  for (let x = 0; x < r.W; x++) { const X = (x + 0.5) / r.W * 2 - 1; da(X, steht(r.H, y => cell(r, x, y).hp > 0 && cell(r, x, y).m !== 'glas')); da(X, steht(r.H, y => r.back[y * r.W + x] > 0)); }
  for (const [c, X] of [[r.col, -1], [r.col + r.w, 1]]) for (let d = 0; d < D; d++) da(X, steht(r.H, y => g.seiten[kante(r.layer, c, r.row + Math.floor(y / RH))][(y % RH) * D + d] > 0));
  return n ? -sum / n : 0;
}
// Alles, was ohne r keinen Halt mehr hat
function last(g, r) {
  const teile = [r]; r.up = false;
  for (let again = true; again;) { again = false; for (const o of g.rooms) if (o.up && o.layer === r.layer && o.row > r.row && o.wand !== 'bruecke' && haltlos(g, o)) { o.up = false; teile.push(o); again = true; } }
  for (const o of teile) o.up = true;
  return teile;
}
export const KIPP = 0.1;                   // ab dieser Neigung kippt der Turm, sonst sackt er in sich zusammen
export function sturz(g, r) {              // Vorhersage: was kippt wohin, was bricht nur ein?
  const teile = last(g, r), n = neigung(g, r), s = n > 0 ? 1 : -1, x0 = Math.min(...teile.map(roomX)), x1 = Math.max(...teile.map(o => roomX(o) + o.W));
  if (Math.abs(n) < KIPP) return { oben: [], teile };
  // Auf der Fallseite stützt ein Nachbar: Gekippt wird erst über seinem Dach
  let b = r.row; const c = s > 0 ? Math.round((x1 - LEFT) / RW) : Math.round((x0 - LEFT) / RW) - 1;
  for (let o; (o = g.rooms.find(q => q.layer === r.layer && q.wand !== 'bruecke' && !teile.includes(q) && deckt(q, c, b)));) b = o.row + o.h;
  const oben = teile.filter(o => o.row >= b); if (!oben.length) return { oben, teile };
  const top = Math.max(...oben.map(o => roomY(o) + o.H)), H = top - b * RH + Math.max(0, ...oben.map(o => (roomY(o) + o.H === top && o.spire?.[0]) || 0));
  if (H < (x1 - x0) * 1.3) return { oben: [], teile };
  return { oben, teile, s, n, k: { layer: r.layer, ids: oben.map(o => o.id), s, px: s > 0 ? x1 : x0, py: b * RH, x0, x1, H, m: oben.reduce((q, o) => q + o.w * o.h, 0), th: 0, om: 0.12 + Math.abs(n) * 0.5, n: 0, t: 0 } };
}
function stuerze(g, r, ev) {
  const { oben, teile, k } = sturz(g, r);
  for (const o of teile) if (!oben.includes(o)) collapse(g, o, ev);
  if (!oben.length) return;
  for (const o of oben) { o.up = false; o.k = k; o.brace = o.plate = null; }
  g.koerper.push(k); g.gekippt = (g.gekippt || 0) + 1; ev.push({ t: 'kippt', k, layer: k.layer });
}
// Ein Turm dreht sich um seine Fußkante wie ein gefällter Baum. Was er trifft, bekommt seine Wucht ab.
export function tick(g, dt) {
  const ev = []; if (!g.koerper.length) return ev;
  const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
  for (let i = 0; i < n; i++) for (const k of [...g.koerper]) {
    k.t += h; k.om += 1.5 * TUNE.gravity / k.H * Math.sin(k.th + 0.05) * h; k.th += k.om * h;
    const hit = new Map(); let boden = false;
    for (let d = 2; d <= k.H; d += 0.5) {
      const x = k.px + k.s * (d * Math.sin(k.th) + 0.05), y = k.py + d * Math.cos(k.th), r = roomAt(g, k.layer, x - LEFT, y);
      if (r) hit.set(r, [...(hit.get(r) || []), { x, y, d }]); else if (y < 0.2 && Math.abs(x) < CRAG.half) boden = true;
    }
    let bricht = false;
    for (const [r, p] of hit) {
      const v = k.om * p.reduce((q, o) => q + o.d, 0) / p.length, R = Math.min(7, 1.6 + 0.16 * v * Math.sqrt(k.m));
      for (const o of p.filter((_, j) => j % 8 === 0)) wucht(g, r, o.x, o.y, R, ev);
      const m = p[p.length >> 1]; ev.push({ t: 'schlag', layer: k.layer, x: m.x, y: m.y, R, v });
      if (r.wand === 'bruecke') r.faellt = true;
      if (r.brace && R > 4) breakBrace(r, ev); if (r.plate && R > 3) breakPlate(r, ev);
    }
    if (hit.size) { settle(g, ev); k.n++; bricht = k.n > 6 || [...hit.keys()].some(r => r.up); k.om *= 0.6; }
    if (bricht || boden || k.th > 2.3) zerschelle(g, k, ev, boden);
  }
  if (!g.koerper.length) judge(g, ev);
  return ev;
}
function wucht(g, r, x, y, R, ev) {        // stumpfer Schlag durch die ganze Raumtiefe
  for (let cy = 0; cy < r.H; cy++) for (let cx = 0; cx < r.W; cx++) { const d = Math.hypot(roomX(r) + cx + 0.5 - x, roomY(r) + cy + 0.5 - y); if (d < R) { hurt(g, r, cx, cy, d < R * 0.7 ? 3 : 1, ev); hurtBack(g, r, cx, cy, d < R * 0.7 ? 3 : 1, ev); } }
  if (r.wand !== 'bruecke') for (const c of [r.col, r.col + r.w]) for (let w = r.row; w < r.row + r.h; w++) for (let cy = 0; cy < RH; cy++) if (Math.hypot(LEFT + c * RW - x, w * RH + cy + 0.5 - y) < R) for (let d = 0; d < D; d++) hurtSide(g, r.layer, c, w, d, cy, 3, ev);
}
function zerschelle(g, k, ev, boden) {
  g.koerper.splice(g.koerper.indexOf(k), 1);
  const rs = g.rooms.filter(r => r.k === k);
  ev.push({ t: 'zerschellt', layer: k.layer, k: { ...k }, ids: k.ids, boden });
  for (const r of rs) { g.gefallen++; if (r.content) kill(g, r, ev, 99); }
  for (const r of rs) delete r.k;
}

function collapse(g, r, ev) {
  ev.push({ t: 'einsturz', r });
  r.up = false;
  r.brace = r.plate = null;
  if (g.ort === 'titan' && !r.faellt && ++g.gefallen % 10 === 0) ev.push({ t: 'punkt', n: 1 });
  if (r.content) kill(g, r, ev, 99);
  // Herabfallende Steine beschädigen die gemeinsamen Seitenwände
  const heavy = has(g, 's1');
  for (const k of r.wand === 'bruecke' ? [] : kanten(r)) for (let i = 0; i < (heavy ? 12 : 3); i++) { const q = Math.floor(chance(g) * D * RH), w = g.seiten[k]; w[q] -= heavy ? 2 : 1; }
}

// ---- Schaden ------------------------------------------------------------
const covered = (r, x, y) =>
  r.plate && x >= PLATE.x && x < PLATE.x + PLATE.w && y >= PLATE.y && y < PLATE.y + PLATE.h;
const gluehe = g => { g.glut = Math.min(1, g.glut + (has(g, 'p3') ? 2 : 1) / GLUT_BLOCKS / (g.ort === 'titan' ? 2.2 : 1.3)); };

function hurt(g, r, x, y, dmg, ev) {       // Vorderwand
  const c = cell(r, x, y);
  if (c.hp <= 0 || covered(r, x, y)) return;
  c.hp -= dmg;
  if (c.hp > 0) return;
  gluehe(g);
  ev.push({ t: 'block', layer: r.layer, x: roomX(r) + x + 0.5, y: roomY(r) + y + 0.5, m: c.m, tief: 0 });
  if (r.brace && !r.brace.seen && isBar(x, y)) { r.brace.seen = true; ev.push({ t: 'bewehrung', r }); }
}
function hurtBack(g, r, x, y, dmg, ev) {
  const i = y * r.W + x; if (!(r.back[i] > 0)) return;
  r.back[i] -= dmg; if (r.back[i] > 0) return;
  gluehe(g); ev.push({ t: 'block', layer: r.layer, x: roomX(r) + x + 0.5, y: roomY(r) + y + 0.5, m: 'stein', tief: D });
}
function hurtSide(g, layer, col, row, d, y, dmg, ev) {
  const w = g.seiten[kante(layer, col, row)], i = y * D + d; if (!w || !(w[i] > 0)) return;
  w[i] -= dmg; if (w[i] > 0) return;
  gluehe(g); ev.push({ t: 'block', layer, x: LEFT + col * RW, y: row * RH + y + 0.5, m: 'stein', tief: d + 0.5 });
}

// Räumliche Druckwelle: tief = Abstand hinter der Vorderwand. Trifft Vorder-, Rück- und Seitenwände.
function blast(g, layer, x, y, R, ev, power = 3, tief = 0) {
  if (has(g, 'p1')) R *= 1.2;
  const p = d => (d < R * 0.75 ? power : 1), done = new Set();
  for (const r of g.rooms) {
    if (!r.up || r.layer !== layer) continue;
    const X = roomX(r), Y = roomY(r); if (x < X - R || x > X + r.W + R || y < Y - R || y > Y + r.H + R) continue;
    for (let cy = 0; cy < r.H; cy++) for (let cx = 0; cx < r.W; cx++) {
      const a = X + cx + 0.5 - x, b = Y + cy + 0.5 - y; if (Math.abs(a) > R || Math.abs(b) > R) continue;
      const f = Math.hypot(a, b, tief), k = Math.hypot(a, b, D - tief);
      if (f < R) hurt(g, r, cx, cy, p(f), ev);
      if (k < R) hurtBack(g, r, cx, cy, p(k), ev);
    }
    if (r.wand === 'bruecke') continue;
    for (const c of [r.col, r.col + r.w]) for (let w = r.row; w < r.row + r.h; w++) {
      const key = c + '|' + w; if (done.has(key)) continue; done.add(key);
      for (let cy = 0; cy < RH; cy++) for (let d = 0; d < D; d++) { const q = Math.hypot(LEFT + c * RW - x, w * RH + cy + 0.5 - y, d + 0.5 - tief); if (q < R) hurtSide(g, layer, c, w, d, cy, p(q), ev); }
    }
  }
}
// Alles Lebendige und Empfindliche im Umkreis
function wounds(g, layer, x, y, tief, R, dmg, ev) {
  for (const o of g.rooms) if (o.up && o.content && o.layer === layer) { const p = contentPos(o); if (Math.hypot(p.x - x, p.y - y, TIEF - tief) < R + 0.8) kill(g, o, ev, dmg); }
}

export const MODULE = ['geschuetz', 'schild', 'werkstatt'];
function kill(g, r, ev, dmg = 1) {
  const c = r.content, p = contentPos(r), titan = g.ort === 'titan';
  if (!c) return;
  if (titan && c.kind === 'herz' && dmg < 9) {        // geschützt, bis die Vorderwand offen ist; je Schuss höchstens eine Wunde
    if (bresche(r) < 3) return;
    if (c.salve === g.salve) return;
    c.salve = g.salve;
  }
  c.hp -= dmg;
  ev.push({ t: c.hp > 0 ? 'angeschlagen' : MODULE.includes(c.kind) ? 'anlage' : c.kind, kind: c.kind, r, layer: r.layer, x: p.x, y: p.y });
  if (c.hp > 0) return;
  r.content = null;
  if (c.kind === 'pulver') explode(g, r.layer, p.x, p.y, ev);
  if (!titan) return;
  if (c.kind === 'held') { ev.push({ t: 'punkt', n: 1 }); if (has(g, 'g2')) { g.max += 2; ev.push({ t: 'ernte' }); } }
  if (MODULE.includes(c.kind)) ev.push({ t: 'punkt', n: 1 });
  if (c.kind === 'herz') {                 // der Turm des Herzens fällt, das übrige Bollwerk wird erschüttert
    ev.push({ t: 'punkt', n: 2 }, { t: 'bollwerk', teil: r.teil, r });
    for (const o of g.rooms) if (o.up && o.teil === r.teil) {
      if (o.layer === r.layer && o.w === 1 && Math.abs(o.col - r.col) <= (o.row >= r.row ? 1 : 0)) o.faellt = true;
      else for (let i = 0; i < 10 * o.w * o.h; i++) { const q = chance(g); if (q < 0.5) hurt(g, o, Math.floor(q * 2 * o.W), Math.floor(chance(g) * o.H), 2, ev); else hurtBack(g, o, Math.floor((q - 0.5) * 2 * o.W), Math.floor(chance(g) * o.H), 2, ev); }
    }
  }
}

function explode(g, layer, x, y, ev) {     // Pulverlager
  for (const r of g.rooms) if (r.up && r.layer === layer && Math.hypot(mid(r).x - x, mid(r).y - y) < 5) { r.plate = null; if (r.brace) breakBrace(r, ev); }
  wounds(g, layer, x, y, TIEF, 7, 1, ev);
  blast(g, layer, x, y, 5.4, ev, 3, TIEF);
  if (layer + 1 < LAYERS.length) blast(g, layer + 1, x, y, 3, ev);
  if (layer > 0) blast(g, layer - 1, x, y, 3, ev, 3, D);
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
        hurt(g, r, cx, cy, 2, ev); hurtBack(g, r, cx, cy, 2, ev); if (cy + 1 < r.H) { hurt(g, r, cx, cy + 1, 2, ev); hurtBack(g, r, cx, cy + 1, 2, ev); }
      }
    });
    ev.push({ t: 'wuchs', layer: v.layer });
  }
}
// Angeschlagen: die Vorderwand hat eine Bresche, der Raum steht aber noch
export const bresche = r => r.cells.filter(c => c.m !== 'leer' && c.hp <= 0).length;
const angeschlagen = (g, r) => bresche(r) >= 5 || strength(g, r) < 0.8;
// Herzen fliehen aus angeschlagenen Räumen in einen Nachbarraum derselben Ebene, höchstens zweimal und nie zwei Schüsse hintereinander. Wer mit dem Raum untergeht, ist verloren.
function flucht(g, ev) {
  for (const r of g.rooms.filter(q => q.up && q.content?.kind === 'herz')) {
    const c = r.content; if (c.ruhe > 0) { c.ruhe--; continue; }
    if (!angeschlagen(g, r)) continue;
    const nah = o => o !== r && o.up && !o.content && !['tor', 'bruecke'].includes(o.wand) && !angeschlagen(g, o)
      && o.layer === r.layer && Math.max(0, o.col - r.col - r.w + 1, r.col - o.col - o.w + 1) + Math.max(0, o.row - r.row - r.h + 1, r.row - o.row - o.h + 1) === 1;
    const to = g.rooms.filter(nah).sort((a, b) => b.row - a.row)[0];
    if (!to || c.wege >= 2) { if (!c.falle) { c.falle = true; ev.push({ t: 'falle', r }); } continue; }
    r.content = null; to.content = c; c.ruhe = 2; c.wege = (c.wege || 0) + 1; const p = contentPos(to), q = contentPos(r);
    ev.push({ t: 'flucht', r: to, von: r, layer: r.layer, x: q.x, y: q.y, nach: p });
  }
}
function anlagen(g, ev) {
  for (const r of g.rooms) {
    const c = r.up && r.content; if (!c) continue;
    if (c.kind === 'geschuetz' && --c.t <= 0) { c.t = 5; const p = contentPos(r); ev.push({ t: 'beschuss', r, layer: r.layer, x: p.x, y: p.y + 1.4 }); }
    if (c.kind === 'schild' && c.kraft < 2 && (c.warte = (c.warte || 0) + 1) >= 3) { c.warte = 0; c.kraft++; ev.push({ t: 'schildneu', r }); }
    if (c.kind === 'werkstatt' && (c.takt = !c.takt)) {
      const m = mid(r), fern = o => Math.hypot(mid(o).x - m.x, mid(o).y - m.y) + Math.abs(o.layer - r.layer) * 8;
      const o = g.rooms.filter(q => q.up && q !== r && fern(q) < 18 && (bresche(q) || q.back.some((h, i) => h <= 0 && q.cells[i].m !== 'leer'))).sort((a, b) => fern(a) - fern(b))[0]; if (!o) continue;
      let n = 6; for (let i = 0; i < o.cells.length && n; i++) { const q = o.cells[i]; if (q.m === 'leer') continue; if (o.back[i] <= 0) { o.back[i] = 2; n--; } if (n && q.hp <= 0) { q.hp = HP[q.m]; n--; } }
      ev.push({ t: 'flick', r: o });
    }
  }
}
// Zwischen zwei Schüssen: Ranken wachsen, Herzen fliehen, Anlagen arbeiten, der Wind dreht
export function turn(g) {
  const ev = [];
  grow(g, ev);
  if (ev.length) settle(g, ev);
  if (g.ort === 'titan') { flucht(g, ev); anlagen(g, ev); }
  judge(g, ev); nextWind(g);
  return ev;
}
export function strafe(g) {                // ein feindlicher Treffer verbrennt Pulver
  const ev = []; g.max--; judge(g, ev); return ev;
}

// ---- Schuss -------------------------------------------------------------
export const known = (g, art) => art === 'kugel' || has(g, art);
export const ready = (g, art) => known(g, art) && !(g.cd[art] > 0);

export const tempo = (art, kraft) => TUNE.speed * ARTEN[art].tempo * (ORT.physik ? 0.5 + 0.5 * kraft : 1);   // kraft = Pulverladung 0…1
export function fire(g, yaw, pitch, art = 'kugel', kraft = 1) {   // gibt alle Geschosse dieses Schusses zurück
  if (!ready(g, art)) art = 'kugel';
  g.shots++; g.frei = false; g.salve = (g.salve || 0) + 1;
  for (const k in g.cd) if (g.cd[k] > 0) g.cd[k]--;
  const A = ARTEN[art]; if (A.cd) g.cd[art] = A.cd - (has(g, 'u3') ? 1 : 0);
  const make = (dy = 0, dp = 0, wait = 0) => {
    const s = tempo(art, kraft), d = direction(yaw + dy, pitch + dp);
    return { ...muzzle(yaw, pitch), art, kraft, glut: g.glut >= 1 && !dy && !wait, vx: s * d.x, vy: s * d.y, vz: s * d.z, t: 0, wait, hops: 0, done: false };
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
  const ay = -TUNE.gravity * A.fall;       // Wurfparabel, dazu der Wind der jeweiligen Höhe
  for (let i = 0; i < n && !b.done; i++) {
    b.t += h;
    if (b.hop) { hop(g, b, h, ev); continue; }
    const o = { x: b.x, y: b.y, z: b.z }, ax = windOf(g, b.y) * A.wind;
    b.x += b.vx * h + ax * h * h / 2; b.y += b.vy * h + ay * h * h / 2; b.z += b.vz * h;
    b.vx += ax * h; b.vy += ay * h;
    for (let li = 0; li < LAYERS.length && !b.done && !b.hop; li++) {
      const z = LAYERS[li].z;
      if (o.z < z && b.z >= z) cross(g, b, li, ev);
      else if (b.art !== 'lanze' && b.z > z && o.z < z + D && !(b.geist && li === 0)) drinnen(g, b, li, o, ev);
    }
    if (b.done || b.hop) continue;
    const onRock = Math.abs(b.x) < CRAG.half;
    if (onRock && o.z < CRAG.z && b.z >= CRAG.z && b.y < 0 && b.y > -CRAG.depth) { b.done = true; ev.push({ t: 'boden', x: b.x, y: b.y, z: CRAG.z }); }
    else if (onRock && b.z > CRAG.z && b.z < CRAG.back && b.y < 0.2) { b.done = true; ev.push({ t: 'boden', x: b.x, y: 0, z: b.z }); }
    else if (b.z > end || b.y < -20) { b.done = true; if (!b.traf) ev.push({ t: 'vorbei' }); }
  }
  if (b.done) {
    g.fliegt--;
    settle(g, ev);
    if (b.spent) g.glut = 0;               // Glutkugel lädt sich nicht selbst wieder auf
    // Ein wirkungsvoller Treffer kostet kein Pulver
    if (!g.frei && ev.some(e => (g.ort === 'titan' ? ['held', 'herz', 'angeschlagen', 'pulver', 'anlage'] : ['einsturz', 'kippt', 'pulver', 'held', 'angeschlagen']).includes(e.t))) { g.frei = true; g.shots--; ev.push({ t: 'geschenkt' }); }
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

// Der Runenschild deckt alles in seiner Ebene und dahinter. Langsame Geschosse (Drohne) fliegen hindurch.
export const SCHILD_R = 12;
const schirm = (g, layer, x, y) => g.rooms.find(r => r.up && r.layer === layer && r.content?.kind === 'schild' && r.content.kraft > 0 && Math.hypot(mid(r).x - x, mid(r).y - y) < SCHILD_R);

function cross(g, b, layer, ev) {          // Durchgang durch die Vorderwand einer Ebene
  const { x, y, art } = b, bite = has(g, 's3') ? 2 : 1;
  if (art === 'drohne' && layer === 0 && has(g, 'gu')) { b.geist = true; return; }
  const s = art === 'drohne' ? null : schirm(g, layer, x, y);
  if (s) { s.content.kraft -= art === 'bombe' || b.glut ? 2 : 1; b.done = b.traf = true; b.spent = b.glut; b.z = LAYERS[layer].z; ev.push({ t: 'schirm', layer, x, y, r: s, weg: s.content.kraft <= 0 }); if (s.content.kraft < 0) s.content.kraft = 0; return; }
  if (art === 'lanze') return pierce(g, b, layer, ev);
  const heavy = b.glut || art === 'bombe';
  const stop = t => { b.done = b.traf = true; b.z = LAYERS[layer].z; ev.push({ t, layer, x, y, art, glut: b.glut, heavy }); b.spent = b.glut; };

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
    impact(g, b, r, layer, ev, 0);
    return;
  }
  hit = touching(g, layer, x, y, (r, cx, cy) => r.brace && isBar(cx, cy));
  if (hit) {
    const { r } = hit;
    const weak = heavy || Math.hypot(x - roomX(r) - NODE.x, y - roomY(r) - NODE.y) < 1.3;
    r.brace.hp -= weak ? 4 : bite;
    stop(weak ? 'schwachstelle' : 'eisen');
    if (r.brace.hp <= 0) breakBrace(r, ev);
    if (art === 'kugel') blast(g, layer, x, y, 1.3, ev, 1); else impact(g, b, r, layer, ev, 0);
  }
}
// Flug im Inneren: Inhalt, Seitenwände, Boden, Decke und Rückwand
function drinnen(g, b, li, o, ev) {
  const z0 = LAYERS[li].z, tief = Math.min(D, b.z - z0), r = roomAt(g, li, b.x - LEFT, b.y), war = roomAt(g, li, o.x - LEFT, o.y);
  const stop = (t, tiefe) => { b.done = b.traf = true; b.z = z0 + tiefe; ev.push({ t, layer: li, x: b.x, y: b.y, tief: tiefe, art: b.art, glut: b.glut, heavy: b.glut || b.art === 'bombe' }); b.spent = b.glut; };
  if (r !== war && (r || war)) {
    const a = Math.floor((o.x - LEFT) / RW), c = Math.floor((b.x - LEFT) / RW);
    if (a !== c && r?.wand !== 'bruecke' && war?.wand !== 'bruecke') {      // durch eine Seitenwand
      const w = g.seiten[kante(li, Math.max(a, c), Math.floor(b.y / RH))], d = Math.min(D - 1, Math.max(0, Math.floor(tief)));
      if (w && w[Math.max(0, Math.floor(b.y) % RH) * D + d] > 0) { stop('treffer', tief); impact(g, b, r || war, li, ev, tief); return; }
    } else if (a === c && (r || war).wand !== 'bruecke') { stop('treffer', tief); impact(g, b, r || war, li, ev, tief); return; }   // Boden, Decke oder Dach
  }
  if (!r) return;
  if (r.content && o.z < z0 + TIEF && b.z >= z0 + TIEF) {
    const p = contentPos(r);
    if (Math.hypot(p.x - b.x, p.y - b.y) < p.r + BALL_R) { stop('innen', TIEF); kill(g, r, ev, wound(g, b)); impact(g, b, r, li, ev, TIEF); return; }
  }
  if (b.art === 'drohne' && b.z >= z0 + TIEF && r.wand !== 'bruecke') { stop('treffer', TIEF); impact(g, b, r, li, ev, TIEF); return; }   // zündet mitten im Raum
  if (b.z >= z0 + D) {
    const i = Math.floor(b.y - roomY(r)) * r.W + Math.floor(b.x - roomX(r));
    if (r.back[i] > 0) { stop('treffer', D); impact(g, b, r, li, ev, D); }
  }
}

// Wirkung im Ziel, je nach Geschoss; tief = wie weit hinter der Vorderwand
function impact(g, b, r, layer, ev, tief) {
  const { x, y, art } = b, k = b.glut ? 1.7 : 1, R = TUNE.blast * (ORT.physik ? 0.75 + 0.4 * b.kraft : 1), w = wound(g, b);
  if (art === 'kugel') {
    blast(g, layer, x, y, R * k, ev, 3, tief);
    if (b.glut) wounds(g, layer, x, y, tief, 3, w, ev);
    if (has(g, 'p2') && tief < D) blast(g, layer, x, y, 2.4, ev, 3, D);
  } else if (art === 'bombe') {
    const s = (b.klein ? 0.75 : 1) * (b.glut ? 1.25 : 1);
    wounds(g, layer, x, y, tief, 3.8 * s, w, ev);
    blast(g, layer, x, y, 4.4 * s, ev, 3, tief);
  } else if (art === 'fels') {
    blast(g, layer, x, y, 2.2 * k, ev, 3, tief);
    const X = Math.floor(x - LEFT);
    for (let gy = Math.floor(y); gy >= Math.max(0, y - 16); gy--) for (let d = -2; d <= 2; d++) { const o = roomAt(g, layer, X + d, gy); if (!o) continue; const cx = X + d - o.col * RW, cy = gy - o.row * RH; hurt(g, o, cx, cy, 2, ev); if (Math.abs(d) < 2) hurtBack(g, o, cx, cy, 2, ev); }
    ev.push({ t: 'schacht', layer, x, y });
  } else if (art === 'samen') {
    blast(g, layer, x, y, 1.5 * k, ev, 3, tief); plant(g, r, x, y, ev);
  } else if (art === 'drohne') {           // drinnen gezündet trifft sie alle vier Wände
    if (tief > 0 && r.brace) breakBrace(r, ev);
    wounds(g, layer, x, y, tief, tief > 0 ? 3.6 : 2, w, ev);
    blast(g, layer, x, y, (tief > 0 ? 5.6 : 3.4) * k, ev, 3, tief);
  } else if (art === 'schaedel') {
    blast(g, layer, x, y, 1.6 * k, ev, 3, tief);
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
  const t = (LAYERS[layer].z + TIEF - b.z) / b.vz, tx = x + b.vx * t, ty = y + b.vy * t;      // bis zur Raummitte
  wounds(g, layer, tx, ty, TIEF, 1.3, wound(g, b), ev);
  const R = (has(g, 'pa') ? 2.7 : 1.7) * (b.glut ? 1.5 : 1);
  blast(g, layer, x, y, R, ev); blast(g, layer, x + b.vx * t * 2, y + b.vy * t * 2, R, ev, 3, D);
  if (last) b.done = true;
}
// Springschädel: sucht den nächsten Raum, Räume mit Inhalt zuerst
function next(g, b, from) {
  b.done = true; b.hop = null;
  if (b.hops-- <= 0) return;
  const far = o => Math.hypot(mid(o).x - mid(from).x, mid(o).y - mid(from).y) + Math.abs(o.layer - from.layer) * 5;
  const near = (list, max) => list.filter(o => o.up && !b.war.includes(o.id) && far(o) < max).sort((p, q) => far(p) - far(q))[0];
  const to = near(g.rooms.filter(o => o.content), 26) || near(g.rooms.filter(o => o.wand !== 'bruecke'), 12);
  if (!to) return;
  const p = contentPos(to);
  b.done = false; b.war.push(to.id); b.hop = { x: b.x, y: b.y, z: b.z, to: { x: p.x, y: p.y, z: LAYERS[to.layer].z + TIEF }, id: to.id, k: 0 };
}
function hop(g, b, h, ev) {
  const o = b.hop; o.k = Math.min(1, o.k + h / 0.38);
  for (const a of ['x', 'y', 'z']) b[a] = o[a] + (o.to[a] - o[a]) * o.k;
  b.y += 18 * o.k * (1 - o.k);
  if (o.k < 1) return;
  const r = g.rooms.find(q => q.id === o.id);
  ev.push({ t: 'treffer', layer: r.layer, x: b.x, y: b.y, tief: TIEF, art: 'schaedel' });
  if (r.content) kill(g, r, ev, wound(g, b));
  blast(g, r.layer, b.x, b.y, 3.2, ev, 3, TIEF);
  next(g, b, r);
}

export const heroesLeft = g => g.rooms.filter(r => (r.up || r.k) && r.content?.kind === 'held').length;
export const heartLeft = g => g.rooms.reduce((n, r) => n + ((r.up || r.k) && r.content?.kind === 'herz' ? r.content.hp : 0), 0);

function judge(g, ev) {
  if (g.over || g.koerper?.length) return;     // erst urteilen, wenn alles liegt
  if (!heartLeft(g)) g.over = 'herz';
  else if (!heroesLeft(g)) g.over = 'helden';
  else if (g.shots >= g.max && g.fliegt <= 0) g.over = 'verloren';
  if (g.over) ev.push({ t: 'ende', how: g.over });
}

// Anteil der Mauern, der noch steht
export function intact(g) {
  let n = 0, all = 0;
  for (const r of g.rooms) r.cells.forEach((c, i) => { if (c.m === 'leer') return; all += 2; if (r.up) n += (c.hp > 0) + (r.back[i] > 0); });
  return n / all;
}

// Ort nach t Sekunden; wind = Anteil des Windes, der eingerechnet wird
export function place(g, yaw, pitch, art, t, wind = 0) {
  const A = ARTEN[art], d = direction(yaw, pitch), m = muzzle(yaw, pitch), v = TUNE.speed * A.tempo;
  return { x: m.x + v * d.x * t + windOf(g) * A.wind * wind * t * t / 2, y: m.y + v * d.y * t - TUNE.gravity * A.fall * t * t / 2, z: m.z + v * d.z * t };
}
// Wo das Geschoss einschlägt. Der Fall ist eingerechnet, der Wind nur mit der Sternenbahn.
export function aimPoint(g, yaw, pitch, art = 'kugel') {
  const v = TUNE.speed * ARTEN[art].tempo * direction(yaw, pitch).z, z0 = muzzle(yaw, pitch).z, w = has(g, 'a1') ? 1 : 0;
  const at = z => { const t = (z - z0) / v; return { t, ...place(g, yaw, pitch, art, t, w) }; };
  let p;
  for (let layer = 0; layer < LAYERS.length; layer++) {
    const z = LAYERS[layer].z; p = { layer, ...at(z) };
    if (touching(g, layer, p.x, p.y, (o, x, y) => cell(o, x, y).hp > 0 || (o.brace && isBar(x, y)))) return p;
    const q = at(z + D), r = roomAt(g, layer, q.x - LEFT, q.y);
    if (r && r.back[Math.floor(q.y - roomY(r)) * r.W + Math.floor(q.x - roomX(r))] > 0) return { layer, ...at(z + (r.content ? TIEF : D)) };
  }
  return p;
}
// Wohin das Rohr zeigt, ohne Fall und Wind: mehr verrät das Fadenkreuz ab der zweiten Burg nicht
export function lineOfSight(yaw, pitch) {
  const m = muzzle(yaw, pitch), d = direction(yaw, pitch), k = (LAYERS[1].z - m.z) / d.z;
  return { x: m.x + d.x * k, y: m.y + d.y * k, z: LAYERS[1].z };
}

// Bahn mit Höhenwind, Schritt für Schritt bis zur Tiefe z
function flug(g, yaw, pitch, art, kraft, z) {
  const A = ARTEN[art], d = direction(yaw, pitch), v = tempo(art, kraft), h = 1 / 180, b = { ...muzzle(yaw, pitch), vx: v * d.x, vy: v * d.y };
  for (let t = (z - b.z) / (v * d.z); t > 0; t -= h) { const q = Math.min(h, t), ax = windOf(g, b.y) * A.wind, ay = -TUNE.gravity * A.fall; b.x += b.vx * q + ax * q * q / 2; b.y += b.vy * q + ay * q * q / 2; b.vx += ax * q; b.vy += ay * q; }
  return b;
}
// Richtung, mit der das Geschoss (x, y) in der Tiefe tief auf Ebene layer trifft (für Tests)
export function solve(g, layer, x, y, art = 'kugel', tief = 0, kraft = 1) {
  let yaw = 0, pitch = 0.1; const z = LAYERS[layer].z + tief;
  for (let i = 0; i < 60; i++) {
    const p = ORT.physik ? flug(g, yaw, pitch, art, kraft, z) : place(g, yaw, pitch, art, (z - muzzle(yaw, pitch).z) / (tempo(art, 1) * direction(yaw, pitch).z), 1);
    yaw += (x - p.x) / 75; pitch += (y - p.y) / 75;
  }
  return { yaw, pitch };
}
