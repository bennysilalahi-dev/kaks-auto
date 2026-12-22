// Checks a story.json against the engine's rules before it is pushed (no dependencies).
// usage: node tools/validate_story.mjs stories/<slug>/story.json
import fs from "node:fs";
import path from "node:path";

const file = process.argv[2];
const S = JSON.parse(fs.readFileSync(file, "utf8"));
const P = JSON.parse(fs.readFileSync(path.resolve("src/story/presets.json"), "utf8"));
const errs = [], warns = [];
const E = (m) => errs.push(m), W = (m) => warns.push(m);

const MOODS = ["survival", "celtic", "arabian", "pirate", "epic", "tudor", "mystery", "asian"];
const BEATS = ["hook", "context", "tension", "hit", "silence", "comic", "action", "triumph", "twist", "warm", "calm", "lesson"];
const CAMS = ["drone", "wide", "medium", "close", "low", "high", "orbit", "push", "ots", "topdown"];
const CRITTERS = ["goat", "goatBrown", "cat", "rat"];
const EXPR = ["neutral", "smug", "angry", "shocked", "happy", "sneaky", "worried", "dazed", "determined", "love", "shout", "grin", "sideeye", "wink"];
const POSES = ["idle", "hips", "wave", "point", "pointFwd", "pointUp", "cheer", "carry", "present", "give", "grab", "shrug", "armsUp", "sneaky", "chin", "think", "shout", "bow", "handshake", "hold", "facepalm", "heart", "shade", "hug", "row", "drink", "reach", "run", "hammer", "hammerDown", "saw1", "saw2", "climbL", "climbR"];
const DO = ["idle", "talk", "walk", "run", "cheer", "climb", "descend", "sit", "crawl", "lie"];
const HOLD = ["sword", "knife", "apple", "rock", "lantern", "flower", "staff", "stick", "spear", "gold", "goblet", "pouch", "scroll", "map", "crown", "torch", "canteen", "bottle", "fish", "rope", "compass", "paddle", "axe", "flare", "binoculars", "coconut", "match", "sextant"];
const PROPS = ["chest", "coins", "goldbars", "camel", "barrel", "cannon", "tent", "parasol", "crate", "bear", "bearwalk", "wolf", "fire", "iceberg"];
const TEXT = ["word", "tag", "plaque", "label", "flashback"];
const HATS = ["parson", "crown", "plume", "bandana", "cap", "bonnet", "tudor", "tricorn", "nightcap", "turban", "kufi", "wrap", "beanie", "helm", "kettle", "leather", "kerchief", "aviator", "pith", "none"];
const HAIR = ["wig", "bald", "bun", "messy", "short", "none"];
const VOICES = ["af_heart", "af_bella", "af_nicole", "af_sarah", "af_sky", "am_adam", "am_echo", "am_eric", "am_fenrir", "am_liam", "am_michael", "am_onyx", "am_puck", "bf_alice", "bf_emma", "bf_isabella", "bf_lily", "bm_daniel", "bm_fable", "bm_george", "bm_lewis"];
const SFX = ["whoosh", "crack", "clink", "clang", "sword", "unsheathe", "cheer", "crowd", "laugh", "crowdlaugh", "gasp", "steps", "creak", "wind", "waves", "gull", "coins", "boom", "cannon", "splash", "door", "scratch", "pop", "boing", "thud", "fire", "rain", "owl", "sigh", "tweet", "drums", "climb", "heartbeat", "riser"];
const HEX = /^#[0-9A-Fa-f]{6}$/;

if (!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(S.slug ?? "") && S.slug !== "_test") E("slug must look like 2026-12-08-short-topic");
if (!MOODS.includes(S.mood)) E(`mood must be one of ${MOODS}`);
for (const k of ["title", "description", "tags", "sources"]) if (!S.meta?.[k]) E(`meta.${k} missing`);
if (S.meta?.title && S.meta.title.length > 70) W("title longer than 70 chars");
// new look (from 2026-12-22): full storybook kit on every character and the slower pace
if ((S.slug ?? "") >= "2026-12-22") {
  if (S.castStyle === "v2") E('"castStyle": "v2" is the old look; leave it out');
  for (const [k, c] of Object.entries(S.cast ?? {})) {
    const miss = ["pants", "boots", "glove"].filter((f) => !c[f]);
    if (miss.length) E(`cast ${k}: add ${miss.join(", ")} (storybook kit, see "Make it look like the new episodes")`);
  }
  if (!(S.gapMs >= 300)) E('set top-level "gapMs": 340 (and "sentenceMs": 240) for the slower pace');
}
// survival episodes teach one usable lesson, backed by an authority link (from 2026-12-19)
const survival = /survival/i.test(S.mood ?? "") || (S.meta?.tags ?? []).some((t) => /surviv/i.test(t));
if (survival && (S.slug ?? "") >= "2026-12-19") {
  if (!S.meta?.lesson) E("meta.lesson missing (survival episodes teach one usable lesson)");
  if (!(S.meta?.lessonSources ?? []).length) E("meta.lessonSources missing (an authority that gives this advice)");
  if (!(S.lines ?? []).some((l) => l.beat === "lesson")) E("no line with beat \"lesson\"");
}
const voices = { nf: ["am_michael", 1.17], ...(S.voices ?? {}) };
for (const [k, v] of Object.entries(voices)) if (!VOICES.includes(v[0]) || typeof v[1] !== "number") E(`voice ${k}: unknown kokoro voice ${v[0]}`);
const cast = S.cast ?? {};
for (const [k, c] of Object.entries(cast)) {
  if (!HEX.test(c.robe ?? "") || !HEX.test(c.robeDark ?? "")) E(`cast ${k}: robe and robeDark must be #RRGGBB`);
  if (c.hat && !HATS.includes(c.hat)) E(`cast ${k}: hat must be one of ${HATS}`);
  if (c.hair && !HAIR.includes(c.hair)) E(`cast ${k}: hair must be one of ${HAIR}`);
}
const lines = S.lines ?? [];
let words = 0;
lines.forEach((l, i) => {
  if (!voices[l.v]) E(`line ${i}: voice '${l.v}' not in voices`);
  if (!BEATS.includes(l.beat)) E(`line ${i}: beat must be one of ${BEATS}`);
  words += l.text.split(/\s+/).length;
});
// hook rule (from 2026-12-12): no year in the opening; open with "What if…" or the disaster (negative first, positive later)
if (lines[0] && String(S.slug ?? "") >= "2026-12-12") {
  const h = lines[0].text;
  if (/\b(1[0-9]{3}|20[0-9]{2})\b/.test(h) || /\b[0-9]{1,4}\s?(BC|AD|BCE|CE)\b/i.test(h)) E(`line 0 (hook) must not contain a year; open with "What if…" or the worst moment, put the year later if needed`);
  if ((lines[1]?.text ?? "").match(/\b(1[0-9]{3}|20[0-9]{2})\b/)) W(`line 1 also has a year; keep the year out of the first ~5 s`);
  if (!/^what if\b/i.test(h) && !["hook", "hit", "tension"].includes(lines[0].beat)) W(`line 0 should start with "What if" or the negative moment`);
}
if (words < 120 || words > 200) W(`script has ${words} words (target 140-180 for 45-60 s)`);
const shots = S.shots ?? [];
if (shots.length < 18 || shots.length > 34) W(`${shots.length} shots (target 22-30, one every ~2 s)`);
let last = -1;
const lineHas = new Set();
shots.forEach((s, i) => {
  if (s.ai !== undefined) {
    const f = path.join(path.dirname(file), "ai", String(s.ai));
    if (!/^[\w.-]+\.mp4$/.test(String(s.ai))) E(`shot ${i}: ai must be a file name like hook.mp4`);
    else if (!fs.existsSync(f)) E(`shot ${i}: ai clip ${f} not found`);
    if (s.aiSec !== undefined && !(s.aiSec > 0)) E(`shot ${i}: aiSec must be the clip length in seconds`);
  }
  const at = `shot ${i}`;
  if (!(s.line >= 0 && s.line < lines.length)) return E(`${at}: bad line ${s.line}`);
  if (s.line < last) E(`${at}: shots must follow line order`);
  last = s.line; lineHas.add(s.line);
  (s.critters ?? []).forEach((c, k) => { if (!CRITTERS.includes(c.kind)) E(`${at}: critter ${k} kind '${c.kind}'`); if (!c.from) E(`${at}: critter ${k} needs from`); });
  if (s.side !== undefined && s.side !== 1 && s.side !== -1) E(`${at}: side must be 1 or -1`);
  if (s.camPath && !(Array.isArray(s.camPath.p) && Array.isArray(s.camPath.l))) E(`${at}: camPath needs p and l`);
  if (s.cue) {
    const nw = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
    const lw = lines[s.line].text.split(/\s+/).map(nw).filter(Boolean), cw = s.cue.split(/\s+/).map(nw).filter(Boolean);
    let hits = 0;
    for (let i = 0; i + cw.length <= lw.length; i++) if (cw.every((x, j) => lw[i + j] === x)) hits++;
    if (hits < (s.nth ?? 1)) E(`${at}: cue '${s.cue}' (nth ${s.nth ?? 1}) is not a whole-word phrase in line ${s.line}`);
  }
  const pre = P[s.set];
  if (!pre) return E(`${at}: unknown set '${s.set}'`);
  if (s.cam && !CAMS.includes(s.cam)) E(`${at}: cam must be one of ${CAMS}`);
  const acts = s.actors ?? [];
  if (Object.keys(pre.spots).length === 0 && acts.length) E(`${at}: set ${s.set} is establishing-only (no actors)`);
  if (acts.length > 4) W(`${at}: more than 4 actors gets crowded`);
  for (const a of acts) {
    if (!cast[a.who]) E(`${at}: actor '${a.who}' not in cast`);
    if (!pre.spots[a.spot]) E(`${at}: spot '${a.spot}' not in ${s.set} (${Object.keys(pre.spots)})`);
    if (a.to && !pre.spots[a.to]) E(`${at}: walk target '${a.to}' not in ${s.set}`);
    if (a.expr && !EXPR.includes(a.expr)) E(`${at}: expr '${a.expr}'`);
    if (a.pose && !POSES.includes(a.pose)) E(`${at}: pose '${a.pose}'`);
    if (a.do && !DO.includes(a.do)) E(`${at}: do '${a.do}'`);
    if (a.hold && !HOLD.includes(a.hold)) E(`${at}: hold '${a.hold}'`);
    if (a.then?.expr && !EXPR.includes(a.then.expr)) E(`${at}: then.expr '${a.then.expr}'`);
    if (a.then?.pose && !POSES.includes(a.then.pose)) E(`${at}: then.pose '${a.then.pose}'`);
    const sp = pre.spots[a.spot];
    const climbSpot = sp && !Array.isArray(sp) && (sp.climb || sp.climbRock);
    if ((a.do === "climb" || a.do === "descend") && !climbSpot) E(`${at}: '${a.do}' only works on climb spots (cliffClimb / castleNight)`);
    if ((a.do === "walk" || a.do === "run") && !a.to) E(`${at}: walk/run needs 'to'`);
  }
  for (const k of s.props ?? []) { if (!PROPS.includes(k.kind)) E(`${at}: prop '${k.kind}'`); if (k.spot && !pre.spots[k.spot]) E(`${at}: prop spot '${k.spot}'`); }
  if (s.text) W(`${at}: on-screen text is disabled for this channel (voice-over + subtitles only); remove 'text'`);
  if (s.crowd !== undefined && typeof s.crowd !== "boolean") E(`${at}: crowd must be true/false`);
  const THROW = ["rock", "apple", "sword", "pouch", "scroll", "coin", "coins", "gold", "crate", "barrel", "torch"];
  for (const t of s.throw ?? []) {
    if (!THROW.includes(t.kind)) E(`${at}: throw.kind must be one of ${THROW}`);
    for (const k of [t.from, t.to]) {
      if (Array.isArray(k)) { if (k.length !== 3) E(`${at}: throw position must be [x,y,z]`); continue; }
      if (!pre.spots[k] && !acts.some((a) => a.who === k)) E(`${at}: throw from/to '${k}' is not a spot or an actor in this shot`);
    }
  }
  for (const x of s.sfx ?? []) { const n = typeof x === "string" ? x : x.name; if (!SFX.includes(n)) E(`${at}: sfx '${n}'`); }
});
lines.forEach((_, i) => { if (!lineHas.has(i) && i > 0) W(`line ${i} starts no new shot (fine only if the line is very short)`); });
if (shots[0]?.line !== 0) E("first shot must be on line 0");

warns.forEach((w) => console.log("warn:", w));
if (errs.length) { errs.forEach((e) => console.log("ERROR:", e)); console.log(`\n${errs.length} error(s)`); process.exit(1); }
console.log(`ok: ${lines.length} lines, ${words} words (~${Math.round(words / 3)} s), ${shots.length} shots`);
