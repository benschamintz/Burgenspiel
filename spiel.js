// Ablauf: Karte → Platz wählen → Marsch → zielen, laden, schießen → Karte …
import * as W from './welt.js';
import * as B from './bild.js';
import * as V from './wehr.js';
import * as Ton from './sound.js';
import { MOODS, FEST, glyph } from './stil.js';

import { GESCHOSSE, KNOTEN, REICHE, BAUSTEINE, SAGT, WERT, offen, vorrat } from './arsenal.js';
import * as Zug from './feldzug.js';
import { BURGEN } from './burgen.js';

const { WAFFEN } = V, $ = id => document.getElementById(id), { sin, cos, max, min, abs, hypot, PI, exp } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), zuf = (a, b) => a + Math.random() * (b - a);
const frage = new URLSearchParams(location.search), ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, spur = $('spur'), ctx = spur.getContext('2d');
const HUB = 1.3, MARSCH = 150;      // Schüsse, Sekunden bis volle Ladung, bequemer Weg pro Nacht
let w, modus = 'start', burgArt = BURGEN[frage.get('ort')] ? frage.get('ort') : 'dom', stimmung = 0, zeit = 0;
let ort = { x: 0, y: 0, z: 0 }, ziel = { yaw: 0, pitch: 0.2 }, pulver, naechte, laden = null, ladung = 0, letzte = null, ball = null, baelle = [], art = 'kugel', uebung = false, gewachsen = false, risse = [], marke = null, ende = null, wart = 0, ballSpur = 0;
let karte = { yaw: 0.6, neig: 0.72, zoom: 1, wahl: null, kosten: null }, marsch = null, blick = null, zoom = 1, ruettel = 0, blitz = 0, hell = 0, zeitlupe = 0, halt = 0, rueck = 0, fokus = null, dreh = 0, frei = true, summe = 0;
const LICHT = { sporn: 0, dom: 2, nadeln: 1, strom: 5, horn: 4, klamm: 3 }; const SPEICHER = 'burgenspiel2'; let stand = Zug.leer(), ausbau = 1; try { stand = Zug.lies(JSON.parse(localStorage.getItem(SPEICHER))); } catch { /* kein Speicher */ }
const merke = () => { if (!uebung) try { localStorage.setItem(SPEICHER, JSON.stringify(stand)); } catch { /* kein Speicher */ } }, alle = () => Object.fromEntries(KNOTEN.map(k => [k.id, 5]));
const kam = { p: [0, 0, 0], z: [0, 0, 0], fov: 40 }, tasten = new Set();

const sag = (t, s = 2.4) => { $('meldung').textContent = t; $('meldung').classList.add('da'); sag.t = s; };
const grad = yaw => ((yaw * 180 / PI) % 360 + 360) % 360, himmel = yaw => ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'][Math.round(grad(yaw) / 45) % 8];
const herzen = () => w.herzen.filter(h => h.hp > 0).length;
function hud() {
  document.body.dataset.modus = modus; document.body.toggleAttribute('data-uebung', uebung); $('pulver').textContent = uebung ? '∞' : pulver; $('arsenalknopf').textContent = 'Arsenal' + (!uebung && stand.punkte ? ' ' + stand.punkte : ''); $('arsenalknopf').classList.toggle('neu', !uebung && stand.punkte > 0); $('arsenalknopf').disabled = modus !== 'zielen'; $('aufbau').disabled = modus !== 'zielen'; $('kosten').textContent = GESCHOSSE[art].kosten > 1 && !uebung ? GESCHOSSE[art].kosten + ' Pulver' : ''; { const h = w.herzen[0]; $('herzen').textContent = h.hp + '/' + h.voll; } $('naechte').textContent = naechte; const p = Math.round(100 * w.steht); $('burg').style.width = p + '%'; $('burgzahl').textContent = 'Burg ' + p + ' %';
  $('feuer').disabled = modus !== 'zielen'; $('feuertext').textContent = laden ? 'Laden' : 'Feuer'; $('pegel').style.setProperty('--ladung', ladung * 100 + '%'); $('letzte').hidden = letzte == null; $('letzte').style.bottom = (letzte ?? 0) * 100 + '%'; $('kartenknopf').disabled = modus !== 'zielen'; $('platz').hidden = !(modus === 'karte' && karte.wahl); wehrHud();
}

// Zeile unter der Kopfleiste: wie weit die Spezialwaffe ist und wie viele Ballisten noch stehen
function wehrHud() {
  const z = w.wehr, da = V.steht(w, z.waffe), an = wehrAn(), n = z.ballisten.filter(b => V.steht(w, b.q)).length; $('wehr').hidden = !an || !['zielen', 'flug', 'abwehr', 'marsch', 'karte'].includes(modus); $('wehr').toggleAttribute('data-warnt', !!z.ziel);
  $('wehrname').textContent = da ? WAFFEN[z.art].name : z.waffe ? WAFFEN[z.art].name + ' zerstört' : `${w.plan.name}, Stufe ${Zug.ROEMISCH[w.stufe]}`; $('wehrtakt').hidden = !da; $('wehrtakt').replaceChildren(...Array.from({ length: z.runden }, (_, i) => { const e = document.createElement('i'); if (i < z.ladung) e.className = 'an'; return e; })); $('wehrnot').textContent = z.ziel ? (hypot(z.ziel.x - ort.x, z.ziel.z - ort.z) < 9 ? 'zielt auf dich!' : 'zielt auf die alte Stellung') : ''; $('ballisten').textContent = n ? `Ballisten ${n}` : 'keine Ballisten'; $('wehrknopf').setAttribute('aria-pressed', gegenwehr); B.setzeWehr(z.art, an && da ? z.ladung / z.runden : 0, !!z.ziel);
}

// ---- Neue Belagerung -----------------------------------------------------------------
const lager = () => B.setzeLager(ort, ziel.yaw, uebung ? Object.fromEntries(Object.keys(kisten).map(a => [a, 4])) : kisten), felderNeu = (kosten = null, weit = 0) => B.setzeFelder(kosten, weit, k => V.freierPlatz(w, k));
function fuelleKisten(zeigen = true) { for (const [a, g] of Object.entries(GESCHOSSE)) if (a !== 'kugel' && (uebung || stand.skills[a])) kisten[a] ??= vorrat(a, stand.skills[a] || 5); if (zeigen) lager(); }
function stelle(x, z) { const y = W.boden(w, x, z); ort = { x, y, z }; ziel.yaw = Math.atan2(-x, z); ziel.pitch = clamp(Math.atan2(62 - y, hypot(x, z)) + 0.12, 0.02, 0.6); lager(); B.kugelAn(); }
function neu(seed = +(frage.get('burg') || 1 + Math.floor(Math.random() * 9999)), welche = burgArt) {
  burgArt = welche; w = W.neueWelt(seed, burgArt, ausbau); kisten = {}; angriff = null; flucht = false; B.setzeBolzen(null); B.setzeStrahl(null); fuelleKisten(false); w.steht = 1; w.skills = uebung ? alle() : stand.skills; w.windstill = uebung && stille; pulver = Zug.pulverFuer(w.plan, ausbau); gewandert = false; naechte = 0; ende = null; ball = null; baelle = []; marke = null; letzte = null; ladung = 0; laden = null; fokus = null; blick = null; risse = []; karte.wahl = null; art = 'kugel'; stimmung = +(frage.get('stimmung') ?? LICHT[burgArt]); B.setzeStimmung(stimmung); document.documentElement.style.setProperty('--ton', MOODS[stimmung].ui); B.zeige(w); stelle(...w.start); felderNeu(); $('ende').hidden = true; waffen(); hud();
}
let gewischt = false, gewandert = false, schau = { a: 0, h: 0 }, stille = false, gegenwehr = true, kisten = {}, angriff = null, flucht = false; const wehrAn = () => !uebung || gegenwehr;
const setz = m => { modus = m; hud(); };

// ---- Ereignisse aus der Welt -------------------------------------------------------------
function reagiere(ev) {
  let text = '';
  for (const e of ev) switch (e.t) {
    case 'treffer': Ton.play(e.art === 'bombe' || e.art === 'bohrer' ? 'explosion' : e.art === 'lanze' ? 'lanze' : 'treffer'); if (e.R > 3.4) { B.qualm(e.x, e.y, e.z, e.R * 1.5, 0.3, 0.9, B.R.licht, 0, 0, 0, 1.4); ruettel = max(ruettel, 1.3); } B.qualm(e.x, e.y, e.z, 3.4, 0.22, 0.95, B.R.licht, 0, 0, 0, 1.6); for (let i = 0; i < 12; i++) B.qualm(e.x + zuf(-2, 2), e.y + zuf(-2, 2), e.z + zuf(-2, 2), zuf(2, 4), zuf(1, 2.4), zuf(0.3, 0.8), B.R.nebel, zuf(-7, 7), zuf(-1, 6), zuf(-7, 7)); ruettel = max(ruettel, 0.7 + e.kraft * 0.5); halt = 0.05; break;
    case 'platsch': Ton.play('platsch'); for (let i = 0; i < 16; i++) B.qualm(e.x + zuf(-1, 1), e.y + 0.4, e.z + zuf(-1, 1), zuf(0.8, 1.8), zuf(0.6, 1.3), 0.75, B.R.schnee, zuf(-3, 3), zuf(6, 20), zuf(-3, 3)); break;
    case 'boden': Ton.play('boden'); for (let i = 0; i < 8; i++) B.qualm(e.x, e.y + 0.5, e.z, zuf(1.4, 2.6), zuf(0.6, 1.4), 0.35, B.R.nebel, zuf(-4, 4), zuf(1, 6), zuf(-4, 4)); for (let i = 0; i < 14; i++) B.stueck(e.x, e.y + 0.6, e.z, zuf(-8, 8), zuf(5, 15), zuf(-8, 8), W.M.fels, 0.5, 2); break;
    case 'bloecke': { const n = e.weg.length, teil = min(1, (e.leise ? 40 : 130) / n), v = e.leise ? 1.5 : 9; summe += n; for (const b of e.weg) if (Math.random() < teil) { const dx = b.x - e.x, dy = b.y - e.y, dz = b.z - e.z, l = hypot(dx, dy, dz) + 0.4, k = v * zuf(0.4, 1.5); B.stueck(b.x, b.y, b.z, dx / l * k + zuf(-2, 2), dy / l * k + zuf(0, 6), dz / l * k + zuf(-2, 2), b.m, zuf(0.45, 1), 4); } break; }
    case 'zuend': Ton.play('explosion'); B.qualm(e.x, e.y, e.z, e.R * 1.7, 0.32, 0.95, B.R.licht, 0, 0, 0, 1.5); for (let i = 0; i < 14; i++) B.qualm(e.x + zuf(-3, 3), e.y + zuf(-3, 3), e.z + zuf(-3, 3), zuf(3, 6), zuf(1, 2.8), zuf(0.2, 0.7), i % 4 ? B.R.nebel : B.R.robe, zuf(-12, 12), zuf(0, 12), zuf(-12, 12)); ruettel = max(ruettel, 1.4); halt = max(halt, 0.05); break;
    case 'sonder': { const k = W.M[e.q.art], l = hypot(e.vx, e.vy, e.vz) + 0.5; for (let i = 0; i < (e.q.art === 'quader' ? 1 : 3); i++) B.stueck(e.x, e.y, e.z, e.vx / l * 6 + zuf(-3, 3), zuf(2, 9), e.vz / l * 6 + zuf(-3, 3), k, e.q.art === 'quader' ? 1.9 : 1.3, 7); text = { schluss: 'Schlussstein gebrochen!', pulver: 'Pulverfass!', balliste: 'Eine Balliste weniger!', waffe: `${WAFFEN[w.wehr.art].name} zerstört!` }[e.q.art] || text; if (e.q.art === 'waffe') { Ton.play('explosion'); wehrHud(); } if (e.q.art === 'waffe') { Ton.play('herz'); blitz = 0.8; for (let i = 0; i < 26; i++) B.stueck(e.x, e.y, e.z, zuf(-14, 14), zuf(-4, 14), zuf(-14, 14), k, zuf(0.4, 0.9), 3); } break; }
    case 'riss': if (e.q.art === 'platte') Ton.play('eisen'); else Ton.play('knacks'); if (e.q.art === 'waffe') { Ton.play('eisen'); text = `${WAFFEN[w.wehr.art].name} getroffen und zurückgeworfen!`; wehrHud(); } for (let i = 0; i < 6; i++) B.stueck(e.x, e.y, e.z, zuf(-7, 7), zuf(0, 8), zuf(-7, 7), W.M[e.q.art], 0.4, 2); break;
    case 'abprall': Ton.play('eisen'); text = 'Abgeprallt! Eisen braucht Bombarde, Lanze oder Bohrer.'; for (let i = 0; i < 12; i++) B.stueck(e.x, e.y, e.z, zuf(-10, 10), zuf(0, 12), zuf(-10, 10), W.M.licht, 0.3, 0.7); break;
    case 'glocke': Ton.play('glocke'); Ton.play('klirren'); text = 'Die Sturmglocke dröhnt, die Fenster zerspringen!'; blitz = 0.5; ruettel = max(ruettel, 1); break;
    case 'bohrt': Ton.play('bohrer'); ruettel = max(ruettel, 0.5); break;
    case 'wurzelt': text = `Die Ranken wurzeln (${e.name}). Sie zermürben das Mauerwerk mit jeder Runde.`; for (let i = 0; i < 20; i++) B.stueck(e.x, e.y, e.z, zuf(-8, 8), zuf(0, 10), zuf(-8, 8), W.M.ranke, 0.5, 2.5); break;
    case 'entdeckt': Ton.play('geladen'); Ton.play('lernen'); text = `Da schimmert das Herz (${e.name})! Bleibt es ungestört, flieht es nach drei Schüssen.`; blitz = 0.5; for (let i = 0; i < 6; i++) B.qualm(e.x, e.y, e.z, zuf(2, 4), zuf(0.8, 1.6), 0.7, B.R.herz, zuf(-6, 6), zuf(0, 4), zuf(-6, 6)); break;
    case 'leer': text = (text ? text + ' ' : '') + `Verstecktes Gemach (${e.v.name}), aber das Herz ist nicht hier. Dorthin kehrt es nicht zurück.`; Ton.play('knacks'); break;
    case 'flieht': { const wo = himmel(Math.atan2(e.dx, -e.dz)); text = { treffer: 'Das Herz flieht', sturz: 'Das Herz entkommt den Trümmern', geduld: 'Das Herz nutzt die Zeit und flieht', wandert: 'Etwas huscht durch die Burg: Das Herz zieht um,' }[e.warum] + ` nach ${wo}! Noch ${e.rest} ${e.rest === 1 ? 'Versteck' : 'Verstecke'}.`; Ton.play('geladen'); if (e.warum !== 'wandert') { blitz = 0.5; const l = hypot(e.dx, e.dz) || 1; for (let i = 0; i < 26; i++) { const v = i / 26; B.qualm(e.x + e.dx / l * v * 14 + zuf(-1, 1), e.y + sin(v * 3) * 9 + zuf(-1, 1), e.z + e.dz / l * v * 14 + zuf(-1, 1), zuf(1, 2.6), zuf(0.7, 1.8), 0.85, B.R.herz, e.dx / l * 9, zuf(2, 7), e.dz / l * 9); } } break; }
    case 'pocht': if (!text) text = 'Hinter dieser Mauer pocht etwas.'; Ton.play('geladen'); break;
    case 'broeckelt': for (const p of e.stuecke) if (Math.random() < 0.5) B.stueck(p.x, p.y, p.z, p.vx * 0.7 + zuf(-1, 1), p.vy * 0.7, p.vz * 0.7 + zuf(-1, 1), p.m, zuf(0.6, 1.5), 4); break;
    case 'spaltet': B.wegKoerper(e.k); B.neuerKoerper(e.k); B.neuerKoerper(e.kind); Ton.play('knacks'); if (e.kind.n > 250) Ton.play('knarren'); { const [x, y, z] = W.lage(e.kind, e.kind.sx, e.kind.unten, e.kind.sz); for (let i = 0; i < 9; i++) B.qualm(x + zuf(-4, 4), y + zuf(-1, 1), z + zuf(-4, 4), zuf(2, 4), zuf(1, 2.2), zuf(0.3, 0.7), B.R.nebel, zuf(-5, 5), zuf(-1, 3), zuf(-5, 5)); for (let i = 0; i < 16; i++) B.stueck(x + zuf(-4, 4), y, z + zuf(-4, 4), e.kind.vx * 0.6 + zuf(-4, 4), e.kind.vy * 0.5 + zuf(-1, 3), e.kind.vz * 0.6 + zuf(-4, 4), W.M.stein, zuf(0.6, 1.4), 5); } break;
    case 'kippt': case 'faellt': B.neuerKoerper(e.k); if (!fokus || !w.koerper.includes(fokus) || e.k.n > fokus.n * 1.6) fokus = e.k; if (e.k.n > 250 && !text.includes(e.k.name)) { Ton.play(e.t === 'kippt' ? 'knarren' : 'einsturz'); text = (text ? text + ' ' : '') + `${e.k.name} ${e.t === 'kippt' ? 'kippt nach ' + himmel(Math.atan2(e.k.dx, -e.k.dz)) : 'stürzt ein'}!`; if (!gewischt && e.k.n > 500) { gewischt = true; text += ' Wischen dreht die Kamera.'; } zeitlupe = max(zeitlupe, 0.45); ruettel = max(ruettel, 0.7); } for (let i = 0; i < 14; i++) B.qualm(e.k.px + zuf(-6, 6), e.k.py + zuf(-1, 2), e.k.pz + zuf(-6, 6), zuf(2, 4), zuf(1.4, 3), zuf(0.3, 0.7), B.R.nebel, zuf(-6, 6), zuf(0, 3), zuf(-6, 6)); break;
    case 'schlag': { const k = min(1, e.R / 5.5); Ton.play(k > 0.5 ? 'einsturz' : 'boden'); ruettel = max(ruettel, 0.5 + k); if (k > 0.6) halt = max(halt, 0.04); for (let i = 0; i < 5 + k * 9; i++) B.qualm(e.x + zuf(-3, 3), e.y + zuf(-2, 2), e.z + zuf(-3, 3), zuf(2, 5), zuf(1.4, 3.2), zuf(0.3, 0.75), B.R.nebel, zuf(-9, 9), zuf(0, 7), zuf(-9, 9)); break; }
    case 'zerschellt': { B.wegKoerper(e.k); Ton.play('explosion'); const teil = min(1, 700 / e.stuecke.length), gr = min(1, e.k.n / 1500); ruettel = max(ruettel, 0.6 + gr * 1.3); blitz = 0; for (const s of e.stuecke) { if (Math.random() < teil) B.stueck(s.x, s.y, s.z, zuf(-6, 6) + s.vx * 0.45, zuf(0, 10) + s.vy * 0.1, zuf(-6, 6) + s.vz * 0.45, s.m, zuf(0.7, 1.4), 6); if (Math.random() < 55 / e.stuecke.length) B.qualm(s.x, s.y, s.z, zuf(3, 6.5), zuf(2.4, 5), zuf(0.25, 0.75), B.R.nebel, zuf(-9, 9), zuf(0, 6), zuf(-9, 9)); } break; }
    case 'angeschlagen': Ton.play('eisen'); text = `Das Herz (${e.name}) ist getroffen. Noch ${e.h.hp}!`; blitz = 0.6; break;
    case 'herz': Ton.play('herz'); blitz = 1; zeitlupe = max(zeitlupe, 0.5); text = `Das Herz ist erloschen!`; for (let i = 0; i < 40; i++) B.stueck(e.x, e.y, e.z, zuf(-16, 16), zuf(4, 24), zuf(-16, 16), W.M.herz, zuf(0.4, 0.9), 3); for (let i = 0; i < 8; i++) B.qualm(e.x, e.y, e.z, zuf(3, 6), zuf(0.5, 1.2), 0.7, B.R.herz, zuf(-8, 8), zuf(0, 8), zuf(-8, 8)); break;
  }
  if (text) sag(text, 3); B.auffrischen(); if (ev.length) B.setzeFahnen();
}

// ---- Schießen ---------------------------------------------------------------------------------
function lade(quelle) { if (modus !== 'zielen' || laden) return; if (!uebung && pulver < GESCHOSSE[art].kosten) { sag('Dafür reicht das Pulver nicht mehr.'); return waehleArt('kugel'); } if (!uebung && art !== 'kugel' && !kisten[art]) { sag(`Keine ${GESCHOSSE[art].name} mehr in den Kisten.`); return waehleArt('kugel'); } Ton.wake(); laden = { quelle, t: 0 }; ladung = 0; Ton.play('laden'); hud(); }
function los(quelle) { if (!laden || laden.quelle !== quelle) return; const kurz = laden.t < 0.14; laden = null; if (kurz) { ladung = 0; sag('Halt gedrückt, um Pulver zu laden.'); return hud(); } letzte = ladung; feuere(ladung); }
function entlade() { if (!laden) return; laden = null; ladung = 0; sag('Abgebrochen.'); hud(); }
function feuere(kraft) {
  if (modus !== 'zielen') return; if (!uebung) { pulver = max(0, pulver - GESCHOSSE[art].kosten); if (kisten[art]) { kisten[art]--; lager(); waffen(); } } w.schuss = (w.schuss || 0) + 1; summe = 0; gewachsen = gewandert = false; baelle = W.salve(w, ort, ziel.yaw, ziel.pitch, kraft, art); ball = baelle[0]; if (art === 'kraehe') { sag('Zieh, um die Krähe zu lenken!', 3); Ton.play('kraehe'); } marke = null; fokus = null; ladung = 0; rueck = 1; hell = 0.8; ruettel = 0.5 + kraft * 0.6; Ton.play('schuss');
  const [dx, dy, dz] = W.richtung(ziel.yaw, ziel.pitch); for (let i = 0; i < 22; i++) { const v = zuf(2, 20); B.qualm(ball.x + dx * i * 0.15, ball.y + dy * i * 0.15, ball.z + dz * i * 0.15, zuf(0.8, 2), zuf(0.8, 2.2), zuf(0.3, 0.85), B.R.nebel, dx * v + zuf(-2, 2), dy * v + zuf(-1, 2), dz * v + zuf(-2, 2)); } for (let i = 0; i < 5; i++) B.qualm(ball.x + dx * i, ball.y + dy * i, ball.z + dz * i, 1.6 - i * 0.2, 0.12 + i * 0.02, 0.9, B.R.licht, dx * 20, dy * 20, dz * 20);
  B.kugel.visible = true; dreh = zuf(0, 1) < 0.5 ? -1 : 1; setz('flug');
}
function abrechnen() {                     // nach dem Schuss: gewonnen, verloren oder weiter
  if (!gewachsen) { gewachsen = true; const ev = []; W.wachse(w, ev); reagiere(ev); if (W.unruhig(w)) { const k = w.koerper[0]; if (k && !blick?.hand) blick = { z: [k.sx, k.sy, k.sz], a: Math.atan2(k.sx - ort.x, -(k.sz - ort.z)), r: 60 }; return; } }
  if (!gewandert) { gewandert = true; const ev = []; W.wandere(w, ev); if (ev.length) { reagiere(ev); wart = 2; return; } }
  w.steht = W.stehtNoch(w); W.neuerWind(w); B.setzeFahnen(); lies(); baelle = []; if (!kisten[art] && art !== 'kugel' && !uebung) { art = 'kugel'; waffen(); } if (!herzen() && !uebung) return schluss(true); if (!uebung && pulver < 1) return schluss(false); if (uebung && !herzen() && !w.leer) { w.leer = true; sag('Das Herz ist erloschen. „Neu bauen“ stellt die Burg wieder auf.', 5); } blick = null; if (wehrAn()) { const ev = V.gegenzug(w, ort, uebung ? {} : kisten); if (ev.length) return greifAn(ev); } setz('zielen');
}

// ---- Gegenwehr: ein Angriff nach dem anderen, Antippen spult vor ---------------------------------------
function greifAn(ev) { angriff = { ev, i: -1, t: 0, dauer: 0 }; setz('abwehr'); weiterAngriff(); }
function weiterAngriff() {
  const a = angriff; a.i++; a.t = 0; a.tat = false; a.eilig = false; schau = { a: 0, h: 0 }; B.setzeBolzen(null); B.setzeStrahl(null); const e = a.e = a.ev[a.i]; if (!e) { angriff = null; return nachAngriff(); } const q = e.q, name = WAFFEN[w.wehr.art].name;
  if (e.t === 'ebbe') { sag('Das Wasser sinkt wieder.', 3); felderNeu(); return weiterAngriff(); }
  if (e.t === 'flaute') { sag('Der Sturm legt sich.', 3); B.setzeFahnen(); return weiterAngriff(); }
  if (e.t === 'entwaffnet') { sag(`${name} ist verstummt.`, 3); return weiterAngriff(); }
  if (e.t === 'warnt') { a.dauer = 1.9; Ton.play('geladen'); Ton.play('feind'); blitz = 0.4; sag(`${name} geladen! Nach deinem nächsten Schuss schlägt die Waffe zu. Triff sie noch einmal oder zieh vorher weiter.`, 5); }
  else { const y = W.flaeche(w, e.ziel.x, e.ziel.z), S = [q.x, q.y, q.z]; let Z = [e.ziel.x, y + 1.5, e.ziel.z]; const l = hypot(Z[0] - S[0], Z[2] - S[2]); a.von = S; a.nach = Z; a.flug = e.t === 'bolzen' ? l / 105 : { drache: 1.3, dornen: 1, sturm: 1.2, flut: 1.4, spiegel: 0.6, riese: 1.5 }[e.art]; a.dauer = 0.75 + a.flug + (e.t === 'bolzen' ? 0.9 : 1.9);
    if (e.t === 'bolzen') { const g = 30, d = a.flug; if (!e.trifft) { const s = zuf(-1, 1) < 0 ? -1 : 1, f = Math.atan2(Z[0] - S[0], Z[2] - S[2]); a.nach = Z = [Z[0] + cos(f) * s * 9, 0, Z[2] - sin(f) * s * 9]; Z[1] = W.flaeche(w, Z[0], Z[2]); } a.v = [(Z[0] - S[0]) / d, (Z[1] - S[1]) / d + g * d / 2, (Z[2] - S[2]) / d]; a.g = g; }
    a.kam = blickAuf([e.ziel.x, y, e.ziel.z], e.t === 'spezial' ? 46 : 27, Math.atan2(e.ziel.x - S[0], e.ziel.z - S[2]));
    if (e.t === 'spezial') sag({ drache: 'Der Drachenkopf speit Feuer!', dornen: 'Die Dornenrose treibt aus!', sturm: 'Der Sturmrufer entfesselt die Winde!', flut: 'Die Schleusen öffnen sich!', spiegel: 'Der Sonnenspiegel flammt auf!', riese: 'Der Klammriese brüllt!' }[e.art], 2); Ton.play(e.t === 'bolzen' ? 'balliste' : { drache: 'drache', dornen: 'knarren', sturm: 'donner', flut: 'flut', spiegel: 'lanze', riese: 'drache' }[e.art]); }
}
// Freier Blick auf die Einschlagstelle: probiert Seiten und Höhen durch
function blickAuf(Z, m, a0) {
  let best = null; for (const h of [0.45, 0.8, 1.3]) for (const s of [0.6, -0.6, 0.15, 1.3, -1.3, 2.2, -2.2, 3.1]) { const a = a0 + s, c = cos(h * 0.75), p = [Z[0] + sin(a) * m * c, Z[1] + m * h * 0.8 + 2, Z[2] + cos(a) * m * c]; let zu = 0; for (let i = 0; i < 14; i++) { const t = i / 15, x = mix(p[0], Z[0], t), z = mix(p[2], Z[2], t); zu = max(zu, W.flaeche(w, x, z) + 1.6 - mix(p[1], Z[1] + 3, t)); } if (zu <= 0) return p; if (!best || zu < best.zu) best = { zu, p }; } return best.p;
}
function verlustText(e) { const l = Object.entries(e.verlust || {}).map(([a, n]) => `${n} ${GESCHOSSE[a].name}`); if (e.pulver && !uebung) l.push(`${e.pulver} Pulver`); return l.length ? ` Verloren: ${l.join(', ')}.` : ''; }
function einschlag(e) {                    // Wirkung im Lager
  const a = angriff, [x, y, z] = a.nach, spez = e.t === 'spezial'; if (!uebung) { for (const [k, n] of Object.entries(e.verlust || {})) kisten[k] = max(0, kisten[k] - n); if (e.pulver) pulver = max(0, pulver - e.pulver); } waffen(); if (e.trifft && !kisten[art] && art !== 'kugel' && !uebung) waehleArt('kugel');
  const kasten = Object.keys(e.verlust || {})[0], i = Object.keys(kisten).indexOf(kasten); if (e.trifft) lager(); if (spez) { B.setzeNarben(); felderNeu(); }
  if (e.t === 'bolzen') { if (e.trifft) { const [kx, kz] = B.kistenOrt(ziel.yaw, max(0, i)), X = ort.x + kx, Z = ort.z + kz, Y = W.boden(w, X, Z) + 1; Ton.play('explosion'); hell = 0.4; ruettel = 1.2; B.qualm(X, Y, Z, 5, 0.3, 0.95, B.R.licht, 0, 0, 0, 1.5); for (let k = 0; k < 26; k++) B.stueck(X, Y, Z, zuf(-10, 10), zuf(4, 16), zuf(-10, 10), k % 3 ? W.M.holz : W.M.gold, zuf(0.4, 1), 4); for (let k = 0; k < 10; k++) B.qualm(X, Y, Z, zuf(1.5, 3.5), zuf(1, 2.4), 0.4, B.R.nebel, zuf(-6, 6), zuf(2, 8), zuf(-6, 6)); sag('Balliste trifft eine Kiste!' + verlustText(e), 4); } else { Ton.play('boden'); ruettel = 0.4; for (let k = 0; k < 10; k++) B.stueck(x, y + 0.5, z, zuf(-6, 6), zuf(3, 10), zuf(-6, 6), W.M.fels, 0.5, 2); sag('Eine Balliste schießt vorbei.', 2.4); } return; }
  ruettel = 1.8; Ton.play(e.art === 'flut' ? 'flut' : 'explosion'); if (e.art === 'riese') Ton.play('einsturz'); if (e.art === 'sturm') B.setzeFahnen(); hell = e.art === 'flut' || e.art === 'sturm' ? 0 : 0.6;
  const R = { drache: 13, dornen: 13, sturm: 6, flut: 10, spiegel: 12, riese: 22 }[e.art]; for (let k = 0; k < 60; k++) { const w1 = zuf(0, 6.28), d = Math.sqrt(Math.random()) * R, X = x + sin(w1) * d, Z = z + cos(w1) * d, Y = W.flaeche(w, X, Z); if (e.art === 'riese') B.stueck(X + zuf(-4, 4), Y + zuf(24, 60), Z + zuf(-4, 4), zuf(-3, 3), zuf(-30, -8), zuf(-3, 3), W.M.fels, zuf(1.2, 3.4), 7); else B.qualm(X, Y + 0.5, Z, zuf(1.5, 4.5), zuf(0.8, 2.8), zuf(0.3, 0.9), { drache: k % 3 ? B.R.licht : B.R.nebel, dornen: B.R.ranke, sturm: B.R.arkan, flut: B.R.schnee, spiegel: k % 2 ? B.R.licht : B.R.nebel }[e.art], zuf(-4, 4), zuf(2, 12), zuf(-4, 4)); }
  sag((e.trifft ? WAFFEN[e.art].treffer : e.gedeckt ? 'Der Hügel fängt den Strahl ab!' : e.art === 'flut' ? 'Der Strom steigt. Hier oben bleibst du trocken.' : 'Nur die alte Stellung ist getroffen!') + (e.trifft ? verlustText(e) : ''), 4.5);
}
function angriffTakt(dt) {
  const a = angriff, e = a.e; a.t += a.eilig ? dt * 3 : dt; const t = a.t - 0.75;
  if (e.t === 'warnt') { if (Math.random() < dt * 40) B.qualm(e.q.x + zuf(-3, 3), e.q.y + zuf(-3, 3), e.q.z + zuf(-3, 3), zuf(0.6, 1.6), zuf(0.6, 1.4), 0.8, B.R.licht, zuf(-3, 3), zuf(1, 6), zuf(-3, 3)); }
  else if (t > 0 && t < a.flug) {
    const k = t / a.flug, p = a.von.map((v, i) => mix(v, a.nach[i], k)); if (e.t === 'bolzen') { const P = [a.von[0] + a.v[0] * t, a.von[1] + a.v[1] * t - a.g * t * t / 2, a.von[2] + a.v[2] * t]; B.setzeBolzen(P, [a.v[0], a.v[1] - a.g * t, a.v[2]]); a.p = P; }
    else if (e.art === 'drache') for (let i = 0; i < 5; i++) { const d = a.nach.map((v, i) => (v - a.von[i]) / a.flug); B.qualm(a.von[0], a.von[1], a.von[2], zuf(1.5, 3), a.flug * zuf(0.7, 1), zuf(0.6, 0.95), i % 4 ? B.R.licht : B.R.robe, d[0] * 1.9 + zuf(-6, 6), d[1] * 1.5 + zuf(-3, 6), d[2] * 1.9 + zuf(-6, 6), 2.4); B.qualm(p[0] + zuf(-3, 3), p[1] + zuf(-2, 3), p[2] + zuf(-3, 3), zuf(2.5, 5), 0.5, 0.85, B.R.licht); }
    else if (e.art === 'dornen') { const X = p[0] + zuf(-2, 2), Z = p[2] + zuf(-2, 2), Y = W.flaeche(w, X, Z); for (let i = 0; i < 3; i++) B.stueck(X, Y, Z, zuf(-3, 3), zuf(4, 12), zuf(-3, 3), W.M.ranke, zuf(0.6, 1.6), 2); }
    else if (e.art === 'sturm') { const v = w.winde[0]; if (Math.random() < 0.04) blitz = 0.5; for (let i = 0; i < 6; i++) { const f = i % 2 ? a.nach : p, r = zuf(3, 26), g = zuf(0, 6.28); B.qualm(f[0] + sin(g) * r, f[1] + zuf(0, 14), f[2] + cos(g) * r, zuf(0.8, 2.4), zuf(0.5, 1.1), 0.7, i % 3 ? B.R.nebel : B.R.arkan, v.x * 34, zuf(-1, 3), v.z * 34); } ruettel = max(ruettel, 0.45); }
    else if (e.art === 'spiegel') { B.setzeStrahl(a.von, a.nach, 0.7 + 0.35 * sin(zeit * 40), B.R.licht); B.qualm(...a.nach, 3, 0.4, 0.95, B.R.licht); }
    else if (e.art === 'flut') { for (let i = 0; i < 6; i++) B.qualm(a.von[0] + zuf(-3, 3), a.von[1] - 2, a.von[2] + 1, zuf(1.5, 3.5), zuf(1, 2), 0.8, B.R.schnee, zuf(-6, 6), zuf(-4, 4), zuf(12, 30)); ruettel = max(ruettel, 0.6); }
    else ruettel = max(ruettel, 0.9);
  } else if (t >= a.flug && !a.tat) { a.tat = true; B.setzeBolzen(null); B.setzeStrahl(null); einschlag(e); }
  if (a.t > a.dauer) weiterAngriff();
}
function nachAngriff() { if (!uebung && pulver < 1) return schluss(false); if (V.verloren(w, ort)) { setz('zielen'); oeffneKarte(true); return; } setz('zielen'); }
function lies() { risse = []; const zeigt = WERT.statik(W.rang(w, 'statik')); if (!zeigt) return; const da = new Set(w.p); for (const t of w.teile) if (t.id && da.has(t.id)) { const b = W.pruefe(w, t), s = t.soll * W.ZAEH; if (b && b.halt < 0.82 && b.N > 200) risse.push({ x: b.cx, y: b.y, z: b.cz, v: clamp((b.halt - s) / (1 - s), 0, 1), dx: b.dx, dz: b.dz, e: b.e }); } risse = risse.sort((a, b) => a.v - b.v).slice(0, zeigt); }
// ---- Arsenal ---------------------------------------------------------------------------------
const REICHFARBE = FEST.reich, bild8 = (code, farbe, q = 3) => { const c = document.createElement('canvas'); c.width = c.height = 8 * q; glyph(c.getContext('2d'), code, 0, 0, q, farbe); return c; }, farbeVon = a => { const k = KNOTEN.find(k => k.art === a); return k ? REICHFARBE[k.reich] : '#e6dcc0'; };
function waehleArt(a) { art = a; waffen(); hud(); }
function waffen() {
  $('arten').replaceChildren(...Object.entries(GESCHOSSE).filter(([a]) => a === 'kugel' || w.skills[a]).map(([a, g], i) => { const b = document.createElement('button'); b.append(bild8(g.icon, farbeVon(a))); if (a !== 'kugel' && !uebung) { const n = document.createElement('small'); n.textContent = kisten[a] || 0; b.append(n); b.toggleAttribute('data-leer', !kisten[a]); } b.title = `${g.name} (${i + 1})`; b.setAttribute('aria-label', g.name); b.setAttribute('aria-pressed', a === art); b.style.setProperty('--reich', farbeVon(a)); b.onclick = () => { waehleArt(a); sag(g.name + (g.kosten > 1 && !uebung ? `, kostet ${g.kosten} Pulver, noch ${kisten[a] || 0} in der Kiste` : '')); }; return b; })); $('arten').hidden = $('arten').children.length < 2;
}
let auswahl = 'bombe';
function zeigeArsenal() {
  $('punkte').textContent = uebung ? 'Übungsplatz: alles frei' : `Level ${stand.level}, ${stand.punkte} ${stand.punkte === 1 ? 'Punkt' : 'Punkte'} frei`;
  $('baum').replaceChildren(...KNOTEN.map(k => { const b = document.createElement('button'), n = W.rang(w, k.id), t = document.createElement('span'), p = document.createElement('i'); b.className = 'knoten'; b.style.setProperty('--reich', REICHFARBE[k.reich]); b.setAttribute('aria-pressed', n > 0); b.setAttribute('aria-current', k.id === auswahl); b.setAttribute('aria-label', `${k.name}, Stufe ${n} von 5`); b.toggleAttribute('data-zu', !offen(w.skills, k.id)); for (let i = 0; i < 5; i++) { const q = document.createElement('u'); if (i < n) q.className = 'an'; p.append(q); } t.append(k.name, p); b.append(bild8(k.icon, n ? '#040406' : REICHFARBE[k.reich]), t); b.onclick = () => { auswahl = k.id; zeigeArsenal(); }; return b; }));
  const k = KNOTEN.find(k => k.id === auswahl), n = W.rang(w, k.id), frei = offen(w.skills, k.id), kiste = m => (k.art ? `, ${vorrat(k.art, m)} Stück je Belagerung` : ''); $('kname').textContent = `${k.name}, Stufe ${n} von 5`; $('kname').style.color = REICHFARBE[k.reich]; $('ktext').textContent = `${REICHE[k.reich]}${k.art ? ` · kostet ${GESCHOSSE[k.art].kosten} Pulver` : ' · Ausbau'}. ${k.text}`;
  $('kwerte').textContent = (n ? `Jetzt: ${SAGT[k.id](n)}${kiste(n)}. ` : '') + (n < 5 ? `Stufe ${n + 1}: ${SAGT[k.id](n + 1)}${kiste(n + 1)}.` : 'Voll ausgebaut.');
  const l = $('lernen'), kostet = Zug.preis(stand, k.id); l.textContent = uebung ? (n > 4 ? 'Ausschalten' : `Stufe ${n + 1}`) : n > 4 ? 'Voll ausgebaut' : !frei ? 'Erst das Geschoss lernen' : `${n ? 'Verbessern' : 'Lernen'}: ${kostet} ${kostet === 1 ? 'Punkt' : 'Punkte'}`; l.disabled = !frei || !uebung && (n > 4 || stand.punkte < kostet); $('umlernen').hidden = uebung || !Object.keys(stand.skills).length;
}
function lerne() {
  const id = auswahl, k = KNOTEN.find(k => k.id === id), n = W.rang(w, id); if (uebung) { if (n > 4) { delete w.skills[id]; for (const k of KNOTEN) if (!offen(w.skills, k.id)) delete w.skills[k.id]; } else w.skills[id] = n + 1; }
  else { const p = Zug.preis(stand, id); if (stand.punkte < p) return; stand.punkte -= p; stand.skills[id] = n + 1; merke(); if (k.art && kisten[id] != null) kisten[id] += vorrat(id, n + 1) - vorrat(id, n); }
  Ton.play('lernen'); if (art !== 'kugel' && !w.skills[art]) art = 'kugel'; if (k.art && w.skills[id]) { fuelleKisten(); if (!n && (kisten[k.art] || uebung)) art = k.art; } lies(); waffen(); zeigeArsenal(); hud();
}
function arsenalAuf() { if (modus !== 'zielen') return; entlade(); setz('arsenal'); $('arsenal').hidden = false; zeigeArsenal(); }
function arsenalZu() { $('arsenal').hidden = true; if (modus === 'arsenal') setz('zielen'); }
function schluss(sieg) {
  ende = sieg; schau = { a: 0, h: 0 }; Ton.play(sieg ? 'sieg' : 'ende'); setz('ende'); const h = w.herzen[0], n = ausbau, wieder = Zug.besiegt(stand, burgArt, n), start = Zug.pulverFuer(w.plan, n), xp = Zug.beute({ sieg, stufe: n, wieder, rest: pulver / start, herz: 1 - h.hp / h.voll, schaden: 1 - w.steht }), neu = Zug.verbuche(stand, xp); if (sieg && !wieder) stand.burgen[burgArt] = n; merke();
  $('titel').textContent = sieg ? 'Gefallen' : 'Pulver leer'; $('bilanz').textContent = (sieg ? `${w.schuss || 0} Schüsse, ${naechte} ${naechte === 1 ? 'Nacht' : 'Nächte'} auf dem Marsch, ` : `Das Herz schlägt noch, ${h.hp} von ${h.voll}. `) + `${Math.round(100 - w.steht * 100)} % der Burg ${sieg ? 'liegen' : 'liegen'} in Trümmern.`;
  $('lohn').textContent = `+${xp} Erfahrung` + (neu ? `, ${neu} ${neu === 1 ? 'neuer Punkt' : 'neue Punkte'} fürs Arsenal!` : '.') + ` Level ${stand.level}, ${stand.xp} von ${Zug.bedarf(stand.level)}.`; $('lohnbalken').style.width = 100 * stand.xp / Zug.bedarf(stand.level) + '%';
  const auf = sieg && n < Zug.STUFEN; $('ausblick').textContent = !sieg ? 'Ohne Sieg gibt es nur wenig Erfahrung.' : auf ? `${w.plan.name} wird größer wieder aufgebaut: Stufe ${Zug.ROEMISCH[n + 1]}. ${ZUWACHS[n + 1].replace('#', WAFFEN[w.plan.waffe].name)}` : `${w.plan.name} ist im vollen Ausbau gefallen!`; $('neu').textContent = auf ? `Stufe ${Zug.ROEMISCH[n + 1]} belagern` : sieg ? 'Burg wählen' : 'Noch einmal'; $('neu').onclick = () => { if (sieg && !auf) return zumStart(); if (auf) ausbau = n + 1; $('ende').hidden = true; neu2(); };
  setTimeout(() => { if (modus === 'ende') $('ende').hidden = false; }, 1400);
}
const ZUWACHS = ['', '', 'Neue Türme und Mauern, eine zweite Balliste, das Herz hält drei Treffer aus.', 'Dazu kommt die Spezialwaffe: #.', 'Neue Bauten und vier Ballisten, das Herz hält vier Treffer aus.', 'Der volle Ausbau: höchste Türme, dickste Mauern, schnellste Waffe.'];
const neu2 = () => { neu(undefined, burgArt); beginne(false); };

// ---- Karte -----------------------------------------------------------------------------------------
function oeffneKarte(muss = false) { if (modus !== 'zielen') return; entlade(); flucht = muss === true; $('zurueck').disabled = flucht; karte.kosten = W.reichweite(w, ort.x, ort.z, 9999); felderNeu(karte.kosten, MARSCH); karte.yaw = ziel.yaw + 0.5; karte.zoom = hoch() ? 1.12 : 1; karte.neig = w.plan.neig || (hoch() ? 1 : 0.76); karte.wahl = null; setz('karte'); sag(flucht ? 'Die Stellung ist verloren. Such dir eine neue!' : 'Tipp auf das Gelände, wo die Kanone stehen soll.', flucht ? 6 : 4); }
function schliesseKarte() { if (flucht) return sag('Hier kannst du nicht bleiben. Such dir eine neue Stellung!', 3); B.geist.visible = false; karte.wahl = null; setz('zielen'); }
function waehle(px, py) {                  // Bildpunkt → Gelände → nächster ebener Platz
  let nx = px, ny = py, best = null;
  const name = w.plaetze.map(p => { const [x, z] = lagePlatz(p), q = B.auf2D(x, W.boden(w, x, z) + 12, z); return { x, z, d: hypot(q.x - (nx * 0.5 + 0.5) * B.BW, q.y - (0.5 - ny * 0.5) * B.BH) }; }).sort((a, b) => a.d - b.d)[0]; let P = null;
  if (name.d < 22) P = [name.x, name.z]; else { const d = B.strahl(nx, ny), o = B.kamera.position; for (let t = 300; t < 1300; t += 1) { const x = o.x + d[0] * t, y = o.y + d[1] * t, z = o.z + d[2] * t; if (abs(x) < W.RAND && abs(z) < W.RAND && y < W.flaeche(w, x, z)) { P = [x, z]; break; } } }
  if (!P) return; for (let k = 0; k < w.weg.length; k++) if (V.freierPlatz(w, k) && karte.kosten[k] < 1e9) { const [x, z] = W.punkt(k % W.NF, Math.floor(k / W.NF)), d = hypot(x - P[0], z - P[1]); if (d < 13 && (!best || d < best.d)) best = { d, x, z, k }; }
  if (!best) { Ton.play('boden'); return sag('Hier kann die Kanone nicht stehen. Die gepunkteten Flächen gehen.'); }
  const y = W.boden(w, best.x, best.z), kosten = karte.kosten[best.k], n = uebung ? 0 : Math.ceil(kosten / MARSCH), platz = w.plaetze.find(p => { const [x, z] = lagePlatz(p); return hypot(x - best.x, z - best.z) < 16; }), sicht = w.herzen.filter(h => h.entdeckt && h.hp > 0).map(h => ({ h, frei: h.hp > 0 && W.sichtFrei(w, best.x, y + 2.3, best.z, h) }));
  karte.wahl = { x: best.x, y, z: best.z, naechte: n, flick: uebung ? 0 : Math.round(kosten * 1.1 * WERT.graeber(W.rang(w, 'graeber'))), sicht }; B.geist.position.set(best.x, y, best.z); B.geist.rotation.y = PI - Math.atan2(-best.x, best.z) + PI; B.geist.rotation.y = -Math.atan2(-best.x, best.z); B.geist.visible = true; Ton.play('knacks');
  const wehr = wehrAn() ? V.imSchussfeld(w, best) : 0, spiegel = wehrAn() && w.wehr.art === 'spiegel' && V.steht(w, w.wehr.waffe) && V.sieht(w, w.wehr.waffe, best), tief = wehrAn() && w.wehr.art === 'flut' && V.steht(w, w.wehr.waffe) && y < w.pegel + 9.8; const f = sicht.filter(s => s.frei).map(s => s.h.name), hier = kosten < 4; $('platzname').textContent = platz?.name || 'Freies Gelände im ' + himmel(Math.atan2(best.x, -best.z));
  $('platztext').textContent = `${f.length ? 'Freie Sicht: ' + f.join(', ') : sicht.some(s => s.h.hp > 0) ? 'Das Herz ist von hier verdeckt' : 'Das Herz ist noch versteckt'}. ${Math.round(hypot(best.x, best.z))} Schritt entfernt, Höhe ${Math.round(y)}. ` + (hier ? 'Hier stehst du.' : uebung ? '' : `${n} ${n === 1 ? 'Nacht' : 'Nächte'} Marsch.`) + (wehr ? ` ${wehr === 1 ? 'Eine Balliste sieht' : wehr + ' Ballisten sehen'} dich hier.` : wehrAn() ? ' Keine Balliste sieht dich hier.' : '') + (spiegel ? ' Der Sonnenspiegel auch.' : '') + (tief ? ' Bei Flut steht der Platz unter Wasser.' : ''); $('hin').disabled = hier; hud();
}
const lagePlatz = p => [sin(p.a * PI / 180) * p.d, -cos(p.a * PI / 180) * p.d];
function marschiere() {
  const z = karte.wahl; if (!z || $('hin').disabled) return; const n = W.flicke(w, z.flick); naechte += z.naechte; flucht = false; for (let i = 0; i < z.naechte; i++) { W.neuerWind(w, 2.5); if (wehrAn()) V.marschZug(w); } w.steht = W.stehtNoch(w); B.geist.visible = false; { const l = hypot(z.x, z.z); marsch = { t: 0, von: { p: [z.x / l * 215, 150, z.z / l * 215], z: [0, 50, 0], fov: 46 } }; } stelle(z.x, z.z); marke = null; B.auffrischen(); B.setzeFahnen(); zoom = 1; karte.wahl = null; setz('marsch'); Ton.play('donner');
  sag(n > 20 ? `Die Besatzung hat ${n} Steine nachgemauert.` : 'Ihr erreicht die neue Stellung.', 3.5);
}

// ---- Kamera -----------------------------------------------------------------------------------------
const hoch = () => B.BH > B.BW, bodenfrei = p => { p[1] = max(p[1], W.flaeche(w, p[0], p[2]) + 2.2); return p; };
function zielKamera() { const d = W.richtung(ziel.yaw, ziel.pitch), f = [sin(ziel.yaw), 0, -cos(ziel.yaw)], p = bodenfrei([ort.x - f[0] * 13, ort.y + 5.4, ort.z - f[2] * 13]), h = 0.6; return { p, z: [p[0] + f[0] * 100, p[1] + Math.tan(ziel.pitch * h + 0.02) * 100, p[2] + f[2] * 100], fov: (hoch() ? 64 : 56) / zoom, d }; }
function kartenKamera() { const r = 1000, c = cos(karte.neig), a = karte.yaw, m = karte.zoom > 1.05 && karte.wahl ? karte.wahl : { x: 0, y: 30, z: 0 }, breit = B.BW / B.BH; return { p: [m.x - sin(a) * r * c, m.y + r * sin(karte.neig), m.z + cos(a) * r * c], z: [m.x, m.y - (karte.wahl ? 12 : 0), m.z], fov: 2 * Math.atan(max(158, 196 / breit) / r) * 180 / PI / karte.zoom }; }
// Von Hand gedrehte Kamera (Wischen): dreht den Standpunkt p um das Ziel z
function umsicht(p, z) { if (!schau.a && !schau.h) return bodenfrei([...p]); const dx = p[0] - z[0], dz = p[2] - z[2], c = cos(schau.a), s = sin(schau.a); return bodenfrei([z[0] + dx * c - dz * s, p[1] + schau.h * hypot(dx, dz), z[2] + dx * s + dz * c]); }
// Winkel nahe a, aus dem möglichst wenig Mauerwerk und kein Hügel vor dem Ziel steht
function freieSicht(z, a, r) {
  let best = null; for (const d of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.6, -2.6]) { const p = bodenfrei([z[0] - sin(a + d) * r, z[1] + r * 0.3, z[2] + cos(a + d) * r]); let n = abs(d) * 1.2; for (let t = 0; t < r - 11; t += 1) { const k = t / r, x = mix(p[0], z[0], k), y = mix(p[1], z[1], k), q = mix(p[2], z[2], k); if (W.fest(w, x, y, q)) n += 1; else if (y < W.flaeche(w, x, q)) n += 2; } if (!best || n < best.n) best = { n, a: a + d }; } return best.a;
}
function szenenKamera(dt) {
  if (modus === 'karte') return kartenKamera();
  if (modus === 'start') { const [mitte, weite] = w.plan.blick || [206, 0], a = weite ? mitte / 57.3 + sin(zeit * 0.09) * weite / 57.3 : zeit * 0.05 + 3.6, r = hoch() ? 235 : 178; return { p: bodenfrei([sin(a) * r, 78 + sin(zeit * 0.1) * 6, -cos(a) * r]), z: hoch() ? [0, 44, 0] : [cos(a) * -30, 72, sin(a) * -30], fov: 48 }; }
  if (modus === 'ende') { const [mitte, weite] = w.plan.blick || [0, 0], a = (weite ? mitte / 57.3 + sin(zeit * 0.12) * weite / 57.3 : zeit * 0.07) - schau.a, r = hoch() ? 210 : 150; return { p: bodenfrei([sin(a) * r, 80 + schau.h * 90, -cos(a) * r]), z: [0, 56, 0], fov: 44 }; }
  if (modus === 'abwehr' && angriff?.e) {
    const a = angriff, e = a.e, S = [e.q.x, e.q.y, e.q.z], O = [ort.x, ort.y, ort.z], l = hypot(O[0] - S[0], O[2] - S[2]) || 1, u = [(O[0] - S[0]) / l, (O[2] - S[2]) / l], t = a.t - 0.75; if (e.t === 'warnt' || t < 0) { const r = e.q.richt || u, d = e.q.richt ? 42 : 30; return { p: umsicht([S[0] + r[0] * d - r[1] * 11, S[1] + (e.q.richt ? 5 : 14), S[2] + r[1] * d + r[0] * 11], S), z: S, fov: hoch() ? 56 : 42, weich: 6 }; }
    if (e.t === 'bolzen' && t < a.flug * 0.55 && a.p) { const n = hypot(...a.v); return { p: bodenfrei([a.p[0] - a.v[0] / n * 14, a.p[1] + 4, a.p[2] - a.v[2] / n * 14]), z: [a.nach[0], a.nach[1], a.nach[2]], fov: 50, weich: 7 }; }
    const Z = [e.ziel.x, W.flaeche(w, e.ziel.x, e.ziel.z) + 3, e.ziel.z]; return { p: umsicht(a.kam, Z), z: Z, fov: hoch() ? 66 : 50, weich: 4 };
  }
  if (modus === 'flug' && ball && !ball.fertig && !(ball.art === 'lanze' && blick)) { const v = hypot(ball.vx, ball.vy, ball.vz), k = min(1, ball.t / 0.5); if (k < 0.35) return null; if (ball.bohrt) return { p: kam.p, z: [ball.x, ball.y, ball.z], fov: 46, weich: 4 }; if (ball.art === 'lanze') return null; return { p: bodenfrei([ball.x - ball.vx / v * 17, ball.y - ball.vy / v * 13 + 4.5, ball.z - ball.vz / v * 17]), z: [ball.x + ball.vx * 0.35, ball.y + ball.vy * 0.35, ball.z + ball.vz * 0.35], fov: 50, weich: 5 }; }
  if (blick) { const k = fokus && w.koerper.includes(fokus) ? fokus : null; if (k) { const l = W.lage(k, k.sx, k.sy, k.sz); blick.z = blick.z.map((q, i) => mix(q, l[i], 1 - exp(-dt * 3))); if (!blick.fest) blick.r = mix(blick.r, 62 + min(30, k.H * 0.5), 1 - exp(-dt * 1.4)); } if (!blick.hand) { const f = k ? k.id : 0; if (blick.fuer !== f && (k || blick.fuer == null)) { blick.fuer = f; blick.soll = freieSicht(k ? W.lage(k, k.sx, k.sy, k.sz) : blick.z, blick.a, blick.r); } const s = dt * 0.09 * dreh * (ruhig ? 0 : 1); blick.soll += s; blick.a += s + (blick.soll - blick.a) * (1 - exp(-dt * 2.6)); }
    const hh = blick.h ?? 0.3, c = cos(max(0, hh - 0.3)), p = [blick.z[0] - sin(blick.a) * blick.r * c, blick.z[1] + blick.r * hh, blick.z[2] + cos(blick.a) * blick.r * c]; return { p: bodenfrei(p), z: blick.z, fov: hoch() ? 58 : 46, weich: 3.4 }; }
  return zielKamera();
}
function kameraTakt(dt) {
  const s = szenenKamera(dt); if (s) {
    if (marsch) { marsch.t = min(1, marsch.t + dt / 2.2); const t = marsch.t * marsch.t * (3 - 2 * marsch.t), v = marsch.von; for (let i = 0; i < 3; i++) { kam.p[i] = mix(v.p[i], s.p[i], t); kam.z[i] = mix(v.z[i], s.z[i], t); } kam.fov = mix(v.fov, s.fov, t); kam.p[1] += sin(t * PI) * 30; if (marsch.t >= 1) { marsch = null; if (modus === 'marsch') setz('zielen'); } }
    else { const k = modus === 'zielen' && kam.nah ? 1 - exp(-dt * 16) : 1 - exp(-dt * (s.weich || (modus === 'karte' ? 7 : 5))); let r = 0; for (let i = 0; i < 3; i++) { r += abs(s.p[i] - kam.p[i]); kam.p[i] = mix(kam.p[i], s.p[i], k); kam.z[i] = mix(kam.z[i], s.z[i], k); } kam.fov = mix(kam.fov, s.fov, k); kam.nah = modus === 'zielen' && r < 3; }
  }
  const q = ruhig ? 0 : ruettel * ruettel * 0.7, c = B.kamera; c.position.set(kam.p[0] + zuf(-q, q), kam.p[1] + zuf(-q, q), kam.p[2] + zuf(-q, q)); c.position.y = max(c.position.y, W.flaeche(w, c.position.x, c.position.z) + 1.5); c.near = modus === 'karte' ? 200 : 1; c.far = 1700; c.fov = kam.fov; c.aspect = B.BW / B.BH; c.lookAt(kam.z[0], kam.z[1], kam.z[2]); c.updateProjectionMatrix(); c.updateMatrixWorld();
}

// ---- Überlagerung: Fadenkreuz, Einschlag, Kartenzeichen -----------------------------------------------
function text(t, x, y, f) { ctx.font = `16px VT323, monospace`; ctx.textAlign = 'center'; ctx.fillStyle = '#040406'; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) ctx.fillText(t, Math.round(x) + a, Math.round(y) + b); ctx.fillStyle = f; ctx.fillText(t, Math.round(x), Math.round(y)); }
function ueberlagerung() {
  if (spur.width !== B.BW || spur.height !== B.BH) { spur.width = B.BW; spur.height = B.BH; } ctx.clearRect(0, 0, B.BW, B.BH); const ui = MOODS[stimmung].ui, kn = '#e6dcc0', na = '#040406', pt = (x, y, f, b = 1, h = 1) => { ctx.fillStyle = f; ctx.fillRect(Math.round(x), Math.round(y), b, h); };
  if (modus === 'zielen') {                // Fadenkreuz zeigt nur, wohin das Rohr weist
    // Kreuz = Einschlag bei voller Ladung, Striche darunter = ¾, ½, ¼. Ohne Wind gerechnet (außer mit Sternenauge).
    const flach = art === 'lanze' || art === 'kraehe', punkte = (flach ? [1] : [1, 0.75, 0.5, 0.25]).map(k => B.auf2D(...W.vorschau(w, ort, ziel.yaw, ziel.pitch, k, art))), c = punkte[0];
    if (c.vorn) { for (let i = 1; i < punkte.length; i++) { const a = punkte[i - 1], q = punkte[i], n = Math.floor(hypot(q.x - a.x, q.y - a.y) / 5); for (let k = 1; k < n; k++) pt(mix(a.x, q.x, k / n), mix(a.y, q.y, k / n), '#9a927e'); const l = 6 - i; pt(q.x - l - 1, q.y - 1, na, l * 2 + 3, 3); pt(q.x - l, q.y, i === 2 ? ui : kn, l * 2 + 1, 1); }
      for (const [a, b, l, h] of [[-13, 0, 8, 2], [6, 0, 8, 2], [0, -13, 2, 8], [0, 6, 2, 8]]) { pt(c.x + a - 1, c.y + b - 1, na, l + 2, h + 2); pt(c.x + a, c.y + b, kn, l, h); } pt(c.x - 1, c.y - 1, na, 4, 4); pt(c.x, c.y, ui, 2, 2); }
    for (const r of risse) { const q = B.auf2D(r.x, r.y, r.z), p = B.auf2D(r.x + r.dx * 3, r.y, r.z + r.dz * 3); if (!q.vorn) continue; pt(q.x - 9, q.y - 2, na, 19, 5); pt(q.x - 8, q.y - 1, '#4a4438', 17, 3); pt(q.x - 8, q.y - 1, r.v < 0.3 ? '#d2503a' : ui, max(1, Math.round(17 * r.v)), 3); if (r.e > 0.09) { const l = hypot(p.x - q.x, p.y - q.y) || 1, X = (p.x - q.x) / l, Y = (p.y - q.y) / l; for (let i = 0; i < 9; i++) { pt(q.x + X * (12 + i) - 1, q.y + Y * (12 + i) - 1, na, 3, 3); } for (let i = 0; i < 8; i++) pt(q.x + X * (12 + i), q.y + Y * (12 + i), kn, i > 4 ? 2 : 1, i > 4 ? 2 : 1); } }
    if (marke) { const q = B.auf2D(...marke); if (q.vorn) for (let i = -4; i <= 4; i++) for (const s of [1, -1]) { pt(q.x + i, q.y + i * s - 1, na, 1, 3); } if (q.vorn) for (let i = -3; i <= 3; i++) for (const s of [1, -1]) pt(q.x + i, q.y + i * s, ui); }
  }
  if (modus === 'karte') {
    for (const v of w.verstecke) if (v.offen && !(w.herzen[0].entdeckt && w.verstecke[w.herzen[0].ort] === v)) { const q = B.auf2D(v.x, v.y, v.z); for (let i = -3; i <= 3; i++) for (const s of [1, -1]) { pt(q.x + i - 1, q.y + i * s - 1, na, 3, 3); } for (let i = -3; i <= 3; i++) for (const s of [1, -1]) pt(q.x + i, q.y + i * s, '#7a5a50'); }
    for (const h of w.herzen) if (h.entdeckt) { const q = B.auf2D(h.x, h.y, h.z), an = h.hp > 0; if (karte.wahl && an) { const s = karte.wahl.sicht.find(s => s.h === h), a = B.auf2D(karte.wahl.x, karte.wahl.y + 3, karte.wahl.z), n = Math.round(hypot(q.x - a.x, q.y - a.y) / 4); for (let i = 1; i < n; i++) if (s.frei || i % 3 === 0) pt(mix(a.x, q.x, i / n), mix(a.y, q.y, i / n), s.frei ? kn : '#9a927e', 2, 1); } const r = MOODS[stimmung].herz, g = [[-1, -2, 3, 5], [-2, -1, 5, 3]]; for (const [a, b, l, m] of g) pt(q.x + a - 1, q.y + b - 1, na, l + 2, m + 2); for (const [a, b, l, m] of g) pt(q.x + a, q.y + b, an ? (sin(zeit * 5) > 0 ? r[2] : r[1]) : '#4a4438', l, m); }
    if (wehrAn()) { const zeichen = (q, f, r) => { const o = B.auf2D(q.x, q.y + 3, q.z); for (let i = -r; i <= r; i++) { const l = r - abs(i); pt(o.x - l - 1, o.y + i - 1, na, l * 2 + 3, 3); } for (let i = -r; i <= r; i++) { const l = r - abs(i); pt(o.x - l, o.y + i, f, l * 2 + 1, 1); } return o; }; for (const b of w.wehr.ballisten) if (V.steht(w, b.q)) zeichen(b.q, '#c28d57', 3); const q = w.wehr.waffe; if (V.steht(w, q)) { const o = zeichen(q, sin(zeit * 6) > 0 ? '#ffe08a' : '#d2503a', 5); text(WAFFEN[w.wehr.art].name, clamp(o.x, 44, B.BW - 44), o.y - 9, '#ffe08a'); } }
    const schild = []; for (const p of w.plaetze) { const [x, z] = lagePlatz(p), y = W.boden(w, x, z), a = B.auf2D(x, y, z), q = B.auf2D(x, y + 12, z), b = p.name.length * 6.6; while (schild.some(o => abs(o[0] - q.x) < (o[2] + b) / 2 + 3 && abs(o[1] - q.y) < 13)) q.y -= 4; schild.push([q.x, q.y, b]); for (let i = q.y + 2; i < a.y; i += 2) pt(a.x, i, kn); text(p.name, clamp(q.x, 34, B.BW - 34), q.y, V.freierPlatz(w, W.knotenBei(x, z)) ? kn : '#7a5a50'); }
    const o = B.auf2D(ort.x, ort.y + 2, ort.z); for (let i = 0; i < 5; i++) { pt(o.x - 5 + i, o.y - 12 + i + sin(zeit * 4) * 2, na, 11 - i * 2, 2); pt(o.x - 4 + i, o.y - 12 + i + sin(zeit * 4) * 2, ui, 9 - i * 2, 1); }
  }
}

// ---- Takt -----------------------------------------------------------------------------------------------
function takt(real) {
  zeit += real; let dt = real; if (halt > 0) { halt -= real; dt = 0; } else if (zeitlupe > 0) { zeitlupe -= real; dt *= 0.35; } if (blick?.eilig && baelle.every(b => b.fertig)) dt = real * 3;
  if (laden) { laden.t += real; const k = laden.t / HUB % 2; ladung = k < 1 ? k : 2 - k; $('pegel').style.setProperty('--ladung', ladung * 100 + '%'); }
  if (modus === 'zielen') { const v = real * (tasten.has('shift') ? 0.1 : 0.42) / zoom, l = (...k) => k.some(q => tasten.has(q)); ziel.yaw += v * (l('arrowright', 'd') - l('arrowleft', 'a')); ziel.pitch = clamp(ziel.pitch + v * 0.7 * (l('arrowup', 'w') - l('arrowdown', 's')), -0.25, 1.25); }
  if (modus === 'karte') karte.yaw += real * 1.3 * ((tasten.has('arrowleft') || tasten.has('a')) - (tasten.has('arrowright') || tasten.has('d')));
  if (modus === 'flug') {
    if (ball.art === 'kraehe' && !ball.fertig) { const v = dt * 1.5, l = (...k) => k.some(q => tasten.has(q)); ball.yaw += v * (l('arrowright', 'd') - l('arrowleft', 'a')); ball.pitch = clamp(ball.pitch + v * (l('arrowup', 'w') - l('arrowdown', 's')), -1.2, 1.2); }
    if (baelle.some(b => !b.fertig)) {
      const ev = []; for (const b of baelle) if (!b.fertig) W.flug(w, b, dt, ev); ball = baelle.find(b => !b.fertig) || ball; ballSpur -= dt; if (ballSpur < 0) { ballSpur = 0.025; const l = ball.art === 'lanze' ? 7 : 1; for (const b of baelle) if (!b.fertig) for (let i = 0; i < l; i++) B.qualm(b.x - b.vx * i * 0.004, b.y - b.vy * i * 0.004, b.z - b.vz * i * 0.004, 0.8, 0.7, l > 1 ? 0.8 : 0.6, l > 1 ? B.R.arkan : b.art === 'ranke' ? B.R.ranke : B.R.nebel, 0, 0, 0, 1.4); } B.setzeKugel(ball, zeit);
      if (ev.length) reagiere(ev); const t = ev.find(e => e.t === 'treffer' || e.t === 'boden' || e.t === 'platsch'); if (t && !blick) { marke = [t.x, t.y, t.z]; blick = { z: [t.x, t.y, t.z], a: Math.atan2(ball.vx, -ball.vz), r: t.t === 'treffer' ? 46 : 36 }; } if (ev.some(e => e.t === 'vorbei')) sag('Vorbei.'); if (baelle.every(b => b.fertig)) { B.kugel.visible = false; wart = !blick ? 0.6 : ev.some(e => e.t === 'boden' || e.t === 'platsch') ? 0.9 : 1.5; }
    }
    if (blick && baelle.every(b => b.fertig)) { const l = (...k) => k.some(q => tasten.has(q)), x = l('arrowright', 'd') - l('arrowleft', 'a'), y = l('arrowup', 'w') - l('arrowdown', 's'); if (x || y) schwenke(-x * real * 1.6, y * real * 0.9); }
    if (W.unruhig(w)) { reagiere(W.takt(w, dt)); wart = max(wart, w.koerper.length ? 2.2 : 1.4); } else if (baelle.every(b => b.fertig) && (wart -= dt) < 0) { if (blick) blick.eilig = false; abrechnen(); }
  } else if (W.unruhig(w)) reagiere(W.takt(w, dt)); if (modus === 'abwehr' && angriff) angriffTakt(dt);
  ruettel *= exp(-real * 4.2); blitz *= exp(-real * 5); hell *= exp(-real * 16); rueck *= exp(-real * 4); if ((sag.t -= real) < 0) $('meldung').classList.remove('da');
  { const v = W.windBei(w, 0), s = hypot(v.x, v.z); $('wind').textContent = Math.round(s * 10); $('windpfeil').style.rotate = Math.atan2(v.x, -v.z) - (modus === 'karte' ? karte.yaw : ziel.yaw) + 'rad'; $('windpfeil').hidden = s < 0.05; $('windfeld').toggleAttribute('data-sturm', s > 1); }
  B.lafette.rotation.y = -ziel.yaw; B.rohr.rotation.x = ziel.pitch; B.lafette.position.set(-sin(ziel.yaw) * rueck * 1.6, 0, cos(ziel.yaw) * rueck * 1.6);
  B.teilchen(dt); kameraTakt(real); B.setzeHerzen(zeit); if (Math.random() < real * 5) for (const h of w.herzen) if (h.entdeckt && h.hp > 0 && !h.k) B.qualm(h.x + zuf(-1, 1), h.y + zuf(-1, 1), h.z + zuf(-1, 1), zuf(0.4, 0.8), zuf(1, 2), 0.8, B.R.herz, zuf(-3, 3), zuf(0.5, 2.5), zuf(-3, 3)); B.setze({ zeit, karte: modus === 'karte' ? 1 : 0, blitz, hell }); if (!stumm) { B.zeichne(real); ueberlagerung(); }
}
let stumm = false, alt = 0, last = 16, zaehl = 0, fein = 1, angehalten = false;
function schleife(n) { requestAnimationFrame(schleife); const d = n - alt; alt = n; if (angehalten || document.hidden) return; takt(min(0.05, d / 1000));
  last = mix(last, min(d, 100), 0.03); if (++zaehl > 150) { zaehl = 0; if (last > 26 && fein > 0.45) { fein *= 0.72; messe(); } } }      // zu langsam: gröbere Pixel
function messe() { const r = $('spiel').getBoundingClientRect(); B.groesse(r.width, r.height, fein); spur.style.width = $('bild').style.width; spur.style.height = $('bild').style.height; }

// ---- Eingabe ---------------------------------------------------------------------------------------------
const zeiger = new Map(); let weg = 0, abstand = 0; const flaeche = $('bild');
const norm = e => { const b = flaeche.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2]; };
flaeche.addEventListener('pointerdown', e => { Ton.wake(); try { flaeche.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } zeiger.set(e.pointerId, [e.clientX, e.clientY]); if (zeiger.size === 1) weg = 0; else { weg = 99; abstand = 0; } });
flaeche.addEventListener('pointermove', e => {
  const p = zeiger.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; weg += abs(dx) + abs(dy);
  if (zeiger.size === 2) { const [a, b] = [...zeiger.values()], d = hypot(a[0] - b[0], a[1] - b[1]); if (abstand) zoome(d / abstand); abstand = d; return; } if (zeiger.size > 2 || weg < 6) return;
  if (modus === 'flug' && ball?.art === 'kraehe' && !ball.fertig) { ball.yaw += dx * 0.006; ball.pitch = clamp(ball.pitch - dy * 0.006, -1.2, 1.2); }
  else if (modus === 'flug' && blick) schwenke(dx * 0.007, dy * 0.005); else if (modus === 'abwehr' || modus === 'ende') { schau.a += dx * 0.007; schau.h = clamp(schau.h + dy * 0.005, -0.6, 1.4); if (modus === 'ende' && w.plan.blick?.[1]) schau.a = clamp(schau.a, -1.1, 1.1); }
  if (modus === 'zielen') { const k = kam.fov * PI / 180 / flaeche.clientHeight * 0.95; ziel.yaw += dx * k; ziel.pitch = clamp(ziel.pitch - dy * k, -0.25, 1.25); } else if (modus === 'karte') { karte.yaw -= dx * 0.006; karte.neig = clamp(karte.neig + dy * 0.004, 0.45, 1.3); }
});
const hoch2 = e => { const da = zeiger.delete(e.pointerId); abstand = 0; if (da && e.type === 'pointerup' && weg < 8) { if (blick) blick.eilig = true; if (angriff) angriff.eilig = true; } if (da && e.type === 'pointerup' && weg < 8 && !zeiger.size && modus === 'karte') waehle(...norm(e)); };
flaeche.addEventListener('pointerup', hoch2); flaeche.addEventListener('pointercancel', hoch2); flaeche.addEventListener('contextmenu', e => e.preventDefault());
function schwenke(a, h) { gewischt = blick.hand = true; blick.a += a; blick.h = clamp((blick.h ?? 0.3) + h, -0.25, 1.5); wart = max(wart, 0.7); }
function zoome(k) { if (modus === 'flug' && blick) { blick.hand = true; blick.r = clamp(blick.r / k, 24, 170); blick.fest = true; } else if (modus === 'karte') karte.zoom = clamp(karte.zoom * k, 1, 3); else if (modus === 'zielen') zoom = clamp(zoom * k, 1, 3.2); }
flaeche.addEventListener('wheel', e => { e.preventDefault(); zoome(exp(-e.deltaY * 0.0012)); }, { passive: false });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
  if (e.code === 'Space') { if (e.target.closest?.('button')) return; e.preventDefault(); if (blick) blick.eilig = true; if (angriff && !e.repeat) angriff.eilig = true; if (!e.repeat) lade('taste'); return; }
  if (e.repeat) return; if (k === 'q') { modus === 'arsenal' ? arsenalZu() : arsenalAuf(); return; } if (modus === 'arsenal') { if (k === 'escape') arsenalZu(); return; } if (k >= '1' && k <= '7' && modus === 'zielen') { $('arten').children[+k - 1]?.click(); return; } if (k === 'k' || k === 'm') modus === 'karte' ? schliesseKarte() : oeffneKarte(); else if (k === 'escape') { if (modus === 'karte') schliesseKarte(); else entlade(); } else if (k === 'enter' && modus === 'karte' && !e.target.closest?.('button')) marschiere(); else { if (k.startsWith('arrow')) e.preventDefault(); tasten.add(k); }
});
addEventListener('keyup', e => { tasten.delete(e.key.toLowerCase()); if (e.code === 'Space') los('taste'); });
addEventListener('blur', () => { tasten.clear(); entlade(); });
const F = $('feuer'); F.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); try { F.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } lade('zeiger'); });
F.addEventListener('pointermove', e => { if (laden?.quelle !== 'zeiger') return; const b = F.getBoundingClientRect(); if (e.clientX < b.left - 60 || e.clientY < b.top - 90) entlade(); }); F.addEventListener('pointerup', () => los('zeiger')); F.addEventListener('pointercancel', entlade); F.addEventListener('contextmenu', e => e.preventDefault());
$('kartenknopf').onclick = oeffneKarte; $('zurueck').onclick = schliesseKarte; $('hin').onclick = marschiere; $('ton').onclick = () => $('ton').setAttribute('aria-pressed', Ton.toggle());
$('licht').onclick = () => { stimmung = (stimmung + 1) % MOODS.length; B.setzeStimmung(stimmung); document.documentElement.style.setProperty('--ton', MOODS[stimmung].ui); };
$('links2').onclick = () => { karte.yaw += PI / 4; }; $('rechts2').onclick = () => { karte.yaw -= PI / 4; };
function beginne(u) {
  Ton.wake(); uebung = u; if (!u && ausbau > Zug.erreicht(stand, burgArt)) return; $('start').hidden = true; neu(w.seed); marsch = { t: 0, von: { ...kam, p: [...kam.p], z: [...kam.z] } }; setz('marsch');
  if (u) return sag('Übungsplatz: unendlich Pulver, alle Geschosse frei.', 5); sag('Irgendwo in der Burg schlägt ein Herz. Es wandert zwischen drei Verstecken.' + (w.wehr.waffe ? ` Und nimm dich in Acht: ${WAFFEN[w.wehr.art].name}!` : ''), 6);
}
function zumStart() { arsenalZu(); $('ende').hidden = true; $('start').hidden = false; uebung = false; ausbau = Zug.erreicht(stand, burgArt); neu(undefined, burgArt); setz('start'); zeigeBurgen(); }
function zeigeBurgen() {
  $('burgen').replaceChildren(...Object.entries(BURGEN).map(([id, q]) => { const b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('span'), s = document.createElement('i'), m = stand.burgen[id] || 0; n.textContent = q.name; t.textContent = q.text; s.textContent = m ? `Stufe ${Zug.ROEMISCH[m]} besiegt` : 'unbesiegt'; b.append(n, t, s); b.setAttribute('aria-pressed', id === burgArt); b.onclick = () => { if (id === burgArt) return; ausbau = Zug.erreicht(stand, id); neu(undefined, id); setz('start'); zeigeBurgen(); }; return b; }));
  const frei = Zug.erreicht(stand, burgArt); $('stufen').replaceChildren('Ausbau', ...Array.from({ length: Zug.STUFEN }, (_, i) => { const b = document.createElement('button'); b.textContent = Zug.ROEMISCH[i + 1]; b.setAttribute('aria-label', 'Ausbaustufe ' + (i + 1)); b.setAttribute('aria-pressed', i + 1 === ausbau); b.toggleAttribute('data-zu', i + 1 > frei); b.onclick = () => { if (i + 1 === ausbau) return; ausbau = i + 1; neu(w.seed, burgArt); setz('start'); zeigeBurgen(); }; return b; }));
  $('los').disabled = ausbau > frei; $('los').textContent = ausbau > frei ? `Erst Stufe ${Zug.ROEMISCH[ausbau - 1]} besiegen` : 'Belagern'; $('fortschritt').textContent = `Level ${stand.level}, ${stand.xp} von ${Zug.bedarf(stand.level)} Erfahrung, ${stand.punkte} ${stand.punkte === 1 ? 'Punkt' : 'Punkte'} fürs Arsenal`; $('loeschen').textContent = 'Spielstand zurücksetzen'; loescht = 0;
}
// Erst der zweite Druck löscht wirklich
let loescht = 0; $('loeschen').onclick = () => { if (!loescht) { $('loeschen').textContent = 'Wirklich alles löschen?'; loescht = setTimeout(() => { loescht = 0; $('loeschen').textContent = 'Spielstand zurücksetzen'; }, 5000); return; } clearTimeout(loescht); loescht = 0; stand = Zug.leer(); merke(); zumStart(); $('loeschen').textContent = 'Spielstand ist leer'; };
$('los').onclick = () => beginne(false); $('ueben').onclick = () => beginne(true); $('menue').onclick = $('wahl').onclick = zumStart;
$('arsenalknopf').onclick = arsenalAuf; $('zu').onclick = arsenalZu; $('lernen').onclick = lerne; $('umlernen').onclick = () => { stand.punkte += Zug.investiert(stand); for (const k in stand.skills) delete stand.skills[k]; art = 'kugel'; merke(); lies(); waffen(); zeigeArsenal(); hud(); };
$('aufbau').onclick = () => { if (modus !== 'zielen') return; const o = [ort.x, ort.z], s = { ...w.skills }, a = art; neu(w.seed); w.skills = s; art = a; stelle(...o); waffen(); setz('zielen'); sag('Die Burg steht wieder.'); };
$('wehrknopf').onclick = () => { gegenwehr = !gegenwehr; sag(gegenwehr ? 'Die Burg schießt zurück.' : 'Die Burg wehrt sich nicht.'); hud(); };
$('windknopf').onclick = () => { stille = !stille; w.windstill = stille; $('windknopf').setAttribute('aria-pressed', !stille); B.setzeFahnen(); sag(stille ? 'Windstille.' : 'Der Wind weht wieder.'); };
$('bausteine').replaceChildren(...BAUSTEINE.map(([id, n, t]) => { const d = document.createElement('div'), b = document.createElement('b'), c = bild8({ quader: 'ff818181818181ff', pulver: '7e81ff9999ff817e', schluss: 'ff8199bdbd9981ff', platte: 'ffc3a59999a5c3ff', glocke: '183c3c7e7effff18', kammer: 'ffa5dbffbd9981ff', weich: '183c7effff5a42ff', balliste: '3c4281ff18181818', waffe: '993c7ee7e77e3c99' }[id], { quader: '#e6dcc0', pulver: '#d2503a', schluss: '#dcb163', platte: '#97adac', glocke: '#fbe6a8', kammer: '#d2503a', weich: '#c98a5a', balliste: '#c28d57', waffe: '#f0906a' }[id]); b.textContent = n; d.append(c, b, ' ' + t); return d; }));

try { B.start(); } catch (e) { $('start').innerHTML = '<h1>Kein 3D</h1><p>Dieser Browser kann die 3D-Darstellung (WebGL) nicht starten. Probier es in einem anderen Browser oder schalte die Hardwarebeschleunigung ein.</p>'; throw e; }
ausbau = clamp(+frage.get('stufe') || Zug.erreicht(stand, burgArt), 1, 5); neu(); addEventListener('resize', messe); messe(); { const s = szenenKamera(0); kam.p = [...s.p]; kam.z = [...s.z]; kam.fov = s.fov; } requestAnimationFrame(schleife); $('ueben').disabled = false; zeigeBurgen();
if (frage.has('test')) window.probe = { W, B, reagiere, Zug, get stand() { return stand; }, get ausbau() { return ausbau; }, get blick() { return blick; }, schluss, zumStart, get w() { return w; }, get modus() { return modus; }, get mode() { return modus; }, ziel, karte, get ort() { return ort; }, get ladung() { return ladung; }, get ball() { return ball; }, get kam() { return kam; }, setzOrt(x, z) { stelle(x, z); }, feuere, reagiere, takt, halten(v) { angehalten = v; }, stumm(v) { stumm = v; }, stimmung(i) { stimmung = i; B.setzeStimmung(i); document.documentElement.style.setProperty('--ton', MOODS[i].ui); }, oeffneKarte, waehle, marschiere, V, get kisten() { return kisten; }, get angriff() { return angriff; }, greifAn, get flucht() { return flucht; }, springe() { const s = szenenKamera(0); kam.p = [...s.p]; kam.z = [...s.z]; kam.fov = s.fov; }, waehleArt, arsenalAuf, get baelle() { return baelle; }, get art() { return art; }, beginne, get pulver() { return pulver; }, set pulver(v) { pulver = v; hud(); }, get last() { return last; }, get fein() { return fein; } };
