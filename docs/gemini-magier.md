# Gemini-Prompts: die sieben Magier

Im Spiel sind Magier an zwei Stellen zu sehen: als **Kopfbild** in Gesprächen und auf dem Startbild, und als **schwebende
Gestalt** über der Burg auf Stufe V (ruhig und beim Wirken). Bisher sind beide von Hand gesetzt und sehr grob
(Kopf 16 × 16, Gestalt 24 × 35). Je Magier genügt ein Blatt mit drei Bildern.

**So geht es am besten**
- Je Magier einen Prompt in denselben Gemini-Chat schicken, dann bleibt der Stil gleich.
- Ab dem zweiten Magier das beste bisherige Blatt anhängen und dazuschreiben: `Same art style, pixel size and layout as the attached sheet.`
- Gern `bilder/vorspann.png` als Stilbild anhängen.
- Passt nur ein Teil nicht: `Keep everything, only change …`
- Bilder unbearbeitet hochladen. Freistellen, verkleinern und einbauen macht Claude.

## 1. Morvath, der Glutrufer (Bergsporn)

Dateiname: `morvath.png`

```
Create a character sheet of an ember caller: gaunt warlock in a charred plum-black hooded robe, two large curved golden horns growing through the hood,
face hidden in deep shadow, burning violet eyes, short ash-grey pointed beard, glowing violet cracks like cooling lava along the hem and
fingertips. Colors: plum black, dusty mauve, antique gold, violet.

16-bit pixel art, old-school dark fantasy, like a late-1990s strategy game portrait. Large visible square pixels on one
consistent grid, crisp 1-pixel near-black outline, limited palette of about 24 colors, 4 to 5 shading steps per color with
light ordered dithering, one key light from the upper left and a thin cold rim light on the right. No anti-aliasing,
no smooth gradients, no blur, no glow outside the figure.

Layout: one wide image (16:9) with exactly three separate pictures of the SAME character, side by side, with generous empty
space between them, nothing touching the image border:
1) LEFT, bust portrait: head and shoulders, facing the viewer, calm and threatening, large enough to fill the full height
2) MIDDLE, full figure floating: whole body from head to the torn hem, facing the viewer, arms lowered, robe drifting
3) RIGHT, full figure casting: same size and same height as the middle one, both arms raised, hands glowing in the eye color
Same clothes, same colors, same proportions in all three. The silhouette must stay readable when the full figure is
only 70 pixels tall, so use few large shapes instead of tiny ornaments.

Background: one single flat pure green (#00FF00), no floor, no shadow, no scenery. Do not use this green anywhere on the
character. No text, no letters, no labels, no frame, no watermark.
```

## 2. Isgard, die Dornenmutter (Dornendom)

Dateiname: `isgard.png`

```
Create a character sheet of a mother of thorns: stern older woman with pale brown skin, midnight-blue hooded robe, a tall crown of dry
golden-brown thorn branches, thorn twigs growing out of the shoulders and sleeves, blindfold-like shadow over the brow, glowing amber
eyes, one closed dark red rosebud on the chest. Colors: midnight blue, steel blue, golden brown, amber. The thorns are dry, not green.

16-bit pixel art, old-school dark fantasy, like a late-1990s strategy game portrait. Large visible square pixels on one
consistent grid, crisp 1-pixel near-black outline, limited palette of about 24 colors, 4 to 5 shading steps per color with
light ordered dithering, one key light from the upper left and a thin cold rim light on the right. No anti-aliasing,
no smooth gradients, no blur, no glow outside the figure.

Layout: one wide image (16:9) with exactly three separate pictures of the SAME character, side by side, with generous empty
space between them, nothing touching the image border:
1) LEFT, bust portrait: head and shoulders, facing the viewer, calm and threatening, large enough to fill the full height
2) MIDDLE, full figure floating: whole body from head to the torn hem, facing the viewer, arms lowered, robe drifting
3) RIGHT, full figure casting: same size and same height as the middle one, both arms raised, hands glowing in the eye color
Same clothes, same colors, same proportions in all three. The silhouette must stay readable when the full figure is
only 70 pixels tall, so use few large shapes instead of tiny ornaments.

Background: one single flat pure green (#00FF00), no floor, no shadow, no scenery. Do not use this green anywhere on the
character. No text, no letters, no labels, no frame, no watermark.
```

## 3. Aruun, der Windsprecher (Himmelsbrücken)

Dateiname: `aruun.png`

```
Create a character sheet of a wind speaker: slender figure in a rust-orange hooded robe with long torn cloth strips blowing sideways, a headdress
of two swept-back silver-white feather wings, no visible face, only darkness and two narrow glowing coral-red eyes, silver feathers
at the cuffs. Colors: rust orange, dark brown, silver white, coral red.

16-bit pixel art, old-school dark fantasy, like a late-1990s strategy game portrait. Large visible square pixels on one
consistent grid, crisp 1-pixel near-black outline, limited palette of about 24 colors, 4 to 5 shading steps per color with
light ordered dithering, one key light from the upper left and a thin cold rim light on the right. No anti-aliasing,
no smooth gradients, no blur, no glow outside the figure.

Layout: one wide image (16:9) with exactly three separate pictures of the SAME character, side by side, with generous empty
space between them, nothing touching the image border:
1) LEFT, bust portrait: head and shoulders, facing the viewer, calm and threatening, large enough to fill the full height
2) MIDDLE, full figure floating: whole body from head to the torn hem, facing the viewer, arms lowered, robe drifting
3) RIGHT, full figure casting: same size and same height as the middle one, both arms raised, hands glowing in the eye color
Same clothes, same colors, same proportions in all three. The silhouette must stay readable when the full figure is
only 70 pixels tall, so use few large shapes instead of tiny ornaments.

Background: one single flat pure green (#00FF00), no floor, no shadow, no scenery. Do not use this green anywhere on the
character. No text, no letters, no labels, no frame, no watermark.
```

## 4. Nerith, die Flutherrin (Stromwacht)

Dateiname: `nerith.png`

```
Create a character sheet of a mistress of floods: elegant woman with bronze skin, long wet dark red robe that dissolves into water at the hem,
fin-like silver crests on both sides of the head like a headdress, strings of pearls, a small golden drop on the forehead, glowing
coral-red eyes, wet silver hair falling straight down both sides. Colors: dark wine red, terracotta, silver, a little gold.

16-bit pixel art, old-school dark fantasy, like a late-1990s strategy game portrait. Large visible square pixels on one
consistent grid, crisp 1-pixel near-black outline, limited palette of about 24 colors, 4 to 5 shading steps per color with
light ordered dithering, one key light from the upper left and a thin cold rim light on the right. No anti-aliasing,
no smooth gradients, no blur, no glow outside the figure.

Layout: one wide image (16:9) with exactly three separate pictures of the SAME character, side by side, with generous empty
space between them, nothing touching the image border:
1) LEFT, bust portrait: head and shoulders, facing the viewer, calm and threatening, large enough to fill the full height
2) MIDDLE, full figure floating: whole body from head to the torn hem, facing the viewer, arms lowered, robe drifting
3) RIGHT, full figure casting: same size and same height as the middle one, both arms raised, hands glowing in the eye color
Same clothes, same colors, same proportions in all three. The silhouette must stay readable when the full figure is
only 70 pixels tall, so use few large shapes instead of tiny ornaments.

Background: one single flat pure green (#00FF00), no floor, no shadow, no scenery. Do not use this green anywhere on the
character. No text, no letters, no labels, no frame, no watermark.
```

## 5. Solveth, der Sonnenpriester (Sonnenhorn)

Dateiname: `solveth.png`

```
Create a character sheet of a sun priest: tall priest in a dark navy robe with golden trim, a huge radiant golden sun crown with separate
rays standing behind the head, face in black shadow, glowing red eyes, square ivory beard, round golden mirror on the chest.
Colors: navy blue, antique gold, ivory, red.

16-bit pixel art, old-school dark fantasy, like a late-1990s strategy game portrait. Large visible square pixels on one
consistent grid, crisp 1-pixel near-black outline, limited palette of about 24 colors, 4 to 5 shading steps per color with
light ordered dithering, one key light from the upper left and a thin cold rim light on the right. No anti-aliasing,
no smooth gradients, no blur, no glow outside the figure.

Layout: one wide image (16:9) with exactly three separate pictures of the SAME character, side by side, with generous empty
space between them, nothing touching the image border:
1) LEFT, bust portrait: head and shoulders, facing the viewer, calm and threatening, large enough to fill the full height
2) MIDDLE, full figure floating: whole body from head to the torn hem, facing the viewer, arms lowered, robe drifting
3) RIGHT, full figure casting: same size and same height as the middle one, both arms raised, hands glowing in the eye color
Same clothes, same colors, same proportions in all three. The silhouette must stay readable when the full figure is
only 70 pixels tall, so use few large shapes instead of tiny ornaments.

Background: one single flat pure green (#00FF00), no floor, no shadow, no scenery. Do not use this green anywhere on the
character. No text, no letters, no labels, no frame, no watermark.
```

## 6. Grumdal, der Steinwecker (Klammtor)

Dateiname: `grumdal.png`

```
Create a character sheet of a stone waker: very broad, squat, ancient mountain figure under a heavy hood made of grey stone slabs, face in
shadow, small glowing turquoise eyes, enormous pale stone beard with drilled holes covering the whole chest, boulders as shoulders,
massive fists. Colors: cold grey, slate blue, bone white, turquoise eyes (bluish, clearly different from the background green).

16-bit pixel art, old-school dark fantasy, like a late-1990s strategy game portrait. Large visible square pixels on one
consistent grid, crisp 1-pixel near-black outline, limited palette of about 24 colors, 4 to 5 shading steps per color with
light ordered dithering, one key light from the upper left and a thin cold rim light on the right. No anti-aliasing,
no smooth gradients, no blur, no glow outside the figure.

Layout: one wide image (16:9) with exactly three separate pictures of the SAME character, side by side, with generous empty
space between them, nothing touching the image border:
1) LEFT, bust portrait: head and shoulders, facing the viewer, calm and threatening, large enough to fill the full height
2) MIDDLE, full figure floating: whole body from head to the torn hem, facing the viewer, arms lowered, robe drifting
3) RIGHT, full figure casting: same size and same height as the middle one, both arms raised, hands glowing in the eye color
Same clothes, same colors, same proportions in all three. The silhouette must stay readable when the full figure is
only 70 pixels tall, so use few large shapes instead of tiny ornaments.

Background: one single flat pure green (#00FF00), no floor, no shadow, no scenery. Do not use this green anywhere on the
character. No text, no letters, no labels, no frame, no watermark.
```

## 7. Varkesh, der Eisenschmied (Eisenwacht)

Dateiname: `varkesh.png`

```
Create a character sheet of an iron smith: massive figure with a riveted pale steel great helm with vertical breathing slits, glowing ice-blue eyes
in a dark eye slot, thick dark brown leather smith's apron over a copper-red robe, layered steel plates on the shoulders, in the casting
pose a heavy hammer in the raised right hand. Colors: pale steel, dark leather brown, copper red, ice blue.

16-bit pixel art, old-school dark fantasy, like a late-1990s strategy game portrait. Large visible square pixels on one
consistent grid, crisp 1-pixel near-black outline, limited palette of about 24 colors, 4 to 5 shading steps per color with
light ordered dithering, one key light from the upper left and a thin cold rim light on the right. No anti-aliasing,
no smooth gradients, no blur, no glow outside the figure.

Layout: one wide image (16:9) with exactly three separate pictures of the SAME character, side by side, with generous empty
space between them, nothing touching the image border:
1) LEFT, bust portrait: head and shoulders, facing the viewer, calm and threatening, large enough to fill the full height
2) MIDDLE, full figure floating: whole body from head to the torn hem, facing the viewer, arms lowered, robe drifting
3) RIGHT, full figure casting: same size and same height as the middle one, both arms raised, hands glowing in the eye color
Same clothes, same colors, same proportions in all three. The silhouette must stay readable when the full figure is
only 70 pixels tall, so use few large shapes instead of tiny ornaments.

Background: one single flat pure green (#00FF00), no floor, no shadow, no scenery. Do not use this green anywhere on the
character. No text, no letters, no labels, no frame, no watermark.
```

## 8. Burgherren und Kanonenmeisterin (wenn du magst)

Sie erscheinen nur als Kopfbild, deshalb ein gemeinsames Blatt. Dateiname: `burgherren.png`

```
Create a sheet with exactly three separate bust portraits side by side, head and shoulders, facing the viewer, same size:
1) a castle lord gone mad with building: crooked golden crown, wide sleepless eyes with dark rings, grey unkempt beard with mortar dust
2) a castle lady gone mad with building: small crown over a dark blue veil, wide sleepless eyes, plaster dust on her cheeks, blue robe with gold trim
3) a friendly tough master gunner woman: blue leather cap, round brass goggles over the eyes, soot on her cheek, short brown hair, confident smile

16-bit pixel art, old-school dark fantasy, like a late-1990s strategy game portrait. Large visible square pixels on one
consistent grid, crisp 1-pixel near-black outline, limited palette of about 24 colors, 4 to 5 shading steps per color with
light ordered dithering, one key light from the upper left and a thin cold rim light on the right. No anti-aliasing,
no smooth gradients, no blur, no glow outside the figure.

Background: one single flat pure green (#00FF00), no floor, no shadow, no scenery. Do not use this green anywhere on the
character. No text, no letters, no labels, no frame, no watermark.
```
