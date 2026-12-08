"""Funciones de servicio compartidas por los adaptadores HTTP (stdlib y FastAPI)."""
import time
from functools import lru_cache

from . import config as C
from . import datos as DT
from . import simulacion as S


@lru_cache(maxsize=1)
def contexto():
    modelo = S.Modelo()
    prep = S.preparar(modelo)
    return modelo, prep


def ruta_pedido(pedido_id, escenario="B"):
    modelo, P = contexto()
    L = P["L"]
    g = L[L.pedido_id == pedido_id]
    if g.empty:
        raise KeyError(pedido_id)
    par, lista, exc = S.paradas_de(list(g.sku), P["asig0"], P["ub"], modelo)
    t0 = time.perf_counter()
    if escenario == "A":
        seq, lon = modelo.ruta_referencia(lista)
        ini = None
    else:
        seq, lon, ini = modelo.ruta_optimizada(par)
    t_seq = time.perf_counter() - t0
    cam, total = modelo.camino_completo(seq, "astar")
    return {"pedido_id": pedido_id, "escenario": escenario, "version_mapa": C.VERSION_GRAFO,
            "algoritmo": "A* (octil) + lista SGA" if escenario == "A" else "A* (octil) + vecino más cercano + 2-opt",
            "paradas": seq, "distancia_m": round(lon, 3), "distancia_inicial_nn_m": None if ini is None else round(ini, 3),
            "distancia_camino_astar_m": round(total, 3), "celdas": cam, "excepciones": exc, "tiempo_calculo_s": round(t_seq, 6),
            "estado": "SIMULADO"}


def validacion():
    return DT.validar()
