// Effekte direkt mit WebAudio erzeugt, ein Kompressor hält die Schläge dicht und laut. Musik aus Dateien in musik/, siehe unten.
let ac = null, out = null, noise = null, mus = null, flaeche = null, grund = null;
// Musik: ruhig = leiser Synthesizer-Klang in der Belagerung, Stücke nur am Anfang und Ende; lieder = überall Stücke
export const ARTEN = ['ruhig', 'lieder'], NORMAL = 0.7;
export let art = 'ruhig';
// Mischpult: Regler 0…1 für Musik und Effekte, 0,7 = abgestimmte Lautstärke, 1 = doppelt so laut, 0 = aus. vorher = Stand vor dem Stummschalten
export const laut = { musik: NORMAL, effekte: NORMAL }; const vorher = { musik: NORMAL, effekte: NORMAL }, staerke = was => (laut[was] / NORMAL) ** 2;
const VOL = 0.9, MVOL = 0.5, MERK = 'burgenspiel-ton';
try { const m = JSON.parse(localStorage.getItem(MERK)); if (m) { if (ARTEN.includes(m.art)) art = m.art; if (m.on === false) laut.effekte = 0; if (m.art === 'aus') laut.musik = 0; /* ältere Schalter */ for (const was in laut) if (m[was] >= 0 && m[was] <= 1) laut[was] = m[was]; } } catch { /* kein Speicher */ }
const merke = () => { try { localStorage.setItem(MERK, JSON.stringify({ art, ...laut })); } catch { /* kein Speicher */ } };
export function wake() {
  if (ac) { if (ac.state !== 'running') ac.resume?.(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* nur iPhone: spielt auch bei stummgeschaltetem Klingelton */ }
    const decke = ac.createDynamicsCompressor(); decke.threshold.value = -4; decke.ratio.value = 20; decke.attack.value = 0.002; decke.release.value = 0.12; decke.connect(ac.destination); mus = ac.createGain(); mus.gain.value = MVOL * staerke('musik'); mus.connect(decke); flaeche = ac.createGain(); flaeche.gain.value = staerke('musik'); flaeche.connect(decke);
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 7; comp.attack.value = 0.002; comp.release.value = 0.16;
    out = ac.createGain(); out.gain.value = VOL * staerke('effekte'); out.connect(comp).connect(decke);
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Dunkle Fläche wie aus einem alten Synthesizer, dazu ferner Wind
    const pad = ac.createBiquadFilter(), pc = ac.createDynamicsCompressor(); pad.type = 'lowpass'; pad.frequency.value = 380; pad.Q.value = 3; pc.threshold.value = -20; pc.ratio.value = 7; pc.attack.value = 0.002; pc.release.value = 0.16;
    grund = ac.createGain(); grund.gain.value = 0; pad.connect(grund).connect(pc).connect(flaeche);
    for (const f of [55, 55.4, 82.4, 110.3, 130.8, 164.8, 196.4]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(pad); o.start(); }
    const w = ac.createBufferSource(), wf = ac.createBiquadFilter(), wg = ac.createGain(); w.buffer = noise; w.loop = true; wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = 4; wg.gain.value = 0.035; w.connect(wf).connect(wg).connect(out); w.start();
    const l = ac.createOscillator(), a = ac.createGain(), b = ac.createGain(); l.frequency.value = 0.07; a.gain.value = 240; l.connect(a).connect(pad.frequency); b.gain.value = 180; l.connect(b).connect(wf.frequency); l.start();
    ac.resume?.(); wechsle();
  } catch { ac = null; }
}
export function regle(was, v) {            // was = musik oder effekte
  const an = laut[was] > 0; laut[was] = Math.max(0, Math.min(1, v)); merke(); if (!ac) return wake();
  const setze = (g, w) => g.gain.setTargetAtTime(w, ac.currentTime, 0.03); if (was === 'effekte') setze(out, VOL * staerke(was)); else { setze(mus, MVOL * staerke(was)); setze(flaeche, staerke(was)); if (an !== laut.musik > 0) wechsle(); }
}
export function stumm(was) { if (laut[was]) { vorher[was] = laut[was]; regle(was, 0); } else regle(was, vorher[was]); }
function hiss(from, to, len, vol, delay = 0, type = 'lowpass') {
  const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; f.type = type; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len);
}
function tone(a, b, len, vol, type = 'sine', delay = 0) {
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len);
}
const S = {
  schuss() { hiss(9000, 2500, 0.05, 1); hiss(3200, 70, 0.75, 1.1); tone(170, 28, 0.6, 1.3); tone(75, 24, 0.9, 0.8); },
  treffer() { hiss(6000, 1500, 0.04, 0.9); hiss(1700, 90, 0.5, 1); tone(140, 30, 0.35, 1.1); for (let i = 0; i < 4; i++) hiss(2600, 500, 0.06, 0.3, 0.12 + i * 0.07); },
  glut() { S.treffer(); S.explosion(); },
  eisen() { for (const f of [523, 811, 1307, 2011]) tone(f, f * 0.98, 0.9, 0.16, 'triangle'); hiss(5000, 900, 0.08, 0.6); tone(120, 50, 0.15, 0.6); },
  bruch() { S.eisen(); for (const f of [220, 311]) tone(f, f * 0.45, 1, 0.25, 'sawtooth', 0.04); },
  einsturz() { hiss(1100, 50, 2.1, 1.1); tone(70, 22, 1.8, 1.1); for (let i = 0; i < 11; i++) { hiss(1600, 140, 0.18, 0.7, 0.05 + i * 0.13); tone(90 - i * 4, 34, 0.2, 0.5, 'sine', 0.05 + i * 0.13); } },
  explosion() { hiss(8000, 1500, 0.06, 1); hiss(4200, 40, 1.7, 1.3); tone(130, 19, 1.5, 1.4); },
  held() { tone(330, 70, 0.7, 0.3, 'square'); tone(247, 52, 0.8, 0.25, 'sawtooth', 0.05); },
  herz() { [262, 311, 392, 523, 622].forEach((f, i) => tone(f, f * 0.99, 1.8, 0.2, 'triangle', i * 0.07)); hiss(9000, 3000, 0.5, 0.25, 0, 'highpass'); },
  geladen() { [196, 294, 392].forEach((f, i) => tone(f, f * 1.01, 0.5, 0.2, 'sawtooth', i * 0.08)); },
  ende() { [110, 104, 92, 82].forEach((f, i) => tone(f, f * 0.97, 1.1, 0.3, 'sawtooth', i * 0.3)); },
  sieg() { [[110, 0], [165, 0], [220, 0.18], [262, 0.36], [330, 0.54], [440, 0.8]].forEach(([f, d]) => tone(f, f, 1.6, 0.18, 'sawtooth', d)); },
  lanze() { tone(1400, 180, 0.7, 0.3, 'sawtooth'); tone(2100, 260, 0.5, 0.2, 'triangle'); hiss(7000, 1200, 0.3, 0.5, 0, 'highpass'); tone(90, 30, 0.4, 0.8); },
  schirm() { [880, 1320, 1760].forEach((f, i) => tone(f, f * 0.6, 0.6, 0.14, 'triangle', i * 0.03)); hiss(6000, 1200, 0.2, 0.4, 0, 'highpass'); },
  feind() { hiss(1400, 60, 0.7, 0.7); tone(110, 30, 0.5, 0.7); tone(900, 240, 1.5, 0.09, 'triangle', 0.1); },
  parade() { S.eisen(); hiss(7000, 300, 0.4, 0.9); tone(160, 40, 0.3, 0.9); },
  knarren() { for (let i = 0; i < 7; i++) { tone(120 - i * 9, 70 - i * 5, 0.22, 0.28, 'sawtooth', i * 0.16); hiss(900, 200, 0.1, 0.4, i * 0.16 + 0.05); } tone(48, 26, 2, 0.8); },
  knacks() { hiss(3000, 500, 0.05, 0.35); tone(210, 80, 0.06, 0.2, 'square'); },
  laden() { hiss(5000, 2500, 0.5, 0.14, 0, 'highpass'); },
  glocke() { for (const [f, l] of [[98, 5], [196, 4], [233, 3.4], [294, 3], [392, 2.2], [587, 1.4]]) tone(f, f * 0.995, l, 0.32, 'sine'); hiss(5000, 1500, 0.06, 0.6); },
  klirren() { for (let i = 0; i < 9; i++) { tone(1800 + Math.random() * 2600, 1500, 0.14, 0.12, 'triangle', i * 0.05); hiss(9000, 4000, 0.07, 0.25, i * 0.05, 'highpass'); } },
  bohrer() { tone(70, 160, 0.9, 0.5, 'sawtooth'); hiss(2600, 900, 0.9, 0.5); },
  kraehe() { for (let i = 0; i < 3; i++) { tone(640, 380, 0.16, 0.25, 'sawtooth', i * 0.22); hiss(2200, 900, 0.14, 0.3, i * 0.22); } },
  lernen() { [294, 440, 587, 880].forEach((f, i) => tone(f, f, 0.7, 0.16, 'triangle', i * 0.07)); },
  donner() { hiss(700, 40, 2.6, 0.5, 0.15); },
  balliste() { tone(180, 60, 0.18, 0.8, 'sawtooth'); hiss(3500, 600, 0.35, 0.5); tone(900, 420, 0.7, 0.06, 'triangle', 0.08); },
  schuetze() { tone(620, 240, 0.09, 0.4, 'triangle'); hiss(5200, 1400, 0.28, 0.35); },
  katapult() { S.knarren(); tone(120, 44, 0.3, 0.8, 'sawtooth', 0.05); hiss(1200, 300, 0.7, 0.6, 0.08); },
  aufprall() { hiss(9000, 900, 0.08, 1.2); hiss(3000, 30, 3.2, 1.5); tone(95, 16, 2.8, 1.6); for (let i = 0; i < 14; i++) hiss(1500, 120, 0.22, 0.6, 0.12 + i * 0.12); },
  beben() { hiss(180, 60, 4.2, 1.4); tone(34, 22, 4, 1.2); for (let i = 0; i < 16; i++) { hiss(700, 80, 0.25, 0.5, 0.3 + i * 0.22); tone(60 + (i % 3) * 9, 26, 0.3, 0.6, 'sine', 0.3 + i * 0.22); } },
  meteor() { hiss(300, 5200, 2.4, 0.9); tone(60, 210, 2.4, 0.45, 'sawtooth'); },
  drache() { tone(95, 38, 1.7, 0.7, 'sawtooth'); tone(141, 52, 1.5, 0.4, 'square', 0.05); hiss(1800, 260, 1.8, 0.9, 0.15); },
  flut() { hiss(500, 1600, 1.2, 0.7); hiss(1500, 200, 2.4, 0.8, 0.8); tone(50, 30, 2.2, 0.8); },
  platsch() { hiss(2600, 500, 0.4, 0.8); tone(210, 60, 0.18, 0.5); },
  boden() { hiss(900, 100, 0.3, 0.7); tone(90, 36, 0.2, 0.6); },
};
export const play = n => { if (ac && laut.effekte) S[n]?.(); };

// ---- Musik ---------------------------------------------------------------
// Jede Szene hat eine Folge von Stücken; Wechsel und Ende werden überblendet. Geladen wird erst, was gebraucht wird.
const FOLGE = { start: ['tor', 'traditora_harfe', 'traditora'], burg: ['burg1', 'burg2', 'traditora', 'traditora_duett'], krieg: ['krieg'], sieg: ['morgen', 'traditora_harfe'], ende: ['tor'] }, BLENDE = 3.5, dateien = {}, stellen = {};
let szene = 'start', dreh = 0, jetzt = null, laedt = null;
const datei = n => (dateien[n] ||= fetch(`musik/${n}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(b)).catch(() => { delete dateien[n]; return null; }));
const belagert = () => szene === 'burg' || szene === 'krieg', soll = () => (!laut.musik || art === 'ruhig' && belagert() ? null : FOLGE[szene][dreh % FOLGE[szene].length]);      // null = kein Stück
function blende(q, ziel, s) { const g = q.g.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(ziel, t + s); }
function weg(q, s = BLENDE) { stellen[q.n] = q.el.duration - q.el.currentTime > 25 ? q.el.currentTime : 0; blende(q, 0, s); setTimeout(() => { q.el.pause(); q.g.disconnect(); q.el.removeAttribute('src'); }, s * 1000 + 100); }
async function wechsle(neu = false) {
  if (!ac) return; const n = soll(); blende({ g: grund }, art === 'ruhig' && belagert() ? 0.036 : 0, 2.5); if (!n) { laedt = null; if (jetzt) weg(jetzt, laut.musik ? BLENDE : 0.4); jetzt = null; return; } if (laedt === n || !neu && jetzt?.n === n) return; laedt = n; const url = await datei(n); if (laedt !== n) return; laedt = null; if (!url || soll() !== n) return;
  const el = new Audio(url), g = ac.createGain(), q = { n, el, g }; g.gain.value = 0; ac.createMediaElementSource(el).connect(g).connect(mus); if (!neu && stellen[n]) el.currentTime = stellen[n];
  try { await el.play(); } catch { g.disconnect(); return; } if (soll() !== n) { el.pause(); return; } if (jetzt) weg(jetzt); jetzt = q; blende(q, 1, stellen[n] ? BLENDE : 1.5);
  el.ontimeupdate = () => { if (jetzt === q && el.duration && el.duration - el.currentTime < BLENDE + 0.5) weiter(); }; el.onended = () => { if (jetzt === q) weiter(); };
  const m = FOLGE[szene]; datei(m[(dreh + 1) % m.length]);
}
function weiter() { if (szene === 'krieg') szene = 'burg'; dreh++; stellen[soll()] = 0; wechsle(true); }
// Szene wechseln: start, burg (d wählt das erste Stück), krieg, sieg, ende
export function musik(s, d) { if (s === szene || s === 'krieg' && szene !== 'burg') return; szene = s; if (d != null) dreh = d; wechsle(); }
export function musikUm() { art = ARTEN[(ARTEN.indexOf(art) + 1) % ARTEN.length]; merke(); if (ac) wechsle(); else wake(); return art; }
export const spielt = () => ({ szene, art, stueck: jetzt?.n, laeuft: !!jetzt && !jetzt.el.paused, zeit: jetzt?.el.currentTime, laut: jetzt?.g.gain.value, grund: grund?.gain.value, musik: mus?.gain.value, flaeche: flaeche?.gain.value, effekte: out?.gain.value, status: ac?.state });
// Browser geben Ton erst nach einer Eingabe frei
if (typeof document !== 'undefined') { for (const t of ['pointerup', 'click', 'keydown', 'touchend']) addEventListener(t, wake, { passive: true, capture: true }); document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { jetzt?.el.pause(); ac.suspend?.(); } else { ac.resume?.(); jetzt?.el.play().catch(() => { }); } }); }
