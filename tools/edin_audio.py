"""Score + sound design for the Edinburgh 1314 Short.
A Celtic score in D (bodhran, fiddle, whistle, harp, pipe drone): a tense night climb,
a jig when the castle falls, and a warm whistle love theme for the flashback twist.
Reuses the instrument/SFX helpers of castle_audio.py, eiffel_audio.py, griffin_audio.py
(via the head of musa_audio.py). Writes public/edin/music.wav + sfx.wav."""
import numpy as np
import soundfile as sf

head = open("tools/musa_audio.py").read()
head = head[: head.index("DM = [")].replace("musa_timeline", "edin_timeline")
G = {}
exec(head, G)
globals().update({k: v for k, v in G.items() if not k.startswith("__")})
END = T["durationMs"] / 1000
R = np.random.default_rng(11)


# ------------------------------ instruments ------------------------------ #
def whistle(m, dur, gain=1.0):
    return flute(m, dur, gain, vib=0.006)


def harp(m, dur=1.2, gain=1.0):
    return pluck(m, dur, decay=0.9978, bright=0.6, gain=gain) * 0.9


def bodhran(gain=1.0, tip=False):
    if tip:
        a = frame_drum(0.25) * 0.3
        b = lp(tak(0.7), 2500)
        a[: len(b)] += b
        return a * gain
    return frame_drum(gain)


def pipes(m, dur, gain=1.0):
    """bagpipe-ish drone: two reedy drones (root + fifth below)"""
    return (drone(m, dur, 1.0) + 0.6 * drone(m - 12, dur, 1.0) + 0.35 * drone(m + 7, dur, 1.0)) * gain


def heartbeat(gain=1.0):
    a = lp(frame_drum(1.0), 300)
    out = np.zeros(int(0.6 * SR))
    out[: len(a)] += a
    i = int(0.2 * SR)
    out[i:i + len(a)] += 0.7 * a[: len(out) - i]
    return out * gain


# ------------------------------ sound effects ------------------------------ #
def owl(gain=1.0):
    out = np.zeros(int(1.4 * SR))
    for k, (t0, d) in enumerate([(0.0, 0.32), (0.55, 0.16), (0.76, 0.4)]):
        n = int(d * SR); t = np.arange(n) / SR
        f = 390 * (1 - 0.06 * t / d) * (1 + 0.04 * np.exp(-t * 20))
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 1.5
        i = int(t0 * SR)
        out[i:i + n] += y
    return lp(out, 1200) * gain * 0.35


def laugh(dur=1.2, gain=1.0, f0=170):
    """one hearty 'HA-HA-HA' (formant voice gated ~5.5 Hz)"""
    n = int(dur * SR); t = np.arange(n) / SR
    pitch = f0 * (1 + 0.12 * np.exp(-t * 1.5)) * (1 + 0.03 * np.sin(2 * np.pi * 5.5 * t))
    ph = 2 * np.pi * np.cumsum(pitch) / SR
    src = sum(np.sin(k * ph) / k for k in range(1, 25))
    vo = bp(src, 650, 1100) + 0.7 * bp(src, 1100, 1500) + 0.25 * bp(src, 2400, 3000)
    gate = np.clip(np.sin(2 * np.pi * 5.5 * t), 0, 1) ** 0.7
    breath = 0.25 * bp(noise(n), 800, 3000) * gate
    return (vo + breath) * gate * np.clip((dur - t) / 0.25, 0, 1) * gain * 0.9


def crack(gain=1.0):
    """rock smashing on rock: sharp crack + thud + skittering pebbles"""
    n = int(0.12 * SR); t = np.arange(n) / SR
    c = bp(noise(n), 1500, 9000) * np.exp(-t * 70)
    out = np.zeros(int(1.6 * SR))
    out[:n] += 1.4 * c
    th = stone_thud(1.0)
    out[: len(th)] += th
    for k in range(14):
        p = lp(tak(R.uniform(0.2, 0.6)), 4000)
        i = int((0.08 + R.uniform(0, 1.2) * (k / 14) ** 0.6) * SR)
        out[i:i + len(p)] += p[: len(out) - i]
    return out * gain


def scrape(dur=0.6, gain=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    return bp(noise(n), 500, 3000) * np.sin(np.pi * t / dur) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)) * gain * 0.4


def climbing(dur, gain=1.0):
    """hands and boots on rock: scrapes, grunts of grit, a pebble now and then"""
    out = np.zeros(int(dur * SR))
    t = 0.0
    while t < dur - 0.4:
        s = scrape(R.uniform(0.2, 0.45), R.uniform(0.5, 1.0))
        i = int(t * SR)
        out[i:i + len(s)] += s[: len(out) - i]
        if R.random() < 0.3:
            p = lp(tak(0.35), 3000); j = int((t + 0.2) * SR)
            out[j:j + len(p)] += p[: len(out) - j]
        t += R.uniform(0.35, 0.6)
    return out * gain


def sword_clash(gain=1.0):
    n = int(0.9 * SR); t = np.arange(n) / SR
    ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in ((1800, 6), (2950, 7), (4400, 9), (6100, 12)))
    hit = bp(noise(n), 2000, 9000) * np.exp(-t * 50)
    return (0.4 * ring + hit) * gain * 0.6


def sigh(gain=1.0):
    n = int(0.8 * SR); t = np.arange(n) / SR
    return bp(noise(n), 400, 2200) * np.sin(np.pi * t / 0.8) ** 2 * np.exp(-t * 1.5) * gain * 0.45


def norm(x, peak=0.9):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


# =============================== THE SCORE =============================== #
B = 0.175  # 6/8 eighth (~114 bpm dotted quarter)
JIG_A = [62, 66, 69, 74, 69, 66, 67, 71, 74, 71, 67, 71, 69, 66, 69, 62, 66, 69, 72, 71, 69, 66, 64, 62]
JIG_B = [74, 76, 78, 79, 78, 76, 74, 72, 71, 72, 74, 76, 78, 76, 74, 72, 71, 69, 67, 69, 71, 69, 66, 62]
ROOTS_A, ROOTS_B = [50, 43, 50, 48], [50, 48, 43, 45]


def jig(t0, t1, gain=1.0, tune="AB", fid=True, drums=True, harp_on=True, wh=False, off=0):
    seq = sum(([JIG_A, JIG_B][c == "B"] for c in tune), [])
    roots = sum(([ROOTS_A, ROOTS_B][c == "B"] for c in tune), [])
    i = 0
    while t0 + i * B < t1 - 0.05:
        t = t0 + i * B
        k = (i + off) % len(seq)
        p = i % 6
        if drums:
            put(music, bodhran(0.55 * gain) if p == 0 else bodhran(0.35 * gain) if p == 3 else bodhran(0.22 * gain, tip=True), t, pan=-0.15)
        if fid:
            m = seq[k]
            put(music, fiddle(m, B * 0.92, 0.95 * gain), t, pan=0.2)
            if p == 0 and R.random() < 0.5:  # a little 'cut' ornament
                put(music, fiddle(m + 2, 0.035, 0.6 * gain), t - 0.04, pan=0.2)
        if wh and p in (0, 3):
            put(music, whistle(seq[k] + 12, B * 2.8, 0.22 * gain), t, pan=-0.25)
        if harp_on and p == 0:
            r = roots[(k // 6) % len(roots)]
            for j, d in enumerate((0, 7, 12)):
                put(music, harp(r + d, 1.0, 0.45 * gain), t + j * 0.03, pan=-0.3)
        i += 1


def arps(t0, t1, chords, step=0.225, gain=1.0):
    i = 0
    while t0 + i * step < t1 - 0.05:
        c = chords[(i // 8) % len(chords)]
        put(music, harp(c[[0, 1, 2, 3, 2, 1, 2, 3][i % 8]], 1.4, 0.55 * gain), t0 + i * step, pan=-0.25 + 0.5 * (i % 2))
        i += 1


def whistle_line(t0, beat, notes, gain=0.3, ornament=True):
    for b, m, d in notes:
        t = t0 + b * beat
        put(music, whistle(m, d * beat * 0.95), t, gain, pan=0.15)
        if ornament and d >= 1:
            put(music, whistle(m + 2, 0.05), t - 0.05, gain * 0.7, pan=0.15)


# A. HOOK (line 0): pipes drone + bodhran build, a whistle call; "1314" lands on a hit
put(music, timpani(38, 1.0), 0.03); put(music, cymbal(1.6, 0.25), 0.03)
put(music, pipes(50, ls(1) + 0.3, 0.55), 0.0)
for k in range(int(ls(1) / (B * 3))):
    put(music, bodhran(0.32 + 0.25 * k / 12), k * B * 3, pan=-0.1)
    put(music, bodhran(0.18, tip=True), k * B * 3 + B * 2, pan=0.1)
whistle_line(0.35, 0.36, [(0, 74, 2), (2, 72, 1), (3, 69, 1), (4, 74, 3), (7, 76, 1), (8, 74, 4)], gain=0.34)
t_imp = shot("impossible", 0)
put(music, brass(38, 0.9, 0.4), t_imp + 0.1); put(music, brass(45, 0.9, 0.3), t_imp + 0.1)

# B. line 1: the castle — English military snare + low brass; sting on 18 YEARS
put(music, snare(0.32, roll=True), ls(1) - 0.35)
for j, m in enumerate([50, 50, 57, 55, 53, 50]):
    put(music, brass(m, 0.32 if j < 5 else 0.8, 0.32), ls(1) + 0.1 + j * 0.34)
for k in range(10): put(music, snare(0.18 + 0.05 * (k % 2)), ls(1) + 0.1 + k * 0.34)
t_held = shot("held by the", 1)
for m in (38, 45, 50, 53): put(music, brass(m, 1.6, 0.34), t_held + fr(6))
put(music, timpani(38, 0.9), t_held + fr(6))

# C. line 2: "You see" — harp arpeggios + whistle; the STRAIGHT DROP gets a vertigo slide
arps(ls(2), ls(3) - 0.1, [(50, 57, 62, 65), (46, 53, 58, 62), (48, 55, 60, 64), (45, 52, 57, 61)], gain=0.9)
whistle_line(ls(2) + 0.2, 0.42, [(0, 74, 1.5), (1.5, 72, 0.5), (2, 69, 2), (4, 70, 1), (5, 72, 1), (6, 69, 2)], gain=0.26)
t_dr = shot("and the", 2)
put(music, riser(1.0, 0.25), t_dr - 0.2)
put(music, slide_whistle(1400, 300, 1.2, 0.5), t_dr + 0.6)
put(music, lp(drone(37, 1.6, 0.4), 500), t_dr + 0.5)

# D. line 3: Randolph + Francis — a light jig (no fiddle yet: harp + bodhran + whistle)
jig(ls(3), ls(4) - 0.1, gain=0.75, tune="AB", fid=False, wh=True)
put(music, fiddle(74, 0.6, 0.7), shot("William", 3) + 0.05); put(music, fiddle(78, 0.9, 0.7), shot("William", 3) + 0.4)

# E. lines 4-5: "Up there? In the dark?" (doubt) / "Just follow my feet." (cheeky)
put(music, brass(45, 0.5, 0.3, drop=-1), ls(4) + 0.3); put(music, brass(44, 0.9, 0.3, drop=-3), ls(4) + 0.9)
for j, m in enumerate([62, 66, 69, 74]): put(music, pizz(m, 0.3, 0.6), ls(5) + 0.05 + j * 0.13)
put(music, bell(86, 1.2, 0.25), ls(5) + 0.75)

# F. line 6: the climb — pipe drone, heartbeat bodhran, fiddle tremolo
put(music, pipes(45, ls(7) - ls(6), 0.4), ls(6))
for k in range(int((ls(7) - ls(6)) / 0.75)): put(music, heartbeat(0.45 + 0.05 * k), ls(6) + k * 0.75)
for k in range(int((ls(7) - ls(6)) / 0.09)): put(music, fiddle([81, 82][k // 8 % 2], 0.08, 0.18 + 0.02 * k / 10), ls(6) + 0.8 + k * 0.09, pan=0.3)
t_ab = shot("Right above", 6)
put(music, brass(38, 1.4, 0.36), t_ab + 0.05)

# G. line 7: "Away! I see you!" — hit, then hush
put(music, cymbal(1.2, 0.35), ls(7)); put(music, timpani(38, 1.0), ls(7))
for m in (50, 53, 56, 59): put(music, brass(m, 0.45, 0.34), ls(7) + 0.02)

# H. line 8: the stone — a held drone; silence on the smash
t_thr = shot("He throws", 8)
put(music, lp(drone(38, 1.0, 0.35), 400), t_thr)
t_hit = shot("It smashes", 8) + fr(9)
put(music, timpani(36, 1.0), t_hit)

# I. line 9: "Nobody moves. Nobody breathes." — only a slow heartbeat
for k in range(3): put(music, heartbeat(0.5), ls(9) + 0.1 + k * 0.85)

# J. line 10: the guard was joking — comic release (pizz tumble + bassoon-ish brass)
for j, m in enumerate([74, 71, 69, 66, 62]): put(music, pizz(m, 0.3, 0.6), ls(10) + 0.4 + j * 0.11)
t_fool = shot("He was just", 10)
for j, (m, d) in enumerate([(50, 0.25), (52, 0.25), (54, 0.25), (50, 0.6)]): put(music, brass(m, d, 0.28), t_fool + 0.1 + j * 0.27)

# K. line 11: rope ladder + they TAKE THE CASTLE — full jig, cymbals, crowd
jig(ls(11), ls(12) - 0.05, gain=0.95, tune="AB", fid=True, wh=True, off=0)
put(music, pipes(50, ls(12) - ls(11), 0.35), ls(11))
t_take = shot("take the", 11)
put(music, cymbal(1.8, 0.35), t_take); put(music, timpani(38, 0.9), t_take)
for m in (50, 57, 62, 66): put(music, brass(m, 1.2, 0.26), t_take + 0.02)

# L. line 12: "So how did Francis know..." — scratch, then tiptoe suspense
put(music, pizz(50, 0.4, 0.8), ls(12) + 0.35)
k = 0
while ls(12) + 0.6 + k * 0.26 < ls(13) - 0.2:
    put(music, pizz([62, 65, 69, 65, 64, 67, 70, 67][k % 8] - 12, 0.25, 0.7), ls(12) + 0.6 + k * 0.26)
    if k % 2 == 0: put(music, bodhran(0.18, tip=True), ls(12) + 0.6 + k * 0.26)
    k += 1
put(music, brass(46, 0.9, 0.25, drop=-1), shot("a cliff", 12) + 0.2)

# M. line 13: flashback — harp + warm whistle love theme; the wink sting at the end
put(music, riser(0.6, 0.2), ls(13) - 0.5)
for i in range(10): put(music, harp(62 + [0, 4, 7, 11, 12, 16, 19, 23, 24, 28][i], 1.6, 0.3), ls(13) - 0.35 + i * 0.035)  # gliss
arps(ls(13) + 0.1, END - 0.3, [(50, 57, 62, 66), (43, 55, 59, 62), (47, 54, 59, 62), (45, 57, 61, 64)], step=0.24, gain=0.85)
put(music, lp(drone(50, END - ls(13), 0.25), 700), ls(13))
whistle_line(ls(13) + 0.35, 0.42, [(0, 74, 1.5), (1.5, 76, 0.5), (2, 78, 1), (3, 76, 1), (4, 74, 2), (6, 71, 1), (7, 69, 1), (8, 71, 1.5), (9.5, 74, 0.5), (10, 76, 2), (12, 78, 1.5)], gain=0.34)
t_girl = shot("girlfriend", 13)
for j, m in enumerate([86, 90, 93]): put(music, bell(m, 1.4, 0.18), t_girl + 0.1 + j * 0.12)
t_end = shot("in town.", 13)
put(music, pizz(62, 0.3, 0.8), t_end + 0.45); put(music, pizz(74, 0.5, 0.8), t_end + 0.62)
put(music, bell(86, 1.6, 0.3), t_end + 0.62)

# ============================== SOUND DESIGN ============================== #
# night ambience: wind on the rock + an owl
put(sfx, wind(ls(1), 0.35, howl=True), 0.0)
put(sfx, owl(0.5), 1.0)
put(sfx, whoosh(0.9, 0.35), 0.05)
put(sfx, climbing(ls(1) - shot("cliff in the", 0) - 0.2, 0.45), shot("cliff in the", 0) + 0.1)
# day castle: banners flapping
put(sfx, rustle(1.2, 0.3), ls(1) + 0.3); put(sfx, crowd(1.6, 0.08), ls(1) + 0.3)
put(sfx, pop(0.45), shot("held by the", 1) + fr(4))
# volcanic rock orbit + straight drop
put(sfx, wind(ls(3) - ls(2), 0.3, howl=True), ls(2))
put(sfx, pop(0.4), shot("old volcanic", 2) + 0.3)
put(sfx, whoosh(1.0, 0.5), t_dr + 0.2)
# the foot of the rock: name tags, a sword drawn, a wink
put(sfx, wind(ls(6) - ls(3), 0.18), ls(3))
put(sfx, pop(0.45), ls(3) + fr(6)); put(sfx, unsheathe(0.35), ls(3) + 0.5)
put(sfx, pop(0.45), shot("a guide", 3) + fr(6)); put(sfx, tweet(0.12), shot("swears", 3) + 0.1)
put(sfx, gasp(0.3), ls(4) + 0.1)
# the climb
put(sfx, climbing(ls(7) - ls(6) - 0.3, 0.6), ls(6))
put(sfx, wind(ls(9) - ls(6), 0.3, howl=True), ls(6))
put(sfx, footsteps(ls(7) - t_ab, 1.6, 0.3), t_ab + 0.3)
# Away! + the throw + the smash
put(sfx, crackle(ls(9) - ls(7), 0.2), ls(7))
put(sfx, whoosh(0.7, 0.55), t_thr + fr(6))
put(sfx, whoosh(0.35, 0.45), t_hit - 0.3)
put(sfx, crack(0.9), t_hit)
put(sfx, gasp(0.45), t_hit + 0.25)
# frozen: just wind and breath held
put(sfx, wind(ls(10) - ls(9), 0.22), ls(9))
# the guard laughs and wanders off
put(sfx, laugh(1.3, 0.6), ls(10) + 0.05)
put(sfx, footsteps(1.6, 2.2, 0.35), ls(10) + 0.6)
put(sfx, sigh(0.6), t_fool + 0.15); put(sfx, sigh(0.4), t_fool + 0.45)
# rope ladder: whoosh up, CLINK, rope creak, boots on the wall
t_hook = ls(11)
put(sfx, whoosh(0.5, 0.45), t_hook - 0.1); put(sfx, clink(0.8), t_hook + fr(7)); put(sfx, clang(0.35), t_hook + fr(7))
put(sfx, creak(1.6, 0.35), t_hook + 0.6)
put(sfx, climbing(1.0, 0.4), t_hook + 0.8)
# taking the castle: shouts, swords, a cheer as the saltire rises
put(sfx, crowd(ls(12) - t_take, 0.45, cheer=True), t_take)
for k, dt in enumerate([0.2, 0.55, 0.8, 1.2]): put(sfx, sword_clash(0.6 - 0.08 * k), t_take + dt)
put(sfx, door_crash(0.35), t_take + 0.1)
put(sfx, footsteps(ls(12) - t_take, 4.0, 0.35), t_take)
# "So how?" scratch
put(sfx, record_scratch(0.55), ls(12) - 0.05)
put(sfx, crackle(ls(13) - ls(12), 0.15), ls(12))
# flashback: a window latch, a creaky climb down, the town at night
put(sfx, creak(0.6, 0.25), ls(13) + 0.3)
put(sfx, climbing(1.6, 0.3), shot("to sneak", 13) + 0.1)
put(sfx, owl(0.35), shot("to sneak", 13) + 0.6)
put(sfx, crowd(1.2, 0.05), shot("visit his", 13))
put(sfx, boing(0.2), t_end + 0.5)

sf.write("public/edin/music.wav", norm(lp(music.T, 12000).T, 0.8).astype(np.float32), SR)
sf.write("public/edin/sfx.wav", norm(sfx, 0.8).astype(np.float32), SR)
print("ok")
