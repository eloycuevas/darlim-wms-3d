# Limitaciones

1. Escenario sintético: pedidos, SKU y asignación UB-SIM → hueco no son datos reales de Darlim.
2. Geometría modelada a partir del HTML de referencia y el plano; medidas no validadas en planta. Las 26 filas no son las 73 estanterías de Forxia; los 1.083 huecos no son las 1.133 ubicaciones.
3. El HTML de referencia no se recibió: el grafo se reconstruyó desde la geometría extraída (215/221 distancias exactas; 6 con 0,29 m de diferencia). Obstáculos menores del HTML pueden faltar.
4. Muro nave–anexo, holguras y zonas no transitables son supuestos deducidos de las distancias.
5. Niveles HTML 1–5 → operativos 0–4 provisionales; la altura de 1,5 m por nivel en 3D es un supuesto; la distancia no considera altura ni carretilla.
6. Sin capacidad, peso, volumen, stock ni compatibilidad química: toda reubicación es «Simulada — pendiente de validación».
7. Metros ≠ tiempo: no se modelan búsqueda, lectura, manipulación, esperas ni congestión. Los tiempos de preparación del fichero son sintéticos.
8. El escenario C es en muestra (optimista). D usa el mes anterior; su coste (min/reubicación, velocidad) es un supuesto editable.
9. No se modela la prioridad por hora de salida (06:00 / 13:00) dentro de la secuencia; se muestra como dato del pedido.
10. Pila: sin React/Vite/FastAPI ejecutados (sin red en desarrollo). El adaptador FastAPI no se ha probado. El visor Three.js no se ha podido ejecutar en el entorno de pruebas; el plano 2D sí.
11. Modo operario y lectura de códigos son simulaciones; no hay integración con dispositivos.
