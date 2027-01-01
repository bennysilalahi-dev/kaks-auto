# python sound.py <story folder> <long video> <out.wav>
# The sound of the Short. Without parts.json: the long video's sound from the start. With parts.json ([[start, end], ...] in
# seconds of the long video): those parts joined with 80 ms crossfades (for stories longer than 3 minutes). Run this first
# and make words.json / timing.json from ITS output, so every time refers to the finished sound.
import json, os, subprocess, sys
story, src, out = sys.argv[1:4]; p = os.path.join(story, 'parts.json')
# a finished sound in the story folder (sound.m4a: made with stems, see GUIDE.md) is used as it is
if os.path.exists(f'{story}/sound.m4a'):
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', f'{story}/sound.m4a', '-ac', '2', '-ar', '48000', out]); sys.exit()
if not os.path.exists(p):
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', src, '-vn', '-ac', '2', '-ar', '48000', out]); sys.exit()
parts = json.load(open(p)); X = 0.08; f, inp = [], []
# every part is its own input: with one shared input, ffmpeg can return silence when the parts are not in time order
for i, (a, b) in enumerate(parts): inp += ['-ss', str(a), '-t', str(round(b - a, 3)), '-i', src]; f.append(f'[{i}:a]asetpts=PTS-STARTPTS,aresample=48000[p{i}]')
cur = 'p0'
for i in range(1, len(parts)): f.append(f'[{cur}][p{i}]acrossfade=d={X}:c1=qsin:c2=qsin[j{i}]'); cur = f'j{i}'
subprocess.check_call(['ffmpeg', '-y', '-v', 'error', *inp, '-filter_complex', ';'.join(f), '-map', f'[{cur}]', '-ac', '2', out])
print('length', round(sum(b - a for a, b in parts) - X * (len(parts) - 1), 2))
