"""Score + sound design for any story.json, generated (no samples, no licences).
Reads src/data/story.json + src/data/story_timeline.json, writes public/story/music.wav + sfx.wav.
The score follows each line's "beat" (hook, context, tension, hit, silence, comic, action, triumph, twist, warm, calm)
in the story's "mood" palette (celtic, arabian, pirate, epic, tudor, mystery, asian)."""
import json
import zlib

import numpy as np
import soundfile as sf

# ---- instrument + SFX library (same synths as the hand-made episodes) ----
src = open("tools/edin_audio.py").read()
src = src[: src.index("B = 0.175")].replace('"edin_timeline"', '"story_timeline"')
G = {"__name__": "lib"}
exec(src, G)
globals().update({k: v for k, v in G.items() if not k.startswith("__")})

STORY = json.load(open("src/data/story.json"))
T = json.load(open("src/data/story_timeline.json"))
LN = T["lines"]
END = T["durationMs"] / 1000
R = np.random.default_rng(zlib.crc32(STORY.get("slug", "x").encode()))
L0 = lambda i: LN[i]["startMs"] / 1000
L1 = lambda i: (LN[i + 1]["startMs"] / 1000) if i + 1 < len(LN) else END


# ------------------------------ palettes ------------------------------ #
def oud(m, dur, gain=1.0):
    return pluck(m, dur, decay=0.9965, bright=0.85, gain=gain)


def koto(m, dur, gain=1.0):
    return pluck(m, dur, decay=0.998, bright=0.7, gain=gain)


def ney(m, dur, gain=1.0):
    return flute(m, dur, gain, vib=0.009)


PAL = {
    "survival": dict(lead=lambda m, d, g=1.0: piano(m, max(d, 0.6), g * 0.8), alt=lambda m, d, g=1.0: strings(m, d, g * 0.7), harm=lambda m, d, g=1.0: pluck(m, d, decay=0.997, bright=0.5, gain=g), drum=lambda g, tip=False: lp(tak(0.5 * g), 1800) if tip else taiko(g * 0.8), drone=lambda m, d, g: strings(m - 12, d, g * 0.55), scale=[62, 64, 65, 67, 69, 70, 72, 74, 76, 77, 79], step=0.2, meter=8, root=50),
    "celtic": dict(lead=fiddle, alt=whistle, harm=harp, drum=lambda g, tip=False: bodhran(g, tip), drone=lambda m, d, g: pipes(m, d, g), scale=[62, 64, 66, 67, 69, 71, 72, 74, 76, 78, 79, 81], step=0.175, meter=6, root=50),
    "arabian": dict(lead=ney, alt=oud, harm=oud, drum=lambda g, tip=False: lp(tak(0.9 * g), 3500) if tip else frame_drum(g), drone=drone, scale=[62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79, 81], step=0.19, meter=8, root=50),
    "pirate": dict(lead=accordion, alt=fiddle, harm=lambda m, d, g=1.0: pluck(m - 12, d, gain=g), drum=lambda g, tip=False: tak(0.7 * g) if tip else kick(g), drone=lambda m, d, g: bass(m - 12, d, g * 0.6), scale=[62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79], step=0.17, meter=6, root=50),
    "epic": dict(lead=brass, alt=strings, harm=lambda m, d, g=1.0: strings(m, d, g * 0.8), drum=lambda g, tip=False: snare(0.5 * g) if tip else timpani(38, g), drone=lambda m, d, g: strings(m - 12, d, g * 0.5), scale=[62, 64, 65, 67, 69, 70, 72, 74, 76, 77, 79], step=0.19, meter=8, root=50),
    "tudor": dict(lead=flute, alt=fiddle, harm=lambda m, d, g=1.0: harpsi(m, min(d, 0.6), g), drum=lambda g, tip=False: tambourine(0.5 * g) if tip else frame_drum(g * 0.8), drone=lambda m, d, g: strings(m - 12, d, g * 0.4), scale=[62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79], step=0.18, meter=6, root=50),
    "mystery": dict(lead=lambda m, d, g=1.0: musicbox(m, max(d, 0.8), g), alt=lambda m, d, g=1.0: bell(m, 1.5, g * 0.6), harm=lambda m, d, g=1.0: pizz(m - 12, 0.3, g), drum=lambda g, tip=False: lp(tak(0.5 * g), 1500), drone=lambda m, d, g: strings(m - 12, d, g * 0.45), scale=[62, 64, 65, 67, 69, 70, 73, 74, 76, 77, 79], step=0.2, meter=8, root=50),
    "asian": dict(lead=lambda m, d, g=1.0: flute(m, d, g, vib=0.007), alt=koto, harm=koto, drum=lambda g, tip=False: lp(tak(0.7 * g), 3000) if tip else taiko(g), drone=drone, scale=[62, 64, 67, 69, 71, 74, 76, 79, 81, 83], step=0.2, meter=8, root=50),
}
P = PAL.get(STORY.get("mood", "epic"), PAL["epic"])
SC, STEP, METER, ROOT = P["scale"], P["step"], P["meter"], P["root"]


def phrase(n, start=4):
    """seeded stepwise melody (indexes into the scale)"""
    idx, out = start, []
    for _ in range(n):
        idx = int(np.clip(idx + R.choice([-2, -1, -1, 0, 1, 1, 2]), 0, len(SC) - 1))
        out.append(SC[idx])
    return out


MOTIF = phrase(16)


def groove(t0, t1, gain=1.0, lead=True, drums=True, harm=True, dense=1.0):
    i = 0
    roots = [ROOT, ROOT - 5, ROOT - 2, ROOT - 7]
    while t0 + i * STEP < t1 - 0.05:
        t = t0 + i * STEP
        p = i % METER
        if drums:
            if p == 0: put(music, P["drum"](0.55 * gain), t, pan=-0.1)
            elif p == METER // 2: put(music, P["drum"](0.4 * gain), t, pan=0.1)
            elif R.random() < 0.55 * dense: put(music, P["drum"](0.25 * gain, tip=True), t)
        if lead and (p % 2 == 0 or R.random() < 0.35 * dense):
            put(music, P["lead"](MOTIF[(i // 1) % len(MOTIF)], STEP * 1.8, 0.45 * gain), t, pan=0.2)
        if harm and p == 0:
            r = roots[(i // METER) % 4]
            for j, d in enumerate((0, 7, 12)): put(music, P["harm"](r + d + 12, 1.0, 0.3 * gain), t + j * 0.03, pan=-0.3)
        i += 1


def pad(t0, t1, gain=1.0, melody=True):
    put(music, P["drone"](ROOT, t1 - t0 + 0.4, 0.35 * gain), t0)
    if melody:
        t, k = t0 + 0.2, 0
        while t < t1 - 0.4:
            d = STEP * (4 if k % 3 else 6)
            put(music, P["alt"](MOTIF[k % len(MOTIF)], d * 0.95, 0.28 * gain), t, pan=0.15)
            t += d; k += 1


def arps(t0, t1, gain=1.0):
    chords = [(ROOT, ROOT + 7, ROOT + 12, ROOT + 16), (ROOT - 5, ROOT + 7, ROOT + 11, ROOT + 14), (ROOT - 3, ROOT + 4, ROOT + 9, ROOT + 12), (ROOT - 5, ROOT + 7, ROOT + 12, ROOT + 14)]
    i = 0
    while t0 + i * 0.24 < t1 - 0.05:
        c = chords[(i // 8) % 4]
        put(music, P["harm"](c[[0, 1, 2, 3, 2, 1, 2, 3][i % 8]] + 12, 1.2, 0.4 * gain), t0 + i * 0.24, pan=-0.25 + 0.5 * (i % 2))
        i += 1


def hit(t, big=1.0):
    put(music, timpani(38, 0.9 * big), t); put(music, cymbal(1.4, 0.3 * big), t)
    for m in (ROOT, ROOT + 3, ROOT + 7): put(music, brass(m, 0.8, 0.3 * big), t + 0.02)


# ------------------------------ the score ------------------------------ #
for i, l in enumerate(STORY["lines"]):
    a, b, beat = L0(i), L1(i), l.get("beat", "calm")
    if beat == "hook":
        hit(a + 0.03); pad(a, b, 0.9); groove(a, b, 0.55, lead=False, harm=False)
    elif beat == "context":
        arps(a, b, 0.9); pad(a, b, 0.6, melody=True)
    elif beat == "tension":
        put(music, P["drone"](ROOT - 5, b - a, 0.4), a)
        for k in range(int((b - a) / 0.75)): put(music, heartbeat(0.45 + 0.04 * k), a + k * 0.75)
        for k in range(int((b - a - 0.6) / 0.09)): put(music, fiddle([81, 82][k // 8 % 2], 0.08, 0.15), a + 0.6 + k * 0.09, pan=0.3)
    elif beat == "hit":
        hit(a, 1.2); put(music, lp(drone(ROOT - 12, b - a, 0.3), 400), a + 0.3)
    elif beat == "silence":
        for k in range(max(1, int((b - a) / 0.85))): put(music, heartbeat(0.5), a + 0.1 + k * 0.85)
    elif beat == "comic":
        for j, m in enumerate([74, 71, 69, 66, 62]): put(music, pizz(m, 0.3, 0.6), a + 0.3 + j * 0.11)
        groove(a + 0.9, b, 0.45, harm=False, dense=0.5)
    elif beat == "action":
        hit(a, 0.9); groove(a, b, 1.0, dense=1.3); put(music, P["drone"](ROOT, b - a, 0.3), a)
    elif beat == "triumph":
        put(music, cymbal(1.8, 0.35), a)
        for m in (ROOT, ROOT + 7, ROOT + 12, ROOT + 16): put(music, brass(m, 1.4, 0.26), a + 0.02)
        groove(a, b, 0.9)
    elif beat == "twist":
        put(music, pizz(ROOT, 0.4, 0.8), a + 0.3)
        k = 0
        while a + 0.6 + k * 0.26 < b - 0.2:
            put(music, pizz(SC[[0, 2, 4, 2, 1, 3, 5, 3][k % 8]] - 12, 0.25, 0.7), a + 0.6 + k * 0.26); k += 1
    elif beat == "warm":
        put(music, riser(0.6, 0.15), a - 0.5)
        arps(a, b, 0.85); put(music, lp(drone(ROOT, b - a, 0.25), 700), a)
        t, k = a + 0.35, 0
        while t < b - 0.5:
            d = 0.42 * (2 if k % 3 == 0 else 1)
            put(music, P["alt"](MOTIF[(k + 3) % len(MOTIF)] + (12 if P["alt"] in (oud, koto) else 0), d * 0.95, 0.3), t, pan=0.15); t += d; k += 1
    else:  # calm
        pad(a, b, 0.7)
# ending sting on the last line
put(music, pizz(SC[0], 0.3, 0.8), END - 1.0); put(music, bell(SC[0] + 24, 1.6, 0.3), END - 0.85)

# ------------------------------ sound design ------------------------------ #
AMB = {
    "castleNight": [("wind", 0.3)], "castleDay": [("wind", 0.15), ("tweet", 0.1)], "cliffBase": [("wind", 0.2), ("owl", 0.4)], "cliffClimb": [("wind", 0.3), ("climb", 0.5)],
    "cliffLedge": [("wind", 0.3)], "wallWalk": [("wind", 0.2), ("fire", 0.15)], "wallWalkDay": [("wind", 0.15)], "courtyard": [("fire", 0.2)], "townLane": [("crowd", 0.05)],
    "castleSiege": [("crowd", 0.15), ("wind", 0.15)], "warTent": [("wind", 0.12)], "desert": [("wind", 0.15)], "desertDusk": [("wind", 0.15)], "royalCourt": [("crowd", 0.08)],
    "pyramids": [("wind", 0.15)], "bazaar": [("crowd", 0.15), ("steps", 0.2)], "shipDeck": [("waves", 0.35), ("creak", 0.25)], "harbour": [("waves", 0.3), ("gull", 0.3)],
    "treasureHold": [("creak", 0.25)],
    "snowPass": [("wind", 0.45)], "pineValley": [("wind", 0.15), ("tweet", 0.15)], "oceanBoat": [("waves", 0.4), ("creak", 0.2)],
    "jungle": [("tweet", 0.2), ("waves", 0.1), ("wind", 0.08)], "castaway": [("waves", 0.35), ("gull", 0.3)], "tropicPorch": [("waves", 0.3), ("gull", 0.25)], "towerLondon": [("crowd", 0.06), ("tweet", 0.12)], "jewelRoom": [],
}
SFX = {
    "whoosh": lambda g, d: whoosh(0.8, 0.5 * g), "crack": lambda g, d: crack(0.9 * g), "clink": lambda g, d: clink(0.8 * g), "clang": lambda g, d: clang(0.5 * g),
    "sword": lambda g, d: sword_clash(0.6 * g), "unsheathe": lambda g, d: unsheathe(0.4 * g), "cheer": lambda g, d: crowd(d or 2.0, 0.45 * g, cheer=True),
    "crowd": lambda g, d: crowd(d or 2.0, 0.2 * g), "laugh": lambda g, d: laugh(1.2, 0.6 * g), "crowdlaugh": lambda g, d: crowd(d or 1.6, 0.35 * g, laugh=True),
    "gasp": lambda g, d: gasp(0.45 * g), "steps": lambda g, d: footsteps(d or 1.6, 2.2, 0.35 * g), "creak": lambda g, d: creak(d or 1.4, 0.3 * g),
    "wind": lambda g, d: wind(d or 2.0, 0.3 * g, howl=True), "waves": lambda g, d: waves(d or 2.0, 0.4 * g), "gull": lambda g, d: gull(0.3 * g), "coins": lambda g, d: coins(d or 1.6, 0.6 * g),
    "boom": lambda g, d: boom(0.7 * g), "cannon": lambda g, d: boom(0.8 * g), "splash": lambda g, d: splash(0.6 * g), "door": lambda g, d: door_crash(0.5 * g),
    "scratch": lambda g, d: record_scratch(0.55 * g), "pop": lambda g, d: pop(0.45 * g), "boing": lambda g, d: boing(0.3 * g), "thud": lambda g, d: stone_thud(0.7 * g),
    "fire": lambda g, d: crackle(d or 2.0, 0.2 * g), "rain": lambda g, d: rain(d or 2.0, 0.4 * g), "owl": lambda g, d: owl(0.45 * g), "sigh": lambda g, d: sigh(0.5 * g),
    "tweet": lambda g, d: tweet(0.12 * g), "drums": lambda g, d: taiko(0.6 * g), "climb": lambda g, d: climbing(d or 1.6, 0.5 * g), "heartbeat": lambda g, d: heartbeat(0.6 * g),
    "riser": lambda g, d: riser(d or 1.0, 0.3 * g),
}


import re


def _nw(w):
    return re.sub(r"[^a-z0-9']", "", w.lower())


def shot_start(s):
    """same word-by-word cue matching as the engine"""
    L = LN[s["line"]]
    if not s.get("cue"): return L["startMs"] / 1000
    words = [(_nw(w), c["startMs"]) for c in T["captions"] if L["startMs"] <= c["startMs"] <= L["endMs"] + 1 for w in c["text"].split() if _nw(w)]
    cw = [_nw(w) for w in s["cue"].split() if _nw(w)]
    hit = 0
    for i in range(len(words) - len(cw) + 1):
        if all(words[i + j][0] == x for j, x in enumerate(cw)):
            hit += 1
            if hit == s.get("nth", 1): return words[i][1] / 1000
    return L["startMs"] / 1000


shots = STORY["shots"]
starts = [0.0]
for s_ in shots[1:]:
    starts.append(max(shot_start(s_) - 2 / 30, starts[-1] + 8 / 30))
for k, s in enumerate(shots):
    a = starts[k]; b = starts[k + 1] if k + 1 < len(shots) else END
    d = b - a
    for name, g in AMB.get(s["set"], []):
        put(sfx, SFX[name](g / 0.3, d), a)
    if s.get("cam") == "drone": put(sfx, whoosh(0.9, 0.3), a)
    if s.get("fx") == "shake": put(sfx, crack(0.6), a + d * 0.25)
    for it in s.get("sfx", []):
        it = {"name": it} if isinstance(it, str) else it
        fn = SFX.get(it.get("name"))
        if fn: put(sfx, fn(it.get("gain", 1.0), it.get("dur")), a + d * it.get("at", 0.15))
    for t in s.get("throw", []):
        t0 = a + d * t.get("at", 0.3)
        put(sfx, whoosh(0.45, 0.45), t0)
        land = t0 + 0.75
        put(sfx, coins(1.2, 0.6) if t.get("kind") in ("coins", "coin", "gold") else crack(0.7) if t.get("kind") == "rock" else stone_thud(0.6), land)
    # walkers get footsteps, climbers get rock scrapes
    for ac in s.get("actors", []):
        if ac.get("do") in ("walk", "run"): put(sfx, footsteps(d, 2.6 if ac["do"] == "walk" else 4.0, 0.25), a)
        if ac.get("do") in ("climb", "descend"): put(sfx, climbing(d, 0.35), a); break


def norm(x, peak=0.8):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


import os
os.makedirs("public/story", exist_ok=True)
sf.write("public/story/music.wav", norm(lp(music.T, 12000).T).astype(np.float32), SR)
sf.write("public/story/sfx.wav", norm(sfx).astype(np.float32), SR)
print("audio ok", round(END, 1), "s")
