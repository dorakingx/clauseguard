#!/usr/bin/env python3
"""Local narration recorder: serves demo/record.html and saves takes into demo/out/voice/.

Listens on 127.0.0.1 only. Nothing leaves the machine: the browser records the microphone and POSTs the take
back to this server, which writes <name>.<ext> plus <name>.json (offset between recorder start and video start).
Usage: python3 demo/record-server.py   (then open http://127.0.0.1:8765/record.html)
"""
import http.server
import json
import re
import socketserver
import sys
import time
import urllib.parse
from pathlib import Path

DEMO = Path(__file__).resolve().parent
VOICE = DEMO / "out" / "voice"
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
NAME_RE = re.compile(r"^(full|scene-[a-z0-9-]{1,32})$")
EXT = {"audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/wav": "wav"}
MAX_BYTES = 80 * 1024 * 1024


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(DEMO), **kw)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        # Only the recorder page and the files it needs are served.
        path = urllib.parse.urlparse(self.path).path
        if path == "/takes":
            return self._json(200, self._takes())
        if path not in ("/record.html", "/out/clauseguard-demo-silent.mp4", "/out/timing.json"):
            return self._json(404, {"error": "not served"})
        if path.endswith(".mp4"):
            return self._send_ranged(DEMO / path.lstrip("/"))
        return super().do_GET()

    def _send_ranged(self, f):
        """Video with HTTP Range support: without it the browser cannot seek, so a single-scene retake would start at 0:00."""
        size = f.stat().st_size
        start, end = 0, size - 1
        m = re.match(r"bytes=(\d*)-(\d*)$", self.headers.get("Range") or "")
        if m and (m.group(1) or m.group(2)):
            if m.group(1):
                start = int(m.group(1))
                end = min(int(m.group(2)), size - 1) if m.group(2) else size - 1
            else:
                start = max(0, size - int(m.group(2)))
            if start > end:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.end_headers()
                return
            self.send_response(206)
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        else:
            self.send_response(200)
        self.send_header("Content-Type", "video/mp4")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(end - start + 1))
        self.end_headers()
        with f.open("rb") as fh:
            fh.seek(start)
            left = end - start + 1
            try:
                while left > 0:
                    chunk = fh.read(min(1 << 16, left))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    left -= len(chunk)
            except (BrokenPipeError, ConnectionResetError):
                pass

    def do_POST(self):
        u = urllib.parse.urlparse(self.path)
        if u.path != "/save":
            return self._json(404, {"error": "unknown"})
        q = urllib.parse.parse_qs(u.query)
        name = (q.get("name") or [""])[0]
        if not NAME_RE.match(name):
            return self._json(400, {"error": "bad name"})
        mime = (self.headers.get("Content-Type") or "").split(";")[0].strip()
        ext = EXT.get(mime)
        if not ext:
            return self._json(400, {"error": f"unsupported type {mime}"})
        n = int(self.headers.get("Content-Length") or 0)
        if n <= 0 or n > MAX_BYTES:
            return self._json(400, {"error": "empty or too large"})
        data = self.rfile.read(n)
        VOICE.mkdir(parents=True, exist_ok=True)
        # One take per name: the newest replaces the previous one, which is kept once as <name>.prev.<ext>.
        for old in VOICE.glob(f"{name}.*"):
            if ".prev" in old.name:
                continue
            if old.suffix == ".json":
                old.unlink()
            else:
                for p in VOICE.glob(f"{name}.prev.*"):
                    p.unlink()
                old.rename(old.with_name(f"{name}.prev{old.suffix}"))
        (VOICE / f"{name}.{ext}").write_bytes(data)
        meta = {
            "name": name,
            "file": f"{name}.{ext}",
            "mime": mime,
            "offset_ms": float((q.get("offset_ms") or ["0"])[0]),
            "scene": (q.get("scene") or [None])[0],
            "bytes": len(data),
            "saved_at": time.strftime("%Y-%m-%d %H:%M:%S %Z"),
        }
        (VOICE / f"{name}.json").write_text(json.dumps(meta, indent=1))
        print(f"saved {meta['file']} ({len(data)//1024} KB, offset {meta['offset_ms']:.0f} ms)", flush=True)
        return self._json(200, meta)

    def _takes(self):
        if not VOICE.exists():
            return []
        return [json.loads(p.read_text()) for p in sorted(VOICE.glob("*.json"))]

    def _json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    if not (DEMO / "out" / "clauseguard-demo-silent.mp4").exists():
        sys.exit("demo/out/clauseguard-demo-silent.mp4 is missing: run the video recording first (see demo/make-video.sh)")
    with Server(("127.0.0.1", PORT), Handler) as s:
        print(f"Recorder: http://127.0.0.1:{PORT}/record.html  (takes are saved to {VOICE})  Ctrl+C to stop", flush=True)
        s.serve_forever()
