// Ablauf: Karte → Platz wählen → Marsch → zielen, laden, schießen → Karte …
import * as W from './welt.js';
import * as B from './bild.js';
import * as Ton from './sound.js';
import { MOODS } from './stil.js';

const $ = id => document.getElementById(id), { sin, cos, max, min, abs, hypot, PI, exp } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), zuf = (a, b) => a + Math.random() * (b - a);
const frage = new URLSearchParams(location.search), ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, spur = $('spur'), ctx = spur.getContext('2d');
const PULVER = 28, HUB = 1.3, MARSCH = 150;      // Schüsse, Sekunden bis volle Ladung, bequemer Weg pro Nacht
let w, modus = 'start', stimmung = +(frage.get('stimmung') ?? Math.floor(Math.random() * MOODS.length)) % MOODS.length, zeit = 0;
let ort = { x: 0, y: 0, z: 0 }, ziel = { yaw: 0, pitch: 0.2 }, pulver, naechte, laden = null, ladung = 0, letzte = null, ball = null, marke = null, ende = null, wart = 0, ballSpur = 0;
let karte = { yaw: 0.6, neig: 0.72, zoom: 1, wahl: null, kosten: null }, marsch = null, blick = null, zoom = 1, ruettel = 0, blitz = 0, hell = 0, zeitlupe = 0, halt = 0, rueck = 0, fokus = null, dreh = 0, frei = true, summe = 0;
const kam = { p: [0, 0, 0], z: [0, 0, 0], fov: 40 }, tasten = new Set();

const sag = (t, s = 2.4) => { $('meldung').textContent = t; $('meldung').classList.add('da'); sag.t = s; };
const grad = yaw => ((yaw * 180 / PI) % 360 + 360) % 360, himmel = yaw => ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'][Math.round(grad(yaw) / 45) % 8];
const herzen = () => w.herzen.filter(h => h.hp > 0).length;
function hud() {
  document.body.dataset.modus = modus; $('pulver').textContent = pulver; $('herzen').textContent = herzen() + '/3'; $('naechte').textContent = naechte; const p = Math.round(100 * w.steht); $('burg').style.width = p + '%'; $('burgzahl').textContent = 'Burg ' + p + ' %';
  $('feuer').disabled = modus !== 'zielen'; $('feuertext').textContent = laden ? 'Laden' : 'Feuer'; $('pegel').style.setProperty('--ladung', ladung * 100 + '%'); $('letzte').hidden = letzte == null; $('letzte').style.bottom = (letzte ?? 0) * 100 + '%'; $('kartenknopf').disabled = modus !== 'zielen'; $('platz').hidden = !(modus === 'karte' && karte.wahl);
}

// ---- Neue Belagerung -----------------------------------------------------------------
function stelle(x, z) { const y = W.boden(w, x, z); ort = { x, y, z }; ziel.yaw = Math.atan2(-x, z); ziel.pitch = clamp(Math.atan2(58 - y, hypot(x, z)) + 0.1, 0.02, 0.6); B.setzeLager(ort, ziel.yaw); B.kugelAn(); }
function neu(seed = +(frage.get('burg') || 1 + Math.floor(Math.random() * 9999))) {
  w = W.neueWelt(seed); w.steht = 1; pulver = PULVER; naechte = 0; ende = null; ball = null; marke = null; letzte = null; ladung = 0; laden = null; fokus = null; karte.wahl = null; summe = 0; B.setzeStimmung(stimmung); document.documentElement.style.setProperty('--ton', MOODS[stimmung].ui); B.zeige(w); stelle(...W.START); B.setzeFelder(null, 0); $('ende').hidden = true; hud();
}
const setz = m => { modus = m; hud(); };

// ---- Ereignisse aus der Welt -------------------------------------------------------------
function reagiere(ev) {
  let text = '';
  for (const e of ev) switch (e.t) {
    case 'treffer': Ton.play('treffer'); B.qualm(e.x, e.y, e.z, 3.4, 0.22, 0.95, B.R.licht, 0, 0, 0, 1.6); for (let i = 0; i < 12; i++) B.qualm(e.x + zuf(-2, 2), e.y + zuf(-2, 2), e.z + zuf(-2, 2), zuf(2, 4), zuf(1, 2.4), zuf(0.3, 0.8), B.R.nebel, zuf(-7, 7), zuf(-1, 6), zuf(-7, 7)); ruettel = max(ruettel, 0.7 + e.kraft * 0.5); halt = 0.05; break;
    case 'boden': Ton.play('boden'); for (let i = 0; i < 8; i++) B.qualm(e.x, e.y + 0.5, e.z, zuf(1.4, 2.6), zuf(0.6, 1.4), 0.35, B.R.nebel, zuf(-4, 4), zuf(1, 6), zuf(-4, 4)); for (let i = 0; i < 14; i++) B.stueck(e.x, e.y + 0.6, e.z, zuf(-8, 8), zuf(5, 15), zuf(-8, 8), 3, 0.5, 2); break;
    case 'bloecke': { const n = e.weg.length, teil = min(1, (e.leise ? 40 : 130) / n), v = e.leise ? 1.5 : 9; summe += n; for (const b of e.weg) if (Math.random() < teil) { const dx = b.x - e.x, dy = b.y - e.y, dz = b.z - e.z, l = hypot(dx, dy, dz) + 0.4, k = v * zuf(0.4, 1.5); B.stueck(b.x, b.y, b.z, dx / l * k + zuf(-2, 2), dy / l * k + zuf(0, 6), dz / l * k + zuf(-2, 2), b.m, zuf(0.45, 1), 4); } break; }
    case 'kippt': case 'faellt': B.neuerKoerper(e.k); fokus = e.k; if (e.k.n > 250) { Ton.play(e.t === 'kippt' ? 'knarren' : 'einsturz'); text = (text ? text + ' ' : '') + `${e.k.name} ${e.t === 'kippt' ? 'kippt nach ' + himmel(Math.atan2(e.k.dx, -e.k.dz)) : 'stürzt ein'}!`; zeitlupe = max(zeitlupe, 0.45); ruettel = max(ruettel, 0.7); } for (let i = 0; i < 14; i++) B.qualm(e.k.px + zuf(-6, 6), e.k.py + zuf(-1, 2), e.k.pz + zuf(-6, 6), zuf(2, 4), zuf(1.4, 3), zuf(0.3, 0.7), B.R.nebel, zuf(-6, 6), zuf(0, 3), zuf(-6, 6)); break;
    case 'schlag': { const k = min(1, e.R / 5.5); Ton.play(k > 0.5 ? 'einsturz' : 'boden'); ruettel = max(ruettel, 0.5 + k); if (k > 0.6) halt = max(halt, 0.04); for (let i = 0; i < 5 + k * 9; i++) B.qualm(e.x + zuf(-3, 3), e.y + zuf(-2, 2), e.z + zuf(-3, 3), zuf(2, 5), zuf(1.4, 3.2), zuf(0.3, 0.75), B.R.nebel, zuf(-9, 9), zuf(0, 7), zuf(-9, 9)); break; }
    case 'zerschellt': { B.wegKoerper(e.k); Ton.play('explosion'); const teil = min(1, 700 / e.stuecke.length), gr = min(1, e.k.n / 1500); ruettel = max(ruettel, 0.6 + gr * 1.3); blitz = 0; for (const s of e.stuecke) { if (Math.random() < teil) B.stueck(s.x, s.y, s.z, zuf(-6, 6) + e.k.dx * 4, zuf(0, 10), zuf(-6, 6) + e.k.dz * 4, s.m, zuf(0.7, 1.4), 6); if (Math.random() < 55 / e.stuecke.length) B.qualm(s.x, s.y, s.z, zuf(3, 6.5), zuf(2.4, 5), zuf(0.25, 0.75), B.R.nebel, zuf(-9, 9), zuf(0, 6), zuf(-9, 9)); } break; }
    case 'angeschlagen': Ton.play('eisen'); text = `Das Herz im ${e.h.name} ist gesprungen. Noch ${e.h.hp} Treffer!`; blitz = 0.6; break;
    case 'herz': Ton.play('herz'); blitz = 1; zeitlupe = max(zeitlupe, 0.5); text = `Das Herz im ${e.h.name} ist erloschen!`; for (let i = 0; i < 40; i++) B.stueck(e.x, e.y, e.z, zuf(-16, 16), zuf(4, 24), zuf(-16, 16), W.M.herz, zuf(0.4, 0.9), 3); for (let i = 0; i < 8; i++) B.qualm(e.x, e.y, e.z, zuf(3, 6), zuf(0.5, 1.2), 0.7, B.R.herz, zuf(-8, 8), zuf(0, 8), zuf(-8, 8)); break;
  }
  if (text) sag(text, 3); B.auffrischen(); if (ev.length) B.setzeFahnen();
}

// ---- Schießen ---------------------------------------------------------------------------------
function lade(quelle) { if (modus !== 'zielen' || laden) return; Ton.wake(); laden = { quelle, t: 0 }; ladung = 0; Ton.play('laden'); hud(); }
function los(quelle) { if (!laden || laden.quelle !== quelle) return; const kurz = laden.t < 0.14; laden = null; if (kurz) { ladung = 0; sag('Halt gedrückt, um Pulver zu laden.'); return hud(); } letzte = ladung; feuere(ladung); }
function entlade() { if (!laden) return; laden = null; ladung = 0; sag('Abgebrochen.'); hud(); }
function feuere(kraft) {
  if (modus !== 'zielen' || pulver < 1) return; pulver--; w.schuss = (w.schuss || 0) + 1; summe = 0; ball = W.schuss(ort, ziel.yaw, ziel.pitch, kraft); marke = null; fokus = null; ladung = 0; rueck = 1; hell = 0.8; ruettel = 0.5 + kraft * 0.6; Ton.play('schuss');
  const [dx, dy, dz] = W.richtung(ziel.yaw, ziel.pitch); for (let i = 0; i < 22; i++) { const v = zuf(2, 20); B.qualm(ball.x + dx * i * 0.15, ball.y + dy * i * 0.15, ball.z + dz * i * 0.15, zuf(0.8, 2), zuf(0.8, 2.2), zuf(0.3, 0.85), B.R.nebel, dx * v + zuf(-2, 2), dy * v + zuf(-1, 2), dz * v + zuf(-2, 2)); } for (let i = 0; i < 5; i++) B.qualm(ball.x + dx * i, ball.y + dy * i, ball.z + dz * i, 1.6 - i * 0.2, 0.12 + i * 0.02, 0.9, B.R.licht, dx * 20, dy * 20, dz * 20);
  B.kugel.visible = true; dreh = zuf(0, 1) < 0.5 ? -1 : 1; setz('flug');
}
function abrechnen() {                     // nach dem Schuss: gewonnen, verloren oder weiter
  w.steht = W.stehtNoch(w); W.neuerWind(w); B.setzeFahnen(); if (!herzen()) return schluss(true); if (pulver < 1) return schluss(false); setz('zielen');
}
function schluss(sieg) { ende = sieg; Ton.play(sieg ? 'sieg' : 'ende'); setz('ende'); $('titel').textContent = sieg ? 'Gefallen' : 'Pulver leer'; $('bilanz').textContent = sieg ? `Alle drei Herzen sind erloschen. ${PULVER - pulver} Schüsse, ${naechte} ${naechte === 1 ? 'Nacht' : 'Nächte'} auf dem Marsch, ${Math.round(100 - w.steht * 100)} % der Burg liegen in Trümmern.` : `${herzen() === 1 ? 'Ein Herz schlägt' : herzen() + ' Herzen schlagen'} noch. ${Math.round(100 - w.steht * 100)} % der Burg liegen in Trümmern.`; setTimeout(() => { if (modus === 'ende') $('ende').hidden = false; }, 1400); }

// ---- Karte -----------------------------------------------------------------------------------------
function oeffneKarte() { if (modus !== 'zielen') return; entlade(); karte.kosten = W.reichweite(w, ort.x, ort.z, 9999); B.setzeFelder(karte.kosten, MARSCH); karte.yaw = ziel.yaw + 0.5; karte.zoom = hoch() ? 1.12 : 1; karte.neig = hoch() ? 1 : 0.76; karte.wahl = null; setz('karte'); sag('Tipp auf das Gelände, wo die Kanone stehen soll.', 4); }
function schliesseKarte() { B.geist.visible = false; karte.wahl = null; setz('zielen'); }
function waehle(px, py) {                  // Bildpunkt → Gelände → nächster ebener Platz
  let nx = px, ny = py, best = null;
  const name = W.PLAETZE.map(p => { const [x, z] = lagePlatz(p), q = B.auf2D(x, W.boden(w, x, z) + 12, z); return { x, z, d: hypot(q.x - (nx * 0.5 + 0.5) * B.BW, q.y - (0.5 - ny * 0.5) * B.BH) }; }).sort((a, b) => a.d - b.d)[0]; let P = null;
  if (name.d < 22) P = [name.x, name.z]; else { const d = B.strahl(nx, ny), o = B.kamera.position; for (let t = 300; t < 1300; t += 1) { const x = o.x + d[0] * t, y = o.y + d[1] * t, z = o.z + d[2] * t; if (abs(x) < W.RAND && abs(z) < W.RAND && y < W.boden(w, x, z)) { P = [x, z]; break; } } }
  if (!P) return; for (let k = 0; k < w.weg.length; k++) if (w.weg[k] === 2 && karte.kosten[k] < 1e9) { const [x, z] = W.punkt(k % W.NF, Math.floor(k / W.NF)), d = hypot(x - P[0], z - P[1]); if (d < 13 && (!best || d < best.d)) best = { d, x, z, k }; }
  if (!best) { Ton.play('boden'); return sag('Zu steil für die Kanone. Die gepunkteten Flächen sind eben genug.'); }
  const y = W.boden(w, best.x, best.z), kosten = karte.kosten[best.k], n = Math.ceil(kosten / MARSCH), platz = W.PLAETZE.find(p => { const [x, z] = lagePlatz(p); return hypot(x - best.x, z - best.z) < 16; }), sicht = w.herzen.map(h => ({ h, frei: h.hp > 0 && W.sichtFrei(w, best.x, y + 2.3, best.z, h) }));
  karte.wahl = { x: best.x, y, z: best.z, naechte: n, flick: Math.round(kosten * 1.1), sicht }; B.geist.position.set(best.x, y, best.z); B.geist.rotation.y = PI - Math.atan2(-best.x, best.z) + PI; B.geist.rotation.y = -Math.atan2(-best.x, best.z); B.geist.visible = true; Ton.play('knacks');
  const f = sicht.filter(s => s.frei).map(s => s.h.name), hier = kosten < 4; $('platzname').textContent = platz?.name || 'Freies Gelände im ' + himmel(Math.atan2(best.x, -best.z));
  $('platztext').textContent = `${f.length ? 'Freie Sicht: ' + f.join(', ') : 'Kein Herz in Sicht'}. ${Math.round(hypot(best.x, best.z))} Schritt entfernt, Höhe ${Math.round(y)}. ` + (hier ? 'Hier stehst du.' : `${n} ${n === 1 ? 'Nacht' : 'Nächte'} Marsch.`); $('hin').disabled = hier; hud();
}
const lagePlatz = p => [sin(p.a * PI / 180) * p.d, -cos(p.a * PI / 180) * p.d];
function marschiere() {
  const z = karte.wahl; if (!z || $('hin').disabled) return; const n = W.flicke(w, z.flick); naechte += z.naechte; for (let i = 0; i < z.naechte; i++) W.neuerWind(w); w.steht = W.stehtNoch(w); B.geist.visible = false; { const l = hypot(z.x, z.z); marsch = { t: 0, von: { p: [z.x / l * 215, 150, z.z / l * 215], z: [0, 50, 0], fov: 46 } }; } stelle(z.x, z.z); marke = null; B.auffrischen(); B.setzeFahnen(); zoom = 1; karte.wahl = null; setz('marsch'); Ton.play('donner');
  sag(n > 20 ? `Die Besatzung hat ${n} Steine nachgemauert.` : 'Ihr erreicht die neue Stellung.', 3.5);
}

// ---- Kamera -----------------------------------------------------------------------------------------
const hoch = () => B.BH > B.BW, bodenfrei = p => { p[1] = max(p[1], W.boden(w, p[0], p[2]) + 2.2); return p; };
function zielKamera() { const d = W.richtung(ziel.yaw, ziel.pitch), f = [sin(ziel.yaw), 0, -cos(ziel.yaw)], p = bodenfrei([ort.x - f[0] * 13, ort.y + 5.4, ort.z - f[2] * 13]), h = 0.6; return { p, z: [p[0] + f[0] * 100, p[1] + Math.tan(ziel.pitch * h + 0.02) * 100, p[2] + f[2] * 100], fov: (hoch() ? 56 : 46) / zoom, d }; }
function kartenKamera() { const r = 1000, c = cos(karte.neig), a = karte.yaw, m = karte.zoom > 1.05 && karte.wahl ? karte.wahl : { x: 0, y: 30, z: 0 }, breit = B.BW / B.BH; return { p: [m.x - sin(a) * r * c, m.y + r * sin(karte.neig), m.z + cos(a) * r * c], z: [m.x, m.y - (karte.wahl ? 12 : 0), m.z], fov: 2 * Math.atan(max(158, 196 / breit) / r) * 180 / PI / karte.zoom }; }
function szenenKamera(dt) {
  if (modus === 'karte') return kartenKamera();
  if (modus === 'start') { const a = zeit * 0.05 + 2.6, r = hoch() ? 235 : 170; return { p: [sin(a) * r, 62 + sin(zeit * 0.1) * 6, -cos(a) * r], z: [0, hoch() ? 50 : 64, 0], fov: 46 }; }
  if (modus === 'ende') { const a = zeit * 0.07, r = hoch() ? 210 : 150; return { p: bodenfrei([sin(a) * r, 80, -cos(a) * r]), z: [0, 56, 0], fov: 44 }; }
  if (modus === 'flug' && ball && !ball.fertig) { const v = hypot(ball.vx, ball.vy, ball.vz), k = min(1, ball.t / 0.5); if (k < 0.35) return null; return { p: bodenfrei([ball.x - ball.vx / v * 17, ball.y - ball.vy / v * 13 + 4.5, ball.z - ball.vz / v * 17]), z: [ball.x + ball.vx * 0.35, ball.y + ball.vy * 0.35, ball.z + ball.vz * 0.35], fov: 50, weich: 5 }; }
  if (blick) { const k = fokus && w.koerper.includes(fokus) ? fokus : null; if (k) { const l = W.lage(k, k.sx, k.sy, k.sz); blick.z = blick.z.map((q, i) => mix(q, l[i], 1 - exp(-dt * 3))); blick.r = mix(blick.r, 62 + min(30, k.H * 0.5), 1 - exp(-dt * 1.4)); } blick.a += dt * 0.09 * dreh * (ruhig ? 0 : 1); const p = [blick.z[0] - sin(blick.a) * blick.r, blick.z[1] + blick.r * 0.3, blick.z[2] + cos(blick.a) * blick.r]; return { p: bodenfrei(p), z: blick.z, fov: hoch() ? 58 : 46, weich: 3.4 }; }
  return zielKamera();
}
function kameraTakt(dt) {
  const s = szenenKamera(dt); if (s) {
    if (marsch) { marsch.t = min(1, marsch.t + dt / 2.2); const t = marsch.t * marsch.t * (3 - 2 * marsch.t), v = marsch.von; for (let i = 0; i < 3; i++) { kam.p[i] = mix(v.p[i], s.p[i], t); kam.z[i] = mix(v.z[i], s.z[i], t); } kam.fov = mix(v.fov, s.fov, t); kam.p[1] += sin(t * PI) * 30; if (marsch.t >= 1) { marsch = null; if (modus === 'marsch') setz('zielen'); } }
    else { const k = modus === 'zielen' && kam.nah ? 1 - exp(-dt * 16) : 1 - exp(-dt * (s.weich || (modus === 'karte' ? 7 : 5))); let r = 0; for (let i = 0; i < 3; i++) { r += abs(s.p[i] - kam.p[i]); kam.p[i] = mix(kam.p[i], s.p[i], k); kam.z[i] = mix(kam.z[i], s.z[i], k); } kam.fov = mix(kam.fov, s.fov, k); kam.nah = modus === 'zielen' && r < 3; }
  }
  const q = ruhig ? 0 : ruettel * ruettel * 0.7, c = B.kamera; c.position.set(kam.p[0] + zuf(-q, q), kam.p[1] + zuf(-q, q), kam.p[2] + zuf(-q, q)); if (c.position.y < W.boden(w, c.position.x, c.position.z) + 1.5) c.position.y = W.boden(w, c.position.x, c.position.z) + 1.5; c.near = modus === 'karte' ? 200 : 1; c.far = 1700; c.fov = kam.fov; c.aspect = B.BW / B.BH; c.lookAt(kam.z[0], kam.z[1], kam.z[2]); c.updateProjectionMatrix(); c.updateMatrixWorld();
}

// ---- Überlagerung: Fadenkreuz, Einschlag, Kartenzeichen -----------------------------------------------
function text(t, x, y, f) { ctx.font = `16px VT323, monospace`; ctx.textAlign = 'center'; ctx.fillStyle = '#040406'; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) ctx.fillText(t, Math.round(x) + a, Math.round(y) + b); ctx.fillStyle = f; ctx.fillText(t, Math.round(x), Math.round(y)); }
function ueberlagerung() {
  if (spur.width !== B.BW || spur.height !== B.BH) { spur.width = B.BW; spur.height = B.BH; } ctx.clearRect(0, 0, B.BW, B.BH); const ui = MOODS[stimmung].ui, kn = '#e6dcc0', na = '#040406', pt = (x, y, f, b = 1, h = 1) => { ctx.fillStyle = f; ctx.fillRect(Math.round(x), Math.round(y), b, h); };
  if (modus === 'zielen') {                // Fadenkreuz zeigt nur, wohin das Rohr weist
    const d = W.richtung(ziel.yaw, ziel.pitch), m = W.muendung(ort, ziel.yaw, ziel.pitch), D = hypot(ort.x, ort.z), c = B.auf2D(m[0] + d[0] * D, m[1] + d[1] * D, m[2] + d[2] * D);
    if (c.vorn) { for (const [a, b, l, h] of [[-9, 0, 5, 1], [5, 0, 5, 1], [0, -9, 1, 5], [0, 5, 1, 5]]) { pt(c.x + a - 1, c.y + b - 1, na, l + 2, h + 2); pt(c.x + a, c.y + b, kn, l, h); } for (let i = 1; i < 6; i++) { pt(c.x - 3, c.y + 5 + i * 9, na, 7, 3); pt(c.x - 2, c.y + 6 + i * 9, i % 2 ? kn : ui, 5, 1); } pt(c.x, c.y, ui); }
    if (marke) { const q = B.auf2D(...marke); if (q.vorn) for (let i = -4; i <= 4; i++) for (const s of [1, -1]) { pt(q.x + i, q.y + i * s - 1, na, 1, 3); } if (q.vorn) for (let i = -3; i <= 3; i++) for (const s of [1, -1]) pt(q.x + i, q.y + i * s, ui); }
  }
  if (modus === 'karte') {
    for (const h of w.herzen) { const q = B.auf2D(h.x, h.y, h.z), an = h.hp > 0; if (karte.wahl && an) { const s = karte.wahl.sicht.find(s => s.h === h), a = B.auf2D(karte.wahl.x, karte.wahl.y + 3, karte.wahl.z), n = Math.round(hypot(q.x - a.x, q.y - a.y) / 4); for (let i = 1; i < n; i++) if (s.frei || i % 3 === 0) pt(mix(a.x, q.x, i / n), mix(a.y, q.y, i / n), s.frei ? kn : '#9a927e', 2, 1); } const r = MOODS[stimmung].herz, g = [[-1, -2, 3, 5], [-2, -1, 5, 3]]; for (const [a, b, l, m] of g) pt(q.x + a - 1, q.y + b - 1, na, l + 2, m + 2); for (const [a, b, l, m] of g) pt(q.x + a, q.y + b, an ? (sin(zeit * 5) > 0 ? r[2] : r[1]) : '#4a4438', l, m); }
    for (const p of W.PLAETZE) { const [x, z] = lagePlatz(p), y = W.boden(w, x, z), a = B.auf2D(x, y, z), q = B.auf2D(x, y + 12, z); for (let i = q.y + 2; i < a.y; i += 2) pt(a.x, i, kn); text(p.name, clamp(q.x, 34, B.BW - 34), q.y, kn); }
    const o = B.auf2D(ort.x, ort.y + 2, ort.z); for (let i = 0; i < 5; i++) { pt(o.x - 5 + i, o.y - 12 + i + sin(zeit * 4) * 2, na, 11 - i * 2, 2); pt(o.x - 4 + i, o.y - 12 + i + sin(zeit * 4) * 2, ui, 9 - i * 2, 1); }
  }
}

// ---- Takt -----------------------------------------------------------------------------------------------
function takt(real) {
  zeit += real; let dt = real; if (halt > 0) { halt -= real; dt = 0; } else if (zeitlupe > 0) { zeitlupe -= real; dt *= 0.35; } if (blick?.eilig) dt = real * 3;
  if (laden) { laden.t += real; const k = laden.t / HUB % 2; ladung = k < 1 ? k : 2 - k; $('pegel').style.setProperty('--ladung', ladung * 100 + '%'); }
  if (modus === 'zielen') { const v = real * (tasten.has('shift') ? 0.1 : 0.42) / zoom, l = (...k) => k.some(q => tasten.has(q)); ziel.yaw += v * (l('arrowright', 'd') - l('arrowleft', 'a')); ziel.pitch = clamp(ziel.pitch + v * 0.7 * (l('arrowup', 'w') - l('arrowdown', 's')), -0.25, 1.25); }
  if (modus === 'karte') karte.yaw += real * 1.3 * ((tasten.has('arrowleft') || tasten.has('a')) - (tasten.has('arrowright') || tasten.has('d')));
  if (modus === 'flug') {
    if (!ball.fertig) { const ev = []; W.flug(w, ball, dt, ev); ballSpur -= dt; if (ballSpur < 0) { ballSpur = 0.025; B.qualm(ball.x, ball.y, ball.z, 0.8, 0.7, 0.6, B.R.nebel, 0, 0, 0, 1.4); } B.kugel.position.set(ball.x, ball.y, ball.z);
      if (ev.length) reagiere(ev); if (ball.fertig) { B.kugel.visible = false; const t = ev.find(e => e.t === 'treffer' || e.t === 'boden'); if (t) marke = [t.x, t.y, t.z]; else sag('Vorbei.'); wart = t ? (t.t === 'treffer' ? 1.5 : 0.9) : 0.6; if (t) blick = { z: [t.x, t.y, t.z], a: Math.atan2(ball.vx, -ball.vz), r: t.t === 'treffer' ? 46 : 36 }; } }
    else if (w.koerper.length) { reagiere(W.takt(w, dt)); if (!w.koerper.length) wart = 2.4; } else if ((wart -= dt) < 0) { blick = null; abrechnen(); }
  } else if (w.koerper.length) reagiere(W.takt(w, dt));
  ruettel *= exp(-real * 4.2); blitz *= exp(-real * 5); hell *= exp(-real * 16); rueck *= exp(-real * 4); if ((sag.t -= real) < 0) $('meldung').classList.remove('da');
  B.lafette.rotation.y = -ziel.yaw; B.rohr.rotation.x = ziel.pitch; B.lafette.position.set(-sin(ziel.yaw) * rueck * 1.6, 0, cos(ziel.yaw) * rueck * 1.6);
  B.teilchen(dt); kameraTakt(real); B.setze({ zeit, karte: modus === 'karte' ? 1 : 0, blitz, hell }); if (!stumm) { B.zeichne(real); ueberlagerung(); }
}
let stumm = false, alt = 0, last = 16, zaehl = 0, fein = 1, angehalten = false;
function schleife(n) { requestAnimationFrame(schleife); const d = n - alt; alt = n; if (angehalten || document.hidden) return; takt(min(0.05, d / 1000));
  last = mix(last, min(d, 100), 0.03); if (++zaehl > 150) { zaehl = 0; if (last > 26 && fein > 0.45) { fein *= 0.72; messe(); } } }      // zu langsam: gröbere Pixel
function messe() { const r = $('spiel').getBoundingClientRect(); B.groesse(r.width, r.height, fein); spur.style.width = $('bild').style.width; spur.style.height = $('bild').style.height; }

// ---- Eingabe ---------------------------------------------------------------------------------------------
const zeiger = new Map(); let weg = 0, abstand = 0; const flaeche = $('bild');
const norm = e => { const b = flaeche.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2]; };
flaeche.addEventListener('pointerdown', e => { Ton.wake(); try { flaeche.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } zeiger.set(e.pointerId, [e.clientX, e.clientY]); if (zeiger.size === 1) weg = 0; else { weg = 99; abstand = 0; } if (blick) blick.eilig = true; });
flaeche.addEventListener('pointermove', e => {
  const p = zeiger.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; weg += abs(dx) + abs(dy);
  if (zeiger.size === 2) { const [a, b] = [...zeiger.values()], d = hypot(a[0] - b[0], a[1] - b[1]); if (abstand) zoome(d / abstand); abstand = d; return; } if (zeiger.size > 2 || weg < 6) return;
  if (modus === 'zielen') { const k = kam.fov * PI / 180 / flaeche.clientHeight * 0.95; ziel.yaw += dx * k; ziel.pitch = clamp(ziel.pitch - dy * k, -0.25, 1.25); } else if (modus === 'karte') { karte.yaw -= dx * 0.006; karte.neig = clamp(karte.neig + dy * 0.004, 0.45, 1.3); }
});
const hoch2 = e => { const da = zeiger.delete(e.pointerId); abstand = 0; if (da && e.type === 'pointerup' && weg < 8 && !zeiger.size && modus === 'karte') waehle(...norm(e)); };
flaeche.addEventListener('pointerup', hoch2); flaeche.addEventListener('pointercancel', hoch2); flaeche.addEventListener('contextmenu', e => e.preventDefault());
function zoome(k) { if (modus === 'karte') karte.zoom = clamp(karte.zoom * k, 1, 3); else if (modus === 'zielen') zoom = clamp(zoom * k, 1, 3.2); }
flaeche.addEventListener('wheel', e => { e.preventDefault(); zoome(exp(-e.deltaY * 0.0012)); }, { passive: false });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
  if (e.code === 'Space') { if (e.target.closest?.('button')) return; e.preventDefault(); if (blick) blick.eilig = true; if (!e.repeat) lade('taste'); return; }
  if (e.repeat) return; if (k === 'k' || k === 'm') modus === 'karte' ? schliesseKarte() : oeffneKarte(); else if (k === 'escape') { if (modus === 'karte') schliesseKarte(); else entlade(); } else if (k === 'enter' && modus === 'karte' && !e.target.closest?.('button')) marschiere(); else { if (k.startsWith('arrow')) e.preventDefault(); tasten.add(k); }
});
addEventListener('keyup', e => { tasten.delete(e.key.toLowerCase()); if (e.code === 'Space') los('taste'); });
addEventListener('blur', () => { tasten.clear(); entlade(); });
const F = $('feuer'); F.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); try { F.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } lade('zeiger'); });
F.addEventListener('pointermove', e => { if (laden?.quelle !== 'zeiger') return; const b = F.getBoundingClientRect(); if (e.clientX < b.left - 60 || e.clientY < b.top - 90) entlade(); }); F.addEventListener('pointerup', () => los('zeiger')); F.addEventListener('pointercancel', entlade); F.addEventListener('contextmenu', e => e.preventDefault());
$('kartenknopf').onclick = oeffneKarte; $('zurueck').onclick = schliesseKarte; $('hin').onclick = marschiere; $('ton').onclick = () => $('ton').setAttribute('aria-pressed', Ton.toggle());
$('licht').onclick = () => { stimmung = (stimmung + 1) % MOODS.length; B.setzeStimmung(stimmung); document.documentElement.style.setProperty('--ton', MOODS[stimmung].ui); };
$('links2').onclick = () => { karte.yaw += PI / 4; }; $('rechts2').onclick = () => { karte.yaw -= PI / 4; };
$('los').onclick = () => { Ton.wake(); $('start').hidden = true; marsch = { t: 0, von: { ...kam, p: [...kam.p], z: [...kam.z] } }; setz('marsch'); { const n = w.herzen.filter(h => W.sichtFrei(w, ort.x, ort.y + 2.3, ort.z, h)).length; sag(`Drei Herzen halten die Burg. Von hier siehst du ${['keins', 'nur eins', 'zwei', 'alle'][n]}.`, 5); } };
$('neu').onclick = () => { stimmung = (stimmung + 1) % MOODS.length; neu(1 + Math.floor(Math.random() * 9999)); marsch = { t: 0, von: { ...kam, p: [...kam.p], z: [...kam.z] } }; setz('marsch'); };

try { B.start(); } catch (e) { $('start').innerHTML = '<h1>Kein 3D</h1><p>Dieser Browser kann die 3D-Darstellung (WebGL) nicht starten. Probier es in einem anderen Browser oder schalte die Hardwarebeschleunigung ein.</p>'; throw e; }
neu(); addEventListener('resize', messe); messe(); { const s = szenenKamera(0); kam.p = [...s.p]; kam.z = [...s.z]; kam.fov = s.fov; } requestAnimationFrame(schleife); $('los').disabled = false;
if (frage.has('test')) window.probe = { W, B, get w() { return w; }, get modus() { return modus; }, get mode() { return modus; }, ziel, karte, get ort() { return ort; }, get ladung() { return ladung; }, get ball() { return ball; }, get kam() { return kam; }, setzOrt(x, z) { stelle(x, z); }, feuere, reagiere, takt, halten(v) { angehalten = v; }, stumm(v) { stumm = v; }, stimmung(i) { stimmung = i; B.setzeStimmung(i); document.documentElement.style.setProperty('--ton', MOODS[i].ui); }, oeffneKarte, waehle, marschiere, springe() { const s = szenenKamera(0); kam.p = [...s.p]; kam.z = [...s.z]; kam.fov = s.fov; }, get pulver() { return pulver; }, set pulver(v) { pulver = v; hud(); }, get last() { return last; }, get fein() { return fein; } };
