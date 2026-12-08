"""Grafo ponderado G = (V, E, w) de la red de circulación.

V: celdas transitables de 0,5 m (incluye cruces, pasillos, puntos de acceso y expedición).
E: conexiones a 8 vecinos; una diagonal solo existe si las dos celdas ortogonales adyacentes
   son transitables (no se cortan esquinas de estanterías ni muros).
w: 0,5 m (ortogonal) o 0,5·√2 m (diagonal). Distancias MODELADAS, no medidas en planta.
"""
import math

from . import config as C
from . import geometria as G

R = C.RESOLUCION_M
W = C.ANCHO_CELDAS
DIAG = R * math.sqrt(2)


class Grafo:
    def __init__(self, libres=None, version=C.VERSION_GRAFO):
        self.libres = G.celdas_transitables() if libres is None else set(libres)
        self.version = version
        self._vec = {}

    def vecinos(self, c):
        v = self._vec.get(c)
        if v is not None:
            return v
        out = []
        cx, cz = c % W, c // W
        L = self.libres
        for dz in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dx == 0 and dz == 0:
                    continue
                nx = cx + dx
                if not 0 <= nx < W:
                    continue
                n = (cz + dz) * W + nx
                if n not in L:
                    continue
                if dx and dz:
                    if C.DIAGONAL_SIN_CORTE_ESQUINA and (cz * W + nx not in L or (cz + dz) * W + cx not in L):
                        continue
                    out.append((n, DIAG))
                else:
                    out.append((n, R))
        self._vec[c] = out
        return out

    def tiene_arista(self, a, b):
        return any(n == b for n, _ in self.vecinos(a))

    def peso(self, a, b):
        for n, w in self.vecinos(a):
            if n == b:
                return w
        return None

    def num_aristas(self):
        return sum(len(self.vecinos(c)) for c in self.libres) // 2

    def a_networkx(self):
        import networkx as nx
        g = nx.Graph()
        for c in self.libres:
            for n, w in self.vecinos(c):
                if c < n:
                    g.add_edge(c, n, weight=w)
        return g


def heuristica_octil(a, b):
    """Cota inferior admisible y consistente para la rejilla de 8 conexiones.

    Prohibir el corte de esquinas solo elimina aristas, por lo que la distancia octil
    sigue siendo ≤ coste real. Manhattan NO es admisible aquí (sobreestima en diagonal).
    """
    ax, az = a % W, a // W
    bx, bz = b % W, b // W
    dx, dz = abs(ax - bx), abs(az - bz)
    return R * (max(dx, dz) - min(dx, dz)) + DIAG * min(dx, dz)
