"""Narration for a story.json with Kokoro (offline): voice.wav + line timings + caption chunks.
usage: python3 tools/story_voice.py <kokoro_model_dir> [story.json]
Model files (kokoro.int8.onnx, voices.bin) from https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)."""
import json, os, re, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = sys.argv[1]
STORY = json.load(open(sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "src", "data", "story.json")))
TAG = "story"
VOICES = {"nf": ("am_michael", 1.17)}
VOICES.update({k: tuple(v) for k, v in STORY.get("voices", {}).items()})
LINES = [(l["text"], l["v"]) for l in STORY["lines"]]


def year_words(y):
    ones = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
    tens = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
    def two(n):
        if n < 20: return ones[n]
        return tens[n // 10] + ("" if n % 10 == 0 else "-" + ones[n % 10])
    a, b = divmod(y, 100)
    if b == 0: return two(a) + " hundred"
    if b < 10: return two(a) + " oh " + ones[b]
    return two(a) + " " + two(b)


SAY = {}
for text, _ in LINES:  # 4-digit years 1000-1999 read as years
    for m in re.findall(r"\b(1[0-9]{3})\b", text):
        SAY[m] = year_words(int(m))
SAY.update(STORY.get("say", {}))
GAP_MS = int(STORY.get("gapMs", 80))  # a slower story leaves more air between lines
SENTENCE_END_MS = int(STORY.get("sentenceMs", 90))

k = Kokoro(os.path.join(MODEL_DIR, "kokoro.int8.onnx"), os.path.join(MODEL_DIR, "voices.bin"))
rate = 24000
chunks, lines_out, words = [], [], []
pos = 0


def trim(a, thr=0.012, pad=0.03):
    idx = np.where(np.abs(a) > thr)[0]
    if len(idx) == 0:
        return a
    s = max(0, idx[0] - int(pad * rate))
    e = min(len(a), idx[-1] + int(pad * rate))
    return a[s:e]


for i, (text, v) in enumerate(LINES):
    voice, speed = VOICES[v]
    spoken = text
    for num, words_ in SAY.items():
        spoken = spoken.replace(num, words_)
    audio, sr = k.create(spoken, voice=voice, speed=speed, lang="en-us")
    assert sr == rate
    audio = trim(audio.astype(np.float32))
    start = pos / rate * 1000
    chunks.append(audio)
    pos += len(audio)
    end = pos / rate * 1000
    lines_out.append(dict(i=i, text=text, voice=v, startMs=round(start), endMs=round(end)))
    toks = text.split()
    weights = [len(SAY.get(t.strip(",.?!:"), t.strip(",.?!:"))) + 2.5 for t in toks]
    tot, acc = sum(weights), 0.0
    for t, w in zip(toks, weights):
        ws = start + (end - start) * acc / tot
        acc += w
        words.append(dict(text=t, startMs=round(ws), endMs=round(start + (end - start) * acc / tot), line=i))
    gap = GAP_MS + (SENTENCE_END_MS if text[-1] in ".?!" else 0)
    chunks.append(np.zeros(int(rate * gap / 1000), np.float32))
    pos += int(rate * gap / 1000)

chunks.append(np.zeros(int(rate * 0.6), np.float32))
full = np.concatenate(chunks)
full = full / max(1e-6, np.abs(full).max()) * 0.89  # peak normalise
os.makedirs(os.path.join(ROOT, "public", TAG) if TAG else os.path.join(ROOT, "public"), exist_ok=True)
sf.write(os.path.join(ROOT, "public", TAG, "voice.wav") if TAG else os.path.join(ROOT, "public", "voice.wav"), full, rate, subtype="PCM_16")

captions, j = [], 0
while j < len(words):
    grp = [words[j]]
    while (j + len(grp) < len(words) and len(grp) < 3
           and words[j + len(grp)]["line"] == grp[0]["line"]
           and grp[-1]["text"][-1] not in ",.?!:"
           and sum(len(w["text"]) + 1 for w in grp) + len(words[j + len(grp)]["text"]) <= 12):
        grp.append(words[j + len(grp)])
    j += len(grp)
    captions.append(dict(text=" " + " ".join(w["text"] for w in grp), startMs=grp[0]["startMs"],
                         endMs=grp[-1]["endMs"], timestampMs=grp[0]["startMs"], confidence=None))

total = len(full) / rate * 1000
json.dump(dict(durationMs=round(total), lines=lines_out, captions=captions),
          open(os.path.join(ROOT, "src", "data", f"{TAG}_timeline.json" if TAG else "timeline.json"), "w"), indent=1)
print(f"voice {total/1000:.1f}s, {len(words)} words, {len(captions)} chunks")
