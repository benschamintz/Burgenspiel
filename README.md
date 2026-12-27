# Schussprobe

Erster Meilenstein des Burgenspiels (eigenes Projekt, unabhängig von Jursimania): eine Kanone, eine Burg mit
10 Räumen, Wind, Zerstörung, Einsturz. Frage: Macht das Schießen allein schon Spaß?

- Starten: `npx vite burgenspiel/schussprobe` (aus dem Hauptordner), `?burg=7` lädt eine feste Burg
- Weitere Schalter: `?stimmung=0…3` (Blutabend, Türkisnacht, Sternennebel, Gewitter)
- Prüfen: `node burgenspiel/schussprobe/test.mjs` (Regeln, Flugbahn, Bots mit unterschiedlicher Treffsicherheit)
- `sim.js` Regeln ohne Grafik, `stil.js` Farbrampen und Filmkorn, `art.js` Pixelgrafik per Code,
  `sound.js` Klänge per WebAudio, `game.js` Ablauf
- Startwerte in `TUNE` und `SHOTS` (`sim.js`), im Spiel nach dem Kampf unter „Werte verstellen“

## Regeln
- Sieg: Burgherz zerstört oder alle Helden ausgeschaltet. Der Gegner schießt noch nicht zurück.
- Flugbahn: echte Wurfparabel ab Rohrmündung in Rohrrichtung, Wind als gleichmäßige Beschleunigung. Kanone und Kugel
  nutzen dieselbe Projektion, die Kamera steht im Flug still. Das Fadenkreuz rechnet den Fall ein, den Wind nicht.
- Einsturz, Pulver, Held und Herztreffer kosten keinen Schuss. 45 zerstörte Blöcke laden eine Glutkugel.
- Bewehrung (anfangs 2, eine davon immer am Burgherz, je Sieg eine mehr) hält den Raum, bis Schloss oder Eisen bricht.
  Die Panzerplatte (1 je Burg) fällt, wenn beide Bolzen ab sind. Je Sieg 2 Schüsse weniger (18 bis 12).

## Stil
Old-School Dark Fantasy nach Referenzen des Nutzers (Buchcover der 70er/80er): schlanke gotische Türme auf einer
Felskrone über Nebel, hartes Seitenlicht von links, viel Schwarz, Filmkorn, je Stimmung nur zwei bis drei Farbtöne
und ein Turm in Akzentfarbe. Nur die Machart übernehmen, keine Bilder nachbauen. Neue Farben nur in `stil.js`.
