"""Jalankan KONZZY PRIME di komputer/Termux: python server.py"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = 8000
handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).parent))

if __name__ == "__main__":
    print(f"Buka http://localhost:{PORT}  (Ctrl+C untuk berhenti)")
    ThreadingHTTPServer(("127.0.0.1", PORT), handler).serve_forever()
