/* DARLIM WMS 3D · Motor de rutas (adaptador local en navegador)
 * Réplica exacta del motor Python (motor/grafo.py, motor/algoritmos.py):
 *  - rejilla 0,5 m, 8 conexiones sin corte de esquinas, pesos 0,5 / 0,5·√2 m
 *  - Dijkstra (referencia), A* con heurística octil (admisible)
 *  - vecino más cercano + 2-opt (primera mejora), depósito EXP fijo
 * La interfaz NO contiene lógica de optimización: solo llama a estas funciones.
 */
(function (root) {
  'use strict';
  const SQ2 = Math.SQRT2;

  class MinHeap {
    constructor() { this.k = []; this.v = []; }
    get size() { return this.k.length; }
    push(key, val) {
      const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
      while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
      k[i] = key; v[i] = val;
    }
    pop() {
      const k = this.k, v = this.v, topV = v[0], topK = k[0];
      const lk = k.pop(), lv = v.pop(); const n = k.length;
      if (n > 0) {
        let i = 0;
        while (true) {
          let l = 2 * i + 1; if (l >= n) break; const r = l + 1;
          if (r < n && k[r] < k[l]) l = r;
          if (k[l] >= lk) break;
          k[i] = k[l]; v[i] = v[l]; i = l;
        }
        k[i] = lk; v[i] = lv;
      }
      this.lastKey = topK; return topV;
    }
  }

  class Grafo {
    constructor(gridStr, W, H, res, version) {
      this.W = W; this.H = H; this.R = res; this.D = res * SQ2; this.version = version;
      this.free = new Uint8Array(W * H);
      for (let i = 0; i < gridStr.length; i++) this.free[i] = gridStr.charCodeAt(i) === 49 ? 1 : 0;
      this._build();
    }
    _build() {
      const W = this.W, H = this.H, F = this.free, N = W * H;
      this.nb = new Int32Array(N * 8).fill(-1); this.nw = new Float64Array(N * 8);
      let edges = 0, nodes = 0;
      for (let c = 0; c < N; c++) {
        if (!F[c]) continue; nodes++;
        const cx = c % W, cz = (c / W) | 0; let k = 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const nx = cx + dx, nz = cz + dz;
          if (nx < 0 || nx >= W || nz < 0 || nz >= H) continue;
          const n = nz * W + nx; if (!F[n]) continue;
          if (dx && dz && (!F[cz * W + nx] || !F[nz * W + cx])) continue;
          this.nb[c * 8 + k] = n; this.nw[c * 8 + k] = (dx && dz) ? this.D : this.R; k++; edges++;
        }
      }
      this.nodes = nodes; this.edges = edges / 2;
    }
    hasEdge(a, b) { for (let k = 0; k < 8; k++) if (this.nb[a * 8 + k] === b) return true; return false; }
    edgeW(a, b) { for (let k = 0; k < 8; k++) if (this.nb[a * 8 + k] === b) return this.nw[a * 8 + k]; return null; }
    octile(a, b) {
      const W = this.W, dx = Math.abs(a % W - b % W), dz = Math.abs(((a / W) | 0) - ((b / W) | 0));
      return this.R * (Math.max(dx, dz) - Math.min(dx, dz)) + this.D * Math.min(dx, dz);
    }
    dijkstraFrom(src) {
      const N = this.W * this.H, dist = new Float64Array(N).fill(Infinity); dist[src] = 0;
      const h = new MinHeap(); h.push(0, src);
      while (h.size) {
        const c = h.pop(), d = h.lastKey; if (d > dist[c]) continue;
        for (let k = 0; k < 8; k++) {
          const n = this.nb[c * 8 + k]; if (n < 0) break;
          const nd = d + this.nw[c * 8 + k];
          if (nd < dist[n] - 1e-12) { dist[n] = nd; h.push(nd, n); }
        }
      }
      return dist;
    }
    dijkstra(a, b) {
      const N = this.W * this.H, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1);
      dist[a] = 0; const h = new MinHeap(); h.push(0, a); let exp = 0;
      while (h.size) {
        const c = h.pop(), d = h.lastKey; if (c === b) break; if (d > dist[c]) continue; exp++;
        for (let k = 0; k < 8; k++) {
          const n = this.nb[c * 8 + k]; if (n < 0) break;
          const nd = d + this.nw[c * 8 + k];
          if (nd < dist[n] - 1e-12) { dist[n] = nd; prev[n] = c; h.push(nd, n); }
        }
      }
      return { cost: dist[b], path: rebuild(prev, a, b), expanded: exp };
    }
    astar(a, b) {
      const N = this.W * this.H, g = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1);
      const closed = new Uint8Array(N); g[a] = 0; const h = new MinHeap(); h.push(this.octile(a, b), a); let exp = 0;
      while (h.size) {
        const c = h.pop(); if (closed[c]) continue;
        if (c === b) return { cost: g[b], path: rebuild(prev, a, b), expanded: exp };
        closed[c] = 1; exp++;
        for (let k = 0; k < 8; k++) {
          const n = this.nb[c * 8 + k]; if (n < 0) break;
          const ng = g[c] + this.nw[c * 8 + k];
          if (ng < g[n] - 1e-12) { g[n] = ng; prev[n] = c; h.push(ng + this.octile(n, b), n); }
        }
      }
      return { cost: Infinity, path: [], expanded: exp };
    }
  }
  function rebuild(prev, a, b) { if (a === b) return [a]; if (prev[b] < 0) return []; const p = [b]; while (p[p.length - 1] !== a) p.push(prev[p[p.length - 1]]); return p.reverse(); }

  const r6 = x => Math.round(x * 1e6) / 1e6;

  /** Matriz de distancias entre EXP y los puntos de acceso de los módulos. */
  function matriz(grafo, puntos /* {id: cell} */) {
    const ids = Object.keys(puntos), D = {};
    for (const p of ids) {
      const dist = grafo.dijkstraFrom(puntos[p]); D[p] = {};
      for (const q of ids) { const v = dist[puntos[q]]; D[p][q] = isFinite(v) ? r6(v) : Infinity; }
    }
    return D;
  }
  function longitud(seq, D, o) {
    if (!seq.length) return 0;
    let t = D[o][seq[0]] + D[seq[seq.length - 1]][o];
    for (let i = 0; i < seq.length - 1; i++) t += D[seq[i]][seq[i + 1]];
    return t;
  }
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  function vecinoMasCercano(paradas, D, o) {
    const pend = [...new Set(paradas)]; const seq = []; let act = o;
    while (pend.length) {
      let bi = 0;
      for (let i = 1; i < pend.length; i++) {
        const a = D[act][pend[i]], b = D[act][pend[bi]];
        if (a < b || (a === b && cmp(pend[i], pend[bi]) < 0)) bi = i;
      }
      act = pend.splice(bi, 1)[0]; seq.push(act);
    }
    return seq;
  }
  function dosOpt(seq, D, o, maxIter = 1000) {
    const r = [o, ...seq, o], n = r.length; let mejora = true, it = 0;
    while (mejora && it < maxIter) {
      mejora = false; it++;
      for (let i = 1; i < n - 2; i++) for (let j = i + 1; j < n - 1; j++) {
        const a = r[i - 1], b = r[i], c = r[j], d = r[j + 1];
        if (D[a][c] + D[b][d] - D[a][b] - D[c][d] < -1e-9) {
          const seg = r.slice(i, j + 1).reverse(); for (let k = 0; k < seg.length; k++) r[i + k] = seg[k]; mejora = true;
        }
      }
    }
    return r.slice(1, -1);
  }
  function rutaOptimizada(paradas, D, o) {
    const ini = vecinoMasCercano([...new Set(paradas)].sort(cmp), D, o);
    const l0 = longitud(ini, D, o); const seq = dosOpt(ini, D, o);
    return { seq, len: longitud(seq, D, o), lenNN: l0, iniSeq: ini };
  }
  function rutaReferencia(listaOrdenada, D, o) { const seq = [...new Set(listaOrdenada)]; return { seq, len: longitud(seq, D, o) }; }
  /** Camino celda a celda O → paradas → O con A* (para dibujo y animación). */
  function caminoCompleto(grafo, seq, celdas, o, metodo = 'astar') {
    const pts = [o, ...seq, o]; const cells = [celdas[o]], tramos = []; let total = 0, exp = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const r = metodo === 'astar' ? grafo.astar(celdas[pts[i]], celdas[pts[i + 1]]) : grafo.dijkstra(celdas[pts[i]], celdas[pts[i + 1]]);
      total += r.cost; exp += r.expanded; tramos.push({ de: pts[i], a: pts[i + 1], inicio: cells.length - 1, coste: r.cost });
      for (let k = 1; k < r.path.length; k++) cells.push(r.path[k]);
    }
    return { cells, total, tramos, expandidos: exp };
  }
  /** Validación de un recorrido: inicio/fin en EXP, aristas existentes, celdas transitables, todas las paradas. */
  function validarCamino(grafo, cam, seq, celdas, o, paradas) {
    const c = cam.cells; const errs = [];
    if (c[0] !== celdas[o]) errs.push('No empieza en expedición');
    if (c[c.length - 1] !== celdas[o]) errs.push('No termina en expedición');
    for (let i = 0; i < c.length; i++) if (!grafo.free[c[i]]) { errs.push('Celda no transitable ' + c[i]); break; }
    for (let i = 0; i < c.length - 1; i++) if (!grafo.hasEdge(c[i], c[i + 1])) { errs.push('Arista inexistente ' + c[i] + '→' + c[i + 1]); break; }
    const set = new Set(c); for (const p of new Set(paradas)) if (!set.has(celdas[p])) errs.push('Parada no visitada ' + p);
    if (new Set(seq).size !== new Set(paradas).size) errs.push('Secuencia incompleta');
    return { ok: errs.length === 0, errores: errs };
  }

  const API = { Grafo, MinHeap, matriz, longitud, vecinoMasCercano, dosOpt, rutaOptimizada, rutaReferencia, caminoCompleto, validarCamino, r6 };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DarlimEngine = API;
})(typeof self !== 'undefined' ? self : this);
