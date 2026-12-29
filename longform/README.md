# Shorts from long videos

Benny drops a finished long video into the Google Drive folder **Kaks Clips - Video Panjang**
(shared "anyone with the link can view"). The daily scheduled task then:

1. finds video files in that folder that have no `longform/<name>/` folder here yet,
2. starts `.github/workflows/longform.yml` with `mode=transcribe` (commits `transcript.json`/`.txt`),
3. reads the transcript and picks the 3 strongest self-contained moments (35-60 s each, a hook in
   the first 3 s, a payoff at the end, cut on sentence boundaries), writes `longform/<name>/clips.json`,
4. starts the workflow again with `mode=cut`: the Shorts are published as the Release `short-<name>`
   (`short-1.mp4` ... plus a suggested title, description and hashtags for each),
5. notifies Benny, who uploads them to YouTube himself.

`clips.json`: `{"captions": true, "clips": [{"start": 12.4, "end": 61.0, "title": "...", "description": "...", "hashtags": ["#shorts", "#survival"]}]}`
`captions: false` when the long video already has subtitles burned in (otherwise they double up).
