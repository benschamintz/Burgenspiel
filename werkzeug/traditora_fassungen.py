"""Zwei weitere Fassungen von „La Traditora“: ruhig mit Harfe, und als Duett zweier Lauten. Noten, Klänge und Mischung aus traditora.py.
Aufruf im Projektordner: python3 werkzeug/traditora_fassungen.py harfe|duett [ziel.mp3]"""
import sys
from functools import lru_cache
import numpy as np
import traditora as T
from traditora import SR, TON, Z, hz, huelle, melodie

R = np.random.default_rng(3)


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


harfe = lambda n: saite(n, .42, 1, .5, 1.25, 3.4)
laute = lambda n, nr: saite(n, (.36, .44)[nr], (.95, .85)[nr], .6, (1.5, 1.6)[nr], 3)      # beide nah der Mitte gezupft: warm und dumpf


def passt(v, s): return v[max((q for q in v if q <= s and len(v[q]) > 2), default=min(v))]


def gegriffen(teil):
    """Harmonie je Schlag."""
    a, b = teil; d = {t: v for t, v in Z.items() if a <= t < b}; return [(s, passt(d, s)) for s in range(a, b)]


def unterstimme(teil):
    """Zweite Stimme zur Melodie: Terz, Sexte oder Quarte darunter aus dem Akkord, bei Durchgangstönen die Terz der Tonleiter, möglichst ohne Sprünge."""
    d = {t: v for t, v in Z.items() if teil[0] <= t < teil[1]}; aus = []; vor = None
    for t, n, l in melodie(teil):
        pc = {x % 12 for x in passt(d, t)}; pc |= {10} if pc == {7, 2} else {6} if pc == {2, 9} else set(); dur = 6 in pc or n % 12 == 6      # leere Quinten: g-Moll, D-Dur
        w = [n - q for q in (3, 4, 5, 8, 9) if (n - q) % 12 in pc] if n % 12 in pc else []
        if not w: w = [n - q for q in (3, 4) if (n - q) % 12 in ((7, 9, 10, 0, 2, 4, 6) if dur else (7, 9, 10, 0, 2, 3, 5))] or [n - 5]
        vor = min(w, key=lambda x: (abs(x - vor) if vor else n - x) + 2 * (n - x == 5)); aus.append((t, vor, l))
    return aus


STUETZE = {52: 50, 76: 50, 119: 50, 146: 50, 151: 48, 152: 50, 157: 48, 158: 50, 163: 48, 164: 50}      # Basstöne, wo die Handschrift keinen hat: c und d zur Kadenz


def bassstimme(teil, vor=43):
    """Dritte Stimme: die tiefsten Töne der Handschrift samt ihren Bassläufen, als ruhige Linie zwischen F und a."""
    d = {t: v for t, v in sorted(Z.items()) if teil[0] <= t < teil[1]}; d = dict(sorted({**d, **{t: [n] for t, n in STUETZE.items() if teil[0] <= t < teil[1]}}.items())); oben = {t for t, _, _ in melodie(teil)}; aus = []
    for t, v in d.items():
        if t in T.NEBEN and len(v) == 1 or t in oben and len(v) == 1 and t not in STUETZE or min(v) >= 60 and len(v) < 4: continue      # Lauf der Oberstimme oder Akkord ohne Bass
        n = min((min(v) % 12 + 12 * o for o in range(2, 6) if 41 <= min(v) % 12 + 12 * o <= 57), key=lambda x: abs(x - vor) + max(0, x - 53))
        if aus and n == vor and (t % 1 or t - aus[-1][0] < 1): continue
        aus.append((t, n)); vor = n
    return [(t, n, min(3, (aus[i + 1][0] if i + 1 < len(aus) else teil[1]) - t)) for i, (t, n) in enumerate(aus)]


def ruhig():
    """Harfe trägt Melodie und gebrochene Akkorde, dahinter nur Flächen, ferner Chor und Wind."""
    plan = [((0, 24), 0, 0, 0), ((24, 48), .5, 0, 0), ((48, 72), .7, 0, 0), ((72, 96), .8, .45, 0), ((96, 120), .8, .3, 0), ((120, 144), 1, .7, 1), ((144, 180), .6, 0, 0), ((0, 24), .9, .8, 1), ((48, 72), .7, .4, 0), ((24, 48), .5, 0, 0)]
    anfang(sum(b - a for (a, b), *_ in plan), 112); t0 = .5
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
    """Zwei warme Lauten, zweistimmig: eine führt, die andere singt Ton für Ton darunter mit. f = wer führt (0 links, 1 rechts).
    Ab dem zweiten Teil kommt in der Mitte eine Basslaute dazu, leise gestützt von einem gestrichenen Ton."""
    plan = [((0, 24), 0, 0, 0), ((24, 48), 1, .5, 0), ((48, 72), 0, .6, 0), ((72, 96), 1, .8, 0), ((96, 120), 0, .8, .5), ((120, 144), 1, 1, .6), ((144, 180), 0, .8, .5),
            ((0, 24), 1, 1, .6), ((48, 72), 0, 1, .7), ((120, 144), 1, 1, .8), ((24, 48), 0, 1, .7), ((144, 180), 1, .6, 0)]
    anfang(sum(b - a for (a, b), *_ in plan), 126); tr = T.trommel(105); bo = T.boom(); t0 = .4; seite = (.3, .7)
    def ton(wer, zeit, n, w): T.dazu(zeit + abs(R.normal(0, .003)), laute(n, wer), w * R.uniform(.95, 1.05), seite[wer], .34)
    for nr, (teil, f, fl, fell) in enumerate(plan):
        a, b = teil; S = T.S; ort = lambda s: t0 + (s - a) * S
        for s, n, l in bassstimme(teil) if nr else ():
            q = int((l * S + .1) * SR); T.dazu(ort(s), saite(n, .38, .7, .32, 1.15, 3.6), (.5 if s % 3 == 0 else .42) * (.7 if a == 144 else 1), .5, .22)
            T.dazu(ort(s), T.saege(hz(n), q, 520, (-3, 3)) * huelle(q, .07, .12), .12 if a == 144 else .17, .5, .35)
        for s, n, l in melodie(teil): ton(f, ort(s), n, .46 if s % 3 == 0 else .42)
        for s, n, l in unterstimme(teil): ton(1 - f, ort(s) + .006, n, .38 if s % 3 == 0 else .34)
        for s, v in gegriffen(teil):
            tief = min(v) - (12 if min(v) > 52 else 0)
            if s % 3 == 0: ton(1 - f, ort(s), tief, .34) if not nr else None
            elif s % 3 == 2: ton(f, ort(s), tief + 12 if tief < 46 else tief, .13)
        for s in range(a, b, 3):
            if fell: T.dazu(ort(s), bo, fell * .24, raum=.3); T.dazu(ort(s + 2), tr, fell * .13, .5, .4)
            for q, l in ((s, 2), (s + 2, 1)):
                v = passt({t: x for t, x in Z.items() if a <= t < b}, q); n = int((l * S + .45) * SR)
                for no in sorted({x - 12 if x > 62 else x for x in v}) if fl else (): T.dazu(ort(q), np.stack([T.saege(hz(no), n, 480, (-8, 3)), T.saege(hz(no), n, 480, (-3, 8))], 1) * huelle(n, .15, .42)[:, None], fl * .07, raum=.55)
                if fl: T.dazu(ort(q), T.saege(hz(min(v) - (12 if min(v) > 52 else 0)), n, 190, (-2, 2)) * huelle(n, .03, .4), fl * .12, raum=.15)
        t0 += (b - a) * T.S
    for i, n in enumerate((43, 50, 55, 58, 62, 67)): ton(i % 2, t0 + i * .035, n, .4)
    return T.abmischen(T.hallen(), [-20, -10, -7, -4.5, -5.5, -11.5, -21, -31], -18.8)


if __name__ == '__main__':
    art = sys.argv[1]; T.schreibe({'harfe': ruhig, 'duett': duett}[art](), sys.argv[2] if len(sys.argv) > 2 else f'musik/traditora_{art}.mp3', {'harfe': 'La Traditora (Harfe)', 'duett': 'La Traditora (Duett)'}[art])
