# words.json (whisper on the separated voice) -> timing.json: captions, speakers, lip-sync level per frame
import json, re, sys, numpy as np, soundfile as sf
W = json.load(open(sys.argv[1])); voc, sr = sf.read(sys.argv[2]); voc = voc.mean(1); END = 178.4
FIX = {'tuh': 'itu', 'sayah.': 'saya!', 'layut.': 'layu.', 'Percis': 'Persis', 'nah.': 'Nak.', 'kesini.': 'ke sini.', 'Tegenggam': 'Segenggam', 'tegenggam.': 'segenggam.', 'Mbah.': 'Mbah.'}
SPK = [('bram', 5.4, 6.45), ('bram', 26.8, 29.19), ('mbah', 29.19, 34.0), ('penjual', 47.98, 49.2), ('mbah', 49.3, 51.45), ('anak', 66.84, 68.2), ('bram', 89.94, 93.1), ('mbah', 99.5, 102.05), ('bram', 102.1, 103.4), ('ayah', 152.6, 154.3), ('mbah', 169.5, 172.55), ('bram', 172.7, 173.8), ('mbah', 174.0, 175.2), ('mbah', 176.2, 177.3)]
who = lambda t: next((s for s, a, b in SPK if a <= t < b), 'nf')
words = [];
for s in W:
    if 'he he' in s['text'].lower(): continue
    for w in s['words']:
        x = FIX.get(w['w'], w['w']); t0, t1 = w['s'], w['e']
        if x == 'ke sini.': words += [dict(w='ke', s=t0, e=(t0 + t1) / 2), dict(w='sini.', s=(t0 + t1) / 2, e=t1)]; continue
        if x.startswith('-') and words: words[-1]['w'] += x; words[-1]['e'] = t1; continue
        words.append(dict(w=x, s=t0, e=t1))
lines = [l.strip() for l in open(sys.argv[4], encoding='utf8') if l.strip()]
out, k = [], 0
norm = lambda x: re.sub(r'[^a-z]', '', x.lower())
for l in lines:
    for ph in l.split('|'):
        c = []
        for tok in ph.split():
            q = words[k]
            if norm(tok) != norm(q['w']): print('CHECK', tok, q['w'], q['s'])
            c.append(dict(w=tok, s=q['s'], e=q['e'])); k += 1
        out.append(c)
assert k == len(words), (k, len(words), words[k:k + 5])
COL = {'nf': '#ffd43a', 'mbah': '#ff9fcf', 'bram': '#ffc02e', 'penjual': '#8fdcff', 'anak': '#9df0b8', 'ayah': '#9df0b8'}
C = []
for i, c in enumerate(out):
    nx = out[i + 1][0]['s'] if i + 1 < len(out) else END
    e = min(nx - 0.02, c[-1]['e'] + 0.45); ws = [dict(w=q['w'], s=round(q['s'], 3), n=round(c[k + 1]['s'] if k + 1 < len(c) else e, 3)) for k, q in enumerate(c)]
    C.append(dict(s=round(c[0]['s'] - 0.03, 3), e=round(e, 3), who=who(c[0]['s']), col=COL[who(c[0]['s'])], words=ws))
n = int(END * 30); lv = []
for f in range(n):
    a = voc[int(f / 30 * sr) - 300: int((f + 1) / 30 * sr) + 300] if f else voc[:1800]; lv.append(float(np.sqrt((a ** 2).mean())))
lv = np.array(lv); lv = np.clip((lv / np.percentile(lv, 92)) ** 0.8, 0, 1); lv[lv < 0.12] = 0
json.dump(dict(end=END, fps=30, speakers=SPK, captions=C, level=[round(float(x), 2) for x in lv]), open(sys.argv[3], 'w'), ensure_ascii=False)
for c in C: print(f"{c['s']:7.2f} {c['e']:7.2f} {c['who']:8s}", ' '.join(q['w'] for q in c['words']))
