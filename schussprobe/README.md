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
- Sieg: alle Burgherzen zerstört oder alle Helden ausgeschaltet.
- **Räume** haben vier Wände: Vorder- und Rückwand sowie links und rechts eine Seitenwand, die sich Nachbarn teilen
  (`g.seiten`). Alle vier tragen. Ein Raum fällt erst, wenn etwa die Hälfte der Mauerspalten durchbrochen ist, das sind
  4 bis 6 Treffer mit der Eisenkugel. Kein einzelner Schuss reißt einen heilen Raum um (Test vorhanden).
- **Module** (`PLAN` in `sim.js`): Turm, Mauer, Tor, Saal (2 × 2), Kapelle mit Rosette (3 × 2), Brücke zwischen zwei Türmen.
  Verteidigung: Geschütz (feuert alle fünf Schüsse zurück), Runenschild (fängt zwei Treffer ab, lädt nach), Werkstatt
  (flickt jeden zweiten Zug sechs Blöcke in der Nähe). Zerstörte Anlagen bringen einen Skillpunkt.
- **Gegenfeuer:** „Abwehr“ drücken oder tippen, wenn der Ring passt. Sonst verbrennt eine Ladung Pulver.
- **Herzen** sind geschützt, bis die Vorderwand offen ist. Aus einem angeschlagenen, noch stehenden Raum fliehen sie nach
  nebenan (höchstens zweimal). Stürzt der Raum ein, ist das Herz verloren. Mit dem Herzen fällt sein Turm.
- **Zielen:** Das Kreuz zeigt nur die Rohrrichtung mit Strichleiter, Fall und Wind schätzt man selbst. Zielhilfe gibt es
  nur mit dem Skill „Sternenbahn“. Flugbahn: Wurfparabel ab Mündung, Wind beschleunigt gleichmäßig.
- **Drohne:** lenkbar, gleitet durch Runenschilde und zündet durch eine Bresche mitten im Raum gegen alle Wände.
- **Grenzmark:** 28 Räume, 18 Schüsse, je Sieg zwei weniger und eine Bewehrung mehr. Einstürze und Volltreffer sind gratis.
  Hier wird die Physik erprobt (`physik: true` in `ORTE`), die Titanenburg nutzt sie noch nicht:
  - **Pulver:** Feuer gedrückt halten, der Pegel steigt und fällt, Loslassen schießt. Die Ladung bestimmt Tempo (halb bis voll)
    und Sprengradius. Wegziehen oder Escape bricht ab. Ein Strich am Pegel zeigt die letzte Ladung.
  - **Höhenwind:** vier Luftschichten (`g.winde`), dazwischen fließend. Abzulesen an Bannern und treibender Asche, keine Zahl.
  - **Kippende Türme:** Fehlen die Mauern auf einer Seite, kippt alles darüber dorthin (`neigung`, `sturz`, `tick`). Der Turm
    dreht sich um seine Fußkante, stützt ein Nachbar, erst über dessen Dach. Was er trifft, bekommt Wucht nach Tempo und
    Masse ab, auch Kettenreaktionen. Gleichmäßig geschwächte Räume sacken in sich zusammen. Schiefe Last trägt schlechter.
    Vorher rieselt Staub, die Statik-Ansicht zeigt die Fallrichtung mit einem Pfeil.
- **Titanenburg:** rund 90 Räume, 34 Schüsse, drei Herzen mit je vier Leben, je Schuss höchstens eine Wunde. Gratis sind
  Treffer auf Herzen, Helden, Pulver und Anlagen. Skillpunkte: 3 zum Start, 1 je Held und Anlage, 2 je Herz, 1 je 10 Einstürze.
  Skills und Stufe bleiben im Browser gespeichert (`localStorage`).

## Technik
- Geöffnete Räume zeichnet `innenraum()` in `art.js` je Bild neu, mit derselben Perspektive wie die Flugbahn.
- Jede Burgebene ist ein fertiges Bild; nach einem Treffer werden nur veränderte Spalten neu gezeichnet.
- Einstürzende Räume zählen sofort als zerstört, bleiben aber sichtbar, bis sie an der Reihe sind (`r.weg`).
- Trümmer sind reine Optik mit fester Obergrenze (`MAX_BITS`).

## Stil
Old-School Dark Fantasy nach Referenzen des Nutzers (Buchcover der 70er/80er): schlanke gotische Türme auf einer
Felskrone über Nebel, hartes Seitenlicht von links, viel Schwarz, Filmkorn, je Stimmung nur zwei bis drei Farbtöne
und Türme in Akzentfarbe. Nur die Machart übernehmen, keine Bilder nachbauen. Neue Farben nur in `stil.js`.
