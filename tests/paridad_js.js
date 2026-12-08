// Prueba de paridad: el adaptador JS del navegador reproduce exactamente las distancias del motor Python
// para los 16.198 pedidos en los escenarios A, B, C y D, y valida recorridos celda a celda en una muestra.
// Uso: node tests/paridad_js.js
const fs = require('fs');
const path = require('path');
const { Modelo, EXP } = require('../app/src/modelo.js');
const E = require('../app/src/engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'app', 'data', 'app_data.json'), 'utf8'));
let fallos = 0; const ok = (c, m) => { if (!c) { fallos++; console.log('FALLO:', m); } };
const t0 = Date.now();
const M = new Modelo(data);
console.log(`grafo nodos=${M.grafo.nodes} aristas=${M.grafo.edges} matriz=${M.tMatriz.toFixed(0)} ms`);
ok(M.grafo.nodes === data.auditoria.grafo.nodos, 'nº nodos');
ok(M.grafo.edges === data.auditoria.grafo.aristas, 'nº aristas');
const N = data.ped.id.length; const meses = data.meta.meses;
const mesDe = i => { const d = new Date(Date.UTC(2026, 6, 1) + data.ped.tPed[i] * 60000); return d.toISOString().slice(0, 7); };
let maxDiff = 0, nCmp = 0, b2opt = 0;
for (let i = 0; i < N; i++) {
  const A = M.rutaA(i, M.layout('A')), B = M.rutaB(i, M.layout('A'));
  const Cc = M.rutaB(i, M.layout('C')), Dd = M.rutaB(i, M.layout('D', mesDe(i)));
  const pares = [[A.len, data.res.A[i]], [B.len, data.res.B[i]], [Cc.len, data.res.C[i]], [Dd.len, data.res.D[i]]];
  for (const [js, py] of pares) { const d = Math.abs(Math.round(js * 100) - py); maxDiff = Math.max(maxDiff, d); nCmp++; if (d > 0) ok(false, `pedido ${i} js=${js} py=${py / 100}`); }
  if (B.len > B.lenNN + 1e-9) b2opt++;
  ok(B.p.paradas.length === data.resParadas[i], `paradas ${i}`);
  if (fallos > 20) break;
}
ok(b2opt === 0, '2-opt empeora NN en ' + b2opt);
// muestra de caminos celda a celda: A* = suma de la matriz y validación del recorrido
let caminos = 0;
for (let i = 0; i < N; i += 37) {
  const B = M.rutaB(i, M.layout('A')); const cam = M.camino(B.seq);
  ok(Math.abs(E.r6(cam.total) - B.len) < 1e-4, `A* camino ≠ matriz en pedido ${i}: ${cam.total} vs ${B.len}`);
  const v = M.validar(cam, B.seq, B.p.paradas); ok(v.ok, `validación ${i}: ${v.errores}`); caminos++;
}
// A* vs Dijkstra en pares aleatorios reproducibles
let seed = 20261126; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const ids = Object.keys(M.celdas); let pares = 0;
for (let k = 0; k < 300; k++) {
  const a = M.celdas[ids[Math.floor(rnd() * ids.length)]], b = M.celdas[ids[Math.floor(rnd() * ids.length)]];
  const x = M.grafo.astar(a, b), y = M.grafo.dijkstra(a, b); ok(Math.abs(x.cost - y.cost) < 1e-9, `A*≠Dijkstra ${a}-${b}`); pares++;
}
console.log(`comparaciones distancia=${nCmp} difMax(cm)=${maxDiff} · caminos validados=${caminos} · pares A*/Dijkstra=${pares} · ${(Date.now() - t0) / 1000}s`);
console.log(fallos === 0 ? 'PARIDAD JS-PYTHON: OK' : `PARIDAD JS-PYTHON: ${fallos} FALLOS`);
process.exit(fallos ? 1 : 0);
