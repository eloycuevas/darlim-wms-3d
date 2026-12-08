"""Importación y validación de los datos del paquete Darlim_Mapeo_Ubicaciones_Geometricas_v1.

Los ficheros originales se leen en modo solo lectura; nunca se modifican.
"""
from functools import lru_cache

import pandas as pd

from . import config as C


def _leer(nombre):
    return pd.read_csv(C.DIR_DATOS / nombre, sep=";", encoding="utf-8-sig", dtype=str, keep_default_na=False)


@lru_cache(maxsize=1)
def cargar():
    lineas = _leer("pedidos_lineas_con_ubicacion_geometrica.csv")
    for c in ("unidades_pedidas", "unidades_servidas", "dias_espera_preparacion", "nivel_operativo_sup_0_4"):
        lineas[c] = lineas[c].astype(int)
    for c in ("acceso_x_m", "acceso_z_m", "distancia_modelada_a_expedicion_m"):
        lineas[c] = lineas[c].astype(float)
    corr = _leer("correspondencia_ubicaciones.csv")
    for c in ("nivel_html_1_5", "nivel_operativo_sup_0_4"):
        corr[c] = corr[c].astype(int)
    for c in ("acceso_x_m", "acceso_z_m", "distancia_modelada_a_expedicion_m"):
        corr[c] = corr[c].astype(float)
    return {
        "lineas": lineas,
        "lineas_original": _leer("pedidos_lineas_sinteticos_2026_Jul_Oct_original.csv"),
        "articulos": _leer("maestro_articulos_con_geometria.csv"),
        "articulos_original": _leer("maestro_articulos_sintetico_original.csv"),
        "ubicaciones": _leer("maestro_ubicaciones_geometricas.csv"),
        "correspondencia": corr,
        "experimento_160": pd.read_csv(C.DIR_DATOS / "Resultados_simulacion_Darlim.csv"),
    }


def validar(datos=None):
    """Controles de integridad. Devuelve una lista de (control, ok, detalle)."""
    from . import geometria as G
    d = cargar() if datos is None else datos
    L, L0, A, A0, U, Co = (d[k] for k in ("lineas", "lineas_original", "articulos", "articulos_original",
                                          "ubicaciones", "correspondencia"))
    huecos = G.huecos()
    mods = G.modulos()
    res = []

    def chk(nombre, ok, det=""):
        res.append({"control": nombre, "ok": bool(ok), "detalle": str(det)})

    chk("Líneas = 75.882", len(L) == 75882, len(L))
    chk("Pedidos = 16.198", L.pedido_id.nunique() == 16198, L.pedido_id.nunique())
    chk("linea_id único", L.linea_id.is_unique)
    chk("Columnas originales sin alterar en el fichero enriquecido",
        (L[L0.columns].astype(str).values == L0.values).all())
    chk("Maestro: 1.800 SKU únicos", A.sku.is_unique and len(A) == 1800, len(A))
    chk("Maestro enriquecido = maestro original (SKU y UB-SIM)",
        (A.sku.values == A0.sku.values).all() and (A.ubicacion_picking_original.values == A0.ubicacion_picking.values).all())
    m = L.merge(A[["sku", "ubicacion_picking_original"]], on="sku", how="left")
    chk("Todas las líneas tienen SKU del maestro", m.ubicacion_picking_original.ne("").all() and m.ubicacion_picking_original.notna().all())
    chk("Ubicación de cada línea = ubicación del SKU en el maestro", (m.ubicacion_picking == m.ubicacion_picking_original).all())
    chk("Correspondencia: 720 UB-SIM únicas", Co.ubicacion_sintetica.is_unique and len(Co) == 720, len(Co))
    chk("Correspondencia: 720 huecos geométricos sin duplicados", Co.ubicacion_geometrica.is_unique)
    chk("Correspondencia = maestro de ubicaciones", set(Co.ubicacion_geometrica) == set(U.ubicacion_geometrica))
    mm = L.merge(Co[["ubicacion_sintetica", "ubicacion_geometrica"]], left_on="ubicacion_picking",
                 right_on="ubicacion_sintetica", how="left")
    chk("Ubicación geométrica de cada línea coherente con la correspondencia",
        (mm.ubicacion_geometrica_x == mm.ubicacion_geometrica_y).all())
    falt = [g for g in Co.ubicacion_geometrica if g not in huecos]
    chk("Todos los huecos existen en la geometría del HTML", not falt, falt[:5])
    bad = 0
    for r in Co.itertuples():
        h = huecos[r.ubicacion_geometrica]
        if h["bay"] != r.modulo or h["level"] != r.nivel_html_1_5 or abs(h["access"]["x"] - r.acceso_x_m) > 1e-3 \
                or abs(h["access"]["z"] - r.acceso_z_m) > 1e-3:
            bad += 1
    chk("Coordenadas de acceso y nivel coinciden con la geometría", bad == 0, bad)
    chk("Todos los módulos asignados existen", Co.modulo.isin(list(mods)).all())
    t = pd.to_datetime
    fp, ini, fin, alb = (t(L[c]) for c in ("fecha_hora_pedido", "inicio_preparacion", "fin_preparacion", "fecha_hora_albaran"))
    chk("Fechas: pedido ≤ inicio ≤ fin ≤ albarán", ((fp <= ini) & (ini <= fin) & (fin <= alb)).all())
    chk("Periodo 2026-07-01 a 2026-10-31", L.fecha_pedido.min() >= "2026-07-01" and L.fecha_pedido.max() <= "2026-10-31",
        f"{L.fecha_pedido.min()} → {L.fecha_pedido.max()}")
    chk("Unidades pedidas ≥ 1", (L.unidades_pedidas >= 1).all())
    chk("0 ≤ unidades servidas ≤ pedidas", ((L.unidades_servidas >= 0) & (L.unidades_servidas <= L.unidades_pedidas)).all())
    cab = ["fecha_hora_pedido", "cliente_id", "ruta_reparto", "prioridad", "hora_objetivo_salida"]
    chk("Cabecera de pedido constante en todas sus líneas", (L.groupby("pedido_id")[cab].nunique() <= 1).all().all())
    chk("Capacidad, peso y compatibilidad química: sin datos (se mostrará «No disponible»)",
        (U.capacidad_unidades == "").all() and (U.peso_max_kg == "").all() and (U.compatibilidad_quimica == "").all())
    return res
