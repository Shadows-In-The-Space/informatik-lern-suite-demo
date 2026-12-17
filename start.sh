#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${1:-8760}"

echo "Informatik Lern-Suite (alle 13 Trainer · 112 Quests + Hub) startet auf http://127.0.0.1:${PORT}"
echo "Beenden mit Strg+C"
cd "$DIR"
exec /usr/bin/python3 -c '
import http.server, socketserver, sys

class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

port = int(sys.argv[1])
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("127.0.0.1", port), NoCacheHandler) as httpd:
    print(f"Serving HTTP (no-cache) on 127.0.0.1 port {port} (http://127.0.0.1:{port}/) ...", flush=True)
    httpd.serve_forever()
' "$PORT"
