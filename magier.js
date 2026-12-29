// Die Geschichte: sieben Magier halten Burgherren und Bewohner in einem Bauwahn. In den Stufen I bis IV spricht der Burgherr,
// erst in Stufe V steht der Magier selbst auf der Burg: Zwiegespräch zu Beginn (auftakt) und vor dem letzten Treffer (wende). Nur Daten.
import { BURGEN } from './burgen.js';

export const RAHMEN = 'Sieben Magier halten Burgherren und Bewohner im Bauwahn: Was du einreißt, steht bald größer wieder da. Triff das Herz in den Mauern. Auf Stufe V stellt sich der Magier selbst.';
export const ENDE = 'Alle sieben Magier sind verbannt. Die Hämmer schweigen, und auf der Wiese blüht es weiter.';
// macht: Ausbaustufe → Fähigkeit im Arsenal. worte: je Ereignis eine Auswahl. m = Magier, d = du
export const MAGIER = {
  sporn: { name: 'Morvath', titel: 'der Glutrufer', macht: { 1: 'grob', 3: 'brand', 5: 'wagen' }, worte: {
    gefunden: ['Finger weg von meiner Glut!', 'Du siehst sie leuchten? Dann sieh genau hin, es ist das Letzte.'], flucht: ['Glut springt weiter. Such nur.', 'Feuer hält man nicht fest.'], wunde: ['Das wirst du mit Asche bezahlen!'], waffe: ['Atme tief ein, kleiner Kanonier.', 'Brenn!'], sieg: 'Du löschst nur diese Flamme. Ich entfache die nächste.', bann: 'Kalt … so kalt …' },
    auftakt: [['m', 'Du sitzt also nicht mehr im Gras. Schade. Dort hätte mein Feuer dich vergessen.'], ['d', 'Viermal lag diese Burg in Trümmern. Viermal haben ihre Leute sie wieder aufgeschichtet, mit bloßen Händen.'], ['m', 'Sie bauen, weil sie brennen. Ich habe nur die Fackel gehalten.'], ['d', 'Dann lösche ich heute nicht die Burg, sondern dich.'], ['m', 'Komm. Bergsporn hat noch nie so hell gestanden.']],
    wende: [['m', 'Halt! Hör doch, die Hämmer schweigen. Ohne meine Glut frieren sie alle!'], ['d', 'Sie werden schlafen, Morvath. Zum ersten Mal seit Jahren.'], ['m', 'Dann brenne ich mit dem letzten Stein!']],
    herr: { kopf: 'herr', name: 'Burggraf', titel: 'vom Bergsporn', start: ['Mehr Steine! Warum steht ihr da? Der Turm ist noch nicht hoch genug!', 'Du hast alles eingerissen? Gut. Der Grundriss war ohnehin zu klein.', 'Der Drache auf dem Dach war nicht im Plan. Welcher Plan? Weiter!', 'Ich habe seit Wochen nicht geschlafen. Vier neue Zinnen, sieh nur!'], sieg: 'Stille … wer hat all das gebaut? Schnell, bringt Mörtel!' } },
  dom: { name: 'Isgard', titel: 'die Dornenmutter', macht: { 1: 'ranke', 3: 'tief', 5: 'sporen' }, worte: {
    gefunden: ['Reiß es nicht heraus!', 'Du hast die Knospe gesehen.'], flucht: ['Wurzeln finden immer einen anderen Weg.', 'Welk hier, blüh dort.'], wunde: ['Du brichst Zweige, keine Wurzel.'], waffe: ['Halt still, gleich blüht es.', 'Dornen brauchen keinen Wind.'], sieg: 'Schneide nur. Im Frühjahr stehe ich wieder hier.', bann: 'So endet also der Winter …' },
    auftakt: [['m', 'Tritt leise auf. Unter dir schläft, was von den letzten Rittern übrig ist.'], ['d', 'Dieser Dom war zum Beten da. Jetzt pflanzt die Äbtissin Türme, bis sie umfällt.'], ['m', 'Sie ist glücklich. Frag sie, falls sie dir zwischen zwei Steinen zuhört.'], ['d', 'Ich frage lieber die Wurzel.'], ['m', 'Dann grab, Ritter. Grab tief.']],
    wende: [['m', 'Was tust du? Das ist die letzte Knospe!'], ['d', 'Vier Winter habe ich auf diesen Frühling gewartet.'], ['m', 'Ohne mich bleibt vom Garten nur Erde!'], ['d', 'Erde reicht.']],
    herr: { kopf: 'herrin', name: 'Äbtissin', titel: 'vom Dornendom', start: ['Kein Gebet heute. Heute wird gebaut.', 'Aus jedem Riss, den du schlägst, wachsen zwei Pfeiler.', 'Die Rose im Fenster hat sich bewegt. Sie wünscht sich mehr Glas.', 'Noch eine Kapelle. Und um die Kapelle noch eine.'], sieg: 'Meine Hände … sind das Blasen? Egal. Fangt von vorne an.' } },
  nadeln: { name: 'Aruun', titel: 'der Windsprecher', macht: { 1: 'kraehe', 3: 'leicht', 5: 'rosse' }, worte: {
    gefunden: ['Ein Fenster offen? Wie nachlässig.', 'Du hast Augen wie ein Falke.'], flucht: ['Schon fort, wie jede Böe.', 'Fang den Wind, wenn du kannst.'], wunde: ['Du hast mich gestreift. Mehr war es nicht.'], waffe: ['Hörst du es pfeifen?', 'Jetzt bläst es!'], sieg: 'Ich wehe nur weiter. Du wirst mich wieder hören.', bann: 'Windstill … zum ersten Mal …' },
    auftakt: [['m', 'Ich habe deinen Atem schon auf der Wiese gehört. Er ging ruhig. Jetzt nicht mehr.'], ['d', 'Die Brückenbauer tanzen auf Seilen, seit du flüsterst. Wie viele sind gefallen?'], ['m', 'Gefallen? Sie fliegen, Ritter. Nur eben abwärts.'], ['d', 'Heute hört der Wind auf zu flüstern.'], ['m', 'Dann stell dich in den Sturm und sag ihm das.']],
    wende: [['m', 'Die Luft … du nimmst mir die Luft!'], ['d', 'Ich gebe sie zurück. Den Fahnen, den Vögeln, den Leuten.'], ['m', 'Noch eine Böe. Eine einzige!']],
    herr: { kopf: 'herr', name: 'Brückenvogt', titel: 'der Himmelsbrücken', start: ['Zwischen zwei Türme passt immer noch eine Brücke.', 'Du reißt sie ein, wir spannen sie höher. Siehst du die Wolken? Bis dahin.', 'Hörst du es auch? Es sagt: länger, länger, länger.', 'Wohin die Brücken führen? Zur nächsten Brücke!'], sieg: 'Der Wind schweigt kurz. Nutzt das! Neue Seile!' } },
  strom: { name: 'Nerith', titel: 'die Flutherrin', macht: { 1: 'statik', 3: 'graeber', 5: 'laub' }, worte: {
    gefunden: ['Du trübst mein Wasser!', 'Tief geschaut. Zu tief.'], flucht: ['Wasser findet jede Ritze.', 'Ich fließe weiter.'], wunde: ['Selbst Stein blutet hier Wasser.'], waffe: ['Hol Luft.', 'Schleusen auf!'], sieg: 'Ebbe. Du kennst doch das, was danach kommt?', bann: 'Alles versickert …' },
    auftakt: [['m', 'Wieder ein Tropfen, der den Fluss aufhalten will.'], ['d', 'Die Schleusenwärter mauern unter Wasser weiter, Nerith. Sie vergessen das Atmen.'], ['m', 'Ich habe ihnen beigebracht, was wichtig ist.'], ['d', 'Dann lernen sie heute etwas Neues: Stille.'], ['m', 'Am Grund ist es still. Ich zeige es dir.']],
    wende: [['m', 'Der Pegel fällt … mein Herz liegt trocken.'], ['d', 'Spürst du, wie die Leute aufhorchen?'], ['m', 'Ich reiße alle Dämme ein, ehe ich versiege!']],
    herr: { kopf: 'herrin', name: 'Schleusenmeisterin', titel: 'der Stromwacht', start: ['Das Wasser steigt, also steigen die Mauern. So einfach ist das.', 'Die alte Wehr war nur zur Übung. Die neue wird schön.', 'Wir mauern auch bei Flut. Man gewöhnt sich an das Tauchen.', 'Kein Stein bleibt trocken und keiner bleibt liegen!'], sieg: 'Ich war … irgendwo tief unten. Holt mich nicht heraus, baut!' } },
  horn: { name: 'Solveth', titel: 'der Sonnenpriester', macht: { 1: 'auge', 3: 'prisma', 5: 'seher' }, worte: {
    gefunden: ['Sieh nicht direkt hinein!', 'Du wagst einen Blick auf das Licht?'], flucht: ['Das Licht wandert, das tut es immer.', 'Such den Schatten, dort bin ich nicht.'], wunde: ['Ein Fleck auf der Sonne, sonst nichts.'], waffe: ['Der Spiegel steht richtig.', 'Lichte dich!'], sieg: 'Nur eine Wolke. Sie zieht vorüber.', bann: 'Es wird dunkel … endlich …' },
    auftakt: [['m', 'Nimm den Helm ab, wenn du vor dem Licht stehst.'], ['d', 'Der Helm bleibt. Ich habe gesehen, was dein Licht aus dem Fürsten gemacht hat.'], ['m', 'Er schläft nicht mehr. Er zweifelt nicht mehr. Er baut mir eine Treppe zur Sonne.'], ['d', 'Jede Treppe hat eine unterste Stufe. Dort steht meine Kanone.'], ['m', 'Dann verglühe im Angesicht des Mittags.']],
    wende: [['m', 'Warum … wird es Abend?'], ['d', 'Weil jeder Tag endet. Auch deiner.'], ['m', 'Nein! Einmal noch Mittag!']],
    herr: { kopf: 'herr', name: 'Fürst', titel: 'vom Sonnenhorn', start: ['Höher! Von hier aus sieht man die Sonne noch von unten!', 'Abgebrochen? Dann war es nicht golden genug.', 'Die Spiegel putzen wir nachts. Tags bauen wir.', 'Bald reicht die Treppe. Bald. Noch hundert Stufen.'], sieg: 'Mir ist schwindlig. Wer trägt hier eigentlich die Krone? Weiterbauen!' } },
  klamm: { name: 'Grumdal', titel: 'der Steinwecker', macht: { 1: 'schwer', 3: 'lang', 5: 'stahl' }, worte: {
    gefunden: ['Hrm. Loch in der Wand.', 'Das gehört dir nicht.'], flucht: ['Der Berg hat viele Höhlen.', 'Rutsch weiter, Herz.'], wunde: ['Ein Riss. Risse hatte ich schon viele.'], waffe: ['Kopf einziehen, Kleiner.', 'Weck ihn nicht … zu spät.'], sieg: 'Geröll wird wieder Fels. Dauert nur.', bann: 'Gut. Dann schlafe ich eben …' },
    auftakt: [['m', 'Hrm. Du schon wieder. Der Kleine mit dem lauten Rohr.'], ['d', 'Das ganze Tal schleppt Steine für dich. Kinder, Alte, alle.'], ['m', 'Stein ist treu. Fleisch jammert.'], ['d', 'Und Stein zerbricht, wenn man lange genug klopft.'], ['m', 'Tausend Jahre lang hat niemand lange genug geklopft. Fang an.']],
    wende: [['m', 'Hrm. Das … war tief.'], ['d', 'Leg dich schlafen, Alter. Das Tal hat genug getragen.'], ['m', 'Erst … noch … ein … Steinschlag.']],
    herr: { kopf: 'herr', name: 'Torhüter', titel: 'vom Klammtor', start: ['Das Tor ist fertig. Jetzt ein Tor vor dem Tor.', 'Der Berg gibt gern. Wir nehmen, bis er hohl ist.', 'Tagsüber tragen wir Steine hinauf, nachts träumen wir davon.', 'Hast du auch einen Stein mitgebracht? Nein? Dann geh aus dem Weg!'], sieg: 'Mein Rücken … seit wann ist das Tal so leer? Holt neue Steine!' } },
  eisen: { name: 'Varkesh', titel: 'der Eisenschmied', macht: { 1: 'bohrer', 3: 'werk', 5: 'hemm' }, worte: {
    gefunden: ['Eine offene Naht?! Lehrlinge!', 'Weg von der Esse!'], flucht: ['Umgeschmiedet, umgezogen.', 'Heißes Eisen bleibt nicht liegen.'], wunde: ['Das lässt sich ausbeulen.'], waffe: ['Hammer! Amboss! Platte!', 'Noch eine Lage drauf.'], sieg: 'Schrott schmilzt man ein. Ich komme wieder, dicker.', bann: 'Das Feuer … ist aus …' },
    auftakt: [['m', 'Viermal hast du mein Werk verbogen. Weißt du, was ich daraus gelernt habe? Dickere Platten.'], ['d', 'Deine Lehrlinge hämmern, bis ihnen die Arme versagen. Dann hämmern sie weiter.'], ['m', 'Werkzeug nutzt sich ab. Man ersetzt es.'], ['d', 'Für diesen Satz habe ich eine besonders schwere Kugel gegossen.'], ['m', 'Dann lass hören, wie sie klingt, wenn sie abprallt.']],
    wende: [['m', 'Ein Riss. In meinem Werk. Unmöglich!'], ['d', 'Jede Rüstung hat eine Naht, Varkesh.'], ['m', 'Dann schließe ich sie mit meinem eigenen Leib!']],
    herr: { kopf: 'herrin', name: 'Schmiedemeisterin', titel: 'der Eisenwacht', start: ['Hammer her! Da ist noch eine Stelle ohne Eisen!', 'Verbogen ist nicht kaputt. Noch einmal ins Feuer damit!', 'Wir haben die Pflüge eingeschmolzen. Und die Töpfe. Alles wird Platte.', 'Ich höre keine Kugeln mehr. Ich höre nur den Takt.'], sieg: 'Die Esse ist aus? Zündet sie an! Sofort!' } },
};
// Was jeder Burgherr im Wahn sagen kann
export const WAHN = {
  gefunden: ['Da leuchtet etwas in der Wand? Sofort zumauern!', 'Finger weg, da kommt noch ein Erker hin!'], flucht: ['Es ist umgezogen? Dann bauen wir dort weiter.', 'Neue Kammer, neues Glück.'],
  wunde: ['Kurz war es still. Schrecklich. Weiterhämmern!', 'Au! Warum tut mir das weh?'], waffe: ['Die Waffe steht! Beim Bauen lässt man uns gefälligst in Ruhe!', 'Laden! Und danach gleich wieder an die Steine!'],
};
export const LEHRERIN = { name: 'Grimma', titel: 'Kanonenmeisterin' };
export const inne = (s, id) => (s.burgen[id] || 0) >= 5;                                       // für immer verbannt
export const machtVon = id => { for (const b in MAGIER) for (const n in MAGIER[b].macht) if (MAGIER[b].macht[n] === id) return { burg: b, stufe: +n, wer: MAGIER[b].name, wo: BURGEN[b].name }; return null; };
// Eine Fähigkeit ist frei, wenn sie zum Anfang gehört, ihr Magier in dieser Ausbaustufe besiegt ist oder sie schon gelernt wurde
export const freigegeben = (s, id) => { const m = machtVon(id); return !m || !!s.skills[id] || (s.burgen[m.burg] || 0) >= m.stufe; };
export const naechsteMacht = (s, burg) => { const n = Object.keys(MAGIER[burg].macht).map(Number).find(n => n > (s.burgen[burg] || 0)); return n ? { stufe: n, id: MAGIER[burg].macht[n] } : null; };
// Die Eisenkugel wird mit den Siegen schwerer, sobald alle Burgen einmal geschlagen sind
const GUSS = [7, 10, 13, 17, 21, 26, 31];
export const siege = s => Object.keys(BURGEN).reduce((n, id) => n + (s.burgen[id] || 0), 0);
const einmal = s => Object.keys(BURGEN).every(id => s.burgen[id] > 0);
export const guss = s => (einmal(s) ? GUSS.filter(n => siege(s) >= n).length : 0);
export const gussNaechster = s => (einmal(s) ? GUSS.find(n => n > siege(s)) || 0 : -1);      // -1: erst alle Burgen einmal schlagen

// Kopfbilder: linke Hälfte, 16 Zeilen × 8, wird gespiegelt. 1–3 Gewand, f Gesicht im Schatten, h/H Haut, e Augen, m/M Metall, g/G Gold, b/B Bart
export const KOPF = {
  sporn: ['.G......', '.gG.....', '.gg..111', '..gg1122', '...g1222', '...12233', '..1123ff', '..112fff', '..112fee', '..112ffe', '..1122ff', '..1112bb', '.11221bB', '1122311b', '12233211', '22333322'],
  dom: ['......g.', '..g..gG.', '..gg.g1G', '...gg122', '..g1223g', '...12333', '.g1123ff', '..112fhh', '..112fee', '.g112fhh', '..1122fh', '..11122f', '.1122g11', '112g3221', '1223g322', '22333g32'],
  nadeln: ['....MM..', '..MMmM..', '.Mm..mMM', '.M..1122', '....1223', '...12233', '..M123ff', '.Mm12fff', '.m112eef', '..112fff', '.M1122ff', 'Mm.1122f', 'm.112211', '.1122322', '11223M32', '12233mM3'],
  strom: ['........', '....MM..', '...MmmMg', '..M1122G', '..m12233', '..m1233f', '..m123hh', '..m12fhh', '..m12eeh', '..m12fhh', '..M112fh', '.Mm1112f', '.m.12211', 'Mm112232', 'm1122333', '11223333'],
  horn: ['...G...G', '.G..g..g', '..g..ggG', '....ggGG', 'Gg.gGG11', '..gG1122', '...g12ff', 'Ggg12fff', '...12eef', '..g12fff', '.G.12ffb', '...112bB', '..1122bB', '.11g231b', '112gG321', '1223gG32'],
  klamm: ['........', '..mmmmmm', '.mMMMMMM', '.mMmmmmm', '.mMm1111', '.mMmffff', '.mMfffff', '.mMffeef', '.mMfffff', '.mmbbfff', '..mbBbbb', '.1mbBBBB', '11mbBBbB', '122bBBBB', '1223bBBb', '22333bBB'],
  eisen: ['.....111', '...11122', '..1mmmmm', '..mMMMMM', '.1mMmMMm', '.1mMMMMM', '.1mM1111', '.1mMeef1', '.1mM1111', '.1mMMMMm', '.1mmMmMm', '..1mMmMm', '.11mmMMm', '112gmmmm', '12gG2111', '223gg332'],
  herr: ['........', '.g..g..g', '.gg.gg.G', '.gGGGGGG', '.bhHHHHH', '.bhHHHHH', '.bhbbbHH', '.bheeHHH', '.bhhhHHh', '.bbhHHHh', '.bbbbbbb', '..bBBBbb', '..bBBBBB', '.11bBBBB', '112gbBBb', '1223gbbb'],
  herrin: ['...g...g', '..gg..gG', '..gGGGGG', '..222222', '.1222222', '.122hHHH', '.12hHHHH', '.12hbbHH', '.12heeHH', '.12hHHHh', '.12hHHHh', '.122hHbb', '.1222hHH', '.11222hh', '1122gg22', '12233gG3'],
  meisterin: ['........', '...11111', '..122222', '.1222333', '11111111', '..bBhHHH', '..bmmmmH', '..bmeemm', '..bmmmmH', '..bhHHHh', '..bBhHHH', '...bhhee', '....bhhh', '..11g11h', '.122gg11', '12233gg2'],
};
// Gestalt des Magiers über der Burg: Leib unter dem Kopfbild, linke Hälfte, 12 breit, wird gespiegelt. arm: gesenkt oder erhoben
export const LEIB = ['......112222', '....11122333', '....11222332', '......122332', '......122332', '......122322', '......12g3GG', '......1123g2', '.....1122322', '.....1122332', '.....1122332', '....11223322', '....1122332.', '....1122332.', '...1122332..', '...1.12232..', '..1..1232...', '.....1.22...', '....1...2...'];
export const ARME = { ruht: { y: 16, z: ['...112..', '..1122..', '.1122...', '.122....', 'e22.....', 'ee......', '.e......'] }, wirkt: { y: 6, z: ['.ee.....', 'eeee....', '.ee.....', '.122....', '.1122...', '..1122..', '..11222.', '...1122.', '....1122', '....1122', '.....112'] } };
