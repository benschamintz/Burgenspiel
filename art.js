// Selbst gezeichnete Pixelgrafik: Himmel, Gebirge, Felskrone, gotische Burg, Vordergrund, Kanone.
import * as S from './sim.js';
import { MOODS, FEST, Plate, noise, grain, hash, mix, pack, glyph } from './stil.js';

export let W = 270;
export const size = (w, h) => { W = w; view.H = h; view.hor = Math.round(h * S.ORT.hor); skyAt = fogAt = -9; };
const big = () => S.COLS > 4;
export const CAM_Y = 6;
export let mood = MOODS[0];
export const pal = {};                    // Farben der laufenden Stimmung für game.js
const sin = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- Projektion ---------------------------------------------------------
// Die Kamera schwenkt um die Kanone: Drehung (ox) und Seitwärtsbewegung (camX) gehören zusammen,
// darum bleibt die Kanone in der Bildmitte und alles dahinter verschiebt sich perspektivisch richtig.
export function look(yaw, pitch) { const a = yaw * S.ORT.pan; view.ox = -a * S.FOCAL; view.camX = -a * S.PIVOT.z; view.oy = pitch * S.ORT.tilt - S.ORT.tilt / 10; }
export const view = { H: 560, hor: 264, ox: 0, oy: 0, camX: 0 };
export const project = (x, y, z) => { const s = S.FOCAL / z; return { x: W / 2 + view.ox + (x - view.camX) * s, y: view.hor + view.oy - (y - CAM_Y) * s, s }; };
export const layerOrigin = li => { const p = project(S.LEFT, 0, S.LAYERS[li].z); return { x: Math.round(p.x), y: Math.round(p.y) }; };

export function setMood(i) {
  mood = MOODS[((i % MOODS.length) + MOODS.length) % MOODS.length];
  const fog = mood.nebel[1], deep = (r, t) => r.map(c => mix(c, fog, t));
  pal.stein = [mood.stein, deep(mood.stein, 0.14), deep(mood.akzent, 0.16)];
  pal.holz = [0, 0.14, 0.2].map(t => deep(FEST.holz, t));
  pal.eisen = [0, 0.14, 0.2].map(t => deep(FEST.eisen, t));
  Object.assign(pal, { sky: mood.sky, fels: mood.fels, nebel: mood.nebel, licht: mood.licht, herz: mood.herz, robe: FEST.robe, ranke: FEST.ranke, nacht: FEST.nacht, knochen: FEST.knochen, ui: mood.ui });
  SKY = mood.sky.map(pack); FOG = mood.nebel.map(pack); PLANET = mood.akzent.map(pack);
  far = mountains(1, 0.62); near = mountains(2, 0.36); crag = cragPlate(); front = frontPlate(); guns.clear(); skyAt = fogAt = -9; walls = [];
}

// ---- Himmel -------------------------------------------------------------
let SKY, FOG, PLANET, skyImg, skyBuf, skyAt = -9, skyKey = '', skyCv = document.createElement('canvas');
const lambert = (dx, dy, r) => { const z = Math.sqrt(Math.max(0, 1 - (dx * dx + dy * dy) / (r * r))); return Math.max(0, -dx / r * 0.65 - dy / r * 0.45 + z * 0.6); };
// Helligkeit 0…8, oder [Rampe, Ton] für Himmelskörper
const HEAVEN = {
  glut(x, y, u, T, hor) {
    const n = noise(x * 0.55 + T * 2.5, y * 2.3), dx = x - 66, dy = y - (hor - 96), d = Math.sqrt(dx * dx + dy * dy);
    const v = 0.3 + u ** 1.35 * 6.9 + (n - 0.5) * 4.2;
    return d < 40 ? Math.max(v, 7.9 - (n > 0.6 ? 1.8 : 0) - Math.max(0, dy) * 0.03) : v + Math.max(0, 1.1 - (d - 40) * 0.03);
  },
  mond(x, y, u, T, hor) {
    const dx = x - 52, dy = y - (hor - 150), d = Math.sqrt(dx * dx + dy * dy);
    if (d < 23) return 7.7 - Math.max(0, dx + dy) * 0.02 - noise(x * 2, y * 2) * 0.7;
    if (Math.hypot(x - 78, y - hor + 196) < 3.2) return 7.4;
    if (u < 0.6 && hash(x, y, 5) > 0.9975) return 6;
    return 0.6 + u ** 1.3 * 6.9 + (noise(x * 0.6 + T * 1.5, y * 1.5) - 0.5) * 0.9 + sin(d * 0.1 - T * 0.4) * Math.max(0, 0.5 - d * 0.003);
  },
  nebula(x, y, u, T, hor) {
    for (const [px, py, r, l] of [[58, 168, 21, 5.6], [92, 196, 6, 4.5], [216, 214, 9, 4.2]]) { const dx = x - px, dy = y - (hor - py), d = dx * dx + dy * dy; if (d < r * r) return -1 - lambert(dx, dy, r) * l - noise(x * 3, y * 5) * 1.1; }
    const c = Math.max(0, noise(x * 0.8 + T * 1.6, y * 0.8) * 0.68 + noise(x * 2.3 - T, y * 2.3) * 0.34 - 0.36);
    let v = 0.2 + c * 13 * clamp(1.25 - Math.abs(u - 0.72) * 2.1, 0.12, 1);
    const dx = x - 120, dy = y - (hor - 204), d = Math.sqrt(dx * dx + dy * dy);
    v += 7 / (1 + d * 0.32) + (Math.abs(dx * dy) < 5 + sin(T * 2) * 2 && d < 34 ? 2.2 - d * 0.05 : 0);
    const st = hash(x, y, 9); return st > 0.991 ? v + (st > 0.9975 ? 6 + sin(T * 3 + x) * 1.5 : 2.6) : v;
  },
  sturm(x, y, u, T, hor) {
    const n = noise(x * 0.7 + T * 5, y + T) * 0.7 + noise(x * 1.7 + T * 9, y * 1.8) * 0.3, dx = (x - 74) / 120, dy = (y - hor * 0.5) / 130;
    return n * 3 + Math.exp(-(dx * dx + dy * dy)) * 5.4 - 0.9 + (n - 0.5) * 2;
  },
};
export function paintSky(ctx, t, calm) {
  const hor = Math.round(view.hor + view.oy), hh = Math.min(view.H, hor + 30), sx = Math.round(view.ox * 0.3), key = hor + '|' + sx;
  if (key !== skyKey || (!calm && t - skyAt > 0.11)) {
    if (skyCv.width !== W || skyCv.height !== view.H) { skyCv.width = W; skyCv.height = view.H; skyImg = skyCv.getContext('2d').createImageData(W, view.H); skyBuf = new Uint32Array(skyImg.data.buffer); }
    const f = HEAVEN[mood.id], T = calm ? 0 : t;
    for (let y = 0; y < hh; y++) {
      const up = clamp((y - hor + 264) / 264, 0, 1);
      for (let x = 0; x < W; x++) {
        const v = f(x - sx, y, up, T, hor), g = 0.5 + grain(x, y) * 1.15;
        skyBuf[y * W + x] = v <= -1 ? PLANET[clamp((-v - 1 + g) | 0, 0, 6)] : SKY[clamp((v + g) | 0, 0, 8)];
      }
    }
    skyBuf.fill(FOG[0], hh * W);
    skyCv.getContext('2d').putImageData(skyImg, 0, 0); skyAt = t; skyKey = key;
  }
  ctx.drawImage(skyCv, 0, 0);
}

// ---- Gebirge ------------------------------------------------------------
let far, near, crag, front;
const ridged = (x, k) => { const n = noise(x, k * 61); return 1 - Math.abs(n * 2 - 1); };
function mountains(k, fade) {
  const w = big() ? 860 : 350, h = 130, p = new Plate(w, h);
  for (let x = 0; x < w; x++) {
    const side = Math.abs(x - w / 2) / (w / 2);
    let top = h - (18 + ridged(x * 0.45 + k * 90, k) ** 2.2 * (k === 1 ? 62 : 48) + side ** 2 * (big() ? 20 : 34) + noise(x * 2.5, k * 31) * 9);
    const spire = (x + k * 41) % 97; if (spire < 5 && side > 0.25) top -= [6, 13, 25, 13, 6][spire];     // ferne Türme
    for (let y = Math.max(0, Math.round(top)); y < h; y++) {
      const e = noise(x * 1.5 + y * 0.8, y * 0.9 + k * 50) - noise((x + 5) * 1.5 + y * 0.8, y * 0.9 + k * 50), low = (y - top) / 70;
      p.put(x, y, low + grain(x, y) * 0.5 > 0.85 ? 1 : 0, low > 0.6 ? 1.6 : 2.6 - e * 7);
    }
  }
  return p.bake([mood.fels.map(c => mix(c, mood.nebel[2], fade)), mood.nebel]);
}

// ---- Felskrone ----------------------------------------------------------
const CH = 250, EDGE = 26;      // EDGE = Zeile der vorderen Kante
function cliff(p, x, y, lit, k) {
  const H = (a, b) => noise(a * 1.15 + b * 0.25, b * 0.42 + k) + noise(a * 3.1, b * 1.3 + k) * 0.35;
  return lit + (H(x + 3, y) - H(x - 3, y)) * 11 + (H(x, y) - 0.7) * 2.6;
}
function clump(p, x, y, n, r, ramp, lit, k) {
  n *= 4; const w = r; r *= 0.46;
  for (let i = 0; i < n; i++) p.ball(Math.round(x + (hash(i, k, 1) - 0.5) * w * 3.6), Math.round(y + (i / n - 0.5) * w * 1.7 + (hash(i, k, 2) - 0.5) * w * 0.7), Math.round(r * (0.6 + hash(i, k, 3) * 0.5)), ramp, lit - 2.4, lit + 1.9, 0.7);
}
function cragPlate() {
  const B = S.COLS * S.RW * S.LAYERS[0].px / 2, CW = Math.round(B * 2 + 208), p = new Plate(CW, CH), mid = CW / 2;
  const half = y => y < EDGE ? B + 8 + Math.sqrt(y / EDGE) * 26 : B + 34 - Math.min(22, (y - EDGE) * 0.5) + Math.max(0, y - EDGE - 55) * 0.5;
  for (let y = 4; y < CH; y++) {
    const l = half(y) + (noise(y * 2, 11) - 0.5) * 24, r = half(y) + (noise(y * 2, 99) - 0.5) * 24;
    for (let x = Math.round(mid - l); x < mid + r; x++) {
      const u = (x - mid) / half(y);
      p.put(x, y, 0, y < EDGE ? 2 + noise(x * 2, y * 5) * 1.6 - u * 0.8 : cliff(p, x, y, 2.3 - u * 1.9 - (y - EDGE) * 0.006, 20));
    }
  }
  for (let x = -B - 32; x < B + 32; x++) { const y = EDGE + Math.round((noise(x * 3, 7) - 0.5) * 4); p.put(mid + x, y, 0, 4.6 - x * 1.15 / B); p.put(mid + x, y + 1, 0, 3.4 - x * 1.15 / B); }
  // Treppe zum Tor, unten abgebrochen
  for (let s = 0; s < 11; s++) { const y = EDGE + s * 4, w = 17 + s; for (let x = -w; x <= w; x++) { if (s > 8 && hash(x >> 2, s, 4) > 0.5) continue; const t = 4.2 - (x + w) / w * 1.1 - s * 0.12; p.put(mid + x, y, 1, t + 1); p.put(mid + x, y + 1, 1, t); p.put(mid + x, y + 2, 1, t - 1.6); p.put(mid + x, y + 3, 1, t - 2.6); } }
  // Schwarze Höhle, Laubballen
  for (let y = 0; y < 58; y++) { const w = 15 * Math.sqrt(1 - (1 - y / 58) ** 2) + noise(y * 4, 3) * 5; for (let x = -w; x < w; x++) p.put(Math.round(mid + 58 + x), EDGE + 62 + y, 0, -0.5 + (x < -w + 2 ? 0 : 0)); }
  for (let i = 0; i < B * 0.27; i++) {
    const x = (hash(i, 1, 8) - 0.5) * (B * 2 + 44), y = EDGE + 12 + hash(i, 2, 8) * 120;
    if (Math.abs(x) < 34 && y < EDGE + 62) continue;
    clump(p, mid + x, y, 7, 6 + hash(i, 3, 8) * 5, 0, 2.9 - x * 0.86 / B - (y - EDGE) * 0.008, i);
  }
  for (const [x, r] of [[-B - 20, 8], [-B - 7, 5], [B + 8, 6], [B + 22, 9]]) clump(p, mid + x, EDGE - 5, 6, r, 0, 3 - x * 0.77 / B, x + 200);
  return p.bake([mood.fels, mood.stein]);
}
export function paintFar(ctx, t, calm) {
  const hor = Math.round(view.hor + view.oy);
  ctx.drawImage(far, Math.round((W - far.width) / 2 + view.ox * 0.45), hor - 104);
  ctx.drawImage(near, Math.round((W - near.width) / 2 + view.ox * 0.55), hor - 76);
  fog(t, calm);
  ctx.drawImage(fogBack, 0, hor - 34);
  const o = project(0, 0, S.CRAG.z + 2);
  ctx.drawImage(crag, Math.round(o.x - crag.width / 2), Math.round(o.y - EDGE));
}

// ---- Nebel --------------------------------------------------------------
const fogBack = document.createElement('canvas'), fogFront = document.createElement('canvas');
let fogAt = -9;
function bank(c, w, h, f) {
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; c.img = c.getContext('2d').createImageData(w, h); c.buf = new Uint32Array(c.img.data.buffer); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f(x, y) + grain(x, y) * 0.55; c.buf[y * w + x] = v < 0.5 ? 0 : FOG[clamp(((v - 0.5) * 3.4) | 0, 0, 3)]; }
  c.getContext('2d').putImageData(c.img, 0, 0);
}
function fog(t, calm) {
  if (t - fogAt < 0.09 && fogBack.width === W) return;
  if (calm && fogAt >= 0) return;
  fogAt = t; const sx = view.ox;
  bank(fogBack, W, 230, (x, y) => { const e = y / 230, n = noise((x - sx * 0.6) * 0.7 + t * 3, y * 1.7 + 40), k = clamp(e * 1.5, 0, 1); return (n * 1.3 - 0.05) * clamp(e * 7, 0, 1) * (1 - k) + (0.62 + n * 0.5 * (1 - e)) * k; });
  bank(fogFront, W, 170, (x, y) => { const e = y / 170, n = noise((x - sx) * 0.6 - t * 4.5, y * 1.5) * 0.8 + noise((x - sx) * 1.6 + t * 6, y * 3) * 0.3; return n * 1.15 * clamp(e * 2.2, 0, 1) + (e - 0.42) * 0.75 - Math.max(0, e - 0.62) * 1.1; });
}
export function paintFront(ctx) {
  const hor = Math.round(view.hor + view.oy);
  ctx.drawImage(fogFront, 0, hor + 92);
  if (hor + 262 < view.H) { ctx.fillStyle = mood.nebel[0]; ctx.fillRect(0, hor + 262, W, view.H); }
  ctx.drawImage(front, Math.round((W - front.width) / 2 + view.ox * 0.62), view.H - 260 + Math.round(view.oy * 0.5));
}

// Vordergrund: schwarzer Felsrand mit Lichtkante und totem Baum
function frontPlate() {
  const w = big() ? 840 : 360, h = 275, p = new Plate(w, h), mid = w / 2;
  const branch = (x, y, a, len, th, k) => {
    for (let i = 0; i < len; i++) {
      x += Math.cos(a); y += Math.sin(a); a += (hash(i, k, 6) - 0.5) * 0.45;
      for (let j = 0; j < th; j++) p.put(Math.round(x) + j, Math.round(y), 0, j === 0 && th > 1 ? 2.4 : 0);
    }
    if (len > 7) { branch(x, y, a - 0.55, len * 0.68, Math.max(1, th - 1), k * 2 + 1); branch(x, y, a + 0.5, len * 0.62, Math.max(1, th - 1), k * 2 + 2); }
  };
  branch(mid - 118, 190, -1.35, 34, 5, 1); if (big()) branch(mid - 330, 150, -1.5, 36, 5, 1);
  const rise = c => { const v = Math.max(0, c - 66) ** 1.22 * 0.62; return big() ? Math.min(v, 105) : v; };
  for (let x = 0; x < w; x++) {
    const c = Math.abs(x - mid), top = h - (56 + rise(c) + noise(x * 1.6, 5) * 26);
    for (let y = Math.round(top); y < h; y++) { const e = y - top; p.put(x, y, 0, e < 2 ? 4.4 - (x > mid ? 1.4 : 0) : cliff(p, x, y, 1.25 - e * 0.012, 60) * (e < 34 ? 1 : 0.8)); }
  }
  for (let i = 0; i < (big() ? 52 : 15); i++) { const s = i % 2 ? 1 : -1, c = 74 + hash(i, 4, 4) * (big() ? 330 : 100), y = h - (52 + rise(c)) + 4 + hash(i, 5, 4) * 22; clump(p, mid + s * c, y, 6, 6 + hash(i, 6, 4) * 5, 0, s < 0 ? 2.1 : 1.5, i + 40); }
  return p.bake([mood.fels]);
}

// ---- Burg ---------------------------------------------------------------
const PAD = 3;                  // Platz für Türme oben und Kanten seitlich, in Blöcken
export const spireOf = r => r.spire?.[0] || 0;
let zeigK = false;
export const shown = r => r.up || r.weg > 0 || (zeigK && r.k);     // einstürzende Räume bleiben stehen, bis sie an der Reihe sind
const baked = [0, 1, 2].map(() => document.createElement('canvas'));
let walls = [];
const STEIN = 0, HOLZ = 1, EISEN = 2, LICHT = 3;
const lit = u => 5.7 - 5.5 * clamp(u, 0, 1) ** 0.72;          // Seitenlicht von links, rechts fast schwarz

// Jede Ebene ist ein fertiges Bild. Neu gezeichnet werden nur Spalten, in denen sich etwas geändert hat.
const colSig = (g, li, c) => { let h = 7; for (const r of g.rooms) if (r.layer === li && c >= r.col && c < r.col + r.w && shown(r)) { h = Math.imul(h ^ (r.row * 9 + r.w + 1), 16777619); for (const q of r.cells) h = Math.imul(h ^ (q.hp > 0 ? q.hp + 1 : 0), 16777619); const P = r.plate; h = Math.imul(h ^ ((r.brace ? 5 : 0) + (P ? 10 + P.hp + (P.bolts[0] ? 4 : 0) + (P.bolts[1] ? 8 : 0) : 0)), 16777619); } return h; };
// Ein kippender Turm wird einmal abgezeichnet und dann als Ganzes gedreht
export const stuerze = new Map();
export function schnapp(g, k) {
  const li = k.layer, s = S.LAYERS[li].px; zeigK = true; bake(g, li); zeigK = false;
  const rand = 5, x = Math.round((k.x0 - S.LEFT + PAD) * s) - rand, w = Math.round((k.x1 - k.x0) * s) + rand * 2, unten = baked[li].height - k.py * s, h = Math.min(unten, Math.round((k.H + 9) * s)), c = document.createElement('canvas'); c.width = w; c.height = h;
  const q = c.getContext('2d'); q.fillStyle = pal.stein[li][0];
  for (const r of g.rooms) if (r.k === k) q.fillRect(rand + (S.roomX(r) - k.x0) * s + 1, h - (S.roomY(r) + r.H - k.py) * s, r.W * s - 2, r.H * s);
  q.drawImage(baked[li], x, unten - h, w, h, 0, 0, w, h);
  stuerze.set(k.px + '|' + k.py + '|' + li, { c, fx: k.s > 0 ? w - rand : rand });
}
function kippend(ctx, g, li) {
  for (const k of g.koerper) if (k.layer === li) {
    const b = stuerze.get(k.px + '|' + k.py + '|' + li), p = project(k.px, k.py, S.LAYERS[li].z); if (!b) continue;
    const beben = k.th < 0.3 ? Math.round(sin(k.t * 60)) : 0;
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(Math.round(p.x) + beben, Math.round(p.y)); ctx.rotate(k.s * Math.round(k.th * 60) / 60); ctx.drawImage(b.c, -b.fx, -b.c.height); ctx.restore();
  }
}
export function bake(g, li) {
  const s = S.LAYERS[li].px, w = (S.COLS * S.RW + PAD * 2) * s, h = (S.ROWS * S.RH + S.ORT.top) * s;
  const L = walls[li] ??= { p: new Plate(w, h), sig: [] }, p = L.p;
  const rooms = g.rooms.filter(r => shown(r) && r.layer === li), top = (r, c) => !rooms.some(o => c >= o.col && c < o.col + o.w && o.row === r.row + r.h);
  const dirty = []; for (let c = 0; c < S.COLS; c++) { const q = colSig(g, li, c); if (q !== L.sig[c]) { L.sig[c] = q; dirty.push(c); } }
  for (let i = 0; i < dirty.length; i++) {
    const a = dirty[i]; while (dirty[i + 1] === dirty[i] + 1) i++;
    const b = dirty[i];
    p.wipe(a === 0 ? 0 : (PAD + a * S.RW) * s - 9, b === S.COLS - 1 ? w : (PAD + (b + 1) * S.RW) * s + 9);
    for (const r of rooms) if (r.col + r.w > a - 1 && r.col <= b + 1) {
      const X0 = (PAD + r.col * S.RW) * s, Y0 = h - r.row * S.RH * s;
      for (let c = 0; c < r.w; c++) if (top(r, r.col + c)) crown(p, r, s, X0 + c * S.RW * s, Y0 - r.H * s, c);
      room(p, r, s, X0, Y0);
    }
    p.bake([pal.stein[li], pal.holz[li], pal.eisen[li], pal.licht], baked[li]);
  }
}
const arch = (dx, dy, hw, hh) => dy >= 0 && dy < hh && Math.abs(dx) < hw * (dy < hh * 0.52 ? 1 : Math.sqrt(Math.max(0, 1 - ((dy / hh - 0.52) / 0.48) ** 1.6)));

function room(p, r, s, X0, Y0) {
  const dark = big() && hash(r.col * 5 + r.layer, r.row, 21) < 0.42;      // nicht hinter jedem Fenster brennt Licht
  const wpx = r.W * s, hpx = r.H * s, bruecke = r.wand === 'bruecke', saal = r.w > 1 && !bruecke, gone = (x, y) => { if (x < 0 || x >= r.W || y < 0 || y >= r.H) return false; const q = S.cell(r, x, y); return q.hp <= 0 && q.m !== 'leer'; };
  const licht = u => (r.w > 1 ? lit(0.12 + 0.55 * u / wpx + 0.18 * ((u / s) % 4) / 4) : lit(u / wpx));   // breite Fronten mit Lisenen gegliedert
  for (let v = 0; v < hpx; v++) for (let u = Math.max(0, p.x0 - X0); u < Math.min(wpx, p.x1 - X0); u++) {        // v = Höhe über dem Raumboden
    const cx = Math.floor(u / s), cy = Math.floor(v / s), c = S.cell(r, cx, cy), px = X0 + u, py = Y0 - 1 - v, iu = u - cx * s, iv = v - cy * s;
    if (bruecke) { const e = Math.hypot((u - wpx / 2 + 0.5) / (wpx / 2 - s * 0.5), v / (s * 3.1)); if (e < 1 || (c.m === 'leer' && S.cell(r, cx, 3).hp <= 0)) continue; if (c.m === 'leer' || c.hp > 0) { if (c.m !== 'leer' && gone(cx, cy)) continue; p.put(px, py, STEIN, licht(u) + (hash(Math.floor((u + (cy & 1) * s) / (2 * s)), cy, r.col) - 0.5) * 1.3 + (iv === 0 ? -1.2 : iv === s - 1 ? 0.5 : 0) + (e < 1.13 ? (Math.floor(Math.atan2(v, u - wpx / 2) * 9) & 1 ? 1.6 : 0.3) : e < 1.2 ? -1.8 : 0) + (cy === 4 && iv < 2 ? 1.4 : 0) + (c.m === 'stein' && c.hp < 2 && Math.abs(iu - iv) < 1 ? -4 : 0)); continue; } }
    if (c.hp <= 0) { if (r.brace && S.isBar(cx, cy)) bars(p, px, py, cx, cy, iu, iv, s); continue; }
    // Ausgefranste Bruchkanten
    const j = hash(px, py, 2) * 3.2;
    if ((gone(cx - 1, cy) && iu < j) || (gone(cx + 1, cy) && s - 1 - iu < j) || (gone(cx, cy - 1) && iv < j) || (gone(cx, cy + 1) && s - 1 - iv < j)) continue;
    let ramp = STEIN, t = licht(u), dx = u - wpx / 2 + 0.5;
    const off = (cy & 1) * s, bu = (u + off) % (2 * s), stone = Math.floor((u + off) / (2 * s));
    t += (hash(stone, cy + r.row * 6, r.col + r.layer * 7) - 0.5) * 1.3;
    if (iv === 0) t -= 1.3; else if (iv === s - 1) t += 0.5;
    if (bu === 0) t -= 1;
    if (cx === 0) t += u === 0 ? 0.6 : 0.3; if (cx === r.W - 1) t -= 0.5; if (u === s || u === wpx - s) t -= 1.4;    // Strebepfeiler
    if (v < 3) t = licht(u) + (v === 2 ? 1.2 : 0.4); else if (v < 5) t -= 1.5;                             // Gesims
    if (r.wand === 'tor') {
      const d = arch(dx, v, 3 * s, 5.4 * s);
      if (d) { ramp = HOLZ; t = lit(u / wpx) * 0.75 + 0.9 - ((u % 6) === 0 ? 1.8 : 0) + (hash(Math.floor(u / 6), 0, 3) - 0.5); if (v % 17 > 12 && v < 4.6 * s) { ramp = EISEN; t = lit(u / wpx) * 0.7 + (v % 17 === 16 ? 1.5 : 0.4) + (u % 12 === 3 ? 1.8 : 0); } if (Math.abs(dx) < 1) t -= 2; }
      else if (arch(dx, v, 3.35 * s, 5.8 * s)) t += 1.6;
    } else if (saal) {                      // hohe Maßwerkfenster, beim Dom mit großer Rosette
      const mx = Math.round(u / s / 4) * 4, ex = u - mx * s + 0.5, wy = v - 2 * s, hh = (r.H - 4) * s, dom = r.wand === 'dom', dy = v - hpx / 2 + 0.5, d = Math.hypot(dx, dy) / s;
      if (dom && Math.abs(dx) < 4.6 * s && d < 4.3) {
        const a = Math.atan2(dy, dx) / Math.PI * 8, k = Math.abs(a - Math.round(a)) * d;
        if (d < 3.6) { ramp = LICHT; t = d < 0.8 ? 2.3 : 1.9 - d * 0.2; if (Math.abs(d - 0.9) < 0.12 || Math.abs(d - 2.3) < 0.1 || (d > 0.9 && k < 0.13) || (d > 2.4 && Math.abs(Math.hypot((Math.abs(a - Math.round(a)) - 0.5) * d * 0.4, d - 2.95) - 0.42) < 0.09)) { ramp = STEIN; t = 0.4; } }
        else t += d < 3.8 ? -1.6 : dx - dy < 0 ? 1.7 : -1;
      } else if (mx > 0 && mx < r.W && !(dom && Math.abs(mx - r.W / 2) < 5)) {
        if (arch(ex, wy, s, hh)) { ramp = LICHT; t = 2 - wy / hh * 0.9; if (Math.abs(ex) < 1 || (wy > hh * 0.55 && Math.abs(Math.hypot(ex, wy - hh * 0.7) - s * 0.45) < 0.8) || Math.round(wy) % (2 * s) === 0) { ramp = STEIN; t = 0.3; } }
        else if (arch(ex, wy + 2, s + 2, hh + 5)) t += ex < 0 ? -1.6 : 1.5;
      }
      if ((u % (4 * s)) >= 1.8 * s && (u % (4 * s)) < 2.2 * s) t += (u % (4 * s)) < 1.95 * s ? 1.3 : 0.2; else if ((u % (4 * s)) >= 2.2 * s && (u % (4 * s)) < 2.5 * s && ramp === STEIN) t -= 1.2;     // Lisenen
      if (v > hpx - s && v % 5 < 2 && (u % s) < s * 0.55) t -= 1.4;                                      // Bogenfries
    } else if (r.wand === 'rose') {        // Rosette
      const dy = v - 3 * s + 0.5, d = Math.hypot(dx, dy) / s, a = Math.atan2(dy, dx) / Math.PI * 6;
      if (d < 2) { ramp = LICHT; t = d < 0.5 ? 2.2 : 1.7 - d * 0.3; if (Math.abs(d - 0.62) < 0.13 || Math.abs(d - 1.4) < 0.1 || (d > 0.6 && Math.abs(a - Math.round(a)) < 0.16 / d)) { ramp = STEIN; t = 0.4; } }
      else if (d < 2.4) t += dx - dy < 0 ? 1.7 : -1.2;
    } else if (r.wand === 'schlitz') {     // zwei Lanzetten
      for (const m of [2.5, 5.5]) { const ex = u - m * s + 0.5, wy = v - 2 * s; if (arch(ex, wy, s * 0.42, 3 * s)) { ramp = dark ? STEIN : LICHT; t = dark ? 0.3 : 1.8 - wy / (3 * s); } else if (arch(ex, wy + 1, s * 0.42 + 2, 3 * s + 3)) t += ex < 0 ? -1.5 : 1.4; }
    } else if (r.wand === 'blind') {       // zugemauerter Bogen mit Pfosten
      const wy = v - s; if (arch(dx, wy, s * 1.9, s * 4.4)) t -= Math.abs(dx) < 1 ? -0.8 : 1.7; else if (arch(dx, wy + 2, s * 1.9 + 2, s * 4.4 + 4)) t += dx < 0 ? -1 : 1.5;
    } else {
      const wy = v - 2 * s;
      if (dark && arch(dx, wy, s, 3 * s)) t = Math.abs(dx) < 1 ? 1.6 : 0.2;
      else if (arch(dx, wy, s, 3 * s)) { ramp = LICHT; t = 1.9 - wy / (3 * s) * 0.9; if (Math.abs(dx) < 1 || Math.round(wy) === Math.round(1.6 * s)) { ramp = STEIN; t = 0.3; } }
      else if (arch(dx, wy + 2, s + 2, 3 * s + 4)) t += dx < 0 ? -1.6 : 1.5;
      for (const m of [1.5, 6.5]) if (arch(u - m * s + 0.5, v - 2 * s, s * 0.3, 3 * s)) t -= 2.1;               // blinde Spitzbögen
    }
    if (c.m === 'stein' && c.hp < 2 && (Math.abs(iu - iv) < 1 || (iu + iv === s && iu > 3) || iu === 2 && iv > 4)) t = -1;
    if (gone(cx, cy + 1) && s - 1 - iv < 4) t += 1.5; if (gone(cx + 1, cy) && s - 1 - iu < 4) t -= 0.6; if (gone(cx - 1, cy) && iu < 4) t += 1;
    p.put(px, py, ramp, t);
  }
  if (r.plate) plate(p, r, s, X0, Y0);
}
function bars(p, px, py, cx, cy, iu, iv, s) {
  const post = cx === 1 || cx === 6, bar = cy === 2;
  if (post && iu > 1 && iu < s - 2) p.put(px, py, EISEN, iu === 2 ? 5.5 : iu > s - 4 ? 1 : 3 + (iv === 3 ? 1.5 : 0));
  else if (bar && iv > 1 && iv < s - 2) p.put(px, py, EISEN, iv > s - 4 ? 5 : iv === 2 ? 1 : 3);
}
function plate(p, r, s, X0, Y0) {
  const P = S.PLATE, X = X0 + P.x * s, Y = Y0 - (P.y + P.h) * s, w = P.w * s, h = P.h * s;
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    const rim = x < 0 || y < 0 || x === w || y === h, edge = x < 2 || y < 2 || x > w - 3 || y > h - 3, dx = x - w / 2, dy = y - h / 2, d = Math.hypot(dx, dy);
    let t = rim ? 0 : 4.4 - x / w * 2.8 + (edge ? (x < 2 || y < 2 ? 1.4 : -1.2) : 0) + (noise(x * 5, y * 5) - 0.5) * 1.6;
    if (!rim && Math.abs(d - 8.5) < 1.2) t += dx + dy < 0 ? 1.6 : -1.6;                                          // geprägtes Auge
    if (d < 3) t = dx * dx < 1.5 ? 0 : t + 1;
    if (r.plate.hp < 3 && Math.abs(dx + dy * 0.6 + noise(x, y * 6) * 5 - 5) < 1.2) t = 0;
    if (r.plate.hp < 2 && Math.abs(dx * 0.7 - dy + noise(x * 6, y) * 6 - 6) < 1.2) t = 0;
    p.put(X + x, Y + y, EISEN, t);
  }
  S.BOLTS.forEach((b, i) => { const bx = Math.round(X0 + b.x * s), by = Math.round(Y0 - b.y * s); p.ball(bx, by, 5, EISEN, 0, 0); if (r.plate.bolts[i]) p.ball(bx, by, 3, LICHT, 0.6, 2.6); });
}
function pinnacle(p, cx, y, hw, h, light) {   // schlanke Spitze mit Kreuzblume
  for (let i = 0; i < h; i++) {
    const k = i / h, r = k < 0.3 ? hw : hw * (1 - (k - 0.3) / 0.7) ** 1.2;
    for (let x = Math.round(-r); x <= Math.round(r); x++) p.put(Math.round(cx) + x, y - i, STEIN, light + 1 - (x + r) / (2 * r + 1) * 2.6 + (i === Math.floor(h * 0.3) ? 1.4 : 0));
  }
}
function crown(p, r, s, X0, Y, c) {
  const wpx = S.RW * s, ok = x => S.cell(r, c * S.RW + clamp(x, 0, 7), r.H - 1).hp > 0, frei = r.wand === 'bruecke';
  for (let u = c ? 0 : -3; u < wpx + (c < r.w - 1 ? 0 : 3); u++) {        // Wehrgang mit Zinnen
    if (!ok(Math.floor(u / s))) continue;
    const t = lit(u / wpx), z = (u + 3) % Math.round(s * 1.5) < s * 0.9;
    for (let v = -3; v < s * 1.3; v++) { if (v > s * 0.55 && !z) continue; p.put(X0 + u, Y - 1 - v, STEIN, t + (v < 0 ? -1.4 + ((u & 3) < 2 ? 0.8 : -1) : v === 0 ? 1.2 : v > s * 1.3 - 2 ? 1.3 : 0)); }
  }
  if (frei) return;
  if (ok(0) && (!c || r.w > 1)) pinnacle(p, X0 + 1, Y - s * 0.6 | 0, s * 0.5, s * 4.2, 4.6);
  if (ok(7) && c === r.w - 1) pinnacle(p, X0 + wpx - 2, Y - s * 0.6 | 0, s * 0.5, s * 4.2, 2);
  const H = spireOf(r) * s; if (!H || (!ok(3) && !ok(4))) return;
  const cx = X0 + wpx / 2, drum = Math.round(H * 0.24), hw = s * r.spire[1], base = Y - Math.round(s * 0.5);
  for (let v = 0; v < drum; v++) for (let x = Math.round(-hw + 2); x < hw - 2; x++) {   // offene Laterne
    const u = (x + hw) / (2 * hw), a = arch(x + 0.5, v - 2, hw * 0.34, drum * 0.85) || arch(Math.abs(x) - hw * 0.62, v - 2, hw * 0.16, drum * 0.75);
    p.put(cx + x, base - v, a ? LICHT : STEIN, a ? 1.7 - v / drum : lit(u) + (v % 6 === 0 ? -0.8 : 0));
  }
  const roof = H - drum;
  for (let v = 0; v < roof; v++) {
    const k = v / roof, r1 = Math.max(0.6, (hw + 2) * (1 - k) ** 1.55);
    for (let x = Math.round(-r1); x < Math.round(r1) + 1; x++) p.put(Math.round(cx + x), base - drum - v, STEIN, lit((x + r1) / (2 * r1 + 1)) - 0.3 + (v < 2 ? 1.4 : 0) + ((v + (x & 3)) % 5 === 0 ? -1 : 0));
    if (H > 78 && v < roof * 0.6 && v % 17 > 11) for (const m of [-0.42, 0.42]) for (let i = 0; i < 2; i++) p.put(Math.round(cx + r1 * m * (v % 34 > 17 ? 1 : 0.1)) + i, base - drum - v, LICHT, v % 17 === 16 ? 0.6 : 1.7);   // Gauben
  }
}

// Blick durch die Bresche: Rückwand, Seitenwände, Boden und Decke stehen perspektivisch richtig im Raum
function innenraum(ctx, g, r) {
  const L = S.LAYERS[r.layer], st = pal.stein[r.layer], x0 = S.roomX(r), y0 = S.roomY(r), V = (x, y, d) => project(x, y, L.z + d);
  const a = V(x0, y0, 0), b = V(x0 + r.W, y0 + r.H, 0), A = V(x0, y0, S.D), B = V(x0 + r.W, y0 + r.H, S.D), fl = Math.round;
  ctx.save(); ctx.beginPath(); ctx.rect(fl(a.x), fl(b.y), fl(b.x) - fl(a.x), fl(a.y) - fl(b.y)); ctx.clip();
  for (let y = 0; y < r.H; y++) for (let x = 0; x < r.W; x++) {        // Rückwand
    const h = r.back[y * r.W + x]; if (h <= 0) continue;
    const X = fl(A.x + x * A.s), Y = fl(A.y - (y + 1) * A.s), w = fl(A.x + (x + 1) * A.s) - X, H = fl(A.y - y * A.s) - Y, k = hash(x + (y & 1) >> 1, y + r.row * 6, r.col + 50);
    ctx.fillStyle = st[k > 0.66 ? 2 : 1]; ctx.fillRect(X, Y, w, H); ctx.fillStyle = st[0]; ctx.fillRect(X, Y + H - 1, w, 1); if (x + y & 1) ctx.fillRect(X, Y, 1, H); if (h < 2) { ctx.fillRect(X + 1, Y + 1, 2, H - 2); ctx.fillRect(X + 2, Y + (H >> 1), w - 3, 1); }
  }
  for (const links of [true, false]) {     // geteilte Seitenwände
    const f = links ? a.x : b.x, e = links ? A.x : B.x; if (links ? e <= f : e >= f) continue;
    for (let d = S.D - 1; d >= 0; d--) for (let y = 0; y < r.H; y++) {
      const w = g.seiten[r.layer + '|' + (links ? r.col : r.col + r.w) + '|' + (r.row + Math.floor(y / S.RH))], h = w ? w[(y % S.RH) * S.D + d] : 0; if (h <= 0) continue;
      const p = V(links ? x0 : x0 + r.W, y0 + y, d), q = V(links ? x0 : x0 + r.W, y0 + y, d + 1), X = fl(Math.min(p.x, q.x)), n = Math.max(1, fl(Math.max(p.x, q.x)) - X), Y = fl((p.y + q.y) / 2 - p.s), H = fl((p.y + q.y) / 2) - Y;
      ctx.fillStyle = st[links ? (h < 2 ? 0 : 1) : h < 2 ? 2 : 3]; ctx.fillRect(X, Y, n, H); ctx.fillStyle = st[0]; ctx.fillRect(X, Y + H - 1, n, 1); if ((d + y) & 1) ctx.fillRect(X, Y, 1, H);
    }
  }
  const quer = (p, q, y, c) => { const o = fl(Math.min(p, q)), u = fl(Math.max(p, q)); for (let Y = o; Y < u; Y++) { const k = p === q ? 0 : Math.abs((Y - p) / (q - p)); ctx.fillStyle = c[(Y - o) % 3 ? 0 : 1]; ctx.fillRect(fl(a.x + (A.x - a.x) * k), Y, fl(b.x + (B.x - b.x) * k) - fl(a.x + (A.x - a.x) * k), 1); } };
  if (A.y < a.y) quer(a.y, A.y, 0, [pal.holz[r.layer][3], pal.holz[r.layer][2]]);
  if (B.y > b.y) quer(b.y, B.y, 0, [pal.holz[r.layer][1], pal.holz[r.layer][2]]);
  if (r.content) { const p = V(x0 + r.W / 2, y0, S.TIEF); inside(ctx, r, fl(p.x), fl(p.y) - 1, p.s, view.t); }
  ctx.restore();
}
// Verteidigungsanlagen sind von außen zu erkennen
function anlage(ctx, r, X, Y, s, t, calm) {
  const cx = X + r.W * s / 2 | 0, my = Y + r.H * s - Math.round(2.9 * s), E = pal.eisen[r.layer], c = r.content, heil = S.cell(r, 3, 2).hp > 0 && S.cell(r, 4, 2).hp > 0;
  if (c.kind === 'geschuetz' && heil) { const nah = c.t <= 1, q = nah && (calm || sin(t * 9) > 0); disc(ctx, cx, my, 11, FEST.nacht); disc(ctx, cx, my, 10, E[2]); disc(ctx, cx - 1, my - 1, 8, E[4]); disc(ctx, cx, my, 6, E[1]); disc(ctx, cx, my, 4, nah ? pal.licht[q ? 2 : 1] : FEST.nacht); for (let i = 0; i < 6; i++) { ctx.fillStyle = E[6]; ctx.fillRect(cx + Math.round(Math.cos(i * 1.05) * 9) - 1, my + Math.round(sin(i * 1.05) * 9) - 1, 2, 2); } }
  if (c.kind === 'werkstatt' && heil) { const a = calm ? 0 : t * 0.9, B = FEST.bronze; for (let i = 0; i < 8; i++) { ctx.fillStyle = B[4]; ctx.fillRect(cx + Math.round(Math.cos(a + i * 0.785) * 10) - 2, my + Math.round(sin(a + i * 0.785) * 10) - 2, 4, 4); } disc(ctx, cx, my, 9, B[2]); disc(ctx, cx - 1, my - 1, 7, B[4]); disc(ctx, cx, my, 3, FEST.nacht); }
  if (c.kind === 'schild' && heil) { const q = 5 + (calm ? 0 : Math.round(sin(t * 2) * 1)); for (let i = -q; i <= q; i++) { const w = q - Math.abs(i); ctx.fillStyle = FEST.nacht; ctx.fillRect(cx - w - 1, my + i, w * 2 + 3, 1); ctx.fillStyle = c.kraft ? (i < 0 ? '#dff4ff' : FEST.reich[1]) : E[3]; ctx.fillRect(cx - w, my + i, w * 2 + 1, 1); } }
}
function kuppel(ctx, r, o, s, t, calm) {   // Runenschild als gepunktete Kuppel
  const cx = o.x + (r.col + r.w / 2) * S.RW * s, cy = o.y - (r.row + r.h / 2) * S.RH * s, R = S.SCHILD_R * s, n = Math.round(R * 2.4), dreh = calm ? 0 : t * 0.25, k = r.content.kraft;
  for (let i = 0; i < n; i++) { if (i % 4 >= k + 1) continue; const a = i / n * 6.283 + dreh; ctx.fillStyle = i % 8 ? FEST.reich[1] : '#dff4ff'; ctx.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + sin(a) * R), 2, 2); }
  ctx.fillStyle = FEST.reich[1]; for (let y = -R; y < R; y += 6) { const w = Math.sqrt(R * R - y * y); for (let x = -w + ((y / 6) & 1) * 5; x < w; x += 10) if (hash(x | 0, y | 0, (t * (calm ? 0 : 3)) | 0) > 0.93 - k * 0.05) ctx.fillRect(cx + x | 0, cy + y | 0, 2, 1); }
}
export function paintLayer(ctx, g, li, t, calm) {
  const s = S.LAYERS[li].px, o = layerOrigin(li); view.t = t;
  const off = (X, r) => X > W + 30 || X + r.W * s < -30, offen = r => r.wand !== 'bruecke' && r.cells.some(c => c.hp <= 0);
  for (const r of g.rooms) if (r.layer === li && shown(r) && !off(o.x + r.col * S.RW * s, r) && offen(r)) innenraum(ctx, g, r);
  ctx.drawImage(baked[li], o.x - PAD * s, o.y - baked[li].height);
  for (const r of g.rooms) {
    const X = o.x + r.col * S.RW * s; if (r.layer !== li || !shown(r) || off(X, r)) continue;
    const Y = o.y - (r.row + r.h) * S.RH * s, H = spireOf(r) * s;
    if (H && (S.cell(r, 3, 5).hp > 0 || S.cell(r, 4, 5).hp > 0)) {      // Banner zeigt den Wind
      const fx = X + S.RW * s / 2, fy = Y - H, wi = S.windBei(g, S.roomY(r) + r.H + spireOf(r)), d = wi < 0 ? -1 : 1, len = g.winde ? 4 + Math.round(Math.abs(wi) * 22) : 7 + Math.round(Math.abs(wi) * 13);
      ctx.fillStyle = pal.stein[li][1]; ctx.fillRect(Math.round(fx), fy - 7, 1, 10);
      for (let i = 0; i < len; i++) { const y = Math.round(sin(i * 0.5 - (calm ? 0 : t * 7)) * i * 0.13); ctx.fillStyle = pal.robe[i % 5 < 3 ? 5 : 3]; ctx.fillRect(Math.round(fx) + d * (i + 1), fy - 7 + y, 1, Math.max(1, 5 - Math.floor(i / len * 4))); }
    }
    if (r.up && S.MODULE.includes(r.content?.kind)) anlage(ctx, r, X, Y, s, t, calm);
    if (r.content?.kind === 'herz') {      // das Herz schlägt hinter dem Fenster
      const k = 0.5 + 0.5 * sin(t * 3.4);
      for (let v = 0; v < 3 * s; v++) for (let u = -s; u < s; u++) if (arch(u + 0.5, v, s, 3 * s) && S.cell(r, u < 0 ? 3 : 4, 2 + Math.floor(v / s)).hp > 0 && grain(u + 40, v) + 0.5 < 0.45 + k * 0.5) { ctx.fillStyle = pal.herz[v < s * (1 + k) ? 2 : 1]; ctx.fillRect(X + 4 * s + u, Y + 4 * s - 1 - v, 1, 1); }
    }
    if (r.brace?.seen && [3, 4].some(x => S.cell(r, x, 2).hp <= 0)) {
      const bx = Math.round(X + S.NODE.x * s), by = Math.round(Y + (S.RH - S.NODE.y) * s), e = pal.eisen[li], f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(bx + x, by + y, w, h); };
      f(FEST.nacht, -7, -7, 14, 14); f(e[3], -6, -6, 12, 12); f(e[5], -6, -6, 12, 1); f(e[5], -6, -6, 1, 12); f(e[1], -6, 5, 12, 1);
      const c = pal.licht[sin(t * 7) > 0 ? 2 : 1]; f(c, -2, -4, 4, 4); f(c, -1, 0, 2, 4);
    }
  }
  for (const r of g.rooms) if (r.layer === li && r.up && r.content?.kind === 'schild' && r.content.kraft > 0) kuppel(ctx, r, o, s, t, calm);
  kippend(ctx, g, li);
  for (const v of g.ranken) if (v.layer === li) {      // Ranken über den Mauern
    v.weg.forEach(([gx, gy], i) => {
      if (!S.roomAt(g, li, gx, gy)) return;
      const x = o.x + gx * s, y = o.y - (gy + 1) * s; if (x < -s || x > W) return;
      const sway = Math.round(sin((calm ? 0 : t) * 1.6 + i)), R = FEST.ranke;
      ctx.fillStyle = R[2]; ctx.fillRect(x + 1, y + (s >> 1), s, 2); ctx.fillRect(x + (s >> 1), y, 2, s);
      for (let k = 0; k < 4; k++) { const lx = x + Math.floor(hash(i, k, 31) * s) - 1 + (k === 3 ? sway : 0), ly = y + Math.floor(hash(i, k, 32) * s) - 1; ctx.fillStyle = R[3 + (k & 1)]; ctx.fillRect(lx, ly, 3, 2); ctx.fillStyle = R[5]; ctx.fillRect(lx, ly, 1, 1); }
      if (hash(i, 9, 33) > 0.86) { ctx.fillStyle = FEST.robe[5]; ctx.fillRect(x + 2, y + 1, 2, 2); }
    });
    if (v.left > 0) for (const [gx, gy] of v.tips) { ctx.fillStyle = FEST.ranke[sin(t * 5 + gx) > 0 ? 6 : 5]; ctx.fillRect(o.x + gx * s + 2, o.y - (gy + 1) * s + 1, 2, 2); }
  }
}
// Zweites Gesicht: Zeichen scheinen durch alle Ebenen
const ZEICHEN = { herz: '66ffffff7e3c1808', held: '183c7e5a7e3c7eff', pulver: '0c123c7efeffff7e', geschuetz: '3c42819999814 23c'.replace(' ', ''), schild: '183c7effff7e3c18', werkstatt: '5a3ce7a5a5e73c5a' };
export function paintSight(ctx, g, t) {
  for (const r of g.rooms) if (r.up && (r.content || r.brace)) {
    const p = project(S.mid(r).x, S.mid(r).y, S.LAYERS[r.layer].z), x = Math.round(p.x), y = Math.round(p.y); if (x < -9 || x > W + 9) continue;
    const k = r.content?.kind;
    if (r.brace) { const w = Math.round(S.RW * p.s / 2) - 3, h = Math.round(S.RH * p.s / 2) - 3; for (let i = 0; i < 4; i++) { const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1; ctx.fillStyle = FEST.nacht; ctx.fillRect(x + sx * w - 2, y + sy * h - 2, 5, 5); ctx.fillStyle = FEST.eisen[6]; ctx.fillRect(x + sx * w - 1, y + sy * h - 1, 3, 3); } }
    if (!k) continue;
    const c = k === 'herz' ? pal.herz[sin(t * 3.4) > 0 ? 2 : 1] : k === 'held' ? FEST.robe[6] : k === 'schild' ? FEST.reich[1] : pal.licht[1];
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) glyph(ctx, ZEICHEN[k], x - 4 + i, y - 4 + j, 1, FEST.nacht);
    glyph(ctx, ZEICHEN[k], x - 4, y - 4, 1, c);
  }
}

function inside(ctx, r, X, Y, s, t) {
  const cx = X, fl = Y, R = pal.robe, H = pal.herz, E = pal.eisen[r.layer], Z = pal.holz[r.layer];
  const f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(cx + x, fl + y, w, h); };
  const k = r.content.kind;
  if (k === 'herz') {                       // Kristallherz in Ketten
    const b = sin(t * 3.4) > 0.2 ? 1 : 0, y = -17 - b;
    for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) if (Math.hypot(i - 13, j - 13) < 13 && grain(i, j) > 0.2) f(H[0], i - 13, y - 13 + j, 1, 1);
    for (let i = 0; i < 6; i++) { f(E[4], -22 + i * 3, y - 15 + i * 2, 2, 1); f(E[4], 21 - i * 3, y - 15 + i * 2, 2, 1); }
    for (let j = 0; j < 20; j++) { const w = j < 6 ? 3 + j : Math.round((20 - j) * 0.66); f(H[1], -w, y - 9 + j, w * 2, 1); f(H[2], -w, y - 9 + j, Math.max(1, Math.round(w * 0.6)), 1); f(H[0], Math.round(w * 0.45), y - 9 + j, Math.max(1, Math.round(w * 0.5)), 1); }
    if (r.content.hp < 2) for (let j = 0; j < 14; j++) f(FEST.nacht, [0, 1, 2, 1, 0, -1, -2, -1, 0, 1, 2, 3, 2, 1][j], y - 7 + j, 2, 1);
  } else if (k === 'pulver') {
    for (const [x, y] of [[-15, 0], [2, 0], [-6, -14]]) { f(Z[0], x, y - 14, 14, 14); f(Z[3], x + 1, y - 14, 12, 14); f(Z[5], x + 2, y - 14, 3, 14); f(Z[1], x + 10, y - 14, 3, 14); f(E[3], x, y - 11, 14, 2); f(E[3], x, y - 4, 14, 2); }
    const g = pal.licht[sin(t * 9) > 0 ? 2 : 1]; f(g, -1, -23, 3, 4); f(FEST.knochen, -1, -20, 3, 1);
  } else if (k === 'geschuetz') {            // Mörser auf Lafette
    f(Z[1], -16, -8, 32, 8); f(Z[4], -16, -8, 32, 2); for (const x of [-15, 7]) { f(E[1], x, -9, 9, 9); f(E[4], x + 1, -8, 6, 6); f(E[1], x + 3, -6, 3, 3); }
    for (let j = 0; j < 17; j++) { const w = 9 - Math.abs(j - 8) * 0.35 | 0; f(E[3], -w, -25 + j, w * 2, 1); f(E[5], -w, -25 + j, 4, 1); } f(FEST.nacht, -5, -22, 10, 9); f(r.content.t <= 1 ? pal.licht[2] : E[1], -3, -20, 6, 5);
  } else if (k === 'schild') {               // schwebender Runenkristall
    const q = Math.round(sin(t * 2) * 2); f(Z[2], -9, -4, 18, 4); f(E[4], -7, -6, 14, 2);
    for (let j = 0; j < 22; j++) { const w = Math.round((j < 7 ? j : (22 - j) * 0.5) * 0.9) + 1; f(FEST.reich[1], -w, q - 31 + j, w * 2, 1); f('#dff4ff', -w, q - 31 + j, Math.max(1, w >> 1), 1); }
  } else if (k === 'werkstatt') {            // Amboss und Zahnrad
    f(Z[2], -7, -7, 14, 7); f(E[3], -11, -13, 22, 6); f(E[5], -11, -13, 22, 1); f(E[3], -15, -12, 5, 3); const B = FEST.bronze; for (let i = 0; i < 8; i++) f(B[4], Math.round(Math.cos(t + i * 0.785) * 8) - 1, -26 + Math.round(sin(t + i * 0.785) * 8) - 1, 3, 3); f(B[3], -6, -32, 12, 12); f(FEST.nacht, -2, -28, 4, 4);
  } else {                                   // Held: Kultist in roter Robe
    const y = sin(t * 1.7 + r.col * 2 + r.row) > 0 ? 0 : 1;
    for (let j = 0; j < 20; j++) { const w = 4 + Math.floor(j * 0.28); f(R[3], -w, y - 20 + j, w * 2, 1); f(R[5], -w, y - 20 + j, 2, 1); f(R[1], w - 3, y - 20 + j, 3, 1); if (j > 8 && j % 2) f(R[2], -1, y - 20 + j, 1, 1); }
    for (let j = 0; j < 9; j++) { const w = Math.min(5, 1 + j); f(R[4], -w, y - 28 + j, w * 2, 1); f(R[6], -w, y - 28 + j, 1, 1); f(R[2], w - 1, y - 28 + j, 1, 1); }
    f(FEST.nacht, -3, y - 24, 6, 5); f(pal.licht[2], -2, y - 22, 1, 1); f(pal.licht[2], 1, y - 22, 1, 1);
    f(Z[4], 9, y - 27, 1, 27); f(pal.licht[1], 7, y - 31, 5, 5); f(pal.licht[2], 8, y - 30, 2, 3);
  }
}
// Trümmerstück
export function chunk(ctx, X, Y, q, m, li, k) {
  const R = m === 'holz' ? pal.holz[li] : m === 'eisen' ? pal.eisen[li] : pal.stein[li], b = k % 3, f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(X + x, Y + y, w, h); };
  if (m === 'glas') return f(pal.licht[2], 0, 0, 2, 2);
  if (m === 'eisen') { f(R[2], 0, 0, q, 3); return f(R[5], 0, 0, q - 1, 1); }
  f(R[2], 0, 0, q, q); f(R[4 - (b === 2 ? 1 : 0)], 0, 0, Math.ceil(q * 0.55), q - 1); f(R[5], 0, 0, q - 1, 1); f(R[0], q - 1, 1, 1, q - 1); f(R[1], 0, q - 1, q, 1);
}

// ---- Himmelswesen -------------------------------------------------------
function poly(ctx, pts, c) {                // gefüllte Fläche ohne Kantenglättung
  ctx.fillStyle = c; const ys = pts.map(p => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs = []; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); });
    xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) ctx.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1] - xs[i])), 1);
  }
}
export function dragon(ctx, t, calm) {
  if (calm) return;
  const n = t % 34, u = n / 17; if (u > 1) return;
  const x = -50 + u * (W + 100), y = view.hor + view.oy - 196 + sin(u * 5) * 22, w = sin(t * 4.2), c = FEST.nacht, rim = mood.fels[4], P = a => a.map(([i, j]) => [x + i, y + j]);
  poly(ctx, P([[-4, -1], [-9, -7 - w * 7], [-20, -13 - w * 14], [-33, -5 - w * 17], [-27, -2 - w * 9], [-24, 5 - w * 8], [-17, 1 - w * 5], [-13, 7 - w * 3], [-6, 4]]), c);
  poly(ctx, P([[4, -1], [10, -8 - w * 7], [24, -12 - w * 13], [36, -2 - w * 15], [28, -1 - w * 8], [23, 5 - w * 7], [16, 1 - w * 4], [11, 6 - w * 2], [4, 4]]), mix(c, mood.sky[3], 0.35));
  poly(ctx, P([[-8, 0], [6, -4], [15, -7], [22, -5], [15, -2], [7, 4], [-6, 5], [-20, 8 + w], [-34, 5 + w * 2], [-20, 4]]), c);
  ctx.fillStyle = rim; for (let i = 0; i < 9; i++) ctx.fillRect(Math.round(x - 9 - i * 1.4), Math.round(y - 7 - w * 7 - i * (0.7 + w * 0.8)), 2, 1);
  ctx.fillStyle = pal.licht[2]; ctx.fillRect(Math.round(x + 17), Math.round(y - 6), 1, 1);
}
export function bolt(ctx, k, x, y1) {       // Blitz, k = fester Zufall
  let px = x, y = 0; const seg = (a, b, n, th) => { for (let i = 0; i < n; i++) { a += (hash(i, k, th) - 0.46) * 5; b += 2; ctx.fillStyle = th > 1 ? '#ffffff' : pal.sky[8]; ctx.fillRect(Math.round(a), Math.round(b), th, 3); } };
  for (let i = 0; y < y1; i++) { px += (hash(i, k, 0) - 0.42) * 9; y += 3; ctx.fillStyle = pal.sky[7]; ctx.fillRect(Math.round(px) - 1, y, 4, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(px), y, 2, 4); if (hash(i, k, 7) > 0.88) seg(px, y, 14, 1); }
}

// ---- Kanone -------------------------------------------------------------
const guns = new Map(), GW = 190, GH = 260, GY = 50;
// Rohr aus Scheiben entlang der echten Rohrachse, mit derselben Projektion wie die Kugel
function gun(yaw, pitch) {
  const p = new Plate(GW, GH), base = project(S.PIVOT.x, S.PIVOT.y, S.PIVOT.z), bx = GW / 2, by = GH - GY, N = 34;
  for (const sd of [-1, 1]) for (let y = 0; y < 60; y++) for (let x = 0; x < 17; x++) p.put(Math.round(bx + sd * 38 - 8 + x), by - 8 + y, 1, 4.2 - x * 0.16 - (sd > 0 ? 1.5 : 0) + (y < 2 ? 1.4 : 0) - (x % 6 === 5 ? 1 : 0));
  let tip;
  for (let i = N; i >= 0; i--) {
    const k = i / N, m = S.muzzle(yaw, pitch, S.BARREL * k), q3 = project(m.x, m.y, m.z), x = bx + q3.x - base.x, y = by + q3.y - base.y;
    if (i === N) tip = { x: x - bx, y: y - by };
    const band = i >= N - 1 || i === 24 || i === 23 || i === 12 || i === 4, r = (0.53 - k * 0.04 + (band ? 0.05 : 0)) * q3.s;
    for (let j = -Math.ceil(r); j <= r; j++) for (let q = -Math.ceil(r); q <= r; q++) {
      const d = Math.hypot(q, j) / r; if (d > 1) continue;
      let t = 5.4 - 5.6 * clamp((q / r + 1) / 2, 0, 1) ** 0.75 + (d > 0.93 ? -0.8 : 0) - (j / r) * 0.5;
      if (band) t += 0.5 + (Math.floor(Math.atan2(j, q) * 7) % 2 ? 0.5 : -0.3);
      p.put(Math.round(x + q), Math.round(y + j), band ? 2 : 0, t);
    }
  }
  p.ball(bx, by, 10, 2, 0.6, 5.6); p.ball(bx, by, 5, 0, 0, 5);
  return { c: p.bake([FEST.eisen, FEST.holz, FEST.bronze]), tip };
}
export function cannon(ctx, yaw, pitch, recoil, hot, t) {
  const qy = Math.round(yaw * 60) / 60, qp = Math.round(pitch * 60) / 60, key = qy + '|' + qp + '|' + Math.round(view.camX * 8);
  if (!guns.has(key)) { if (guns.size > 80) guns.clear(); guns.set(key, gun(qy, qp)); }
  const g = guns.get(key), o = project(S.PIVOT.x, S.PIVOT.y, S.PIVOT.z), bx = Math.round(o.x), by = Math.round(o.y + recoil * 22);
  ctx.drawImage(g.c, bx - GW / 2, by - GH + GY);
  const tip = { x: bx + g.tip.x, y: by + g.tip.y };
  if (hot) for (let i = 0; i < 26; i++) { const a = hash(i, 1) * 6.3, d = (t * 14 + i * 3) % 22; ctx.fillStyle = pal.licht[d < 9 ? 2 : 1]; ctx.fillRect(Math.round(tip.x + Math.cos(a) * (13 - d * 0.35)), Math.round(tip.y - 4 - d + sin(a) * 4), 2, 2); }
  return tip;
}
export function disc(ctx, x, y, r, c) {
  ctx.fillStyle = c;
  for (let i = -r; i <= r; i++) { const w = Math.round(Math.sqrt(r * r - i * i)); ctx.fillRect(Math.round(x - w), Math.round(y + i), w * 2, 1); }
}
