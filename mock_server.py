from http.server import SimpleHTTPRequestHandler, HTTPServer
import json

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith('/api/info'):
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({"url": "http://localhost:3000/"}).encode())
            return
        return super().do_GET()

    def do_POST(self):
        if self.path.startswith('/api/chat'):
            length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(length).decode()
            try:
                data = json.loads(body)
            except Exception:
                data = {}
            resp = {'response': f"Mock reply to: {data.get('prompt', '(no prompt)')}",}
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps(resp).encode())
            return

        if self.path.startswith('/api/image'):
            length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(length).decode()
            try:
                data = json.loads(body)
            except Exception:
                data = {}
            # tiny 1x1 PNG
            small_png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAASsJTYQAAAAASUVORK5CYII='
            resp = {
                'response': f"Mock image for: {data.get('prompt', '(no prompt)')}",
                'imageUrl': 'data:image/png;base64,' + small_png
            }
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps(resp).encode())
            return

        self.send_response(404)
        self.end_headers()

if __name__ == '__main__':
    import os
    port = 3000
    os.chdir(os.path.dirname(__file__) or '.')
    server = HTTPServer(('127.0.0.1', port), Handler)
    print(f"Serving on http://127.0.0.1:{port}")
    server.serve_forever()
