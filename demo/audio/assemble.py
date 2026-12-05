#!/usr/bin/env python3
"""Assembles the narrated demo video from the silent master and the per-scene Gemini TTS clips.

Inputs (all in git-ignored demo/out/): clauseguard-demo-silent.mp4, timing.json (scene times measured during the
recording), audio/scenes/<id>.wav (one per scene, from demo/audio/tts.mjs + split-at.py).
Output: demo/out/clauseguard-demo-narrated.mp4 + .srt, and a QC report printed as JSON.
- Each voice clip starts 0.4 s into its scene (earlier if the scene is tight); 0.12 s fades.
- Two-pass loudnorm to -16 LUFS integrated, true peak <= -1.5 dBTP, then a limiter.
- The last 5 s carry the disclosure "Narration: AI voice (Gemini TTS)" (the author chose AI narration on 2026-12-05).
- SRT cues are the script's sentences, timed inside each clip by character share, <= 84 characters.
"""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "demo" / "out"
A = OUT / "audio"
VIDEO = OUT / "clauseguard-demo-silent.mp4"
FINAL = OUT / "clauseguard-demo-narrated.mp4"
SRT = OUT / "clauseguard-demo-narrated.srt"
TMP = OUT / "tmp-assemble"
DISCLOSURE = "Narration: AI voice (Gemini TTS)"


def sh(cmd, capture=False):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"failed: {' '.join(map(str, cmd[:5]))} …\n{r.stderr[-1500:]}")
    return r.stderr


def dur(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True).stdout)


def srt_time(s):
    ms = int(round(s * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def sentences(text):
    parts = [p.strip() for p in re.split(r"(?<=[.?!:;])\s+", text) if p.strip()]
    out = []
    for p in parts:  # keep cues <= 84 characters by splitting long sentences at a comma near the middle
        while len(p) > 84:
            cut = max((m.start() for m in re.finditer(r", ", p[:84])), default=p.rfind(" ", 0, 84))
            out.append(p[: cut + 1].strip())
            p = p[cut + 1 :].strip()
        out.append(p)
    return out


def main():
    timing = json.loads((OUT / "timing.json").read_text())
    script = {s["id"]: s["text"] for s in json.loads((A / "narration.json").read_text())["scenes"]}
    vdur = dur(VIDEO)
    if TMP.exists():
        shutil.rmtree(TMP)
    TMP.mkdir()
    inputs, chains, labels, report, cues = [], [], [], [], []
    for i, s in enumerate(timing["scenes"]):
        clip = A / "scenes" / f"{s['id']}.wav"
        if not clip.exists():
            sys.exit(f"missing voice clip for scene {s['id']}")
        if script[s["id"]] != s["say"]:
            sys.exit(f"scene {s['id']}: the recorded scene text differs from the narration script; regenerate the voice")
        d = dur(clip)
        length = s["end"] - s["start"]
        lead = min(0.4, max(0.0, length - d - 0.1))
        start = s["start"] + lead
        inputs += ["-i", str(clip)]
        chains.append(f"[{i}:a]aresample=48000,afade=t=in:d=0.12,afade=t=out:st={max(0, d - 0.12):.3f}:d=0.12,adelay={int(start * 1000)}:all=1[a{i}]")
        labels.append(f"[a{i}]")
        report.append({"scene": s["id"], "scene_s": round(length, 2), "voice_s": round(d, 2), "fits": start + d <= s["end"] + 0.05, "overrun_s": round(max(0.0, start + d - s["end"]), 2)})
        sents = sentences(s["say"])
        total = sum(len(x) for x in sents)
        t = start
        for x in sents:
            span = d * len(x) / total
            cues.append((t, min(t + span - 0.05, start + d), x))
            t += span
    mix = "".join(labels) + f"amix=inputs={len(labels)}:normalize=0:duration=longest,apad,atrim=0:{vdur:.3f}[mix]"
    sh(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(chains + [mix]), "-map", "[mix]", "-ac", "2", "-ar", "48000", str(TMP / "mix.wav")])
    log = sh(["ffmpeg", "-hide_banner", "-i", str(TMP / "mix.wav"), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture=True)
    m = json.loads(log[log.rindex("{") : log.rindex("}") + 1])
    af = (f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
          f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,alimiter=limit=0.84:level=false")
    # Disclosure label rendered to a PNG with the project's Playwright (this ffmpeg build has no drawtext filter).
    sh(["node", str(ROOT / "demo" / "audio" / "disclosure.cjs"), str(TMP / "label.png"), DISCLOSURE])
    vf = f"[0:v][2:v]overlay=x=W-w-28:y=H-h-24:shortest=1:enable='gte(t,{vdur - 5:.2f})'[v]"
    sh(["ffmpeg", "-y", "-v", "error", "-i", str(VIDEO), "-i", str(TMP / "mix.wav"), "-loop", "1", "-i", str(TMP / "label.png"),
        "-filter_complex", vf, "-map", "[v]", "-map", "1:a:0",
        "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-pix_fmt", "yuv420p", "-r", "30", "-af", af, "-c:a", "aac", "-b:a", "160k",
        "-ar", "48000", "-shortest", "-movflags", "+faststart", str(FINAL)])
    SRT.write_text("\n".join(f"{i}\n{srt_time(a)} --> {srt_time(b)}\n{t}\n" for i, (a, b, t) in enumerate(cues, start=1)))
    log = sh(["ffmpeg", "-hide_banner", "-i", str(FINAL), "-af", "ebur128=peak=true", "-f", "null", "-"], capture=True)
    integ = re.findall(r"I:\s+(-?[\d.]+) LUFS", log)
    peak = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", log)
    fd = dur(FINAL)
    w, h = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", str(FINAL)], capture_output=True, text=True).stdout.strip().split(",")
    ordered = all(cues[i][1] <= cues[i + 1][0] for i in range(len(cues) - 1)) and all(a < b for a, b, _ in cues)
    shutil.rmtree(TMP)
    print(json.dumps({
        "file": str(FINAL.relative_to(ROOT)), "srt": str(SRT.relative_to(ROOT)),
        "duration_s": round(fd, 1), "duration_ok_2_to_4_min": 120 <= fd <= 240, "resolution": f"{w}x{h}",
        "loudness_lufs": float(integ[-1]) if integ else None, "true_peak_dbfs": float(peak[-1]) if peak else None,
        "srt_cues": len(cues), "srt_max_chars": max(len(t) for _, _, t in cues), "srt_ordered_non_overlapping": ordered,
        "scenes_overrunning": [r for r in report if not r["fits"]], "size_mb": round(FINAL.stat().st_size / 1e6, 1),
    }, indent=1))


if __name__ == "__main__":
    main()
