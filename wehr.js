// Gegenwehr der Burg: Ballisten, Schützen und Katapulte der Besatzung, dazu je Burg eine Spezialwaffe, die über mehrere Runden lädt. Ohne Grafik.
import { M, NF, NX, NZ, beruehrt, boden, chance, idx, knotenBei, ort as stein, neuerWind, punkt, panzere, rang, sichtFrei } from './welt.js';
import { WERT } from './arsenal.js';

export const WAFFEN = {
  drache: { name: 'Drachenkopf', runden: 7, text: 'Speit Feuer auf deine Stellung. Sie verbrennt, samt einer Kiste.', treffer: 'Drachenfeuer! Deine Stellung ist verbrannt.' },
  dornen: { name: 'Dornenrose', runden: 6, text: 'Lässt Dornen um deine Kanone wachsen, bis die Stellung zugewuchert ist.', treffer: 'Dornen überwuchern deine Stellung!' },
  sturm: { name: 'Sturmrufer', runden: 6, text: 'Entfesselt vier Runden lang Sturmböen, die deine Geschosse weit ablenken.', treffer: 'Sturm! Die Böen tragen deine Geschosse davon.' },
  flut: { name: 'Flutschleuse', runden: 7, text: 'Lässt den Strom vier Runden lang steigen. Tiefe Stellungen gehen unter.', treffer: 'Die Flut reißt deine Stellung fort!' },
  spiegel: { name: 'Sonnenspiegel', runden: 6, text: 'Brennt alles nieder, was er sehen kann. Hinter Hügeln bist du sicher.', treffer: 'Der Sonnenstrahl verglüht deine Stellung!' },
  schmiede: { name: 'Panzerschmiede', runden: 6, text: 'Beschlägt das Bauteil, das du beschießt, mit frischen Eisenplatten.', treffer: 'Frische Eisenplatten!' },
  riese: { name: 'Klammriese', runden: 8, text: 'Brüllt, bis die Felswände niedergehen. Verschüttet einen weiten Umkreis.', treffer: 'Steinschlag! Deine Stellung ist verschüttet.' },
};
// takt = Runden zwischen zwei Schüssen. Das Katapult braucht keine Sicht und schießt sich ein.
export const POSTEN = {
  balliste: { name: 'Balliste', viele: 'Ballisten', takt: 4, quote: () => 0.55, sicht: true },
  schuetze: { name: 'Meisterschütze', viele: 'Meisterschützen', takt: 4, quote: () => 0.7, sicht: true },
  katapult: { name: 'Katapult', viele: 'Katapulte', takt: 5, quote: n => Math.min(0.85, 0.2 + 0.3 * n), sicht: false },
};
// Je Ausbaustufe: Runden Ruhe nach einem Schuss der Besatzung, Ersatz je Belagerung, Runden bis zum Ersatz
const PAUSE = [0, 2, 2, 2, 2, 1], ERSATZ = [0, 0, 1, 1, 2, 3], WARTEN = [0, 0, 9, 8, 8, 7];
export const steht = (w, q) => !!q && q.da && q.vox.some(i => w.s[i] === q.id);
export function ruesten(w) {
  const l = w.sonder.filter(q => q?.da && q.art === 'balliste'), rang = ['balliste', 'schuetze', 'katapult'], q = w.sonder.find(q => q?.da && q.art === 'waffe');
  for (const q of l) { const i = idx(Math.floor(q.fuss[0]), q.fuss[1] - 1, Math.floor(q.fuss[2])); q.typ ||= 'balliste'; q.plan = [...q.vox]; q.grund = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(c => i + a + c * NX)).filter(i => w.m[i]); }
  const posten = l.sort((a, b) => rang.indexOf(a.typ) - rang.indexOf(b.typ)).map((q, i) => ({ q, typ: q.typ, takt: 2 + i, ziel: null, ein: 0, fehlt: 0 }));
  return { posten, waffe: q || null, art: w.plan.waffe, runden: (WAFFEN[w.plan.waffe]?.runden || 0) + 5 - w.stufe, ladung: 0, ziel: null, flut: 0, sturm: 0, boe: 0, pause: 0, ersatz: ERSATZ[w.stufe], ruhe: 0 };
}
// Trägt der Platz noch? Der Stein in der Mitte und die meisten ringsum müssen stehen, darüber muss frei sein.
export const plattform = (w, q) => { const X = Math.floor(q.fuss[0]), Z = Math.floor(q.fuss[2]), da = q.grund.filter(i => w.m[i] && w.m[i] !== M.schutt).length; return w.m[idx(X, q.fuss[1] - 1, Z)] > 0 && da >= q.grund.length * 0.6 && q.plan.every(i => !w.m[i]); };
function stelle(w, b) { const q = b.q, teil = w.p[idx(Math.floor(q.fuss[0]), q.fuss[1] - 1, Math.floor(q.fuss[2]))]; for (const i of q.plan) { w.m[i] = M.balliste; w.p[i] = teil; w.s[i] = q.id; beruehrt(w, ...stein(i)); } Object.assign(q, { da: true, hp: 1, teil, salve: undefined, vox: [...q.plan] }); Object.assign(b, { takt: 3, ziel: null, ein: 0, fehlt: 0 }); }
export const freierPlatz = (w, k) => w.weg[k] === 2 && !w.zu[k] && w.h[k] > w.wasser + 0.8;
const nah = (a, b) => a && Math.hypot(a.x - b.x, a.z - b.z) < 9;
function narbe(w, z, R, art) { w.narben.push({ x: z.x, z: z.z, R, art }); for (let k = 0; k < NF * NF; k++) { const [x, y] = punkt(k % NF, Math.floor(k / NF)); if (Math.hypot(x - z.x, y - z.z) < R) w.zu[k] = 1; } }
export const sieht = (w, q, o) => sichtFrei(w, o.x, boden(w, o.x, o.z) + 2.8, o.z, { x: q.x, y: q.y, z: q.z, teil: q.teil });
export const stehend = (w, typ) => w.wehr.posten.filter(b => b.typ === typ && steht(w, b.q)).length;
export const imSchussfeld = (w, o) => w.wehr.posten.filter(b => POSTEN[b.typ].sicht && steht(w, b.q) && sieht(w, b.q, o)).length;      // Katapulte treffen überall

// Eine Runde der Verteidiger. ort = Stellung, kisten = Vorrat { Geschoss: Anzahl }. Verluste stehen in den Ereignissen.
export function gegenzug(w, ort, kisten = {}) {
  const ev = [], z = w.wehr, da = { ...kisten }, nimm = (a, n) => { n = Math.min(n, da[a] || 0); if (n) da[a] -= n; return n; };
  if (z.flut && !--z.flut) { w.wasser = w.pegel; ev.push({ t: 'ebbe' }); } if (z.sturm && !--z.sturm) { neuerWind(w); ev.push({ t: 'flaute' }); }
  let dran = null; for (const b of z.posten) {
    if (!steht(w, b.q)) { b.fehlt++; continue; } if (!nah(b.ziel, ort)) { b.ziel = { x: ort.x, z: ort.z }; b.takt = Math.max(b.takt, 2); b.ein = 0; }      // neue Stellung: erst einmal Maß nehmen
    b.takt--; if (b.takt <= 0 && (!dran || b.takt < dran.takt) && (!POSTEN[b.typ].sicht || sieht(w, b.q, ort))) dran = b;
  }
  if (z.pause) z.pause--; else if (dran) {
    const b = dran, P = POSTEN[b.typ], e = { t: 'bolzen', typ: b.typ, q: b.q, ziel: { ...ort }, trifft: chance(w) < P.quote(b.ein) * (P.sicht ? 1 - WERT.laub(rang(w, 'laub')) : 1), weit: Math.max(8, 20 - 6 * b.ein), verlust: {} }; b.takt = P.takt; b.ein++; z.pause = PAUSE[w.stufe];
    if (e.trifft) { const l = Object.keys(da).filter(a => da[a] > 0); if (b.typ === 'katapult') e.pulver = 2; else if (b.typ === 'schuetze') e.hast = true; else if (l.length) { const a = l[Math.floor(chance(w) * l.length)]; e.verlust[a] = nimm(a, 1); } else e.pulver = 1; } ev.push(e);
  }
  // Ersatz: verlorene Posten kommen nach einer Weile wieder, solange ihre Plattform steht
  if (z.ruhe) z.ruhe--; else if (z.ersatz && !ev.length) { const b = z.posten.filter(b => b.fehlt >= WARTEN[w.stufe] && plattform(w, b.q)).sort((a, b) => b.fehlt - a.fehlt)[0]; if (b) { stelle(w, b); z.ersatz--; z.ruhe = 5; ev.push({ t: 'stellt', typ: b.typ, q: b.q }); } }
  if (!steht(w, z.waffe)) { if (z.waffe && !z.aus) { z.aus = true; z.ziel = null; z.ladung = 0; ev.push({ t: 'entwaffnet', q: z.waffe }); } return ev; }
  if (!z.ziel) { const n = rang(w, 'hemm'); if (n && chance(w) < WERT.hemm(n)) return ev; z.ladung = Math.min(z.runden, z.ladung + 1); if (z.ladung >= z.runden) { z.ziel = { ...ort }; ev.push({ t: 'warnt', q: z.waffe }); } return ev; }
  const p = z.ziel, trifft = nah(p, ort), e = { t: 'spezial', art: z.art, q: z.waffe, ziel: p, trifft, verlust: {}, pulver: 0, verloren: false }; z.ziel = null; z.ladung = 0;
  const alle = f => { for (const a in da) { const n = nimm(a, f(da[a])); if (n) e.verlust[a] = n; } };
  if (z.art === 'drache') { narbe(w, p, 15, 'brand'); if (trifft) { e.verloren = true; const l = Object.keys(da).filter(a => da[a] > 0); if (l.length) { const a = l[Math.floor(chance(w) * l.length)]; e.verlust[a] = nimm(a, 99); } } }
  else if (z.art === 'dornen') { narbe(w, p, 16, 'dornen'); if (trifft) { e.verloren = true; e.pulver = 1; } }
  else if (z.art === 'sturm') { z.sturm = 4; z.boe = chance(w) * 6.283; neuerWind(w); e.trifft = true; }
  else if (z.art === 'flut') { z.flut = 4; w.wasser = w.pegel + 9; e.trifft = boden(w, ort.x, ort.z) < w.wasser + 0.8; if (e.trifft) { e.verloren = true; alle(n => Math.ceil(n / 2)); } }
  else if (z.art === 'spiegel') { e.trifft = trifft && sieht(w, z.waffe, p); if (e.trifft) { narbe(w, p, 15, 'glas'); e.verloren = true; alle(n => Math.ceil(n / 2)); } else if (trifft) e.gedeckt = true; }
  else if (z.art === 'schmiede') {      // panzert das zuletzt getroffene Bauteil auf der Seite, auf die sie sich eingestellt hat
    const o = { nach: p, max: 10 + 4 * w.stufe }; let l = w.zuletzt ? panzere(w, { ...o, nur: w.zuletzt }) : []; if (l.length < 4) l = [...l, ...panzere(w, o)]; e.platten = l; e.name = w.teile[l[0]?.teil]?.name; const n = l.length || 1; e.mitte = l.length ? { x: l.reduce((s, q) => s + q.x, 0) / n, y: l.reduce((s, q) => s + q.y, 0) / n, z: l.reduce((s, q) => s + q.z, 0) / n } : { x: z.waffe.x, y: z.waffe.y, z: z.waffe.z };
  } else { narbe(w, p, 25, 'fels'); if (trifft) { e.verloren = true; e.pulver = 2; } }
  ev.push(e); return ev;
}
export const verloren = (w, ort) => { const k = knotenBei(ort.x, ort.z); return !!w.zu[k] || boden(w, ort.x, ort.z) < w.wasser + 0.8; };
export const marschZug = w => { const z = w.wehr; if (!z.ziel && steht(w, z.waffe)) z.ladung = Math.min(z.runden - 1, z.ladung + 1); for (const b of z.posten) if (!steht(w, b.q)) b.fehlt++; };
