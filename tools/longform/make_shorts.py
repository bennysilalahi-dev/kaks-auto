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
Style: Cap,DejaVu Sans,92,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,7,3,2,60,60,720,1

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


def faces(fr, band_top=1.0):
    import cv2, numpy as np
    """Cartoon faces = pairs of round white eyes (with a dark pupil) side by side. Returns [(cx, cy, size)] in px."""
    H0, W0 = fr.shape[:2]
    sc = 960 / W0
    sm = cv2.resize(fr[: int(H0 * band_top)], None, fx=sc, fy=sc)
    hsv = cv2.cvtColor(sm, cv2.COLOR_BGR2HSV)
    white = ((hsv[..., 2] > 185) & (hsv[..., 1] < 70)).astype(np.uint8)
    # fill holes (the pupil sits inside the white): flood the outside, invert
    cnts, _ = cv2.findContours(white, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    white = np.zeros_like(white); cv2.drawContours(white, cnts, -1, 1, -1)
    n, lab, st, cen = cv2.connectedComponentsWithStats(white)
    hh = sm.shape[0]
    eyes = []
    for L in range(1, n):
        x, y, w, h, a = st[L]
        if not (hh * 0.018 < h < hh * 0.16 and 0.55 < w / h < 1.6): continue
        fill = a / (w * h)
        if fill < 0.55: continue  # round-ish
        # a pupil: dark pixels inside the bounding box
        roi = hsv[y:y + h, x:x + w, 2]
        if not (0.03 < (roi < 90).mean() < 0.6): continue
        eyes.append((cen[L][0], cen[L][1], (w + h) / 2))
    out, used = [], set()
    for i, a in enumerate(eyes):
        best = None
        for j, b in enumerate(eyes):
            if j <= i or j in used or i in used: continue
            s = (a[2] + b[2]) / 2
            if abs(a[1] - b[1]) < s * 0.6 and s * 0.6 < abs(a[0] - b[0]) < s * 3.2 and 0.6 < a[2] / b[2] < 1.6:
                d = abs(a[0] - b[0])
                if best is None or d < best[0]: best = (d, j)
        if best:
            b = eyes[best[1]]; used |= {i, best[1]}
            out.append(((a[0] + b[0]) / 2 / sc, (a[1] + b[1]) / 2 / sc, (a[2] + b[2]) / 2 / sc))
    return out

def plan_crop(path, cw_ratio, band=None):
    """Plan a camera path: for every frame the left edge (fraction of the frame width) of a full-height
    9:16 window. The camera aims at whoever is talking: the cast is drawn with thick black ink outlines,
    so ink pixels mark the characters, and ink that moves (mouths, hands) marks the speaker. Big on-screen
    text near the top and the long video's own subtitle band are ignored. Inside a shot the camera holds
    still and only pans (eased) when the speaker clearly changes; at a cut it jumps."""
    import cv2, numpy as np
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    cols, cuts, prev_hist, prev_g, idx = [], [0], None, None, 0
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
        v = hsv[..., 2]
        bright = cv2.dilate((v > 140).astype(np.uint8), np.ones((3, 3), np.uint8))
        ink = ((v < 55).astype(np.uint8) & bright).astype(np.float32)
        if prev_g is not None and cuts[-1] != idx:
            mot = (cv2.absdiff(g, prev_g) > 16).astype(np.uint8)
            talk = (mot & cv2.dilate(ink.astype(np.uint8), np.ones((5, 5), np.uint8))).astype(np.float32)
        else:
            talk = 0 * ink
        hgt, wid = ink.shape
        keep = np.ones((hgt, 1), np.float32)
        if band:
            keep[int(hgt * band[0]):] = 0  # the long video's own subtitles
        inkb = (ink * keep).astype(np.uint8)
        talkb = talk * keep
        # characters = big connected ink blobs (an outlined body); short wide blobs are on-screen text
        if idx % 3 == 0:
            fcs = [(cx * 320 / fr.shape[1], cy * 320 / fr.shape[1]) for cx, cy, _ in faces(fr, band[0] if band else 1.0)]
        merged = cv2.dilate(inkb, np.ones((9, 9), np.uint8))
        nlab, lab, stats, _ = cv2.connectedComponentsWithStats(merged)
        blobs = []
        for L in range(1, nlab):
            x, y, bw, bh, area = stats[L]
            if bh < hgt * 0.18 or area < hgt * wid * 0.004:
                continue
            if bw > bh * 2.2 and y < hgt * 0.35:
                continue  # a title like "1 TAHUN"
            m_ = lab == L
            hy = y + max(1, int(bh * 0.35))
            t_ = float(talkb[y:hy][m_[y:hy]].sum())  # only the head moves when someone talks (mouth)
            top = m_[y:hy]
            hx = x + float(np.nonzero(top)[1].mean()) if top.any() else x + bw / 2  # the head
            fb = sum(1 for cx, cy in fcs if x <= cx <= x + bw and y <= cy <= y + bh)
            if fb:
                hx = float(np.mean([cx for cx, cy in fcs if x <= cx <= x + bw and y <= cy <= y + bh]))
            blobs.append((t_, float(inkb[m_].sum()), x, bw, hx, fb))
        cols.append(blobs)
        prev_hist, prev_g = hist, g
        idx += 1
    cap.release()
    cuts.append(idx)
    n, nc = idx, 320
    wpx = max(1, int(round(cw_ratio * nc)))
    mid = (nc - wpx) / 2

    def target(frames):
        """The speaker over a short stretch of frames: the blob whose ink moves most (talking), else the
        biggest character. Frame the whole body if it fits, else centre on the head."""
        acc = {}
        for blobs in frames:
            for t_, mass, x, bw, hx, fb in blobs:
                key = int((x + bw / 2) // 24)  # the same character across neighbouring frames
                a_ = acc.setdefault(key, [0.0, 0.0, [], [], [], 0])
                a_[0] += t_; a_[1] += mass; a_[2].append(x); a_[3].append(bw); a_[4].append(hx); a_[5] += fb
        if not acc:
            return None
        nf = max(1, len(frames))
        chars = []
        for a_ in acc.values():
            if len(a_[2]) < nf * 0.3:
                continue  # flickering blob, not a character
            x, bw, hx = float(np.median(a_[2])), float(np.median(a_[3])), float(np.median(a_[4]))
            score = a_[0] / nf * 3 + (a_[5] / nf) * 400 + a_[1] / nf * 0.2
            chars.append((score, x, bw, hx, a_[0] / nf))
        if not chars:
            return None
        chars.sort(reverse=True)
        lo = min(c[1] for c in chars[:2]); hi = max(c[1] + c[2] for c in chars[:2])
        if len(chars) >= 2 and hi - lo <= wpx * 0.8:
            c = (lo + hi) / 2  # both fit: a wider two-shot
        else:
            # the one talking (moving mouth) if clear, else the strongest character
            talker = max(chars, key=lambda c_: c_[4])
            sel = talker if talker[4] > 25 and talker[4] > 1.6 * sorted([c_[4] for c_ in chars])[-2 if len(chars) > 1 else -1] else chars[0]
            _, x, bw, hx, _ = sel
            c = x + bw / 2 if bw <= wpx * 0.9 else hx
        return min(max(c - wpx / 2, 0), nc - wpx)

    xs = np.zeros(n)
    half = max(1, int(fps * 0.4))
    hold_need, ease = int(fps * 0.45), int(fps * 0.5)
    shots = 0
    for a, b in zip(cuts, cuts[1:]):
        if b <= a:
            continue
        shots += 1
        tg = []
        for k in range(a, b):
            t = target(cols[max(a, k - half):min(b, k + half + 1)])
            tg.append(mid if t is None else t)
        cur = float(np.median(tg[: max(1, min(len(tg), int(fps)))]))
        k, run = a, 0
        moving = None  # (start frame, from, to)
        while k < b:
            t = tg[k - a]
            if moving:
                s0, x0, x1 = moving
                u = min((k - s0) / ease, 1.0)
                u = u * u * (3 - 2 * u)
                xs[k] = x0 + (x1 - x0) * u
                if u >= 1:
                    cur, moving = x1, None
            else:
                xs[k] = cur
                if abs(t - cur) > nc * 0.10:
                    run += 1
                    if run >= hold_need:
                        moving = (k, cur, float(np.median(tg[k - a - run + 1:k - a + 1])))
                        run = 0
                else:
                    run = 0
            k += 1
    return xs / nc, shots


def render_vertical(joined, ass, captions, out, band=None):
    """Full-screen 9:16 at the full height of the frame (no extra zoom, no blurred bars), the camera
    following the speaker. A `band` [top, bottom] (fractions of the height) is where the long video's
    own subtitles are: everything from there down goes under a dark strip and new captions sit higher."""
    import cv2, numpy as np
    m = probe(joined)
    fw, fh = m["width"], m["height"]
    vertical = fw / fh < 0.75
    cw = min(fw, int(round(fh * 9 / 16)))
    xs, shots = plan_crop(joined, cw / fw, band) if not vertical else (None, 1)
    grad = None
    if band:  # the old subtitles go under a dark strip at the bottom (where the Shorts UI sits anyway)
        y0, y1 = int(H * (band[0] - 0.035)), int(H * band[0])
        grad = np.zeros((H, 1, 1), np.float32)
        grad[y0:y1, 0, 0] = np.linspace(0, 1.0, y1 - y0)
        grad[y1:, 0, 0] = 1.0
    enc = subprocess.Popen([
        "ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30",
        "-i", "-", "-i", joined, "-map", "0:v", "-map", "1:a",
        *(["-vf", f"ass={ass}"] if captions else []),
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    cap = cv2.VideoCapture(joined)
    idx = 0
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        if vertical:
            img = cv2.resize(fr, (W, H), interpolation=cv2.INTER_AREA)
        else:
            x = int(round(xs[min(idx, len(xs) - 1)] * fw))
            x = min(max(x, 0), fw - cw)
            img = cv2.resize(fr[:, x:x + cw], (W, H), interpolation=cv2.INTER_CUBIC)
        if grad is not None:
            img = (img.astype(np.float32) * (1 - grad) + np.array([14, 12, 12], np.float32) * grad).astype(np.uint8)
        enc.stdin.write(np.ascontiguousarray(img).tobytes())
        idx += 1
    cap.release()
    enc.stdin.close()
    if enc.wait():
        raise SystemExit("ffmpeg encode failed")
    return shots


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
        n = render_vertical(joined, ass, captions, out, cj.get("subBand"))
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
