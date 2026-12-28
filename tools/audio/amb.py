"""Renders the ambience beds as short stereo loops, one per kind of place. python amb.py <out dir>"""
import sys, os
from sfx import *
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); D, F = 14, 1.5  # seconds of loop, seconds of crossfade
def lf(d, per, ph=0, lo=.4): t = T(d); return lo + (1 - lo) * (.5 + .5 * np.sin(2 * np.pi * t / per + ph))  # slow swell; periods divide the loop
def rumble(d, f, tone=0): return lp(noise(d), f) * lf(d, 7) * 3 + (tone and np.sin(2 * np.pi * tone * T(d)) * .5 * lf(d, 14, 1) + .25 * np.sin(2 * np.pi * tone * 2.003 * T(d)) * lf(d, 7, 2))
def wind(d, lo, hi, per=7): return bp(noise(d), lo, hi, 1) * lf(d, per, 0, .15) + .6 * bp(noise(d), lo * .6, hi * .5, 1) * lf(d, per / 2, 2, .3)
def ticks(d, n, lo, hi, tau=.02): return mix(d, *[(M(.3, R.uniform(lo, hi), tau, 6, .6), R.random() * (d - .4), R.uniform(.03, .16)) for _ in range(n)])
def machine(d, per, f): return mix(d, *[(TK(.4, f, .09), i * per, .5) for i in range(int(d / per))], *[(M(.4, f * 3.7, .05, 10, .6), i * per + per * .5, .14) for i in range(int(d / per))])
BED = {
    'works': lambda d: rumble(d, 160, 50) * .5 + lp(machine(d, 1.75, 62), 700) * .5 + wind(d, 300, 900) * .12 + ticks(d, 10, 700, 1900) * .6,
    'ice': lambda d: wind(d, 500, 2600) * .5 + rumble(d, 110) * .35 + mix(d, *[(G(1.2, R.uniform(900, 2400), .2), R.random() * (d - 1.3), R.uniform(.01, .04)) for _ in range(12)]),
    'core': lambda d: rumble(d, 130, 55) * .5 + TR(lp(BZ(d, 100, 1e6, .15, 90), 500), 1 / 7 * 4, .5) * .16 + wind(d, 200, 700) * .15 + bp(noise(d), 900, 1500) * lf(d, 3.5, 1, .1) * .05,
    'dock': lambda d: wind(d, 160, 800, 14) * .4 + rumble(d, 120, 41) * .5 + ticks(d, 7, 300, 800, .12) * .8,
    'magma': lambda d: lp(noise(d), 240) * lf(d, 3.5) * lf(d, 14, 2) * 2 + rumble(d, 90, 36) * .5 + bp(noise(d), 250, 900) * np.abs(lp(noise(d), 6)) * 60 * .12,
    'void': lambda d: rumble(d, 80, 32) * .5 + sum(np.sin(2 * np.pi * f * T(d) + 3 * np.sin(2 * np.pi * T(d) / 14)) * lf(d, p, q, 0) for f, p, q in ((98, 14, 0), (147, 7, 1), (208, 14, 3))) * .07 + wind(d, 900, 2600, 14) * .1,
    'front': lambda d: rumble(d, 140) * .5 + wind(d, 240, 1100) * .3 + mix(d, *[(lp(BOOM(1.8, R.uniform(38, 56), 420, .25, 2, 0), 380), R.random() * (d - 2), R.uniform(.06, .22)) for _ in range(9)]),
    'hall': lambda d: rumble(d, 100, 49) * .4 + wind(d, 260, 700, 14) * .14 + ticks(d, 4, 500, 1200, .06) * .5,
}
for name, f in BED.items():
    ch = []
    for c in range(2):
        import zlib; globals()['R'] = None; import sfx; sfx.R = np.random.default_rng(zlib.crc32(f'{name}{c}'.encode())); globals()['R'] = sfx.R; x = f(D + F); ch.append(x)
    x = np.stack(ch); m = x.mean(0); x = m * .75 + x * .5; n, k = int(D * SR), int(F * SR); r = np.sin(np.linspace(0, np.pi / 2, k)); y = x[:, :n].copy(); y[:, :k] = y[:, :k] * r + x[:, n:n + k] * r[::-1]
    y = hp(y, 95); y = np.tanh(y * 10 ** ((-25 - rms(y)) / 20) * 1.2) / 1.2; p = int(.1 * SR); y = np.concatenate([y[:, -p:], y, y[:, :p]], 1); sf.write(f'{OUT}/{name}.wav', y.T, SR, subtype='PCM_16'); print(name, round(rms(y), 1), round(np.abs(y).max(), 2))
