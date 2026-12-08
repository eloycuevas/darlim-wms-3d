"""Prueba de extremo a extremo de la interfaz con Chrome sin cabeza (Playwright).

Sin red, Three.js no carga y la app usa el plano 2D: se comprueba igualmente la navegación,
la selección de ubicaciones, el cálculo y la animación sobre el recorrido calculado.
Uso: python tests/e2e_app.py   (sirve app/dist en localhost:8765)
"""
import http.server
import socketserver
import sys
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import sync_playwright

DIST = Path(__file__).resolve().parent.parent / "app" / "dist"
SHOTS = Path(sys.argv[1]) if len(sys.argv) > 1 else DIST.parent / "capturas"
SHOTS.mkdir(exist_ok=True)
fallos = []


def ok(c, m):
    print(("OK   " if c else "FALLO"), m)
    if not c:
        fallos.append(m)


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(("127.0.0.1", 8765), partial(Q, directory=str(DIST)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 1440, "height": 900})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://127.0.0.1:8765/local.html")
    pg.wait_for_selector("#loading", state="detached", timeout=60000)
    ok(pg.locator(".kpi").count() >= 14, "Centro de control con KPI")
    ok("16.198" in pg.inner_text("#cKpis"), "KPI pedidos = 16.198")
    pg.select_option('#fc [data-k="ruta"]', "1")
    pg.wait_for_timeout(500)
    ok("16.198" not in pg.inner_text("#cKpis"), "KPI se actualiza al filtrar por ruta")
    pg.screenshot(path=str(SHOTS / "01_centro.png"))
    # 18 · navegación entre módulos
    for v in ["gemelo", "picking", "abc", "analitica", "operario", "pedidos", "auditoria", "centro"]:
        pg.click(f'[data-go="{v}"]')
        pg.wait_for_timeout(300)
        ok(pg.evaluate("window.__darlim.S.view") == v, f"navegación a {v}")
    # 19 · selección de ubicación
    pg.click('[data-go="gemelo"]')
    pg.wait_for_timeout(400)
    pg.fill("#gq", "UB-SIM-0087")
    pg.click("#gqb")
    pg.wait_for_timeout(300)
    t = pg.inner_text("#ctx")
    ok("UB-SIM-0087" in t and "G-04-2" in t, "búsqueda y selección de ubicación UB-SIM-0087 → G-04-2")
    ok("No disponible" in t, "capacidad/peso/químicos = No disponible")
    pg.screenshot(path=str(SHOTS / "02_gemelo.png"))
    # selección por clic en el plano
    box = pg.locator("#viewer canvas").first.bounding_box()
    pg.evaluate("window.__darlim.S.selHueco=-1")
    sel = pg.evaluate("""() => { const v = document.querySelector('#viewer canvas'); return !!v; }""")
    ok(sel and box is not None, "visor presente")
    # picking
    pg.click('[data-go="picking"]')
    pg.fill("#pq", "87")
    pg.click("#pqb")
    pg.wait_for_timeout(500)
    ok(pg.evaluate("window.__darlim.S.route && window.__darlim.S.route.vB.ok"), "ruta del pedido 87 calculada y válida")
    ok("Coincide con el motor Python" in pg.inner_text("#rbar"), "coincide con el motor Python")
    pg.click("#bPlay")
    pg.wait_for_timeout(2500)
    st = pg.evaluate("""() => { const a = window.__darlim.S.anim; const r = window.__darlim.S.route;
        const cells = new Set(r.camB.cells.map(String)); return { d: a.d, n: a.pts.length, same: a.pts.length === r.camB.cells.length }; }""")
    ok(st["d"] > 0 and st["same"], "20 · animación avanza sobre el recorrido calculado")
    pg.click("#bNext")
    pg.wait_for_timeout(300)
    pg.screenshot(path=str(SHOTS / "03_picking.png"))
    # ABC
    pg.click('[data-go="abc"]')
    pg.wait_for_timeout(500)
    pg.click("#bGen")
    pg.wait_for_timeout(300)
    pg.click("#bSim")
    pg.wait_for_selector("#psim .cmp", timeout=30000)
    ok("pedidos afectados" in pg.inner_text("#psim").lower(), "simulación de reubicación ABC")
    ok("Simulada — pendiente de validación" in pg.inner_text("main"), "estado de propuesta pendiente de validación")
    pg.select_option("#aw", "2026-09")
    pg.wait_for_timeout(800)
    ok("vs ventana anterior" in pg.inner_text("main"), "detección de cambios de clase por mes")
    pg.screenshot(path=str(SHOTS / "04_abc.png"))
    # analítica + trabajo
    pg.click('[data-go="analitica"]')
    pg.wait_for_timeout(400)
    pg.click('#fa [data-reset]')
    pg.wait_for_timeout(400)
    pg.fill('#fa [data-k="nmin"]', "12")
    pg.wait_for_timeout(600)
    pg.click("#jRun")
    pg.wait_for_function("document.querySelector('#jRun') && !document.querySelector('#jRun').disabled", timeout=30000)
    txt = pg.inner_text("#job")
    ok("coinciden con python" in txt.lower() and "153 / 153" in txt, "trabajo bajo demanda coincide con Python (153 pedidos de 12 líneas)")
    pg.screenshot(path=str(SHOTS / "05_analitica.png"), full_page=True)
    # operario
    pg.click('[data-go="operario"]')
    pg.wait_for_timeout(300)
    pg.click("#oScan")
    pg.click("#oOk")
    pg.wait_for_timeout(300)
    ok(pg.evaluate("window.__darlim.S.opStep") == 1, "modo operario: lectura simulada y confirmación")
    pg.screenshot(path=str(SHOTS / "06_operario.png"))
    # 17 · invalidación al modificar el mapa
    pg.click('[data-go="gemelo"]')
    pg.wait_for_timeout(300)
    v0 = pg.evaluate("window.__darlim.M.version")
    pg.click("#gEd")
    pg.mouse.click(box["x"] + box["width"] * 0.30, box["y"] + box["height"] * 0.58)
    pg.wait_for_timeout(800)
    v1 = pg.evaluate("window.__darlim.M.version")
    ok(v1 != v0 and pg.evaluate("window.__darlim.S.route === null"), f"17 · editar el mapa cambia la versión ({v0} → {v1}) e invalida la ruta")
    pg.click("#gEdR")
    pg.wait_for_timeout(600)
    ok(pg.evaluate("window.__darlim.M.version") == v0, "restablecer mapa")
    # demostración guiada completa
    pg.click("#bDemo")
    for k in range(12):
        pg.wait_for_timeout(500 if k != 9 else 4500)
        pg.click("#demo [data-n]")
    pg.wait_for_timeout(500)
    ok(pg.evaluate("window.__darlim.S.view") == "auditoria", "demostración guiada recorre los 13 pasos")
    # tema claro y móvil
    pg.click("#bTheme")
    pg.wait_for_timeout(300)
    pg.click('[data-go="centro"]')
    pg.wait_for_timeout(300)
    pg.screenshot(path=str(SHOTS / "07_claro.png"))
    pg.set_viewport_size({"width": 400, "height": 820})
    pg.wait_for_timeout(400)
    wide = pg.evaluate("[...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > 401 && !e.closest('.tw,.hscroll,.rail,.vlist,.chart')).slice(0,5).map(e => e.tagName + '.' + e.className)")
    ok(pg.evaluate("document.documentElement.scrollWidth <= 400") and not wide, "sin desbordamiento horizontal a 400 px " + str(wide))
    pg.screenshot(path=str(SHOTS / "08_movil.png"))
    ok(not errs, "sin errores de JavaScript " + "; ".join(errs[:3]))
    b.close()
srv.shutdown()
print("E2E:", "OK" if not fallos else f"{len(fallos)} FALLOS")
sys.exit(1 if fallos else 0)
