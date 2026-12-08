# Manual breve de usuario

**Centro de control.** Filtros de fecha, ruta, prioridad, estado, zona, clase ABC, SKU y nº de líneas. Los indicadores se recalculan al cambiar un filtro. El botón «i» de cada tarjeta muestra fórmula, unidad, fuente, período y estado de validación. Los KPI que necesitan eventos operativos (líneas por hora efectiva, exactitud, interrupciones) aparecen como «No disponible».

**Gemelo digital.** Órbita con arrastre, zoom con la rueda, panorámica con botón derecho. Vistas isométrica, cenital y de operario; restablecer cámara; cubierta; transparencia; plano 2D; pantalla completa. Busca `UB-SIM-0087`, `G-04-2` o `SKU-SIM-00012`. Colorea por clase ABC, frecuencia, distancia, cambios de clase o propuestas. Al pulsar un hueco se abre su ficha. El editor geométrico bloquea tramos para comprobar que las rutas se invalidan y la versión del mapa cambia.

**Picking inteligente.** Busca o filtra un pedido, pulsa «Calcular recorrido». Se muestran distancia inicial, vecino más cercano, 2-opt, ahorro, tiempo de cálculo, validación y comparación con el motor Python. «Comparar» dibuja la ruta base (ámbar discontinuo) y la optimizada (verde). Reproducir, pausar, reiniciar, siguiente parada y velocidades x1/x2/x4 (x1 = 6 m/s, acelerado). El selector «Ubicaciones» calcula con el mapeo inicial, la propuesta C, el layout D del mes o la reubicación simulada.

**Optimización ABC.** Ventana: histórico, 13 semanas, 4 semanas o un mes. Umbrales A y B ajustables. Muestra cambios de clase, referencias A lejos de expedición y C en huecos preferentes. «Generar propuestas» empareja A lejanas con C preferentes; «Simular reubicación» recalcula los pedidos afectados. Todo queda registrado como «Simulada — pendiente de validación».

**Analítica y simulación.** Tabla de escenarios A, B, C y D, gráficos por tamaño de pedido y distribución del ahorro, coste del ABC dinámico con supuestos editables, recálculo en el navegador con contraste frente a Python y el experimento independiente de 160 pedidos.

**Modo operario.** Pensado para tablet: pedido activo, siguiente ubicación, flecha de dirección en planta, SKU y cantidad, progreso, lectura simulada, confirmación e incidencias.

**Pedidos y líneas / Auditoría.** Consulta de cabeceras y líneas; controles de integridad, parámetros del grafo, desviaciones, SHA-256 y limitaciones.

**Demostración guiada.** Botón superior; 13 pasos que ejecutan cada acción.
