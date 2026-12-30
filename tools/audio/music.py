"""Renders the score as looping stems. python music.py <out dir> [menu|march|siege|choir|pulse] [layer]"""
import sys, os
from kit import *
import soundfile as sf
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); PAD = .1  # each file holds the loop plus 0.1 s of itself on both ends

def loop(name, make, L, chain=(), wet=.25, size=.7, level=-20, mono=False, intro=0., shape=None):
    if len(sys.argv) > 3 and not name.endswith(sys.argv[3]): return  # one layer only
    """Render the part twice and keep the second pass, so every tail runs over the seam. An intro is played once and sits in front of the loop."""
    x = make(intro + 2 * L + 1.); i0 = int(round(intro * SR)); x = room(x, size, wet) if wet else x
    x = fx(x, *chain) if chain else x
    if shape is not None: x = x * shape(x.shape[1])  # volume drawn over the finished part, reverb included
    m, sd = (x[0] + x[1]) / 2, (x[0] - x[1]) / 2; k = min(1, .45 * m.std() / max(1e-9, sd.std())); x = np.vstack([m + sd * k, m - sd * k])  # stays full in mono
    n = int(round(L * SR)); head = x[:, :i0]; x = x[:, i0:]; y = x[:, n:2 * n].copy(); f = int(.04 * SR); r = np.sin(np.linspace(0, np.pi / 2, f)) ** 2
    y[:, :f] = y[:, :f] * r + x[:, 2 * n:2 * n + f] * (1 - r)  # free-running oscillators: blend what follows the end into the start
    g = 10 ** ((level - rms(y)) / 20); y = y * g; head = head * g
    z = fx(np.concatenate([head, y, y, y], 1), Limiter(threshold_db=-3, release_ms=80)); y = z[:, i0 + n:i0 + 2 * n]; head = z[:, :i0]
    g = 10 ** ((level - rms(y)) / 20); y = y * g; head = head * g  # the limiter adds gain of its own
    p = int(PAD * SR); y = np.concatenate([head[:, :0] if i0 else y[:, -p:], np.zeros((2, p)) if i0 else y[:, :0], head, y, y[:, :p]], 1)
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

def body(notes, I, L):
    """notes start at 0 with the intro in front; the loop part is written out a second time, plus a little of a third for the seam."""
    lp_ = [q for q in notes if q[2] >= I - 1e-6]; return notes + [(n, v, t + L, l) for n, v, t, l in lp_] + [(n, v, t + 2 * L, l) for n, v, t, l in lp_ if t < I + 1]
def bars(I, n): return list(range(I + n)) + [I + k for k in range(n)] + [I]  # which written bar plays at each bar of the render

def ride(order, bar, points, wt=lambda t: t):
    """Volume over time in dB. points(i): (position in bar i from 0 to 1, dB) pairs, joined by straight lines."""
    pts = [(wt(j * bar + u * bar), g) for j, i in enumerate(order) for u, g in points(i)]; t, g = zip(*pts)
    return lambda n: 10 ** (np.interp(np.arange(n) / SR, t, g) / 20)

def tempo(I, N, bar, slow):
    """A track that breathes: slow[i] stretches bar i (1.1 is 10% slower). Everything is written at an even speed and wt() turns that into real time."""
    edge = np.concatenate([[0], np.cumsum(np.array(slow) * bar)]); total = (I + N) * bar; J, L = edge[I], edge[-1] - edge[I]
    def wt(t): return L + wt(t - N * bar) if t > total + 1e-9 else float(np.interp(t, np.arange(I + N + 1) * bar, edge))
    print('intro %.6f loop %.6f' % (J, L)); return wt, J, L
put = add

def subs(notes, d):
    """A plain sine an octave-true root under the fast parts: weight that is felt, with a little drive so small speakers show it."""
    x = np.zeros((2, int(round(d * SR))))
    for k, v, t, l in notes:
        n = max(.06, l); f = 440 * 2 ** ((k - 69) / 12); f = f * 2 if f < 34 else f; u = T(n + .05); add(x, np.tanh(1.7 * np.sin(2 * np.pi * f * (u + .004 * (1 - np.exp(-u / .02))))) * np.minimum(1, u / .004) * np.clip((n + .05 - u) / .05, 0, 1), t, v * .5)
    return x

def siege():
    """Commanders. The slow threat is an intro that plays once. The loop never goes back to it: weight, a hollow half-time stretch, a march under
    a rising bass, a second peak in a new key and a grinding way down that lands on the first peak again."""
    b = .5 / .95; s16 = b / 4; bar = 4 * b; I, N = 4, 40; L = N * bar; J = I * bar  # 114 bpm, D Phrygian
    A = [38, 38, 34, 36, 31, 34, 39, 33]; prog = [38, 38, 39, 38] + A + [38, 39, 38, 36, 34, 34, 33, 33] + [38, 38, 38, 38, 39, 39, 38, 38] + [31, 32, 34, 36, 38, 39, 41, 33 + 12 - 12] + [43 - 12, 31, 39, 38, 36, 34, 39, 33]
    # part of every bar: 0 threat, 1 full weight, 2 full weight with the tune, 3 hollow, 4 climb, 5 second peak
    part = [0] * 4 + [1] * 8 + [2] * 8 + [3] * 8 + [4] * 8 + [5] * 8; third = {38: 3, 39: 4, 36: 3, 34: 4, 31: 3, 33: 4, 32: 4, 41: 3}
    order = bars(I, N)
    slow = [{0: 1.16 - .03 * i, 3: 1.08, 4: 1.14 - .022 * ((i - I) % 8), 5: [1, 1, 1, 1, 1.01, 1.04, 1.09, 1.16][(i - I) % 8], 1: [1.07, 1.03, 1, 1, 1, 1, 1, 1][(i - I) % 8]}.get(q, 1) for i, q in enumerate(part)]  # the opening and the climb start heavy and gather speed; the end slows down into the loop
    wt, RJ, RL = tempo(I, N, bar, slow); add = lambda buf, x, at, g=1., pan=0.: put(buf, x, wt(at), g, pan); bd = lambda n: [(k, v, wt(t), wt(t + l) - wt(t)) for k, v, t, l in body(n, J, L)]
    vol = ride(order, bar, lambda i: [(0, (i - I - 24) * .75 - 6), (.999, (i - I - 23) * .75 - 6)] if part[i] == 4 else [(0, 0), (.999, 0)], wt)  # the climb starts low and swells
    def pad(d):
        n, h, c, w = [], [], [], []  # c: voices, only in the slow parts; w: low strings everywhere else
        for i, r in enumerate(prog):
            t, q, o = third[r], part[i], i * bar
            for k, v in [(12, .5), (19, .4), (24, .3)]: n.append((r + k, v, o, bar * 1.02))
            if q in (1, 2, 5): h += [(r, 1, o, bar * .8), (r + 12, .85, o, bar * .8), (r + 7, .65, o, bar * .75)]
            elif q == 0 or (q == 3 and i % 2 == 0): h += [(r, .9, o, bar * 1.7), (r - 12 if r > 40 else r, .7, o, bar * 1.7), (r + 1, .55, o + bar * 1.25, bar * .5)]
            elif q == 4: h += [(r + (12 if k % 2 else 0), .55 + .05 * (i % 8), o + k * b, b * .7) for k in range(4)]
            if i % 4 == 3: h += [(r + 1, .9, o + 2 * b, b * .8), (r + 13, .75, o + 2 * b, b * .8), (r, .95, o + 3 * b, b * .9), (r + 12, .8, o + 3 * b, b * .9)]
            if q in (0, 3): c += [(r + 12, .5, o, bar * .98), (r + 19, .4, o, bar * .98)]
            elif q == 4: w += [(r + 24, .35 + .06 * (i % 8), o, bar * .96), (r + 24 + t, .3 + .06 * (i % 8), o, bar * .96)]
            else: w += [(r + k, .95, o + a * b, l * b) for k in (0, 12, 19, 24, 24 + t) for a, l in (((0, 1.6), (2, .45), (2.75, 1.1)) if q != 5 else ((0, .8), (1.5, .4), (2, .8), (3, .8)))]
        return play('pad', bd(n), d, 14) * .45 + play('horn', bd(h), d, 10) * .85 + play('choir', bd(c), d, 16) * 1.3 + play('bow', bd(w), d, 16) * 1.1
    loop('siege_pad', pad, RL, (HighpassFilter(45), Compressor(-18, 2.5, 20, 160)), .4, .9, -20, intro=RJ, shape=vol)
    def bass(d):
        n, deep = [], []
        for i, r in enumerate(prog):
            q = part[i]; lo = r - (12 if r > 36 else 0)
            if q == 3: n += [(lo, .95, i * bar, bar * .45), (lo, .7, i * bar + 10 * s16, s16 * 1.6), (lo + (1 if i % 2 else 0), .75, i * bar + 14 * s16, s16 * 1.8)]; continue
            if q in (1, 2, 5): # a riff with holes in it instead of a stream of sixteenths
                riff = [(0, 2.7, 0), (3, 2.7, 0), (6, 1.7, 0), (8, 2.7, 0), (11, .9, 12), (12, .9, 0), (13, .9, 0), (14, 1.8, 1)] if i % 2 == 0 else [(0, 2.7, 0), (3, .9, 0), (4, 1.8, 12), (6, 1.7, 0), (8, 1.7, 0), (10, .9, 0), (11, 2.7, 3), (14, 1.8, 1)]
                part_ = [(lo + iv, 1 if s in (0, 8) else .85, i * bar + s * s16, s16 * l) for s, l, iv in riff]; n += part_; deep += part_; continue
            for s in ((0, 1, 3, 6, 8, 9, 11, 14) if q == 0 else range(16)):
                if s in (5, 13) and i % 2 == 0: continue
                n.append((lo + (12 if s in (3, 11) else 1 if (s == 14 and i % 4 == 1) else 0), .95 if s % 4 == 0 else .62 + .12 * (s % 2 == 0), i * bar + s * s16, s16 * .85))
        return play('bass', bd(n), d, 4) + subs(bd(deep), d)
    loop('siege_bass', bass, RL, (Distortion(6), Compressor(-18, 3.5, 4, 70), HighpassFilter(30)), .05, .3, -17.5, True, intro=RJ, shape=vol)
    def drums(d):
        x = np.zeros((2, int(d * SR))); w = np.zeros_like(x); lo, mid, hi = TAIKO(52), TAIKO(74, .8), TAIKO(108, .6)
        for j, i in enumerate(order):
            o = j * bar; q = part[i]; k8 = (i - I) % 8
            for s in {0: [0, 6, 10], 1: [0, 3, 6, 8, 11, 14], 2: [0, 3, 6, 8, 11, 14], 3: [0, 10], 4: [0, 4, 8, 12], 5: [0, 2, 6, 8, 10, 13]}[q]: add(x, lo, o + s * s16, .85 if s == 0 else .6, -.1); add(w, lo, o + s * s16, .3)
            full = [(2, .32, -.4), (4, .5, -.35), (5, .3, -.35), (7, .3, .4), (10, .35, .3), (12, .55, .35), (13, .32, .35), (15, .38, .2)]
            for s, k, p in {0: [(4, .4, -.35), (12, .45, .35), (13, .3, .35)], 1: full, 2: full, 3: [(8, .6, .2)] + ([(14, .3, -.3), (15, .36, .3)] if i % 2 else []), 4: [(s, .16 + .035 * k8, -.3 + .04 * s) for s in range(16) if k8 >= 4 or s % 2 == 0], 5: [(3, .4, -.4), (4, .5, -.35), (7, .36, .4), (9, .3, .3), (11, .4, -.3), (12, .55, .35), (14, .4, .3), (15, .4, -.2)]}[q]: add(x, mid, o + s * s16, k, p)
            if q in (1, 2, 5):
                for s in range(16):
                    if s % 4: add(x, hi, o + s * s16, .15 + .07 * (s % 2 == 0), .5 if s % 2 else -.5)
                for s in (4, 12): add(x, SNARE, o + s * s16, .42); add(w, SNARE, o + s * s16, .3)
            if q == 3: add(w, SNARE, o + 8 * s16, .5); add(w, lp(CLANG, 1800), o + 12 * s16, .18 if i % 2 else 0, .3)
            tm = prog[i] if prog[i] > 35 else prog[i] + 12
            if i % 2 == 0 or q == 4: add(w, TIMP(tm), o, .55, .2)
            if q == 4: [add(w, TIMP(tm, 1), o + s * s16, .1 + .03 * k8, .2) for s in (8, 10, 12, 13, 14, 15)]
            if k8 in (0, 4): add(w, CRASHLESS(2.2), o, .34 if q in (1, 2, 5) else .16)
            if k8 == 7 and q != 3 or q == 0 and i == 3:
                for t in range(8): add(x, mid if t % 2 else lo, o + (8 + t) * s16, .32 + t * .06, -.4 + t * .11)
                add(w, RISE(wt(o + bar) - wt(o)), o, .13)
        return x + room(w, .82, .6)
    loop('siege_drums', drums, RL, (Compressor(-15, 3.5, 7, 90),), .08, .5, -18, intro=RJ, shape=vol)
    def lead(d):
        n, m = [], []
        for i, r in enumerate(prog):
            q = part[i]
            for s in range(16):
                if q == 3 and s % 8 not in (0, 3, 6): continue
                iv = [0, 0, 12, 0, 0, 13, 0, 12, 0, 0, 7, 0, 8, 0, 7, 1][s] + (12 if q in (2, 5) else 0) + (i % 8 >= 4) * 12 * (q == 4); n.append((r + 24 + iv, .75 if iv % 12 or s % 8 == 0 else .42, i * bar + s * s16, s16 * (.8 if q != 3 else 2.2)))
        one = [(0, 74, 3), (3, 75, 1), (4, 74, 2), (6, 72, 2), (8, 70, 3), (11, 72, 1), (12, 72, 4), (16, 70, 3), (19, 69, 1), (20, 70, 2), (22, 74, 2), (24, 75, 4), (28, 73, 4)]
        two = [(0, 79, 3), (3, 77, 1), (4, 74, 4), (8, 75, 3), (11, 74, 1), (12, 74, 2), (14, 72, 2), (16, 72, 3), (19, 74, 1), (20, 74, 4), (24, 75, 2), (26, 74, 2), (28, 73, 4)]
        low = [(0, 62, 6), (6, 63, 2), (8, 62, 8), (16, 63, 4), (20, 65, 2), (22, 63, 2), (24, 62, 8)]
        for at, tn, v in ((I + 8, one, .8), (I + 16, low, .6), (I + 32, two, .9)):
            for t, k, l in tn: m += [(k, v, at * bar + t * b, l * b * .96), (k - 12, v * .94, at * bar + t * b, l * b * .96)]
        return play('string', bd(n), d, 12) * .85 + play('horn', bd(m), d, 8) * .8 + play('bow', bd([(k - 12, .9, t, l) for k, v, t, l in m]), d, 8) * .9
    loop('siege_lead', lead, RL, (HighpassFilter(180),), .32, .8, -22, intro=RJ, shape=vol)

def choir():
    """Raids. Intro of bells and low voices (once), the hymn, a long climb to a beat of silence, the drop at half time, a
    quiet stretch that rises again, the same tune at full drive, a bare stretch for the choir, and a solemn march that thins out into the hymn.
    One drop only (Frost)."""
    b = 60 / 88; s16 = b / 4; bar = 4 * b; I, N = 4, 48; L = N * bar; J = I * bar  # 88 bpm, D minor with a raised leading note
    H = [38, 38, 34, 33, 38, 31, 34, 33]; prog = [38, 38, 34, 33] + H + [31, 33, 34, 36, 38, 38, 33, 33] + [38, 38, 34, 33, 38, 38, 39, 33] + [31, 34, 33, 33] + [38, 38, 34, 33, 38, 38, 39, 33] + [38, 36, 34, 33] + [38, 39, 34, 33, 38, 39, 31, 33]
    # part of every bar: 0 intro, 1 hymn, 2 climb, 3 drop, 7 the drop at full drive, 4 bare, 5 the quiet stretch, 6 the march out
    part = [0] * 4 + [1] * 8 + [2] * 8 + [3] * 8 + [5] * 4 + [7] * 8 + [4] * 4 + [6] * 8; third = {38: 3, 34: 4, 33: 4, 31: 3, 41: 4, 36: 4, 39: 4}
    first = {p: part.index(p) for p in range(8)}; size = {p: part.count(p) for p in range(8)}; order = bars(I, N)
    up = lambda i: (i - first[part[i]] + 1) / size[part[i]]  # how far a climb has come
    last = lambda i: part[i] == 2 and up(i) == 1  # the last bar of the long one: everything stops on the fourth beat
    tune = [(0, 65, 1), (1, 64, 1), (2, 65, 1), (3, 62, 1), (4, 64, 1), (5, 61, 1), (6, 62, 2), (8, 65, 1.5), (9.5, 67, .5), (10, 69, 2), (12, 69, 1), (13, 67, 1), (14, 64, 2)]
    tune2 = [(0, 69, 2), (2, 72, 1), (3, 70, 1), (4, 69, 3), (7, 67, 1), (8, 70, 2), (10, 69, 1), (11, 67, 1), (12, 69, 2), (14, 73, 2)]
    tune3 = [(0, 74, 3), (3, 72, 1), (4, 74, 2), (6, 77, 2), (8, 74, 3), (11, 72, 1), (12, 73, 4), (16, 74, 3), (19, 76, 1), (20, 77, 4), (24, 75, 4), (28, 73, 4)]
    tune4 = [(0, 74, 3), (3, 75, 1), (4, 75, 4), (8, 74, 2), (10, 70, 2), (12, 73, 4), (16, 74, 3), (19, 77, 1), (20, 75, 4), (24, 74, 2), (26, 70, 2), (28, 69, 2), (30, 73, 2)]  # stays dark: no F or C major
    slow = [{0: 1.12, 2: 1.1 - .24 * up(i), 7: .93, 4: 1.12, 5: 1.16 - .22 * up(i), 6: [1.04, 1.02, 1.02, 1.02, 1.04, 1.07, 1.12, 1.18][(i - first[6]) % 8], 1: [1.1, 1.06, 1.03, 1, 1, 1, 1, 1][(i - first[1]) % 8]}.get(q, 1) for i, q in enumerate(part)]
    wt, RJ, RL = tempo(I, N, bar, slow); add = lambda buf, x, at, g=1., pan=0.: put(buf, x, wt(at), g, pan); bd = lambda n: [(k, v, wt(t), wt(t + l) - wt(t)) for k, v, t, l in body(n, J, L)]
    def hold(i, l): return min(l, 2.9 * b) if last(i) else l
    early = lambda i: part[i] in (0, 4, 7) or first[1] <= i < first[1] + 4  # low strings here, voices only from the second verse on
    def points(i):  # climbs swell; their last beat drops away, so the drop lands in a hole
        q, k = part[i], i - first[part[i]]
        if q == 3: return [(0, 3.5), (.999, 3.5 if k else 2.5)] if k < 1 else [(0, 2.5), (.999, 2.5)]
        if q == 7: return [(0, 1.5), (.999, 1.5)]
        if q == 6: g = lambda n: -1.5 - max(0, n - 3) * .9; return [(0, g(k)), (.999, g(k + 1))]
        if q == 5: return [(0, -4.5 + 3.5 * (up(i) - .25) ** 1.5), (.999, -4.5 + 3.5 * up(i) ** 1.5 + (1.5 if up(i) == 1 else 0))]
        if q != 2: return [(0, 0), (.999, 0)]
        g0, g1 = 5 * (up(i) - 1 / size[2]) - 7, 5 * up(i) - 7; return [(0, g0), (.735, g1), (.75, -30), (.99, -34), (.999, 3.5)] if last(i) else [(0, g0), (.999, g1)]
    vol = ride(order, bar, points, wt)
    def pad(d):
        o, h, c, w = [], [], [], []
        for i, r in enumerate(prog):
            t, q, at = third[r], part[i], i * bar
            for k, v in [(0, .6), (12, .5), (19, .4), (24 + t, .34)]: o.append((r + k, v, at, hold(i, bar * 1.02)))
            if q == 3 and i == first[3]: h += [(r + k, 1, at, bar * .98) for k in (0, 7, 12, 19, 24)]  # the drop lands on a full brass chord
            elif q in (3, 7): h += [(r, 1, at, bar * .42), (r + 12, .95, at, bar * .42), (r + 7, .8, at, bar * .42), (r, .9, at + 2.5 * b, b * 1.3), (r + 12, .85, at + 2.5 * b, b * 1.3)]
            elif q in (1, 6): h += [(r, .8, at, bar * .55), (r + 12, .65, at, bar * .55)]
            elif q in (2, 5): h += [(r + 12, .35 + .55 * up(i), at + s * b, b * .8) for s in range(3 if last(i) else 4)]
            v = {0: .35, 1: .55, 2: .3 + .6 * up(i), 3: .85, 4: .6, 5: .4 + .5 * up(i), 6: .6, 7: .95}[q]
            for k in ((12, 19) if q == 0 else (12, 19, 24, 24 + t) + ((31, 36) if q == 3 else ())): (w if early(i) else c).append((r + k - (12 if early(i) and k > 12 else 0), v, at, hold(i, bar * .97)))
        return play('pad', bd(o), d, 14) * .55 + play('horn', bd(h), d, 10) * .8 + play('choir', bd(c), d, 16) * 1.4 + play('bow', bd(w), d, 16) * 1.3
    loop('choir_pad', pad, RL, (HighpassFilter(40), Compressor(-18, 2, 25, 200)), .45, .93, -20, intro=RJ, shape=vol)
    def bass(d):
        n, deep = [], []
        for i, r in enumerate(prog):
            q = part[i]; lo = r - (12 if r > 36 else 0); at = i * bar
            if q in (0, 4): n.append((lo, .55, at, bar * .95)); continue
            if q in (2, 5): # the bass thins out on the way up, so the drop has room to land
                if up(i) <= .5: n += [(lo, .6, at + s * b, b * .5) for s in range(4)]
                continue
            if q == 7: n += [(lo + (12 if s in (6, 14) else 0), .98 if s % 4 == 0 else .74, at + s * s16, s16 * .9) for s in range(16) if s not in (3, 11)]; deep += [(lo, 1, at + s * s16, s16 * l) for s, l in ((0, 2.8), (4, 1.7), (6, 1.7), (8, 2.8), (12, 1.7), (14, 1.7))]; continue
            if q == 3: deep += [(lo, 1, at, s16 * 5.5), (lo, .9, at + 7 * s16, s16 * 2.6), (lo, .9, at + 10 * s16, s16 * 3.6)]
            pat = [(0, 5), (6, 1.7), (8, 3), (11, 1.4), (12, 1.6), (14, 1.6)] if q in (1, 6) else [(0, 5.5), (6, 1), (7, 2.6), (10, 3.6), (14, .9), (15, .9)] if i % 2 == 0 else [(0, 5.5), (6, 1), (7, 2.6), (10, 1.6), (12, 1.2), (13, 1.2), (14, 1.8)]
            for s, l in pat: n.append((lo + (7 if s == 11 else 12 if q == 3 and s == 13 else 0), .98 if s == 0 else .8, at + s * s16, s16 * l))
        x = play('bass', bd(n), d, 4) + subs(bd(deep), d)
        for j, i in enumerate(order): # the drop itself: a sine that falls into the ground
            if i in (first[3], first[3] + 4, first[7]): add(x, sweep(3.4, 170, 29, .2) * exp(3.4, 1.2, .003), j * bar, 1.9 if i == first[3] else 1.2)
        return x
    loop('choir_bass', bass, RL, (Distortion(5), Compressor(-18, 3, 6, 110), HighpassFilter(28)), .06, .4, -18, True, intro=RJ, shape=vol)
    def drums(d):
        x = np.zeros((2, int(d * SR))); w = np.zeros_like(x); lo, mid = TAIKO(46, 1.5), TAIKO(70, .9); bell = room(play('bell', [(50, 1, 0, 3), (62, .5, 0, 2.6)], 3.4, 3), .9, .4); big = np.tanh(1.4 * (np.pad(KICK, (0, int(.9 * SR)))[:int(1.2 * SR)] + .8 * TAIKO(40, 1.2)[:int(1.2 * SR)]))
        for j, i in enumerate(order):
            o = j * bar; q = part[i]; tm = prog[i] if prog[i] > 35 else prog[i] + 12; k = i - first[q]
            if q == 0:
                add(x, bell, o, .5); add(w, lo, o, .4)
                if i % 2: add(w, lo, o + 12 * s16, .3)
            elif q in (1, 6): # the march out loses its drums one by one
                z = 1 if q == 1 else [1, 1, 1, 1, .85, .7, .5, .35][k]
                for s, g in [(0, 1), (3, .5), (8, .8), (11, .5)]: add(x, lo, o + s * s16, g * .8 * z); add(w, lo, o + s * s16, g * .3 * z)
                for s, g, p in [(4, .5, -.3), (12, .5, .3)] + ([(5, .25, -.3), (13, .28, .3), (7, .3, .4), (15, .36, .4)] if (k >= 4) == (q == 1) else []): add(x, mid, o + s * s16, g * z, p)
                add(w, TIMP(tm, 2.6), o, .6 * z, -.2)
                if k % 4 == 0: add(x, bell, o, .5); add(w, CRASHLESS(3), o, .24)
            elif q == 5: # a heartbeat that wakes up
                for s, g in [(0, .7), (3, .45)] + ([(8, .6), (11, .4)] if k >= 1 else []): add(x, lo, o + s * s16, g * .8); add(w, lo, o + s * s16, g * .3)
                if k >= 2:
                    for s in range(0 if k == 3 else 8, 16, 1 if k == 3 else 2): add(x, mid, o + s * s16, .16 + .02 * s, -.35 + s * .045)
                if k == 3: add(w, RISE(wt(o + bar) - wt(o)), o, .22)
            elif q == 2: # quarters, then eighths, then sixteenths, then a roll, and nothing on the last beat
                u = up(i); step = 4 if u <= .34 else 2 if u <= .67 else 1
                for s in range(0, 16, step):
                    if last(i) and s >= 12: break
                    add(x, mid, o + s * s16, (.2 + .42 * u) * (1 if s % 4 == 0 else .72), -.35 + s * .045); add(w, GHOST, o + s * s16, .06 + .2 * u, .3 - s * .04)
                    if last(i) and s >= 4: add(x, SNARE, o + (s + .5) * s16, .3)
                for s in ((0, 8) if not last(i) else (0,)): add(w, TIMP(tm, 1.4), o + s * s16, .3 + .4 * u, -.2)
                if k == size[q] - 2: add(w, RISE(wt(o + bar * 1.75) - wt(o)), o, .3)
            elif q == 3: # half time: one huge hit, one huge backbeat, gaps between them
                for s, g in [(0, 1), (7, .7), (10, .8)] + ([(3, .5)] if k % 2 else []): add(x, big, o + s * s16, g * .95); add(w, lo, o + s * s16, g * .25)
                add(x, SNARE, o + 8 * s16, .75); add(w, SNARE, o + 8 * s16, .7); add(w, CLANG, o + 8 * s16, .12)
                for s, g, p in [(5, .3, -.4), (6, .35, -.2), (13, .34, .3), (14, .3, .4), (15, .42, .1)] + ([(2, .3, .4), (11, .34, -.4)] if k >= 4 else []): add(x, mid, o + s * s16, g, p)
                if k == 0: add(w, CRASHLESS(4.5), o, 1.2); add(x, bell, o, .8); add(x, big, o, .8); add(w, big, o, .9); add(w, TIMP(38, 3), o, .9); add(w, SNARE, o, .8)
                elif k % 4 == 0: add(w, CRASHLESS(3), o, .4); add(x, bell, o, .5)
                add(w, TIMP(tm, 2.2), o, .55, -.2)
                if k >= 2: [add(x, mid, o + s * s16, .13 + .05 * (s % 2 == 0), .5 if s % 2 else -.5) for s in range(16)]
                if k == 7: [add(x, mid, o + (8 + t) * s16, .25 + .06 * t, -.4 + t * .1) for t in range(8)]
            elif q == 7: # the same weight, twice as busy
                for s, g in [(0, 1), (3, .6), (6, .7), (8, .9), (11, .6), (14, .7)]: add(x, big, o + s * s16, g * .85); add(w, lo, o + s * s16, g * .3)
                for s in (4, 12): add(x, SNARE, o + s * s16, .7); add(w, SNARE, o + s * s16, .55)
                for s in range(16): add(x, mid, o + s * s16, .2 + .12 * (s % 4 == 2), -.45 + .06 * s)
                add(w, TIMP(tm, 1.6), o, .6, -.2); add(w, TIMP(tm, 1.2), o + 8 * s16, .45, -.2)
                if k in (0, 4): add(w, CRASHLESS(3.5), o, .65); add(x, bell, o, .6)
                if k == 7: [add(x, mid, o + (8 + t) * s16, .3 + .07 * t, -.4 + t * .1) for t in range(8)]
            else:
                add(x, bell, o, .45)
                if k % 2: add(w, lo, o + 8 * s16, .35)
        return x + room(w, .88, .62)
    loop('choir_drums', drums, RL, (Compressor(-14, 2.6, 12, 130),), .1, .7, -18.5, intro=RJ, shape=vol)
    def lead(d):
        c, h, n, w = [], [], [], []
        for start, tn, oc, br in ((I, tune, 0, 0), (I + 4, tune2, 0, 0), (first[3], tune3, 0, 1), (first[7], tune3, 0, 1), (first[4], tune, 0, 0), (first[6], tune4, -12, 0)):
            for t, k, l in tn:
                at = start * bar + t * b; (w if early(start) else c).extend([(k + oc, .85, at, l * b * .97), (k + oc - 12, .72, at, l * b * .97)] + ([(k + 12, .4, at, l * b * .97)] if br and k < 77 and not early(start) else []))
                if br: h += [(k - 12, .9, at, l * b * .97), (k, .65, at, l * b * .97)]
        for i, r in enumerate(prog):
            q = part[i]; at = i * bar
            if q in (2, 5): # strings climb a step with every bar
                k = i - first[q]; st = [0, 2, 3, 5, 7, 8, 11, 12][k if q == 2 else k + 4]
                for s in range(6 if last(i) else 8): c += [(62 + st, .35 + .5 * up(i), at, hold(i, bar * .96))] if s == 0 else []; n += [(62 + st + (12 if s % 2 else 0), .4 + .4 * up(i), at + s * b / 2, b * .4)]
            elif q not in (0, 4):
                for s in range(12): n.append((r + (36 if q == 7 else 24) + [0, 7, 12, 12 + third[r], 12, 7][s % 6], .6 if s % 3 == 0 else .38, at + s * b / 3, b / 3 * .85))
        return play('choir', bd(c), d, 14) * 1.5 + play('bow', bd(w), d, 14) * 1.5 + play('horn', bd(h), d, 8) * .8 + play('string', bd(n), d, 12) * .55
    loop('choir_lead', lead, RL, (HighpassFilter(130),), .42, .9, -21, intro=RJ, shape=vol)

def pulse():
    """Regular waves. Lower and slower than before, and the bright chords are gone. Drive, a stripped stretch, drive with the tune, a dark turn."""
    b = 60 / 90; s16 = b / 4; bar = 4 * b; N = 32; L = N * bar  # 90 bpm, 32 bars, D minor leaning on E flat
    prog = [38, 38, 38, 38, 34, 34, 33, 33] + [38, 38, 39, 39, 38, 38, 31, 31] + [38, 38, 34, 34, 31, 31, 33, 33] + [39, 39, 38, 38, 34, 31, 33, 33]
    third = {38: 3, 34: 4, 33: 4, 39: 4, 31: 3}; thin = lambda i: 8 <= i % N < 16; dark = lambda i: i % N >= 24
    def pad(d):
        n = []
        for i, r in enumerate(prog):
            for k, v in [(0, .3), (12, .5), (19, .4), (24 + (0 if thin(i) else third[r]), .36)]: n.append((r + k, v, i * bar, bar * 1.02))
        x = play('pad', twice(n, L), d, 16); t = np.arange(x.shape[1]) / SR; return x * (1 - .5 * np.exp(-((t % b) / .11)))  # breathes with the kick
    loop('pulse_pad', pad, L, (HighpassFilter(80), HighShelfFilter(3500, -4)), .38, .85, -23)
    def bass(d):
        n = []
        for i, r in enumerate(prog):
            lo = r - (12 if r > 36 else 0)
            for s in ((2, 6, 7, 10, 14) if thin(i) else range(16)):
                if s % 4 == 0: continue
                n.append((lo + (12 if s in (10, 14) and not dark(i) else 1 if s == 15 and i % 4 == 3 else 0), .85 if s % 4 == 2 else .6, i * bar + s * s16, s16 * (.8 if not thin(i) else 1.3)))
        return play('bass', twice(n, L), d, 4)
    loop('pulse_bass', bass, L, (Distortion(3), Compressor(-18, 3, 4, 70), HighpassFilter(34)), .04, .3, -20, True)
    CLAP = peak(sum(np.pad(bp(nz(.25), 700, 3000) * exp(.25, .035 if k == 2 else .007), (int(k * .011 * SR), int((2 - k) * .011 * SR))) for k in range(3)))
    def drums(d):
        x = np.zeros((2, int(d * SR))); w = np.zeros_like(x); low = TAIKO(58, .9)
        for i in range(2 * N + 1):
            o = i * bar; q = i % 8; h = i % N
            for s in ((0, 8, 11) if thin(i) else (0, 4, 8, 12)): add(x, KICK, o + s * s16, .95)
            for s in ((12,) if thin(i) else (4, 12)): add(x, CLAP, o + s * s16, .3); add(w, CLAP, o + s * s16, .24)
            if not thin(i):
                for s in (2, 6, 10, 14): add(x, SHAKE, o + s * s16, .1 * rng.uniform(.85, 1.1), .25 if s % 4 == 2 else -.25)
            for s, f, p in ([(3, 118, -.4), (7, 98, .4), (10, 118, -.3), (13, 86, .3)] if i % 2 else [(6, 98, .4), (11, 118, -.4)]): add(x, TOM(f), o + s * s16, .24, p)
            if dark(i):
                for s in (0, 6, 10): add(x, low, o + s * s16, .4, .1); add(w, low, o + s * s16, .2)
            if q % 4 == 0: add(w, lp(CLANG, 1800), o, .2, -.3)
            if q == 7:
                add(w, RISE(bar), o, .08)
                for j in range(6): add(x, GHOST if j % 2 else TOM(90), o + (10 + j) * s16, .16 + .05 * j)
        return x + room(w, .72, .6)
    loop('pulse_drums', drums, L, (Compressor(-16, 3.2, 6, 90),), .04, .35, -19)
    def lead(d):
        n, m = [], []
        for i, r in enumerate(prog):
            for s in range(16):
                if thin(i) and s % 4 == 3: continue
                iv = [0, 12, 7, 0, 12, 7, 0, 12 + third[r], 0, 12, 7, 0, 13 if i % 4 == 3 else 12, 7, 0, 7][s]; n.append((r + 12 + iv + (0 if dark(i) else 12) * (s % 8 < 4), .66 if s % 3 == 0 else .4, i * bar + s * s16, s16 * .7))
        for at, tn in ((16, [(0, 62, 3), (3, 65, 1), (4, 62, 4), (8, 58, 3), (11, 60, 1), (12, 62, 4), (16, 58, 3), (19, 57, 1), (20, 55, 4), (24, 57, 4), (28, 61, 4)]), (24, [(0, 63, 6), (6, 62, 2), (8, 62, 8), (16, 58, 4), (20, 55, 4), (24, 57, 6), (30, 61, 2)])):
            for t, k, l in tn: m += [(k, .8, at * bar + t * b, l * b * .95), (k - 12, .55, at * bar + t * b, l * b * .95)]
        return play('pluck', twice(n, L), d, 10) * .8 + play('saw', twice(m, L), d, 6) * .55
    loop('pulse_lead', lead, L, (HighpassFilter(120), HighShelfFilter(4000, -3)), .32, .75, -22.5)

def menu():
    """The menus: Iron March at rest. The same chords, string figure and horn call, slower, over a heartbeat in place of the drum kit, with the old menu's bells."""
    b = 60 / 80; L = 64 * b; s16 = b / 4; bar = 4 * b  # 80 bpm, 16 bars, D minor
    prog = [38, 38, 34, 36, 38, 38, 31, 33, 38, 38, 34, 36, 31, 34, 33, 33]; third = {38: 3, 34: 4, 36: 4, 31: 3, 33: 4}
    def pad(d):
        n = []
        for i, r in enumerate(prog):
            for k, v in [(0, .45), (12, .45), (19, .38), (24 + third[r], .34)] + ([(38, .16)] if i % 4 == 2 else []): n.append((r + k, v, i * bar, bar * 1.03))
        x = play('pad', twice(n, L), d, 16); return x + lp(nz(d), 220) * .05
    loop('menu_pad', pad, L, (HighpassFilter(38),), .5, .93, -22)
    def keys(d):
        n, m, c = [], [], []
        for i, r in enumerate(prog):
            if i % 8 < 2: continue
            for s in range(8): iv = [0, 7, 12, 7, 12 + third[r], 12, 7, 12][s]; n.append((r + 24 + iv, .42 if s in (0, 3, 6) else .27, i * bar + s * 2 * s16, s16 * 1.6))
        for t, k, l in [(0, 62, 3), (3, 60, 1), (4, 58, 3), (7, 57, 1), (8, 55, 4), (12, 57, 2), (14, 60, 2)]: m.append((k, .42, (48 + t) * b, l * b)); m.append((k - 12, .3, (48 + t) * b, l * b))
        for t, k, v in [(0, 74, .5), (1.5, 77, .35), (3, 76, .4), (4, 74, .4), (8, 70, .4), (11, 72, .35), (12, 72, .45), (32, 74, .5), (33.5, 81, .4), (35, 77, .4), (36, 74, .4), (40, 74, .45), (41.5, 72, .35), (43, 70, .4), (44, 67, .4), (60, 69, .45), (62, 73, .35)]: c.append((k, v, t * b, 2.6))
        w = np.zeros((2, int(d * SR))); [add(w, lp(CLANG, 1500), (j * 8 + 6) * bar, .05, -.4 if j % 2 else .4) for j in range(4)]
        return play('string', twice(n, L), d, 12) * .5 + play('horn', twice(m, L), d, 6) * .42 + play('bell', twice(c, L), d, 14) * .7 + w
    loop('menu_keys', keys, L, (HighpassFilter(110), HighShelfFilter(3000, -3)), .48, .92, -24.5)
    def drums(d):
        w = np.zeros((2, int(d * SR))); lo = lp(TAIKO(50, 1.3), 500)
        for i in range(33):
            o = i * bar; q = i % 16; add(w, lo, o, .7); add(w, lo, o + 3 * s16, .35)
            if q % 2: add(w, lo, o + 10 * s16, .4)
            if q >= 8: add(w, lp(GHOST, 1400), o + 8 * s16, .14, .2)
            if q % 8 == 7: [add(w, lp(TAIKO(66 + 6 * j, .8), 700), o + (12 + j) * s16, .16 + .05 * j, -.3 + .2 * j) for j in range(4)]
        return room(w, .85, .55)
    loop('menu_drums', drums, L, (Compressor(-20, 2, 15, 160),), 0, .5, -25)

{'menu': menu, 'march': march, 'siege': siege, 'choir': choir, 'pulse': pulse}[sys.argv[2]]()
