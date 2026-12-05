#!/usr/bin/env python3
"""Merges the author's recorded narration (demo/out/voice/) with the silent demo video.

- full.<ext>: the whole narration, recorded against the video (offset between recorder and video start is cut off).
- scene-<id>.<ext>: a retake of one scene; it replaces that scene's span of the full take (placed at the scene's
  start from demo/out/timing.json).
Output: demo/out/clauseguard-demo.mp4 (H.264 copied, AAC 48 kHz) and clauseguard-demo.srt, loudness-normalised to
-16 LUFS integrated, with a limiter at about -1.5 dBFS. Prints a check: duration (rule: 2-4 min), size, loudness and any scene
that sounds silent. No voice synthesis is used anywhere: the rules forbid text-to-speech / AI voice-over.
"""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "out"
VOICE = OUT / "voice"
VIDEO = OUT / "clauseguard-demo-silent.mp4"
FINAL = OUT / "clauseguard-demo.mp4"
TMP = OUT / "tmp-narration"


def run(cmd, capture=False):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit(f"ffmpeg failed: {' '.join(cmd[:6])} …\n{r.stderr[-1500:]}")
    return r.stderr if capture else None


def duration(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True)
    return float(r.stdout.strip())


def to_wav(src, offset_s, length_s, dst):
    """Decode a take to 48 kHz mono WAV, dropping the recorder lead-in and keeping at most length_s seconds."""
    run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{max(0.0, offset_s):.3f}", "-i", str(src), "-t", f"{length_s:.3f}",
         "-ac", "1", "-ar", "48000", "-af", "highpass=f=80", str(dst)])


def main():
    if not VIDEO.exists():
        sys.exit("demo/out/clauseguard-demo-silent.mp4 is missing")
    timing = json.loads((OUT / "timing.json").read_text())
    scenes = {s["id"]: s for s in timing["scenes"]}
    vdur = duration(VIDEO)
    takes = [json.loads(p.read_text()) for p in sorted(VOICE.glob("*.json"))] if VOICE.exists() else []
    full = next((t for t in takes if t["name"] == "full"), None)
    retakes = [t for t in takes if t["name"].startswith("scene-") and t.get("scene") in scenes]
    if not full and not retakes:
        sys.exit("no recording in demo/out/voice/: record with demo/record.sh first")
    if TMP.exists():
        shutil.rmtree(TMP)
    TMP.mkdir(parents=True)

    inputs, filters, labels = [], [], []
    mute = []  # spans of the full take replaced by a retake
    if full:
        to_wav(VOICE / full["file"], full["offset_ms"] / 1000, vdur, TMP / "full.wav")
    else:
        run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", f"{vdur:.3f}", str(TMP / "full.wav")])
    inputs += ["-i", str(TMP / "full.wav")]
    for i, t in enumerate(retakes, start=1):
        s = scenes[t["scene"]]
        span = (s["end"] - s["start"]) + 0.4
        dst = TMP / f"{t['name']}.wav"
        to_wav(VOICE / t["file"], t["offset_ms"] / 1000, span, dst)
        inputs += ["-i", str(dst)]
        ms = int(round(s["start"] * 1000))
        filters.append(f"[{i}:a]afade=t=in:d=0.03,afade=t=out:st={span - 0.15:.3f}:d=0.15,adelay={ms}:all=1[r{i}]")
        labels.append(f"[r{i}]")
        mute.append((s["start"], s["start"] + span))
    base = "[0:a]" + "".join(f"volume=enable='between(t,{a:.3f},{b:.3f})':volume=0," for a, b in mute) + "anull[base]"
    filters.insert(0, base)
    mix = f"[base]{''.join(labels)}amix=inputs={1 + len(labels)}:duration=first:normalize=0,apad,atrim=0:{vdur:.3f}[mix]" if labels else f"[base]apad,atrim=0:{vdur:.3f}[mix]"
    filters.append(mix)
    run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", ";".join(filters), "-map", "[mix]", "-ar", "48000", str(TMP / "mix.wav")])

    # Two-pass loudness normalisation (EBU R128): measure, then apply with the measured values.
    log = run(["ffmpeg", "-hide_banner", "-i", str(TMP / "mix.wav"), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture=True)
    m = json.loads(log[log.rindex("{"):log.rindex("}") + 1])
    ln = (f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
          f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(VIDEO), "-i", str(TMP / "mix.wav"), "-map", "0:v:0", "-map", "1:a:0",
         "-c:v", "copy", "-af", ln + ",alimiter=limit=0.84:level=false:attack=2:release=50", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", str(FINAL)])
    shutil.copyfile(OUT / "narration.srt", OUT / "clauseguard-demo.srt")

    # Check: loudness of the result, and scenes that sound silent (mean level below -45 dBFS).
    log = run(["ffmpeg", "-hide_banner", "-i", str(FINAL), "-af", "ebur128=peak=true", "-f", "null", "-"], capture=True)
    integ = re.findall(r"I:\s+(-?[\d.]+) LUFS", log)
    peak = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", log)
    quiet = []
    for s in timing["scenes"]:
        r = subprocess.run(["ffmpeg", "-hide_banner", "-ss", str(s["start"]), "-t", str(s["end"] - s["start"]), "-i", str(FINAL),
                            "-vn", "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True)
        mv = re.search(r"mean_volume:\s+(-?[\d.]+) dB", r.stderr)
        if not mv or float(mv.group(1)) < -45:
            quiet.append(s["id"])
    fdur = duration(FINAL)
    w, h = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", str(FINAL)],
                          capture_output=True, text=True).stdout.strip().split(",")
    report = {
        "file": str(FINAL.relative_to(ROOT.parent)),
        "srt": str((OUT / "clauseguard-demo.srt").relative_to(ROOT.parent)),
        "duration_s": round(fdur, 1),
        "duration_ok_2_to_4_min": 120 <= fdur <= 240,
        "resolution": f"{w}x{h}",
        "resolution_ok_720p": int(h) >= 720,
        "loudness_lufs": float(integ[-1]) if integ else None,
        "true_peak_dbfs": float(peak[-1]) if peak else None,
        "takes_used": (["full"] if full else []) + [t["name"] for t in retakes],
        "silent_scenes": quiet,
        "size_mb": round(FINAL.stat().st_size / 1e6, 1),
    }
    shutil.rmtree(TMP)
    print(json.dumps(report, indent=1))


if __name__ == "__main__":
    main()
