// Arsenal: sechs Reiche, je ein Geschoss und zwei Ausbauten. Dazu die Beschreibungen der Sonderbausteine. Nur Daten.
export const REICHE = ['Pulver', 'Arkan', 'Stein', 'Wildwuchs', 'Gebein', 'Uhrwerk'];
export const GESCHOSSE = {
  kugel: { name: 'Eisenkugel', kosten: 1, tempo: 1, icon: '3c7effffffff7e3c' },
  bombe: { name: 'Bombarde', kosten: 3, vorrat: 3, tempo: 0.9, icon: '0c123c7efeffff7e' },
  lanze: { name: 'Lichtlanze', kosten: 2, vorrat: 4, tempo: 0, icon: '070f1e3c78f06040' },
  kette: { name: 'Kettenkugel', kosten: 2, vorrat: 5, tempo: 0.96, icon: '60f0f8100c1f0f06' },
  ranke: { name: 'Rankenanker', kosten: 2, vorrat: 3, tempo: 1, icon: '0c1e3e3c7c783020' },
  kraehe: { name: 'Knochenkrähe', kosten: 2, vorrat: 4, tempo: 0, icon: '81c3e77e3c5a1824' },
  bohrer: { name: 'Uhrwerkbohrer', kosten: 2, vorrat: 4, tempo: 1, icon: 'ff7e7e3c3c181810' },
};
const N = (id, reich, name, text, icon, art) => ({ id, reich, name, text, icon, art });
export const KNOTEN = [
  N('bombe', 0, 'Bombarde', 'Schwer und langsam, reißt ein riesiges Loch und sprengt auch Eisenblöcke.', '0c123c7efeffff7e', 'bombe'),
  N('grob', 0, 'Grobes Pulver', 'Alle Explosionen werden größer.', '9952005a5a005299'),
  N('brand', 0, 'Brandsatz', 'Die Bombarde zündet kurz darauf ein zweites Mal.', '10183c3c7e76663c'),
  N('lanze', 1, 'Lichtlanze', 'Fliegt schnurgerade, ohne Fall und Wind, und durchbohrt alles, auch Eisen. Mehr Kraft reicht tiefer.', '070f1e3c78f06040', 'lanze'),
  N('prisma', 1, 'Gespaltenes Licht', 'Die Lichtlanze fächert sich in drei Strahlen auf.', '9992543810101010'),
  N('auge', 1, 'Sternenauge', 'Das Visier rechnet den Wind mit ein.', '003c5a99995a3c00'),
  N('kette', 2, 'Kettenkugel', 'Zwei Kugeln an einer Kette reißen einen breiten, flachen Schlitz in die Außenmauer. Mehrmals auf dieselbe Höhe, und der Turm kippt.', '60f0f8100c1f0f06', 'kette'),
  N('lang', 2, 'Lange Kette', 'Der Schlitz wird breiter und tiefer.', 'c0e0733f3f73e0c0'),
  N('schwer', 2, 'Schwere Kugel', 'Die Eisenkugel schlägt größere Löcher und bricht große Quader sofort.', '3c7efffbf7ff7e3c'),
  N('ranke', 3, 'Rankenanker', 'Wurzelt in der Mauer und zermürbt sie langsam. Allein fällt sie keinen Turm, aber angeschlagene Mauern geben früher nach.', '0c1e3e3c7c783020', 'ranke'),
  N('tief', 3, 'Tiefe Wurzeln', 'Die Mauer wird schneller und stärker zermürbt.', '18181818183c5a99'),
  N('sporen', 3, 'Sporen', 'Ranken springen nach und nach auf Nachbartürme über.', '66e7421818427e18'),
  N('kraehe', 4, 'Knochenkrähe', 'Lenkbar: Zieh im Flug oder nimm die Pfeiltasten. Fliegt um die Burg herum und explodiert beim Aufprall.', '81c3e77e3c5a1824', 'kraehe'),
  N('leicht', 4, 'Leichte Knochen', 'Die Krähe bleibt viel länger in der Luft.', '787f787f10101038'),
  N('graeber', 4, 'Totengräber', 'Die Besatzung mauert auf deinem Marsch nur halb so viel nach.', '3c7edb99ff665a3c'),
  N('bohrer', 5, 'Uhrwerkbohrer', 'Frisst sich durch Mauer und Eisen und explodiert erst im Inneren.', 'ff7e7e3c3c181810', 'bohrer'),
  N('werk', 5, 'Zweites Werk', 'Der Bohrer kommt doppelt so tief.', '3c5291919d81423c'),
  N('statik', 5, 'Statikauge', 'Zeigt, wo angeschlagene Türme brechen und wohin sie kippen.', 'ff89ff91ff89ff91'),
];
export const offen = (skills, id) => { const k = KNOTEN.find(k => k.id === id); return !!k.art || !!skills[KNOTEN.find(o => o.reich === k.reich && o.art).id]; };
export const BAUSTEINE = [
  ['kammer', 'Fensterlose Kammer', 'Drei davon bergen ein Herz, in den anderen lagert Pulver. Hinter dickem Stein pocht es leise, wenn du nah dran bist.'],
  ['weich', 'Dach, Holz, Stein', 'Dächer, Holz und Stoff reißen leicht ab. Mauern halten umso besser, je näher sie am Fels stehen.'],
  ['balliste', 'Balliste', 'Schießt auf deine Kisten und zerstört Spezialgeschosse, wenn sie dich sehen kann. Ein Treffer genügt.'],
  ['waffe', 'Spezialwaffe', 'Jede Burg hat eine andere. Sie lädt mit jedem Schuss; jeder Treffer wirft sie zurück, der zweite oder dritte zerstört sie.'],
  ['quader', 'Großer Quader', 'Doppelt so groß und zäh. Braucht zwei Treffer, fällt dann am Stück.'],
  ['pulver', 'Pulverfass', 'Fliegt in die Luft, wenn du es triffst, und zündet andere Fässer mit. Auch im fallenden Turm.'],
  ['schluss', 'Schlussstein', 'Hält Bogen und Gewölbe. Bricht er, stürzt der ganze Abschnitt ein.'],
  ['platte', 'Eisenblock', 'Kugeln prallen ab. Bombarde, Lichtlanze und Bohrer kommen durch.'],
  ['schwebe', 'Schwebestein', 'Trägt die Türme am Himmel. Triff ihn, und sie fallen auf die Burg.'],
  ['glocke', 'Sturmglocke', 'Ein Treffer lässt ringsum alle Fenster zerspringen und schwächt die Türme.'],
];
