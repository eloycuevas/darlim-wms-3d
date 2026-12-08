# DARLIM WMS 3D · prototipo académico

Gemelo digital del almacén de Darlim (O Porriño) para la asignatura **Gestión de Operaciones Inteligente (UIE, 2026/27)**.
Permite seleccionar un pedido del histórico sintético, localizar sus referencias en la nave, calcular el recorrido de picking sobre pasillos transitables, reproducir la preparación, analizar la rotación ABC, simular reubicaciones y comparar escenarios.

> **Escenario sintético georreferenciado sobre un modelo académico de la nave.** No es el inventario real de Darlim, no está conectado a ningún sistema productivo y ninguna cifra es un resultado real de la empresa.

## Contenido

| Carpeta / fichero | Qué es |
| --- | --- |
| `data_original/` | Ficheros originales del paquete `Darlim_Mapeo_Ubicaciones_Geometricas_v1` (sin modificar) y `SHA256SUMS.txt` |
| `motor/` | Motor Python: importación y validación, geometría, grafo, A*/Dijkstra, vecino más cercano + 2-opt, ABC, simulación, exportación |
| `resultados/` | Resultados reproducibles: `resultados_por_pedido.csv`, `resumen_escenarios.json`, `slotting_C.csv`, `slotting_D.csv`, `auditoria.json` |
| `app/src/` | Código fuente de la interfaz (motor JS de rutas, capa de dominio, visor 3D, plano 2D, aplicación) |
| `app/dist/` | Aplicación compilada: `index.html` + `data/app_data.json` (`local.html` para abrir en local) |
| `tests/` | Pruebas: `test_motor.py` (pytest), `paridad_js.js` (Node), `e2e_app.py` (Playwright + Chrome) |
| `servidor.py` | Servidor local con API JSON de solo lectura (biblioteca estándar) |
| `api_fastapi.py` | Adaptador FastAPI equivalente (no ejecutado en desarrollo) |
| `docs/` | Arquitectura, manual de usuario, guion de demostración, informe de auditoría, resultados y limitaciones |

## Instalación y ejecución

Requisitos: Python ≥ 3.11 con `pandas`, `networkx` y `pytest`; Node ≥ 18 para la prueba de paridad; Chrome y `playwright` solo para la prueba E2E.

```bash
pip install -r requirements.txt
python -m motor.exportar          # ejecuta la simulación completa (~10 s) y regenera resultados/ y app/data/
python app/build.py               # ensambla app/dist/index.html
python servidor.py                # http://127.0.0.1:8000  (app + API)
```

API: `/api/salud`, `/api/validacion`, `/api/resumen`, `/api/pedidos/PED-SIM-000087/ruta?escenario=B`.

El visor 3D carga Three.js 0.160.0 desde `cdn.jsdelivr.net`. Sin conexión, la aplicación funciona con el plano 2D.

## Pruebas

```bash
python -m pytest -q tests/        # 25 pruebas del motor (incluye la paridad JS–Python)
node tests/paridad_js.js          # 64.792 distancias JS = Python, 438 caminos validados, 300 pares A* = Dijkstra
python tests/e2e_app.py           # 27 comprobaciones de interfaz en Chrome sin cabeza (modo plano 2D)
```

Resultado de la última ejecución en el entorno de desarrollo: 25/25 pytest, paridad OK, E2E 27/27. El visor 3D (Three.js) no se pudo ejecutar en ese entorno porque no tenía acceso a la CDN; su lógica se comprueba con el plano 2D, que comparte la misma interfaz.

## Resultados principales [SIM]

16.198 pedidos · 75.882 líneas · grafo `mapa-v1.0-rec1`.

| Escenario | Metros por línea | Reducción vs A |
| --- | ---: | ---: |
| A · Referencia (lista por pasillo y altura) | 51,97 | — |
| B · Vecino más cercano + 2-opt | 42,13 | 18,9 % |
| C · Rutas + ABC (histórico completo) | 27,10 | 47,9 % |
| D · ABC dinámico mensual | 33,44 | 35,7 % |

Ver `docs/RESULTADOS.md` para la lectura completa y sus cautelas.
