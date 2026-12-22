# Kaks Clips — daily story guide (for the scheduled Claude run)

**Channel focus (from 2026-12-13): TRUE SURVIVAL STORIES.** A survival Short got the channel's best views, so every
episode is now a real, verifiable survival story (lost at sea, jungle, desert, mountains, polar, wilderness, castaways),
told with a strong hook and a twist. Pick ones people are searching for right now; prefer famous-but-surprising cases
and anniversaries. Keep it advertiser-friendly: no gore, no graphic injuries, no cannibalism details, no suicide; tell
hardship through the situation and the twist, not shock.

**Look (match the reference):** flat 2D cartoon characters (round white heads, meme faces, stick limbs, colourful
outfits) standing as cards inside detailed lit 3D sets, voice-over plus lower-case subtitles only. The engine handles
this automatically.

Every day, one **new true survival story** becomes a ~50–60 s vertical YouTube Short.
Claude writes **one file**, `stories/<YYYY-MM-DD>-<short-slug>/story.json`, validates it, and pushes.
GitHub Actions then makes the voice (Kokoro), music and SFX, renders the 3D video, and publishes
a Release with the MP4 and the YouTube upload kit (title, description, tags, sources).

Audience: US, English. Channel style: fast narrator, cartoon round-head characters in lit 3D sets,
1–3 word captions, a twist at the end.

---

## 1. Daily procedure

0. **Check the queue.** Open `stories/QUEUE.md`. If it has a row for today's date, that is today's story
   (still verify everything). Swap it only for a clearly bigger trending story, and then move the skipped row
   to the end of the queue. If there is no row, or the row says "(open)", choose the story yourself as below.
   If the row says "SKIP", make no episode today: just reply "skipped" and stop.
1. **Read the history.** Open `stories/INDEX.md`. Never repeat a topic or person. Vary era and region:
   do not use the same `mood` three days running, and do not use the same main set two days running.
2. **Find what is trending** (WebSearch, standard mode, several queries in one turn), for example:
   - `trending history topics this week`, `viral history shorts this week`
   - `on this day <today's month and day> history`
   - `history news this week discovery` (new archaeology finds often go viral)
   - anniversaries of famous events in the next 7 days
   Pick a story that (a) is tied to something people are searching now, (b) has a clear **hook +
   reversal/twist**, and (c) can be staged with the **set presets below**. Write one line on why it
   is timely into `meta.trend`.
3. **Verify the facts** with at least two independent, reliable sources (museum, university,
   encyclopedia, national heritage body, reputable press). Put the URLs in `meta.sources`.
   Anything legendary, disputed or dramatized (dialogue, exact numbers) goes into `meta.dramatized`.
4. **Write `story.json`** (format below). Script 140–180 words, 12–16 lines, 22–30 shots.
5. **Validate:** `node tools/validate_story.mjs stories/<slug>/story.json` must print `ok`.
   Fix every ERROR; look at every warn.
6. **Update the files:** mark the queue row done by deleting it from `stories/QUEUE.md`, and append one line to `stories/INDEX.md`: `slug | topic | era/region | presets used`.
7. **Commit and push to `main`:** `git add stories && git commit -m "story: <slug>" && git push`.
   The push starts the render. Do not wait for it (it takes 60–90 minutes).
8. Finish with a 3-line summary: the title, why it is timely, and the facts flagged as dramatized.

---

## 2. Script craft (beat map)

| beat (use as `beat`) | what the line does |
|---|---|
| `hook` | Line 0. **No year.** Open with **"What if…"** (a question that drops the viewer into the danger) OR with the worst, most negative moment of the story (the disaster, the betrayal, the fall). It needs an image or a number plus a clash, and it must land within 3 s. |
| `context` | "You see, …": the setting, why it seemed impossible, one hard number. |
| `calm` | Introduce people by name in the narration. |
| `comic` | A sarcastic quoted line under 8 words, or a funny reaction. |
| `tension` | Danger builds: a guard, a storm, a deadline. |
| `hit` | A sudden event: a shout, a crash, a betrayal. |
| `silence` | A frozen moment ("Nobody moves."). |
| `action` | The plan happens fast. |
| `triumph` | The win, the reveal of scale. |
| `twist` | "So how did…?" / "But here's the thing…" |
| `warm` | Emotional or romantic payoff, often a flashback. |
| `lesson` | The survival lesson, spoken to the viewer ("If you're ever lost in a jungle, follow water downhill."). |

Rules: present tense, short sentences, at most two named people, 2–3 quoted lines (each under 8 words,
spoken by cast voices). The **last line is the twist**, short and concrete, with nothing after it.
Write years as digits (1314); they are read aloud as years automatically.

**Make it useful and relatable (from 2026-12-19).** Every survival episode teaches the viewer **one real survival
lesson they could use themselves**, tied to the moment in the story that proves it (Juliane followed a stream
downhill → "Lost in a jungle? Follow water downhill."). Rules:
- Pick stories that *have* a usable lesson; on "(open)" days prefer them over pure-luck stories.
- Make the viewer the hero: one line in the second half speaks to them directly ("If you're ever lost…",
  "Here's what saved her, and it could save you:"). Keep the story itself in charge; the lesson is 1–2 lines
  (beat `lesson`), placed right after the moment that proves it or just before the twist. The twist stays last.
- The tip must be **standard, safe advice** confirmed by an authority (Red Cross, US Coast Guard, NOAA, National
  Park Service, CDC, a national rescue or survival service) — never a risky trick or a medical procedure, and never
  something the story only got away with by luck. Put that source URL first in `meta.lessonSources`.
- Write it in `meta.lesson` (one sentence, plain English). The upload kit puts it in the description, and the
  description ends with a relatable question ("What would you have done?", "Would you have stayed with the car?").
- Relatable framing beats trivia: everyday stakes (a hike, a road trip, a boat day, getting lost, bad weather).

**Story shape (from 2026-12-12): negative first, positive after.** The first half stacks the bad news
(the disaster, the injury, the betrayal, "nobody is coming"), with no year in the first ~5 seconds. If the year
matters, slip it into the context line later ("This was 1994, in the Sahara."). The turn to the positive
(the escape, the rescue, the comeback) comes only in the second half, and the last line is the twist.
Good openings: "What if your best friend had to cut your rope?" / "His plane broke apart two miles above the jungle."
Bad opening: "In 1985, two climbers…" (the validator rejects a year in line 0).

---

## 3. `story.json` format

```json
{
  "slug": "2026-12-08-short-topic",
  "mood": "celtic | arabian | pirate | epic | tudor | mystery | asian",
  "meta": {
    "title": "max ~60 chars, curiosity + number/emoji ok",
    "description": "3–5 short paragraphs telling the story, ending with a question to drive comments",
    "hashtags": ["#shorts", "#history", "#..."],
    "tags": ["10–15 search tags"],
    "sources": ["https://...", "https://..."],
    "dramatized": "what is legend / dramatized",
    "lesson": "the one survival lesson the viewer can use (survival episodes)",
    "lessonSources": ["https://authority that gives this advice"],
    "trend": "why this is timely today"
  },
  "voices": { "nf": ["am_michael", 1.17], "king": ["bm_george", 1.0] },
  "say": { "Tenochtitlan": "Tay-noch-teet-lahn" },
  "cast": { "king": { "robe": "#8A1A24", "robeDark": "#5A1018", "long": true, "hat": "crown", "hatColor": "#E8B830", "hair": "short", "hairColor": "#4A3020", "beard": "full", "facial": "#4A3020" } },
  "lines": [ { "v": "nf", "text": "In 1314, thirty soldiers climbed...", "beat": "hook" } ],
  "shots": [
    { "line": 0, "set": "castleNight", "cam": "drone" },
    { "line": 0, "cue": "cliff in the", "set": "cliffClimb", "cam": "low", "focus": "hero",
      "actors": [ { "who": "hero", "spot": "A", "do": "climb", "expr": "determined" } ] }
  ]
}
```

**Shots.** A shot starts at its line, or at the first occurrence of `cue` in that line. A cue is a phrase of
1–3 whole words copied exactly from the line, punctuation ignored; use `nth: 2` for the second occurrence. Give every line at least one shot,
and split long lines with cues so that a new image appears about every 2 s.

**Voices** (Kokoro): narrator `nf` = `am_michael` at 1.17. For quoted characters use
`bm_george`, `bm_lewis`, `bm_daniel`, `am_onyx`, `am_puck`, `am_eric`, `am_adam`; for women use
`bf_emma`, `bf_isabella`, `af_bella`, `af_sarah`. Speed is 0.95–1.12. A line's `v` = a voice key; if
that key is also a cast member, their mouth lip-syncs.

**Cast** (one entry per character; the key is used as `who`):
- `robe`, `robeDark`: `#RRGGBB`; `long`: true for long robes or dresses.
- `hat`: one of `parson crown plume bandana cap bonnet tudor tricorn nightcap turban kufi wrap beanie helm kettle leather kerchief aviator pith none`; `hatColor`.
  `aviator` = leather flying cap with ear flaps and goggles (pilots, balloonists, early motorists); `pith` = safari helmet (explorers, surveyors, colonial-era travellers), `hatBand` sets its band colour.
- `hair`: one of `wig bald bun messy short none`; `hairColor`.
- `stache`: `handlebar thin bushy`; `beard`: `goatee full`; `facial` (colour); `stubble`, `specs`, `eyepatch`.
- Extras: `skin` (`#RRGGBB` for darker skin tones), `belt`, `buttons`, `trim`, `sash`, `apron`, `stripes`, `ermine`, `collar` (`bands ruff lace`), `saltire`, `badge`, `plume`, `rope`.
- **Survival gear (use it, the reference look is busy and specific):** `pack` (backpack colour), `scarf` (colour),
  `goggles` (true, snow/desert goggles on the forehead), `plaid` (check pattern colour on the jacket), `frost` (true, ice on the face).
  Example climber: `{ "robe": "#E8782A", "robeDark": "#B85A1A", "hat": "beanie", "hatColor": "#C8282E", "pack": "#3E6A9A", "goggles": true }`.
- **Storybook cast (v3, default from 2026-12-22):** sleeves take the `robe` colour; set `pants` (trousers), `boots` and
  `glove` colours for every main character (gloves default to the skin/face colour, boots to dark brown), and `pockets`
  (true) for shirts and jackets with chest pockets. Dress each role in its kit: pilot = `aviator` + brown leather `robe`
  + `scarf` + brown `glove`; explorer = `pith` + khaki/olive `robe` + `pockets` + `pack` + tan `pants`.
  Example explorer: `{ "robe": "#8A8A52", "robeDark": "#62663A", "hat": "pith", "hatColor": "#C8B07A", "pack": "#6A5030", "pockets": true, "pants": "#B8A47A", "boots": "#5A3A22" }`.
  A story can go back to the old stick-limb cast with top-level `"castStyle": "v2"`.

Give every main character a unique hat plus a unique robe colour, so they read at thumbnail size.

**Actors** in a shot: `{ "who", "spot", "expr", "pose", "do", "to", "face", "hold", "then" }`
- `expr`: `neutral smug angry shocked happy sneaky worried dazed determined love shout grin sideeye wink`
- `pose`: `idle hips wave point pointFwd cheer carry present give grab shrug armsUp sneaky chin shout bow handshake hold facepalm heart`
- `do`: `idle talk walk run cheer sit climb descend crawl lie`. `walk`, `run` and `crawl` need `to` (a spot); the camera follows the path.
  `crawl` = dragging forward on the belly (exhausted, injured); `lie` = lying flat (unconscious, asleep, rescued). `climb` and `descend` only work on climb spots.
- `face`: another actor's `who` or spot, for a three-quarter turn toward them in dialogue.
- `hold` (right hand): `sword apple rock lantern flower staff gold goblet pouch scroll crown torch`
- `then`: `{ "at": 0.5, "expr": "shocked", "pose": "armsUp" }` makes a reaction change mid-shot, with a squash pop.

**Camera** `cam`:
- `drone`: an establishing flight. Some presets have a custom one; otherwise a high swoop.
- `wide`, `medium` (default), `close` (head and chest), `push` (medium to close).
- The engine frames like the reference: lens a little below the eye line looking slightly up, the subject on a third,
  textured sets in warm contrast light, dust in the air, real character shadows, a blurred foreground object in a
  bottom corner and a soft background. Prefer `medium`, `close`, `ots` and `push`
  for most shots; use `wide` about once per location and `drone` at most once per video.
- `low` (hero angle from the knees), `high`, `orbit`, `ots` (over the second actor's shoulder onto the first), `topdown` (vertigo).
- `focus`: who or which spot the camera frames (default: the group).

**Reference look v2 (Ricks Clips castle Short) — write every shot list to it:**
- **One action per shot.** Every shot shows a character *doing* something (run, walk, crawl, hammer, hide, point,
  hold an item, react with `then`), never a row of people standing and talking to camera. Two consecutive shots
  must not use the same `cam`.
- **Framing rhythm per line:** an establishing or `low` shot, then `medium` or `ots`, then a `close`/`push` on the
  reaction. Use `high` for loneliness, `low` for threat or triumph. `side: 1 | -1` picks which side the camera
  swings to when a mast, tree or post blocks the default side.
- **Animals** (2D cartoon, same ink style): `"critters": [{ "kind": "goat|goatBrown|cat|rat", "from": "A" | [x, "isl", z],
  "to": "C", "n": 3, "at": 0.1, "until": 0.9, "run": true, "spread": 0.7, "mood": "graze" }]`. Without `to` they
  stand (or graze). Use them whenever the narration names an animal (hunting, pests, pets, herds).
- **Motif props:** repeat one object across the video (the reference repeats the stair step). The castaway preset
  has `setProps.camp: true` (hut, goatskin rack, a day-tally post with `tally: N` marks, fire ring) and `tree: true`
  (a hide tree; spot `T` = up on its branch, `U` = under it). Spots `H` (hut door) and `K` (tally post).
- **Hand-framed shots:** `"camPath": { "p": [x,y,z], "l": [x,y,z], "p1": [..], "l1": [..], "fov": 52 }` for a shot the
  presets cannot frame (looking up into a tree, a macro on an object). World coordinates; `p1`/`l1` = end of the move.
- Work poses: `hammer` then `hammerDown` (building), `saw1`/`saw2`.

**On-screen text: none.** The channel shows only the voice-over and the auto subtitles, with no titles,
name tags, plaques, labels or big words over the picture. Do NOT add `text` to shots (the engine ignores it anyway).
Carry names, years and numbers in the narration instead (never a year in the hook line).

**Survival props** (`props`): `bear` (standing roar), `bearwalk`, `wolf`, `fire` (campfire), `tent`, `iceberg`, `crate`, `barrel`.
**Survival hand props** (`hold`): `knife stick spear map compass canteen bottle fish rope paddle axe flare binoculars coconut match torch`.
**Survival poses**: `shade` (hand over eyes, searching), `hug` (cold / scared), `row`, `drink`, `reach`, `pointUp`, `think`.
**Music**: use `"mood": "survival"` (tense, sparse piano + strings + low drums).

**Extras:**
- (disabled) `text` kinds:
  - `word` (big pop word or number),
  - `tag` (name tag; `text` plus `sub`),
  - `plaque` (big fact; `text` plus `sub`),
  - `label` (arrow label),
  - `flashback` (corner badge).
- `flashback: true` gives a warm, grainy look.
- `fx: "shake"` adds an impact shake plus a crack sound.
- `props`: `[{ "kind": "chest|coins|goldbars|camel|barrel|cannon|tent|parasol|crate", "spot": "B" }]`.
- `setProps`: see the table in section 4.
- `sfx`: `whoosh crack clink clang sword unsheathe cheer crowd laugh crowdlaugh gasp steps creak wind waves gull coins boom cannon splash door scratch pop boing thud fire rain owl sigh tweet drums climb heartbeat riser`, as names or `{ "name", "at": 0..1 }`.

Ambient sound, footsteps and climbing scrapes, pops on text, and drone whooshes are added automatically.

**Physics throws and drops:** `"throw": [{ "kind": "rock", "from": "sentry", "to": "B", "at": 0.3, "arc": 1 }]`.
- `kind`: `rock apple sword pouch scroll coin coins gold crate barrel torch`. `coins` sprays a handful.
- `from` / `to`: an actor's `who` (it leaves their hand), a spot name, or `[x, y, z]` to drop something from above.
- The object flies on a real arc, bounces two or three times, settles, and kicks up dust, with whoosh and impact sounds.
- If the thrower is holding the same item, it leaves their hand and the arm follows through.

**Extras (figuran):** crowd presets (`courtyard`, `townLane`, `castleSiege`, `cliffBase`, `wallWalk`, `bazaar`,
`royalCourt`, `desert`, `pyramids`, `harbour`, `shipDeck`, `towerLondon`) fill the background with
era-appropriate extras automatically:
- they look at the main action, chat, and sometimes walk past;
- they cheer on `action` and `triumph` beats and look worried on `tension`, `hit` and `silence` beats.

Set `"crowd": false` on a shot when the moment must feel empty or secret (sneaking, a lone guard).

**Automatic animation, nothing to write:**
- walkers and runners plant their feet (no sliding), and runners lean forward;
- climbers grip fixed holds hand over hand while the body rises (`climb` / `descend`);
- listeners turn their heads toward whoever is speaking, and `face` turns the head fully toward the target;
- everyone breathes, shifts weight and glances around when idle.

---

## 4. Set presets (see `src/story/presets.json` for exact spots)

| preset | use it for | spots | setProps |
|---|---|---|---|
| `castleNight` | crag + castle at night (drone), climbers on the face | A–D (climb) | |
| `castleDay` | the same castle by day (establishing only) | – | |
| `cliffBase` | the foot of a cliff at night | A–E | |
| `cliffClimb` | climbing a rock face | A–D (climb) | |
| `cliffLedge` | a narrow ledge halfway up | A–E | |
| `wallWalk` | castle battlements at night (looking out) | A–D | `ladder: 24` (hook + rope ladder) |
| `wallWalkDay` | battlements by day | A–C | |
| `courtyard` | castle courtyard at night with torches | A–E | `flag: 0..1` (saltire rising) |
| `townLane` | medieval town street at night (W = balcony) | A, B, C, W | |
| `castleSiege` | castle gate exterior | A–C | `phase: day / siege / winter / dawn` |
| `warTent` | commander's tent, maps table | A–C | |
| `desert` / `desertDusk` | dunes, caravans | A–D | |
| `royalCourt` | mud-brick palace court with throne (A on the dais) | A–E | |
| `pyramids` | Giza at sunset | A–C | |
| `bazaar` | old Middle-Eastern market street | A–D | |
| `shipDeck` | a ship at sea | A–D | `time: night / day / sunset / battle / fog` |
| `harbour` | a quay with ships | A–C | |
| `treasureHold` | gold coins, bars, chest | A–C | |
| `tropicPorch` | an island beach + governor's porch | A–C | |
| `towerLondon` | a Tudor/Stuart fortress courtyard | A–C | `dusk: true` |
| `jewelRoom` | a dim treasure room with crown jewels | A–D | |
| **survival sets** | | | |
| `jungle` | rainforest clearing on a muddy river bank (R = river edge) | A–D, R, F | `rain: true`, `night: true` |
| `castaway` | small tropical island, palms, driftwood, wreck (S = beach for SOS) | A–D, F, S | `mood: tropic/sunset/night/fog`, `sos: true`, `wreck: false` |
| `oceanBoat` | open wooden lifeboat that floats on the swell (no water inside, gunwale at knee height so the cast reads from the chest up); spots are on the floor boards (use `do: "sit"`) | A–D | `mood: atlantic/night/dawn/aegean` (no `sunset`), `icebergs: true` |
| `snowPass` | high mountain pass in snow, blizzard by default (X = behind, for a bear) | A–D, F, X | `mood: storm/clear/dusk` |
| `pineValley` | pine forest valley under mountains (wilderness, bears) | A–D, F, X | `mood: summer/autumn/dusk/clear` |
| `desert` | Sahara / outback dunes on a flat track (lost in the desert) | A–D | `mood: day/noon/storm/night` (storm = sandstorm) |
| `desertDusk` | the same dunes at sunset | A–C | |
| `shelter` | **tight interior, use it often** (packed, cosy, like the reference). F = fire spot in the cave | A–F | `kind: shrine` (mud-brick desert shrine, bright doorway) / `cave` (rock cave, campfire) / `ice` (inside a glacier crevasse) / `tent` (expedition tent, lantern, sleeping bags); `night: true` |
| `shipDeck` | ship at sea before a wreck | A–D | `time: night/day/sunset/battle/fog` |

Choose survival stories these sets can tell: lost in the jungle, castaways, adrift at sea, snowbound or lost on a
mountain, bear attacks in the wilderness, lost in the desert, polar expeditions. A plane crash or shipwreck can be told
through the narration plus the place they ended up (there is no plane set). Avoid stories that need modern cities.

---

## 5. Quality bar

- The hook has no year, opens with "What if…" or the negative moment, and lands in under 3 s; there is a new image about every 2 s; the runtime is 45–60 s.
- Every claim matches the sources; legends and invented dialogue are flagged in `meta.dramatized`.
- Survival episodes: a `lesson` line plus `meta.lesson` and an authority link in `meta.lessonSources`; the tip is standard, safe advice.
- Original story telling and characters; never copy another channel's script.
- The title is 60 characters or less, uses curiosity and a concrete detail, and is not clickbait that the video doesn't deliver.
- The description retells the story in 3–5 short paragraphs and ends with a question.
- Use 3–5 hashtags, always including `#shorts` and `#history`.

## Hybrid shots (AI clips, optional, made by hand)

A shot can play an AI-generated clip over the 3D shot: add `"ai": "hook.mp4", "aiSec": 5` to the shot and put the file in
`stories/<slug>/ai/hook.mp4` (vertical 9:16, no burned-in text; captions and the voice mix still come from the engine).
The clip is time-stretched 0.75x-1.33x to fit the shot; if it is still shorter, the 3D shot shows after it ends.
Use it only for the hook (first 3 s) and the climax. The daily run never adds these (they cost credits): they are
made in chat on request, from the engine's own still of that shot as the start frame plus the cast as reference images.

## Make it look like the new episodes (checklist, from 2026-12-22)

The early episodes looked cheap: identical plain outfits, fast talking, cuts with no sense of where anyone is.
Before pushing, check every point:
1. **Cast kit.** Every main character has a unique hat and robe colour plus `pants`, `boots` and `glove`, and at
   least one role detail (`pockets`, `pack`, `scarf`, `goggles`, `specs`, beard). Never leave the storybook cast
   fields out, never set `"castStyle": "v2"`.
2. **Pace.** Top-level `"gapMs": 340, "sentenceMs": 240`; narrator speed 1.0 (quoted characters 0.92-1.0); one idea
   per line; 150-180 words.
3. **Sense of place.** The first shot of every new location is `drone` or `wide`; the same thing stays on the same
   spot for the whole location (helm is always H, the river is always R); walks use `do: "walk"` with `to` or a
   `camPath` so the viewer sees the route.
4. **Time passing is shown, not told:** change the set's mood (day → noon → dusk → night) and the expressions
   (`determined` → `worried` → `dazed` → `happy`).
5. **Variety.** Mix drone/wide, medium, close and low; no camera kind three times in a row; at most three actors
   in a shot; a close-up for every emotional beat; the lesson line gets a shot that shows the lesson.
6. **Clean frame.** No text props over faces, no actor standing inside props (keep 1 m between spots you use
   together), and no hook line longer than 16 words.
