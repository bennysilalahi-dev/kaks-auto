#!/usr/bin/env python3
"""Cut vertical 9:16 Shorts out of a long video, with burned-in word captions.

usage:
  make_shorts.py transcribe SRC OUTDIR          -> OUTDIR/transcript.json (+ transcript.txt, meta.json)
  make_shorts.py cut SRC CLIPS.json TRANSCRIPT.json OUTDIR
                                                -> OUTDIR/short-1.mp4 ... and OUTDIR/notes.md

CLIPS.json: {"captions": true, "clips": [{"parts": [[200.1, 206.0], [12.5, 58.0]], "title", "description",
            "hashtags", "tags", "postTime"}]}
Full-screen 9:16 (no blurred bars): a 16:9 source is reframed shot by shot to the window that holds the
characters, with a slow push-in; a vertical source is just scaled. A Short can be several parts of the long
video in a new order ("parts"), so it is edited as a Short, not a plain cut. ONLY=2 makes only short-2.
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


def parts_of(c):
    """A Short is one or more [start, end] parts of the long video, played in order (e.g. the climax as
    a cold open, then the build-up). "start"/"end" alone = one part."""
    if c.get("parts"):
        return [(float(a), float(b)) for a, b in c["parts"]]
    return [(float(c["start"]), float(c["end"]))]


def snap(parts, segments):
    """Move each cut to the nearest word boundary so no word is clipped: start just before the first
    word that begins at/after `start`, end just after the last word that ends at/before `end`."""
    words = [w for seg in segments for w in seg.get("words", [])]
    out = []
    for a, b in parts:
        first = next((k for k, w in enumerate(words) if w["s"] >= a - 0.3), None)
        last = max((k for k, w in enumerate(words) if w["e"] <= b + 0.3), default=None)
        if first is None or last is None or last < first:
            out.append((a, b))
            continue
        a2 = words[first]["s"] - 0.08
        if first > 0:
            a2 = max(a2, words[first - 1]["e"] + 0.02)
        b2 = words[last]["e"] + 0.25
        if last + 1 < len(words):
            b2 = min(b2, words[last + 1]["s"] - 0.02)
        out.append((max(a2, 0), b2))
    return out


def assemble(src, parts, tmp):
    """Join the parts into one clip (short audio fades at the joins) and return its path."""
    ins, fl = [], []
    for k, (a, b) in enumerate(parts):
        ins += ["-ss", f"{a:.2f}", "-t", f"{b - a:.2f}", "-i", src]
        d = b - a
        fl.append(f"[{k}:v]setpts=PTS-STARTPTS,fps=30[v{k}];"
                  f"[{k}:a]asetpts=PTS-STARTPTS,afade=t=in:d=0.06,afade=t=out:st={max(d - 0.12, 0):.2f}:d=0.12[a{k}];")
    n = len(parts)
    fl.append("".join(f"[v{k}][a{k}]" for k in range(n)) + f"concat=n={n}:v=1:a=1[v][a]")
    out = f"{tmp}/joined.mp4"
    subprocess.check_call(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", "".join(fl),
                           "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16",
                           "-c:a", "aac", "-b:a", "192k", out])
    return out


def fix_words(segs, fixes):
    """Correct transcription mistakes in the captions: {"mbasari": "Mbah Sari", "banyak terperosok": "truknya terperosok"}.
    Keys are matched on whole words (case and punctuation ignored); a multi-word key replaces that run of words."""
    import re
    norm = lambda t: re.sub(r"[^\w-]", "", t.lower())
    words = []
    for w in segs[0]["words"]:  # whisper splits "satu-satunya" into "satu" + "-satunya": join them
        if words and w["w"].startswith("-"):
            words[-1] = {**words[-1], "w": words[-1]["w"] + w["w"], "e": w["e"]}
        else:
            words.append(dict(w))
    keys = sorted(((k.lower().split(), v) for k, v in fixes.items()), key=lambda kv: -len(kv[0]))
    out, i = [], 0
    while i < len(words):
        for kw, v in keys:
            n = len(kw)
            if [norm(w["w"]) for w in words[i:i + n]] == kw:
                tail = words[i + n - 1]["w"][len(words[i + n - 1]["w"].rstrip(".,?!;:")):]
                vs = v.split()
                span = (words[i + n - 1]["e"] - words[i]["s"]) / len(vs)
                for k, x in enumerate(vs):
                    out.append({"w": x + (tail if k == len(vs) - 1 else ""), "s": words[i]["s"] + k * span,
                                "e": words[i]["s"] + (k + 1) * span})
                i += n
                break
        else:
            out.append(words[i])
            i += 1
    return [{"words": out}]


def shifted_words(segments, parts):
    """Word timings of the parts, shifted onto the joined clip's timeline."""
    out, off = [], 0.0
    for a, b in parts:
        for seg in segments:
            for w in seg.get("words", []):
                if w["s"] >= a - 0.05 and w["e"] <= b + 0.15:
                    out.append({"w": w["w"], "s": w["s"] - a + off, "e": min(w["e"], b) - a + off})
        off += b - a
    return [{"words": out}]


def plan_crop(path, cw_ratio):
    """Find the shots and, per shot, the horizontal window (width = cw_ratio * frame width) that holds the
    most character detail: the cast has thick black ink lines and white heads, so the window with the most
    edges + motion + bright-white blobs is where the action is. One fixed window per shot (no wobbly pans)."""
    import cv2, numpy as np
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    scores, cuts, prev_hist, prev_g, idx = [], [0], None, None, 0
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        sm = cv2.resize(fr, (320, int(320 * fr.shape[0] / fr.shape[1])))
        hsv = cv2.cvtColor(sm, cv2.COLOR_BGR2HSV)
        hist = cv2.calcHist([hsv], [0, 1], None, [16, 8], [0, 180, 0, 256])
        cv2.normalize(hist, hist)
        g = cv2.cvtColor(sm, cv2.COLOR_BGR2GRAY)
        if prev_hist is not None and cv2.compareHist(prev_hist, hist, cv2.HISTCMP_BHATTACHARYYA) > 0.45:
            cuts.append(idx)
        edges = cv2.Canny(g, 80, 160).astype(np.float32) / 255
        white = ((hsv[..., 2] > 225) & (hsv[..., 1] < 35)).astype(np.float32)
        motion = (cv2.absdiff(g, prev_g) > 18).astype(np.float32) if prev_g is not None and cuts[-1] != idx else 0 * edges
        hgt = edges.shape[0]
        rows = np.linspace(0.5, 1.0, hgt)[:, None]  # the top (sky, ceilings) matters less
        col = ((edges * 1.0 + white * 1.5 + motion * 2.0) * rows).sum(0)
        scores.append(col)
        prev_hist, prev_g = hist, g
        idx += 1
    cap.release()
    cuts.append(idx)
    nc = len(scores[0])
    wpx = max(1, int(round(cw_ratio * nc)))
    mid = (nc - wpx) // 2

    def best_left(col):
        csum = np.convolve(col, np.ones(wpx), "valid")
        best = int(np.argmax(csum))
        # prefer the centre unless one side clearly holds more of the action
        return mid if csum[best] < csum[mid] * 1.12 else best

    shots = []
    win = max(1, int(fps * 0.7))
    for a, b in zip(cuts, cuts[1:]):
        if b <= a:
            continue
        # the best window over a sliding 0.7 s; when the action moves (a pan, someone walks over) and
        # stays moved for 0.5 s, reframe with a new fixed window instead of drifting
        per = [best_left(np.mean(scores[max(a, k - win // 2):min(b, k + win // 2 + 1)], axis=0)) for k in range(a, b)]
        seg_start, cur = a, int(np.median(per[: min(len(per), win)]))
        run = 0
        for k in range(a, b):
            if abs(per[k - a] - cur) > nc * 0.15:
                run += 1
                if run >= fps * 0.5:
                    ns = k - run + 1
                    if ns > seg_start:
                        shots.append((seg_start, ns, cur / nc))
                    seg_start = ns
                    cur = int(np.median(per[ns - a:k - a + 1]))
                    run = 0
            else:
                run = 0
        shots.append((seg_start, b, cur / nc))
    # merge tiny shots (flashes, false cuts) into the one before
    merged = []
    for sh in shots:
        if merged and sh[1] - sh[0] < fps * 0.4:
            merged[-1] = (merged[-1][0], sh[1], merged[-1][2])
        else:
            merged.append(sh)
    return merged, fps


def render_vertical(joined, ass, captions, out, keep=1.0):
    """Full-screen 9:16: each shot is cropped to the window plan_crop chose, with a slow push-in."""
    import cv2, numpy as np
    m = probe(joined)
    fw, fh = m["width"], m["height"]
    vertical = fw / fh < 0.75
    uh = int(fh * keep)  # usable height: rows below it hold the long video's own subtitles
    cw = min(fw, int(round(uh * 9 / 16)))
    shots, fps = plan_crop(joined, cw / fw) if not vertical else ([(0, 10 ** 9, 0.0)], 30)
    enc = subprocess.Popen([
        "ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30",
        "-i", "-", "-i", joined, "-map", "0:v", "-map", "1:a",
        *(["-vf", f"ass={ass}"] if captions else []),
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    cap = cv2.VideoCapture(joined)
    idx, si, x_prev = 0, 0, None
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        while si + 1 < len(shots) and idx >= shots[si][1]:
            si += 1
        a, b, left = shots[si]
        if vertical:
            crop = fr
        else:
            x = int(round(left * fw))
            x = min(max(x, 0), fw - cw)
            # push-in: 1.00 -> 1.06 over the shot, centred on the window
            t = (idx - a) / max(b - a, 1)
            z = 1.0 + 0.06 * min(t, 1.0)
            ww, hh = int(cw / z), int(uh / z)
            x0 = x + (cw - ww) // 2
            y0 = int((uh - hh) * 0.45)
            crop = fr[y0:y0 + hh, x0:x0 + ww]
        crop = cv2.resize(crop, (W, H), interpolation=cv2.INTER_LANCZOS4) if not vertical else \
            cv2.resize(fr, (W, H))
        enc.stdin.write(np.ascontiguousarray(crop).tobytes())
        idx += 1
    cap.release()
    enc.stdin.close()
    if enc.wait():
        raise SystemExit("ffmpeg encode failed")
    return len(shots)


def cut(src, clips_path, transcript_path, outdir):
    os.makedirs(outdir, exist_ok=True)
    cj = json.load(open(clips_path))
    captions = cj.get("captions", True)  # false when the long video already has burned-in subtitles
    only = os.environ.get("ONLY")  # e.g. "2" = make only short-2 (one Short a day)
    tr = json.load(open(transcript_path))
    notes = []
    for i, c in enumerate(cj["clips"], 1):
        if only and str(i) not in only.split(","):
            continue
        parts = snap(parts_of(c), tr["segments"])
        tmp = f"{outdir}/tmp-{i}"
        os.makedirs(tmp, exist_ok=True)
        joined = assemble(src, parts, tmp)
        ass = os.path.abspath(f"{tmp}/captions.ass")
        evs = caption_events(fix_words(shifted_words(tr["segments"], parts), cj.get("fixes", {})),
                             0, sum(b - a for a, b in parts))
        write_ass(ass, evs)
        out = f"{outdir}/short-{i}.mp4"
        n = render_vertical(joined, ass, captions, out, float(cj.get("keepTop", 1.0)))
        dur = probe(out)["duration"]
        rng = ", ".join(f"{int(a) // 60:02d}:{int(a) % 60:02d}-{int(b) // 60:02d}:{int(b) % 60:02d}" for a, b in parts)
        tags = ", ".join(c.get("tags", []))
        notes.append(
            f"## short-{i}.mp4  ({dur:.0f} s, {n} shots, from the long video at {rng})\n\n"
            f"**Title:** {c.get('title', '')}\n\n"
            f"**Description:**\n\n{c.get('description', '')}\n\n{' '.join(c.get('hashtags', ['#shorts']))}\n\n"
            f"**Tags:** {tags}\n\n"
            f"**Best time to post:** {c.get('postTime', cj.get('postTime', ''))}\n")
        print("made", out, f"{dur:.1f}s", n, "shots")
    open(f"{outdir}/notes.md", "w").write("\n---\n\n".join(notes))


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "transcribe":
        transcribe(sys.argv[2], sys.argv[3])
    elif cmd == "cut":
        cut(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
    else:
        sys.exit(__doc__)
