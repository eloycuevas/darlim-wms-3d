"""Ensambla app/dist/index.html (una sola página) y copia data/app_data.json al lado."""
import shutil
from pathlib import Path
A = Path(__file__).resolve().parent
S = A / "src"
html = (S / "index.template.html").read_text(encoding="utf-8")
for tag, f in [("CSS", "styles.css"), ("ENGINE", "engine.js"), ("MODELO", "modelo.js"), ("PLAN2D", "plan2d.js"), ("VIEWER3D", "viewer3d.js"), ("APP", "app.js")]:
    html = html.replace(f"/*__{tag}__*/", (S / f).read_text(encoding="utf-8").replace("</script", "<\\/script"))
(A / "dist" / "data").mkdir(parents=True, exist_ok=True)
(A / "dist" / "index.html").write_text(html, encoding="utf-8")
shutil.copy(A / "data" / "app_data.json", A / "dist" / "data" / "app_data.json")
# versión de prueba local: página completa con doctype (el publicador añade el esqueleto)
(A / "dist" / "local.html").write_text('<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + html + '</body></html>', encoding="utf-8")
print("OK", len(html) // 1024, "KB")
