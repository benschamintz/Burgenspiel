// Klänge ohne Dateien, direkt mit WebAudio erzeugt
let ac = null, out = null, pad = null, noise = null;
export let on = true;
export function wake() {
  if (ac) { ac.resume?.(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    out = ac.createGain(); out.gain.value = on ? 0.5 : 0; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Dunkle Fläche wie aus einem alten Synthesizer
    pad = ac.createBiquadFilter(); pad.type = 'lowpass'; pad.frequency.value = 420; pad.Q.value = 3;
    const pg = ac.createGain(); pg.gain.value = 0.05; pad.connect(pg).connect(out);
    for (const f of [55, 55.4, 82.4, 110.3, 130.8, 196.4]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(pad); o.start(); }
    const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 0.07; lg.gain.value = 260; l.connect(lg).connect(pad.frequency); l.start();
  } catch { ac = null; }
}
export function toggle() { on = !on; if (out) out.gain.value = on ? 0.5 : 0; return on; }
function hiss(from, to, len, vol, delay = 0) {
  const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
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
  schuss() { hiss(3000, 90, 0.6, 0.9); tone(130, 32, 0.5, 0.9); },
  treffer() { hiss(1800, 160, 0.35, 0.7); tone(95, 40, 0.2, 0.6); },
  eisen() { for (const f of [523, 811, 1307, 2011]) tone(f, f * 0.98, 0.7, 0.13, 'triangle'); hiss(5000, 900, 0.08, 0.4); },
  bruch() { S.eisen(); for (const f of [220, 311]) tone(f, f * 0.5, 0.9, 0.2, 'sawtooth', 0.05); },
  einsturz() { hiss(900, 60, 1.7, 0.9); for (let i = 0; i < 7; i++) hiss(1400, 120, 0.2, 0.5, 0.1 + i * 0.17); tone(60, 26, 1.4, 0.7); },
  explosion() { hiss(4000, 50, 1.4, 1); tone(110, 22, 1.2, 1); },
  held() { tone(330, 82, 0.6, 0.3, 'square'); },
  herz() { [262, 330, 392, 523, 659].forEach((f, i) => tone(f, f * 0.99, 1.6, 0.16, 'triangle', i * 0.09)); },
  ende() { [110, 104, 92, 82].forEach((f, i) => tone(f, f * 0.97, 1.1, 0.25, 'sawtooth', i * 0.3)); },
  boden() { hiss(700, 100, 0.25, 0.5); },
};
export const play = n => { if (ac && on) S[n]?.(); };
