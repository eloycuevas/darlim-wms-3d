# Guion de la defensa (unos 10 minutos)

Pulsa «Demostración guiada». Cada paso ejecuta la acción; lo que sigue es qué decir.

1. **Problema** (Centro de control). El orden de recogida sigue la lista del SGA y la rotación se detecta «cuando la caja acumula polvo». Queremos medir cuánto recorrido sobra.
2. **Almacén digital.** Modelo académico de la nave: 26 filas, 221 módulos, 1.083 huecos. No son las 73 estanterías ni las 1.133 ubicaciones de Forxia.
3. **Datos.** 16.198 pedidos sintéticos, 75.882 líneas, 1.800 SKU, 720 ubicaciones asignadas con semilla 20261126. 21/21 controles de integridad; originales verificados por SHA-256.
4. **Pedido.** Pedido de 8 líneas con mucho margen de mejora.
5. **Referencias.** Cadena SKU → UB-SIM → hueco → módulo → punto de acceso → nodo.
6. **Cálculo.** A* con heurística octil (Dijkstra como control), vecino más cercano y 2-opt. Validación: inicio y fin en expedición, todas las paradas, solo aristas existentes.
7. **Comparación.** Base frente a optimizada, y coincidencia con el motor Python.
8. **Animación.** El operario sigue exactamente el camino calculado.
9. **ABC.** A = 80 % de las líneas, B hasta 95 %. Hallazgos: A lejos y C en huecos preferentes.
10. **Reubicación.** 15 intercambios simulados, pendientes de validar por falta de capacidad, peso y químicos.
11. **Recálculo.** Solo los pedidos afectados, con la misma política de rutas.
12. **Indicadores.** B reduce un 18,9 % frente a A; C un 47,9 %; D un 35,7 %. El ahorro de la ubicación supera al de la secuencia. D muestra que reubicar cada mes cuesta: con 6 min por reubicación el balance de agosto y octubre es negativo.
13. **Limitaciones.** Mapa y ubicaciones sin validar en planta; metros no son minutos; C usa información del propio periodo (en muestra). El siguiente paso es la línea base real.

Preguntas probables:
- *¿Por qué no Manhattan?* Con diagonales sobreestima y A* dejaría de garantizar el mínimo. La octil es una cota inferior.
- *¿Por qué B empeora a veces?* 13 pedidos (0,08 %): 2-opt nunca empeora su propia secuencia inicial, pero no garantiza batir a otra regla. Se ofrece la alternativa más corta.
- *¿Por qué C empeora 1.482 pedidos?* El ABC favorece a lo frecuente; los pedidos de referencias raras pueden alejarse. Es un efecto medio.
- *¿Diferencia con 4,1 % y 17,8 %?* Eso es la maqueta de 160 pedidos de la memoria; aquí la nave y los pedidos son otros.
