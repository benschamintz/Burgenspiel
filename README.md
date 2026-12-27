# Schussprobe

Erster Meilenstein des Burgenspiels (eigenes Projekt, unabhängig von Jursimania): eine Kanone, eine Burg mit
10 Räumen, Wind, Zerstörung, Einsturz. Frage: Macht das Schießen allein schon Spaß?

- Starten: `npx vite burgenspiel/schussprobe` (aus dem Hauptordner), `?burg=7` lädt eine feste Burg
- Prüfen: `node burgenspiel/schussprobe/test.mjs` (Regeln und Bots mit unterschiedlicher Treffsicherheit)
- `sim.js` Regeln ohne Grafik, `art.js` Pixelgrafik per Code, `sound.js` Klänge per WebAudio, `game.js` Ablauf
- Startwerte in `TUNE` und `SHOTS` (`sim.js`), im Spiel nach dem Kampf unter „Werte verstellen“
- Sieg: Burgherz zerstört oder alle Helden ausgeschaltet. Der Gegner schießt noch nicht zurück.
- Bewehrung (2 je Burg, eine davon immer am Burgherz) hält den Raum, bis Schloss oder Eisen bricht;
  Panzerplatte (1 je Burg) fällt, wenn beide Bolzen ab sind.
