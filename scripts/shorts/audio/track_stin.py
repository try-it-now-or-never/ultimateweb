"""Zvuk pro short „Stín, který mě předběhl“ (36 s) – hřejivá magická hudba."""
from synth import *

def build(path):
    DUR = 36.0; B = 0.5556; E8 = B / 2; Q = B / 4; BAR = B * 4
    m = Mix(DUR)
    def n(x): return note(x)
    F2, C2, D2, Bb1, G2, A2 = [n(x) for x in ('F2', 'C2', 'D2', 'Bb1', 'G2', 'A2')]
    Fmaj = [F2, C2 * 2, n('A2'), n('C3')]; Cmaj = [C2, n('G2'), n('E3'), n('C3')]; Dmin = [D2, n('A2'), n('F3'), n('D3')]; Bbmaj = [Bb1 * 2, F2, n('Bb2'), n('D3')]
    prog = [('F', Fmaj, F2), ('C', Cmaj, C2), ('Dm', Dmin, D2), ('Bb', Bbmaj, Bb1)]

    # ---------- 0–2.4 hook: podvečer, boty, odtržení stínu ----------
    m.add(0.0, pad([n('F3'), n('A3'), n('C4'), n('E4')], 2.6, attack=0.4, release=0.6, amp=0.32, bright=0.3, lfo=0.3), 0.5)
    m.add(0.0, sub(F2, 2.4, amp=0.26, attack=0.3, release=0.4), 0.5)
    for tp in (0.22, 0.62, 1.0):
        m.add(tp, step(74, 0.16, 0.3), 0.4, 0.1 if tp != 0.62 else -0.1)
    # odtržení: whoosh nahoru + jiskry
    m.add(0.58, whoosh(0.95, True, 1.0), 0.5)
    m.add(0.85, riser(0.75, 500, 1800, 0.2), 0.22)
    for i, f in enumerate([n('C6'), n('E6'), n('G6'), n('C7'), n('A6')]):
        m.add(1.05 + i * 0.085, chime(f, 0.7, 1.6, 4.0), 0.15, -0.4 + i * 0.2)
    for tp in (1.55, 1.9):
        m.add(tp, marimba(n('F5'), 0.4, 9), 0.2, 0.25)
    m.add(2.0, riser(0.42, 300, 1100, 0.4), 0.32)

    # ---------- 2.4–7.2 honička zlatým městem ----------
    t0, t1 = 2.4, 7.06
    bars = int((t1 - t0) / BAR) + 1
    for bi in range(bars):
        s0 = t0 + bi * BAR
        name, ch, root = prog[bi % 4]
        if s0 >= t1: break
        m.add(s0, pad(ch, BAR, attack=0.06, release=0.25, amp=0.26, bright=0.35, lfo=0.0), 0.45)
        m.add(s0, sub(root, BAR, amp=0.28, attack=0.02, release=0.2), 0.46)
        # basa – skákavý rytmus
        for i, on in enumerate([1, 0, 1, 1, 0, 1, 1, 0]):
            tp = s0 + i * E8
            if tp >= t1 or not on: continue
            m.add(tp, pluck(root * 2, 0.3, decay=5.5, bright=0.3), 0.34, 0.0)
            m.add(tp, bass(root, 0.26, decay=4.5), 0.3)
        # marimba arpeggio (8 not)
        arp = [ch[0] * 4, ch[2] * 2, ch[1] * 4, ch[3] * 2, ch[0] * 4, ch[3] * 2, ch[1] * 4, ch[2] * 2]
        for i, f in enumerate(arp):
            tp = s0 + i * E8
            if tp >= t1: continue
            m.add(tp, marimba(f, 0.38, 8.5), 0.3, 0.32 if i % 2 else -0.32)
        # bicí
        for q in range(4):
            tp = s0 + q * B
            if tp >= t1: break
            if q in (0, 2): m.add(tp, kick(decay=19, f0=140), 0.6)
            if q in (0, 2): m.add(tp + E8, kick(decay=24, f0=130), 0.3)
            if q in (1, 3): m.add(tp, clap(0.28), 0.4, 0.1)
        for i in range(8):
            tp = s0 + i * E8
            if tp < t1: m.add(tp + Q, hat(0.06, 100), 0.2, 0.3 if i % 2 else -0.3)
    # flétnová melodie
    mel = [('C5', 0.0, 0.52), ('D5', 0.6, 0.52), ('F5', 1.2, 0.52), ('A5', 1.8, 0.75), ('G5', 2.75, 0.5), ('F5', 3.35, 0.5), ('E5', 3.95, 0.5), ('C5', 4.45, 0.5)]
    for name, off, dur in mel:
        tp = 2.4 + off
        if tp < 7.0: m.add(tp, flute(n(name), dur, 5.2, amp=0.85), 0.3, -0.1)
    # kroky obou běžců, prách
    for i in range(17):
        tp = 2.5 + i * 0.262
        if tp < 7.05: m.add(tp, step(66, 0.12, 0.25), 0.24, 0.2 if i % 2 else -0.2)
    for i in range(9):
        tp = 3.3 + i * 0.46
        if tp < 6.9: m.add(tp, step(60, 0.12, 0.2), 0.16, -0.3)
    m.add(3.78, chime(n('A5'), 0.6, 2.0, 5), 0.26, 0.2); m.add(3.92, chime(n('C6'), 0.6, 2.0, 5), 0.22, 0.3)
    m.add(2.38, whoosh(0.5, True), 0.34); m.add(6.75, riser(0.45, 300, 1200, 0.4), 0.3)

    # ---------- 7.2–11.4 nemocnice za soumraku ----------
    m.add(7.2, impact(1.0, 70, 0.25), 0.35)
    m.add(7.2, pad([n('A3'), n('C4'), n('E4')], 2.2, attack=0.25, release=0.4, amp=0.34, bright=0.25, lfo=0.3), 0.5)
    m.add(7.2, sub(A2, 4.1, amp=0.26, attack=0.2, release=0.5), 0.5)
    m.add(9.4, pad([n('F3'), n('A3'), n('C4')], 2.1, attack=0.4, release=0.5, amp=0.32, bright=0.22, lfo=0.25), 0.48)
    # stín doběhne a vklouzne pod dveře
    for i in range(6): m.add(7.35 + i * 0.13, step(64, 0.12, 0.2), 0.26 - i * 0.02, 0.15)
    m.add(9.0, whoosh(0.65, False, 0.8), 0.4); m.add(9.35, chime(n('F5'), 0.7, 1.8, 4.5), 0.2, 0.25)
    # Matěj doběhne, funí, jde k prahu
    for i in range(11):
        tp = 8.5 + i * 0.29
        if tp < 10.15: m.add(tp, step(72, 0.14, 0.3), 0.3 + 0.05 * (i % 2), -0.15 if i % 2 else 0.15)
    for i in range(4):
        tp = 10.5 + i * 0.22
        m.add(tp, step(70, 0.15, 0.22), 0.24, 0.1)
    for i, f in enumerate([n('A4'), n('C5'), n('E5'), n('F5')]):
        m.add(8.4 + i * 0.62, marimba(f, 0.6, 6.5), 0.24, 0.25 if i % 2 else -0.25)
    for tp in (8.7, 9.0, 9.35, 9.75, 10.2, 10.7, 11.0):
        m.add(tp, heartbeat(0.8), 0.4)

    # ---------- 11.4–14.6 chodba ----------
    m.add(11.4, pad([D2 * 2, n('A2'), n('F3'), n('C4')], 3.25, attack=0.4, release=0.5, amp=0.3, bright=0.3, lfo=0.25), 0.48)
    m.add(11.4, sub(D2, 3.2, amp=0.24, attack=0.2, release=0.4), 0.46)
    for i, tp in enumerate([11.75, 12.25, 12.72, 13.2, 13.68, 14.15]):
        m.add(tp, step(66, 0.16, 0.2), 0.3, -0.1 if i % 2 else 0.1)
    for i in range(4):
        m.add(11.6 + i * 0.7, marimba([n('D5'), n('F5'), n('A5'), n('F5')][i], 0.5, 7), 0.2, 0.3 if i % 2 else -0.3)
    for tp in (12.9, 13.8, 14.45):
        m.add(tp, chime(n('A5'), 0.16, 0.4, 22), 0.16, 0.15)  # monitor
    m.add(12.65, whoosh(0.65, False, 0.7), 0.32)
    m.add(12.0, heartbeat(0.7), 0.38); m.add(13.3, heartbeat(0.7), 0.38)

    # ---------- 14.6–19.8 pokoj 208: ticho, tep, monitor ----------
    m.add(14.6, pad([D2 * 2, n('A2'), n('F3'), n('E4')], 5.2, attack=0.5, release=0.7, amp=0.32, bright=0.25, lfo=0.2), 0.48)
    m.add(14.6, sub(D2, 5.2, amp=0.27, attack=0.15, release=0.6), 0.48)
    tmon = 14.9
    while tmon < 19.7:
        m.add(tmon, chime(n('A5'), 0.15, 0.35, 24), 0.2, 0.25); m.add(tmon + 0.09, chime(n('G5'), 0.12, 0.35, 28), 0.12, 0.2); tmon += 0.74
    for tp in np.arange(15.05, 19.8, 0.72):
        m.add(float(tp), heartbeat(0.95), 0.55, -0.1)
    for i, name in enumerate(['F4', 'A4', 'C5', 'A4', 'D5', 'C5', 'A4', 'F4']):
        m.add(15.0 + i * 0.6, marimba(n(name), 0.9, 4.5), 0.22, 0.25 if i % 2 else -0.25)
    m.add(14.6, whoosh(0.45, False, 0.6), 0.3)

    # ---------- 19.8–22.6 A TEĎ… (ticho) ----------
    m.add(19.8, pad([D2 * 2, n('A2'), n('E3')], 2.8, attack=0.5, release=0.15, amp=0.28, bright=0.15, lfo=0.2), 0.42)
    m.add(19.8, sub(D2, 2.75, amp=0.25, attack=0.2, release=0.1), 0.44)
    for tp in (19.95, 20.45, 20.92, 21.36, 21.78, 22.16, 22.42):
        m.add(tp, heartbeat(1.0), 0.62, 0.0)
    for tp in (20.1, 21.1, 21.9):
        m.add(tp, chime(n('A5'), 0.14, 0.35, 24), 0.15, 0.25)
    m.add(21.2, riser(1.35, 500, 2200, 0.15), 0.25)
    for i in range(6):
        m.add(21.5 + i * 0.14, chime(n('E6') * (1 + i * 0.03), 0.5, 1.2, 6), 0.09 + i * 0.02, -0.3 + i * 0.12)
    m.add(22.55, noise(0.1) * 0.2, 0.2)

    # ---------- 22.6–29.2 probuzení a objetí ----------
    # rozpouštění stínu: stoupající jiskry
    for i in range(12):
        m.add(22.7 + i * 0.06, chime(n('F6') * (1 + 0.04 * i), 0.6, 1.6, 5.0), 0.12 + 0.008 * i, -0.4 + i * 0.07)
    m.add(22.65, whoosh(1.1, True, 0.7), 0.34)
    # monitor zrychlí
    for i, tp in enumerate([23.05, 23.3, 23.52, 23.72, 23.88, 24.0]):
        m.add(tp, chime(n('A5'), 0.12, 0.35, 26), 0.18, 0.25)
    # nádech
    m.add(23.82, whoosh(0.45, True, 0.5), 0.26)
    # velký teplý nástup
    m.add(24.0, impact(1.6, 55, 0.22), 0.42)
    m.add(24.0, pad([F2, C2 * 2, n('A2'), n('C3'), n('E3'), n('A3')], 2.7, attack=0.5, release=0.4, amp=0.42, bright=0.35, lfo=0.3), 0.56)
    m.add(24.0, sub(F2, 2.6, amp=0.3, attack=0.1, release=0.3), 0.5)
    m.add(24.0, crash(1.6, 2.8), 0.22)
    # jemné slzy štěstí
    for i, name in enumerate(['F5', 'A5', 'C6']):
        m.add(24.25 + i * 0.25, chime(n(name), 0.9, 1.6, 4), 0.14, -0.3 + i * 0.3)
    # od 25.2 plná vřelá hudba
    sections = [(25.2, 2.22, [Fmaj, Cmaj]), (27.42, 1.78, [Bbmaj, Cmaj])]
    for s0, dur, chs in sections:
        nb = int(dur / B)
        for bi in range(nb):
            tb = s0 + bi * B
            ch = chs[bi % len(chs)]
            if bi == 0: m.add(tb, pad(ch, min(B * 2, dur - bi * B), attack=0.08, release=0.25, amp=0.3, bright=0.4), 0.46)
            m.add(tb, kick(decay=20, f0=120), 0.5 if tb < 28.7 else 0.36)
            if bi % 2 == 1: m.add(tb, clap(0.26), 0.3, 0.1)
            m.add(tb + E8, hat(0.06, 95), 0.16, 0.25)
            for i, on in enumerate([1, 0, 1, 1, 0, 1, 1, 0]):
                tp = tb + i * E8
                if tp < s0 + dur and on: m.add(tp, bass(ch[0], 0.26, decay=4.2, amp=0.8), 0.32)
    mel2 = [('A4', 25.2, 0.52), ('C5', 25.76, 0.52), ('F5', 26.32, 0.52), ('E5', 26.88, 0.52), ('D5', 27.45, 0.52), ('F5', 28.0, 0.52), ('G5', 28.3, 0.4), ('A5', 28.62, 0.55)]
    for name, tp, dur in mel2: m.add(tp, flute(n(name), dur, 5.4, amp=1.0), 0.32, -0.15)
    for i, name in enumerate(['F5', 'A5', 'C6', 'F6']):
        m.add(25.2 + i * 0.14, chime(n(name), 0.8, 1.7, 4.2), 0.15, -0.35 + i * 0.23)
    m.add(28.75, riser(0.45, 300, 1300, 0.4), 0.3)

    # ---------- 29.2–33.4 ráno před nemocnicí ----------
    t0, t1 = 29.2, 33.35
    bars = int((t1 - t0) / BAR) + 1
    for bi in range(bars):
        s0 = t0 + bi * BAR
        name, ch, root = prog[bi % 4]
        if s0 >= t1: break
        m.add(s0, pad(ch, BAR, attack=0.08, release=0.25, amp=0.3, bright=0.4), 0.46)
        m.add(s0, sub(root, BAR, amp=0.26, attack=0.02, release=0.2), 0.44)
        for i, on in enumerate([1, 0, 1, 1, 0, 1, 1, 0]):
            tp = s0 + i * E8
            if tp >= t1 or not on: continue
            m.add(tp, bass(root, 0.27, decay=4.3), 0.32); m.add(tp, pluck(root * 2, 0.3, 5.8, 0.3), 0.28)
        arp = [ch[0] * 4, ch[2] * 2, ch[1] * 4, ch[3] * 2, ch[0] * 4, ch[3] * 2, ch[1] * 4, ch[2] * 2]
        for i, f in enumerate(arp):
            tp = s0 + i * E8
            if tp < t1: m.add(tp, marimba(f, 0.4, 8), 0.28, 0.3 if i % 2 else -0.3)
        for q in range(4):
            tp = s0 + q * B
            if tp >= t1: break
            m.add(tp, kick(decay=21, f0=128), 0.48)
            if q in (1, 3): m.add(tp, clap(0.26), 0.28, 0.1)
            m.add(tp + E8, hat(0.06, 100), 0.18, 0.25)
    mel3 = [('A5', 29.5, 0.5), ('G5', 30.05, 0.5), ('F5', 30.6, 0.5), ('E5', 31.15, 0.5), ('D5', 31.7, 0.5), ('F5', 32.25, 0.5), ('G5', 32.7, 0.6)]
    for name, tp, dur in mel3: m.add(tp, flute(n(name), dur, 5.5, amp=0.9), 0.3, -0.1)
    # ptáci, mávání
    for i, tp in enumerate([29.55, 30.2, 30.85, 31.45, 32.1, 32.75]):
        for k in range(2): m.add(tp + k * 0.11, bird(0.18, 2500 + (i % 3) * 240 + k * 160), 0.13, -0.5 + (i % 4) * 0.3)
    for i, f in enumerate([n('E6'), n('G6'), n('A6')]):
        m.add(30.42 + i * 0.1, chime(f, 0.6, 1.6, 5), 0.16, 0.25)

    # ---------- 33.4–35.0 návrat honičky; 35.0–36.0 smyčka (intro) ----------
    s0 = 33.4
    m.add(s0, pad([F2, n('A2'), n('C3')], 1.62, attack=0.06, release=0.2, amp=0.26, bright=0.35), 0.45)
    for i, on in enumerate([1, 0, 1, 1, 0, 1, 1, 0]):
        tp = s0 + i * E8
        if tp < 35.0 and on: m.add(tp, bass(F2, 0.25, decay=4.5), 0.32)
    for i, f in enumerate([F2 * 4, n('C4'), n('A3'), n('C4'), F2 * 4, n('C4'), n('A3'), n('C4')]):
        tp = s0 + i * E8
        if tp < 35.0: m.add(tp, marimba(f, 0.36, 8.5), 0.28, 0.3 if i % 2 else -0.3)
    for q in range(3):
        tp = s0 + q * B
        if tp >= 35.0: break
        m.add(tp, kick(decay=19, f0=140), 0.55); m.add(tp + E8, hat(0.06, 100), 0.2, 0.25)
    for i in range(6): m.add(s0 + 0.1 + i * 0.13, step(66, 0.12, 0.25), 0.24, 0.15 if i % 2 else -0.15)
    m.add(33.38, whoosh(0.45, True), 0.32)
    # smyčka: stejné intro jako 0–1.0 s
    m.add(35.0, pad([n('F3'), n('A3'), n('C4'), n('E4')], 1.05, attack=0.18, release=0.3, amp=0.32, bright=0.3, lfo=0.3), 0.5)
    m.add(35.0, sub(F2, 1.0, amp=0.26, attack=0.15, release=0.2), 0.5)
    for tp in (35.22, 35.62):
        m.add(tp, step(74, 0.16, 0.3), 0.4, 0.1 if tp != 35.62 else -0.1)
    m.add(35.58, whoosh(0.42, True, 1.0), 0.36)
    f = sec(0.06); m.buf[-f:] *= np.linspace(1, 0.5, f)[:, None]
    m.finish(path, peak=0.89, rms_target=0.13)
    return m

if __name__ == '__main__':
    import sys
    build(sys.argv[1] if len(sys.argv) > 1 else '../out/stin.wav')
