// Skillbaum: sechs Reiche, je ein Geschoss und drei Knoten, dazwischen sechs Brücken. Keine Grafik, kein DOM.

export const REICHE = [
  { id: 'pulver', name: 'Pulver' }, { id: 'arkan', name: 'Arkan' }, { id: 'stein', name: 'Stein' },
  { id: 'wild', name: 'Wildwuchs' }, { id: 'gebein', name: 'Gebein' }, { id: 'uhr', name: 'Uhrwerk' },
];

// Geschosse: fall/wind = Anteil von Schwerkraft und Wind, tempo = Anteil der Mündungsgeschwindigkeit, cd = Schüsse Pause
export const ARTEN = {
  kugel: { name: 'Eisenkugel', fall: 1, wind: 1, tempo: 1, cd: 0 },
  bombe: { name: 'Bombarde', fall: 1, wind: 1, tempo: 1, cd: 3 },
  lanze: { name: 'Lichtlanze', fall: 0, wind: 0, tempo: 1.7, cd: 3 },
  fels: { name: 'Felsbrocken', fall: 1, wind: 0.5, tempo: 1, cd: 3 },
  samen: { name: 'Samenkapsel', fall: 1, wind: 1, tempo: 1, cd: 4 },
  schaedel: { name: 'Springschädel', fall: 1, wind: 1, tempo: 1, cd: 4 },
  drohne: { name: 'Drohne', fall: 0, wind: 0, tempo: 0.45, cd: 2 },
};

// ring 1 = Geschoss, 2 = zwei Knoten dahinter, 3 = Spitze, 0 = Brücke zum nächsten Reich
// icon: 8 × 8 Punkte, je Zeile ein Byte
const N = (id, reich, ring, name, text, icon, art) => ({ id, reich, ring, name, text, icon, art });
export const KNOTEN = [
  N('bombe', 0, 1, 'Bombarde', 'Schweres Geschoss: reißt ein riesiges Loch, sprengt Panzerplatten und verwundet, wer hinter der Mauer steht.', '0c123c7efeffff7e', 'bombe'),
  N('p1', 0, 2, 'Grobes Pulver', 'Alle Explosionen sind 20 % größer.', '9952005a5a005299'),
  N('p2', 0, 2, 'Nachglut', 'Die Eisenkugel schlägt bis zur Rückwand durch.', 'c0e0733f3f73e0c0'),
  N('p3', 0, 3, 'Glutesse', 'Die Glutkugel lädt doppelt so schnell.', '10183c3c7e76663c'),
  N('pa', 0, 0, 'Runensprengsatz', 'Pulver + Arkan: Die Lichtlanze sprengt in jeder Ebene.', '8142241818244281'),

  N('lanze', 1, 1, 'Lichtlanze', 'Fliegt gerade, ohne Fall und Wind, und durchbohrt alle drei Ebenen.', '070f1e3c78f06040', 'lanze'),
  N('a1', 1, 2, 'Sternenbahn', 'Zeigt die Flugbahn samt Wind.', '0004200002400181'),
  N('a2', 1, 2, 'Zweites Gesicht', 'Herzen, Helden, Pulver und Bewehrungen scheinen durch die Mauern.', '003c5a99995a3c00'),
  N('a3', 1, 3, 'Gespaltenes Licht', 'Die Lichtlanze fächert sich in drei Strahlen auf.', '9992543810101010'),
  N('as', 1, 0, 'Kristallbruch', 'Arkan + Stein: Die Lichtlanze zerstört Panzerplatten und Bewehrungen.', '183c7effff7e3c18'),

  N('fels', 2, 1, 'Felsbrocken', 'Bricht vom Einschlag aus senkrecht nach unten durch, bis ins Fundament.', '3c7efffbf7ff7e3c', 'fels'),
  N('s1', 2, 2, 'Schwerer Schutt', 'Einstürzende Räume zerschlagen die Seitenwände ihrer Nachbarn.', '08001c5c007eff00'),
  N('s2', 2, 2, 'Morsche Fugen', 'Räume stürzen früher ein.', 'ff89ff91ff89ff91'),
  N('s3', 2, 3, 'Eisenbeißer', 'Bewehrungen und Panzerplatten nehmen doppelten Schaden.', '7e8199a5a599817e'),
  N('sw', 2, 0, 'Wurzelsprengung', 'Stein + Wildwuchs: Ranken brechen jede Bewehrung, die sie erreichen.', '1818db7e3c5a9981'),

  N('samen', 3, 1, 'Samenkapsel', 'Pflanzt Ranken, die nach jedem Schuss weiterwachsen und Mauern zerfressen.', '0c1e3e3c7c783020', 'samen'),
  N('w1', 3, 2, 'Tiefe Wurzeln', 'Ranken wachsen drei Schüsse länger.', '18181818183c5a99'),
  N('w2', 3, 2, 'Wilder Trieb', 'Ranken treiben doppelt so viele Arme.', '66e7421818427e18'),
  N('w3', 3, 3, 'Erntevorrat', 'Fünf Schüsse mehr für jede Burg.', '183c3c187effff7e'),
  N('wg', 3, 0, 'Totholz', 'Wildwuchs + Gebein: Der Springschädel pflanzt, wo er zuerst einschlägt, Ranken.', '185a3c187e993c18'),

  N('schaedel', 4, 1, 'Springschädel', 'Springt nach dem Einschlag von Raum zu Raum, am liebsten zu Helden und Herzen.', '3c7edb99ff665a3c', 'schaedel'),
  N('g1', 4, 2, 'Totentanz', 'Der Springschädel springt zweimal öfter.', '0066660018423c00'),
  N('g2', 4, 2, 'Seelenernte', 'Jeder ausgeschaltete Held bringt zwei Schüsse zurück.', '3c42810f1f0c1830'),
  N('g3', 4, 3, 'Herzfluch', 'Treffer auf Herzen und Helden zählen doppelt.', '66ffffff7e3c1808'),
  N('gu', 4, 0, 'Geisterflug', 'Gebein + Uhrwerk: Die Drohne fliegt durch die vorderste Ebene hindurch.', '3c7edbffffffdb91'),

  N('drohne', 5, 1, 'Drohne', 'Lenkbar: Zieh im Flug. Gleitet durch Runenschilde und zündet durch eine Bresche mitten im Raum, gegen alle vier Wände.', '81c36618183c2400', 'drohne'),
  N('u1', 5, 2, 'Zwillingsrohr', 'Jeder Eisenkugel folgt eine zweite, etwas tiefer gezielt.', '006666000066ff66'),
  N('u2', 5, 2, 'Windfahne', 'Der Wind lenkt nur noch halb so stark ab.', '787f787f10101038'),
  N('u3', 5, 3, 'Schnelllader', 'Alle Geschosse sind einen Schuss früher wieder bereit.', '3c5291919d81423c'),
  N('up', 5, 0, 'Streubombe', 'Uhrwerk + Pulver: Die Bombarde teilt sich in drei Bomben.', '1800183c18006666'),
];
export const knoten = id => KNOTEN.find(k => k.id === id);
const erster = r => KNOTEN.find(k => k.reich === (r + 6) % 6 && k.ring === 1).id;

// Vorgänger: Brücken brauchen beide Geschosse, die Spitze einen der zwei Knoten davor
export function offen(skills, id) {
  const k = knoten(id);
  if (k.ring === 1) return true;
  if (k.ring === 2) return !!skills[erster(k.reich)];
  if (k.ring === 0) return !!skills[erster(k.reich)] && !!skills[erster(k.reich + 1)];
  return KNOTEN.some(o => o.reich === k.reich && o.ring === 2 && skills[o.id]);
}
export const kanten = () => KNOTEN.flatMap(k =>
  k.ring === 1 ? [[null, k.id]] : k.ring === 2 ? [[erster(k.reich), k.id]]
    : k.ring === 0 ? [[erster(k.reich), k.id], [erster(k.reich + 1), k.id]]
      : KNOTEN.filter(o => o.reich === k.reich && o.ring === 2).map(o => [o.id, k.id]));
// Lage im Netz: Winkel in Grad, Abstand 0…1
export function lage(id) {
  if (!id) return { x: 0, y: 0 };
  const k = knoten(id), zwei = KNOTEN.filter(o => o.reich === k.reich && o.ring === 2).indexOf(k);
  const w = k.reich * 60 - 90 + (k.ring === 2 ? zwei * 34 - 17 : k.ring === 0 ? 30 : 0), d = [0.52, 0.36, 0.8, 1][k.ring], a = w * Math.PI / 180;
  return { x: Math.cos(a) * d, y: Math.sin(a) * d };
}
