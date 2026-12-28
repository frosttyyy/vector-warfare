"""Renders the score as looping stems. python music.py <out dir> [menu|field|boss]"""
import sys, os
from kit import *
import soundfile as sf
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); PAD = .1  # each file holds the loop plus 0.1 s of itself on both ends

def loop(name, make, L, chain=(), wet=.25, size=.7, level=-20, mono=False):
    """Render the part twice and keep the second pass, so every tail runs over the seam."""
    x = make(2 * L + 1.); x = room(x, size, wet) if wet else x
    x = fx(x, *chain) if chain else x
    m, sd = (x[0] + x[1]) / 2, (x[0] - x[1]) / 2; k = min(1, .45 * m.std() / max(1e-9, sd.std())); x = np.vstack([m + sd * k, m - sd * k])  # stays full in mono
    n = int(round(L * SR)); y = x[:, n:2 * n].copy(); f = int(.04 * SR); r = np.sin(np.linspace(0, np.pi / 2, f)) ** 2
    y[:, :f] = y[:, :f] * r + x[:, 2 * n:2 * n + f] * (1 - r)  # free-running oscillators: blend what follows the end into the start
    y = y * 10 ** ((level - rms(y)) / 20)
    y = fx(np.concatenate([y, y, y], 1), Limiter(threshold_db=-3, release_ms=80))[:, n:2 * n]
    y = y * 10 ** ((level - rms(y)) / 20)  # the limiter adds gain of its own
    p = int(PAD * SR); y = np.concatenate([y[:, -p:], y, y[:, :p]], 1)
    if mono: y = y.mean(0, keepdims=True)
    sf.write(f'{OUT}/{name}.wav', y.T, SR, subtype='FLOAT'); print(name, 'rms %.1f peak %.2f' % (rms(y), np.abs(y).max()))
def twice(notes, L): return notes + [(n, v, t + L, l) for n, v, t, l in notes] + [(n, v, t + 2 * L, l) for n, v, t, l in notes if t < 1]

# ---- struck and electronic drums, one shot each ----
KICK = np.tanh(2.2 * (sweep(.42, 170, 44, .028) * exp(.42, .13) + .25 * bp(nz(.42), 1800, 5200) * exp(.42, .004)))
SNARE = peak(np.tanh(1.8 * (.7 * bp(nz(.4), 900, 7500) * exp(.4, .07) + .5 * sweep(.4, 260, 178, .02) * exp(.4, .06) + .45 * metal(.4, 610, .12, seed=4))))
CLANG = peak(metal(1.4, 330, .5, 26, .75, seed=9) + .3 * bp(nz(1.4), 1200, 6000) * exp(1.4, .02))
PIPE = peak(metal(.9, 640, .22, 16, .6, seed=12)); HAT = peak(hp(nz(.09), 7600) * exp(.09, .017)); OPEN = peak(hp(nz(.3), 6800) * exp(.3, .075))
TOM = lambda f: np.tanh(1.7 * (sweep(.6, f * 1.9, f, .03) * exp(.6, .17) + .1 * bp(nz(.6), 400, 2600) * exp(.6, .02)))
RISE = lambda d: peak(bp(nz(d), 700, 7000) * (T(d) / d) ** 3)

def field():
    b = .6; L = 64 * b; s16 = b / 4; bar = 4 * b  # 100 bpm, 16 bars, D minor
    prog = [38, 38, 34, 36, 38, 38, 31, 33, 38, 38, 34, 36, 31, 34, 33, 33]; third = {38: 3, 34: 4, 36: 4, 31: 3, 33: 3}
    def pad(d):
        n = []
        for i, r in enumerate(prog):
            for k, v in [(12, .5), (19, .42), (24 + third[r], .4), (31, .26)] + ([(38, .2)] if i % 4 == 2 else []): n.append((r + k, v, i * bar, bar * 1.02))
        x = play('pad', twice(n, L), d, 16); t = T(d)[:x.shape[1]]; air = bp(nz(d), 300, 1400) * .05 * (.6 + .4 * np.sin(2 * np.pi * t / (bar * 4)))
        return x + air
    loop('field_pad', pad, L, (HighpassFilter(90),), .42, .88, -23)
    def bass(d):
        pats = [[0, 3, 6, 8, 11, 14], [0, 3, 6, 7, 10, 12, 14]]; n = []
        for i, r in enumerate(prog):
            for s in pats[i % 2]: n.append((r - (12 if r > 36 else 0) + (12 if s in (7, 14) else 0), .95 if s == 0 else .72 if s % 4 else .82, i * bar + s * s16, s16 * (1.7 if s != 0 else 2.4)))
        return play('bass', twice(n, L), d, 4)
    loop('field_bass', bass, L, (Compressor(-18, 3, 5, 90), HighpassFilter(32)), .06, .3, -20, True)
    def drums(d):
        x = np.zeros((2, int(d * SR))); w = np.zeros_like(x)
        for i in range(33):
            o = i * bar; q = i % 16
            for s in ([0, 7, 8] if i % 2 else [0, 8, 10]): add(x, KICK, o + s * s16, .9)
            for s in (4, 12): add(x, SNARE, o + s * s16, .55); add(w, SNARE, o + s * s16, .22)
            for s in range(16): add(x, HAT, o + s * s16 + (.008 if s % 2 else 0), (.17 if s % 4 == 2 else .09) * rng.uniform(.75, 1.1), .25 if s % 2 else -.2)
            if i % 2: add(x, OPEN, o + 14 * s16, .13, .3)
            if i % 4 == 0: add(w, CLANG, o, .3, -.35)
            for s, g in [(3, .16), (11, .12)] if i % 4 in (1, 2) else [(6, .14)]: add(w, PIPE, o + s * s16, g, .45)
            if q in (7, 15):
                for j, f in enumerate([128, 110, 92, 78]): add(x, TOM(f), o + (12 + j) * s16, .5, -.4 + j * .27)
        return x + room(w, .72, .6)
    loop('field_drums', drums, L, (Compressor(-16, 3.2, 8, 110),), .05, .4, -19)
    def lead(d):
        n = []; mot = [0, 7, 3, 7, 8, 7, 3, 2]
        for i, r in enumerate(prog):
            hi = r + 24
            for s in range(8):
                iv = [0, 7, 12, 7, 12 + third[r], 12, 7, 12][s]; n.append((hi + iv, .62 if s in (0, 3, 6) else .4, i * bar + s * 2 * s16, s16 * 1.5))
        a = play('string', twice(n, L), d, 12); m = []
        for g in range(2):
            for t, k, v, l in [(0, 26, .5, 3), (3, 24, .4, 1), (4, 22, .5, 3), (7, 21, .4, 1), (8, 19, .55, 4), (12, 21, .4, 2), (14, 24, .5, 2)]: m.append((k + 36, v, (32 * g + 16 + t) * b, l * b))
        return a * .8 + play('horn', twice(m, L), d, 6) * .5
    loop('field_lead', lead, L, (HighpassFilter(160),), .34, .8, -23)

def boss():
    b = .5; L = 64 * b; s16 = b / 4; bar = 4 * b  # 120 bpm, 16 bars, D Phrygian
    prog = [38, 38, 39, 38, 38, 38, 36, 39, 38, 38, 39, 38, 34, 36, 39, 39]
    def pad(d):
        n, h = [], []
        for i, r in enumerate(prog):
            for k, v in [(12, .5), (19, .4), (24, .3)]: n.append((r + k, v, i * bar, bar * 1.02))
            if i % 4 in (0, 2): h += [(r, .95, i * bar, bar * .85), (r + 12, .75, i * bar, bar * .85), (r + 7, .6, i * bar, bar * .8)]
            if i % 4 == 3: h += [(r + 1, .8, i * bar + 2 * b, b * 1.6), (r + 13, .6, i * bar + 2 * b, b * 1.6)]
        return play('pad', twice(n, L), d, 14) * .7 + play('horn', twice(h, L), d, 10) * .8
    loop('boss_pad', pad, L, (HighpassFilter(45), Compressor(-18, 2.5, 20, 160)), .36, .85, -21)
    def bass(d):
        n = []
        for i, r in enumerate(prog):
            for s in range(16):
                if s in (5, 13) and i % 2 == 0: continue
                n.append((r - (12 if r > 36 else 0) + (12 if s in (3, 11) else 1 if (s == 14 and i % 4 == 1) else 0), .95 if s % 4 == 0 else .62 + .12 * (s % 2 == 0), i * bar + s * s16, s16 * .85))
        return play('bass', twice(n, L), d, 4)
    loop('boss_bass', bass, L, (Distortion(6), Compressor(-18, 3.5, 4, 70), HighpassFilter(34)), .05, .3, -19.5, True)
    def drums(d):
        x = np.zeros((2, int(d * SR))); w = np.zeros_like(x)
        for i in range(33):
            o = i * bar
            for s in (0, 4, 8, 12) if i % 4 != 3 else (0, 3, 6, 8, 12): add(x, KICK, o + s * s16, .95)
            for s in (4, 12): add(x, SNARE, o + s * s16, .6); add(w, SNARE, o + s * s16, .3)
            for s in range(16): add(x, HAT, o + s * s16, (.2 if s % 4 == 2 else .1) * rng.uniform(.8, 1.1), .25 if s % 2 else -.2)
            for s, f, p in [(2, 98, -.4), (3, 98, -.4), (7, 82, .4), (10, 110, -.3), (11, 82, .4), (15, 74, .2)]: add(x, TOM(f), o + s * s16, .34 if i % 2 else .26, p)
            if i % 2 == 0: add(w, CLANG, o, .42, .3 if i % 4 else -.3)
            add(w, PIPE, o + 6 * s16, .16, .5); add(w, PIPE, o + 14 * s16, .12, -.5)
            if i % 8 == 7:
                add(x, RISE(bar), o, .22)
                for j in range(8): add(x, SNARE, o + (8 + j) * s16, .22 + j * .045)
        return x + room(w, .75, .6)
    loop('boss_drums', drums, L, (Compressor(-15, 3.5, 7, 90),), .05, .4, -18)
    def lead(d):
        n = []
        for i, r in enumerate(prog):
            for s in range(16):
                iv = [0, 0, 12, 0, 0, 13, 0, 12, 0, 0, 7, 0, 8, 0, 7, 1][s] + (12 if i % 8 >= 4 else 0); n.append((r + 24 + iv, .75 if iv % 12 or s % 8 == 0 else .42, i * bar + s * s16, s16 * .8))
        return play('string', twice(n, L), d, 12) + .35 * play('pluck', twice(n[::3], L), d, 8)
    loop('boss_lead', lead, L, (HighpassFilter(180),), .26, .7, -23)

def menu():
    b = 60 / 72; L = 32 * b; bar = 4 * b  # 72 bpm, 8 bars, D minor
    prog = [(38, 3), (34, 4), (41, 4), (36, 4), (38, 3), (31, 3), (34, 4), (33, 3)]
    def pad(d):
        n = []
        for i, (r, t) in enumerate(prog):
            for k, v in [(0, .5), (12, .42), (19, .36), (24 + t, .34), (26, .16)]: n.append((r + k, v, i * bar, bar * 1.03))
        x = play('pad', twice(n, L), d, 16); return x + lp(nz(d), 220) * .06
    loop('menu_pad', pad, L, (HighpassFilter(38),), .5, .93, -22)
    def keys(d):
        n, c = [], []; mel = [(0, 74, .5), (1.5, 77, .35), (3, 76, .4), (4, 74, .4), (6, 70, .4), (8, 72, .5), (9.5, 77, .35), (11, 81, .4), (12, 79, .45), (14, 76, .35), (16, 74, .5), (17.5, 81, .4), (19, 77, .4), (20, 74, .4), (22, 70, .4), (24, 74, .5), (25.5, 72, .35), (27, 70, .4), (28, 69, .5), (30, 73, .35)]
        for t, k, v in mel: n.append((k, v, t * b + rng.uniform(0, .02), 2.5))
        for i, (r, t) in enumerate(prog):
            for s, k in enumerate([12, 19, 24, 24 + t]): c.append((r + k, .28, i * bar + s * b, b * 1.6))
        x = play('bell', twice(n, L), d, 14) * .8 + play('pluck', twice(c, L), d, 8) * .3; w = np.zeros((2, int(d * SR)))
        for j in range(4): add(w, lp(CLANG, 1500), j * 4 * bar + 2 * bar, .05, -.4 if j % 2 else .4)
        return x + w
    loop('menu_keys', keys, L, (HighpassFilter(110),), .5, .92, -25)

{'menu': menu, 'field': field, 'boss': boss}[sys.argv[2]]()
