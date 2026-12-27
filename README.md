# Burgenspiel (Schussprobe und Titanenburg)

Eigenes Projekt, unabhängig von Jursimania. Man zielt aus der Sicht hinter einer Kanone auf gotische Burgen und schießt
sie Block für Block auseinander. Reines Canvas 2D mit ES-Modulen, ohne Build und ohne Bilddateien.

- Starten: `npx vite` in diesem Ordner
- Schalter: `?burg=7` feste Burg, `?stimmung=0…3` (Blutabend, Türkisnacht, Sternennebel, Gewitter), `?test` legt `window.probe` an
- Prüfen: `node test.mjs` (Regeln, Flugbahn, Wirkung der Skills, Bots mit unterschiedlicher Treffsicherheit)

| Datei | Inhalt |
|---|---|
| `sim.js` | Regeln ohne Grafik: Schauplätze (`ORTE`), Burgpläne, Flugbahn, Statik, Geschosse |
| `skills.js` | 30 Knoten in sechs Reichen, Voraussetzungen, Werte der Geschosse (`ARTEN`) |
| `baum.js` | Ansicht des Skillbaums |
| `art.js`, `stil.js` | Pixelgrafik per Code, Farbrampen, Filmkorn, 8×8-Zeichen |
| `game.js`, `sound.js` | Ablauf, Eingabe, Effekte, Klänge per WebAudio |

## Regeln
- Sieg: alle Burgherzen zerstört oder alle Helden ausgeschaltet. Der Gegner schießt noch nicht zurück.
- Flugbahn: echte Wurfparabel ab Rohrmündung in Rohrrichtung, Wind als gleichmäßige Beschleunigung. Kanone und Kugel
  nutzen dieselbe Projektion. Das Fadenkreuz rechnet den Fall ein, den Wind erst mit dem Skill „Sternenbahn“.
- Zerstörte Blöcke laden eine Glutkugel. Bewehrungen halten einen Raum, bis Schloss oder Eisen bricht.
  Panzerplatten fallen, wenn beide Bolzen ab sind.
- **Grenzmark:** 10 Räume, 18 Schüsse, je Sieg zwei weniger und eine Bewehrung mehr. Einstürze und Volltreffer sind gratis.
- **Titanenburg:** rund 100 Räume, 30 Schüsse, drei Bollwerke mit je einem Herz (vier Leben, je Schuss höchstens eine Wunde).
  Stürzt der Raum eines Herzens ein, flieht es angeschlagen in einen anderen Raum. Zerspringt es, fällt das ganze Bollwerk.
  Gratis sind nur Treffer auf Herzen, Helden und Pulver. Skillpunkte: 3 zum Start, 1 je Held, 2 je Herz, 1 je 10 Einstürze.
  Skills und Stufe bleiben im Browser gespeichert (`localStorage`).

## Technik
- Jede Burgebene ist ein fertiges Bild; nach einem Treffer werden nur veränderte Spalten neu gezeichnet.
- Einstürzende Räume zählen sofort als zerstört, bleiben aber sichtbar, bis sie an der Reihe sind (`r.weg`).
- Trümmer sind reine Optik mit fester Obergrenze (`MAX_BITS`).

## Stil
Old-School Dark Fantasy nach Referenzen des Nutzers (Buchcover der 70er/80er): schlanke gotische Türme auf einer
Felskrone über Nebel, hartes Seitenlicht von links, viel Schwarz, Filmkorn, je Stimmung nur zwei bis drei Farbtöne
und Türme in Akzentfarbe. Nur die Machart übernehmen, keine Bilder nachbauen. Neue Farben nur in `stil.js`.
