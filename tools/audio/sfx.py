"""Renders every one-shot effect in the game. python sfx.py <out dir> [part of parts] | list
One recipe per producer: a weapon, an enemy attack, a pickup, a button. Every recipe takes a take number, so no cue has fewer than two versions.
Detail follows importance: a button is one or two layers, a starting weapon two or three, a siege weapon five or more.
Guns are gunshots (GUN), explosions are explosions (XP), blades are blades (SWORD). No glassy pings, bright clicks or ringing scrap in a blast: they read as chimes and firecrackers."""
import sys, os, json, zlib
from kit import *
from scipy.signal import stft, istft, fftconvolve
import soundfile as sf

# ---------------- building blocks (mono arrays) ----------------
R = np.random.default_rng(1)  # reseeded per cue and take
noise = lambda d: R.standard_normal(max(1, int(d * SR)))
def dec(d, tau, atk=.001): t = T(d); return np.minimum(1, t / atk) * np.exp(-t / tau)
def S(d, f0, f1, tau, fall, atk=.001): return sweep(d, f0, f1, tau) * dec(d, fall, atk)  # falling or rising sine
def N(d, lo, hi, fall, atk=.001): return bp(noise(d), lo, hi) * dec(d, fall, atk)  # noise burst
def W(d, f0, f1, width=.5, shape='hump', at=.4):  # air: a noise band that travels from f0 to f1
    x = noise(d + .1); f, t, z = stft(x, SR, nperseg=1024); c = np.log2(f0) + (np.log2(f1) - np.log2(f0)) * np.clip(t / d, 0, 1)
    z *= np.exp(-((np.log2(np.maximum(f, 20))[:, None] - c[None]) ** 2) / (2 * width ** 2)); y = istft(z, SR, nperseg=1024)[1][:int(d * SR)]; u = T(d)[:len(y)] / d
    e = {'hump': np.where(u < at, (u / at) ** 1.5, ((1 - u) / (1 - at)) ** 1.6), 'rise': u ** 2.5 * np.minimum(1, (1 - u) / .03), 'fall': np.minimum(1, u / .01) * (1 - u) ** 2.4}[shape]
    return y * e / (y.std() * 2.5 + 1e-9)
def M(d, base, tau, n=16, bright=.7): return metal(d, base, tau, n, bright, int(R.integers(1e6)))  # struck metal
def G(d, f, tau):  # glass, ice
    t = T(d); return sum(np.sin(2 * np.pi * f * k * t) * a * np.exp(-t * (1 + i * .8) / tau) for i, (k, a) in enumerate([(1, 1), (2.32, .5), (4.25, .3), (6.63, .16)]) if f * k < SR * .45) * np.minimum(1, t / .0008)
def FM(d, f, ratio, idx, fall, f1=None, itau=None, atk=.001):  # energy: FM tone whose edge fades
    t = T(d); fr = f if f1 is None else f1 + (f - f1) * np.exp(-t / (d * .3)); ph = 2 * np.pi * np.cumsum(np.broadcast_to(fr, t.shape)) / SR
    return np.sin(ph + idx * np.exp(-t / (itau or fall)) * np.sin(ph * ratio)) * dec(d, fall, atk)
def BZ(d, f, fall, rough=.6, lo=900, atk=.002):  # electric arc: ragged buzz
    n = int(d * SR); t = T(d); hold = np.repeat(R.uniform(1 - rough, 1, n // 160 + 1), 160)[:n]; jit = np.repeat(R.uniform(.9, 1.12, n // 700 + 1), 700)[:n]
    ph = np.cumsum(f * jit) / SR; return hp(np.sign(np.sin(2 * np.pi * ph)) * hold * .5 + ((ph % 1) - .5) * hold, lo) * dec(d, fall, atk)
def SP(d, n, lo=2500, hi=9000, fall=.4):  # crackle of fire and current: soft grains of different sizes, nothing above 4 kHz (bright clicks read as firecrackers)
    x = np.zeros(int(d * SR) + 2400)
    for _ in range(max(3, n // 3)):
        at = d * R.random() ** 1.6 * .9; g = noise(.03) * dec(.03, R.uniform(.0015, .007), .0008) * R.uniform(.15, 1) ** 2 * np.exp(-at / (d * fall)); i = int(at * SR); x[i:i + len(g)] += g
    return bp(x, 350, min(hi, 3800))[:int(d * SR)] * .9
    x = np.zeros(int(d * SR)); at = (d * R.random(n) ** 1.7 * .92 * SR).astype(int); x[at] = R.uniform(-1, 1, n) * np.exp(-at / SR / (d * fall)); return bp(x, lo, hi) * 9
def DB(d, n, lo=500, hi=3000):  # debris: a soft patter of dirt under the blast. Few loud lumps sounded like the explosion was shaking
    x = np.zeros(int(d * SR) + 9600)
    for _ in range(n * 3):
        at = d * (.08 + .8 * R.random() ** 1.4); c = R.uniform(140, 900); g = bp(noise(.12), c * .6, c * 2) * dec(.12, R.uniform(.01, .03), .003) * R.uniform(.25, .7) * (1 - at / d) ** 1.5; i = int(at * SR); x[i:i + len(g)] += g * .55
    return x[:int(d * SR)]
def TN(d, f, fall, harm=(1, .3, .12), atk=.004): t = T(d); return sum(np.sin(2 * np.pi * f * (i + 1) * t) * a * np.exp(-t * i * .8 / fall) for i, a in enumerate(harm)) * dec(d, fall, atk)  # plain note
def BR(d, f, fall, cut=1800, atk=.02): t = T(d); return lp(sum(((f * k * t) % 1) - .5 for k in (1, 1.006, .994)) / 1.5, cut) * dec(d, fall, atk) * np.minimum(1, (d - t) / .04)  # brass-like note
def TK(d, f, fall=.18): return np.tanh(1.6 * (S(d, f * 2.1, f, .03, fall) + .22 * N(d, 300, 2400, .018)))  # drum skin
def TI(d, f, fall=.5): t = T(d); return sum(np.sin(2 * np.pi * f * k * (1 + .06 * np.exp(-t / .03)) * t) * a * np.exp(-t * (1 + i * .5) / fall) for i, (k, a) in enumerate([(1, 1), (1.5, .55), (1.98, .4), (2.44, .25), (2.9, .15)])) * np.minimum(1, t / .002) + .2 * N(d, 200, 1800, .02)  # kettledrum
def DR(x, k): return np.tanh(k * x)
def TR(x, f, depth=.7): t = np.arange(len(x)) / SR; return x * (1 - depth * .5 * (1 + np.sin(2 * np.pi * f * t)))  # tremolo
def REV(x): return x[::-1].copy()
def mix(d, *parts):
    b = np.zeros(int(d * SR))
    for x, at, g in parts: i = int(at * SR); m = min(len(x), len(b) - i); b[i:i + m] += x[:m] * g
    return b
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def notes(d, seq, fall, voice=TN, **k): return mix(d, *[(voice(d - at, hz(n), fall, **k), at, g) for n, at, g in seq])

def BOOM(d, deep=60, body=1500, ring=.14, k=2.6, grit=.5): return DR(S(d, deep * 3, deep, .05, ring * 1.7) + .9 * lp(noise(d), body) * dec(d, ring, .002) + .6 * lp(noise(d), 300) * dec(d, ring * 2.2, .004) + grit * hp(noise(d), 2500) * dec(d, .012), k)

# guns, blasts, blades: built from how the real thing behaves
def FC(d, f0, f1, tau, fall, atk=.0006):  # noise that gets duller as it fades, which is what makes a bang sound like a bang
    x = noise(d + .05); f, t, z = stft(x, SR, nperseg=512, noverlap=384); c = f1 + (f0 - f1) * np.exp(-t / tau); z *= 1 / (1 + (f[:, None] / c[None]) ** 3); y = istft(z, SR, nperseg=512, noverlap=384)[1][:int(d * SR)]; return y * dec(len(y) / SR + 1e-9, fall, atk)[:len(y)]
def ROLL(d, fall, cut=380):  # the rumble that rolls on behind a blast: long, low and smooth
    n = int(d * SR); m = max(3, int(d * 3.5)); k = np.interp(np.arange(n), np.linspace(0, n, m), R.uniform(.72, 1, m)); return lp(noise(d), cut)[:n] * k * dec(d, fall, .05)
def XP(d, z=1., crack=.5, tail=1.):  # explosion. z: .3 pop, 1 grenade, 2 artillery, 3 building
    return DR(crack * hp(noise(d), 900) * dec(d, .004) + 1.5 * FC(d, 6500 / z ** .4, 170 / z ** .3, .035 * z ** .6, .085 * z ** .8) + 2.2 * lp(noise(d), 230 / z ** .3) * dec(d, .17 * z ** .7, .005) + 1.25 * S(d, 125 / z ** .3, 38 / z ** .2, .045, .19 * z ** .6), 1.9) + .75 * tail * ROLL(d, .3 * z ** .7)
def GUN(d, z=1., crack=.7, tail=1.):  # gunshot. z: .4 light carbine, 1 battle rifle, 1.6 shotgun, 2.5 field gun
    return DR(crack * hp(noise(d), 1800) * dec(d, .0022) + 1.7 * FC(d, 8500 / z ** .3, 420 / z ** .3, .011 * z, .024 * z ** .8) + 1.1 * S(d, 210 / z ** .4, 72 / z ** .3, .014, .03 * z ** .8) + 1.3 * lp(noise(d), 420 / z ** .3) * dec(d, .035 * z ** .8, .002), 2.2) + .22 * tail * FC(d, 2600, 320, .09, .09 * z ** .6, .012)
def ACT(d, p=1.):  # a bolt or pump: two dull clacks
    return mix(d, *[(bp(noise(.06), 700 * q * p, 2600 * q * p) * dec(.06, .007) + .5 * bp(noise(.06), 260, 700) * dec(.06, .012), t, g) for q, t, g in ((1, 0, .7), (.75, .085, 1))])
def FIRE(d, fall, atk=.05): n = int(d * SR); k = lp(noise(d), 14)[:n]; k = .55 + .45 * k / (np.abs(k).max() + 1e-9); return (lp(noise(d), 750) * .9 + bp(noise(d), 700, 2200) * .22) * k * dec(d, fall, atk) + .5 * SP(d, int(40 * d), fall=.6) * dec(d, fall * 1.4, atk)  # flames: a low roar that flutters
def THUD(d, f=62, z=1.): return DR(1.5 * S(d, f * 2.4, f, .012, .085 * z, .0015) + 1.6 * FC(d, 1500, 130, .012, .032 * z, .001) + 1.2 * lp(noise(d), 170) * dec(d, .06 * z, .003), 2) + .25 * lp(noise(d), 500) * dec(d, .11 * z, .03)  # weight hitting the ground: knock, body, dirt
def SWORD(d, f0, f1, at=.42, steel=.35):  # a blade cutting air: a quick narrow rush that peaks as it passes and drops in pitch behind it
    n = int(d * SR); x = noise(d + .1); f, t, z = stft(x, SR, nperseg=512, noverlap=384); u = np.clip(t / d, 0, 1); c = np.where(u < at, np.log2(f0) + (np.log2(f1) - np.log2(f0)) * (u / at) ** 2, np.log2(f1) - 1.3 * (u - at) / (1 - at)); o = np.log2(np.maximum(f, 20))[:, None]
    z = z * (np.exp(-((o - c) ** 2) / (2 * .27 ** 2)) + .45 * np.exp(-((o - c + 1.1) ** 2) / (2 * .3 ** 2)) + .22 * steel * np.exp(-((o - c - .9) ** 2) / (2 * .16 ** 2))); y = istft(z, SR, nperseg=512, noverlap=384)[1][:n]; v = T(d)[:len(y)] / d
    e = np.where(v < at, np.exp(-((v - at) / (.42 * at)) ** 2), np.exp(-(v - at) / (.3 * (1 - at)))) * np.minimum(1, (1 - v) / .08); y = y * e; return y / (np.abs(y).max() + 1e-9)
def TCK(p=1., deep=1.):  # a clock tick: a tiny catch, then a dry snap in a case. Dense short noise only: a few fading sines below 1.5 kHz sound like water drops
    d = .11; t = T(d); fs = R.uniform(1700, 7200, 26) * p
    plate = sum(np.sin(2 * np.pi * f * t + R.uniform(0, 6.28)) * np.exp(-t / R.uniform(.0012, .0034)) for f in fs) / 6; snap = hp(noise(d), 1800) * dec(d, .0011, .0001); case = bp(noise(d), 520 * p, 1700 * p) * dec(d, .0055, .0004)
    k = 1.3 * snap + plate; return mix(d, (k, 0, .25), (k, .019, 1), (case, .019, 1.1 * deep))
def SWISH(d, at=.42, lo=700, hi=5200):  # a thin blade: wide, even air with one clean pass. A narrow band wobbles, and that reads as bubbling
    n = int(d * SR); u = np.arange(n) / n; e = np.where(u < at, np.exp(-((u - at) / (.42 * at)) ** 2), np.exp(-(u - at) / (.2 * (1 - at)))) * np.minimum(1, (1 - u) / .1); w = np.clip(e, 0, 1) ** 1.6
    return bp(noise(d), lo * .6, hi * .35, 1) * e * (1 - .6 * w) * 1.1 + bp(noise(d), lo * 1.8, hi, 1) * e * w * 1.3
def TAPE(d, f): t = T(d); q = 2 * np.pi * np.cumsum(f * np.maximum(0, 1 - t / d) ** 1.4) / SR; return lp(np.tanh(2 * (np.sin(q) + .6 * np.sin(1.5 * q) + .5 * np.sin(2.01 * q))), 1300) * np.minimum(1, t / .02) * np.minimum(1, (d - t) / .1)  # a chord on a tape that is being stopped
def SLASH(d, p=1., z=1.):  # a sword stroke: heavy air underneath, a fast hiss that snaps past, and a short scrape of steel
    n = int(d * SR); at = .4 * d; t = T(d); sh = np.where(t < at, np.exp(-((t - at) / (.2 * d)) ** 2), np.exp(-(t - at) / (.13 * d))); u = SWORD(d, 420 * p / z, 2300 * p / z ** .5, .4, 0); air = lp(noise(d), 480 / z ** .5) * sh * .9
    ring = sum(np.sin(2 * np.pi * f * p / z ** .4 * (1 - .05 * t / d) * t + R.uniform(0, 6)) * a for f, a in ((2130, .5), (3370, .6), (4810, .4), (5930, .25))) * (1 + .7 * lp(noise(d), 900) / .2); ring = ring * np.where(t < at, np.exp(-((t - at) / (.07 * d)) ** 2), np.exp(-(t - at) / (.2 * d))) * .09
    return u + air + ring + .35 * bp(noise(d), 2400, 6500) * np.where(t < at, np.exp(-((t - at) / (.09 * d)) ** 2), np.exp(-(t - at) / (.05 * d)))

# ---------------- the cues ----------------
C = {}  # name: (loudness dB, shortest gap s, takes, room size, wet, recipe(p pitch, v take))
def cue(name, lv, gap, takes, room, wet, f): C[name] = (lv, gap, takes, room, wet, f)
L, MID, HVY, BIG = -30, -26.5, -22.5, -17.5

# -- weapons, starting frames: short, dry, two or three layers --
cue('gauss', L + .5, .05, 4, .25, .08, lambda p, v: mix(.3, (GUN(.28, .42 * p, .8, .7), 0, 1), (ACT(.12, 1.5), .035, .1)))
cue('needlePin', MID, .09, 2, .4, .14, lambda p, v: mix(.6, (GUN(.55, 1.05, .8), 0, 1), (ACT(.2, 1.1 * p), .1, .16)))
cue('helios', HVY + 1, .09, 3, .5, .2, lambda p, v: mix(1, (GUN(.9, 1.5 * p, .8), 0, .9), (GUN(.8, 1.35, .8), .045 + .008 * v, .8), (S(.7, 92 * p, 44, .1, .16), .01, .5)))
cue('ripcord', MID, .1, 2, .4, .14, lambda p, v: mix(.6, (TR(FC(.2, 3800, 900, .1, .12, .02), 66 * p, .9), 0, .8), (GUN(.45, .8 * p, .5), .13, .8), (THUD(.3, 74), .135, .6)))
cue('scatter', MID + 1.5, .08, 3, .45, .15, lambda p, v: mix(.8, (GUN(.75, 1.7 * p, .75, 1.2), 0, 1), (ACT(.25, .9 * p), .3 + v * .012, .2)))
cue('hellfire', HVY, .1, 3, .5, .2, lambda p, v: mix(1.2, (GUN(.8, 2 * p, .6), 0, 1), (FIRE(1.1, .3), .03, .7)))
cue('flakburst', MID + 1, .08, 3, .45, .18, lambda p, v: mix(.9, (XP(.85, .5 * p, .7), 0, 1), (FIRE(.7, .16), .03, .5)))
cue('slug', HVY, .1, 2, .5, .18, lambda p, v: mix(1, (GUN(.95, 2.4 * p, .8, 1.3), 0, 1), (THUD(.5, 56, 1.3), .02, .6)))
cue('satchel', BIG, .12, 2, .65, .25, lambda p, v: mix(2, (XP(1.9, 2 * p, .6), 0, 1), (DB(1.5, 34), .12, .6)))
cue('tri', L + .5, .05, 3, .25, .08, lambda p, v: mix(.36, (GUN(.34, .6 * p, .75, .8), 0, 1)))
cue('triBeacon', MID, .1, 2, .45, .16, lambda p, v: mix(.8, (XP(.75, .5 * p, .7), 0, 1), (BZ(.3, 130 * p, .07, .7, 400), .01, .15)))
cue('prism', MID + 1.5, .07, 3, .45, .18, lambda p, v: mix(.8, (DR(FM(.6, 190 * p, 1.5, 4, .1, 84 * p), 1.6), 0, .6), (FC(.5, 5200, 700, .05, .07), 0, .8), (S(.35, 130, 52, .03, .1), 0, .7)))
cue('raillance', HVY, .08, 3, .5, .2, lambda p, v: mix(1, (GUN(.9, 1.45 * p, .8), 0, 1), (TR(BR(.7, 62 * p, .18, 700, .004), 31), .01, .35)))
cue('zap', L, .05, 4, .3, .12, lambda p, v: mix(.3, (BZ(.24, 170 * p, .04, .8, 420), 0, .6), (FC(.1, 5000, 900, .01, .012), 0, .7)))
cue('sunSet', HVY + 1, .08, 3, .6, .24, lambda p, v: mix(1.7, (XP(1.3, 1.1 * p, .4), 0, 1), (FIRE(1.6, .45), .03, .9)))
cue('sunBreak', BIG, .12, 2, .85, .32, lambda p, v: mix(2.8, (REV(FC(.26, 3000, 260, .1, .1)), 0, .5), (XP(2.4, 2.5 * p, .5, 1.3), .25, 1), (FIRE(2.4, .7), .3, .9), (DB(1.8, 34), .4, .5)))
cue('orbit', L - 1, .09, 3, .2, .08, lambda p, v: mix(.22, (BZ(.2, 95 * p, .05, .4, 160), 0, .5), (N(.12, 700, 3000, .014), 0, .7)))
cue('droneZap', L - 1, .06, 3, .15, .06, lambda p, v: mix(.18, (BZ(.15, 190 * p, .03, .7, 450), 0, .6), (FC(.1, 4200, 800, .01, .012), 0, .6)))
cue('droneNova', HVY, .3, 2, .6, .24, lambda p, v: mix(1.3, (XP(1.1, .9 * p, .5), .02, 1), (BZ(.9, 88 * p, .2, .8, 220), .02, .4)))
cue('pylon', MID, .15, 2, .4, .14, lambda p, v: mix(.7, (THUD(.45, 70 * p), 0, 1), (ACT(.2, .7), .02, .35), (BZ(.5, 82 * p, .16, .5, 200), .08, .3)))
cue('tesla', L + 1, .09, 4, .3, .12, lambda p, v: mix(.4, (BZ(.36, (92 + 18 * v) * p, .08, .85, 300), 0, .7), (FC(.12, 4500, 900, .01, .014), 0, .5)))
cue('singularity', MID, .1, 2, .6, .24, lambda p, v: mix(1, (S(.9, 210 * p, 52 * p, .25, .28, .03), 0, .9), (W(.8, 1400, 180, .5, 'fall'), 0, .35), (TR(FM(.8, 96 * p, 1.5, 3, .3), 13), .03, .3)))
cue('sinkhole', HVY, .1, 3, .6, .22, lambda p, v: mix(1.2, (W(.18, 160, 1400, .7, 'rise'), 0, .5), (XP(1, 1.2 * p, .2), .17, 1), (TR(S(.7, 90 * p, 34, .2, .2), 17), .2, .5)))
cue('horizon', HVY, .1, 2, .8, .32, lambda p, v: mix(1.8, (S(1.6, 120 * p, 31, .4, .55, .06), 0, 1), (REV(M(.9, 190 * p, .4, 20, .8)), 0, .2), (W(1.5, 2400, 110, .6, 'fall'), .04, .3), (TR(BR(1.4, 55 * p, .5, 700, .1), 7), .05, .35)))
cue('gravitize', HVY - 1, .2, 2, .8, .3, lambda p, v: mix(1.5, (S(1.3, 96 * p, 27, .3, .5, .03), 0, 1), (W(1.2, 160, 900, .5, 'rise'), 0, .3), (TR(FM(1.2, 64 * p, 2.5, 4, .45), 9), .02, .3)))
cue('horizonCol', BIG, .12, 2, .85, .32, lambda p, v: mix(2.8, (W(.3, 90, 1900, .8, 'rise'), 0, .6), (XP(2.4, 2.7 * p, .25, 1.4), .28, 1), (DB(1.8, 30), .45, .5), (TR(S(1.9, 60, 24, .5, .6), 6), .3, .6)))
cue('arcweld', L + 1.5, .06, 3, .25, .1, lambda p, v: mix(.34, (BZ(.3, 118 * p, .06, .8, 340), 0, .7), (FC(.14, 5200, 1100, .02, .02), 0, .6)))
cue('storm', MID + 1.5, .08, 4, .65, .26, lambda p, v: mix(1.3, (FC(.4, 7500, 500, .03, .05), 0, 1), (BZ(.4, 74 * p, .09, .9, 260), .004, .35), (ROLL(1.2, .3, 480), .02, 1.3)))
cue('disc', L, .05, 3, .2, .08, lambda p, v: mix(.26, (TR(W(.25, 1700 * p, 900 * p, .35, 'hump', .2), 38), 0, .9), (N(.1, 1500, 3600, .01), 0, .5)))
cue('saw', L, .06, 4, .2, .07, lambda p, v: mix(.24, (TR(DR(BR(.22, 430 * p, .06, 5200, .004), 2.5), 88), 0, .4), (N(.2, 2600, 8000, .035), 0, .5), (M(.2, 1350 * p, .03, 8), .004, .35)))
cue('grind', L, .08, 3, .2, .07, lambda p, v: mix(.3, (TR(N(.28, 700, 3200, .1, .01), 74 * p), 0, .8), (BR(.26, 120 * p, .09, 1600, .01), 0, .35)))
cue('cryo', L - 1.5, .09, 3, .3, .14, lambda p, v: mix(.34, (W(.33, 3600 * p, 2000 * p, .6, 'hump', .15), 0, .8), (lp(noise(.32), 500) * dec(.32, .1, .02), 0, .4)))
cue('freeze', L + 1.5, .06, 3, .45, .18, lambda p, v: mix(.6, (SP(.45, 60, fall=.8), 0, 1.4), (G(.3, 1250 * p, .035), .03, .12), (THUD(.2, 130), 0, .3)))
cue('shatter', MID, .05, 4, .4, .16, lambda p, v: mix(.7, (N(.25, 1200, 5200, .022), 0, .9), (THUD(.3, 95), 0, .6), (SP(.5, 50), .01, 1), *[(G(.2, R.uniform(900, 2300) * p, R.uniform(.015, .035)), R.random() ** 2 * .2, R.uniform(.05, .14)) for _ in range(5)]))
cue('whiteout', HVY, .25, 2, .75, .28, lambda p, v: mix(1.8, (REV(FC(.26, 4000, 500, .1, .1)), 0, .5), (XP(1.3, 1.3 * p, .3), .25, .9), (W(1.4, 4200, 1300, .8, 'fall'), .26, .6), (SP(1, 70, fall=.6), .3, .7)))
cue('frostburn', L - 2, .2, 2, .3, .14, lambda p, v: mix(.45, (W(.42, 1900, 3300 * p, .5, 'hump', .3), 0, .7), (SP(.4, 24, fall=.8), 0, .7)))
cue('warhead', L + .5, .06, 3, .25, .09, lambda p, v: mix(.34, (GUN(.3, .75 * p, .4, .6), 0, 1), (THUD(.2, 110), 0, .4), (W(.24, 700, 2400, .4, 'hump', .2), .02, .3)))
cue('detonate', MID, .07, 3, .4, .15, lambda p, v: mix(.9, *[(XP(.3, .3 * p, .7, .3), i * .05, .4 + .12 * i) for i in range(3)], (XP(.7, .65, .5), .14, .9)))
cue('battery', MID + 1.5, .1, 3, .45, .18, lambda p, v: mix(1, *[(mix(.6, (TK(.2, 130 * p, .05), 0, .5), (W(.5, 700, 3400, .5, 'hump', .15), .01, .5)), i * .075, .7) for i in range(4)], (BR(.5, 73 * p, .2, 600), .02, .3)))
cue('warBlast', BIG + 1.5, .12, 3, .7, .26, lambda p, v: mix(2.4, (XP(2.2, 2.3 * p, .6, 1.2), 0, 1), (XP(.9, .8, .3), .1, .35), (DB(1.7, 34), .15, .6)))
cue('rodfall', L - 1, .18, 2, .5, .25, lambda p, v: mix(.6, (sweep(.55, 3300 * p, 700 * p, .25) * np.sin(np.pi * np.clip(T(.55) / .55, 0, 1)) ** 1.5, 0, .3), (W(.55, 3600, 900, .3, 'rise'), 0, .4)))
cue('rod', HVY + 1.5, .08, 3, .6, .22, lambda p, v: mix(1.5, (THUD(.8, 52 * p, 1.8), 0, 1), (XP(1.3, 1.1, .6), .004, .7), (M(.5, 98 * p, .07, 10, .5), .004, .25), (DB(1, 18), .08, .6)))
cue('sunrod', BIG + 1, .12, 2, .8, .3, lambda p, v: mix(2.4, (THUD(1, 42 * p, 2.4), 0, 1), (XP(2.1, 2.2, .7, 1.2), .004, .9), (FIRE(1.8, .5), .05, .6), (DB(1.5, 30), .12, .6)))
cue('missile', L + .5, .06, 3, .3, .12, lambda p, v: mix(.5, (TK(.14, 170 * p, .025), 0, .4), (W(.46, 800 * p, 3000 * p, .45, 'hump', .16), 0, .7), (BR(.3, 110 * p, .08, 900), 0, .2)))
cue('hornetHit', L + 2, .06, 4, .4, .14, lambda p, v: mix(.6, (XP(.58, .38 * p, .7, .7), 0, 1)))
cue('hellHit', MID, .06, 4, .45, .17, lambda p, v: mix(.9, (XP(.8, .62 * p, .5), 0, 1), (FIRE(.8, .2), .02, .6)))
cue('nailHit', L + 1.5, .06, 4, .3, .1, lambda p, v: mix(.5, (THUD(.35, 96 * p), 0, .8), (XP(.48, .32 * p, .7, .6), .004, .8)))
cue('bastionA', MID, .1, 3, .45, .16, lambda p, v: mix(.7, (S(.5, 210 * p, 62, .05, .12), 0, .9), (W(.35, 500, 1800, .5, 'hump', .2), 0, .4), (BR(.4, 98 * p, .1, 900, .004), 0, .3)))
cue('bastionB', MID, .1, 3, .5, .2, lambda p, v: mix(.8, (S(.4, 260 * p, 75, .05, .1), 0, .6), (FM(.6, 520 * p, 1.41, 4, .14, 390 * p), .01, .3), (W(.5, 1100, 5200, .5, 'hump', .2), .01, .45)))
cue('overload', MID + 1.5, .1, 2, .55, .2, lambda p, v: mix(1, (XP(.95, .8 * p, .5), 0, 1), (BZ(.7, 96 * p, .16, .8, 240), .01, .35)))
# -- S weapons --
cue('voidShot', HVY - 1, .1, 3, .55, .22, lambda p, v: mix(1, (DR(S(.6, 190 * p, 40, .05, .15) + .5 * N(.6, 200, 1800, .04), 2.8), 0, 1), (TR(FM(.8, 88 * p, 1.5, 4, .22), 21), .02, .4), (M(.4, 300 * p, .06, 12), .003, .3)))
cue('blackwell', HVY - 1.5, .12, 2, .8, .3, lambda p, v: mix(1.7, (S(1.5, 120 * p, 29, .28, .5, .02), 0, 1), (W(1.4, 1300, 90, .6, 'fall'), 0, .35), (TR(BR(1.3, 58 * p, .4, 420, .06), 5.5), .03, .5), (REV(G(.7, 480 * p, .3)), .1, .1)))
cue('voidPop', MID + 1, .1, 3, .6, .24, lambda p, v: mix(1, (W(.14, 140, 1300, .7, 'rise'), 0, .4), (XP(.85, .8 * p, .15), .135, 1), (S(.6, 240 * p, 50, .06, .1), .135, .3)))
cue('abyssCol', BIG, .12, 2, .9, .34, lambda p, v: mix(3, (W(.34, 70, 1500, .8, 'rise'), 0, .6), (XP(2.6, 3 * p, .25, 1.5), .33, 1), (S(2.2, 74 * p, 27, .4, .7), .34, .7), (TR(W(2, 600, 60, .7, 'fall'), 7), .36, .4)))
for i, (a, b) in enumerate([(700, 3000), (2600, 620), (900, 5200)]):  # throw, return, spin
    cue(f'maelstrom{i}', HVY - (1.5 if i < 2 else 0), .1, 2, .5, .2, lambda p, v, i=i, a=a, b=b: mix(.9, (TR(W(.6, a * p, b * p, .4, 'hump', .35), [24, 24, 40][i]), 0, .8), (SWORD(.5, 260 * p, [1500, 1100, 1900][i] * p, .4, .3), 0, .7), (S(.4, 170 * p, 52, .05, .1), 0, .6), (BZ(.5, 150 * p, .1, .8), .03, .25)))
cue('valkCut', L + 1, .06, 4, .3, .1, lambda p, v: mix(.34, (SWORD(.3, 1100 * p, 2600 * p, .3, .5), 0, 1), (N(.06, 900, 3200, .008), .08, .4)))
cue('ballista0', HVY, .09, 3, .55, .22, lambda p, v: mix(1.2, (GUN(1.1, 1.75 * p, .8, 1.2), 0, 1), (TR(BR(.8, 58 * p, .2, 600, .004), 28), .01, .3)))
cue('ballista1', HVY + 1, .09, 2, .65, .25, lambda p, v: mix(1.5, (GUN(1.4, 2.3 * p, .8, 1.3), 0, 1), (THUD(.6, 50, 1.6), .01, .6), (W(1.2, 2200, 260, .6, 'fall'), .03, .25)))
cue('concuss', MID + 1, .1, 3, .5, .2, lambda p, v: mix(1, (XP(.95, .8 * p, .3), 0, 1)))
cue('m84det', HVY + .5, .08, 3, .55, .2, lambda p, v: mix(1.3, (XP(1.25, 1.2 * p, .8), 0, 1), (BZ(.6, 84 * p, .12, .9, 240), .02, .25)))
cue('omegaHit', BIG + .5, .12, 2, .8, .3, lambda p, v: mix(2.5, (REV(FC(.2, 3000, 300, .08, .08)), 0, .4), (XP(2.2, 2.2 * p, .7, 1.3), .19, 1), (THUD(1, 44, 2), .19, .6), (DB(1.6, 28), .32, .5)))
cue('hammer', HVY + .5, .1, 3, .6, .24, lambda p, v: mix(1.3, (GUN(1.2, 3 * p, .5, 1.5), 0, 1), (THUD(.7, 48, 1.8), .005, .6), (ACT(.25, .55), .4 + v * .02, .2)))
cue('mortarHit', BIG + 1, .12, 3, .7, .27, lambda p, v: mix(2.4, (XP(2.1, 2.3 * p, .5, 1.3), 0, 1), (DB(1.8, 40), .1, .8), (FIRE(1.8, .5), .06, .4)))
cue('orbital', HVY - .5, .15, 2, .85, .34, lambda p, v: mix(2, (sweep(1.4, 1700 * p, 320 * p, .7) * np.sin(np.pi * np.clip(T(1.4) / 1.4, 0, 1)), 0, .16), (W(1.7, 6000, 500, .5, 'rise'), 0, .5), (TR(BR(1.7, hz(45), .7, 900, .2), 6), 0, .4), (TN(.12, hz(86), .03), 0, .2), (TN(.12, hz(86), .03), .16, .2)))
cue('orbShell', HVY + 1.5, .08, 4, .65, .25, lambda p, v: mix(1.7, (XP(1.6, 1.6 * p, .6, 1.2), 0, 1), (DB(1.1, 18), .08, .6)))
# -- SS weapons --
cue('solar', HVY - 1.5, .09, 3, .6, .22, lambda p, v: mix(1, (SWORD(.62, 520 * p, 1700 * p, .38, .45), 0, 1), (FIRE(.8, .2), .12, .45), (S(.5, 120 * p, 58, .06, .14), .16, .5)))
cue('voidlance', HVY, .1, 3, .65, .24, lambda p, v: mix(1.2, (W(.08, 300, 2400, .5, 'rise'), 0, .4), (GUN(1, 1.6 * p, .4), .07, .9), (TR(FM(1, 58 * p, 1.5, 5, .26), 34), .075, .45)))
cue('solarFlare', BIG, .12, 2, .85, .32, lambda p, v: mix(3, (W(.3, 200, 2600, .8, 'rise'), 0, .5), (XP(2.6, 2.8 * p, .5, 1.4), .28, 1), *[(BR(2, hz(n), .6, 1100, .02), .3, .12) for n in (38, 45, 50)], (FIRE(2.5, .8), .34, .9)))
cue('cataclysm', HVY, .15, 2, .85, .32, lambda p, v: mix(2, (S(1.6, 60 * p, 150 * p, .5, .7, .05), 0, .6), (BR(1.6, 55 * p, .6, 700, .08) + BR(1.6, 82.4 * p, .6, 700, .08), 0, .35), (FIRE(1.8, .8, .2), 0, .8), (THUD(.8, 50, 1.8), 0, .7)))
cue('starArc', L + 1, .05, 4, .4, .16, lambda p, v: mix(.45, (FC(.4, 5200, 500, .018, .035), 0, 1), (S(.35, 420 * p, 70, .025, .07), 0, .8), (TR(lp(noise(.35), 900), 48 * p, .8) * dec(.35, .06, .002), .01, .5)))
cue('starFall', HVY, .12, 2, .75, .28, lambda p, v: mix(1.4, (W(.75, 110, 1500, .7, 'rise'), 0, .6), (REV(BR(.75, 65 * p, .3, 700)), 0, .5), (THUD(.6, 52, 1.6), .74, .9)))
cue('starCol', BIG + .5, .12, 3, .88, .33, lambda p, v: mix(3.2, (XP(2.9, 3 * p, .5, 1.5), 0, 1), (THUD(1, 38, 2.6), 0, .7), (FIRE(2.6, .8), .08, .6), (DB(2.1, 44), .15, .6)))
# -- SSS weapons --
cue('nullLance', HVY, .1, 4, .7, .26, lambda p, v: mix(1.4, (REV(FC(.1, 3200, 400, .05, .05)), 0, .5), (GUN(1.1, 1.9 * p, .5, 1.2), .09, 1), (TR(FM(1.1, 49 * p, 2.01, 6, .28), 27), .1, .5), (S(1, 90 * p, 32, .1, .25), .09, .5)))
cue('nullWell', HVY - 1, .12, 2, .85, .33, lambda p, v: mix(1.9, (S(1.7, 88 * p, 26, .4, .6, .04), 0, 1), (TR(BR(1.6, 49 * p, .5, 600, .08), 4), 0, .5), (W(1.6, 1200, 70, .6, 'fall'), 0, .4)))
cue('nullMark', MID, .2, 2, .5, .18, lambda p, v: mix(.9, (THUD(.6, 50 * p, 1.7), 0, 1), (THUD(.6, 44 * p, 2), .2, .9), (ROLL(.7, .2, 260), .02, .7)))
cue('nullCol', BIG + .5, .12, 2, .9, .35, lambda p, v: mix(3.5, (W(.4, 60, 2400, .9, 'rise'), 0, .6), (XP(3, 3.4 * p, .5, 1.6), .39, 1), (THUD(1.4, 34, 3.2), .39, .9), *[(BR(2.4, hz(n), .7, 900, .03), .4, .13) for n in (26, 38, 45)], (DB(2.4, 50), .55, .6)))
cue('tear', HVY, .2, 3, .75, .3, lambda p, v: mix(1.7, (W(.42, 90, 700 * p, .7, 'rise'), 0, .7), (FC(1, 3200 * p, 160, .12, .16, .004), .36, 1), (THUD(1, 42, 2.4), .36, .9), (S(1.2, 150 * p, 29, .12, .4), .36, .7), (W(1.2, 700, 90, .5, 'fall'), .4, .5)))
cue('timecast', L + 2.5, .12, 3, .55, .2, lambda p, v: mix(1.1, *[(TCK(.8 + .07 * i, .8), t, .22 + .07 * i) for i, t in enumerate((0, .075, .135, .18, .215))], (THUD(.6, 54 * p, 1.7), .24, 1), (TCK(.62, 2), .24, .8), (TN(.8, hz([45, 43, 47][v]), .22, (1, .35, .5, .12, .16), .003), .24, .35), (SWISH(.7, .12, 260, 2600), .23, .55)))  # the clock is set, then the zone opens (0.24 s after the cast): a low strike and air pushed outward
cue('timetick', L - 1, .12, 3, .25, .07, lambda p, v: TCK(1.05 + (p - 1) * .2, .8))
cue('timetock', L - 1, .12, 3, .25, .07, lambda p, v: TCK(.74 + (p - 1) * .2, 1.5))
cue('timesec', L + 1, .1, 3, .3, .1, lambda p, v: SWISH(.24, .4, 750 * p, 5600 * p))
cue('timemin', MID + 1, .08, 3, .45, .16, lambda p, v: mix(.6, (SLASH(.46, .9 * p, 1.5), 0, 1), (THUD(.3, 70 * p), .2, .35)))
cue('timeraise', MID - 3, .2, 2, .4, .12, lambda p, v: mix(.5, (lp(noise(.36), 320) * np.linspace(0, 1, int(.36 * SR)) ** 2, 0, .8), *[(TCK(.6 + .06 * i, 2), .055 * i, .5 + .07 * i) for i in range(6)]))  # wound up tooth by tooth, 0.35 s like the hand
cue('timefall', MID + 8, .2, 2, .5, .16, lambda p, v: mix(.6, (SWISH(.42, .36, 190 * p, 2300), 0, 1), (SWISH(.34, .42, 700 * p, 4600), .01, .5), (lp(noise(.4), 260) * np.interp(np.arange(int(.4 * SR)) / SR, [0, .14, .2, .4], [0, 1, .3, 0]), 0, .9)))  # the hour hand comes down: the biggest blade of the three
cue('timehour', BIG + 1.5, .12, 2, .85, .3, lambda p, v: mix(2.8, (THUD(1.6, 36 * p, 3.6), 0, 1.3), (XP(2.2, 2.4 * p, .35, 1.4), .003, .75), (DB(1.8, 34), .12, .7)))
cue('timeblast', MID + 1, .1, 3, .7, .26, lambda p, v: mix(1.5, (THUD(.8, 58 * p, 1.7), 0, 1), (XP(1.1, .9, .3), .004, .7), (TN(1.4, hz(38) * [1, 1.0595, .9439][v], .4, (1, .6, .35, .15), .003), 0, .4)))
cue('timenoon', HVY + 1, .16, 2, .85, .32, lambda p, v: mix(3, (TN(2.9, hz([38, 33][v]), .9, (1, .7, .45, .25, .1), .003), 0, .7), (THUD(1, 46 * p, 2.2), 0, .9), (ROLL(1.6, .5, 300), .02, .8)))
cue('timefull', MID, .5, 2, .6, .22, lambda p, v: mix(1.1, *[(TCK(.8 + .05 * i, 1.3), .5 * (1 - (1 - i / 7) ** 1.7), .35 + .08 * i) for i in range(7)], (TCK(.5 * p, 2.5), .56, 1), (THUD(.5, 62, 1.4), .56, .9)))  # ticking runs up, then the lever locks
cue('timebreak', BIG, .4, 2, .9, .34, lambda p, v: mix(3, (THUD(1.8, 34, 3.6), 0, 1.2), (XP(2.6, 2.8 * p, .4, 1.5), .004, .8), (TAPE(1.3, 196 * p), .05, .5), *[(TCK(.8 - .08 * i, 2), t, .75 - .1 * i) for i, t in enumerate((.3, .52, .85, 1.35, 2.1))]))  # the hit comes at once, then time runs down like a stopped tape and the last ticks die
# -- active skills, Siege Cores, class abilities --
cue('skRail', HVY + 1.5, .2, 2, .6, .24, lambda p, v: mix(1.5, (W(.16, 500, 7000, .5, 'rise'), 0, .5), (DR(N(.8, 1200, 12000, .024) + S(.8, 3000 * p, 48, .035, .12) + S(.8, 130, 38, .05, .22), 3.2), .15, 1), (M(1.2, 760 * p, .25, 16, .84), .155, .45)))
cue('skBurst', HVY + 1, .2, 2, .5, .2, lambda p, v: mix(1.2, *[(DR(N(.4, 180, 4600, .04) + S(.4, 190 * p, 50, .03, .1), 2.8), i * .06, .7) for i in range(4)], (M(.3, 360, .04, 10), .42, .2)))
cue('skPrism', HVY, .2, 2, .65, .26, lambda p, v: mix(1.4, *[(G(1, f * p, .2), i * .03, .2) for i, f in enumerate([880, 1320, 1760, 2640])], (DR(S(.5, 2600, 200, .06, .09), 2), 0, .5), (S(.6, 150, 46, .05, .16), 0, .7), (N(.6, 4000, 12000, .1), 0, .3)))
cue('skStorm', HVY + 1, .2, 2, .7, .28, lambda p, v: mix(1.9, *[(mix(.9, (N(.2, 2200, 12000, .012), 0, .9), (BZ(.5, (110 + 30 * i) * p, .1, .9), .004, .4)), i * .085, .8 - i * .1) for i in range(4)], (DR(lp(noise(1.6), 420) * dec(1.6, .4, .01), 2), .03, .6)))
cue('skFrost', HVY + 1, .25, 2, .8, .32, lambda p, v: mix(2, (REV(W(.25, 7000, 1100, .7, 'fall')), 0, .4), (BOOM(.9, 58 * p, 1000, .11, 2, .2), .24, .7), *[(G(1.4, f * p, .32), .25 + i * .04, .17) for i, f in enumerate([1040, 1560, 2080, 3120, 4160])], (SP(1.2, 90, 3000, 11000, .7), .26, .5)))
cue('skGrav', HVY + .5, .2, 2, .85, .32, lambda p, v: mix(1.9, (S(1.7, 130 * p, 26, .35, .6, .02), 0, 1), (REV(BR(.8, 61.7 * p, .4, 900)), 0, .3), (W(1.6, 3000, 110, .6, 'fall'), 0, .4), (TI(1.4, 58 * p, .5), 0, .5)))
cue('skRing', HVY + 1, .2, 2, .6, .22, lambda p, v: mix(1.4, (S(.8, 230 * p, 44, .06, .2), 0, 1), (M(1, 230 * p, .18, 18, .8), 0, .45), (W(1, 400, 4200, .6, 'hump', .2), .01, .55), (BR(1, 73.4, .3, 1500, .01), 0, .35)))
cue('bossNova', BIG - .5, .15, 2, .8, .3, lambda p, v: mix(2.3, (BOOM(1.9, 40 * p, 1200, .22, 3.1), 0, 1), (DR(BR(1.6, 61.7 * p, .45, 1700, .01) + BR(1.6, 65.4 * p, .45, 1700, .01), 2), .003, .35), (W(1.9, 4200, 180, .8, 'fall'), .01, .5)))
cue('skSaw', MID + 1, .2, 2, .4, .15, lambda p, v: mix(.9, (TR(DR(BR(.8, 260 * p, .25, 4600, .03), 2.5), 64), 0, .4), (M(.8, 1150 * p, .15, 12, .85), 0, .5), (TR(W(.8, 1400, 4200, .4, 'hump', .3), 52), 0, .5)))
cue('skSalvo', HVY, .2, 2, .5, .2, lambda p, v: mix(1.3, *[(mix(.5, (TK(.16, 150 * p, .03), 0, .5), (W(.45, 700, 3300, .45, 'hump', .15), 0, .5)), i * .05, .6) for i in range(8)]))
cue('ultArc', HVY, .2, 2, .65, .25, lambda p, v: mix(1.3, (REV(BZ(.12, 200, .05)), 0, .3), *[(BZ(.7, f * p, .16, .85), .11 + i * .04, .35) for i, f in enumerate([140, 210, 290])], (BOOM(.7, 62, 1600, .1), .11, .7), (SP(.9, 50), .14, .5)))
cue('ultStrike', BIG, .2, 2, .85, .32, lambda p, v: mix(2.9, (W(.35, 7000, 700, .5, 'rise'), 0, .5), (BOOM(2.2, 35 * p, 1300, .26, 3.3), .33, 1), (TI(2, 58 * p, .6), .33, .5), (M(2, 140 * p, .5, 24), .335, .3), (DB(1.8, 40, 300, 2600), .45, .7), (W(2, 4200, 200, .8, 'fall'), .34, .5)))
cue('ultBuild', HVY - 1, .3, 2, .7, .28, lambda p, v: mix(1.4, (DR(BR(1.3, 55 * p, 1.2, 1100, .4), 2), 0, .4), (np.sin(2 * np.pi * np.cumsum(90 + 420 * p * (T(1.3) / 1.3) ** 2) / SR) * (T(1.3) / 1.3), 0, .35), (W(1.3, 300, 4000, .5, 'rise'), 0, .5), (M(.4, 260, .05, 10), 0, .4)))
cue('hardline', HVY, .2, 2, .6, .24, lambda p, v: mix(1.3, (M(1, 170 * p, .2, 18, .75), 0, .7), (M(.8, 255 * p, .12, 14), .11, .6), (TK(.5, 70, .16), 0, .8), (TK(.5, 82, .16), .11, .7), (BR(.9, 73.4, .25, 900), .11, .35)))
cue('cascade', BIG, .2, 2, .85, .3, lambda p, v: mix(2.6, *[(BOOM(1.1, (50 + 9 * i) * p, 1700, .12, 2.8), i * .13, .75) for i in range(4)], (BOOM(1.8, 36, 1100, .22, 3.2), .55, 1), (DB(1.6, 44), .5, .7)))
cue('post23', HVY - 2, .2, 2, .45, .17, lambda p, v: mix(.9, (TK(.5, 78 * p, .13), 0, .9), (M(.6, 230 * p, .09, 14), 0, .5), (M(.2, 900 * p, .02, 8), .13, .35), (BR(.6, 110, .15, 1200), .13, .3)))
cue('lane23', HVY + 1, .2, 2, .6, .24, lambda p, v: mix(1.3, (M(.12, 1200, .015, 8), 0, .3), (DR(N(.7, 1500, 12000, .02) + S(.7, 2300 * p, 60, .03, .09) + S(.7, 140, 40, .05, .2), 3), .06, 1), (W(1.1, 5000, 500, .5, 'fall'), .07, .4)))
cue('vent23', MID + 1, .2, 2, .5, .2, lambda p, v: mix(1.2, (W(1.1, 5200, 1500, .7, 'fall'), 0, .7), (M(.3, 340 * p, .05, 12), 0, .5), (BR(.9, 65 * p, .3, 600), 0, .4), (SP(.8, 20, 3000, 9000), .05, .3)))
cue('vshot23', L, .05, 4, .2, .07, lambda p, v: mix(.2, (DR(N(.12, 500, 5200, .012) + S(.12, 200 * p, 80, .02, .03), 2.2), 0, .9), (M(.16, 980 * p, .015, 7), .03, .2)))
cue('barrier23', HVY, .2, 2, .55, .2, lambda p, v: mix(1.2, (TK(.7, 58 * p, .2), 0, 1), (M(1, 128 * p, .2, 20, .72), 0, .7), (M(.5, 310 * p, .06, 12), .09, .5), (lp(noise(.7), 500) * dec(.7, .15, .005), .01, .4)))
cue('black23', MID, .2, 2, .7, .3, lambda p, v: mix(1.2, (W(1, 2600, 160, .6, 'fall'), 0, .7), (REV(S(.4, 60, 320 * p, .2, .2)), 0, .5), (TR(S(.9, 110, 44, .2, .3), 8), .1, .5)))
cue('strike23', HVY + .5, .2, 2, .5, .2, lambda p, v: mix(1, (W(.12, 1500, 8000, .4, 'rise'), 0, .5), (M(.8, 1150 * p, .15, 14, .88), .11, .6), (DR(S(.4, 300 * p, 48, .035, .1) + N(.4, 1200, 8000, .015), 3), .11, .9)))
cue('charge23', MID, .2, 2, .35, .13, lambda p, v: mix(.6, *[(mix(.16, (M(.14, 460 * p * (1 + .07 * i), .02, 9), 0, .6), (N(.04, 1500, 6000, .005), 0, .5)), i * .08, .7) for i in range(4)]))
cue('sentry', MID, .1, 2, .35, .13, lambda p, v: mix(.7, (TK(.3, 120 * p, .06), 0, .7), (M(.3, 420 * p, .04, 12), .003, .5), (BR(.24, 160 * p, .2, 2400, .05), .12, .2), (M(.2, 840 * p, .02, 8), .36, .4)))
cue('vulcanHot', MID, .3, 2, .45, .17, lambda p, v: mix(.9, (np.sin(2 * np.pi * np.cumsum(120 + 500 * p * (T(.6) / .6) ** 1.5) / SR) * np.sin(np.pi * T(.6) / .6) ** .7, 0, .35), (W(.8, 800, 5200, .5, 'hump', .6), 0, .5), (SP(.7, 24), .1, .5)))
cue('tacBuff', L + 1, .3, 2, .4, .16, lambda p, v: mix(.6, (M(.2, 760 * p, .03, 8), 0, .4), (TN(.5, hz(69), .14, (1, .5, .2)), .05, .3), (TN(.45, hz(76), .14, (1, .5, .2)), .12, .3)))
cue('cookoff', HVY, .1, 2, .5, .2, lambda p, v: mix(1.2, *[(DR(N(.2, 500, 6000, .012) + S(.2, 300, 90, .02, .03), 2), R.uniform(0, .3), .4) for _ in range(6)], (BOOM(.9, 58 * p, 1800, .12, 2.8), .03, .9), (W(.9, 3000, 400, .7, 'fall'), .04, .4)))
# -- explosions by producer --
cue('explosion', MID + 1, .06, 4, .5, .2, lambda p, v: mix(1.4, (XP(1.25, [1, .8, 1.25, .9][v], .6), 0, 1), (DB(.9, 14), .07, .5)))
cue('bigBlast', HVY + 1, .09, 3, .65, .24, lambda p, v: mix(2, (XP(1.9, 1.9 * p, .6, 1.2), 0, 1), (DB(1.4, 26), .1, .6)))
cue('shieldPop', MID + 1, .1, 2, .5, .18, lambda p, v: mix(.8, (FC(.5, 5200, 700, .04, .06), 0, .8), (THUD(.4, 88), 0, .8), (FM(.5, 240 * p, 1.41, 4, .09, 90), 0, .3), (G(.3, 820 * p, .04), 0, .12)))
cue('miniDown', BIG - 1, .2, 2, .7, .26, lambda p, v: mix(2.3, (XP(2.2, 2.2 * p, .6, 1.3), 0, 1), (DB(1.8, 30), .14, .6)))
cue('bossDown', BIG + 1.5, .3, 2, .88, .34, lambda p, v: mix(4, (lp(noise(.3), 500) * np.linspace(0, 1, int(.3 * SR)) ** 3, 0, .7), (XP(3.6, 3.8 * p, .7, 1.9), .3, 1), (THUD(1.8, 34, 3.6), .3, 1), (FIRE(3.4, 1.1), .5, .6), (DB(3, 60), .5, .7)))  # one blast after an indrawn breath
cue('raidDown', BIG + 2, .3, 2, .92, .38, lambda p, v: mix(5.2, (lp(noise(.6), 420) * np.linspace(0, 1, int(.6 * SR)) ** 3, 0, .8), (XP(4.5, 5 * p, .7, 2.3), .6, 1), (THUD(2.4, 30, 4.8), .6, 1.1), (S(4, 60, 24, .6, 1.4, .01), .6, .5), (FIRE(4.2, 1.5), .8, .6), (DB(4, 90), .8, .8)))
cue('commanderBlow', BIG, .2, 2, .8, .3, lambda p, v: mix(3, (XP(2.6, 2.7 * p, .6, 1.4), 0, 1), (THUD(1, 44, 2.4), 0, .6), (DB(2.3, 60), .1, .8)))
cue('breakup', MID + 1.5, .08, 3, .5, .2, lambda p, v: mix(1.1, (XP(1, .8 * p, .7), 0, 1), (THUD(.4, 84), 0, .4), (DB(.9, 22), .05, .8)))
cue('tankFire', HVY + 1, .1, 2, .6, .22, lambda p, v: mix(1.9, (XP(1.6, 1.4 * p, .5), 0, 1), (FIRE(1.8, .5), .03, 1)))
cue('tankFrost', HVY, .1, 2, .65, .24, lambda p, v: mix(1.5, (XP(1.1, .9 * p, .4), 0, .9), (W(1.3, 4200, 1500, .7, 'fall'), .01, .6), (SP(1, 70, fall=.5), .03, .9)))
cue('tankShock', HVY, .1, 2, .6, .24, lambda p, v: mix(1.4, (XP(1.2, 1.1 * p, .6), 0, 1), (BZ(1, 70 * p, .25, .9, 200), .01, .35)))
cue('wallbreak', HVY - 1, .1, 3, .5, .2, lambda p, v: mix(1.4, (DR(lp(noise(.9), 900) * dec(.9, .12, .003) + S(.9, 160 * p, 50, .05, .14), 2.4), 0, .9), (DB(1.2, 40, 250, 1700), .04, 1), (N(.8, 1500, 5000, .2, .03), .05, .2)))
cue('slagBurst', HVY - .5, .3, 2, .65, .25, lambda p, v: mix(1.7, (XP(1.4, 1.5 * p, .15), 0, 1), (TR(lp(noise(1.5), 700) * dec(1.5, .45, .05), 15), .05, .6), (FIRE(1.5, .4), .05, .4)))
cue('riftBlast', BIG - 1, .3, 2, .85, .32, lambda p, v: mix(2.5, (W(.3, 120, 2400, .8, 'rise'), 0, .5), (XP(2.1, 2.2 * p, .4, 1.3), .28, 1), (TR(FM(1.8, 60 * p, 2.01, 6, .5), 19), .28, .4)))
# -- enemies and commanders --
cue('shell', L, .15, 3, .35, .14, lambda p, v: mix(.45, (S(.4, 260 * p, 88, .05, .08), 0, .8), (N(.2, 400, 2400, .03), 0, .5), (BR(.25, 130 * p, .06, 900, .003), 0, .25)))
cue('mortarUp', MID, .15, 2, .5, .2, lambda p, v: mix(.9, (TK(.5, 86 * p, .12), 0, .9), (M(.4, 300 * p, .05, 12), 0, .3), (W(.8, 700, 2600, .3, 'hump', .35), .05, .3)))
cue('minelay', L, .15, 3, .3, .12, lambda p, v: mix(.45, (M(.24, 520 * p, .03, 10), 0, .6), (TK(.2, 130 * p, .04), 0, .5), (TN(.1, 1350 * p, .03), .2, .2)))
cue('shellHit', MID, .06, 4, .45, .18, lambda p, v: mix(1, (BOOM(.8, 66 * p, 1200, .09, 2.5), 0, .95), (DB(.7, 12, 250, 1500), .05, .8)))
cue('mineHit', MID, .06, 3, .4, .15, lambda p, v: mix(.8, (N(.1, 2500, 9000, .008), 0, .5), (BOOM(.6, 90 * p, 2400, .06, 2.6), .004, .9), (M(.4, 640 * p, .05, 10), .006, .3)))
cue('charge', L + 1, .2, 3, .4, .16, lambda p, v: mix(.7, (np.sin(2 * np.pi * np.cumsum(90 + 260 * p * (T(.6) / .6) ** 2) / SR) * (T(.6) / .6) ** 1.2, 0, .5), (TR(BR(.6, 98 * p, 2, 1200, .3), 16), 0, .3), (M(.12, 700 * p, .015, 7), .58, .35)))
cue('laserUp', MID - 1, .2, 2, .5, .2, lambda p, v: mix(1, (np.sin(2 * np.pi * np.cumsum(240 + 1300 * p * (T(.85) / .85) ** 2.4) / SR) * (T(.85) / .85) ** 1.5, 0, .28), (BZ(.85, 100 * p, 3, .4, 500, .5), 0, .25), (W(.85, 900, 6000, .4, 'rise'), 0, .4)))
cue('steps', MID, .2, 2, .45, .16, lambda p, v: mix(.9, *[(mix(.5, (TK(.4, 62 * p, .1), 0, .8), (M(.3, 210 * p, .04, 12), 0, .35)), i * .22, .7 + .1 * i) for i in range(3)]))
cue('phaseUp', MID - 1, .2, 2, .65, .26, lambda p, v: mix(1, (REV(FM(.8, 300 * p, 1.41, 5, .3)), 0, .4), (W(.8, 5000, 700, .5, 'rise'), 0, .4), (S(.2, 200, 70, .03, .05), .78, .5)))
cue('enemyLance', HVY - 1, .1, 3, .5, .2, lambda p, v: mix(1, (DR(BZ(.6, 82 * p, .16, .5, 200) * .8 + N(.6, 900, 7000, .05), 2), 0, .7), (S(.6, 700 * p, 50, .06, .12), 0, .7)))
cue('enemyRail', MID, .1, 3, .4, .15, lambda p, v: mix(.7, (DR(N(.4, 1100, 8000, .014) + S(.4, 1500 * p, 100, .03, .05), 2.6), 0, .9), (M(.6, 560 * p, .08, 10), .004, .35)))
cue('blink', MID, .15, 3, .55, .22, lambda p, v: mix(.7, (S(.35, 1900 * p, 160, .06, .1), 0, .4), (W(.5, 4200, 700, .4, 'fall'), 0, .6), (N(.06, 200, 1600, .015), 0, .6)))
cue('swarm', HVY, .5, 2, .75, .3, lambda p, v: mix(2.4, *[(TK(.6, 73 * p, .16), i * .19, .6 + .08 * i) for i in range(5)], (TR(DR(BR(2.2, 146.8, 1.6, 2400, .3) + BR(2.2, 155.6, 1.6, 2400, .3), 2), 26), .1, .35), (W(2.2, 400, 4200, .5, 'hump', .7), 0, .4)))
cue('squad', MID, .5, 2, .5, .2, lambda p, v: mix(1.1, *[(mix(.5, (TK(.4, 98 * p, .09), 0, .6), (BR(.3, hz(43 + v), .1, 1300, .005), 0, .4)), t, .8) for t in (0, .16, .4)]))
cue('arrive', HVY - .5, .4, 2, .8, .3, lambda p, v: mix(1.6, (W(1.2, 5200, 260, .6, 'rise'), 0, .6), (np.sin(2 * np.pi * np.cumsum(620 * p - 480 * p * T(1.2) / 1.2) / SR) * (T(1.2) / 1.2) ** 1.5, 0, .25), (BR(1.2, 49, 2, 700, .6), 0, .4)))
cue('land22', BIG, .4, 2, .8, .3, lambda p, v: mix(2.8, (BOOM(2, 35 * p, 1000, .24, 3.2), 0, 1), (TI(2.2, 55 * p, .7), 0, .5), (M(2, 104 * p, .5, 26, .74), .004, .5), (DB(2, 50, 250, 2000), .1, .8)))
cue('siren', HVY - 1.5, 1.5, 2, .9, .4, lambda p, v: mix(3.4, *[(DR(BR(l, hz(n), 1.1, 2300, .05) + BR(l, hz(n + 12), 1.1, 2300, .05) * .6, 2), t, .5) for n, t, l in [[(38, 0, .95), (39, 1.02, 1.4)], [(38, 0, .95), (44, 1.02, 1.4)]][v]], (TI(1, 73.4, .5), 0, .7), (TI(1.6, 77.8, .7), 1.02, .8), (M(1.4, 150, .5, 24), 0, .15), (W(1, 300, 3000, .6, 'rise'), 0, .2)))
cue('raidHorn', HVY + 1, 1.5, 2, .95, .45, lambda p, v: mix(5.5, *[(DR(BR(l, hz(n), 1.8, 2600, .08) + BR(l, hz(n + 7), 1.8, 2200, .08) * .6 + BR(l, hz(n - 12), 1.8, 1200, .08) * .8, 2.2), t, .5) for n, t, l in [[(38, 0, 1.5), (41, 1.55, 1.2), (39, 2.8, 2.2)], [(38, 0, 1.5), (36, 1.55, 1.2), (32, 2.8, 2.2)]][v]], *[(TI(2, f, .8), t, .9) for f, t in ((73.4, 0), (73.4, 1.3), (73.4, 1.55), (65.4, 2.55), (65.4, 2.68), (58.3, 2.8))], (M(3, 104, 1.2, 28), 2.8, .3), (W(2.8, 200, 4000, .7, 'rise'), 0, .3)))
cue('phase2', HVY + .5, .5, 2, .85, .34, lambda p, v: mix(2.8, (M(.6, 90 * p, .3, 24), 0, .5), (DR(BR(2.2, hz(39), .8, 2600, .02) + BR(2.2, hz(45), .8, 2600, .02) + BR(2.2, hz(27), .8, 1000, .02), 2.4), .16, .45), (TI(2, 69, .7), .16, .9), (TI(1, 69, .5), 0, .6), (BOOM(1.2, 46, 1500, .16), .16, .6)))
cue('enrage', HVY + 1, .5, 2, .85, .34, lambda p, v: mix(3, *[(DR(BR(.5, hz(n), .5, 3000, .01) + BR(.5, hz(n + 6), .5, 3000, .01), 2.6), i * .34, .4) for i, n in enumerate((39, 40, 41, 42))], (DR(BR(1.6, hz(43), .7, 3200, .01) + BR(1.6, hz(49), .7, 3200, .01), 2.6), 1.36, .5), *[(TI(1, 65 + 4 * i, .4), i * .34, .7) for i in range(5)], (W(1.4, 300, 6000, .6, 'rise'), 0, .4), (BOOM(1.4, 42, 1500, .18), 1.36, .7)))
cue('clockWarn', MID, .5, 2, .6, .25, lambda p, v: mix(1.5, *[(mix(.7, (TN(.6, hz([62, 63][v]), .15, (1, .6, .4, .3)), 0, .4), (M(.2, 1500, .02, 6), 0, .3), (TK(.4, 82, .1), 0, .5)), i * .4, .9) for i in range(3)]))
cue('barrage', MID + 1, .3, 2, .7, .28, lambda p, v: mix(1.6, *[(np.sin(2 * np.pi * np.cumsum((2400 - 260 * i) * p - 1300 * T(.9) / .9) / SR) * np.sin(np.pi * T(.9) / .9) ** 1.4, i * .13, .12) for i in range(4)], (W(1.5, 3600, 600, .5, 'rise'), 0, .5), (TI(1.2, 65, .4), 0, .5)))
cue('miniCall', MID + 1.5, .5, 2, .7, .27, lambda p, v: mix(1.5, (DR(BR(1.2, hz(43 + v), .4, 2000, .02) + BR(1.2, hz(49 + v), .4, 2000, .02), 2), 0, .5), (TI(1.2, 73.4, .4), 0, .8), (M(.8, 210, .15, 18), 0, .3)))
cue('tele', L - 1, .35, 2, .35, .14, lambda p, v: mix(.35, (TN(.12, 660 * p, .035, (1, .5, .4)), 0, .5), (TN(.18, 495 * p, .05, (1, .5, .4)), .1, .5), (TK(.2, 110, .04), 0, .4)))
cue('marked23', HVY - 1, .5, 2, .85, .35, lambda p, v: mix(2.4, (DR(BR(.8, hz(43), .4, 1700) + BR(.8, hz(44), .4, 1700) * .7, 2), 0, .4), (DR(BR(1.6, hz(38 - v), .7, 1500) + BR(1.6, hz(39 - v), .7, 1500) * .7, 2), .6, .5), (TI(1.8, 61.7, .7), .6, .8)))
cue('plate23', HVY - 1, .3, 2, .55, .2, lambda p, v: mix(1.1, (M(1, 190 * p, .18, 22, .78), 0, .8), (N(.2, 1500, 8000, .02), 0, .5), (S(.3, 160, 55, .04, .09), 0, .7), (M(.5, 340 * p, .06, 14), .3, .4)))
cue('phaseshift', HVY + 1, .3, 2, .9, .36, lambda p, v: mix(2.6, (S(2.2, 90 * p, 27, .4, .7, .01), 0, 1), (TR(BR(2.2, 73.4, .7, 1300, .05) + BR(2.2, 103.8, .7, 1300, .05), 5), .02, .45), (REV(M(1.4, 180, .6, 24)), .2, .2), (W(2.2, 6000, 200, .8, 'fall'), 0, .5), (BOOM(1, 50, 1300, .13), 0, .6)))
cue('frequp', MID, .3, 2, .6, .24, lambda p, v: mix(.9, *[(np.sin(2 * np.pi * np.cumsum(f * p * (1 + 1.6 * (T(.7) / .7) ** 2)) / SR) * np.sin(np.pi * T(.7) / .7), 0, .18) for f in (330, 495, 660)], (W(.8, 1200, 6500, .4, 'rise'), 0, .4)))
cue('freqbreak', HVY - 1, .2, 2, .6, .24, lambda p, v: mix(1.1, (G(.9, 940 * p, .16), 0, .4), (FM(.8, 1300 * p, 1.41, 7, .14, 200), 0, .35), (N(.4, 1500, 10000, .04), 0, .5), (S(.6, 180, 48, .05, .14), 0, .7)))
cue('gravflip', HVY - 1, .3, 2, .85, .32, lambda p, v: mix(1.6, (S(1.4, 48 * p, 190 * p, .5, .6, .06), 0, .9), (TR(FM(1.3, 72 * p, 1.5, 5, .5), 12), 0, .4), (W(1.4, 200, 1800, .5, 'hump', .6), 0, .4)))
cue('cutter', MID + 1, .3, 2, .5, .2, lambda p, v: mix(.9, (DR(BZ(.8, 140 * p, .3, .4, 400, .03), 1.6), 0, .5), (W(.8, 1200, 5600, .5, 'hump', .3), 0, .5), (SP(.7, 24), .05, .4)))
cue('railhum', MID - 1, .5, 2, .7, .28, lambda p, v: mix(1.6, (TR(BR(1.5, 55 * p, 2, 700, .6), 30), 0, .5), (W(1.5, 300, 2600, .4, 'rise'), 0, .4), (M(.4, 240, .08, 14), 1.1, .3)))
cue('slag', MID - .5, .6, 2, .6, .25, lambda p, v: mix(1.5, (TR(lp(noise(1.4), 520) * dec(1.4, .5, .1), 11 * p), 0, .8), (S(1.2, 62 * p, 38, .3, .5, .05), 0, .7), (W(1.3, 900, 2200, .5, 'hump', .5), 0, .25)))
cue('rift', HVY - 1, .3, 2, .75, .3, lambda p, v: mix(1.4, (TR(FM(1.2, 760 * p, 1.41, 6, .35, 70), 23), 0, .5), (W(1.2, 2600, 240, .6, 'fall'), 0, .5), (S(.9, 110, 34, .1, .3), .02, .7)))
cue('fork', L, .06, 3, .3, .12, lambda p, v: mix(.3, (BZ(.24, 380 * p, .04, .8, 1600), 0, .6), (SP(.2, 12), 0, .5)))
cue('bomblet', L, .08, 4, .3, .12, lambda p, v: mix(.4, (BOOM(.32, 130 * p, 2600, .03, 2.2), 0, .9), (M(.14, 1300 * p, .015, 6), .01, .2)))
# -- the Operator --
cue('dash', MID - 1.5, .1, 4, .25, .1, lambda p, v: mix(.4, (THUD(.2, 92 * p, .8), 0, .6), (W(.36, 300 * p, 1500 * p, .6, 'hump', .3), 0, .9)))
cue('dodge', L + .5, .12, 2, .3, .1, lambda p, v: mix(.34, (W(.32, 700, 2400 * p, .5, 'hump', .35), 0, 1)))
cue('hurt', HVY - 1.5, .12, 4, .3, .1, lambda p, v: mix(.5, (THUD(.45, 74 * p, 1.3), 0, 1), (FC(.25, 3200, 500, .02, .03), 0, .7), (M(.25, 140 * p, .035, 10, .5), 0, .25)))
cue('hit', L - 5, .04, 6, .1, .03, lambda p, v: mix(.08, (FC(.08, 3200 * p, 600, .008, .012), 0, 1), (S(.07, 230 * p, 110, .012, .014), 0, .5)))
cue('crit', L - 1.5, .05, 4, .2, .07, lambda p, v: mix(.2, (GUN(.2, .5 * p, .9, .3), 0, 1), (THUD(.15, 120), 0, .5)))
for i in range(3):  # Overcrit stages: more weight, not more ring
    cue(f'overcrit{i + 1}', L + 1.5 * i, .09, 3, .3 + .08 * i, .09 + .04 * i, lambda p, v, i=i: mix(.3 + .15 * i, (GUN(.28 + .14 * i, (.7 + .4 * i) * p, .9, .5 + .3 * i), 0, 1), (THUD(.28 + .14 * i, 104 - 18 * i, 1 + .4 * i), 0, .5 + .15 * i)))
cue('block', L, .05, 4, .25, .08, lambda p, v: mix(.26, (M(.2, 330 * p, .028, 12, .5), 0, .5), (FC(.12, 3000, 700, .012, .016), 0, .8), (THUD(.2, 130), 0, .5)))
cue('wallhit', L - 3, .07, 4, .2, .07, lambda p, v: mix(.22, (FC(.18, 2600, 400, .015, .02), 0, .9), (DB(.2, 6), .01, .7)))
cue('kill', L - 1.5, .035, 6, .25, .09, lambda p, v: mix(.4, (XP(.38, [.3, .24, .38, .27, .42, .22][v], .7, .6), 0, 1), (DB(.35, 7), .02, .8)))
cue('repulse', MID, .1, 2, .45, .17, lambda p, v: mix(.6, (S(.45, 200 * p, 60, .06, .11), 0, .9), (W(.5, 500, 2200, .5, 'hump', .2), 0, .5)))
cue('stun', L, .15, 3, .3, .1, lambda p, v: mix(.35, (THUD(.3, 104 * p), 0, .8), (BZ(.3, 88 * p, .08, .7, 220), .01, .4)))
cue('debuff', L, .25, 2, .4, .15, lambda p, v: mix(.5, (W(.45, 900, 240, .5, 'fall'), 0, .7), (S(.4, 170 * p, 74, .1, .12, .01), 0, .6)))
cue('death', HVY + 1, 1, 2, .92, .42, lambda p, v: mix(4.2, (BOOM(1.6, 38, 1000, .22, 3), 0, .8), (M(2.4, 95 * p, .8, 26), .003, .35), *[(BR(3.4, hz(n), 1.1, 1100, .05), .15, .22) for n in [(38, 41, 45), (38, 41, 44)][v]], *[(BR(2.4, hz(n), .9, 800, .05), 1.4, .22) for n in (26, 33, 36)], *[(TK(.6, 52, .14), t, .6) for t in (.9, 1.14, 2.1, 2.4)]))
# -- pickups and rewards --
cue('xp', L - 4, .03, 2, .3, .1, lambda p, v: mix(.16, (G(.15, 880, .028), 0, .6), (N(.03, 4000, 10000, .004), 0, .2)))
cue('scrap', L - 1.5, .05, 5, .2, .07, lambda p, v: mix(.26, *[(M(.14, R.uniform(1300, 2700), .018, 7, .7), i * .03 + R.random() * .012, .5) for i in range(3)]))
cue('heal', MID - 1, .15, 2, .5, .2, lambda p, v: mix(.9, (W(.5, 900, 3200, .5, 'hump', .2), 0, .4), (TN(.7, hz(65 + 2 * v), .18, (1, .3)), .04, .35), (TN(.7, hz(72 + 2 * v), .2, (1, .3)), .14, .35), (M(.1, 700, .012, 7), 0, .3)))
cue('gear', MID, .15, 3, .45, .18, lambda p, v: mix(.9, (M(.5, 340 * p, .07, 14), 0, .7), (M(.3, 680 * p, .04, 10), .08, .5), (TN(.7, hz([69, 71, 67][v]), .2, (1, .4, .2)), .1, .3)))
cue('pickup', L + .5, .05, 3, .35, .13, lambda p, v: mix(.4, (M(.2, 900 * p, .025, 8), 0, .5), (TN(.35, hz([74, 76, 72][v]), .09, (1, .3)), .03, .4)))
cue('levelup', MID, .12, 3, .65, .28, lambda p, v: mix(1.6, (TK(.4, 98, .1), 0, .6), *[(notes(1.4, [(n, i * .06, .35)], .3, TN, harm=(1, .5, .25, .12)), 0, 1) for i, n in enumerate([(62, 69, 74, 81), (62, 65, 74, 77), (62, 67, 74, 79)][v])], (W(.7, 1200, 5000, .5, 'hump', .3), 0, .2)))
cue('evolve', HVY, .3, 2, .85, .35, lambda p, v: mix(3.4, (W(.5, 250, 5000, .7, 'rise'), 0, .4), (REV(M(.5, 220, .3, 20)), 0, .3), (BOOM(1.6, 42, 1300, .2, 2.8), .48, .7), (TI(2, 73.4, .7), .48, .6), *[(BR(2.4, hz(n), .7, 2600, .03), .49 + i * .02, .2) for i, n in enumerate([(38, 50, 57, 62, 66), (38, 50, 57, 62, 65)][v])], *[(TN(2, hz(n), .5, (1, .5, .3)), .55 + i * .09, .18) for i, n in enumerate((74, 78 - v, 81, 86))]))
cue('revive', HVY, .5, 2, .85, .35, lambda p, v: mix(2.8, *[(TK(.5, 62, .1), t, .8) for t in (0, .17, .62, .79)], (BZ(.3, 120, .08), .6, .3), (BOOM(1.2, 48, 1400, .15), 1.1, .7), *[(BR(1.6, hz(n), .6, 2400, .05), 1.1, .22) for n in (43, 50, 55, 59)], (W(1.1, 200, 4000, .6, 'rise'), 0, .35)))
cue('extract', HVY - 1.5, 1, 2, .88, .4, lambda p, v: mix(4, (TI(2, 73.4, .8), 0, .6), *[(BR(l, hz(n), 1, 2400, .05), t, .26) for n, t, l in [(38, 0, 2.6), (50, 0, 2.4), (57, .02, 2.2), (62, .3, 2.4), ([66, 65][v], .6, 2.2), (69, .9, 2.4)]], *[(TN(2, hz(n), .5, (1, .4, .2)), t, .16) for n, t in ((74, .9), (78 - v, 1.05), (81, 1.2), (86, 1.35))]))
cue('crate', HVY - 1, .08, 2, .55, .22, lambda p, v: mix(1.3, (M(.3, 420 * p, .04, 12), 0, .5), (W(.6, 700, 4200, .5, 'hump', .25), .06, .4), (M(1, 170 * p, .16, 20), .24, .7), (TK(.4, 74, .1), .24, .6)))
cue('crateopen', MID, .06, 3, .4, .15, lambda p, v: mix(.7, (N(.2, 400, 3200, .03), 0, .6), (M(.4, 260 * p, .05, 14), 0, .7), (DB(.5, 10, 500, 2200), .06, .7)))
cue('canister', MID, .2, 2, .5, .2, lambda p, v: mix(.9, (M(.15, 640 * p, .02, 9), 0, .5), (W(.7, 5600, 1400, .5, 'fall'), .03, .6), (TN(.6, hz(69), .15, (1, .5, .2)), .12, .3), (TN(.6, hz(76), .15, (1, .5, .2)), .2, .3)))
cue('chain1', MID - 1.5, .25, 2, .5, .2, lambda p, v: mix(.7, (TK(.3, 98, .07), 0, .6), (notes(.7, [(62 + 5 * v, 0, .4), (69, .07, .4)], .15, TN, harm=(1, .5, .3)), 0, 1)))
cue('chain2', MID - .5, .25, 2, .55, .22, lambda p, v: mix(.9, (TK(.4, 88, .09), 0, .7), (TK(.3, 110, .07), .08, .5), (notes(.9, [(62, 0, .35), (69, .07, .35), (74 + 3 * v, .14, .4)], .2, TN, harm=(1, .5, .3, .15)), 0, 1)))
cue('chain3', MID + 1, .25, 2, .65, .26, lambda p, v: mix(1.3, (TI(1, 73.4, .35), 0, .7), (BR(1, hz(50), .3, 1900), 0, .3), (BR(1, hz(57), .3, 1900), 0, .3), (notes(1.2, [(69, .05, .3), (74, .12, .3), (77 + v, .19, .35)], .25, TN, harm=(1, .5, .3, .15)), 0, 1)))
cue('chain4', HVY, .25, 2, .8, .32, lambda p, v: mix(2.2, (BOOM(1.2, 46, 1300, .15), 0, .7), (TI(1.6, 73.4, .6), 0, .7), *[(BR(1.7, hz(n), .5, 2600, .015), .01, .22) for n in (38, 50, 57, 62 + 3 * v)], (notes(1.8, [(74, .1, .25), (77, .17, .25), (81, .24, .25), (86, .31, .3)], .4, TN, harm=(1, .5, .3, .15)), 0, 1)))
cue('odready26', MID, .5, 2, .6, .25, lambda p, v: mix(1.3, (np.sin(2 * np.pi * np.cumsum(110 + 330 * (T(.35) / .35) ** 2) / SR) * (T(.35) / .35), 0, .4), (TK(.4, 82, .1), .34, .7), (BR(.8, hz(50), .25, 2200, .01), .34, .35), (BR(.8, hz(57 + v), .25, 2200, .01), .34, .35)))
cue('od26', HVY + 1, .5, 2, .75, .28, lambda p, v: mix(2.2, (np.sin(2 * np.pi * np.cumsum(55 + 240 * p * (T(1) / 1) ** 2) / SR) * np.minimum(1, T(1) / .05), 0, .45), (W(1, 400, 5200, .6, 'rise'), 0, .5), (BOOM(1, 60, 1700, .1), 0, .5), (BOOM(1.2, 44, 1700, .16, 3), .98, 1), (DR(BR(1.1, hz(38), .4, 3000, .01) + BR(1.1, hz(45), .4, 3000, .01), 2.4), .98, .4)))
cue('odend26', MID, .5, 2, .6, .24, lambda p, v: mix(1, (np.sin(2 * np.pi * np.cumsum(260 * p - 200 * p * T(.8) / .8) / SR) * (1 - T(.8) / .8), 0, .4), (W(.9, 3200, 300, .6, 'fall'), 0, .6), (M(.3, 260, .04, 12), .6, .3)))
cue('objective', MID, .3, 2, .5, .2, lambda p, v: mix(.9, (TK(.3, 110, .07), 0, .5), (BR(.35, hz(62), .12, 2600, .01), 0, .4), (BR(.6, hz([57, 67][v]), .2, 2600, .01), .17, .4)))
cue('relay', L, .2, 2, .4, .15, lambda p, v: mix(.4, (M(.12, 1100, .014, 7), 0, .4), (TN(.36, 440, .1, (1, .5, .25)), .01, .5)))
cue('objdone', MID + 1, .3, 2, .7, .28, lambda p, v: mix(1.7, (TI(1, 73.4, .35), 0, .6), *[(BR(1.4 - t, hz(n), .4, 2600, .015), t, .3) for n, t in [[(57, 0), (62, .12), (66, .24), (69, .36)], [(57, 0), (62, .12), (65, .24), (74, .36)]][v]]))
cue('tankfuse', MID, .15, 2, .4, .15, lambda p, v: mix(.9, (W(.85, 2600, 7000, .4, 'rise'), 0, .6), (SP(.85, 40, 3000, 10000, 2), 0, .5), *[(TN(.06, 1250 * p, .02), t, .3) for t in (0, .24, .42, .55, .65, .72, .78)]))
cue('bounty23', HVY - 2, .3, 2, .75, .3, lambda p, v: mix(2, (M(1, 420, .16, 16, .85), 0, .4), *[(BR(1.6 - t, hz(n), .5, 2700, .02), t, .28) for n, t in ((50, 0), (57, .1), (62, .2), ([66, 69][v], .3))], (DB(.9, 14, 1500, 3600), .1, .6)))
cue('ready23', L + 1, .3, 2, .4, .16, lambda p, v: mix(.55, (M(.1, 1000 * p, .015, 7), 0, .4), (TN(.45, hz(74 + 2 * v), .11, (1, .4, .2)), .04, .4), (TN(.4, hz(81), .11, (1, .4, .2)), .1, .35)))
# -- interface: one or two small layers --
cue('ui', L - 2, .03, 4, .1, .03, lambda p, v: mix(.06, (N(.04, 1500, 6000, .004), 0, .7), (S(.05, 520 * p, 260, .01, .01), 0, .5)))
cue('click', L - 1, .03, 3, .1, .03, lambda p, v: mix(.09, (N(.04, 1200, 6500, .005), 0, .7), (M(.08, 900 * p, .012, 5), 0, .4)))
cue('deny', L, .06, 2, .15, .05, lambda p, v: mix(.24, *[(TK(.12, 98 * p, .028), t, .7) for t in (0, .085)], (BR(.18, 98 * p, .06, 700, .003), 0, .3)))
cue('perk', L + 1.5, .06, 3, .5, .2, lambda p, v: mix(.9, (M(.2, 620 * p, .03, 9), 0, .5), (TN(.8, hz([62, 64, 60][v]), .18, (1, .4, .2)), .02, .35), (TN(.75, hz([69, 71, 67][v]), .2, (1, .4, .2)), .08, .35)))
cue('equip', MID - 1.5, .08, 3, .3, .11, lambda p, v: mix(.45, (M(.2, 380 * p, .03, 11), 0, .7), (M(.24, 610 * p, .035, 9), .075 + .008 * v, .55), (TK(.14, 120, .03), .075, .4)))
cue('socket', L + 1.5, .08, 3, .25, .09, lambda p, v: mix(.36, (TR(M(.2, 1300 * p, .05, 6), 70), 0, .3), (M(.24, 720 * p, .03, 9), .1, .7), (S(.1, 200, 90, .02, .02), .1, .4)))
cue('calib', L, .1, 3, .3, .11, lambda p, v: mix(.4, *[(M(.07, 1500 * p, .008, 6), i * .04, .4) for i in range(4)], (TN(.24, hz(76), .06, (1, .3)), .16, .3)))
cue('node', L, .05, 4, .4, .16, lambda p, v: mix(.45, (N(.03, 1500, 6000, .004), 0, .5), (TN(.42, hz([69, 72, 74, 67][v]), .1, (1, .5, .25)), .004, .45)))
cue('tierup', MID - 1.5, .3, 2, .55, .22, lambda p, v: mix(1, (TK(.3, 98, .07), 0, .4), (notes(1, [(n, i * .055, .32) for i, n in enumerate([(62, 65, 69, 74), (62, 67, 69, 74)][v])], .2, TN, harm=(1, .5, .25)), 0, 1)))
cue('keystone', MID + .5, .2, 2, .75, .3, lambda p, v: mix(1.9, (TI(1.4, 73.4, .5), 0, .7), (M(1, 250, .15, 16), 0, .35), *[(BR(1.6, hz(n), .45, 2300, .015), .02, .26) for n in [(50, 57, 62), (50, 57, 65)][v]], (TN(1.4, hz(81), .35, (1, .4)), .1, .18)))
cue('cmdrank', L + 1, .08, 3, .4, .15, lambda p, v: mix(.6, (M(.24, 480 * p, .035, 11), 0, .6), (BR(.5, hz([57, 59, 55][v]), .14, 1900, .01), .02, .35)))
cue('fuse', MID + .5, .3, 2, .65, .25, lambda p, v: mix(1.5, (W(.45, 300, 3600, .5, 'rise'), 0, .4), (BZ(.45, 100, 2, .5, 400, .2), 0, .25), (M(1, 230 * p, .16, 18), .44, .7), (TK(.4, 82, .1), .44, .6), (TN(.9, hz(74), .22, (1, .5, .25)), .48, .25)))
cue('forge', HVY, .3, 2, .8, .3, lambda p, v: mix(3, *[(mix(.9, (M(.8, 290 * p, .14, 20, .8), 0, .8), (TK(.4, 70, .1), 0, .7)), t, .7) for t in (0, .36)], (M(2, 210 * p, .4, 24, .82), .78, .8), (BOOM(1.2, 50, 1300, .15), .78, .7), *[(BR(1.9, hz(n), .6, 2300, .03), .8, .22) for n in (38, 50, 57, 62)]))
cue('tick', L - 3, .025, 3, .1, .03, lambda p, v: mix(.05, (N(.04, 900, 3000, .004, .0015), 0, 1)))
for i in range(5):  # rarity reveals: each step up adds a voice
    cue(f'reveal{i}', L + 1.8 * i, .05, 2, .4 + .11 * i, .15 + .05 * i, lambda p, v, i=i: mix(.6 + .55 * i, (M(.3 + .2 * i, (520 - 60 * i) * p, .04 + .03 * i, 10 + 3 * i), 0, .5), (notes(.6 + .55 * i, [(n, j * .06, .3) for j, n in enumerate([(62, 69), (62, 69, 74), (62, 69, 74, 77), (62, 69, 74, 77, 81), (62, 69, 74, 78, 81, 86)][i])], .15 + .1 * i, TN, harm=(1, .5, .25, .12)), .02, 1), *([(TI(1 + .3 * i, 73.4, .3 + .1 * i), 0, .6)] if i > 1 else []), *([(BR(.5 + .5 * i, hz(n), .2 * i, 2400, .02), .02, .2) for n in (38, 50, 57)] if i > 2 else []), *([(BOOM(1.6, 40, 1300, .2), .02, .7), (W(2.2, 6000, 500, .7, 'fall'), .03, .3)] if i > 3 else [])))
cue('navswipe', L - 1, .08, 3, .25, .09, lambda p, v: mix(.24, (W(.2, 700 * p, 2400 * p, .45, 'hump', .3), 0, .6), (M(.08, 640 * p, .01, 7), .12, .35)))
cue('target', L, .1, 2, .4, .15, lambda p, v: mix(.45, (M(.08, 1400, .01, 6), 0, .4), (TN(.2, hz(72 + 2 * v), .05, (1, .4)), .01, .4), (TN(.3, hz(79 + 2 * v), .08, (1, .4)), .08, .4)))
cue('lock', L - .5, .3, 3, .3, .12, lambda p, v: mix(.26, (TN(.07, 1500 * p, .02, (1, .5, .3)), 0, .4), (TN(.1, 2000 * p, .03, (1, .5, .3)), .065, .4), (N(.03, 2000, 8000, .004), .065, .4)))
cue('mapping', L - 2, .25, 2, .6, .3, lambda p, v: mix(.9, (TN(.8, 1380 * p, .14, (1, .15)), 0, .5), (TN(.6, 1380 * p, .1, (1, .1)), .26, .16)))
cue('extinction', HVY, .8, 2, .92, .4, lambda p, v: mix(3.2, (S(2.8, 70, 25, .6, .9, .02), 0, 1), (DR(BR(2.6, hz(26), .9, 700, .1) + BR(2.6, hz(27 + 5 * v), .9, 700, .1), 2), 0, .5), (M(2.6, 82, .8, 28), .003, .3), (W(2.6, 1800, 80, .8, 'fall'), 0, .4)))
cue('suspend24', L + 2, .3, 2, .5, .2, lambda p, v: mix(.9, (TN(.4, hz(69), .11, (1, .4)), 0, .35), (TN(.6, hz(62 - 2 * v), .16, (1, .4)), .12, .35), (M(.3, 260, .04, 12), .3, .4)))
cue('resume24', L + 2, .3, 2, .5, .2, lambda p, v: mix(.9, (M(.3, 300, .04, 12), 0, .4), (TN(.4, hz(62 - 2 * v), .11, (1, .4)), .1, .35), (TN(.6, hz(69), .18, (1, .4)), .22, .35)))
cue('bind24', L, .05, 3, .15, .05, lambda p, v: mix(.14, (N(.05, 900, 5000, .007), 0, .7), (S(.1, 250 * p, 130, .02, .02), 0, .6)))
cue('stamp25', L + 2, .06, 3, .3, .1, lambda p, v: mix(.3, (TK(.24, 115 * p, .045), 0, .8), (N(.08, 400, 2600, .012), 0, .6)))
cue('route25', MID - 1.5, .3, 2, .55, .2, lambda p, v: mix(.9, (TK(.3, 82, .08), 0, .7), (M(.24, 400, .03, 11), 0, .4), (BR(.7, hz([50, 45][v]), .2, 1500, .02), .06, .35), (BR(.6, hz(57), .2, 1500, .02), .15, .35)))
cue('weekly24', MID, .5, 2, .7, .28, lambda p, v: mix(1.7, (TI(1.2, 73.4, .4), 0, .7), *[(BR(1.3, hz(n), .4, 2100, .02), t, .3) for n, t in ((50, 0), (55 + 2 * v, .16), (62, .32))]))
cue('modeswitch', L + 1.5, .1, 2, .35, .13, lambda p, v: mix(.5, (M(.26, 300 * p, .04, 12), 0, .6), (W(.35, 700, 2600, .4, 'hump', .4), .02, .35), (M(.18, 520 * p, .025, 9), .19, .5)))
# -- distant events for the ambience bus --
cue('farBoom', L - 2, 1, 4, .95, .6, lambda p, v: lp(mix(3, (BOOM(2.2, 40 * p, 500, .3, 2, 0), 0, 1), (BOOM(1.4, 52, 420, .16, 2, 0), .3 + .16 * v, .4)), 480))
cue('farCreak', L - 5, 1, 4, .95, .6, lambda p, v: lp(mix(2.8, (TR(W(1.5, 260 * p, 420 * p, .12, 'hump', .5), 9 + 3 * v), 0, .8), (M(1.6, 120 * p, .3, 14), 1.1, .5)), 1800))
cue('farHiss', L - 6, 1, 3, .9, .5, lambda p, v: lp(mix(2.4, (W(2.2, 1700 * p, 900, .5, 'hump', .25), 0, 1)), 3000))
cue('farZap', L - 6, 1, 3, .95, .6, lambda p, v: lp(mix(1.8, (BZ(.5, 90 * p, .12, .9, 300), 0, .8), (BZ(.4, 110 * p, .08, .9, 300), .3, .5)), 2400))
cue('farIce', L - 6, 1, 4, .95, .6, lambda p, v: mix(2.2, (S(.8, 1400 * p, 340 * p, .05, .08), 0, .4), (G(1.6, 620 * p, .3), .02, .2), (N(.2, 700, 3000, .02), 0, .3)))

PIT = [1, .93, 1.075, .965, 1.035, .9]
def loud(x):  # loudness of the loudest 50 ms, ears less sensitive to low end
    y = hp(x, 180) + 1.2 * bp(x, 1500, 5000); w = int(.05 * SR); return 10 * np.log10(np.convolve(y ** 2, np.ones(w) / w, 'same').max() + 1e-12)
def render(name, v):
    global R; R = np.random.default_rng(zlib.crc32(f'{name}/{v}'.encode())); lv, gap, takes, size, wet, f = C[name]
    x = f(PIT[v], v); x = np.concatenate([x, np.zeros(int((.05 + size * 1.1 * (wet > .05)) * SR))]); x = room(x, size, wet).mean(0) if wet > .05 else x; x = hp(x, 28)
    a = np.abs(x); end = np.nonzero(a > a.max() * .007)[0][-1] + 1; x = x[:end].copy(); n = min(end, int(.025 * SR)); x[-n:] *= np.linspace(1, 0, n); return peak(x, .85)

if __name__ == '__main__':
    OUT = sys.argv[1]; k, m = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, 1); only = sys.argv[4].split(',') if len(sys.argv) > 4 else None; os.makedirs(OUT, exist_ok=True); meta = {}; total = 0
    for i, name in enumerate(C):
        if (only and name not in only) or (not only and i % m != k): continue
        lv, gap, takes = C[name][:3]; vol = []
        for v in range(takes):
            x = render(name, v); total += len(x) / SR; vol.append(round(min(1.6, 10 ** ((lv - loud(x)) / 20)), 3)); sf.write(f'{OUT}/{name}.{v}.wav', x, SR, subtype='PCM_16')
        meta[name] = [gap, *vol]
    json.dump(meta, open(f'{OUT}/meta.{k}.json', 'w')); print(k, len(meta), 'cues', round(total, 1), 's')
