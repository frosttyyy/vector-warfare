"""Renders one-shot effects. python sfx.py <out dir>"""
import sys, os
from kit import *
import soundfile as sf
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
def save(name, x, to=.85, stereo=False, air=0):
    x = np.asarray(x); x = fx(x, LowShelfFilter(95, -air), HighShelfFilter(700, air * .9)) if air else x; x = np.vstack([x, x]) if x.ndim == 1 else x; a = np.abs(x).max(0); end = np.nonzero(a > a.max() * .0025)[0][-1] + 1
    x = x[:, :end]; f = min(end, int(.03 * SR)); x[:, -f:] *= np.linspace(1, 0, f); x = peak(x, to); x = x if stereo else x.mean(0, keepdims=True)
    sf.write(f'{OUT}/{name}.wav', x.T, SR, subtype='FLOAT'); print(name, '%.2fs rms %.1f' % (x.shape[1] / SR, rms(x)))
def mix(d, *parts):
    b = np.zeros((2, int(d * SR)))
    for x, at, g in parts: add(b, x, at, g)
    return b
def crackle(d, n, seed):  # falling debris: many tiny struck bits, thinning out
    r = np.random.default_rng(seed); b = np.zeros((2, int(d * SR)))
    for _ in range(n):
        at = d * r.random() ** 2 * .8; add(b, metal(.16, r.uniform(700, 3200), r.uniform(.015, .06), 7, .6, int(r.integers(1e6))), at, r.uniform(.05, .4) * (1 - at / d), r.uniform(-.7, .7))
    return b

for i, (f, s) in enumerate([(62, 1.), (52, 1.12), (70, .94)]):  # field explosions
    d = 1.3; body = lp(nz(d), 1500 / s) * exp(d, .13 * s, .002) + .6 * lp(nz(d), 320) * exp(d, .3 * s, .004)
    x = np.tanh(2.6 * (sweep(d, 190 * s, f * .62, .05) * exp(d, .22 * s) + .9 * body + .5 * hp(nz(d), 2500) * exp(d, .012)))
    save(f'boom{i}', room(mix(1.7, (x, 0, 1), (crackle(1.1, 16, i + 3), .07, .5)), .55, .2), air=9)
for i, f in enumerate([40, 34]):  # commanders, siege weapons
    d = 2.6; x = np.tanh(3 * (sweep(d, 150, f, .09) * exp(d, .55) + .8 * lp(nz(d), 900) * exp(d, .22, .004) + .6 * lp(nz(d), 200) * exp(d, .7, .01) + .5 * bp(nz(d), 1500, 7000) * exp(d, .02)))
    save(f'blast{i}', room(mix(3.2, (x, 0, 1), (crackle(2.2, 42, i + 20), .12, .7), (metal(2.2, 140 + i * 25, .6, 24, .7, i + 40), .03, .3)), .82, .3), .9, air=9)
for i in range(3):  # kill: plate torn off
    save(f'kill{i}', mix(.4, (metal(.35, 420 + i * 130, .05, 14, .7, i + 60), 0, .7), (np.tanh(2 * bp(nz(.3), 300, 3400) * exp(.3, .035)), 0, .6), (sweep(.2, 220, 80, .02) * exp(.2, .04), 0, .7)), .7)
for i in range(2):  # rail weapons: coil charge, crack, ringing barrel
    d = .8; c = np.tanh(3 * (hp(nz(d), 1400) * exp(d, .018) + sweep(d, 2600 - i * 500, 90, .03) * exp(d, .06) + .8 * sweep(d, 150, 46, .04) * exp(d, .13)))
    save(f'rail{i}', room(mix(1.2, (c, 0, 1), (metal(.8, 880 + i * 140, .16, 14, .8, i + 80), .004, .4)), .5, .2), .8)
for i in range(2):  # slug weapons
    save(f'shot{i}', room(np.tanh(2.8 * (bp(nz(.5), 250, 5200) * exp(.5, .035) + sweep(.5, 210, 58, .025) * exp(.5, .08) + .4 * hp(nz(.5), 5000) * exp(.5, .006))) * (1 + .1 * i), .35, .14), .8)
for i in range(2):  # Hull hit
    save(f'hurt{i}', mix(.6, (metal(.55, 180 + i * 34, .11, 18, .8, i + 90), 0, .7), (np.tanh(2 * sweep(.4, 170, 50, .03) * exp(.4, .1)), 0, .9), (bp(nz(.3), 500, 2600) * exp(.3, .03), 0, .4)), .85)
for i in range(2): save(f'clank{i}', room(mix(.7, (metal(.6, 520 + i * 160, .12, 16, .7, i + 100), 0, .8), (metal(.4, 940 + i * 90, .05, 10, .6, i + 110), .07, .5)), .3, .12), .7)
d = 1.5; save('grav', room(np.tanh(1.8 * (sweep(d, 120, 29, .28) * exp(d, .5, .02) + .5 * bp(nz(d), 70, 420) * exp(d, .4, .06) + .16 * play('horn', [(33, .8, 0, .7)], d, 2)[0])), .8, .3), .85)
def tones(v, notes, d, size=.75, wet=.35): return room(play(v, notes, d, 10), size, wet)
h = play('horn', [(38, 1, 0, .85), (50, .9, 0, .85), (39, 1, 1., 1.), (51, .9, 1., 1.), (45, .6, 1., 1.)], 3.4, 8); save('siren', room(h + mix(3.4, (metal(1.4, 150, .5, 24, .7, 7), 0, .2), (metal(1.4, 160, .5, 24, .7, 8), 1, .2)), .9, .4), .75, True)
save('evolve', tones('bell', [(62, .5, 0, 2), (69, .5, .1, 2), (74, .6, .2, 2), (77, .6, .3, 2), (81, .7, .4, 2.4)], 3) + .55 * tones('horn', [(38, .9, .34, 1.1), (50, .8, .34, 1.1), (57, .7, .34, 1.1), (62, .6, .34, 1.1)], 3) + mix(3, (np.tanh(2 * sweep(1.2, 120, 40, .06) * exp(1.2, .3)), .34, .35)), .75, True)
save('level', tones('bell', [(69, .5, 0, .8), (74, .55, .07, .8), (81, .6, .14, 1.2)], 1.7, .6, .28), .5, True)
save('win', tones('horn', [(38, .8, 0, 2), (50, .7, 0, 2), (57, .6, 0, 2), (62, .6, .3, 1.7), (65, .55, .6, 1.4), (69, .6, .9, 1.4)], 3.8, .85, .4) + tones('bell', [(74, .5, .3, 2), (77, .5, .6, 2), (81, .6, .9, 2), (86, .4, 1.2, 2)], 3.8), .7, True)
save('death', tones('horn', [(38, .9, 0, 1.4), (39, .7, 0, 1.4), (33, .8, 1., 1.6), (26, .9, 1., 1.6)], 3.8, .9, .45) + mix(3.8, (np.tanh(2 * sweep(2, 110, 28, .3) * exp(2, .6)), 0, .5), (metal(2, 95, .8, 24, .7, 77), 0, .3)), .8, True, 5)
d = 1.4; t = T(d); save('drive', room(np.tanh(2.4 * (np.sin(2 * np.pi * np.cumsum(50 + 190 * (t / d) ** 2) / SR) * np.minimum(1, t / .05) * np.exp(-np.maximum(0, t - .9) / .12) * .6 + bp(nz(d), 400, 4200) * (t / d) ** 1.5 * np.exp(-np.maximum(0, t - 1) / .06) * .35 + sweep(d, 180, 48, .04) * exp(d, .16))), .6, .22), .75)
for i, k in enumerate([50, 45]): save(f'toll{i}', room(mix(3, (play('bell', [(k, 1, 0, 2.6), (k + 12, .5, 0, 2)], 3, 3), 0, 1), (metal(2.4, 131 * 2 ** ((k - 50) / 12) * 2.1, .7, 12, .6, i + 120), 0, .22), (sweep(1, 120, 52, .04) * exp(1, .15), 0, .4)), .85, .35), .75)
save('crate', room(mix(1.1, (metal(.8, 210, .13, 20, .7, 131), 0, .8), (metal(.5, 760, .07, 12, .6, 132), .11, .5), (bp(nz(.6), 700, 5000) * exp(.6, .16, .05), .1, .3)), .5, .2), .75)
save('reveal', tones('bell', [(62, .6, 0, 2), (69, .6, 0, 2), (74, .6, .06, 2), (78, .6, .12, 2), (86, .4, .2, 2)], 2.8, .8, .35) + mix(2.8, (np.tanh(2.2 * sweep(1.4, 130, 38, .06) * exp(1.4, .32)), 0, .4), (hp(nz(1.4), 3000) * exp(1.4, .25), 0, .06)), .75, True)
