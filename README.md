# Burgenspiel

Belagerungsspiel im Browser: Dark Fantasy der Achtziger in 3D mit groben Pixeln. Privates Projekt.

- **`/` – Burgenspiel in 3D:** sechs Burgen aus je 85 000 bis 120 000 Blöcken, jede in einer eigenen Landschaft, alle wehren sich.
- **`/schussprobe` – Schussprobe:** der frühere 2D-Prototyp mit Skillbaum, Geschossarten und Titanenburg (eigene README).

## Starten und testen

`npm start` (beliebiger Webserver genügt, kein Build) und `npm test` (Teile: `node test.mjs regeln [Stichwort]` oder `bots`). Schalter in der Adresse: `?burg=7` festes Gelände, `?ort=sporn|dom|nadeln|strom|horn|klamm`,
`?stimmung=0…5`, `?test` legt `window.probe` für automatische Tests an.

## Regeln

- **Ziel:** Drei Herzen je Burg finden und löschen. Sie liegen jedes Mal in anderen Kammern. Kammern erkennt man daran, dass
  das Geschoss keine Fenster hat; in den übrigen lagert Pulver. Erst wenn die Mauer offen ist, schimmert das Herz heraus und
  steht auf der Karte. Einschläge in der Nähe verraten sich („pocht“). Drei Treffer löschen ein Herz, ein gefallener Turm auch.
  Pulver je Burg zwischen 40 und 60 (`pulver` in `burgen.js`).
- **Karte:** freie Platzwahl auf allem, was eben genug und zu Fuß erreichbar ist (gepunktet, orange = eine Nacht). Acht benannte
  Aussichtspunkte. Vorab sieht man freie Sichtlinien zu entdeckten Herzen, Entfernung, Höhe und Marschdauer.
- **Marsch:** je weiter, desto mehr Steine mauert die Besatzung nach. Eingestürztes bleibt liegen.
- **Schuss:** Feuer halten lädt Pulver (Pegel steigt und fällt), loslassen schießt. Das Kreuz zeigt den
  Einschlag bei voller Ladung, die drei Striche darunter ¾, ½ und ¼ (ohne Wind gerechnet), dazu der letzte Einschlag. Wind in fünf Luftschichten mit Richtung und Stärke, abzulesen an Fahnen und Rauch.
- **Statik:** Jedes Bauteil wird Schicht für Schicht geprüft: Restmauer und Lage des Schwerpunkts. Zu schwach heißt Bruch,
  schief heißt Kippen in genau diese Richtung. Was den Halt zum Fels verliert, fällt.
- **Stürze:** Türme reißen schon im Kippen auseinander und verlieren Brocken; die Teile fallen einzeln weiter. Beim Aufprall nehmen beide
  Seiten Schaden, das fallende Teil wird gebremst oder zerbricht. Steckt es zu tief in einem Gebäude, zerschellt es dort.
- **Widerstand:** Dach, Holz, Stoff und Fenster reißen leichter ab als Stein, Mauern halten am Fuß besser als oben (`weich` in `welt.js`).
  Ein normaler Schuss reißt höchstens 42 % einer Turmschicht heraus, damit kein Turm nach einem Treffer fällt.

## Gegenwehr (`wehr.js`)

Nach jedem Schuss ist die Burg am Zug. In der Kopfzeile steht, wie weit ihre Waffe geladen ist und wie viele Ballisten noch stehen.

- **Ballisten (alle Burgen):** vier auf Mauern und Türmen. Wer dich sehen kann, nimmt zwei Runden Maß und schießt dann auf deine Kisten;
  ein Treffer zerstört ein Spezialgeschoss. Ein Einschlag genügt, um eine Balliste auszuschalten.
- **Spezialwaffe (je Burg eine andere):** lädt 6 bis 8 Runden, warnt und schlägt nach deinem nächsten Schuss zu. Treffer werfen sie zwei Stufen zurück,
  der zweite oder dritte zerstört sie. Wer vorher weiterzieht, verliert nur die alte Stellung. Ist die eigene Stellung zerstört, muss man umziehen.

| Burg | Waffe | Wirkung |
| --- | --- | --- |
| Bergsporn | Drachenkopf | Verbrennt die Stellung und eine ganze Kiste. |
| Dornendom | Dornenrose | Überwuchert die Stellung. |
| Himmelsbrücken | Sturmrufer | Blitz ins Pulver, danach drei Runden Sturm. |
| Stromwacht | Flutschleuse | Strom steigt vier Runden, tiefe Stellungen gehen unter. |
| Sonnenhorn | Sonnenspiegel | Verglüht, was er sieht. Hügel geben Deckung. |
| Klammtor | Klammriese | Steinschlag im weiten Umkreis. |

**Vorrat:** Spezialgeschosse liegen in Kisten neben der Kanone, 3 bis 5 Stück je Sorte und Belagerung (`vorrat` in `arsenal.js`). Eisenkugeln nur durch Pulver begrenzt.

## Landschaften (`land.js`, Bewuchs in `natur.js`)

- **Alpen** (Bergsporn), **Moor** mit Gräbern und Ruinen (Dornendom), **Bergsee** (Himmelsbrücken): Beschuss von allen Seiten.
- **Fluss** (Stromwacht): breiter Strom vor der Burg, Steilwände dahinter, Stellungen nur am Südufer.
- **Ebene** (Sonnenhorn): letzter Berg einer Kette, ringsum Felder, Dörfer und Mühlen; von Norden schützt der Berg.
- **Schlucht** (Klammtor): Sperrburg zwischen Felswänden, Stellungen nur im Westen, am Grund oder auf Felsbändern.

Fels hat Schichten, Risse und Grate, dazu Wiesen, Äcker, Uferstreifen, Schnee und fernes Gelände bis zum Horizont.

## Burgen (`burgen.js`)

- **Bergsporn:** Ritterburg mit Brücke und schwebenden Türmen.
- **Dornendom:** gotische Kathedralenfestung, Doppelturmfront mit Rosette, Strebebögen, Nadelturm.
- **Himmelsbrücken:** fünf Felsnadeln, verbunden durch hohe Viadukte und Stege, viele Seitentürme, Wehrgänge aus Holz.
- **Stromwacht:** Stufenburg mit Ufermauer, Wassertor, Leuchtturm und hellem Bergfried.
- **Sonnenhorn:** Terrassenstadt mit vier Ebenen, drei Mauerringen, Bürgerhäusern und Sonnenturm.
- **Klammtor:** drei Riegel hintereinander, Bogendamm über die ganze Schlucht, Türme bis über den Rand.
- **Einrichtung (`deko.js`):** möblierte Turmzimmer und Säle, Banner, Feuerschalen, Wasserspeier, Höfe mit Brunnen, Marktständen, Bäumen,
  Statuen und Karren, am Dom ein Friedhof. Alles zerstörbar, trägt aber nichts.

## Sonderbausteine

Mehrere Felder groß, brechen immer am Stück (`SONDER` in `welt.js`): Großer Quader (2×2×2, zwei Treffer), Pulverfass
(Explosion, Kettenreaktion, auch in fallenden Türmen), Schlussstein (Abschnitt stürzt ein), Eisenblock (3×3×3, Kugeln prallen ab),
Schwebestein (trägt einen fliegenden Turm), Sturmglocke (Fenster ringsum zerspringen).

## Arsenal (`arsenal.js`)

Eisenkugel und sechs Reiche mit je einem Geschoss und zwei Ausbauten: Bombarde, Lichtlanze, Kettenkugel, Rankenanker, Knochenkrähe
(lenkbar), Uhrwerkbohrer. Die Kette reißt nur die Außenmauer auf; kleine Türme fallen nach 2 bis 6 gezielten Treffern. Ranken ziehen
nicht, sie zermürben langsam: Die Mauer trägt mit der Zeit höchstens ein Drittel weniger (mit Tiefen Wurzeln 42 %) und bröckelt etwas. Allein fällen sie keinen Turm. In der Belagerung ein Punkt zu Beginn, dann je gefallenem Turm und erloschenem Herz; sie bleiben im Browser
gespeichert. Starke Geschosse kosten 2 bis 3 Pulver. **Übungsplatz:** Pulver unendlich, alles frei und einzeln abschaltbar, Marsch
kostenlos, „Neu bauen“, Wind und Gegenwehr abschaltbar.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `burgen.js` | Baumeister (Türme, Hallen, Viadukte …), die sechs Burgen, ihr Bauplatz und ihre Aussichtspunkte. |
| `land.js` | Höhenform, Hauptweg, Wasser und Bewuchs je Landschaft. Ohne Grafik. |
| `natur.js` | Bäume, Felsen, Häuser, Boote … als Instanzen. |
| `wehr.js` | Gegenwehr: Ballisten und Spezialwaffen. Ohne Grafik. |
| `deko.js` | Möbel und Hofschmuck als kleine Blockvorlagen. |
| `arsenal.js` | Geschosse, Ausbauten und Bausteine als Daten. |
| `welt.js` | Gelände, Wege, Statik, Geschosse, Sonderbausteine, fallende Körper, Wind, Flugbahn. Ohne Grafik, läuft in Node. |
| `bild.js` | Three.js-Darstellung. Zwischenbild aus Helligkeit + Farbrampe, zum Schluss auf die Palette gerastert. |
| `spiel.js` | Ablauf, Kamera, Karte, Eingabe. |
| `stil.js`, `sound.js` | Farbstimmungen, Filmkorn, Klänge (alles im Code erzeugt). |
| `lib/three.js` | Three.js r188, zusammengepackt (MIT, siehe `lib/three-LICENSE.txt`). |
| `test.mjs` | Regeln über mehrere Gelände, danach Bots mit verschiedener Zielgenauigkeit. |

Zu langsame Geräte bekommen automatisch gröbere Pixel.

## Als Nächstes

- Truppen (Bresche stürmen, Stellung halten, Mauer untergraben), weitere Burgen und Leveltypen: umkämpftes Tal, Felsenburg.
