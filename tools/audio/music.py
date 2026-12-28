"""Renders the score as looping stems. python music.py <out dir> [menu|march|siege|choir|pulse] [layer]"""
import sys, os
from kit import *
import soundfile as sf
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); PAD = .1  # each file holds the loop plus 0.1 s of itself on both ends

def loop(name, make, L, chain=(), wet=.25, size=.7, level=-20, mono=False):
    if len(sys.argv) > 3 and not name.endswith(sys.argv[3]): return  # one layer only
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
SNARE = peak(np.tanh(1.8 * (.7 * bp(nz(.4), 700, 4200) * exp(.4, .06) + .5 * sweep(.4, 260, 178, .02) * exp(.4, .06) + .3 * metal(.4, 410, .09, seed=4))))
CLANG = peak(metal(1.4, 330, .5, 26, .75, seed=9) + .3 * bp(nz(1.4), 1200, 6000) * exp(1.4, .02))
PIPE = peak(metal(.9, 640, .22, 16, .6, seed=12))
TOM = lambda f: np.tanh(1.7 * (sweep(.6, f * 1.9, f, .03) * exp(.6, .17) + .1 * bp(nz(.6), 400, 2600) * exp(.6, .02)))
RISE = lambda d: peak(bp(nz(d), 700, 7000) * (T(d) / d) ** 3)
SHAKE = peak(bp(nz(.14), 1700, 5200) * np.minimum(1, T(.14) / .018) * np.exp(-T(.14) / .03))  # soft shaker, sits under the drums instead of on top of them
GHOST = peak(lp(SNARE, 2600)); TAIKO = lambda f, d=1.1: np.tanh(2 * (sweep(d, f * 1.9, f, .04) * exp(d, .26) + .5 * sweep(d, f * 3.1, f * 1.6, .03) * exp(d, .09) + .28 * bp(nz(d), 180, 1700) * exp(d, .03)))
def TIMP(n, d=2.2): f = 440 * 2 ** ((n - 69) / 12); t = T(d); return np.tanh(1.3 * (sum(np.sin(2 * np.pi * f * k * (t + .0022 * (1 - np.exp(-t / .03)))) * a * np.exp(-t * (1 + i * .55) / .75) for i, (k, a) in enumerate([(1, 1), (1.5, .6), (1.98, .42), (2.44, .26), (2.9, .15)])) * np.minimum(1, t / .002) + .3 * bp(nz(d), 150, 1300) * exp(d, .02)))
CRASHLESS = lambda d: peak(bp(nz(d), 220, 2600) * exp(d, d * .22, .004))  # a wall of air in place of a crash cymbal

def march():
    b = .6; L = 64 * b; s16 = b / 4; bar = 4 * b  # 100 bpm, 16 bars, D minor
    prog = [38, 38, 34, 36, 38, 38, 31, 33, 38, 38, 34, 36, 31, 34, 33, 33]; third = {38: 3, 34: 4, 36: 4, 31: 3, 33: 3}
    def pad(d):
        n = []
        for i, r in enumerate(prog):
            for k, v in [(12, .5), (19, .42), (24 + third[r], .4), (31, .26)] + ([(38, .2)] if i % 4 == 2 else []): n.append((r + k, v, i * bar, bar * 1.02))
        x = play('pad', twice(n, L), d, 16); t = T(d)[:x.shape[1]]; air = bp(nz(d), 300, 1400) * .05 * (.6 + .4 * np.sin(2 * np.pi * t / (bar * 4)))
        return x + air
    loop('march_pad', pad, L, (HighpassFilter(90),), .42, .88, -23)
    def bass(d):
        pats = [[0, 3, 6, 8, 11, 14], [0, 3, 6, 7, 10, 12, 14]]; n = []
        for i, r in enumerate(prog):
            for s in pats[i % 2]: n.append((r - (12 if r > 36 else 0) + (12 if s in (7, 14) else 0), .95 if s == 0 else .72 if s % 4 else .82, i * bar + s * s16, s16 * (1.7 if s != 0 else 2.4)))
        return play('bass', twice(n, L), d, 4)
    loop('march_bass', bass, L, (Compressor(-18, 3, 5, 90), HighpassFilter(32)), .06, .3, -20, True)
    def drums(d):
        x = np.zeros((2, int(d * SR))); w = np.zeros_like(x)
        for i in range(33):
            o = i * bar; q = i % 16
            for s in ([0, 7, 8] if i % 2 else [0, 8, 10]): add(x, KICK, o + s * s16, .9)
            for s in (4, 12): add(x, SNARE, o + s * s16, .55); add(w, SNARE, o + s * s16, .22)
            for s in (3, 6, 11, 15) if i % 2 else (6, 14, 15): add(x, GHOST, o + s * s16, .1 * rng.uniform(.7, 1.1), .2 if s % 2 else -.15)
            if q >= 8:
                for s in (2, 6, 10, 14): add(w, SHAKE, o + s * s16 + .006, .1 * rng.uniform(.8, 1.1), .3 if s % 4 == 2 else -.3)
            for s, f, p in [(3, 104, -.35), (11, 92, .35)] if i % 4 in (1, 2) else [(6, 98, .3)]: add(x, TOM(f), o + s * s16, .24, p)
            if i % 8 == 0: add(w, lp(CLANG, 2600), o, .22, -.35)
            if q in (7, 15):
                for j, f in enumerate([128, 110, 92, 78]): add(x, TOM(f), o + (12 + j) * s16, .5, -.4 + j * .27)
        return x + room(w, .72, .6)
    loop('march_drums', drums, L, (Compressor(-16, 3.2, 8, 110),), .06, .4, -19)
    def lead(d):
        n = []
        for i, r in enumerate(prog):
            hi = r + 24
            for s in range(8):
                iv = [0, 7, 12, 7, 12 + third[r], 12, 7, 12][s]; n.append((hi + iv, .62 if s in (0, 3, 6) else .4, i * bar + s * 2 * s16, s16 * 1.5))
        a = play('string', twice(n, L), d, 12); m = []
        for g in range(2):
            for t, k, v, l in [(0, 26, .5, 3), (3, 24, .4, 1), (4, 22, .5, 3), (7, 21, .4, 1), (8, 19, .55, 4), (12, 21, .4, 2), (14, 24, .5, 2)]: m.append((k + 36, v, (32 * g + 16 + t) * b, l * b))
        return a * .8 + play('horn', twice(m, L), d, 6) * .5
    loop('march_lead', lead, L, (HighpassFilter(160),), .34, .8, -23)

def siege():  # commanders: war drums, low brass, choir stabs. Four bars of threat, four of build, eight at full weight
    b = .5; L = 64 * b; s16 = b / 4; bar = 4 * b  # 120 bpm, 16 bars, D Phrygian
    prog = [38, 38, 39, 38, 38, 36, 39, 39, 38, 38, 34, 36, 31, 34, 39, 33]; third = {38: 3, 39: 4, 36: 3, 34: 4, 31: 3, 33: 4}
    def pad(d):
        n, h, c = [], [], []
        for i, r in enumerate(prog):
            for k, v in [(12, .5), (19, .4), (24, .3)]: n.append((r + k, v, i * bar, bar * 1.02))
            if i in (0, 2, 4, 6) or i >= 8: h += [(r, 1, i * bar, bar * .8), (r + 12, .85, i * bar, bar * .8), (r + 7, .65, i * bar, bar * .75)]
            if i in (3, 7, 11, 15): h += [(r + 1, .9, i * bar + 2 * b, b * .8), (r + 13, .75, i * bar + 2 * b, b * .8), (r, .95, i * bar + 3 * b, b * .9), (r + 12, .8, i * bar + 3 * b, b * .9)]
            t = third[r]
            if i < 8: c += [(r + 24, .5, i * bar, bar * .96), (r + 31, .4, i * bar, bar * .96)]
            else: c += [(r + k, .85, i * bar + a * b, l * b) for k in (12, 24, 24 + t, 31, 36) for a, l in ((0, 1.6), (2, .45), (2.75, 1.1))]
        return play('pad', twice(n, L), d, 14) * .45 + play('horn', twice(h, L), d, 10) * .85 + play('choir', twice(c, L), d, 16) * 1.5
    loop('siege_pad', pad, L, (HighpassFilter(45), Compressor(-18, 2.5, 20, 160)), .4, .9, -20)
    def bass(d):
        n = []
        for i, r in enumerate(prog):
            for s in (range(16) if i >= 4 else (0, 1, 3, 6, 8, 9, 11, 14)):
                if s in (5, 13) and i % 2 == 0: continue
                n.append((r - (12 if r > 36 else 0) + (12 if s in (3, 11) else 1 if (s == 14 and i % 4 == 1) else 0), .95 if s % 4 == 0 else .62 + .12 * (s % 2 == 0), i * bar + s * s16, s16 * .85))
        return play('bass', twice(n, L), d, 4)
    loop('siege_bass', bass, L, (Distortion(6), Compressor(-18, 3.5, 4, 70), HighpassFilter(34)), .05, .3, -20, True)
    def drums(d):
        x = np.zeros((2, int(d * SR))); w = np.zeros_like(x); lo, mid, hi = TAIKO(52), TAIKO(74, .8), TAIKO(108, .6)
        for i in range(33):
            o = i * bar; q = i % 16
            for s in ([0, 6, 10] if q < 4 else [0, 3, 6, 8, 11, 14]): add(x, lo, o + s * s16, .85 if s == 0 else .6, -.1); add(w, lo, o + s * s16, .3)
            for s, k, p in ([(4, .4, -.35), (12, .45, .35), (13, .3, .35)] if q < 4 else [(2, .32, -.4), (4, .5, -.35), (5, .3, -.35), (7, .3, .4), (10, .35, .3), (12, .55, .35), (13, .32, .35), (15, .38, .2)]): add(x, mid, o + s * s16, k, p)
            if q >= 8:
                for s in range(16):
                    if s % 4: add(x, hi, o + s * s16, .15 + .07 * (s % 2 == 0), .5 if s % 2 else -.5)
                for s in (4, 12): add(x, SNARE, o + s * s16, .42); add(w, SNARE, o + s * s16, .3)
            if q % 2 == 0: add(w, TIMP(prog[q] + 0 if prog[q] > 35 else prog[q] + 12), o, .55, .2)
            if q % 4 == 0: add(w, CRASHLESS(2.2), o, .3 if q >= 8 else .18)
            if q in (3, 7, 11, 15):
                for j in range(8): add(x, mid if j % 2 else lo, o + (8 + j) * s16, .32 + j * .06, -.4 + j * .11)
                add(w, RISE(bar), o, .12)
        return x + room(w, .82, .6)
    loop('siege_drums', drums, L, (Compressor(-15, 3.5, 7, 90),), .08, .5, -18)
    def lead(d):
        n, m = [], []
        for i, r in enumerate(prog):
            for s in range(16):
                iv = [0, 0, 12, 0, 0, 13, 0, 12, 0, 0, 7, 0, 8, 0, 7, 1][s] + (12 if i % 8 >= 4 else 0); n.append((r + 24 + iv, .75 if iv % 12 or s % 8 == 0 else .42, i * bar + s * s16, s16 * .8))
        for t, k, l in [(0, 74, 3), (3, 75, 1), (4, 74, 2), (6, 72, 2), (8, 70, 3), (11, 72, 1), (12, 72, 4), (16, 70, 3), (19, 69, 1), (20, 70, 2), (22, 74, 2), (24, 75, 4), (28, 73, 4)]: m += [(k, .8, (32 + t) * b, l * b * .96), (k - 12, .75, (32 + t) * b, l * b * .96)]
        return play('string', twice(n, L), d, 12) * .85 + play('horn', twice(m, L), d, 8) * .8 + play('choir', twice([(k + 0, .7, t, l) for k, v, t, l in m if k > 65], L), d, 8) * .9
    loop('siege_lead', lead, L, (HighpassFilter(180),), .32, .8, -22)

def choir():  # raids: slow, huge, sung. The tune answers itself between men and women, with bells, kettledrums and full brass
    b = 60 / 88; L = 64 * b; s16 = b / 4; bar = 4 * b  # 88 bpm, 16 bars, D minor with a raised leading note
    prog = [38, 38, 34, 33, 38, 31, 34, 33, 38, 41, 36, 34, 31, 38, 34, 33]; third = {38: 3, 34: 4, 33: 4, 31: 3, 41: 4, 36: 4}
    tune = [(0, 65, 1), (1, 64, 1), (2, 65, 1), (3, 62, 1), (4, 64, 1), (5, 61, 1), (6, 62, 2), (8, 65, 1.5), (9.5, 67, .5), (10, 69, 2), (12, 69, 1), (13, 67, 1), (14, 64, 2)]
    tune2 = [(0, 69, 2), (2, 72, 1), (3, 70, 1), (4, 69, 3), (7, 67, 1), (8, 67, 2), (10, 70, 1), (11, 67, 1), (12, 65, 2), (14, 62, 2)]
    tune3 = [(0, 70, 2), (2, 74, 2), (4, 77, 3), (7, 76, 1), (8, 74, 2), (10, 72, 1), (11, 70, 1), (12, 69, 2), (14, 73, 2)]
    def pad(d):
        o, h, c = [], [], []
        for i, r in enumerate(prog):
            t = third[r]
            for k, v in [(0, .6), (12, .5), (19, .4), (24 + t, .34)]: o.append((r + k, v, i * bar, bar * 1.02))
            h += [(r, .95, i * bar, bar * .55), (r + 12, .8, i * bar, bar * .55)] + ([(r + 7, .7, i * bar + 3 * b, b * .9), (r + 12, .7, i * bar + 3 * b, b * .9)] if i % 2 else [])
            for k in (12, 19, 24, 24 + t): c.append((r + k, .55 if i < 8 else .7, i * bar, bar * .97))
        return play('pad', twice(o, L), d, 14) * .55 + play('horn', twice(h, L), d, 10) * .7 + play('choir', twice(c, L), d, 14) * 1.5
    loop('choir_pad', pad, L, (HighpassFilter(40), Compressor(-18, 2.2, 25, 200)), .5, .95, -20)
    def bass(d):
        n = []
        for i, r in enumerate(prog):
            lo = r - (12 if r > 36 else 0)
            for s, l in [(0, 5), (6, 1.7), (8, 3), (11, 1.4), (12, 1.6), (14, 1.6)]: n.append((lo + (7 if s == 11 else 0), .95 if s == 0 else .75, i * bar + s * s16, s16 * l))
        return play('bass', twice(n, L), d, 4)
    loop('choir_bass', bass, L, (Distortion(4), Compressor(-18, 3, 6, 110), HighpassFilter(30)), .08, .4, -20.5, True)
    def drums(d):
        x = np.zeros((2, int(d * SR))); w = np.zeros_like(x); lo, mid = TAIKO(46, 1.5), TAIKO(70, .9); bell = room(play('bell', [(50, 1, 0, 3), (62, .5, 0, 2.6)], 3.4, 3), .9, .4)
        for i in range(33):
            o = i * bar; q = i % 16
            for s, g in [(0, 1), (3, .5), (8, .8), (11, .5)] + ([(6, .55), (14, .6)] if q >= 8 else []): add(x, lo, o + s * s16, g * .85); add(w, lo, o + s * s16, g * .3)
            for s, g, p in [(4, .5, -.3), (12, .5, .3)] + ([(5, .25, -.3), (13, .28, .3), (7, .3, .4), (15, .36, .4)] if q >= 4 else []): add(x, mid, o + s * s16, g, p)
            add(w, TIMP(prog[q] if prog[q] > 35 else prog[q] + 12, 2.6), o, .7, -.2)
            if q % 2: [add(w, TIMP(prog[q] if prog[q] > 35 else prog[q] + 12, 1), o + (12 + j) * s16, .22 + .13 * j, -.2) for j in range(4)]
            if q % 4 == 0: add(x, bell, o, .5); add(w, CRASHLESS(3), o, .34)
            if q >= 8: add(x, SNARE, o + 4 * s16, .25); add(w, SNARE, o + 12 * s16, .5)
            if q in (7, 15):
                add(w, RISE(bar), o, .14)
                for j in range(12): add(x, mid, o + (4 + j) * s16, .16 + j * .045, -.4 + j * .07)
        return x + room(w, .9, .65)
    loop('choir_drums', drums, L, (Compressor(-15, 3, 10, 130),), .12, .7, -18.5)
    def lead(d):
        c, h, n = [], [], []
        for start, tn, oc in ((0, tune, 0), (16, tune, 12), (32, tune2, 0), (48, tune3, 0)):
            for t, k, l in tn:
                c += [(k + oc, .8, (start + t) * b, l * b * .97), (k + oc - 12, .7, (start + t) * b, l * b * .97)]
                if start >= 32: h += [(k - 12, .8, (start + t) * b, l * b * .97), (k, .55, (start + t) * b, l * b * .97)]
        for i, r in enumerate(prog):
            for s in range(12): n.append((r + 24 + [0, 7, 12, 12 + third[r], 12, 7][s % 6], .6 if s % 3 == 0 else .38, i * bar + s * b / 3, b / 3 * .85))
        return play('choir', twice(c, L), d, 12) * 1.6 + play('horn', twice(h, L), d, 8) * .75 + play('string', twice(n, L), d, 12) * .55
    loop('choir_lead', lead, L, (HighpassFilter(130),), .45, .92, -21)

def pulse():  # swarms and dungeons: a machine that does not stop
    b = 60 / 116; L = 64 * b; s16 = b / 4; bar = 4 * b  # 116 bpm, 16 bars, D minor
    prog = [38, 38, 38, 38, 34, 34, 36, 36, 38, 38, 41, 41, 34, 34, 33, 33]; third = {38: 3, 34: 4, 36: 4, 41: 4, 33: 4}
    def pad(d):
        n = []
        for i, r in enumerate(prog):
            for k, v in [(12, .5), (19, .42), (24 + third[r], .4), (26, .22)]: n.append((r + k, v, i * bar, bar * 1.02))
        x = play('pad', twice(n, L), d, 16); t = np.arange(x.shape[1]) / SR; return x * (1 - .55 * np.exp(-((t % b) / .11)))  # breathes with the kick
    loop('pulse_pad', pad, L, (HighpassFilter(100),), .35, .8, -23)
    def bass(d):
        n = []
        for i, r in enumerate(prog):
            for s in range(16):
                if s % 4 == 0: continue
                n.append((r - (12 if r > 36 else 0) + (12 if s in (3, 10, 14) else 0), .85 if s % 4 == 2 else .6, i * bar + s * s16, s16 * .8))
        return play('bass', twice(n, L), d, 4)
    loop('pulse_bass', bass, L, (Compressor(-18, 3, 4, 70), HighpassFilter(34)), .04, .3, -20, True)
    CLAP = peak(sum(np.pad(bp(nz(.25), 900, 4200) * exp(.25, .035 if k == 2 else .007), (int(k * .011 * SR), int((2 - k) * .011 * SR))) for k in range(3)))
    def drums(d):
        x = np.zeros((2, int(d * SR))); w = np.zeros_like(x)
        for i in range(33):
            o = i * bar; q = i % 16
            for s in (0, 4, 8, 12): add(x, KICK, o + s * s16, .95)
            for s in (4, 12): add(x, CLAP, o + s * s16, .34); add(w, CLAP, o + s * s16, .2)
            for s in (2, 6, 10, 14): add(x, SHAKE, o + s * s16, .13 * rng.uniform(.85, 1.1), .25 if s % 4 == 2 else -.25)
            for s, f, p in ([(3, 150, -.4), (7, 126, .4), (10, 150, -.3), (13, 112, .3)] if i % 2 else [(6, 126, .4), (11, 150, -.4)]): add(x, TOM(f), o + s * s16, .2, p)
            if q % 4 == 0: add(w, lp(CLANG, 2200), o, .2, -.3)
            if q in (7, 15):
                add(w, RISE(bar), o, .1)
                for j in range(6): add(x, GHOST, o + (10 + j) * s16, .16 + .05 * j)
        return x + room(w, .7, .6)
    loop('pulse_drums', drums, L, (Compressor(-16, 3.2, 6, 90),), .04, .35, -19)
    def lead(d):
        n, m = [], []
        for i, r in enumerate(prog):
            for s in range(16):
                iv = [0, 12, 7, 12, 24, 12, 7, 12, 0, 12, 12 + third[r], 12, 24, 19, 12, 7][s]; n.append((r + 24 + iv, .66 if s % 3 == 0 else .4, i * bar + s * s16, s16 * .7))
        for t, k, l in [(0, 62, 3), (3, 65, 1), (4, 64, 2), (6, 60, 2), (8, 62, 6), (16, 65, 3), (19, 69, 1), (20, 67, 2), (22, 65, 2), (24, 64, 4), (28, 61, 4)]: m += [(k, .8, (32 + t) * b, l * b * .95), (k + 12, .5, (32 + t) * b, l * b * .95)]
        return play('pluck', twice(n, L), d, 10) * .8 + play('saw', twice(m, L), d, 6) * .6
    loop('pulse_lead', lead, L, (HighpassFilter(170),), .3, .7, -22.5)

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

{'menu': menu, 'march': march, 'siege': siege, 'choir': choir, 'pulse': pulse}[sys.argv[2]]()
