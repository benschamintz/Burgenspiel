import { GESCHOSSE, WERT } from './arsenal.js';
import { BURGEN, besetze } from './burgen.js';
import { PROBEN } from './proben.js';
import { LAND, um } from './land.js';
import { ruesten } from './wehr.js';
// Weltkern ohne Grafik: Gelände, Burg aus Blöcken, Statik, fallende Türme, Flugbahn. Einheit = 1 Mauerblock.
// x nach Osten, y nach oben, z nach Süden.
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hash = (x, y, z = 0) => { let n = (x * 374761393 + y * 668265263 + z * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
export const planVon = art => BURGEN[art] || PROBEN[art];
export const stufe = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- Gelände ------------------------------------------------------------
export const FELD = 2, NF = 241, RAND = FELD * (NF - 1) / 2;      // Höhenraster: 241 × 241 Punkte, 2 Blöcke Abstand
function rauschen(seed) {
  const v = (x, z) => { const X = Math.floor(x), Z = Math.floor(z), u = x - X, w = z - Z, a = u * u * (3 - 2 * u), b = w * w * (3 - 2 * w); return mix(mix(hash(X, Z, seed), hash(X + 1, Z, seed), a), mix(hash(X, Z + 1, seed), hash(X + 1, Z + 1, seed), a), b); };
  return (x, z, n = 4) => { let s = 0, k = 0.5; for (let i = 0; i < n; i++) { s += v(x, z) * k; x = x * 2.03 + 17; z = z * 2.03 + 5; k *= 0.5; } return s / (1 - 0.5 ** n); };
}
// Hauptweg und Anstiege zu den Aussichtspunkten, eingeebnet ins Gelände
function wege(h, r, burg, land) {
  const PLAETZE = burg.plaetze, frei = burg.frei, [breit, voll] = land.sektor || [32, 17];
  const roh = (x, z) => h[clamp(Math.round((z + RAND) / FELD), 0, NF - 1) * NF + clamp(Math.round((x + RAND) / FELD), 0, NF - 1)], strich = [], plan = [], rund = !!land.rund;
  let g = land.weg().map(([x, z]) => [x, z, clamp(roh(x, z), Math.max(land.tief || 7, (land.wasser || 0) + 2), land.hoch || 24)]); const N = g.length, bei = k => (rund ? (k % N + N) % N : clamp(k, 0, N - 1));
  for (let i = 0; i < 60; i++) g = g.map((p, k) => [p[0], p[1], (g[bei(k - 1)][2] + p[2] * 2 + g[bei(k + 1)][2]) / 4]);
  const takt = Math.hypot(g[1][0] - g[0][0], g[1][1] - g[0][1]); for (const p of g) strich.push([...p, 4.2]);
  for (const o of PLAETZE) {                // Serpentine vom Hauptweg hinauf, nie steiler als etwa 1:3
    const [ox, oz] = um(o.a, o.d); let k = 0; g.forEach((p, i) => { if (Math.hypot(p[0] - ox, p[1] - oz) < Math.hypot(g[k][0] - ox, g[k][1] - oz)) k = i; });
    const hoch = o.y - g[k][2], ab = Math.hypot(g[k][0] - ox, g[k][1] - oz), schritt = Math.max(0, (Math.abs(hoch) * 2.7 - ab) / takt / 1.1); let sinn = o.a % 2 ? 1 : -1; if (!rund && (sinn > 0 ? N - 1 - k : k) < schritt) sinn = k < N / 2 ? 1 : -1;
    const n = 60, an = q => { const i = Math.floor(q), a = g[bei(i)], b = g[bei(i + 1)], t = q - i; return [mix(a[0], b[0], t), mix(a[1], b[1], t), a[2]]; }, von = an(k + sinn * schritt)[2];
    for (let i = 0; i <= n; i++) { const t = i / n, p = an(k + sinn * schritt * (1 - t)), s = stufe(0, 1, t); strich.push([mix(p[0], ox, s), mix(p[1], oz, s), mix(von, o.y, t), 3.4]); }
    plan.push([ox, oz, o.y, 13]);
  }
  const neu = h.slice(), pfad = new Uint8Array(NF * NF), W = new Float32Array(NF * NF), Y = new Float32Array(NF * NF), nah = new Float32Array(NF * NF);
  const im = (x, z, R, f) => { for (let j = Math.max(0, Math.ceil((z - R + RAND) / FELD)); j <= Math.min(NF - 1, (z + R + RAND) / FELD); j++) for (let i = Math.max(0, Math.ceil((x - R + RAND) / FELD)); i <= Math.min(NF - 1, (x + R + RAND) / FELD); i++) { const a = i * FELD - RAND, b = j * FELD - RAND, d = Math.hypot(a - x, b - z); if (d <= R) f(j * NF + i, d, a, b); } };
  for (const [px, pz, y, br] of strich) im(px, pz, br * 3.4, (k, d) => { const w = stufe(br * 3.4, br, d) ** 2, q = w * w * w + 1e-9; W[k] += q; Y[k] += q * y; nah[k] = Math.max(nah[k], w); if (d < 2.4) pfad[k] = 1; });
  for (let j = 0; j < NF; j++) for (let i = 0; i < NF; i++) {
    const x = i * FELD - RAND, z = j * FELD - RAND, k = j * NF + i, D = Math.hypot(x, z); if (D > 190) continue; let q = h[k]; const A = Math.atan2(x, -z) * 57.2958;
    if (D > frei) for (const o of PLAETZE) if (D < o.d + 14) { const da = Math.abs(((A - o.a) % 360 + 540) % 360 - 180); if (da > breit) continue; const hoch = o.y - 3 - Math.max(0, o.d - D) * 0.03; if (q > hoch) q = mix(q, hoch + r(x * 0.05, z * 0.05) * 3, stufe(breit, voll, da) * stufe(o.d + 14, o.d + 4, D)); }      // freier Blick vom Platz zur Burg
    neu[k] = (nah[k] ? mix(q, Y[k] / W[k], nah[k]) : q); if (nah[k] < 1 && D > frei + 4) neu[k] += (r(x * 0.13 + 8, z * 0.13, 2) - 0.5) * 9 * Math.min(1, Math.abs(q - h[k]) * 0.09 + (nah[k] ? Math.abs(neu[k] - q) * 0.09 : 0)) * (1 - nah[k]) ** 0.5;      // abgetragene Hänge bleiben rau
  }
  for (const [px, pz, y, br] of plan) im(px, pz, br * 2.4, (k, d, x, z) => { d += (r(x * 0.1, z * 0.1) - 0.5) * 7; if (d < br * 2) neu[k] = mix(neu[k], y, stufe(br * 2, br, d)); });
  return { h: neu, pfad };
}
// Kleine Ausbaustufen stehen auf einem kleinen, runden Hügel: Was die Mauern nicht brauchen, fällt zum natürlichen Hang ab.
// grundriss = Abstand jedes Rasterpunkts zum nächsten Mauerwerk (ohne Brücken, Baustellen, Palisaden, Schmuck), einmal je Burg und Stufe
const grundrisse = {}, LOSE = new Set(['bruecke', 'deko', 'geruest']);
function grundriss(seed, art, ausbau) {
  const q = grundrisse[art + ausbau]; if (q) return q; const w = leereWelt(seed, art, ausbau, gelaende(seed, planVon(art), null)); planVon(art).baue(w); const A = new Float32Array(NF * NF).fill(999), E = Math.SQRT2;
  for (let i = 0; i < w.m.length; i++) if (w.m[i] && !LOSE.has(w.teile[w.p[i]].art)) { const [x, , z] = ort(i); A[Math.round((z + 0.5 + RAND) / FELD) * NF + Math.round((x + 0.5 + RAND) / FELD)] = 0; }
  const an = (k, o, d) => { const v = A[k + o] + d * FELD; if (v < A[k]) A[k] = v; }; for (let k = NF + 1; k < A.length; k++) { an(k, -1, 1); an(k, -NF, 1); an(k, -NF - 1, E); an(k, -NF + 1, E); } for (let k = A.length - NF - 2; k >= 0; k--) { an(k, 1, 1); an(k, NF, 1); an(k, NF + 1, E); an(k, NF - 1, E); }
  return grundrisse[art + ausbau] = A;
}
export function abstand(w, x, z) { const A = w.riss; return A ? A[clamp(Math.round((z + RAND) / FELD), 0, NF - 1) * NF + clamp(Math.round((x + RAND) / FELD), 0, NF - 1)] : 999; }
function gelaende(seed, burg, riss, ausbau) {
  const r = rauschen(seed), h = new Float32Array(NF * NF), land = LAND[burg.land], roh = (x, z) => {
    const y = land.hoehe(x, z, Math.hypot(x, z), r), f = burg.form(x, z, y, r); if (!riss || Math.abs(x) > RAND || Math.abs(z) > RAND) return f; const d = riss[Math.round((z + RAND) / FELD) * NF + Math.round((x + RAND) / FELD)]; if (d < 3) return f;
    const [gipfel, weit] = burg.huegel || [0], wackel = (r(x * 0.05 + 61, z * 0.05 + 7, 3) - 0.5) * 22;      // flacher Fuß statt Steilwand
    const kuppe = gipfel && y < gipfel ? y + (gipfel - y) * (1 - stufe(0, (gipfel - y) * weit[ausbau], d - 3 + wackel * Math.min(1, d / 14))) ** 1.15 + (r(x * 0.14 + 9, z * 0.14, 3) - 0.5) * 7 * stufe(3, 12, d) * stufe(70, 40, d) : -99;
    const unten = Math.max((land.wasser || 0) + 1.5, burg.natur ? burg.natur(x, z, y, r) : y), H = f - unten; if (H < 1) return Math.max(kuppe, burg.hang ? f + (Math.min(-H, burg.hang) + (r(x * 0.07 + 3, z * 0.07, 3) - 0.4) * 9) * stufe(0, 20, d - 5) * stufe(1, 4, 5 - H) : f);
    const q = d - 3 + (r(x * 0.09 + 21, z * 0.09 + 4, 3) - 0.5) * 9, t = stufe(0, clamp(H * 1.15, 12, 60), q); return Math.max(kuppe, f - H * t + (r(x * 0.16 + 3, z * 0.16, 3) - 0.5) * 6 * Math.sin(Math.PI * Math.min(1, t * 1.1)) * Math.min(1, H / 14));
  };
  for (let j = 0; j < NF; j++) for (let i = 0; i < NF; i++) h[j * NF + i] = roh(i * FELD - RAND, j * FELD - RAND);
  return { ...wege(h, r, burg, land), roh };
}
export function boden(w, x, z) {
  const u = clamp((x + RAND) / FELD, 0, NF - 1.001), v = clamp((z + RAND) / FELD, 0, NF - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = w.h, k = j * NF + i;
  return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + NF] * (1 - a) + h[k + NF + 1] * a) * b;
}

export const flaeche = (w, x, z) => Math.max(w.wasser, boden(w, x, z));      // was man sieht und trifft: Boden oder Wasserspiegel

// ---- Blockraster der Burg ------------------------------------------------
export const X0 = -108, Y0 = 0, Z0 = -60, NX = 184, NY = 216, NZ = 120, CH = 16;
export const idx = (x, y, z) => ((y - Y0) * NZ + (z - Z0)) * NX + (x - X0);
export const drin = (x, y, z) => x >= X0 && y >= Y0 && z >= Z0 && x < X0 + NX && y < Y0 + NY && z < Z0 + NZ;
export const ort = i => [i % NX + X0, Math.floor(i / (NX * NZ)) + Y0, Math.floor(i / NX) % NZ + Z0];
export const M = { luft: 0, stein: 1, dach: 2, licht: 3, holz: 4, eisen: 5, schutt: 6, herz: 7, dunkel: 8, hell: 9, quader: 10, pulver: 11, schluss: 12, platte: 13, glocke: 15, ranke: 16, fels: 17, prunk: 18, stoff: 19, gold: 20, laub: 21, feuer: 22, balliste: 23, waffe: 24 };
// Sonderbausteine belegen mehrere Felder und verhalten sich als ein Stück: Kantenlänge und Treffer, bis sie brechen
export const SONDER = { quader: [2, 2], pulver: [2, 1], schluss: [2, 1], platte: [3, 5], glocke: [5, 2], balliste: [3, 1], waffe: [3, 3] };
export const fest = (w, x, y, z) => { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); return drin(x, y, z) && w.m[idx(x, y, z)] > 0; };

function leereWelt(seed, art, ausbau, gel) {
  const plan = planVon(art), land = LAND[plan.land]; return { seed, art, stufe: ausbau, plan, land, wasser: land.wasser ?? -99, pegel: land.wasser ?? -99, roh: gel.roh, zu: new Uint8Array(NF * NF), narben: [], plaetze: plan.plaetze, start: um(plan.plaetze[0].a, plan.plaetze[0].d), h: gel.h, pfad: gel.pfad, m: new Uint8Array(NX * NY * NZ), p: new Uint16Array(NX * NY * NZ), s: new Uint16Array(NX * NY * NZ), sonder: [null], skills: {}, zuender: [], teile: [{ id: 0, name: '', art: '' }], herzen: [], verstecke: [], kammern: [], fahnen: [], koerper: [], schmutz: new Set(), wund: new Set(), winde: [0, 0, 0, 0, 0], roll: seed * 7919 >>> 0 };
}
export function neueWelt(seed = 7, art = 'sporn', ausbau = 5) {
  const plan = planVon(art), riss = ausbau < 5 ? grundriss(seed, art, ausbau) : null, w = leereWelt(seed, art, ausbau, gelaende(seed, plan, riss, ausbau)); w.riss = riss;
  plan.baue(w); besetze(w); lose(w, []); w.koerper = []; w.wund.clear(); w.kid = 0; for (const q of w.sonder) if (q) { q.vox = q.vox.filter(i => w.s[i] === q.id && w.m[i]); if (!q.vox.length) q.da = false; } w.ur = w.m.slice(); w.urp = w.p.slice();
  for (const t of w.teile) Object.assign(t, { x0: 999, x1: -999, y0: 999, y1: -999, z0: 999, z1: -999, n: 0, da: true });
  for (let i = 0; i < w.m.length; i++) if (w.m[i]) { const t = w.teile[w.p[i]], [x, y, z] = ort(i); t.x0 = Math.min(t.x0, x); t.x1 = Math.max(t.x1, x); t.y0 = Math.min(t.y0, y); t.y1 = Math.max(t.y1, y); t.z0 = Math.min(t.z0, z); t.z1 = Math.max(t.z1, z); t.n++; }
  for (const t of w.teile) if (t.id) { let N = 0, X = 0, Z = 0; const s = schichten(w, t); t.voll = s.map(q => q.n); t.mx = []; t.mz = []; for (let i = s.length - 1; i >= 0; i--) { const q = s[i]; t.mx[i] = N && q.n ? X / N - q.sx / q.n : 0; t.mz[i] = N && q.n ? Z / N - q.sz / q.n : 0; N += q.n; X += q.sx; Z += q.sz; } }
  for (const h of w.herzen) h.entdeckt = false;
  for (const t of w.teile) if (t.enden) t.lager = t.enden.map(e => stuetze(w, t, e));
  w.wehr = ruesten(w); w.anfang = w.m.reduce((n, k) => n + (k > 0), 0);
  neuerWind(w); w.weg = wegenetz(w, plan);
  const zuFuss = reichweite(w, ...w.start, 9999); for (let k = 0; k < w.weg.length; k++) if (zuFuss[k] === Infinity) w.weg[k] = 0;     // Unerreichbares gar nicht erst anbieten
  return w;
}
// Stufe einer Fähigkeit, 0 = nicht gelernt. Ein Geschoss, das fliegt, zählt mindestens als Stufe 1.
export const rang = (w, id) => (w.skills[id] === true ? 5 : w.skills[id] | 0), max1 = (w, id) => Math.max(1, rang(w, id));
export const chance = w => { w.roll = (w.roll + 0x9e3779b9) >>> 0; return rng(w.roll)(); };
export const stehtNoch = w => { let n = 0; for (let i = 0; i < w.m.length; i++) if (w.m[i] && w.m[i] !== M.schutt) n++; return n / w.anfang; };

// ---- Wind ----------------------------------------------------------------
export const SCHICHT = 28, WIND = 15;
// Ein Wind für die ganze Gegend, in jeder Höhe gleich. Er dreht nur langsam; allein der Sturmrufer entfesselt Böen.
export function neuerWind(w, mal = 1) {
  const q = w.wind ||= { a: chance(w) * 6.283, s: 0.15 + chance(w) * 0.4 }; q.a += (chance(w) - 0.5) * 0.16 * mal; q.s = clamp(q.s + (chance(w) - 0.5) * 0.06 * mal, 0.1, 0.6);
  let { a, s } = q; if (w.wehr?.sturm) { a = w.wehr.boe += (chance(w) - 0.5) * 1.5; s = 1.35 + chance(w) * 0.35; } const v = { x: Math.cos(a) * s, z: Math.sin(a) * s }; w.winde = w.winde.map(() => ({ ...v }));
}
export function windBei(w, y) { if (w.windstill) return { x: 0, z: 0 }; const k = clamp(y / SCHICHT, 0, w.winde.length - 1), i = Math.min(w.winde.length - 2, Math.floor(k)), a = w.winde[i], b = w.winde[i + 1]; return { x: mix(a.x, b.x, k - i), z: mix(a.z, b.z, k - i) }; }

// ---- Wege und Stellungen ---------------------------------------------------
export const punkt = (i, j) => [i * FELD - RAND, j * FELD - RAND];
export const knotenBei = (x, z) => clamp(Math.round((z + RAND) / FELD), 0, NF - 1) * NF + clamp(Math.round((x + RAND) / FELD), 0, NF - 1);
function wegenetz(w, plan) {                     // 0 gesperrt, 1 begehbar, 2 Platz für eine Kanone
  const q = new Uint8Array(NF * NF), r = rauschen(w.seed);
  for (let j = 2; j < NF - 2; j++) for (let i = 2; i < NF - 2; i++) {
    const [x, z] = punkt(i, j), d = Math.hypot(x, z), k = j * NF + i; if (d > 176 || w.h[k] < w.wasser + 0.8 || plan.sperr(x, z, r) < 1.42) continue;
    let s = 0; for (const o of [1, -1, NF, -NF]) s = Math.max(s, Math.abs(w.h[k + o] - w.h[k]) / FELD); q[k] = s < 0.36 && plan.sperr(x, z, r) > 1.6 ? 2 : s < 1.3 || w.pfad[k] ? 1 : 0;      // bei Hochwasser kommt w.zu dazu
  }
  return q;
}
export function reichweite(w, x, z, max) {  // Wegkosten zu Fuß; Steigungen kosten extra
  const kosten = new Float32Array(NF * NF).fill(Infinity), eimer = [[knotenBei(x, z)]]; kosten[eimer[0][0]] = 0;
  for (let c = 0; c < eimer.length; c++) for (const k of eimer[c] || []) {
    if (Math.floor(kosten[k]) !== c) continue;
    for (const [o, l] of [[1, 1], [-1, 1], [NF, 1], [-NF, 1], [NF + 1, 1.414], [NF - 1, 1.414], [-NF + 1, 1.414], [-NF - 1, 1.414]]) {
      const n = k + o; if (!w.weg[n]) continue; const st = Math.abs(w.h[n] - w.h[k]) / (FELD * l); if (st > 1.1 && !(w.pfad[n] && w.pfad[k])) continue;
      const v = kosten[k] + FELD * l * (1 + st * 2); if (v < kosten[n] && v <= max) { kosten[n] = v; (eimer[Math.floor(v)] ||= []).push(n); }
    }
  }
  return kosten;
}
export function sichtFrei(w, x, y, z, h) { // Sichtlinie zu einem Herzen; die Wände seines eigenen Turms zählen nicht
  const dx = h.x - x, dy = h.y - y, dz = h.z - z, L = Math.hypot(dx, dy, dz);
  for (let t = 3; t < L - 7; t += 0.8) { const X = x + dx * t / L, Y = y + dy * t / L, Z = z + dz * t / L; if (Y < flaeche(w, X, Z)) return false; const a = Math.floor(X), b = Math.floor(Y), c = Math.floor(Z); if (drin(a, b, c)) { const i = idx(a, b, c); if (w.m[i] && w.p[i] !== h.teil) return false; } }
  return true;
}

// ---- Schaden ----------------------------------------------------------------
export const beruehrt = (w, x, y, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const X = x + a, Y = y + b, Z = z + c; if (drin(X, Y, Z)) w.schmutz.add((((Y - Y0) >> 4) << 12) | (((Z - Z0) >> 4) << 6) | ((X - X0) >> 4)); } };
export function nimmWeg(w, i) { const [x, y, z] = ort(i), k = w.m[i]; if (w.p[i]) w.wund.add(w.p[i]); w.m[i] = 0; w.p[i] = 0; w.s[i] = 0; beruehrt(w, x, y, z); return { x: x + 0.5, y: y + 0.5, z: z + 0.5, m: k }; }
const feld = (w, x, y, z, rx, ry, rz, f) => { for (let a = Math.floor(x - rx); a <= x + rx; a++) for (let b = Math.floor(y - ry); b <= y + ry; b++) for (let c = Math.floor(z - rz); c <= z + rz; c++) if (drin(a, b, c)) { const i = idx(a, b, c); if (w.m[i]) f(i, a + 0.5 - x, b + 0.5 - y, c + 0.5 - z); } };
// Wie leicht sich ein Block losreißen lässt: über 1 = weicher als Mauerwerk. Stein hält unten am Fuß besser als oben.
const WEICH = { [M.dach]: 1.5, [M.licht]: 1.6, [M.holz]: 1.4, [M.eisen]: 0.7, [M.schutt]: 1.35, [M.dunkel]: 1.15, [M.hell]: 0.95, [M.ranke]: 1.35, [M.fels]: 0.8, [M.prunk]: 0.92, [M.stoff]: 1.8, [M.gold]: 1.3, [M.laub]: 1.8, [M.feuer]: 1.8 };
const FEST = new Set([M.stein, M.hell, M.prunk, M.dunkel]);
export function weich(w, i, y) { const k = w.m[i], x = i % NX + X0 + 0.5, z = Math.floor(i / NX) % NZ + Z0 + 0.5; return (WEICH[k] ?? 1) * (FEST.has(k) ? 0.76 + 0.24 * clamp((y - boden(w, x, z)) / 24, 0, 1) : 1); }
// wucht 2 = herabstürzende Trümmer, bricht = kommt durch Eisen
// Ein Schuss reißt höchstens 42 % einer Turmschicht heraus, sonst wären schlanke Türme mit einer Kugel gefällt
function darf(w, i) {
  const t = w.teile[w.p[i]]; if (t?.art !== 'turm') return true; const y = ort(i)[1], k = t.id * 256 + y - Y0; if (!w.abriss || w.abriss.salve !== w.schuss) w.abriss = { salve: w.schuss, n: new Map() };
  const n = w.abriss.n.get(k) || 0; if (n >= (t.voll[y - t.y0] || 0) * 0.42) return false; w.abriss.n.set(k, n + 1); return true;
}
export function spreng(w, x, y, z, R, ev, wucht = 1, bricht = false, leise = false) {
  const weg = [], nah = [], gross = new Set();
  const W = R * 1.8; feld(w, x, y, z, W, W, W, (i, a, b, c) => { const d = Math.hypot(a, b, c); if (d > W) return; if (w.s[i]) { if (d < R * 0.92) gross.add(w.s[i]); } else if (d < R * (0.82 + hash(i % 9973, w.roll % 97) * 0.32) * weich(w, i, b + y)) nah.push([d, i]); });
  nah.sort((a, b) => a[0] - b[0]); for (const [, i] of nah) if (wucht > 1 || bricht || darf(w, i)) weg.push(nimmWeg(w, i));
  if (weg.length) ev.push({ t: 'bloecke', x, y, z, weg, leise });
  for (const id of gross) schlage(w, w.sonder[id], bricht ? 9 : wucht, ev, x, y, z);
  for (const h of w.herzen) if (h.hp > 0 && !h.k) { const d = Math.hypot(h.x - x, h.y - y, h.z - z); if (d < (h.entdeckt || wucht > 1 ? R + 2.2 : 2.8)) wunde(w, h, ev); }
  return weg.length + gross.size;
}
export function schlage(w, q, n, ev, x, y, z) {   // Treffer auf einen Sonderbaustein
  if (q?.art === 'waffe') { n = Math.min(2, n); if (w.schuss && q.salve === w.schuss) return; if (w.wehr) w.wehr.ladung = Math.max(0, w.wehr.ladung - 2); }
  if (!q?.da || (n < 2 && w.schuss && q.salve === w.schuss)) return; q.salve = w.schuss; q.hp -= n; if (q.art === 'glocke') ev.push({ t: 'glocke', q, x: q.x, y: q.y, z: q.z });
  if (q.hp > 0) { if (q.art !== 'glocke') ev.push({ t: 'riss', q, x: q.x, y: q.y, z: q.z }); else laeute(w, q, ev); return; }
  q.da = false; for (const i of q.vox) if (w.s[i] === q.id) nimmWeg(w, i); ev.push({ t: 'sonder', q, x: q.x, y: q.y, z: q.z, vx: q.x - x, vy: q.y - y, vz: q.z - z });
  if (q.art === 'pulver') w.zuender.push({ t: 0.1 + chance(w) * 0.16, x: q.x, y: q.y, z: q.z, R: q.R || FASS, fass: true }); else if (q.art === 'schluss') (w.herzlos ||= []).push(q.teil); else if (q.art === 'glocke') laeute(w, q, ev);
}
function laeute(w, q, ev) { const weg = []; feld(w, q.x, q.y, q.z, 40, 40, 40, (i, a, b, c) => { if (w.m[i] === M.licht && Math.hypot(a, b, c) < 40) weg.push(nimmWeg(w, i)); }); if (weg.length) ev.push({ t: 'bloecke', x: q.x, y: q.y, z: q.z, weg, leise: true }); }
// Kettenkugel: waagerechter Schlitz quer zur Flugrichtung. Weiches gibt tiefer nach als Stein.
function saege(w, x, y, z, fx, fz, breit, tief, ev) {
  const weg = [], gross = new Set(), R = Math.max(breit, tief * 1.8) + 1; feld(w, x, y, z, R, 2, R, (i, a, b, c) => { const v = a * fx + c * fz, q = Math.abs(a * -fz + c * fx); if (v < -2.5 || q > breit || Math.abs(b) > 1.1 + hash(i % 9973, 5) * 0.5) return; if (v > tief * (1 - 0.3 * (q / breit) ** 2) * weich(w, i, b + y)) return; if (w.s[i]) gross.add(w.s[i]); else weg.push(nimmWeg(w, i)); });
  if (weg.length) ev.push({ t: 'bloecke', x, y, z, weg }); for (const id of gross) schlage(w, w.sonder[id], 1, ev, x, y, z); for (const h of w.herzen) if (h.hp > 0 && !h.k) { const a = h.x - x, c = h.z - z, v = a * fx + c * fz; if (v < tief + 1.4 && v > -3 && Math.abs(a * -fz + c * fx) < breit && Math.abs(h.y - y) < 3) wunde(w, h, ev); }
}
// Ranken zermürben das Mauerwerk Runde für Runde: Es trägt weniger, und einzelne Steine bröckeln heraus.
// Je länger sie sitzen, desto mehr. Unbeschädigt hält ein Turm das lange aus, zusammen mit Treffern gibt er früher nach.
const zehrt = w => WERT.ranke(max1(w, 'ranke')) * WERT.tief(rang(w, 'tief'));
export function wachse(w, ev) {
  for (const t of w.teile) if (t.ranke) {
    if (!w.p.includes(t.id)) { t.ranke = null; continue; } const q = t.ranke, tief = rang(w, 'tief'), ziel = zehrt(w); q.alt++; q.k = Math.min(ziel, q.k + ziel * 0.055); q.r = Math.min(14, q.r + 0.7); begruene(w, t);
    const l = []; for (let y = Math.max(t.y0, Math.floor(q.y - q.r * 0.5)); y <= Math.min(t.y1, q.y + q.r * 0.5); y++) for (let z = t.z0; z <= t.z1; z++) for (let x = t.x0; x <= t.x1; x++) { const i = idx(x, y, z); if (w.p[i] === t.id && w.m[i] === M.ranke) l.push([i, chance(w) - ((x - q.x) * q.dx + (z - q.z) * q.dz) * 0.05]); }
    const zahl = Math.round(Math.min(12, t.n / 420, 2 + q.alt * 0.35) * (0.75 + 0.1 * max1(w, 'ranke')) * (1 + tief * 0.05)), weg = l.sort((a, b) => a[1] - b[1]).slice(0, zahl).map(([i]) => ({ ...nimmWeg(w, i), m: w.ur[i] || M.stein })); if (weg.length) ev.push({ t: 'bloecke', x: q.x, y: q.y, z: q.z, weg, leise: true }, { t: 'ranken', name: t.name, n: weg.length, weg }); w.wund.add(t.id);
    if (rang(w, 'sporen') && chance(w) < WERT.sporen(rang(w, 'sporen'))) { const n = w.teile.filter(o => o.id && !o.ranke && o.art === 'turm' && w.p.includes(o.id) && Math.hypot((o.x0 + o.x1 - t.x0 - t.x1) / 2, (o.z0 + o.z1 - t.z0 - t.z1) / 2) < 18); if (n.length) { const o = n[Math.floor(chance(w) * n.length)]; ranke(w, o, (o.x0 + o.x1) / 2, clamp(q.y, o.y0 + 6, o.y1 - 6), (o.z0 + o.z1) / 2, q.dx, q.dz); } }
  }
  statik(w, ev);
}
function ranke(w, t, x, y, z, dx, dz) { if (t.ranke) { t.ranke.k = Math.min(zehrt(w), t.ranke.k + 0.04); return; } t.ranke = { x, y, z, dx, dz, k: 0, r: 4, alt: 0 }; begruene(w, t); }
function begruene(w, t) { const q = t.ranke; for (let y = Math.max(t.y0, Math.floor(q.y - q.r)); y <= Math.min(t.y1, q.y + q.r); y++) for (let z = t.z0; z <= t.z1; z++) for (let x = t.x0; x <= t.x1; x++) { const i = idx(x, y, z); if (w.p[i] === t.id && FEST.has(w.m[i]) && w.m[i] !== M.dunkel && !w.s[i] && hash(x, y, z + 77) < 0.25 + q.k * 0.5 - Math.abs(y - q.y) / q.r * 0.2 && (!fest(w, x + 1, y, z) || !fest(w, x - 1, y, z) || !fest(w, x, y, z + 1) || !fest(w, x, y, z - 1))) { w.m[i] = M.ranke; beruehrt(w, x, y, z); } } }
const schwund = (t, y) => (t.ranke ? 1 - t.ranke.k * Math.max(0, 1 - Math.abs(y - t.ranke.y) / (t.ranke.r + 4)) : 1);
// Das Herz: Es gibt nur eines. Es wandert zwischen drei Verstecken und meidet jedes, das einmal offen war.
const STRAHLEN = Array.from({ length: 260 }, (_, i) => { const y = 1 - (i + 0.5) / 130, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
// Lichtstrahlen des Herzens: jede Richtung, die durch ein Loch nach draußen führt, mit ihrer freien Länge
export function lichtwege(w, h, weit = 44) { const l = []; for (const [a, b, c] of STRAHLEN) { let t = 1.4; while (t < weit && !fest(w, h.x + a * t, h.y + b * t, h.z + c * t) && h.y + b * t > boden(w, h.x + a * t, h.z + c * t)) t += 0.6; if (t < 12) continue;
  let aus = 5; for (let s = 5; s < 15; s++) for (const [u, v, q] of [[2.5, 0, 0], [-2.5, 0, 0], [0, 2.5, 0], [0, -2.5, 0], [0, 0, 2.5], [0, 0, -2.5]]) if (fest(w, h.x + a * s + u, h.y + b * s + v, h.z + c * s + q)) aus = s + 1; l.push([a, b, c, t, aus]); } return l; }      // aus = Abstand, ab dem der Strahl die Mauer hinter sich hat
export function offenesHerz(w, h) { let n = 0; for (const [a, b, c] of STRAHLEN) { let frei = true; for (let t = 1.4; t < 12; t += 0.6) if (fest(w, h.x + a * t, h.y + b * t, h.z + c * t)) { frei = false; break; } if (frei) n++; } return n > 3; }
const mauern = (w, h) => { let n = 0; feld(w, h.x, h.y, h.z, 7, 7, 7, () => { n++; }); return n; };
export const zuflucht = w => { const h = w.herzen[0]; return h ? w.verstecke.filter((v, i) => i !== h.ort && !v.offen) : []; };
function entdecke(w, ev) {
  const e = w.einschlag, h = w.herzen[0]; w.einschlag = null;
  w.verstecke.forEach((v, i) => {
    const hier = h.ort === i && h.hp > 0; if (v.offen && !hier || hier && h.k) return;
    if (mauern(w, v) < 30) { v.offen = v.weg = true; if (hier) heimatlos(w, h, ev, w.koerper.some(k => k.teil === h.teil && brocke(w, k)) && gestuerzt(w, h.teil)); else ev.push({ t: 'leer', v, x: v.x, y: v.y, z: v.z }); return; }
    if (!v.offen && offenesHerz(w, v)) { v.offen = true; if (!hier) ev.push({ t: 'leer', v, x: v.x, y: v.y, z: v.z }); }
    if (!hier || h.entdeckt) return; if (v.offen) { h.entdeckt = true; h.seit = 0; ev.push({ t: 'entdeckt', h, name: h.name, x: h.x, y: h.y, z: h.z }); } else if (e && Math.hypot(e[0] - h.x, e[1] - h.y, e[2] - h.z) < 13) { h.nah = [...e]; ev.push({ t: 'pocht', x: h.x, y: h.y, z: h.z, e }); }
  });
}
function erlischt(w, h, ev, x, y, z, turm) { h.hp = 0; h.entdeckt = true; ev.push({ t: 'herz', turm, h, name: h.name, x, y, z }); }
// Ein Schuss kostet das Herz höchstens einen Treffer, egal wie viel dabei explodiert. vor = Stand vor diesem Schuss
const schonGetroffen = (w, h) => !!w.schuss && h.salve === w.schuss;
function wunde(w, h, ev) { if (schonGetroffen(w, h)) return; h.vor = h.hp; h.salve = w.schuss; h.hp--; if (!h.hp) { (w.herzlos ||= []).push(h.teil); return erlischt(w, h, ev, h.x, h.y, h.z); } h.entdeckt = h.flucht = true; w.verstecke[h.ort].offen = true; ev.push({ t: 'angeschlagen', h, name: h.name, x: h.x, y: h.y, z: h.z }); }
// Der Turm um das Herz ist gefallen: Es verliert einen Treffer und flieht. Ohne Zuflucht erlischt es.
// Stürzt sein Turm, bleibt einem unverletzten Herzen ein einziger Treffer; war es schon verletzt, erlischt es. Ist nur die Kammer zerstört, kostet das einen Treffer
function heimatlos(w, h, ev, turm, x = h.x, y = h.y, z = h.z) {
  w.verstecke[h.ort].offen = w.verstecke[h.ort].weg = true; h.k = 0; if (!schonGetroffen(w, h)) { h.vor = h.hp; if (!turm) h.hp--; } if (turm) h.hp = h.vor < h.voll ? 0 : 1; h.salve = w.schuss;
  if (h.hp < 1 || !fliehe(w, ev, 'sturz', x, y, z, turm)) erlischt(w, h, ev, x, y, z, turm);
}
// Ein Turm gilt als gestürzt, wenn ein großes Stück fällt und weniger als die Hälfte stehen bleibt
const GEFALLEN = 0.5, brocke = (w, k) => k.n0 > w.teile[k.teil].n * 0.12;
function gestuerzt(w, id) { const t = w.teile[id]; if (t?.art !== 'turm') return false; let n = 0; for (let y = t.y0; y <= t.y1; y++) for (let z = t.z0; z <= t.z1; z++) { let i = idx(t.x0, y, z); for (let x = t.x0; x <= t.x1; x++, i++) if (w.p[i] === id && w.m[i]) n++; } return n < t.n * GEFALLEN; }
// Aus einem gestürzten Turm rettet es sich zur Not auch in eine offene Kammer
function fliehe(w, ev, warum, x, y, z, turm) {
  const h = w.herzen[0], zu = zuflucht(w), l = zu.length || !turm ? zu : w.verstecke.filter((v, i) => i !== h.ort && !v.weg && mauern(w, v) > 29 && !w.koerper.some(k => k.teil === v.teil)); if (!l.length) return false; const v = l[Math.floor(chance(w) * l.length)], von = [x ?? h.x, y ?? h.y, z ?? h.z]; Object.assign(h, { ort: w.verstecke.indexOf(v), name: v.name, teil: v.teil, x: v.x, y: v.y, z: v.z, entdeckt: v.offen, flucht: false, seit: 0, k: 0, nah: null });
  ev.push({ t: 'flieht', warum, turm, h, x: von[0], y: von[1], z: von[2], dx: v.x - von[0], dz: v.z - von[2], rest: zu.length }); return true;
}
// Nach jeder Runde: getroffen flieht das Herz sofort, entdeckt nach drei Schüssen, sonst zieht es ab und zu um
const zufall = w => (w.zufall ??= rng(w.seed + 77))();
export function wandere(w, ev) { const h = w.herzen[0]; if (!h || h.hp <= 0 || h.k) return; if (!h.entdeckt || zufall(w) >= WERT.seher(rang(w, 'seher'))) h.seit++; if (h.flucht) { h.flucht = false; fliehe(w, ev, 'treffer'); } else if (h.seit > (h.entdeckt ? 3 : 7)) { const v = h.entdeckt; if (!fliehe(w, ev, v ? 'geduld' : 'wandert')) h.seit = 0; } }

// ---- Statik --------------------------------------------------------------------
// Jedes Bauteil wird Schicht für Schicht geprüft: Wie viel Mauer ist noch da, und liegt die Last darüber noch auf?
function schichten(w, t) {
  const out = []; for (let y = t.y0; y <= t.y1; y++) { let n = 0, sx = 0, sz = 0; for (let z = t.z0; z <= t.z1; z++) { let i = idx(t.x0, y, z); for (let x = t.x0; x <= t.x1; x++, i++) if (w.p[i] === t.id && w.m[i]) { n++; sx += x + 0.5; sz += z + 0.5; } } out.push({ y, n, sx, sz }); }
  return out;
}
export const ZAEH = 0.66;                    // kleiner = Mauern halten länger
export function pruefe(w, t) {             // schwächste Schicht mit Kipprichtung; halt < soll heißt: bricht
  const s = schichten(w, t); let N = 0, X = 0, Z = 0, best = null;
  for (let i = s.length - 1; i > 0; i--) {
    const q = s[i], gx = N ? X / N : 0, gz = N ? Z / N : 0; if (N > 40 && t.voll[i] > 0 && q.y >= t.y0 + 1) {
      const rad = Math.sqrt(t.voll[i] / 3.14) + 1.5, ueber = d => { let v = -99; for (let z = t.z0; z <= t.z1; z++) { let k = idx(t.x0, q.y, z); for (let x = t.x0; x <= t.x1; x++, k++) if (w.p[k] === t.id && w.m[k]) v = Math.max(v, (x + 0.5 - gx) * d[0] + (z + 0.5 - gz) * d[1]); } return v < 0; }, dx = q.n ? gx - q.sx / q.n - t.mx[i] : 0, dz = q.n ? gz - q.sz / q.n - t.mz[i] : 0, e = Math.min(1.2, Math.hypot(dx, dz) / rad), l = Math.hypot(dx, dz), halt = q.n / t.voll[i] * schwund(t, q.y) * (1 - 0.6 * e) * (e > 0.25 && ueber([dx / l, dz / l]) ? 0.2 : 1);     // Schwerpunkt neben der Mauer: fällt
      if (!best || halt < best.halt) best = { halt, y: q.y, dx, dz, e, N, cx: X / N, cz: Z / N };
    }
    N += q.n; X += q.sx; Z += q.sz;
  }
  return best;
}
export function statik(w, ev) {
  for (const id of w.herzlos?.splice(0) || []) {      // ohne Herz hält der Turm nicht mehr: er bricht an der schwächsten Stelle
    const t = w.teile[id], b = pruefe(w, t); if (!b) continue; if (b.e < 0.1) { const r = chance(w) * 6.283; b.dx = Math.cos(r); b.dz = Math.sin(r); b.e = 0.15; } brich(w, t, b, ev); w.wund.add(id);
  }
  for (let runde = 0; runde < 12 && w.wund.size; runde++) {
    const liste = [...w.wund]; w.wund.clear();
    for (const id of liste) { const t = w.teile[id]; if (!id) continue; const b = pruefe(w, t); if (b && b.halt < t.soll * ZAEH * (w.beben || 1)) brich(w, t, b, ev); }
    lose(w, ev);
    for (const t of w.teile) if (t.enden && !t.los && t.enden.some((e, i) => t.lager[i] > 4 && stuetze(w, t, e) < t.lager[i] * 0.3)) { t.los = true; const vox = []; for (let i = 0; i < w.m.length; i++) if (w.p[i] === t.id && w.m[i]) vox.push(i); if (vox.length) loese(w, vox, { art: 'faellt', name: t.name, teil: t.id, px: vox[0], py: t.y0, pz: 0, dx: 1, dz: 0, om: 0 }, ev); }
  }
  entdecke(w, ev);
}
// Wie viel fremdes Mauerwerk trägt das Ende eines Stegs?
function stuetze(w, t, [x, y, z]) { let n = 0; for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) for (let b = -9; b <= 0; b++) { const X = Math.floor(x) + a, Y = Math.floor(y) + b, Z = Math.floor(z) + c; if (drin(X, Y, Z)) { const i = idx(X, Y, Z); if (w.m[i] && w.p[i] && w.p[i] !== t.id) n++; } } return n; }
function brich(w, t, b, ev) {
  const vox = []; for (let y = b.y; y <= t.y1; y++) for (let z = t.z0; z <= t.z1; z++) { let i = idx(t.x0, y, z); for (let x = t.x0; x <= t.x1; x++, i++) if (w.p[i] === t.id && w.m[i]) vox.push(i); }
  const L = Math.hypot(b.dx, b.dz), kippt = b.e > 0.09 && t.y1 - b.y > 6; let R = 2; if (kippt) for (const i of vox) { const [x, y, z] = ort(i); if (y < b.y + 3) R = Math.max(R, ((x + 0.5 - b.cx) * b.dx + (z + 0.5 - b.cz) * b.dz) / L); }
  const d = kippt ? { x: b.dx / L, z: b.dz / L } : { x: 1, z: 0 };
  loese(w, vox, { art: kippt ? 'kippt' : 'faellt', name: t.name, teil: t.id, px: b.cx + (kippt ? d.x * R * 0.9 : 0), py: b.y, pz: b.cz + (kippt ? d.z * R * 0.9 : 0), dx: d.x, dz: d.z, om: kippt ? 0.12 + b.e * 0.35 : 0 }, ev);
}
export const versatz = (w, i) => { const q = w.sonder[w.s[i]]; if (!q || q.art === 'glocke') return 0; const [x, y, z] = ort(i); return (x - q.x0) | (y - q.y0) << 2 | (z - q.z0) << 4; };    // Lage im großen Stein, für die Zeichnung
// Brücken kippen nicht als Ganzes: Sie zerfallen in kurze Stücke, die nacheinander senkrecht fallen, Pfeiler von unten nach oben
function zerlege(w, vox, k, ev) {
  let sx = 0, sz = 0, y0 = 999; const O = vox.map(i => { const o = ort(i); sx += o[0]; sz += o[2]; y0 = Math.min(y0, o[1]); return o; }); sx /= O.length; sz /= O.length; let xx = 0, zz = 0, xz = 0; for (const [x, , z] of O) { xx += (x - sx) ** 2; zz += (z - sz) ** 2; xz += (x - sx) * (z - sz); }
  const a = Math.atan2(2 * xz, xx - zz) / 2, ux = Math.cos(a), uz = Math.sin(a), teile = new Map(); O.forEach(([x, y, z], i) => { const u = Math.round(((x - sx) * ux + (z - sz) * uz) / 7 + (hash(y >> 1, z >> 1, k.teil) - 0.5) * 0.25), v = Math.floor((y - y0) / 15), q = u * 64 + v; if (!teile.has(q)) teile.set(q, { u, v, vox: [] }); teile.get(q).vox.push(vox[i]); });
  for (const { u, v, vox: l } of teile.values()) {
    if (l.length < 45) { const weg = l.map(i => nimmWeg(w, i)); ev.push({ t: 'bloecke', x: weg[0].x, y: weg[0].y, z: weg[0].z, weg, leise: true }); continue; }
    let x = 0, y = 999, z = 0; for (const i of l) { const o = ort(i); x += o[0]; y = Math.min(y, o[1]); z += o[2]; } const s = chance(w) < 0.5 ? -1 : 1; loese(w, l, { art: 'faellt', name: k.name, teil: k.teil, px: x / l.length + 0.5, py: y, pz: z / l.length + 0.5, dx: ux * s, dz: uz * s, om: 0.04 + chance(w) * 0.16, warte: Math.abs(u) * 0.09 + v * 0.12 + chance(w) * 0.06, stueck: true }, ev);
  }
}
function loese(w, vox, k, ev) {            // Blöcke werden ein eigener Körper
  if (w.teile[k.teil]?.art === 'bruecke' && !k.stueck) return zerlege(w, vox, k, ev);
  k.fass = []; for (const id of new Set(vox.map(i => w.s[i]))) if (id) { const q = w.sonder[id]; if (q.da && q.art === 'pulver') k.fass.push([q.x, q.y, q.z]); q.da = false; }
  k.vox = vox.map(i => { const [x, y, z] = ort(i); return [x, y, z, w.m[i], versatz(w, i)]; }); for (const i of vox) nimmWeg(w, i);
  Object.assign(k, { th: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, stoss: 0, pause: 0, brueche: 0, id: w.kid = (w.kid || 0) + 1 }); fuelle(k); k.n0 = k.n; if (k.art === 'kippt') k.knick = [0.2 + chance(w) * 0.14, 0.5 + chance(w) * 0.2]; else umhaengen(k);
  for (const h of w.herzen) if (h.hp > 0 && !h.k) { const nah = um7(k.vox, h); if (nah > 25 && nah > um7(null, h, w)) h.k = k.id; }
  w.koerper.push(k); ev.push({ t: k.art, k });
}
function um7(vox, h, w) { let n = 0; if (w) feld(w, h.x, h.y, h.z, 7, 7, 7, (i, a, b, c) => { if (Math.hypot(a, b, c) < 7) n++; }); else for (const v of vox) if (Math.hypot(v[0] + 0.5 - h.x, v[1] + 0.5 - h.y, v[2] + 0.5 - h.z) < 7) n++; return n; }
function fuelle(k) {                       // Maße und Stichproben: probe = Seite, zu der es geht, kern = quer durch den Körper
  let unten = 999, oben = -999, sx = 0, sy = 0, sz = 0; for (const [x, y, z] of k.vox) { unten = Math.min(unten, y); oben = Math.max(oben, y); sx += x; sy += y; sz += z; } const n = k.vox.length;
  Object.assign(k, { n, unten, H: Math.max(1, oben + 1 - (k.frei ? unten : k.py)), sx: sx / n + 0.5, sy: sy / n + 0.5, sz: sz / n + 0.5 });
  const r = rng(k.id * 77 + n), auf = k.vox.map(v => [v, ((v[0] - k.sx) * k.dx + (v[2] - k.sz) * k.dz) + (k.art === 'faellt' ? -(v[1] - unten) : (v[1] - unten) * 0.15) + r() * 5]).sort((a, b) => b[1] - a[1]); k.probe = auf.slice(0, 700).filter(() => r() < 260 / Math.min(700, n)).map(a => a[0]); k.kern = k.vox.filter(() => r() < 130 / n);
}
function hebel(k) { const l = (k.sx - k.px) * k.dx + (k.sz - k.pz) * k.dz, b = k.sy - k.py, c = Math.cos(k.th), s = Math.sin(k.th); return [b * c - l * s, l * c + b * s]; }
function umhaengen(k) {                    // ab jetzt frei: dreht sich um den eigenen Schwerpunkt und behält seinen Schwung
  const [x, y, z] = lage(k, k.sx, k.sy, k.sz), [v, a] = hebel(k); k.vx += k.dx * k.om * v; k.vz += k.dz * k.om * v; k.vy -= k.om * a; k.px = k.sx; k.py = k.sy; k.pz = k.sz; k.x = x - k.sx; k.y = y - k.sy; k.z = z - k.sz; k.frei = true;
}
// Bricht einen Körper an einer schrägen, rauen Fuge entzwei; der obere Teil wird ein eigener Körper
function spalte(w, k, hoehe, ev) {
  const a = (chance(w) - 0.5) * 0.7, c = (chance(w) - 0.5) * 0.7, g = (x, z) => hoehe + clamp((x - k.sx) * a + (z - k.sz) * c, -4, 4) + (hash(x >> 1, z >> 1, k.id) - 0.5) * 3, oben = [], unten = []; for (const v of k.vox) (v[1] > g(v[0], v[2]) ? oben : unten).push(v);
  if (oben.length < 50 || unten.length < 50 || w.teile[k.teil]?.art === 'bruecke') return null; k.brueche++;
  const q = { ...k, art: 'kippt', vox: oben, id: ++w.kid, t: 0, stoss: k.stoss * 0.5, pause: 0.1, kind: true, knick: [], fass: k.fass.filter(f => f[1] > g(f[0], f[2])) }; k.fass = k.fass.filter(f => !q.fass.includes(f)); k.vox = unten;
  for (const h of w.herzen) if (h.k === k.id && um7(oben, h) > um7(unten, h)) h.k = q.id;
  fuelle(q); umhaengen(q); fuelle(k); if (k.frei) umhaengen(k); q.om *= 0.7 + chance(w) * 0.2; q.vx *= 0.92; q.vz *= 0.92; w.koerper.push(q); ev.push({ t: 'spaltet', k, kind: q }); return q;
}
// Was keine Verbindung zum Fels mehr hat, fällt
function lose(w, ev) {
  const N = w.m.length, da = w.puffer ||= new Uint8Array(N), q = w.liste ||= new Int32Array(N); da.fill(0); let a = 0, e = 0; const S = NX * NZ;
  const flute = () => { while (a < e) { const i = q[a++], x = i % NX, z = Math.floor(i / NX) % NZ; if (x > 0 && w.m[i - 1] && !da[i - 1]) { da[i - 1] = 1; q[e++] = i - 1; } if (x < NX - 1 && w.m[i + 1] && !da[i + 1]) { da[i + 1] = 1; q[e++] = i + 1; } if (z > 0 && w.m[i - NX] && !da[i - NX]) { da[i - NX] = 1; q[e++] = i - NX; } if (z < NZ - 1 && w.m[i + NX] && !da[i + NX]) { da[i + NX] = 1; q[e++] = i + NX; } if (i >= S && w.m[i - S] && !da[i - S]) { da[i - S] = 1; q[e++] = i - S; } if (i + S < N && w.m[i + S] && !da[i + S]) { da[i + S] = 1; q[e++] = i + S; } } };
  w.anker ||= (() => { const l = []; for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) { const g = Math.floor(boden(w, x + X0 + 0.5, z + Z0 + 0.5)); l.push(idx(x + X0, clamp(g, 0, NY - 1), z + Z0), idx(x + X0, clamp(g - 1, 0, NY - 1), z + Z0)); } return l; })();
  for (const i of w.anker) if (w.m[i] && !da[i]) { da[i] = 1; q[e++] = i; } flute();
  const neu = []; for (let i = 0; i < N; i++) if (w.m[i] && !da[i]) { const von = e; da[i] = 1; q[e++] = i; a = von; flute(); neu.push([...q.subarray(von, e)]); }
  for (const v of neu) {
    if (v.length < 60) { const weg = v.map(i => nimmWeg(w, i)); ev.push({ t: 'bloecke', x: weg[0].x, y: weg[0].y, z: weg[0].z, weg, leise: true }); continue; }
    let x = 0, y = 999, z = 0; const zahl = {}; for (const i of v) { const o = ort(i); x += o[0]; y = Math.min(y, o[1]); z += o[2]; zahl[w.p[i]] = (zahl[w.p[i]] || 0) + 1; }
    const t = +Object.keys(zahl).sort((p, q) => zahl[q] - zahl[p])[0], r = chance(w) * 6.283; loese(w, v, { art: 'faellt', name: w.teile[t].name, teil: t, px: x / v.length, py: y, pz: z / v.length, dx: Math.cos(r), dz: Math.sin(r), om: 0.15 }, ev);
  }
}

// ---- Fallende Körper ---------------------------------------------------------------
export function lage(k, x, y, z) {         // Drehung um die Fußkante, danach Verschiebung
  const c = Math.cos(k.th), s = Math.sin(k.th), a = x - k.px, b = y - k.py, d = z - k.pz, l = a * k.dx + d * k.dz, l2 = l * c + b * s, b2 = b * c - l * s;
  return [k.px + a + (l2 - l) * k.dx + k.x, k.py + b2 + k.y, k.pz + d + (l2 - l) * k.dz + k.z];
}
export const FASS = 8.2, FALL = 26, unruhig = w => w.koerper.length > 0 || w.zuender.length > 0;
const schwung = (k, x, y, z) => { const [a, b, c] = lage(k, k.px, k.py, k.pz), l = (x - a) * k.dx + (z - c) * k.dz; return [k.vx + k.dx * k.om * (y - b), k.vy - k.om * l, k.vz + k.dz * k.om * (y - b)]; };      // Geschwindigkeit eines Punktes am Körper
const brocken = (k, v) => { const [x, y, z] = lage(k, v[0] + 0.5, v[1] + 0.5, v[2] + 0.5), [vx, vy, vz] = schwung(k, x, y, z); return { x, y, z, vx, vy, vz, m: v[3] }; };
export function takt(w, dt) {
  const ev = []; if (!unruhig(w)) return ev;
  for (const z of [...w.zuender]) if ((z.t -= dt) <= 0) { w.zuender.splice(w.zuender.indexOf(z), 1); ev.push({ t: 'zuend', x: z.x, y: z.y, z: z.z, R: z.R, fass: z.fass, welle: z.welle }); spreng(w, z.x, z.y, z.z, z.R * WERT.grob(rang(w, 'grob')), ev, z.n || 2, true); w.faellig = true; w.uhr = 1; }
  for (const k of [...w.koerper]) {
    if (k.warte > 0) { k.warte -= dt; continue; }
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    if (!k.frei && k.th > 0.05 && k.n > 200) ev.push({ t: 'broeckelt', stuecke: Array.from({ length: 2 }, () => brocken(k, k.vox[Math.floor(chance(w) * k.n)])) });
    for (let i = 0; i < n; i++) {
      k.t += h; k.pause -= h;
      if (!k.frei) { k.om += 1.5 * FALL / k.H * Math.sin(k.th + 0.05) * h; if (k.th > 1.3) umhaengen(k); } else { k.vy -= FALL * h; k.x += k.vx * h; k.y += k.vy * h; k.z += k.vz * h; }
      k.th += k.om * h;
      if (!k.frei && k.knick.length && k.th > k.knick[0]) { k.knick.shift(); if (k.H > 10) spalte(w, k, k.py + k.H * (0.5 + chance(w) * 0.22), ev); }     // Der Schaft reißt im Kippen, oben bleibt es zurück
      if (i % 2) continue;
      let grund = 0; const treff = []; for (const v of k.probe) { if (!k.frei && v[1] - k.py < 4) continue; const [x, y, z] = lage(k, v[0] + 0.5, v[1] + 0.5, v[2] + 0.5); if (y < boden(w, x, z)) grund++; else if (fest(w, x, y, z)) treff.push([x, y, z, v]); }
      let tief = 0, zahl = 0; for (const v of k.kern) if (k.frei || v[1] - k.py >= 4) { zahl++; if (fest(w, ...lage(k, v[0] + 0.5, v[1] + 0.5, v[2] + 0.5))) tief++; }
      const steckt = tief / Math.max(12, zahl), anteil = treff.length / Math.max(1, k.probe.length); let hin = steckt > 0.16;
      if (treff.length && (k.pause <= 0 || hin)) {
        for (const p of treff) p[4] = Math.hypot(...schwung(k, p[0], p[1], p[2])); treff.sort((a, b) => b[4] - a[4]); const tv = treff[0][4], R = clamp(1.2 + tv * 0.085 * Math.sqrt(k.n / 700), hin ? 2.6 : 1.2, 6.5), stellen = [treff[0]];
        for (const p of treff) if (stellen.length < (hin ? 5 : 3) && stellen.every(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) > R * 1.5)) stellen.push(p);
        let weg = 0; stellen.forEach((p, j) => { weg += spreng(w, p[0], p[1], p[2], j ? R * 0.8 : R, ev, 2); }); if (R > 2 && weg) ev.push({ t: 'schlag', x: treff[0][0], y: treff[0][1], z: treff[0][2], R, v: tv }); if (weg > 25) w.faellig = true;
        const f = 1 - Math.min(0.65, 3 * weg / (k.n + 3 * weg)); k.om *= f; k.vx *= f; k.vy *= f; k.vz *= f; k.pause = 0.05; k.stoss += (R > 2.2 ? 1 : 0.25) * (1 + anteil * 3); if (k.stoss > 4 + Math.sqrt(k.n) / 6) hin = true;
        if (!hin && R > 2.2 && k.H > 12 && k.n > 250 && k.brueche < 3) {      // beschädigt sich auch selbst
          if (!k.frei) spalte(w, k, treff[0][3][1] - 3, ev); else if (Math.abs(Math.sin(k.th)) < 0.5 && anteil > 0.2) { const auf = Math.cos(k.th) > 0, q = spalte(w, k, auf ? k.unten + k.H * 0.35 : k.unten + k.H * 0.65, ev); if (q) { zerschelle(w, auf ? k : q, ev); if (auf) break; } } else spalte(w, k, treff[0][3][1], ev);
        } else if (!hin && R > 2.2 && anteil > 0.3) hin = true;
      }
      if (hin || (grund > k.probe.length * (k.art === 'kippt' ? 0.04 : 0.02) && (k.th > 0.5 || k.frei)) || k.y < -90 || k.t > 12) { zerschelle(w, k, ev); break; }
    }
  }
  w.uhr = (w.uhr || 0) + dt; if (!w.koerper.length || (w.faellig && w.uhr > 0.25)) { w.uhr = 0; w.faellig = false; statik(w, ev); }
  return ev;
}
function zerschelle(w, k, ev) {
  if (!w.koerper.includes(k)) return; w.koerper.splice(w.koerper.indexOf(k), 1); const stuecke = []; let schutt = 0;
  for (const f of k.fass) { const [x, y, z] = lage(k, ...f); w.zuender.push({ t: 0.05 + chance(w) * 0.2, x, y, z, R: FASS * 0.9, fass: true }); }
  for (const h of w.herzen) if (h.hp > 0) { if (h.k === k.id) heimatlos(w, h, ev, true, ...lage(k, h.x, h.y, h.z)); else if (!h.k && h.teil === k.teil && brocke(w, k) && gestuerzt(w, h.teil)) heimatlos(w, h, ev, true); }
  for (const v of k.vox) {
    const s = brocken(k, v), { x, y, z } = s; stuecke.push(s);
    if (chance(w) < 0.3) {                 // ein Teil bleibt als Schutthaufen liegen
      const a = Math.floor(x + (chance(w) - 0.5) * 7), c = Math.floor(z + (chance(w) - 0.5) * 7), g = Math.floor(boden(w, a + 0.5, c + 0.5)); if (!drin(a, g, c)) continue;
      let q = clamp(Math.floor(y), g, Y0 + NY - 2); while (q > g && !w.m[idx(a, q - 1, c)]) q--; while (q < Y0 + NY - 2 && w.m[idx(a, q, c)]) q++; if (q > y + 5) continue;
      const i = idx(a, q, c); w.m[i] = M.schutt; w.p[i] = 0; beruehrt(w, a, q, c); schutt++;
    }
  }
  ev.push({ t: 'zerschellt', k, stuecke, schutt });
}
// Panzerung: legt Eisenplatten bündig auf die Außenseiten. Fenster bleiben frei, Löcher bleiben Löcher.
// nur = Bauteil, nach = Stellung, zu der die Fläche zeigen soll, max = so viele höchstens
export function panzere(w, { arten = ['turm', 'mauer'], nur = 0, anteil = 1, nach = null, max = Infinity, hp = 3 } = {}) {
  const l = [], neu = [], mauer = k => k === M.stein || k === M.hell || k === M.prunk;
  for (let y = Y0 + 1; y < Y0 + NY - 2; y += 3) for (let z = Z0 + 1; z < Z0 + NZ - 1; z++) for (let x = X0 + 1; x < X0 + NX - 1; x++) {
    const i = idx(x, y, z), id = w.p[i]; if (!id || nur && id !== nur || !mauer(w.m[i]) || w.s[i] || !arten.includes(w.teile[id].art)) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if ((((dx ? z : x) % 3) + 3) % 3 !== 1 || w.m[idx(x + dx, y, z + dz)] || nach && dx * (nach.x - x) + dz * (nach.z - z) <= 0 || hash(x + dx * 7, y, z + dz * 7) > anteil || boden(w, x + dx * 2, z + dz * 2) > y - 1) continue;
      const vox = []; let vorn = 0, ok = true; for (let a = -1; a < 2 && ok; a++) for (let h = -1; h < 2 && ok; h++) for (let t = 0; t < 2; t++) { const X = x - dx * t + (dx ? 0 : a), Z = z - dz * t + (dx ? a : 0), Y = y + h; if (!drin(X, Y, Z)) continue; const j = idx(X, Y, Z), k = w.m[j]; if (!t && (k === M.licht || k === M.dunkel || w.s[j])) { ok = false; break; } if (mauer(k) && w.p[j] === id && !w.s[j]) { vox.push(j); if (!t) vorn++; } }
      if (ok && vorn > 6) l.push([hash(x, y, z + 31), id, vox]);
    }
  }
  l.sort((a, b) => a[0] - b[0]); for (const [, id, vox] of l) {
    if (neu.length >= max) break; if (vox.some(j => w.s[j])) continue; const q = { id: w.sonder.length, art: 'platte', teil: id, hp, da: true, vox, x: 0, y: 0, z: 0, x0: 999, y0: 999, z0: 999 }, n = vox.length;
    for (const j of vox) { const [x, y, z] = ort(j); w.m[j] = M.platte; w.s[j] = q.id; beruehrt(w, x, y, z); q.x += (x + 0.5) / n; q.y += (y + 0.5) / n; q.z += (z + 0.5) / n; q.x0 = Math.min(q.x0, x); q.y0 = Math.min(q.y0, y); q.z0 = Math.min(q.z0, z); } w.sonder.push(q); neu.push(q);
  }
  return neu;
}
// Während eines Lagerwechsels mauert die Besatzung Breschen zu, solange das Bauteil noch steht
const FLICK = new Set([M.stein, M.hell, M.dach, M.holz, M.licht, M.dunkel, M.prunk, M.quader, M.platte, M.schluss, M.eisen]);
// Wie viele Steine ein Marsch kostet: höchstens ein Siebtel des Schadens und nie mehr als 40, also etwa ein Einschussloch
export function nachbau(w, kosten) { let fehlt = 0; for (let i = 0; i < w.m.length; i++) if (!w.m[i] && FLICK.has(w.ur[i])) fehlt++; return Math.round(Math.min(40, kosten * 0.2, fehlt / 7) * WERT.graeber(rang(w, 'graeber'))); }
// von = alte Stellung: Zuerst schließt die Besatzung, was von dort offen zu sehen ist
export function flicke(w, n, von = null) {
  const sicht = i => { const [x, y, z] = ort(i), l = Math.hypot(von.x - x, von.z - z) || 1, h = (boden(w, von.x, von.z) + 14 - y) / l; for (let t = 1.5; t < Math.min(l, 90); t++) if (fest(w, x + 0.5 + (von.x - x) / l * t, y + 0.5 + h * t, z + 0.5 + (von.z - z) / l * t)) return 1; return 0; };
  const offen = w.verstecke.filter(v => v.offen);      // einmal geöffnete Kammern bleiben offen
  w.geflickt = []; let da = 0; for (let r = 0; r < 6 && da < n; r++) { const l = []; for (let i = 0; i < w.m.length; i++) if (!w.m[i] && FLICK.has(w.ur[i])) { const [x, y, z] = ort(i); if (!offen.some(v => Math.hypot(v.x - x, v.y - y, v.z - z) < 11) && fest(w, x, y - 1, z) && w.m[idx(x, y - 1, z)] !== M.schutt && (fest(w, x + 1, y, z) || fest(w, x - 1, y, z) || fest(w, x, y, z + 1) || fest(w, x, y, z - 1))) l.push(i); } if (!l.length) break; if (von) { const s = new Map(l.map(i => [i, sicht(i)])); l.sort((a, b) => s.get(a) - s.get(b) || a - b); } for (const i of l) { if (da >= n) break; w.m[i] = [M.dach, M.holz, M.hell].includes(w.ur[i]) ? w.ur[i] : M.stein; w.p[i] = w.urp[i]; const [x, y, z] = ort(i); beruehrt(w, x, y, z); w.geflickt.push(i); da++; } }
  return da;      // w.geflickt: welche Steine neu sind, für die Anzeige
}

// ---- Kanone und Kugel ------------------------------------------------------------------
export const SCHWER = 18, ROHR = 5, ACHSE = 2.3;
export const richtung = (yaw, pitch) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];     // yaw 0 blickt nach Norden
export const tempo = (kraft, art = 'kugel') => (art === 'lanze' ? 170 : art === 'kraehe' ? 38 + 14 * kraft : (52 + 46 * kraft) * GESCHOSSE[art].tempo);
export function muendung(s, yaw, pitch, l = ROHR) { const d = richtung(yaw, pitch); return [s.x + d[0] * l, s.y + ACHSE + d[1] * l, s.z + d[2] * l]; }
export function schuss(s, yaw, pitch, kraft, art = 'kugel') { const [x, y, z] = muendung(s, yaw, pitch), d = richtung(yaw, pitch), v = tempo(kraft, art); return { x, y, z, vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, kraft, art, yaw, pitch, t: 0, fertig: false }; }
export function salve(w, s, yaw, pitch, kraft, art) { const pr = WERT.prisma(rang(w, 'prisma')); return (art === 'lanze' && pr ? [0, -0.045, 0.045] : [0]).map(d => { const b = schuss(s, yaw + d, pitch, kraft, art); if (art === 'kraehe') b.luft = WERT.kraehe(max1(w, 'kraehe')) + 2 * kraft + WERT.leicht(rang(w, 'leicht')); if (art === 'lanze') b.tief = (10 + 22 * kraft) * WERT.lanze(max1(w, 'lanze')) * (d ? pr : 1); return b; }); }
const gerade = b => b.art === 'lanze' || (b.art === 'kraehe' && b.t < b.luft);
// Kreistor: Fliegt die Kugel durch die Ebene des Tors, zählt, wie weit weg von der Mitte. v = Ort vor dem Schritt
function durchKreis(k, v, b) { if (!k || (v[2] - k.z) * (b.z - k.z) > 0 || v[2] === b.z) return null; const t = (k.z - v[2]) / (b.z - v[2]), x = mix(v[0], b.x, t), y = mix(v[1], b.y, t); return { x, y, z: k.z, drin: Math.hypot(x - k.x, y - k.y) < k.r }; }
// Einschlagpunkt für das Visier: ohne Wind, außer mit Sternenauge. → x, y, z, trifft etwas, trifft Mauerwerk (oder den Kreis)
export function vorschau(w, s, yaw, pitch, kraft, art) {
  const b = schuss(s, yaw, pitch, kraft, art), flach = art === 'lanze' || art === 'kraehe', h = 0.9 / tempo(kraft, art), wind = WERT.auge(rang(w, 'auge'));
  while (b.t < 7) { const wq = windBei(w, b.y), wi = flach ? { x: 0, z: 0 } : { x: wq.x * wind, z: wq.z * wind }, g = flach ? 0 : SCHWER, v = [b.x, b.y, b.z]; b.t += h; b.x += b.vx * h + wi.x * WIND * h * h / 2; b.y += b.vy * h - g * h * h / 2; b.z += b.vz * h + wi.z * WIND * h * h / 2; b.vx += wi.x * WIND * h; b.vz += wi.z * WIND * h; b.vy -= g * h; const kr = durchKreis(w.kreis, v, b); if (kr?.drin) return [kr.x, kr.y, kr.z, true, true]; const bau = fest(w, b.x, b.y, b.z); if (bau || b.y < flaeche(w, b.x, b.z)) return [b.x, b.y, b.z, true, bau]; if (Math.hypot(b.x, b.z) > 230 && b.t > 1) break; }
  return [b.x, b.y, b.z, false, false];
}
const amHerz = (w, b) => w.herzen.some(q => q.hp > 0 && !q.k && q.salve !== w.schuss && Math.hypot(q.x - b.x, q.y - b.y, q.z - b.z) < 2.4);
export function flug(w, b, dt, ev) {
  const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
  for (let i = 0; i < n && !b.fertig; i++) {
    const davor = w.kreis && [b.x, b.y, b.z]; b.t += h; if (gerade(b)) { if (b.art === 'kraehe') { const d = richtung(b.yaw, b.pitch), v = tempo(b.kraft, 'kraehe'); [b.vx, b.vy, b.vz] = d.map(q => q * v); } b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; }
    else if (b.bohrt) { b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; }
    else { const wi = windBei(w, b.y), ax = wi.x * WIND, az = wi.z * WIND; b.x += b.vx * h + ax * h * h / 2; b.y += b.vy * h - SCHWER * h * h / 2; b.z += b.vz * h + az * h * h / 2; b.vx += ax * h; b.vz += az * h; b.vy -= SCHWER * h; }
    if (davor) { const k = durchKreis(w.kreis, davor, b); if (k) { w.kreis.wo = [k.x, k.y]; if (k.drin && !w.kreis.durch) { w.kreis.durch = true; ev.push({ t: 'kreis', x: k.x, y: k.y, z: k.z }); } } }
    const v = Math.hypot(b.vx, b.vy, b.vz), u = [b.vx / v, b.vy / v, b.vz / v], [x, y, z] = [b.x, b.y, b.z], grob = WERT.grob(rang(w, 'grob')), R = (1.7 + 1.05 * b.kraft) * grob, treffer = R => { w.einschlag = [x, y, z]; ev.push({ t: 'treffer', x, y, z, R, kraft: b.kraft, art: b.art }); };
    if (b.bohrt) {                         // Bohrer im Gestein
      b.bohrt -= v * h; b.weg = (b.weg || 0) + v * h; if (b.weg > 1) { b.weg = 0; spreng(w, x, y, z, 1.35, ev, 1, true, true); } if (b.bohrt <= 0) { b.fertig = true; const r = (3 + 1.2 * b.kraft) * grob; treffer(r); spreng(w, x, y, z, r, ev, 1, true); statik(w, ev); } continue;
    }
    if (fest(w, x, y, z) || amHerz(w, b)) { if (w.kreis && !w.kreis.wo) w.kreis.wo = [x, y];
      { const id = drin(Math.floor(x), Math.floor(y), Math.floor(z)) && w.p[idx(Math.floor(x), Math.floor(y), Math.floor(z))]; if (id) w.zuletzt = id; }
      const q = drin(Math.floor(x), Math.floor(y), Math.floor(z)) ? w.sonder[w.s[idx(Math.floor(x), Math.floor(y), Math.floor(z))]] : null, durch = b.art === 'bombe' || b.art === 'lanze' || b.art === 'bohrer';
      if (q?.art === 'platte' && !durch) { b.x -= u[0] * 0.8; b.y -= u[1] * 0.8; b.z -= u[2] * 0.8; ev.push({ t: 'abprall', x, y, z }); if (!durch) for (const o of w.sonder) if (o?.da && o !== q && o.art === 'platte' && Math.hypot(o.x - x, o.y - y, o.z - z) < 4.6) schlage(w, o, 1, ev, o.x, o.y, o.z);      /* verbeult die Nachbarn mit */ schlage(w, q, zufall(w) < WERT.stahl(rang(w, 'stahl')) ? 2 : 1, ev, x, y, z); if (b.art !== 'kugel' && b.art !== 'kette') { b.fertig = true; continue; } const nx = Math.abs(x - q.x), nz = Math.abs(z - q.z), ny = Math.abs(y - q.y); if (ny > nx && ny > nz) b.vy *= -1; else if (nx > nz) b.vx *= -1; else b.vz *= -1; b.vx *= 0.35; b.vy = b.vy * 0.35 + 5; b.vz *= 0.35; b.art = 'kugel'; b.kraft *= 0.3; if ((b.prall = (b.prall || 0) + 1) > 3) { b.fertig = true; statik(w, ev); } continue; }
      if (b.art === 'lanze') { if (!b.drin) { b.drin = true; treffer(1.6); } b.tief -= v * h; b.weg = (b.weg || 0) + v * h; if (b.weg > 1.1) { b.weg = 0; spreng(w, x, y, z, 1.7 * grob, ev, 1, true, true); } if (b.tief <= 0) { b.fertig = true; statik(w, ev); } continue; }
      if (b.art === 'bohrer') { b.bohrt = (4 + 5 * b.kraft) * WERT.bohrer(max1(w, 'bohrer')) + WERT.werk(rang(w, 'werk')); b.vx = u[0] * 16; b.vy = u[1] * 16; b.vz = u[2] * 16; ev.push({ t: 'bohrt', x, y, z }); continue; }
      b.fertig = true;
      if (b.art === 'kette') { const l = Math.hypot(u[0], u[2]) || 1, g = WERT.kette(max1(w, 'kette')) * WERT.lang(rang(w, 'lang')); treffer(R); saege(w, x, y, z, u[0] / l, u[2] / l, (2.7 + 1.5 * b.kraft) * g, (0.8 + 0.75 * b.kraft) * g, ev); }
      else if (b.art === 'ranke') { treffer(1.4); spreng(w, x, y, z, 1.5, ev); const id = naechstes(w, x, y, z), l = Math.hypot(u[0], u[2]) || 1; if (id) { ranke(w, w.teile[id], x, Math.max(y, w.teile[id].y0 + 4), z, -u[0] / l, -u[2] / l); ev.push({ t: 'wurzelt', name: w.teile[id].name, x, y, z }); } }
      else if (b.art === 'bombe') { const r = R * WERT.bombe(max1(w, 'bombe')); treffer(r); spreng(w, x + u[0], y + u[1], z + u[2], r, ev, 1, true); spreng(w, x + u[0] * r, y + u[1] * r, z + u[2] * r, r * 0.8, ev, 1, true); if (rang(w, 'brand')) w.zuender.push({ t: 0.45, x: x + u[0] * 3, y: y + u[1] * 3, z: z + u[2] * 3, R: WERT.brand(rang(w, 'brand')), n: 1 }); }
      else { const r = R * (b.art === 'kraehe' ? 1.15 : WERT.schwer(rang(w, 'schwer')) * WERT.guss(w.guss || 0)), l = 2.2 + 2.2 * b.kraft, hart = rang(w, 'schwer') > 2 && b.art === 'kugel'; treffer(r); if (hart) feld(w, x, y, z, 3, 3, 3, i => { const q = w.sonder[w.s[i]]; if (q?.art === 'quader') q.hp = 1; }); spreng(w, x + u[0], y + u[1], z + u[2], r, ev); spreng(w, x + u[0] * l, y + u[1] * l, z + u[2] * l, r * 0.7, ev); }
      statik(w, ev);
    } else if (y < flaeche(w, x, z)) { b.fertig = true; ev.push({ t: y > boden(w, x, z) ? 'platsch' : 'boden', x, y: flaeche(w, x, z), z }); if (b.drin) statik(w, ev); } else if (b.t > 14 || Math.hypot(x, z) > 330) { b.fertig = true; if (b.drin) statik(w, ev); else ev.push({ t: 'vorbei' }); }
  }
}
const naechstes = (w, x, y, z) => { let b = 0, d = 99; feld(w, x, y, z, 4, 4, 4, (i, q, r, s) => { const l = Math.hypot(q, r, s); if (w.p[i] && l < d) { d = l; b = w.p[i]; } }); return b; };
// Richtung für einen Treffer bei Ladung kraft (für Tests); hoch = Steilschuss
export function ziele(w, s, x, y, z, kraft, hoch = false) {
  let yaw = Math.atan2(x - s.x, -(z - s.z)), pitch = hoch ? 1 : 0.2; const D = Math.hypot(x - s.x, z - s.z);
  for (let i = 0; i < 40; i++) {
    const b = schuss(s, yaw, pitch, kraft), h = 1 / 120; while (Math.hypot(b.x - s.x, b.z - s.z) < D && b.t < 14) { const wi = windBei(w, b.y); b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.vx += wi.x * WIND * h; b.vz += wi.z * WIND * h; b.vy -= SCHWER * h; b.t += h; }
    const q = Math.atan2(x - s.x, -(z - s.z)) - Math.atan2(b.x - s.x, -(b.z - s.z)); yaw += Math.atan2(Math.sin(q), Math.cos(q)) * 0.9; pitch = clamp(pitch + (hoch ? -1 : 1) * (y - b.y) / D * 0.6, -0.4, 1.3);
  }
  return { yaw, pitch };
}
