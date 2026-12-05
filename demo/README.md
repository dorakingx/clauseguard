# Demo video

The official rules say "DO NOT use a text to speech synthesizer / AI Voiceover". On 2026-12-05 the author chose AI
narration (Gemini TTS) anyway and accepted that risk; the video discloses it on the end card. Both paths are kept:
**AI voice**: `node demo/audio/tts.mjs all` → `node demo/audio/locate.mjs` → `python3 demo/audio/split-at.py` →
`python3 demo/audio/assemble.py` (→ `demo/out/clauseguard-demo-narrated.mp4` + `.srt`). **Own voice**: the table below.

| Step | Command | Result |
|---|---|---|
| 1. Record the screen (silent) | `npx playwright test -c playwright.video.config.ts && sh demo/make-video.sh` | `demo/out/clauseguard-demo-silent.mp4`, `narration.md`, `narration.srt`, `timing.json` |
| 2. Record the voice | `sh demo/record.sh` | opens a local page (127.0.0.1 only) that plays the video with the script as a prompter and records the microphone; takes go to `demo/out/voice/` |
| 3. Merge | `python3 demo/add-narration.py` | `demo/out/clauseguard-demo.mp4` + `.srt`, loudness -16 LUFS, and a check: 2–4 min, ≥ 720p, silent scenes |

- One full take (`full`) plus optional single-scene retakes (`scene-<id>`); a retake replaces that scene's span.
- The recorder stores the offset between recorder start and video start, and the merge cuts it off.
- `demo/out/` is git-ignored: recordings and videos never enter the repository.
- If the screen recording is redone, the scene times in `timing.json` change: re-record the full take, or retake the
  scenes whose text changed.
