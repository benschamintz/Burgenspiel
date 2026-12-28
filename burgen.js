// Baumeister: Türme, Mauern, Hallen, Brücken und die Burgen mit ihrem Gelände. Läuft in Node, ohne Grafik.
import { hof, stelle, turmzimmer } from './deko.js';
import { M, SONDER, X0, Y0, Z0, NX, NY, NZ, idx, drin, boden, hash, clamp, rng, stufe } from './welt.js';

const mix = (a, b, t) => a + (b - a) * t;
function bauer(w) {
  const { m, p } = w; let teil = 0, frei = false;
  const b = {
    teil(name, art, soll = 0.3) { w.teile.push({ id: w.teile.length, name, art, soll }); return teil = w.teile.length - 1; },
    nimm(id) { teil = id; },
    set(x, y, z, k) { if (!drin(x, y, z)) return; const i = idx(x, y, z); m[i] = k; p[i] = k ? teil : 0; },
    get: (x, y, z) => (drin(x, y, z) ? m[idx(x, y, z)] : 0),
    // Fundament bis in den Fels
    sockel(x, z, y) { if (frei) return; for (let q = y - 1, g = boden(w, x + 0.5, z + 0.5) - 2; q >= g; q--) if (!b.get(x, q, z)) b.set(x, q, z, M.stein); },
  };
  b.sonder = (art, felder, id = teil) => { const q = { id: w.sonder.length, art, teil: id, hp: SONDER[art][1], da: true, vox: [] }; let a = 0, c = 0, e = 0; q.x0 = q.y0 = q.z0 = 999; for (const [x, y, z] of felder) if (drin(x, y, z)) { const i = idx(x, y, z); m[i] = M[art]; p[i] = id; w.s[i] = q.id; q.vox.push(i); a += x; c += y; e += z; q.x0 = Math.min(q.x0, x); q.y0 = Math.min(q.y0, y); q.z0 = Math.min(q.z0, z); } const n = q.vox.length; Object.assign(q, { x: a / n + 0.5, y: c / n + 0.5, z: e / n + 0.5 }); w.sonder.push(q); return q; };
  b.klotz = (art, x, y, z, id) => { const f = [], g = SONDER[art][0]; for (let a = 0; a < g; a++) for (let c = 0; c < g; c++) for (let e = 0; e < g; e++) f.push([x + a, y + c, z + e]); return b.sonder(art, f, id); };
  // Setzt einen Klotz bündig in die Außenseite eines Bauteils, von der Himmelsrichtung (dx, dz) aus gesehen
  b.einsetzen = (art, id, dx, dz, y) => {
    let x0 = 999, x1 = -999, z0 = 999, z1 = -999; for (let z = Z0; z < Z0 + NZ; z++) for (let x = X0; x < X0 + NX; x++) if (p[idx(x, y, z)] === id) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } if (x1 < x0) return null;
    const g = SONDER[art][0], h = g >> 1; let x = Math.floor((x0 + x1) / 2), z = Math.floor((z0 + z1) / 2); if (dx) x = dx > 0 ? x1 : x0; else z = dz > 0 ? z1 : z0; while (p[idx(x, y, z)] !== id) { x -= dx; z -= dz; if (x < x0 || x > x1 || z < z0 || z > z1) return null; }
    return b.klotz(art, dx > 0 ? x - g + 1 : dx < 0 ? x : x - h, y, dz > 0 ? z - g + 1 : dz < 0 ? z : z - h, id);
  };
  // Turm, rund oder eckig, mit Geschossdecken, Gesimsen, Wehrgang, Laterne und Spitzhelm
  b.turm = (name, cx, cz, r, y0, h, { eckig = false, helm = 16, dick = 2, fenster = 6, soll = 0.3, dach = M.dach, stein = M.stein, kammer = -1, prunk = false, speier = false, dreh = 0, schwebt = false, glocke = false, st = 8, nadel = 1.35, fialen = 0, hurde = false } = {}) => {
    frei = schwebt;
    const id = b.teil(name, 'turm', soll), R = Math.ceil(r + 3), d = (x, z) => { const a = x + 0.5 - cx, c = z + 0.5 - cz; return eckig ? Math.max(Math.abs(a), Math.abs(c)) : Math.hypot(a, c); };
    for (let x = Math.floor(cx - R); x <= cx + R; x++) for (let z = Math.floor(cz - R); z <= cz + R; z++) {
      const q = d(x, z), a = Math.atan2(z + 0.5 - cz, x + 0.5 - cx); if (q > R) continue;
      if (q < r + 0.2) b.sockel(x, z, y0);
      for (let y = 0; y < h; y++) {
        const g = y % st, weit = r + (y < 5 ? (5 - y) * 0.32 : g === st - 1 ? 0.7 : 0) + (y > h - 4 ? 0.6 + (y - h + 4) * 0.35 : 0);
        if (q >= weit) continue;
        if (q > r - dick || g === st - 1 || y === h - 1 || y === 0) {
          let k = g === st - 1 ? M.hell : stein;
          const s = eckig ? Math.abs(((Math.abs(x + 0.5 - cx) > Math.abs(z + 0.5 - cz) ? z + 0.5 - cz : x + 0.5 - cx) + 60) % 6 - 3) : Math.abs(((a + dreh + 6.2832) / 6.2832 * fenster) % 1 - 0.5) * 6.2832 / fenster * r;
          if (q > r - 1.2 && q < r + 0.6 && y > 5 && y < h - 5 && g >= 2 && g <= st - 3 && s < (g === st - 3 ? 0.6 : 1.1)) { const e = Math.floor(y / st); k = e === kammer ? stein : hash(Math.round(cx) + e, Math.floor((a + 4) * fenster / 6.2832), 5) < 0.55 ? M.licht : M.dunkel; }
          b.set(x, y0 + y, z, k);
        }
      }
      if (q < r + 1.7 && q > r + 0.3) for (let y = 0; y < 4; y++) { const u = eckig ? (x + z & 3) < 2 : Math.floor((a + 3.1416) * r / 1.7) & 1; if (y < 2 || u) b.set(x, y0 + h + y, z, stein); }   // Zinnen
      if (helm) {
        for (let y = 0; y < 6; y++) if (q < r - 0.4 && q > r - 2.2) b.set(x, y0 + h + y, z, y > 0 && y < 5 && (eckig ? (x + z & 3) : Math.floor((a + 3.1416) * r / 1.6) & 1) ? (glocke ? M.luft : M.licht) : stein);
        for (let y = 0; y < helm; y++) { const c = (r + 0.9) * (1 - y / helm) ** nadel; if (q < c && (q > c - 1.9 || y === 0)) b.set(x, y0 + h + 6 + y, z, dach); }
      }
    }
    if (helm) { for (let y = -5; y < 5; y++) b.set(Math.floor(cx), y0 + h + 5 + helm + y, Math.floor(cz), M.eisen); w.fahnen.push({ x: cx, y: y0 + h + 10 + helm, z: cz, teil: id }); }
    // Räume: eine Kammer ohne Fenster kann ein Herz verbergen, die übrigen Geschosse sind möbliert
    for (let e = 0; e * st + 5 < h; e++) { const y = y0 + (e ? e * st : 1), oben = Math.min(y0 + h - 1, y0 + (e + 1) * st - 1); if (e === kammer) w.kammern.push({ teil: id, x: cx, y: y0 + e * st + Math.min(3.6, (st - 1) / 2), z: cz, boden: y0 + e * st }); else if (hash(Math.floor(cx), e, Math.floor(cz)) < 0.85) turmzimmer(b, cx, cz, r - dick, y, oben - y, st, prunk && e === Math.floor(h / st) - 1); }
    if (speier) for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let q = 0; q < 3; q++) b.set(Math.floor(cx + sx * (r + 1.2 + q)), y0 + h - 5 - (q > 1), Math.floor(cz + sz * (r + 1.2 + q)), M.hell);
    // Fialen: spitze Türmchen an den Ecken; Hurde: auskragender Wehrgang aus Holz
    if (fialen) for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = -10; y < fialen; y++) { const c = y < 2 ? 1.6 : 1.7 * (1 - (y - 2) / (fialen - 2)); for (let x = -2; x < 2; x++) for (let z = -2; z < 2; z++) if (Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) < c) b.set(Math.round(cx + sx * r) + x, y0 + h + y, Math.round(cz + sz * r) + z, y < 1 ? stein : y === 1 ? M.hell : dach); }
    if (hurde) for (let x = Math.floor(cx - R - 1); x <= cx + R + 1; x++) for (let z = Math.floor(cz - R - 1); z <= cz + R + 1; z++) { const q = d(x, z); for (let y = -9; y < 0; y++) if (q > r - 0.2 && q < r + (y < -6 ? 1 + (y + 9) * 0.6 : 2.7) && (y < -6 ? (x + z & 3) === 0 : q > r + 1.7 || y === -6) && !b.get(x, y0 + h + y, z)) b.set(x, y0 + h + y, z, y === -3 && (x + z) % 3 ? M.dunkel : M.holz); }
    if (glocke) { const f = [], X = Math.floor(cx), Y = y0 + h, Z = Math.floor(cz); for (let y = 0; y < 5; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.hypot(x, z) < [2.6, 2.3, 1.9, 1.5, 0.9][y] && (y > 1 || Math.hypot(x, z) > 1.1)) f.push([X + x, Y + y + 1, Z + z]); b.sonder('glocke', f, id); }
    if (schwebt) {                         // Felsbrocken darunter, an seiner Spitze der Schwebestein
      for (let q = 1; q < 9; q++) for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) if (Math.hypot(x + 0.5, z + 0.5) < r + 1.8 - q * 0.62 + (hash(x + 50, q, z + 50) - 0.5) * 1.6) b.set(Math.floor(cx) + x, y0 - q, Math.floor(cz) + z, M.fels);
      b.klotz('schwebe', Math.floor(cx) - 2, y0 - 11, Math.floor(cz) - 2, id); frei = false;
    }
    return id;
  };
  // Banner an der Außenseite, hängt frei vor der Wand herab
  b.banner = (id, dx, dz, y, h, breit = 1) => {
    let aussen = -999, mx = 0, n = 0; const t = p => (dx ? p[2] : p[0]); for (let q = Y0; q < y + 1; q++) if (q > y - h) for (let z = Z0; z < Z0 + NZ; z++) for (let x = X0; x < X0 + NX; x++) if (p[idx(x, q, z)] === id) { mx += t([x, 0, z]); n++; } if (!n) return; const m0 = Math.round(mx / n);
    for (let q = y - h + 1; q <= y; q++) for (let z = Z0; z < Z0 + NZ; z++) for (let x = X0; x < X0 + NX; x++) if (p[idx(x, q, z)] === id && Math.abs(t([x, 0, z]) - m0) <= breit) aussen = Math.max(aussen, x * dx + z * dz); aussen++; b.nimm(id);
    const an = (u, q, k) => { const x = dx ? aussen * dx : m0 + u, z = dx ? m0 + u : aussen * dz; if (!b.get(x, q, z)) b.set(x, q, z, k); }; for (let u = -breit - 1; u <= breit + 1; u++) an(u, y + 1, M.holz); { const x = dx ? (aussen - 1) * dx : m0, z = dx ? m0 : (aussen - 1) * dz; if (!b.get(x, y + 1, z)) b.set(x, y + 1, z, M.holz); }
    for (let q = 0; q < h; q++) for (let u = -breit; u <= breit; u++) if (q < h - 2 + (breit - Math.abs(u) ? 2 : 0)) an(u, y - q, Math.abs(q - h * 0.4) + Math.abs(u) < 1.6 ? M.gold : M.stoff);
  };
  // Mauer zwischen zwei Punkten, in Abschnitte geteilt, die einzeln fallen
  b.mauer = (ax, az, bx, bz, y0, h) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 9)), ux = (bx - ax) / L, uz = (bz - az) / L, ids = Array.from({ length: n }, () => b.teil('Mauer', 'mauer', 0.3));
    for (let x = Math.floor(Math.min(ax, bx) - 4); x <= Math.max(ax, bx) + 4; x++) for (let z = Math.floor(Math.min(az, bz) - 4); z <= Math.max(az, bz) + 4; z++) {
      const t = (x + 0.5 - ax) * ux + (z + 0.5 - az) * uz, s = Math.abs((x + 0.5 - ax) * -uz + (z + 0.5 - az) * ux); if (t < 0 || t > L) continue;
      b.nimm(ids[Math.min(n - 1, Math.floor(t / L * n))]); if (s < 1.8) b.sockel(x, z, y0);
      for (let y = 0; y < h + 3; y++) {
        const weit = y >= h - 2 ? 2.7 : t % 9 < 2 && y < h * 0.75 ? 1.8 + 1.7 * (1 - y / h) : 1.8; if (s >= weit) continue;
        if (y >= h && y < h + 2 && s < 0.6 && Math.abs(t % 11 - 5) < 0.55) { b.set(x, y0 + y, z, y === h ? M.eisen : M.feuer); continue; }     // Feuerschalen auf dem Wehrgang
        if (y >= h && (s < 1.6 || (y > h && t % 3 > 1.6))) continue;
        b.set(x, y0 + y, z, y === h - 3 ? M.hell : s > 0.9 && t % 9 > 5 && t % 9 < 6.2 && y > h * 0.4 && y < h * 0.65 ? M.dunkel : M.stein);
      }
    }
  };
  // Halle mit hohen Fenstern, Strebepfeilern und Satteldach; die Joche fallen einzeln
  b.halle = (name, x0, z0, L, B, y0, h, { laengs = 'x', soll = 0.32, raum = 'tafel' } = {}) => {
    const n = Math.max(1, Math.round(L / 9)), ids = Array.from({ length: n }, () => b.teil(name, 'halle', soll));
    for (let u = -2; u < L + 2; u++) for (let v = -2; v < B + 2; v++) {
      const [x, z] = laengs === 'x' ? [x0 + u, z0 + v] : [x0 + v, z0 + u], innen = u >= 0 && v >= 0 && u < L && v < B, joch = clamp(Math.floor(u / L * n), 0, n - 1); b.nimm(ids[joch]); if (innen) b.sockel(x, z, y0);
      const pfeiler = (u % 5 === 0 || u === L - 1) && u >= 0 && u < L, rand = Math.min(u, L - 1 - u, v, B - 1 - v);
      for (let y = 0; y < h; y++) {
        if (!innen) { if (pfeiler && (v < 0 || v >= B) && y < h * (v === -1 || v === B ? 0.85 : 0.55)) { b.sockel(x, z, y0); b.set(x, y0 + y, z, M.hell); } continue; }
        if (rand > 1 && y === 0 && Math.abs(v + 0.5 - B / 2) < 1.6) { b.set(x, y0, z, M.stoff); continue; }      // Läufer
        if (rand < 2 || y === 0 || y === 9) {
          const seite = Math.min(v, B - 1 - v) === 0, q = (u % 5 + 5) % 5, giebel = !seite && Math.min(u, L - 1 - u) === 0, c = Math.abs(v + 0.5 - B / 2); let k = y === h - 1 ? M.hell : M.stein;
          if (seite && q > 1 && q < 4 && y > 3 && y < h - 3) k = y === 9 ? M.stein : M.licht;
          if (giebel && c < 2.2 && y > 5 && y < h - 2) k = M.licht;
          b.set(x, y0 + y, z, k);
        }
      }
      const c = Math.abs(v + 0.5 - B / 2), dh = (B / 2 + 1 - c) * 1.5; if (u >= -1 && u <= L && v >= -1 && v <= B) for (let y = Math.max(0, Math.floor(dh - 3)); y < dh; y++) b.set(x, y0 + h + y, z, M.dach);
      if ((u === 0 || u === L - 1) && innen) for (let y = 0; y < dh - 2; y++) b.set(x, y0 + h + y, z, Math.hypot(c, y - 3) < 2 ? M.licht : M.stein);
      if (pfeiler && (v === -1 || v === B)) for (let y = Math.floor(h * 0.85); y < h + 4; y++) b.set(x, y0 + y, z, M.hell);
    }
    for (let u = 4; u < L - 6; u += 7) { b.nimm(ids[clamp(Math.floor(u / L * n), 0, n - 1)]); const auf = (o, a, y, c) => (laengs === 'x' ? stelle(b, o, x0 + a, y, z0 + c) : stelle(b, o, x0 + c, y, z0 + a, true)), q = B >> 1; auf('leuchter', u, y0 + 7, q - 1); if (raum === 'kirche') { auf('tafel', u, y0 + 1, 2); auf('tafel', u, y0 + 1, B - 3); } else { auf(raum, u, y0 + 1, q + 1); auf(['regal', 'faesser', 'truhe'][u % 3], u, y0 + 1, 2); } auf(['bett', 'tisch', 'faesser', 'puppe'][u % 4], u, y0 + 10, 3); auf(['regal', 'becken', 'truhe'][u % 3], u + 2, y0 + 10, B - 4); }
    return ids;
  };
  // Steinerne Brücke auf Pfeilern über die Schlucht
  b.bruecke = (x0, x1, zm, y, abstand = 13) => {
    const n = Math.round((x1 - x0) / abstand), w0 = (x1 - x0) / n, ids = Array.from({ length: n + 1 }, () => b.teil('Brücke', 'bruecke', 0.32));
    for (let x = x0; x < x1; x++) for (let z = zm - 4; z < zm + 4; z++) {
      const i = Math.round((x + 0.5 - x0) / w0), d = Math.abs(x + 0.5 - x0 - i * w0), rand = z === zm - 4 || z === zm + 3; b.nimm(ids[i]);
      const g = Math.floor(boden(w, x + 0.5, z + 0.5)) - 2;
      for (let q = g; q < y; q++) { const auf = d < 2.4 || q > y - 2.5 - 9 * (1 - Math.sqrt(Math.max(0, 1 - clamp((w0 / 2 - d) / (w0 / 2 - 2.4), 0, 1) ** 2))); if (auf) b.set(x, q, z, q === y - 1 ? M.hell : M.stein); }
      if (rand) { for (let q = 0; q < (x % 4 ? 1 : 2); q++) b.set(x, y + q, z, M.hell); if (x % 12 === 0) { b.set(x, y + 2, z, M.eisen); b.set(x, y + 3, z, M.feuer); } }
    }
  };
  // Viadukt auf hohen Pfeilern zwischen zwei Punkten, bei großer Höhe zweigeschossig. Vorhandenes bleibt stehen.
  b.viadukt = (ax, az, bx, bz, y, { breit = 3, abstand = 13, name = 'Viadukt' } = {}) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / abstand)), w0 = L / n, ux = (bx - ax) / L, uz = (bz - az) / L, ids = Array.from({ length: n + 1 }, () => b.teil(name, 'bruecke', 0.32)), bogen = (d, q, o, dick) => q <= o && q > o - dick - 9 * (1 - Math.sqrt(Math.max(0, 1 - clamp((w0 / 2 - d) / (w0 / 2 - 2), 0, 1) ** 2)));
    for (let x = Math.floor(Math.min(ax, bx) - 4); x <= Math.max(ax, bx) + 4; x++) for (let z = Math.floor(Math.min(az, bz) - 4); z <= Math.max(az, bz) + 4; z++) {
      const t = (x + 0.5 - ax) * ux + (z + 0.5 - az) * uz, s = Math.abs((x + 0.5 - ax) * -uz + (z + 0.5 - az) * ux); if (t < 0 || t > L || s > breit) continue; const i = Math.round(t / w0), d = Math.abs(t - i * w0), g = Math.floor(boden(w, x + 0.5, z + 0.5)) - 2; b.nimm(ids[i]);
      for (let q = g; q < y + (s > breit - 1 ? 2 : 0); q++) { const pf = d < 1.7 + Math.max(0, y - 26 - q) * 0.012 && s < breit - 0.2; if ((pf || q >= y || bogen(d, q, y - 1, 1.6) || (y - g > 40 && s < breit - 0.6 && bogen(d, q, y - 25, 1.2))) && !b.get(x, q, z)) b.set(x, q, z, q === y - 1 || q === y - 26 ? M.hell : M.stein); }
      if (s > breit - 1 && Math.abs(t % 13 - 6.5) < 0.6 && b.get(x, y + 1, z) && !b.get(x, y + 2, z)) { b.set(x, y + 2, z, M.eisen); b.set(x, y + 3, z, M.feuer); }
    }
    return ids;
  };
  // Freitragender Steg hoch zwischen zwei Türmen
  b.steg = (ax, az, bx, bz, y, name = 'Hochsteg') => {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, id = b.teil(name, 'bruecke', 0.32);
    for (let x = Math.floor(Math.min(ax, bx) - 3); x <= Math.max(ax, bx) + 3; x++) for (let z = Math.floor(Math.min(az, bz) - 3); z <= Math.max(az, bz) + 3; z++) { const t = (x + 0.5 - ax) * ux + (z + 0.5 - az) * uz, s = Math.abs((x + 0.5 - ax) * -uz + (z + 0.5 - az) * ux); if (t < 0 || t > L || s > 2.2) continue; const m = Math.abs(2 * t / L - 1), u = y - 2.5 - 9 * m ** 2.6; for (let q = Math.floor(u); q < y + (s > 1.3 ? 2 : 0); q++) if (!b.get(x, q, z)) b.set(x, q, z, q >= y - 1 ? M.hell : M.stein); }
    return id;
  };
  return b;
}
// Große Quader im doppelten Raster: dicht am Fuß, weiter oben selten
function quadern(w, b, fuss) {
  for (let y = 0; y < NY - 2; y += 2) for (let z = Z0; z < Z0 + NZ - 2; z += 2) for (let x = X0; x < X0 + NX - 2; x += 2) {
    const i = idx(x, y, z), id = w.p[i]; if (w.m[i] !== M.stein || !['turm', 'mauer', 'bruecke'].includes(w.teile[id].art) || hash(x, y, z + 9) > (y - Math.max(boden(w, x, z), fuss - 1) < 7 ? 0.5 : 0.07)) continue;
    let ok = true, aussen = false; for (let k = 0; k < 8; k++) { const X = x + (k & 1), Y = y + (k >> 1 & 1), Z = z + (k >> 2), j = idx(X, Y, Z); if (w.m[j] !== M.stein || w.p[j] !== id || w.s[j]) { ok = false; break; } if (!b.get(X + (k & 1 ? 1 : -1), Y, Z) || !b.get(X, Y, Z + (k >> 2 ? 1 : -1))) aussen = true; }
    if (ok && aussen) b.klotz('quader', x, y, z, id);
  }
}
// Drei der fensterlosen Kammern bergen ein Herz, jedes Mal andere. In den übrigen lagert Pulver.
function verstecke(w, b) {
  const r = rng(w.seed * 31 + 7), k = w.kammern.map(q => [r(), q]).sort((a, c) => a[0] - c[0]).map(a => a[1]);
  k.forEach((q, i) => { if (i < 3) w.herzen.push({ name: w.teile[q.teil].name, x: q.x, y: q.y, z: q.z, hp: 3, teil: q.teil }); else b.klotz('pulver', Math.floor(q.x) - 1, q.boden, Math.floor(q.z) - 1, q.teil).R = 3.2; }); w.herzen.sort((a, c) => a.teil - c.teil);
}

// Bergsporn-Burg: äußerer Ring, Torhaus mit Brücke, Palas, Kapelle im Norden, Bergfried
function bergsporn(w) {
  const b = bauer(w), [a, m, o] = HOF;
  const ring = [[-34, -21], [-13, -33], [15, -34], [37, -21], [44, 3], [31, 25], [6, 35], [-22, 30]];
  b.mauer(-46, -6, ...ring[0], a, 15); b.mauer(-46, 10, ...ring[7], a, 15);
  for (let i = 0; i < 7; i++) b.mauer(...ring[i], ...ring[i + 1], a, 15 + (i > 2 && i < 5 ? 3 : 0));
  const br = w.teile.length; b.bruecke(-106, -49, 2, a); const brueckenbogen = br + 2;
  // Oberhof
  b.mauer(-20, 14, -20, -20, m - 4, 14); b.mauer(8, 18, 27, 12, m - 4, 15); b.mauer(27, 12, 31, -12, m - 4, 15);
  const pal = b.halle('Palas', -20, 5, 27, 13, m, 19);
  const kap = b.halle('Kapelle', -18, -25, 20, 11, m - 3, 17);
  const T = ring.map(([x, z], i) => b.turm(['Nordwestturm', 'Nordturm', 'Falkenturm', 'Nordostturm', 'Ostturm', 'Südostturm', 'Südturm', 'Südwestturm'][i], x, z, i % 3 === 1 ? 5.5 : 5, a, 25 + [0, 7, -1, 0, 9, 2, 6, 0][i], { helm: 15 + [0, 5, -3, 0, 6, 4, 2, 0][i], kammer: [-1, 2, -1, -1, 3, 2, 2, -1][i], dreh: i * 0.4, glocke: i === 1 }));
  b.turm('Torturm', -46, -6, 5, a, 27, { helm: 13 }); b.turm('Torturm', -46, 10, 5, a, 27, { helm: 13 });
  const tor = b.teil('Torhaus', 'halle', 0.3);
  for (let x = -49; x < -42; x++) for (let z = -2; z < 6; z++) { b.sockel(x, z, a); for (let y = 0; y < 21; y++) { const c = Math.abs(z + 0.5 - 2), auf = y < 8 && Math.hypot(c, Math.max(0, y - 5)) < 3; if (auf) { if (x === -47) b.set(x, a + y, z, (z + y) % 2 ? M.eisen : M.luft); else if (x === -45) b.set(x, a + y, z, M.holz); else b.set(x, a + y, z, M.luft); } else if (y < 19 || (z & 1)) b.set(x, a + y, z, x === -49 && y > 11 && y < 16 && c < 2 ? M.licht : y === 18 ? M.hell : M.stein); } }
  const kt = b.turm('Kapellenturm', -18, -20, 4.5, m - 3, 36, { helm: 22, kammer: 3, fenster: 5 });
  const tt = b.turm('Treppenturm', 9, 13, 4, m, 32, { helm: 18, kammer: 2 });
  const bf = b.turm('Bergfried', 14, -8, 9, o, 47, { eckig: true, helm: 30, dick: 3, soll: 0.34, kammer: 4, prunk: true });
  for (const [x, z] of [[5, -17], [23, -17], [5, 1], [23, 1]]) b.turm('Erker', x, z, 3, o - 2, 53, { helm: 13, dick: 1.4, fenster: 4, soll: 0.26 });
  // Türme am Himmel: sie hängen nur an ihrem Schwebestein
  b.turm('Wolkenturm', -9, 11, 4.5, 90, 13, { helm: 13, schwebt: true, fenster: 5, soll: 0.26 }); b.turm('Wolkenkapelle', -46, 2, 3.6, 103, 9, { helm: 12, schwebt: true, fenster: 4, soll: 0.26 });
  for (const [art, id, dx, dz, y] of [['pulver', T[2], 0, -1, 48], ['pulver', T[4], 1, 0, 50], ['pulver', T[7], 0, 1, 47], ['pulver', T[0], -1, 0, 48], ['pulver', pal[0], 0, 1, 57], ['pulver', bf, 1, 0, 70], ['pulver', bf, 0, 1, 74],
    ['schluss', brueckenbogen, 0, 1, a - 3], ['schluss', tor, -1, 0, a + 13], ['schluss', pal[2], 0, 1, m + 12], ['schluss', kap[0], 0, -1, m + 8], ['platte', bf, 1, 0, o + 34], ['platte', bf, 0, -1, o + 34], ['platte', kt, -1, 0, m + 24], ['platte', T[6], 1, 0, a + 18]]) b.einsetzen(art, id, dx, dz, y);
  for (const [id, dx, dz, y, h, d] of [[bf, 0, 1, o + 30, 17, 2], [bf, -1, 0, o + 30, 17, 2], [T[6], 0, 1, a + 14, 9, 1], [T[4], 1, 0, a + 21, 11, 1], [T[1], 0, -1, a + 14, 9, 1], [T[7], 0, 1, a + 21, 9, 1], [tor, -1, 0, a + 19, 5, 1]]) b.banner(id, dx, dz, y, h, d);
  quadern(w, b, a); verstecke(w, b); hof(w, b, [[-32, 4, 12, 14], [-24, -22, 14, 8], [30, 14, 12, 10], [-8, 24, 16, 8], [34, -8, 6, 14]], ['baum', 'brunnen', 'stand', 'karren', 'statue', 'zelt', 'faesser', 'puppe', 'baum', 'stand'], 22);
}

// Gotische Kathedralenfestung: Doppelturmfront, Langhaus mit Strebebögen, Querhaus, Nadelturm über der Vierung
const DOM = 44;
function kathedrale(w) {
  const b = bauer(w), a = DOM, got = { eckig: true, st: 14, nadel: 1.05, fialen: 13, fenster: 4 };
  const ring = Array.from({ length: 10 }, (_, i) => { const v = (i + 0.5) / 10 * 6.2832; return [Math.cos(v) * 50, Math.sin(v) * 31]; }), offen = 4;
  ring.forEach((p, i) => { const q = ring[(i + 1) % 10]; if (i !== offen) b.mauer(...p, ...q, a, 9); });
  const lang = b.halle('Langhaus', -28, -8, 60, 16, a, 35, { raum: 'kirche' }), sn = b.halle('Seitenschiff', -26, -16, 27, 8, a, 15), ss = b.halle('Seitenschiff', -26, 8, 27, 8, a, 15), quer = b.halle('Querhaus', 3, -25, 50, 12, a, 30, { laengs: 'z' });
  for (const s of [-1, 1]) for (const x of [-22, -13, -4, 24]) {      // Strebepfeiler mit Fiale und fliegendem Bogen
    b.teil('Strebebogen', 'mauer', 0.3); const z0 = s * 22; for (let u = 0; u < 3; u++) for (let v = -1; v < 2; v++) { b.sockel(x + u, z0 + v, a); for (let y = 0; y < 27; y++) b.set(x + u, a + y, z0 + v, y % 9 === 8 ? M.hell : M.stein); for (let y = 0; y < 8; y++) if (Math.max(Math.abs(u - 1), Math.abs(v)) < 1.8 - y * 0.22) b.set(x + u, a + 27 + y, z0 + v, M.dach); }
    for (let q = 9; q < 21; q++) { const t = (q - 9) / 12, o = Math.round(30 - t * 8); for (let y = o - 2; y <= o; y++) if (!b.get(x + 1, a + y, s * q)) b.set(x + 1, a + y, s * q, y === o ? M.hell : M.stein); }
  }
  const west = b.teil('Westwerk', 'halle', 0.3); for (let x = -38; x < -28; x++) for (let z = -6; z < 6; z++) { b.sockel(x, z, a); const c = Math.abs(z + 0.5); for (let y = 0; y < 42; y++) { const tor = y < 13 && c < 3.4 - Math.max(0, y - 6) * 0.5, rose = Math.hypot(c, y - 26); if (tor && x < -34) b.set(x, a + y, z, x === -35 ? M.holz : M.luft); else if (x < -36 || x > -31 || y === 41 || y === 0) b.set(x, a + y, z, x < -36 && rose < 5 ? (rose > 4.3 || (rose > 1 && Math.floor((Math.atan2(y - 26, z + 0.5) + 3.1416) * 3) % 3 === 0) ? M.hell : M.licht) : y % 14 === 13 ? M.hell : M.stein); } }
  const tn = b.turm('Nordwestturm', -34, -13, 6.5, a, 64, { ...got, helm: 32, kammer: 3, speier: true }), ts = b.turm('Südwestturm', -34, 13, 6.5, a, 64, { ...got, helm: 32, kammer: 2, speier: true, glocke: true });
  const chor = b.turm('Chorturm', 35, 0, 8, a, 38, { st: 12, helm: 20, nadel: 1.1, fenster: 9, kammer: 2, dreh: 0.3 });
  const kranz = [[43, -8], [45, 0], [43, 8], [33, -12], [33, 12]].map(([x, z], i) => b.turm('Kranzkapelle', x, z, 3, a, 18 + i % 2 * 4, { helm: 13, dick: 1.4, fenster: 4, nadel: 1.1 }));
  const vier = b.turm('Vierungsturm', 9, 0, 7.5, a, 74, { ...got, helm: 36, dick: 3, soll: 0.34, kammer: 4, speier: true, prunk: true, stein: M.prunk, fialen: 16 });
  for (const [x, z] of [[9, -27], [9, 26]]) b.turm('Querhausturm', x, z, 3.2, a, 46, { helm: 18, dick: 1.4, fenster: 4, st: 10, nadel: 1.1 });
  const T = ring.map(([x, z], i) => b.turm('Wehrturm', x, z, 3.6, a, 17 + i % 3 * 4, { helm: 14, dick: 1.6, fenster: 5, nadel: 1.1, kammer: [1, 4, 6, 8].includes(i) ? 1 : -1 }));
  b.turm('Himmelskanzel', -10, -34, 3.8, 104, 11, { helm: 20, schwebt: true, fenster: 5, nadel: 1.1, soll: 0.26 }); b.turm('Himmelskanzel', 24, 18, 3.4, 98, 9, { helm: 18, schwebt: true, fenster: 4, nadel: 1.1, soll: 0.26 });
  for (const [art, id, dx, dz, y] of [['pulver', tn, 0, -1, a + 17], ['pulver', ts, 0, 1, a + 20], ['pulver', chor, 1, 0, a + 27], ['pulver', vier, 1, 0, a + 55], ['pulver', lang[1], 0, 1, a + 21], ['pulver', T[2], 0, 1, a + 8], ['pulver', T[7], 0, -1, a + 8],
    ['schluss', west, -1, 0, a + 14], ['schluss', lang[2], 0, -1, a + 24], ['schluss', quer[0], 0, -1, a + 20], ['schluss', quer[quer.length - 1], 0, 1, a + 20], ['platte', vier, 0, 1, a + 61], ['platte', vier, -1, 0, a + 61], ['platte', tn, -1, 0, a + 46], ['platte', chor, 0, 1, a + 28]]) b.einsetzen(art, id, dx, dz, y);
  for (const [id, dx, dz, y, h, d] of [[tn, -1, 0, a + 38, 20, 2], [ts, -1, 0, a + 24, 18, 2], [tn, 0, -1, a + 38, 20, 2], [ts, 0, 1, a + 24, 18, 2], [vier, 0, 1, a + 54, 16, 2], [vier, 0, -1, a + 54, 16, 2], [quer[0], 0, -1, a + 27, 14, 1], [quer[quer.length - 1], 0, 1, a + 27, 14, 1]]) b.banner(id, dx, dz, y, h, d);
  b.nimm(lang[lang.length - 1]); stelle(b, 'altar', 24, a + 1, -1, true); b.teil('Wächter', 'deko', 0); for (const z of [-9, 5]) stelle(b, 'riese', -44, a, z);
  quadern(w, b, a); verstecke(w, b); hof(w, b, [[-10, -24, 34, 7], [-10, 24, 34, 7], [26, 18, 12, 7], [26, -18, 12, 7]], ['grab', 'baum', 'stein', 'statue', 'grab', 'stein', 'becken', 'grab', 'karren', 'brunnen'], 34, 'Friedhof');
}

// Brückenburg: fünf Felsnadeln, verbunden durch hohe Viadukte und Stege
const NADELN = [[4, 0, 18, 60], [-42, -25, 13, 48], [-40, 27, 12.5, 44], [36, -31, 12, 54], [38, 27, 12.5, 46]];
function brueckenburg(w) {
  const b = bauer(w), h = { hurde: true };
  const hoch = b.turm('Hochburg', 4, 0, 9, 60, 54, { ...h, eckig: true, helm: 27, dick: 3, soll: 0.34, kammer: 4, prunk: true, stein: M.prunk, nadel: 1.15 });
  for (const [x, z, k] of [[-6, -10, 40], [14, -10, 30], [-6, 10, 32], [14, 10, 44]]) b.turm('Seitenturm', x, z, 3.6, 60, k, { helm: 17, dick: 1.5, fenster: 5, nadel: 1.1 });
  const west = b.turm('Westturm', -42, -25, 7.5, 48, 45, { ...h, helm: 22, kammer: 3 }), beiw = b.turm('Warte', -50, -20, 3.6, 48, 60, { helm: 16, dick: 1.5, fenster: 4, kammer: 5, glocke: true });
  const tor1 = b.turm('Torturm', -46, 22, 4.6, 44, 30, { helm: 15, kammer: 2 }), tor2 = b.turm('Torturm', -46, 33, 4.6, 44, 30, { helm: 15 }), saal = b.halle('Torhalle', -42, 22, 13, 11, 44, 20);
  const nadel = b.turm('Nadelturm', 36, -31, 6, 54, 64, { helm: 32, nadel: 1.05, kammer: 6, fenster: 5, st: 8 }), neben = b.turm('Erkerturm', 43, -25, 3.4, 54, 36, { helm: 15, dick: 1.4, fenster: 4, kammer: 3 });
  const halle = b.halle('Rittersaal', 30, 21, 17, 12, 46, 20), ost = b.turm('Ostturm', 45, 33, 5, 46, 42, { ...h, helm: 18, kammer: 3 }), klein = b.turm('Wachturm', 31, 34, 3.4, 46, 26, { helm: 13, dick: 1.4, fenster: 4, kammer: 2 });
  const V = [b.viadukt(-104, 12, -50, 26, 47, { breit: 3.6, name: 'Zufahrt' }), b.viadukt(-36, -21, -4, -4, 66), b.viadukt(-34, 25, -4, 6, 63), b.viadukt(11, -8, 32, -27, 68), b.viadukt(12, 7, 34, 23, 62), b.viadukt(-43, -18, -44, 18, 58), b.viadukt(37, -25, 38, 22, 61)];
  const S = [b.steg(-36, -22, -4, -3, 86), b.steg(12, -6, 32, -28, 97), b.steg(40, -27, 45, 29, 80)];
  b.turm('Wolkenwarte', -20, 2, 4, 108, 11, { helm: 14, schwebt: true, fenster: 5, soll: 0.26 }); b.turm('Wolkenwarte', 22, 2, 3.4, 116, 9, { helm: 12, schwebt: true, fenster: 4, soll: 0.26 });
  for (const v of V) { const id = v[v.length >> 1], q = [...mitte(w, id)]; if (q.length) b.klotz('schluss', q[0] - 1, q[1] - 2, q[2] - 1, id); } for (const id of S) { const q = mitte(w, id); if (q.length) b.klotz('schluss', q[0] - 1, q[1] - 2, q[2] - 1, id); }
  for (const [art, id, dx, dz, y] of [['pulver', west, -1, 0, 64], ['pulver', nadel, 1, 0, 72], ['pulver', nadel, 0, -1, 84], ['pulver', hoch, 0, 1, 78], ['pulver', hoch, 1, 0, 74], ['pulver', ost, 1, 0, 60], ['pulver', tor1, -1, 0, 56], ['pulver', halle[0], 0, 1, 56],
    ['schluss', saal[0], 0, 1, 56], ['schluss', halle[1], 0, 1, 58], ['platte', hoch, 0, 1, 102], ['platte', hoch, -1, 0, 102], ['platte', west, 0, -1, 83], ['platte', nadel, 1, 0, 105]]) b.einsetzen(art, id, dx, dz, y);
  for (const [id, dx, dz, y, h, d] of [[hoch, 0, 1, 90, 18, 2], [hoch, 0, -1, 90, 18, 2], [west, -1, 0, 70, 13, 1], [west, 0, -1, 70, 13, 1], [nadel, 1, 0, 100, 16, 1], [nadel, 0, -1, 100, 16, 1], [ost, 0, 1, 68, 12, 1], [ost, 1, 0, 68, 12, 1]]) b.banner(id, dx, dz, y, h, d);
  quadern(w, b, 0); verstecke(w, b); hof(w, b, NADELN.map(([x, z, r]) => [x, z, r * 0.95, r * 0.95]), ['baum', 'statue', 'faesser', 'becken', 'stand', 'baum', 'puppe', 'karren', 'brunnen'], 26);
}
function mitte(w, id) { let n = 0, X = 0, Z = 0, top = 0; for (let i = 0; i < w.p.length; i++) if (w.p[i] === id) { const y = Math.floor(i / (NX * NZ)) + Y0; if (y >= top) { if (y > top) { top = y; n = X = Z = 0; } n++; X += i % NX + X0; Z += Math.floor(i / NX) % NZ + Z0; } } return n ? [Math.round(X / n), top - 1, Math.round(Z / n)] : []; }

// ---- Verzeichnis: Gelände, Aussichtspunkte (Winkel ab Norden im Uhrzeigersinn, Abstand, Höhe), Sperrgebiet -----------
export const HOF = [36, 45, 52];
const rauh = (e, x, z, r) => e + (r(x * 0.06 + 9, z * 0.06) - 0.5) * 0.16, sporn = (x, z, r) => rauh(Math.hypot(x / 52, z / 42), x, z, r), tafel = (x, z, r) => rauh(Math.hypot(x / 57, z / 40), x, z, r);
export const BURGEN = {
  sporn: {
    name: 'Bergsporn', pulver: 40, text: 'Ritterburg mit Brücke und schwebenden Türmen.', frei: 58, sperr: sporn, baue: bergsporn,
    form(x, z, y, r) {
      const e = sporn(x, z, r); if (e >= 1.02) return mix(y, HOF[0], stufe(1.3, 1.02, e) * (0.92 + 0.08 * stufe(1.1, 1, e)));
      return Math.max(HOF[0], mix(HOF[0], HOF[1], stufe(1.12, 1, Math.hypot((x - 5) / 27, (z + 4) / 23))), mix(HOF[1], HOF[2], stufe(1.15, 1, Math.max(Math.abs(x - 14), Math.abs(z + 8)) / 11)));
    },
    plaetze: [{ name: 'Südwiese', a: 176, d: 128, y: 16 }, { name: 'Räuberkanzel', a: 137, d: 141, y: 41 }, { name: 'Ostgrund', a: 96, d: 120, y: 12 }, { name: 'Falkenjoch', a: 62, d: 150, y: 62 }, { name: 'Nordkar', a: 14, d: 132, y: 24 }, { name: 'Wolfsstein', a: 332, d: 148, y: 54 }, { name: 'Brückenkopf', a: 271, d: 122, y: 37 }, { name: 'Galgenhöhe', a: 222, d: 146, y: 48 }],
  },
  dom: {
    name: 'Dornendom', pulver: 50, text: 'Gotische Kathedralenfestung mit Nadelturm.', frei: 76, sperr: tafel, baue: kathedrale,
    form(x, z, y, r) { const e = tafel(x, z, r); return e < 1.02 ? DOM : mix(y, DOM, stufe(1.34, 1.02, e) ** 1.3 * (0.94 + 0.06 * stufe(1.1, 1, e))); },
    plaetze: [{ name: 'Pilgerwiese', a: 236, d: 134, y: 24 }, { name: 'Kreuzweg', a: 272, d: 142, y: 40 }, { name: 'Rabenzinne', a: 312, d: 150, y: 66 }, { name: 'Mönchsgrund', a: 356, d: 124, y: 20 }, { name: 'Eiskanzel', a: 42, d: 146, y: 56 }, { name: 'Morgentor', a: 88, d: 138, y: 34 }, { name: 'Dornhöhe', a: 134, d: 148, y: 60 }, { name: 'Quellgrund', a: 182, d: 122, y: 14 }],
  },
  nadeln: {
    name: 'Himmelsbrücken', pulver: 50, text: 'Fünf Felsnadeln, verbunden durch hohe Viadukte.', frei: 80, sperr: (x, z) => Math.hypot(x / 47, z / 43), baue: brueckenburg,
    form(x, z, y, r) { y = mix(y, 6 + r(x * 0.05, z * 0.05) * 7, stufe(88, 66, Math.hypot(x, z * 1.08))); for (const [px, pz, pr, py] of NADELN) { const e = Math.hypot(x - px, z - pz) / pr + (r(x * 0.12 + px, z * 0.12) - 0.5) * 0.18; y = e < 1.06 ? py : Math.max(y, mix(0, py - 3, stufe(1.85, 1.04, e) ** 1.25)); } return y; },
    plaetze: [{ name: 'Nebelufer', a: 200, d: 126, y: 26 }, { name: 'Zollstein', a: 262, d: 126, y: 45 }, { name: 'Sturmkanzel', a: 306, d: 148, y: 68 }, { name: 'Nordschlucht', a: 350, d: 122, y: 24 }, { name: 'Adlerhorst', a: 38, d: 150, y: 74 }, { name: 'Ostwand', a: 84, d: 136, y: 46 }, { name: 'Drachenzahn', a: 128, d: 148, y: 60 }, { name: 'Hirtenalm', a: 165, d: 142, y: 40 }],
  },
};
