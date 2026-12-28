"""Shared parts for the game's rendered sound: Faust voices through DawDreamer, modal metal, noise, and a Pedalboard mix chain."""
import numpy as np, dawdreamer as dd
from scipy.signal import butter, sosfilt
from pedalboard import Pedalboard, Reverb, Compressor, Limiter, HighpassFilter, LowShelfFilter, HighShelfFilter, Distortion, Gain
SR = 48000
rng = np.random.default_rng(7)

VOICES = {  # each is one polyphonic Faust voice: freq, gain, gate
    'pad': '''import("stdfaust.lib"); freq=hslider("freq",100,20,8000,.01); gain=hslider("gain",.5,0,1,.01); gate=button("gate");
      e=en.adsr(1.2,.8,.8,1.8,gate); saws(d)=sum(i,4,os.sawtooth(freq*(1+d*(i-1.5)*.0035)))/4;
      f=280+freq*2.2+500*e*gain+180*os.osc(.11); process=(saws(1),saws(-1.13)):par(i,2,ve.moog_vcf_2bn(.35,min(f,9000)):*(e*gain));''',
    'bass': '''import("stdfaust.lib"); freq=hslider("freq",50,20,8000,.01); gain=hslider("gain",.5,0,1,.01); gate=button("gate");
      e=en.adsr(.004,.16,.45,.07,gate); fe=en.adsr(.002,.13,.12,.07,gate);
      o=os.sawtooth(freq)*.45+os.sawtooth(freq*1.006)*.45+os.square(freq*.5)*.22;
      process=o:ve.moog_vcf_2bn(.62,min(110+freq*2+2100*fe*gain,9000)):*(2.2):ma.tanh:*(e*gain)+os.osc(freq)*.42*e*gain<:_,_;''',
    'string': '''import("stdfaust.lib"); freq=hslider("freq",100,20,8000,.01); gain=hslider("gain",.5,0,1,.01); gate=button("gate");
      e=en.adsr(.02,.16,.32,.2,gate); s(d)=os.sawtooth(freq*(1+d)+os.osc(5.2)*freq*.003);
      v(d)=s(d)*.5+s(0-d*1.7)*.4:fi.peak_eq(5,420,300):fi.peak_eq(4,2300,900):ve.moog_vcf_2bn(.4,min(700+freq*3+1800*gain*e,10000)):*(e*gain); process=v(.003),v(-.004);''',
    'horn': '''import("stdfaust.lib"); freq=hslider("freq",60,20,8000,.01); gain=hslider("gain",.5,0,1,.01); gate=button("gate");
      e=en.adsr(.07,.5,.6,.5,gate); fe=en.adsr(.11,.7,.35,.5,gate); b=freq*(1-.03*(1-min(1,e*2)));
      v(d)=(os.sawtooth(b*(1+d))+os.sawtooth(b*(1-d*.8))+.6*os.sawtooth(b*.5*(1+d*.5))):*(.5):ve.moog_vcf_2bn(.5,min(130+3000*fe*gain,9000)):*(2.6):ma.tanh:*(e*gain); process=v(.004),v(-.005);''',
    'bell': '''import("stdfaust.lib"); freq=hslider("freq",400,20,8000,.01); gain=hslider("gain",.5,0,1,.01); gate=button("gate"); t=gate:ba.impulsify;
      m(r,d,a)=os.osc(freq*r)*a*en.ar(.002,d,gate); process=(m(1,2.6,.6)+m(2.005,1.5,.25)+m(2.99,.9,.14)+m(4.21,.5,.09)+m(5.43,.28,.06))*gain<:_,_;''',
    'pluck': '''import("stdfaust.lib"); freq=hslider("freq",200,20,8000,.01); gain=hslider("gain",.5,0,1,.01); gate=button("gate");
      e=en.adsr(.003,.22,.0,.12,gate); process=(os.sawtooth(freq)+os.square(freq*1.003))*.4:ve.moog_vcf_2bn(.55,min(200+freq+3600*e*gain,9000)):*(e*gain)<:_,_;''',
    'choir': '''import("stdfaust.lib"); freq=hslider("freq",200,20,8000,.01); gain=hslider("gain",.5,0,1,.01); gate=button("gate");
      e=en.adsr(.16,.4,.8,.7,gate); vib(k)=1+os.osc(4.6+k*.37)*.0045*en.asr(.7,1,.3,gate); sng(k,d)=os.sawtooth(freq*(1+d)*vib(k));
      src(a,c)=sng(a,.004)+sng(a+1,-.0052)+sng(c+2,.0011)+no.noise*.05; ah(x)=x<:fi.resonbp(620,5,1)+fi.resonbp(1040,7,.55)+fi.resonbp(2450,9,.2)+fi.resonbp(3300,9,.1)+fi.lowpass(1,240)*.35;
      process=(src(0,1):ah),(src(2,4):ah):par(i,2,*(e*gain*.32));''',
    'bow': '''import("stdfaust.lib"); freq=hslider("freq",100,20,8000,.01); gain=hslider("gain",.5,0,1,.01); gate=button("gate");
      e=en.adsr(.045,.3,.7,.28,gate); vib(k)=1+os.osc(4.9+k*.31)*.0028*en.asr(.5,1,.3,gate); s(d,k)=os.sawtooth(freq*(1+d)*vib(k));
      v(a,b,k)=(s(a,k)+s(0-b,k+1)+s(a*.3,k+2)+no.noise*.09*e)*.36:fi.peak_eq(3,240,160):fi.peak_eq(-5,900,600):ve.moog_vcf_2bn(.3,min(320+freq*1.7+1300*gain*e,5200)):*(e*gain); process=v(.0036,.0051,0),v(.0047,.0032,3);''',
    'saw': '''import("stdfaust.lib"); freq=hslider("freq",200,20,8000,.01); gain=hslider("gain",.5,0,1,.01); gate=button("gate");
      e=en.adsr(.004,.2,.55,.12,gate); fe=en.adsr(.002,.16,.2,.1,gate); v(d)=(os.sawtooth(freq*(1+d))+os.sawtooth(freq*(1-d*1.3))+os.square(freq*.5)*.4)*.35:ve.moog_vcf_2bn(.6,min(240+freq*1.4+4200*fe*gain,9000)):*(e*gain); process=v(.004),v(-.0046);''',
}

def play(voice, notes, dur, voices=10):
    """notes: (midi, velocity 0-1, start s, length s). Returns stereo float32."""
    eng = dd.RenderEngine(SR, 256); f = eng.make_faust_processor(voice)
    f.num_voices = voices; f.set_dsp_string(VOICES[voice]); f.compile()
    for n, v, t, l in notes:
        f.add_midi_note(int(n), int(max(1, min(127, v * 127))), float(t), float(l))
    eng.load_graph([(f, [])]); eng.render(dur); a = eng.get_audio()
    a = np.vstack([a, a]) if a.shape[0] == 1 else a[:2]
    n = int(round(dur * SR)); out = np.zeros((2, n)); m = min(n, a.shape[1]); out[:, :m] = a[:, :m]; return np.nan_to_num(out)

T = lambda d: np.arange(int(d * SR)) / SR
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, min(hi, SR * .49)], 'band', fs=SR, output='sos'), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)
def nz(d): return rng.standard_normal(int(d * SR))
def exp(d, tau, atk=.001): t = T(d); return np.minimum(1, t / atk) * np.exp(-t / tau)
def sweep(d, f0, f1, tau): t = T(d); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / tau)) / SR)
def metal(d, base, tau, n=22, bright=.6, seed=1):
    """Struck plate: inharmonic partials that die faster the higher they are."""
    r = np.random.default_rng(seed); t = T(d); x = np.zeros_like(t)
    for i in range(n):
        f = base * (1 + i * .73 + r.uniform(-.22, .22)) ** 1.13
        if f < SR * .42: x += np.sin(2 * np.pi * f * t + r.uniform(0, 6.28)) * np.exp(-t * (1 + i * .35) / tau) * (bright ** (i * .35)) * r.uniform(.5, 1)
    return x / 3 * np.minimum(1, t / .0006)
def add(buf, x, at, g=1., pan=0.):
    i = int(round(at * SR)); x = np.asarray(x); x = np.vstack([x, x]) if x.ndim == 1 else x
    m = min(x.shape[1], buf.shape[1] - i)
    if m > 0: buf[0, i:i + m] += x[0, :m] * g * min(1, 1 - pan); buf[1, i:i + m] += x[1, :m] * g * min(1, 1 + pan)
def fx(x, *chain): x = np.asarray(x, np.float32); x = np.vstack([x, x]) if x.ndim == 1 else x; return Pedalboard(list(chain))(x, SR).astype(np.float64)
def room(x, size=.6, wet=.25, damp=.5): return fx(x, Reverb(room_size=size, wet_level=wet, dry_level=1 - wet * .5, damping=damp, width=1))
def peak(x, to=.9): return x * (to / max(1e-9, np.abs(x).max()))
def rms(x): return 20 * np.log10(max(1e-9, np.sqrt(np.mean(x ** 2))))
