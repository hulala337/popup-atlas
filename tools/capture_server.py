"""Lightweight threaded HTTP server for deterministic zero-stutter 60FPS frame capture."""
import http.server
import os
import socketserver
import urllib.parse

ROOT = r'C:\Users\diaos\.gemini\antigravity\scratch\popup-atlas'
FRAME_DIR = r'C:\Users\diaos\.gemini\antigravity\brain\f78bd649-9f1c-4f82-b154-a6d7f16e5c85\scratch\trailer_v2_frames'
os.makedirs(FRAME_DIR, exist_ok=True)
# Clean old frames
for fn in os.listdir(FRAME_DIR):
    if fn.endswith('.jpg') or fn.endswith('.flag'):
        os.remove(os.path.join(FRAME_DIR, fn))

os.chdir(ROOT)

class CaptureHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass  # Keep stdout clean

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(length) if length > 0 else b''
        if parsed.path == '/_frame':
            qs = urllib.parse.parse_qs(parsed.query)
            idx = int(qs.get('i', ['0'])[0])
            out = os.path.join(FRAME_DIR, f'frame_{idx:05d}.jpg')
            with open(out, 'wb') as f:
                f.write(body)
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b'ok')
        elif parsed.path == '/_done':
            with open(os.path.join(FRAME_DIR, 'done.flag'), 'w') as f:
                f.write(body.decode('utf-8', errors='replace') or 'done')
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b'done')
        else:
            self.send_response(404)
            self.end_headers()

class ThreadedServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

if __name__ == '__main__':
    srv = ThreadedServer(('127.0.0.1', 8766), CaptureHandler)
    print(f'Capture server listening on http://127.0.0.1:8766 -> {FRAME_DIR}', flush=True)
    srv.serve_forever()
