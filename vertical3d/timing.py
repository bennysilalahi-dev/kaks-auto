# python timing.py stories/<name>      (stories cut out of a long video with parts.json)
# words.json = whisper word times of the LONG video ([{words:[{w,s,e}]}]); parts.json = the parts used, script.txt = the text as it must
# read on screen: one line per sentence, "name: text" for a speaking character (narrator without a name), "|" = caption break.
# Words are matched to the script automatically (wrong spellings in words.json do not matter); times are those of the finished sound.
import json, re, sys, os, math, difflib
d = sys.argv[1]; P = json.load(open(f'{d}/parts.json')); X = 0.08
wf = f'{d}/words.json'; W = [w for s in json.load(open(wf if os.path.exists(wf) else f'{d}/../{json.load(open(f"{d}/source.json"))["words"]}')) for w in s['words']]
words, t0 = [], 0.0
for a, b in P:
    for w in W:
        m = (w['s'] + w['e']) / 2
        if a <= m < b: words.append([w['w'], t0 + max(w['s'], a) - a, t0 + min(w['e'], b) - a])
    t0 += b - a - X
END = math.floor((t0 + X) * 30) / 30; norm = lambda x: re.sub(r'[^a-z0-9]', '', x.lower())
caps, toks = [], []
for l in open(f'{d}/script.txt', encoding='utf8'):
    l = l.strip()
    if not l or l[0] == '#': continue
    m = re.match(r'([a-z]+): (.*)', l); who, tx = (m[1], m[2]) if m else ('nf', l)
    for i, ph in enumerate(tx.split('|')): c = ph.split(); caps.append((who, len(toks), len(toks) + len(c), i)); toks += c
T = [None] * len(toks)
for op, i0, i1, j0, j1 in difflib.SequenceMatcher(None, [norm(x) for x in toks], [norm(w[0]) for w in words], autojunk=False).get_opcodes():
    if i1 == i0: print('EXTRA in words', words[j0:j1]); continue
    if i1 - i0 == j1 - j0: 
        for k in range(i1 - i0): T[i0 + k] = words[j0 + k][1:]
    else:
        if j1 == j0: print('MISSING', toks[i0:i1]); s = words[j0 - 1][2]; e = words[j0][1] if j0 < len(words) else END
        else: s, e = words[j0][1], words[j1 - 1][2]
        n = sum(len(x) for x in toks[i0:i1]); q = s
        for k in range(i0, i1): r = q + (e - s) * len(toks[k]) / n; T[k] = [q, r]; q = r
    if op == 'replace': print('fixed', [w[0] for w in words[j0:j1]], '->', toks[i0:i1])
COL = dict(nf='#ffd43a', **json.load(open(f'{d}/source.json'))['colors']); C, SPK = [], []
for i, (who, a, b, first) in enumerate(caps):
    nx = T[caps[i + 1][1]][0] if i + 1 < len(caps) else END; e = min(nx - 0.02, T[b - 1][1] + 0.45)
    C.append(dict(s=round(T[a][0] - 0.03, 3), e=round(e, 3), who=who, col=COL[who], words=[dict(w=toks[k], s=round(T[k][0], 3), n=round(T[k + 1][0] if k + 1 < b else e, 3)) for k in range(a, b)]))
    if who != 'nf': SPK.append([who, round(T[a][0] - 0.05, 2), round(T[b - 1][1] + 0.08, 2)])
n = int(END * 30); lv = [0.0] * n
for tk, (a, b) in zip(toks, T):
    syl = max(1, len(re.findall(r'[aiueo]+', tk.lower()))); b = max(b, a + 0.12)
    for f in range(int(a * 30), min(n, int(b * 30) + 1)):
        u = (f / 30 - a) / (b - a)
        if 0 <= u <= 1: lv[f] = max(lv[f], 0.25 + 0.75 * abs(math.sin(math.pi * syl * u)))
json.dump(dict(end=END, fps=30, speakers=SPK, captions=C, level=[round(x, 2) for x in lv]), open(f'{d}/timing.json', 'w'), ensure_ascii=False)
for c in C: print(f"{c['s']:7.2f} {c['e']:7.2f} {c['who']:6s}", ' '.join(q['w'] for q in c['words']))
print('END', END)
