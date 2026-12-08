"""Clasificación ABC por líneas de pedido y propuestas de reubicación (slotting).

Regla: se ordenan los SKU por nº de líneas (desc., desempate por código) y se acumula la
participación. Un SKU es A si la participación acumulada ANTES de añadirlo es < umbral A
(así el SKU que cruza el 80 % pertenece a A); B si es < umbral B; C en otro caso.
Los SKU sin líneas en la ventana son C.
"""
from collections import Counter

from . import config as C


def clasificar(frecuencias, skus, ua=C.UMBRAL_A, ub=C.UMBRAL_B):
    total = sum(frecuencias.get(s, 0) for s in skus)
    orden = sorted(skus, key=lambda s: (-frecuencias.get(s, 0), s))
    clase, acum = {}, 0.0
    for s in orden:
        f = frecuencias.get(s, 0)
        prev = acum / total if total else 1.0
        clase[s] = "C" if f == 0 else ("A" if prev < ua else ("B" if prev < ub else "C"))
        acum += f
    return clase, orden


def frecuencias(lineas):
    return Counter(lineas.sku)


def ranking_ubicaciones(ubicaciones, dist_exp):
    """Huecos ordenados de más a menos preferente: distancia a expedición, nivel operativo, código."""
    return sorted(ubicaciones, key=lambda u: (round(dist_exp[u["modulo"]], 6), u["nivel_operativo"], u["ubicacion_geometrica"]))


def slotting_por_frecuencia(skus_freq_orden, ubicaciones_rank, capacidad):
    """Escenario C: el SKU más frecuente ocupa el hueco más preferente, respetando el nº de
    referencias por hueco del mapeo inicial (2 o 3). Devuelve sku -> ubicacion_sintetica."""
    slots = [u["ubicacion_sintetica"] for u in ubicaciones_rank for _ in range(capacidad[u["ubicacion_sintetica"]])]
    assert len(slots) >= len(skus_freq_orden)
    return dict(zip(skus_freq_orden, slots))


def slotting_por_clases(asig_actual, clase, frec, ubicaciones_rank, capacidad):
    """Escenario D: reubicación mínima por clases. Los huecos se reparten en zonas A/B/C por
    orden de preferencia según la capacidad que necesita cada clase. Solo se mueven los SKU
    cuyo hueco actual pertenece a una zona distinta de su clase. Devuelve (nueva_asig, movidos)."""
    n = Counter(clase.values())
    limites = {"A": n["A"], "B": n["A"] + n["B"]}
    zona_ub, acum = {}, 0
    for u in ubicaciones_rank:
        ub = u["ubicacion_sintetica"]
        zona_ub[ub] = "A" if acum < limites["A"] else ("B" if acum < limites["B"] else "C")
        acum += capacidad[ub]
    nueva = dict(asig_actual)
    mal = [s for s, ub in asig_actual.items() if zona_ub[ub] != clase[s]]
    libres = Counter()
    for s in mal:
        libres[nueva.pop(s)] += 1
    rank_idx = {u["ubicacion_sintetica"]: i for i, u in enumerate(ubicaciones_rank)}
    movidos = []
    for cl in ("A", "B", "C"):
        pend = sorted([s for s in mal if clase[s] == cl], key=lambda s: (-frec.get(s, 0), s))
        for s in pend:
            cand = [ub for ub, k in libres.items() if k > 0 and zona_ub[ub] == cl] or \
                   [ub for ub, k in libres.items() if k > 0]
            ub = min(cand, key=lambda u: rank_idx[u])
            libres[ub] -= 1
            nueva[s] = ub
            if ub != asig_actual[s]:
                movidos.append(s)
    return nueva, movidos
