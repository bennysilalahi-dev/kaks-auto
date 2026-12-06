#!/usr/bin/env bash
# voice + music (ducked) + sfx -> public/story/mix.wav at -14 LUFS
set -e
cd "$(dirname "$0")/../public/story"
ffmpeg -y -loglevel error -i voice.wav -i music.wav -i sfx.wav -filter_complex "[0:a]aresample=44100,aformat=channel_layouts=stereo,asplit=2[v][vsc];[1:a][vsc]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=350[m];[v][m][2:a]amix=inputs=3:weights='1 0.36 0.6':normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[out]" -map "[out]" -ar 48000 mix.wav
echo "mix ok"
