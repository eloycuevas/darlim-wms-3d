"""Laboratorio de simulación: escenarios A, B, C y D sobre los 16.198 pedidos.

A · Referencia: ubicaciones del mapeo sintético; visita en el orden de la lista ordenada por
    fila de estantería, módulo y nivel (lista del SGA por pasillo y altura). Tramos por camino mínimo.
B · Rutas optimizadas: mismas ubicaciones; vecino más cercano + 2-opt sobre distancias A*.
C · Rutas + ABC: SKU reubicados por frecuencia de líneas del histórico completo (en muestra)
    y política B. Propuesta «Simulada — pendiente de validación».
D · ABC dinámico: cada mes se reubica por clases con la frecuencia del mes ANTERIOR (fuera de
    muestra), moviendo solo los SKU fuera de su zona; julio usa el mapeo inicial. Se cuentan las
    reubicaciones y su coste supuesto.
"""
import time
from collections import defaultdict

import pandas as pd

from . import abc_rotacion as ABC
from . import algoritmos as AL
from . import config as C
from . import datos as DT
from . import geometria as G
from .grafo import Grafo

EXP = "EXP"


class Modelo:
    def __init__(self):
        t0 = time.perf_counter()
        self.grafo = Grafo()
        self.modulos = G.modulos()
        self.celda = {m: b["cell"] for m, b in self.modulos.items()}
        self.celda[EXP] = G.celda_origen()
        self.D = {}
        for p, c in self.celda.items():
            dist = AL.dijkstra_desde(self.grafo, c)
            # redondeo a µm: elimina diferencias de coma flotante entre implementaciones (Python/JS)
            self.D[p] = {q: round(dist[cq], 6) if cq in dist else AL.INF for q, cq in self.celda.items()}
        self.t_matriz = time.perf_counter() - t0
        self.alcanzables = {m for m in self.modulos if self.D[EXP][m] < AL.INF}

    def ruta_referencia(self, paradas_ordenadas):
        seq = AL.secuencia_referencia(paradas_ordenadas)
        return seq, AL.longitud(seq, self.D, EXP)

    def ruta_optimizada(self, paradas):
        ini = AL.vecino_mas_cercano(sorted(set(paradas)), self.D, EXP)
        l0 = AL.longitud(ini, self.D, EXP)
        seq = AL.dos_opt(ini, self.D, EXP)
        return seq, AL.longitud(seq, self.D, EXP), l0

    def camino_completo(self, seq, metodo="astar"):
        """Celdas del recorrido EXP → paradas → EXP calculadas con A* (o Dijkstra)."""
        pts = [EXP] + list(seq) + [EXP]
        cam, total = [self.celda[EXP]], 0.0
        for a, b in zip(pts, pts[1:]):
            if metodo == "astar":
                d, c, _ = AL.astar(self.grafo, self.celda[a], self.celda[b])
            else:
                d, c = AL.dijkstra(self.grafo, self.celda[a], self.celda[b])
            total += d
            cam.extend(c[1:])
        return cam, total


def _clave_lista(fila, modulo_idx, nivel):
    return (C.ORDEN_FILAS.index(fila), modulo_idx, nivel)


def preparar(modelo, datos=None):
    d = DT.cargar() if datos is None else datos
    L, Co = d["lineas"], d["correspondencia"]
    ub = {r.ubicacion_sintetica: {"ubicacion_sintetica": r.ubicacion_sintetica, "ubicacion_geometrica": r.ubicacion_geometrica,
                                  "modulo": r.modulo, "fila": r.fila_estanteria, "nivel_html": r.nivel_html_1_5,
                                  "nivel_operativo": r.nivel_operativo_sup_0_4}
          for r in Co.itertuples()}
    art = d["articulos"]
    asig0 = dict(zip(art.sku, art.ubicacion_picking_original))
    capacidad = art.groupby("ubicacion_picking_original").size().to_dict()
    dist_exp = {m: modelo.D[EXP][m] for m in modelo.modulos}
    rank = ABC.ranking_ubicaciones(list(ub.values()), dist_exp)
    pedidos = L.groupby("pedido_id", sort=True)
    return {"L": L, "ub": ub, "asig0": asig0, "capacidad": capacidad, "rank": rank, "skus": sorted(asig0),
            "pedidos": pedidos}


def paradas_de(skus, asig, ub, modelo):
    """Módulos a visitar (únicos) y lista ordenada SGA. Devuelve (paradas, lista_sga, excepciones)."""
    filas = []
    exc = []
    for s in skus:
        u = ub.get(asig.get(s))
        if u is None or u["modulo"] not in modelo.alcanzables:
            exc.append(s)
            continue
        idx = modelo.modulos[u["modulo"]]["index"]
        filas.append((_clave_lista(u["fila"], idx, u["nivel_html"]), u["modulo"]))
    filas.sort()
    lista = [m for _, m in filas]
    return sorted(set(lista)), lista, exc


def ejecutar(modelo=None, progreso=None):
    modelo = Modelo() if modelo is None else modelo
    P = preparar(modelo)
    L, ub, asig0, cap, rank, skus = P["L"], P["ub"], P["asig0"], P["capacidad"], P["rank"], P["skus"]

    # --- C: slotting estático por frecuencia (histórico completo) ---
    frec_total = ABC.frecuencias(L)
    clase_total, orden_total = ABC.clasificar(frec_total, skus)
    asigC = ABC.slotting_por_frecuencia(orden_total, rank, cap)

    # --- D: slotting dinámico mensual por clases (frecuencia del mes anterior) ---
    L = L.assign(mes=L.fecha_pedido.str[:7])
    meses = sorted(L.mes.unique())
    asigD = {meses[0]: dict(asig0)}
    reub = {meses[0]: 0}
    clases_mes = {}
    for i, m in enumerate(meses):
        fm = ABC.frecuencias(L[L.mes == m])
        clases_mes[m] = ABC.clasificar(fm, skus)[0]
        if i == 0:
            continue
        fprev = ABC.frecuencias(L[L.mes == meses[i - 1]])
        cl_prev = clases_mes[meses[i - 1]]
        nueva, mov = ABC.slotting_por_clases(asigD[meses[i - 1]], cl_prev, fprev, rank, cap)
        asigD[m], reub[m] = nueva, len(mov)

    filas = []
    tiempos = defaultdict(float)
    cab_cols = ["fecha_pedido", "ruta_reparto", "prioridad", "hora_objetivo_salida"]
    for k, (pid, g) in enumerate(P["pedidos"]):
        sk = list(g.sku)
        mes = g.fecha_pedido.iloc[0][:7]
        r = {"pedido_id": pid, "lineas": len(g), **{c: g[c].iloc[0] for c in cab_cols}, "mes": mes}
        t = time.perf_counter()
        par, lista, exc = paradas_de(sk, asig0, ub, modelo)
        seqA, lA = modelo.ruta_referencia(lista)
        tiempos["A"] += time.perf_counter() - t
        t = time.perf_counter()
        seqB, lB, lNN = modelo.ruta_optimizada(par)
        tiempos["B"] += time.perf_counter() - t
        t = time.perf_counter()
        parC, _, excC = paradas_de(sk, asigC, ub, modelo)
        seqC, lC, _ = modelo.ruta_optimizada(parC)
        tiempos["C"] += time.perf_counter() - t
        t = time.perf_counter()
        parD, _, excD = paradas_de(sk, asigD[mes], ub, modelo)
        seqD, lD, _ = modelo.ruta_optimizada(parD)
        tiempos["D"] += time.perf_counter() - t
        r.update(paradas=len(par), A_m=lA, NN_m=lNN, B_m=lB, Bmejor_m=min(lA, lB), C_m=lC, paradas_C=len(parC),
                 D_m=lD, paradas_D=len(parD), excepciones=len(exc) + len(excC) + len(excD),
                 secuencia_A="|".join(seqA), secuencia_B="|".join(seqB), secuencia_C="|".join(seqC))
        filas.append(r)
        if progreso and k % 2000 == 0:
            progreso(k)
    res = pd.DataFrame(filas)
    return {"resultados": res, "asigC": asigC, "asigD": asigD, "reubicaciones_D": reub, "clase_total": clase_total,
            "clases_mes": clases_mes, "frec_total": frec_total, "tiempos_s": dict(tiempos), "modelo": modelo,
            "rank": rank, "meses": meses}


def resumen(res, tiempos):
    out = {}
    tot_l = res.lineas.sum()
    base = res.A_m.sum()
    for k in ("A", "NN", "B", "Bmejor", "C", "D"):
        col = res[f"{k}_m"]
        out[k] = {"metros_totales": round(col.sum(), 2), "metros_medios_pedido": round(col.mean(), 3),
                  "metros_por_linea": round(col.sum() / tot_l, 4),
                  "reduccion_vs_A_pct": round(100 * (1 - col.sum() / base), 3),
                  "p10": round(col.quantile(.1), 2), "p50": round(col.quantile(.5), 2), "p90": round(col.quantile(.9), 2),
                  "tiempo_calculo_s": round(tiempos.get(k, 0), 3) if k in tiempos else None}
    out["pedidos"] = int(len(res))
    out["lineas"] = int(tot_l)
    out["rutas_validas_pct"] = round(100 * (res.excepciones == 0).mean(), 3)
    out["B_peor_que_A"] = int((res.B_m > res.A_m + 1e-9).sum())
    out["C_peor_que_A"] = int((res.C_m > res.A_m + 1e-9).sum())
    out["B_peor_que_NN"] = int((res.B_m > res.NN_m + 1e-9).sum())
    return out
