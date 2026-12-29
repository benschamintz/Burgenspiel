// Arsenal: sechs Reiche, je ein Geschoss und drei Ausbauten. Was wann frei wird, steht in magier.js. Dazu die Beschreibungen der Sonderbausteine. Nur Daten.
export const REICHE = ['Pulver', 'Arkan', 'Stein', 'Wildwuchs', 'Gebein', 'Uhrwerk'];
export const GESCHOSSE = {
  kugel: { name: 'Eisenkugel', kosten: 1, tempo: 1, icon: '3c7effffffff7e3c' },
  bombe: { name: 'Bombarde', kosten: 3, tempo: 0.9, icon: '0c123c7efeffff7e' },
  lanze: { name: 'Lichtlanze', kosten: 2, tempo: 0, icon: '070f1e3c78f06040' },
  kette: { name: 'Kettenkugel', kosten: 2, tempo: 0.96, icon: '60f0f8100c1f0f06' },
  ranke: { name: 'Rankenanker', kosten: 2, tempo: 1, icon: '0c1e3e3c7c783020' },
  kraehe: { name: 'Knochenkrähe', kosten: 2, tempo: 0, icon: '81c3e77e3c5a1824' },
  bohrer: { name: 'Uhrwerkbohrer', kosten: 2, tempo: 1, icon: 'ff7e7e3c3c181810' },
};
const N = (id, reich, name, text, icon, art) => ({ id, reich, name, text, icon, art });
export const KNOTEN = [
  N('bombe', 0, 'Bombarde', 'Schwer und langsam, reißt ein großes Loch und sprengt auch Eisenblöcke.', '0c123c7efeffff7e', 'bombe'),
  N('grob', 0, 'Grobes Pulver', 'Alle Explosionen werden größer.', '9952005a5a005299'),
  N('brand', 0, 'Brandsatz', 'Die Bombarde zündet kurz darauf ein zweites Mal.', '10183c3c7e76663c'),
  N('wagen', 0, 'Pulverwagen', 'Du ziehst mit mehr Pulver in die Belagerung.', '00007e7e7eff6666'),
  N('lanze', 1, 'Lichtlanze', 'Fliegt schnurgerade, ohne Fall und Wind, und durchbohrt alles, auch Eisen. Mehr Kraft reicht tiefer.', '070f1e3c78f06040', 'lanze'),
  N('prisma', 1, 'Gespaltenes Licht', 'Die Lichtlanze fächert sich in drei Strahlen auf.', '9992543810101010'),
  N('auge', 1, 'Sternenauge', 'Das Visier rechnet den Wind zum Teil mit ein.', '003c5a99995a3c00'),
  N('seher', 1, 'Herzbann', 'Ein entdecktes Herz bleibt länger, wo es ist: Manche Schüsse zählen für seine Geduld nicht mit.', '6699bdffbd5a2418'),
  N('kette', 2, 'Kettenkugel', 'Zwei Kugeln an einer Kette reißen einen breiten, flachen Schlitz in die Außenmauer. Mehrmals auf dieselbe Höhe, und der Turm kippt.', '60f0f8100c1f0f06', 'kette'),
  N('lang', 2, 'Lange Kette', 'Der Schlitz wird breiter und tiefer.', 'c0e0733f3f73e0c0'),
  N('schwer', 2, 'Schwere Kugel', 'Die Eisenkugel schlägt größere Löcher. Sind alle Burgen auf einer Ausbaustufe geschlagen, ist eine Verbesserung möglich.', '3c7efffbf7ff7e3c'),
  N('stahl', 2, 'Stahlmantel', 'Eisenkugel und Kettenkugel schlagen Eisenplatten und Quader schneller los.', '3c66c3a5a5c3663c'),
  N('ranke', 3, 'Rankenanker', 'Wurzelt in der Mauer und arbeitet bis zum Ende der Belagerung weiter: Jede Runde sprengt sie mehr einzelne Steine heraus. Allein fällt sie lange keinen Turm, aber angeschlagene Mauern geben früher nach.', '0c1e3e3c7c783020', 'ranke'),
  N('tief', 3, 'Tiefe Wurzeln', 'Die Mauer wird schneller und stärker zermürbt.', '18181818183c5a99'),
  N('sporen', 3, 'Sporen', 'Ranken springen nach und nach auf Nachbartürme über.', '66e7421818427e18'),
  N('laub', 3, 'Tarnlaub', 'Grün überwuchert dein Lager, Ballisten und Schützen verfehlen es öfter.', '183c5a7e5a7e1818'),
  N('kraehe', 4, 'Knochenkrähe', 'Lenkbar: Zieh im Flug oder nimm die Pfeiltasten. Fliegt um die Burg herum und explodiert beim Aufprall.', '81c3e77e3c5a1824', 'kraehe'),
  N('leicht', 4, 'Leichte Knochen', 'Die Krähe bleibt länger in der Luft.', '787f787f10101038'),
  N('graeber', 4, 'Totengräber', 'Die Besatzung mauert auf deinem Marsch weniger nach.', '3c7edb99ff665a3c'),
  N('rosse', 4, 'Totenrosse', 'Du kommst auf dem Marsch je Nacht weiter.', '0c1e3f7fde1c3e36'),
  N('bohrer', 5, 'Uhrwerkbohrer', 'Frisst sich durch Mauer und Eisen und explodiert erst im Inneren.', 'ff7e7e3c3c181810', 'bohrer'),
  N('werk', 5, 'Zweites Werk', 'Der Bohrer kommt tiefer.', '3c5291919d81423c'),
  N('statik', 5, 'Statikauge', 'Zeigt, wo angeschlagene Türme brechen und wohin sie kippen.', 'ff89ff91ff89ff91'),
  N('hemm', 5, 'Sand im Getriebe', 'Die Spezialwaffe lädt nicht mehr mit jedem Schuss.', '7e7e3c18183c5a7e'),
];
export const offen = (skills, id) => { const k = KNOTEN.find(k => k.id === id); return !!k.art || !!skills[KNOTEN.find(o => o.reich === k.reich && o.art).id]; };
// Fünf Stufen je Fähigkeit. WERT rechnet die Stufe in Wirkung um, SAGT beschreibt sie.
export const WERT = {
  bombe: n => 1.3 + 0.07 * n, grob: n => 1 + 0.03 * n, brand: n => 2.4 + 0.4 * n, lanze: n => 0.5 + 0.12 * n, prisma: n => (n ? 0.2 + 0.16 * n : 0), auge: n => 0.2 * n, kette: n => 0.9 + 0.05 * n, lang: n => 1 + 0.06 * n, schwer: n => 1 + 0.04 * n,
  ranke: n => 0.13 + 0.037 * n, tief: n => 1 + 0.07 * n, sporen: n => 0.035 * n, kraehe: n => 2.6 + 0.9 * n, leicht: n => 1.1 * n, graeber: n => 1 - 0.1 * n, bohrer: n => 0.55 + 0.11 * n, werk: n => 1.5 * n, statik: n => [0, 1, 2, 4, 7, 99][n],
  wagen: n => 1 + 0.04 * n, seher: n => 0.12 * n, stahl: n => 0.2 * n, laub: n => 0.1 * n, rosse: n => 1 + 0.1 * n, hemm: n => 0.08 * n, guss: n => 1 + 0.03 * n,
};
const VORRAT = { bombe: [4, 5, 5, 6, 7], lanze: [4, 5, 5, 6, 7], kette: [5, 6, 6, 7, 8], ranke: [4, 4, 5, 5, 6], kraehe: [4, 5, 5, 6, 7], bohrer: [4, 5, 5, 6, 7] };
export const ANFANG = ['bombe', 'lanze', 'kette'];      // Stufe I davon besitzt man von Beginn an
export const vorrat = (a, n) => VORRAT[a][Math.max(1, n) - 1];
const pz = v => Math.round(v * 100) + ' %', sek = v => v.toFixed(1).replace('.', ',') + ' s', zahl = v => v.toFixed(1).replace('.', ',');
export const SAGT = {
  bombe: n => `Loch ${pz(WERT.bombe(n))} einer Eisenkugel`, grob: n => `Explosionen +${pz(WERT.grob(n) - 1)}`, brand: n => `zweite Explosion, Größe ${zahl(WERT.brand(n))}`, lanze: n => `Tiefe ${pz(WERT.lanze(n))}`, prisma: n => `Seitenstrahlen mit ${pz(WERT.prisma(n))} Tiefe`, auge: n => `rechnet ${pz(WERT.auge(n))} des Windes ein`,
  kette: n => `Schnittbreite ${pz(WERT.kette(n))}`, lang: n => `Schlitz +${pz(WERT.lang(n) - 1)}`, schwer: n => `Löcher +${pz(WERT.schwer(n) - 1)}` + (n > 2 ? ', bricht große Quader sofort' : ''), ranke: n => `Mauer verliert bis ${pz(WERT.ranke(n))} Tragkraft`, tief: n => `Ranken wirken +${pz(WERT.tief(n) - 1)}`, sporen: n => `springt zu ${pz(WERT.sporen(n))} je Runde über`,
  kraehe: n => `fliegt ${sek(WERT.kraehe(n) + 1)}`, leicht: n => `+${sek(WERT.leicht(n))} Flugzeit`, graeber: n => `Besatzung mauert ${pz(1 - WERT.graeber(n))} weniger nach`, bohrer: n => `Tiefe ${pz(WERT.bohrer(n))}`, werk: n => `+${zahl(WERT.werk(n))} Blöcke Tiefe`, statik: n => (n > 4 ? 'zeigt alle Schwachstellen' : n < 2 ? 'zeigt die schwächste Stelle' : `zeigt die ${WERT.statik(n)} schwächsten Stellen`),
  wagen: n => `+${pz(WERT.wagen(n) - 1)} Pulver`, seher: n => `${pz(WERT.seher(n))} der Schüsse zählen nicht mit`, stahl: n => `${pz(WERT.stahl(n))} der Treffer zählen doppelt`, laub: n => `${pz(WERT.laub(n))} der Bolzen und Pfeile gehen zusätzlich fehl`, rosse: n => `${pz(WERT.rosse(n) - 1)} weiter je Nacht`, hemm: n => `setzt in ${pz(WERT.hemm(n))} der Runden aus`,
};
export const BAUSTEINE = [
  ['kammer', 'Fensterlose Kammer', 'Drei davon sind Verstecke des Herzens, in den anderen lagert Pulver. Es wandert zwischen ihnen und meidet jedes, das einmal offen war. Stürzt der Turm mit dem Herzen, bleibt ihm nur noch ein Treffer. War es schon verletzt, erlischt es.'],
  ['weich', 'Dach, Holz, Stein', 'Dächer, Holz und Stoff reißen leicht ab. Mauern halten umso besser, je näher sie am Fels stehen.'],
  ['balliste', 'Balliste', 'Schießt auf deine Kisten und zerstört Spezialgeschosse, wenn sie dich sehen kann. Ein Treffer genügt.'],
  ['schuetze', 'Meisterschütze', 'Ab Stufe II. Steht im Holzerker an einem Turm. Trifft er, pendelt die Ladung deines nächsten Schusses schneller.'],
  ['katapult', 'Katapult', 'Ab Stufe IV. Wirft auch über Hügel, schießt sich ein und trifft mit jedem Wurf besser, bis du weiterziehst. Kostet Pulver.'],
  ['waffe', 'Spezialwaffe', 'Jede Burg hat eine andere. Sie lädt mit jedem Schuss; jeder Treffer wirft sie zurück, der zweite oder dritte zerstört sie.'],
  ['quader', 'Großer Quader', 'Doppelt so groß und zäh. Braucht zwei Treffer, fällt dann am Stück.'],
  ['pulver', 'Pulverfass', 'Steht nur in Innenräumen. Fliegt in die Luft, wenn du es triffst, und zündet andere Fässer mit. Auch im fallenden Turm.'],
  ['schluss', 'Schlussstein', 'Hält Bogen und Gewölbe. Bricht er, stürzt der ganze Abschnitt ein.'],
  ['platte', 'Eisenblock', 'Kugeln prallen ab, die dritte löst ihn. Bombarde, Lichtlanze und Bohrer kommen sofort durch. Die Eisenwacht ist fast ganz damit verkleidet.'],
  ['glocke', 'Sturmglocke', 'Ein Treffer lässt ringsum alle Fenster zerspringen und schwächt die Türme.'],
];
