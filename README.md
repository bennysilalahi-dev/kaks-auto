# Kaks Clips — automatic daily 3D history Shorts

- `stories/<date>-<slug>/story.json`: one episode (written daily by a scheduled Claude run; see `docs/STORY_GUIDE.md`).
- Pushing a story triggers `.github/workflows/render.yml`, which runs the Kokoro voice, the generated score and SFX, and a Remotion + Three.js render (fully 3D), then publishes a **GitHub Release** with the MP4, a frame and the YouTube upload kit.
- The engine is `src/story/engine.tsx`; the set presets are in `src/story/presets.json`.

Render a story by hand: Actions → "Render daily Short" → Run workflow (optionally enter the folder name).

To be notified when a video is ready, open the repo, choose **Watch → Custom → Releases**, and GitHub will email you.
