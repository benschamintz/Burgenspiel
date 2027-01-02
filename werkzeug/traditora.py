"""Spielt „La Traditora“ (Saltarello, Marco dall'Aquila, um 1530) als dunkles Synthesizer-Stück ein: musik/traditora.mp3.
Aufruf im Projektordner: python3 werkzeug/traditora.py (braucht numpy, scipy und ffmpeg).
Die Komposition ist gemeinfrei. Noten: Bayerische Staatsbibliothek, Mus.ms. 266, Nr. 38c, nach der Übertragung auf lutemusic.org
(erfasst von Jason Kortis, herausgegeben von Sarge Gerbode). Bearbeitung und Klang sind eigen, es steckt keine fremde Aufnahme darin."""
import subprocess
import sys
from functools import lru_cache
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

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
SR, TEMPO, TON = 44100, 118, 2      # TON = Halbtöne höher: g-Moll wie die anderen Stücke
S = 60 / TEMPO

Z = {float(a): [int(n) + TON for n in b.split(',')] for a, b in (x.split(':') for x in NOTEN.split())}
LAUF, NEBEN = (99.5, 123.5), (64.5, 65.5, 88.5, 89.5)      # tiefes B, das zur Melodie gehört; Läufe der Mittelstimme, die nicht dazugehören
# Ablauf: Anfang und Ende in den Noten, Stimmen mit Lautstärke, Dehnung (2 = halbes Tempo)
ABLAUF = [
    (0, 24, dict(zupf=.9, grund=.5), 1),
    (24, 48, dict(zupf=.9, bass=.7, flaeche=.55, boom=.6), 1),
    (0, 24, dict(zupf=.6, leit=.8, bass=.85, flaeche=.7, boom=.9, trommel=.5), 1),
    (48, 72, dict(zupf=.6, chor=.6, bass=.85, flaeche=.7, boom=.9, trommel=.6), 1),
    (72, 96, dict(zupf=.5, leit=.9, bass=.9, flaeche=.75, boom=1, trommel=.75), 1),
    (96, 120, dict(zupf=.45, leit=.7, chor=.5, bass=1, flaeche=.8, boom=1, trommel=.9, schlag=.7), 1),
    (120, 144, dict(zupf=.45, hoch=.7, leit=.5, chor=.6, bass=1, flaeche=.9, boom=1, trommel=1, schlag=.9), 1),
    (144, 180, dict(zupf=.8, leit=.55, bass=.95, flaeche=.7, boom=1, trommel=.8, schlag=.5), 1),
    (0, 24, dict(chor=1, flaeche=.9, grund=.8, glocke=.9), 2),
    (48, 72, dict(zupf=.7, leit=.8, chor=.4, bass=.9, flaeche=.8, boom=1, trommel=.7), 1),
    (120, 144, dict(zupf=.4, hoch=.8, leit=.6, chor=.7, bass=1, flaeche=1, boom=1, trommel=1, schlag=1), 1),
    (24, 48, dict(zupf=.5, hoch=.75, leit=.7, chor=.7, bass=1, flaeche=1, boom=1, trommel=1, schlag=1), 1),
    (144, 180, dict(zupf=.9, flaeche=.6, bass=.6, boom=.6, grund=.5), 1),
]
LAENGE = sum((b - a) * d for a, b, _, d in ABLAUF) * S + 7
N = int(LAENGE * SR); wuerfel = np.random.default_rng(7)
trocken, hall = np.zeros((N, 2)), np.zeros((N, 2))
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


merk = {}
def zupf(n, hell=1):
    """Gezupfte Saite, oben schnell verklingend."""
    if (n, hell) not in merk:
        f = hz(n); t = np.arange(int(2.2 * SR)) / SR; x = np.zeros(len(t))
        for c in (-3, 3):
            g = f * 2 ** (c / 1200)
            for k in range(1, int(min(24, 6500 / f)) + 1): x += np.sin(2 * np.pi * g * k * t * (1 + k * k * 2e-5)) * np.sin(k * .55) / k ** .9 * np.exp(-t * (1.6 + 1.1 * k * (f / 300) ** .5)) * hell ** (k > 4)
        merk[n, hell] = x * huelle(len(x), .003, .3) * .5
    return merk[n, hell]


def linie(teil, t0, d, hoch=0, dunkel=1500):
    """Leitstimme in einem Zug: gleitet von Ton zu Ton, lange Töne beben."""
    m = melodie(teil); a0, b0 = teil; n = int((b0 - a0) * d * S * SR) + SR; ziel = np.zeros(n); laut = np.zeros(n); beb = np.zeros(n); i1 = 0; letzter = hz(m[0][1] + hoch)
    for a, no, l in m:
        i, j = int((a - a0) * d * S * SR), int((a - a0 + l) * d * S * SR); ziel[i1:i] = letzter; letzter = hz(no + hoch); ziel[i:j] = letzter; i1 = j; q = j - i
        e = np.minimum(1, np.arange(q) / (.018 * SR)) * (.55 + .45 * np.exp(-np.arange(q) / SR / .5)); r = min(q, int(.05 * SR)); e[-r:] *= np.linspace(1, .25, r); laut[i:j] = e
        beb[i:j] = np.clip((np.arange(q) / SR - .18) / .3, 0, 1)
    ziel[i1:] = letzter; laut[i1:] = laut[max(0, i1 - 1)] * np.exp(-np.arange(n - i1) / SR / .12)
    c = np.exp(-1 / (.022 * SR)); gl = np.exp(lfilter([1 - c], [1, -c], np.log(ziel), zi=[np.log(ziel[0]) * c])[0]); laut = np.convolve(laut, np.ones(400) / 400, 'same')
    f = gl * 2 ** (beb * 16 * np.sin(2 * np.pi * 5.1 * np.arange(n) / SR) / 1200); x = np.zeros(n)
    for c in (-6, 5):
        ph = np.cumsum(f * 2 ** (c / 1200)) / SR * 2 * np.pi
        for k in range(1, 15): x += np.sin(ph * k) * (.45 if k % 2 == 0 else 1) / k / (1 + (f * k / dunkel) ** 2)
    return x * laut * .5


@lru_cache(None)
def chor(no, n):
    """Ferne Stimmen: Teiltöne nach den Formanten eines offenen „o“."""
    t = np.arange(n) / SR; x = np.zeros((n, 2))
    for s in range(4):
        f = hz(no) * 2 ** (wuerfel.uniform(-9, 9) / 1200); ph = 2 * np.pi * f * (t + .0006 * np.sin(2 * np.pi * wuerfel.uniform(4.3, 5.4) * t + s)) + s * 2; y = np.zeros(n)
        for k in range(1, int(3200 / f) + 1): q = f * k; y += np.sin(ph * k) * (np.exp(-((q - 480) / 170) ** 2) + .55 * np.exp(-((q - 850) / 190) ** 2) + .1 * np.exp(-((q - 2500) / 350) ** 2) + .05)
        x[:, s % 2] += y; x[:, 1 - s % 2] += y * .35
    return x * huelle(n, .12, .25)[:, None] * .3


def rausch(n, a, b): return sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), wuerfel.standard_normal(n))


def boom():
    t = np.arange(int(1.6 * SR)) / SR; f = 46 + 75 * np.exp(-t * 26); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.6) + rausch(len(t), 80, 420) * np.exp(-t * 32) * .9


def trommel(f):
    t = np.arange(int(.5 * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * np.exp(-t * 45))) / SR) * np.exp(-t * 13) + rausch(len(t), 300, 1700) * np.exp(-t * 38) * .6


def schlag():
    t = np.arange(int(.7 * SR)) / SR; return rausch(len(t), 500, 3800) * (np.exp(-t * 14) + .5 * np.exp(-((t - .025) * 90) ** 2)) * .6 + np.sin(2 * np.pi * 175 * t) * np.exp(-t * 20) * .5


def melodie(teil):
    a, b = teil; m = [(t, max(v)) for t, v in sorted(Z.items()) if a <= t < b and (max(v) >= 59 + TON or t in LAUF) and t not in NEBEN]
    return [(t, n, min(2, (m[i + 1][0] if i + 1 < len(m) else b) - t)) for i, (t, n) in enumerate(m)]


def baue():
    bo, tr, sch = boom(), [trommel(f) for f in (128, 172, 215)], schlag(); t0 = .4
    for nr, (a, b, L, d) in enumerate(ABLAUF):
        ort = lambda s: t0 + (s - a) * d * S; teil = (a, b); g = lambda s: L.get(s, 0)
        for s, v in sorted(Z.items()):
            if not a <= s < b: continue
            if g('zupf'):
                for i, n in enumerate(sorted(v)): dazu(ort(s) + i * .011 + wuerfel.uniform(0, .006), zupf(n), g('zupf') * (.34 if n == max(v) else .2) * (1.15 if s % 3 == 0 else .92), .34 + .05 * (n % 7), .34)
            if g('glocke') and s % 1 == 0 and max(v) >= 60 + TON: dazu(ort(s), zupf(max(v) + 12, .5), g('glocke') * .2, .65, .7)
        takte = range(a, b, 3)
        for t in takte:
            for s, l in ([(t, 2), (t + 2, 1)] if d == 1 else [(t, 1), (t + 1, 1), (t + 2, 1)]):      # Harmonie: Töne, die auf dem Schlag liegen
                v = next((Z[q] for q in (s, s - 1, s - 2) if q in Z and len(Z[q]) > 2), None)
                if not v: continue
                n = int((l * d * S + .35) * SR); tief = min(v); tief -= 12 if tief > 50 + TON else 0
                if g('flaeche'):
                    for no in sorted({x if x < 62 + TON else x - 12 for x in v}):
                        x = np.stack([saege(hz(no), n, 620, (-9, 4)), saege(hz(no), n, 620, (-4, 9))], 1) * huelle(n, .09, .33)[:, None]; dazu(ort(s), x, g('flaeche') * .13, raum=.5)
                if g('chor'):
                    for no in sorted({x for x in v if x >= 55})[-3:]: dazu(ort(s), chor(no, n), g('chor') * .07, raum=.65)
                if g('bass'):
                    for q in ((0, .9), (1, .9)) if l == 2 else ((0, .9),):
                        m = int(q[1] * S * d * SR); dazu(ort(s + q[0]), (saege(hz(tief), m, 240, (-3, 3)) + .8 * np.sin(2 * np.pi * hz(tief) * np.arange(m) / SR)) * huelle(m, .008, .12) * np.exp(-np.arange(m) / SR * 1.3), g('bass') * .36 * (1 if q[0] == 0 else .7), raum=.08)
            if g('boom') and (t - a) % (3 if g('trommel') > .55 else 6) == 0: dazu(ort(t), bo, g('boom') * .55, raum=.28)
            if g('trommel'):                                                                    # Saltarello: schwer, leicht, Auftakt
                for s, i, w in ((0, 0, .8), (1, 1, .45), (1.5, 2, .3), (2, 0, .6), (2.5, 2, .38)) if (t - a) % 12 != 9 else ((0, 0, .8), (1, 1, .5), (1.5, 1, .45), (2, 0, .6), (2.25, 2, .4), (2.5, 1, .5), (2.75, 0, .55)): dazu(ort(t + s), tr[i], g('trommel') * w * .36, .38 + .12 * i, .3)
            if g('schlag'): dazu(ort(t + 2), sch, g('schlag') * .2, .55, .65)
        if g('chor'):                                                                           # der Chor singt die Melodie mit
            for s, n, l in melodie(teil): dazu(ort(s), chor(n, int((l * d * S + .12) * SR)), g('chor') * .2, raum=.5)
        if g('leit'): dazu(t0, linie(teil, t0, d), g('leit') * .36, .46, .4)
        if g('hoch'): dazu(t0, linie(teil, t0, d, 12, 2000), g('hoch') * .24, .56, .55)
        if g('grund'):
            n = int((b - a) * d * S * SR); x = np.stack([saege(hz(x), n, 330, (-7, 3)) + saege(hz(x + 7), n, 330, (-3, 7)) * .6 for x in (29 + 12 + TON, 29 + TON)], 1); dazu(t0, x * huelle(n, 2, 2)[:, None] * (1 + .25 * np.sin(np.arange(n) / SR * .8))[:, None], g('grund') * .2, raum=.4)
        if nr + 1 < len(ABLAUF) and ABLAUF[nr + 1][2].get('boom', 0) >= .9 and nr % 2:            # Windstoß vor dem nächsten Teil
            n = int(3 * d * S * SR); dazu(ort(b) - n / SR, rausch(n, 400, 2600) * np.linspace(0, 1, n) ** 2.5, .05, raum=.7)
        t0 += (b - a) * d * S
    for i, n in enumerate((41, 48, 53, 56, 60, 65)): dazu(t0 + i * .05, zupf(n + TON), .4, .3 + i * .07, .6)      # Schlussakkord
    dazu(t0, bo, .5, raum=.5); n = int(5 * SR); dazu(t0, np.stack([sum(saege(hz(q + TON), n, 420, (-7, 6)) for q in (41, 48, 56)) for _ in '12'], 1) * huelle(n, .2, 4.5)[:, None], .1, raum=.6)
    return hallen()


def hallen():
    t = np.arange(int(3.2 * SR)) / SR; h = np.stack([rausch(len(t), 130, 3600) * np.exp(-t * 2.1) * np.minimum(1, t / .02) for _ in '12'], 1); h /= np.sqrt((h ** 2).sum(0))
    return trocken + np.stack([fftconvolve(hall[:, i], h[:, i])[:N] for i in (0, 1)], 1) * .9


BAND = [(20, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000)]
ZIEL = [-10, -7, -8, -8, -6.2, -9.3, -16, -21.5]      # Mittel der vorhandenen Stücke, Dezibel je Band


def baender(x):
    F = np.abs(np.fft.rfft(x.mean(1))) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); e = np.array([F[(f >= a) & (f < b)].sum() for a, b in BAND]); return 10 * np.log10(e / e.sum())


def abmischen(x, soll=ZIEL, pegel=-18.6):
    f = np.fft.rfftfreq(len(x), 1 / SR); mitte = [np.log2((a * b) ** .5) for a, b in BAND]
    for _ in range(2):
        k = np.clip(np.array(soll) - baender(x), -7, 7) * .7; g = 10 ** (np.interp(np.log2(np.maximum(f, 20)), mitte, k) / 20) * (f > 28); x = np.stack([np.fft.irfft(np.fft.rfft(x[:, i]) * g, len(x)) for i in (0, 1)], 1)
    for _ in range(3): x = np.tanh(x * 10 ** (pegel / 20) / np.sqrt((x ** 2).mean()) * 1.05) / 1.02
    x *= .78 / max(.78, np.abs(x).max()); x[-int(3 * SR):] *= np.linspace(1, 0, int(3 * SR))[:, None]; return x


def schreibe(x, ziel, titel='La Traditora'):
    print(f'{ziel}: {len(x) / SR:.0f} s, Lautstärke {20 * np.log10(np.sqrt((x ** 2).mean())):.1f} dB, Spitze {np.abs(x).max():.2f}, Bänder {baender(x).round(1).tolist()}')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', '-metadata', 'title=' + titel, '-metadata', "composer=Marco dall'Aquila", ziel], input=x.astype(np.float32).tobytes(), check=True)


if __name__ == '__main__': schreibe(abmischen(baue()), sys.argv[1] if len(sys.argv) > 1 else 'musik/traditora.mp3')
