#!/usr/bin/env python3
"""Cut vertical 9:16 Shorts out of a long video, with burned-in word captions.

usage:
  make_shorts.py transcribe SRC OUTDIR          -> OUTDIR/transcript.json (+ transcript.txt, meta.json)
  make_shorts.py cut SRC CLIPS.json TRANSCRIPT.json OUTDIR
                                                -> OUTDIR/short-1.mp4 ... and OUTDIR/notes.md

CLIPS.json: {"captions": true, "clips": [{"start": 12.5, "end": 68.0, "title": "...", "hook": "..."}]}
A 16:9 source is zoomed to 760 px high (the left/right edges are trimmed) and placed in the middle of
the 1080x1920 frame over a blurred, zoomed copy of itself; a vertical source is just scaled/cropped.
"""
import json, os, subprocess, sys

W, H = 1080, 1920


def probe(src):
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height:format=duration", "-of", "json", src])
    j = json.loads(out)
    s = j["streams"][0]
    return {"width": int(s["width"]), "height": int(s["height"]), "duration": float(j["format"]["duration"])}


def transcribe(src, outdir):
    from faster_whisper import WhisperModel
    os.makedirs(outdir, exist_ok=True)
    meta = probe(src)
    model = WhisperModel(os.environ.get("WHISPER_MODEL", "small"), device="cpu", compute_type="int8")
    segs, info = model.transcribe(src, word_timestamps=True, vad_filter=True)
    segments, lines = [], []
    for s in segs:
        words = [{"w": w.word.strip(), "s": round(w.start, 2), "e": round(w.end, 2)} for w in (s.words or [])]
        segments.append({"s": round(s.start, 2), "e": round(s.end, 2), "text": s.text.strip(), "words": words})
        m, sec = divmod(int(s.start), 60)
        lines.append(f"[{m:02d}:{sec:02d} = {s.start:.1f}s] {s.text.strip()}")
    meta["language"] = info.language
    json.dump({"meta": meta, "segments": segments}, open(f"{outdir}/transcript.json", "w"), ensure_ascii=False)
    open(f"{outdir}/transcript.txt", "w").write("\n".join(lines) + "\n")
    json.dump(meta, open(f"{outdir}/meta.json", "w"), indent=2)
    print(f"transcribed {meta['duration']:.0f}s, {len(segments)} segments")


def ass_time(t):
    t = max(t, 0)
    h, r = divmod(t, 3600)
    m, s = divmod(r, 60)
    return f"{int(h)}:{int(m):02d}:{s:05.2f}"


def caption_events(segments, start, end, max_words=3):
    """Group the clip's words into 1-3 word captions (the channel's caption style), lower-case."""
    words = [w for seg in segments for w in seg.get("words", []) if w["e"] > start and w["s"] < end]
    events, group = [], []
    for w in words:
        group.append(w)
        txt = w["w"]
        if len(group) >= max_words or txt.endswith((".", ",", "?", "!", ":", ";")):
            events.append(group)
            group = []
    if group:
        events.append(group)
    out = []
    for i, g in enumerate(events):
        s = max(g[0]["s"], start) - start
        e = min(g[-1]["e"], end) - start
        if i + 1 < len(events):  # hold until the next caption (no flicker), max +0.4 s
            e = min(max(e, events[i + 1][0]["s"] - start), e + 0.4)
        text = " ".join(x["w"] for x in g).lower().strip(" .,;:")
        out.append((s, max(e, s + 0.25), text))
    return out


def write_ass(path, events):
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,DejaVu Sans,92,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,7,3,2,60,60,560,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    body = "".join(
        f"Dialogue: 0,{ass_time(s)},{ass_time(e)},Cap,,0,0,0,,{{\\fscx85\\fscy85\\t(0,90,\\fscx100\\fscy100)}}{t}\n"
        for s, e, t in events)
    open(path, "w").write(head + body)


def cut(src, clips_path, transcript_path, outdir):
    os.makedirs(outdir, exist_ok=True)
    cj = json.load(open(clips_path))
    clips = cj["clips"]
    captions = cj.get("captions", True)  # false when the long video already has burned-in subtitles
    tr = json.load(open(transcript_path))
    meta = probe(src)
    vertical = meta["width"] / meta["height"] < 0.75
    notes = []
    for i, c in enumerate(clips, 1):
        s, e = float(c["start"]), float(c["end"])
        e = min(e, meta["duration"])
        ass = os.path.abspath(f"{outdir}/short-{i}.ass")
        write_ass(ass, caption_events(tr["segments"], s, e))
        sub = f"ass={ass}" if captions else "null"
        if vertical:
            vf = f"[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1,{sub}[v]"
        else:
            vf = (f"[0:v]split[a][b];"
                  f"[a]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=28:4,eq=brightness=-0.08[bg];"
                  f"[b]scale=-2:760,crop={W}:760[fg];"
                  f"[bg][fg]overlay=0:(H-h)/2-80,setsar=1,{sub}[v]")
        out = f"{outdir}/short-{i}.mp4"
        subprocess.check_call([
            "ffmpeg", "-y", "-v", "error", "-ss", f"{s:.2f}", "-t", f"{e - s:.2f}", "-i", src,
            "-filter_complex", vf, "-map", "[v]", "-map", "0:a?",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", "30",
            "-c:a", "aac", "-b:a", "160k", "-af", "afade=t=out:st=%.2f:d=0.4" % max(e - s - 0.4, 0),
            "-movflags", "+faststart", out])
        m1, s1 = divmod(int(s), 60)
        m2, s2 = divmod(int(e), 60)
        notes.append(f"## short-{i}.mp4 ({e - s:.0f} s, from {m1:02d}:{s1:02d} to {m2:02d}:{s2:02d})\n\n"
                     f"**Title:** {c.get('title', '')}\n\n{c.get('description', '')}\n\n"
                     f"{' '.join(c.get('hashtags', ['#shorts']))}\n")
        print("made", out)
    open(f"{outdir}/notes.md", "w").write("\n".join(notes))


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "transcribe":
        transcribe(sys.argv[2], sys.argv[3])
    elif cmd == "cut":
        cut(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
    else:
        sys.exit(__doc__)
