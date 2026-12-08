"""Pruebas automáticas del motor (pytest). Numeración según el apartado 15 del prompt maestro."""
import json
import random
import subprocess
from pathlib import Path

import pandas as pd
import pytest

from motor import abc_rotacion as ABC
from motor import algoritmos as AL
from motor import config as C
from motor import datos as DT
from motor import geometria as G
from motor import simulacion as S
from motor.grafo import Grafo, heuristica_octil

RAIZ = Path(__file__).resolve().parent.parent


@pytest.fixture(scope="session")
def datos():
    return DT.cargar()


@pytest.fixture(scope="session")
def modelo():
    return S.Modelo()


@pytest.fixture(scope="session")
def resultados():
    return pd.read_csv(RAIZ / "resultados" / "resultados_por_pedido.csv", sep=";", encoding="utf-8-sig")


# 1–6 · datos
def test_01_importa_16198_pedidos(datos):
    assert datos["lineas"].pedido_id.nunique() == 16198


def test_02_integridad_75882_lineas(datos):
    L = datos["lineas"]
    assert len(L) == 75882 and L.linea_id.is_unique
    assert (L[datos["lineas_original"].columns].astype(str).values == datos["lineas_original"].values).all()


def test_03_correspondencia_1800_sku(datos):
    A = datos["articulos"]
    assert len(A) == 1800 and A.sku.is_unique
    assert set(datos["lineas"].sku) <= set(A.sku)


def test_04_correspondencia_720_ubicaciones(datos):
    Co = datos["correspondencia"]
    huecos = G.huecos()
    assert len(Co) == 720 and Co.ubicacion_geometrica.isin(list(huecos)).all()


def test_05_sin_duplicados_mapeo(datos):
    Co = datos["correspondencia"]
    assert Co.ubicacion_sintetica.is_unique and Co.ubicacion_geometrica.is_unique


def test_06_coherencia_fechas(datos):
    L = datos["lineas"]
    t = pd.to_datetime
    assert ((t(L.fecha_hora_pedido) <= t(L.inicio_preparacion)) & (t(L.inicio_preparacion) <= t(L.fin_preparacion))
            & (t(L.fin_preparacion) <= t(L.fecha_hora_albaran))).all()
    assert L.fecha_pedido.min() >= "2026-07-01" and L.fecha_pedido.max() <= "2026-10-31"


def test_validaciones_globales_todas_ok():
    assert all(v["ok"] for v in DT.validar())


# 7–12 · grafo y algoritmos
def test_07_conectividad_puntos_recogida(modelo):
    assert len(modelo.alcanzables) == 221


def test_grafo_reproduce_distancias_html(modelo):
    """215 de 221 módulos reproducen exactamente distOrigin del HTML; los 6 restantes difieren 0,29 m."""
    dif = {b: modelo.D["EXP"][b] - x["distOrigin"] for b, x in modelo.modulos.items()}
    exactos = [b for b, v in dif.items() if abs(v) < 1e-5]
    assert len(exactos) == 215
    assert all(abs(v) < 0.3 for v in dif.values())


def test_08_astar_igual_dijkstra(modelo):
    rnd = random.Random(C.SEMILLA)
    cel = list(modelo.celda.values())
    for _ in range(200):
        a, b = rnd.choice(cel), rnd.choice(cel)
        ca, _, _ = AL.astar(modelo.grafo, a, b)
        cd, _ = AL.dijkstra(modelo.grafo, a, b)
        assert abs(ca - cd) < 1e-9


def test_heuristica_octil_admisible(modelo):
    rnd = random.Random(1)
    libres = list(modelo.grafo.libres)
    for _ in range(50):
        a, b = rnd.choice(libres), rnd.choice(libres)
        d = AL.dijkstra_desde(modelo.grafo, a).get(b)
        if d is not None:
            assert heuristica_octil(a, b) <= d + 1e-9


def test_astar_coincide_con_networkx(modelo):
    import networkx as nx
    g = modelo.grafo.a_networkx()
    rnd = random.Random(7)
    cel = list(modelo.celda.values())
    for _ in range(30):
        a, b = rnd.choice(cel), rnd.choice(cel)
        assert abs(nx.dijkstra_path_length(g, a, b) - AL.astar(modelo.grafo, a, b)[0]) < 1e-9


def _muestra(resultados, n=300):
    return resultados.sample(n, random_state=C.SEMILLA)


def test_09_10_11_inicio_fin_paradas_aristas(modelo, resultados):
    for r in _muestra(resultados).itertuples():
        seq = r.secuencia_B.split("|")
        cam, total = modelo.camino_completo(seq)
        assert cam[0] == modelo.celda[S.EXP] and cam[-1] == modelo.celda[S.EXP]          # 9
        visit = set(cam)
        assert all(modelo.celda[m] in visit for m in seq)                                 # 10
        assert all(c in modelo.grafo.libres for c in cam)                                 # 11 obstáculos
        assert all(modelo.grafo.tiene_arista(a, b) for a, b in zip(cam, cam[1:]))         # 11 aristas
        assert abs(round(total, 2) - round(r.B_m, 2)) < 0.01


def test_no_repite_ubicacion_compartida(resultados):
    for s in resultados.secuencia_B:
        seq = s.split("|")
        assert len(seq) == len(set(seq))


def test_12_2opt_no_empeora(resultados):
    assert (resultados.B_m <= resultados.NN_m + 1e-6).all()


def test_2opt_unitario():
    D = {"O": {"O": 0, "a": 1, "b": 5, "c": 1}, "a": {"O": 1, "a": 0, "b": 1, "c": 5},
         "b": {"O": 5, "a": 1, "b": 0, "c": 1}, "c": {"O": 1, "a": 5, "b": 1, "c": 0}}
    seq = ["a", "c", "b"]
    mejor = AL.dos_opt(seq, D, "O")
    assert AL.longitud(mejor, D, "O") <= AL.longitud(seq, D, "O")
    assert AL.longitud(mejor, D, "O") == 4


# 13 · ABC
def test_13_abc_correcto():
    f = {"s1": 50, "s2": 30, "s3": 10, "s4": 6, "s5": 4, "s6": 0}
    cl, orden = ABC.clasificar(f, list(f))
    assert orden[:2] == ["s1", "s2"]
    assert cl == {"s1": "A", "s2": "A", "s3": "B", "s4": "B", "s5": "C", "s6": "C"}


def test_abc_historico_proporciones(datos):
    L = datos["lineas"]
    f = ABC.frecuencias(L)
    cl, _ = ABC.clasificar(f, sorted(datos["articulos"].sku))
    lin_A = sum(v for s, v in f.items() if cl[s] == "A")
    assert 0.80 <= lin_A / len(L) < 0.80 + max(f.values()) / len(L) + 1e-9


def test_slotting_C_respeta_capacidad_y_unicidad():
    sal = pd.read_csv(RAIZ / "resultados" / "slotting_C.csv", sep=";", encoding="utf-8-sig")
    ini = sal.groupby("ubicacion_inicial").size().sort_index()
    nue = sal.groupby("ubicacion_propuesta_C").size().reindex(ini.index, fill_value=0)
    assert (nue <= ini).all() and sal.sku.is_unique and len(sal) == 1800


# 14 · KPI
def test_14_kpi_resumen_coherente(resultados):
    res = json.load(open(RAIZ / "resultados" / "resumen_escenarios.json", encoding="utf-8"))
    assert res["pedidos"] == len(resultados) == 16198
    assert abs(res["B"]["metros_totales"] - resultados.B_m.sum()) < 0.01
    assert abs(res["B"]["metros_por_linea"] - resultados.B_m.sum() / resultados.lineas.sum()) < 1e-3
    sub = resultados[resultados.ruta_reparto == "R1"]
    assert sub.lineas.sum() < resultados.lineas.sum()   # el filtro cambia la base de cálculo


# 15 · separación de experimentos
def test_15_experimento_160_independiente(datos, resultados):
    e = datos["experimento_160"]
    assert len(e) == 160 and e.lineas.sum() == 911
    assert round(100 * (1 - e.escenario_B_m.sum() / e.escenario_A_m.sum()), 1) == 4.1
    assert round(100 * (1 - e.escenario_C_m.sum() / e.escenario_A_m.sum()), 1) == 17.8
    res = json.load(open(RAIZ / "resultados" / "resumen_escenarios.json", encoding="utf-8"))
    assert res["B"]["reduccion_vs_A_pct"] != 4.1 and res["C"]["reduccion_vs_A_pct"] != 17.8


# 16 · reproducibilidad
def test_16_reproducible_semilla(datos):
    import numpy as np  # noqa: F401
    corr = datos["correspondencia"]
    assert C.SEMILLA == 20261126
    assert (corr.metodo_asignacion == "ASIGNACION_ALEATORIA_REPRODUCIBLE").all()
    m1, m2 = S.Modelo(), S.Modelo()
    assert m1.D == m2.D


def test_16b_originales_intactos():
    aud = json.load(open(RAIZ / "resultados" / "auditoria.json", encoding="utf-8"))
    sums = dict(l.split()[::-1] for l in open(RAIZ / "data_original" / "SHA256SUMS.txt"))
    for nombre, h in aud["sha256_originales"].items():
        assert sums[f"data_original/{nombre}"] == h


# 17 · invalidación de rutas al modificar el mapa
def test_17_invalidacion_al_modificar_mapa(modelo):
    libres = set(modelo.grafo.libres)
    g2 = Grafo(libres, version="mapa-v1.0-rec1+bloqueo")
    a, b = modelo.celda["EXP"], modelo.celda["F-09"]
    d1, cam, _ = AL.astar(modelo.grafo, a, b)
    corte = cam[len(cam) // 2]
    z = corte // C.ANCHO_CELDAS
    g2.libres -= {z * C.ANCHO_CELDAS + x for x in range(C.ANCHO_CELDAS)} - {a, b}
    g2._vec.clear()
    d2, cam2, _ = AL.astar(g2, a, b)
    assert g2.version != modelo.grafo.version
    assert d2 > d1 or d2 == float("inf")
    assert corte not in cam2


def test_paridad_js():
    r = subprocess.run(["node", str(RAIZ / "tests" / "paridad_js.js")], capture_output=True, text=True, timeout=600)
    assert r.returncode == 0, r.stdout + r.stderr
    assert "PARIDAD JS-PYTHON: OK" in r.stdout
