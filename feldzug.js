// Feldzug: Ausbaustufen der Burgen, Erfahrung und Punkte. Nur Regeln und Zahlen, läuft in Node.
import { KNOTEN } from './arsenal.js';
import { BURGEN } from './burgen.js';

export const STUFEN = 5, ROEMISCH = ['', 'I', 'II', 'III', 'IV', 'V'], KOSTEN = [1, 1, 2, 2, 3];
export const leer = () => ({ v: 2, skills: {}, punkte: 1, xp: 0, level: 1, burgen: {} });
export const erreicht = (s, id) => Math.min(STUFEN, (s.burgen[id] || 0) + 1);      // höchste Stufe, die man angreifen darf
export const besiegt = (s, id, stufe) => (s.burgen[id] || 0) >= stufe;
export const bedarf = level => 98 + 2 * level;                                     // Erfahrung bis zum nächsten Punkt
export const preis = (s, id) => KOSTEN[s.skills[id] || 0] ?? Infinity;
export const investiert = s => KNOTEN.reduce((n, k) => n + KOSTEN.slice(0, s.skills[k.id] || 0).reduce((a, b) => a + b, 0), 0);
// Sieg bringt 200 bis 520 Erfahrung, gespartes Pulver bis zu einem Viertel mehr, eine schon besiegte Stufe die Hälfte.
// Eine Niederlage bringt höchstens ein Zehntel davon, je nachdem, wie viel Schaden Herz und Burg genommen haben.
export function beute({ sieg, stufe, wieder = false, rest = 0, herz = 0, schaden = 0 }) {
  const voll = (120 + 80 * stufe) * (wieder ? 0.5 : 1); return Math.round(sieg ? voll * (1 + 0.25 * Math.min(1, rest * 2)) : voll * (0.02 + 0.05 * herz + 0.03 * Math.min(1, schaden * 5)));
}
export function verbuche(s, xp) { let n = 0; s.xp += xp; while (s.xp >= bedarf(s.level)) { s.xp -= bedarf(s.level); s.level++; s.punkte++; n++; } return n; }
// Gespeicherten Stand prüfen; Unbekanntes fällt weg
export function lies(d) {
  const s = leer(), z = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v) || 0)); if (d?.v !== 2) return s; s.punkte = z(d.punkte, 0, 999); s.xp = z(d.xp, 0, 9999); s.level = z(d.level, 1, 999);
  for (const k of KNOTEN) { const n = z(d.skills?.[k.id], 0, STUFEN); if (n) s.skills[k.id] = n; } for (const id in BURGEN) { const n = z(d.burgen?.[id], 0, STUFEN); if (n) s.burgen[id] = n; } return s;
}
// Pulver je Belagerung: die Burg gibt die Grundmenge vor, kleine Ausbaustufen brauchen weniger
export const pulverFuer = (plan, stufe) => Math.round(plan.pulver * [0, 0.8, 0.85, 0.9, 0.95, 1][stufe]);
