# Burgenspiel

Belagerungsspiel im Browser: Dark Fantasy der Achtziger in 3D mit groben Pixeln. Privates Projekt.

- **`/` – Burgenspiel in 3D:** drei Burgen aus je 85 000 bis 108 000 Blöcken, ringsum begehbares Gebirge.
- **`/schussprobe` – Schussprobe:** der frühere 2D-Prototyp mit Skillbaum, Geschossarten und Titanenburg (eigene README).

## Starten und testen

`npm start` (beliebiger Webserver genügt, kein Build) und `npm test` (Teile: `node test.mjs regeln [Stichwort]` oder `bots`). Schalter in der Adresse: `?burg=7` festes Gelände, `?ort=sporn|dom|nadeln`,
`?stimmung=0…3`, `?test` legt `window.probe` für automatische Tests an.

## Regeln

- **Ziel:** Drei Herzen je Burg finden und löschen. Sie liegen jedes Mal in anderen Kammern. Kammern erkennt man daran, dass
  das Geschoss keine Fenster hat; in den übrigen lagert Pulver. Erst wenn die Mauer offen ist, schimmert das Herz heraus und
  steht auf der Karte. Einschläge in der Nähe verraten sich („pocht“). Drei Treffer löschen ein Herz, ein gefallener Turm auch.
  Pulver: Bergsporn 40, die beiden anderen 50.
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

## Burgen (`burgen.js`)

- **Bergsporn:** Ritterburg mit Brücke und schwebenden Türmen.
- **Dornendom:** gotische Kathedralenfestung, Doppelturmfront mit Rosette, Strebebögen, Nadelturm.
- **Himmelsbrücken:** fünf Felsnadeln, verbunden durch hohe Viadukte und Stege, viele Seitentürme, Wehrgänge aus Holz.
- **Einrichtung (`deko.js`):** möblierte Turmzimmer und Säle, Banner, Feuerschalen, Wasserspeier, Höfe mit Brunnen, Marktständen, Bäumen,
  Statuen und Karren, am Dom ein Friedhof. Alles zerstörbar, trägt aber nichts.

## Sonderbausteine

Mehrere Felder groß, brechen immer am Stück (`SONDER` in `welt.js`): Großer Quader (2×2×2, zwei Treffer), Pulverfass
(Explosion, Kettenreaktion, auch in fallenden Türmen), Schlussstein (Abschnitt stürzt ein), Eisenblock (3×3×3, Kugeln prallen ab),
Schwebestein (trägt einen fliegenden Turm), Sturmglocke (Fenster ringsum zerspringen).

## Arsenal (`arsenal.js`)

Eisenkugel und sechs Reiche mit je einem Geschoss und zwei Ausbauten: Bombarde, Lichtlanze, Kettenkugel, Rankenanker, Knochenkrähe
(lenkbar), Uhrwerkbohrer. Die Kette reißt nur die Außenmauer auf; kleine Türme fallen nach 2 bis 6 gezielten Treffern. Ranken ziehen
nicht, sie zermürben: Die Mauer trägt jede Runde weniger und bröckelt. In der Belagerung ein Punkt zu Beginn, dann je gefallenem Turm und erloschenem Herz; sie bleiben im Browser
gespeichert. Starke Geschosse kosten 2 bis 3 Pulver. **Übungsplatz:** Pulver unendlich, alles frei und einzeln abschaltbar, Marsch
kostenlos, „Neu bauen“, Wind abschaltbar.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `burgen.js` | Baumeister (Türme, Hallen, Viadukte …), die drei Burgen, ihr Gelände und ihre Aussichtspunkte. |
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

- **Gegenwehr (Idee des Nutzers):** Bestimmte Elemente in der Burg haben eine eigene Fähigkeit und laden über mehrere Züge auf. Wer sie
  rechtzeitig zerstört, bleibt verschont, sonst schießen sie eine Stellung weg oder bringen einen anderen Nachteil.
- Truppen (Bresche stürmen, Stellung halten, Mauer untergraben), weitere Burgen und Leveltypen: umkämpftes Tal, Felsenburg.
