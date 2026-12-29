# python sound.py <story folder> <long video> <out.wav>
# The sound of the Short. Without parts.json: the long video's sound from the start. With parts.json ([[start, end], ...] in
# seconds of the long video): those parts joined with 80 ms crossfades (for stories longer than 3 minutes). Run this first
# and make words.json / timing.json from ITS output, so every time refers to the finished sound.
import json, os, subprocess, sys
story, src, out = sys.argv[1:4]; p = os.path.join(story, 'parts.json')
if not os.path.exists(p):
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', src, '-vn', '-ac', '2', '-ar', '48000', out]); sys.exit()
parts = json.load(open(p)); X = 0.08; f = []
for i, (a, b) in enumerate(parts): f.append(f'[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,aresample=48000[p{i}]')
cur = 'p0'
for i in range(1, len(parts)): f.append(f'[{cur}][p{i}]acrossfade=d={X}:c1=qsin:c2=qsin[j{i}]'); cur = f'j{i}'
subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', src, '-filter_complex', ';'.join(f), '-map', f'[{cur}]', '-ac', '2', out])
print('length', round(sum(b - a for a, b in parts) - X * (len(parts) - 1), 2))
