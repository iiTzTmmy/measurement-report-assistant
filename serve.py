"""Serve only application files on the local loopback address."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import shutil

ROOT = Path(__file__).resolve().parent
FILES = {'/': 'index.html', '/index.html': 'index.html',
         '/app.js': 'app.js', '/template.js': 'template.js',
         '/jszip.min.js': 'jszip.min.js'}

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = FILES.get(urlsplit(self.path).path)
        if not path or self.headers.get('Host') not in ('127.0.0.1:8765', 'localhost:8765'):
            self.send_error(404)
            return
        file = ROOT / path
        self.send_response(200)
        self.send_header('Content-Type', ('text/javascript' if path.endswith('.js') else 'text/html') + '; charset=utf-8')
        self.send_header('Content-Length', str(file.stat().st_size))
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Content-Security-Policy', "default-src 'none'; script-src 'self'; img-src blob:; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
        self.end_headers()
        with file.open('rb') as source:
            shutil.copyfileobj(source, self.wfile)

if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', 8765), Handler).serve_forever()

