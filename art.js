// Selbst gezeichnete Pixelgrafik: Himmel, Wasser, Burgfassaden, Kanone. Alle Farben stehen hier.
import * as S from './sim.js';

export const W = 270;
export const CAM_Y = 9;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

export const C = {
  sky: ['#0a0d14', '#0f1a22', '#142a30', '#1d3f40', '#2f5a50', '#5b7560', '#96866a', '#c78f76', '#e0aa9a'],
  moon: ['#b9a67c', '#d8c698', '#efe3bd'],
  stein: ['#171622', '#2c2a3b', '#474458', '#68637a', '#8d869c', '#b7afbc'],
  holz: ['#1f1113', '#3a1d1b', '#5a2e24', '#7d4630', '#a5673f', '#c48a58'],
  eisen: ['#10181d', '#22323a', '#3d5760', '#64858b', '#9dbab8', '#dcebe2'],
  moos: ['#0d1614', '#16241d', '#223528', '#33492f'],
  ziegel: ['#260f1a', '#451a28', '#6b2a34', '#924244'],
  licht: '#f3c862', glut: '#ff8a3c', herz: '#ff5f86', herzHell: '#ffd0d4', nacht: '#08090f',
  knochen: '#d9c9a4', dunst: '#3b5f58', gruen: '#8fd6a0', rot: '#e2574c',
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.47);
const rgba = h => { const [r, g, b] = hex(h); return (255 << 24) | (b << 16) | (g << 8) | r; };
const SKY = C.sky.map(rgba), MOON = C.moon.map(rgba), MOOS = C.moos.map(rgba);
const BONE = ['#5d5a55', '#4a4a4b', '#33393b', '#222b2f'].map(rgba), INK = ['#2a2229', '#241f28', '#1e1f28', '#192026'].map(rgba);
const hash = (x, y, k = 0) => { let n = (x * 374761393 + y * 668265263 + k * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// ---- Projektion ---------------------------------------------------------
export const view = { H: 560, hor: 214, ox: 0, oy: 0, camX: 0 };
export const project = (x, y, z) => {
  const s = S.FOCAL / z;
  return { x: W / 2 + view.ox + (x - view.camX) * s, y: view.hor + view.oy - (y - CAM_Y) * s, s };
};
export const layerOrigin = li => {        // Bildschirmpunkt von (linke Kante, Boden)
  const p = project(S.LEFT, 0, S.LAYERS[li].z);
  return { x: Math.round(p.x), y: Math.round(p.y) };
};

// ---- Himmel, Wasser, Damm ----------------------------------------------
let img = null, buf = null;
export function paintWorld(ctx, t, calm) {
  const H = view.H, hor = Math.round(view.hor + view.oy), ox = Math.round(view.ox);
  if (!img || img.height !== H) { img = ctx.createImageData(W, H); buf = new Uint32Array(img.data.buffer); }
  const T = calm ? 0 : t, mx = 196 + ox * 0.35, my = hor - 138, sin = Math.sin;
  for (let y = 0; y < Math.min(hor, H); y++) {
    const up = y - hor + 214, a = sin(y * 0.05 - T * 0.19), base = Math.max(0, up / 214) * 7.4;
    for (let x = 0; x < W; x++) {
      const wx = x - ox * 0.35, dx = x - mx, dy = y - my, d = Math.sqrt(dx * dx + dy * dy);
      let c;
      if (d < 43) {                         // Mond mit langsam wandernden Bändern
        const v = 1.5 + sin(dy * 0.22 + sin(dx * 0.09 + T * 0.3) * 1.6) * 0.9 - dx * 0.018 + BAYER[(y & 3) * 4 + (x & 3)];
        c = MOON[v < 1 ? 0 : v < 2 ? 1 : 2];
      } else {
        const ring = sin(d * 0.13 - T * 0.55) * Math.max(0, 1.5 - d * 0.0085);
        const v = base + ring + sin(wx * 0.021 + a * 1.7 + T * 0.13) * 0.8 + BAYER[(y & 3) * 4 + (x & 3)];
        c = SKY[v < 0 ? 0 : v > 8 ? 8 : v | 0];
        if (v < 2.2 && hash(Math.round(wx), up) > 0.9968) c = MOON[(sin(T * 2 + x) > 0.3) + 1];
      }
      buf[y * W + x] = c;
    }
  }
  for (let y = Math.max(0, hor); y < H; y++) {
    const z = CAM_Y * S.FOCAL / (y - hor + 0.6), s = S.FOCAL / z, shade = z > 34 ? 0 : z > 22 ? 1 : z > 14 ? 2 : 3;
    const rip = sin(y * 0.9 + T * 1.4) * 0.5 + sin(z * 1.7 - T * 0.8) * 0.6, far = Math.max(0, 6.2 - (y - hor) * 0.075);
    for (let x = 0; x < W; x++) {
      const wx = (x - W / 2 - ox) / s + view.camX, b = BAYER[(y & 3) * 4 + (x & 3)];
      const ax = Math.abs(wx), ex = wx / 17.5, ez = (z - 47) / 13;
      let c;
      if (ax < 3.4 && z < 41) c = ax > 3 ? INK[3] : ((Math.floor(wx / 1.7 + 50) + Math.floor(z / 1.7)) & 1 ? BONE : INK)[shade];
      else if (ex * ex + ez * ez < 1 + b * 0.06) c = MOOS[Math.max(0, Math.min(3, (1.6 + b * 1.6 + (ax < 4 ? 1 : 0)) | 0))];
      else {
        let v = far + rip * 0.8 + b;
        if (Math.abs(x - mx + sin(y * 0.6 + T * 2) * 5) < 15 + (y - hor) * 0.05) v += 2.6 * (rip > 0.1 ? 1 : 0.35);
        c = SKY[v < 0 ? 0 : v > 7 ? 7 : v | 0];
      }
      buf[y * W + x] = c;
    }
  }
  ctx.putImageData(img, 0, 0);
}

// Einsame Säulen und Türrahmen im Wasser
const MARKS = [[-24, 62, 9, 1], [22, 66, 12, 0], [-34, 70, 14, 0], [33, 58, 7, 1], [-13.5, 30, 7, 0], [13.5, 30, 7, 0], [-11, 21, 5, 0], [11, 21, 5, 0]];
export function paintMarks(ctx, near) {
  for (const [x, z, h, door] of MARKS) {
    if (z < 40 !== near) continue;
    const p = project(x, 0, z), w = Math.max(3, Math.round(p.s * 1.1)), hh = Math.round(h * p.s), X = Math.round(p.x - w / 2), Y = Math.round(p.y);
    const [d, m, l] = near ? [C.stein[1], C.stein[2], C.stein[3]] : [mix(C.stein[1], C.dunst, 0.5), mix(C.stein[2], C.dunst, 0.55), mix(C.stein[3], C.dunst, 0.6)];
    const post = (a, b) => { ctx.fillStyle = m; ctx.fillRect(a, Y - hh, b, hh); ctx.fillStyle = d; ctx.fillRect(a + Math.ceil(b * 0.6), Y - hh, b - Math.ceil(b * 0.6), hh); ctx.fillStyle = l; ctx.fillRect(a - 1, Y - hh, b + 2, 2); ctx.fillRect(a - 1, Y - 2, b + 2, 2); };
    if (door) { ctx.fillStyle = C.sky[8]; ctx.fillRect(X, Y - hh, w * 4, hh); post(X, w); post(X + w * 4, w); ctx.fillStyle = m; ctx.fillRect(X - 1, Y - hh - w, w * 5 + 2, w); }
    else post(X, w);
    ctx.globalAlpha = 0.35; ctx.fillStyle = d; for (let i = 0; i < hh * 0.5; i += 2) ctx.fillRect(X + (i % 4 ? 1 : -1), Y + i, w, 1); ctx.globalAlpha = 1;
  }
}

// ---- Fassaden -----------------------------------------------------------
const TOP = 6;
const baked = S.LAYERS.map(({ px }) => { const c = document.createElement('canvas'); c.width = (S.COLS * S.RW + 2) * px; c.height = (S.ROWS * S.RH + TOP) * px; return c; });
const FOG = [0, 0.2, 0.36];
const ramp = (m, li) => C[m].map(c => mix(c, C.dunst, FOG[li]));
const RAMPS = [0, 1, 2].map(li => ({ stein: ramp('stein', li), holz: ramp('holz', li), eisen: ramp('eisen', li), ziegel: ramp('ziegel', li) }));

export function drawBlock(ctx, X, Y, s, m, li, gx, gy, cracked) {
  const R = RAMPS[li];
  const f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(X + x, Y + y, w, h); };
  if (m === 'glas') {
    f(C.licht, 0, 0, s, s); f(C.glut, 0, s - 2, s, 2);
    f(R.holz[0], gx & 1 ? 0 : s - 1, 0, 1, s); f(R.holz[0], 0, gy & 1 ? s - 1 : 0, s, 1);
  } else if (m === 'holz') {
    const v = 2 + (hash(gx, 0, li) > 0.5 ? 1 : 0), p = R.holz;
    f(p[v], 0, 0, s, s); f(p[v + 1], 1, 0, 1, s); f(p[0], s - 1, 0, 1, s);
    if (hash(gx, gy) > 0.5) f(p[v - 1], 3, 1, 1, s - 3);
    if (gy % 6 === 1 || gy % 6 === 4) { f(R.eisen[1], 0, 2, s, 3); f(R.eisen[2], 0, 2, s, 1); if (gx & 1) f(R.eisen[4], 3, 3, 1, 1); }
  } else {
    // Läuferverband: Steine sind zwei Blöcke breit, je Reihe versetzt
    const first = ((gx + gy) & 1) === 0, stone = Math.floor((gx + (gy & 1)) / 2), p = R.stein;
    const v = 2 + (hash(stone, gy, li) > 0.45 ? 1 : 0) + (hash(stone, gy, 9) > 0.86 ? 1 : 0);
    f(p[v], 0, 0, s, s); f(p[v + 1], 0, 0, s, 1); f(p[v - 1], 0, s - 2, s, 1); f(p[0], 0, s - 1, s, 1);
    if (first) f(p[v + 1], 0, 0, 1, s - 2); else f(p[0], s - 1, 0, 1, s);
    if (hash(gx, gy, 3) > 0.6) f(p[v - 1], 2 + ((gx * 3 + gy) % 3), 3, 2, 1);
    if (gy < 2 && hash(gx, gy, 5) > 0.45) { f(C.moos[3], 1, s - 3, s - 3, 1); f(C.moos[2], 2, s - 2, s - 4, 1); }
  }
  if (cracked) { const k = R.stein[0]; f(k, 1, 1, 1, 2); f(k, 2, 3, 2, 1); f(k, 4, 4, 1, 2); f(k, 5, 2, 2, 1); }
}

export function bake(g, li) {
  const c = baked[li], ctx = c.getContext('2d'), s = S.LAYERS[li].px, base = c.height, R = RAMPS[li];
  ctx.clearRect(0, 0, c.width, c.height);
  for (const r of g.rooms) {
    if (!r.up || r.layer !== li) continue;
    const X0 = (1 + r.col * S.RW) * s, Y0 = base - r.row * S.RH * s;
    const at = (x, y) => [X0 + x * s, Y0 - (y + 1) * s];
    for (let y = 0; y < S.RH; y++) for (let x = 0; x < S.RW; x++) {
      const cl = S.cell(r, x, y), [X, Y] = at(x, y);
      if (cl.hp > 0) drawBlock(ctx, X, Y, s, cl.m, li, x + r.col * S.RW, y + r.row * S.RH, cl.m === 'stein' && cl.hp < 2);
      else if (r.brace && S.isBar(x, y)) {
        const e = R.eisen; ctx.fillStyle = e[2];
        const post = x === 1 || x === 6, bar = y === 2;
        if (post) { ctx.fillRect(X + 2, Y, s - 4, s); ctx.fillStyle = e[4]; ctx.fillRect(X + 2, Y, 1, s); ctx.fillStyle = e[0]; ctx.fillRect(X + s - 3, Y, 1, s); }
        if (bar) { ctx.fillStyle = e[2]; ctx.fillRect(X, Y + 2, s, s - 4); ctx.fillStyle = e[4]; ctx.fillRect(X, Y + 2, s, 1); ctx.fillStyle = e[0]; ctx.fillRect(X, Y + s - 3, s, 1); }
      }
    }
    // Bruchkanten dunkel absetzen
    ctx.fillStyle = R.stein[0];
    for (let y = 0; y < S.RH; y++) for (let x = 0; x < S.RW; x++) {
      if (S.cell(r, x, y).hp > 0) continue;
      const [X, Y] = at(x, y);
      if (y < S.RH - 1 && S.cell(r, x, y + 1).hp > 0) ctx.fillRect(X + (hash(x, y) * 4 | 0), Y, s - 4, 1);
      if (x > 0 && S.cell(r, x - 1, y).hp > 0) ctx.fillRect(X, Y + (hash(y, x) * 4 | 0), 1, s - 4);
    }
    if (r.plate) {
      const e = R.eisen, P = S.PLATE, [X, Y] = [X0 + P.x * s, Y0 - (P.y + P.h) * s], w = P.w * s, h = P.h * s;
      ctx.fillStyle = e[0]; ctx.fillRect(X - 1, Y - 1, w + 2, h + 2);
      ctx.fillStyle = e[2]; ctx.fillRect(X, Y, w, h);
      ctx.fillStyle = e[3]; ctx.fillRect(X, Y, w, 2); ctx.fillRect(X, Y, 2, h);
      for (let i = 0; i < 12; i++) ctx.fillRect(X + 4 + hash(i, 1) * (w - 10) | 0, Y + 4 + hash(i, 2) * (h - 8) | 0, 3, 1);
      ctx.fillStyle = e[1]; ctx.fillRect(X, Y + h / 2 - 3, w, 6); ctx.fillRect(X, Y + h - 2, w, 2);
      if (r.plate.hp < 3) { ctx.fillStyle = e[0]; ctx.fillRect(X + w / 2 - 3, Y + 5, 6, 5); if (r.plate.hp < 2) ctx.fillRect(X + w / 2 - 1, Y + 9, 7, 9); }
      S.BOLTS.forEach((b, i) => {
        const bx = Math.round(X0 + b.x * s), by = Math.round(Y0 - b.y * s);
        ctx.fillStyle = C.nacht; ctx.fillRect(bx - 4, by - 4, 8, 8);
        if (r.plate.bolts[i]) { ctx.fillStyle = C.glut; ctx.fillRect(bx - 3, by - 3, 6, 6); ctx.fillStyle = C.licht; ctx.fillRect(bx - 2, by - 3, 3, 3); }
      });
    }
    if (!g.rooms.some(o => o.up && o.layer === li && o.col === r.col && o.row === r.row + 1)) crown(ctx, r, li, s, X0, Y0 - S.RH * s, R);
  }
}

function crown(ctx, r, li, s, X0, Y, R) {
  if (r.row === 2) {                       // spitzes Dach des hinteren Turms
    const rows = TOP * s - 2;
    for (let i = 0; i < rows; i++) {
      const half = Math.round((rows - i) / rows * (S.RW / 2 * s + 4)), cx = X0 + 4 * s, y = Y - i - 1, z = R.ziegel;
      ctx.fillStyle = z[i % 5 === 0 ? 0 : 2]; ctx.fillRect(cx - half, y, half * 2, 1);
      ctx.fillStyle = z[i % 5 === 0 ? 1 : 3]; ctx.fillRect(cx - half, y, Math.ceil(half * 0.6), 1);
    }
    return;
  }
  for (let x = 0; x < S.RW; x++) {
    if (S.cell(r, x, S.RH - 1).hp <= 0) continue;
    ctx.fillStyle = R.holz[3]; ctx.fillRect(X0 + x * s, Y - 2, s, 3); ctx.fillStyle = R.holz[1]; ctx.fillRect(X0 + x * s, Y, s, 1);
    if (x % 3 !== 2) drawBlock(ctx, X0 + x * s, Y - 2 - s, s, 'stein', li, x, r.row * 6 + 7, false);
  }
}

export function paintLayer(ctx, g, li, t) {
  const s = S.LAYERS[li].px, o = layerOrigin(li);
  for (const r of g.rooms) {
    if (r.layer !== li || !r.up) continue;
    const X = o.x + r.col * S.RW * s, Y = o.y - (r.row + 1) * S.RH * s, w = S.RW * s, h = S.RH * s;
    ctx.globalAlpha = 0.72; ctx.fillStyle = C.nacht; ctx.fillRect(X, Y, w, h); ctx.globalAlpha = 1;
    ctx.fillStyle = RAMPS[li].holz[2]; ctx.fillRect(X, Y + h - 3, w, 3);
    if (r.content) inside(ctx, r, X, Y, s, t);
  }
  ctx.drawImage(baked[li], o.x - s, o.y - baked[li].height);
  for (const r of g.rooms) {              // Leuchten durch Ritzen: das Herz verrät sich
    if (r.layer !== li || !r.up) continue;
    const X = o.x + r.col * S.RW * s, Y = o.y - (r.row + 1) * S.RH * s;
    if (r.content?.kind === 'herz') {
      const k = 0.5 + 0.5 * Math.sin(t * 3.2);
      for (let x = 3; x < 5; x++) for (let y = 3; y < 5; y++) if (S.cell(r, x, y).hp > 0) { ctx.globalAlpha = 0.25 + k * 0.6; ctx.fillStyle = C.herz; ctx.fillRect(X + x * s, Y + (5 - y) * s, s, s); }
      ctx.globalAlpha = 1;
    }
    if (r.brace?.seen) {
      const bx = Math.round(X + S.NODE.x * s), by = Math.round(Y + (S.RH - S.NODE.y) * s);
      const open = [3, 4].some(x => S.cell(r, x, 2).hp <= 0);
      if (open) { ctx.fillStyle = C.nacht; ctx.fillRect(bx - 6, by - 6, 12, 12); ctx.fillStyle = C.eisen[3]; ctx.fillRect(bx - 5, by - 5, 10, 10); ctx.fillStyle = Math.sin(t * 6) > 0 ? C.licht : C.glut; ctx.fillRect(bx - 2, by - 3, 4, 4); ctx.fillRect(bx - 1, by, 2, 3); }
    }
  }
}

function inside(ctx, r, X, Y, s, t) {
  const cx = Math.round(X + 4 * s), fl = Y + S.RH * s - 3;
  const f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(cx + x, fl + y, w, h); };
  const k = r.content.kind;
  if (k === 'herz') {
    const b = Math.sin(t * 3.2) > 0.2 ? 1 : 0, y = -16 - b;
    ctx.globalAlpha = 0.3; f(C.herz, -14, y - 13, 28, 26); ctx.globalAlpha = 1;
    f(C.herz, -9, y - 7, 7, 7); f(C.herz, 2, y - 7, 7, 7); f(C.herz, -9, y - 3, 18, 5); f(C.herz, -6, y + 2, 12, 4); f(C.herz, -3, y + 6, 6, 4);
    f(C.herzHell, -7, y - 5, 3, 4); f(C.ziegel[2], 4, y, 4, 3);
    if (r.content.hp < 2) { f(C.nacht, 0, y - 6, 1, 6); f(C.nacht, 1, y - 1, 2, 5); f(C.nacht, -1, y + 3, 2, 4); }
  } else if (k === 'pulver') {
    for (const [x, y] of [[-14, 0], [2, 0], [-6, -13]]) { f(C.holz[0], x, y - 13, 13, 13); f(C.holz[3], x + 1, y - 13, 11, 13); f(C.holz[4], x + 3, y - 13, 3, 13); f(C.eisen[2], x, y - 10, 13, 2); f(C.eisen[2], x, y - 4, 13, 2); }
    f(C.glut, -1, -21, 3, 3);
  } else {                                 // Held: vermummte Gestalt mit Laterne
    const y = Math.sin(t * 1.7 + r.col * 2 + r.row) > 0 ? 0 : 1, cloak = [C.ziegel, C.moos, C.eisen][(r.col + r.row + r.layer) % 3];
    f(C.nacht, -8, y - 24, 16, 24); f(cloak[2], -7, y - 16, 14, 16); f(cloak[3], -7, y - 16, 5, 16); f(cloak[1], 2, y - 14, 5, 14);
    f(cloak[2], -5, y - 23, 10, 9); f(cloak[3], -5, y - 23, 4, 4); f(C.nacht, -3, y - 20, 7, 6); f(C.licht, -2, y - 18, 2, 1); f(C.licht, 2, y - 18, 2, 1);
    f(C.eisen[3], 9, y - 14, 1, 5); f(C.licht, 8, y - 9, 4, 5); f(C.glut, 9, y - 7, 2, 2);
  }
}

// ---- Kanone -------------------------------------------------------------
export function cannon(ctx, yaw, pitch, recoil) {
  const qy = Math.round(yaw * 30) / 30, qp = Math.round(pitch * 24) / 24;   // Drehstufen
  const bx = W / 2, by = view.H - 34 + recoil * 14, tx = bx + qy * 150, ty = by - 78 - qp * 62;
  const e = C.eisen, N = 26;
  ctx.fillStyle = C.holz[0]; ctx.fillRect(bx - 47, by - 4, 94, 60);
  ctx.fillStyle = C.holz[2]; ctx.fillRect(bx - 45, by - 2, 16, 58); ctx.fillRect(bx + 29, by - 2, 16, 58);
  ctx.fillStyle = C.holz[4]; ctx.fillRect(bx - 45, by - 2, 16, 3); ctx.fillRect(bx + 29, by - 2, 16, 3);
  for (let i = N; i >= 0; i--) {          // von der Mündung (fern) zum Boden (nah)
    const k = i / N, x = Math.round(bx + (tx - bx) * k), y = Math.round(by + (ty - by) * k), band = i === N || i === N - 1 || i === 16 || i === 5;
    const r = Math.round(27 - 12 * k) + (band ? 2 : 0);
    disc(ctx, x, y, r, band ? e[3] : e[1]);
    disc(ctx, x - Math.round(r * 0.18), y - 1, Math.round(r * 0.72), band ? e[4] : e[2]);
    if (!band) disc(ctx, x + Math.round(r * 0.1), y, Math.round(r * 0.66), e[1]);
    ctx.fillStyle = band ? e[5] : e[3]; ctx.fillRect(x - Math.round(r * 0.6), y - Math.round(r * 0.55), 3, 2);
  }
  disc(ctx, bx, by, 9, e[0]); disc(ctx, bx, by, 7, e[2]); disc(ctx, bx - 2, by - 2, 3, e[4]);
  return { x: tx, y: ty - 6 };
}
export function disc(ctx, x, y, r, c) {
  ctx.fillStyle = c;
  for (let i = -r; i <= r; i++) { const w = Math.round(Math.sqrt(r * r - i * i)); ctx.fillRect(Math.round(x - w), Math.round(y + i), w * 2, 1); }
}
