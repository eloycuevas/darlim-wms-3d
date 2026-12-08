# Arquitectura

## Cadena trazable

```
pedido (PED-SIM) → línea → SKU → UB-SIM → hueco geométrico (p. ej. G-04-2) → módulo (G-04)
  → punto de acceso (x, z) → celda del grafo → A* / Dijkstra → secuencia VMC + 2-opt → recorrido → metros → indicador
```

Cada eslabón procede de un fichero del paquete; ninguna coordenada se crea fuera de `geometria_extraida_del_html.json`.

## Módulos

| Capa | Fichero | Responsabilidad |
| --- | --- | --- |
| Parámetros | `motor/config.py` | Semilla, versión de mapa, rejilla, obstáculos supuestos, umbrales ABC |
| Datos | `motor/datos.py` | Lectura de solo lectura y 21 controles de integridad |
| Geometría | `motor/geometria.py` | Estanterías, zonas, módulos, huecos y celdas transitables |
| Grafo | `motor/grafo.py` | G = (V, E, w); vecinos, pesos, heurística octil, exportación a NetworkX |
| Algoritmos | `motor/algoritmos.py` | Dijkstra, A*, vecino más cercano, 2-opt, regla de referencia |
| Inventario / ABC | `motor/abc_rotacion.py` | Clasificación por líneas, ranking de huecos, slotting C y D |
| Simulación | `motor/simulacion.py` | Matriz de distancias, escenarios A, B, C y D, resumen estadístico |
| Persistencia | `motor/exportar.py` | CSV/JSON de resultados, auditoría con SHA-256 y paquete de datos de la app |
| Servicio | `motor/servicio.py`, `servidor.py`, `api_fastapi.py` | API de solo lectura |
| Motor JS | `app/src/engine.js` | Réplica exacta del grafo y los algoritmos para cálculo interactivo |
| Dominio JS | `app/src/modelo.js` | Paradas del pedido, layouts A/C/D, validación del recorrido |
| Visor | `app/src/viewer3d.js`, `app/src/plan2d.js` | Representación; no contienen lógica de optimización |
| Interfaz | `app/src/app.js` | Módulos, filtros, KPI, animación, ABC, demostración |

## Grafo de circulación

- Rejilla de 0,5 m (171 × 72 celdas) deducida del campo `cell` de la geometría: `cell = ⌊(z+0,5)/0,5⌋·171 + ⌊(x+0,5)/0,5⌋`.
- Obstáculos: estanterías con holgura de 0,10 m, zonas CO, RE, SE y NO, y muro nave–anexo con paso único por ANF.
- 8 conexiones; la diagonal solo existe si las dos celdas ortogonales son libres. Pesos 0,5 m y 0,5·√2 m.
- Calibración: la distancia a expedición coincide con la del HTML en 215 de 221 módulos; M-01…M-03 y N-01…N-03 salen 0,29 m más cortos.
- Heurística de A*: distancia octil. Es admisible porque prohibir el corte de esquinas solo elimina aristas. Manhattan no es admisible aquí.
- Distancias entre puntos redondeadas a 1 µm para que Python y JavaScript den resultados idénticos.

## Por qué no React/Vite/FastAPI en ejecución

El entorno de desarrollo no tenía red para instalar paquetes. Se ha optado por:
- motor de cálculo en Python con pandas y NetworkX (instalados), con un servidor de la biblioteca estándar;
- interfaz en JavaScript sin dependencias de compilación, con Three.js desde CDN;
- un adaptador FastAPI escrito pero no ejecutado.

La separación de responsabilidades que pedía el enunciado se mantiene: el visor solo representa lo que devuelve el motor.

## Rendimiento

- Matriz de distancias 222 × 222 en 1,8 s (Python) y 0,23 s (navegador).
- Simulación completa de 4 escenarios sobre 16.198 pedidos: unos 9 s.
- Listas virtualizadas; huecos dibujados con `InstancedMesh`; el dashboard lee resultados precalculados y no recalcula rutas al abrirse.
- El recálculo masivo en el navegador se ejecuta por lotes, con progreso, cancelación y resultado guardado.
