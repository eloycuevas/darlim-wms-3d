# Resultados de la simulación [SIM]

16.198 pedidos · 75.882 líneas · julio–octubre 2026 · grafo `mapa-v1.0-rec1` · mismos pedidos y misma red en todos los escenarios.

| Escenario | Metros totales | Medio/pedido | Metros/línea | Reducción vs A | P50 | P90 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A · Lista por pasillo y altura | 3.943.551 | 243,5 | 51,97 | — | 239,5 | 379,9 |
| Vecino más cercano (sin 2-opt) | 3.376.380 | 208,4 | 44,50 | 14,4 % | 213,4 | 295,4 |
| B · VMC + 2-opt | 3.197.072 | 197,4 | 42,13 | 18,9 % | 204,6 | 271,0 |
| C · B + ABC (histórico) | 2.056.443 | 127,0 | 27,10 | 47,9 % | 120,0 | 217,1 |
| D · B + ABC mensual | 2.537.249 | 156,6 | 33,44 | 35,7 % | 161,1 | 246,9 |

- Rutas válidas: 100 %. 2-opt nunca empeora su secuencia inicial.
- B es más larga que A en 13 pedidos (0,08 %); C es más larga que A en 1.482 (9,1 %).
- Pedidos de 1–2 paradas: B = A (no hay orden que mejorar); el ahorro de B crece con el tamaño.
- D: 1.177, 677 y 681 SKU reubicados en agosto, septiembre y octubre. Con 6 min por reubicación y 1 m/s [S], el ahorro de marcha solo compensa en septiembre.

**Lectura.** Con el mapeo aleatorio inicial, la ubicación pesa más que la secuencia (H1 y H2 se cumplen en el escenario). C es una cota optimista porque clasifica con los mismos datos que evalúa. Estos porcentajes describen solo los supuestos del escenario sintético y no se pueden extrapolar a Darlim sin una línea base real.
