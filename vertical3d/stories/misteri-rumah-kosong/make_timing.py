# words.json (whisper medium on the finished sound) -> timing.json: captions, speakers, lip-sync per frame
# python make_timing.py words.json timing.json script.txt
# The long video's music is almost as loud as the voices, so the lip-sync comes from the syllables of each word, not the loudness.
import json, re, sys, math
W = json.load(open(sys.argv[1])); END = 178.43
FIX = {'kesana.': 'ke sana.', 'keujung.': 'ke ujung.', 'menelpon': 'menelepon', 'Arani,': 'Rani,', 'sekor': 'seekor', 'menolek': 'menoleh', 'Boss': 'Bos', 'nak.': 'Nak.'}
SPK = [('kardi', 24.1, 26.6), ('nila', 34.5, 36.35), ('nila', 40.8, 42.45), ('dimas', 48.5, 51.35), ('dimas', 70.65, 72.8), ('kardi', 74.5, 75.8), ('kades', 76.1, 77.4), ('dimas', 77.62, 78.4),
       ('kades', 78.66, 81.3), ('rani', 87.2, 90.72), ('dimas', 106.85, 108.7), ('tini', 126.22, 126.95), ('kades', 131.76, 133.5), ('kardi', 133.72, 136.3), ('kardi', 146.56, 147.45), ('tini', 173.56, 174.95), ('dimas', 174.98, 177.9)]
who = lambda t: next((s for s, a, b in SPK if a <= t < b), 'nf')
words = []
for s in W:
    for w in s['words']:
        x = FIX.get(w['w'], w['w']); t0, t1 = w['s'], w['e']
        if ' ' in x: a, b = x.split(' '); words += [dict(w=a, s=t0, e=(t0 + t1) / 2), dict(w=b, s=(t0 + t1) / 2, e=t1)]; continue
        if x.startswith('-') and words: words[-1]['w'] += x; words[-1]['e'] = t1; continue
        words.append(dict(w=x, s=t0, e=t1))
for i, q in enumerate(words):  # "karang suka" -> Karang Suka, "karang tidak muat" -> sekarang
    if q['w'] == 'karang': q['w'] = 'Karang' if words[i + 1]['w'].startswith('suka') else 'sekarang'
    if q['w'] == 'suka' and words[i - 1]['w'] == 'Karang': q['w'] = 'Suka'
lines = [l.strip() for l in open(sys.argv[3], encoding='utf8') if l.strip()]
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
COL = {'nf': '#ffd43a', 'dimas': '#9df0b8', 'nila': '#ffb3d9', 'kardi': '#c9a8ff', 'kades': '#8fdcff', 'rani': '#a8f0e6', 'tini': '#ffc08f'}
C = []
for i, c in enumerate(out):
    nx = out[i + 1][0]['s'] if i + 1 < len(out) else END
    e = min(nx - 0.02, c[-1]['e'] + 0.45); ws = [dict(w=q['w'], s=round(q['s'], 3), n=round(c[j + 1]['s'] if j + 1 < len(c) else e, 3)) for j, q in enumerate(c)]
    C.append(dict(s=round(c[0]['s'] - 0.03, 3), e=round(e, 3), who=who(c[0]['s']), col=COL[who(c[0]['s'])], words=ws))
n = int(END * 30); lv = [0.0] * n
for q in words:
    syl = max(1, len(re.findall(r'[aiueo]+', q['w'].lower()))); a, b = q['s'], max(q['e'], q['s'] + 0.12)
    for f in range(int(a * 30), min(n, int(b * 30) + 1)):
        u = (f / 30 - a) / (b - a)
        if 0 <= u <= 1: lv[f] = max(lv[f], 0.25 + 0.75 * abs(math.sin(math.pi * syl * u)))
json.dump(dict(end=END, fps=30, speakers=SPK, captions=C, level=[round(x, 2) for x in lv]), open(sys.argv[2], 'w'), ensure_ascii=False)
for c in C: print(f"{c['s']:7.2f} {c['e']:7.2f} {c['who']:6s}", ' '.join(q['w'] for q in c['words']))
