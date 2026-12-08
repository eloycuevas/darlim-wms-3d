"""Ejecuta la simulación completa y exporta resultados persistentes y el paquete de datos de la app.

Uso:  python -m motor.exportar
Salidas: resultados/resultados_por_pedido.csv, resultados/resumen_escenarios.json,
         resultados/slotting_C.csv, resultados/slotting_D.csv, resultados/auditoria.json,
         app/data/app_data.json
"""
import hashlib
import json
import platform
import time
from datetime import datetime

import pandas as pd

from . import abc_rotacion as ABC
from . import config as C
from . import datos as DT
from . import geometria as G
from . import simulacion as S

BASE = datetime(2026, 7, 1)


def _min(ts):
    return int((datetime.fromisoformat(ts) - BASE).total_seconds() // 60)


def _sha(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def main():
    t0 = time.time()
    C.DIR_RESULTADOS.mkdir(exist_ok=True)
    val = DT.validar()
    modelo = S.Modelo()
    out = S.ejecutar(modelo, progreso=lambda k: print(f"  pedidos procesados: {k}"))
    res = out["resultados"]
    resu = S.resumen(res, out["tiempos_s"])
    resu["reubicaciones_D"] = out["reubicaciones_D"]
    resu["minutos_por_reubicacion_supuesto"] = C.MINUTOS_POR_REUBICACION
    resu["por_mes"] = res.groupby("mes")[["A_m", "B_m", "C_m", "D_m", "lineas"]].sum().round(2).reset_index().to_dict("records")
    tam = res.assign(t=res.lineas.clip(upper=12)).groupby("t")[["A_m", "B_m", "C_m", "D_m"]].mean().round(3)
    resu["por_tamano"] = tam.reset_index().to_dict("records")
    resu["generado"] = datetime.now().isoformat(timespec="seconds")
    resu["version_grafo"] = C.VERSION_GRAFO
    resu["semilla_mapeo"] = C.SEMILLA
    resu["entorno"] = {"python": platform.python_version(), "pandas": pd.__version__}

    res.to_csv(C.DIR_RESULTADOS / "resultados_por_pedido.csv", sep=";", index=False, encoding="utf-8-sig")
    json.dump(resu, open(C.DIR_RESULTADOS / "resumen_escenarios.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    d = DT.cargar()
    L, Co, art = d["lineas"], d["correspondencia"], d["articulos"]
    skus = sorted(art.sku)
    sk_i = {s: i for i, s in enumerate(skus)}
    ubs = list(Co.ubicacion_sintetica)
    ub_i = {u: i for i, u in enumerate(ubs)}
    meses = out["meses"]
    pd.DataFrame({"sku": skus, "clase_ABC_historico": [out["clase_total"][s] for s in skus],
                  "lineas_historico": [out["frec_total"].get(s, 0) for s in skus],
                  "ubicacion_inicial": [out["asigC"] and dict(zip(art.sku, art.ubicacion_picking_original))[s] for s in skus],
                  "ubicacion_propuesta_C": [out["asigC"][s] for s in skus],
                  "estado_propuesta": "Simulada — pendiente de validación"}).to_csv(
        C.DIR_RESULTADOS / "slotting_C.csv", sep=";", index=False, encoding="utf-8-sig")
    pd.DataFrame({"sku": skus, **{f"ubicacion_{m}": [out["asigD"][m][s] for s in skus] for m in meses}}).to_csv(
        C.DIR_RESULTADOS / "slotting_D.csv", sep=";", index=False, encoding="utf-8-sig")

    # ---------------- paquete compacto para la aplicación ----------------
    geo = G.cargar_geometria()
    libres = modelo.grafo.libres
    grid = "".join("1" if c in libres else "0" for c in range(C.ANCHO_CELDAS * C.ALTO_CELDAS))
    bays = list(geo["bays"])
    bay_i = {b["id"]: i for i, b in enumerate(bays)}
    dev = [{"modulo": b["id"], "dist_html": round(b["distOrigin"], 3), "dist_grafo": round(modelo.D["EXP"][b["id"]], 3)}
           for b in bays if abs(modelo.D["EXP"][b["id"]] - b["distOrigin"]) > 1e-6]
    auditoria = {
        "validaciones": val,
        "grafo": {"version": C.VERSION_GRAFO, "nodos": len(libres), "aristas": modelo.grafo.num_aristas(),
                  "html_nodos": geo["graph"]["nodes"], "html_aristas": geo["graph"]["edges"],
                  "modulos_alcanzables": len(modelo.alcanzables), "modulos": len(bays),
                  "coinciden_distancia_html": len(bays) - len(dev), "desviaciones": dev,
                  "resolucion_m": C.RESOLUCION_M, "margen_estanteria_m": C.MARGEN_ESTANTERIA_M,
                  "zonas_no_transitables": list(C.ZONAS_NO_TRANSITABLES), "muros": list(C.MUROS),
                  "t_matriz_s": round(modelo.t_matriz, 3)},
        "sha256_originales": {p.name: _sha(p) for p in sorted(C.DIR_DATOS.iterdir()) if p.suffix in (".csv", ".json", ".xlsx")},
    }
    json.dump(auditoria, open(C.DIR_RESULTADOS / "auditoria.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    estado_cod = {"COMPLETA": 0, "PARCIAL": 1, "PENDIENTE": 2}
    L = L.sort_values(["pedido_id", "linea_id"]).reset_index(drop=True)
    g = L.groupby("pedido_id", sort=True)
    first = g.head(1).set_index("pedido_id")
    res = res.set_index("pedido_id").loc[first.index]
    cnt = g.size().loc[first.index]
    start = cnt.cumsum() - cnt
    app = {
        "meta": {"generado": resu["generado"], "version_grafo": C.VERSION_GRAFO, "version_mapa_fuente": C.VERSION_MAPA_FUENTE,
                 "semilla": C.SEMILLA, "base_minutos": "2026-07-01T00:00", "umbral_A": C.UMBRAL_A, "umbral_B": C.UMBRAL_B,
                 "orden_filas": C.ORDEN_FILAS, "meses": meses},
        "geo": {"res": C.RESOLUCION_M, "off": C.ORIGEN_REJILLA_M, "W": C.ANCHO_CELDAS, "H": C.ALTO_CELDAS, "grid": grid,
                "originCell": geo["graph"]["originCell"], "origin": geo["origin"], "racks": geo["racks"], "zones": geo["zones"],
                "obstacles": G.obstaculos(),
                "bays": [[b["id"], b["rack"], b["index"], b["zone"] or "", round(b["access"]["x"], 3), round(b["access"]["z"], 3),
                          b["cell"], round(b["distOrigin"], 4)] for b in bays]},
        "ubic": {"id": ubs, "geo": list(Co.ubicacion_geometrica), "bay": [bay_i[m] for m in Co.modulo],
                 "nivel": [int(x) for x in Co.nivel_html_1_5], "nivelOp": [int(x) for x in Co.nivel_operativo_sup_0_4]},
        "sku": {"id": skus, "loc0": [ub_i[dict(zip(art.sku, art.ubicacion_picking_original))[s]] for s in skus],
                "locC": [ub_i[out["asigC"][s]] for s in skus],
                "locD": {m: [ub_i[out["asigD"][m][s]] for s in skus] for m in meses}},
        "ped": {"id": [int(p.split("-")[-1]) for p in first.index],
                "tPed": [_min(x) for x in first.fecha_hora_pedido], "tIni": [_min(x) for x in first.inicio_preparacion],
                "tFin": [_min(x) for x in first.fin_preparacion], "tAlb": [_min(x) for x in first.fecha_hora_albaran],
                "ruta": [int(x[1:]) for x in first.ruta_reparto], "prio": [1 if x == "URGENTE" else 0 for x in first.prioridad],
                "obj": [1 if x == "13:00" else 0 for x in first.hora_objetivo_salida],
                "espera": [int(x) for x in first.dias_espera_preparacion],
                "cli": [int(x.split("-")[-1]) for x in first.cliente_id], "cp": [int(x) for x in first.codigo_postal],
                "l0": [int(x) for x in start], "n": [int(x) for x in cnt]},
        "lin": {"sku": [sk_i[s] for s in L.sku], "ped": [int(x) for x in L.unidades_pedidas],
                "serv": [int(x) for x in L.unidades_servidas], "est": [estado_cod[x] for x in L.estado_linea]},
        "res": {k: [int(round(v * 100)) for v in res[f"{k}_m"]] for k in ("A", "B", "C", "D")},
        "resParadas": [int(x) for x in res.paradas],
        "resumen": resu,
        "auditoria": auditoria,
        "exp160": d["experimento_160"].to_dict("list"),
    }
    (C.RAIZ / "app" / "data").mkdir(parents=True, exist_ok=True)
    with open(C.RAIZ / "app" / "data" / "app_data.json", "w", encoding="utf-8") as f:
        json.dump(app, f, ensure_ascii=False, separators=(",", ":"))
    print(f"Hecho en {time.time() - t0:.1f} s · reducción B {resu['B']['reduccion_vs_A_pct']} % · C {resu['C']['reduccion_vs_A_pct']} %")


if __name__ == "__main__":
    main()
