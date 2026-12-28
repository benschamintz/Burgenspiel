// Ablauf, Eingabe, Kamera und Effekte
import * as S from './sim.js';
import * as A from './art.js';
import * as Ton from './sound.js';
import { MOODS, FEST, grain, glyph } from './stil.js';
import { ARTEN, KNOTEN, knoten } from './skills.js';
import { baum, icon } from './baum.js';

const { view, pal } = A;
const $ = id => document.getElementById(id);
const stage = $('spiel'), cv = $('bild'), out = cv.getContext('2d');
const low = document.createElement('canvas'), ctx = low.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MAX_BITS = 520;                     // feste Obergrenze für Trümmer
const query = new URLSearchParams(location.search);

let g, balls = [], art = 'kugel', bits = [], puffs = [], rings = [], rubble = [], mark = null, focus = null;
let mode = 'start', t = 0, shake = 0, kick = 0, recoil = 0, flash = 0, wait = 0, stop = 0, slow = 0, zoom = 1, xray = false, tip = { x: 135, y: 400 }, msgT = 0, turned = false, fahrt = 0, budget = 1, grollen = 0;
const blick = { yaw: 0, pitch: 0.24 };
let laden = null, ladung = 0, letzte = null, rieselT = 0;   // Pulver: laufendes Laden, Stand 0…1, Ladung des letzten Schusses
let feind = [], schlag = null, geuebt = false;   // feindliche Kugeln in der Warteschlange und die gerade anfliegende
let storm = { next: 4, k: 0, x: 0, on: 0 };
const aim = { yaw: 0, pitch: 0.24 };

// Fortschritt der Titanenburg: Skills und Punkte bleiben über Burgen hinweg erhalten
const KEY = 'burgenspiel-titan', profil = { skills: {}, punkte: 3, stufe: 0 };
try { const p = JSON.parse(localStorage.getItem(KEY)); if (p?.skills) Object.assign(profil, p); } catch { /* ohne Speicher spielbar */ }
const merke = () => { try { localStorage.setItem(KEY, JSON.stringify(profil)); } catch { /* ohne Speicher spielbar */ } };
const netz = baum($('baum'), profil, (id, an) => { if (id === 'w3' && g?.ort === 'titan') { g.max += an ? 5 : -5; } if (!an && art === knoten(id).art) art = 'kugel'; merke(); if (an) Ton.play('geladen'); hud(); });

function reset(seed, moodNo, level, ort, saved) {
  g = saved || S.newGame(seed, level, ort, ort === 'titan' ? profil.skills : {});
  if (saved) { S.use(g.ort); if (g.ort === 'titan') { for (const k in profil.skills) delete profil.skills[k]; Object.assign(profil.skills, g.skills); g.skills = profil.skills; } }
  g.mood ??= moodNo;
  fit(); A.setMood(g.mood);
  document.documentElement.style.setProperty('--ton', pal.ui);
  document.body.dataset.ort = g.ort; document.body.toggleAttribute('data-physik', !!S.ORT.physik);
  balls = []; feind = []; schlag = null; laden = null; ladung = 0; letzte = null; A.stuerze.clear(); mark = focus = null; bits = []; puffs = []; rings = []; rubble = []; zoom = 1; wait = stop = slow = fahrt = 0; art = 'kugel';
  aim.yaw = 0; aim.pitch = blick.pitch = 0.24; blick.yaw = 0;
  for (const r of g.rooms) if (!r.up && r.row === 0) schutt(r);
  regler.forEach(f => f()); netz.zeige(); bakeAll(); hud();
}
const schutt = r => { for (let c = 0; c < r.w; c++) rubble.push({ layer: r.layer, col: r.col + c }); };
const bakeAll = () => S.LAYERS.forEach((_, i) => A.bake(g, i));
const fresh = () => Math.floor(Math.random() * 1e9);

function hud() {
  const wd = Math.round(S.windOf(g) * 10) / 10, n = Math.abs(wd) < 0.4 ? 0 : Math.ceil(Math.abs(g.wind) * 2), pc = Math.round(S.intact(g) * 100);
  $('schuesse').textContent = g.max - g.shots;
  $('wind').textContent = g.winde ? '' : n ? (wd < 0 ? '←'.repeat(n) + ' ' : '') + Math.abs(wd).toLocaleString('de') + (wd > 0 ? ' ' + '→'.repeat(n) : '') : 'still';
  $('burg').style.width = pc + '%'; $('burgzahl').textContent = `Burg ${pc} %`;
  $('helden').textContent = `${S.heroesLeft(g)}/${g.helden}`; $('herz').textContent = g.ort === 'titan' ? `${g.rooms.filter(r => r.up && r.content?.kind === 'herz').length}/3` : `${S.heartLeft(g)}/${g.herzen}`;
  $('feuer').disabled = mode !== 'zielen' && mode !== 'abwehr'; $('feuer').classList.toggle('abwehr', mode === 'abwehr');
  $('feuer').style.setProperty('--glut', Math.round(g.glut * 100) + '%');
  $('feuer').classList.toggle('heiss', g.glut >= 1); $('letzte').style.bottom = (letzte ?? 0) * 100 + '%'; $('letzte').hidden = letzte == null;
  $('feuertext').textContent = mode === 'abwehr' ? 'Abwehr' : laden ? 'Laden' : g.glut >= 1 ? 'Glut!' : 'Feuer';
  $('baumknopf').classList.toggle('neu', profil.punkte > 0); $('frei').textContent = profil.punkte || '';
  leiste();
}
// Geschosswahl: nur, was gelernt ist
const ICON = { kugel: '003c7e7e7e7e3c00' }; for (const k of KNOTEN) if (k.art) ICON[k.art] = k.icon;
const farbe = a => (a === 'kugel' ? FEST.eisen[5] : FEST.reich[knoten(a).reich]);
let leisteKey = '';
function leiste() {
  const da = Object.keys(ARTEN).filter(a => S.known(g, a)), key = da.map(a => a + (g.cd[a] || 0)).join() + art;
  if (key === leisteKey) return; leisteKey = key;
  $('arten').hidden = da.length < 2;
  $('arten').replaceChildren(...da.map(a => {
    const b = document.createElement('button'), cd = g.cd[a] || 0; b.append(icon(ICON[a], cd ? '#6f6a5c' : farbe(a))); b.style.setProperty('--reich', farbe(a));
    b.setAttribute('aria-pressed', a === art); b.setAttribute('aria-label', ARTEN[a].name + (cd ? `, bereit in ${cd} ${cd === 1 ? 'Schuss' : 'Schüssen'}` : '')); b.title = ARTEN[a].name;
    if (cd) { const n = document.createElement('i'); n.textContent = cd; b.append(n); }
    b.onclick = () => waehle(a); return b;
  }));
}
function waehle(a) {
  if (!S.known(g, a)) return;
  if (!S.ready(g, a)) { say(`${ARTEN[a].name}: bereit in ${g.cd[a]} ${g.cd[a] === 1 ? 'Schuss' : 'Schüssen'}`); return; }
  art = a; say(ARTEN[a].name + (a === 'drohne' ? ': im Flug ziehen zum Lenken' : '')); hud();
}
// Karte der großen Burg: Umriss, Herzen, Blickrichtung. Antippen schwenkt dorthin.
const karte = $('karte'), kx = karte.getContext('2d'), KW = 9, KH = 6;
function zeichneKarte() {
  if (g.ort !== 'titan') return;
  const w = S.COLS * KW, h = (S.ROWS + 1) * KH; if (karte.width !== w) { karte.width = w; karte.height = h; }
  kx.fillStyle = FEST.nacht; kx.fillRect(0, 0, w, h);
  for (let li = 2; li >= 0; li--) for (const r of g.rooms) if (r.layer === li && A.shown(r)) { const x = r.col * KW, y = h - (r.row + r.h) * KH, w = r.w * KW, H = r.wand === 'bruecke' ? 3 : r.h * KH; kx.fillStyle = pal.stein[li][li === 2 ? 3 : 4 - li]; kx.fillRect(x, y, w, H); kx.fillStyle = pal.stein[li][li === 2 ? 2 : 3 - li]; kx.fillRect(x, y + H - 1, w, 1); kx.fillRect(x + w - 1, y, 1, H); if (r.up && S.bresche(r) > 4) { kx.fillStyle = FEST.nacht; kx.fillRect(x + (w >> 1) - 1, y + (H >> 1) - 1, 3, 2); } }
  for (const r of g.rooms) if (r.up && r.content && (r.content.kind === 'herz' || S.has(g, 'a2'))) { const k = r.content.kind; kx.fillStyle = k === 'herz' ? pal.herz[Math.sin(t * 3.4) > 0 ? 2 : 1] : k === 'held' ? FEST.robe[5] : pal.licht[1]; kx.fillRect(r.col * KW + (r.w * KW >> 1) - 1, h - (r.row + r.h) * KH + (r.h * KH >> 1) - 2, 3, 3); }
  const p = hilfe() ? S.aimPoint(g, aim.yaw, aim.pitch, art) : S.lineOfSight(aim.yaw, aim.pitch), x = Math.round((p.x - S.LEFT) / S.RW * KW), y = Math.round(h - p.y / S.RH * KH); kx.fillStyle = pal.knochen; kx.fillRect(x - 3, y, 7, 1); kx.fillRect(x, y - 3, 1, 7);
}
karte.onpointerdown = e => {
  if (mode === 'start' || mode === 'ende') return; fahrt = 0; const b = karte.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * S.COLS * S.RW + S.LEFT, y = Math.max(1, (1 - (e.clientY - b.top) / b.height) * (S.ROWS + 1) * S.RH);
  const dz = S.LAYERS[1].z - S.PIVOT.z; aim.yaw = aim.pitch = 0; turn(Math.atan2(x, dz), Math.atan2(y - S.PIVOT.y, Math.hypot(x, dz)));
};
const hilfe = () => S.has(g, 'a1');      // rechnet das Fadenkreuz den Fall ein?
function say(text) { $('meldung').textContent = text; $('meldung').className = 'da'; msgT = 2; }

// ---- Effekte ------------------------------------------------------------
const R = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function bit(layer, x, y, m, delay = 0, force = 0.3, from = null, tief = 0) {
  if (bits.length >= MAX_BITS) bits.shift();
  const dx = from ? (x - from.x) * 5 : R(-6, 6), dy = from ? (y - from.y) * 4 + 5 : R(0, 9);
  bits.push({ layer, x, y, z: S.LAYERS[layer].z - 0.4 + tief, vx: (dx + R(-3, 3)) * force, vy: (dy + R(0, 6)) * force, vz: -R(4, 17) * force, m, delay, life: R(2, 4), size: R(0.45, 1.05), k: Math.floor(R(0, 9)), rest: false });
}
function puff(x, y, z, n, size, col, spread = 2, rise = 2) {
  if (puffs.length > 260) puffs.splice(0, n);
  for (let i = 0; i < n; i++) { const max = R(0.5, 1.5); puffs.push({ x: x + R(-spread, spread), y: y + R(-spread, spread) * 0.6, z: z - 0.4, vx: R(-2.5, 2.5) + S.windBei(g, y) * (g.winde ? 6 : 3), vy: R(0.3, rise), r: R(size * 0.5, size), life: max, max, col: typeof col === 'string' ? col : any(col) }); }
}
const ember = (x, y, z, n) => { for (let i = 0; i < n; i++) puffs.push({ x, y, z: z - 0.5, vx: R(-13, 13), vy: R(-2, 16), r: 0, life: R(0.3, 1), max: 1, col: any(pal.licht.slice(1)), fall: 16 }); };
const smoke = () => [pal.nebel[1], pal.nebel[2], pal.stein[1][2], pal.stein[1][3]];

function react(ev) {
  const seen = new Set(), hit = ev.find(e => ['treffer', 'innen', 'eisen', 'schwachstelle', 'pulver'].includes(e.t));
  let text = '', baked = false;
  const fall = ev.filter(e => e.t === 'einsturz'), viel = fall.length > 6, kern = ev.find(e => e.t === 'bollwerk')?.r; budget = Math.min(1, 9 / Math.max(1, fall.length)); let folge = 0;
  for (const e of ev) {
    const first = !seen.has(e.t); seen.add(e.t);
    const li = e.layer ?? e.r?.layer, z = li != null ? S.LAYERS[li].z + (e.tief || 0) : e.z;
    const rx = e.r ? S.mid(e.r).x : e.x, ry = e.r ? S.mid(e.r).y : e.y;
    if (!['vorbei', 'boden', 'ende', 'geschenkt', 'punkt', 'beschuss', 'falle', 'schirm', 'schildneu', 'zerschellt'].includes(e.t)) baked = true;
    if (['treffer', 'abprall', 'bolzen', 'eisen', 'schwachstelle', 'innen', 'boden', 'schirm'].includes(e.t)) mark = { x: e.x, y: e.y, z };
    switch (e.t) {
      case 'block': bit(li, e.x, e.y, e.m, 0, e.tief ? 0.55 : 1, hit, e.tief); break;
      case 'treffer': {
        const H = e.glut || e.heavy; if (e.art === 'lanze' || e.art === 'schaedel') { ember(e.x, e.y, z, 16); puff(e.x, e.y, z, 6, 9, e.art === 'lanze' ? pal.herz.slice(1) : [FEST.knochen, pal.nebel[2]], 1.4); }
        puff(e.x, e.y, z, H ? 20 : 9, H ? 16 : 10, smoke(), H ? 3 : 1.6); ember(e.x, e.y, z, H ? 46 : 18);
        rings.push({ x: e.x, y: e.y, z, r: 2, v: H ? 230 : 150, life: 1 });
        if (H) puff(e.x, e.y, z, 12, 13, pal.licht.slice(1), 2.5);
        stop = H ? 0.13 : 0.075; shake = H ? 15 : 9; kick = H ? 0.22 : 0.12; flash = H ? 0.9 : 0.45;
        Ton.play(H ? 'glut' : 'treffer'); buzz(H ? 60 : 25); break;
      }
      case 'schacht': for (let y = e.y; y > 0; y -= 3) puff(e.x, y, z, 3, 9, smoke(), 1.6, 1); Ton.play('boden'); shake = 14; break;
      case 'keim': puff(e.x, e.y, z, 10, 6, FEST.ranke.slice(3), 1.5, 3); text ||= 'Die Saat ist gelegt.'; break;
      case 'flucht': for (let i = 0; i <= 10; i++) puff(e.x + (e.nach.x - e.x) * i / 10, e.y + (e.nach.y - e.y) * i / 10, z, 2, 8, pal.herz.slice(1), 0.7, 2); shake = 9; Ton.play('herz'); text = 'Das Herz flieht nach nebenan!'; break;
      case 'falle': puff(rx, ry, z, 8, 8, pal.herz.slice(1), 1.5, 3); text = 'Das Herz sitzt in der Falle!'; break;
      case 'schirm': rings.push({ x: e.x, y: e.y, z, r: 3, v: 120, life: 1 }); puff(e.x, e.y, z, 9, 7, [FEST.reich[1], '#dff4ff'], 1.6, 2); shake = 6; stop = 0.05; Ton.play('schirm'); text = e.weg ? 'Der Runenschild erlischt!' : 'Der Runenschild fängt die Kugel ab.'; break;
      case 'schildneu': if (e.r.content.kraft > 1 || !text) text ||= 'Der Runenschild lädt sich wieder auf.'; break;
      case 'flick': puff(rx, ry, z, 6, 6, [FEST.bronze[4], FEST.bronze[5]], 2.5, 2); text ||= 'Die Werkstatt flickt eine Mauer.'; break;
      case 'anlage': puff(e.x, e.y, z, 14, 12, pal.licht.slice(1), 2, 5); ember(e.x, e.y, z, 30); shake = 12; Ton.play('explosion'); text = { geschuetz: 'Ein Geschütz ist zerstört!', schild: 'Der Runenschild ist zerstört!', werkstatt: 'Die Werkstatt ist zerstört!' }[e.kind]; break;
      case 'beschuss': feind.push({ x: e.x, y: e.y, z }); break;
      case 'bollwerk': slow = 0.9; shake = 22; Ton.play('explosion'); break;
      case 'punkt': profil.punkte += e.n; merke(); netz.zeige(); break;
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
      case 'einsturz': {                  // der Raum bleibt stehen, bis er an der Reihe ist; dann bricht() ihn
        const d = kern && e.r.teil === kern.teil ? Math.hypot(e.r.col - kern.col, e.r.row - kern.row, e.r.layer - kern.layer) * 0.16 + R(0, 0.12) : folge++ * 0.07;
        e.r.weg = 0.01 + d; if (text !== 'Das Pulverlager geht hoch!' && !text.endsWith('fällt!') && !text.startsWith('Das Herz') && !text.startsWith('Der Turm')) text = viel ? `${fall.length} Räume stürzen ein!` : 'Einsturz!'; break;
      }
      case 'kippt': A.schnapp(g, e.k); Ton.play('knarren'); text = 'Der Turm kippt!'; shake = 9; slow = Math.max(slow, 0.25); buzz([20, 40, 20, 40, 60]);
        for (let i = 0; i < 9; i++) puff((e.k.x0 + e.k.x1) / 2, e.k.py, z, 2, 12, smoke(), 3.5, 2); break;
      case 'schlag': { const H = Math.min(1, e.R / 6); puff(e.x, e.y, z, 8 + H * 12, 10 + H * 9, smoke(), 2 + H * 2, 4); rings.push({ x: e.x, y: e.y, z, r: 3, v: 120 + H * 160, life: 1 }); shake = Math.max(shake, 8 + H * 13); kick = 0.1 + H * 0.14; if (H > 0.5) { stop = 0.07; Ton.play('einsturz'); } else Ton.play('boden'); buzz(30 + H * 60); break; }
      case 'zerschellt': zerlege(e); break;
      case 'pulver': puff(e.x, e.y, z, 22, 21, pal.licht.slice(1), 4, 5); puff(e.x, e.y, z, 16, 22, smoke(), 5, 4); ember(e.x, e.y, z, 60); rings.push({ x: e.x, y: e.y, z, r: 4, v: 300, life: 1 });
        flash = 1; stop = 0.16; shake = 20; kick = 0.28; Ton.play('explosion'); buzz([80, 30, 120]); text = 'Das Pulverlager geht hoch!'; break;
      case 'held': puff(e.x, e.y, z, 9, 8, pal.robe.slice(3), 1.2, 4); Ton.play('held'); text = 'Ein Held ist ausgeschaltet!'; break;
      case 'angeschlagen': puff(e.x, e.y, z, 12, 9, pal.herz.slice(1), 1.8, 4); shake = 11; stop = 0.1; Ton.play('herz'); text = 'Das Burgherz ist gesprungen!'; break;
      case 'herz': puff(e.x, e.y, z, 34, 17, pal.herz.slice(1), 4.5, 6); ember(e.x, e.y, z, 40); rings.push({ x: e.x, y: e.y, z, r: 3, v: 260, life: 1 }); flash = 1; stop = 0.2; shake = 18; Ton.play('herz'); text = 'Das Burgherz zerspringt!'; break;
      case 'ende': if (e.how !== 'verloren') { slow = 1.1; Ton.play('sieg'); } break;
    }
  }
  if (baked) bakeAll();
  if (kern) text = `Der Herzturm ${['im Westwerk', 'der Hochburg', 'im Ostwerk'][kern.teil]} fällt!`;
  if (g.glut >= 1 && !g.told) { g.told = true; Ton.play('geladen'); text ||= 'Glutkugel geladen!'; }
  if (g.glut < 1) g.told = false;
  if (text) say(seen.has('geschenkt') ? text + ' Schuss geschenkt.' : text);
  hud();
}
function zerlege(e) {                      // der liegende Turm zerfällt in Steine, wo er gerade ist
  const k = e.k, li = e.layer, z = S.LAYERS[li].z, alle = g.rooms.filter(r => e.ids.includes(r.id)), dicht = Math.min(0.5, 110 / alle.reduce((n, r) => n + r.cells.length, 0)); A.stuerze.delete(k.px + '|' + k.py + '|' + li);
  for (const r of alle) r.cells.forEach((c, i) => { if (c.hp > 0 && Math.random() < dicht) { const p = S.gekippt(k, S.roomX(r) + i % r.W + 0.5, S.roomY(r) + Math.floor(i / r.W) + 0.5), d = p.y - k.py; bit(li, p.x, p.y, c.m, 0, 0.45); Object.assign(bits.at(-1), { vx: k.s * k.om * d * 0.5 + R(-4, 4), vy: -k.om * Math.abs(p.x - k.px) * 0.25 + R(0, 9) }); } });
  for (let d = 2; d < k.H; d += 3) { const p = S.gekippt(k, k.px, k.py + d); if (p.y > -4) puff(p.x, p.y, z, 5, 17, smoke(), 3, 4); }
  if (e.boden) for (let i = 1; i < k.H / 8; i++) rubble.push({ layer: li, col: Math.round((k.px - S.LEFT + k.s * i * 8) / 8 - 0.5) });
  shake = 22; kick = 0.18; stop = 0.05; Ton.play('explosion'); Ton.play('einsturz'); buzz([80, 30, 140]);
}
// Kurz vor dem Einsturz rieselt Staub auf der Seite, zu der der Raum nachgibt
function riesel() {
  for (const r of g.rooms) if (r.up && !r.weg) { const v = S.strength(g, r) - S.needed(g, r); if (v > 0.16 || S.strength(g, r) > 0.97) continue; const s = S.neigung(g, r), x = S.mid(r).x + s * r.W * 0.9 + R(-1.5, 1.5); bit(r.layer, x, S.roomY(r) + r.H - 0.5, 'stein', 0, 0.06); bits.at(-1).size = 0.35; puff(x, S.roomY(r) + R(1, 5), S.LAYERS[r.layer].z, 1, 5, smoke(), 0.8, 0.6); if (v < 0.06 && Math.random() < 0.25) Ton.play('knacks'); }
}
function bricht(r) {
  const li = r.layer, z = S.LAYERS[li].z, x = S.mid(r).x, y0 = S.roomY(r), dicht = (0.35 + budget * 0.65) / Math.sqrt(r.w * r.h);
  r.cells.forEach((c, i) => { const y = Math.floor(i / r.W), X = S.roomX(r) + i % r.W + 0.5; if (c.hp > 0 && Math.random() < dicht * budget + 0.12) bit(li, X, y0 + y + 0.5, c.m, y * 0.045, 0.34); if (r.back[i] > 0 && Math.random() < dicht * budget * 0.35) bit(li, X, y0 + y + 0.5, 'stein', y * 0.045, 0.25, null, S.D); });
  const h = A.spireOf(r); if (h) for (let y = 0; y < h; y++) for (let i = 0; i < 3; i++) bit(li, x + R(-1, 1) * 2.4 * (1 - y / h), y0 + r.H + y, 'stein', y * 0.02, 0.4);
  puff(x, y0 + 1, z, Math.ceil(20 * dicht), 17, smoke(), 4.5 * r.w, 3); if (r.row < 2) puff(x, 0, z, Math.ceil(10 * dicht), 20, smoke(), 6, 1);
  if (r.row === 0) schutt(r);
  shake = Math.max(shake, 17); kick = Math.max(kick, 0.12); if (t - grollen > 0.35) { grollen = t; Ton.play('einsturz'); buzz([40, 30, 90]); }
}
function spark(e, z) { ember(e.x, e.y, z, 26); puff(e.x, e.y, z, 3, 5, pal.eisen[0][5], 0.6); shake = 7; stop = 0.05; Ton.play('eisen'); buzz(20); }
function buzz(p) { try { if (!calm) navigator.vibrate?.(p); } catch { /* nicht erlaubt */ } }

// ---- Schuss -------------------------------------------------------------
// Pulver laden: gedrückt halten, der Pegel steigt und fällt. Loslassen feuert, zur Seite ziehen oder Escape bricht ab.
const HUB = 1.25;                          // Sekunden von leer bis voll
function lade(quelle) {
  if (mode === 'abwehr') return abwehr();
  if (mode !== 'zielen' || laden) return;
  if (!S.ORT.physik) return shoot();
  Ton.wake(); fahrt = 0; laden = { quelle, t: 0 }; ladung = 0; Ton.play('laden'); hud();
}
function los(quelle) {
  if (!laden || laden.quelle !== quelle) return;
  const kurz = laden.t < 0.14; laden = null; if (kurz) { ladung = 0; say('Halt gedrückt, um Pulver zu laden.'); hud(); return; }
  letzte = ladung; shoot();
}
function entlade() { if (!laden) return; laden = null; ladung = 0; say('Abgebrochen.'); hud(); }
function shoot(kraft = ladung) {
  if (mode === 'abwehr') return abwehr();
  if (mode !== 'zielen') return;
  if (!S.ready(g, art)) art = 'kugel';
  fahrt = 0; Ton.wake(); Ton.play(art === 'lanze' ? 'lanze' : 'schuss'); buzz(18);
  balls = S.fire(g, aim.yaw, aim.pitch, art, kraft); ladung = 0; pegel(); for (const b of balls) b.path = []; focus = null; mode = 'flug'; turned = false; recoil = S.ORT.physik ? 0.55 + kraft * 0.55 : 1; shake = 4 + kraft * 5; flash = 0.4; hud();
  for (let i = 0; i < 9; i++) puffs.push({ sx: tip.x + R(-9, 9), sy: tip.y + R(-9, 6), vx: R(-22, 22), vy: -R(8, 40), r: R(6, 13), life: R(0.35, 0.9), max: 0.9, col: any([...smoke(), pal.licht[1]]), screen: true });
}
// Gegenfeuer: Der Ring schließt sich um die Mündung. Wer im richtigen Moment feuert, holt die Kugel vom Himmel.
const ANFLUG = 1.7, AUF = [1.08, 1.6];
function abwehr() {
  if (!schlag || schlag.zu) return;
  schlag.zu = true; if (schlag.t < AUF[0] || schlag.t > AUF[1]) { say('Zu früh!'); return; }
  const p = feindOrt(); schlag.ab = true; recoil = 0.6; shake = 8; flash = 0.6; Ton.play('parade'); buzz(30); geuebt = true;
  for (let i = 0; i < 26; i++) puffs.push({ sx: p.x + R(-7, 7), sy: p.y + R(-7, 7), vx: R(-70, 70), vy: R(-70, 50), r: R(3, 10), life: R(0.3, 0.8), max: 0.8, col: any([...smoke(), pal.licht[1], pal.licht[2]]), screen: true });
  say('Abgewehrt!'); schluss();
}
function schluss() { schlag = null; mode = 'nachhall'; wait = 0.55; focus = null; hud(); }
function anflug(dt) {
  if ((schlag.t += dt) < ANFLUG) return;
  flash = 0.8; shake = 20; kick = 0.16; Ton.play('explosion'); buzz([60, 30, 90]); react(S.strafe(g)); say('Getroffen! Eine Ladung Pulver verbrennt.');
  for (let i = 0; i < 22; i++) puffs.push({ sx: tip.x + R(-40, 40), sy: tip.y + R(0, 60), vx: R(-40, 40), vy: -R(5, 60), r: R(6, 17), life: R(0.4, 1.1), max: 1.1, col: any([...smoke(), pal.licht[1]]), screen: true });
  schluss();
}
function feindOrt() {                      // Wurf vom Geschütz zur eigenen Kanone
  const k = Math.min(1, schlag.t / ANFLUG), a = A.project(schlag.x, schlag.y, schlag.z), e = k * k * (3 - 2 * k) * 0.4 + k * k * 0.6;
  return { x: a.x + (tip.x - a.x) * e, y: a.y + (tip.y + 14 - a.y) * e - Math.sin(k * 3.1416) * 74, r: 2 + e * 15 };
}
function zeichneAnflug() {
  if (!schlag) return; const p = feindOrt(), x = tip.x, y = tip.y + 8, rest = (AUF[0] + AUF[1]) / 2 - schlag.t, gut = schlag.t >= AUF[0] && schlag.t <= AUF[1], kreis = (r, c, w) => { ctx.fillStyle = c; const n = Math.ceil(r * 5); for (let i = 0; i < n; i++) ctx.fillRect(Math.round(x + Math.cos(i / n * 6.283) * r) - (w >> 1), Math.round(y + Math.sin(i / n * 6.283) * r) - (w >> 1), w, w); };
  for (let i = 1; i < 6; i++) cloud(p.x + (A.W / 2 - p.x) * -i * 0.02, p.y - i * p.r * 0.35, Math.max(1, p.r * (1 - i * 0.12)), i < 3 ? pal.licht[1] : pal.nebel[2], 0.6 - i * 0.08);
  A.disc(ctx, p.x, p.y, Math.round(p.r) + 2, pal.licht[1]); A.disc(ctx, p.x, p.y, Math.round(p.r), pal.nacht); A.disc(ctx, p.x - p.r * 0.25, p.y - p.r * 0.25, Math.max(1, Math.round(p.r * 0.45)), pal.robe[4]);
  if (schlag.zu) return; kreis(27, pal.nacht, 5); kreis(27, gut ? pal.licht[2] : pal.knochen, 3); kreis(27 + Math.max(-9, rest * 72), gut ? pal.licht[2] : pal.robe[5], 2);
}
const ballScreen = b => { const p = A.project(b.x, b.y, b.z); return { x: p.x, y: p.y, r: S.BALL_R * p.s }; };   // nur Perspektive
const flying = b => !b.done && !(b.wait > 0);
const dauer = () => Math.max(0, ...g.rooms.map(r => r.weg || 0));       // bis der letzte Raum gefallen ist
function finish() {
  if (!g.over && !turned) {                // zwischen den Schüssen wachsen Ranken, der Wind dreht
    turned = true; const ev = S.turn(g);
    if (ev.length) { react(ev); wait = 0.25 + dauer() + (g.over ? 1.6 : 0); return; }
  }
  if (feind.length && !g.over) { schlag = { ...feind.shift(), t: 0 }; mode = 'abwehr'; Ton.play('feind'); if (!geuebt) say('Gegenfeuer! Drück „Abwehr“, wenn der Ring passt.'); hud(); return; }
  if (!S.ready(g, art)) art = 'kugel';
  if (g.over) {
    const how = g.over, rooms = g.rooms.filter(r => !r.up).length, won = how !== 'verloren', titan = g.ort === 'titan';
    $('titel').textContent = won ? 'Gefallen' : 'Die Burg steht';
    $('bilanz').textContent = (how === 'herz' ? (titan ? 'Alle drei Herzen sind zersprungen' : 'Das Burgherz ist zersprungen') : how === 'helden' ? 'Alle Helden sind ausgeschaltet' : 'Das Pulver ist verschossen')
      + `. ${g.salve} ${g.salve === 1 ? 'Schuss' : 'Schüsse'} abgefeuert, ${rooms} von ${g.rooms.length} Räumen eingestürzt.` + (won ? ' Die nächste Burg ist stärker bewehrt.' : titan ? ' Deine Skills behältst du.' : '');
    if (!won) Ton.play('ende'); else if (titan && !g.verbucht) { profil.stufe = g.level + 1; merke(); } g.verbucht = true;
    mode = 'ende'; $('ende').hidden = false; $('neu').focus({ preventScroll: true });
  } else mode = 'zielen';
  hud();
}

// ---- Takt ---------------------------------------------------------------
const held = new Set();
const pegel = () => $('pegel').style.setProperty('--ladung', ladung * 100 + '%');
function update(real) {
  t += real;
  if (laden) { laden.t += real; const k = laden.t / HUB % 2; ladung = k < 1 ? k : 2 - k; pegel(); if (mode !== 'zielen') entlade(); }
  if ((msgT -= real) < 0) $('meldung').className = '';
  shake = Math.max(0, shake - real * 26); kick = Math.max(0, kick - real * 0.7); recoil = Math.max(0, recoil - real * 3.4); flash = Math.max(0, flash - real * 4);
  if (mode !== 'ende' && mode !== 'start') {
    const v = (held.has('Shift') ? 0.05 : 0.2) * real;
    const kx = held.has('ArrowRight') - held.has('ArrowLeft'), ky = held.has('ArrowUp') - held.has('ArrowDown');
    if (kx || ky) lenkbar() ? lenke(kx * 60 * real, ky * 60 * real) : turn(kx * v * (g.ort === 'titan' ? 1.7 : 1), ky * v * (g.ort === 'titan' ? 1.7 : 1));
  }
  if (stop > 0) { stop -= real; return; }  // Trefferstopp: ein Wimpernschlag Stillstand
  if (slow > 0) slow -= real;
  const dt = real * (slow > 0 ? 0.35 : 1);
  let neu = false;
  for (const r of g.rooms) if (r.weg > 0 && (r.weg -= dt) <= 0) { delete r.weg; bricht(r); neu = true; }
  if (neu) bakeAll();
  if (g.koerper.length) { const ev = S.tick(g, dt), k = g.koerper[0]; if (k) focus = { ...S.gekippt(k, (k.x0 + k.x1) / 2, k.py + k.H * 0.4), z: S.LAYERS[k.layer].z }; if (ev.length) react(ev); if (!g.koerper.length) wait = Math.max(wait, dauer() + (g.over ? 2.2 : 1.1)); }
  if (S.ORT.physik && (rieselT -= dt) < 0) { rieselT = 0.22; if (!calm) riesel(); }
  if (mode === 'flug') {
    let ruhe = 0.28;
    for (const b of balls) if (!b.done) {
      const say3 = () => b.path.push({ x: b.x, y: b.y, z: b.z, t }); if (flying(b)) say3();
      const ev = S.step(g, b, dt);
      if (ev.some(e => e.x != null)) focus = { x: b.x, y: b.y, z: b.z };
      if (b.done) say3();
      if (ev.length) react(ev);
      if (ev.some(e => ['pulver', 'flucht'].includes(e.t))) ruhe = 0.8;
    }
    if (balls.every(b => b.done)) { mode = 'nachhall'; const d = dauer(); wait = g.over ? 2 + d : d ? Math.max(ruhe, d + 0.5) : ruhe; }
  } else if (mode === 'abwehr') anflug(dt);
  else if (mode === 'nachhall' && !g.koerper.length && (wait -= dt) < 0) finish();
  const near = mode === 'nachhall' && (g.over || wait > 0.3);   // im Flug steht die Kamera still
  zoom += ((near && !calm ? (viele() || g.koerper.length ? 1.08 : 1.3) : 1) - zoom) * Math.min(1, dt * (near ? 5 : 7));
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
  const d = balls.find(b => b.art === 'drohne' && !b.done), T = d ? { yaw: Math.atan2(d.x, d.z - S.PIVOT.z), pitch: clamp(Math.atan2(d.y, d.z - S.PIVOT.z) + 0.12, 0, S.LIMIT.pitchMax) } : aim;
  if (fahrt > 0) { fahrt -= real; const k = 1 - Math.max(0, fahrt) / 4.2, w = Math.sin(k * 6.283) * 0.78; blick.yaw = -w; blick.pitch = 0.24 + Math.sin(k * 3.1416) * 0.42; if (fahrt <= 0) hud(); }
  else { const k = d ? Math.min(1, real * 5) : g.ort === 'titan' ? Math.min(1, real * 16) : 1; blick.yaw += (T.yaw - blick.yaw) * k; blick.pitch += (T.pitch - blick.pitch) * k; }
  A.look(blick.yaw, blick.pitch);
}
const viele = () => g.rooms.filter(r => r.weg > 0).length > 5;
const lenkbar = () => mode === 'flug' && balls.some(b => b.art === 'drohne' && flying(b));
const lenke = (x, y) => { for (const b of balls) S.steer(b, x, y); };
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
let karteT = 0;
function draw() {
  A.paintSky(ctx, t, calm);
  if (storm.on > 0 && A.mood.id === 'sturm' && (storm.on > 0.2 || storm.on < 0.1)) A.bolt(ctx, storm.k, storm.x, view.hor + view.oy - 60);
  if (A.mood.id === 'glut' || A.mood.id === 'mond') A.dragon(ctx, t, calm);
  A.paintFar(ctx, t, calm);
  for (let li = 2; li >= 0; li--) {
    const L = S.LAYERS[li], s = L.px, o = A.layerOrigin(li);
    for (const b of balls) if (flying(b) && b.z >= L.z + S.D && (li === 2 || b.z < S.LAYERS[li + 1].z)) drawBall(b);
    A.paintLayer(ctx, g, li, t, calm);
    for (const b of balls) if (flying(b) && b.z >= L.z && b.z < L.z + S.D) drawBall(b);     // im Raum, durch die Bresche zu sehen
    for (const h of rubble) if (h.layer === li && o.x + h.col * 8 * s < A.W + 9 && o.x + (h.col + 1) * 8 * s > -9) for (let i = 0; i < 22; i++) { const q = Math.round(s * (0.6 + (i * 7 % 5) * 0.12)), x = (i * 37) % 62, hill = (1 - Math.abs(x - 31) / 31) * 1.6; A.chunk(ctx, Math.round(o.x + (h.col * 8 + x / 8) * s), Math.round(o.y - q + 2 - ((i * 5) % 4) / 3 * hill * s), q, i % 7 ? 'stein' : 'holz', li, i); }
    for (const b of bits) if (b.layer === li && b.z > 6 && !(b.rest && b.life < 0.6 && (t * 12 | 0) % 2)) { const p = A.project(b.x, b.y, b.z), q = Math.max(2, Math.round(p.s * b.size)); if (p.y < view.H && p.x > -9 && p.x < A.W + 9) A.chunk(ctx, Math.round(p.x - q / 2), Math.round(p.y - q / 2), q, b.m, li, b.k); }
    for (const u of puffs) if (!u.screen && (li === 0 || u.z >= L.z - 1) && (li === 2 || u.z < S.LAYERS[li + 1].z - 1)) { const p = A.project(u.x, u.y, u.z), k = u.life / u.max; cloud(p.x, p.y, u.r * (1.35 - k * 0.6), u.col, Math.min(1, k * 1.5)); }
  }
  for (const r of rings) { const p = A.project(r.x, r.y, r.z), n = Math.round(r.r * 3); ctx.fillStyle = pal.licht[2]; for (let i = 0; i < n; i++) if (grain(i, r.r | 0) + 0.5 < r.life) { const a = i / n * 6.283; ctx.fillRect(Math.round(p.x + Math.cos(a) * r.r), Math.round(p.y + Math.sin(a) * r.r), 2, 2); } }
  if (S.has(g, 'a2')) A.paintSight(ctx, g, t);
  if (xray) statik();
  smokeTrail();
  A.paintFront(ctx);
  const free = mode === 'zielen' || mode === 'nachhall';
  if (mark && mode === 'zielen') { const p = A.project(mark.x, mark.y, mark.z), x = Math.round(p.x), y = Math.round(p.y); for (const [c, d] of [[pal.nacht, 1], [pal.robe[5], 0]]) { ctx.fillStyle = c; for (let i = -3; i <= 3; i++) { ctx.fillRect(x + i, y + i + d, 2, 1); ctx.fillRect(x + i, y - i + d, 2, 1); } } }
  if (free && !g.over && !fahrt) cross();
  tip = A.cannon(ctx, aim.yaw, aim.pitch, recoil, g.glut >= 1 && mode !== 'flug', t);
  for (const b of balls) if (flying(b) && b.z < S.LAYERS[0].z) drawBall(b);
  for (const u of puffs) if (u.screen) cloud(u.sx, u.sy, u.r * (1.6 - u.life / u.max), u.col, u.life / u.max * 1.3);
  if (recoil > 0.72) { const r = Math.round(26 * recoil); A.disc(ctx, tip.x, tip.y, r, pal.licht[1]); A.disc(ctx, tip.x, tip.y - 3, Math.round(r * 0.65), pal.licht[2]); }
  zeichneAnflug();
  drift();
  if (flash > 0 && !calm) { ctx.globalAlpha = flash * 0.3; ctx.fillStyle = pal.licht[2]; ctx.fillRect(0, 0, A.W, view.H); ctx.globalAlpha = 1; }

  if ((karteT -= 1) < 0) { karteT = 6; zeichneKarte(); }
  const W = A.W, k = calm ? 0 : shake, sx = Math.round(Math.sin(t * 91) * k * 0.55), sy = Math.round(Math.cos(t * 77) * k * 0.55), H = view.H, z = zoom + (calm ? 0 : kick);
  let x = 0, y = 0; const w = W / z, h = H / z;
  if (focus) { const p = A.project(focus.x, focus.y, Math.max(20, focus.z)); x = clamp(p.x - w / 2 + sx, 0, W - w); y = clamp(p.y - h / 2 + sy, 0, H - h); }
  out.imageSmoothingEnabled = false;
  out.drawImage(low, 0, 0, W, H);          // füllt den Rand beim Wackeln
  out.drawImage(low, x, y, w, h, z > 1.03 ? 0 : sx, z > 1.03 ? 0 : sy, W, H);
}
const SPUR = { lanze: FEST.reich[1], samen: FEST.ranke[4], schaedel: FEST.robe[4], drohne: FEST.bronze[4] };
function smokeTrail() {                   // Rauchspur liegt auf der echten Bahn; beim Zielen bleibt sie als Punkte stehen
  for (const b of balls) b.path.forEach((q, i) => {
    const p = A.project(q.x, q.y, q.z), age = t - q.t;
    if (age < 0.7) cloud(p.x, p.y, Math.max(1, S.BALL_R * p.s * (0.45 + age * 0.9)), b.glut ? pal.licht[1] : SPUR[b.art] || pal.nebel[2], 0.6 - age * 0.85);
    else if (!S.ORT.physik && mode === 'zielen' && i % 4 === 0 && q.z > 12) { ctx.fillStyle = pal.nacht; ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3); ctx.fillStyle = pal.robe[5]; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
  });
}
function drawBall(b) {
  const hot = b.glut, p = ballScreen(b), a = b.art, r = Math.max(3, Math.round(p.r * (a === 'bombe' ? (b.klein ? 1.2 : 1.6) : a === 'fels' ? 1.7 : 1))) + (hot ? 2 : 0), x = Math.round(p.x), y = Math.round(p.y);
  if (hot && a !== 'kugel') A.disc(ctx, x, y, r + 3, pal.licht[1]);
  if (a === 'lanze') { const e = A.project(b.x - b.vx * 0.07, b.y - b.vy * 0.07, b.z - b.vz * 0.07), n = Math.ceil(Math.hypot(e.x - p.x, e.y - p.y)); for (const [w, c] of [[5, FEST.reich[1]], [3, '#dff4ff']]) { ctx.fillStyle = c; for (let i = 0; i <= n; i += 2) ctx.fillRect(Math.round(p.x + (e.x - p.x) * i / n) - (w >> 1), Math.round(p.y + (e.y - p.y) * i / n) - (w >> 1), w, w); } return; }
  if (a === 'fels') { A.disc(ctx, x, y, r + 1, pal.nacht); A.disc(ctx, x, y, r, pal.stein[0][2]); A.disc(ctx, x - r * 0.2, y - r * 0.25, Math.round(r * 0.72), pal.stein[0][4]); A.disc(ctx, x - r * 0.35, y - r * 0.4, Math.round(r * 0.35), pal.stein[0][5]); const q = t * 9; ctx.fillStyle = pal.stein[0][1]; for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(x + Math.cos(q + i * 2) * r * 0.5), Math.round(y + Math.sin(q + i * 2) * r * 0.5), 2, 2); return; }
  if (a === 'samen') { A.disc(ctx, x, y, r + 1, pal.nacht); A.disc(ctx, x, y, r, FEST.ranke[3]); A.disc(ctx, x - 1, y - 1, Math.max(1, r - 2), FEST.ranke[4]); ctx.fillStyle = FEST.ranke[6]; ctx.fillRect(x - 2, y - r, 1, r); ctx.fillRect(x + 1, y - r + 1, 1, r); return; }
  if (a === 'schaedel') { const q = p.r > 7 ? 2 : 1; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) glyph(ctx, ICON.schaedel, x - 4 * q + i, y - 4 * q + j, q, pal.nacht); glyph(ctx, ICON.schaedel, x - 4 * q, y - 4 * q, q, FEST.knochen); return; }
  if (a === 'drohne') { const f = Math.sin(t * 38) > 0 ? 1 : -1, B = FEST.bronze; for (const d of [-1, 1]) for (let i = 1; i < 11; i++) { ctx.fillStyle = B[i % 3 ? 5 : 3]; ctx.fillRect(x + d * i - (d < 0 ? 1 : 0), y - Math.round(f * i * 0.45), 2, i > 7 ? 2 : 4); } A.disc(ctx, x, y, 5, pal.nacht); A.disc(ctx, x, y, 4, B[4]); A.disc(ctx, x - 1, y - 1, 2, B[6]); ctx.fillStyle = pal.licht[2]; ctx.fillRect(x - 1, y + 2, 2, 2); return; }
  A.disc(ctx, p.x, p.y, r + 1, hot ? pal.licht[1] : pal.nacht); A.disc(ctx, p.x, p.y, r, hot ? pal.licht[2] : pal.eisen[0][1]); A.disc(ctx, p.x - r * 0.25, p.y - r * 0.25, Math.max(1, Math.round(r * 0.55)), hot ? '#ffffff' : pal.eisen[0][3]);
  if (!hot) { ctx.fillStyle = pal.eisen[0][6]; ctx.fillRect(Math.round(p.x - r * 0.55), Math.round(p.y - r * 0.55), 2, 2); }
}
function cross() {                        // mit Hilfe: Einschlag bei Windstille. Ohne: Rohrrichtung mit Strichleiter, Fall und Wind schätzt du selbst
  const h = hilfe(), a = h ? S.aimPoint(g, aim.yaw, aim.pitch, art) : S.lineOfSight(aim.yaw, aim.pitch);
  if (S.has(g, 'a1')) for (let i = 2; i < 22; i++) { const q = S.place(g, aim.yaw, aim.pitch, art, a.t * i / 22, 1), e = A.project(q.x, q.y, q.z); ctx.fillStyle = pal.nacht; ctx.fillRect(Math.round(e.x) - 1, Math.round(e.y) - 1, 4, 4); ctx.fillStyle = FEST.reich[1]; ctx.fillRect(Math.round(e.x), Math.round(e.y), 2, 2); }
  const p = A.project(a.x, a.y, a.z), x = Math.round(p.x), y = Math.round(p.y), c = mode === 'zielen' ? pal.knochen : pal.nebel[2];
  const line = (i, j, w, h) => { ctx.fillStyle = pal.nacht; ctx.fillRect(x + i - 1, y + j - 1, w + 2, h + 2); ctx.fillStyle = c; ctx.fillRect(x + i, y + j, w, h); };
  line(-1, -1, 2, 2); line(-17, -1, 9, 2); line(8, -1, 9, 2); line(-1, -17, 2, 9); if (h) return line(-1, 8, 2, 9);
  for (let i = 1; i < 9; i++) line(i % 2 ? -3 : -6, i * 12, i % 2 ? 6 : 12, 1);
}
function drift() {                        // Asche und Flocken im Wind
  if (g.winde) return schwaden();
  if (calm) return;
  const v = g.wind * 75, W = A.W;
  for (let i = 0; i < 26; i++) { const x = ((i * 53 + t * v * (0.6 + i % 3 * 0.4) + Math.sin(t * 0.8 + i) * 6) % W + W) % W, y = (i * 71 + t * (6 + i % 5 * 3)) % (view.H - 90); ctx.fillStyle = i % 6 ? pal.nebel[3] : pal.licht[1]; ctx.fillRect(x | 0, y | 0, 1 + Math.round(Math.abs(g.wind) * 4), 1); }
}
// Höhenwind: jede Luftschicht treibt ihre eigene Asche. Länge und Tempo der Striche zeigen die Stärke.
const asche = Array.from({ length: 64 }, (_, i) => ({ u: (i * 0.618) % 1, y: 1 + (i * 37 % 64) / 64 * 40, k: i })); let ascheT = 0;
function schwaden() {
  const dt = calm ? 0 : Math.min(0.05, t - ascheT); ascheT = t;
  for (const a of asche) {
    const w = S.windBei(g, a.y), p = A.project(0, a.y + Math.sin(t * 0.9 + a.k) * 0.5, S.LAYERS[a.k % 3].z - 2); a.u = (a.u + w * dt * 0.34 + 1) % 1;
    const n = 1 + Math.round(Math.abs(w) * 13), x = a.u * (A.W + 30) - 15; ctx.fillStyle = a.k % 5 ? pal.nebel[3] : pal.licht[1]; for (let i = 0; i < n; i++) if (i < 3 || (i + a.k) % 3) ctx.fillRect(Math.round(x - Math.sign(w) * i), Math.round(p.y + Math.sin(i * 0.4 + a.k) * 0.7), 1, 1);
  }
}
function statik() {                       // Balken je Raum: Tragkraft, Strich = Einsturzgrenze
  for (const r of g.rooms) {
    if (!r.up || g.rooms.some(o => o.up && o.layer < r.layer && o.col <= r.col && o.col + o.w >= r.col + r.w && o.row <= r.row && o.row + o.h >= r.row + r.h)) continue;
    const s = S.LAYERS[r.layer].px, o = A.layerOrigin(r.layer), x = o.x + r.col * S.RW * s + 6; if (x < -60 || x > A.W) continue; const y = o.y - r.row * S.RH * s - 12, w = r.W * s - 12;
    const v = clamp(S.strength(g, r), 0, 1), n = S.needed(g, r);
    ctx.fillStyle = pal.nacht; ctx.fillRect(x - 2, y - 2, w + 4, 9);
    ctx.fillStyle = v - n > 0.25 ? pal.knochen : v > n ? pal.licht[1] : pal.robe[5]; ctx.fillRect(x, y, Math.round(w * v), 5);
    ctx.fillStyle = pal.robe[5]; ctx.fillRect(x + Math.round(w * n), y - 2, 2, 9);
    if (S.ORT.physik && v < 0.97) { const e = S.neigung(g, r), c = x + (w >> 1); if (Math.abs(e) >= S.KIPP) for (let i = 0; i < 6; i++) { ctx.fillStyle = pal.nacht; ctx.fillRect(c + Math.sign(e) * (8 - i) - 1, y - 9 - i, 3, i * 2 + 2); ctx.fillStyle = pal.robe[5]; ctx.fillRect(c + Math.sign(e) * (8 - i), y - 8 - i, 1, i * 2); } }
    if (r.brace?.seen) { ctx.fillStyle = pal.nacht; ctx.fillRect(x - 2, y - 13, 11, 11); ctx.fillStyle = pal.eisen[0][5]; ctx.fillRect(x, y - 11, 2, 7); ctx.fillRect(x + 5, y - 11, 2, 7); ctx.fillRect(x, y - 8, 7, 2); }
  }
}

// ---- Eingabe ------------------------------------------------------------
let drag = null;
cv.addEventListener('pointerdown', e => { if (mode === 'start' || mode === 'ende') return; if (mode === 'abwehr') { abwehr(); return; } fahrt = 0; Ton.wake(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const k = A.W / cv.clientWidth, dx = (e.clientX - drag.x) * k, dy = -(e.clientY - drag.y) * k; fahrt = 0;
  if (lenkbar()) lenke(dx * 0.42, dy * 0.42); else turn(dx * 0.0036, dy * 0.0036);
  drag.x = e.clientX; drag.y = e.clientY;
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { drag = null; });
addEventListener('keydown', e => {
  const play = mode !== 'start' && mode !== 'ende';
  if (e.key.startsWith('Arrow') && play) { held.add(e.key); e.preventDefault(); }
  if (play && /^[1-7]$/.test(e.key)) { const a = Object.keys(ARTEN).filter(a => S.known(g, a))[e.key - 1]; if (a) waehle(a); }
  if (e.key === 'Escape') { if (!$('baum').hidden) zu(); entlade(); }
  if (e.key === 'Shift') held.add('Shift');
  if (e.code === 'Space' && play && $('baum').hidden && (document.activeElement === cv || document.activeElement === document.body || document.activeElement.id === 'feuer')) { e.preventDefault(); if (!e.repeat) lade('taste'); }
});
addEventListener('keyup', e => { held.delete(e.key); if (e.code === 'Space') los('taste'); });
addEventListener('blur', () => { held.clear(); entlade(); });
$('feuer').addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); try { $('feuer').setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } lade('zeiger'); });
$('feuer').addEventListener('pointermove', e => { if (laden?.quelle !== 'zeiger') return; const b = $('feuer').getBoundingClientRect(); if (e.clientX < b.left - 60 || e.clientY < b.top - 90) entlade(); });
$('feuer').addEventListener('pointerup', () => los('zeiger')); $('feuer').addEventListener('pointercancel', entlade); $('feuer').addEventListener('contextmenu', e => e.preventDefault());
$('statik').onclick = () => { xray = !xray; $('statik').setAttribute('aria-pressed', xray); if (xray) say('Balken: Tragkraft. Roter Strich: hier stürzt der Raum ein.' + (S.ORT.physik ? ' Pfeil: dorthin kippt er.' : '')); };
$('ton').onclick = () => { Ton.wake(); $('ton').setAttribute('aria-pressed', Ton.toggle()); };
const begin = () => { $('start').hidden = $('ende').hidden = true; mode = 'zielen'; hud(); cv.focus({ preventScroll: true }); };
const auf = () => { netz.zeige(); $('baum').hidden = false; $('zu').focus({ preventScroll: true }); };
function zu() { $('baum').hidden = true; hud(); cv.focus({ preventScroll: true }); if (g.neu) { g.neu = false; if (!calm) fahrt = 4.2; say('Brich Breschen in die Mauern und zerschlag die drei Herzen dahinter!'); } }
$('baumknopf').onclick = auf; $('zu').onclick = zu;
const titan = (seed, mood, level) => { reset(seed, mood, level, 'titan'); begin(); g.neu = true; if (profil.punkte > 0) auf(); else zu(); };
$('los').onclick = () => { Ton.wake(); reset(+query.get('burg') || fresh(), g.mood, 0, 'mark'); begin(); say('Halt „Feuer“ gedrückt: Pulver laden. Loslassen schießt.'); msgT = 4; };
$('los2').onclick = () => { Ton.wake(); titan(+query.get('burg') || fresh(), +(query.get('stimmung') ?? profil.stufe + 2), profil.stufe); };
$('zurueck').onclick = () => { $('ende').hidden = true; $('start').hidden = false; mode = 'start'; hud(); $('los2').focus({ preventScroll: true }); };
$('neu').onclick = () => { const lv = g.over === 'verloren' ? g.level : g.level + 1; if (g.ort === 'titan') titan(fresh(), g.mood + 1, lv); else { reset(fresh(), g.mood + 1, lv, 'mark'); begin(); } };
$('nochmal').onclick = () => { if (g.ort === 'titan') titan(g.seed, g.mood, g.level); else { reset(g.seed, g.mood, g.level, 'mark'); begin(); } };
const regler = [];
for (const k of ['speed', 'gravity', 'wind', 'blast']) {
  const i = $('w-' + k), show = () => { $('o-' + k).textContent = S.TUNE[k].toLocaleString('de'); };
  regler.push(() => { i.value = S.TUNE[k]; show(); }); i.oninput = () => { S.TUNE[k] = +i.value; show(); };
}

function fit() {                         // die große Burg darf im Querformat breiter werden
  const h = innerHeight, max = S.COLS > 9 ? 1.12 : 0.9, w = Math.min(innerWidth, h * max);
  const H = Math.round(w / h > 0.62 ? 435 : clamp(270 * h / w, 435, 620)), W = Math.max(270, Math.round(H * w / h));
  stage.style.width = w + 'px';
  if (cv.width !== W || cv.height !== H) { low.width = cv.width = W; low.height = cv.height = H; }
  A.size(W, H);
}
addEventListener('resize', fit);

let last = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  update(dt); draw();
  requestAnimationFrame(frame);
}
function boot(d) {
  const keep = d?.g && !d.g.over && d.g.v === 3 ? d.g : null, seed = query.get('burg');
  if (keep) { for (const r of keep.rooms) { delete r.weg; delete r.k; } keep.koerper = []; keep.fliegt = 0; }
  reset(seed ? +seed : fresh(), +(query.get('stimmung') ?? 0), 0, keep?.ort || 'mark', keep);
  if (keep && d.playing) begin();
  requestAnimationFrame(frame);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ g, playing: mode !== 'start' && mode !== 'ende' }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
if (query.has('test')) window.probe = { get g() { return g; }, get mode() { return mode; }, aim, shoot, S, A, bakeAll, profil, netz, waehle, get balls() { return balls; }, get schlag() { return schlag; }, feuern(e) { feind.push(e); }, get ladung() { return ladung; }, react, stop() { fahrt = 0; } };
