# Informe de auditoría previa · DARLIM WMS 3D

Fecha: 26/11/2026 · Versión de grafo: `mapa-v1.0-rec1`

## 1. Inventario recibido
- Paquete de datos (CSV, XLSX), `geometria_extraida_del_html.json`, `resumen_validacion_mapeo.json`, `LEEME_SUPUESTOS_Y_LIMITACIONES.txt`, `generar_mapeo.py`, memoria, plano PDF, documentación Forxia, BPMN, audios y `Resultados_simulacion_Darlim.csv`.
- **No se recibió** `DARLIM WMS 3D (2).html` ni el ZIP como tal: se usaron los ficheros sueltos del ZIP y la geometría ya extraída del HTML.

## 2. Datos (21/21 controles superados)
- 75.882 líneas, 16.198 pedidos, `linea_id` único; las 19 columnas originales del fichero enriquecido coinciden exactamente con el original.
- 1.800 SKU únicos; maestro enriquecido = maestro original; cada línea usa la ubicación de su SKU.
- 720 UB-SIM ↔ 720 huecos geométricos, sin duplicados; coordenadas, módulo y nivel coinciden con la geometría.
- Niveles asignados: 221 (op. 0) + 221 (op. 1) + 221 (op. 2) + 57 (op. 3). Cada hueco contiene 2 o 3 SKU.
- Fechas coherentes (pedido ≤ inicio ≤ fin ≤ albarán); periodo 01/07/2026–30/10/2026 (no hay pedidos del 31/10).
- Unidades: pedidas ≥ 1; servidas entre 0 y pedidas (1.968 líneas con servicio parcial). Estados: 73.914 completas, 1.016 parciales, 952 pendientes.
- Cabecera constante por pedido. Capacidad, peso y compatibilidad química vacíos en las 720 ubicaciones.

## 3. Geometría y grafo
- 26 filas, 221 módulos, 1.083 huecos (cantilever L1/L2 con 3 niveles), 18 zonas, origen de expedición en (5, 30).
- El JSON trae recuentos del grafo del HTML (7.252 nodos, 26.380 aristas) pero no el grafo. Se reconstruyó la rejilla a partir de `cell` y `originCell` (0,5 m, 171 columnas).
- Obstáculos inferidos contrastando con `distOrigin`: holgura de estanterías 0,10 m, diagonales sin corte de esquina, zonas CO/RE/SE/NO no transitables y muro nave–anexo con paso por ANF. Resultado: 7.332 nodos, 26.619 aristas; 215/221 distancias exactas, 6 con −0,29 m.

## 4. Motor de rutas del HTML
No auditable directamente (HTML no recibido). Se deduce del JSON: rejilla de 8 conexiones con coste octil. La memoria cita Manhattan como heurística de A*: **no es admisible** con diagonales; se usa octil.

## 5. Experimento de 160 pedidos
Recalculado desde el CSV: 13.122 / 12.590 / 10.786 m; 4,1 % y 17,8 %. Se mantiene aislado (prueba automática 15).

## 6. Riesgos detectados
- C clasifica con todo el histórico y evalúa sobre el mismo periodo: sesgo optimista. D corrige usando el mes anterior.
- La rotación sintética cambia mucho entre meses (684 cambios de clase de agosto a septiembre), lo que encarece un ABC mensual.
