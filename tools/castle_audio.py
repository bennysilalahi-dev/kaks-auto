"""Score + sound design for the Château Gaillard Short, synthesised from scratch.

Writes public/castle/music.wav, public/castle/sfx.wav and public/castle/mix.wav
(voice + ducked music + sfx), all 44.1 kHz stereo. Timings follow the voice
timeline (src/data/castle_timeline.json)."""
import json
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

SR = 44100
T = json.load(open("src/data/castle_timeline.json"))
DUR = T["durationMs"] / 1000 + 0.6
N = int(DUR * SR)
rng = np.random.default_rng(7)


def cap(word, line=None):
    """Start time (s) of the first caption chunk containing `word` (optionally from a line)."""
    t0 = T["lines"][line]["startMs"] if line is not None else 0
    for c in T["captions"]:
        if c["startMs"] >= t0 and word in c["text"]:
            return c["startMs"] / 1000
    raise KeyError(word)


def mf(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def env_adsr(n, a=0.01, d=0.1, s=0.7, r=0.1):
    t = np.arange(n) / SR
    dur = n / SR
    e = np.ones(n) * s
    ai = t < a
    e[ai] = t[ai] / max(a, 1e-4)
    di = (t >= a) & (t < a + d)
    e[di] = 1 - (1 - s) * (t[di] - a) / max(d, 1e-4)
    ri = t > dur - r
    e[ri] *= np.clip((dur - t[ri]) / max(r, 1e-4), 0, 1)
    return e


def lp(x, f, order=2):
    return sosfilt(butter(order, min(f, SR / 2 - 100) / (SR / 2), "low", output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f / (SR / 2), "high", output="sos"), x)


def bp(x, f0, f1, order=2):
    return sosfilt(butter(order, [f0 / (SR / 2), min(f1, SR / 2 - 100) / (SR / 2)], "band", output="sos"), x)


# ------------------------------ instruments ------------------------------ #
def pluck(m, dur, decay=0.996, bright=0.55, gain=1.0):
    """Karplus-Strong plucked string (lute / harp / pizzicato), vectorised per period."""
    f = mf(m)
    P = max(2, int(round(SR / f)))
    n = int(dur * SR)
    burst = rng.uniform(-1, 1, P)
    burst = lp(burst, 1500 + bright * 7000)
    out = np.zeros(n + P + 1)
    out[:P] = burst
    i = P
    while i < n:
        j = min(i + P, n)
        prev = out[i - P:j - P]
        prev2 = out[i - P - 1:j - P - 1] if i - P - 1 >= 0 else np.concatenate([[0], out[i - P:j - P - 1]])
        out[i:j] = decay * 0.5 * (prev + prev2[: j - i])
        i = j
    y = out[:n]
    y *= np.minimum(1, (n - np.arange(n)) / (0.02 * SR))  # tiny release
    return y * gain


def flute(m, dur, gain=1.0, vib=0.004):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = mf(m) * (1 + vib * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.12) / 0.2, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) + 0.28 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    y += 0.04 * bp(rng.standard_normal(n), mf(m) * 0.8, mf(m) * 3)
    return y * env_adsr(n, 0.035, 0.08, 0.8, min(0.09, dur * 0.3)) * gain * 0.6


def brass(m, dur, gain=1.0, bright=0.75, drop=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = mf(m) * (1 - drop * np.clip(t / max(dur, 1e-3), 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    b = bright * np.clip(t / 0.06, 0.25, 1)
    y = np.zeros(n)
    for k in range(1, 14):
        y += (b ** (k - 1)) / k * np.sin(k * ph)
    return y * env_adsr(n, 0.03, 0.12, 0.75, min(0.12, dur * 0.3)) * gain * 0.35


def drone(m, dur, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    ph = 2 * np.pi * mf(m) * t
    y = sum(np.sin(k * ph + k) / k ** 1.6 for k in range(1, 16))
    y *= 1 + 0.08 * np.sin(2 * np.pi * 0.7 * t)
    return lp(y, 1400) * env_adsr(n, 0.4, 0.2, 0.9, 0.6) * gain * 0.25


def frame_drum(gain=1.0):
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    f = 55 + 45 * np.exp(-t * 30)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11)
    y += 0.25 * lp(rng.standard_normal(n), 900) * np.exp(-t * 40)
    return y * gain


def tak(gain=1.0):
    n = int(0.08 * SR)
    t = np.arange(n) / SR
    return bp(rng.standard_normal(n), 900, 3500) * np.exp(-t * 60) * gain * 0.7


def tambourine(gain=1.0):
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    y = hp(rng.standard_normal(n), 6000) * np.exp(-t * 30) * 0.5
    for fj in (6400, 7900, 9300, 11200):
        y += 0.12 * np.sin(2 * np.pi * fj * (1 + rng.uniform(-0.01, 0.01)) * t) * np.exp(-t * 26)
    return y * gain


def taiko(gain=1.0):
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    f = 42 + 38 * np.exp(-t * 18)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5)
    y += 0.3 * lp(rng.standard_normal(n), 400) * np.exp(-t * 25)
    return y * gain


def bell(m, dur=4.0, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = mf(m)
    y = np.zeros(n)
    for ratio, amp, dec in ((0.5, 0.6, 0.7), (1.0, 1.0, 1.1), (1.19, 0.5, 1.6), (1.56, 0.35, 2.0), (2.0, 0.4, 2.4), (2.74, 0.25, 3.2), (3.0, 0.2, 3.6), (4.5, 0.12, 5.0)):
        y += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t * dec)
    y *= np.clip(t / 0.004, 0, 1)
    return y * gain * 0.35


def cymbal(dur=2.0, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 4500) * np.exp(-t * 2.2) * gain * 0.25


def boom(gain=1.0):
    n = int(1.8 * SR)
    t = np.arange(n) / SR
    f = 34 + 50 * np.exp(-t * 9)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    y += 0.4 * lp(rng.standard_normal(n), 300) * np.exp(-t * 6)
    return y * gain


def riser(dur, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    k = t / dur
    noise = rng.standard_normal(n)
    y = np.zeros(n)
    # sweep a band-pass upward in chunks
    chunks = 24
    for c in range(chunks):
        a, b = int(c * n / chunks), int((c + 1) * n / chunks)
        fc = 300 * (2 ** (c / chunks * 4.5))
        seg = bp(noise[max(0, a - 2000):b], fc * 0.7, fc * 1.4)[-(b - a):]
        y[a:b] = seg
    trem = sum(np.sin(2 * np.pi * mf(m) * (1 + 0.5 * k) * t) for m in (50, 53, 57)) * 0.12 * (0.6 + 0.4 * np.sin(2 * np.pi * 14 * t))
    return (y * 0.6 + trem) * (k ** 2) * gain


# ------------------------------- mixing buses ----------------------------- #
music = np.zeros((N, 2))
sfx = np.zeros((N, 2))


def put(bus, x, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N or i + len(x) <= 0:
        return
    x = x[: N - i] if i + len(x) > N else x
    l, r = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
    bus[i:i + len(x), 0] += x * gain * l * 1.41
    bus[i:i + len(x), 1] += x * gain * r * 1.41


# chord tones: (root, third, fifth) midi in octave 3
CH = {"Dm": (50, 53, 57), "C": (48, 52, 55), "G": (43, 47, 50), "A": (45, 49, 52), "F": (41, 45, 48), "D": (50, 54, 57), "Bb": (46, 50, 53)}


def lute_bar(t0, chord, beat, gain=0.32, oct_=0):
    r, th, fi = (x + 12 * oct_ for x in CH[chord])
    pat = [r, fi, r + 12, th + 12, r + 12, fi, th + 12, fi]
    for k, m in enumerate(pat):
        put(music, pluck(m, beat * 1.4, 0.995, 0.5), t0 + k * beat / 2, gain * (1.0 if k % 2 == 0 else 0.75), pan=-0.25)


def drums_bar(t0, beat, gain=0.5, tamb=True):
    put(music, frame_drum(), t0, gain)
    put(music, tak(), t0 + beat, gain * 0.7, pan=0.2)
    put(music, frame_drum(0.6), t0 + 2 * beat, gain)
    put(music, tak(), t0 + 3 * beat, gain * 0.7, pan=0.2)
    if tamb:
        for k in range(4):
            put(music, tambourine(), t0 + k * beat + beat / 2, gain * 0.45, pan=0.45)


def melody(t0, beat, notes, gain=0.3, inst=flute, pan=0.2):
    for b, m, d in notes:
        put(music, inst(m, d * beat * 0.95), t0 + b * beat, gain, pan=pan)


THEME_A = [(0, 74, 1), (1, 69, 0.5), (1.5, 74, 0.5), (2, 76, 0.5), (2.5, 77, 0.5), (3, 76, 0.5), (3.5, 74, 0.5), (4, 72, 1), (5, 69, 0.5), (5.5, 72, 0.5), (6, 74, 1.5), (7.5, 69, 0.5)]
THEME_B = [(0, 74, 0.5), (0.5, 76, 0.5), (1, 77, 1), (2, 79, 0.5), (2.5, 77, 0.5), (3, 76, 1), (4, 74, 0.5), (4.5, 72, 0.5), (5, 74, 0.5), (5.5, 76, 0.5), (6, 74, 2)]

# ------------------------------- the score -------------------------------- #
# A — hook: timpani roll + royal fanfare, then the comic deflation on "toilet"
for k in range(10):
    put(music, frame_drum(0.35 + k * 0.05), 0.0 + k * 0.07, 0.6)
for b, m, d in [(0.62, 62, 0.12), (0.76, 62, 0.12), (0.9, 62, 0.12), (1.04, 69, 0.85)]:
    for off in (0, 4, 7):
        put(music, brass(m + off + 12 * (off > 0), d), b, 0.42 if off == 0 else 0.25, pan=(off - 3) / 10)
put(music, cymbal(1.6), 1.04, 0.5)
t_bec = cap("because of a")
put(music, pluck(62, 0.4, 0.98, 0.3), t_bec + 0.05, 0.6)
put(music, pluck(57, 0.4, 0.98, 0.3), t_bec + 0.35, 0.6)
t_toi = cap("toilet.", 0)
put(music, brass(38, 0.7, 0.9, 0.5, drop=0.25), t_toi, 0.9)  # tuba "bwomp"

# B — main theme while Richard builds and boasts (112 BPM)
beat = 60 / 112
bar = 4 * beat
tB = cap("You see,")
tC = cap("Then Richard")
chords = ["Dm", "C", "G", "Dm", "Dm", "C", "G", "A"]
t_phil = T["lines"][3]["startMs"] / 1000
t_rich = T["lines"][4]["startMs"] / 1000
k = 0
while tB + k * bar < tC - 0.2:
    t0 = tB + k * bar
    lute_bar(t0, chords[k % 8], beat)
    drums_bar(t0, beat, 0.42)
    put(music, drone(38, bar), t0, 0.5)
    k += 1
melody(tB + 0 * bar, beat, THEME_A)
melody(tB + 2 * bar, beat, THEME_B)
# Philip: French brass jab instead of the recorder
for b, m in [(0, 62), (0.5, 62), (1, 65), (2, 64), (2.5, 62), (3, 57)]:
    put(music, brass(m, beat * 0.4, 1.0, 0.8), t_phil + 0.1 + b * beat, 0.35, pan=0.3)
# Richard: recorder answers, bright
melody(t_rich, beat, [(0, 74, 0.5), (0.5, 76, 0.5), (1, 78, 0.5), (1.5, 81, 1.5)], 0.32)
for off in (0, 4, 7):
    put(music, brass(62 + off, beat * 1.2), tC - 0.55, 0.3)

# C — Richard dies (bell, sustained minor), then sneaky pizzicato for John
put(music, drone(38, 1.6), tC, 0.6)
put(music, drone(45, 1.6), tC, 0.35)
put(music, bell(50, 4.5), tC + 0.05, 1.0)
tJ = cap("His brother")
tD = T["lines"][7]["startMs"] / 1000
sb = 60 / 100
walk = [50, 53, 55, 56, 57, None, 57, 56, 55, 53, 50, None, 48, 50, 52, 53]
for i, m in enumerate(walk * 2):
    t0 = tJ + i * sb / 2
    if t0 > tD - 0.3:
        break
    if m is not None:
        put(music, pluck(m - 12, 0.25, 0.975, 0.35), t0, 0.7, pan=-0.2)
    if i % 4 == 2:
        put(music, pluck(m + 12 if m else 74, 0.2, 0.97, 0.6), t0, 0.35, pan=0.35)
    if i % 2 == 1:
        put(music, tambourine(0.5), t0, 0.25, pan=0.5)
t_ups = cap("a toilet,")
put(music, pluck(74, 0.3, 0.97, 0.7), t_ups, 0.6)
put(music, pluck(81, 0.4, 0.97, 0.7), t_ups + 0.15, 0.6)

# D — the siege: war drums + low brass ostinato
tM = cap("Months go")
k = 0
while tD + k * bar < tM - 0.1:
    t0 = tD + k * bar
    put(music, taiko(), t0, 0.7)
    put(music, taiko(0.6), t0 + beat * 1.5, 0.6)
    put(music, taiko(0.8), t0 + 2 * beat, 0.7)
    put(music, tak(), t0 + 3 * beat, 0.4)
    put(music, tak(), t0 + 3.5 * beat, 0.4)
    for j, m in enumerate([50, 53, 52, 48]):
        put(music, brass(m - 12, beat * 0.95, 0.9, 0.6), t0 + j * beat, 0.28)
    put(music, drone(38, bar), t0, 0.5)
    k += 1
t_short = cap("short.")
for j, m in enumerate([57, 56, 55]):
    put(music, brass(m, 0.32, 1.0, 0.7), t_short + j * 0.3, 0.4)
put(music, brass(54, 0.9, 1.0, 0.7, drop=0.03), t_short + 0.9, 0.4)  # sad trombone
put(music, taiko(1.2), cap("thick."), 0.8)

# months go by: sparse harp + drone (winter), then a riser as Bogis looks up
t_look = cap("looks up and")
t_chute = cap("The toilet", 9)
harp = [50, 57, 62, 64, 65, 69, 65, 64]
for i in range(int((t_look - tM) / (beat / 2))):
    put(music, pluck(harp[i % 8] + 12, 1.2, 0.997, 0.4), tM + i * beat / 2, 0.22, pan=0.3 * np.sin(i))
put(music, drone(38, t_chute - tM), tM, 0.35)
for i, m in enumerate([62, 65, 64, 69]):
    put(music, pluck(m + 12, 0.3, 0.98, 0.6), cap("named Bogis") + i * 0.14, 0.4)
put(music, riser(t_chute - t_look + 0.05), t_look, 0.55)

# E — the sting on "The toilet chute."
put(music, boom(), t_chute, 1.0)
for off in (0, 3, 7, 12):
    put(music, brass(50 + off, 1.4, 1.0, 0.85), t_chute + 0.02, 0.3)
put(music, cymbal(2.0), t_chute, 0.7)

# F — comic chase up the chute and through the gates (128 BPM), then triumph
tF = cap("He climbs")
tS = cap("In March")
fb = 60 / 128
fbar = 4 * fb
k = 0
while tF + k * fbar < tS - 0.15:
    t0 = tF + k * fbar
    lute_bar(t0, ["Dm", "C", "Dm", "A"][k % 4], fb, 0.3)
    drums_bar(t0, fb, 0.5)
    k += 1
melody(tF, fb, [(b, m + 0, d) for b, m, d in THEME_A], 0.3)
t_gates = cap("gates.")
for off in (0, 4, 7):
    put(music, brass(62 + off, 0.5), t_gates, 0.35)
put(music, cymbal(1.2), t_gates, 0.4)
# triumphant march in D major
tG = T["lines"][12]["startMs"] / 1000
mb = 60 / 104
k = 0
while tS + k * 4 * mb < tG - 0.1:
    t0 = tS + k * 4 * mb
    put(music, taiko(0.8), t0, 0.6)
    put(music, frame_drum(), t0 + 2 * mb, 0.5)
    for j in range(4):
        put(music, tak(), t0 + j * mb + mb / 2, 0.3)
    put(music, drone(38, 4 * mb), t0, 0.45)
    k += 1
fan = [(0, 62, 0.5), (0.5, 66, 0.5), (1, 69, 1), (2, 74, 1.5), (3.5, 71, 0.5), (4, 69, 1), (5, 66, 0.5), (5.5, 69, 0.5), (6, 74, 1.4)]
for b, m, d in fan:
    put(music, brass(m, d * mb * 0.95, 0.9), tS + 0.1 + b * mb, 0.4, pan=-0.15)
    put(music, brass(m - 12, d * mb * 0.95, 0.6), tS + 0.1 + b * mb, 0.22, pan=0.15)

# G — callback: cheeky reprise and the button ending
k = 0
while tG + k * bar < DUR - 1.2:
    lute_bar(tG + k * bar, ["Dm", "C"][k % 2], beat, 0.28)
    drums_bar(tG + k * bar, beat, 0.35)
    k += 1
melody(tG, beat, THEME_A[:7], 0.3)
t_end = cap("a toilet.", 12)
put(music, brass(38, 0.8, 0.95, 0.5, drop=0.25), t_end + 0.05, 0.9)
for off in (0, 7, 12, 16):
    put(music, brass(50 + off, 1.2, 0.8), t_end + 0.62, 0.28)
put(music, cymbal(1.0), t_end + 0.62, 0.35)

# ------------------------------- sound design ----------------------------- #
def noise(n):
    return rng.standard_normal(n)


def wind(dur, gain=1.0, howl=False):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = lp(noise(n), 900 if howl else 600)
    if howl:
        y += 0.3 * bp(noise(n), 500, 900) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.3 * t))
    e = (0.55 + 0.45 * np.sin(2 * np.pi * 0.17 * t + 1)) * np.clip(t / 0.5, 0, 1) * np.clip((dur - t) / 0.5, 0, 1)
    return y * e * gain


def crackle(dur, gain=1.0):
    n = int(dur * SR)
    y = lp(noise(n), 500) * 0.25
    for _ in range(int(dur * 18)):
        i = rng.integers(0, n - 400)
        y[i:i + 300] += bp(noise(300), 1500, 6000) * np.exp(-np.arange(300) / 40) * rng.uniform(0.3, 1.2)
    return y * gain * np.clip(np.arange(n) / (0.2 * SR), 0, 1) * np.clip((n - np.arange(n)) / (0.2 * SR), 0, 1)


def flush(gain=1.0):
    n = int(2.2 * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    nn = noise(n)
    for c in range(20):
        a, b = int(c * n / 20), int((c + 1) * n / 20)
        fc = 2500 - 1800 * (c / 20)
        y[a:b] = bp(nn[max(0, a - 1500):b], fc * 0.5, fc * 1.5)[-(b - a):]
    y *= np.exp(-t * 1.2) * np.clip(t / 0.05, 0, 1)
    for _ in range(28):  # gurgling bubbles
        i = rng.integers(0, int(n * 0.85))
        m = int(0.05 * SR)
        tt = np.arange(m) / SR
        f0 = rng.uniform(250, 700)
        y[i:i + m] += 0.5 * np.sin(2 * np.pi * (f0 + 1800 * tt) * tt) * np.exp(-tt * 60)
    return y * gain


def stone_thud(gain=1.0):
    n = int(0.6 * SR)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-t * 25)) / SR) * np.exp(-t * 9)
    y += 0.6 * lp(noise(n), 1200) * np.exp(-t * 18)
    y += 0.15 * bp(noise(n), 2000, 6000) * np.exp(-t * 30)  # grit
    return y * gain


def boing(gain=1.0):
    n = int(0.6 * SR)
    t = np.arange(n) / SR
    f = 220 * (1 + 0.6 * np.exp(-t * 6) * np.sin(2 * np.pi * 14 * t)) * (1 + 1.2 * t)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.5) * gain * 0.6


def splash(gain=1.0):
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    return (bp(noise(n), 400, 5000) * np.exp(-t * 6) * (1 - np.exp(-t * 80))) * gain * 0.7


def creak(dur=1.6, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 95 + 40 * np.sin(2 * np.pi * 0.7 * t) + 25 * rng.standard_normal(n).cumsum() / np.sqrt(np.arange(1, n + 1)) * 0.2
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = sum(np.sin(k * ph) / k for k in range(1, 30))
    stick = (np.sin(2 * np.pi * 9 * t) > 0.2).astype(float) * 0.6 + 0.4
    y = bp(saw * stick, 300, 2600)
    return y * np.clip(t / 0.08, 0, 1) * np.clip((dur - t) / 0.2, 0, 1) * gain * 0.5


def whoosh(dur=0.8, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    k = t / dur
    y = np.zeros(n)
    nn = noise(n)
    for c in range(16):
        a, b = int(c * n / 16), int((c + 1) * n / 16)
        fc = 300 + 2500 * np.sin(np.pi * c / 16)
        y[a:b] = bp(nn[max(0, a - 1500):b], fc * 0.6, fc * 1.6)[-(b - a):]
    return y * np.sin(np.pi * k) ** 2 * gain


def unsheathe(gain=1.0):
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    scrape = bp(noise(n), 3000, 9000) * np.clip(t / 0.05, 0, 1) * np.exp(-t * 6) * (t < 0.45)
    ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in ((2100, 4), (3350, 5), (5200, 7))) * (t > 0.4) * 0.25
    return (scrape + ring) * gain


def crowd(dur, gain=1.0, laugh=False, cheer=False):
    """Murmuring crowd from many formant-filtered voices; laugh/cheer shapes."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for v in range(18):
        f0 = rng.uniform(95, 230)
        rate = rng.uniform(3.5, 6.5) if laugh else rng.uniform(1.5, 3)
        pitch = f0 * (1 + 0.08 * np.sin(2 * np.pi * rng.uniform(0.5, 2) * t + v))
        ph = 2 * np.pi * np.cumsum(pitch) / SR
        src = sum(np.sin(k * ph) / k for k in range(1, 18))
        f1, f2 = rng.uniform(450, 800), rng.uniform(1000, 1900)
        vo = bp(src, f1 * 0.7, f1 * 1.3) + 0.6 * bp(src, f2 * 0.8, f2 * 1.2)
        gate = np.clip(np.sin(2 * np.pi * rate * t + rng.uniform(0, 6)), 0, 1) ** (1.5 if laugh else 0.6)
        y += vo * gate * rng.uniform(0.5, 1)
    if cheer:
        y += 0.5 * bp(noise(n), 800, 4000)
    e = np.clip(t / 0.15, 0, 1) * np.clip((dur - t) / 0.6, 0, 1)
    return y / 18 * e * gain * 3


def snd(name):
    return dict(
        flush=flush, thud=stone_thud, boing=boing, splash=splash, creak=creak, whoosh=whoosh, sword=unsheathe
    )[name]()


S = T["lines"]
ls = lambda i: S[i]["startMs"] / 1000  # noqa: E731
# 0 hook: wind over the castle, flush on "toilet"
put(sfx, wind(cap("because of a") + 0.1, 0.25), 0)
put(sfx, flush(0.55), t_bec + 0.15)
# 1 Richard in the stair tower: torches + a guard's sword
put(sfx, crackle(cap("fortress on") - ls(1), 0.3), ls(1))
put(sfx, unsheathe(0.35), ls(1) + 0.9, pan=-0.4)
put(sfx, wind(cap("Three rings") - cap("fortress on"), 0.35), cap("fortress on"))
# 2 rings rise: three stone thuds
t_rings = cap("Three rings")
for j in range(3):
    put(sfx, stone_thud(0.8), t_rings + 0.15 + j * 0.55, pan=(j - 1) * 0.3)
put(sfx, wind(ls(3) - cap("Built in"), 0.3), cap("Built in"))
# 3 Philip in his tent: a small chuckle from his men
put(sfx, crowd(1.4, 0.35, laugh=True), cap("iron!"))
# 4 Richard's comeback: guards laugh
put(sfx, crowd(1.5, 0.4, laugh=True), cap("butter!", 4))
# 5 John unrolls his plan
put(sfx, whoosh(0.4, 0.35), cap("His brother") + 0.2)
# 6 the toilet: comic boing + flush
put(sfx, boing(0.6), t_ups + 0.05)
put(sfx, flush(0.35), t_ups + 0.45)
# 7 siege: army murmur, trebuchet launches, ladders clatter
put(sfx, crowd(tM - ls(7), 0.35), ls(7))
put(sfx, whoosh(0.9, 0.6), ls(7) + 0.6)
put(sfx, stone_thud(0.9), ls(7) + 1.5)
put(sfx, whoosh(0.9, 0.5), ls(7) + 2.3)
put(sfx, stone_thud(0.7), ls(7) + 3.2)
put(sfx, stone_thud(0.5), t_short - 0.15, pan=-0.3)
# 8 winter: howling wind, then a soft "ding" as Bogis spots the hole
put(sfx, wind(t_chute - tM + 0.4, 0.55, howl=True), tM)
put(sfx, bell(86, 1.2, 0.5), cap("spots a hole"), pan=0.3)
# 10 up the chute and out of the toilet
put(sfx, whoosh(0.5, 0.5), tF)
put(sfx, splash(0.7), tF + 0.35)
put(sfx, boing(0.7), tF + 0.55)
put(sfx, creak(1.8, 0.6), cap("and his men"))
put(sfx, crowd(2.2, 0.5, cheer=True), t_gates - 0.3)
# 11 surrender: the French cheer
put(sfx, crowd(tG - tS, 0.45, cheer=True), tS)
# 12 callback: torches, laugh, final flush
put(sfx, crackle(DUR - tG, 0.25), tG)
put(sfx, flush(0.5), t_end + 0.1)
put(sfx, crowd(1.6, 0.4, laugh=True), t_end + 0.3)

# ------------------------------- master ----------------------------------- #
def norm(x, peak=0.9):
    m = np.max(np.abs(x)) + 1e-9
    return x / m * peak


music = norm(lp(music.T, 12000).T, 0.8)
sfx = norm(sfx, 0.8)
sf.write("public/castle/music.wav", music.astype(np.float32), SR)
sf.write("public/castle/sfx.wav", sfx.astype(np.float32), SR)
print("music + sfx written", DUR)
