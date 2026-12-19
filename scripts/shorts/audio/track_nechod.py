"""Zvuk pro short „Nechoď domů“ (34 s) – temný neonový synth-thriller."""
from synth import *

def build(path):
    DUR = 34.0; B = 0.6; E8 = 0.3; S16 = 0.15
    m = Mix(DUR)
    D2, A2, F2, G2, Bb1, C2, D1 = [note(x) for x in ('D2', 'A2', 'F2', 'G2', 'Bb1', 'C2', 'D1')]
    Dm = [D2, A2, F2 * 2]; Bb = [Bb1 * 2, F2 * 2, D2 * 2]; Gm = [G2, D2 * 2, Bb1 * 2]; Cm = [C2, G2, note('D#3')]

    # ---------- 0–3.0 hook: telefon v noci ----------
    m.add(0.0, pad([D2, A2, D2 * 2, F2 * 2], 3.2, attack=0.5, release=0.8, amp=0.34, lfo=0.25), 0.5)
    m.add(0.0, sub(D1 * 2, 3.0, amp=0.3, attack=0.4, release=0.4), 0.5)
    for bz in (0.2, 0.42, 1.9):
        m.add(bz, buzz(0.3), 0.5, -0.25); m.add(bz, chime(2100, 0.35, index=1.2, decay=7), 0.14, 0.3)
    m.add(1.3, tick(True), 0.35, 0.3); m.add(1.42, tick(False), 0.3, -0.3)
    m.add(1.8, riser(1.2, 180, 800, 0.5), 0.4)
    m.add(2.92, whoosh(0.5, True), 0.45)

    # ---------- 3.0–10.0 ulice, chůze, stín ----------
    # akordy
    for s, chord in [(3.0, Dm), (5.4, Bb), (7.8, Gm)]:
        m.add(s, pad(chord, 2.6, attack=0.35, release=0.5, amp=0.34, bright=0.35, lfo=0.3), 0.5)
        m.add(s, sub(chord[0] / 2 if chord[0] / 2 > 32 else chord[0], 2.5, amp=0.32, attack=0.08, release=0.3), 0.5)
    # bicí + basa + arpeggio
    for bar in range(4):
        s0 = 3.0 + bar * 2.4
        if s0 >= 10.0: break
        for i in range(4):
            tpos = s0 + i * B
            if tpos >= 10.0: break
            m.add(tpos, kick(), 0.62 if i % 2 == 0 else 0.46)
            if bar >= 2: m.add(tpos + E8, hat(), 0.26, 0.25)
        pat = [1, 0, 1, 1, 0, 1, 0, 1]
        for i, on in enumerate(pat):
            if on:
                tpos = s0 + i * E8
                if tpos < 10.0: m.add(tpos, bass(D2 if bar % 2 == 0 else Bb1 * 2, 0.3, decay=4.2), 0.42)
        arp = [D2 * 4, F2 * 4, A2 * 4, note('C5'), A2 * 4, F2 * 4, A2 * 4, note('E5')]
        for i, f in enumerate(arp):
            tpos = s0 + i * E8
            if tpos < 9.7: m.add(tpos, marimba(f, 0.4, decay=8, amp=0.55), 0.26, 0.3 if i % 2 else -0.3)
    # déšť
    t = tt(10.0); rain = lowpass(rng.standard_normal(len(t)), 5200) * (0.55 + 0.15 * np.sin(TAU * 0.21 * t))
    m.add(3.0, rain * env_ar(len(t), 0.5, 2.0), 0.18, 0.0)
    # kroky Adama (chůze) a telefon
    for i, tp in enumerate([4.62, 5.0, 5.38, 5.76, 6.14, 6.52, 6.9, 7.3, 7.7, 8.1, 8.5, 8.9, 9.3, 9.65]):
        m.add(tp, step(72, 0.17), 0.34 + 0.05 * (i % 2), -0.2 if i % 2 else 0.2)
    m.add(3.25, buzz(0.26), 0.32, 0.2)
    # stín sledovatele: temný tón + zrychlený tep
    m.add(8.25, pad([note('A4'), note('D#5')], 1.5, attack=0.4, release=0.5, amp=0.3, detune=0.012), 0.36, 0.25)
    m.add(8.3, riser(1.5, 200, 700, 0.4), 0.3)
    for tp in (8.5, 9.0, 9.45, 9.8):
        m.add(tp, heartbeat(0.9), 0.55)

    # ---------- 10.0–14.6 běh, klíče, dveře 13 ----------
    m.add(10.0, impact(1.2, 55), 0.65)
    for bar in range(2):
        s0 = 10.0 + bar * 2.4
        for i in range(8):  # 8. pochodové kopáky
            tp = s0 + i * E8
            if tp >= 14.2: break
            m.add(tp, kick(decay=20, f0=160), 0.62 if i % 2 == 0 else 0.5)
            m.add(tp, bass(D2 * (1 if i % 4 != 3 else 2), 0.2, decay=6), 0.42)
            if i % 2 == 1: m.add(tp, snare(), 0.36, 0.1)
            m.add(tp + S16, hat(), 0.22, -0.25)
        # akordový stab každé 2.4 s + stoupající arp
        m.add(s0, stab([D2 * 2, A2 * 2, F2 * 4, D2 * 4], 0.8, decay=3.0), 0.26)
        m.add(s0 + 1.2, stab([Bb1 * 4, F2 * 4, D2 * 4], 0.7, decay=3.5), 0.22)
    m.add(10.7, riser(1.5, 220, 1000, 0.35), 0.3)
    m.add(12.2, riser(2.2, 160, 1300, 0.5), 0.42)
    # kroky v louži (rychlé)
    for i in range(17):
        tp = 10.02 + i * 0.205
        if tp > 13.45: break
        m.add(tp, step(68, 0.14, 0.5), 0.36, 0.15 if i % 2 else -0.15)
    # klíče, zámek, dveře
    for i, f in enumerate([2400, 3100, 2750, 3500]):
        m.add(12.52 + i * 0.035, chime(f, 0.35, index=1.1, decay=9), 0.2, 0.25)
    m.add(13.7, impact(0.9, 48, 0.5), 0.85); m.add(13.72, noise(0.25)*0.5, 0.25)
    m.add(14.15, tick(False), 0.5); m.add(14.3, tick(True), 0.45)

    # ---------- 14.6–19.0 chodba: ticho, tep, bzučení ----------
    m.add(14.6, pad([D2, A2, D2 * 2], 4.6, attack=0.6, release=0.8, amp=0.34, bright=0.18, lfo=0.18), 0.5)
    m.add(14.6, sub(D1 * 2, 4.6, amp=0.3, attack=0.2, release=0.5), 0.5)
    for i, tp in enumerate([14.92, 15.52, 16.12, 16.68, 17.25, 17.85]):
        m.add(tp, step(62, 0.2, 0.2), 0.34, 0.0)
        m.add(tp + 0.21, step(58, 0.24, 0.12), 0.12, 0.25); m.add(tp + 0.44, step(56, 0.25, 0.1), 0.06, -0.3)
    for tp in (15.15, 15.95, 16.72, 17.3, 18.05, 18.6):
        m.add(tp, heartbeat(0.85), 0.55)
    for bz in (16.88, 17.1):
        m.add(bz, buzz(0.28), 0.48, 0.2); m.add(bz, chime(2500, 0.3, 1.0, 8), 0.12, 0.2)
    m.add(18.3, riser(0.9, 140, 600, 0.35), 0.3)

    # ---------- 19.0–22.3 A TEĎ… (ticho před pointou) ----------
    m.add(19.0, pad([D2 * 2, A2 * 2], 3.25, attack=0.8, release=0.15, amp=0.3, bright=0.15, lfo=0.2), 0.42)
    m.add(19.0, sub(D1 * 2, 3.25, amp=0.26, attack=0.3, release=0.1), 0.45)
    m.add(18.9, creak(2.9, 78, 165), 0.42, 0.25)
    for tp in (19.55, 20.08, 20.6, 21.1, 21.55, 21.95, 22.2):
        m.add(tp, heartbeat(0.95), 0.62)
    m.add(20.0, riser(2.0, 220, 1000, 0.35), 0.22)
    m.add(22.22, noise(0.12) * 0.25, 0.2)

    # ---------- 22.3–28.0 drop: odhalení ----------
    m.add(22.3, impact(2.2, 52, 0.5), 1.05)
    m.add(22.3, crash(1.6, 3.2), 0.36)
    # temný basový postup + bicí
    chords = [(22.4, [D2, D2 * 2, A2, F2 * 2]), (24.0, [Bb1 * 2, Bb1 * 4, F2 * 2, D2 * 2]), (25.2, [G2, G2 * 2, D2 * 2, Bb1 * 2]), (26.4, [D2, D2 * 2, A2 * 2, F2 * 2])]
    for s0, ch in chords:
        dur = 1.3 if s0 < 26.0 else 1.55
        m.add(s0, stab(ch, 0.9, decay=2.8), 0.34)
        m.add(s0, pad(ch, dur, attack=0.05, release=0.3, amp=0.38, bright=0.45, lfo=0.0), 0.46)
        m.add(s0, sub(ch[0] / 2 if ch[0] / 2 > 30 else ch[0], dur, amp=0.36, attack=0.02, release=0.2), 0.52)
    for i in range(9):
        tp = 22.4 + i * E8
        if tp >= 28.0: break
        m.add(tp, kick(decay=15, f0=165), 0.78 if i % 2 == 0 else 0.58)
        m.add(tp, bass(D2 * (1 if i % 3 else 2), 0.3, decay=3.6, drive=1.2), 0.46)
        if i % 2 == 1: m.add(tp, snare(decay=20), 0.46, 0.05)
        m.add(tp + S16, hat(open_=False), 0.25, 0.3)
    # tvrdý úder při otočení (23.0) + glitch
    m.add(23.0, impact(1.4, 60, 0.6), 0.75); m.add(23.0, snare(0.4, 14), 0.5)
    m.add(23.25, chime(2640, 0.25, 2.0, 12), 0.18, 0.3); m.add(23.6, chime(1980, 0.3, 2.0, 11), 0.15, -0.3)
    m.add(24.9, whoosh(0.5, True, 0.8), 0.3)
    m.add(25.15, stab([D2 * 2, G2 * 2, Bb1 * 4], 0.6, decay=4), 0.25)
    m.add(26.3, riser(1.7, 150, 1500, 0.6), 0.46)
    # zvonění / telefon
    m.add(27.1, buzz(0.24), 0.3, 0.25)

    # ---------- 28.0–31.4 odeslání zprávy ----------
    m.add(28.0, impact(1.2, 50, 0.3), 0.72)
    m.add(28.0, pad([D2 * 2, A2 * 2, F2 * 2], 3.25, attack=0.1, release=0.4, amp=0.32, bright=0.25, lfo=0.4), 0.45)
    for i in range(5):
        tp = 28.3 + i * E8
        m.add(tp, bass(D2, 0.28, decay=4.2), 0.4)
    for i in range(11):
        tp = 28.25 + i * 0.062
        if tp > 28.9: break
        m.add(tp, tick(i % 2 == 0), 0.18, 0.1)
    # klik, odesláno, potvrzení
    m.add(29.0, tick(False), 0.55); m.add(29.12, whoosh(0.55, True, 0.9), 0.44)
    m.add(29.38, chime(1320, 0.5, 2.0, 5.5), 0.26, 0.2); m.add(29.52, chime(1760, 0.55, 2.0, 5.0), 0.22, -0.2)
    for tp in (29.9, 30.5):
        m.add(tp, heartbeat(0.8), 0.45)
    m.add(30.2, reverse_riser(1.2), 0.46)
    for i in range(8):
        m.add(30.35 + i * 0.12, kick(decay=22, f0=130), 0.26 + i * 0.05)

    # ---------- 31.4–34.0 smyčka se uzavírá ----------
    m.add(31.4, impact(1.3, 46, 0.3), 0.62)
    m.add(31.4, pad([D2, A2, F2 * 2], 2.7, attack=0.25, release=1.0, amp=0.34, bright=0.25, lfo=0.25), 0.48)
    m.add(31.6, sub(D1 * 2, 2.5, amp=0.3, attack=0.2, release=1.0), 0.5)
    for bz in (31.95, 32.16):
        m.add(bz, buzz(0.3), 0.48, -0.2); m.add(bz, chime(2100, 0.35, 1.2, 7), 0.14, 0.25)
    for i, f in enumerate([D2 * 4, F2 * 4, A2 * 4, note('C5')]):
        m.add(32.5 + i * E8, marimba(f, 0.45, 8, 0.5), 0.22, 0.25 if i % 2 else -0.25)
    # závěr nechá doznít stejný padový tón jako na začátku
    f = sec(0.25)
    m.buf[-f:] *= np.linspace(1, 0.35, f)[:, None]
    m.finish(path, peak=0.89, rms_target=0.125)
    return m

if __name__ == '__main__':
    import sys
    build(sys.argv[1] if len(sys.argv) > 1 else '../out/nechod-domu.wav')
