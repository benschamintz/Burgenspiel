"""Spielt „La Traditora“ (Saltarello, Marco dall'Aquila, um 1530) für zwei warme Lauten, Basslaute und leise Akkorde ein: musik/traditora.mp3.
Aufruf im Projektordner: python3 werkzeug/traditora.py [ziel.mp3] (braucht numpy, scipy und ffmpeg, etwa eine Minute).
Die Komposition ist gemeinfrei. Noten: Bayerische Staatsbibliothek, Mus.ms. 266, Nr. 38c, nach der Übertragung auf lutemusic.org
(erfasst von Jason Kortis, herausgegeben von Sarge Gerbode). Bearbeitung und Klang sind eigen, es steckt keine fremde Aufnahme darin."""
import subprocess
import sys
from functools import lru_cache
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

# Schlag:Töne (MIDI-Nummern), 3/4-Takt, f-Moll. Teile: A 0, B 48, C 96, D 144
NOTEN = """
0:53,60,65 0.5:64 1:65 1.5:67 2:53,60,68 2.5:70 3:56,60,72 4:53,56,65,72 5:55,58,62,70 6:53,60,65,68 7:48,60,64,67 8:53,56,60,65 9:48,55,60 9.5:65 10:64 10.5:62 11:48,55,60,64
12:44,60,63,68 13:56,60,63,68 14:44,60,63,68 15:44,60,63,68 15.5:43 16:44 16.5:46 17:48,60,63,68 17.5:50 18:51,58,63,67 19:53,56,60,65 20:46,58,61,65 21:48,55,60 21.5:65 22:64 22.5:62 23:48,55,60,64
24:53,60,65 24.5:64 25:65 25.5:67 26:53,60,68 26.5:70 27:56,60,72 28:53,56,65,72 29:55,58,62,70 30:53,60,65,68 31:48,60,64,67 32:53,56,60,65 33:48,55,60 33.5:65 34:64 34.5:62 35:48,55,60,64
36:44,60,63,68 37:56,60,63,68 38:44,60,63,68 39:44,60,63,68 39.5:43 40:44 40.5:46 41:48,60,63,68 41.5:50 42:51,58,63,67 43:53,56,60,65 44:46,58,61,65 45:48,55,60 45.5:65 46:64 46.5:62 47:48,55,60,64
48:56,60,72 49:53,56,65,72 50:55,58,62,70 51:53,60,68 51.5:65 52:64 52.5:62 53:48,60,64,67 54:53,60,65,68 55:60,65,68 56:48,60,64,67 57:53,60,65 57.5:56 58:55 58.5:53 59:48,55,60,64
60:56,60,72 61:53,56,65,72 62:55,58,62,70 63:53,60,65,68 64:53 64.5:59 65:53,60,68 65.5:62 66:48,60,64,67 67:53,56,60,65 68:46,58,61,65 69:48,55,60 69.5:64 70:65 70.5:67 71:53,60,68 71.5:70
72:56,60,72 73:53,56,65,72 74:55,58,62,70 75:53,60,68 75.5:65 76:64 76.5:62 77:48,60,64,67 78:53,60,65,68 79:60,65,68 80:48,60,64,67 81:53,60,65 81.5:56 82:55 82.5:53 83:48,55,60,64
84:56,60,72 85:53,56,65,72 86:55,58,62,70 87:53,60,65,68 88:53 88.5:59 89:53,60,68 89.5:62 90:48,60,64,67 91:53,56,60,65 92:46,58,61,65 93:48,55,60,64 94:48 94.5:62 95:60,64 95.5:65
96:51,58,63,67 97:58,63,67 97.5:51 98:58,63,67 98.5:51 99:56,60,63,68 99.5:58 100:60 100.5:62 101:51,58,63,67 101.5:68 102:58,61,65,70 103:61,65,70 103.5:58 104:61,65,70 104.5:58 105:53,60,65,72 106:56 107:46,61,65,70
108:51,58,63,67 108.5:68 109:70 109.5:67 110:56,60,63,68 111:51,58,63,67 112:58 113:53,56,60,65 114:46,58,61,65 115:48,55,60,64 116:48,55,60,64 117:53,60,65 118:53 118.5:62 119:60,64 119.5:65
120:51,58,63,67 121:58,63,67 121.5:51 122:58,63,67 122.5:51 123:56,60,63,68 123.5:58 124:60 124.5:62 125:51,58,63,67 125.5:68 126:58,61,65,70 127:61,65,70 127.5:58 128:61,65,70 128.5:58 129:53,60,65,72 130:56 131:46,61,65,70
132:51,58,63,67 132.5:68 133:70 133.5:67 134:56,60,63,68 135:51,58,63,67 136:58 137:53,56,60,65 138:46,58,61,65 139:48,55,60,64 140:48,55,60,64 141:53,60,65 142:53 142.5:64 143:65 143.5:67
144:53,60,68 144.5:59 145:60 145.5:62 146:64 146.5:65 147:48,64 147.5:67 148:65 148.5:62 149:48,64,67 150:53,60,68 150.5:72 151:62,70 151.5:68 152:67 152.5:65 153:48,64 153.5:67 154:65 154.5:62 155:48,64,67
156:53,60,68 156.5:72 157:62,70 157.5:68 158:67 158.5:65 159:48,64 159.5:67 160:65 160.5:62 161:48,64,67 162:53,60,68 162.5:72 163:62,70 163.5:68 164:67 164.5:65 165:48,64 165.5:67 166:65 166.5:62 167:48,64,67
168:53,60,65 168.5:64 169:65 169.5:67 170:53,60,68 170.5:70 171:56,60,72 172:53,56,65,72 173:55,58,62,70 174:53,60,65,68 175:48,60,64,67 176:53,56,60,65 177:48,55,60,64
"""


SR, TON, S = 44100, 2, 60 / 126      # TON = Halbtöne höher: g-Moll; S = Sekunden je Schlag
Z = {float(a): [int(n) + TON for n in b.split(',')] for a, b in (x.split(':') for x in NOTEN.split())}
LAUF, NEBEN = (99.5, 123.5), (64.5, 65.5, 88.5, 89.5)      # tiefes B, das zur Melodie gehört; Läufe der Mittelstimme, die nicht dazugehören
STUETZE = {52: 50, 76: 50, 119: 50, 146: 50, 151: 48, 152: 50, 157: 48, 158: 50, 163: 48, 164: 50}      # Basstöne, wo die Handschrift keinen hat: c und d zur Kadenz
wuerfel, R = np.random.default_rng(7), np.random.default_rng(3); N = 0; trocken = hall = None
hz = lambda n: 440 * 2 ** ((n - 69) / 12)


def dazu(t, x, laut, links=.5, raum=.3):
    """Ton an die Stelle t Sekunden mischen; links 0…1 = Ort, raum = Anteil im Hall."""
    i = int(t * SR); x = x[:max(0, N - i)]
    if x.ndim == 1: x = np.stack([x * np.cos(links * np.pi / 2), x * np.sin(links * np.pi / 2)], 1) * 1.2
    trocken[i:i + len(x)] += x * laut * (1 - raum * .5); hall[i:i + len(x)] += x * laut * raum


def huelle(n, an, ab):
    e = np.ones(n); a, b = min(n, int(an * SR)), min(n, int(ab * SR)); e[:a] *= np.linspace(0, 1, a) ** 1.5; e[n - b:] *= np.linspace(1, 0, b) ** 1.5; return e


@lru_cache(None)
def saege(f, n, dunkel, verstimmt=(0,), steil=2, grenze=7000):
    """Sägezahn aus Teiltönen, oberhalb von „dunkel“ Hertz gedämpft."""
    t = np.arange(n) / SR; x = np.zeros(n)
    for c in verstimmt:
        g = f * 2 ** (c / 1200); ph = wuerfel.random() * 6.28
        for k in range(1, int(min(40, grenze / g)) + 1): x += np.sin(2 * np.pi * g * k * t + ph * k) / k / (1 + (g * k / dunkel) ** steil)
    return x / len(verstimmt)


def rausch(n, a, b): return sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), wuerfel.standard_normal(n))


def boom():
    t = np.arange(int(1.6 * SR)) / SR; f = 46 + 75 * np.exp(-t * 26); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.6) + rausch(len(t), 80, 420) * np.exp(-t * 32) * .9


def trommel(f):
    t = np.arange(int(.5 * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * np.exp(-t * 45))) / SR) * np.exp(-t * 13) + rausch(len(t), 300, 1700) * np.exp(-t * 38) * .6


@lru_cache(None)
def saite(n, ort, abfall, mal, hell, dauer):
    """Gezupfte Saite: ort = Zupfstelle (0,5 = Mitte, weich), abfall = Ausklang, hell = Abfall der Teiltöne."""
    f = hz(n); t = np.arange(int(dauer * SR)) / SR; x = np.zeros(len(t))
    for c, w in ((-1.5, .6), (2, .4)):      # zwei Saiten je Chor, fast gleich gestimmt
        g = f * 2 ** (c / 1200)
        for k in range(1, int(min(28, 7500 / f)) + 1): x += w * np.sin(2 * np.pi * g * k * np.sqrt(1 + 4e-5 * k * k) * t + k) * np.sin(np.pi * k * ort) / k ** hell * np.exp(-t * (abfall + mal * k) * (f / 260) ** .45)
    an = rausch(600, 700, 3500) * np.linspace(1, 0, 600) ** 2 * .05; x[:600] += an; return x * huelle(len(x), .0015, .4)


laute = lambda n, nr: saite(n, (.36, .44)[nr], (.95, .85)[nr], .6, (1.5, 1.6)[nr], 3)      # beide nah der Mitte gezupft: warm und dumpf


@lru_cache(None)
def klang(n, laenge, lage):
    """Weicher Flächenton: schwillt an, schwebt leicht, oben dunkel; Töne des Akkords abwechselnd links und rechts."""
    t = np.arange(laenge) / SR; x = [saege(hz(n), laenge, 560, c) * (1 + .12 * np.sin(2 * np.pi * .45 * t + n + k)) for k, c in enumerate(((-7, 2), (-2, 7)))]; w = .62 if lage % 2 else .38
    return np.stack([x[0] * (1 - w), x[1] * w], 1) * 2 * huelle(laenge, .28, .45)[:, None]


def melodie(teil):
    a, b = teil; m = [(t, max(v)) for t, v in sorted(Z.items()) if a <= t < b and (max(v) >= 59 + TON or t in LAUF) and t not in NEBEN]
    return [(t, n, min(2, (m[i + 1][0] if i + 1 < len(m) else b) - t)) for i, (t, n) in enumerate(m)]


def passt(v, s): return v[max((q for q in v if q <= s and len(v[q]) > 2), default=min(v))]


def voll(v):
    """Tonklassen eines Akkords; leere Quinten ergänzt zu g-Moll und D-Dur."""
    pc = {x % 12 for x in v}; return pc | ({10} if pc == {7, 2} else {6} if pc == {2, 9} else set())


def akkord(v): return sorted(next(n for n in range(53, 65) if n % 12 == p) for p in voll(v))      # enge Lage unter der Melodie


def gegriffen(teil):
    """Harmonie je Schlag."""
    a, b = teil; d = {t: v for t, v in Z.items() if a <= t < b}; return [(s, passt(d, s)) for s in range(a, b)]


def unterstimme(teil):
    """Zweite Stimme zur Melodie: Terz, Sexte oder Quarte darunter aus dem Akkord, bei Durchgangstönen die Terz der Tonleiter, möglichst ohne Sprünge."""
    d = {t: v for t, v in Z.items() if teil[0] <= t < teil[1]}; aus = []; vor = None
    for t, n, l in melodie(teil):
        pc = voll(passt(d, t)); dur = 6 in pc or n % 12 == 6
        w = [n - q for q in (3, 4, 5, 8, 9) if (n - q) % 12 in pc] if n % 12 in pc else []
        if not w: w = [n - q for q in (3, 4) if (n - q) % 12 in ((7, 9, 10, 0, 2, 4, 6) if dur else (7, 9, 10, 0, 2, 3, 5))] or [n - 5]
        vor = min(w, key=lambda x: (abs(x - vor) if vor else n - x) + 2 * (n - x == 5)); aus.append((t, vor, l))
    return aus


def bassstimme(teil, vor=43):
    """Dritte Stimme: die tiefsten Töne der Handschrift samt ihren Bassläufen, als ruhige Linie zwischen F und a."""
    d = {t: v for t, v in sorted(Z.items()) if teil[0] <= t < teil[1]}; d = dict(sorted({**d, **{t: [n] for t, n in STUETZE.items() if teil[0] <= t < teil[1]}}.items())); oben = {t for t, _, _ in melodie(teil)}; aus = []
    for t, v in d.items():
        if t in NEBEN and len(v) == 1 or t in oben and len(v) == 1 and t not in STUETZE or min(v) >= 60 and len(v) < 4: continue      # Lauf der Oberstimme oder Akkord ohne Bass
        n = min((min(v) % 12 + 12 * o for o in range(2, 6) if 41 <= min(v) % 12 + 12 * o <= 57), key=lambda x: abs(x - vor) + max(0, x - 53))
        if aus and n == vor and (t % 1 or t - aus[-1][0] < 1): continue
        aus.append((t, n)); vor = n
    return [(t, n, min(3, (aus[i + 1][0] if i + 1 < len(aus) else teil[1]) - t)) for i, (t, n) in enumerate(aus)]


def baue():
    """Zwei warme Lauten, zweistimmig: eine führt, die andere singt Ton für Ton darunter mit. f = wer führt (0 links, 1 rechts).
    Ab dem zweiten Teil kommt in der Mitte eine Basslaute dazu, leise gestützt von einem gestrichenen Ton."""
    global N, trocken, hall
    plan = [((0, 24), 0, 0, 0), ((24, 48), 1, .5, 0), ((48, 72), 0, .6, 0), ((72, 96), 1, .8, 0), ((96, 120), 0, .8, .5), ((120, 144), 1, 1, .6), ((144, 180), 0, .8, .5),
            ((0, 24), 1, 1, .6), ((48, 72), 0, 1, .7), ((120, 144), 1, 1, .8), ((24, 48), 0, 1, .7), ((144, 180), 1, .6, 0)]
    N = int((sum(b - a for (a, b), *_ in plan) * S + 8) * SR); trocken, hall = np.zeros((N, 2)), np.zeros((N, 2)); tr = trommel(105); bo = boom(); t0 = .4; seite = (.3, .7)
    def ton(wer, zeit, n, w): dazu(zeit + abs(R.normal(0, .003)), laute(n, wer), w * R.uniform(.95, 1.05), seite[wer], .34)
    for nr, (teil, f, fl, fell) in enumerate(plan):
        a, b = teil; ort = lambda s: t0 + (s - a) * S
        for s, n, l in bassstimme(teil) if nr else ():
            q = int((l * S + .1) * SR); dazu(ort(s), saite(n, .38, .7, .32, 1.15, 3.6), (.5 if s % 3 == 0 else .42) * (.7 if a == 144 else 1), .5, .22)
            dazu(ort(s), saege(hz(n), q, 520, (-3, 3)) * huelle(q, .07, .12), .12 if a == 144 else .17, .5, .35)
        for s, n, l in melodie(teil): ton(f, ort(s), n, .46 if s % 3 == 0 else .42)
        for s, n, l in unterstimme(teil): ton(1 - f, ort(s) + .006, n, .38 if s % 3 == 0 else .34)
        for s, v in gegriffen(teil):
            tief = min(v) - (12 if min(v) > 52 else 0)
            if s % 3 == 0: ton(1 - f, ort(s), tief, .34) if not nr else None
            elif s % 3 == 2: ton(f, ort(s), tief + 12 if tief < 46 else tief, .13)
        for s in range(a, b, 3):
            if fell: dazu(ort(s), bo, fell * .24, raum=.3); dazu(ort(s + 2), tr, fell * .13, .5, .4)
            for q, l in ((s, 2), (s + 2, 1)):
                v = passt({t: x for t, x in Z.items() if a <= t < b}, q); n = int((l * S + .45) * SR)
                for i, no in enumerate(akkord(v)): dazu(ort(q), klang(no, n, i), (.55 + .45 * fl) * .15, raum=.6)      # leiser Akkord im Hintergrund
                if fl: dazu(ort(q), saege(hz(min(v) - (12 if min(v) > 52 else 0)), n, 190, (-2, 2)) * huelle(n, .03, .4), fl * .12, raum=.15)
        t0 += (b - a) * S
    for i, n in enumerate((43, 50, 55, 58, 62, 67)): ton(i % 2, t0 + i * .035, n, .4)
    return hallen()


def hallen():
    t = np.arange(int(3.2 * SR)) / SR; h = np.stack([rausch(len(t), 130, 3600) * np.exp(-t * 2.1) * np.minimum(1, t / .02) for _ in '12'], 1); h /= np.sqrt((h ** 2).sum(0))
    return trocken + np.stack([fftconvolve(hall[:, i], h[:, i])[:N] for i in (0, 1)], 1) * .9


BAND = [(20, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000)]
SOLL = [-20, -10, -7, -4.5, -5.5, -11.5, -21, -31]      # gewünschte Dezibel je Band: warm und dumpf


def baender(x):
    F = np.abs(np.fft.rfft(x.mean(1))) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); e = np.array([F[(f >= a) & (f < b)].sum() for a, b in BAND]); return 10 * np.log10(e / e.sum())


def abmischen(x, soll=SOLL, pegel=-18.8):
    f = np.fft.rfftfreq(len(x), 1 / SR); mitte = [np.log2((a * b) ** .5) for a, b in BAND]
    for _ in range(2):
        k = np.clip(np.array(soll) - baender(x), -7, 7) * .7; g = 10 ** (np.interp(np.log2(np.maximum(f, 20)), mitte, k) / 20) * (f > 28); x = np.stack([np.fft.irfft(np.fft.rfft(x[:, i]) * g, len(x)) for i in (0, 1)], 1)
    for _ in range(3): x = np.tanh(x * 10 ** (pegel / 20) / np.sqrt((x ** 2).mean()) * 1.05) / 1.02
    x *= .78 / max(.78, np.abs(x).max()); x[-int(3 * SR):] *= np.linspace(1, 0, int(3 * SR))[:, None]; return x


def schreibe(x, ziel, titel='La Traditora'):
    print(f'{ziel}: {len(x) / SR:.0f} s, Lautstärke {20 * np.log10(np.sqrt((x ** 2).mean())):.1f} dB, Spitze {np.abs(x).max():.2f}, Bänder {baender(x).round(1).tolist()}')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', '-metadata', 'title=' + titel, '-metadata', "composer=Marco dall'Aquila", ziel], input=x.astype(np.float32).tobytes(), check=True)


if __name__ == '__main__': schreibe(abmischen(baue()), sys.argv[1] if len(sys.argv) > 1 else 'musik/traditora.mp3')
