"""Vygeneruje zvukové stopy pro všechny tři shorts do scripts/shorts/out/<id>.wav.
Použití: python3 audio/make_audio.py [nechod-domu|stin|posledni-minuta ...]"""
import sys, os, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
OUT = os.path.join(HERE, '..', 'out')
TRACKS = {
    'nechod-domu': ('track_nechod', 34.0),
    'stin': ('track_stin', 36.0),
    'posledni-minuta': ('track_minuta', 35.0),
}
def main():
    ids = sys.argv[1:] or list(TRACKS.keys())
    for sid in ids:
        mod, dur = TRACKS[sid]
        path = os.path.join(OUT, f'{sid}.wav')
        t0 = time.time()
        m = __import__(mod).build(path)
        n = len(m.buf) / 48000
        print(f"  {sid}: buffer {n:.1f}s, cíleno {dur:.1f}s, čas {time.time()-t0:.1f}s")
if __name__ == '__main__':
    main()
