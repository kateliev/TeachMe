"""Local preview server for TeachMe: like `python -m http.server`, but nothing is cached,
so the browser always loads the current CSS, JS and JSON after an edit.

    python shared/tools/serve.py          # http://127.0.0.1:8150/
    python shared/tools/serve.py 8151     # another port
"""
import functools
import http.server
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]


class NoCache(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8150
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(NoCache, directory=str(ROOT))) as httpd:
        print(f"TeachMe: http://127.0.0.1:{port}/  (Ctrl+C to stop)")
        httpd.serve_forever()


if __name__ == "__main__":
    main()
