// Ablauf, Eingabe, Kamera und Effekte der Schussprobe
import * as S from './sim.js';
import * as A from './art.js';
import * as Ton from './sound.js';

const { C, W, view } = A;
const $ = id => document.getElementById(id);
const stage = $('spiel'), cv = $('bild'), out = cv.getContext('2d');
const low = document.createElement('canvas'), ctx = low.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MAX_BITS = 420;                     // feste Obergrenze für Trümmer

let g, ball = null, aim = { yaw: 0, pitch: 0.12 }, bits = [], puffs = [], rubble = [], trail = [];
let mode = 'start', t = 0, shake = 0, recoil = 0, flash = 0, wait = 0, zoom = 1, focus = null, mark = null, xray = false, tip = { x: W / 2, y: 400 }, msgT = 0;

function reset(seed, saved) {
  g = saved || S.newGame(seed);
  ball = null; bits = []; puffs = []; rubble = []; trail = []; mark = null; zoom = 1; focus = null; wait = 0;
  S.LAYERS.forEach((_, i) => A.bake(g, i));
  hud();
}
const fresh = () => Math.floor(Math.random() * 1e9);

function hud() {
  const wd = Math.round(g.wind * S.TUNE.wind * 10) / 10, n = Math.abs(wd) < 0.3 ? 0 : Math.ceil(Math.abs(g.wind) * 3);
  $('schuesse').textContent = `${S.SHOTS - g.shots} übrig`;
  $('wind').textContent = n ? (wd < 0 ? '←'.repeat(n) + ' ' : '') + Math.abs(wd).toLocaleString('de') + (wd > 0 ? ' ' + '→'.repeat(n) : '') : 'still';
  $('helden').textContent = `${S.heroesLeft(g)}/3`;
  $('herz').textContent = `${S.heartLeft(g)}/2`;
  $('feuer').disabled = mode !== 'zielen';
}
function say(text) { $('meldung').textContent = text; $('meldung').className = 'da'; msgT = 2.4; }

// ---- Effekte ------------------------------------------------------------
const R = (a, b) => a + Math.random() * (b - a);
function bit(layer, x, y, m, delay = 0, slow = 0.3) {
  if (bits.length >= MAX_BITS) bits.shift();
  bits.push({ layer, x, y, z: S.LAYERS[layer].z - 0.3, vx: R(-6, 6) * slow, vy: R(0, 9) * slow, vz: -R(1, 9) * slow, m, delay, life: R(1.6, 3), gx: Math.floor(x + 20), gy: Math.floor(y), rest: false });
}
function puff(x, y, z, n, size, col, spread = 2) {
  for (let i = 0; i < n; i++) puffs.push({ x: x + R(-spread, spread), y: y + R(-spread, spread) * 0.6, z: z - 0.4, vx: R(-1.5, 1.5) + g.wind * 2, vy: R(0.3, 2), r: R(size * 0.5, size), life: R(0.5, 1.5), max: 1.5, col });
}
const SMOKE = [C.stein[2], C.stein[3], C.stein[4], C.dunst];
const any = a => a[Math.floor(Math.random() * a.length)];

function react(ev) {
  const seen = new Set(), dirty = new Set();
  let text = '';
  for (const e of ev) {
    const first = !seen.has(e.t); seen.add(e.t);
    const li = e.layer ?? e.r?.layer, z = li != null ? S.LAYERS[li].z : e.z;
    const rx = e.r ? S.roomX(e.r) + 4 : e.x, ry = e.r ? S.roomY(e.r) + 3 : e.y;
    if (e.t !== 'vorbei' && e.t !== 'boden' && e.t !== 'ende') S.LAYERS.forEach((_, i) => dirty.add(i));
    if (['treffer', 'abprall', 'bolzen', 'eisen', 'schwachstelle', 'innen', 'boden'].includes(e.t)) { mark = { x: e.x, y: e.y, z }; shake = Math.max(shake, 3); }
    switch (e.t) {
      case 'block': bit(li, e.x, e.y, e.m, 0, 0.9); break;
      case 'treffer': for (let i = 0; i < 6; i++) puff(e.x, e.y, z, 1, 9, any(SMOKE), 1); Ton.play('treffer'); break;
      case 'boden': puff(e.x, 0.3, z, 7, 8, C.dunst, 1); Ton.play('boden'); text ||= 'Zu kurz'; break;
      case 'vorbei': text ||= 'Vorbei'; break;
      case 'abprall': spark(e, z); Ton.play('eisen'); text = 'Die Panzerplatte hält. Ziel auf die Bolzen!'; break;
      case 'bolzen': spark(e, z); Ton.play('eisen'); text = 'Ein Bolzen ist ab!'; break;
      case 'platte': for (let i = 0; i < 16; i++) bit(li, rx + R(-2, 2), ry + R(-2, 2), 'eisen', 0, 0.4); Ton.play('bruch'); text = 'Die Panzerplatte fällt!'; break;
      case 'eisen': spark(e, z); Ton.play('eisen'); text = 'Eisen! Triff das leuchtende Schloss.'; break;
      case 'schwachstelle': spark(e, z); break;
      case 'bruch': for (let i = 0; i < 14; i++) bit(li, rx + R(-3, 3), ry + R(-2, 2), 'eisen', 0, 0.8); Ton.play('bruch'); text = 'Bewehrung gebrochen!'; break;
      case 'bewehrung': text ||= 'Unter der Mauer steckt eine Bewehrung.'; break;
      case 'haelt': text = 'Die Bewehrung hält den Raum noch.'; break;
      case 'einsturz':
        e.cells.forEach((c, i) => { if (c.hp > 0) bit(li, S.roomX(e.r) + i % S.RW + 0.5, S.roomY(e.r) + Math.floor(i / S.RW) + 0.5, c.m, Math.floor(i / S.RW) * 0.06 + e.r.row * 0.2, 0.22); });
        for (let i = 0; i < 16; i++) puff(rx, e.r.row * 2 + 1, z, 1, 16, any(SMOKE), 4);
        if (e.r.row === 0) rubble.push({ layer: li, col: e.r.col });
        shake = 8; if (first) Ton.play('einsturz'); text = 'Einsturz!'; break;
      case 'pulver': puff(e.x, e.y, z, 16, 18, C.glut, 4); puff(e.x, e.y, z, 8, 12, C.licht, 2); flash = 1; shake = 11; Ton.play('explosion'); text = 'Das Pulverlager geht hoch!'; break;
      case 'held': puff(e.x, e.y, z, 6, 6, C.gruen, 1); Ton.play('held'); text = 'Ein Held ist ausgeschaltet!'; break;
      case 'angeschlagen': puff(e.x, e.y, z, 8, 7, C.herz, 1.5); Ton.play('herz'); text = 'Das Burgherz ist gesprungen!'; break;
      case 'herz': puff(e.x, e.y, z, 24, 14, C.herz, 4); puff(e.x, e.y, z, 10, 9, C.herzHell, 2); flash = 1; shake = 11; Ton.play('herz'); text = 'Das Burgherz zerspringt!'; break;
    }
  }
  dirty.forEach(i => A.bake(g, i));
  if (text) say(text);
  hud();
}
const spark = (e, z) => { puff(e.x, e.y, z, 8, 3, C.licht, 0.8); puff(e.x, e.y, z, 4, 3, C.eisen[5], 0.8); };

// ---- Schuss -------------------------------------------------------------
function shoot() {
  if (mode !== 'zielen') return;
  Ton.wake(); Ton.play('schuss');
  ball = S.fire(g, aim.yaw, aim.pitch); trail = []; mode = 'flug'; recoil = 1; shake = 5; flash = 0.35; hud();
}
function ballScreen(b) {                  // startet sichtbar an der Mündung, geht dann in die echte Bahn über
  const p = A.project(b.x, b.y, b.z), k = Math.min(1, b.t / 0.4), e = 1 - (1 - k) ** 2;
  return { x: tip.x + (p.x - tip.x) * e, y: tip.y + (p.y - tip.y) * e, r: Math.max(3, Math.min(13, S.BALL_R * p.s)) };
}
function finish() {
  if (g.over) {
    const how = g.over, rooms = g.rooms.filter(r => !r.up).length;
    $('titel').textContent = how === 'verloren' ? 'Die Burg steht' : 'Gefallen';
    $('bilanz').textContent = (how === 'herz' ? 'Das Burgherz ist zersprungen' : how === 'helden' ? 'Alle Helden sind ausgeschaltet' : 'Das Pulver ist verschossen')
      + `. ${g.shots} Schüsse, ${rooms} von 10 Räumen eingestürzt.`;
    if (how === 'verloren') Ton.play('ende');
    mode = 'ende'; $('ende').hidden = false; $('neu').focus({ preventScroll: true });
  } else { S.nextWind(g); mode = 'zielen'; }
  hud();
}

// ---- Takt ---------------------------------------------------------------
const held = new Set();
function update(dt) {
  t += dt;
  if ((msgT -= dt) < 0) $('meldung').className = '';
  if (mode === 'zielen') {
    const v = (held.has('Shift') ? 0.06 : 0.22) * dt;
    if (held.has('ArrowLeft')) turn(-v, 0); if (held.has('ArrowRight')) turn(v, 0);
    if (held.has('ArrowUp')) turn(0, v); if (held.has('ArrowDown')) turn(0, -v);
  }
  if (ball) {
    const ev = S.step(g, ball, dt * 0.85), p = ballScreen(ball);
    trail.push(p); if (trail.length > 9) trail.shift();
    focus = { x: ball.x, y: ball.y, z: ball.z };
    if (ev.length) react(ev);
    if (ball.done) { ball = null; mode = 'nachhall'; wait = ev.some(e => ['einsturz', 'pulver', 'ende'].includes(e.t)) ? 2.2 : 0.9; }
  } else if (mode === 'nachhall' && (wait -= dt) < 0) finish();
  const near = mode === 'flug' || (mode === 'nachhall' && wait > 0.5);
  zoom += ((near && !calm ? 1.45 : 1) - zoom) * Math.min(1, dt * 3.2);
  recoil = Math.max(0, recoil - dt * 2.4); shake = Math.max(0, shake - dt * 14); flash = Math.max(0, flash - dt * 3);
  for (const b of bits) {
    if ((b.delay -= dt) > 0) continue;
    if (!b.rest) {
      b.vy -= 14 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y < 0.3) { b.y = 0.3; if (b.vy < -4) { b.vy *= -0.25; b.vx *= 0.5; b.vz *= 0.4; } else b.rest = true; }
    } else b.life -= dt;
  }
  bits = bits.filter(b => b.life > 0);
  for (const p of puffs) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  puffs = puffs.filter(p => p.life > 0);
  // Blick folgt dem Ziel, die Ebenen verschieben sich dabei gegeneinander
  view.ox = Math.round(-aim.yaw * 90); view.oy = Math.round(aim.pitch * 60 - 8); view.camX = aim.yaw * 14;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function turn(dy, dp) {
  aim.yaw = clamp(aim.yaw + dy, -S.LIMIT.yaw, S.LIMIT.yaw);
  aim.pitch = clamp(aim.pitch + dp, S.LIMIT.pitchMin, S.LIMIT.pitchMax);
}

// ---- Bild ---------------------------------------------------------------
function dither(x, y, r, c) {             // Rauch als Schachbrett-Scheibe
  ctx.fillStyle = c; x = Math.round(x); y = Math.round(y); r = Math.round(r);
  for (let j = -r; j <= r; j += 2) { const w = Math.floor(Math.sqrt(r * r - j * j)); for (let i = -w; i <= w; i += 4) ctx.fillRect(x + i + (j & 2), y + j, 2, 2); }
}
function draw() {
  A.paintWorld(ctx, t, calm);
  A.paintMarks(ctx, false);
  let ballDrawn = !ball;
  for (let li = 2; li >= 0; li--) {
    const z = S.LAYERS[li].z;
    if (!ballDrawn && ball.z >= z) { drawBall(); ballDrawn = true; }
    A.paintLayer(ctx, g, li, t);
    const s = S.LAYERS[li].px, o = A.layerOrigin(li);
    for (const h of rubble) if (h.layer === li) for (let i = 0; i < 13; i++) A.drawBlock(ctx, o.x + h.col * 64 * s / 8 + ((i * 37) % 60) * s / 8, o.y - ((i * 5) % 3) * 3 - s + 2, s, i % 4 ? 'stein' : 'holz', li, i, i * 3);
    for (const b of bits) if (b.layer === li && !(b.rest && b.life < 0.6 && (t * 12 | 0) % 2)) {
      const p = A.project(b.x, b.y, b.z), q = Math.max(3, Math.round(p.s * 0.9));
      if (b.m === 'eisen') { ctx.fillStyle = C.eisen[1]; ctx.fillRect(p.x - 3 | 0, p.y - 1 | 0, 7, 3); ctx.fillStyle = C.eisen[4]; ctx.fillRect(p.x - 3 | 0, p.y - 1 | 0, 6, 1); }
      else if (b.m === 'glas') { ctx.fillStyle = C.licht; ctx.fillRect(p.x | 0, p.y | 0, 2, 2); }
      else A.drawBlock(ctx, Math.round(p.x - q / 2), Math.round(p.y - q / 2), q, b.m, li, b.gx, b.gy);
    }
    for (const u of puffs) if (Math.abs(u.z + 0.4 - z) < 3 || (li === 0 && u.z < z - 3) || (li === 2 && u.z > z + 3)) { const p = A.project(u.x, u.y, u.z); dither(p.x, p.y, u.r * (1.3 - u.life / u.max * 0.6), u.col); }
  }
  if (xray) statik();
  A.paintMarks(ctx, true);
  if (mark && mode === 'zielen') { const p = A.project(mark.x, mark.y, mark.z), x = Math.round(p.x), y = Math.round(p.y); for (const [i, j] of [[-3, -3], [3, -3], [-3, 3], [3, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]]) { ctx.fillStyle = C.nacht; ctx.fillRect(x + i, y + j + 1, 2, 2); ctx.fillStyle = C.rot; ctx.fillRect(x + i, y + j, 2, 2); } }
  if (mode === 'zielen') cross();
  tip = A.cannon(ctx, aim.yaw, aim.pitch, recoil);
  if (!ballDrawn) drawBall();
  if (recoil > 0.7) { A.disc(ctx, tip.x, tip.y - 6, 20, C.glut); A.disc(ctx, tip.x, tip.y - 8, 12, C.licht); }
  windDust();
  if (flash > 0 && !calm) { ctx.globalAlpha = flash * 0.4; ctx.fillStyle = C.herzHell; ctx.fillRect(0, 0, W, view.H); ctx.globalAlpha = 1; }

  const k = calm ? 0 : shake, sx = Math.round(R(-k, k) * 0.5), sy = Math.round(R(-k, k) * 0.5), H = view.H;
  let x = 0, y = 0, w = W / zoom, h = H / zoom;
  if (focus) { const p = A.project(focus.x, focus.y, Math.max(20, focus.z)); x = clamp(p.x - w / 2, 0, W - w); y = clamp(p.y - h / 2, 0, H - h); }
  out.imageSmoothingEnabled = false;
  out.fillStyle = C.nacht; out.fillRect(0, 0, W, H);
  out.drawImage(low, x, y, w, h, sx, sy, W, H);
}
function drawBall() {
  trail.forEach((p, i) => { if (i % 2) dither(p.x, p.y, p.r * i / trail.length, C.stein[4]); });
  const p = ballScreen(ball), r = Math.round(p.r);
  A.disc(ctx, p.x, p.y, r + 1, C.licht); A.disc(ctx, p.x, p.y, r, C.nacht); A.disc(ctx, p.x - r * 0.2, p.y - r * 0.2, Math.max(1, Math.round(r * 0.6)), C.eisen[1]);
  ctx.fillStyle = C.eisen[4]; ctx.fillRect(Math.round(p.x - r * 0.5), Math.round(p.y - r * 0.5), 2, 2);
}
function cross() {                        // zeigt die gerade Linie des Rohrs, ohne Fall und Wind
  const d = S.LAYERS[0].z - S.MUZZLE.z, p = A.project(S.MUZZLE.x + Math.tan(aim.yaw) * d, S.MUZZLE.y + Math.tan(aim.pitch) / Math.cos(aim.yaw) * d, S.LAYERS[0].z);
  const x = Math.round(p.x), y = Math.round(p.y);
  const line = (a, b, w, h) => { ctx.fillStyle = C.nacht; ctx.fillRect(x + a - 1, y + b - 1, w + 2, h + 2); ctx.fillStyle = C.knochen; ctx.fillRect(x + a, y + b, w, h); };
  line(-1, -1, 2, 2); line(-15, -1, 8, 2); line(7, -1, 8, 2); line(-1, -13, 2, 6);
  for (let i = 1; i <= 4; i++) line(-(i % 2 ? 3 : 5), i * 16, i % 2 ? 6 : 10, 1);
}
function windDust() {
  if (calm) return;
  const v = g.wind * 60; ctx.fillStyle = C.sky[8];
  for (let i = 0; i < 16; i++) { const x = ((i * 53 + t * v * (0.7 + i % 3 * 0.3)) % W + W) % W, y = (i * 71 + Math.sin(t + i) * 8) % 300 + 20; ctx.fillRect(x | 0, y | 0, 1 + Math.round(Math.abs(g.wind) * 5), 1); }
}
function statik() {                       // Balken je Raum: Tragkraft, Strich = Einsturzgrenze
  for (const r of g.rooms) {
    if (!r.up || g.rooms.some(o => o.up && o.layer < r.layer && o.col === r.col && o.row === r.row)) continue;
    const s = S.LAYERS[r.layer].px, o = A.layerOrigin(r.layer), x = o.x + r.col * S.RW * s + 6, y = o.y - r.row * S.RH * s - 11, w = S.RW * s - 12;
    const v = clamp(S.strength(r), 0, 1), n = S.needed(g, r);
    ctx.fillStyle = C.nacht; ctx.fillRect(x - 2, y - 2, w + 4, 9);
    ctx.fillStyle = v - n > 0.25 ? C.gruen : v > n ? C.licht : C.rot; ctx.fillRect(x, y, Math.round(w * v), 5);
    ctx.fillStyle = C.knochen; ctx.fillRect(x + Math.round(w * n), y - 2, 1, 9);
    if (r.brace?.seen) { ctx.fillStyle = C.nacht; ctx.fillRect(x - 2, y - 13, 11, 11); ctx.fillStyle = C.eisen[4]; ctx.fillRect(x, y - 11, 2, 7); ctx.fillRect(x + 5, y - 11, 2, 7); ctx.fillRect(x, y - 8, 7, 2); }
  }
}

// ---- Eingabe ------------------------------------------------------------
let drag = null;
cv.addEventListener('pointerdown', e => { if (mode !== 'zielen') return; Ton.wake(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id || mode !== 'zielen') return;
  const k = W / cv.clientWidth * 0.0042;
  turn((e.clientX - drag.x) * k, -(e.clientY - drag.y) * k); drag.x = e.clientX; drag.y = e.clientY;
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { drag = null; });
addEventListener('keydown', e => {
  if (e.key.startsWith('Arrow') && mode === 'zielen') { held.add(e.key); e.preventDefault(); }
  if (e.key === 'Shift') held.add('Shift');
  if (e.code === 'Space' && mode === 'zielen' && !e.repeat && !['ton', 'statik'].includes(document.activeElement.id)) { e.preventDefault(); shoot(); }
});
addEventListener('keyup', e => held.delete(e.key));
addEventListener('blur', () => held.clear());
$('feuer').onclick = shoot;
$('statik').onclick = () => { xray = !xray; $('statik').setAttribute('aria-pressed', xray); if (xray) say('Balken: Tragkraft. Strich: hier stürzt der Raum ein.'); };
$('ton').onclick = () => { Ton.wake(); $('ton').setAttribute('aria-pressed', Ton.toggle()); };
const begin = seed => { $('start').hidden = $('ende').hidden = true; mode = 'zielen'; if (seed != null) reset(seed); hud(); cv.focus({ preventScroll: true }); };
$('los').onclick = () => { Ton.wake(); begin(); };
$('neu').onclick = () => begin(fresh());
$('nochmal').onclick = () => begin(g.seed);
for (const k of ['speed', 'gravity', 'wind', 'blast']) {
  const i = $('w-' + k), show = () => { $('o-' + k).textContent = S.TUNE[k].toLocaleString('de'); };
  i.value = S.TUNE[k]; show(); i.oninput = () => { S.TUNE[k] = +i.value; show(); };
}

function fit() {
  const h = innerHeight, w = Math.min(innerWidth, h * 0.62), H = Math.round(clamp(W * h / w, 435, 620));
  stage.style.width = w + 'px';
  low.width = cv.width = W; low.height = cv.height = H;
  view.H = H; view.hor = Math.round(H * 0.385);
}
addEventListener('resize', fit);

let last = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  update(dt); draw();
  requestAnimationFrame(frame);
}
function boot(d) {
  fit();
  const q = new URLSearchParams(location.search).get('burg');
  reset(q ? +q : fresh(), d?.g && !d.g.over ? d.g : null);
  if (d?.g && !d.g.over && d.playing) begin();
  requestAnimationFrame(frame);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ g, playing: mode !== 'start' && mode !== 'ende' }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
if (location.search.includes('test')) window.probe = { get g() { return g; }, get mode() { return mode; }, aim, shoot, S, react };
