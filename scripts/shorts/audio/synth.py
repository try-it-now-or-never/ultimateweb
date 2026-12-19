"""Synth helpers for ultimateweb shorts – pure numpy, 48 kHz stereo, WAV out."""
import numpy as np, wave, os, math
SR = 48000
rng = np.random.default_rng(20261219)
TAU = 2 * math.pi

def tt(dur):
    return np.arange(int(round(SR * dur))) / SR

def sec(n):
    return int(round(n * SR))

class Mix:
    def __init__(self, dur):
        self.dur = dur
        self.buf = np.zeros((sec(dur) + SR, 2), dtype=np.float64)
    def add(self, start, sig, gain=1.0, pan=0.0):
        if sig is None or len(sig) == 0: return
        i0 = sec(max(0.0, start))
        i1 = min(len(self.buf), i0 + len(sig))
        if i1 <= i0: return
        n = i1 - i0
        s = sig[:n]
        if s.ndim == 1:
            a = (pan + 1) * math.pi / 4
            st = np.stack([s * math.cos(a), s * math.sin(a)], axis=1) * 1.4142
        else:
            st = s[:n]
        self.buf[i0:i1] += st * gain
    def finish(self, path, peak=0.89, rms_target=0.13):
        buf = self.buf[:sec(self.dur)].copy()
        # jemný fade na konci (žádné klapnutí)
        f = min(sec(0.03), len(buf) // 4)
        if f > 0: buf[-f:] *= np.linspace(1, 0, f)[:, None]
        # soft clip a nastavení hlasitosti
        for _ in range(3):
            pk = np.max(np.abs(buf)) + 1e-12
            rms = np.sqrt(np.mean(buf ** 2)) + 1e-12
            g = min(peak / pk, rms_target / rms) if rms > 0 else 1
            buf *= g
            buf = np.tanh(buf * 1.15) / 1.15
        pk = np.max(np.abs(buf)) + 1e-12
        if pk > peak: buf *= peak / pk
        rms = np.sqrt(np.mean(buf ** 2))
        pcm = np.int16(np.clip(buf, -1, 1) * 32767)
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        with wave.open(path, 'wb') as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
        print(f"  audio {os.path.basename(path)}: {self.dur:.1f}s, peak {20*math.log10(pk):.1f} dBFS, RMS {20*math.log10(rms):.1f} dBFS, size {os.path.getsize(path)/1048576:.2f} MB")

# ---------- základní obálky a oscilátory ----------
def env_ar(n, a=0.01, r=0.05):
    e = np.ones(n)
    na, nr = min(n, sec(a)), min(n, sec(r))
    if na > 1: e[:na] = np.linspace(0, 1, na)
    if nr > 1: e[-nr:] *= np.linspace(1, 0, nr)
    return e

def sine(f, dur, phase=0.0):
    t = tt(dur); return np.sin(TAU * f * t + phase)

def noise(dur):
    return rng.standard_normal(sec(dur)) * 0.5

def lowpass(x, cutoff):
    # jednoduchý klouzavý průměr (moving average) podle cutoff
    n = max(1, int(SR / max(40.0, cutoff) / 2.2))
    if n <= 1: return x
    k = np.ones(n) / n
    return np.convolve(x, k, mode='same')

def highpass(x):
    return np.diff(x, prepend=0.0)

def soft(x, drive=1.0):
    return np.tanh(x * drive) / max(1e-9, drive) * 1.0

# ---------- bicí a efekty ----------
def kick(dur=0.55, f0=155, f1=44, decay=17, click=0.22):
    t = tt(dur); f = f1 + (f0 - f1) * np.exp(-t * 30)
    ph = TAU * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t * decay)
    s += click * np.exp(-t * 420) * rng.standard_normal(len(t))
    return s

def snare(dur=0.28, decay=24, tone=185, noise_amt=0.7):
    t = tt(dur)
    n = highpass(rng.standard_normal(len(t))) * np.exp(-t * decay)
    s = np.sin(TAU * tone * t) * np.exp(-t * 34) * 0.5
    return (n * noise_amt + s) * 0.9

def hat(dur=0.075, decay=85, open_=False):
    d = 0.28 if open_ else dur
    t = tt(d); n = highpass(highpass(rng.standard_normal(len(t))))
    return n * np.exp(-t * (22 if open_ else decay)) * 0.8

def clap(dur=0.32):
    t = tt(dur); n = rng.standard_normal(len(t)); e = np.zeros(len(t))
    for d0, g in [(0.0, 0.7), (0.012, 0.8), (0.026, 0.9)]:
        i = sec(d0); e[i:] += g * np.exp(-t[:len(t) - i] * 38)
    e += 0.35 * np.exp(-t * 15)
    return lowpass(n * e, 5000) * 1.1

def crash(dur=1.8, decay=3.2):
    t = tt(dur); n = highpass(highpass(rng.standard_normal(len(t))))
    return n * np.exp(-t * decay) * 0.9

def tick(high=True, dur=0.05):
    t = tt(dur); f = 1900 if high else 1250
    s = np.sin(TAU * f * t) * np.exp(-t * 160) * 0.8 + highpass(rng.standard_normal(len(t))) * np.exp(-t * 400) * 0.5
    return s

def tock():
    t = tt(0.06); return (np.sin(TAU * 980 * t) + 0.5 * np.sin(TAU * 640 * t)) * np.exp(-t * 130) * 0.8

def step(low=70, dur=0.16, bright=0.35):
    t = tt(dur); f = low + 50 * np.exp(-t * 50); ph = TAU * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 34) + bright * lowpass(rng.standard_normal(len(t)), 3000) * np.exp(-t * 70)

def heartbeat(amp=1.0, dur=0.42):
    t = tt(dur); s = np.zeros(len(t))
    for d0, g in [(0.0, 1.0), (0.15, 0.72)]:
        i = sec(d0); tt2 = t[:len(t) - i]
        s[i:] += g * np.sin(TAU * (64 - 18 * tt2) * tt2) * np.exp(-tt2 * 22)
    return lowpass(s, 220) * amp

def impact(dur=1.8, low=58, bright=0.35):
    t = tt(dur); f = low * 0.55 + low * np.exp(-t * 9)
    ph = TAU * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t * 2.8)
    s += bright * lowpass(rng.standard_normal(len(t)), 1600) * np.exp(-t * 5.5)
    return soft(s, 1.3)

def whoosh(dur=0.8, up=True, bright=1.0):
    t = tt(dur); n = rng.standard_normal(len(t))
    lo = lowpass(n, 900); hi = highpass(lowpass(n, 6000))
    p = t / max(1e-9, dur)
    mixv = p if up else 1 - p
    s = lo * (1 - mixv * 0.7) + hi * mixv * 0.8
    e = np.sin(np.pi * np.clip(p, 0, 1)) ** 1.6
    return s * e * bright

def riser(dur=1.2, f0=180, f1=900, noise_amt=0.5):
    t = tt(dur); p = t / max(1e-9, dur)
    f = f0 * (f1 / f0) ** (p ** 1.6)
    ph = TAU * np.cumsum(f) / SR
    s = np.sin(ph) * 0.5 + (highpass(lowpass(rng.standard_normal(len(t)), 5000))) * p * noise_amt
    return s * (p ** 2.2)

def reverse_riser(dur=1.3):
    return riser(dur, f0=1100, f1=160, noise_amt=0.4)[::-1].copy() if False else riser(dur, f0=120, f1=1400, noise_amt=0.7)

def buzz(dur=0.34, freq=138, rate=27):
    t = tt(dur); am = 0.55 + 0.45 * np.sign(np.sin(TAU * rate * t))
    s = np.sin(TAU * freq * t) * am + 0.25 * np.sin(TAU * freq * 2.02 * t) * am
    e = np.ones(len(t)); na = sec(0.01); e[:na] = np.linspace(0, 1, na); e[-na:] *= np.linspace(1, 0, na)
    return lowpass(s, 1400) * e

def creak(dur=2.4, f0=90, f1=190):
    t = tt(dur); p = t / dur
    f = f0 + (f1 - f0) * p + 18 * np.sin(TAU * 3.1 * t) + 9 * np.sin(TAU * 7.7 * t)
    ph = TAU * np.cumsum(f) / SR
    s = np.sign(np.sin(ph)) * 0.25 + np.sin(ph * 2.0) * 0.2
    return lowpass(s + 0.1 * lowpass(rng.standard_normal(len(t)), 1200), 900) * (0.4 + 0.6 * p) * env_ar(len(t), 0.1, 0.3)

def chime(freq=1760, dur=0.9, index=2.6, decay=3.2, ratio=2.76):
    t = tt(dur); mod = index * np.exp(-t * 4.5) * np.sin(TAU * freq * ratio * t)
    s = np.sin(TAU * freq * t + mod) * np.exp(-t * decay)
    s += 0.3 * np.sin(TAU * freq * 2.0 * t) * np.exp(-t * decay * 1.6)
    return s * env_ar(len(t), 0.002, 0.05)

# ---------- melodické nástroje ----------
def pluck(freq, dur=0.55, decay=6.5, bright=0.45, amp=1.0):
    t = tt(dur)
    s = np.sin(TAU * freq * t) * np.exp(-t * decay)
    s += bright * np.sin(TAU * 2 * freq * t) * np.exp(-t * decay * 1.7)
    s += bright * 0.45 * np.sin(TAU * 3.01 * freq * t) * np.exp(-t * decay * 2.5)
    s += bright * 0.2 * np.sin(TAU * 4.98 * freq * t) * np.exp(-t * decay * 3.6)
    return s * (1 - np.exp(-t * 900)) * amp

def marimba(freq, dur=0.55, decay=7.5, amp=1.0):
    t = tt(dur)
    s = np.sin(TAU * freq * t) * np.exp(-t * decay) + 0.32 * np.sin(TAU * 3.93 * freq * t) * np.exp(-t * decay * 2.0) + 0.12 * np.sin(TAU * 9.2 * freq * t) * np.exp(-t * decay * 3.6)
    return s * (1 - np.exp(-t * 1200)) * amp

def flute(freq, dur=0.5, vib=5.2, amp=1.0, breath=0.06):
    t = tt(dur); p = t / max(1e-9, dur)
    f = freq * (1 + 0.004 * np.sin(TAU * vib * t))
    ph = TAU * np.cumsum(f) / SR
    s = np.sin(ph) + 0.24 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    s += breath * lowpass(rng.standard_normal(len(t)), 3500)
    return s * env_ar(len(t), 0.035, min(0.12, dur * 0.35)) * amp

def bass(freq, dur=0.45, decay=3.0, drive=0.7, amp=1.0):
    t = tt(dur)
    s = np.sin(TAU * freq * t) + 0.35 * np.sin(TAU * 2 * freq * t) + 0.14 * np.sin(TAU * 3 * freq * t)
    e = (1 - np.exp(-t * 140)) * np.exp(-t * decay) * env_ar(len(t), 0.003, 0.03)
    return soft(s * e, 1 + drive) * amp

def sub(freq, dur, amp=1.0, attack=0.02, release=0.3):
    t = tt(dur); s = np.sin(TAU * freq * t) + 0.25 * np.sin(TAU * 2 * freq * t)
    return s * env_ar(len(t), attack, release) * amp

def pad(freqs, dur, attack=0.6, release=0.8, amp=1.0, detune=0.006, bright=0.3, lfo=0.0):
    t = tt(dur); s = np.zeros(len(t))
    for f in freqs:
        for d in (1 - detune, 1.0, 1 + detune):
            ph = TAU * f * d * t + rng.random() * TAU
            s += np.sin(ph) + bright * 0.5 * np.sin(2 * ph + 0.3) + bright * 0.22 * np.sin(3 * ph)
    s /= max(1, len(freqs) * 3)
    if lfo > 0: s *= 1 + 0.12 * np.sin(TAU * lfo * t)
    return s * env_ar(len(t), attack, release) * amp

def stab(freqs, dur=0.7, decay=3.6, amp=1.0):
    t = tt(dur); s = np.zeros(len(t))
    for f in freqs:
        ph = (f * t) % 1.0
        s += 2 * ph - 1 + 0.6 * np.sin(TAU * f * t)
    s /= max(1, len(freqs)); s = lowpass(s, 2600)
    return soft(s * np.exp(-t * decay) * (1 - np.exp(-t * 500)), 1.8) * amp

def growl(dur=0.5, f=68, amp=1.0):
    t = tt(dur); fv = f * (1 + 0.15 * np.sin(TAU * 7 * t) * np.exp(-t * 4))
    ph = np.cumsum(fv) / SR
    s = soft(2 * (ph % 1.0) - 1 + 0.8 * np.sin(TAU * ph), 2.0)
    return lowpass(s, 600) * env_ar(len(t), 0.03, 0.15) * amp

def boing(dur=0.6, f=160, amp=1.0):
    t = tt(dur); fv = f * (1 + 0.55 * np.exp(-t * 6) * np.sin(TAU * 11 * t) + 0.25 * np.exp(-t * 2.2))
    ph = TAU * np.cumsum(fv) / SR
    return np.sin(ph) * np.exp(-t * 4.0) * env_ar(len(t), 0.004, 0.08) * amp

def slurp(dur=0.35):
    t = tt(dur); p = t / dur
    n = lowpass(rng.standard_normal(len(t)), 1500)
    s = n * (0.4 + 0.6 * np.abs(np.sin(TAU * 18 * t))) * np.sin(np.pi * p)
    return s * 0.7

def bird(dur=0.22, f=2600, amp=1.0):
    t = tt(dur); p = t / dur
    fv = f * (1 + 0.32 * np.sin(TAU * 2.2 * p * dur * 9.0) * (1 - p * 0.5))
    ph = TAU * np.cumsum(fv) / SR
    return np.sin(ph) * np.sin(np.pi * p) ** 1.5 * amp

def notes_to_freq(names):
    base = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
    out = []
    for n in names:
        if isinstance(n, (int, float)): out.append(float(n)); continue
        name = n[:-1]; octv = int(n[-1]); out.append(440.0 * 2 ** ((base[name] + (octv - 4) * 12 - 9) / 12))
    return out

def note(name):
    return notes_to_freq([name])[0]
