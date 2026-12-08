"""Adaptador FastAPI opcional (mismos servicios que servidor.py).

NO se ha ejecutado en el entorno de desarrollo porque FastAPI no estaba instalado.
Instalación: pip install fastapi uvicorn   ·   Ejecución: uvicorn api_fastapi:app --reload
"""
import json
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles

from motor import servicio

RAIZ = Path(__file__).resolve().parent
app = FastAPI(title="DARLIM WMS 3D · motor académico", version="1.0")


@app.get("/api/validacion")
def validacion():
    return servicio.validacion()


@app.get("/api/resumen")
def resumen():
    return json.load(open(RAIZ / "resultados" / "resumen_escenarios.json", encoding="utf-8"))


@app.get("/api/pedidos/{pedido_id}/ruta")
def ruta(pedido_id: str, escenario: str = "B"):
    try:
        return servicio.ruta_pedido(pedido_id, escenario)
    except KeyError:
        raise HTTPException(404, f"Pedido {pedido_id} no encontrado")


app.mount("/", StaticFiles(directory=RAIZ / "app" / "dist", html=True), name="app")
