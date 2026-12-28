// Einrichtung und Hofschmuck als kleine Blockvorlagen: Schichten von unten nach oben, Zeilen = z, Zeichen = x.
import { M, boden, drin, hash, idx } from './welt.js';

const Z = { h: 'holz', s: 'stoff', g: 'gold', f: 'feuer', e: 'eisen', l: 'laub', H: 'hell', S: 'stein', D: 'dach' };
const V = {
  tisch: [['h.h'], ['hhh'], ['f.g']], tafel: [['h...h'], ['hhhhh'], ['g.f.g']], truhe: [['hh'], ['gg']], faesser: [['hh', 'hh'], ['eh', 'h.']], regal: [['hhh'], ['sgs'], ['hhh'], ['gss']],
  bett: [['hhh', 'hhh'], ['Hss', 'Hss']], becken: [['e'], ['e'], ['f']], thron: [['ggg', 'ggg'], ['gsg', '...'], ['gsg', '...'], ['g.g', '...']], leuchter: [['f.f', '.e.', 'f.f'], ['...', '.e.', '...']],
  altar: [['HHHH', 'HHHH'], ['ssss', 'ssss'], ['f.gf', '....']], puppe: [['h'], ['h'], ['s'], ['g']],
  brunnen: [['HHH', 'H.H', 'HHH'], ['HHH', 'H.H', 'HHH'], ['h.h', '...', 'h.h'], ['h.h', '.e.', 'h.h'], ['DDD', 'DDD', 'DDD'], ['...', 'DDD', '...']],
  stand: [['h...h', '.....', 'h...h'], ['hhhhh', '.....', 'h...h'], ['g.s.l', '.....', 'h...h'], ['h...h', '.....', 'h...h'], ['sHsHs', 'sHsHs', 'sHsHs']],
  karren: [['e.e.', '....', 'e.e.'], ['hhhh', 'hhhh', 'hhhh'], ['gggh', 'gggh', 'gggh'], ['.g..', 'ggg.', '.g..']],
  baum: [['.....', '.....', '..h..', '.....', '.....'], ['.....', '.....', '..h..', '.....', '.....'], ['.....', '.....', '..h..', '.....', '.....'], ['.....', '.lll.', '.lhl.', '.ll..', '.....'], ['.lll.', 'lllll', 'llhll', 'lllll', '.lll.'], ['..ll.', 'lllll', 'lllll', '.llll', '.ll..'], ['.....', '.lll.', '.lll.', '..ll.', '.....'], ['.....', '.....', '..l..', '.....', '.....']],
  statue: [['HHH', 'HHH', 'HHH'], ['HHH', 'HHH', 'HHH'], ['...', '.S.', '...'], ['...', '.S.', '...'], ['...', 'SSS', '.g.'], ['...', 'SSS', '.g.'], ['...', '.S.', '...'], ['...', '.g.', '...']],
  riese: [['HHHH', 'HHHH', 'HHHH', 'HHHH'], ['HHHH', 'HHHH', 'HHHH', 'HHHH'], ['....', '.SS.', '.SS.', '....'], ['....', '.SS.', '.SS.', '....'], ['....', '.SS.', '.SS.', '....'], ['....', 'SSSS', 'SSSS', '....'], ['....', 'SSSS', 'SSSS', '....'], ['....', 'SSSS', 'SSSS', '....'], ['....', '.SS.', '.SS.', '....'], ['....', '.SS.', '.SS.', '....'], ['....', '.gg.', '.gg.', '....']],
  zelt: [['sssss', 's...s', 's...s', 's...s', 'ss.ss'], ['.....', '.sss.', '.sss.', '.sss.', '.....'], ['.....', '.sss.', '.s.s.', '.sss.', '.....'], ['.....', '.....', '..s..', '.....', '.....'], ['.....', '.....', '..g..', '.....', '.....']],
  grab: [['.H.'], ['.H.'], ['HHH'], ['.H.']], stein: [['H'], ['H']],
};
const masse = n => [V[n][0][0].length, V[n].length, V[n][0].length];
// Stellt ein Objekt in freie Felder des gerade gewählten Bauteils
export function stelle(b, n, x, y, z, quer = false) { V[n].forEach((s, h) => s.forEach((r, q) => [...r].forEach((c, p) => { const X = x + (quer ? q : p), Q = z + (quer ? p : q); if (c !== '.' && !b.get(X, y + h, Q)) b.set(X, y + h, Q, M[Z[c]]); }))); }

const KLEIN = ['faesser', 'truhe', 'tisch', 'becken', 'regal', 'bett'];
export function turmzimmer(b, cx, cz, ri, y, hoch, s, prunk) {      // Möbel auf einem Geschossboden, ri = freier Radius
  const X = Math.floor(cx), Q = Math.floor(cz), w = k => hash(X + k * 7, y, Q + k * 3), wahl = (l, k) => l[Math.floor(w(k) * l.length)];
  if (ri < 1.7) return; if (ri < 3.4) { const n = wahl(KLEIN, 1), [bx, , bz] = masse(n); stelle(b, n, X - (bx >> 1), y, Q - (bz >> 1)); return; }
  stelle(b, prunk ? 'thron' : wahl(['tafel', 'tisch', 'bett'], 2), X - 1, y, Q - 1); for (let k = 0; k < 3; k++) { const a = w(k + 3) * 6.283, n = wahl(KLEIN, k + 9); stelle(b, n, Math.round(cx + Math.cos(a) * (ri - 2.2)) - 1, y, Math.round(cz + Math.sin(a) * (ri - 2.2)) - 1, k & 1); }
  if (hoch > 5) stelle(b, 'leuchter', X - 1, y + hoch - 2, Q - 1);
}
export function hof(w, b, zonen, arten, n, name = 'Hof') {           // verteilt Objekte auf freiem, ebenem Boden; zonen: [x, z, rx, rz]
  b.teil(name, 'deko', 0); let da = 0; for (let i = 0; i < 900 && da < n; i++) {
    const [zx, zz, rx, rz] = zonen[i % zonen.length], a = hash(i, 3, w.seed) * 6.283, d = Math.sqrt(hash(i, 5, w.seed)), art = arten[da % arten.length], quer = hash(i, 8) < 0.5, [mx, my, mz] = masse(art), [bx, bz] = quer ? [mz, mx] : [mx, mz], x = Math.floor(zx + Math.cos(a) * d * rx), z = Math.floor(zz + Math.sin(a) * d * rz), g = boden(w, x, z), y = Math.floor(g + 0.01);
    let ok = true; for (let u = -1; u <= bx && ok; u++) for (let v = -1; v <= bz && ok; v++) { if (Math.abs(boden(w, x + u, z + v) - g) > 0.35) ok = false; for (let h = 0; h <= my + 1 && ok; h++) if (!drin(x + u, y + h, z + v) || w.m[idx(x + u, y + h, z + v)]) ok = false; }
    if (ok) { stelle(b, art, x, y, z, quer); da++; }
  }
  if (!da) w.teile.pop(); return da;
}
