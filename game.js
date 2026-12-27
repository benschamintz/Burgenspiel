// Ablauf, Eingabe, Kamera und Effekte der Schussprobe
import * as S from './sim.js';
import * as A from './art.js';
import * as Ton from './sound.js';
import { MOODS, grain } from './stil.js';

const { W, view, pal } = A;
const $ = id => document.getElementById(id);
const stage = $('spiel'), cv = $('bild'), out = cv.getContext('2d');
const low = document.createElement('canvas'), ctx = low.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MAX_BITS = 520;                     // feste Obergrenze für Trümmer
const query = new URLSearchParams(location.search);

let g, ball = null, bits = [], puffs = [], rings = [], rubble = [], path = [], mark = null, focus = null;
let mode = 'start', t = 0, shake = 0, kick = 0, recoil = 0, flash = 0, wait = 0, stop = 0, slow = 0, zoom = 1, xray = false, tip = { x: W / 2, y: 400 }, msgT = 0;
let storm = { next: 4, k: 0, x: 0, on: 0 };
const aim = { yaw: 0, pitch: 0.24 };

function reset(seed, moodNo, level, saved) {
  g = saved || S.newGame(seed, level);
  g.mood ??= moodNo;
  A.setMood(g.mood);
  document.documentElement.style.setProperty('--ton', pal.ui);
  $('stimmung').textContent = MOODS[g.mood % MOODS.length].name;
  ball = mark = focus = null; bits = []; puffs = []; rings = []; rubble = []; path = []; zoom = 1; wait = stop = slow = 0;
  bakeAll(); hud();
}
const bakeAll = () => S.LAYERS.forEach((_, i) => A.bake(g, i));
const fresh = () => Math.floor(Math.random() * 1e9);

function hud() {
  const wd = Math.round(g.wind * S.TUNE.wind * 10) / 10, n = Math.abs(wd) < 0.4 ? 0 : Math.ceil(Math.abs(g.wind) * 3), pc = Math.round(S.intact(g) * 100);
  $('schuesse').textContent = g.max - g.shots;
  $('wind').textContent = n ? (wd < 0 ? '←'.repeat(n) + ' ' : '') + Math.abs(wd).toLocaleString('de') + (wd > 0 ? ' ' + '→'.repeat(n) : '') : 'still';
  $('burg').style.width = pc + '%'; $('burgzahl').textContent = `Burg ${pc} %`;
  $('helden').textContent = `${S.heroesLeft(g)}/3`; $('herz').textContent = `${S.heartLeft(g)}/2`;
  $('feuer').disabled = mode !== 'zielen';
  $('feuer').style.setProperty('--glut', Math.round(g.glut * 100) + '%');
  $('feuer').classList.toggle('heiss', g.glut >= 1); $('feuertext').textContent = g.glut >= 1 ? 'Glut!' : 'Feuer';
}
function say(text) { $('meldung').textContent = text; $('meldung').className = 'da'; msgT = 2; }

// ---- Effekte ------------------------------------------------------------
const R = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function bit(layer, x, y, m, delay = 0, force = 0.3, from = null) {
  if (bits.length >= MAX_BITS) bits.shift();
  const dx = from ? (x - from.x) * 5 : R(-6, 6), dy = from ? (y - from.y) * 4 + 5 : R(0, 9);
  bits.push({ layer, x, y, z: S.LAYERS[layer].z - 0.4, vx: (dx + R(-3, 3)) * force, vy: (dy + R(0, 6)) * force, vz: -R(4, 17) * force, m, delay, life: R(2, 4), size: R(0.45, 1.05), k: Math.floor(R(0, 9)), rest: false });
}
function puff(x, y, z, n, size, col, spread = 2, rise = 2) {
  if (puffs.length > 260) puffs.splice(0, n);
  for (let i = 0; i < n; i++) { const max = R(0.5, 1.5); puffs.push({ x: x + R(-spread, spread), y: y + R(-spread, spread) * 0.6, z: z - 0.4, vx: R(-2.5, 2.5) + g.wind * 3, vy: R(0.3, rise), r: R(size * 0.5, size), life: max, max, col: typeof col === 'string' ? col : any(col) }); }
}
const ember = (x, y, z, n) => { for (let i = 0; i < n; i++) puffs.push({ x, y, z: z - 0.5, vx: R(-13, 13), vy: R(-2, 16), r: 0, life: R(0.3, 1), max: 1, col: any(pal.licht.slice(1)), fall: 16 }); };
const smoke = () => [pal.nebel[1], pal.nebel[2], pal.stein[1][2], pal.stein[1][3]];

function react(ev) {
  const seen = new Set(), hit = ev.find(e => ['treffer', 'innen', 'eisen', 'schwachstelle', 'pulver'].includes(e.t));
  let text = '', baked = false;
  for (const e of ev) {
    const first = !seen.has(e.t); seen.add(e.t);
    const li = e.layer ?? e.r?.layer, z = li != null ? S.LAYERS[li].z : e.z;
    const rx = e.r ? S.roomX(e.r) + 4 : e.x, ry = e.r ? S.roomY(e.r) + 3 : e.y;
    if (!['vorbei', 'boden', 'ende', 'geschenkt'].includes(e.t)) baked = true;
    if (['treffer', 'abprall', 'bolzen', 'eisen', 'schwachstelle', 'innen', 'boden'].includes(e.t)) mark = { x: e.x, y: e.y, z };
    switch (e.t) {
      case 'block': bit(li, e.x, e.y, e.m, 0, 1, hit); break;
      case 'treffer':
        puff(e.x, e.y, z, e.glut ? 20 : 9, e.glut ? 16 : 10, smoke(), e.glut ? 3 : 1.6); ember(e.x, e.y, z, e.glut ? 46 : 18);
        rings.push({ x: e.x, y: e.y, z, r: 2, v: e.glut ? 230 : 150, life: 1 });
        if (e.glut) puff(e.x, e.y, z, 12, 13, pal.licht.slice(1), 2.5);
        stop = e.glut ? 0.13 : 0.075; shake = e.glut ? 15 : 9; kick = e.glut ? 0.22 : 0.12; flash = e.glut ? 0.9 : 0.45;
        Ton.play(e.glut ? 'glut' : 'treffer'); buzz(e.glut ? 60 : 25); break;
      case 'boden': puff(e.x, e.y + 0.3, z, 9, 9, [pal.fels[2], pal.fels[3], pal.nebel[1]], 1); shake = 4; Ton.play('boden'); text ||= 'In den Fels'; break;
      case 'vorbei': text ||= 'Vorbei'; break;
      case 'abprall': spark(e, z); text = 'Die Panzerplatte hält. Ziel auf die Bolzen!'; break;
      case 'bolzen': spark(e, z); text = 'Ein Bolzen ist ab!'; break;
      case 'platte': for (let i = 0; i < 18; i++) bit(li, rx + R(-2, 2), ry + R(-2, 2), 'eisen', 0, 0.6); Ton.play('bruch'); text = 'Die Panzerplatte fällt!'; break;
      case 'eisen': spark(e, z); text = 'Eisen! Triff das leuchtende Schloss.'; break;
      case 'schwachstelle': spark(e, z); break;
      case 'bruch': for (let i = 0; i < 18; i++) bit(li, rx + R(-3, 3), ry + R(-2, 2), 'eisen', 0, 1); Ton.play('bruch'); text = 'Bewehrung gebrochen!'; break;
      case 'bewehrung': text ||= 'Unter der Mauer steckt eine Bewehrung.'; break;
      case 'haelt': text = 'Die Bewehrung hält den Raum noch.'; break;
      case 'einsturz': {
        const lag = e.r.row * 0.16;
        e.cells.forEach((c, i) => { const y = Math.floor(i / S.RW); if (c.hp > 0) bit(li, S.roomX(e.r) + i % S.RW + 0.5, S.roomY(e.r) + y + 0.5, c.m, y * 0.045 + lag, 0.34); });
        const h = A.spireOf(e.r); for (let y = 0; y < h; y++) for (let i = 0; i < 3; i++) bit(li, rx + R(-1, 1) * 2.4 * (1 - y / h), S.roomY(e.r) + S.RH + y, 'stein', 0.25 + lag + y * 0.02, 0.4);
        puff(rx, S.roomY(e.r) + 1, z, 20, 17, smoke(), 4.5, 3); puff(rx, 0, z, 10, 20, smoke(), 6, 1);
        if (e.r.row === 0) rubble.push({ layer: li, col: e.r.col });
        shake = 17; kick = 0.16; if (first) { Ton.play('einsturz'); buzz([40, 30, 90]); } text = 'Einsturz!'; break;
      }
      case 'pulver': puff(e.x, e.y, z, 22, 21, pal.licht.slice(1), 4, 5); puff(e.x, e.y, z, 16, 22, smoke(), 5, 4); ember(e.x, e.y, z, 60); rings.push({ x: e.x, y: e.y, z, r: 4, v: 300, life: 1 });
        flash = 1; stop = 0.16; shake = 20; kick = 0.28; Ton.play('explosion'); buzz([80, 30, 120]); text = 'Das Pulverlager geht hoch!'; break;
      case 'held': puff(e.x, e.y, z, 9, 8, pal.robe.slice(3), 1.2, 4); Ton.play('held'); text = 'Ein Held ist ausgeschaltet!'; break;
      case 'angeschlagen': puff(e.x, e.y, z, 12, 9, pal.herz.slice(1), 1.8, 4); shake = 11; stop = 0.1; Ton.play('herz'); text = 'Das Burgherz ist gesprungen!'; break;
      case 'herz': puff(e.x, e.y, z, 34, 17, pal.herz.slice(1), 4.5, 6); ember(e.x, e.y, z, 40); rings.push({ x: e.x, y: e.y, z, r: 3, v: 260, life: 1 }); flash = 1; stop = 0.2; shake = 18; Ton.play('herz'); text = 'Das Burgherz zerspringt!'; break;
      case 'ende': if (e.how !== 'verloren') { slow = 1.1; Ton.play('sieg'); } break;
    }
  }
  if (baked) bakeAll();
  if (g.glut >= 1 && !g.told) { g.told = true; Ton.play('geladen'); text ||= 'Glutkugel geladen!'; }
  if (g.glut < 1) g.told = false;
  if (text) say(seen.has('geschenkt') ? text + ' Schuss geschenkt.' : text);
  hud();
}
function spark(e, z) { ember(e.x, e.y, z, 26); puff(e.x, e.y, z, 3, 5, pal.eisen[0][5], 0.6); shake = 7; stop = 0.05; Ton.play('eisen'); buzz(20); }
function buzz(p) { try { if (!calm) navigator.vibrate?.(p); } catch { /* nicht erlaubt */ } }

// ---- Schuss -------------------------------------------------------------
function shoot() {
  if (mode !== 'zielen') return;
  Ton.wake(); Ton.play('schuss'); buzz(18);
  ball = S.fire(g, aim.yaw, aim.pitch); path = []; focus = null; mode = 'flug'; recoil = 1; shake = 7; flash = 0.4; hud();
  for (let i = 0; i < 9; i++) puffs.push({ sx: tip.x + R(-9, 9), sy: tip.y + R(-9, 6), vx: R(-22, 22), vy: -R(8, 40), r: R(6, 13), life: R(0.35, 0.9), max: 0.9, col: any([...smoke(), pal.licht[1]]), screen: true });
}
const ballScreen = b => { const p = A.project(b.x, b.y, b.z); return { x: p.x, y: p.y, r: S.BALL_R * p.s }; };   // nur Perspektive, keine Schummelei
function finish() {
  if (g.over) {
    const how = g.over, rooms = g.rooms.filter(r => !r.up).length;
    $('titel').textContent = how === 'verloren' ? 'Die Burg steht' : 'Gefallen';
    $('bilanz').textContent = (how === 'herz' ? 'Das Burgherz ist zersprungen' : how === 'helden' ? 'Alle Helden sind ausgeschaltet' : 'Das Pulver ist verschossen')
      + `. ${g.shots} ${g.shots === 1 ? 'Schuss' : 'Schüsse'} verbraucht, ${rooms} von 10 Räumen eingestürzt.` + (how === 'verloren' ? '' : ' Die nächste Burg ist stärker bewehrt.');
    if (how === 'verloren') Ton.play('ende');
    mode = 'ende'; $('ende').hidden = false; $('neu').focus({ preventScroll: true });
  } else { S.nextWind(g); mode = 'zielen'; }
  hud();
}

// ---- Takt ---------------------------------------------------------------
const held = new Set();
function update(real) {
  t += real;
  if ((msgT -= real) < 0) $('meldung').className = '';
  shake = Math.max(0, shake - real * 26); kick = Math.max(0, kick - real * 0.7); recoil = Math.max(0, recoil - real * 3.4); flash = Math.max(0, flash - real * 4);
  if (mode !== 'ende' && mode !== 'start') {
    const v = (held.has('Shift') ? 0.05 : 0.2) * real;
    if (held.has('ArrowLeft')) turn(-v, 0); if (held.has('ArrowRight')) turn(v, 0);
    if (held.has('ArrowUp')) turn(0, v); if (held.has('ArrowDown')) turn(0, -v);
  }
  if (stop > 0) { stop -= real; return; }  // Trefferstopp: ein Wimpernschlag Stillstand
  if (slow > 0) slow -= real;
  const dt = real * (slow > 0 ? 0.35 : 1);
  if (ball) {
    path.push({ x: ball.x, y: ball.y, z: ball.z, t });
    const ev = S.step(g, ball, dt);
    if (ball.done) { path.push({ x: ball.x, y: ball.y, z: ball.z, t }); focus = { x: ball.x, y: ball.y, z: ball.z }; }
    if (ev.length) react(ev);
    if (ball.done) { ball = null; mode = 'nachhall'; wait = g.over ? 2 : ev.some(e => ['einsturz', 'pulver'].includes(e.t)) ? 0.8 : 0.28; }
  } else if (mode === 'nachhall' && (wait -= dt) < 0) finish();
  const near = mode === 'nachhall' && (g.over || wait > 0.3);   // im Flug steht die Kamera still
  zoom += ((near && !calm ? 1.3 : 1) - zoom) * Math.min(1, dt * (near ? 5 : 7));
  for (const b of bits) {
    if ((b.delay -= dt) > 0) continue;
    if (b.rest) { b.life -= dt; continue; }
    b.vy -= 24 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    const ground = b.z > S.CRAG.z && Math.abs(b.x) < S.CRAG.half;
    if (ground && b.y < 0.3 && b.y > -1.2) { b.y = 0.3; if (b.vy < -6) { b.vy *= -0.3; b.vx *= 0.6; b.vz *= 0.8; } else b.rest = true; }
    if (b.y < -22) b.life = 0;             // über die Klippe in den Nebel
  }
  bits = bits.filter(b => b.life > 0);
  for (const p of puffs) { if (p.screen) { p.sx += p.vx * dt; p.sy += p.vy * dt; } else { if (p.fall) p.vy -= p.fall * dt; p.x += p.vx * dt; p.y += p.vy * dt; } p.life -= dt; }
  puffs = puffs.filter(p => p.life > 0);
  for (const r of rings) { r.r += r.v * dt; r.life -= dt * 3.2; } rings = rings.filter(r => r.life > 0);
  if (A.mood.id === 'sturm' && !calm) {
    storm.on -= dt;
    if ((storm.next -= dt) < 0) { storm = { next: R(6, 13), k: Math.floor(R(0, 1e6)), x: R(20, 150), on: 0.32 }; if (mode !== 'start') Ton.play('donner'); }
  }
  // Blick folgt dem Ziel, die Ebenen verschieben sich dabei gegeneinander
  A.look(aim.yaw, aim.pitch);
}
function turn(dy, dp) {
  aim.yaw = clamp(aim.yaw + dy, -S.LIMIT.yaw, S.LIMIT.yaw);
  aim.pitch = clamp(aim.pitch + dp, S.LIMIT.pitchMin, S.LIMIT.pitchMax);
}

// ---- Bild ---------------------------------------------------------------
function cloud(x, y, r, c, a) {           // Rauch aus Filmkorn
  ctx.fillStyle = c; x = Math.round(x); y = Math.round(y); r = Math.round(r);
  if (r < 2) { ctx.fillRect(x, y, r < 1 ? 1 : 2, r < 1 ? 2 : 2); return; }
  for (let j = -r; j <= r; j += 2) { const w = Math.floor(Math.sqrt(r * r - j * j)); for (let i = -w; i <= w; i += 2) if (grain((x + i) >> 1, (y + j) >> 1) + 0.5 < a * (1.25 - Math.hypot(i, j) / r * 0.7)) ctx.fillRect(x + i, y + j, 2, 2); }
}
function draw() {
  A.paintSky(ctx, t, calm);
  if (storm.on > 0 && A.mood.id === 'sturm' && (storm.on > 0.2 || storm.on < 0.1)) A.bolt(ctx, storm.k, storm.x, view.hor + view.oy - 60);
  if (A.mood.id === 'glut' || A.mood.id === 'mond') A.dragon(ctx, t, calm);
  A.paintFar(ctx, t, calm);
  let shown = !ball;
  for (let li = 2; li >= 0; li--) {
    const L = S.LAYERS[li], s = L.px, o = A.layerOrigin(li);
    if (!shown && ball.z >= L.z) { drawBall(); shown = true; }
    A.paintLayer(ctx, g, li, t, calm);
    for (const h of rubble) if (h.layer === li) for (let i = 0; i < 22; i++) { const q = Math.round(s * (0.6 + (i * 7 % 5) * 0.12)), x = (i * 37) % 62, hill = (1 - Math.abs(x - 31) / 31) * 1.6; A.chunk(ctx, Math.round(o.x + (h.col * 8 + x / 8) * s), Math.round(o.y - q + 2 - ((i * 5) % 4) / 3 * hill * s), q, i % 7 ? 'stein' : 'holz', li, i); }
    for (const b of bits) if (b.layer === li && b.z > 6 && !(b.rest && b.life < 0.6 && (t * 12 | 0) % 2)) { const p = A.project(b.x, b.y, b.z), q = Math.max(2, Math.round(p.s * b.size)); if (p.y < view.H) A.chunk(ctx, Math.round(p.x - q / 2), Math.round(p.y - q / 2), q, b.m, li, b.k); }
    for (const u of puffs) if (!u.screen && (Math.abs(u.z + 0.4 - L.z) < 3 || (li === 0 && u.z < L.z - 3) || (li === 2 && u.z > L.z + 3))) { const p = A.project(u.x, u.y, u.z), k = u.life / u.max; cloud(p.x, p.y, u.r * (1.35 - k * 0.6), u.col, Math.min(1, k * 1.5)); }
  }
  for (const r of rings) { const p = A.project(r.x, r.y, r.z), n = Math.round(r.r * 3); ctx.fillStyle = pal.licht[2]; for (let i = 0; i < n; i++) if (grain(i, r.r | 0) + 0.5 < r.life) { const a = i / n * 6.283; ctx.fillRect(Math.round(p.x + Math.cos(a) * r.r), Math.round(p.y + Math.sin(a) * r.r), 2, 2); } }
  if (xray) statik();
  smokeTrail();
  A.paintFront(ctx);
  const free = mode === 'zielen' || mode === 'nachhall';
  if (mark && mode === 'zielen') { const p = A.project(mark.x, mark.y, mark.z), x = Math.round(p.x), y = Math.round(p.y); for (const [c, d] of [[pal.nacht, 1], [pal.robe[5], 0]]) { ctx.fillStyle = c; for (let i = -3; i <= 3; i++) { ctx.fillRect(x + i, y + i + d, 2, 1); ctx.fillRect(x + i, y - i + d, 2, 1); } } }
  if (free && !g.over) cross();
  tip = A.cannon(ctx, aim.yaw, aim.pitch, recoil, g.glut >= 1 && !ball, t);
  if (!shown) drawBall();
  for (const u of puffs) if (u.screen) cloud(u.sx, u.sy, u.r * (1.6 - u.life / u.max), u.col, u.life / u.max * 1.3);
  if (recoil > 0.72) { const r = Math.round(26 * recoil); A.disc(ctx, tip.x, tip.y, r, pal.licht[1]); A.disc(ctx, tip.x, tip.y - 3, Math.round(r * 0.65), pal.licht[2]); }
  drift();
  if (flash > 0 && !calm) { ctx.globalAlpha = flash * 0.3; ctx.fillStyle = pal.licht[2]; ctx.fillRect(0, 0, W, view.H); ctx.globalAlpha = 1; }

  const k = calm ? 0 : shake, sx = Math.round(Math.sin(t * 91) * k * 0.55), sy = Math.round(Math.cos(t * 77) * k * 0.55), H = view.H, z = zoom + (calm ? 0 : kick);
  let x = 0, y = 0; const w = W / z, h = H / z;
  if (focus) { const p = A.project(focus.x, focus.y, Math.max(20, focus.z)); x = clamp(p.x - w / 2 + sx, 0, W - w); y = clamp(p.y - h / 2 + sy, 0, H - h); }
  out.imageSmoothingEnabled = false;
  out.drawImage(low, 0, 0, W, H);          // füllt den Rand beim Wackeln
  out.drawImage(low, x, y, w, h, z > 1.03 ? 0 : sx, z > 1.03 ? 0 : sy, W, H);
}
function smokeTrail() {                   // Rauchspur liegt auf der echten Bahn; beim Zielen bleibt sie als Punkte stehen
  path.forEach((q, i) => {
    const p = A.project(q.x, q.y, q.z), age = t - q.t;
    if (age < 0.7) cloud(p.x, p.y, Math.max(1, S.BALL_R * p.s * (0.45 + age * 0.9)), ball?.glut ? pal.licht[1] : pal.nebel[2], 0.6 - age * 0.85);
    else if (mode === 'zielen' && i % 4 === 0 && q.z > 12) { ctx.fillStyle = pal.nacht; ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3); ctx.fillStyle = pal.robe[5]; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
  });
}
function drawBall() {
  const hot = ball.glut;
  const p = ballScreen(ball), r = Math.max(3, Math.round(p.r)) + (hot ? 2 : 0);
  A.disc(ctx, p.x, p.y, r + 1, hot ? pal.licht[1] : pal.nacht); A.disc(ctx, p.x, p.y, r, hot ? pal.licht[2] : pal.eisen[0][1]); A.disc(ctx, p.x - r * 0.25, p.y - r * 0.25, Math.max(1, Math.round(r * 0.55)), hot ? '#ffffff' : pal.eisen[0][3]);
  if (!hot) { ctx.fillStyle = pal.eisen[0][6]; ctx.fillRect(Math.round(p.x - r * 0.55), Math.round(p.y - r * 0.55), 2, 2); }
}
function cross() {                        // zeigt den Einschlag bei Windstille; den Wind musst du selbst vorhalten
  const a = S.aimPoint(g, aim.yaw, aim.pitch), p = A.project(a.x, a.y, a.z), x = Math.round(p.x), y = Math.round(p.y), c = mode === 'zielen' ? pal.knochen : pal.nebel[2];
  const line = (i, j, w, h) => { ctx.fillStyle = pal.nacht; ctx.fillRect(x + i - 1, y + j - 1, w + 2, h + 2); ctx.fillStyle = c; ctx.fillRect(x + i, y + j, w, h); };
  line(-1, -1, 2, 2); line(-17, -1, 9, 2); line(8, -1, 9, 2); line(-1, -17, 2, 9); line(-1, 8, 2, 9);
}
function drift() {                        // Asche und Flocken im Wind
  if (calm) return;
  const v = g.wind * 75;
  for (let i = 0; i < 26; i++) { const x = ((i * 53 + t * v * (0.6 + i % 3 * 0.4) + Math.sin(t * 0.8 + i) * 6) % W + W) % W, y = (i * 71 + t * (6 + i % 5 * 3)) % (view.H - 90); ctx.fillStyle = i % 6 ? pal.nebel[3] : pal.licht[1]; ctx.fillRect(x | 0, y | 0, 1 + Math.round(Math.abs(g.wind) * 4), 1); }
}
function statik() {                       // Balken je Raum: Tragkraft, Strich = Einsturzgrenze
  for (const r of g.rooms) {
    if (!r.up || g.rooms.some(o => o.up && o.layer < r.layer && o.col === r.col && o.row === r.row)) continue;
    const s = S.LAYERS[r.layer].px, o = A.layerOrigin(r.layer), x = o.x + r.col * S.RW * s + 6, y = o.y - r.row * S.RH * s - 12, w = S.RW * s - 12;
    const v = clamp(S.strength(r), 0, 1), n = S.needed(g, r);
    ctx.fillStyle = pal.nacht; ctx.fillRect(x - 2, y - 2, w + 4, 9);
    ctx.fillStyle = v - n > 0.25 ? pal.knochen : v > n ? pal.licht[1] : pal.robe[5]; ctx.fillRect(x, y, Math.round(w * v), 5);
    ctx.fillStyle = pal.robe[5]; ctx.fillRect(x + Math.round(w * n), y - 2, 2, 9);
    if (r.brace?.seen) { ctx.fillStyle = pal.nacht; ctx.fillRect(x - 2, y - 13, 11, 11); ctx.fillStyle = pal.eisen[0][5]; ctx.fillRect(x, y - 11, 2, 7); ctx.fillRect(x + 5, y - 11, 2, 7); ctx.fillRect(x, y - 8, 7, 2); }
  }
}

// ---- Eingabe ------------------------------------------------------------
let drag = null;
cv.addEventListener('pointerdown', e => { if (mode === 'start' || mode === 'ende') return; Ton.wake(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const k = W / cv.clientWidth * 0.0036;
  turn((e.clientX - drag.x) * k, -(e.clientY - drag.y) * k); drag.x = e.clientX; drag.y = e.clientY;
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { drag = null; });
addEventListener('keydown', e => {
  const play = mode !== 'start' && mode !== 'ende';
  if (e.key.startsWith('Arrow') && play) { held.add(e.key); e.preventDefault(); }
  if (e.key === 'Shift') held.add('Shift');
  if (e.code === 'Space' && play && !['ton', 'statik'].includes(document.activeElement.id)) { e.preventDefault(); if (!e.repeat) shoot(); }
});
addEventListener('keyup', e => held.delete(e.key));
addEventListener('blur', () => held.clear());
$('feuer').onclick = shoot;
$('statik').onclick = () => { xray = !xray; $('statik').setAttribute('aria-pressed', xray); if (xray) say('Balken: Tragkraft. Roter Strich: hier stürzt der Raum ein.'); };
$('ton').onclick = () => { Ton.wake(); $('ton').setAttribute('aria-pressed', Ton.toggle()); };
const begin = () => { $('start').hidden = $('ende').hidden = true; mode = 'zielen'; hud(); cv.focus({ preventScroll: true }); };
$('los').onclick = () => { Ton.wake(); begin(); };
$('neu').onclick = () => { reset(fresh(), g.mood + 1, g.over === 'verloren' ? g.level : g.level + 1); begin(); };
$('nochmal').onclick = () => { reset(g.seed, g.mood, g.level); begin(); };
for (const k of ['speed', 'gravity', 'wind', 'blast']) {
  const i = $('w-' + k), show = () => { $('o-' + k).textContent = S.TUNE[k].toLocaleString('de'); };
  i.value = S.TUNE[k]; show(); i.oninput = () => { S.TUNE[k] = +i.value; show(); };
}

function fit() {
  const h = innerHeight, w = Math.min(innerWidth, h * 0.62), H = Math.round(clamp(W * h / w, 435, 620));
  stage.style.width = w + 'px';
  low.width = cv.width = W; low.height = cv.height = H;
  view.H = H; view.hor = Math.round(H * 0.475);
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
  const keep = d?.g && !d.g.over && d.g.max ? d.g : null, seed = query.get('burg');
  reset(seed ? +seed : fresh(), +(query.get('stimmung') ?? 0), 0, keep);
  if (keep && d.playing) begin();
  requestAnimationFrame(frame);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ g, playing: mode !== 'start' && mode !== 'ende' }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
if (query.has('test')) window.probe = { get g() { return g; }, get mode() { return mode; }, aim, shoot, S, bakeAll };
