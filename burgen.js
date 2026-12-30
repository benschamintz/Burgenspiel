// Baumeister: Türme, Mauern, Hallen, Brücken und die Burgen mit ihrem Gelände. Läuft in Node, ohne Grafik.
import { hof, stelle, turmzimmer } from './deko.js';
import { M, SONDER, X0, Y0, Z0, NX, NY, NZ, idx, ort, drin, boden, hash, clamp, rng, stufe, offenesHerz, panzere } from './welt.js';
import { um } from './land.js';

const mix = (a, b, t) => a + (b - a) * t;
// Ausbaustufen 1 bis 5: ab = Stufe, ab der ein Bauteil steht. Türme wachsen mit, eine Stufe vorher steht dort eine Baustelle.
const WUCHS = [0, 0.56, 0.7, 0.86, 1.02, 1.3], WAFFE_AB = 3;
// Besatzung je Stufe: II bringt den ersten Schützen, III die Spezialwaffe, IV das Katapult, V von allem mehr
export const BESATZUNG = { balliste: [0, 1, 2, 3, 3, 3], katapult: [0, 0, 0, 0, 1, 2], schuetze: [0, 0, 1, 1, 1, 2] };
// Meisterschützen stehen in hölzernen Erkern hoch an den Türmen, jeder dort, wo er möglichst viele Stellungen sieht
export function besetze(w) {
  const soll = BESATZUNG.schuetze[w.stufe]; if (!soll) return; const b = bauer(w), { m, p } = w, box = new Map(), wahl = [];
  for (let i = 0; i < m.length; i++) if (m[i]) { const t = w.teile[p[i]]; if (t.art !== 'turm' || t.name === 'Bastion') continue; const [x, y, z] = ort(i); let q = box.get(t.id); if (!q) box.set(t.id, q = [999, -999, 999, -999, 999, -999]); if (x < q[0]) q[0] = x; if (x > q[1]) q[1] = x; if (y < q[2]) q[2] = y; if (y > q[3]) q[3] = y; if (z < q[4]) q[4] = z; if (z > q[5]) q[5] = z; }
  const ziele = w.plaetze.map(o => { const [x, z] = um(o.a, o.d); return [x, boden(w, x, z) + 2.8, z]; }), frei = (A, B) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); for (let t = 3; t < l; t++) { const k = t / l, x = mix(A[0], B[0], k), y = mix(A[1], B[1], k), z = mix(A[2], B[2], k); if (b.get(Math.floor(x), Math.floor(y), Math.floor(z)) || y < boden(w, x, z)) return false; } return true; };
  for (const [id, [x0, x1, y0, y1, z0, z1]] of box) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const h of [0.74, 0.66, 0.58, 0.5, 0.42]) {
    const y = Math.round(mix(Math.max(y0, boden(w, (x0 + x1) / 2, (z0 + z1) / 2)), y1, h)), mitte = dx ? (z0 + z1) >> 1 : (x0 + x1) >> 1, rand = r => (dx ? [r, y, mitte] : [mitte, y, r]); let r = dx > 0 ? x1 : dx < 0 ? x0 : dz > 0 ? z1 : z0, n = 0; while (n++ < 14 && p[idx(...rand(r))] !== id) r -= dx + dz; if (n > 14) continue;
    const an = (u, v, q) => (dx ? [r + u * dx, y + q, mitte + v] : [mitte + v, y + q, r + u * dz]); let ok = [-1, 0, 1].every(v => { const c = an(0, v, 0); return [M.stein, M.hell, M.prunk, M.dunkel].includes(b.get(...c)) && !w.s[idx(...c)]; }); for (let u = 1; u < 4 && ok; u++) for (let v = -2; v < 3 && ok; v++) for (let q = -2; q < 7 && ok; q++) { const c = an(u, v, q); ok = drin(...c) && !b.get(...c) && c[1] > boden(w, c[0], c[2]) + 4; }
    if (ok) { const c = an(2, 0, 4); wahl.push({ id, an, sicht: ziele.map(z => frei([c[0] + 0.5, c[1], c[2] + 0.5], z)), y }); break; }
  }
  const gedeckt = ziele.map(() => false); for (let n = 0; n < soll && wahl.length; n++) {
    const wert = o => o.sicht.reduce((s, da, i) => s + (da ? (gedeckt[i] ? 0.3 : 1) * (i ? 1 : 1.5) : 0), 0), o = wahl.sort((a, b) => wert(b) - wert(a) || b.y - a.y)[0]; o.sicht.forEach((da, i) => { gedeckt[i] ||= da; }); for (let i = wahl.length; i--;) if (wahl[i].id === o.id) wahl.splice(i, 1);
    b.nimm(o.id); for (let u = 1; u < 4; u++) for (let v = -2; v < 3; v++) { b.set(...o.an(u, v, 0), M.holz); if (u < 3 && Math.abs(v) === 1) b.set(...o.an(u, v, -1), M.holz); if (u === 1 && Math.abs(v) === 1) b.set(...o.an(u, v, -2), M.holz); if (u === 3 || Math.abs(v) === 2) b.set(...o.an(u, v, 1), M.holz); }
    const q = b.sonder('balliste', [[2, 0, 1], [2, 0, 2], [2, 0, 3], [2, 0, 4], [2, 1, 3], [2, -1, 3]].map(c => o.an(...c)), o.id), [x, y, z] = o.an(2, 0, 1); q.typ = 'schuetze'; q.fuss = [x + 0.5, y, z + 0.5];
  }
}
export function bauer(w) {
  const { m, p } = w, S = w.stufe; let teil = 0;
  const b = {
    teil(name, art, soll = 0.3) { w.teile.push({ id: w.teile.length, name, art, soll }); return teil = w.teile.length - 1; },
    nimm(id) { teil = id; },
    set(x, y, z, k) { if (!drin(x, y, z)) return; const i = idx(x, y, z); m[i] = k; p[i] = k ? teil : 0; },
    get: (x, y, z) => (drin(x, y, z) ? m[idx(x, y, z)] : 0),
    // Fundament bis in den Fels
    sockel(x, z, y) { for (let q = y - 1, g = boden(w, x + 0.5, z + 0.5) - 2; q >= g; q--) if (!b.get(x, q, z)) b.set(x, q, z, M.stein); },
  };
  const wuchs = (id, y) => { const t = w.teile[id]; return t.mass ? Math.round(t.fuss + (y - t.fuss) * t.mass) : y; };      // Höhe am voll ausgebauten Turm → Höhe am jetzigen
  b.baustelle = (cx, cz, r, y0) => {
    y0 = Math.min(y0, Math.round(boden(w, cx, cz))); const id = b.teil('Baustelle', 'geruest', 0.2), R = Math.round(r) + 1, X = Math.floor(cx), Q = Math.floor(cz); let n = 0; const an = (x, y, z, k) => { if (!b.get(x, y, z)) { b.set(x, y, z, k); n++; } };
    for (let x = X - R; x <= X + R; x++) for (let z = Q - R; z <= Q + R; z++) { const q = Math.hypot(x + 0.5 - cx, z + 0.5 - cz), ecke = Math.abs(x - X) === R && Math.abs(z - Q) === R, rand = Math.abs(x - X) === R || Math.abs(z - Q) === R; if (q < r && q > r - 1.8) { b.sockel(x, z, y0); for (let y = 0; y < 2 + hash(x, z, 4) * 4; y++) an(x, y0 + y, z, M.stein); } if (ecke) { b.sockel(x, z, y0); for (let y = 0; y < 11; y++) an(x, y0 + y, z, M.holz); } else if (rand && (x + z) % 5) an(x, y0 + 6, z, M.holz); }
    if (!n) w.teile.pop(); return 0;
  };
  // Pulverfass auf dem Boden eines Innenraums, von allen Seiten ummauert
  b.fass = (id, y) => {
    let x0 = 999, x1 = -999, z0 = 999, z1 = -999; for (let q = y - 6; q <= y; q++) for (let z = Z0; z < Z0 + NZ; z++) for (let x = X0; x < X0 + NX; x++) if (drin(x, q, z) && p[idx(x, q, z)] === id) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } if (x1 < x0) return null;
    const cx = (x0 + x1) >> 1, cz = (z0 + z1) >> 1, hart = k => k === M.stein || k === M.hell || k === M.prunk || k === M.licht || k === M.dunkel, wand = (x, z, q, dx, dz) => { for (let r = 1; r < 22; r++) if (hart(b.get(x + dx * r, q, z + dz * r))) return true; return false; };
    for (let q = y; q > y - 16; q--) for (let r = 0; r < 4; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; const X = cx + dx, Q = cz + dz; let ok = true; for (let u = 0; u < 2 && ok; u++) for (let v = 0; v < 2 && ok; v++) ok = hart(b.get(X + u, q - 1, Q + v)) && !hart(b.get(X + u, q, Q + v)) && !hart(b.get(X + u, q + 1, Q + v)) && !w.s[idx(X + u, q, Q + v)] && !w.s[idx(X + u, q + 1, Q + v)];
      if (!ok || w.kammern.some(k => Math.hypot(k.x - X, k.y - q, k.z - Q) < 7) || ![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, c]) => wand(X, Q, q + 1, a, c))) continue;
      if (offenesHerz(w, { x: X + 1, y: q + 1, z: Q + 1 })) continue; const f = b.klotz('pulver', X, q, Q, id); f.R = clamp(Math.min(x1 - x0, z1 - z0) * 0.3, 2.4, 4.4); return f;
    } return null;
  };
  b.sonder = (art, felder, id = teil) => { const q = { id: w.sonder.length, art, teil: id, hp: SONDER[art][1], da: true, vox: [] }; let a = 0, c = 0, e = 0; q.x0 = q.y0 = q.z0 = 999; for (const [x, y, z] of felder) if (drin(x, y, z)) { const i = idx(x, y, z); m[i] = M[art]; p[i] = id; w.s[i] = q.id; q.vox.push(i); a += x; c += y; e += z; q.x0 = Math.min(q.x0, x); q.y0 = Math.min(q.y0, y); q.z0 = Math.min(q.z0, z); } const n = q.vox.length; Object.assign(q, { x: a / n + 0.5, y: c / n + 0.5, z: e / n + 0.5 }); w.sonder.push(q); return q; };
  b.klotz = (art, x, y, z, id) => { const f = [], g = SONDER[art][0]; for (let a = 0; a < g; a++) for (let c = 0; c < g; c++) for (let e = 0; e < g; e++) f.push([x + a, y + c, z + e]); return b.sonder(art, f, id); };
  // Setzt einen Klotz bündig in die Außenseite eines Bauteils, von der Himmelsrichtung (dx, dz) aus gesehen
  b.einsetzen = (art, id, dx, dz, y) => {
    if (!id) return null; y = wuchs(id, y); if (art === 'pulver') return b.fass(id, y);
    let x0 = 999, x1 = -999, z0 = 999, z1 = -999; for (let z = Z0; z < Z0 + NZ; z++) for (let x = X0; x < X0 + NX; x++) if (p[idx(x, y, z)] === id) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } if (x1 < x0) return null;
    const g = SONDER[art][0], h = g >> 1; let x = Math.floor((x0 + x1) / 2), z = Math.floor((z0 + z1) / 2); if (dx) x = dx > 0 ? x1 : x0; else z = dz > 0 ? z1 : z0; while (p[idx(x, y, z)] !== id) { x -= dx; z -= dz; if (x < x0 || x > x1 || z < z0 || z > z1) return null; }
    return b.klotz(art, dx > 0 ? x - g + 1 : dx < 0 ? x : x - h, y, dz > 0 ? z - g + 1 : dz < 0 ? z : z - h, id);
  };
  // Turm, rund oder eckig, mit Geschossdecken, Gesimsen, Wehrgang, Laterne und Spitzhelm
  b.turm = (name, cx, cz, r, y0, h, { eckig = false, helm = 16, dick = 2, fenster = 6, soll = 0.3, dach = M.dach, stein = M.stein, kammer = -1, prunk = false, speier = false, dreh = 0, ab = 1, glocke = false, st = 8, nadel = 1.35, fialen = 0, hurde = false } = {}) => {
    if (S < ab) return S === ab - 1 ? b.baustelle(cx, cz, r, y0) : 0; h = Math.max(14, Math.round(h * WUCHS[S])); helm = helm && Math.round(helm * (0.75 + 0.25 * WUCHS[S])); if (kammer >= 0) kammer = Math.max(1, Math.min(kammer, Math.floor((h - 6) / st)));
    const id = b.teil(name, 'turm', soll); Object.assign(w.teile[id], { fuss: y0, mass: WUCHS[S] }); const R = Math.ceil(r + 3), d = (x, z) => { const a = x + 0.5 - cx, c = z + 0.5 - cz; return eckig ? Math.max(Math.abs(a), Math.abs(c)) : Math.hypot(a, c); };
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
    return id;
  };
  // Banner an der Außenseite, hängt frei vor der Wand herab
  b.banner = (id, dx, dz, y, h, breit = 1) => {
    if (!id) return; y = wuchs(id, y); h = Math.max(5, Math.round(h * (w.teile[id].mass || 1)));
    let aussen = -999, mx = 0, n = 0; const t = p => (dx ? p[2] : p[0]); for (let q = Y0; q < y + 1; q++) if (q > y - h) for (let z = Z0; z < Z0 + NZ; z++) for (let x = X0; x < X0 + NX; x++) if (p[idx(x, q, z)] === id) { mx += t([x, 0, z]); n++; } if (!n) return; const m0 = Math.round(mx / n);
    for (let q = y - h + 1; q <= y; q++) for (let z = Z0; z < Z0 + NZ; z++) for (let x = X0; x < X0 + NX; x++) if (p[idx(x, q, z)] === id && Math.abs(t([x, 0, z]) - m0) <= breit) aussen = Math.max(aussen, x * dx + z * dz); aussen++; b.nimm(id);
    const an = (u, q, k) => { const x = dx ? aussen * dx : m0 + u, z = dx ? m0 + u : aussen * dz; if (!b.get(x, q, z)) b.set(x, q, z, k); }; for (let u = -breit - 1; u <= breit + 1; u++) an(u, y + 1, M.holz); { const x = dx ? (aussen - 1) * dx : m0, z = dx ? m0 : (aussen - 1) * dz; if (!b.get(x, y + 1, z)) b.set(x, y + 1, z, M.holz); }
    for (let q = 0; q < h; q++) for (let u = -breit; u <= breit; u++) if (q < h - 2 + (breit - Math.abs(u) ? 2 : 0)) an(u, y - q, Math.abs(q - h * 0.4) + Math.abs(u) < 1.6 ? M.gold : M.stoff);
  };
  // Mauer zwischen zwei Punkten, in Abschnitte geteilt, die einzeln fallen
  b.mauer = (ax, az, bx, bz, y0, h, ab = 1) => {
    if (S < ab - 1) return; if (S < ab) {      // Palisade, wo bald eine Mauer steht
      const L = Math.hypot(bx - ax, bz - az), id = b.teil('Palisade', 'geruest', 0.2); let n = 0; for (let t = 0; t < L; t += 0.5) { const x = Math.floor(ax + (bx - ax) * t / L), z = Math.floor(az + (bz - az) * t / L), g = Math.floor(boden(w, x + 0.5, z + 0.5)) - 1; for (let y = g; y < Math.min(y0, g + 1) + 5 + ((x + z) & 1); y++) if (!b.get(x, y, z)) { b.set(x, y, z, M.holz); n++; } } if (!n) w.teile.pop(); return void id;
    }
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
  b.halle = (name, x0, z0, L, B, y0, h, { laengs = 'x', soll = 0.32, raum = 'tafel', ab = 1 } = {}) => {
    if (S < ab) return []; if (S === 5) h = Math.round(h * 1.16);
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
  b.viadukt = (ax, az, bx, bz, y, { breit = 3, abstand = 13, name = 'Viadukt', ab = 1 } = {}) => {
    if (S < ab) return [];
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / abstand)), w0 = L / n, ux = (bx - ax) / L, uz = (bz - az) / L, ids = Array.from({ length: n + 1 }, () => b.teil(name, 'bruecke', 0.32)), bogen = (d, q, o, dick) => q <= o && q > o - dick - 9 * (1 - Math.sqrt(Math.max(0, 1 - clamp((w0 / 2 - d) / (w0 / 2 - 2), 0, 1) ** 2)));
    for (let x = Math.floor(Math.min(ax, bx) - 4); x <= Math.max(ax, bx) + 4; x++) for (let z = Math.floor(Math.min(az, bz) - 4); z <= Math.max(az, bz) + 4; z++) {
      const t = (x + 0.5 - ax) * ux + (z + 0.5 - az) * uz, s = Math.abs((x + 0.5 - ax) * -uz + (z + 0.5 - az) * ux); if (t < 0 || t > L || s > breit) continue; const i = Math.round(t / w0), d = Math.abs(t - i * w0), g = Math.floor(boden(w, x + 0.5, z + 0.5)) - 2; b.nimm(ids[i]);
      for (let q = g; q < y + (s > breit - 1 ? 2 : 0); q++) { const pf = d < 1.7 + Math.max(0, y - 26 - q) * 0.012 && s < breit - 0.2; if ((pf || q >= y || bogen(d, q, y - 1, 1.6) || (y - g > 40 && s < breit - 0.6 && bogen(d, q, y - 25, 1.2))) && !b.get(x, q, z)) b.set(x, q, z, q === y - 1 || q === y - 26 ? M.hell : M.stein); }
      if (s > breit - 1 && Math.abs(t % 13 - 6.5) < 0.6 && b.get(x, y + 1, z) && !b.get(x, y + 2, z)) { b.set(x, y + 2, z, M.eisen); b.set(x, y + 3, z, M.feuer); }
    }
    return ids;
  };
  // Freitragender Steg hoch zwischen zwei Türmen
  b.steg = (ax, az, bx, bz, y, name = 'Hochsteg', ab = 5) => {
    if (S < ab) return 0;
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, id = b.teil(name, 'bruecke', 0.32); w.teile[id].enden = [[ax, y, az], [bx, y, bz]];
    for (let x = Math.floor(Math.min(ax, bx) - 3); x <= Math.max(ax, bx) + 3; x++) for (let z = Math.floor(Math.min(az, bz) - 3); z <= Math.max(az, bz) + 3; z++) { const t = (x + 0.5 - ax) * ux + (z + 0.5 - az) * uz, s = Math.abs((x + 0.5 - ax) * -uz + (z + 0.5 - az) * ux); if (t < 0 || t > L || s > 2.2) continue; const m = Math.abs(2 * t / L - 1), u = y - 2.5 - 9 * m ** 2.6; for (let q = Math.floor(u); q < y + (s > 1.3 ? 2 : 0); q++) if (!b.get(x, q, z)) b.set(x, q, z, q >= y - 1 ? M.hell : M.stein); }
    return id;
  };
  // Äußerer Festungsring der vollen Ausbaustufe: Türme an den Punkten, Mauern dazwischen, lücken = offene Abschnitte
  b.vorburg = (P, y, h, { luecken = [], r = 5.2, hoch = 27, helm = 16, rund = true, ab = 5, name = 'Außenwerk', kammer = i => (i % 3 === 1 ? 1 : -1), ...o } = {}) => {
    P.forEach((p, i) => { const q = P[i + 1] || (rund ? P[0] : null); if (q && !luecken.includes(i)) b.mauer(...p, ...q, y, h, ab); });
    { const a0 = w.plan.plaetze[0].a * Math.PI / 180, l = P.map((p, i) => [p, P[i + 1], i]).filter(([, q, i]) => q && !luecken.includes(i)).map(([p, q]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]).sort((p, q) => Math.sin(a0) * (q[0] - p[0]) - Math.cos(a0) * (q[1] - p[1])); b.aussen = [l[0], l[l.length >> 1]]; }      // zwei Ballisten stehen auf dem Außenring, eine zur Hauptstellung hin
    return P.map(([x, z], i) => b.turm(name, x, z, r, y, hoch + i * 5 % 7, { helm: helm && helm + i % 3 * 2, fenster: 5, dreh: i * 0.5, kammer: kammer(i), hurde: i % 3 === 0, ab, ...o }));
  };
  // Balliste auf dem höchsten Stein dieser Stelle, Bogen quer zur Schussrichtung (nach außen)
  b.geschuetze = l => {
    l = [...(S === 5 && b.aussen || []), ...l]; const frei = new Set(l);
    for (const typ of ['balliste', 'katapult']) { let n = 0; const stelle = (bau, orte) => { for (const o of orte) if (n < BESATZUNG[typ][S]) { const q = bau(...o); if (q) { q.typ = typ; frei.delete(o); n++; } } }; stelle(b.geschuetz, [...frei]); stelle(b.bastion, l); }
  };
  // Wo noch keine Mauer trägt: freistehende runde Bastion mit Balliste, auf freiem Boden in der Nähe
  b.bastion = (x, z) => {
    let best = null; const frei = (X, Q, y) => { for (let u = -6; u < 7; u++) for (let v = -6; v < 7; v++) if (u * u + v * v < 40) for (let h = 2; h < 22; h++) if (b.get(X + u, y + h, Q + v)) return false; return true; };
    for (let dx = -16; dx < 17; dx += 2) for (let dz = -16; dz < 17; dz += 2) { const X = Math.floor(x) + dx, Q = Math.floor(z) + dz, d = Math.hypot(dx, dz), y = Math.round(boden(w, X + 0.5, Q + 0.5)); if (best && d >= best.d || y < (w.wasser > 0 ? w.wasser + 2 : 2) || !frei(X, Q, y)) continue; best = { X, Q, y, d }; }
    if (!best) return null; const { X, Q, y } = best, oben = y + 12; b.teil('Bastion', 'turm', 0.3);
    for (let u = -4; u < 5; u++) for (let v = -4; v < 5; v++) { const r = Math.hypot(u, v); if (r > 3.7) continue; b.sockel(X + u, Q + v, y); for (let h = y; h <= oben; h++) if (r < 2.9 || h > oben - 3 || h < y + 2) b.set(X + u, h, Q + v, h === oben || h === y + 1 || h === oben - 2 ? M.hell : M.stein); }
    return b.geschuetz(X, Q);
  };
  b.geschuetz = (x, z) => {
    // höchster Stein in der Nähe mit freiem Raum für Podest und Bogen, damit nichts in Türmen oder Dächern steckt
    const X = Math.floor(x), Q = Math.floor(z), belegt = (x, y, z) => { let n = 0; for (let u = -4; u < 5; u++) for (let v = -4; v < 5; v++) if (u * u + v * v < 18) for (let h = 3; h < 8; h++) if (b.get(x + u, y + h, z + v)) n++; return n; }; let best = null;
    for (let dx = -9; dx < 10; dx++) for (let dz = -9; dz < 10; dz++) { const x = X + dx, z = Q + dz, d = Math.hypot(dx, dz); if (d > 9.5 || best && d >= best.wert) continue; let y = Y0 + NY - 14; while (y > 0 && !b.get(x, y, z)) y--; if (![M.stein, M.hell, M.prunk].includes(b.get(x, y, z)) || w.s[idx(x, y, z)] || w.teile[p[idx(x, y, z)]].art === 'geruest' || y < boden(w, x + 0.5, z + 0.5) + 4) continue; const eng = belegt(x, y, z), wert = d + eng * 0.6; if (eng < 9 && wert < (best ? best.wert : 16)) best = { x, y, z, wert }; }
    if (!best) return null; const { y } = best; x = best.x; z = best.z; const id = p[idx(x, y, z)], quer = Math.abs(x) < Math.abs(z) * 1.3, f = [];
    f.push([x, y + 1, z], [x + 1, y + 1, z], [x - 1, y + 1, z], [x, y + 1, z + 1], [x, y + 1, z - 1], [x, y + 2, z]); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) f.push([x + u, y + 3, z + v]); for (let v = -3; v < 4; v++) f.push(quer ? [x + v, y + 4, z] : [x, y + 4, z + v]);
    const q = b.sonder('balliste', f.filter(([a, h, c]) => !b.get(a, h, c)), id); q.fuss = [x + 0.5, y + 1, z + 0.5]; return q;
  };
  // Spezialwaffe an der Außenseite: Schmuck aus Blöcken, in der Mitte der glühende Kern (Sonderbaustein)
  b.wehr = (art, id, dx, dz, y) => {
    if (S < WAFFE_AB || !id) return null; y = wuchs(id, y); b.nimm(id); let n = 0, m0 = 0; const lauf = f => { for (let q = y; q < y + 4; q++) for (let z = Z0; z < Z0 + NZ; z++) for (let x = X0; x < X0 + NX; x++) if (p[idx(x, q, z)] === id && m[idx(x, q, z)] !== M.stoff && m[idx(x, q, z)] !== M.gold) f(x, z); }; lauf((x, z) => { m0 += dx ? z : x; n++; }); m0 = Math.round(m0 / n); let aussen = -999; lauf((x, z) => { if (Math.abs((dx ? z : x) - m0) < 2) aussen = Math.max(aussen, x * dx + z * dz); }); aussen++;
    const an = (u, v, h) => [dx ? (aussen + u) * dx : m0 + v, y + h, dx ? m0 + v : (aussen + u) * dz], set = (u, v, h, k) => b.set(...an(u, v, h), k), kern = (u0, h0) => { const f = []; for (let u = 0; u < 3; u++) for (let v = -1; v < 2; v++) for (let h = 0; h < 3; h++) f.push(an(u0 + u, v, h0 + h)); const q = b.sonder('waffe', f, id); q.richt = [dx, dz]; return q; }, V = (r, f) => { for (let v = -r; v <= r; v++) f(v); };
    V(2, v => { for (let h = 0; h < 4; h++) for (const u of [-1, -2]) { const [x, q, z] = an(u, v, h); if (!b.get(x, q, z)) b.set(x, q, z, M.stein); } });      // sitzt fest auf der Wand, auch unter einem Gesims
    if (art === 'drache') { for (let u = 0; u < 7; u++) V(3, v => { for (let h = 0; h < 7; h++) { const a = Math.abs(v), schaedel = u < 4 && a < 4 - (h > 4 || h < 1) && h < 7, maul = u > 3 && a < 2 && (h > 3 && h < 6 - (u > 5) || h === 0 && u < 6); if (schaedel || maul) set(u, v, h, h > 4 || a > 2 ? M.gold : M.prunk); } }); for (const v of [-3, 3]) { for (let h = 6; h < 11; h++) set(h < 9 ? 1 : 0, v + (h > 8 ? Math.sign(v) : 0), h, M.hell); set(4, Math.sign(v) * 2, 4, M.feuer); } for (const u of [4, 6]) for (const v of [-1, 1]) set(u, v, 3, M.hell); return kern(3, 1); }
    if (art === 'dornen') { V(9, v => { for (let h = -9; h < 10; h++) { const r = Math.hypot(v, h), w = Math.atan2(h, v), b8 = Math.abs(((w * 8 / 6.2832) % 1 + 1) % 1 - 0.5); if (r < 5.4) set(0, v, h, M.stoff); if (r > 1.6 && r < 3.8 && b8 > 0.12) set(1, v, h, M.stoff); if (r >= 5 && r < 9.5 && b8 < 0.09 + (9.5 - r) * 0.02) for (let u = 0; u < 1 + (r > 7 ? 2 : 0); u++) set(u, v, h, M.ranke); } }); return kern(0, -1); }
    if (art === 'sturm') { V(2, v => { for (let u = 0; u < 4; u++) set(u, v, 0, Math.abs(v) > 1 ? M.eisen : M.gold); }); for (let h = 0; h < 12; h++) for (const [u, v] of [[1, -3], [1, 3], [5, 0]]) if (h < 11 - Math.abs(v)) set(u, v, h, h % 4 === 3 ? M.gold : M.eisen); V(3, v => { for (const u of [0, 1, 2, 3, 4, 5]) if (Math.hypot(u - 2, v) > 2.4 && Math.hypot(u - 2, v) < 3.7) set(u, v, -1, M.gold); }); return kern(1, 1); }
    if (art === 'flut') { V(5, v => { for (let h = 0; h < 13; h++) { const r = Math.abs(v) > 3 || h > 10; set(0, v, h, r ? M.hell : (v + 20) % 2 || h % 3 === 0 ? M.eisen : M.dunkel); if (r) set(1, v, h, h % 4 === 3 ? M.gold : M.hell); } }); return kern(0, 7); }
    if (art === 'schmiede') { V(9, v => { for (let h = -9; h < 10; h++) { const r = Math.hypot(v, h), z = Math.abs(((Math.atan2(h, v) * 8 / 6.2832) % 1 + 1) % 1 - 0.5); if (r < 6.6) { set(0, v, h, r > 5 ? M.eisen : r > 3.4 ? M.dunkel : M.gold); if (r > 4.8) set(1, v, h, r > 5.8 ? M.gold : M.eisen); if (r > 2 && r < 5 && (v === 0 || h === 0)) set(1, v, h, M.eisen); } else if (r < 8.8 && z > 0.27) { set(0, v, h, M.eisen); set(1, v, h, M.eisen); } } }); return kern(0, -1); }      // Zahnrad mit Glutkern
    if (art === 'spiegel') { V(6, v => { for (let h = -6; h < 7; h++) { const r = Math.hypot(v, h); if (r < 6.4) { set(0, v, h, r > 5 ? M.gold : M.eisen); if (r > 5) set(1, v, h, M.gold); } else if (r < 8 && (v === 0 || h === 0 || Math.abs(v) === Math.abs(h))) set(0, v, h, M.gold); } }); return kern(0, -1); }
    V(5, v => { for (let h = 0; h < 14; h++) for (let u = 0; u < 4; u++) { const a = Math.abs(v), kopf = Math.hypot(a / 5.4, (h - 7) / 7.4, u / 4.4) < 1, braue = u < 5 && h > 8 && h < 11 && a > 0; if (kopf || braue && a < 5) set(u, v, h, h > 10 || h < 1 ? M.fels : M.hell); } }); for (let h = 5; h < 9; h++) for (let u = 3; u < 6; u++) set(u, 0, h, M.hell); for (const v of [-3, -2, 2, 3]) for (let u = 3; u < 5; u++) set(u, v, 8, M.feuer); return kern(2, 1);
  };
  return b;
}
// Große Quader im doppelten Raster: dicht am Fuß, weiter oben selten
function quadern(w, b, fuss) {
  for (let y = 0; y < NY - 2; y += 2) for (let z = Z0; z < Z0 + NZ - 2; z += 2) for (let x = X0; x < X0 + NX - 2; x += 2) {
    const i = idx(x, y, z), id = w.p[i]; if (w.m[i] !== M.stein || !['turm', 'mauer', 'bruecke'].includes(w.teile[id].art) || hash(x, y, z + 9) > (y - Math.max(boden(w, x, z), fuss - 1) < 7 ? 0.5 : 0.07) * [0, 0.15, 0.35, 0.6, 0.8, 1][w.stufe]) continue;
    let ok = true, aussen = false; for (let k = 0; k < 8; k++) { const X = x + (k & 1), Y = y + (k >> 1 & 1), Z = z + (k >> 2), j = idx(X, Y, Z); if (w.m[j] !== M.stein || w.p[j] !== id || w.s[j]) { ok = false; break; } if (!b.get(X + (k & 1 ? 1 : -1), Y, Z) || !b.get(X, Y, Z + (k >> 2 ? 1 : -1))) aussen = true; }
    if (ok && aussen) b.klotz('quader', x, y, z, id);
  }
}
// Drei der fensterlosen Kammern sind Verstecke, jedes Mal andere. In einem davon steckt das Herz, in den übrigen Kammern lagert Pulver.
const LEBEN = [0, 2, 3, 3, 4, 4];
export function verstecke(w, b) {
  const r = rng(w.seed * 31 + 7), k = w.kammern.map(q => [r(), q]).sort((a, c) => a[0] - c[0]).map(a => a[1]);
  k.forEach((q, i) => { if (i < 3) w.verstecke.push({ name: w.teile[q.teil].name, x: q.x, y: q.y, z: q.z, teil: q.teil, offen: false }); else b.klotz('pulver', Math.floor(q.x) - 1, q.boden, Math.floor(q.z) - 1, q.teil).R = 3.2; });
  for (const q of w.sonder) if (q?.da && q.art === 'pulver' && offenesHerz(w, q)) { q.da = false; for (const i of q.vox) { w.m[i] = w.p[i] = w.s[i] = 0; } }      // Fässer, die man von außen sähe, kommen weg
  const { name, x, y, z, teil } = w.verstecke[0]; w.herzen.push({ name, x, y, z, teil, ort: 0, hp: LEBEN[w.stufe], voll: LEBEN[w.stufe], seit: 0 });
}

const oval = (rx, rz, n, offen) => Array.from({ length: n }, (_, i) => { const v = (180 + offen + (360 - 2 * offen) * i / (n - 1)) * Math.PI / 180; return [Math.cos(v) * rx, Math.sin(v) * rz]; });      // offen = halbe Lücke im Westen

// Eisenwacht: niedrige, wuchtige Festung im Aschenkessel, fast ganz mit Platten gepanzert. Schwach sind Fenster, Fugen und Dächer.
const WERK = [30, 41], PANZER = [0, 0.45, 0.6, 0.75, 0.85, 0.95];
function eisenwacht(w) {
  const b = bauer(w), [a, m] = WERK, E = { eckig: true, dach: M.eisen, nadel: 0.7, soll: 0.32, dick: 3 }, X = 39, Z = 28;
  b.mauer(-X, -Z, X, -Z, a, 17, 3); b.mauer(X, -Z, X, Z, a, 17, 2); b.mauer(X, Z, -X, Z, a, 17); b.mauer(-X, -Z, -X, -7, a, 17, 3); b.mauer(-X, 7, -X, Z, a, 17);
  const tor = b.halle('Panzerpforte', -X - 4, -6, 11, 12, a, 20), guss = b.halle('Gießhalle', -21, 4, 34, 12, m, 19), lager = b.halle('Barrenlager', 14, -24, 18, 10, a, 15, { ab: 3 });
  const T = [[-X, -Z, 3], [X, -Z, 3], [X, Z, 1], [-X, Z, 1]].map(([x, z, ab], i) => b.turm('Panzerturm', x, z, 7, a, 33 + i % 2 * 6, { ...E, helm: 9, kammer: 2, fenster: 5, ab, glocke: i === 2 }));
  const N = [[0, -Z, 3], [2, Z, 2], [X, 0, 2]].map(([x, z, ab], i) => b.turm('Nietturm', x, z, 5, a, 28 + i * 3, { ...E, dick: 2, helm: 7, kammer: 1, ab }));
  const kern = b.turm('Eisenturm', 6, -8, 10.5, m, 56, { ...E, helm: 15, kammer: 4, prunk: true, st: 9, fialen: 9, speier: true });
  const S = [[-16, -9, 58, 1], [-9, -17, 46, 2], [24, -15, 66, 3], [25, 5, 50, 4]].map(([x, z, h, ab], i) => { const id = b.turm('Schlot', x, z, 3.4, m, h, { helm: 0, dick: 1.6, fenster: 3, st: 12, dreh: i, ab }); if (id && w.teile[id].art === 'turm') { b.nimm(id); const oben = m + Math.max(14, Math.round(h * WUCHS[w.stufe])) - 1; for (let u = -2; u < 3; u++) for (let v = -2; v < 3; v++) if (u * u + v * v < 6) b.set(Math.floor(x) + u, oben, Math.floor(z) + v, M.feuer); } return id; });
  b.steg(-14, -9, -4, -8, 74, 'Rohrbrücke', 3); b.steg(16, -9, 24, -14, 82, 'Rohrbrücke', 4);
  for (const [art, id, dx, dz, y] of [['pulver', T[2], 0, 1, a + 14], ['pulver', T[3], 0, 1, a + 14], ['pulver', T[0], -1, 0, a + 12], ['pulver', kern, 0, 1, m + 24], ['pulver', kern, 1, 0, m + 38], ['pulver', N[1], 0, 1, a + 18], ['pulver', guss[1], 0, 1, m + 11], ['schluss', tor[0], -1, 0, a + 13], ['schluss', guss[0], 0, 1, m + 12]]) b.einsetzen(art, id, dx, dz, y);
  for (const [id, dx, dz, y, h, d] of [[kern, 0, 1, m + 45, 18, 2], [kern, -1, 0, m + 45, 18, 2], [T[3], 0, 1, a + 24, 12, 1], [T[2], 1, 0, a + 26, 12, 1]]) b.banner(id, dx, dz, y, h, d);
  b.vorburg([[-62, -9], [-62, -34], [-34, -48], [0, -50], [36, -48], [60, -34], [62, 0], [60, 34], [36, 48], [0, 50], [-34, 48], [-62, 34], [-62, 11]], a - 9, 15, { ...E, dick: 2, rund: false, helm: 7, r: 5, hoch: 26, name: 'Bollwerk', kammer: i => (i % 7 === 3 ? 1 : -1) });
  b.geschuetze([[-20, Z], [22, Z], [X, -14], [X, 14], [-18, -Z], [-X, 18]]); b.wehr('schmiede', kern, 0, 1, m + 30);
  panzere(w, { arten: ['turm', 'mauer'], anteil: PANZER[w.stufe] }); quadern(w, b, a); verstecke(w, b); hof(w, b, [[-28, -16, 8, 14], [-6, 22, 30, 4], [30, 16, 6, 10], [0, -23, 14, 4]], ['faesser', 'karren', 'becken', 'faesser', 'puppe', 'stand', 'truhe', 'stein'], 26);
}

// Bergsporn-Burg: äußerer Ring, Torhaus mit Brücke, Palas, Kapelle im Norden, Bergfried
function bergsporn(w) {
  const b = bauer(w), [a, m, o] = HOF;
  const ring = [[-34, -21], [-13, -33], [15, -34], [37, -21], [44, 3], [31, 25], [6, 35], [-22, 30]];
  const RAB = [2, 3, 4, 3, 2, 3, 1, 1]; b.mauer(-46, -6, ...ring[0], a, 15, 2); b.mauer(-46, 10, ...ring[7], a, 15);
  for (let i = 0; i < 7; i++) b.mauer(...ring[i], ...ring[i + 1], a, 15 + (i > 2 && i < 5 ? 3 : 0), Math.max(RAB[i], RAB[i + 1]));
  const br = w.teile.length; b.bruecke(-106, -49, 2, a); const brueckenbogen = br + 2;
  // Oberhof
  b.mauer(-20, 14, -20, -20, m - 4, 14, 3); b.mauer(8, 18, 27, 12, m - 4, 15); b.mauer(27, 12, 31, -12, m - 4, 15);
  const pal = b.halle('Palas', -20, 5, 27, 13, m, 19);
  const kap = b.halle('Kapelle', -18, -25, 20, 11, m - 3, 17, { ab: 2 });
  const T = ring.map(([x, z], i) => b.turm(['Nordwestturm', 'Nordturm', 'Falkenturm', 'Nordostturm', 'Ostturm', 'Südostturm', 'Südturm', 'Südwestturm'][i], x, z, i % 3 === 1 ? 5.5 : 5, a, 25 + [0, 7, -1, 0, 9, 2, 6, 0][i], { helm: 15 + [0, 5, -3, 0, 6, 4, 2, 0][i], kammer: [-1, 2, -1, -1, 3, 2, 2, -1][i], dreh: i * 0.4, glocke: i === 1, ab: RAB[i] }));
  b.turm('Torturm', -46, -6, 5, a, 27, { helm: 13 }); b.turm('Torturm', -46, 10, 5, a, 27, { helm: 13 });
  const tor = b.teil('Torhaus', 'halle', 0.3);
  for (let x = -49; x < -42; x++) for (let z = -2; z < 6; z++) { b.sockel(x, z, a); for (let y = 0; y < 21; y++) { const c = Math.abs(z + 0.5 - 2), auf = y < 8 && Math.hypot(c, Math.max(0, y - 5)) < 3; if (auf) { if (x === -47) b.set(x, a + y, z, (z + y) % 2 ? M.eisen : M.luft); else if (x === -45) b.set(x, a + y, z, M.holz); else b.set(x, a + y, z, M.luft); } else if (y < 19 || (z & 1)) b.set(x, a + y, z, x === -49 && y > 11 && y < 16 && c < 2 ? M.licht : y === 18 ? M.hell : M.stein); } }
  const kt = b.turm('Kapellenturm', -18, -20, 4.5, m - 3, 36, { helm: 22, kammer: 3, fenster: 5, ab: 2 });
  const tt = b.turm('Treppenturm', 9, 13, 4, m, 32, { helm: 18, kammer: 2 });
  const bf = b.turm('Bergfried', 14, -8, 9, o, 47, { eckig: true, helm: 30, dick: 3, soll: 0.34, kammer: 4, prunk: true });
  for (const [x, z] of [[5, -17], [23, -17], [5, 1], [23, 1]]) b.turm('Erker', x, z, 3, o - 2, 53, { helm: 13, dick: 1.4, fenster: 4, soll: 0.26, ab: 4 });
  for (const [art, id, dx, dz, y] of [['pulver', T[2], 0, -1, 48], ['pulver', T[4], 1, 0, 50], ['pulver', T[7], 0, 1, 47], ['pulver', T[0], -1, 0, 48], ['pulver', pal[0], 0, 1, 57], ['pulver', bf, 1, 0, 70], ['pulver', bf, 0, 1, 74],
    ['schluss', brueckenbogen, 0, 1, a - 3], ['schluss', tor, -1, 0, a + 13], ['schluss', pal[2], 0, 1, m + 12], ['schluss', kap[0], 0, -1, m + 8], ['platte', bf, 1, 0, o + 34], ['platte', bf, 0, -1, o + 34], ['platte', kt, -1, 0, m + 24], ['platte', T[6], 1, 0, a + 18]]) b.einsetzen(art, id, dx, dz, y);
  for (const [id, dx, dz, y, h, d] of [[bf, 0, 1, o + 30, 17, 2], [bf, -1, 0, o + 30, 17, 2], [T[6], 0, 1, a + 14, 9, 1], [T[4], 1, 0, a + 21, 11, 1], [T[1], 0, -1, a + 14, 9, 1], [T[7], 0, 1, a + 21, 9, 1], [tor, -1, 0, a + 19, 5, 1]]) b.banner(id, dx, dz, y, h, d);
  b.vorburg(oval(63, 50, 9, 17), a - 12, 13, { luecken: [8] });
  b.geschuetze([[-34, 20], [18, 30], [1, -33], [40, -9], [-8, 32], [-40, -13]]); b.wehr('drache', bf, 0, 1, o + 34);
  quadern(w, b, a); verstecke(w, b); hof(w, b, [[-32, 4, 12, 14], [-24, -22, 14, 8], [30, 14, 12, 10], [-8, 24, 16, 8], [34, -8, 6, 14]], ['baum', 'brunnen', 'stand', 'karren', 'statue', 'zelt', 'faesser', 'puppe', 'baum', 'stand'], 22);
}

// Gotische Kathedralenfestung: Doppelturmfront, Langhaus mit Strebebögen, Querhaus, Nadelturm über der Vierung
const DOM = 44;
function kathedrale(w) {
  const b = bauer(w), a = DOM, got = { eckig: true, st: 14, nadel: 1.05, fialen: 13, fenster: 4 };
  const ring = Array.from({ length: 10 }, (_, i) => { const v = (i + 0.5) / 10 * 6.2832; return [Math.cos(v) * 50, Math.sin(v) * 31]; }), offen = 4, AB = [3, 2, 2, 4, 4, 4, 2, 2, 3, 3];
  ring.forEach((p, i) => { const q = ring[(i + 1) % 10]; if (i !== offen) b.mauer(...p, ...q, a, 9, Math.max(AB[i], AB[(i + 1) % 10])); });
  const lang = b.halle('Langhaus', -28, -8, 60, 16, a, 35, { raum: 'kirche' }), sn = b.halle('Seitenschiff', -26, -16, 27, 8, a, 15, { ab: 2 }), ss = b.halle('Seitenschiff', -26, 8, 27, 8, a, 15, { ab: 2 }), quer = b.halle('Querhaus', 3, -25, 50, 12, a, 30, { laengs: 'z', ab: 3 });
  for (const s of [-1, 1]) for (const x of w.stufe > 1 ? [-22, -13, -4, 24] : []) {      // Strebepfeiler mit Fiale und fliegendem Bogen
    b.teil('Strebebogen', 'mauer', 0.3); const z0 = s * 22; for (let u = 0; u < 3; u++) for (let v = -1; v < 2; v++) { b.sockel(x + u, z0 + v, a); for (let y = 0; y < 27; y++) b.set(x + u, a + y, z0 + v, y % 9 === 8 ? M.hell : M.stein); for (let y = 0; y < 8; y++) if (Math.max(Math.abs(u - 1), Math.abs(v)) < 1.8 - y * 0.22) b.set(x + u, a + 27 + y, z0 + v, M.dach); }
    for (let q = 9; q < 21; q++) { const t = (q - 9) / 12, o = Math.round(30 - t * 8); for (let y = o - 2; y <= o; y++) if (!b.get(x + 1, a + y, s * q)) b.set(x + 1, a + y, s * q, y === o ? M.hell : M.stein); }
  }
  const west = b.teil('Westwerk', 'halle', 0.3); for (let x = -38; x < -28; x++) for (let z = -6; z < 6; z++) { b.sockel(x, z, a); const c = Math.abs(z + 0.5); for (let y = 0; y < 42; y++) { const tor = y < 13 && c < 3.4 - Math.max(0, y - 6) * 0.5, rose = Math.hypot(c, y - 26); if (tor && x < -34) b.set(x, a + y, z, x === -35 ? M.holz : M.luft); else if (x < -36 || x > -31 || y === 41 || y === 0) b.set(x, a + y, z, x < -36 && rose < 5 ? (rose > 4.3 || (rose > 1 && Math.floor((Math.atan2(y - 26, z + 0.5) + 3.1416) * 3) % 3 === 0) ? M.hell : M.licht) : y % 14 === 13 ? M.hell : M.stein); } }
  const tn = b.turm('Nordwestturm', -34, -13, 6.5, a, 64, { ...got, helm: 32, kammer: 3, speier: true }), ts = b.turm('Südwestturm', -34, 13, 6.5, a, 64, { ...got, helm: 32, kammer: 2, speier: true, glocke: true });
  const chor = b.turm('Chorturm', 35, 0, 8, a, 38, { st: 12, helm: 20, nadel: 1.1, fenster: 9, kammer: 2, dreh: 0.3 });
  const kranz = [[43, -8], [45, 0], [43, 8], [33, -12], [33, 12]].map(([x, z], i) => b.turm('Kranzkapelle', x, z, 3, a, 18 + i % 2 * 4, { helm: 13, dick: 1.4, fenster: 4, nadel: 1.1, ab: 4 }));
  const vier = b.turm('Vierungsturm', 9, 0, 7.5, a, 74, { ...got, helm: 36, dick: 3, soll: 0.34, kammer: 4, speier: true, prunk: true, stein: M.prunk, fialen: 16, ab: 3 });
  for (const [x, z] of [[9, -27], [9, 26]]) b.turm('Querhausturm', x, z, 3.2, a, 46, { helm: 18, dick: 1.4, fenster: 4, st: 10, nadel: 1.1, ab: 5 });
  const T = ring.map(([x, z], i) => b.turm('Wehrturm', x, z, 3.6, a, 17 + i % 3 * 4, { helm: 14, dick: 1.6, fenster: 5, nadel: 1.1, kammer: [1, 4, 6, 8].includes(i) ? 1 : -1, ab: AB[i] }));
  for (const [art, id, dx, dz, y] of [['pulver', tn, 0, -1, a + 17], ['pulver', ts, 0, 1, a + 20], ['pulver', chor, 1, 0, a + 27], ['pulver', vier, 1, 0, a + 55], ['pulver', lang[1], 0, 1, a + 21], ['pulver', T[2], 0, 1, a + 8], ['pulver', T[7], 0, -1, a + 8],
    ['schluss', west, -1, 0, a + 14], ['schluss', lang[2], 0, -1, a + 24], ['schluss', quer[0], 0, -1, a + 20], ['schluss', quer[quer.length - 1], 0, 1, a + 20], ['platte', vier, 0, 1, a + 61], ['platte', vier, -1, 0, a + 61], ['platte', tn, -1, 0, a + 46], ['platte', chor, 0, 1, a + 28]]) b.einsetzen(art, id, dx, dz, y);
  for (const [id, dx, dz, y, h, d] of [[tn, -1, 0, a + 38, 20, 2], [ts, -1, 0, a + 24, 18, 2], [tn, 0, -1, a + 38, 20, 2], [ts, 0, 1, a + 24, 18, 2], [vier, 0, 1, a + 54, 16, 2], [vier, 0, -1, a + 54, 16, 2], [quer[0], 0, -1, a + 27, 14, 1], [quer[quer.length - 1], 0, 1, a + 27, 14, 1]]) b.banner(id, dx, dz, y, h, d);
  b.nimm(lang[lang.length - 1]); stelle(b, 'altar', 24, a + 1, -1, true); b.teil('Wächter', 'deko', 0); for (const z of [-9, 5]) stelle(b, 'riese', -44, a, z);
  b.vorburg(oval(63, 46, 10, 16), a - 13, 12, { luecken: [9], nadel: 1.1, helm: 20 });
  b.geschuetze([[-15, 28], [-15, -29], [38, 17], [38, -18], [15, 30], [15, -30], [-34, 13]]); b.wehr('dornen', west, -1, 0, a + 26);
  quadern(w, b, a); verstecke(w, b); hof(w, b, [[-10, -24, 34, 7], [-10, 24, 34, 7], [26, 18, 12, 7], [26, -18, 12, 7]], ['grab', 'baum', 'stein', 'statue', 'grab', 'stein', 'becken', 'grab', 'karren', 'brunnen'], 34, 'Friedhof');
}

// Brückenburg: fünf Felsnadeln, verbunden durch hohe Viadukte und Stege
const NADELN = [[4, 0, 18, 60], [-42, -25, 13, 48], [-40, 27, 12.5, 44], [36, -31, 12, 54], [38, 27, 12.5, 46], [0, 47, 9.5, 40], [2, -48, 9.5, 48]];
function brueckenburg(w) {
  const b = bauer(w), h = { hurde: true };
  const hoch = b.turm('Hochburg', 4, 0, 9, 60, 54, { ...h, eckig: true, helm: 27, dick: 3, soll: 0.34, kammer: 4, prunk: true, stein: M.prunk, nadel: 1.15 });
  for (const [x, z, k] of [[-6, -10, 40], [14, -10, 30], [-6, 10, 32], [14, 10, 44]]) b.turm('Seitenturm', x, z, 3.6, 60, k, { helm: 17, dick: 1.5, fenster: 5, nadel: 1.1, ab: k > 35 ? 2 : 4 });
  const west = b.turm('Westturm', -42, -25, 7.5, 48, 45, { ...h, helm: 22, kammer: 3 }), beiw = b.turm('Warte', -50, -20, 3.6, 48, 60, { helm: 16, dick: 1.5, fenster: 4, kammer: 5, glocke: true, ab: 4 });
  const tor1 = b.turm('Torturm', -46, 22, 4.6, 44, 30, { helm: 15, kammer: 2 }), tor2 = b.turm('Torturm', -46, 33, 4.6, 44, 30, { helm: 15 }), saal = b.halle('Torhalle', -42, 22, 13, 11, 44, 20);
  const nadel = b.turm('Nadelturm', 36, -31, 6, 54, 64, { helm: 32, nadel: 1.05, kammer: 6, fenster: 5, st: 8, ab: 3 }), neben = b.turm('Erkerturm', 43, -25, 3.4, 54, 36, { helm: 15, dick: 1.4, fenster: 4, kammer: 3, ab: 3 });
  const halle = b.halle('Rittersaal', 30, 21, 17, 12, 46, 20, { ab: 2 }), ost = b.turm('Ostturm', 45, 33, 5, 46, 42, { ...h, helm: 18, kammer: 3, ab: 2 }), klein = b.turm('Wachturm', 31, 34, 3.4, 46, 26, { helm: 13, dick: 1.4, fenster: 4, kammer: 2, ab: 3 });
  const V = [b.viadukt(-104, 12, -50, 26, 47, { breit: 3.6, name: 'Zufahrt' }), b.viadukt(-36, -21, -4, -4, 66), b.viadukt(-34, 25, -4, 6, 63), b.viadukt(11, -8, 32, -27, 68, { ab: 3 }), b.viadukt(12, 7, 34, 23, 62, { ab: 2 }), b.viadukt(-43, -18, -44, 18, 58, { ab: 4 }), b.viadukt(37, -25, 38, 22, 61, { ab: 4 })];
  const S = [b.steg(-36, -22, -4, -3, 86, 'Hochsteg', 4), b.steg(12, -6, 32, -28, 97), b.steg(40, -27, 45, 29, 80)];
  for (const v of V) { const id = v[v.length >> 1], q = mitte(w, id); if (q?.length) b.klotz('schluss', q[0] - 1, q[1] - 2, q[2] - 1, id); } for (const id of S) { const q = mitte(w, id); if (q?.length) b.klotz('schluss', q[0] - 1, q[1] - 2, q[2] - 1, id); }
  for (const [art, id, dx, dz, y] of [['pulver', west, -1, 0, 64], ['pulver', nadel, 1, 0, 72], ['pulver', nadel, 0, -1, 84], ['pulver', hoch, 0, 1, 78], ['pulver', hoch, 1, 0, 74], ['pulver', ost, 1, 0, 60], ['pulver', tor1, -1, 0, 56], ['pulver', halle[0], 0, 1, 56],
    ['schluss', saal[0], 0, 1, 56], ['schluss', halle[1], 0, 1, 58], ['platte', hoch, 0, 1, 102], ['platte', hoch, -1, 0, 102], ['platte', west, 0, -1, 83], ['platte', nadel, 1, 0, 105]]) b.einsetzen(art, id, dx, dz, y);
  for (const [id, dx, dz, y, h, d] of [[hoch, 0, 1, 90, 18, 2], [hoch, 0, -1, 90, 18, 2], [west, -1, 0, 70, 13, 1], [west, 0, -1, 70, 13, 1], [nadel, 1, 0, 100, 16, 1], [nadel, 0, -1, 100, 16, 1], [ost, 0, 1, 68, 12, 1], [ost, 1, 0, 68, 12, 1]]) b.banner(id, dx, dz, y, h, d);
  b.turm('Südnadel', 0, 47, 6, 40, 40, { ...h, helm: 24, kammer: 2, ab: 5 }); b.turm('Nordnadel', 2, -48, 5.6, 48, 46, { helm: 26, nadel: 1.05, kammer: 3, ab: 5 }); b.viadukt(0, 42, 3, 9, 62, { ab: 5 }); b.viadukt(2, -43, 4, -9, 66, { ab: 5 });
  b.geschuetze([[-26, -16], [24, 16], [-26, 21], [-44, 4], [37, -6], [22, -18]]); b.wehr('sturm', hoch, 1, 0, 94);
  quadern(w, b, 0); verstecke(w, b); hof(w, b, NADELN.map(([x, z, r]) => [x, z, r * 0.95, r * 0.95]), ['baum', 'statue', 'faesser', 'becken', 'stand', 'baum', 'puppe', 'karren', 'brunnen'], 26);
}

// Stromwacht: drei Stufen über dem Fluss, Ufermauer mit Wassertor, Leuchtturm, hoher heller Bergfried
const STUFEN = [20, 34, 48];
function stromwacht(w) {
  const b = bauer(w), [a, m, o] = STUFEN, U = [[-52, 18], [-44, 36], [-20, 43], [20, 43], [44, 36], [52, 16]], I = [[-43, -8], [-35, 11], [-12, 18], [18, 18], [36, 11], [44, -8]];
  const UAB = [3, 2, 1, 1, 2, 3], IAB = [4, 3, 3, 3, 3, 4]; for (let i = 0; i < 5; i++) { b.mauer(...U[i], ...U[i + 1], a, 14, Math.max(UAB[i], UAB[i + 1])); b.mauer(...I[i], ...I[i + 1], m, 13, Math.max(IAB[i], IAB[i + 1])); }
  b.mauer(-52, 18, -43, -8, a, 14, 4); b.mauer(52, 16, 44, -8, a, 14, 4);
  const tor = b.halle('Wassertor', -7, 38, 14, 9, a, 22), pal = b.halle('Palas', -27, -6, 32, 13, m, 23), kap = b.halle('Stiftskirche', 12, -4, 22, 11, m, 18, { raum: 'kirche', ab: 2 });
  const T = U.map(([x, z], i) => (i === 1 ? 0 : b.turm(['Westschanze', '', 'Hafenturm', 'Zollturm', 'Fischerturm', 'Ostschanze'][i], x, z, i % 2 ? 4.6 : 5, a, 24 + i % 3 * 5, { helm: 15 + i % 2 * 5, kammer: [2, -1, 2, 2, -1, 2][i], dreh: i * 0.5, ab: UAB[i] })));
  const leucht = b.turm('Leuchtturm', -44, 36, 5.5, a, 70, { helm: 13, kammer: 6, glocke: true, fenster: 5, nadel: 1, ab: 2 }), L = I.map(([x, z], i) => b.turm('Stufenturm', x, z, 4, m, 22 + i * 7 % 11, { helm: 14, fenster: 5, kammer: i === 1 || i === 4 ? 1 : -1, hurde: i % 3 === 2, ab: IAB[i] }));
  const bf = b.turm('Strombergfried', 4, -21, 8.5, o, 62, { eckig: true, helm: 32, dick: 3, soll: 0.34, kammer: 5, prunk: true, st: 9, nadel: 1.1, fialen: 14, speier: true, stein: M.hell });
  for (const [x, z, h] of [[-5, -30, 50], [13, -30, 44], [-5, -12, 40], [13, -12, 54]]) b.turm('Seitenturm', x, z, 3.2, o, h, { helm: 17, dick: 1.4, fenster: 4, nadel: 1.1, soll: 0.26, ab: 4 });
  const schatz = b.turm('Schatzturm', 32, -20, 6, m, 52, { helm: 24, kammer: 4, hurde: true, ab: 3 }), west = b.turm('Westturm', -30, -22, 5.6, m, 58, { helm: 26, kammer: 5, nadel: 1.1 });
  const V = [b.viadukt(-25, -22, -5, -21, 76, { breit: 2.6, name: 'Arkade', ab: 4 }), b.viadukt(13, -21, 27, -20, 72, { breit: 2.6, name: 'Arkade', ab: 4 }), b.viadukt(-44, 31, -35, 14, 50, { breit: 2.4, name: 'Arkade', abstand: 9, ab: 4 })], S = [b.steg(-30, -17, -40, 33, 82, 'Hochsteg')];
  for (const v of V) { const id = v[v.length >> 1], q = mitte(w, id); if (q?.length) b.klotz('schluss', q[0] - 1, q[1] - 2, q[2] - 1, id); } for (const id of S) { const q = mitte(w, id); if (q?.length) b.klotz('schluss', q[0] - 1, q[1] - 2, q[2] - 1, id); }
  for (const [art, id, dx, dz, y] of [['pulver', T[2], 0, 1, a + 12], ['pulver', T[4], 0, 1, a + 13], ['pulver', leucht, 0, 1, a + 30], ['pulver', bf, 0, 1, o + 18], ['pulver', bf, -1, 0, o + 30], ['pulver', schatz, 0, 1, m + 26], ['pulver', pal[1], 0, 1, m + 11], ['pulver', west, 0, 1, m + 28],
    ['schluss', pal[0], 0, 1, m + 14], ['schluss', kap[0], 0, 1, m + 10], ['platte', bf, 0, 1, o + 48], ['platte', leucht, 0, 1, a + 51], ['platte', west, 0, 1, m + 43], ['platte', schatz, 0, 1, m + 36]]) b.einsetzen(art, id, dx, dz, y);
  for (const [id, dx, dz, y, h, d] of [[bf, 0, 1, o + 42, 20, 2], [leucht, 0, 1, a + 44, 14, 1], [west, 0, 1, m + 40, 13, 1], [T[3], 0, 1, a + 22, 10, 1], [schatz, 0, 1, m + 33, 10, 1]]) b.banner(id, dx, dz, y, h, d);
  for (const s of [-1, 1]) b.vorburg([[s * 52, 17], [s * 66, 22], [s * 64, -2], [s * 54, -20]], a + 3, 14, { rund: false, hoch: s < 0 ? 24 : 27, kammer: i => (s > 0 && !i ? 1 : -1) });
  b.geschuetze([[13, 43], [-32, 39], [32, 39], [3, 18], [-24, 14], [-13, 43]]); b.wehr('flut', tor[0], 0, 1, a + 3);
  quadern(w, b, a); verstecke(w, b); hof(w, b, [[-28, 28, 18, 8], [28, 28, 18, 8], [-8, 9, 26, 6], [30, 6, 8, 8], [-36, -14, 6, 8], [22, -34, 10, 6]], ['stand', 'faesser', 'karren', 'baum', 'brunnen', 'zelt', 'statue', 'faesser', 'baum', 'stand'], 30, 'Hafen');
}

// Sonnenhorn: Terrassenstadt am letzten Berg der Kette, vier Mauerringe übereinander
const HORN = [33, 47, 60, 72], HZ = -12;
function sonnenhorn(w) {
  const b = bauer(w), [a, m, o, s] = HORN, bogen = (R, weit, n) => Array.from({ length: n }, (_, i) => { const v = (-weit + 2 * weit * i / (n - 1)) * Math.PI / 180; return [1.12 * R * Math.sin(v), HZ + R * Math.cos(v)]; }), A = bogen(47.5, 126, 9), B = bogen(34.5, 130, 7), C = bogen(22, 140, 5);
  for (const [P, y, h, ab] of [[A, a, 12, 4], [B, m, 12, 2], [C, o, 11, 1]]) for (let i = 0; i < P.length - 1; i++) if (P !== A || i !== 3 && i !== 4) b.mauer(...P[i], ...P[i + 1], y, h, ab); b.mauer(...A[3], -5, 35.5, a, 12, 4); b.mauer(5, 35.5, ...A[5], a, 12, 4);
  const tor = b.halle('Stadttor', -5, 31, 10, 9, a, 19, { ab: 4 }), TA = A.map(([x, z], i) => (i === 4 ? 0 : b.turm('Ringturm', x, z, 4.2, a, 20 + i * 5 % 9, { helm: 14 + i % 3 * 2, fenster: 5, kammer: i % 2 === 1 ? 1 : -1, dreh: i * 0.4, hurde: i % 4 === 0, ab: 4 }))), TB = B.map(([x, z], i) => b.turm('Terrassenturm', x, z, 4.4, m, 26 + i * 7 % 11, { helm: 18, fenster: 5, kammer: [1, 5].includes(i) ? 2 : -1, dreh: i * 0.6, ab: i % 2 ? 2 : 3 })), TC = C.map(([x, z], i) => (i === 2 ? 0 : b.turm('Kronturm', x, z, 4, o, 34 + i * 6, { helm: 20, dick: 1.6, fenster: 5, nadel: 1.1, kammer: i === 1 ? 3 : i === 3 ? 4 : -1, glocke: i === 4, ab: i === 1 || i === 3 ? 1 : 2 })));
  const horn = b.turm('Sonnenturm', 0, HZ, 7.5, s, 49, { eckig: true, helm: 27, dick: 3, soll: 0.34, kammer: 4, prunk: true, st: 8, nadel: 1.05, fialen: 12, stein: M.hell });
  const haeuser = [[-33, 12, 0], [-22, 19, 0], [14, 20, 0], [27, 13, 0], [-40, 2, 1], [33, 1, 1]].map(([x, z, q]) => b.halle('Bürgerhaus', x, z, 9, 8, a, 11 + (x & 3), { laengs: q ? 'z' : 'x', ab: x > -30 && x < 20 ? 1 : 3 }));
  const V = [b.viadukt(-10, -46, -3, -20, 94, { breit: 2.6, name: 'Gratbrücke', ab: 4 }), b.viadukt(10, -46, 3, -20, 94, { breit: 2.6, name: 'Gratbrücke', ab: 4 })], S = [b.steg(...C[1], -2, HZ + 4, 88, 'Kronsteg'), b.steg(...C[3], 2, HZ + 4, 92, 'Kronsteg')];
  for (const v of V) { const id = v[v.length >> 1], q = mitte(w, id); if (q?.length) b.klotz('schluss', q[0] - 1, q[1] - 2, q[2] - 1, id); } for (const id of S) { const q = mitte(w, id); if (q?.length) b.klotz('schluss', q[0] - 1, q[1] - 2, q[2] - 1, id); }
  for (const [art, id, dx, dz, y] of [['pulver', TA[1], -1, 0, a + 12], ['pulver', TA[6], 0, 1, a + 12], ['pulver', TB[2], 0, 1, m + 14], ['pulver', TB[4], 0, 1, m + 14], ['pulver', TC[3], 0, 1, o + 18], ['pulver', horn, -1, 0, s + 20], ['pulver', horn, 1, 0, s + 28], ['pulver', tor[0], 0, 1, a + 14],
    ['schluss', tor[0], -1, 0, a + 10], ['platte', horn, -1, 0, s + 36], ['platte', horn, 1, 0, s + 36], ['platte', TC[1], 0, 1, o + 29], ['platte', TB[5], 1, 0, m + 21]]) if (id) b.einsetzen(art, id, dx, dz, y);
  for (const [id, dx, dz, y, h, d] of [[horn, 0, 1, s + 27, 16, 2], [TC[1], 0, 1, o + 26, 12, 1], [TC[3], 0, 1, o + 34, 12, 1], [TB[1], -1, 0, m + 20, 9, 1], [TB[5], 1, 0, m + 18, 9, 1], [TB[3], 0, 1, m + 23, 10, 1]]) b.banner(id, dx, dz, y, h, d);
  b.vorburg(bogen(59, 116, 10), a - 9, 13, { rund: false, luecken: [4], hoch: 26, kammer: i => (i === 6 ? 1 : -1) });
  b.geschuetze([[A, 1], [A, 6], [B, 2], [B, 3], [C, 1], [C, 2]].map(([P, i]) => [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2])); b.wehr('spiegel', horn, 0, 1, s + 38);
  quadern(w, b, a); verstecke(w, b); hof(w, b, [[-28, 16, 22, 9], [26, 16, 22, 9], [-44, -14, 6, 16], [44, -14, 6, 16], [-14, 17, 12, 4], [14, 17, 12, 4], [0, 4, 14, 4]], ['stand', 'baum', 'brunnen', 'karren', 'faesser', 'baum', 'statue', 'stand', 'puppe', 'baum'], 40, 'Marktplatz');
}

// Klammtor: Sperrburg quer in der Schlucht, Bogendamm zwischen zwei Felswänden, Türme bis über den Rand
const KL = [14, 34];
function klammtor(w) {
  const b = bauer(w), [a, m] = KL;
  b.mauer(-34, -37, -34, -6, a, 14, 2); b.mauer(-34, 6, -34, 37, a, 14, 2); b.mauer(-20, -38, -20, -9, a, 25); b.mauer(-20, 9, -20, 38, a, 25);
  const damm = b.viadukt(-7, -46, -7, 46, 76, { breit: 4.4, abstand: 15.4, name: 'Bogendamm', ab: 4 });
  const tor = b.halle('Klammpforte', -38, -6, 12, 12, a, 19, { ab: 2 }), T = [[-34, -34], [-34, -16], [-34, 16], [-34, 34]].map(([x, z], i) => b.turm('Vorwerk', x, z, 4.2, a, 21 + i % 2 * 5, { helm: 14, fenster: 5, kammer: w.stufe < 5 && i % 2 ? 1 : -1, dreh: i, ab: i === 1 || i === 2 ? 2 : 3 })), M2 = [[-20, -26], [-20, -9], [-20, 9], [-20, 26]].map(([x, z], i) => b.turm('Mittelturm', x, z, 4.4, a, 40 + i * 5 % 9, { helm: 18, fenster: 5, kammer: i === 0 ? 3 : i === 2 ? 4 : -1, hurde: i % 3 === 0 }));
  const nord = b.turm('Nordwacht', -8, -33, 7, a, 86, { helm: 27, kammer: 8, dick: 2.4, nadel: 1.15, hurde: true, ab: 3 }), sued = b.turm('Südwacht', -8, 33, 7, a, 80, { helm: 25, kammer: 7, dick: 2.4, nadel: 1.15, glocke: true, ab: 3 });
  const kern = b.turm('Klammturm', 4, 0, 9, a, 104, { eckig: true, helm: 33, dick: 3, soll: 0.34, kammer: w.stufe > 4 ? 10 : 7, prunk: true, st: 9, nadel: 1.05, fialen: 14, speier: true, stein: M.prunk });
  for (const [x, z, h] of [[-6, -10, 74], [-6, 10, 84]]) b.turm('Pfeilerturm', x, z, 3.6, a, h, { helm: 17, dick: 1.6, fenster: 4, nadel: 1.1, soll: 0.26, ab: 5 });
  const pal = b.halle('Quellhaus', 16, -27, 26, 13, m, 21), quell = b.turm('Quellturm', 38, 20, 5.4, m, 58, { helm: 22, kammer: 5, ab: 4 }), hint = b.turm('Ostturm', 42, -20, 4.6, m, 50, { helm: 20, ab: 4 });
  const S = [b.steg(-6, -27, 2, -7, 92, 'Hochsteg'), b.steg(-6, 27, 2, 7, 88, 'Hochsteg'), b.steg(-20, -23, -20, -12, 47, 'Wehrsteg')];
  for (const id of [damm[1], damm.at(-2), ...S]) { const q = mitte(w, id); if (q?.length) b.klotz('schluss', q[0] - 1, q[1] - 2, q[2] - 1, id); }
  for (const [art, id, dx, dz, y] of [['pulver', T[0], -1, 0, a + 12], ['pulver', T[2], -1, 0, a + 10], ['pulver', M2[1], -1, 0, a + 21], ['pulver', M2[3], -1, 0, a + 24], ['pulver', nord, -1, 0, a + 38], ['pulver', sued, -1, 0, a + 30], ['pulver', kern, -1, 0, a + 46], ['pulver', kern, -1, 0, a + 26], ['pulver', quell, -1, 0, m + 27],
    ['schluss', tor[0], -1, 0, a + 13], ['platte', nord, -1, 0, a + 67], ['platte', sued, -1, 0, a + 59], ['platte', kern, -1, 0, a + 89], ['platte', M2[2], -1, 0, a + 35]]) b.einsetzen(art, id, dx, dz, y);
  for (const [id, dx, dz, y, h, d] of [[nord, -1, 0, a + 60, 20, 2], [sued, -1, 0, a + 54, 20, 2], [M2[1], -1, 0, a + 36, 11, 1], [M2[2], -1, 0, a + 32, 11, 1], [T[1], -1, 0, a + 18, 9, 1]]) b.banner(id, dx, dz, y, h, d);
  b.vorburg([[-49, -38], [-49, -12], [-49, 12], [-49, 38]], a, 12, { rund: false, luecken: [1], hoch: 20, r: 4.6, helm: 12 });
  b.geschuetze([[-20, -17], [-34, -25], [-20, 18], [-34, 25], [-20, 32]]); b.wehr('riese', kern, -1, 0, a + 70);
  quadern(w, b, a); verstecke(w, b); hof(w, b, [[-27, -22, 3, 14], [-27, 22, 3, 14], [-13, 0, 4, 10], [26, 6, 12, 14], [30, -34, 14, 5]], ['faesser', 'becken', 'karren', 'statue', 'puppe', 'zelt', 'stand', 'baum'], 24);
}
function mitte(w, id) { if (!id) return []; let n = 0, X = 0, Z = 0, top = 0; for (let i = 0; i < w.p.length; i++) if (w.p[i] === id) { const y = Math.floor(i / (NX * NZ)) + Y0; if (y >= top) { if (y > top) { top = y; n = X = Z = 0; } n++; X += i % NX + X0; Z += Math.floor(i / NX) % NZ + Z0; } } return n ? [Math.round(X / n), top - 1, Math.round(Z / n)] : []; }

// ---- Verzeichnis: Gelände, Aussichtspunkte (Winkel ab Norden im Uhrzeigersinn, Abstand, Höhe), Sperrgebiet -----------
export const HOF = [36, 45, 52];
const rauh = (e, x, z, r) => e + (r(x * 0.06 + 9, z * 0.06) - 0.5) * 0.16, sporn = (x, z, r) => rauh(Math.hypot(x / 52, z / 42), x, z, r), tafel = (x, z, r) => rauh(Math.hypot(x / 57, z / 40), x, z, r), werk = (x, z, r) => rauh(Math.hypot((x / 49) ** 2, (z / 38) ** 2) ** 0.5, x, z, r);
export const BURGEN = {
  sporn: {
    name: 'Bergsporn', pulver: 40, text: 'Ritterburg mit steinerner Brücke.', land: 'alpen', waffe: 'drache', frei: 58, sperr: sporn, baue: bergsporn, huegel: [HOF[0], [0, 1.9, 1.7, 1.45, 1.2]],
    form(x, z, y, r) {
      const e = sporn(x, z, r); if (e >= 1.02) return mix(y, HOF[0], stufe(1.3, 1.02, e) * (0.92 + 0.08 * stufe(1.1, 1, e)));
      return Math.max(HOF[0], mix(HOF[0], HOF[1], stufe(1.12, 1, Math.hypot((x - 5) / 27, (z + 4) / 23))), mix(HOF[1], HOF[2], stufe(1.15, 1, Math.max(Math.abs(x - 14), Math.abs(z + 8)) / 11)));
    },
    plaetze: [{ name: 'Südwiese', a: 176, d: 128, y: 16 }, { name: 'Räuberkanzel', a: 137, d: 141, y: 41 }, { name: 'Ostgrund', a: 96, d: 120, y: 12 }, { name: 'Falkenjoch', a: 62, d: 150, y: 62 }, { name: 'Nordkar', a: 14, d: 132, y: 24 }, { name: 'Wolfsstein', a: 332, d: 148, y: 54 }, { name: 'Brückenkopf', a: 271, d: 122, y: 37 }, { name: 'Galgenhöhe', a: 222, d: 146, y: 48 }],
  },
  dom: {
    name: 'Dornendom', pulver: 54, text: 'Gotische Kathedralenfestung mit Nadelturm.', land: 'moor', waffe: 'dornen', frei: 76, sperr: tafel, baue: kathedrale, huegel: [DOM, [0, 1.5, 1.35, 1.2, 1]],
    form(x, z, y, r) { const e = tafel(x, z, r); return e < 1.02 ? DOM : mix(y, DOM, stufe(1.34, 1.02, e) ** 1.3 * (0.94 + 0.06 * stufe(1.1, 1, e))); },
    plaetze: [{ name: 'Pilgerwiese', a: 236, d: 134, y: 24 }, { name: 'Kreuzweg', a: 272, d: 142, y: 40 }, { name: 'Rabenzinne', a: 312, d: 150, y: 66 }, { name: 'Mönchsgrund', a: 356, d: 124, y: 20 }, { name: 'Eiskanzel', a: 42, d: 146, y: 56 }, { name: 'Morgentor', a: 88, d: 138, y: 34 }, { name: 'Dornhöhe', a: 134, d: 148, y: 60 }, { name: 'Quellgrund', a: 182, d: 122, y: 14 }],
  },
  nadeln: {
    name: 'Himmelsbrücken', pulver: 58, text: 'Fünf Felsnadeln, verbunden durch hohe Viadukte.', land: 'see', waffe: 'sturm', frei: 80, sperr: (x, z) => Math.hypot(x / 47, z / 43), baue: brueckenburg, huegel: [44, [0, 0.75, 0.6, 0.45, 0.3]],
    form(x, z, y, r) { y = mix(y, 6 + r(x * 0.05, z * 0.05) * 7, stufe(88, 66, Math.hypot(x, z * 1.08))); for (const [px, pz, pr, py] of NADELN) { const e = Math.hypot(x - px, z - pz) / pr + (r(x * 0.12 + px, z * 0.12) - 0.5) * 0.18; y = e < 1.06 ? py : Math.max(y, mix(0, py - 3, stufe(1.85, 1.04, e) ** 1.25)); } return y; },
    natur(x, z, y, r) { y = mix(y, 6 + r(x * 0.05, z * 0.05) * 7, stufe(88, 66, Math.hypot(x, z * 1.08))); for (const [px, pz, pr, py] of NADELN) { const e = Math.hypot(x - px, z - pz) / pr + (r(x * 0.11 + px, z * 0.11, 3) - 0.5) * 0.7; y = Math.max(y, py * 0.68 * stufe(1.7, -0.25, e)); } return y; },      // unbebaute Nadeln sind runde Felskuppen
    plaetze: [{ name: 'Nebelufer', a: 200, d: 126, y: 26 }, { name: 'Zollstein', a: 262, d: 126, y: 45 }, { name: 'Sturmkanzel', a: 306, d: 148, y: 68 }, { name: 'Nordschlucht', a: 350, d: 122, y: 24 }, { name: 'Adlerhorst', a: 38, d: 150, y: 74 }, { name: 'Ostwand', a: 84, d: 136, y: 46 }, { name: 'Drachenzahn', a: 128, d: 148, y: 60 }, { name: 'Hirtenalm', a: 165, d: 142, y: 40 }],
  },
  strom: {
    name: 'Stromwacht', pulver: 50, text: 'Stufenburg am Fluss. Beschuss nur vom Südufer.', land: 'fluss', waffe: 'flut', blick: [180, 34], frei: 98, baue: stromwacht, hang: 12, sperr: (x, z, r) => rauh(Math.hypot(x / 59, (z - 2) / 48), x, z, r),
    form(x, z, y, r) {
      const e = rauh(Math.hypot(x / 59, (z - 2) / 48), x, z, r), [a, m, o] = STUFEN; if (e >= 1.02) return z > 30 ? mix(y, Math.max(y, a * stufe(1.2, 1.02, e)), stufe(1.2, 1.02, e)) : mix(y, Math.max(a, Math.min(y, 40)), stufe(1.3, 1.02, e));
      return Math.max(a, mix(a, m, stufe(1.1, 1, Math.hypot(x / 48, (z + 12) / 34))), mix(a, o, stufe(1.12, 1, Math.max(Math.abs(x - 4) / 15, Math.abs(z + 21) / 15))));
    },
    plaetze: [{ name: 'Fährwiese', a: 180, d: 114, y: 17 }, { name: 'Weidenhang', a: 163, d: 132, y: 27 }, { name: 'Treidelpfad', a: 197, d: 130, y: 23 }, { name: 'Mühlberg', a: 148, d: 154, y: 44 }, { name: 'Galgenhügel', a: 212, d: 152, y: 46 }, { name: 'Königsstuhl', a: 179, d: 160, y: 54 }, { name: 'Auenblick', a: 137, d: 164, y: 30 }, { name: 'Zollschanze', a: 224, d: 164, y: 33 }],
  },
  horn: {
    name: 'Sonnenhorn', pulver: 52, text: 'Terrassenstadt am Ende einer Bergkette, ringsum Felder.', land: 'ebene', waffe: 'spiegel', blick: [180, 65], frei: 74, baue: sonnenhorn, sperr: (x, z, r) => rauh(Math.hypot(x / 1.12, z - HZ) / 52, x, z, r),
    form(x, z, y, r) { const D = Math.hypot(x / 1.12, z - HZ), e = rauh(D / 52, x, z, r), [a, m, o, s] = HORN, kamm = z < -22 ? mix(0, y, stufe(-22, -36, z)) : 0; if (e >= 1.02) return Math.max(kamm, mix(y, a, stufe(1.42, 1.02, e) ** 1.3)); return Math.max(kamm, a + (m - a) * stufe(40.5, 38.5, D) + (o - m) * stufe(27.5, 25.5, D) + (s - o) * stufe(14.5, 12.5, Math.max(Math.abs(x), Math.abs(z - HZ)) * 1.05)); },
    plaetze: [{ name: 'Südfeld', a: 178, d: 126, y: 14 }, { name: 'Lerchenhügel', a: 152, d: 148, y: 31 }, { name: 'Ostacker', a: 113, d: 132, y: 16 }, { name: 'Hohlweg', a: 84, d: 148, y: 35 }, { name: 'Mühlenhöhe', a: 206, d: 150, y: 34 }, { name: 'Westanger', a: 244, d: 130, y: 15 }, { name: 'Grenzstein', a: 276, d: 148, y: 37 }, { name: 'Krähenhain', a: 226, d: 122, y: 13 }],
  },
  eisen: {
    name: 'Eisenwacht', pulver: 60, text: 'Gepanzerte Schmiedefestung im Aschenkessel.', land: 'asche', waffe: 'schmiede', frei: 78, sperr: werk, baue: eisenwacht, huegel: [WERK[0], [0, 1.9, 1.7, 1.4, 1.15]],
    form(x, z, y, r) { const e = werk(x, z, r), [a, m] = WERK; if (e >= 1.02) return mix(y, a, stufe(1.36, 1.02, e) * (0.92 + 0.08 * stufe(1.1, 1, e))); return a + (m - a) * stufe(1.14, 1, Math.max(Math.abs(x - 2) / 29, Math.abs(z + 4) / 21)); },
    plaetze: [{ name: 'Schlackenfeld', a: 184, d: 126, y: 18 }, { name: 'Rußkanzel', a: 146, d: 146, y: 46 }, { name: 'Glutufer', a: 104, d: 124, y: 16 }, { name: 'Amboss', a: 66, d: 148, y: 58 }, { name: 'Aschental', a: 18, d: 130, y: 22 }, { name: 'Schwefelzinne', a: 330, d: 148, y: 62 }, { name: 'Köhlerplatz', a: 274, d: 128, y: 30 }, { name: 'Basalthöhe', a: 226, d: 146, y: 44 }],
  },
  klamm: {
    name: 'Klammtor', pulver: 60, text: 'Sperrburg in der Schlucht. Beschuss nur von Westen.', land: 'schlucht', waffe: 'riese', blick: [268, 15], frei: 66, baue: klammtor, sperr: x => 1 + Math.max(0, -46 - x) / 25,
    form(x, z, y, r) { const i = stufe(-66, -46, x) * stufe(92, 62, x), q = Math.abs(z), grund = x > 13 ? KL[1] : KL[0]; if (!i) return y; const wand = Math.max(y, 66 + r(x * 0.06, z * 0.06) * 16); return mix(y, q < 40.5 ? grund : mix(grund, wand, stufe(40, 46, q + (r(x * 0.09, z * 0.09) - 0.5) * 3)), i); },
    plaetze: [{ name: 'Klammgrund', a: 263, d: 108, y: 15 }, { name: 'Bachbiegung', a: 265, d: 146, y: 16 }, { name: 'Südband', a: 243, d: 124, y: 46 }, { name: 'Rabensims', a: 235, d: 148, y: 72 }, { name: 'Nordband', a: 296, d: 124, y: 45 }, { name: 'Adlersims', a: 305, d: 146, y: 74 }, { name: 'Nordkanzel', a: 288, d: 164, y: 58 }, { name: 'Tränke', a: 256, d: 166, y: 32 }],
  },
};
