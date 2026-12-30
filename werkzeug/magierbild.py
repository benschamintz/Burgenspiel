"""Macht aus einem Gemini-Blatt (Brustbild, ruhig, beim Wirken auf Grün) grobe Pixelbilder für gestalten.js.
Aufruf: python3 werkzeug/magierbild.py blatt.png [vorschau.png] [Anteil, ab dem Gold gilt, 0.3] [Grenzen der Gewandtöne, 46,74]
Zeichen: k d m l Gewand von schwarz bis hell, b o Gold dunkel und hell. Augen (v) setzt man danach von Hand.
Braucht ein Magier andere helle Teile (Silber, Stein), hier eine weitere Klasse ergänzen."""
import sys
import numpy as np
from PIL import Image

FARBE = {'k': (6, 4, 7), 'd': (33, 23, 38), 'm': (56, 39, 60), 'l': (91, 64, 88), 'b': (92, 64, 30), 'o': (168, 126, 62)}


def spalten(s):
    """Drei Figuren an leeren Spalten trennen, Funken und Krümel zählen nicht."""
    voll = s.sum(0) > s.shape[0] * .004
    kanten = np.flatnonzero(np.diff(np.r_[0, voll.astype(int), 0]))
    return sorted(sorted(zip(kanten[::2], kanten[1::2]), key=lambda k: k[0] - k[1])[:3])


def klein(a, s, h, stoff_ab, duenn, stufen):
    """Auf h Zeilen verkleinern: je Feld entscheidet die Mehrheit, was es ist, und der Median, wie hell."""
    y = np.flatnonzero(s.sum(1) > 8); a, s = a[y[0]:y[-1] + 1], s[y[0]:y[-1] + 1]
    H, W = s.shape; w = round(h * W / H); zeilen = []
    for j in range(h):
        z = ''
        for i in range(w):
            feld = np.s_[j * H // h:(j + 1) * H // h, i * W // w:(i + 1) * W // w]; m = s[feld]
            if m.sum() < 2: z += '.'; continue
            p = a[feld][m]; r, g, b = p.T
            gold = (r > b * 1.45) & (r > 90); lila = (b > r * 1.12) & (b > g * 1.35) & (b > 95); grau = (abs(r - g) < 14) & (abs(g - b) < 16) & (r > 75)
            if gold.sum() > duenn * m.size and j / h < stoff_ab:      # dünne Zweige zählen schon mit wenig Fläche
                z += 'o' if p[gold].mean() > 118 else 'b'; continue
            if m.mean() < .5: z += '.'; continue
            rest = ~(lila | gold | grau)
            if rest.sum() < 2: z += 'k' if j / h < .5 else 'm'; continue
            hell = np.median(p[rest].mean(1)); z += 'k' if hell < 24 else 'd' if hell < stufen[0] else 'm' if hell < stufen[1] else 'l'
        zeilen.append(z)
    return zeilen


def glatt(z):
    """Einzelne Pixel, die zu keinem Nachbarn passen, übernehmen den häufigsten Nachbarton."""
    n = [list(r) for r in z]
    for _ in range(2):
        q = [r[:] for r in n]
        for j in range(1, len(n) - 1):
            for i in range(1, len(n[0]) - 1):
                u = [q[j][i + 1], q[j][i - 1], q[j + 1][i], q[j - 1][i]]; f = [x for x in u if x in 'kdml']
                if q[j][i] in 'kdml' and q[j][i] not in u and f: n[j][i] = max(sorted(set(f)), key=f.count)
    return [''.join(r) for r in n]


def main():
    im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); r, g, b = im[..., 0], im[..., 1], im[..., 2]
    s = ~((g > r * 1.35) & (g > b * 1.35) & (g > 90)); x = 10; duenn = float(sys.argv[3]) if len(sys.argv) > 3 else .3; stufen = [float(q) for q in sys.argv[4].split(',')] if len(sys.argv) > 4 else (46, 74); blatt = Image.new('RGB', (1300, 480), (42, 14, 18))
    for name, (x0, x1), h, ab, k in zip(('kopf', 'ruht', 'wirkt'), spalten(s), (32, 52, 52), (.38, .17, .17), (12, 8, 8)):
        z = glatt(klein(im[:, x0:x1], s[:, x0:x1], h, ab, duenn, stufen)); print(f'{name}: {len(z[0])} x {len(z)}'); print('\n'.join(z))
        for j, zeile in enumerate(z):
            for i, c in enumerate(zeile):
                if c != '.': blatt.paste(FARBE[c], (x + i * k, 20 + j * k, x + (i + 1) * k, 20 + (j + 1) * k))
        x += len(z[0]) * k + 40
    if len(sys.argv) > 2: blatt.save(sys.argv[2])


if __name__ == '__main__': main()
