# Burgenspiel

Belagerungsspiel im Browser: Dark Fantasy der Achtziger in 3D mit groben Pixeln. Privates Projekt.

- **`/` – Bergsporn:** 3D-Prototyp. Eine Burg aus rund 84 000 Blöcken auf einem Bergsporn, ringsum begehbares Gebirge.
- **`/schussprobe` – Schussprobe:** der frühere 2D-Prototyp mit Skillbaum, Geschossarten und Titanenburg (eigene README).

## Starten und testen

`npm start` (beliebiger Webserver genügt, kein Build) und `npm test`. Schalter in der Adresse: `?burg=7` festes Gelände,
`?stimmung=0…3`, `?test` legt `window.probe` für automatische Tests an.

## Regeln

- **Ziel:** Drei Herzen in drei Türmen (Südturm, Kapellenturm, Bergfried). Drei Treffer löschen eins, danach fällt sein Turm.
  Fällt der Turm vorher, zählt das genauso. 28 Schuss Pulver.
- **Karte:** freie Platzwahl auf allem, was eben genug und zu Fuß erreichbar ist (gepunktet, orange = eine Nacht). Acht benannte
  Aussichtspunkte. Vorab sieht man freie Sichtlinien, Entfernung, Höhe und Marschdauer.
- **Marsch:** je weiter, desto mehr Steine mauert die Besatzung nach. Eingestürztes bleibt liegen.
- **Schuss:** Feuer halten lädt Pulver (Pegel steigt und fällt), loslassen schießt. Kein Zielpunkt, nur die Rohrrichtung und der
  letzte Einschlag. Wind in fünf Luftschichten mit Richtung und Stärke, abzulesen an Fahnen und Rauch.
- **Statik:** Jedes Bauteil wird Schicht für Schicht geprüft: Restmauer und Lage des Schwerpunkts. Zu schwach heißt Bruch,
  schief heißt Kippen in genau diese Richtung. Fallende Türme zerschlagen, was sie treffen. Was den Halt zum Fels verliert, fällt.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `welt.js` | Gelände, Wege, Burg, Statik, fallende Körper, Wind, Flugbahn. Ohne Grafik, läuft in Node. |
| `bild.js` | Three.js-Darstellung. Zwischenbild aus Helligkeit + Farbrampe, zum Schluss auf die Palette gerastert. |
| `spiel.js` | Ablauf, Kamera, Karte, Eingabe. |
| `stil.js`, `sound.js` | Farbstimmungen, Filmkorn, Klänge (alles im Code erzeugt). |
| `lib/three.js` | Three.js r188, zusammengepackt (MIT, siehe `lib/three-LICENSE.txt`). |
| `test.mjs` | Regeln über mehrere Gelände, danach Bots mit verschiedener Zielgenauigkeit. |

Zu langsame Geräte bekommen automatisch gröbere Pixel.

## Als Nächstes

Gegenfeuer der Burg, Truppen (Bresche stürmen, Stellung halten, Mauer untergraben), Skillbaum aus der Schussprobe,
weitere Leveltypen: umkämpftes Tal, Felsenburg.
