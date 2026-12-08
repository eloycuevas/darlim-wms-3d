"""Parámetros globales del motor DARLIM WMS 3D (escenario académico).

Todos los valores marcados [S] son supuestos académicos declarados, no medidas de Darlim.
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DIR_DATOS = RAIZ / "data_original"
DIR_RESULTADOS = RAIZ / "resultados"

SEMILLA = 20261126
VERSION_MAPA_FUENTE = "mapa-v1.0"
# Versión del grafo reconstruido por este motor a partir de geometria_extraida_del_html.json.
# Cualquier cambio de obstáculos o parámetros de rejilla exige cambiar esta cadena.
VERSION_GRAFO = "mapa-v1.0-rec1"

# --- Rejilla de circulación (deducida del campo `cell` de la geometría extraída) ---
RESOLUCION_M = 0.5          # lado de celda en metros (deducido: dos módulos contiguos difieren 5 celdas = 2,73 m)
ORIGEN_REJILLA_M = -0.5     # coordenada de la primera columna/fila
ANCHO_CELDAS = 171          # columnas (deducido de originCell = 61*171 + 11)
ALTO_CELDAS = 72            # filas (cubre z de -0,5 a 35,5 m)
LIMITE_X_M = 84.15          # límite este del anexo según zonas AN1–AN6
LIMITE_Z_M = 34.8           # límite sur según zona MU
MARGEN_ESTANTERIA_M = 0.10  # holgura alrededor de cada estantería [S]
ZONAS_NO_TRANSITABLES = ("CO", "RE", "SE", "NO")  # bloque compacto, recintos y zona frontal de servicio [S]
# Muro nave–anexo con paso único por la zona ANF (z 9,34–14,43) [S, deducido de las distancias del HTML]
MUROS = (
    {"id": "MURO-NAVE-ANEXO-N", "x0": 60.66, "x1": 61.0, "z0": -1.0, "z1": 9.34},
    {"id": "MURO-NAVE-ANEXO-S", "x0": 60.66, "x1": 61.0, "z0": 14.43, "z1": 40.0},
)
DIAGONAL_SIN_CORTE_ESQUINA = True  # una diagonal solo existe si las dos celdas ortogonales son transitables

# --- ABC ---
UMBRAL_A = 0.80
UMBRAL_B = 0.95

# --- Orden de filas para la regla de referencia (lista del SGA por pasillo y altura) ---
ORDEN_FILAS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L1", "L2",
               "M", "N", "Ñ", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X"]

# --- Escenario D [S] ---
MINUTOS_POR_REUBICACION = 6.0   # coste supuesto de mover una referencia (retirar, trasladar, etiquetar, registrar)
