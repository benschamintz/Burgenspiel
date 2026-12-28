// Weltkern ohne Grafik: Gelände, Burg aus Blöcken, Statik, fallende Türme, Flugbahn. Einheit = 1 Mauerblock.
// x nach Osten, y nach oben, z nach Süden.
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hash = (x, y, z = 0) => { let n = (x * 374761393 + y * 668265263 + z * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const stufe = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- Gelände ------------------------------------------------------------
export const FELD = 3, NF = 161, RAND = FELD * (NF - 1) / 2;      // Höhenraster: 161 × 161 Punkte, 3 Blöcke Abstand
function rauschen(seed) {
  const v = (x, z) => { const X = Math.floor(x), Z = Math.floor(z), u = x - X, w = z - Z, a = u * u * (3 - 2 * u), b = w * w * (3 - 2 * w); return mix(mix(hash(X, Z, seed), hash(X + 1, Z, seed), a), mix(hash(X, Z + 1, seed), hash(X + 1, Z + 1, seed), a), b); };
  return (x, z, n = 4) => { let s = 0, k = 0.5; for (let i = 0; i < n; i++) { s += v(x, z) * k; x = x * 2.03 + 17; z = z * 2.03 + 5; k *= 0.5; } return s / (1 - 0.5 ** n); };
}
// Bergsporn mit drei Höfen übereinander, ringsum Tal, Terrassen und Randgebirge, im Westen der Brückenkopf
export const HOF = [36, 45, 52];
const sporn = (x, z, r) => Math.hypot(x / 52, z / 42) + (r(x * 0.06 + 9, z * 0.06) - 0.5) * 0.16;
// Aussichtspunkte: Winkel (0 = Norden, im Uhrzeigersinn), Abstand, Höhe
export const PLAETZE = [
  { name: 'Südwiese', a: 176, d: 128, y: 16 }, { name: 'Räuberkanzel', a: 137, d: 141, y: 41 }, { name: 'Ostgrund', a: 96, d: 120, y: 12 }, { name: 'Falkenjoch', a: 62, d: 150, y: 62 },
  { name: 'Nordkar', a: 14, d: 132, y: 24 }, { name: 'Wolfsstein', a: 332, d: 148, y: 54 }, { name: 'Brückenkopf', a: 271, d: 122, y: 37 }, { name: 'Galgenhöhe', a: 222, d: 146, y: 48 },
];
const um = (a, d) => [Math.sin(a * Math.PI / 180) * d, -Math.cos(a * Math.PI / 180) * d];
export const START = um(176, 128);
function wege(h, r) {
  const roh = (x, z) => h[clamp(Math.round((z + RAND) / FELD), 0, NF - 1) * NF + clamp(Math.round((x + RAND) / FELD), 0, NF - 1)], strich = [], plan = [];
  const ring = a => 99 + Math.sin(a * 0.052) * 6 + Math.sin(a * 0.123 + 1) * 4; let g = [];
  for (let a = 0; a < 360; a += 2) g.push([...um(a, ring(a)), 0]);
  for (const p of g) p[2] = clamp(roh(p[0], p[1]), 7, 24);
  for (let i = 0; i < 60; i++) g = g.map((p, k) => [p[0], p[1], (g[(k + 179) % 180][2] + p[2] * 2 + g[(k + 1) % 180][2]) / 4]);
  for (const p of g) strich.push([...p, 4.2]);
  for (const o of PLAETZE) {                // Serpentine vom Ring hinauf, nie steiler als etwa 1:3
    const hoch = o.y - g[Math.round(o.a / 2) % 180][2], bogen = Math.max(0, (Math.abs(hoch) * 2.7 - (o.d - 99)) / 100) * 57.3 / 1.1, sinn = o.a % 2 ? 1 : -1, von = g[Math.round((o.a + sinn * bogen + 360) / 2) % 180][2], n = 60;
    for (let i = 0; i <= n; i++) { const t = i / n, a = o.a + sinn * bogen * (1 - t); strich.push([...um(a, mix(ring((a + 360) % 360), o.d, stufe(0, 1, t))), mix(von, o.y, t), 3.4]); }
    plan.push([...um(o.a, o.d), o.y, 13]);
  }
  const neu = h.slice(), pfad = new Uint8Array(NF * NF);
  for (let j = 0; j < NF; j++) for (let i = 0; i < NF; i++) {
    const x = i * FELD - RAND, z = j * FELD - RAND, k = j * NF + i; if (Math.hypot(x, z) > 190) continue; let W = 0, Y = 0, nah = 0;
    for (const [px, pz, y, br] of strich) { const d = Math.hypot(x - px, z - pz); if (d > br * 3.4) continue; const w = stufe(br * 3.4, br, d) ** 2; W += w * w * w + 1e-9; Y += (w * w * w + 1e-9) * y; nah = Math.max(nah, w); if (d < 3) pfad[k] = 1; }
    let q = h[k]; const D = Math.hypot(x, z), A = Math.atan2(x, -z) * 57.2958;
    for (const o of PLAETZE) if (D > 58 && D < o.d + 14) { const da = Math.abs(((A - o.a) % 360 + 540) % 360 - 180), m = stufe(32, 17, da) * stufe(o.d + 14, o.d + 4, D), hoch = o.y - 3 + r(x * 0.05, z * 0.05) * 3 - Math.max(0, o.d - D) * 0.03; if (q > hoch) q = mix(q, hoch, m); }      // freier Blick vom Platz zur Burg
    neu[k] = nah ? mix(q, Y / W, nah) : q;
    for (const [px, pz, y, br] of plan) { const d = Math.hypot(x - px, z - pz) + (r(x * 0.1, z * 0.1) - 0.5) * 7; if (d < br * 2) neu[k] = mix(neu[k], y, stufe(br * 2, br, d)); }
  }
  return { h: neu, pfad };
}
function gelaende(seed) {
  const r = rauschen(seed), h = new Float32Array(NF * NF);
  for (let j = 0; j < NF; j++) for (let i = 0; i < NF; i++) {
    const x = i * FELD - RAND, z = j * FELD - RAND, d = Math.hypot(x, z), grat = 1 - Math.abs(r(x * 0.013 + 40, z * 0.013 + 7) * 2 - 1);
    let y = 5 + r(x * 0.02, z * 0.02) * 12 + stufe(70, 125, d) * (6 + grat ** 2 * 34) * (0.45 + r(x * 0.009 + 3, z * 0.009) * 1.1);
    const S = 8, q = y / S, f = q - Math.floor(q), steil = 0.12 + r(x * 0.03 + 70, z * 0.03) * 0.75;    // Terrassen, dazwischen Wände oder Rampen
    y = S * (Math.floor(q) + stufe(0.5 - steil * 0.5, 0.5 + steil * 0.5, f)) + r(x * 0.12, z * 0.12, 2) * 1.6;
    y += Math.max(0, d - 172) ** 1.15 * (0.5 + r(x * 0.02 + 8, z * 0.02 + 30) * 0.9) + stufe(172, 200, d) * r(x * 0.06, z * 0.06) * 18;
    const e = sporn(x, z, r);
    y = mix(y, HOF[0], stufe(1.3, 1.02, e) * (0.92 + 0.08 * stufe(1.1, 1, e)));
    if (e < 1.02) y = HOF[0];
    y = Math.max(y, mix(HOF[0], HOF[1], stufe(1.12, 1, Math.hypot((x - 5) / 27, (z + 4) / 23)))) * (e < 1.02 ? 1 : 0) + y * (e < 1.02 ? 0 : 1);
    if (e < 1.02) y = Math.max(y, mix(HOF[1], HOF[2], stufe(1.15, 1, Math.max(Math.abs(x - 14), Math.abs(z + 8)) / 11)));
    h[j * NF + i] = y;
  }
  return wege(h, r);
}
export function boden(w, x, z) {
  const u = clamp((x + RAND) / FELD, 0, NF - 1.001), v = clamp((z + RAND) / FELD, 0, NF - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = w.h, k = j * NF + i;
  return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + NF] * (1 - a) + h[k + NF + 1] * a) * b;
}

// ---- Blockraster der Burg ------------------------------------------------
export const X0 = -108, Y0 = 0, Z0 = -52, NX = 164, NY = 144, NZ = 104, CH = 16;
export const idx = (x, y, z) => ((y - Y0) * NZ + (z - Z0)) * NX + (x - X0);
export const drin = (x, y, z) => x >= X0 && y >= Y0 && z >= Z0 && x < X0 + NX && y < Y0 + NY && z < Z0 + NZ;
export const ort = i => [i % NX + X0, Math.floor(i / (NX * NZ)) + Y0, Math.floor(i / NX) % NZ + Z0];
export const M = { luft: 0, stein: 1, dach: 2, licht: 3, holz: 4, eisen: 5, schutt: 6, herz: 7, dunkel: 8, hell: 9 };
export const fest = (w, x, y, z) => { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); return drin(x, y, z) && w.m[idx(x, y, z)] > 0; };

function bauer(w) {
  const { m, p } = w; let teil = 0;
  const b = {
    teil(name, art, soll = 0.3) { w.teile.push({ id: w.teile.length, name, art, soll }); return teil = w.teile.length - 1; },
    nimm(id) { teil = id; },
    set(x, y, z, k) { if (!drin(x, y, z)) return; const i = idx(x, y, z); m[i] = k; p[i] = k ? teil : 0; },
    get: (x, y, z) => (drin(x, y, z) ? m[idx(x, y, z)] : 0),
    // Fundament bis in den Fels
    sockel(x, z, y) { for (let q = y - 1, g = boden(w, x + 0.5, z + 0.5) - 2; q >= g; q--) if (!b.get(x, q, z)) b.set(x, q, z, M.stein); },
  };
  // Turm, rund oder eckig, mit Geschossdecken, Gesimsen, Wehrgang, Laterne und Spitzhelm
  b.turm = (name, cx, cz, r, y0, h, { eckig = false, helm = 16, dick = 2, fenster = 6, soll = 0.3, dach = M.dach, stein = M.stein, herz = -1, dreh = 0 } = {}) => {
    const id = b.teil(name, 'turm', soll), R = Math.ceil(r + 3), d = (x, z) => { const a = x + 0.5 - cx, c = z + 0.5 - cz; return eckig ? Math.max(Math.abs(a), Math.abs(c)) : Math.hypot(a, c); };
    for (let x = Math.floor(cx - R); x <= cx + R; x++) for (let z = Math.floor(cz - R); z <= cz + R; z++) {
      const q = d(x, z), a = Math.atan2(z + 0.5 - cz, x + 0.5 - cx); if (q > R) continue;
      if (q < r + 0.2) b.sockel(x, z, y0);
      for (let y = 0; y < h; y++) {
        const g = y % 8, weit = r + (y < 5 ? (5 - y) * 0.32 : g === 7 ? 0.7 : 0) + (y > h - 4 ? 0.6 + (y - h + 4) * 0.35 : 0);
        if (q >= weit) continue;
        if (q > r - dick || g === 7 || y === h - 1 || y === 0) {
          let k = g === 7 ? M.hell : stein;
          const s = eckig ? Math.abs(((Math.abs(x + 0.5 - cx) > Math.abs(z + 0.5 - cz) ? z + 0.5 - cz : x + 0.5 - cx) + 60) % 6 - 3) : Math.abs(((a + dreh + 6.2832) / 6.2832 * fenster) % 1 - 0.5) * 6.2832 / fenster * r;
          if (q > r - 1.2 && q < r + 0.6 && y > 5 && y < h - 5 && g >= 2 && g <= 5 && s < (g === 5 ? 0.6 : 1.1)) { const st = Math.floor(y / 8); k = st === herz ? M.herz : hash(Math.round(cx) + st, Math.floor((a + 4) * fenster / 6.2832), 5) < 0.55 ? M.licht : M.dunkel; }
          b.set(x, y0 + y, z, k);
        }
      }
      if (q < r + 1.7 && q > r + 0.3) for (let y = 0; y < 4; y++) { const u = eckig ? (x + z & 3) < 2 : Math.floor((a + 3.1416) * r / 1.7) & 1; if (y < 2 || u) b.set(x, y0 + h + y, z, stein); }   // Zinnen
      if (helm) {
        for (let y = 0; y < 6; y++) if (q < r - 0.4 && q > r - 2.2) b.set(x, y0 + h + y, z, y > 0 && y < 5 && (eckig ? (x + z & 3) : Math.floor((a + 3.1416) * r / 1.6) & 1) ? M.licht : stein);
        for (let y = 0; y < helm; y++) { const c = (r + 0.9) * (1 - y / helm) ** 1.35; if (q < c && (q > c - 1.9 || y === 0)) b.set(x, y0 + h + 6 + y, z, dach); }
      }
    }
    if (helm) { for (let y = -5; y < 5; y++) b.set(Math.floor(cx), y0 + h + 5 + helm + y, Math.floor(cz), M.eisen); w.fahnen.push({ x: cx, y: y0 + h + 10 + helm, z: cz, teil: id }); }
    return id;
  };
  // Mauer zwischen zwei Punkten, in Abschnitte geteilt, die einzeln fallen
  b.mauer = (ax, az, bx, bz, y0, h) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 9)), ux = (bx - ax) / L, uz = (bz - az) / L, ids = Array.from({ length: n }, () => b.teil('Mauer', 'mauer', 0.3));
    for (let x = Math.floor(Math.min(ax, bx) - 4); x <= Math.max(ax, bx) + 4; x++) for (let z = Math.floor(Math.min(az, bz) - 4); z <= Math.max(az, bz) + 4; z++) {
      const t = (x + 0.5 - ax) * ux + (z + 0.5 - az) * uz, s = Math.abs((x + 0.5 - ax) * -uz + (z + 0.5 - az) * ux); if (t < 0 || t > L) continue;
      b.nimm(ids[Math.min(n - 1, Math.floor(t / L * n))]); if (s < 1.8) b.sockel(x, z, y0);
      for (let y = 0; y < h + 3; y++) {
        const weit = y >= h - 2 ? 2.7 : t % 9 < 2 && y < h * 0.75 ? 1.8 + 1.7 * (1 - y / h) : 1.8; if (s >= weit) continue;
        if (y >= h && (s < 1.6 || (y > h && t % 3 > 1.6))) continue;
        b.set(x, y0 + y, z, y === h - 3 ? M.hell : s > 0.9 && t % 9 > 5 && t % 9 < 6.2 && y > h * 0.4 && y < h * 0.65 ? M.dunkel : M.stein);
      }
    }
  };
  // Halle mit hohen Fenstern, Strebepfeilern und Satteldach; die Joche fallen einzeln
  b.halle = (name, x0, z0, L, B, y0, h, { laengs = 'x', soll = 0.32, herz = -1 } = {}) => {
    const n = Math.max(1, Math.round(L / 9)), ids = Array.from({ length: n }, () => b.teil(name, 'halle', soll));
    for (let u = -2; u < L + 2; u++) for (let v = -2; v < B + 2; v++) {
      const [x, z] = laengs === 'x' ? [x0 + u, z0 + v] : [x0 + v, z0 + u], innen = u >= 0 && v >= 0 && u < L && v < B, joch = clamp(Math.floor(u / L * n), 0, n - 1); b.nimm(ids[joch]); if (innen) b.sockel(x, z, y0);
      const pfeiler = (u % 5 === 0 || u === L - 1) && u >= 0 && u < L, rand = Math.min(u, L - 1 - u, v, B - 1 - v);
      for (let y = 0; y < h; y++) {
        if (!innen) { if (pfeiler && (v < 0 || v >= B) && y < h * (v === -1 || v === B ? 0.85 : 0.55)) { b.sockel(x, z, y0); b.set(x, y0 + y, z, M.hell); } continue; }
        if (rand < 2 || y === 0 || y === 9) {
          const seite = Math.min(v, B - 1 - v) === 0, q = (u % 5 + 5) % 5, giebel = !seite && Math.min(u, L - 1 - u) === 0, c = Math.abs(v + 0.5 - B / 2); let k = y === h - 1 ? M.hell : M.stein;
          if (seite && q > 1 && q < 4 && y > 3 && y < h - 3) k = joch === herz ? M.herz : y === 9 ? M.stein : M.licht;
          if (giebel && c < 2.2 && y > 5 && y < h - 2) k = M.licht;
          b.set(x, y0 + y, z, k);
        }
      }
      const c = Math.abs(v + 0.5 - B / 2), dh = (B / 2 + 1 - c) * 1.5; if (u >= -1 && u <= L && v >= -1 && v <= B) for (let y = Math.max(0, Math.floor(dh - 3)); y < dh; y++) b.set(x, y0 + h + y, z, M.dach);
      if ((u === 0 || u === L - 1) && innen) for (let y = 0; y < dh - 2; y++) b.set(x, y0 + h + y, z, Math.hypot(c, y - 3) < 2 ? M.licht : M.stein);
      if (pfeiler && (v === -1 || v === B)) for (let y = Math.floor(h * 0.85); y < h + 4; y++) b.set(x, y0 + y, z, M.hell);
    }
    return ids;
  };
  // Steinerne Brücke auf Pfeilern über die Schlucht
  b.bruecke = (x0, x1, zm, y, abstand = 13) => {
    const n = Math.round((x1 - x0) / abstand), w0 = (x1 - x0) / n, ids = Array.from({ length: n + 1 }, () => b.teil('Brücke', 'bruecke', 0.32));
    for (let x = x0; x < x1; x++) for (let z = zm - 4; z < zm + 4; z++) {
      const i = Math.round((x + 0.5 - x0) / w0), d = Math.abs(x + 0.5 - x0 - i * w0), rand = z === zm - 4 || z === zm + 3; b.nimm(ids[i]);
      const g = Math.floor(boden(w, x + 0.5, z + 0.5)) - 2;
      for (let q = g; q < y; q++) { const auf = d < 2.4 || q > y - 2.5 - 9 * (1 - Math.sqrt(Math.max(0, 1 - clamp((w0 / 2 - d) / (w0 / 2 - 2.4), 0, 1) ** 2))); if (auf) b.set(x, q, z, q === y - 1 ? M.hell : M.stein); }
      if (rand) for (let q = 0; q < (x % 4 ? 1 : 2); q++) b.set(x, y + q, z, M.hell);
    }
  };
  return b;
}

// Bergsporn-Burg: äußerer Ring, Torhaus mit Brücke, Palas, Kapelle im Norden, Bergfried
function burg(w) {
  const b = bauer(w), [a, m, o] = HOF;
  const ring = [[-34, -21], [-13, -33], [15, -34], [37, -21], [44, 3], [31, 25], [6, 35], [-22, 30]];
  b.mauer(-46, -6, ...ring[0], a, 15); b.mauer(-46, 10, ...ring[7], a, 15);
  for (let i = 0; i < 7; i++) b.mauer(...ring[i], ...ring[i + 1], a, 15 + (i > 2 && i < 5 ? 3 : 0));
  b.bruecke(-106, -49, 2, a);
  // Oberhof
  b.mauer(-20, 14, -20, -20, m - 4, 14); b.mauer(8, 18, 27, 12, m - 4, 15); b.mauer(27, 12, 31, -12, m - 4, 15);
  b.halle('Palas', -20, 5, 27, 13, m, 19);
  const kap = b.halle('Kapelle', -18, -25, 20, 11, m - 3, 17);
  ring.forEach(([x, z], i) => b.turm(['Nordwestturm', 'Nordturm', 'Falkenturm', 'Nordostturm', 'Ostturm', 'Südostturm', 'Südturm', 'Südwestturm'][i], x, z, i % 3 === 1 ? 5.5 : 5, a, 25 + [0, 7, -1, 0, 9, 2, 6, 0][i], { helm: 15 + [0, 5, -3, 0, 6, 4, 2, 0][i], herz: i === 6 ? 2 : -1, dreh: i * 0.4 }));
  b.turm('Torturm', -46, -6, 5, a, 27, { helm: 13 }); b.turm('Torturm', -46, 10, 5, a, 27, { helm: 13 });
  const tor = b.teil('Torhaus', 'halle', 0.3);
  for (let x = -49; x < -42; x++) for (let z = -2; z < 6; z++) { b.sockel(x, z, a); for (let y = 0; y < 21; y++) { const c = Math.abs(z + 0.5 - 2), auf = y < 8 && Math.hypot(c, Math.max(0, y - 5)) < 3; if (auf) { if (x === -47) b.set(x, a + y, z, (z + y) % 2 ? M.eisen : M.luft); else if (x === -45) b.set(x, a + y, z, M.holz); else b.set(x, a + y, z, M.luft); } else if (y < 19 || (z & 1)) b.set(x, a + y, z, x === -49 && y > 11 && y < 16 && c < 2 ? M.licht : y === 18 ? M.hell : M.stein); } }
  b.turm('Kapellenturm', -18, -20, 4.5, m - 3, 36, { helm: 22, herz: 3, fenster: 5 });
  b.turm('Treppenturm', 9, 13, 4, m, 32, { helm: 18 });
  b.turm('Bergfried', 14, -8, 9, o, 47, { eckig: true, helm: 30, dick: 3, soll: 0.34, herz: 4 });
  for (const [x, z] of [[5, -17], [23, -17], [5, 1], [23, 1]]) b.turm('Erker', x, z, 3, o - 2, 53, { helm: 13, dick: 1.4, fenster: 4, soll: 0.26 });
  const h = (name, x, y, z, turm) => ({ name, x, y, z, hp: 3, teil: w.teile.findIndex(t => t.name === turm) });
  w.herzen.push(h('Südturm', 6, a + 20, 35, 'Südturm'), h('Kapellenturm', -18, m - 3 + 28, -20, 'Kapellenturm'), h('Bergfried', 14, o + 36, -8, 'Bergfried'));
}

export function neueWelt(seed = 7) {
  const gel = gelaende(seed), w = { seed, h: gel.h, pfad: gel.pfad, m: new Uint8Array(NX * NY * NZ), p: new Uint8Array(NX * NY * NZ), teile: [{ id: 0, name: '', art: '' }], herzen: [], fahnen: [], koerper: [], schmutz: new Set(), wund: new Set(), winde: [0, 0, 0, 0, 0], roll: seed * 7919 >>> 0 };
  burg(w); lose(w, []); w.koerper = []; w.wund.clear(); w.kid = 0; w.ur = w.m.slice(); w.urp = w.p.slice();
  for (const t of w.teile) Object.assign(t, { x0: 999, x1: -999, y0: 999, y1: -999, z0: 999, z1: -999, n: 0, da: true });
  for (let i = 0; i < w.m.length; i++) if (w.m[i]) { const t = w.teile[w.p[i]], [x, y, z] = ort(i); t.x0 = Math.min(t.x0, x); t.x1 = Math.max(t.x1, x); t.y0 = Math.min(t.y0, y); t.y1 = Math.max(t.y1, y); t.z0 = Math.min(t.z0, z); t.z1 = Math.max(t.z1, z); t.n++; }
  for (const t of w.teile) if (t.id) { let N = 0, X = 0, Z = 0; const s = schichten(w, t); t.voll = s.map(q => q.n); t.mx = []; t.mz = []; for (let i = s.length - 1; i >= 0; i--) { const q = s[i]; t.mx[i] = N && q.n ? X / N - q.sx / q.n : 0; t.mz[i] = N && q.n ? Z / N - q.sz / q.n : 0; N += q.n; X += q.sx; Z += q.sz; } }
  w.anfang = w.m.reduce((n, k) => n + (k > 0), 0);
  neuerWind(w); w.weg = wegenetz(w);
  const zuFuss = reichweite(w, ...START, 9999); for (let k = 0; k < w.weg.length; k++) if (zuFuss[k] === Infinity) w.weg[k] = 0;     // Unerreichbares gar nicht erst anbieten
  return w;
}
export const chance = w => { w.roll = (w.roll + 0x9e3779b9) >>> 0; return rng(w.roll)(); };
export const stehtNoch = w => { let n = 0; for (let i = 0; i < w.m.length; i++) if (w.m[i] && w.m[i] !== M.schutt) n++; return n / w.anfang; };

// ---- Wind ----------------------------------------------------------------
export const SCHICHT = 28, WIND = 15;
export function neuerWind(w) { const a = chance(w) * 6.283, s = 0.3 + chance(w) * 0.6; w.winde = w.winde.map((_, i) => { const d = a + (i - 1) * (chance(w) - 0.5) * 2.6, k = Math.min(1, s * (0.5 + i * 0.22)); return { x: Math.cos(d) * k, z: Math.sin(d) * k }; }); }
export function windBei(w, y) { const k = clamp(y / SCHICHT, 0, w.winde.length - 1), i = Math.min(w.winde.length - 2, Math.floor(k)), a = w.winde[i], b = w.winde[i + 1]; return { x: mix(a.x, b.x, k - i), z: mix(a.z, b.z, k - i) }; }

// ---- Wege und Stellungen ---------------------------------------------------
export const punkt = (i, j) => [i * FELD - RAND, j * FELD - RAND];
export const knotenBei = (x, z) => clamp(Math.round((z + RAND) / FELD), 0, NF - 1) * NF + clamp(Math.round((x + RAND) / FELD), 0, NF - 1);
function wegenetz(w) {                     // 0 gesperrt, 1 begehbar, 2 Platz für eine Kanone
  const q = new Uint8Array(NF * NF), r = rauschen(w.seed);
  for (let j = 2; j < NF - 2; j++) for (let i = 2; i < NF - 2; i++) {
    const [x, z] = punkt(i, j), d = Math.hypot(x, z), k = j * NF + i; if (d > 176 || sporn(x, z, r) < 1.42) continue;
    let s = 0; for (const o of [1, -1, NF, -NF]) s = Math.max(s, Math.abs(w.h[k + o] - w.h[k]) / FELD); q[k] = s < 0.36 && sporn(x, z, r) > 1.6 ? 2 : s < 1.3 || w.pfad[k] ? 1 : 0;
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
  for (let t = 3; t < L - 7; t += 0.8) { const X = x + dx * t / L, Y = y + dy * t / L, Z = z + dz * t / L; if (Y < boden(w, X, Z)) return false; const a = Math.floor(X), b = Math.floor(Y), c = Math.floor(Z); if (drin(a, b, c)) { const i = idx(a, b, c); if (w.m[i] && w.p[i] !== h.teil) return false; } }
  return true;
}

// ---- Schaden ----------------------------------------------------------------
const beruehrt = (w, x, y, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const X = x + a, Y = y + b, Z = z + c; if (drin(X, Y, Z)) w.schmutz.add((((Y - Y0) >> 4) << 12) | (((Z - Z0) >> 4) << 6) | ((X - X0) >> 4)); } };
function nimmWeg(w, i) { const [x, y, z] = ort(i), k = w.m[i]; if (w.p[i]) w.wund.add(w.p[i]); w.m[i] = 0; w.p[i] = 0; beruehrt(w, x, y, z); return { x: x + 0.5, y: y + 0.5, z: z + 0.5, m: k }; }
export function spreng(w, x, y, z, R, ev, wucht = 1) {
  const weg = [];
  for (let a = Math.floor(x - R - 1); a <= x + R + 1; a++) for (let b = Math.floor(y - R - 1); b <= y + R + 1; b++) for (let c = Math.floor(z - R - 1); c <= z + R + 1; c++) {
    if (!drin(a, b, c)) continue; const i = idx(a, b, c); if (!w.m[i]) continue;
    if (Math.hypot(a + 0.5 - x, b + 0.5 - y, c + 0.5 - z) < R * (0.82 + hash(a, b, c + w.roll % 97) * 0.32)) weg.push(nimmWeg(w, i));
  }
  if (weg.length) ev.push({ t: 'bloecke', x, y, z, weg });
  for (const h of w.herzen) if (h.hp > 0 && !h.k && Math.hypot(h.x - x, h.y - y, h.z - z) < R + 2.2) wunde(w, h, wucht, ev);
  return weg.length;
}
function wunde(w, h, n, ev) { if (n < 2 && w.schuss && h.salve === w.schuss) return; h.salve = w.schuss; h.hp = Math.max(0, h.hp - n); ev.push({ t: h.hp ? 'angeschlagen' : 'herz', h, x: h.x, y: h.y, z: h.z }); if (!h.hp) (w.herzlos ||= []).push(h.teil); }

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
    const q = s[i]; if (N > 40 && t.voll[i] > 0 && q.y >= t.y0 + 1) {
      const rad = Math.sqrt(t.voll[i] / 3.14) + 1.5, ueber = d => { let v = -99; for (let z = t.z0; z <= t.z1; z++) { let k = idx(t.x0, q.y, z); for (let x = t.x0; x <= t.x1; x++, k++) if (w.p[k] === t.id && w.m[k]) v = Math.max(v, (x + 0.5 - X / N) * d[0] + (z + 0.5 - Z / N) * d[1]); } return v < 0; }, dx = q.n ? X / N - q.sx / q.n - t.mx[i] : 0, dz = q.n ? Z / N - q.sz / q.n - t.mz[i] : 0, e = Math.min(1.2, Math.hypot(dx, dz) / rad), l = Math.hypot(dx, dz), halt = q.n / t.voll[i] * (1 - 0.6 * e) * (e > 0.25 && ueber([dx / l, dz / l]) ? 0.2 : 1);     // Schwerpunkt neben der Mauer: fällt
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
    for (const id of liste) { const t = w.teile[id]; if (!id) continue; const b = pruefe(w, t); if (b && b.halt < t.soll * ZAEH) brich(w, t, b, ev); }
    lose(w, ev);
  }
}
function brich(w, t, b, ev) {
  const vox = []; for (let y = b.y; y <= t.y1; y++) for (let z = t.z0; z <= t.z1; z++) { let i = idx(t.x0, y, z); for (let x = t.x0; x <= t.x1; x++, i++) if (w.p[i] === t.id && w.m[i]) vox.push(i); }
  const L = Math.hypot(b.dx, b.dz), kippt = b.e > 0.09 && t.y1 - b.y > 6; let R = 2; if (kippt) for (const i of vox) { const [x, y, z] = ort(i); if (y < b.y + 3) R = Math.max(R, ((x + 0.5 - b.cx) * b.dx + (z + 0.5 - b.cz) * b.dz) / L); }
  const d = kippt ? { x: b.dx / L, z: b.dz / L } : { x: 1, z: 0 };
  loese(w, vox, { art: kippt ? 'kippt' : 'faellt', name: t.name, teil: t.id, px: b.cx + (kippt ? d.x * R * 0.9 : 0), py: b.y, pz: b.cz + (kippt ? d.z * R * 0.9 : 0), dx: d.x, dz: d.z, om: kippt ? 0.12 + b.e * 0.35 : 0 }, ev);
}
function loese(w, vox, k, ev) {            // Blöcke werden ein eigener Körper
  k.vox = vox.map(i => { const [x, y, z] = ort(i); return [x, y, z, w.m[i]]; }); for (const i of vox) nimmWeg(w, i);
  let H = 1, sx = 0, sy = 0, sz = 0; for (const [x, y, z] of k.vox) { H = Math.max(H, y + 1 - k.py); sx += x; sy += y; sz += z; } const n = k.vox.length;
  Object.assign(k, { H, n, sx: sx / n + 0.5, sy: sy / n + 0.5, sz: sz / n + 0.5, th: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, stoss: 0, pause: 0, id: w.kid = (w.kid || 0) + 1 });
  // Stichprobe für Berührungen, bevorzugt die Seite, zu der es geht
  const r = rng(k.id * 77), auf = k.vox.map(v => [v, ((v[0] - k.px) * k.dx + (v[2] - k.pz) * k.dz) + (k.art === 'faellt' ? -(v[1] - k.py) : (v[1] - k.py) * 0.15) + r() * 5]).sort((a, b) => b[1] - a[1]); k.probe = auf.slice(0, 700).filter(() => r() < 260 / Math.min(700, n)).map(a => a[0]);
  for (const h of w.herzen) if (h.hp > 0 && !h.k && k.vox.some(v => Math.hypot(v[0] - h.x, v[1] - h.y, v[2] - h.z) < 5)) { let nah = 0; for (const v of k.vox) if (Math.hypot(v[0] - h.x, v[1] - h.y, v[2] - h.z) < 7) nah++; if (nah > 25 && k.py < h.y + 2) h.k = k.id; }
  w.koerper.push(k); ev.push({ t: k.art, k });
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
export const FALL = 26;
export function takt(w, dt) {
  const ev = []; if (!w.koerper.length) return ev;
  for (const k of [...w.koerper]) {
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) {
      k.t += h; k.pause -= h;
      if (k.art === 'kippt' && !k.frei) { k.om += 1.5 * FALL / k.H * Math.sin(k.th + 0.05) * h; if (k.th > 1.35) { k.frei = true; const v = k.om * (k.sy - k.py); k.vx = k.dx * v * Math.cos(k.th); k.vz = k.dz * v * Math.cos(k.th); k.vy = -v * Math.sin(k.th) * 0.6; } } else { k.vy -= FALL * h; k.x += k.vx * h; k.y += k.vy * h; k.z += k.vz * h; }
      k.th += k.om * h;
      if (i % 2) continue;
      let grund = 0, tief = null, tv = 0;
      for (const v of k.probe) {
        if (k.art === 'kippt' && v[1] - k.py < 4 && !k.frei) continue;
        const [x, y, z] = lage(k, v[0] + 0.5, v[1] + 0.5, v[2] + 0.5); if (y < boden(w, x, z)) { grund++; continue; }
        if (k.pause <= 0 && fest(w, x, y, z)) { const q = k.frei || k.art === 'faellt' ? Math.hypot(k.vx, k.vy, k.vz) : k.om * Math.hypot(v[1] - k.py, 3); if (!tief || q > tv) { tief = [x, y, z]; tv = q; } }
      }
      if (tief) {
        const R = clamp(1.2 + tv * 0.085 * Math.sqrt(k.n / 700), 1.2, 6.5), n2 = spreng(w, ...tief, R, ev, 2); k.pause = 0.05; k.stoss += R > 2.2 ? 1 : 0.25; k.om *= 0.94; k.vy *= 0.8;
        if (R > 2 && n2) ev.push({ t: 'schlag', x: tief[0], y: tief[1], z: tief[2], R, v: tv });
        if (R > 3.2) w.faellig = true;
      }
      if ((grund > k.probe.length * (k.art === 'kippt' ? 0.04 : 0.02) && (k.th > 0.5 || k.art === 'faellt')) || k.stoss > 12 || k.y < -90 || k.t > 12 || (k.art === 'faellt' && k.y < -7 && k.stoss > 1.5)) { zerschelle(w, k, ev); break; }
    }
  }
  w.uhr = (w.uhr || 0) + dt; if (!w.koerper.length || (w.faellig && w.uhr > 0.25)) { w.uhr = 0; w.faellig = false; statik(w, ev); }
  return ev;
}
function zerschelle(w, k, ev) {
  w.koerper.splice(w.koerper.indexOf(k), 1); const stuecke = []; let schutt = 0;
  for (const h of w.herzen) if (h.k === k.id) { const [x, y, z] = lage(k, h.x, h.y, h.z); h.hp = 0; ev.push({ t: 'herz', h, x, y, z }); }
  for (const v of k.vox) {
    const [x, y, z] = lage(k, v[0] + 0.5, v[1] + 0.5, v[2] + 0.5); stuecke.push({ x, y, z, m: v[3] });
    if (chance(w) < 0.3) {                 // ein Teil bleibt als Schutthaufen liegen
      const a = Math.floor(x + (chance(w) - 0.5) * 7), c = Math.floor(z + (chance(w) - 0.5) * 7), g = Math.floor(boden(w, a + 0.5, c + 0.5)); if (!drin(a, g, c)) continue;
      let q = clamp(Math.floor(y), g, Y0 + NY - 2); while (q > g && !w.m[idx(a, q - 1, c)]) q--; while (q < Y0 + NY - 2 && w.m[idx(a, q, c)]) q++; if (q > y + 5) continue;
      const i = idx(a, q, c); w.m[i] = M.schutt; w.p[i] = 0; beruehrt(w, a, q, c); schutt++;
    }
  }
  ev.push({ t: 'zerschellt', k, stuecke, schutt });
}
// Während eines Lagerwechsels mauert die Besatzung Breschen zu, solange das Bauteil noch steht
export function flicke(w, n) {
  let da = 0; for (let r = 0; r < 6 && da < n; r++) { const l = []; for (let i = 0; i < w.m.length; i++) if (!w.m[i] && w.ur[i]) { const [x, y, z] = ort(i); if (fest(w, x, y - 1, z) && w.m[idx(x, y - 1, z)] !== M.schutt && (fest(w, x + 1, y, z) || fest(w, x - 1, y, z) || fest(w, x, y, z + 1) || fest(w, x, y, z - 1))) l.push(i); } if (!l.length) break; for (const i of l) { if (da >= n) break; w.m[i] = w.ur[i] === M.licht || w.ur[i] === M.herz ? M.stein : w.ur[i]; w.p[i] = w.urp[i]; const [x, y, z] = ort(i); beruehrt(w, x, y, z); da++; } }
  return da;
}

// ---- Kanone und Kugel ------------------------------------------------------------------
export const SCHWER = 20, ROHR = 5, ACHSE = 2.3;
export const richtung = (yaw, pitch) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];     // yaw 0 blickt nach Norden
export const tempo = kraft => 42 + 44 * kraft;
export function muendung(s, yaw, pitch, l = ROHR) { const d = richtung(yaw, pitch); return [s.x + d[0] * l, s.y + ACHSE + d[1] * l, s.z + d[2] * l]; }
export function schuss(s, yaw, pitch, kraft) { const [x, y, z] = muendung(s, yaw, pitch), d = richtung(yaw, pitch), v = tempo(kraft); return { x, y, z, vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, kraft, t: 0, fertig: false }; }
export function flug(w, b, dt, ev) {
  const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
  for (let i = 0; i < n && !b.fertig; i++) {
    const wi = windBei(w, b.y), ax = wi.x * WIND, az = wi.z * WIND; b.t += h;
    b.x += b.vx * h + ax * h * h / 2; b.y += b.vy * h - SCHWER * h * h / 2; b.z += b.vz * h + az * h * h / 2; b.vx += ax * h; b.vz += az * h; b.vy -= SCHWER * h;
    if (fest(w, b.x, b.y, b.z) || w.herzen.some(q => q.hp > 0 && !q.k && Math.hypot(q.x - b.x, q.y - b.y, q.z - b.z) < 2.4)) {
      const v = Math.hypot(b.vx, b.vy, b.vz), R = 1.7 + 1.05 * b.kraft, u = [b.vx / v, b.vy / v, b.vz / v], [x, y, z] = [b.x, b.y, b.z]; b.fertig = true; ev.push({ t: 'treffer', x, y, z, R, kraft: b.kraft });
      spreng(w, x + u[0], y + u[1], z + u[2], R, ev); const l = 2.2 + 2.2 * b.kraft; spreng(w, x + u[0] * l, y + u[1] * l, z + u[2] * l, R * 0.7, ev); statik(w, ev);
    } else if (b.y < boden(w, b.x, b.z)) { b.fertig = true; ev.push({ t: 'boden', x: b.x, y: b.y, z: b.z }); } else if (b.t > 14 || Math.hypot(b.x, b.z) > 330) { b.fertig = true; ev.push({ t: 'vorbei' }); }
  }
}
// Richtung für einen Treffer bei Ladung kraft (für Tests); hoch = Steilschuss
export function ziele(w, s, x, y, z, kraft, hoch = false) {
  let yaw = Math.atan2(x - s.x, -(z - s.z)), pitch = hoch ? 1 : 0.2; const D = Math.hypot(x - s.x, z - s.z);
  for (let i = 0; i < 40; i++) {
    const b = schuss(s, yaw, pitch, kraft), h = 1 / 120; while (Math.hypot(b.x - s.x, b.z - s.z) < D && b.t < 14) { const wi = windBei(w, b.y); b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.vx += wi.x * WIND * h; b.vz += wi.z * WIND * h; b.vy -= SCHWER * h; b.t += h; }
    const q = Math.atan2(x - s.x, -(z - s.z)) - Math.atan2(b.x - s.x, -(b.z - s.z)); yaw += Math.atan2(Math.sin(q), Math.cos(q)) * 0.9; pitch = clamp(pitch + (hoch ? -1 : 1) * (y - b.y) / D * 0.6, -0.4, 1.3);
  }
  return { yaw, pitch };
}
