"""Geometría modelada de la nave: estanterías, zonas, módulos y huecos.

Fuente única: geometria_extraida_del_html.json (mapa-v1.0). No se crean coordenadas nuevas;
solo se derivan la rejilla y los obstáculos a partir de los rectángulos ya existentes.
"""
import json
import math
from functools import lru_cache

from . import config as C


@lru_cache(maxsize=1)
def cargar_geometria():
    with open(C.DIR_DATOS / "geometria_extraida_del_html.json", encoding="utf-8") as f:
        return json.load(f)


def celda(x, z):
    """Índice de celda de la rejilla para unas coordenadas modeladas (m)."""
    cx = math.floor((x - C.ORIGEN_REJILLA_M) / C.RESOLUCION_M)
    cz = math.floor((z - C.ORIGEN_REJILLA_M) / C.RESOLUCION_M)
    return cz * C.ANCHO_CELDAS + cx


def centro(c):
    cx, cz = c % C.ANCHO_CELDAS, c // C.ANCHO_CELDAS
    r = C.RESOLUCION_M
    return (C.ORIGEN_REJILLA_M + cx * r + r / 2, C.ORIGEN_REJILLA_M + cz * r + r / 2)


def _dentro(x, z, rect, m=0.0):
    return rect["x0"] - m < x < rect["x1"] + m and rect["z0"] - m < z < rect["z1"] + m


def obstaculos():
    """Lista de obstáculos con identificador estable (para trazabilidad y visor)."""
    g = cargar_geometria()
    obs = []
    for r in g["racks"]:
        obs.append({"id": f"EST-{r['id']}", "tipo": "estanteria", **{k: r[k] for k in ("x0", "x1", "z0", "z1")},
                    "margen": C.MARGEN_ESTANTERIA_M})
    for z in g["zones"]:
        if z["id"] in C.ZONAS_NO_TRANSITABLES:
            obs.append({"id": f"ZONA-{z['id']}", "tipo": "zona_no_transitable",
                        **{k: z[k] for k in ("x0", "x1", "z0", "z1")}, "margen": 0.0})
    for m in C.MUROS:
        obs.append({"id": m["id"], "tipo": "muro", **{k: m[k] for k in ("x0", "x1", "z0", "z1")}, "margen": 0.0})
    return obs


def celdas_transitables(obs=None):
    obs = obstaculos() if obs is None else obs
    libres = set()
    for c in range(C.ANCHO_CELDAS * C.ALTO_CELDAS):
        x, z = centro(c)
        if not (0 < x < C.LIMITE_X_M and 0 < z < C.LIMITE_Z_M):
            continue
        if any(_dentro(x, z, o, o["margen"]) for o in obs):
            continue
        libres.add(c)
    return libres


def modulos():
    return {b["id"]: b for b in cargar_geometria()["bays"]}


def huecos():
    return {l["id"]: l for l in cargar_geometria()["locations"]}


def celda_origen():
    return cargar_geometria()["graph"]["originCell"]
