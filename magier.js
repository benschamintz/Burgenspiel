// Die sieben Magier: wer in welcher Burg sitzt, was er sagt, welche Macht ein Sieg freigibt. Dazu die Einführung. Nur Daten.
import { BURGEN } from './burgen.js';

export const RAHMEN = 'Sieben Magier haben sich in den alten Burgen eingenistet und greifen nach der Macht im Land. Jeder hat seine Kraft in ein Herz gelegt, das in den Mauern schlägt. Treib sie aus!';
export const ENDE = 'Alle sieben Herzen sind erloschen. Das Land gehört wieder niemandem, der es beherrschen will.';
// worte: start je Ausbaustufe, sonst je Ereignis eine Auswahl. macht: Ausbaustufe → Fähigkeit im Arsenal
export const MAGIER = {
  sporn: { name: 'Morvath', titel: 'der Glutrufer', macht: { 1: 'grob', 3: 'brand', 5: 'wagen' }, worte: {
    start: ['Eine einzige Kanone? Mein Drache schläft noch nicht einmal ein deswegen.', 'Du hast mich aus dem Stein gebrannt. Ich habe ihn höher gebaut.', 'Der Drachenkopf ist erwacht. Riechst du den Rauch?', 'Vier Bogen, ein Feuer. Komm näher.', 'Bergsporn brennt für mich oder gar nicht.'],
    gefunden: ['Finger weg von meiner Glut!', 'Du siehst sie leuchten? Dann sieh genau hin, es ist das Letzte.'], flucht: ['Glut springt weiter. Such nur.', 'Feuer hält man nicht fest.'], wunde: ['Das wirst du mit Asche bezahlen!'], waffe: ['Atme tief ein, kleiner Kanonier.', 'Brenn!'], sieg: 'Du löschst nur diese Flamme. Ich entfache die nächste.', bann: 'Kalt … so kalt …' } },
  dom: { name: 'Isgard', titel: 'die Dornenmutter', macht: { 1: 'ranke', 3: 'tief', 5: 'sporen' }, worte: {
    start: ['Still. Hier wächst etwas.', 'Du hast geschnitten. Geschnittenes treibt doppelt.', 'Meine Rose blüht. Sie blüht in deine Richtung.', 'Unter jedem Stein liegt jetzt eine Wurzel.', 'Der Dom ist mein Garten. Du bist Dünger.'],
    gefunden: ['Reiß es nicht heraus!', 'Du hast die Knospe gesehen.'], flucht: ['Wurzeln finden immer einen anderen Weg.', 'Welk hier, blüh dort.'], wunde: ['Du brichst Zweige, keine Wurzel.'], waffe: ['Halt still, gleich blüht es.', 'Dornen brauchen keinen Wind.'], sieg: 'Schneide nur. Im Frühjahr stehe ich wieder hier.', bann: 'So endet also der Winter …' } },
  nadeln: { name: 'Aruun', titel: 'der Windsprecher', macht: { 1: 'kraehe', 3: 'leicht', 5: 'rosse' }, worte: {
    start: ['Deine Kugeln fliegen durch meine Luft. Vergiss das nicht.', 'Ich habe die Brücken neu gespannt. Höher.', 'Der Sturmrufer hört auf mich. Hör du auf ihn.', 'Zwischen meinen Nadeln verirrt sich jeder Schuss.', 'Hier oben gibt es nur Wind und mich.'],
    gefunden: ['Ein Fenster offen? Wie nachlässig.', 'Du hast Augen wie ein Falke.'], flucht: ['Schon fort, wie jede Böe.', 'Fang den Wind, wenn du kannst.'], wunde: ['Du hast mich gestreift. Mehr war es nicht.'], waffe: ['Hörst du es pfeifen?', 'Jetzt bläst es!'], sieg: 'Ich wehe nur weiter. Du wirst mich wieder hören.', bann: 'Windstill … zum ersten Mal …' } },
  strom: { name: 'Nerith', titel: 'die Flutherrin', macht: { 1: 'statik', 3: 'graeber', 5: 'laub' }, worte: {
    start: ['Der Fluss trägt alles fort. Auch dich.', 'Ein Leck, mehr hast du nicht geschlagen.', 'Meine Schleusen sind dicht. Noch.', 'Das Ufer, auf dem du stehst, gehört dem Wasser.', 'Ich bin der Strom. Du bist Treibgut.'],
    gefunden: ['Du trübst mein Wasser!', 'Tief geschaut. Zu tief.'], flucht: ['Wasser findet jede Ritze.', 'Ich fließe weiter.'], wunde: ['Selbst Stein blutet hier Wasser.'], waffe: ['Hol Luft.', 'Schleusen auf!'], sieg: 'Ebbe. Du kennst doch das, was danach kommt?', bann: 'Alles versickert …' } },
  horn: { name: 'Solveth', titel: 'der Sonnenpriester', macht: { 1: 'auge', 3: 'prisma', 5: 'seher' }, worte: {
    start: ['Knie nieder, es blendet sonst.', 'Die Sonne ging unter. Sie geht auch wieder auf.', 'Mein Spiegel sieht dich, sobald du ihn siehst.', 'Von hier oben wirfst du nicht einmal einen Schatten.', 'Mittag. Für immer.'],
    gefunden: ['Sieh nicht direkt hinein!', 'Du wagst einen Blick auf das Licht?'], flucht: ['Das Licht wandert, das tut es immer.', 'Such den Schatten, dort bin ich nicht.'], wunde: ['Ein Fleck auf der Sonne, sonst nichts.'], waffe: ['Der Spiegel steht richtig.', 'Lichte dich!'], sieg: 'Nur eine Wolke. Sie zieht vorüber.', bann: 'Es wird dunkel … endlich …' } },
  klamm: { name: 'Grumdal', titel: 'der Steinwecker', macht: { 1: 'schwer', 3: 'lang', 5: 'stahl' }, worte: {
    start: ['Hrm. Kiesel. Du wirfst mit Kieseln.', 'Steine kann man stapeln. Habe ich getan.', 'Der Riese ist wach. Er mag keinen Lärm.', 'Der Berg hat Zeit. Du nicht.', 'Ich bin älter als die Schlucht. Klopf nur an.'],
    gefunden: ['Hrm. Loch in der Wand.', 'Das gehört dir nicht.'], flucht: ['Der Berg hat viele Höhlen.', 'Rutsch weiter, Herz.'], wunde: ['Ein Riss. Risse hatte ich schon viele.'], waffe: ['Kopf einziehen, Kleiner.', 'Weck ihn nicht … zu spät.'], sieg: 'Geröll wird wieder Fels. Dauert nur.', bann: 'Gut. Dann schlafe ich eben …' } },
  eisen: { name: 'Varkesh', titel: 'der Eisenschmied', macht: { 1: 'bohrer', 3: 'werk', 5: 'hemm' }, worte: {
    start: ['Hörst du das? So klingt eine Kugel, die nichts ausrichtet.', 'Jede Delle habe ich doppelt beschlagen.', 'Die Schmiede glüht. Triff mich, und ich panzere nach.', 'Such nach Fugen. Ich habe sie auch gesucht.', 'Kein Stein mehr ohne Eisen. Vollkommen.'],
    gefunden: ['Eine offene Naht?! Lehrlinge!', 'Weg von der Esse!'], flucht: ['Umgeschmiedet, umgezogen.', 'Heißes Eisen bleibt nicht liegen.'], wunde: ['Das lässt sich ausbeulen.'], waffe: ['Hammer! Amboss! Platte!', 'Noch eine Lage drauf.'], sieg: 'Schrott schmilzt man ein. Ich komme wieder, dicker.', bann: 'Das Feuer … ist aus …' } },
};
export const LEHRERIN = { name: 'Grimma', titel: 'Kanonenmeisterin' };
export const inne = (s, id) => (s.burgen[id] || 0) >= 5;                                       // für immer verbannt
export const machtVon = id => { for (const b in MAGIER) for (const n in MAGIER[b].macht) if (MAGIER[b].macht[n] === id) return { burg: b, stufe: +n, wer: MAGIER[b].name, wo: BURGEN[b].name }; return null; };
// Eine Fähigkeit ist frei, wenn sie zum Anfang gehört, ihr Magier in dieser Ausbaustufe besiegt ist oder sie schon gelernt wurde
export const freigegeben = (s, id) => { const m = machtVon(id); return !m || !!s.skills[id] || (s.burgen[m.burg] || 0) >= m.stufe; };
export const naechsteMacht = (s, burg) => { const n = Object.keys(MAGIER[burg].macht).map(Number).find(n => n > (s.burgen[burg] || 0)); return n ? { stufe: n, id: MAGIER[burg].macht[n] } : null; };
// Die Eisenkugel wird mit den Siegen schwerer
const GUSS = [1, 3, 6, 10, 15, 21, 28];
export const siege = s => Object.keys(BURGEN).reduce((n, id) => n + (s.burgen[id] || 0), 0);
export const guss = s => GUSS.filter(n => siege(s) >= n).length;
export const gussNaechster = s => GUSS.find(n => n > siege(s)) || 0;

// Kopfbilder: linke Hälfte, 16 Zeilen × 8, wird gespiegelt. 1–3 Gewand, f Gesicht im Schatten, h/H Haut, e Augen, m/M Metall, g/G Gold, b/B Bart
export const KOPF = {
  sporn: ['.G......', '.gG.....', '.gg..111', '..gg1122', '...g1222', '...12233', '..1123ff', '..112fff', '..112fee', '..112ffe', '..1122ff', '..1112bb', '.11221bB', '1122311b', '12233211', '22333322'],
  dom: ['......g.', '..g..gG.', '..gg.g1G', '...gg122', '..g1223g', '...12333', '.g1123ff', '..112fhh', '..112fee', '.g112fhh', '..1122fh', '..11122f', '.1122g11', '112g3221', '1223g322', '22333g32'],
  nadeln: ['....MM..', '..MMmM..', '.Mm..mMM', '.M..1122', '....1223', '...12233', '..M123ff', '.Mm12fff', '.m112eef', '..112fff', '.M1122ff', 'Mm.1122f', 'm.112211', '.1122322', '11223M32', '12233mM3'],
  strom: ['........', '....MM..', '...MmmMg', '..M1122G', '..m12233', '..m1233f', '..m123hh', '..m12fhh', '..m12eeh', '..m12fhh', '..M112fh', '.Mm1112f', '.m.12211', 'Mm112232', 'm1122333', '11223333'],
  horn: ['...G...G', '.G..g..g', '..g..ggG', '....ggGG', 'Gg.gGG11', '..gG1122', '...g12ff', 'Ggg12fff', '...12eef', '..g12fff', '.G.12ffb', '...112bB', '..1122bB', '.11g231b', '112gG321', '1223gG32'],
  klamm: ['........', '..mmmmmm', '.mMMMMMM', '.mMmmmmm', '.mMm1111', '.mMmffff', '.mMfffff', '.mMffeef', '.mMfffff', '.mmbbfff', '..mbBbbb', '.1mbBBBB', '11mbBBbB', '122bBBBB', '1223bBBb', '22333bBB'],
  eisen: ['.....111', '...11122', '..1mmmmm', '..mMMMMM', '.1mMmMMm', '.1mMMMMM', '.1mM1111', '.1mMeef1', '.1mM1111', '.1mMMMMm', '.1mmMmMm', '..1mMmMm', '.11mmMMm', '112gmmmm', '12gG2111', '223gg332'],
  meisterin: ['........', '...11111', '..122222', '.1222333', '11111111', '..bBhHHH', '..bmmmmH', '..bmeemm', '..bmmmmH', '..bhHHHh', '..bBhHHH', '...bhhee', '....bhhh', '..11g11h', '.122gg11', '12233gg2'],
};
