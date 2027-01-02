# Mage Raze

Belagerungsspiel im Browser: Dark Fantasy der Achtziger in 3D mit groben Pixeln. Privates Projekt.

- **`/` – Mage Raze (Arbeitstitel war Burgenspiel):** sieben Burgen mit sieben Magiern, jede in einer eigenen Landschaft, von rund 30 000 Blöcken (Stufe I) bis über 200 000 (Stufe V). Alle wehren sich.
- **`/schussprobe` – Schussprobe:** der frühere 2D-Prototyp mit Skillbaum, Geschossarten und Titanenburg (eigene README).

## Starten und testen

`npm start` (beliebiger Webserver genügt, kein Build) und `npm test` (Teile: `node test.mjs regeln [Stichwort]` oder `bots`). Schalter in der Adresse: `?burg=7` festes Gelände, `?stufe=1…5` Ausbaustufe, `?ort=sporn|dom|nadeln|strom|horn|klamm|eisen|ring|mal`,
`?stimmung=0…8`, `?test` legt `window.probe` für automatische Tests an.

## Regeln

- **Ziel:** Das eine Herz der Burg löschen. Drei zufällige Kammern ohne Fenster sind seine Verstecke, in den übrigen lagert Pulver.
  Es zieht etwa alle acht Runden um. Getroffen flieht es sofort in ein geschlossenes Versteck, entdeckt und in Ruhe gelassen nach drei
  Schüssen. Offene Verstecke meidet es; ist keines mehr übrig, sitzt es fest. Stürzt sein Turm, bleibt ihm
  nur noch ein Treffer und es flieht; war es schon verletzt, erlischt es. Als gestürzt gilt ein Turm, von dem weniger als die Hälfte steht (`gestuerzt` in `welt.js`).
  Es hält je nach Ausbaustufe zwei bis vier Treffer aus, ein Schuss kostet höchstens einen (Turmsturz ausgenommen). Einschläge in der Nähe verraten es („pocht“).
- **Karte:** freie Platzwahl auf allem, was eben genug und zu Fuß erreichbar ist (gepunktet, orange = eine Nacht). Acht benannte
  Aussichtspunkte. Vorab sieht man freie Sichtlinien zu entdeckten Herzen, Entfernung, Höhe und Marschdauer.
- **Nach dem Sieg:** „Weiter auf die Burg schießen“ auf der Siegtafel (`tobe` in `spiel.js`): alle eigenen Geschosse und Pulver ohne Ende, keine Gegenwehr, Umziehen ohne Marsch und ohne Reparatur, nichts wird gewertet. „Fertig“ führt zurück zur Bilanz (`ausgetobt`).
- **Chronik:** steht nur auf der Karte: der letzte Hinweis aufs Herz und die letzte Nachricht, auf breiten Bildschirmen gleich der ganze Verlauf, sonst per Antippen. Beim Zielen erscheinen Nachrichten kurz und verschwinden (`sag` = Nachricht mit Eintrag, `tipp` = flüchtiger Hinweis, `notiz` = nur Eintrag).
- **Himmelsrichtungen:** Kompassband beim Zielen und Zuschauen, auf der Karte N, O, S, W auf dem runden Kartenrand (`KRANZ`). Holst du die Karte heran, rücken sie ins Bild nach. Floh das Herz aus einem offenen Versteck, zeigt dort ein Pfeil die Richtung.
- **Marsch:** je weiter, desto mehr Steine mauert die Besatzung nach, höchstens 40 und ein Siebtel des Schadens (`nachbau` in `welt.js`). Geöffnete Kammern bleiben offen, Eingestürztes bleibt liegen.
- **Schuss:** Feuer halten lädt Pulver (Pegel steigt und fällt), loslassen schießt. Das Kreuz zeigt den
  Einschlag bei voller Ladung, die drei Striche darunter ¾, ½ und ¼ (ohne Wind gerechnet), dazu der letzte Einschlag. Der Wind weht überall gleich und dreht nur langsam (Pfeil und Stärke in der Kopfzeile, auch an Fahnen und Rauch zu sehen).
- **Fadenkreuz:** hell, wo die Kugel Mauerwerk trifft; grau, wo sie über die Burg hinweggeht und nur Gelände trifft. Gilt auch für die Striche der kleineren Ladungen.
- **Statik:** Jedes Bauteil wird Schicht für Schicht geprüft: Restmauer und Lage des Schwerpunkts. Zu schwach heißt Bruch,
  schief heißt Kippen in genau diese Richtung. Was den Halt zum Fels verliert, fällt.
- **Stürze:** Türme reißen schon im Kippen auseinander und verlieren Brocken; die Teile fallen einzeln weiter. Beim Aufprall nehmen beide
  Seiten Schaden, das fallende Teil wird gebremst oder zerbricht. Steckt es zu tief in einem Gebäude, zerschellt es dort.
- **Brücken** kippen nicht: Sie zerfallen in kurze Stücke, die nacheinander senkrecht fallen. Stege brauchen Halt an beiden Enden.
- **Kamera im Sturz:** wischen dreht und neigt, Rad oder zwei Finger zoomen, auch Pfeiltasten; ein kurzer Tipp spult vor.
- **Widerstand:** Dach, Holz, Stoff und Fenster reißen leichter ab als Stein, Mauern halten am Fuß besser als oben (`weich` in `welt.js`).
  Ein normaler Schuss reißt höchstens 42 % einer Turmschicht heraus, damit kein Turm nach einem Treffer fällt.

- **Kamera beim Zielen:** Sie steigt so weit, dass der Einschlagpunkt immer über der Mündung zu sehen ist (`zielKamera` in `spiel.js`), auch beim Schuss ins Tal.
- **Geladenes Geschoss:** ragt aus der Mündung, zwei Reifen am Rohr tragen seine Farbe (`setzeLadung` in `bild.js`).
- **Menü:** Im Level sind nur Geschosse, Karte, Arsenal, Menü und Feuer zu sehen. Klang, Licht, Abbrechen und die Schalter des Übungsplatzes liegen hinter „Menü“.

## Magier und Geschichte (`magier.js`)

Sieben Magier haben sich in den Burgen eingenistet und halten Burgherren und Bewohner in einem Bauwahn: Was man einreißt, steht bald größer wieder da.
Ihre Kraft steckt in den Herzen.

- **Stufe I bis IV:** Es spricht der Burgherr im Wahn (`herr` je Burg, gemeinsame Sätze in `WAHN`), mit Kopfbild und ohne das Spiel anzuhalten.
- **Stufe V:** Der Magier selbst schwebt über dem höchsten Turm (`setzeMagier` in `bild.js`, Gestalt aus `KOPF`, `LEIB` und `ARME`). Zu Beginn und vor dem letzten Treffer
  gibt es ein Zwiegespräch mit dem Ritter (`auftakt`, `wende`; `zwieAuf` in `spiel.js`), überspringbar. Mit dem letzten Treffer löst er sich auf und ist verbannt.
- **Schriftzug:** `bilder/schriftzug.png` (248 × 168, freigestellt) und die Runen als zweite Ebene `bilder/runen.png`, die langsam glimmt. Groß im Vorspann, einzeilig auf dem Startbild (Ausschnitte per CSS, `.zeile`).
- **Titelbild (`vorspann.js`):** Der Ritter sitzt in der Wiese vor der Burg. Links ziehen die Wolken nach links oben, rechts nach rechts oben, Gras und Blumen neigen sich in Böen.
  Bei jedem Start spielt die Geschichte an der Burg (überspringbar): Ein Licht kommt über die Brücke, die Fenster leuchten, neue Türme wachsen, einer stürzt ein und steht höher wieder auf (`buehneTakt`, `maleBurg`).
  Erst danach schwenkt die Kamera in einem Zug zum Ritter, wobei sich Ferne, Burgberg und Wiese verschieden schnell bewegen. Auf dem Startbild über „Geschichte“, im Testmodus mit `?vorspann`. Der Text blättert nur mit „Weiter“ (oder Enter, Leertaste, Pfeil rechts).
  `bilder/vorspann.png` enthält die Ebenen untereinander, 384 breit: Grundbild ohne Blumen, Wiese ohne Ritter, Wiese mit Blumen, Maske (blau = Ebene), Himmel, Ferne ohne Burg, Burgberg unter der Wiese.

| Burg | Magier | frei nach Stufe I | III | V |
| --- | --- | --- | --- | --- |
| Bergsporn | Morvath, der Glutrufer | Grobes Pulver | Brandsatz | Pulverwagen |
| Dornendom | Isgard, die Dornenmutter | Rankenanker | Tiefe Wurzeln | Sporen |
| Himmelsbrücken | Aruun, der Windsprecher | Knochenkrähe | Leichte Knochen | Totenrosse |
| Stromwacht | Nerith, die Flutherrin | Statikauge | Totengräber | Tarnlaub |
| Sonnenhorn | Solveth, der Sonnenpriester | Sternenauge | Gespaltenes Licht | Herzbann |
| Klammtor | Grumdal, der Steinwecker | Schwere Kugel | Lange Kette | Stahlmantel |
| Eisenwacht | Varkesh, der Eisenschmied | Uhrwerkbohrer | Zweites Werk | Sand im Getriebe |

Freigegebenes kostet weiterhin Punkte. Was in einem älteren Spielstand schon gelernt war, bleibt. Neue Magier: Eintrag in `MAGIER` mit Kopfbild in `KOPF` (16 × 8 Zeichen, gespiegelt).
**Eisenkugel:** wird erst schwerer, wenn alle sieben Burgen auf Stufe I geschlagen sind, dann nach 7, 10, 13, 17, 21, 26 und 31 Siegen, je 3 % größere Löcher (`guss`).
**Schwere Kugel** (Punkte im Arsenal): eine Verbesserung je Ausbaustufe, auf der alle sieben Burgen geschlagen sind (`ueberall`, `grenze` in `feldzug.js`). Ältere Spielstände darüber werden zurückgestuft und bekommen die Punkte zurück.
**Einführung:** nach den zwei Lektionen (unten) vier Schritte mit Kanonenmeisterin Grimma (`LEHRE` in `spiel.js`) bei der ersten Belagerung. Wer die Lektionen auslässt, bekommt alle sieben Schritte.

## Lektionen (`proben.js`)

Zwei kleine Orte vor den Burgen, ohne Gegenwehr, Pulver unbegrenzt, nur Eisenkugel. Neue Spieler beginnen hier, danach geht es weiter zum Bergsporn. Jede lässt sich überspringen und über das Startbild oder „Einführung“ wiederholen. Sie zählen nicht zum Feldzug (`stand.probe` = geschaffte Lektionen).

- **Kreistor** (heller Tag, Klippen über dem Meer): dreimal durch den steinernen Kreis schießen (`AUFGABEN`): nah vor der Treppe, weiter weg von der Seite, bei Seitenwind. Nach jedem Fehlschuss sagt Grimma, was falsch war (`ratschlag`). Beschädigt sich das Tor zu stark, steht es zum nächsten Schuss wieder.
- **Drei Male** (Schneetal bei Nacht unter einem hellen Stern): drei kleine Bauten mit je einer Kammer, ein Herz wandert zwischen ihnen wie in den Burgen und hält drei Treffer aus.

## Gegenwehr (`wehr.js`)

Nach jedem Schuss ist die Burg am Zug. In der Kopfzeile steht, wie weit ihre Waffe geladen ist und welche Posten noch stehen.

Die Besatzung wächst mit der Ausbaustufe (`BESATZUNG` in `burgen.js`), nach jedem ihrer Schüsse sind zwei Runden Ruhe, auf Stufe V eine:

| Stufe | Ballisten | Meisterschützen | Katapulte | Ersatz | Spezialwaffe |
| --- | --- | --- | --- | --- | --- |
| I | 1 | – | – | – | – |
| II | 2 | 1 | – | 1 | – |
| III | 3 | 1 | – | 1 | ja |
| IV | 3 | 1 | 1 | 2 | ja |
| V | 3 | 2 | 2 | 3 | ja |

- **Balliste:** auf Mauern, Türmen oder Bastionen. Wer dich sehen kann, nimmt zwei Runden Maß und schießt dann auf deine Kisten; ein Treffer zerstört ein Spezialgeschoss.
- **Meisterschütze:** steht im Holzerker an einem Turm (`besetze`). Trifft er, pendelt die Ladung deines nächsten Schusses schneller.
- **Katapult:** braucht keine Sicht. Der erste Wurf geht meist daneben, jeder weitere auf dieselbe Stellung trifft eher und kostet 2 Pulver. Umziehen wirft es zurück.
- **Ersatz:** Ein Treffer genügt, um einen Posten auszuschalten. Nach 7 bis 9 Runden stellt die Besatzung ihn wieder auf, aber nur, wenn seine Plattform noch steht (`plattform`), höchstens so oft wie in der Tabelle und nie kurz hintereinander.
- **Spezialwaffe (je Burg eine andere, ab Stufe III):** lädt 6 bis 8 Runden, auf Stufe III und IV etwas länger, warnt und schlägt nach deinem nächsten Schuss zu. Treffer werfen sie zwei Stufen zurück,
  der zweite oder dritte zerstört sie. Wer vorher weiterzieht, verliert nur die alte Stellung. Ist die eigene Stellung zerstört, muss man umziehen.

| Burg | Waffe | Wirkung |
| --- | --- | --- |
| Bergsporn | Drachenkopf | Verbrennt die Stellung und eine ganze Kiste. |
| Dornendom | Dornenrose | Überwuchert die Stellung. |
| Himmelsbrücken | Sturmrufer | Vier Runden Sturmböen, die Geschosse weit ablenken und nach jedem Schuss drehen. |
| Stromwacht | Flutschleuse | Strom steigt vier Runden, tiefe Stellungen gehen unter. |
| Sonnenhorn | Sonnenspiegel | Verglüht, was er sieht. Hügel geben Deckung. |
| Klammtor | Klammriese | Steinschlag im weiten Umkreis. |
| Eisenwacht | Panzerschmiede | Beschlägt das zuletzt beschossene Bauteil auf der Seite deiner Stellung mit neuen Eisenplatten (`panzere` in `welt.js`). |

**Vorrat:** Spezialgeschosse liegen in Kisten neben der Kanone, 4 bis 8 Stück je Sorte und Fähigkeitsstufe je Belagerung (`vorrat` in `arsenal.js`). Eisenkugeln nur durch Pulver begrenzt.

## Landschaften (`land.js`, Bewuchs in `natur.js`)

- **Alpen** (Bergsporn), **Moor** mit Gräbern und Ruinen (Dornendom), **Bergsee** (Himmelsbrücken): Beschuss von allen Seiten.
- **Fluss** (Stromwacht): breiter Strom vor der Burg, Steilwände dahinter, Stellungen nur am Südufer.
- **Ebene** (Sonnenhorn): letzter Berg einer Kette, deren Grat bis an die Rückwand der Burg läuft, ringsum Felder, Dörfer und Mühlen; von Norden schützt der Berg.
- **Aschenkessel** (Eisenwacht): Basalt, Lavaseen, ein Vulkan am Horizont, Beschuss von allen Seiten.
- **Schlucht** (Klammtor): Sperrburg zwischen Felswänden, Stellungen nur im Westen, am Grund oder auf Felsbändern.

Fels hat Schichten, Risse und Grate, dazu Wiesen, Äcker, Uferstreifen, Schnee und fernes Gelände bis zum Horizont.

## Burgen (`burgen.js`)

- **Bergsporn:** Ritterburg mit steinerner Brücke.
- **Dornendom:** gotische Kathedralenfestung, Doppelturmfront mit Rosette, Strebebögen, Nadelturm.
- **Himmelsbrücken:** fünf Felsnadeln, verbunden durch hohe Viadukte und Stege, viele Seitentürme, Wehrgänge aus Holz.
- **Stromwacht:** Stufenburg mit Ufermauer, Wassertor, Leuchtturm und hellem Bergfried.
- **Sonnenhorn:** Terrassenstadt mit vier Ebenen, drei Mauerringen, Bürgerhäusern und Sonnenturm.
- **Klammtor:** drei Riegel hintereinander, Bogendamm über die ganze Schlucht, Türme bis über den Rand.
- **Eisenwacht:** wuchtige Schmiedefestung mit Schloten, fast ganz mit Eisenplatten verkleidet (Stufe I 45 %, Stufe V 95 % der möglichen Stellen). Schwach sind Fenster, Fugen und Dächer.
- **Einrichtung (`deko.js`):** möblierte Turmzimmer und Säle, Banner, Feuerschalen, Wasserspeier, Höfe mit Brunnen, Marktständen, Bäumen,
  Statuen und Karren, am Dom ein Friedhof. Alles zerstörbar, trägt aber nichts.

## Sichtbarer Aufbau (`bild.js`)

Neue Steine tragen im Netz eine Kennung (`neuM`, `baueNeu`), der Shader (`NEUBAU`) lässt sie einzeln an ihren Platz fliegen und ausglühen.
- **Lagerwechsel:** Die Kamera zeigt die ganze Burg von weitem, ein Stück über der letzten Stellung (`rueckblick` in `spiel.js`), und fliegt dann um die Burg zur neuen. Die Besatzung schließt zuerst, was von der alten Stellung offen zu sehen ist (`flicke`). Die neuen Steine funkeln und glühen noch neun Sekunden.
- **Neustart, nächste Stufe, andere Ausbaustufe auf dem Startbild:** Was in der alten Ruine fehlt, setzt sich neu zusammen. Bei „weniger Bewegung“ steht die Burg sofort.

## Sonderbausteine

Mehrere Felder groß, brechen immer am Stück (`SONDER` in `welt.js`): Großer Quader (2×2×2, zwei Treffer), Pulverfass
(nur in Innenräumen; Explosion mit Radius `FASS`, Kettenreaktion, auch in fallenden Türmen), Schlussstein (Abschnitt stürzt ein), Eisenblock (3×3×3, an der Eisenwacht als 3×3×2-Platte; Kugeln prallen ab, erst die dritte löst ihn),
Sturmglocke (Fenster ringsum zerspringen).

## Arsenal (`arsenal.js`)

Eisenkugel und sechs Reiche mit je einem Geschoss und drei Ausbauten: Bombarde, Lichtlanze, Kettenkugel, Rankenanker, Knochenkrähe
(lenkbar), Uhrwerkbohrer. Die Kette reißt nur die Außenmauer auf; kleine Türme fallen nach 2 bis 6 gezielten Treffern. Ranken ziehen
nicht, sie zermürben langsam: Die Mauer trägt mit der Zeit höchstens ein Drittel weniger (mit Tiefen Wurzeln 42 %) und verliert jede Runde mehr einzelne Steine. Allein fällen sie keinen Turm. Starke Geschosse kosten 2 bis 3 Pulver. **Übungsplatz:** Pulver unendlich, alles auf Stufe 5 und einzeln abschaltbar, jede Ausbaustufe wählbar, Marsch
kostenlos, „Neu bauen“, Wind und Gegenwehr abschaltbar.

## Urgewalten (`urgewalt.js`)

Drei Waffen für das Ende des Spiels: auf dem Übungsplatz frei und unbegrenzt, im Feldzug, sobald alle sieben Burgen auf
Stufe V besiegt sind (jede einmal je Belagerung, beim Weiterschießen nach dem Sieg unbegrenzt). Knopf „Urgewalt“ oder
Taste U öffnet die Karte; dort Waffe wählen, Ring verschieben, entfesseln. Sie kosten kein Pulver.

- **Kolosskatapult:** Eine gewaltige Steinkugel fliegt von hinten über das Lager hinweg in hohem Bogen und fällt mindestens 65° steil in
  die Zone. Im Mauerwerk verliert sie die seitliche Fahrt und schlägt sich bis zum Boden durch, danach trifft eine Druckwelle die Nachbarn.
- **Meteorit:** kommt von links oder rechts, vom Angreifer aus gesehen (steht er im Süden, also aus Westen oder Osten, umschaltbar), mit 40° Einfallswinkel.
  Nur wenn ein Berg im Weg steht, fällt er steiler. Er pflügt sich bis zur Zone durch, explodiert und lässt Glut zurück.
- **Erdbeben:** sechs Stöße ohne Ziel. Heile Bauteile halten stand; an Breschen lösen sich Randsteine, je größer der Schaden, desto
  mehr, und Angeschlagenes trägt weniger. Die Karte zeigt vorher, wie stark jedes Teil beschädigt ist.

Der Ring auf der Karte zeigt die Einschlagstelle. Ihn bewegen nur die Pfeiltasten oder das Steuerkreuz (`schiebe` in `spiel.js`), kurz getippt fein,
gehalten schneller. Ziehen, ‹ › sowie A, D, W und S drehen und neigen die Karte. Im Flug lässt sich die Stelle noch bis zu 35 Blöcke
weit verschieben (`lenke` in `urgewalt.js`), die Ankunftszeit bleibt gleich. Gezeigt wird alles mit Weitwinkel vom Belagerungsort aus
(`fernblick` in `spiel.js`), beim Meteoriten steht die Kamera still.

Für das Herz gelten die üblichen Regeln: höchstens ein Treffer je Einsatz, außer beim Turmsturz.

## Feldzug (`feldzug.js`)

- **Burgen in fünf Ausbaustufen:** Stufe I ist ein kleiner Kern mit einer Balliste. Nach jedem Sieg steht die Burg größer wieder da: neue Türme und
  Mauern, höhere Türme, mehr Quader und Besatzung, ab Stufe III die Spezialwaffe. Baustellen und Palisaden zeigen, was als Nächstes kommt
  (`ab` an den Bauteilen in `burgen.js`). Stufe V ist drei- bis siebenmal so groß wie Stufe I: Türme 30 % höher (`WUCHS`), dazu ein äußerer Festungsring (`b.vorburg`) mit zwei der drei Ballisten. Alle sieben Burgen sind von Anfang an auf Stufe I offen.
- **Das Herz verrät sich durch Nebel:** Ist seine Kammer offen, steigt aus jedem Loch eine dünne Nebelfahne in der Farbe des Herzens auf (`lichtwege` in
  `welt.js`, `nebelAus` in `bild.js`). Knapp daneben kommen nur dünne Schwaden, eine leere Kammer stößt grauen Staub aus.
- **Grundausstattung:** Bombarde, Lichtlanze und Kettenkugel gibt es von Beginn an, dazu zwei freie Punkte (`ANFANG` in `arsenal.js`).
- **Ballisten, Katapulte und Schützen** (`balliste.js`, `ARTEN`) sind kleine bewegliche Modelle aus wenigen groben Formen: Sie drehen sich zur Stellung, spannen bis zum Schuss (glühende
  Spitze = schießt als Nächstes) und zerspringen bei einem Treffer. Wo keine Mauer frei ist, steht eine eigene Bastion (`b.bastion` in `burgen.js`).
- **Der Burghügel wächst mit:** Auf kleinen Stufen fällt das Gelände rund um das Mauerwerk zu einem bewachsenen Hang ab (`grundriss` in `welt.js`,
  `huegel` in `burgen.js`). Erst Stufe V hat die volle Plattform.
- **Erfahrung:** 200 bis 520 je Sieg, gespartes Pulver bringt bis zu einem Viertel mehr, eine schon besiegte Stufe die Hälfte. Eine Niederlage bringt
  höchstens ein Zehntel. Jedes Level gibt einen Punkt.
- **Fähigkeiten in fünf Stufen:** 24 Fähigkeiten, nur die drei der Grundausstattung sind sofort offen,, Kosten 1, 1, 2, 2, 3 Punkte. Zahlen in `WERT` in `arsenal.js`.
- **Spielstand** im Browser (`burgenspiel2`), „Umlernen“ gibt alle Punkte zurück, „Spielstand zurücksetzen“ auf dem Startbild löscht alles (zweimal drücken).

## Dateien

| Datei | Inhalt |
| --- | --- |
| `burgen.js` | Baumeister (Türme, Hallen, Viadukte …), die sieben Burgen, ihr Bauplatz und ihre Aussichtspunkte. |
| `geschuetz.js` | Formen für Kanone, Lafette, alle Geschosse und das Lager, je Stück zu einem Netz verschmolzen. |
| `gestalten.js` | Magier als grobe Pixelbilder (Kopf, ruhig, beim Wirken) nach Gemini-Blättern, alle sieben. Erzeugt mit `werkzeug/magierbild.py` (je Magier ein Eintrag in `ARTEN`); Morvath und Isgard danach von Hand nachgeputzt. Prompts in `docs/gemini-magier.md`. |
| `proben.js` | Die zwei Lektionen: Kreistor und Drei Male, Aufgaben und Ratschläge. |
| `land.js` | Höhenform, Hauptweg, Wasser und Bewuchs je Landschaft. Ohne Grafik. |
| `natur.js` | Bäume, Felsen, Häuser, Boote … als Instanzen. |
| `wehr.js` | Gegenwehr: Besatzung, Ersatz und Spezialwaffen. Ohne Grafik. |
| `feldzug.js` | Ausbaustufen, Erfahrung, Punkte, Spielstand. |
| `vorspann.js` | Bewegtes Titelbild mit Geschichte. |
| `magier.js` | Magier, Burgherren, Sätze, Kopfbilder, was ein Sieg freigibt. |
| `deko.js` | Möbel und Hofschmuck als kleine Blockvorlagen. |
| `arsenal.js` | Geschosse, Ausbauten und Bausteine als Daten. |
| `urgewalt.js` | Kolosskatapult, Meteorit, Erdbeben. Ohne Grafik, läuft in Node. |
| `welt.js` | Gelände, Wege, Statik, Geschosse, Sonderbausteine, fallende Körper, Wind, Flugbahn. Ohne Grafik, läuft in Node. |
| `bild.js` | Three.js-Darstellung. Zwischenbild aus Helligkeit + Farbrampe, zum Schluss auf die Palette gerastert. |
| `spiel.js` | Ablauf, Kamera, Karte, Eingabe. |
| `stil.js` | Farbstimmungen, Filmkorn. |
| `sound.js`, `musik/` | Effekte und ruhiger Grundklang im Code erzeugt, dazu acht Musikstücke als MP3. Mischpult „Klang“ (Startbild und Menü): Musik und Effekte getrennt regelbar oder stumm (`laut`, `regle`), dazu die Musikart: ruhig (Stücke nur auf Startbild und am Ende), Stücke (überall, je nach Lage). Fünf Stücke sind KI-generiert; `traditora` ist das gemeinfreie Saltarello „La Traditora“ von Marco dall'Aquila (um 1530), mit `werkzeug/traditora.py` selbst eingespielt, Notenquelle dort, dazu `traditora_harfe` (ruhig) und `traditora_duett` (zwei Lauten und eine Basslaute) aus `werkzeug/traditora_fassungen.py`; fehlen sie, bleibt nur der Grundklang. |
| `lib/three.js` | Three.js r188, zusammengepackt (MIT, siehe `lib/three-LICENSE.txt`). |
| `test.mjs` | Regeln über mehrere Gelände, danach Bots mit verschiedener Zielgenauigkeit. |

Zu langsame Geräte bekommen automatisch gröbere Pixel.

## Als Nächstes

- Truppen (Bresche stürmen, Stellung halten, Mauer untergraben), weitere Burgen und Leveltypen: umkämpftes Tal, Felsenburg.
