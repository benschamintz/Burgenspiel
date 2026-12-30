"""Macht aus einem Gemini-Blatt (Brustbild, ruhig, beim Wirken auf Grün) grobe Pixelbilder und trägt sie in gestalten.js ein.
Aufruf im Projektordner: python3 werkzeug/magierbild.py <burg> <blatt> [vorschau.png]
Neue Magier in ARTEN eintragen. Zeichen: k d m l Gewand von schwarz bis hell, b o Gold, n s S Silber, t c C Stein, v Augen."""
import re
import sys
import numpy as np
from PIL import Image, ImageDraw

# merkmal = heller Teil neben dem Gewand, stoff = Grenzen der Gewandtöne, duenn = Anteil, ab dem das Merkmal ein Feld bekommt,
# merk = Grenzen seiner drei Töne, deckt = Anteil, ab dem ein Feld überhaupt zählt,
# strich = dünner Stiel in der Gestalt „wirkt“: von, bis, Zeichen, Bereich der Hand, der frei bleibt
ARTEN = {
    'sporn': dict(merkmal='gold', stoff=(46, 74), duenn=.42),
    'dom': dict(merkmal='gold', stoff=(54, 66), duenn=.2),
    'nadeln': dict(merkmal='silber', stoff=(46, 62), duenn=.4, merk=(150, 188)),
    'strom': dict(merkmal='silber', stoff=(42, 58), duenn=.4, merk=(168, 200)),
    'horn': dict(merkmal='gold', stoff=(48, 62), duenn=.35),
    'klamm': dict(merkmal='stein', stoff=(50, 64), duenn=.45, merk=(155, 184), auge_kopf=(356, 453, 453)),
    'eisen': dict(merkmal='silber', stoff=(52, 68), duenn=.45, merk=(135, 172), deckt=.36, strich=(1408, 178, 1308, 304, 'b', 1330, 1378)),
}
# Achtung: sporn und dom sind in gestalten.js von Hand nachgeputzt, ein neuer Lauf überschreibt das.
# Lage im Blatt, bezogen auf 2000 Pixel Breite: Mitte, Punkt im Gewand, Augen (links, rechts, Höhe)
FIGUREN = {'kopf': (404, 900, (352, 457, 485)), 'ruht': (1040, 800, (1017, 1063, 282)), 'wirkt': (1625, 800, (1602, 1648, 282))}
ZELLE = 18.6      # Pixel des Blatts je grobem Pixel der Gestalt, für alle gleich, damit sie gleich groß sind
VORSCHAU = {'k': (6, 6, 12), 'd': (30, 30, 44), 'm': (56, 54, 74), 'l': (92, 90, 116), 'b': (120, 82, 36), 'o': (205, 158, 78), 'n': (84, 92, 104), 's': (142, 152, 160), 'S': (212, 218, 216), 't': (112, 102, 88), 'c': (164, 152, 126), 'C': (216, 206, 178), 'v': (255, 90, 80)}
MERKMAL = {'gold': 'bbo', 'silber': 'nsS', 'stein': 'tcC'}


def maske(im, x, y):
    """Zusammenhängende Figur um einen Punkt im Gewand, Funken und Nachbarn fallen weg."""
    r, g, b = im[..., 0], im[..., 1], im[..., 2]; frei = (g > r * 1.35) & (g > b * 1.35) & (g > 90)
    m = Image.fromarray(np.where(frei, 0, 255).astype(np.uint8)).copy(); ImageDraw.floodfill(m, (int(x), int(y)), 128); return np.asarray(m) == 128


def feld(p, m, art):
    r, g, b = p.T; h = p.mean(1); spanne = p.max(1) - p.min(1)
    if art['merkmal'] == 'gold': q = (r > b * 1.45) & (r > 90) & (g > r * .55)
    elif art['merkmal'] == 'stein': q = (h > 92) & (r >= b * 1.04)
    else: q = (h > 92) & (spanne < 48) | (h > 52) & (b > r + 3)      # Schatten im Silber sind bläulich, die Gewänder dazu rot oder braun
    if q.sum() > art['duenn'] * m.size:
        w = p[q].mean(); a, b = art.get('merk', (125, 150)); return MERKMAL[art['merkmal']][0 if w < a else 1 if w < b else 2]
    if m.mean() < art.get('deckt', .5): return '.'
    rest = p[~q] if (~q).any() else p; w = np.median(rest.mean(1)); a, b = art['stoff']
    return 'k' if w < 24 else 'd' if w < a else 'm' if w < b else 'l'


def glatt(z):
    """Einzelne Gewandpixel, die zu keinem Nachbarn passen, übernehmen den häufigsten Nachbarton."""
    n = [list(r) for r in z]
    for _ in range(2):
        q = [r[:] for r in n]
        for j in range(1, len(n) - 1):
            for i in range(1, len(n[0]) - 1):
                u = [q[j][i + 1], q[j][i - 1], q[j + 1][i], q[j - 1][i]]; f = [x for x in u if x in 'kdml']
                if q[j][i] in 'kdml' and q[j][i] not in u and f: n[j][i] = max(sorted(set(f)), key=f.count)
    for j in range(1, len(n) - 1):      # schwarze Klötzchen am Rand, etwa an Fingerspitzen
        for i in range(1, len(n[0]) - 1):
            if n[j][i] == 'k' and [n[j][i + 1], n[j][i - 1], n[j + 1][i], n[j - 1][i]].count('.') > 1: n[j][i] = 'd'
    return n


def grob(im, name, art):
    f = im.shape[1] / 2000; mitte, seed, auge = FIGUREN[name]; auge = art.get('auge_' + name, auge); s = maske(im, mitte * f, seed * f)
    y = np.flatnonzero(s.sum(1) > 4); x = np.flatnonzero(s.sum(0) > 4)
    if name == 'kopf': hoch = 32; zelle = max((y[-1] + 1 - y[0]) / 32, (x[-1] + 1 - x[0]) / 32)
    else: hoch = 52; zelle = ZELLE * f
    halb = int(np.ceil(max(mitte * f - x[0], x[-1] - mitte * f) / zelle - .6)); breit = 2 * halb + (name != 'kopf')
    if name == 'kopf': breit = min(32, breit)
    x0 = mitte * f - breit / 2 * zelle; y0 = y[-1] + 1 - hoch * zelle; z = []
    for j in range(hoch):
        r = ''
        for i in range(breit):
            a, b = int(y0 + j * zelle), int(y0 + (j + 1) * zelle); c, d = int(x0 + i * zelle), int(x0 + (i + 1) * zelle)
            if b <= 0 or d <= 0 or c >= im.shape[1]: r += '.'; continue
            m = s[max(0, a):b, max(0, c):d]; r += '.' if m.sum() < 2 else feld(im[max(0, a):b, max(0, c):d][m], m, art)
        z.append(r)
    z = glatt(z)
    if name == 'wirkt' and 'strich' in art:
        a, b, c, d, q, h0, h1 = art['strich']
        for k in np.linspace(0, 1, 40):
            x = a + (c - a) * k; i, j = int((x * f - x0) / zelle), int(((b + (d - b) * k) * f - y0) / zelle)
            if not h0 < x < h1 and z[j][i] not in 'nsS': z[j][i] = q
    v = int((auge[2] * f - y0) / zelle); links = (auge[0] * f - x0) / zelle; b = breit // 2; ab = max(1, round(b - links - (0 if name == 'kopf' else -.5)))
    for j in (v - 1, v, v + 1):      # Umfeld der Augen schwarz, ihr Schein bleibt sonst als Fleck stehen
        for i in range(b - ab - 1, b + ab + (1 if name == 'kopf' else 2)):
            if z[j][i] not in 'nsStcC.' or j == v: z[j][i] = 'k'
    for i in ((b - ab - 1, b - ab, b + ab - 1, b + ab) if name == 'kopf' else (b - ab, b + ab)): z[v][i] = 'v'
    return [''.join(r) for r in z]


def main():
    burg, blatt = sys.argv[1:3]; art = ARTEN[burg]; im = np.asarray(Image.open(blatt).convert('RGB')).astype(float); B = {n: grob(im, n, art) for n in FIGUREN}
    w = max(len(B[n][0]) for n in ('ruht', 'wirkt'))
    for n in ('ruht', 'wirkt'): p = '.' * ((w - len(B[n][0])) // 2); B[n] = [p + r + p for r in B[n]]
    if len(sys.argv) > 3:
        v = Image.new('RGB', (1060, 440), (48, 26, 44)); x = 10
        for n, k in (('kopf', 12), ('ruht', 8), ('wirkt', 8)):
            for j, r in enumerate(B[n]):
                for i, c in enumerate(r):
                    if c != '.': v.paste(VORSCHAU[c], (x + i * k, 12 + j * k, x + i * k + k, 12 + j * k + k))
            x += len(B[n][0]) * k + 15
        v.save(sys.argv[3]); print(burg, {n: (len(z[0]), len(z)) for n, z in B.items()}); return
    text = f'  {burg}: {{\n' + ''.join(f'    {n}: [\n' + ''.join("      '" + "', '".join(z[i:i + 4]) + "',\n" for i in range(0, len(z), 4)) + '    ],\n' for n, z in B.items()) + '  },\n'
    s = open('gestalten.js').read(); s = re.sub(rf'  {burg}: \{{\n.*?\n  \}},\n', '', s, flags=re.S); assert s.endswith('};\n'); open('gestalten.js', 'w').write(s[:-3] + text + '};\n')


if __name__ == '__main__': main()
