"""Servidor local del prototipo (solo biblioteca estándar de Python).

Sirve la aplicación (app/dist) y una API JSON de solo lectura que expone el motor Python:
  GET /api/salud
  GET /api/validacion
  GET /api/resumen
  GET /api/pedidos/<PED-SIM-xxxxxx>/ruta?escenario=A|B
Uso: python servidor.py [puerto]   →   http://127.0.0.1:8000
"""
import http.server
import json
import sys
from functools import partial
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from motor import servicio

RAIZ = Path(__file__).resolve().parent


class H(http.server.SimpleHTTPRequestHandler):
    def _json(self, obj, code=200):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        u = urlparse(self.path)
        p = u.path.rstrip("/")
        if p == "/api/salud":
            return self._json({"estado": "ok"})
        if p == "/api/validacion":
            return self._json(servicio.validacion())
        if p == "/api/resumen":
            return self._json(json.load(open(RAIZ / "resultados" / "resumen_escenarios.json", encoding="utf-8")))
        if p.startswith("/api/pedidos/") and p.endswith("/ruta"):
            pid = p.split("/")[3]
            esc = parse_qs(u.query).get("escenario", ["B"])[0]
            try:
                return self._json(servicio.ruta_pedido(pid, esc))
            except KeyError:
                return self._json({"error": f"Pedido {pid} no encontrado"}, 404)
        if p in ("", "/"):
            self.path = "/local.html"
        return super().do_GET()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), partial(H, directory=str(RAIZ / "app" / "dist")))
    print(f"DARLIM WMS 3D en http://127.0.0.1:{port}")
    srv.serve_forever()
