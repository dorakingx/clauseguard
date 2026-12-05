#!/bin/sh
# Opens the narration recorder: a local page that plays the silent demo video with the script as a prompter and
# records the microphone. Takes are saved to demo/out/voice/ (git-ignored). Stop with Ctrl+C.
# Then merge:  python3 demo/add-narration.py
cd "$(dirname "$0")" || exit 1
PORT=8765
( sleep 1; open "http://127.0.0.1:$PORT/record.html" ) &
exec python3 record-server.py "$PORT"
