"""Per-frame (30 fps) loudness envelope of public/<tag>/voice.wav -> src/data/<tag>_env.json, for lip sync."""
import json, os, sys
import numpy as np
import soundfile as sf
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tag = sys.argv[1]
a, sr = sf.read(os.path.join(ROOT, "public", tag, "voice.wav"))
if a.ndim > 1: a = a.mean(1)
hop = sr / 30
n = int(len(a) / hop) + 1
rms = np.array([np.sqrt(np.mean(a[int(i * hop):int((i + 1) * hop)] ** 2)) if int(i * hop) < len(a) else 0 for i in range(n)])
ref = np.percentile(rms[rms > 0.005], 92) if (rms > 0.005).any() else 1
env = np.clip(rms / ref, 0, 1)
json.dump([round(float(x), 2) for x in env], open(os.path.join(ROOT, "src", "data", f"{tag}_env.json"), "w"))
print(len(env), "frames")
