"""Score + sound design for the Mansa Musa Short (1324).
A cheeky Baroque harpsichord comedy score, an Irish jig for the payoff, and cartoon SFX.
Reuses the instrument/SFX helpers of castle_audio.py, eiffel_audio.py and griffin_audio.py.
Writes public/blood/music.wav + sfx.wav."""
import numpy as np
import soundfile as sf

src = open("tools/castle_audio.py").read()
lib = src[: src.index("# ------------------------------- the score")] + src[src.index("# ------------------------------- sound design"): src.index("S = T[\"lines\"]")]
lib = lib.replace("src/data/castle_timeline.json", "src/data/musa_timeline.json")
G = {}
exec(lib, G)
e = open("tools/eiffel_audio.py").read()
exec(e[e.index("# ------------------------------ new instruments"): e.index("CH = {")], G)
exec(e[e.index("# ------------------------------- sound design ------------------------------- #"): e.index("shot = lambda")], G)
g = open("tools/griffin_audio.py").read()
exec(g[g.index("def strings"): g.index("# ---- A. hook")], G)
globals().update({k: v for k, v in G.items() if not k.startswith("__")})
T = G["T"]
music, sfx = G["music"], G["sfx"]
ls = lambda i: T["lines"][i]["startMs"] / 1000  # noqa: E731
le = lambda i: T["lines"][i]["endMs"] / 1000  # noqa: E731
END = T["durationMs"] / 1000
shot = lambda cue, line_=None: cap(cue, line_) - 2 / 30  # noqa: E731
fr = lambda n: n / 30  # noqa: E731


# ------------------------------ instruments ------------------------------ #
def harpsi(m, dur=0.5, gain=1.0):
    """Harpsichord: bright plucked string + octave coupler, quick damping."""
    y = pluck(m, dur, decay=0.994, bright=0.95, gain=1.0) + 0.45 * pluck(m + 12, dur, decay=0.992, bright=0.95)
    return hp(y, 180) * gain * 0.55


def pizz(m, dur=0.3, gain=1.0):
    return lp(pluck(m, dur, decay=0.985, bright=0.35), 2500) * gain * 0.8


def fiddle(m, dur, gain=1.0):
    """bowed fiddle: saw-ish with vibrato and a scratchy attack"""
    n = int(dur * SR); t = np.arange(n) / SR
    f = mf(m) * (1 + 0.006 * np.sin(2 * np.pi * 6 * t) * np.minimum(1, t * 4))
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * ph) / k ** 1.1 for k in range(1, 12))
    y = bp(y, 300, 5000) + 0.08 * bp(noise(n), 2000, 7000) * np.exp(-t * 30)
    return y * env_adsr(n, 0.03, 0.05, 0.85, min(0.08, dur * 0.3)) * gain * 0.12


def timpani(m=38, gain=1.0):
    n = int(1.2 * SR); t = np.arange(n) / SR
    f = mf(m) * (1 + 0.04 * np.exp(-t * 20))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2) + 0.3 * lp(noise(n), 400) * np.exp(-t * 18)
    return y * gain * 0.8


def bonk(gain=1.0):
    """hollow wooden 'BONK' (mallet on a skull) + springy boing tail"""
    n = int(0.35 * SR); t = np.arange(n) / SR
    y = np.sin(2 * np.pi * np.cumsum(520 * np.exp(-t * 9) + 180) / SR) * np.exp(-t * 16)
    y += 0.5 * bp(noise(n), 400, 2500) * np.exp(-t * 60)
    b = boing(0.7)
    out = np.zeros(max(n, len(b) + int(0.06 * SR)))
    out[:n] += y
    out[int(0.06 * SR): int(0.06 * SR) + len(b)] += b
    return out * gain


def tweet(gain=1.0):
    """little dizzy-birds chirps"""
    out = np.zeros(int(1.2 * SR))
    for k in range(5):
        n = int(0.09 * SR); t = np.arange(n) / SR
        c = np.sin(2 * np.pi * np.cumsum(3200 + 1400 * np.sin(np.pi * t / 0.09)) / SR) * np.sin(np.pi * t / 0.09)
        i = int(k * 0.21 * SR)
        out[i:i + n] += c
    return out * gain * 0.25


def slide_whistle(f0, f1, dur=0.6, gain=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur)
    return np.sin(2 * np.pi * np.cumsum(f * (1 + 0.01 * np.sin(2 * np.pi * 6 * t))) / SR) * env_adsr(n, 0.02, 0.05, 0.9, 0.08) * gain * 0.3


def rasp(gain=1.0):
    n = int(0.16 * SR); t = np.arange(n) / SR
    return bp(noise(n), 1800, 7000) * np.sin(np.pi * t / 0.16) * (0.6 + 0.4 * np.sin(2 * np.pi * 90 * t)) * gain * 0.5


def poof(gain=1.0):
    n = int(0.7 * SR); t = np.arange(n) / SR
    y = lp(noise(n), 1400) * np.exp(-t * 6) * np.minimum(1, t * 60)
    return y * gain * 0.9


def pop(gain=1.0):
    n = int(0.08 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(900 + 1600 * t / 0.08) / SR) * np.exp(-t * 50) * gain * 0.5


def gasp(gain=1.0):
    n = int(0.5 * SR); t = np.arange(n) / SR
    return bp(noise(n), 900, 3500) * np.sin(np.pi * np.minimum(1, t / 0.35)) ** 2 * gain * 0.35


def chain(gain=1.0):
    out = np.zeros(int(0.6 * SR))
    for k in range(4):
        c = clink(0.6 + 0.4 * (k % 2))
        i = int(k * 0.09 * SR)
        out[i:i + len(c)] += c[: len(out) - i]
    return out * gain


def coins(dur=1.6, gain=1.0):
    out = np.zeros(int(dur * SR))
    r = np.random.default_rng(4)
    for k in range(int(dur * 14)):
        b = bell(r.integers(98, 108), 0.25, 0.25)
        i = int(r.uniform(0, dur - 0.25) * SR)
        out[i:i + len(b)] += b[: len(out) - i]
    return out * gain


def door_crash(gain=1.0):
    n = int(0.9 * SR); t = np.arange(n) / SR
    y = lp(noise(n), 900) * np.exp(-t * 9) * 1.2 + np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t * 3) + 40) / SR) * np.exp(-t * 6)
    return y * gain


def record_scratch(gain=1.0):
    n = int(0.35 * SR); t = np.arange(n) / SR
    f = 1400 * np.exp(-((t - 0.17) ** 2) / 0.006) + 200
    return bp(noise(n), 400, 4000) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * np.cumsum(f) / SR / 6))) * np.sin(np.pi * t / 0.35) * gain * 0.6


DM = [62, 64, 65, 67, 69, 70, 72, 74, 76, 77, 79, 81]  # D minor (natural), from D4
def dm(deg, o=0):
    return DM[deg % 7] + 12 * (deg // 7) + 12 * o


# =============================== THE SCORE =============================== #
# A sea-shanty score in D minor (fiddle + accordion + frame drum), with stings.
B = 0.2  # 6/8 eighth
SHANTY = [62, 65, 69, 69, 67, 65, 64, 67, 70, 70, 69, 67, 65, 69, 74, 72, 70, 69, 67, 64, 61, 62, 62, 62]

# =============================== THE SCORE =============================== #
# Mali: kora ostinato + balafon + djembe in A minor pentatonic.
# Cairo: oud + darbuka in Hijaz on D. Comic brass stings for the gags.
PENTA = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81]          # A C D E G (+octaves)
HIJAZ = [62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79, 81]       # D Eb F# G A Bb C
def kora(m, dur=0.5, gain=1.0): return pluck(m, dur, decay=0.9975, bright=0.7, gain=gain)
def oud(m, dur=0.4, gain=1.0): return pluck(m, dur, decay=0.994, bright=0.35, gain=gain)
def balafon(m, gain=1.0): return musicbox(m, 0.5, gain)

KORA = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 6, 5, 4, 2, 4]
def mali_groove(t0, t1, gain=1.0, drums=True, bal=False, off=0):
    b, i = 0.18, 0
    while t0 + i * b < t1 - 0.05:
        t = t0 + i * b
        put(music, kora(PENTA[KORA[(i + off) % 16] + 2], 0.6, 0.55 * gain), t, pan=0.25)
        if i % 4 == 0: put(music, kora(PENTA[[0, 0, 3, 1][(i // 16) % 4]] - 12, 0.9, 0.6 * gain), t, pan=-0.2)
        if drums:
            if i % 8 in (0, 3, 6): put(music, frame_drum(0.42 * gain), t)
            if i % 2 == 1: put(music, tak(0.16 * gain), t, pan=0.3)
        if bal and i % 2 == 0: put(music, balafon(PENTA[(i * 3 + off) % 7 + 4], 0.2 * gain), t, pan=-0.3)
        i += 1

DARB = "DtTtDtTt"
def cairo_groove(t0, t1, gain=1.0, oud_on=True, off=0):
    b, i = 0.16, 0
    MEL = [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 4, 5, 4, 3, 2]
    while t0 + i * b < t1 - 0.05:
        t = t0 + i * b
        c = DARB[i % 8]
        if c == "D": put(music, frame_drum(0.45 * gain), t)
        elif c == "T": put(music, tak(0.28 * gain), t, pan=0.2)
        else: put(music, tak(0.1 * gain), t, pan=-0.2)
        if oud_on and i % 2 == 0: put(music, oud(HIJAZ[MEL[((i // 2) + off) % 16] + 2], 0.45, 0.6 * gain), t, pan=0.2)
        if i % 8 == 0: put(music, oud(50, 0.8, 0.55 * gain), t, pan=-0.2)
        i += 1

# A. hook: royal fanfare + kora groove; the CRASH
t_cr = shot("he crashed", 0)
for j, m in enumerate([69, 72, 76, 81]): put(music, brass(m, 0.25 if j < 3 else 0.9, 0.34), 0.05 + j * 0.13)
put(music, cymbal(1.2, 0.28), 0.05)
mali_groove(0.6, t_cr, 1.0, bal=True)
put(music, timpani(36, 1.0), t_cr + fr(18)); put(music, brass(45, 1.2, 0.42, drop=-5), t_cr + fr(18))
put(music, lp(drone(38, ls(1) - t_cr - 0.6, 0.3), 600), t_cr + 0.6)

# B. line 1: Mali — groove with balafon shimmer on the gold mountain
mali_groove(ls(1), ls(2), 1.0, bal=False, off=4)
t_mt = shot("and Mali", 1)
for i in range(12): put(music, bell(84 + [0, 3, 5, 7, 10][i % 5], 0.8, 0.18), t_mt + 0.2 + i * 0.1, pan=(i % 5 - 2) * 0.15)

# C. line 2: the caravan — djembe march + flute melody
mali_groove(ls(2), ls(3), 0.9, off=8)
melody(ls(2) + 0.1, 0.36, [(0, 76, 1), (1, 74, 0.5), (1.5, 72, 0.5), (2, 69, 1), (3, 72, 1), (4, 74, 0.5), (4.5, 76, 0.5), (5, 79, 1.5), (7, 76, 1), (8, 74, 1), (9, 72, 0.5), (9.5, 69, 0.5), (10, 69, 2)], gain=0.28)
t_60 = shot("sixty", 2)
for m in (45, 52, 57, 64): put(music, brass(m, 0.9, 0.36), t_60 + 0.05)
put(music, cymbal(1.0, 0.25), t_60 + 0.05)
t_cam = shot("camels", 2)
for j, m in enumerate([45, 44, 43]): put(music, clarinet(m + 12, 0.28, 0.3), t_cam + 0.1 + j * 0.3)

# D. line 3: arrival in Cairo — Hijaz oud + darbuka, strings on the Sultan
cairo_groove(ls(3), shot("meet the", 3), 0.9)
t_su = shot("meet the", 3)
chord(t_su, (50, 57, 62, 66), ls(4) - t_su, strings, 0.5)
put(music, timpani(38, 0.7), t_su)

# E. lines 4-5: protocol clash
put(music, timpani(38, 0.9), ls(4)); put(music, snare(0.3, roll=True), ls(4) + 0.4)
put(music, lp(drone(38, ls(5) - ls(4), 0.3), 500), ls(4))
chord(ls(5), (57, 64, 69, 73), le(5) - ls(5) + 0.4, strings, 0.55)
put(music, bell(81, 2.0, 0.35), cap("to God,", 5))

# F. line 6: handing out gold — festive Hijaz dance + tambourine
cairo_groove(ls(6), ls(7), 1.0, off=4)
for i in range(int((ls(7) - ls(6)) / 0.32)): put(music, tambourine(0.22), ls(6) + i * 0.32 + 0.16, pan=0.3)

# G. line 7: so much gold... it deflates
t_isnt = shot("it isn't", 7)
cairo_groove(ls(7), t_isnt, 0.9, off=8)
put(music, brass(50, 0.4, 0.34, drop=-2), t_isnt + 0.15); put(music, brass(49, 0.4, 0.34, drop=-2), t_isnt + 0.6); put(music, brass(48, 1.1, 0.36, drop=-6), t_isnt + 1.05)

# H. line 8: twelve years — ticking clock, lonely clarinet
for i in range(int((ls(9) - ls(8)) / 0.25)): put(music, tak(0.18 if i % 2 else 0.12), ls(8) + i * 0.25, pan=0.3 if i % 2 else -0.3)
for j, m in enumerate([69, 67, 66, 62]): put(music, clarinet(m, 0.55, 0.3, glide=-1 if j == 3 else 0), ls(8) + 0.2 + j * 0.6)

# I. line 9: the twist — riser, scratch, sad trombone
put(music, riser(0.7, 0.4), ls(9) - 0.6); put(music, cymbal(1.0, 0.3), ls(9) + 0.1)
for m in (50, 53, 57, 60): put(music, brass(m, 0.6, 0.3), ls(9) + 0.1)
t_ro = shot("he runs", 9)
for j, (m, d) in enumerate([(55, 0.35), (54, 0.35), (53, 0.35), (52, 1.2)]): put(music, brass(m, d, 0.36, drop=-1 if j == 3 else 0), t_ro + 0.1 + j * 0.38)

# J. line 10: sneaky borrowing — pizz in Hijaz
k = 0
while ls(10) + k * 0.24 < ls(11) - 0.05:
    put(music, pizz(HIJAZ[[0, 2, 3, 4, 3, 2, 1, 0][k % 8]] - 12, 0.25, 0.7), ls(10) + k * 0.24)
    if k % 4 == 0: put(music, tak(0.2), ls(10) + k * 0.24)
    k += 1

# K. line 11: the merchant's flourish
for i, m in enumerate([62, 66, 67, 69, 72, 74]): put(music, oud(m + 12, 0.2, 0.6), ls(11) + 0.05 + i * 0.09)
put(music, tambourine(0.3), ls(11) + 0.6)

# L. line 12: the long way home — slow kora + drone, deadpan ending sting
mali_groove(ls(12), END - 0.2, 0.6, drums=False, off=2)
put(music, lp(drone(45, END - ls(12), 0.3), 600), ls(12))
t_debt = cap("debt.", 12)
for m in (33, 45, 52): put(music, brass(m, 1.3, 0.38), t_debt + 0.05)
put(music, timpani(33, 0.9), t_debt + 0.05)

# ============================== SOUND DESIGN ============================== #
put(sfx, coins(2.6, 0.55), 0.2); put(sfx, crowd(2.0, 0.25, cheer=True), 0.4)
put(sfx, whoosh(0.6, 0.4), t_cr); put(sfx, record_scratch(0.5), t_cr + fr(16)); put(sfx, door_crash(0.55), t_cr + fr(18)); put(sfx, gasp(0.45), t_cr + fr(20))
put(sfx, tweet(0.25), ls(1) + 0.4); put(sfx, coins(1.2, 0.45), t_mt + 0.3)
put(sfx, wind(ls(3) - ls(2), 0.3), ls(2)); put(sfx, footsteps(ls(3) - ls(2), 3.0, 0.3), ls(2))
put(sfx, crowd(1.2, 0.2), t_60); put(sfx, rasp(0.3), t_cam + 0.2); put(sfx, clink(0.5), t_cam + 0.7)
put(sfx, whoosh(0.5, 0.35), ls(3)); put(sfx, crowd(1.4, 0.15), ls(3) + 0.3)
put(sfx, gasp(0.5), ls(5) + 0.4)
put(sfx, coins(2.0, 0.6), ls(6) + 0.2); put(sfx, crowd(2.4, 0.4, cheer=True), ls(6) + 0.4)
put(sfx, pop(0.5), shot("officials", 6) + fr(2)); put(sfx, pop(0.5), shot("merchants", 6) + fr(2)); put(sfx, coins(1.0, 0.5), shot("almost", 6))
put(sfx, rustle(1.4, 0.35), ls(7) + 0.2); put(sfx, coins(1.6, 0.35), ls(7) + 0.3)
put(sfx, clink(0.4), t_isnt + 0.3)
put(sfx, rustle(0.4, 0.4), ls(8) + 0.1)
put(sfx, whoosh(0.5, 0.45), ls(9)); put(sfx, rustle(0.5, 0.3), shot("He gives", 9) + 0.2); put(sfx, boing(0.35), t_ro + 0.3)
put(sfx, footsteps(1.2, 4.0, 0.3), ls(10)); put(sfx, rustle(0.6, 0.45), shot("to borrow", 10) + 0.4); put(sfx, cash_register(0.6), shot("merchants he", 10) + 0.4)
put(sfx, wind(END - ls(12), 0.3), ls(12)); put(sfx, rasp(0.25), ls(12) + 0.6)

def norm(x, peak=0.9):
    return x / (np.max(np.abs(x)) + 1e-9) * peak

sf.write("public/musa/music.wav", norm(lp(music.T, 12000).T, 0.8).astype(np.float32), SR)
sf.write("public/musa/sfx.wav", norm(sfx, 0.8).astype(np.float32), SR)
print("ok")
