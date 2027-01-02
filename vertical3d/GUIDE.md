# Vertical 3D Shorts (Benny's rules, 2026-12-30)

A Short is **not** a crop of the long video. The story is staged again in 3D, natively in 9:16, over the long video's
own voice and music. Reference: a Facebook reel Benny sent (hard cuts about every 2.7 s, real camera work).

**What Benny asked for**
- Tell the **whole story**; longer than a minute is fine (YouTube allows Shorts up to 3 minutes; stay under 2:59).
- The camera goes to **whoever talks**; framing not too close, nobody cut off at the edge.
- **Depth of field** like the reference: the face nearest the middle of the frame (speaker first) is in focus automatically, the
  background goes soft, more in close shots. Per shot or camera: `focus` (metres from the lens; a function of `u` makes a focus pull),
  `dof` (strength, 0 = off, 1 = default).
- Vary the shots: over the shoulder, low and high angles, tracking a walk, macro inserts, crane moves, time-lapse
  (sun and night sweep past), match cuts. No two neighbouring shots from the same angle.
- **The only text is the subtitles.** No numbers, titles or counters on screen, no black strip, no blurred bars.
  (Words printed on a prop, like GARAM on a sack, are fine.)
- Release notes carry title, description, tags and best time to post.

**Files**
- `src/core.js` helpers and toon/ink materials; `src/actor.js` the 3D cast rig (IK arms and legs, painted faces, lip-sync);
  `src/cast.js` characters; `src/props.js`, `src/sets.js` places (`village`, `market`, `bedroom`, `soilSet`, `beach`);
  `src/stage.js` light rigs (`day morning sore senja malam mendung kamar studio`), grade, captions; `src/director.js` plays the shots, `ots()` = over-the-shoulder.
- `stories/<name>/story.js` the shot list; `script.txt` the exact words (`|` = new caption); `timing.json` captions, speakers and
  lip-sync; `notes.md` upload notes; `cover.txt` second used for the cover image.

**Second story (Misteri Rumah Kosong)** added `src/sets2.js`: sets `rumahKosong` (night house with the glowing round window), `loteng` (attic, owls' nest), `balai` (village hall with a projector `screen`), `sawah` (rice: eaten/young/green/gold, granary, mud, owl houses), `kota`, `studioRacun`; creatures `Owl`, `Cat`, `Rats` (+ `swarm`); props `torch` (a real spot light), `phone`, `hammer`, `camTrap`, `bones`, `kardiTruck`. Light rigs `loteng` and `nv` (night-vision camera look).
A prop given to a hand with the story's `give()` is shown for that frame only (it sets `userData.shown` to the frame); without it, a held prop shows only with `hold: { R/L }`.
When the long video's music is loud, make the lip-sync from the syllables of each word (see `misteri-rumah-kosong/make_timing.py`).

**Third story (Kereta Batu Lawang, three Shorts from one 8:30 video)**: `src/sets3.js` has `stasiun`, `gerbong` (carriage), `kabin` (driver's cab), `jurang` (hillside, tunnel, gorge, bridge that falls), `kampung`, `longsor`, `hokkaido`, `trestle`, `depot`, plus `Train`, `Goat`, `Flakes` and hand props (umbrella, lantern, tablet, ticket ...); `src/cast_kereta.js` its characters; `src/kereta.js` the shared staging (poses, faces, props in a hand, where people stand, `storm()` lightning). Light rigs `badai hujan` (3D rain; `dry: [x0,x1,yTop,z0,z1]` on a shot keeps it from under a roof), `terowongan`, `salju`.
A long video over 6 minutes: make 2-3 Shorts, each with its own hook and enough recap to stand alone, "Bagian 1/3" in the title.
`python timing.py stories/<name>` replaces the per-story `make_timing.py`: words.json of the long video + `parts.json` + `script.txt` (`name: text` = who speaks) + `source.json` (caption colours) -> `timing.json`.
Look at a place without a story: `ENTRY=settest.js node still.mjs nenek-garam 0.5 out/a.jpg "view('stasiun','day',[px,py,pz],[lx,ly,lz],46,{options},{warso:K.P(4,0)})"`.

**Fourth story (Lapangan Tanpa Tanah, one Short with the whole of an 8:25 video)**: `src/sets4.js` has `kampungLaut` (village on stilts, stall, toilet booth, TV night), `apung` (floating pitch; `cliff` = Koh Panyee), `samudra` (open sea, boats, stadium quay), `bengkel` (boat shed), `stadion` (grass pitch; `wet` 0..1.3 = puddles, `flood` = the gutter), `ganti` (changing room), plus water, `perahu`, `bola`, `piala`, `Otter`, `Splash`, `Crowd`; `src/cast_lapangan.js` its characters (kids, the same kids in team shirts with a `j` at the end, Elang Kota, villagers). The story starts with `useCast(castLapangan)`.
Whole story of a long video with a lot of talk in one Short: `mix.py` (chosen phrases of the voice stem over a music bed that never cuts, tempo x1.13 at most ~1.15). It writes `sound.m4a` into the story folder and `sound.py` then uses that file as it is.
Check every shot at its start, middle and end: `sheet(0,24,8,0.04)`, `sheet(0,24)`, `sheet(0,24,8,0.96)`.

**Thumbnails**: `node thumb.mjs <story> 2 out/thumb.jpg` renders `stories/<name>/thumb.js` at 2160x3840 (what YouTube recommends for a custom Shorts thumbnail): one specially staged 3D picture, real extruded letters (Abril Fatface) standing behind the main character, a ribbon with the hook, a round badge for a series part. Scale 1 for a draft. Keep the words in the top half (views and title cover the bottom), 2-3 big words with the keyword of the title, and check it at 170 px wide. Upload it to the story's Release as `thumbnail.jpg`.

**Making a new story**
0. Long video over 2:58? Pick the parts that tell the whole story and write `parts.json` (cut in the pauses between phrases).
1. Sound: `python sound.py stories/<name> long.mp4 sound.wav`, then on that file: separate the voice (demucs `htdemucs`), transcribe it with faster-whisper `medium`
   (word timestamps, language `id`) -> `words.json`. Look at one frame per second of the long video for the right
   spelling, the characters, the places and what happens when.
2. Copy `stories/nenek-garam/make_timing.py`; set `END`, `SPK` (who speaks when) and `FIX`; write `script.txt`; run it -> `timing.json`.
3. Add characters in `cast.js` (same look as in the long video) and any missing set in `sets.js`.
4. Write `story.js`: one shot every 2-3 s starting on the phrase it shows; everything is a pure function of `t`/`x`/`u`
   (chunks render separately, so nothing may depend on earlier frames).
5. Check with `node still.mjs <story> 0.4 out/a.jpg "sheet(0,24)" out/b.jpg "strip(0,20,24,8)"` and look at every shot: speaker in
   frame, nothing blocking the lens, hands and props right. Then a few full-size frames: `node still.mjs <story> 1 out/f.jpg "frame(300)"`.
6. Push, then run the workflow `vertical3d.yml` (inputs `story`, `source` = Drive file id of the long video). About 15-25 minutes.
   Download the MP4, look at frames across the whole film and check the sound is in sync before telling Benny.
