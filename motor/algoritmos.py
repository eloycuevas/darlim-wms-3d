"""Algoritmos de caminos mínimos y secuenciación de recogidas."""
import heapq
import itertools

from .grafo import heuristica_octil

INF = float("inf")


# ---------------------------------------------------------------- caminos mínimos
def dijkstra_desde(grafo, origen):
    """Distancias mínimas de `origen` a todas las celdas (Dijkstra, pesos ≥ 0)."""
    dist = {origen: 0.0}
    pq = [(0.0, origen)]
    while pq:
        d, c = heapq.heappop(pq)
        if d > dist[c]:
            continue
        for n, w in grafo.vecinos(c):
            nd = d + w
            if nd < dist.get(n, INF) - 1e-12:
                dist[n] = nd
                heapq.heappush(pq, (nd, n))
    return dist


def dijkstra(grafo, a, b):
    dist = {a: 0.0}
    prev = {}
    pq = [(0.0, a)]
    while pq:
        d, c = heapq.heappop(pq)
        if c == b:
            break
        if d > dist[c]:
            continue
        for n, w in grafo.vecinos(c):
            nd = d + w
            if nd < dist.get(n, INF) - 1e-12:
                dist[n] = nd
                prev[n] = c
                heapq.heappush(pq, (nd, n))
    if b not in dist:
        return INF, []
    return dist[b], _reconstruir(prev, a, b)


def astar(grafo, a, b, h=heuristica_octil):
    """A* con heurística octil (admisible). Devuelve (coste, camino, nodos_expandidos)."""
    g = {a: 0.0}
    prev = {}
    cnt = itertools.count()
    pq = [(h(a, b), next(cnt), a)]
    cerrados = set()
    while pq:
        _, _, c = heapq.heappop(pq)
        if c in cerrados:
            continue
        if c == b:
            return g[b], _reconstruir(prev, a, b), len(cerrados)
        cerrados.add(c)
        for n, w in grafo.vecinos(c):
            ng = g[c] + w
            if ng < g.get(n, INF) - 1e-12:
                g[n] = ng
                prev[n] = c
                heapq.heappush(pq, (ng + h(n, b), next(cnt), n))
    return INF, [], len(cerrados)


def _reconstruir(prev, a, b):
    camino = [b]
    while camino[-1] != a:
        camino.append(prev[camino[-1]])
    return camino[::-1]


# ---------------------------------------------------------------- secuenciación
def longitud(seq, D, o):
    """L(π) = d(O,π1) + Σ d(πi,πi+1) + d(πn,O)."""
    if not seq:
        return 0.0
    t = D[o][seq[0]] + D[seq[-1]][o]
    for i in range(len(seq) - 1):
        t += D[seq[i]][seq[i + 1]]
    return t


def vecino_mas_cercano(paradas, D, o):
    pend = list(dict.fromkeys(paradas))
    seq, actual = [], o
    while pend:
        # desempate determinista por identificador
        nxt = min(pend, key=lambda p: (D[actual][p], p))
        seq.append(nxt)
        pend.remove(nxt)
        actual = nxt
    return seq


def dos_opt(seq, D, o, max_iter=1000):
    """2-opt con primera mejora; el depósito O es fijo al inicio y al final.

    Nunca devuelve una secuencia más larga que la recibida.
    """
    ruta = [o] + list(seq) + [o]
    n = len(ruta)
    mejora, it = True, 0
    while mejora and it < max_iter:
        mejora = False
        it += 1
        for i in range(1, n - 2):
            for j in range(i + 1, n - 1):
                a, b, c, d = ruta[i - 1], ruta[i], ruta[j], ruta[j + 1]
                delta = D[a][c] + D[b][d] - D[a][b] - D[c][d]
                if delta < -1e-9:
                    ruta[i:j + 1] = reversed(ruta[i:j + 1])
                    mejora = True
    return ruta[1:-1]


def secuencia_referencia(paradas_ordenadas):
    """Regla de referencia (escenario A): orden de la lista tal como sale ordenada por
    fila de estantería, módulo y nivel (lista del SGA por pasillo y altura). No es el método real de Darlim."""
    return list(dict.fromkeys(paradas_ordenadas))
