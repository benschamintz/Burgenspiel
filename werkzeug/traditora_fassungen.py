"""Zwei weitere Fassungen von „La Traditora“: ruhig mit Harfe, und als Duett zweier Lauten. Noten, Klänge und Mischung aus traditora.py.
Aufruf im Projektordner: python3 werkzeug/traditora_fassungen.py harfe|duett [ziel.mp3]
Die zweite Laute spielt in den Teilen A und B Fassung Nr. 38a derselben Handschrift (ungenannter Verfasser, schon in g-Moll)."""
import sys
from functools import lru_cache
import numpy as np
import traditora as T
from traditora import SR, TON, Z, hz, huelle, melodie

NR1 = """
0:55,58,67 1:58 1.5:53,69 2:55,70 2.5:72 3:58,74 4:55 5:57,60,72 6:55,70 7:53,60,69 8:55,58,67 9:50,57,66 9.5:64 10:66 10.5:67 11:50,57,66
12:58,62,70 13:58,62,70 14:58,62,70 15:55,62,70 15.5:60 16:58 16.5:57 17:55,58,70 18:53,60,69 19:51,55,67 19.5:57 20:58 20.5:60 21:50,57,66 21.5:64 22:66 22.5:67 23:50,57,66
24:58,65,74 25:58,74 26:57,60,72 27:55,62,70 27.5:60 28:62 28.5:64 29:53,65,69 30:55,62,70 31:55,70 32:53,57,69 33:51,58,67 33.5:57 34:58 34.5:60 35:50,57,66
36:58,74 37:58,65,74 38:57,65,72 39:55,67,70 39.5:69 40:70 40.5:72 41:55,70 42:53,57,69 43:51,58,67 43.5:57 44:58 44.5:60 45:50,62,66 45.5:64 46:66 46.5:67 47:50,62,66
"""
Z1 = {float(a): [int(n) for n in b.split(',')] for a, b in (x.split(':') for x in NR1.split())}
R = np.random.default_rng(3); LEITER = [n for n in range(40, 90) if n % 12 in (7, 9, 10, 0, 2, 3, 5)]      # g-Moll


def anfang(schlaege, tempo, rest=8):
    T.S = 60 / tempo; T.N = int((schlaege * T.S + rest) * SR); T.trocken, T.hall = np.zeros((T.N, 2)), np.zeros((T.N, 2))


@lru_cache(None)
def saite(n, ort, abfall, mal, hell, dauer):
    """Gezupfte Saite: ort = Zupfstelle (0,5 = Mitte, weich), abfall = Ausklang, hell = Abfall der Teiltöne."""
    f = hz(n); t = np.arange(int(dauer * SR)) / SR; x = np.zeros(len(t))
    for c, w in ((-1.5, .6), (2, .4)):      # zwei Saiten je Chor, fast gleich gestimmt
        g = f * 2 ** (c / 1200)
        for k in range(1, int(min(28, 7500 / f)) + 1): x += w * np.sin(2 * np.pi * g * k * np.sqrt(1 + 4e-5 * k * k) * t + k) * np.sin(np.pi * k * ort) / k ** hell * np.exp(-t * (abfall + mal * k) * (f / 260) ** .45)
    an = T.rausch(600, 700, 3500) * np.linspace(1, 0, 600) ** 2 * .05; x[:600] += an; return x * huelle(len(x), .0015, .4)


harfe = lambda n: saite(n, .42, .75, .42, 1.25, 4.5)
laute = lambda n, nr: saite(n, (.16, .24)[nr], 1.15, (.5, .62)[nr], (.95, 1.1)[nr], 2.6)      # links heller, rechts runder


def passt(v, s): return v[max((q for q in v if q <= s and len(v[q]) > 2), default=min(v))]


def gegriffen(teil):
    """Harmonie je Schlag."""
    a, b = teil; d = {t: v for t, v in Z.items() if a <= t < b}; return [(s, passt(d, s)) for s in range(a, b)]


def laeufe(m):
    """Verzierte Wiederholung: zwei von drei längeren Tönen werden in Nebennoten und einen Weg zum nächsten Ton aufgelöst."""
    aus = []
    for i, (t, n, l) in enumerate(m):
        if l < 1 or n not in LEITER or i % 3 == 2: aus.append((t, n, l)); continue
        z = m[i + 1][1] if i + 1 < len(m) else n; k = LEITER.index(n); d = min(range(len(LEITER)), key=lambda q: abs(LEITER[q] - z)) - k; h = 1 if d > 0 else -1; d = abs(d)
        weg = [0, 1, 0, -1] if d == 0 else [0, -h, 0, 2 * h] if d == 1 else [0, -h, 0, h] if d == 2 else [0, -h, h, 2 * h] if d == 3 else [0, h, 2 * h, (d - 1) * h]
        aus += [(t + q * .25, LEITER[k + w], .25) for q, w in enumerate(weg)]
        if l > 1: aus.append((t + 1, n, l - 1))
    return aus


def ruhig():
    """Harfe trägt Melodie und gebrochene Akkorde, dahinter nur Flächen, ferner Chor und Wind."""
    plan = [((0, 24), 0, 0, 0), ((24, 48), .5, 0, 0), ((48, 72), .7, 0, 0), ((72, 96), .8, .45, 0), ((96, 120), .8, .3, 0), ((120, 144), 1, .7, 1), ((144, 180), .6, 0, 0), ((0, 24), .9, .8, 1), ((48, 72), .7, .4, 0), ((24, 48), .5, 0, 0)]
    anfang(sum(b - a for (a, b), *_ in plan), 86); t0 = .5
    for nr, (teil, fl, ch, okt) in enumerate(plan):
        a, b = teil; S = T.S; ort = lambda s: t0 + (s - a) * S + (.012 if s % 1 else 0); seite = lambda n: .25 + .5 * (n - 40) / 45
        for s, n, l in melodie(teil):
            w = (.52 if s % 3 == 0 else .46) * R.uniform(.92, 1.05); T.dazu(ort(s) + .012, harfe(n), w, seite(n), .42)
            if okt: T.dazu(ort(s) + .03, harfe(n + 12), w * .32, seite(n + 12), .6)
        for s, v in gegriffen(teil):
            tief = min(v) - (12 if min(v) > 52 else 0); mitte = sorted({x for x in v if x < max(v)} | {tief + 12})
            if s % 3 == 0:
                for i, n in enumerate((tief, mitte[-1]) if nr else (tief,)): T.dazu(ort(s) + i * .03, harfe(n), .27 - i * .12, seite(n), .35)
            elif nr: T.dazu(ort(s), harfe(mitte[s % len(mitte)]), .11, seite(60), .45)
            if nr > 1 or s % 2 == 0: T.dazu(ort(s + .5), harfe(mitte[(s + 1) % len(mitte)]), .1 * R.uniform(.8, 1.1), seite(55), .45)
        for s in range(a, b, 3):
            v = passt({t: q for t, q in Z.items() if a <= t <= s}, s); n = int((3 * S + .9) * SR); q = sorted({x - 12 if x > 60 else x for x in v})
            for no in q if fl else (): T.dazu(ort(s), np.stack([T.saege(hz(no), n, 430, (-8, 3)), T.saege(hz(no), n, 430, (-3, 8))], 1) * huelle(n, .5, .85)[:, None], fl * .07, raum=.6)
            if fl: T.dazu(ort(s), T.saege(hz(min(q) - (12 if min(q) > 47 else 0)), n, 150, (-2, 2)) * huelle(n, .3, .8), fl * .13, raum=.2)
        for s, n, l in melodie(teil) if ch else ():
            if l >= 1: T.dazu(ort(s), T.chor(n - 12, int((l * S + .5) * SR)), ch * .13, raum=.7)
        t0 += (b - a) * T.S
    for i, n in enumerate((31, 43, 50, 55, 58, 62, 67, 70, 79)): T.dazu(t0 + i * .11, harfe(n), .34 - i * .015, .25 + i * .06, .5)
    w = T.rausch(T.N, 250, 700) * (1 + np.sin(np.arange(T.N) / SR * .5)) * .5; T.dazu(0, w * huelle(T.N, 4, 6), .012, raum=.5)
    return T.abmischen(T.hallen(), [-20, -10, -7, -5, -5.5, -10.5, -19, -27], -20)


def duett():
    """Zwei Lauten im Gespräch, links und rechts. f = wer die Melodie führt (0 links, 1 rechts, 2 beide), dahinter wenig Raum und leise Trommel."""
    plan = [((0, 24), 0, 0, 0), ((24, 48), 1, 0, 0), ((48, 72), 0, 0, 0), ((72, 96), 1, 1, 0), ((96, 120), 0, 0, .5), ((120, 144), 1, 1, .6), ((144, 180), 2, 0, .6),
            ((0, 24), 0, 1, .7), ((24, 48), 1, 1, .8), ((48, 72), 0, 1, .8), ((96, 120), 1, 0, .9), ((120, 144), 2, 1, 1), ((144, 180), 2, 0, .5)]
    anfang(sum(b - a for (a, b), *_ in plan), 132); tr = [T.trommel(f) for f in (110, 165, 210)]; bo = T.boom(); t0 = .4; seite = (.2, .8)
    def ton(wer, zeit, n, w): T.dazu(zeit + abs(R.normal(0, .005)), laute(n, wer), w * R.uniform(.9, 1.08), seite[wer] + R.uniform(-.02, .02), .24)
    def griff(wer, zeit, v, w, ab=False):
        for i, n in enumerate(sorted(v, reverse=ab)): ton(wer, zeit + i * (.009 if ab else .015), n, w * (.85 if i else 1))
    for nr, (teil, f, verziert, fell) in enumerate(plan):
        a, b = teil; S = T.S; ort = lambda s: t0 + (s - a) * S + (.018 if s % 1 == .5 else 0); m = melodie(teil); o = f % 2; u = 1 - o
        if a == 144 and f == 2:                                                 # Frage und Antwort: taktweise hin und her, am Ende zusammen
            for s, n, l in m:
                wer = int((s - a) // 6) % 2; zu = s >= 168
                ton(wer, ort(s), n, .42)
                if zu: ton(1 - wer, ort(s), n - 12 if n > 66 else n, .3)
            for s, v in gegriffen(teil):
                wer = 1 - int((s - a) // 6) % 2; tief = sorted(v)[:-1]
                if s % 3 == 0: griff(wer, ort(s), tief, .26)
                elif s % 3 == 2: griff(wer, ort(s), tief[-2:], .17); griff(wer, ort(s + .5), tief[-2:], .13, True)
        else:
            lauf = laeufe(m) if verziert else m
            for s, n, l in lauf: ton(o, ort(s), n, (.44 if s % 1 == 0 else .35) * (1.25 if o else 1))
            if f == 2:                                                          # beide: der zweite in Terzen und Sexten darunter
                for s, n, l in m:
                    v = [x for x in passt(Z, s) if 3 <= n - x <= 9]
                    if v and s % 1 == 0: ton(u, ort(s), max(v), .36)
            von = 0 if a < 48 else 24; satz = {t - von + a: v for t, v in Z1.items() if von <= t < von + 24} if a < 96 and nr % 2 else None
            if satz:                                                            # Satz der Fassung Nr. 1, ohne deren Oberstimme
                for s, v in sorted(satz.items()):
                    if len(v) == 1 and any(q == s and 0 < abs(n - v[0]) < 3 for q, n, _ in m): continue      # zwei Läufe, die sich reiben
                    griff(u, ort(s), v[:-1] if len(v) > 1 else v, .25 if s % 1 == 0 else .2)
            else:
                for s, v in gegriffen(teil):
                    tief = sorted(v)[:-1]
                    if nr == 0 and s < 12: continue                            # Anfang: eine Laute allein
                    if s % 3 == 0: ton(u, ort(s), tief[0] - (12 if tief[0] > 52 else 0), .36); griff(u, ort(s) + .012, tief, .22)
                    else: griff(u, ort(s), tief[-3:], .19); griff(u, ort(s + .5), tief[-2:], .11, True) if s % 3 == 2 or fell else None
        for s in range(a, b, 3):
            if fell:
                for q, i, w in ((0, 0, .8), (1.5, 2, .3), (2, 1, .55), (2.5, 2, .35)): T.dazu(ort(s + q), tr[i], fell * w * .2, .5, .35)
                if (s - a) % 6 == 0: T.dazu(ort(s), bo, fell * .2, raum=.3)
            v = passt({t: q for t, q in Z.items() if a <= t <= s}, s); n = int((3 * S + .6) * SR)
            if nr > 1: T.dazu(ort(s), T.saege(hz(min(v) - (12 if min(v) > 52 else 0)), n, 200, (-4, 4)) * huelle(n, .25, .55), .075, raum=.5)
        t0 += (b - a) * T.S
    griff(0, t0, (43, 55, 62, 67), .42); griff(1, t0 + .09, (43, 50, 58, 62, 67, 70), .36)
    return T.abmischen(T.hallen(), [-22, -12, -7.5, -5.5, -5, -8.5, -14.5, -21], -19.2)


if __name__ == '__main__':
    art = sys.argv[1]; T.schreibe({'harfe': ruhig, 'duett': duett}[art](), sys.argv[2] if len(sys.argv) > 2 else f'musik/traditora_{art}.mp3', {'harfe': 'La Traditora (Harfe)', 'duett': 'La Traditora (Duett)'}[art])
