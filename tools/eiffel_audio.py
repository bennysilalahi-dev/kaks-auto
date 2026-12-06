"""Score + sound design for "The man who sold the Eiffel Tower", synthesised from scratch.

1920s Paris: musette accordion, walking upright bass, brushed drums, sneaky clarinet;
then a train, rain, a police whistle, a liner horn, Alcatraz foghorn and a music-box coda.
Writes public/eiffel/music.wav and public/eiffel/sfx.wav (44.1 kHz stereo); timings follow
src/data/eiffel_timeline.json. Reuses the instrument + SFX helpers of tools/castle_audio.py."""
import json
import numpy as np
import soundfile as sf

# --- borrow the helper library (instruments, filters, buses, sfx) from castle_audio.py ---
src = open("tools/castle_audio.py").read()
lib = src[: src.index("# ------------------------------- the score")] + src[src.index("# ------------------------------- sound design"): src.index("S = T[\"lines\"]")]
lib = lib.replace("src/data/castle_timeline.json", "src/data/eiffel_timeline.json")
G = {}
exec(lib, G)
globals().update({k: v for k, v in G.items() if not k.startswith("__")})
rng = G["rng"]

T = G["T"]
music, sfx = G["music"], G["sfx"]
put, cap = G["put"], G["cap"]
ls = lambda i: T["lines"][i]["startMs"] / 1000  # noqa: E731
END = T["durationMs"] / 1000


# ------------------------------ new instruments ------------------------------ #
def accordion(m, dur, gain=1.0, trem=6.5):
    """Musette accordion: three reeds, two detuned (the 'wet' beating), bellows swell."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for det, amp in ((0, 1.0), (0.006, 0.8), (-0.006, 0.8)):
        ph = 2 * np.pi * mf(m) * (1 + det) * t
        y += amp * sum(np.sin(k * ph) / k ** 1.15 for k in range(1, 10))
    y = bp(y, 180, 4200)
    swell = 0.85 + 0.15 * np.sin(2 * np.pi * 1.3 * t)
    return y * swell * env_adsr(n, 0.025, 0.06, 0.85, min(0.07, dur * 0.3)) * gain * 0.12


def clarinet(m, dur, gain=1.0, glide=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = mf(m) * (2 ** (glide * np.clip(t / max(dur, 1e-3), 0, 1) / 12)) * (1 + 0.003 * np.sin(2 * np.pi * 5 * t) * np.clip(t / 0.25, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * ph) / k for k in (1, 3, 5, 7, 9)) + 0.05 * bp(rng.standard_normal(n), mf(m), mf(m) * 4)
    return lp(y, 2600) * env_adsr(n, 0.04, 0.08, 0.8, min(0.08, dur * 0.3)) * gain * 0.4


def bass(m, dur, gain=1.0):
    return lp(pluck(m, dur, decay=0.993, bright=0.15), 900) * gain * 1.6


def brush(gain=1.0, long=False):
    n = int((0.22 if long else 0.09) * SR)
    t = np.arange(n) / SR
    return bp(rng.standard_normal(n), 2500, 9000) * np.exp(-t * (14 if long else 45)) * gain * 0.35


def kick(gain=1.0):
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(50 + 60 * np.exp(-t * 35)) / SR) * np.exp(-t * 16) * gain


def piano(m, dur=1.2, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = sum(np.sin(2 * np.pi * mf(m) * k * (1 + 0.0004 * k * k) * t) * np.exp(-t * (1.5 + k * 0.9)) / k for k in range(1, 9))
    return y * np.clip(t / 0.003, 0, 1) * gain * 0.5


def musicbox(m, dur=1.4, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * mf(m) * t) * np.exp(-t * 3) + 0.4 * np.sin(2 * np.pi * mf(m) * 4.1 * t) * np.exp(-t * 9)
    return y * np.clip(t / 0.002, 0, 1) * gain * 0.5


CH = {"Dm": (62, 65, 69), "Gm": (62, 67, 70), "A7": (61, 64, 67), "Bb": (62, 65, 70), "D": (62, 66, 69), "C": (60, 64, 67), "F": (60, 65, 69), "E7": (62, 64, 68)}
ROOT = {"Dm": 38, "Gm": 43, "A7": 45, "Bb": 46, "D": 38, "C": 36, "F": 41, "E7": 40}
WALK = {"Dm": (0, 3, 7, 3), "Gm": (0, 3, 7, 3), "A7": (0, 4, 7, 4), "Bb": (0, 4, 7, 4), "D": (0, 4, 7, 4), "C": (0, 4, 7, 4), "F": (0, 4, 7, 4), "E7": (0, 4, 7, 4)}


def swing_bar(t0, chord, beat, gain=1.0, acc=True, drums=True, walk=True):
    """One 4/4 bar: walking bass, accordion oom-pah on 2 and 4, brushes with swung ghost notes."""
    r = ROOT[chord]
    if walk:
        for k, iv in enumerate(WALK[chord]):
            put(music, bass(r + iv, beat * 0.95, 0.9 * gain), t0 + k * beat, pan=-0.15)
    if acc:
        for k in (1, 3):
            for m in CH[chord]:
                put(music, accordion(m, beat * 0.45, 0.55 * gain), t0 + k * beat, pan=0.25)
    if drums:
        for k in range(4):
            put(music, brush(0.5 * gain, long=k % 2 == 1), t0 + k * beat, pan=0.1)
            put(music, brush(0.25 * gain), t0 + (k + 0.66) * beat, pan=0.1)
        put(music, kick(0.35 * gain), t0)
        put(music, kick(0.25 * gain), t0 + 2 * beat)


def waltz_bar(t0, chord, beat, gain=1.0):
    put(music, bass(ROOT[chord] + 12, beat * 0.9, 0.8 * gain), t0, pan=-0.15)
    for k in (1, 2):
        for m in CH[chord]:
            put(music, accordion(m, beat * 0.5, 0.45 * gain), t0 + k * beat, pan=0.25)


def line(t0, beat, notes, inst, gain=1.0, pan=0.2, tr=0):
    for b, m, d in notes:
        put(music, inst(m + tr, d * beat * 0.95, gain), t0 + b * beat, pan=pan)


# the sneaky con-man theme (2 bars) and a posh waltz melody
SNEAK = [(0, 62, 0.5), (0.66, 64, 0.34), (1, 65, 1), (2.66, 64, 0.34), (3, 62, 0.5), (3.5, 61, 0.5), (4, 62, 1.5), (6, 69, 0.5), (6.66, 68, 0.34), (7, 67, 0.5), (7.5, 65, 0.5)]
SNEAK2 = [(0, 65, 0.5), (0.66, 67, 0.34), (1, 69, 1), (2.66, 70, 0.34), (3, 69, 0.5), (3.5, 67, 0.5), (4, 65, 1), (5, 64, 0.5), (5.5, 61, 0.5), (6, 62, 2)]
WALTZ = [(0, 74, 1), (1, 77, 1), (2, 76, 1), (3, 74, 2), (5, 69, 1), (6, 70, 1), (7, 69, 1), (8, 67, 1), (9, 65, 2), (11, 64, 1)]

B = 60 / 116  # main swing tempo

# ---- A. hook (0 - 4.3): accordion flourish, walking bass, brushes; break on "scrap metal" ----
for i, m in enumerate([62, 65, 69, 74, 77]):
    put(music, accordion(m, 0.5, 0.6), 0.02 + i * 0.05, pan=0.2)
swing_bar(0.0, "Dm", B, 0.9)
swing_bar(4 * B, "Gm", B, 0.9, drums=True)
t_scrap = cap("for scrap")
put(music, accordion(74, 0.18, 0.8), t_scrap)
put(music, accordion(73, 0.18, 0.8), t_scrap + 0.2)
put(music, accordion(72, 0.7, 0.8), t_scrap + 0.4)   # cheeky falling 'wah-wah'
put(music, bass(38, 0.6, 1.0), cap("metal."))

# ---- B. "You see..." to the hotel (4.3 - 14.4): the sneaky theme ----
t = ls(1) - 0.05
prog = ["Dm", "Gm", "Dm", "A7", "Dm"]
for k, ch in enumerate(prog):
    swing_bar(t + k * 4 * B, ch, B, 0.85)
line(t, B, SNEAK, clarinet, 0.9, pan=0.15)
line(t + 8 * B, B, SNEAK2, clarinet, 0.9, pan=0.15)
line(t + 16 * B, B, SNEAK[:6], accordion, 0.7, pan=-0.1, tr=12)

# ---- C. Lustig's speech in the salon (14.5 - 19.4): a posh musette waltz, quiet ----
W = 60 / 168
t = ls(3) - 0.05
for k, ch in enumerate(["Dm", "Gm", "A7", "Dm", "Bb", "A7", "Dm", "Dm"]):
    if t + k * 3 * W < ls(4) - 0.2:
        waltz_bar(t + k * 3 * W, ch, W, 0.7)
line(t, W, [n for n in WALTZ if t + n[0] * W < ls(4) - 0.3], accordion, 0.45, pan=-0.2)
put(music, piano(38, 2.0, 0.9) + piano(45, 2.0, 0.6), cap("Seven"))
put(music, piano(26, 2.0, 0.8), cap("Seven"))
for i, m in enumerate([74, 77, 81]):
    put(music, pluck(m, 0.3, bright=0.8, gain=0.35), cap("Top secret") + i * 0.12, pan=0.4)

# ---- D. Poisson + the hint (19.5 - 27.2): theme returns on pizzicato ----
t = ls(4) - 0.05
for k, ch in enumerate(["Dm", "Gm", "Dm", "A7"]):
    swing_bar(t + k * 4 * B, ch, B, 0.75, acc=k % 2 == 0)
line(t, B, SNEAK, lambda m, d, g: pluck(m, max(d, 0.25), bright=0.7, gain=g * 0.6), 0.9, pan=0.3, tr=12)
line(t + 8 * B, B, SNEAK2[:5], clarinet, 0.8, pan=0.15)
put(music, clarinet(62, 0.9, 0.9, glide=10), cap("a little"), pan=0.15)   # sly slide up on "a little extra"

# ---- E. "A bribe? Then he must be real!" (27.4 - 28.8): ta-da in D major ----
t = ls(6)
for i in range(6):
    put(music, accordion(74 + (i % 2) * 2, 0.07, 0.5), t + 0.05 + i * 0.07, pan=0.2)
for m in CH["D"] + (74, 78):
    put(music, accordion(m, 0.9, 0.55), cap("be real"), pan=0.2)
put(music, piano(50, 1.2, 0.7), cap("be real"))

# ---- F. the payoff and the getaway (28.9 - 34.3): up-tempo swing, then train ----
B2 = 60 / 136
t = ls(7) - 0.05
for k, ch in enumerate(["Dm", "Gm", "A7", "Dm", "Dm", "A7"]):
    if t + k * 4 * B2 < ls(8) - 0.2:
        swing_bar(t + k * 4 * B2, ch, B2, 0.85)
line(t, B2, SNEAK + [(b + 8, m, d) for b, m, d in SNEAK2], accordion, 0.65, pan=-0.15, tr=12)

# ---- G. Poisson, ashamed (34.4 - 37.2): slow, falling, minor ----
t = ls(8)
for k, (ch, mel) in enumerate([("Dm", 69), ("Bb", 67), ("Gm", 65), ("A7", 64)]):
    for m in CH[ch]:
        put(music, accordion(m - 12, 0.75, 0.35), t + k * 0.7, pan=0.25)
    put(music, clarinet(mel, 0.7, 0.7), t + k * 0.7, pan=0.1)
    put(music, bass(ROOT[ch], 0.7, 0.8), t + k * 0.7)

# ---- H. "a month later, Lustig comes back" (37.3 - 40.9): theme, cheekier ----
t = ls(9) - 0.05
for k, ch in enumerate(["Dm", "Gm", "Dm"]):
    swing_bar(t + k * 4 * B, ch, B, 0.85)
line(t, B, SNEAK, clarinet, 0.9, pan=0.15)
put(music, cymbal(1.2, 0.5), cap("again."))
for m in (62, 66, 69, 74):
    put(music, accordion(m, 0.35, 0.6), cap("again."), pan=0.2)

# ---- I. the cops (41.0 - 42.7): frantic chase ostinato ----
t = ls(10)
B3 = 60 / 172
for k in range(10):
    put(music, bass([38, 41, 44, 45][k % 4], B3 * 0.9, 1.0), t + k * B3)
    put(music, brush(0.6), t + k * B3)
    put(music, brush(0.4), t + (k + 0.5) * B3)
    for m in (62, 65, 68):
        put(music, accordion(m + (k % 2), B3 * 0.4, 0.4), t + (k + 0.5) * B3, pan=0.3)

# ---- J. America (42.7 - 44.3): a bright brass fanfare over the harbour ----
t = cap("Lustig runs", 10)
for b, m, d in [(0, 60, 0.5), (0.5, 64, 0.5), (1, 67, 0.5), (1.5, 72, 1.5)]:
    for h in (0, -12):
        put(music, brass(m + h, d * 0.5, 0.55), t + b * 0.33, pan=0.1)
put(music, cymbal(1.5, 0.35), t + 0.5)

# ---- K. Alcatraz (44.3 - 46.1): low drone ----
t = cap("and ends up", 10)
put(music, drone(26, END - t, 0.9), t)
put(music, drone(33, 2.0, 0.5), t)

# ---- L. the cell and the certificate (46.1 - 50.9): music-box version of the theme ----
t = ls(11)
MB = 60 / 84
line(t, MB, [(b, m + 12, d) for b, m, d in SNEAK if b < 6], lambda m, d, g: musicbox(m, 1.4, g), 0.8, pan=0.3)
for k, ch in enumerate(["Dm", "Gm", "Dm"]):
    for m in CH[ch]:
        put(music, accordion(m - 12, MB * 1.9, 0.18), t + k * 2 * MB, pan=-0.2)

# ---- M. "apprentice salesman." : the cheeky button ----
t = cap("salesman.")
for m in (62, 65, 69, 71, 74):
    put(music, accordion(m, 1.1, 0.55), t + 0.05, pan=0.2)
put(music, bass(38, 0.9, 1.1), t + 0.05)
put(music, pluck(74, 0.5, bright=0.8, gain=0.4), t + 0.55, pan=0.4)
put(music, kick(0.6), t + 0.05)


# ------------------------------- sound design ------------------------------- #
def typewriter(dur, gain=1.0):
    n = int(dur * SR)
    y = np.zeros(n)
    tt = 0.0
    while tt < dur - 0.08:
        i = int(tt * SR)
        k = tak(rng.uniform(0.6, 1.0))
        k = hp(k, 1500)
        y[i:i + len(k)] += k[: n - i]
        tt += rng.uniform(0.06, 0.13)
    return y * gain


def cash_register(gain=1.0):
    y = np.zeros(int(1.4 * SR))
    for k, (m, d) in enumerate([(96, 0.9), (100, 0.9)]):
        b = bell(m, d, 0.8)
        i = int(k * 0.09 * SR)
        y[i:i + len(b)] += b
    dr = bp(noise(int(0.4 * SR)), 300, 2500) * np.linspace(1, 0, int(0.4 * SR)) * 0.4
    y[: len(dr)] += dr
    return y * gain


def steam_whistle(dur=1.3, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = sum(np.sin(2 * np.pi * f * (1 + 0.004 * np.sin(2 * np.pi * 6 * t)) * t) for f in (523, 659, 784)) / 3
    y += 0.25 * bp(noise(n), 400, 2400)
    return y * env_adsr(n, 0.08, 0.1, 0.85, 0.35) * gain * 0.5


def chuff(dur, gain=1.0, rate0=2.0, rate1=4.5):
    n = int(dur * SR)
    t = np.arange(n) / SR
    ph = 2 * np.pi * np.cumsum(rate0 + (rate1 - rate0) * t / dur) / SR
    gate = np.clip(np.sin(ph), 0, 1) ** 3
    return lp(noise(n), 1600) * gate * gain


def rain(dur, gain=1.0):
    n = int(dur * SR)
    y = hp(noise(n), 3000) * 0.25 + lp(noise(n), 800) * 0.2
    for _ in range(int(dur * 60)):
        i = rng.integers(0, n - 300)
        y[i:i + 200] += bp(noise(200), 2000, 7000) * np.exp(-np.arange(200) / 25) * rng.uniform(0.2, 0.8)
    return y * np.clip(np.arange(n) / (0.3 * SR), 0, 1) * np.clip((n - np.arange(n)) / (0.3 * SR), 0, 1) * gain


def footsteps(dur, rate=2.2, gain=1.0, wet=False):
    n = int(dur * SR)
    y = np.zeros(n)
    for k in range(int(dur * rate)):
        i = int(k / rate * SR)
        s = stone_thud(0.25) if not wet else splash(0.3)
        s = hp(s, 300)
        y[i:i + len(s)] += s[: n - i]
    return y * gain


def police_whistle(dur=0.8, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 2900 * (1 + 0.04 * np.sign(np.sin(2 * np.pi * 28 * t)))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.2 * bp(noise(n), 2000, 5000)
    return y * env_adsr(n, 0.01, 0.05, 0.9, 0.06) * gain * 0.5


def ship_horn(dur=1.8, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = sum(sum(np.sin(2 * np.pi * f * k * (1 + d) * t) / k for k in range(1, 8)) for f, d in ((73, 0), (73, 0.004), (110, 0.002)))
    return lp(y, 900) * env_adsr(n, 0.12, 0.1, 0.9, 0.5) * gain * 0.18


def foghorn(dur=2.2, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 82 * np.where(t > dur * 0.72, 0.8, 1.0)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * ph) / k ** 0.9 for k in range(1, 14))
    return lp(y, 700) * env_adsr(n, 0.15, 0.1, 0.9, 0.4) * gain * 0.2


def gull(gain=1.0):
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    f = 1900 - 900 * t / 0.35 + 150 * np.sin(2 * np.pi * 20 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.4 * np.sin(2 * ph)) * np.sin(np.pi * t / 0.35) * gain * 0.25


def waves(dur, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    return lp(noise(n), 700) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.35 * t) ** 2) * np.clip(t / 0.3, 0, 1) * np.clip((dur - t) / 0.3, 0, 1) * gain


def clang(gain=1.0):
    n = int(2.0 * SR)
    t = np.arange(n) / SR
    y = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in ((180, 1, 2.5), (437, 0.6, 3.5), (811, 0.45, 4.5), (1290, 0.3, 6), (2210, 0.2, 9)))
    th = stone_thud(0.6)
    y = y * 0.4
    y[: len(th)] += th
    return y * gain


def klaxon(gain=1.0):
    n = int(0.7 * SR)
    t = np.arange(n) / SR
    f = np.where(t < 0.35, 330 + 240 * t / 0.35, 570 - 200 * (t - 0.35) / 0.35)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * ph) / k for k in range(1, 12))
    return bp(y, 300, 3000) * env_adsr(n, 0.02, 0.05, 0.9, 0.08) * gain * 0.3


def clink(gain=1.0):
    y = bell(103, 0.6, 0.6)
    y[int(0.07 * SR):] += bell(106, 0.6, 0.4)[: len(y) - int(0.07 * SR)]
    return y * gain


def rustle(dur=0.5, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    return bp(noise(n), 1500, 7000) * (np.abs(np.sin(2 * np.pi * 7 * t)) ** 2) * np.sin(np.pi * t / dur) * gain * 0.5


shot = lambda cue, line_=None: cap(cue, line_) - 2 / 30  # noqa: E731

# street at dusk: city murmur, a klaxon, footsteps
put(sfx, crowd(2.2, 0.18), 0.0, pan=-0.3)
put(sfx, klaxon(0.5), 0.6, pan=-0.5)
put(sfx, footsteps(2.0, 2.4, 0.5), 0.1, pan=0.1)
# the SOLD tag drops and clangs on the girder
t_tag = shot("the Eiffel")
put(sfx, whoosh(0.4, 0.5), t_tag + 4 / 30)
put(sfx, clang(0.7), t_tag + 14 / 30)
put(sfx, crowd(1.4, 0.35, laugh=True), t_tag + 0.9)
# café: chatter, clinks, newspaper
put(sfx, crowd(2.1, 0.22), ls(1), pan=0.3)
put(sfx, clink(0.4), ls(1) + 0.5, pan=0.4)
put(sfx, rustle(0.5, 0.6), ls(1) + 0.15)
put(sfx, rustle(0.4, 0.5), shot("Lustig reads"))
# rust: metal creak in the wind
put(sfx, creak(1.4, 0.35), shot("costs a"))
put(sfx, wind(1.6, 0.25), shot("costs a"))
# forging letters: typewriter, then the stamp
put(sfx, typewriter(1.0, 0.45), ls(2), pan=-0.2)
f_forge = 57  # forge shot length in frames
put(sfx, stone_thud(0.55), ls(2) - 2 / 30 + round(f_forge * 0.55) / 30)
# the Crillon: car door, engine idle, klaxon, murmur
t_cr = shot("invites")
put(sfx, lp(chuff(3.0, 0.25, 14, 14), 400), t_cr)
put(sfx, stone_thud(0.3), t_cr + 0.3)
put(sfx, crowd(3.0, 0.2), t_cr)
# salon murmur and glasses
put(sfx, crowd(4.8, 0.12), ls(3))
put(sfx, clink(0.25), ls(3) + 0.4, pan=0.3)
put(sfx, crowd(1.2, 0.25), cap("Seven") + 0.1)
# the tour under the tower: wind + ooh
put(sfx, wind(2.4, 0.3), shot("is new in"))
put(sfx, crowd(1.3, 0.3, cheer=True), shot("is new in") + 0.5)
# envelope slides
put(sfx, rustle(0.7, 0.7), shot("could use"))
# Poisson's laugh beat
put(sfx, crowd(1.0, 0.25, laugh=True), ls(6) + 0.6)
# paying: briefcase clasps, cash register on "bribe."
put(sfx, tak(0.6), ls(7) + 0.2)
put(sfx, tak(0.6), ls(7) + 0.32)
put(sfx, cash_register(0.6), cap("bribe.", 7))
# the night train to Vienna
t_tr = shot("the cash and")
put(sfx, steam_whistle(1.2, 0.55), t_tr + 0.1)
put(sfx, chuff(2.0, 0.45, 2.0, 4.0), t_tr + 0.2)
put(sfx, whoosh(0.8, 0.3), t_tr + 1.0)
# Poisson in the rain past the police station
put(sfx, rain(2.9, 0.45), ls(8))
put(sfx, footsteps(2.8, 1.8, 0.5, wet=True), ls(8))
# Lustig returns: car + door
put(sfx, klaxon(0.35), ls(9) + 0.1, pan=0.4)
put(sfx, stone_thud(0.3), ls(9) + 0.6)
put(sfx, crowd(1.5, 0.2), shot("and sells"))
# the cops
put(sfx, police_whistle(0.45, 0.55), ls(10) - 0.05)
put(sfx, police_whistle(0.6, 0.55), ls(10) + 0.5)
put(sfx, stone_thud(0.6), ls(10) + 0.05)   # door bursts open
put(sfx, crowd(1.5, 0.3), ls(10) + 0.1)
put(sfx, whoosh(0.5, 0.4), ls(10) + 1.2)
# America: liner horn, waves, gulls
t_am = shot("Lustig runs")
put(sfx, ship_horn(1.5, 0.6), t_am + 0.05)
put(sfx, waves(1.7, 0.35), t_am)
# Alcatraz: foghorn, waves, gulls
t_al = shot("and ends up")
put(sfx, foghorn(1.8, 0.6), t_al + 0.05)
put(sfx, waves(1.9, 0.4), t_al)
for k in range(3):
    put(sfx, gull(0.5), t_al + 0.3 + k * 0.45, pan=0.3 - k * 0.3)
# the cell door clangs shut
put(sfx, clang(0.6), ls(11) - 0.02)
put(sfx, rustle(0.6, 0.5), shot("his death"))
# "apprentice salesman." — the rubber stamp
put(sfx, stone_thud(0.6), cap("salesman.") + 0.02)

# ------------------------------- master ----------------------------------- #
def norm(x, peak=0.9):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


m = norm(lp(music.T, 12000).T, 0.8)
s = norm(sfx, 0.8)
sf.write("public/eiffel/music.wav", m.astype(np.float32), SR)
sf.write("public/eiffel/sfx.wav", s.astype(np.float32), SR)
print("music + sfx written", G["DUR"])
