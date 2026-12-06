"""Score + sound design for the Gribshunden Short (1495 / 2026).
Reuses the instrument/SFX helpers of castle_audio.py and eiffel_audio.py. Writes public/griffin/music.wav + sfx.wav."""
import numpy as np
import soundfile as sf

src = open("tools/castle_audio.py").read()
lib = src[: src.index("# ------------------------------- the score")] + src[src.index("# ------------------------------- sound design"): src.index("S = T[\"lines\"]")]
lib = lib.replace("src/data/castle_timeline.json", "src/data/griffin_timeline.json")
G = {}
exec(lib, G)
e = open("tools/eiffel_audio.py").read()
exec(e[e.index("# ------------------------------ new instruments"): e.index("CH = {")], G)
e2 = e[e.index("# ------------------------------- sound design ------------------------------- #"): e.index("shot = lambda")]
exec(e2, G)
globals().update({k: v for k, v in G.items() if not k.startswith("__")})
T = G["T"]
music, sfx = G["music"], G["sfx"]
ls = lambda i: T["lines"][i]["startMs"] / 1000  # noqa: E731
END = T["durationMs"] / 1000
shot = lambda cue, line_=None: cap(cue, line_) - 2 / 30  # noqa: E731

def strings(m, dur, gain=1.0):
    """Soft string pad: detuned saw-ish partials, slow attack."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for det in (-0.004, 0, 0.004):
        ph = 2 * np.pi * mf(m) * (1 + det) * t * (1 + 0.002 * np.sin(2 * np.pi * 5 * t))
        y += sum(np.sin(k * ph) / k for k in range(1, 9))
    return lp(y, 2400) * env_adsr(n, 0.25, 0.1, 0.9, min(0.4, dur * 0.4)) * gain * 0.06

def chord(t0, notes, dur, inst, gain=1.0, pan=0.0):
    for m in notes:
        put(music, inst(m, dur, gain), t0, pan=pan)

def snare(gain=1.0, roll=False):
    n = int((0.5 if roll else 0.15) * SR)
    t = np.arange(n) / SR
    y = bp(noise(n), 1500, 8000) * np.exp(-t * (6 if roll else 22))
    if roll:
        y *= 0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 28 * t))
    y += 0.4 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30)
    return y * gain * 0.5


DOR = [62, 64, 65, 67, 69, 71, 72, 74]  # D dorian
def drum(gain=1.0):
    n = int(0.35 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-t * 30)) / SR) * np.exp(-t * 9) + 0.25 * bp(noise(n), 200, 1200) * np.exp(-t * 20)) * gain

# ---- A. hook: royal fanfare, then the blast ----
t = 0.05
for b, m, d in [(0, 62, 0.3), (0.3, 66, 0.3), (0.6, 69, 0.3), (0.9, 74, 0.9), (1.9, 72, 0.3), (2.2, 74, 1.2)]:
    for h in (0, -12):
        put(music, brass(m + h, d, 0.5), t + b, pan=0.1)
for k in range(8):
    put(music, drum(0.7 if k % 4 == 0 else 0.4), t + k * 0.42)
put(music, drone(38, 3.6, 0.6), 0.0)
t_boom = shot("Then it blew") + 3 / 30
put(music, boom(1.1), t_boom)
put(music, cymbal(2.0, 0.6), t_boom)

# ---- B. the king's ambition: a court dance (lute + recorder) ----
B = 60 / 132
t = ls(1) - 0.05
for k in range(int((ls(2) - t) / B)):
    put(music, pluck([50, 57, 62, 57][k % 4], B * 0.9, bright=0.5, gain=0.55), t + k * B, pan=-0.2)
    if k % 2 == 0:
        put(music, drum(0.3), t + k * B)
for b, m, d in [(0, 74, 1), (1, 72, 0.5), (1.5, 71, 0.5), (2, 69, 1), (3, 67, 1), (4, 69, 0.5), (4.5, 71, 0.5), (5, 72, 1), (6, 74, 1.5)]:
    if t + b * B < ls(2) - 0.1:
        put(music, flute(m, d * B * 0.95, 0.55), t + b * B, pan=0.2)
put(music, bell(86, 1.5, 0.4), cap("Sweden too."))

# ---- C. setting sail: 6/8 with drone and frame drum; spice sparkle; sturgeon "bwomp" ----
B6 = 60 / 150
t = ls(2) - 0.05
put(music, drone(38, ls(3) - t, 0.55), t)
put(music, drone(45, ls(3) - t, 0.35), t)
for k in range(int((ls(3) - t) / (3 * B6))):
    t0 = t + k * 3 * B6
    put(music, drum(0.55), t0)
    put(music, drum(0.3), t0 + 2 * B6)
    put(music, pluck([62, 65, 69][k % 3], B6 * 2.5, bright=0.6, gain=0.4), t0 + B6, pan=0.25)
SAIL = [(0, 69, 1), (1, 71, 0.5), (1.5, 72, 0.5), (2, 74, 1.5), (3.5, 72, 0.5), (4, 71, 1), (5, 69, 1), (6, 67, 1.5), (7.5, 65, 0.5), (8, 64, 1), (9, 62, 2)]
for b, m, d in SAIL:
    if t + b * B6 * 1.5 < cap("saffron") - 0.1:
        put(music, flute(m, d * B6 * 1.4, 0.5), t + b * B6 * 1.5, pan=-0.15)
put(music, bell(98, 1.2, 0.45), cap("saffron"))
put(music, bell(102, 1.2, 0.35), cap("saffron") + 0.08)
put(music, brass(38, 0.5, 0.5, bright=0.4), cap("sturgeon.")); put(music, brass(33, 0.7, 0.5, bright=0.4, drop=0.05), cap("sturgeon.") + 0.32)

# ---- D. "One look at this ship, and Sweden is mine!" ----
t = cap("is mine")
for m in (50, 62, 66, 69, 74):
    put(music, brass(m, 0.9, 0.42), t)
put(music, cymbal(1.4, 0.45), t)
put(music, drum(0.8), t)

# ---- E. night ashore: quiet drone, a low flute ----
t = ls(4)
put(music, lp(drone(38, 2.2, 0.5), 600), t)
put(music, flute(62, 0.8, 0.35), t + 0.2); put(music, flute(65, 0.9, 0.35), t + 1.0)

# ---- F. the explosion, the fire, "and sinks." ----
t_ex = ls(5) - 2 / 30 + 6 / 30
put(music, boom(1.2), t_ex)
put(music, cymbal(2.5, 0.6), t_ex)
for m in (38, 45, 50, 53):
    put(music, brass(m, 0.9, 0.45, bright=0.5), cap("and sinks"))

# ---- G. lament for the sturgeon ----
t = ls(6)
chord(t, (50, 57, 62, 65), ls(7) - t, strings, 0.9)
for i, m in enumerate([69, 67, 65, 64, 62]):
    put(music, flute(m, 0.48, 0.5), t + 0.1 + i * 0.47)

# ---- H. the no-show: sneaky pizzicato, then a deflating 'wah-wah' as Hans sails home ----
t = ls(7)
for i, m in enumerate([62, 65, 69, 65, 62, 65, 69, 72, 69, 65]):
    put(music, pluck(m, 0.2, bright=0.7, gain=0.45), t + i * 0.24, pan=0.3)
    if i % 2 == 0:
        put(music, bass(38 if i % 4 == 0 else 45, 0.22, 0.6), t + i * 0.24)
t = cap("home.")
for k, m in enumerate([58, 57, 56]):
    put(music, brass(m, 0.3 if k < 2 else 0.8, 0.45, bright=0.5, drop=0.05 if k == 2 else 0.0), t + k * 0.28 - 0.5)

# ---- I. two years and an army: war drums and horns ----
t = ls(8) - 0.05
for k in range(int((ls(9) - t) / 0.42)):
    put(music, drum(0.8 if k % 2 == 0 else 0.5), t + k * 0.42)
    put(music, snare(0.35), t + k * 0.42 + 0.21)
for b, m in [(0, 50), (0.8, 57), (1.6, 62), (2.4, 57)]:
    put(music, brass(m, 0.75, 0.45), t + b, pan=-0.1)
put(music, cymbal(1.6, 0.5), cap("Sweden.", 8))

# ---- J. the wreck: mysterious pad, harp-like music box ----
t = ls(9)
put(music, lp(drone(38, ls(10) - t, 0.6), 700), t)
chord(t, (50, 57, 64), ls(10) - t, strings, 0.8)
for i, m in enumerate([74, 76, 77, 81, 77, 76, 74, 72]):
    put(music, musicbox(m, 1.3, 0.45), t + 0.3 + i * 0.6, pan=0.3)
put(music, bell(93, 1.4, 0.4), cap("barrel."))

# ---- K. 2026: bright modern plucks (marimba-ish), shimmer on "chain mail" ----
t = ls(10) - 0.05
for k in range(int((ls(11) - t) / 0.2)):
    put(music, pluck([74, 78, 81, 78, 76, 79, 83, 79][k % 8], 0.18, bright=0.9, gain=0.35), t + k * 0.2, pan=0.2 if k % 2 else -0.2)
put(music, bell(98, 1.6, 0.5), cap("chain mail")); put(music, bell(105, 1.6, 0.35), cap("chain mail") + 0.1)

# ---- L. suspense, then the button on "Swedish archaeologists." ----
t = ls(11)
put(music, riser(ls(12) - t, 0.4), t)
chord(t, (50, 56, 62), ls(12) - t, strings, 0.8)
t = ls(12)
for m in (50, 62, 66, 69, 74, 78):
    put(music, brass(m, 1.4, 0.42), t)
chord(t, (50, 57, 62, 66), 1.8, strings, 1.0)
put(music, cymbal(1.8, 0.55), t); put(music, drum(0.8), t)

# ------------------------------- sound design ------------------------------- #
put(sfx, waves(5.0, 0.35), 0.0)
put(sfx, gull(0.4), 0.8); put(sfx, gull(0.35), 1.6)
put(sfx, creak(1.6, 0.3), 1.0)
put(sfx, boom(0.9), t_boom); put(sfx, splash(0.5), t_boom + 0.3)
put(sfx, creak(1.4, 0.3), ls(1) + 0.4)
put(sfx, waves(7.0, 0.3), ls(2)); put(sfx, whoosh(0.8, 0.3), ls(2) + 0.2); put(sfx, gull(0.35), ls(2) + 1.5)
put(sfx, crowd(1.4, 0.2), shot("loaded with"))
put(sfx, clink(0.3), shot("saffron") + 0.3)
put(sfx, crowd(1.8, 0.4, cheer=True), cap("is mine") + 0.1)
crack = lambda d, g: np.concatenate([bp(noise(int(0.03 * SR)), 1500, 7000) * np.random.default_rng(i).uniform(0.2, 1) if i % 3 == 0 else np.zeros(int(0.03 * SR)) for i in range(int(d / 0.03))]) * g  # noqa: E731
put(sfx, crack(2.0, 0.35), ls(4))
put(sfx, boom(1.0), t_ex); put(sfx, crowd(1.4, 0.3), t_ex + 0.4)
fire = lambda d, g: lp(noise(int(d * SR)), 900) * (0.7 + 0.3 * np.sin(np.arange(int(d * SR)) / SR * 2 * np.pi * 3)) * g  # noqa: E731
put(sfx, fire(2.2, 0.45), t_ex + 0.3)
put(sfx, crack(2.0, 0.4), t_ex + 0.3)
put(sfx, splash(0.6), ls(6) - 0.1)
for k in range(8):
    put(sfx, lp(bp(noise(int(0.08 * SR)), 300, 1600), 1200) * 0.3, ls(6) + 0.2 + k * 0.28)
put(sfx, gull(0.35), ls(7) + 0.4); put(sfx, footsteps(2.2, 2.2, 0.35), ls(7))
put(sfx, waves(1.6, 0.3), shot("until Hans"))
put(sfx, crowd(3.0, 0.45, cheer=True), ls(8))
for k in range(10):
    put(sfx, lp(bp(noise(int(0.08 * SR)), 300, 1600), 1200) * 0.25, ls(9) + 0.3 + k * 0.5)
motor = lambda d, g: lp(np.sin(2 * np.pi * 55 * np.arange(int(d * SR)) / SR) * 0.6 + noise(int(d * SR)) * 0.3, 400) * g  # noqa: E731
put(sfx, motor(3.4, 0.25), ls(10)); put(sfx, waves(3.4, 0.25), ls(10))
put(sfx, bell(105, 0.3, 0.2), ls(10) + 0.6); put(sfx, bell(105, 0.3, 0.2), ls(10) + 1.6)
put(sfx, crowd(2.2, 0.5, cheer=True), ls(12) + 0.1)

def norm(x, peak=0.9):
    return x / (np.max(np.abs(x)) + 1e-9) * peak

sf.write("public/griffin/music.wav", norm(lp(music.T, 12000).T, 0.8).astype(np.float32), SR)
sf.write("public/griffin/sfx.wav", norm(sfx, 0.8).astype(np.float32), SR)
print("ok", G["DUR"])
