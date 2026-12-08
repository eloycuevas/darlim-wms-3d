/* DARLIM WMS 3D · Capa de dominio: pedido → SKU → UB-SIM → hueco geométrico → módulo → punto de acceso → nodo.
 * Replica motor/simulacion.py (paradas_de, ruta_referencia, ruta_optimizada).
 */
(function (root) {
  'use strict';
  const E = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : root.DarlimEngine;
  const EXP = 'EXP';

  class Modelo {
    constructor(data) {
      const t0 = now();
      this.data = data; const g = data.geo;
      this.grafo = new E.Grafo(g.grid, g.W, g.H, g.res, data.meta.version_grafo);
      this.bays = g.bays.map(b => ({ id: b[0], rack: b[1], index: b[2], zone: b[3], x: b[4], z: b[5], cell: b[6], distHTML: b[7] }));
      this.bayIdx = Object.fromEntries(this.bays.map((b, i) => [b.id, i]));
      this.celdas = Object.fromEntries(this.bays.map(b => [b.id, b.cell])); this.celdas[EXP] = g.originCell;
      this.D = E.matriz(this.grafo, this.celdas);
      this.tMatriz = now() - t0;
      this.ordenFila = Object.fromEntries(data.meta.orden_filas.map((f, i) => [f, i]));
      this.version = data.meta.version_grafo;
      this.invalidado = false;
    }
    /** Ubicación (índice en ubic) de un SKU según el layout. */
    paradas(orderIdx, layout) {
      const P = this.data.ped, Ln = this.data.lin, U = this.data.ubic;
      const l0 = P.l0[orderIdx], n = P.n[orderIdx], filas = [], porModulo = {}, exc = [];
      for (let k = l0; k < l0 + n; k++) {
        const s = Ln.sku[k], u = layout[s];
        if (u == null || u < 0) { exc.push(k); continue; }
        const b = this.bays[U.bay[u]];
        if (!isFinite(this.D[EXP][b.id])) { exc.push(k); continue; }
        filas.push({ key: [this.ordenFila[b.rack], b.index, U.nivel[u]], mod: b.id, linea: k, u });
        (porModulo[b.id] = porModulo[b.id] || []).push({ linea: k, sku: s, u });
      }
      filas.sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.key[2] - b.key[2] || cmpStr(a.mod, b.mod));
      const lista = filas.map(f => f.mod);
      return { paradas: [...new Set(lista)].sort(cmpStr), lista, porModulo, exc };
    }
    rutaA(orderIdx, layout) { const p = this.paradas(orderIdx, layout); return { ...E.rutaReferencia(p.lista, this.D, EXP), p }; }
    rutaB(orderIdx, layout) { const p = this.paradas(orderIdx, layout); return { ...E.rutaOptimizada(p.paradas, this.D, EXP), p }; }
    camino(seq) { return E.caminoCompleto(this.grafo, seq, this.celdas, EXP); }
    validar(cam, seq, paradas) { return E.validarCamino(this.grafo, cam, seq, this.celdas, EXP, paradas); }
    layout(nombre, mes) {
      const S = this.data.sku;
      if (nombre === 'C') return S.locC; if (nombre === 'D') return S.locD[mes] || S.loc0; return S.loc0;
    }
  }
  function cmpStr(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
  function now() { return (typeof performance !== 'undefined' ? performance.now() : Date.now()); }

  const API = { Modelo, EXP };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DarlimModelo = API;
})(typeof self !== 'undefined' ? self : this);
