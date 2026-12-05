#!/bin/sh
# Converts the Playwright recording to an MP4 (H.264, 1280x720, 30 fps, no audio track) next to the narration files.
# The video is NOT committed (demo/out/ is git-ignored): large recordings stay out of the repository.
set -e
cd "$(dirname "$0")/.."
SRC=$(ls -t test-results/demo-video/*/video.webm 2>/dev/null | head -1)
[ -n "$SRC" ] || { echo "no recording found: run 'npx playwright test -c playwright.video.config.ts' first"; exit 1; }
mkdir -p demo/out
# Trim the lead-in before the first scene (page load) using the offset the spec measured.
START=$(python3 -c "import json;print(json.load(open('demo/out/timing.json')).get('lead_in',0))" 2>/dev/null || echo 0)
ffmpeg -y -loglevel error -ss "$START" -i "$SRC" -an -vf "fps=30,scale=1280:720:flags=lanczos" -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -movflags +faststart demo/out/clauseguard-demo-silent.mp4
ffprobe -v error -show_entries format=duration:stream=width,height,codec_name,r_frame_rate -of default=nw=1 demo/out/clauseguard-demo-silent.mp4
