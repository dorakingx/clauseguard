# Demo video

The official rules forbid text-to-speech and AI voice-over, and a video of text plus music instead of talking. The
narration is therefore recorded in the author's own voice; these tools only make that easy and line it up.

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
