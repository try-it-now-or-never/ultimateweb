"""Zvuk pro short „Poslední minuta“ (35 s) – hravý komiksový orchestr s tikajícími hodinami."""
from synth import *

def squeak(dur=0.09, f0=1900, f1=2500):
    t = tt(dur); p = t / dur; f = f0 + (f1 - f0) * p + 60 * np.sin(TAU * 32 * t)
    ph = TAU * np.cumsum(f) / SR
    return np.sin(ph) * np.sin(np.pi * p) ** 1.2

def pop(dur=0.09, f0=320, f1=900):
    t = tt(dur); p = t / dur; f = f0 * (f1 / f0) ** p
    ph = TAU * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 18) * env_ar(len(t), 0.003, 0.02)

def build(path):
    DUR = 35.0; B = 0.5; E8 = 0.25; S16 = 0.125
    m = Mix(DUR)
    def n(x): return note(x)
    C2, D2, E2, F2, G2, A2, Bb1, Ab1 = [n(x) for x in ('C2', 'D2', 'E2', 'F2', 'G2', 'A2', 'Bb1', 'G#1')]
    Cmaj = [C2, G2, n('E3')]; Fmaj = [F2, n('C3'), n('A3')]; Gmaj = [G2, D2 * 2, n('B2')]; Amin = [A2, n('E3'), n('C4')]; Fmin = [F2, n('C3'), n('G#3')]

    def tick_pair(tp, gain=0.36, pan=0.25):
        m.add(tp, tock(), gain, pan)

    # ---------- 0–1.25 hook: tik-tak nad tabulí ----------
    for i, tp in enumerate([0.05, 0.26, 0.47, 0.68, 0.89, 1.10]):
        m.add(tp, tick(i % 2 == 0, 0.045), 0.52, 0.2 if i % 2 == 0 else -0.2)
    m.add(0.0, sub(C2, 1.25, amp=0.22, attack=0.1, release=0.08), 0.46)
    m.add(0.0, pad([n('C4'), n('E4'), n('G4')], 1.25, attack=0.15, release=0.1, amp=0.22, bright=0.2), 0.42)
    m.add(0.55, riser(0.68, 300, 1400, 0.35), 0.3)

    # ---------- 1.25–2.2 bublina „JEŠTĚ NĚCO DODÁM!“ ----------
    for k, (tp, ch) in enumerate([(1.27, [n('C4'), n('E4'), n('G4'), n('C5')]), (1.47, [n('D4'), n('F4'), n('A4'), n('D5')]), (1.67, [n('E4'), n('G4'), n('B4'), n('E5')])]):
        m.add(tp, stab(ch, 0.5, decay=4.5), 0.36 + 0.04 * k)
        m.add(tp, kick(0.42, 130, 52, 22), 0.7 + 0.08 * k, 0.0)
        m.add(tp, pop(0.07, 420, 1000), 0.2, 0.2)
    m.add(1.24, impact(0.8, 62, 0.4), 0.6)
    m.add(1.26, crash(1.0, 4.0), 0.24)
    m.add(1.9, boing(0.42, 210), 0.28, 0.25)
    m.add(1.22, whoosh(0.38, True), 0.36)

    # ---------- 2.2–6.6 třída: čekání na zvonění ----------
    t0, t1 = 2.2, 6.6
    bars = [(2.2, Cmaj, C2), (4.2, Fmaj, F2), (5.2, Gmaj, G2), (5.8, Cmaj, C2), (6.3, Fmaj, F2)]
    end = [2.2, 4.2, 5.2, 5.8, 6.3, 6.6]
    for bi, (s0, ch, root) in enumerate(bars):
        dur = end[bi + 1] - s0
        m.add(s0, pad(ch, dur, attack=0.05, release=0.15, amp=0.2, bright=0.3), 0.4)
        # basa (pizzicato)
        for i, on in enumerate([1, 0, 1, 0, 1, 0, 1, 1]):
            tp = s0 + i * E8
            if tp < end[bi + 1] and on: m.add(tp, pluck(root, 0.26, 7.0, 0.25), 0.4, -0.1)
        # ukulele strum na 2. a 4. dobu
        for q in (1, 3):
            tp = s0 + q * B
            if tp + 0.05 < end[bi + 1]:
                for k, f in enumerate([ch[0] * 4, ch[1] * 2, ch[2] * 2]):
                    m.add(tp + k * 0.016, pluck(f, 0.22, 9.0, 0.4), 0.16, 0.3)
        # xylofonová melodička
        mel = [('C5', 0), ('E5', 1), ('G5', 2), ('E5', 3), ('A5', 4), ('G5', 5), ('E5', 6), ('D5', 7)]
        for name, i in mel:
            tp = s0 + i * E8
            if tp + 0.1 < end[bi + 1] and bi < 4: m.add(tp, marimba(n(name) * (1.0 if bi < 2 else 1.0), 0.3, 10), 0.26, 0.25 if i % 2 else -0.25)
    for q in range(9):
        tp = 2.2 + q * B
        if tp < 6.55:
            m.add(tp, kick(0.4, 120, 48, 24), 0.46)
            if q % 2 == 1: m.add(tp, clap(0.22), 0.28, 0.1)
    # tikající hodiny pokračují
    for i in range(28):
        tp = 2.2 + 0.5 + i * 0.25
        if tp < 15.9: m.add(tp, tick(i % 2 == 0, 0.04), 0.26, 0.2 if i % 2 == 0 else -0.2)
    # skřípání křídou
    for tp in (2.75, 3.55, 4.38, 5.15, 5.95, 6.48):
        m.add(tp, squeak(0.08, 2000, 2650), 0.14, 0.15)
    m.add(4.72, growl(0.55, 58), 0.3, -0.15)  # kručení v břiše
    m.add(6.55, riser(0.4, 250, 900, 0.4), 0.3)

    # ---------- 6.6–11.0 čas letí (12:00, 18:00, Pondělí) ----------
    t0, t1 = 6.6, 11.0
    seqs = [('C5', 'G5', 'E5', 'C5', 'A4', 'F4', 'D4', 'C4'), ('D5', 'A5', 'F5', 'D5', 'B4', 'G4', 'E4', 'D4'), ('E5', 'B5', 'G5', 'E5', 'C5', 'A4', 'F4', 'E4')]
    for bar in range(4):
        s0 = t0 + bar * 1.1
        if s0 >= t1: break
        for i in range(4):
            tp = s0 + i * B
            if tp >= t1: break
            m.add(tp, kick(0.34, 140, 50, 22), 0.52 if i % 2 == 0 else 0.36)
            m.add(tp + E8, snare(0.16, 36), 0.22, 0.1)
            m.add(tp + E8 * 1.5, hat(0.05, 110), 0.22, 0.25)
        # běh basa v šestnáctinách
        root = [C2, F2, G2, C2][bar]
        for i in range(8):
            tp = s0 + i * E8
            if tp < t1 and i < 8: m.add(tp, pluck(root * (2 if i % 2 else 1), 0.2, 8), 0.34 if i % 2 == 0 else 0.24, -0.1)
        run = seqs[bar % 3]
        for i, name in enumerate(run):
            tp = s0 + i * S16
            if tp < t1: m.add(tp, marimba(n(name), 0.22, 12), 0.26, -0.3 + i * 0.08)
        m.add(s0, whoosh(0.55, True, 0.8), 0.3)
        m.add(s0, stab([root * 2, root * 3, root * 4], 0.4, 5), 0.14)
    m.add(8.32, boing(0.5, 190), 0.34, 0.2)
    for i, tp in enumerate([6.6, 7.8, 9.0, 10.2]):
        m.add(tp, tick(True, 0.045), 0.34, 0.2)
    m.add(10.8, riser(0.25, 400, 1300, 0.4), 0.3)

    # ---------- 11.0–15.8 roční období ----------
    t0, t1 = 11.0, 15.8
    cprog = [(11.0, Cmaj, C2, 'C'), (12.1, Fmaj, F2, 'F'), (13.15, Amin, A2, 'A'), (14.2, Gmaj, G2, 'G')]
    for ci, (s0, ch, root, nm) in enumerate(cprog):
        nxt = cprog[ci + 1][0] if ci + 1 < len(cprog) else t1
        dur = nxt - s0
        m.add(s0, crash(1.2, 3.6), 0.22 + 0.03 * ci)
        m.add(s0, pad(ch, dur, attack=0.05, release=0.2, amp=0.24, bright=0.35), 0.44)
        nb = int(dur / B)
        for bi in range(nb + 1):
            tp = s0 + bi * B
            if tp >= nxt - 0.08: break
            m.add(tp, kick(0.36, 125, 48, 24), 0.5)
            m.add(tp + E8, hat(0.055, 105), 0.24, 0.3)
            m.add(tp + E8, clap(0.2), 0.22, -0.15)
            for i, on in enumerate([1, 0, 1, 0, 1, 0, 1, 1]):
                tt2 = tp + i * E8
                if tt2 < nxt - 0.05 and on: m.add(tt2, pluck(root, 0.24, 7.0, 0.3), 0.38)
            for i, name in enumerate(['E5', 'G5', 'A5', 'G5', 'C6', 'G5', 'A5', 'E5']):
                tt2 = tp + i * E8
                if tt2 < nxt - 0.05: m.add(tt2, marimba(n(name), 0.26, 11), 0.24, 0.3 if i % 2 else -0.3)
        m.add(s0 + 0.25, snare(0.2, 28), 0.26, 0.15)
        m.add(s0 + 0.75, snare(0.2, 28), 0.3, 0.15)
    m.add(11.05, whoosh(0.6, True, 0.7), 0.3)
    # zima: vítr a sníh
    t = tt(1.05); wind = lowpass(rng.standard_normal(len(t)), 700) * (0.5 + 0.5 * np.sin(TAU * 1.2 * t) ** 2)
    m.add(13.15, wind * env_ar(len(t), 0.2, 0.25), 0.3, 0.0)
    t = tt(0.7); leaf = highpass(lowpass(rng.standard_normal(len(t)), 4500)) * (0.5 + 0.5 * np.abs(np.sin(TAU * 7 * t)))
    m.add(12.15, leaf * env_ar(len(t), 0.1, 0.3), 0.12, -0.25)
    m.add(14.25, boing(0.5, 175), 0.36, -0.2)
    m.add(14.6, growl(0.5, 62), 0.3, 0.1)
    m.add(15.35, riser(0.45, 200, 900, 0.5), 0.38)

    # ---------- 15.8–20.6 hluboký čas (50/100 let, éra 0/1/2) ----------
    m.add(15.8, impact(1.8, 52, 0.45), 0.85)
    for s0, ch in [(15.8, Fmin), (17.0, [D2, n('A2'), n('F3'), n('D4')]), (18.2, [Bb1 * 2, F2 * 2, n('Bb2'), n('D3')]), (19.4, Fmin)]:
        m.add(s0, stab(ch, 1.0, decay=2.2), 0.3)
        m.add(s0, pad(ch, 1.25, attack=0.08, release=0.25, amp=0.32, bright=0.4, detune=0.012), 0.46)
        m.add(s0, sub(ch[0], 1.2, amp=0.32, attack=0.03, release=0.2), 0.5)
    for tp in (15.8, 16.3, 17.8, 18.3, 19.6):
        m.add(tp, kick(0.9, 95, 38, 7, 0.1), 0.62)
    m.add(16.55, whoosh(0.85, True, 0.8), 0.38)
    m.add(16.6, riser(1.15, 150, 900, 0.4), 0.32)
    # rachot a padající omítka
    t = tt(2.7); rumble = lowpass(rng.standard_normal(len(t)), 160) * (0.6 + 0.4 * np.sin(TAU * 2.3 * t))
    m.add(17.85, rumble * env_ar(len(t), 0.3, 0.6), 0.55, 0.0)
    for i in range(7):
        tp = 17.95 + i * 0.32
        if tp < 20.3: m.add(tp, step(48, 0.22, 0.5), 0.26, -0.3 + i * 0.1)
    # bubnování na poplach
    for i in range(24):
        tp = 18.4 + i * 0.09
        if tp < 20.55: m.add(tp, snare(0.12, 44), 0.16 + i * 0.012, 0.05)
    m.add(19.0, riser(1.6, 180, 1500, 0.6), 0.48)
    m.add(20.5, tick(False, 0.05), 0.4, 0.0)

    # ---------- 20.6–24.2 A TEĎ… (zpomalení, ticho) ----------
    m.add(20.6, sub(F2 * 0.5, 3.6, amp=0.24, attack=0.2, release=0.15), 0.44)
    m.add(20.62, pad([n('F3'), n('C4')], 3.55, attack=0.5, release=0.15, amp=0.24, bright=0.12, lfo=0.2), 0.42)
    for tp in (20.7, 21.25, 21.75, 22.2, 22.65, 23.05, 23.45, 23.85):
        m.add(tp, heartbeat(0.9 if tp < 22 else 0.75), 0.52)
    m.add(20.95, impact(1.6, 56, 0.35), 0.8)
    m.add(20.95, stab([F2, n('C3'), n('G#3'), n('C4')], 1.0, decay=2.4), 0.26)
    m.add(20.97, crash(0.8, 4.5), 0.16)
    for i, tp in enumerate([21.5, 22.0]):
        m.add(tp, tick(i % 2 == 0, 0.05), 0.34, 0.25)
    m.add(22.5, creak(1.6, 85, 140), 0.3, -0.2)
    m.add(23.25, riser(0.9, 160, 800, 0.4), 0.3)

    # ---------- 24.2–29.3 zvrat: učitelka, zlatý zvonek, CRRRR! ----------
    # plížení učitelky
    for i, name in enumerate(['C2', 'D#2', 'F2', 'G2', 'C2', 'D#2']):
        tp = 24.25 + i * 0.5
        m.add(tp, pluck(n(name), 0.3, 7, 0.3), 0.42, -0.1)
        m.add(tp + E8, tick(i % 2 == 0, 0.04), 0.3, 0.25)
    for i, name in enumerate(['G4', 'G#4', 'G4', 'A4']):
        m.add(24.5 + i * 0.5, marimba(n(name), 0.28, 11), 0.22, 0.3)
    # „Já vím.“ – dva jasné tóny
    m.add(25.5, chime(n('G5'), 0.5, 1.6, 5), 0.26, 0.1); m.add(25.68, chime(n('C6'), 0.8, 1.6, 4), 0.3, 0.1)
    for i in range(20):
        tp = 26.4 + i * 0.085
        m.add(tp, snare(0.1, 46), 0.14 + i * 0.012, 0.05)
    m.add(26.45, pad([F2, n('C3'), n('G#3')], 1.7, attack=0.5, release=0.1, amp=0.3, bright=0.3), 0.44)
    m.add(26.5, riser(1.6, 180, 1700, 0.6), 0.46)
    for tp in (26.9, 27.4, 27.85): m.add(tp, heartbeat(0.9), 0.5)
    # zlatý zvonek: CRRRR!
    m.add(28.1, impact(1.4, 60, 0.5), 0.82)
    m.add(28.08, crash(1.6, 2.6), 0.34)
    for i in range(9):
        tp = 28.1 + i * 0.135
        m.add(tp, chime(n('A6'), 0.7, 2.4, 5.0, 2.4), 0.3 - i * 0.012, -0.15 + (i % 3) * 0.15)
        m.add(tp, chime(n('A7'), 0.35, 1.0, 9.0, 1.5), 0.1, 0.0)
    for i in range(13):
        tp = 28.72 + i * 0.046
        if tp < 29.28: m.add(tp, step(74, 0.1, 0.35), 0.32, -0.35 + (i % 5) * 0.17)
    m.add(28.85, whoosh(0.5, True, 1.0), 0.4)
    m.add(29.05, squeak(0.12, 2400, 1500), 0.1, -0.3)

    # ---------- 29.3–30.8 ticho, káva ----------
    m.add(29.3, pad([F2, n('C3'), n('E3'), n('A3')], 1.55, attack=0.12, release=0.35, amp=0.26, bright=0.25, lfo=0.2), 0.46)
    m.add(29.3, sub(F2, 1.5, amp=0.2, attack=0.1, release=0.3), 0.42)
    for i, name in enumerate(['A4', 'C5', 'E5']):
        m.add(29.45 + i * 0.42, pluck(n(name), 0.6, 6, 0.35), 0.24, 0.3 - i * 0.1)
    m.add(29.68, slurp(0.3), 0.3, 0.15)
    for tp in (29.6, 30.25): m.add(tp, tick(tp == 29.6, 0.05), 0.26, 0.25)

    # ---------- 30.8–32.8 „A JEŠTĚ NĚCO DODÁM…“ ----------
    m.add(30.85, pop(0.12, 260, 880), 0.36, 0.0)
    m.add(30.85, whoosh(0.5, True, 0.6), 0.28)
    m.add(30.8, pad([F2, n('C3'), n('G#3')], 2.0, attack=0.3, release=0.1, amp=0.3, bright=0.2, lfo=0.25), 0.46)
    m.add(30.8, sub(F2 * 0.5, 2.0, amp=0.3, attack=0.1, release=0.1), 0.48)
    for tp in (31.05, 31.55, 32.02, 32.42):
        m.add(tp, heartbeat(0.95), 0.56)
    m.add(31.3, growl(0.6, 56), 0.34, 0.0)
    m.add(31.85, kick(0.85, 92, 38, 8, 0.1), 0.6)
    m.add(31.3, riser(1.48, 170, 1300, 0.55), 0.46)
    for tp in (31.0, 31.75, 32.25): m.add(tp, tick(True, 0.05), 0.28, 0.25)

    # ---------- 32.8–35.0 smyčka: stejný hook ----------
    for i, tp in enumerate([32.85, 33.06, 33.27, 33.48, 33.69, 33.90]):
        m.add(tp, tick(i % 2 == 0, 0.045), 0.52, 0.2 if i % 2 == 0 else -0.2)
    m.add(32.8, sub(C2, 1.25, amp=0.22, attack=0.1, release=0.08), 0.46)
    m.add(32.8, pad([n('C4'), n('E4'), n('G4')], 1.25, attack=0.15, release=0.1, amp=0.22, bright=0.2), 0.42)
    m.add(33.35, riser(0.68, 300, 1400, 0.35), 0.3)
    for k, (tp, ch) in enumerate([(34.06, [n('C4'), n('E4'), n('G4'), n('C5')]), (34.26, [n('D4'), n('F4'), n('A4'), n('D5')]), (34.46, [n('E4'), n('G4'), n('B4'), n('E5')])]):
        m.add(tp, stab(ch, 0.5, decay=4.5), 0.36 + 0.04 * k); m.add(tp, kick(0.42, 130, 52, 22), 0.7 + 0.06 * k)
    m.add(34.04, impact(0.8, 62, 0.4), 0.6)
    m.add(34.05, crash(0.9, 4.2), 0.22)
    m.add(34.68, boing(0.3, 210), 0.24, 0.25)
    f = sec(0.05); m.buf[-f:] *= np.linspace(1, 0.55, f)[:, None]
    m.finish(path, peak=0.89, rms_target=0.13)
    return m

if __name__ == '__main__':
    import sys
    build(sys.argv[1] if len(sys.argv) > 1 else '../out/posledni-minuta.wav')
