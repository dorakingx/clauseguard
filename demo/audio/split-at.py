"""Cuts demo/out/audio/scenes/all.wav into per-scene WAVs at the pause nearest each passage start that
locate.mjs reported (Gemini audio understanding). Prints each cut and the per-scene length and pace."""
import json, re, subprocess
A = 'demo/out/audio'
src = f'{A}/scenes/all.wav'
nar = json.load(open(f'{A}/narration.json'))['scenes']
starts = json.load(open(f'{A}/starts.json'))['starts']
log = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', 'silencedetect=noise=-38dB:d=0.12', '-f', 'null', '-'], capture_output=True, text=True).stderr
sil = [(float(e) - float(d), float(e)) for e, d in re.findall(r'silence_end: ([0-9.]+) \| silence_duration: ([0-9.]+)', log)]
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout)
cuts = [0.0]
for i, t in enumerate(starts[1:], start=1):
    near = [(abs(e - t), s, e) for s, e in sil if abs(e - t) < 1.5]
    if not near:
        raise SystemExit(f'no pause near {t:.2f} s for scene {nar[i]["id"]}')
    _, s, e = min(near)
    cuts.append((s + e) / 2)
    print(f'{nar[i]["id"]}: start {t:.2f} -> cut {(s + e) / 2:.2f} (pause {e - s:.2f} s)')
cuts.append(dur)
out = []
for i, sc in enumerate(nar):
    dst = f'{A}/scenes/{sc["id"]}.wav'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-ss', f'{cuts[i]:.3f}', '-to', f'{cuts[i + 1]:.3f}', '-af',
                    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', dst], check=True)
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dst], capture_output=True, text=True).stdout)
    w = len(sc['text'].split())
    out.append({'id': sc['id'], 'seconds': round(d, 2), 'wpm': round(w / d * 60)})
    print(f'{sc["id"]}: {d:.2f} s, {w} words, {w / d * 60:.0f} wpm')
json.dump({'source': 'all.wav (one TTS request)', 'cuts': [round(c, 3) for c in cuts], 'scenes': out}, open(f'{A}/split.json', 'w'), indent=1)
