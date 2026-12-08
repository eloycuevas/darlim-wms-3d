/* DARLIM WMS 3D · aplicación (interfaz). La lógica de rutas vive en engine.js/modelo.js. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const cssv = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '—' : x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (x, d = 1) => fmt(x, d) + ' %';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BASE = Date.UTC(2026, 6, 1);
  const dt = m => new Date(BASE + m * 60000);
  const fDate = m => { const d = dt(m); return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`; };
  const fTime = m => { const d = dt(m); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
  const iso = day => new Date(BASE + day * 86400000).toISOString().slice(0, 10);
  const dayOf = s => Math.round((Date.parse(s + 'T00:00:00Z') - BASE) / 86400000);
  const mesDe = m => dt(m).toISOString().slice(0, 7);
  const MESES = { '2026-07': 'Julio', '2026-08': 'Agosto', '2026-09': 'Septiembre', '2026-10': 'Octubre' };
  const ESTADOS = ['Completo', 'Parcial', 'Pendiente'];
  const pedCode = n => 'PED-SIM-' + String(n).padStart(6, '0');
  const cliCode = n => 'CLI-SIM-' + String(n).padStart(4, '0');
  const now = () => performance.now();
  function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2600); }

  // ------------------------------------------------------------------ iconos (trazos estilo Lucide, ISC)
  const P = {
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 16V9"/><path d="M12 16V5"/><path d="M17 16v-3"/>',
    tablet: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M12 18h.01"/>',
    list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>', pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    skip: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" x2="19" y1="5" y2="19"/>',
    max: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    present: '<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    arrow: '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>', scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  };
  const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

  // ------------------------------------------------------------------ estado
  const S = { view: 'centro', f: { d0: 0, d1: 121, ruta: '', prio: '', estado: '', zona: '', sku: '', clase: '', nmin: 1, nmax: 12 },
    sel: -1, selHueco: -1, colorMode: 'abc', abcWin: 'hist', ua: 0.80, ub: 0.95, layoutSel: 'A', anim: null, show: 'ambas',
    proposals: [], simLayout: null, log: [], incid: [], blocked: [], mapEdits: 0, opStep: 0, jobs: null, minReub: 6, vel: 1.0 };
  let D, M, M0, viewer = null, plan = null, threeOK = false;

  // ------------------------------------------------------------------ carga
  async function load() {
    const bar = $('#ldbar'), msg = $('#ldmsg');
    try {
      msg.textContent = 'Descargando datos (16.198 pedidos · 75.882 líneas)…'; bar.style.width = '20%';
      const r = await fetch('data/app_data.json'); if (!r.ok) throw new Error('HTTP ' + r.status);
      D = await r.json(); bar.style.width = '55%'; msg.textContent = 'Construyendo grafo y matriz de distancias…';
      await new Promise(r => setTimeout(r, 20));
      M = M0 = new DarlimModelo.Modelo(D); bar.style.width = '80%'; msg.textContent = 'Indexando pedidos, SKU y ubicaciones…';
      await new Promise(r => setTimeout(r, 20));
      derive(); bar.style.width = '100%';
      $('#loading').remove(); boot();
    } catch (e) { msg.innerHTML = `No se han podido cargar los datos: ${esc(e.message)}. Comprueba que <span class="mono">data/app_data.json</span> está junto a la página.`; bar.style.background = 'var(--red)'; }
  }

  // ------------------------------------------------------------------ índices derivados
  function derive() {
    const P_ = D.ped, L = D.lin, U = D.ubic, nP = P_.id.length, nL = L.sku.length;
    D.nP = nP; D.ordOf = new Int32Array(nL); D.day = new Int16Array(nP); D.estado = new Uint8Array(nP); D.mes = new Array(nP);
    D.idToIdx = new Map();
    for (let i = 0; i < nP; i++) {
      D.idToIdx.set(P_.id[i], i); D.day[i] = Math.floor(P_.tPed[i] / 1440); D.mes[i] = mesDe(P_.tPed[i]);
      let e = 0; for (let k = P_.l0[i]; k < P_.l0[i] + P_.n[i]; k++) { D.ordOf[k] = i; e = Math.max(e, L.est[k]); }
      D.estado[i] = e;
    }
    D.maxDay = D.day[nP - 1]; for (let i = 0; i < nP; i++) D.maxDay = Math.max(D.maxDay, D.day[i]);
    S.f.d1 = D.maxDay;
    // huecos (1.083) a partir de estanterías y módulos
    const racks = Object.fromEntries(D.geo.racks.map(r => [r.id, r]));
    const geoToUb = new Map(U.geo.map((g, i) => [g, i]));
    D.huecos = []; D.porModulo = {};
    M.bays.forEach((b, bi) => {
      const r = racks[b.rack], len = (r.axis === 'X' ? r.x1 - r.x0 : r.z1 - r.z0) / r.bays;
      const fx = r.axis === 'X' ? [r.x0 + b.index * len, r.x0 + (b.index + 1) * len, r.z0, r.z1] : [r.x0, r.x1, r.z0 + b.index * len, r.z0 + (b.index + 1) * len];
      for (let lv = 1; lv <= r.levels; lv++) {
        const id = `${b.id}-${lv}`; const idx = D.huecos.length;
        D.huecos.push({ id, bay: bi, rack: b.rack, level: lv, x0: fx[0], x1: fx[1], z0: fx[2], z1: fx[3], ubic: geoToUb.has(id) ? geoToUb.get(id) : -1 });
        (D.porModulo[bi] = D.porModulo[bi] || []).push(idx);
      }
    });
    D.ubToHueco = new Int32Array(U.id.length).fill(-1); D.huecos.forEach((h, i) => { if (h.ubic >= 0) D.ubToHueco[h.ubic] = i; });
    // frecuencia histórica y ranking de preferencia de ubicaciones (distancia a expedición, nivel, código)
    D.freqHist = new Int32Array(D.sku.id.length); for (let k = 0; k < nL; k++) D.freqHist[L.sku[k]]++;
    D.rankUb = U.id.map((_, i) => i).sort((a, b) => (M.D.EXP[M.bays[U.bay[a]].id] - M.D.EXP[M.bays[U.bay[b]].id]) || (U.nivelOp[a] - U.nivelOp[b]) || (U.geo[a] < U.geo[b] ? -1 : 1));
    D.rankPos = new Int32Array(U.id.length); D.rankUb.forEach((u, k) => { D.rankPos[u] = k; });
    D.skuById = new Map(D.sku.id.map((s, i) => [s, i]));
    D.zonas = [...new Set(M.bays.map(b => b.zone || 'X'))].sort();
    computeABC();
  }
  function skusEnUb(layout) { const a = Array.from({ length: D.ubic.id.length }, () => []); layout.forEach((u, s) => { if (u >= 0) a[u].push(s); }); return a; }

  // ------------------------------------------------------------------ ABC
  function ventana(win) {
    const md = D.maxDay;
    if (win === 'hist') return [0, md, null];
    if (win === '4s') return [md - 27, md, [md - 55, md - 28]];
    if (win === '13s') return [md - 90, md, [Math.max(0, md - 181), md - 91]];
    const d0 = dayOf(win + '-01'), y = +win.slice(0, 4), m = +win.slice(5, 7); const d1 = dayOf(new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10));
    const prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
    return [d0, Math.min(d1, md), prev >= '2026-07' ? [dayOf(prev + '-01'), d0 - 1] : null];
  }
  function freqWin(d0, d1) { const f = new Int32Array(D.sku.id.length); const L = D.lin; for (let k = 0; k < L.sku.length; k++) { const d = D.day[D.ordOf[k]]; if (d >= d0 && d <= d1) f[L.sku[k]]++; } return f; }
  function clasificar(f, ua, ub) {
    const n = f.length, orden = [...Array(n).keys()].sort((a, b) => (f[b] - f[a]) || (D.sku.id[a] < D.sku.id[b] ? -1 : 1));
    let tot = 0; for (let i = 0; i < n; i++) tot += f[i];
    const cl = new Array(n); let acc = 0;
    for (const s of orden) { const prev = tot ? acc / tot : 1; cl[s] = f[s] === 0 ? 'C' : prev < ua ? 'A' : prev < ub ? 'B' : 'C'; acc += f[s]; }
    return { cl, orden, tot };
  }
  function computeABC() {
    const [d0, d1, prev] = ventana(S.abcWin);
    const f = freqWin(d0, d1); const r = clasificar(f, S.ua, S.ub);
    const rp = prev ? clasificar(freqWin(prev[0], prev[1]), S.ua, S.ub) : null;
    const rh = clasificar(D.freqHist, S.ua, S.ub);
    S.abc = { f, cl: r.cl, orden: r.orden, tot: r.tot, d0, d1, prev, clPrev: rp && rp.cl, clHist: rh.cl };
  }
  const NPREF = 0.20, NLEJOS = 0.50;
  function hallazgos(layout) {
    layout = layout || D.sku.loc0; const nU = D.ubic.id.length, A = S.abc;
    const lejos = [], pref = [];
    layout.forEach((u, s) => { const p = D.rankPos[u] / nU; if (A.cl[s] === 'A' && p >= NLEJOS) lejos.push(s); if (A.cl[s] === 'C' && p < NPREF) pref.push(s); });
    lejos.sort((a, b) => A.f[b] - A.f[a] || a - b); pref.sort((a, b) => A.f[a] - A.f[b] || a - b);
    return { lejos, pref };
  }

  // ------------------------------------------------------------------ filtros
  function filtrados() {
    const f = S.f, P_ = D.ped, L = D.lin, out = [];
    const skuQ = f.sku.trim().toUpperCase(); const skuIdx = skuQ ? D.sku.id.findIndex(s => s.endsWith(skuQ) || s === skuQ) : -1;
    const bays = M.bays, U = D.ubic, lay = D.sku.loc0, cl = S.abc.clHist;
    for (let i = 0; i < D.nP; i++) {
      const d = D.day[i]; if (d < f.d0 || d > f.d1) continue;
      if (f.ruta && P_.ruta[i] !== +f.ruta) continue;
      if (f.prio !== '' && P_.prio[i] !== +f.prio) continue;
      if (f.estado !== '' && D.estado[i] !== +f.estado) continue;
      if (P_.n[i] < f.nmin || P_.n[i] > f.nmax) continue;
      if (f.zona || skuQ || f.clase) {
        let okZ = !f.zona, okS = !skuQ, okC = !f.clase;
        for (let k = P_.l0[i]; k < P_.l0[i] + P_.n[i]; k++) {
          const s = L.sku[k];
          if (!okZ && (bays[U.bay[lay[s]]].zone || 'X') === f.zona) okZ = true;
          if (!okS && s === skuIdx) okS = true;
          if (!okC && cl[s] === f.clase) okC = true;
        }
        if (!(okZ && okS && okC)) continue;
      }
      out.push(i);
    }
    return out;
  }
  function filterBar(id, onChange, extra = '') {
    const f = S.f;
    const opt = (v, t, cur) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${t}</option>`;
    return `<div class="filters" id="${id}">
      <label class="f">Desde<input type="date" data-k="d0" value="${iso(f.d0)}" min="2026-07-01" max="${iso(D.maxDay)}"></label>
      <label class="f">Hasta<input type="date" data-k="d1" value="${iso(f.d1)}" min="2026-07-01" max="${iso(D.maxDay)}"></label>
      <label class="f">Ruta<select data-k="ruta">${opt('', 'Todas', f.ruta)}${[1, 2, 3, 4, 5].map(r => opt(r, 'R' + r, f.ruta)).join('')}</select></label>
      <label class="f">Prioridad<select data-k="prio">${opt('', 'Todas', f.prio)}${opt(0, 'Normal', f.prio)}${opt(1, 'Urgente', f.prio)}</select></label>
      <label class="f">Estado<select data-k="estado">${opt('', 'Todos', f.estado)}${ESTADOS.map((e, i) => opt(i, e, f.estado)).join('')}</select></label>
      <label class="f">Zona<select data-k="zona">${opt('', 'Todas', f.zona)}${D.zonas.map(z => opt(z, z === 'X' ? 'Fila X' : z, f.zona)).join('')}</select></label>
      <label class="f">Clase ABC<select data-k="clase">${opt('', 'Todas', f.clase)}${['A', 'B', 'C'].map(c => opt(c, 'Contiene ' + c, f.clase)).join('')}</select></label>
      <label class="f">SKU<input data-k="sku" placeholder="SKU-SIM-00012" value="${esc(f.sku)}" style="width:130px"></label>
      <label class="f">Líneas mín.<input type="number" data-k="nmin" min="1" max="12" value="${f.nmin}" style="width:64px"></label>
      <label class="f">Líneas máx.<input type="number" data-k="nmax" min="1" max="12" value="${f.nmax}" style="width:64px"></label>
      <button class="btn sm" data-reset>Limpiar</button>${extra}</div>`;
  }
  function bindFilters(el, onChange) {
    let t; $$('[data-k]', el).forEach(inp => inp.addEventListener(inp.tagName === 'INPUT' && inp.type !== 'date' ? 'input' : 'change', () => {
      clearTimeout(t); t = setTimeout(() => {
        const k = inp.dataset.k; let v = inp.value;
        if (k === 'd0' || k === 'd1') v = Math.max(0, Math.min(D.maxDay, dayOf(v))); if (k === 'nmin' || k === 'nmax') v = Math.max(1, Math.min(12, +v || 1));
        S.f[k] = v; onChange();
      }, 200);
    }));
    $('[data-reset]', el).addEventListener('click', () => { S.f = { d0: 0, d1: D.maxDay, ruta: '', prio: '', estado: '', zona: '', sku: '', clase: '', nmin: 1, nmax: 12 }; render(); });
  }
  const periodo = () => `${fDate(S.f.d0 * 1440)} – ${fDate(S.f.d1 * 1440)}`;

  // ------------------------------------------------------------------ KPI (fichas)
  const KPI = {
    pedidos: ['Pedidos', 'nº de pedido_id distintos en el filtro', 'pedidos', 'pedidos_lineas_con_ubicacion_geometrica.csv', 'Sintético (SIMULADO)'],
    lineas: ['Líneas', 'nº de linea_id en los pedidos filtrados', 'líneas', 'pedidos_lineas…csv', 'Sintético'],
    udped: ['Unidades pedidas', 'Σ unidades_pedidas', 'ud', 'pedidos_lineas…csv', 'Sintético'],
    udserv: ['Unidades servidas', 'Σ unidades_servidas; nivel de servicio = servidas / pedidas', 'ud', 'pedidos_lineas…csv', 'Sintético'],
    refs: ['Referencias activas', 'nº de SKU con ≥ 1 línea en el filtro', 'SKU', 'pedidos_lineas…csv', 'Sintético'],
    lpp: ['Líneas por pedido', 'líneas / pedidos', 'líneas/pedido', 'pedidos_lineas…csv', 'Sintético'],
    ppd: ['Pedidos por día', 'pedidos / días con al menos un pedido', 'pedidos/día', 'fecha_pedido', 'Sintético'],
    mpp: ['Metros por pedido (B)', 'Σ L(π) escenario B / pedidos', 'm/pedido', 'Motor Python · grafo ' + 'mapa-v1.0-rec1', 'Modelado [SIM]'],
    mpl: ['Metros por línea', 'Σ metros del escenario / Σ líneas', 'm/línea', 'resultados_por_pedido.csv', 'Modelado [SIM]'],
    redB: ['Reducción B vs A', '1 − Σ metros B / Σ metros A', '%', 'resultados_por_pedido.csv', 'Modelado [SIM]'],
    redC: ['Reducción C vs A', '1 − Σ metros C / Σ metros A', '%', 'resultados_por_pedido.csv', 'Modelado [SIM] · reubicación pendiente de validación'],
    validas: ['Rutas válidas', 'pedidos con ruta encontrada en el grafo / pedidos', '%', 'Motor de rutas', 'Modelado'],
    mapeo: ['Calidad del mapeo', 'correspondencias UB-SIM → hueco válidas / 720', '%', 'correspondencia_ubicaciones.csv + geometría', 'Supuesto académico (NO_VALIDADO_EN_PLANTA)'],
    prep: ['Tiempo de preparación sintético', 'mediana de fin_preparacion − inicio_preparacion por pedido', 'min', 'pedidos_lineas…csv', 'Sintético · no es tiempo efectivo'],
  };
  function kpiTile(k, v, unit, sub, cls = '') { return `<div class="kpi ${cls}"><span class="l">${KPI[k][0]}</span><span class="v">${v}<small>${unit || ''}</small></span><span class="s">${sub || ''}</span><button class="i" data-kpi="${k}" aria-label="Ficha del indicador ${KPI[k][0]}">i</button></div>`; }
  function kpiModal(k) {
    const x = KPI[k]; modal(`<h3>${x[0]}</h3><dl class="kv"><dt>Fórmula</dt><dd>${esc(x[1])}</dd><dt>Unidad</dt><dd>${x[2]}</dd><dt>Fuente</dt><dd>${esc(x[3])}</dd><dt>Período</dt><dd>${periodo()}</dd><dt>Estado de validación</dt><dd>${esc(x[4])}</dd></dl><p class="note">Las cifras proceden del escenario sintético georreferenciado. Ninguna es un resultado real de Darlim.</p>`);
  }
  function modal(html) {
    const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}<div style="display:flex;justify-content:flex-end"><button class="btn" data-close>Cerrar</button></div></div>`;
    document.body.appendChild(bg); const close = () => bg.remove(); bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) close(); }); $('[data-close]', bg).focus();
  }

  // ------------------------------------------------------------------ gráficos SVG
  function svgBars(items, { h = 180, colors, fmtV = v => fmt(v), stacked = false, labelEvery = 1 } = {}) {
    const W = 520, pad = [8, 10, 26, 40]; const series = items[0].v.length;
    const max = Math.max(1e-9, ...items.map(it => stacked ? it.v.reduce((a, b) => a + b, 0) : Math.max(...it.v)));
    const iw = W - pad[3] - pad[1], ih = h - pad[0] - pad[2], bw = iw / items.length;
    const ticks = niceTicks(max); let s = `<svg viewBox="0 0 ${W} ${h}" role="img">`;
    for (const t of ticks) { const y = pad[0] + ih - t / ticks[ticks.length - 1] * ih; s += `<line class="gr" x1="${pad[3]}" x2="${W - pad[1]}" y1="${y}" y2="${y}"/><text x="${pad[3] - 5}" y="${y + 3}" text-anchor="end">${fmtV(t)}</text>`; }
    const top = ticks[ticks.length - 1];
    items.forEach((it, i) => {
      const x0 = pad[3] + i * bw; let acc = 0;
      it.v.forEach((v, j) => {
        const hh = v / top * ih; const gw = stacked ? bw * 0.7 : bw * 0.78 / series;
        const x = stacked ? x0 + bw * 0.15 : x0 + bw * 0.11 + j * gw; const y = pad[0] + ih - hh - (stacked ? acc : 0);
        s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, gw - 1).toFixed(1)}" height="${Math.max(0, hh).toFixed(1)}" rx="1.5" fill="${colors[j]}"><title>${esc(it.label)}: ${fmtV(v)}</title></rect>`;
        if (stacked) acc += hh;
      });
      if (i % labelEvery === 0) s += `<text x="${x0 + bw / 2}" y="${h - 9}" text-anchor="middle">${esc(it.label)}</text>`;
    });
    return s + `<line class="ax" x1="${pad[3]}" x2="${W - pad[1]}" y1="${pad[0] + ih}" y2="${pad[0] + ih}"/></svg>`;
  }
  function svgLine(labels, series, { h = 180, colors, fmtV = v => fmt(v), labelEvery = 1, area = true } = {}) {
    const W = 520, pad = [8, 10, 26, 40], iw = W - pad[3] - pad[1], ih = h - pad[0] - pad[2];
    const max = Math.max(1e-9, ...series.flat()); const ticks = niceTicks(max), top = ticks[ticks.length - 1];
    const X = i => pad[3] + (labels.length === 1 ? iw / 2 : i / (labels.length - 1) * iw), Y = v => pad[0] + ih - v / top * ih;
    let s = `<svg viewBox="0 0 ${W} ${h}" role="img">`;
    for (const t of ticks) s += `<line class="gr" x1="${pad[3]}" x2="${W - pad[1]}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${pad[3] - 5}" y="${Y(t) + 3}" text-anchor="end">${fmtV(t)}</text>`;
    series.forEach((ser, j) => {
      const d = ser.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('');
      if (area && j === 0) s += `<path d="${d}L${X(ser.length - 1)},${Y(0)}L${X(0)},${Y(0)}Z" fill="${colors[j]}" opacity=".12"/>`;
      s += `<path d="${d}" fill="none" stroke="${colors[j]}" stroke-width="1.8"/>`;
      const li = ser.length - 1; s += `<circle cx="${X(li)}" cy="${Y(ser[li])}" r="3" fill="${colors[j]}"/>`;
    });
    labels.forEach((l, i) => { if (i % labelEvery === 0) s += `<text x="${X(i)}" y="${h - 9}" text-anchor="middle">${esc(l)}</text>`; });
    return s + `<line class="ax" x1="${pad[3]}" x2="${W - pad[1]}" y1="${Y(0)}" y2="${Y(0)}"/></svg>`;
  }
  function niceTicks(max) { const p = Math.pow(10, Math.floor(Math.log10(max))); const st = [1, 2, 2.5, 5, 10].map(x => x * p).find(s => max / s <= 5) || 10 * p; const t = []; for (let v = 0; v <= max + st * 0.999; v += st) t.push(+v.toFixed(10)); if (t.length < 2) t.push(st); return t; }
  const legend = items => `<div class="legend">${items.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>`;

  // ------------------------------------------------------------------ lista virtualizada
  function vlist(el, n, rowH, cols, row, onClick, selIdx) {
    el.innerHTML = `<div style="height:${n * rowH}px;position:relative"></div>`; const inner = el.firstChild;
    const draw = () => {
      const st = el.scrollTop, h = el.clientHeight || 400, a = Math.max(0, Math.floor(st / rowH) - 6), b = Math.min(n, Math.ceil((st + h) / rowH) + 6);
      let s = ''; for (let i = a; i < b; i++) s += `<div class="vrow${selIdx && selIdx() === i ? ' sel' : ''}" data-i="${i}" style="top:${i * rowH}px;height:${rowH}px;grid-template-columns:${cols}">${row(i)}</div>`;
      inner.innerHTML = s;
    };
    el.onscroll = () => requestAnimationFrame(draw); el.onclick = e => { const r = e.target.closest('.vrow'); if (r) onClick(+r.dataset.i); };
    draw(); return { draw, scrollTo: i => { el.scrollTop = Math.max(0, i * rowH - el.clientHeight / 2); draw(); } };
  }

  // ------------------------------------------------------------------ visor compartido
  const scene = () => ({ geo: D.geo, huecos: D.huecos, porModulo: D.porModulo, muros: D.geo.obstacles.filter(o => o.tipo === 'muro') });
  function ensureViewer() {
    if (viewer) return;
    const host = document.createElement('div'); host.className = 'viewer-host'; host.id = 'viewer';
    host.innerHTML = `<div class="vtools" role="toolbar" aria-label="Controles del visor">
      <div class="seg" id="vmode"><button data-v="iso" aria-pressed="true">Isométrica</button><button data-v="top">Cenital</button><button data-v="operator">Operario</button></div>
      <button class="btn sm icon" data-v="reset" title="Restablecer cámara" aria-label="Restablecer cámara">${ic('reset')}</button>
      <button class="btn sm" id="vRoof" aria-pressed="false">Cubierta</button><button class="btn sm" id="vTr" aria-pressed="false">Transparencia</button>
      <button class="btn sm" id="v2d" aria-pressed="false">Plano 2D</button>
      <button class="btn sm icon" id="vFs" title="Pantalla completa" aria-label="Pantalla completa">${ic('max')}</button></div>
      <div class="vlegend" id="vleg"></div><div class="vstatus" id="vstat"></div>`;
    S.host = host;
    const make3D = () => { try { viewer = window.createViewer3D(window.__THREE, window.__Orbit, host, scene()); threeOK = true; } catch (e) { console.warn(e); viewer = null; } };
    if (window.__THREE) make3D();
    if (!viewer) { viewer = new Plan2D(host, scene()); $('#v2d', host).setAttribute('aria-pressed', 'true'); $('#v2d', host).disabled = !window.__THREE; }
    wireViewer(viewer);
    host.addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (b) { viewer.view(b.dataset.v); $$('#vmode button', host).forEach(x => x.setAttribute('aria-pressed', x.dataset.v === b.dataset.v)); }
    });
    $('#vRoof', host).onclick = e => { const v = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', v); viewer.setRoof(v); };
    $('#vTr', host).onclick = e => { const v = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', v); viewer.setTransparent(v); };
    $('#vFs', host).onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : host.requestFullscreen()).catch(() => toast('El modo pantalla completa no está disponible en esta vista.')); };
    $('#v2d', host).onclick = e => {
      if (!window.__THREE) return; const to2d = viewer.kind === '3D';
      host.querySelectorAll('canvas').forEach(c => c.remove()); host.querySelectorAll('.label3d').forEach(c => c.remove());
      [...host.children].filter(c => !c.matches('.vtools,.vlegend,.vstatus')).forEach(c => c.remove());
      viewer = to2d ? new Plan2D(host, scene()) : window.createViewer3D(window.__THREE, window.__Orbit, host, scene());
      e.currentTarget.setAttribute('aria-pressed', to2d); wireViewer(viewer); paint();
    };
  }
  function wireViewer(v) {
    v.onPick = i => { S.selHueco = i; v.select(i); renderContext(); };
    v.onFloor = (x, z) => toggleBlock(x, z);
    $('#vstat', S.host).textContent = v.kind === '3D' ? 'Three.js · coordenadas MODELADAS (m)' : (window.__THREE ? 'Plano 2D · coordenadas MODELADAS (m)' : 'Plano 2D (Three.js no disponible) · coordenadas MODELADAS');
  }
  function mountViewer(slot) { ensureViewer(); slot.appendChild(S.host); setTimeout(() => { viewer.resize && viewer.resize(); }, 30); paint(); }

  // colores del visor según modo
  function paint() {
    if (!viewer) return;
    const H = D.huecos, cols = new Array(H.length), mode = S.colorMode; const lay = S.simLayout || D.sku.loc0; const su = skusEnUb(lay);
    const cA = cssv('--A'), cB = cssv('--B'), cC = cssv('--C'), empty = '#33454a'; let leg = [];
    const f = S.abc.f; let maxF = 1; su.forEach(l => { let t = 0; l.forEach(s => t += f[s]); maxF = Math.max(maxF, t); });
    const distMax = Math.max(...M.bays.map(b => M.D.EXP[b.id]).filter(isFinite));
    const propSet = new Set(); S.proposals.filter(p => p.on).forEach(p => { propSet.add(lay[p.a]); propSet.add(lay[p.c]); propSet.add(D.sku.loc0[p.a]); propSet.add(D.sku.loc0[p.c]); });
    const ordSet = new Map(); if (S.sel >= 0 && (mode === 'pedido')) { const p = M.paradas(S.sel, curLayout()); Object.values(p.porModulo).flat().forEach(x => ordSet.set(x.u, 1)); }
    for (let i = 0; i < H.length; i++) {
      const u = H[i].ubic; if (u < 0) { cols[i] = empty; continue; }
      const sk = su[u];
      if (mode === 'abc') { const c = sk.some(s => S.abc.cl[s] === 'A') ? 'A' : sk.some(s => S.abc.cl[s] === 'B') ? 'B' : 'C'; cols[i] = c === 'A' ? cA : c === 'B' ? cB : cC; }
      else if (mode === 'freq') { let t = 0; sk.forEach(s => t += f[s]); cols[i] = ramp(t / maxF, ['#22394a', '#2f6db5', '#3d8bff', '#9fd0ff']); }
      else if (mode === 'dist') { cols[i] = ramp(M.D.EXP[M.bays[H[i].bay].id] / distMax, ['#22c493', '#f2a93b', '#f0565a']); }
      else if (mode === 'cambios') { const ch = S.abc.clPrev && sk.some(s => S.abc.clPrev[s] !== S.abc.cl[s]); cols[i] = ch ? cssv('--violet') : '#3a4f55'; }
      else if (mode === 'prop') { cols[i] = propSet.has(u) ? cssv('--violet') : '#3a4f55'; }
      else if (mode === 'pedido') { cols[i] = ordSet.has(u) ? cssv('--green') : '#3a4f55'; }
      else cols[i] = '#4a6066';
    }
    if (mode === 'abc') leg = [[cA, 'A'], [cB, 'B'], [cC, 'C'], [empty, 'Hueco sin asignar']];
    if (mode === 'freq') leg = [['#22394a', 'Baja'], ['#3d8bff', 'Media'], ['#9fd0ff', 'Alta frecuencia (líneas)']];
    if (mode === 'dist') leg = [['#22c493', 'Cerca'], ['#f2a93b', ''], ['#f0565a', 'Lejos de expedición']];
    if (mode === 'cambios') leg = [[cssv('--violet'), S.abc.clPrev ? 'SKU con cambio de clase vs ventana anterior' : 'Sin ventana anterior para comparar']];
    if (mode === 'prop') leg = [[cssv('--violet'), 'Huecos implicados en propuestas activas']];
    if (mode === 'pedido') leg = [[cssv('--green'), 'Ubicaciones del pedido seleccionado']];
    viewer.setColors(cols);
    // filtros de zona / clase en el gemelo
    if (S.twinZona || S.twinClase) {
      const m = new Uint8Array(H.length);
      for (let i = 0; i < H.length; i++) { const u = H[i].ubic; const z = M.bays[H[i].bay].zone || 'X'; let ok = !S.twinZona || z === S.twinZona; if (ok && S.twinClase) ok = u >= 0 && su[u].some(s => S.abc.cl[s] === S.twinClase); m[i] = ok ? 1 : 0; }
      viewer.setDim(m);
    } else viewer.setDim(null);
    viewer.setBlocked(S.blocked);
    $('#vleg', S.host).innerHTML = leg.filter(l => l[1]).map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('') + `<span class="muted">Niveles: supuesto ${window.ALTURA_NIVEL_M || 1.5} m</span>`;
  }
  function ramp(t, stops) { t = Math.max(0, Math.min(1, t)); const k = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(k)), f = k - i; const a = hex(stops[i]), b = hex(stops[i + 1]); return '#' + a.map((x, j) => Math.round(x + (b[j] - x) * f).toString(16).padStart(2, '0')).join(''); }
  function hex(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }

  // ------------------------------------------------------------------ editor geométrico (académico)
  function toggleBlock(x, z) {
    const r = 0.75, b = { x0: x - r, x1: x + r, z0: z - r, z1: z + r };
    const ex = S.blocked.findIndex(o => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1);
    if (ex >= 0) S.blocked.splice(ex, 1); else S.blocked.push(b);
    rebuildMap();
  }
  function rebuildMap() {
    const g = D.geo; let grid = g.grid.split('');
    for (const b of S.blocked) for (let c = 0; c < grid.length; c++) { const cx = g.off + (c % g.W) * g.res + g.res / 2, cz = g.off + Math.floor(c / g.W) * g.res + g.res / 2; if (cx > b.x0 && cx < b.x1 && cz > b.z0 && cz < b.z1 && c !== g.originCell) grid[c] = '0'; }
    S.mapEdits++;
    const ver = S.blocked.length ? `${D.meta.version_grafo}+ed${S.mapEdits}` : D.meta.version_grafo;
    M = S.blocked.length ? new DarlimModelo.Modelo({ ...D, geo: { ...g, grid: grid.join('') }, meta: { ...D.meta, version_grafo: ver } }) : M0;
    S.route = null; stopAnim();
    const unreach = M.bays.filter(b => !isFinite(M.D.EXP[b.id])).length;
    toast(S.blocked.length ? `Mapa ${ver}: rutas invalidadas y recalculadas bajo demanda${unreach ? ` · ${unreach} módulos inalcanzables` : ''}` : 'Mapa restablecido a ' + ver);
    paint(); render();
  }
  const mapaEditado = () => M !== M0;

  // ------------------------------------------------------------------ rutas del pedido
  function curLayout() { if (S.layoutSel === 'sim' && S.simLayout) return S.simLayout; if (S.layoutSel === 'C') return D.sku.locC; if (S.layoutSel === 'D' && S.sel >= 0) return D.sku.locD[D.mes[S.sel]] || D.sku.loc0; return D.sku.loc0; }
  function calcRuta(i) {
    const t0 = now(); const lay = curLayout();
    const A = M.rutaA(i, lay), B = M.rutaB(i, lay); const tSeq = now() - t0;
    const t1 = now(); const camA = M.camino(A.seq), camB = M.camino(B.seq); const tAst = now() - t1;
    const vA = M.validar(camA, A.seq, A.p.paradas), vB = M.validar(camB, B.seq, B.p.paradas);
    const py = (!mapaEditado() && S.layoutSel === 'A') ? { A: D.res.A[i] / 100, B: D.res.B[i] / 100 } : null;
    const mejor = B.len <= A.len + 1e-9 ? 'B' : 'A';
    S.route = { i, A, B, camA, camB, vA, vB, tSeq, tAst, py, mejor, ver: M.version, lay };
    return S.route;
  }
  const cellXZ = c => { const g = D.geo; return [g.off + (c % g.W) * g.res + g.res / 2, g.off + Math.floor(c / g.W) * g.res + g.res / 2]; };
  function drawRoutes() {
    if (!viewer) return; const r = S.route; if (!r) { viewer.setRoutes([]); return; }
    const mk = (cam, seq, color, dashed) => ({ pts: cam.cells.map(cellXZ), color, dashed, stops: seq.map((m, k) => { const b = M.bays[M.bayIdx[m]]; return { x: b.x, z: b.z, n: k + 1, id: m }; }) });
    const R = [];
    if (S.show !== 'opt') R.push(mk(r.camA, r.A.seq, cssv('--amber'), true));
    if (S.show !== 'base') R.push(mk(r.camB, r.B.seq, cssv('--green'), false));
    viewer.setRoutes(R);
  }

  // ------------------------------------------------------------------ animación sobre el camino calculado
  function startAnim(which) {
    const r = S.route; if (!r) return; stopAnim(true);
    const cam = which === 'A' ? r.camA : r.camB, seq = which === 'A' ? r.A.seq : r.B.seq;
    const pts = cam.cells.map(cellXZ), acc = [0]; for (let k = 1; k < pts.length; k++) acc.push(acc[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    const stopAt = cam.tramos.slice(1).map(t => acc[t.inicio]); // distancia acumulada de cada parada
    S.anim = { which, pts, acc, seq, stopAt, d: 0, next: 0, pause: 0, speed: S.anim ? S.anim.speed : 1, playing: true, done: false, picked: [] };
    let last = now();
    const tick = () => {
      const a = S.anim; if (!a) return; const t = now(), dtt = Math.min(0.1, (t - last) / 1000); last = t;
      if (a.playing && !a.done) {
        if (a.pause > 0) { a.pause -= dtt * a.speed; if (a.pause <= 0) { a.picked.push(a.next); a.next++; renderAnimInfo(); } }
        else {
          const target = a.next < a.stopAt.length ? a.stopAt[a.next] : a.acc[a.acc.length - 1];
          a.d = Math.min(target, a.d + 6 * a.speed * dtt);
          if (a.d >= target - 1e-9) { if (a.next < a.stopAt.length) { a.pause = 1.4; renderAnimInfo(); } else { a.done = true; renderAnimInfo(); } }
        }
      }
      placeOp(); a.raf = requestAnimationFrame(tick);
    };
    S.anim.raf = requestAnimationFrame(tick); renderAnimInfo();
  }
  function placeOp() {
    const a = S.anim; if (!a || !viewer) return; let k = 1; while (k < a.acc.length - 1 && a.acc[k] < a.d) k++;
    const p0 = a.pts[k - 1], p1 = a.pts[k], seg = a.acc[k] - a.acc[k - 1] || 1, f = Math.max(0, Math.min(1, (a.d - a.acc[k - 1]) / seg));
    viewer.setOperator({ x: p0[0] + (p1[0] - p0[0]) * f, z: p0[1] + (p1[1] - p0[1]) * f, heading: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) });
  }
  function stopAnim(keep) { if (S.anim) cancelAnimationFrame(S.anim.raf); if (!keep) { S.anim = null; viewer && viewer.setOperator(null); } }
  function renderAnimInfo() {
    const el = $('#animInfo'); if (!el || !S.anim || !S.route) return; const a = S.anim, r = S.route;
    const p = r.B.p.porModulo; const cur = a.next < a.seq.length ? a.seq[a.next] : null;
    const lines = cur ? (r[a.which].p.porModulo[cur] || []) : [];
    el.innerHTML = `<div class="seq">${a.seq.map((m, k) => `<span class="${k === a.next && !a.done ? 'on' : ''} ${k < a.next ? 'done' : ''}">${k + 1} · ${m}</span>`).join('')}</div>
      <div class="note ${a.pause > 0 ? 'sim' : ''}" aria-live="polite">${a.done ? `Recorrido terminado en expedición · ${fmt(a.acc[a.acc.length - 1], 1)} m modelados (ruta ${a.which === 'A' ? 'base' : 'optimizada'}).` :
        a.pause > 0 ? `<b>Parada ${a.next + 1} · ${cur}</b> — recogida simulada confirmada: ${lines.map(l => `${D.sku.id[l.sku]} × ${D.lin.ped[l.linea]} ud (${D.ubic.geo[l.u]}, nivel ${D.ubic.nivelOp[l.u]})`).join('; ')}` :
        `Hacia la parada ${a.next + 1} de ${a.seq.length}${cur ? ' · ' + cur : ''} · ${fmt(a.d, 1)} / ${fmt(a.acc[a.acc.length - 1], 1)} m`}</div>`;
    $$('[data-sp]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.sp === a.speed));
    const pb = $('#bPlay'); if (pb) pb.innerHTML = a.playing && !a.done ? ic('pause') + 'Pausar' : ic('play') + 'Reproducir';
  }

  // ------------------------------------------------------------------ navegación
  const VIEWS = [
    ['centro', 'Centro de control', 'gauge'], ['gemelo', 'Gemelo digital', 'box'], ['picking', 'Picking inteligente', 'route'],
    ['abc', 'Optimización ABC', 'layers'], ['analitica', 'Analítica y simulación', 'chart'], ['sep'], ['operario', 'Modo operario', 'tablet'],
    ['pedidos', 'Pedidos y líneas', 'list'], ['auditoria', 'Auditoría y datos', 'shield']];
  function boot() {
    $('#rail').innerHTML = `<div class="brand"><b>DARLIM</b><span>WMS 3D</span></div>` + VIEWS.map(v => v[0] === 'sep' ? '<div class="sep"></div>' : `<button class="nav" data-go="${v[0]}">${ic(v[2])}<span>${v[1]}</span></button>`).join('');
    $('#rail').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
    $('#bDemo').innerHTML = ic('present') + '<span>Demostración guiada</span>'; $('#bDemo').onclick = () => demo(0);
    $('#bTheme').innerHTML = ic('sun'); $('#bTheme').onclick = () => { const r = document.documentElement; const cur = r.dataset.themeResolved === 'light' ? 'dark' : 'light'; r.setAttribute('data-theme', cur); resolveTheme(); paint(); render(); viewer && viewer.refreshTheme && viewer.refreshTheme(); try { localStorage.setItem('darlim-theme', cur); } catch (e) { } };
    try { const t = localStorage.getItem('darlim-theme'); if (t) document.documentElement.setAttribute('data-theme', t); } catch (e) { }
    resolveTheme();
    $('#ver').textContent = D.meta.version_grafo;
    window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== S.view && VIEWS.some(v => v[0] === h)) go(h, true); });
    const h = location.hash.slice(1); go(VIEWS.some(v => v[0] === h) ? h : 'centro', true);
  }
  function resolveTheme() { const r = document.documentElement; const t = r.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); r.dataset.themeResolved = t; }
  function go(v, fromHash) {
    if (S.view === 'picking' && v !== 'picking' && S.anim) { S.anim.playing = false; }
    S.view = v; if (!fromHash) { try { history.replaceState(null, '', '#' + v); } catch (e) { location.hash = v; } }
    $$('#rail [data-go]').forEach(b => b.toggleAttribute('aria-current', false)); const b = $(`#rail [data-go="${v}"]`); if (b) b.setAttribute('aria-current', 'page');
    render();
  }
  function render() {
    const v = VIEWS.find(x => x[0] === S.view); $('#title').textContent = v[1];
    $('#crumb').textContent = { centro: 'Indicadores del escenario sintético · julio–octubre 2026', gemelo: 'Nave principal + anexo · 26 filas · 221 módulos · 1.083 huecos modelados', picking: 'Pedido → SKU → ubicación → punto de acceso → grafo → ruta', abc: 'Rotación por líneas, mapa de calor y propuestas de reubicación', analitica: 'Escenarios A · B · C · D calculados sobre los 16.198 pedidos', operario: 'Interfaz para tablet · simulación sin dispositivos físicos', pedidos: 'Consulta de pedidos, líneas, artículos y ubicaciones', auditoria: 'Integridad de datos, grafo reconstruido y limitaciones' }[S.view];
    const main = $('#main'); if (S.host && S.host.parentNode) S.host.remove();
    ({ centro: vCentro, gemelo: vGemelo, picking: vPicking, abc: vABC, analitica: vAnalitica, operario: vOperario, pedidos: vPedidos, auditoria: vAuditoria })[S.view](main);
    $$('[data-kpi]', main).forEach(b => b.onclick = () => kpiModal(b.dataset.kpi));
  }

  // ------------------------------------------------------------------ 1 · Centro de control
  function vCentro(main) {
    main.innerHTML = `<div class="view">${filterBar('fc')}<div id="cKpis"></div><div class="grid g2" id="cCharts"></div><div class="grid g2" id="cBottom"></div></div>`;
    bindFilters($('#fc'), fillCentro);
    fillCentro();
  }
  function fillCentro() {
    const ids = filtrados(), P_ = D.ped, L = D.lin; let nl = 0, up = 0, us = 0, mA = 0, mB = 0, mC = 0, mD = 0; const refs = new Uint8Array(D.sku.id.length);
    const days = new Map(), rutas = [0, 0, 0, 0, 0], tam = new Array(12).fill(0), prep = [];
    for (const i of ids) {
      nl += P_.n[i]; mA += D.res.A[i]; mB += D.res.B[i]; mC += D.res.C[i]; mD += D.res.D[i];
      for (let k = P_.l0[i]; k < P_.l0[i] + P_.n[i]; k++) { up += L.ped[k]; us += L.serv[k]; refs[L.sku[k]] = 1; }
      days.set(D.day[i], (days.get(D.day[i]) || 0) + 1); rutas[P_.ruta[i] - 1]++; tam[P_.n[i] - 1]++; prep.push(P_.tFin[i] - P_.tIni[i]);
    }
    prep.sort((a, b) => a - b); const np = ids.length, nref = refs.reduce((a, b) => a + b, 0);
    const ed = mapaEditado() ? '<span class="badge warn">Calculado con mapa base</span>' : '';
    const abcCnt = { A: 0, B: 0, C: 0 }; S.abc.clHist.forEach(c => abcCnt[c]++);
    $('#cKpis').innerHTML = `<div class="kpis">
      ${kpiTile('pedidos', fmt(np), '', `${fmt(np / D.nP * 100, 1)} % del histórico`)}
      ${kpiTile('lineas', fmt(nl), '', periodo())}
      ${kpiTile('udped', fmt(up), ' ud', '')}
      ${kpiTile('udserv', fmt(us), ' ud', `Servicio ${pct(up ? us / up * 100 : NaN)}`)}
      ${kpiTile('refs', fmt(nref), ' SKU', `de 1.800 · A ${abcCnt.A} / B ${abcCnt.B} / C ${abcCnt.C} (histórico)`)}
      ${kpiTile('lpp', fmt(np ? nl / np : NaN, 2), '', '')}
      ${kpiTile('ppd', fmt(days.size ? np / days.size : NaN, 1), '', `${days.size} días con pedidos`)}
      ${kpiTile('prep', fmt(prep.length ? prep[prep.length >> 1] : NaN), ' min', 'Mediana · dato sintético')}
      ${kpiTile('mpp', fmt(np ? mB / 100 / np : NaN, 1), ' m', `A: ${fmt(np ? mA / 100 / np : NaN, 1)} m ${ed}`, 'sim')}
      ${kpiTile('mpl', fmt(nl ? mB / 100 / nl : NaN, 2), ' m', `A ${fmt(mA / 100 / nl, 2)} · C ${fmt(mC / 100 / nl, 2)} · D ${fmt(mD / 100 / nl, 2)}`, 'sim')}
      ${kpiTile('redB', fmt(mA ? (1 - mB / mA) * 100 : NaN, 1), ' %', 'Secuencia: vecino más cercano + 2-opt', 'sim')}
      ${kpiTile('redC', fmt(mA ? (1 - mC / mA) * 100 : NaN, 1), ' %', 'Secuencia + reubicación ABC', 'sim')}
      ${kpiTile('validas', fmt(D.resumen.rutas_validas_pct, 1), ' %', 'Rutas encontradas en el grafo')}
      ${kpiTile('mapeo', '100,0', ' %', '720 / 720 correspondencias · supuesto')}
    </div>`;
    const dk = [...days.keys()].sort((a, b) => a - b); const wk = new Map(); for (const d of dk) { const w = Math.floor(d / 7); wk.set(w, (wk.get(w) || 0) + days.get(d)); }
    const wl = [...wk.keys()].sort((a, b) => a - b);
    $('#cCharts').innerHTML = `
      <section class="panel"><header><h3>Pedidos por semana</h3><span class="sp"></span><span class="muted">${fmt(np)} pedidos</span></header><div class="body chart">${wl.length ? svgLine(wl.map(w => fDate(w * 7 * 1440).slice(0, 5)), [wl.map(w => wk.get(w))], { colors: [cssv('--blue')], labelEvery: 3 }) : '<p class="muted">Sin pedidos en el filtro.</p>'}</div></section>
      <section class="panel"><header><h3>Pedidos por ruta de reparto</h3></header><div class="body chart">${svgBars(rutas.map((v, j) => ({ label: 'R' + (j + 1), v: [v] })), { colors: [cssv('--blue')] })}</div></section>
      <section class="panel"><header><h3>Distribución de líneas por pedido</h3></header><div class="body chart">${svgBars(tam.map((v, j) => ({ label: String(j + 1), v: [v] })), { colors: [cssv('--fg3')] })}</div></section>
      <section class="panel"><header><h3>Metros por línea por escenario</h3><span class="sp"></span><span class="badge sim">SIM</span></header><div class="body chart">${svgBars([['A · Referencia', mA], ['B · Rutas', mB], ['C · Rutas + ABC', mC], ['D · ABC dinámico', mD]].map(([l, v]) => ({ label: l, v: [nl ? v / 100 / nl : 0] })), { colors: [cssv('--violet')], fmtV: v => fmt(v, 0) })}<p class="muted" style="margin:6px 0 0;font-size:11.5px">Mismos pedidos, misma red; A usa la lista ordenada por pasillo y altura (regla de referencia, no el método real de Darlim).</p></div></section>`;
    $('#cBottom').innerHTML = `
      <section class="panel"><header><h3>Calidad del mapeo y del grafo</h3></header><div class="body"><dl class="kv">
        <dt>Correspondencias UB-SIM → hueco</dt><dd>720 / 720 únicas</dd><dt>SKU con ubicación</dt><dd>1.800 / 1.800</dd>
        <dt>Módulos alcanzables desde expedición</dt><dd>${M.bays.filter(b => isFinite(M.D.EXP[b.id])).length} / 221</dd>
        <dt>Distancia a expedición = HTML</dt><dd>${D.auditoria.grafo.coinciden_distancia_html} / 221 (6 difieren 0,29 m)</dd>
        <dt>Grafo</dt><dd>${fmt(M.grafo.nodes)} nodos · ${fmt(M.grafo.edges)} aristas</dd><dt>Versión del mapa</dt><dd class="mono">${M.version}</dd>
        <dt>Validación física</dt><dd><span class="badge warn">NO_VALIDADO_EN_PLANTA</span></dd></dl></div></section>
      <section class="panel"><header><h3>Indicadores que requieren eventos operativos</h3></header><div class="body"><div class="kpis">
        ${['Líneas por hora efectiva', 'Exactitud de preparación', 'Minutos por interrupción', 'Cumplimiento de salida'].map(t => `<div class="kpi na"><span class="l">${t}</span><span class="v">No disponible</span><span class="s">Necesita lecturas del SGA y códigos de interrupción</span></div>`).join('')}
      </div><p class="note" style="margin-top:10px">El intervalo entre dos registros no se interpreta como inactividad de un operario: puede incluir reposición, búsqueda, transporte interno o incidencias.</p></div></section>`;
    $$('[data-kpi]').forEach(b => b.onclick = () => kpiModal(b.dataset.kpi));
  }

  // ------------------------------------------------------------------ 2 · Gemelo digital
  function vGemelo(main) {
    main.innerHTML = `<div class="view full twin"><div id="slotG" style="display:grid;min-height:0"></div><aside class="side">
      <div><h3>Buscar</h3><div style="display:flex;gap:6px;margin-top:6px"><input id="gq" class="f" style="flex:1;height:32px;border-radius:6px;border:1px solid var(--line2);background:var(--panel2);padding:0 8px" placeholder="UB-SIM-0087, G-04-2 o SKU-SIM-00012" aria-label="Buscar ubicación o SKU"><button class="btn icon" id="gqb" aria-label="Buscar">${ic('search')}</button></div></div>
      <div><h3>Colorear por</h3><div class="seg" style="margin-top:6px;flex-wrap:wrap" id="gcol">${[['abc', 'Clase ABC'], ['freq', 'Frecuencia'], ['dist', 'Distancia'], ['cambios', 'Cambios'], ['prop', 'Propuestas']].map(([k, t]) => `<button data-c="${k}" aria-pressed="${S.colorMode === k}">${t}</button>`).join('')}</div></div>
      <div class="filters"><label class="f">Zona<select id="gz"><option value="">Todas</option>${D.zonas.map(z => `<option ${S.twinZona === z ? 'selected' : ''} value="${z}">${z === 'X' ? 'Fila X' : z}</option>`).join('')}</select></label>
        <label class="f">Clase ABC<select id="gc"><option value="">Todas</option>${['A', 'B', 'C'].map(c => `<option ${S.twinClase === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label></div>
      <div id="ctx"></div>
      <div><h3>Editor geométrico (académico)</h3><p class="muted" style="font-size:12px;margin:6px 0">Activa el modo y pulsa sobre el suelo para bloquear o liberar un tramo de 1,5 × 1,5 m. El grafo se reconstruye, la versión del mapa cambia y las rutas se invalidan.</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" id="gEd" aria-pressed="false">Bloquear tramos</button><button class="btn sm" id="gEdR" ${S.blocked.length ? '' : 'disabled'}>Restablecer mapa</button><span class="badge ${mapaEditado() ? 'warn' : ''}">${M.version}</span></div></div>
    </aside></div>`;
    mountViewer($('#slotG'));
    if (S.colorMode === 'pedido') S.colorMode = 'abc';
    $('#gcol').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; S.colorMode = b.dataset.c; $$('#gcol button').forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); };
    $('#gz').onchange = e => { S.twinZona = e.target.value; paint(); }; $('#gc').onchange = e => { S.twinClase = e.target.value; paint(); };
    const doSearch = () => search($('#gq').value); $('#gqb').onclick = doSearch; $('#gq').onkeydown = e => { if (e.key === 'Enter') doSearch(); };
    $('#gEd').onclick = e => { viewer.floorMode = !viewer.floorMode; e.currentTarget.setAttribute('aria-pressed', viewer.floorMode); toast(viewer.floorMode ? 'Modo edición: pulsa sobre un pasillo para bloquearlo' : 'Modo edición desactivado'); };
    $('#gEdR').onclick = () => { S.blocked = []; viewer.floorMode = false; rebuildMap(); };
    viewer.select(S.selHueco); drawRoutes(); renderContext();
  }
  function search(q) {
    q = q.trim().toUpperCase(); if (!q) return; let hi = -1;
    const U = D.ubic;
    if (q.startsWith('SKU')) { const s = D.sku.id.findIndex(x => x === q || x.endsWith(q.replace(/^SKU-?(SIM-?)?/, ''))); if (s >= 0) hi = D.ubToHueco[(S.simLayout || D.sku.loc0)[s]]; }
    else if (q.startsWith('UB')) { const u = U.id.findIndex(x => x === q || x.endsWith(q.replace(/^UB-?(SIM-?)?/, '').padStart(4, '0'))); if (u >= 0) hi = D.ubToHueco[u]; }
    else hi = D.huecos.findIndex(h => h.id === q || h.id === q + '-1');
    if (hi < 0) { toast('No se encuentra ' + q + ' en el modelo'); return; }
    S.selHueco = hi; viewer.select(hi); const h = D.huecos[hi]; viewer.focus((h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2); renderContext();
  }
  function renderContext() {
    const el = $('#ctx'); if (!el) return; const i = S.selHueco;
    if (i < 0) { el.innerHTML = `<h3>Ubicación seleccionada</h3><p class="muted" style="font-size:12.5px">Pulsa un hueco en la nave o busca un código.</p>`; return; }
    const h = D.huecos[i], b = M.bays[h.bay], u = h.ubic, lay = S.simLayout || D.sku.loc0;
    const skus = u >= 0 ? lay.map((x, s) => x === u ? s : -1).filter(s => s >= 0) : [];
    const dist = M.D.EXP[b.id];
    el.innerHTML = `<h3>Ubicación seleccionada</h3><dl class="kv" style="margin-top:8px">
      <dt>Código sintético</dt><dd class="mono">${u >= 0 ? D.ubic.id[u] : 'Sin asignar'}</dd><dt>Código geométrico</dt><dd class="mono">${h.id}</dd>
      <dt>Zona</dt><dd>${b.zone || 'Fila X (sin zona)'}</dd><dt>Área</dt><dd>${D.geo.racks.find(r => r.id === b.rack).area}</dd><dt>Fila de estantería</dt><dd>${b.rack}</dd><dt>Módulo</dt><dd class="mono">${b.id}</dd>
      <dt>Nivel</dt><dd>HTML ${h.level} · operativo ${h.level - 1}</dd>
      <dt>SKU asociados</dt><dd>${skus.length ? skus.map(s => `<span class="mono">${D.sku.id[s]}</span> <span class="badge ${S.abc.cl[s]}">${S.abc.cl[s]}</span>`).join('<br>') : '—'}</dd>
      <dt>Frecuencia de picking</dt><dd>${skus.length ? fmt(skus.reduce((a, s) => a + S.abc.f[s], 0)) + ' líneas (ventana ABC)' : '—'}</dd>
      <dt>Distancia modelada a expedición</dt><dd>${isFinite(dist) ? fmt(dist, 2) + ' m (grafo)' : 'Inalcanzable'}<br><span class="muted">HTML: ${fmt(b.distHTML, 2)} m</span></dd>
      <dt>Punto de acceso</dt><dd>x ${fmt(b.x, 2)} · z ${fmt(b.z, 2)} m · celda ${b.cell}</dd>
      <dt>Capacidad</dt><dd class="muted">No disponible</dd><dt>Peso máximo</dt><dd class="muted">No disponible</dd><dt>Stock</dt><dd class="muted">No disponible</dd><dt>Compatibilidad química</dt><dd class="muted">No disponible</dd>
      <dt>Estado de validación</dt><dd><span class="badge warn">Supuesto · pendiente</span></dd></dl>`;
  }

  // ------------------------------------------------------------------ 3 · Picking inteligente
  function vPicking(main) {
    main.innerHTML = `<div class="view full pick"><div class="pick-left">
      <div style="padding:10px 12px;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;gap:6px"><input id="pq" style="flex:1;height:32px;border-radius:6px;border:1px solid var(--line2);background:var(--panel2);padding:0 8px" placeholder="Buscar pedido (p. ej. 87 o PED-SIM-000087)" aria-label="Buscar pedido"><button class="btn icon" id="pqb" aria-label="Buscar pedido">${ic('search')}</button></div>
        <details><summary class="muted" style="cursor:pointer;font-size:12px">Filtros del histórico</summary><div style="margin-top:8px">${filterBar('fp')}</div></details>
        <div class="muted" style="font-size:11.5px" id="pcount"></div></div>
      <div class="vhead" style="grid-template-columns:minmax(0,1.5fr) .95fr .35fr .65fr .65fr"><span>Pedido</span><span>Fecha</span><span>Lín.</span><span style="text-align:right">A (m)</span><span style="text-align:right">B (m)</span></div>
      <div class="vlist" id="plist" style="flex:1;min-height:200px"></div></div>
      <div class="pick-right"><div id="slotP" style="display:grid;min-height:0"></div><div class="routebar" id="rbar"></div></div></div>`;
    mountViewer($('#slotP')); viewer.view('reset'); S.colorMode = 'pedido';
    const draw = () => {
      S.pids = filtrados(); $('#pcount').textContent = `${fmt(S.pids.length)} pedidos en el filtro · ${periodo()}`;
      const P_ = D.ped;
      S.vl = vlist($('#plist'), S.pids.length, 34, 'minmax(0,1.5fr) .95fr .35fr .65fr .65fr', k => { const i = S.pids[k]; return `<span class="mono" style="overflow:hidden;text-overflow:ellipsis">${pedCode(P_.id[i])}${P_.prio[i] ? ' <b style="color:var(--red)">!</b>' : ''}</span><span>${fDate(P_.tPed[i])}</span><span>${P_.n[i]}</span><span style="text-align:right">${fmt(D.res.A[i] / 100, 1)}</span><span style="text-align:right">${fmt(D.res.B[i] / 100, 1)}</span>`; }, k => selectOrder(S.pids[k]), () => S.pids.indexOf(S.sel));
    };
    bindFilters($('#fp'), draw); draw();
    const doQ = () => { const n = parseInt($('#pq').value.replace(/\D/g, ''), 10); const i = D.idToIdx.get(n); if (i == null) { toast('Pedido no encontrado'); return; } selectOrder(i); const k = S.pids.indexOf(i); if (k >= 0) S.vl.scrollTo(k); };
    $('#pqb').onclick = doQ; $('#pq').onkeydown = e => { if (e.key === 'Enter') doQ(); };
    if (S.sel >= 0) { const k = S.pids.indexOf(S.sel); if (k >= 0) S.vl.scrollTo(k); }
    renderRouteBar(); drawRoutes();
    if (S.anim) { S.anim.playing = false; renderAnimInfo(); }
  }
  function selectOrder(i, opts = {}) {
    S.sel = i; stopAnim(); S.route = null; S.opStep = 0; S.colorMode = 'pedido'; paint();
    if (S.vl) S.vl.draw();
    if (opts.calc !== false) calcRuta(i);
    renderRouteBar(); drawRoutes();
  }
  function renderRouteBar() {
    const el = $('#rbar'); if (!el) return; const i = S.sel;
    if (i < 0) { el.innerHTML = `<p class="muted" style="margin:0">Selecciona un pedido del histórico para localizar sus referencias y calcular el recorrido.</p>`; return; }
    const P_ = D.ped, r = S.route, lay = curLayout(); const p = M.paradas(i, lay);
    const head = `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b class="mono">${pedCode(P_.id[i])}</b>
      <span class="muted">${fDate(P_.tPed[i])} ${fTime(P_.tPed[i])} · ${cliCode(P_.cli[i])} · R${P_.ruta[i]} · salida ${P_.obj[i] ? '13:00' : '06:00'} · ${P_.n[i]} líneas · ${p.paradas.length} paradas</span>
      <span class="badge ${['ok', 'warn', 'err'][D.estado[i]]}">${ESTADOS[D.estado[i]]}</span>${P_.prio[i] ? '<span class="badge err">Urgente</span>' : ''}<span class="sp" style="flex:1"></span>
      <label class="f" style="flex-direction:row;align-items:center;gap:6px">Ubicaciones<select id="lay"><option value="A" ${S.layoutSel === 'A' ? 'selected' : ''}>Mapeo inicial (A/B)</option><option value="C" ${S.layoutSel === 'C' ? 'selected' : ''}>Propuesta ABC (C)</option><option value="D" ${S.layoutSel === 'D' ? 'selected' : ''}>ABC dinámico del mes (D)</option>${S.simLayout ? `<option value="sim" ${S.layoutSel === 'sim' ? 'selected' : ''}>Reubicación simulada (ABC)</option>` : ''}</select></label>
      <button class="btn pri sm" id="bCalc">${ic('route')}Calcular recorrido</button></div>`;
    let body = '';
    if (r && r.i === i) {
      const aho = r.A.len - r.B.len, best = Math.min(r.A.len, r.B.len);
      const pyOK = r.py ? (Math.round(r.A.len * 100) === Math.round(r.py.A * 100) && Math.round(r.B.len * 100) === Math.round(r.py.B * 100)) : null;
      body = `<div class="cmp">
        <div class="c"><div class="l">Distancia inicial (A)</div><div class="v">${fmt(r.A.len, 1)} m</div></div>
        <div class="c"><div class="l">Vecino más cercano</div><div class="v">${fmt(r.B.lenNN, 1)} m</div></div>
        <div class="c"><div class="l">Optimizada (2-opt)</div><div class="v" style="color:var(--green)">${fmt(r.B.len, 1)} m</div></div>
        <div class="c"><div class="l">Metros ahorrados</div><div class="v ${aho >= 0 ? 'pos' : 'neg'}">${fmt(aho, 1)} m</div></div>
        <div class="c"><div class="l">Ahorro</div><div class="v ${aho >= 0 ? 'pos' : 'neg'}">${pct(r.A.len ? aho / r.A.len * 100 : 0)}</div></div>
        <div class="c"><div class="l">Metros por línea</div><div class="v">${fmt(best / P_.n[i], 2)}</div></div>
        <div class="c"><div class="l">Tiempo de cálculo</div><div class="v">${fmt(r.tSeq + r.tAst, 1)} ms</div></div>
      </div>
      ${r.mejor === 'A' ? `<div class="note warn">La heurística da una ruta ${fmt(r.B.len - r.A.len, 1)} m más larga que la regla de referencia en este pedido; se recomienda la alternativa válida más corta (A).</div>` : ''}
      <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12px">
        <span class="badge ${r.vB.ok ? 'ok' : 'err'}">${r.vB.ok ? ic('check') + ' Ruta optimizada válida' : 'Ruta no válida: ' + esc(r.vB.errores.join('; '))}</span>
        <span class="badge ${r.vA.ok ? 'ok' : 'err'}">${r.vA.ok ? 'Ruta base válida' : 'Base no válida'}</span>
        <span class="badge">A* (heurística octil) · Dijkstra de control · VMC + 2-opt</span><span class="badge mono">${r.ver}</span>
        ${pyOK === null ? `<span class="badge warn">Sin referencia Python para este mapa o ubicación</span>` : `<span class="badge ${pyOK ? 'ok' : 'err'}">${pyOK ? 'Coincide con el motor Python' : 'Difiere del motor Python'}</span>`}
        ${p.exc.length ? `<span class="badge err">${p.exc.length} líneas en excepción</span>` : ''}</div>
      <div class="anim"><div class="seg" id="show">${[['opt', 'Optimizada'], ['base', 'Base'], ['ambas', 'Comparar']].map(([k, t]) => `<button data-s="${k}" aria-pressed="${S.show === k}">${t}</button>`).join('')}</div>
        <button class="btn sm grn" id="bPlay">${ic('play')}Reproducir</button><button class="btn sm" id="bRst">${ic('reset')}Reiniciar</button><button class="btn sm" id="bNext">${ic('skip')}Siguiente parada</button>
        <div class="seg">${[1, 2, 4].map(s => `<button data-sp="${s}" aria-pressed="${(S.anim ? S.anim.speed : 1) === s}">x${s}</button>`).join('')}</div>
        <button class="btn sm" id="bOp">${ic('tablet')}Abrir en modo operario</button></div>
      <div id="animInfo"><div class="seq">${r.B.seq.map((m, k) => `<span>${k + 1} · ${m}</span>`).join('')}</div></div>
      <details><summary class="muted" style="cursor:pointer;font-size:12px">Líneas del pedido y trazabilidad (pedido → SKU → UB-SIM → hueco → módulo → nodo)</summary><div class="tw" style="margin-top:6px"><table><thead><tr><th>Línea</th><th>SKU</th><th>Clase</th><th class="n">Ud. ped.</th><th class="n">Ud. serv.</th><th>UB-SIM</th><th>Hueco</th><th>Módulo</th><th class="n">Nivel op.</th><th class="n">Nodo</th></tr></thead><tbody>
        ${Array.from({ length: P_.n[i] }, (_, j) => { const k = P_.l0[i] + j, s = D.lin.sku[k], u = lay[s], b = M.bays[D.ubic.bay[u]]; return `<tr><td class="mono">L${String(j + 1).padStart(2, '0')}</td><td class="mono">${D.sku.id[s]}</td><td><span class="badge ${S.abc.clHist[s]}">${S.abc.clHist[s]}</span></td><td class="n">${D.lin.ped[k]}</td><td class="n">${D.lin.serv[k]}</td><td class="mono">${D.ubic.id[u]}</td><td class="mono">${D.ubic.geo[u]}</td><td class="mono">${b.id}</td><td class="n">${D.ubic.nivelOp[u]}</td><td class="n">${b.cell}</td></tr>`; }).join('')}
      </tbody></table></div></details>`;
    } else body = `<p class="muted" style="margin:0">Las ${p.paradas.length} ubicaciones del pedido están resaltadas en verde. Pulsa «Calcular recorrido».</p>`;
    el.innerHTML = head + body;
    $('#bCalc').onclick = () => { calcRuta(i); renderRouteBar(); drawRoutes(); };
    $('#lay').onchange = e => { S.layoutSel = e.target.value; stopAnim(); S.route = null; paint(); calcRuta(i); renderRouteBar(); drawRoutes(); };
    if (!r || r.i !== i) return;
    $('#show').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; S.show = b.dataset.s; $$('#show button').forEach(x => x.setAttribute('aria-pressed', x === b)); drawRoutes(); if (S.anim) startAnim(S.show === 'base' ? 'A' : 'B'); };
    $('#bPlay').onclick = () => { if (!S.anim || S.anim.done) startAnim(S.show === 'base' ? 'A' : 'B'); else { S.anim.playing = !S.anim.playing; renderAnimInfo(); } };
    $('#bRst').onclick = () => startAnim(S.show === 'base' ? 'A' : 'B');
    $('#bNext').onclick = () => { if (!S.anim) startAnim(S.show === 'base' ? 'A' : 'B'); const a = S.anim; if (a.next < a.stopAt.length) { a.d = a.stopAt[a.next]; a.pause = 0.01; placeOp(); } };
    $$('[data-sp]').forEach(b => b.onclick = () => { if (!S.anim) startAnim(S.show === 'base' ? 'A' : 'B'); S.anim.speed = +b.dataset.sp; renderAnimInfo(); });
    $('#bOp').onclick = () => go('operario');
    if (S.anim) renderAnimInfo();
  }

  // ------------------------------------------------------------------ 4 · Optimización ABC
  function vABC(main) {
    const A = S.abc, nA = A.cl.filter(c => c === 'A').length, nB = A.cl.filter(c => c === 'B').length, nC = A.cl.length - nA - nB;
    const lin = c => { let t = 0; A.cl.forEach((x, s) => { if (x === c) t += A.f[s]; }); return t; };
    const cambios = A.clPrev ? A.cl.map((c, s) => c !== A.clPrev[s] ? s : -1).filter(s => s >= 0) : [];
    const hz = hallazgos(); const sub = c => cambios.filter(s => A.clPrev[s] + A.cl[s] === c).length;
    const winOpts = [['hist', 'Histórico completo'], ['13s', 'Ventana móvil 13 semanas'], ['4s', 'Últimas 4 semanas'], ...D.meta.meses.map(m => [m, 'Mes · ' + MESES[m]])];
    // curva de Pareto
    let acc = 0; const curve = []; A.orden.forEach((s, k) => { acc += A.f[s]; if (k % 18 === 0 || k === A.orden.length - 1) curve.push(A.tot ? acc / A.tot * 100 : 0); });
    main.innerHTML = `<div class="view">
      <div class="filters"><label class="f">Ventana temporal<select id="aw">${winOpts.map(([k, t]) => `<option value="${k}" ${S.abcWin === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <div class="f" style="min-width:220px">Umbral A: <b id="uaV">${Math.round(S.ua * 100)} %</b><input type="range" id="ua" min="50" max="95" value="${Math.round(S.ua * 100)}"></div>
        <div class="f" style="min-width:220px">Umbral B: <b id="ubV">${Math.round(S.ub * 100)} %</b><input type="range" id="ub" min="55" max="99" value="${Math.round(S.ub * 100)}"></div>
        <span class="muted" style="font-size:12px">${fDate(A.d0 * 1440)} – ${fDate(A.d1 * 1440)} · ${fmt(A.tot)} líneas</span></div>
      <div class="kpis">
        <div class="kpi"><span class="l"><span class="badge A">A</span> referencias</span><span class="v">${fmt(nA)}</span><span class="s">${pct(A.tot ? lin('A') / A.tot * 100 : 0)} de las líneas</span></div>
        <div class="kpi"><span class="l"><span class="badge B">B</span> referencias</span><span class="v">${fmt(nB)}</span><span class="s">${pct(A.tot ? lin('B') / A.tot * 100 : 0)} de las líneas</span></div>
        <div class="kpi"><span class="l"><span class="badge C">C</span> referencias</span><span class="v">${fmt(nC)}</span><span class="s">${pct(A.tot ? lin('C') / A.tot * 100 : 0)} · ${A.f.filter(x => x === 0).length} sin movimiento</span></div>
        <div class="kpi"><span class="l">Cambios de clase</span><span class="v">${A.clPrev ? fmt(cambios.length) : '—'}</span><span class="s">${A.clPrev ? `vs ventana anterior · A→B ${sub('AB')} · B→A ${sub('BA')} · →C ${sub('AC') + sub('BC')}` : 'Sin ventana anterior equivalente'}</span></div>
        <div class="kpi"><span class="l">A lejos de expedición</span><span class="v">${fmt(hz.lejos.length)}</span><span class="s">A en el 50 % de huecos más lejanos</span></div>
        <div class="kpi"><span class="l">C en huecos preferentes</span><span class="v">${fmt(hz.pref.length)}</span><span class="s">C en el 20 % de huecos más cercanos</span></div>
      </div>
      <div class="grid g2">
        <section class="panel"><header><h3>Curva de Pareto por líneas</h3></header><div class="body chart">${svgLine(curve.map((_, k) => fmt(Math.min(1800, k * 18))), [curve], { colors: [cssv('--green')], fmtV: v => fmt(v) + '%', labelEvery: 20 })}<p class="muted" style="font-size:11.5px;margin:4px 0 0">Eje X: referencias ordenadas por nº de líneas. Corte A: primer ${Math.round(S.ua * 100)} %; B: hasta ${Math.round(S.ub * 100)} %.</p></div></section>
        <section class="panel"><header><h3>Mapa de calor en la nave</h3><span class="sp"></span><div class="seg" id="acol">${[['abc', 'ABC'], ['freq', 'Frecuencia'], ['cambios', 'Cambios'], ['prop', 'Propuestas']].map(([k, t]) => `<button data-c="${k}" aria-pressed="${S.colorMode === k}">${t}</button>`).join('')}</div></header><div id="slotA" style="display:grid;height:340px"></div></section>
      </div>
      <section class="panel"><header><h3>Propuestas de reubicación</h3><span class="sp"></span>
        <label class="f" style="flex-direction:row;align-items:center;gap:6px">Pares<input type="number" id="np" value="${S.np || 15}" min="1" max="60" style="width:60px"></label>
        <button class="btn sm" id="bGen">Generar propuestas</button><button class="btn sm vio" id="bSim" ${S.proposals.length ? '' : 'disabled'}>Simular reubicación y recalcular</button></header>
        <div class="body"><p class="note sim" style="margin:0 0 10px">Cada propuesta intercambia un SKU A situado lejos con un SKU C que ocupa un hueco preferente. No hay datos de capacidad, peso, volumen ni compatibilidad química: todas quedan como «Simulada — pendiente de validación» y no se ejecuta ningún traslado.</p>
        <div class="tw" id="ptab"></div><div id="psim" style="margin-top:10px"></div></div></section>
      <div class="grid g2">
        <section class="panel"><header><h3>Referencias que cambian de clase</h3><span class="sp"></span><span class="muted">${cambios.length}</span></header><div class="body tw" style="max-height:280px;overflow:auto">${A.clPrev ? tableSkus(cambios.slice(0, 200), s => `<span class="badge ${A.clPrev[s]}">${A.clPrev[s]}</span> → <span class="badge ${A.cl[s]}">${A.cl[s]}</span>`) : '<p class="muted">Elige un mes, 4 o 13 semanas para comparar con la ventana anterior.</p>'}</div></section>
        <section class="panel"><header><h3>Registro de decisiones</h3></header><div class="body tw" style="max-height:280px;overflow:auto">${S.log.length ? `<table><thead><tr><th>Fecha</th><th>Acción</th><th>Mapa</th><th>Estado</th></tr></thead><tbody>${S.log.map(l => `<tr><td>${l.t}</td><td style="white-space:normal">${esc(l.a)}</td><td class="mono">${l.v}</td><td><span class="badge warn">${l.e}</span></td></tr>`).join('')}</tbody></table>` : '<p class="muted">Sin simulaciones registradas en esta sesión.</p>'}</div></section>
      </div></div>`;
    mountViewer($('#slotA')); viewer.view('reset'); if (!['abc', 'freq', 'cambios', 'prop'].includes(S.colorMode)) S.colorMode = 'abc'; paint(); viewer.setRoutes([]); viewer.setOperator(null);
    $('#acol').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; S.colorMode = b.dataset.c; $$('#acol button').forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); };
    $('#aw').onchange = e => { S.abcWin = e.target.value; computeABC(); S.proposals = []; S.lastSim = null; S.simLayout = null; vABC(main); };
    const th = () => { let a = +$('#ua').value / 100, b = +$('#ub').value / 100; if (b <= a) b = Math.min(0.99, a + 0.01); S.ua = a; S.ub = b; computeABC(); S.proposals = []; S.lastSim = null; S.simLayout = null; vABC(main); };
    $('#ua').onchange = th; $('#ub').onchange = th; $('#ua').oninput = e => $('#uaV').textContent = e.target.value + ' %'; $('#ub').oninput = e => $('#ubV').textContent = e.target.value + ' %';
    $('#bGen').onclick = () => { S.np = +$('#np').value || 15; genProposals(S.np); vABC(main); };
    $('#bSim').onclick = () => simularReubicacion();
    renderProposals(); if (S.lastSim) renderSim(S.lastSim);
  }
  function tableSkus(list, extra) { return `<table><thead><tr><th>SKU</th><th>Cambio</th><th class="n">Líneas</th><th>Ubicación</th></tr></thead><tbody>${list.map(s => `<tr><td class="mono">${D.sku.id[s]}</td><td>${extra(s)}</td><td class="n">${S.abc.f[s]}</td><td class="mono">${D.ubic.geo[D.sku.loc0[s]]}</td></tr>`).join('')}</tbody></table>`; }
  function genProposals(n) {
    const hz = hallazgos(), k = Math.min(n, hz.lejos.length, hz.pref.length); S.proposals = [];
    for (let j = 0; j < k; j++) S.proposals.push({ a: hz.lejos[j], c: hz.pref[j], on: true, estado: 'Simulada — pendiente de validación' });
    S.simLayout = null; S.lastSim = null; if (S.layoutSel === 'sim') S.layoutSel = 'A';
  }
  function renderProposals() {
    const el = $('#ptab'); if (!el) return; const lay = D.sku.loc0, U = D.ubic, dE = u => M.D.EXP[M.bays[U.bay[u]].id];
    if (!S.proposals.length) { el.innerHTML = '<p class="muted" style="margin:0">Pulsa «Generar propuestas» para emparejar referencias A lejanas con referencias C en huecos preferentes.</p>'; return; }
    el.innerHTML = `<table><thead><tr><th></th><th>SKU A (lejos)</th><th class="n">Líneas</th><th>De → a</th><th class="n">Δ dist. (m)</th><th>SKU C (preferente)</th><th class="n">Líneas</th><th>Capacidad / peso / químicos</th><th>Estado</th></tr></thead><tbody>
      ${S.proposals.map((p, j) => `<tr><td><input type="checkbox" data-p="${j}" ${p.on ? 'checked' : ''} aria-label="Incluir propuesta ${j + 1}"></td><td class="mono">${D.sku.id[p.a]}</td><td class="n">${S.abc.f[p.a]}</td><td class="mono">${U.geo[lay[p.a]]} → ${U.geo[lay[p.c]]}</td><td class="n pos">${fmt(dE(lay[p.c]) - dE(lay[p.a]), 1)}</td><td class="mono">${D.sku.id[p.c]}</td><td class="n">${S.abc.f[p.c]}</td><td class="muted">No disponible</td><td><span class="badge warn">${p.estado}</span></td></tr>`).join('')}</tbody></table>`;
    $$('[data-p]', el).forEach(c => c.onchange = () => { S.proposals[+c.dataset.p].on = c.checked; paint(); });
  }
  function simularReubicacion() {
    const act = S.proposals.filter(p => p.on); if (!act.length) { toast('No hay propuestas seleccionadas'); return; }
    const t0 = now(); const lay = Int32Array.from(D.sku.loc0); const touched = new Set();
    for (const p of act) { const ua = lay[p.a]; lay[p.a] = lay[p.c]; lay[p.c] = ua; touched.add(p.a); touched.add(p.c); }
    const P_ = D.ped, L = D.lin; let before = 0, after = 0, n = 0, nl = 0, mej = 0, emp = 0;
    for (let i = 0; i < D.nP; i++) {
      let hit = false; for (let k = P_.l0[i]; k < P_.l0[i] + P_.n[i]; k++) if (touched.has(L.sku[k])) { hit = true; break; } if (!hit) continue;
      const b0 = M.rutaB(i, D.sku.loc0).len, b1 = M.rutaB(i, lay).len; before += b0; after += b1; n++; nl += P_.n[i]; if (b1 < b0 - 1e-9) mej++; else if (b1 > b0 + 1e-9) emp++;
    }
    let totB = 0; for (let i = 0; i < D.nP; i++) totB += D.res.B[i] / 100; if (mapaEditado()) totB = NaN;
    S.simLayout = Array.from(lay); S.lastSim = { pares: act.length, n, nl, before, after, mej, emp, ms: now() - t0, totB, ver: M.version, win: S.abcWin };
    S.log.unshift({ t: new Date().toLocaleString('es-ES'), a: `Intercambio de ${act.length} pares A↔C · ${n} pedidos recalculados · ${fmt(before - after, 1)} m menos (política B)`, v: M.version, e: 'Simulada — pendiente de validación' });
    S.colorMode = 'prop'; vABC($('#main'));
  }
  function renderSim(r) {
    $('#psim').innerHTML = `<div class="cmp">
      <div class="c"><div class="l">Pedidos afectados</div><div class="v">${fmt(r.n)}</div></div><div class="c"><div class="l">Metros antes (B)</div><div class="v">${fmt(r.before, 0)}</div></div>
      <div class="c"><div class="l">Metros después (B)</div><div class="v" style="color:var(--green)">${fmt(r.after, 0)}</div></div><div class="c"><div class="l">Ahorro en afectados</div><div class="v pos">${pct(r.before ? (1 - r.after / r.before) * 100 : 0)}</div></div>
      <div class="c"><div class="l">Ahorro sobre el total B</div><div class="v">${isFinite(r.totB) ? pct((r.before - r.after) / r.totB * 100, 2) : '—'}</div></div><div class="c"><div class="l">Mejoran / empeoran</div><div class="v">${fmt(r.mej)} / ${fmt(r.emp)}</div></div>
      <div class="c"><div class="l">Tiempo de cálculo</div><div class="v">${fmt(r.ms, 0)} ms</div></div></div>
      <p class="muted" style="font-size:12px;margin:8px 0 0">${r.pares} intercambios simulados sobre ${r.ver}. Puedes ver cualquier pedido con estas ubicaciones en Picking inteligente eligiendo «Reubicación simulada (ABC)».</p>`;
  }

  // ------------------------------------------------------------------ 5 · Analítica y simulación
  function vAnalitica(main) {
    const R = D.resumen, sc = [['A', 'A · Referencia (lista por pasillo y altura)'], ['NN', 'Vecino más cercano (sin 2-opt)'], ['B', 'B · VMC + 2-opt'], ['Bmejor', 'B con alternativa más corta'], ['C', 'C · Rutas + ABC (histórico)'], ['D', 'D · ABC dinámico mensual']];
    main.innerHTML = `<div class="view">
      <p class="note sim" style="margin:0">Resultados [SIM] calculados por el motor Python sobre los ${fmt(R.pedidos)} pedidos y ${fmt(R.lineas)} líneas del escenario sintético, con el grafo ${esc(R.version_grafo)} (generado ${esc(R.generado)}). No son resultados reales de Darlim ni se mezclan con el experimento de 160 pedidos.</p>
      <section class="panel"><header><h3>Comparación de escenarios · histórico completo</h3></header><div class="body tw"><table><thead><tr><th>Escenario</th><th class="n">Metros totales</th><th class="n">Medio / pedido</th><th class="n">Por línea</th><th class="n">Reducción vs A</th><th class="n">P10</th><th class="n">P50</th><th class="n">P90</th><th class="n">Cálculo (s)</th></tr></thead><tbody>
        ${sc.map(([k, t]) => { const x = R[k]; return `<tr><td>${t}</td><td class="n">${fmt(x.metros_totales)}</td><td class="n">${fmt(x.metros_medios_pedido, 1)}</td><td class="n">${fmt(x.metros_por_linea, 2)}</td><td class="n ${x.reduccion_vs_A_pct > 0 ? 'pos' : ''}">${k === 'A' ? '—' : pct(x.reduccion_vs_A_pct, 2)}</td><td class="n">${fmt(x.p10, 1)}</td><td class="n">${fmt(x.p50, 1)}</td><td class="n">${fmt(x.p90, 1)}</td><td class="n">${x.tiempo_calculo_s == null ? '—' : fmt(x.tiempo_calculo_s, 2)}</td></tr>`; }).join('')}
      </tbody></table><p class="muted" style="font-size:12px;margin:8px 0 0">Rutas válidas: ${pct(R.rutas_validas_pct)} · B más larga que A en ${fmt(R.B_peor_que_A)} pedidos (${pct(R.B_peor_que_A / R.pedidos * 100, 2)}) · C más larga que A en ${fmt(R.C_peor_que_A)} (${pct(R.C_peor_que_A / R.pedidos * 100, 1)}) · 2-opt peor que su secuencia inicial: ${R.B_peor_que_NN} pedidos. Tiempo de cálculo = secuenciación sobre la matriz de distancias precalculada.</p></div></section>
      ${filterBar('fa')}
      <div class="grid g2" id="aCharts"></div>
      <section class="panel"><header><h3>Escenario D · ABC dinámico y coste de reubicar</h3><span class="sp"></span>
        <label class="f" style="flex-direction:row;align-items:center;gap:6px">min por reubicación<input type="number" id="mr" value="${S.minReub}" min="0" step="0.5" style="width:64px"></label>
        <label class="f" style="flex-direction:row;align-items:center;gap:6px">velocidad (m/s)<input type="number" id="vel" value="${S.vel}" min="0.3" step="0.1" style="width:64px"></label></header><div class="body tw" id="dtab"></div></section>
      <section class="panel"><header><h3>Recalcular en el navegador (trabajo bajo demanda)</h3><span class="sp"></span><button class="btn sm" id="jRun">Recalcular pedidos filtrados</button><button class="btn sm" id="jStop" disabled>Cancelar</button></header><div class="body" id="job"><p class="muted" style="margin:0">Repite el cálculo de los escenarios A y B con el motor JavaScript sobre los pedidos del filtro y lo contrasta pedido a pedido con el motor Python. El resultado se conserva en este navegador.</p></div></section>
      <section class="panel"><header><h3>Experimento académico previo · 160 pedidos (maqueta independiente)</h3><span class="sp"></span><span class="badge">semilla 20261123</span></header><div class="body" id="e160"></div></section></div>`;
    bindFilters($('#fa'), () => fillAnalitica()); fillAnalitica();
    $('#mr').onchange = e => { S.minReub = +e.target.value || 0; fillD(); }; $('#vel').onchange = e => { S.vel = +e.target.value || 1; fillD(); };
    $('#jRun').onclick = runJob; $('#jStop').onclick = () => { if (S.jobs) S.jobs.cancel = true; };
    try { const j = JSON.parse(localStorage.getItem('darlim-job') || 'null'); if (j) $('#job').innerHTML = jobHTML(j) + '<p class="muted" style="font-size:11.5px">Resultado conservado de una ejecución anterior.</p>'; } catch (e) { }
    fillD(); fill160();
  }
  function fillAnalitica() {
    const ids = filtrados(); const P_ = D.ped; const bySize = Array.from({ length: 12 }, () => [0, 0, 0, 0, 0]);
    const binsB = new Array(14).fill(0), binsC = new Array(14).fill(0); const edges = [-40, -30, -20, -10, -0.001, 0.001, 10, 20, 30, 40, 50, 60, 70];
    const bin = v => { let k = 0; while (k < edges.length && v >= edges[k]) k++; return k; };
    let tA = 0, tB = 0, tC = 0, nl = 0;
    for (const i of ids) {
      const a = D.res.A[i] / 100, b = D.res.B[i] / 100, c = D.res.C[i] / 100, d = D.res.D[i] / 100; const s = bySize[P_.n[i] - 1];
      s[0] += a; s[1] += b; s[2] += c; s[3] += d; s[4]++; tA += a; tB += b; tC += c; nl += P_.n[i];
      if (a > 0) { binsB[bin((a - b) / a * 100)]++; binsC[bin((a - c) / a * 100)]++; }
    }
    const lab = ['<−40', '−40', '−30', '−20', '−10', '0', '0–10', '10', '20', '30', '40', '50', '60', '≥70'];
    const cols = [cssv('--amber'), cssv('--green'), cssv('--violet'), cssv('--blue')];
    $('#aCharts').innerHTML = `
      <section class="panel"><header><h3>Metros medios por pedido según tamaño</h3></header><div class="body chart">${svgLine(bySize.map((_, k) => String(k + 1)), [0, 1, 2, 3].map(j => bySize.map(s => s[4] ? s[j] / s[4] : 0)), { colors: cols, area: false })}${legend([[cols[0], 'A'], [cols[1], 'B'], [cols[2], 'C'], [cols[3], 'D']])}<p class="muted" style="font-size:11.5px;margin:4px 0 0">Eje X: líneas por pedido · ${fmt(ids.length)} pedidos filtrados · reducción B ${pct(tA ? (1 - tB / tA) * 100 : 0)} · C ${pct(tA ? (1 - tC / tA) * 100 : 0)}</p></div></section>
      <section class="panel"><header><h3>Distribución del ahorro por pedido (% vs A)</h3></header><div class="body chart">${svgBars(lab.map((l, k) => ({ label: l, v: [binsB[k], binsC[k]] })), { colors: [cols[1], cols[2]] })}${legend([[cols[1], 'B vs A'], [cols[2], 'C vs A']])}<p class="muted" style="font-size:11.5px;margin:4px 0 0">Barras a la izquierda del 0: pedidos en los que el escenario recorre más que A.</p></div></section>`;
  }
  function fillD() {
    const R = D.resumen, el = $('#dtab'); if (!el) return;
    el.innerHTML = `<table><thead><tr><th>Mes</th><th class="n">Líneas</th><th class="n">Metros B</th><th class="n">Metros C</th><th class="n">Metros D</th><th class="n">Ahorro D vs B (m)</th><th class="n">Reubicaciones D</th><th class="n">Minutos de reubicación</th><th class="n">Minutos de marcha ahorrados</th><th class="n">Balance (min)</th></tr></thead><tbody>
      ${R.por_mes.map(m => { const re = R.reubicaciones_D[m.mes] || 0, mins = re * S.minReub, sav = (m.B_m - m.D_m) / S.vel / 60; return `<tr><td>${MESES[m.mes]}</td><td class="n">${fmt(m.lineas)}</td><td class="n">${fmt(m.B_m)}</td><td class="n">${fmt(m.C_m)}</td><td class="n">${fmt(m.D_m)}</td><td class="n">${fmt(m.B_m - m.D_m)}</td><td class="n">${fmt(re)}</td><td class="n">${fmt(mins)}</td><td class="n">${fmt(sav)}</td><td class="n ${sav - mins >= 0 ? 'pos' : 'neg'}">${fmt(sav - mins)}</td></tr>`; }).join('')}</tbody></table>
      <p class="muted" style="font-size:12px;margin:8px 0 0">D reubica cada mes por clases con la frecuencia del mes anterior (fuera de muestra) y solo mueve los SKU fuera de su zona; julio usa el mapeo inicial. C usa la frecuencia del histórico completo (en muestra), por eso es una cota optimista. Minutos por reubicación y velocidad de marcha son supuestos editables [S]; la marcha no incluye búsqueda, lectura ni manipulación.</p>`;
  }
  function fill160() {
    const e = D.exp160, n = e.lineas.length, s = k => e[k].reduce((a, b) => a + b, 0), lA = s('escenario_A_m'), lB = s('escenario_B_m'), lC = s('escenario_C_m'), nl = s('lineas');
    const worseB = e.escenario_B_m.filter((v, i) => v > e.escenario_A_m[i]).length, worseC = e.escenario_C_m.filter((v, i) => v > e.escenario_A_m[i]).length;
    $('#e160').innerHTML = `<div class="grid g2"><div class="tw"><table><thead><tr><th>Indicador</th><th class="n">A</th><th class="n">B</th><th class="n">C</th></tr></thead><tbody>
      <tr><td>Metros totales</td><td class="n">${fmt(lA)}</td><td class="n">${fmt(lB)}</td><td class="n">${fmt(lC)}</td></tr>
      <tr><td>Metros medios por pedido</td><td class="n">${fmt(lA / n, 1)}</td><td class="n">${fmt(lB / n, 1)}</td><td class="n">${fmt(lC / n, 1)}</td></tr>
      <tr><td>Metros por línea</td><td class="n">${fmt(lA / nl, 2)}</td><td class="n">${fmt(lB / nl, 2)}</td><td class="n">${fmt(lC / nl, 2)}</td></tr>
      <tr><td>Reducción frente a A</td><td class="n">—</td><td class="n">${pct((1 - lB / lA) * 100)}</td><td class="n">${pct((1 - lC / lA) * 100)}</td></tr>
      <tr><td>Pedidos peores que A</td><td class="n">—</td><td class="n">${worseB}</td><td class="n">${worseC}</td></tr></tbody></table></div>
      <p class="note">Maqueta de la memoria: nave simplificada de 6 pasillos, 72 posiciones y 180 referencias (Anexo C). Se recalcula aquí desde <span class="mono">Resultados_simulacion_Darlim.csv</span> y se mantiene separada de la simulación de 16.198 pedidos: sus porcentajes no se trasladan al nuevo escenario.</p></div>`;
  }
  function jobHTML(j) { return `<div class="cmp"><div class="c"><div class="l">Pedidos</div><div class="v">${fmt(j.n)}</div></div><div class="c"><div class="l">Metros A</div><div class="v">${fmt(j.a, 0)}</div></div><div class="c"><div class="l">Metros B</div><div class="v">${fmt(j.b, 0)}</div></div><div class="c"><div class="l">Reducción</div><div class="v pos">${pct(j.a ? (1 - j.b / j.a) * 100 : 0, 2)}</div></div><div class="c"><div class="l">Coinciden con Python</div><div class="v">${j.py == null ? '—' : fmt(j.py) + ' / ' + fmt(j.n)}</div></div><div class="c"><div class="l">Tiempo</div><div class="v">${fmt(j.ms / 1000, 1)} s</div></div></div><p class="muted" style="font-size:11.5px;margin:6px 0 0">Mapa ${esc(j.ver)} · ${esc(j.t)}${j.cancel ? ' · cancelado' : ''}</p>`; }
  function runJob() {
    const ids = filtrados(); const j = { n: 0, a: 0, b: 0, py: mapaEditado() ? null : 0, ms: 0, ver: M.version, t: new Date().toLocaleString('es-ES') }; S.jobs = { cancel: false };
    $('#jRun').disabled = true; $('#jStop').disabled = false; const t0 = now(); let k = 0;
    const step = () => {
      const end = Math.min(ids.length, k + 400);
      for (; k < end; k++) { const i = ids[k]; const a = M.rutaA(i, D.sku.loc0).len, b = M.rutaB(i, D.sku.loc0).len; j.a += a; j.b += b; j.n++; if (j.py != null && Math.round(a * 100) === D.res.A[i] && Math.round(b * 100) === D.res.B[i]) j.py++; }
      j.ms = now() - t0; const el = $('#job'); if (!el) return;
      el.innerHTML = `<div class="progress" role="progressbar" aria-valuenow="${k}" aria-valuemax="${ids.length}"><i style="width:${ids.length ? k / ids.length * 100 : 100}%"></i></div><p class="muted" style="font-size:12px">${fmt(k)} / ${fmt(ids.length)} pedidos</p>` + jobHTML(j);
      if (S.jobs.cancel || k >= ids.length) { j.cancel = S.jobs.cancel; $('#jRun').disabled = false; $('#jStop').disabled = true; try { localStorage.setItem('darlim-job', JSON.stringify(j)); } catch (e) { } return; }
      setTimeout(step, 0);
    };
    step();
  }

  // ------------------------------------------------------------------ Modo operario
  function vOperario(main) {
    if (S.sel < 0) { const i = demoOrder(); S.sel = i; }
    if (!S.route || S.route.i !== S.sel) calcRuta(S.sel);
    const r = S.route, seq = r.mejor === 'A' ? r.A.seq : r.B.seq, cam = r.mejor === 'A' ? r.camA : r.camB, por = (r.mejor === 'A' ? r.A : r.B).p.porModulo;
    const k = S.opStep, done = k >= seq.length, mod = done ? null : seq[k], lines = mod ? por[mod] : [];
    const tr = cam.tramos[k] || cam.tramos[cam.tramos.length - 1];
    const c0 = cellXZ(cam.cells[tr.inicio]), c1 = cellXZ(cam.cells[Math.min(cam.cells.length - 1, tr.inicio + 3)]);
    const ang = Math.atan2(c1[1] - c0[1], c1[0] - c0[0]) * 180 / Math.PI + 90;
    const b = mod ? M.bays[M.bayIdx[mod]] : null; const P_ = D.ped, i = S.sel;
    const totU = Object.values(por).flat().length, doneU = seq.slice(0, k).reduce((a, m) => a + por[m].length, 0);
    main.innerHTML = `<div class="view"><div class="op">
      <div class="card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:200px"><div class="muted">Pedido activo</div><div style="font-size:22px;font-weight:700" class="mono">${pedCode(P_.id[i])}</div><div class="muted">R${P_.ruta[i]} · salida ${P_.obj[i] ? '13:00' : '06:00'} · ${P_.n[i]} líneas · ${seq.length} paradas · ${fmt(Math.min(r.A.len, r.B.len), 0)} m</div></div>
        <button class="btn" id="oPick">${ic('list')}Cambiar pedido</button></div>
      <div class="card" style="display:flex;flex-direction:column;gap:8px"><div style="display:flex;justify-content:space-between;font-size:14px"><span>Progreso</span><b>${doneU} / ${totU} líneas</b></div><div class="progress"><i style="width:${totU ? doneU / totU * 100 : 0}%"></i></div></div>
      ${done ? `<div class="card" style="text-align:center"><div class="big" style="color:var(--green)">Vuelta a expedición</div><p class="muted">Recogida simulada completada. ${fmt(Math.min(r.A.len, r.B.len), 1)} m modelados.</p><button class="btn grn" id="oRe">${ic('reset')}Empezar de nuevo</button></div>` : `
      <div class="card" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><div class="arrow" aria-label="Dirección de desplazamiento">${ic('arrow').replace('<svg', `<svg style="transform:rotate(${ang}deg)"`)}</div>
        <div style="flex:1;min-width:220px"><div class="muted">Siguiente ubicación · parada ${k + 1} de ${seq.length}</div><div class="big">${lines.map(l => D.ubic.geo[l.u]).filter((v, j, a) => a.indexOf(v) === j).join(' · ')}</div>
        <div class="muted">Módulo ${mod} · ${b.zone || 'Fila X'} · ${fmt(tr.coste, 1)} m desde la posición anterior (orientación en planta)</div></div></div>
      <div class="card"><table><thead><tr><th>SKU</th><th class="n">Cantidad</th><th>Hueco</th><th class="n">Nivel</th></tr></thead><tbody>${lines.map(l => `<tr><td class="mono" style="font-size:16px">${D.sku.id[l.sku]}</td><td class="n" style="font-size:20px;font-weight:700">${D.lin.ped[l.linea]}</td><td class="mono">${D.ubic.geo[l.u]}</td><td class="n">${D.ubic.nivelOp[l.u]}</td></tr>`).join('')}</tbody></table></div>
      <div class="card" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><input id="scan" placeholder="Lectura de código (hueco)" aria-label="Código leído" style="flex:1;min-width:180px;height:56px;border-radius:12px;border:1px solid var(--line2);background:var(--panel2);padding:0 14px;font-size:18px" class="mono">
        <button class="btn" id="oScan">${ic('scan')}Simular lectura</button><button class="btn grn" id="oOk">${ic('check')}Confirmar recogida</button></div>
      <div class="card"><div class="muted" style="margin-bottom:8px">Incidencias</div><div style="display:flex;gap:8px;flex-wrap:wrap">${['Falta de stock', 'Ubicación vacía', 'Producto dañado', 'Pasillo bloqueado'].map(t => `<button class="btn" data-inc="${t}">${ic('alert')}${t}</button>`).join('')}</div>
        ${S.incid.length ? `<ul style="margin:10px 0 0;padding-left:18px;font-size:13px">${S.incid.slice(0, 6).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`}
      <p class="muted" style="font-size:12px;text-align:center">Simulación en navegador: no hay integración con lectores ni tablets reales.</p></div></div>`;
    $('#oPick').onclick = () => go('picking');
    if (done) { $('#oRe').onclick = () => { S.opStep = 0; vOperario(main); }; return; }
    const expected = lines.map(l => D.ubic.geo[l.u]);
    $('#oScan').onclick = () => { $('#scan').value = expected[0]; toast('Lectura simulada: ' + expected[0]); };
    $('#oOk').onclick = () => { const v = $('#scan').value.trim().toUpperCase(); if (v && !expected.includes(v)) { S.incid.unshift(`${new Date().toLocaleTimeString('es-ES')} · ${mod}: lectura ${v} no coincide con ${expected.join('/')}`); toast('La lectura no coincide con la ubicación esperada'); vOperario(main); return; } S.opStep++; vOperario(main); };
    $('#scan').onkeydown = e => { if (e.key === 'Enter') $('#oOk').click(); };
    $$('[data-inc]').forEach(x => x.onclick = () => { S.incid.unshift(`${new Date().toLocaleTimeString('es-ES')} · ${mod}: ${x.dataset.inc} (simulada)`); vOperario(main); });
  }

  // ------------------------------------------------------------------ Pedidos y líneas
  function vPedidos(main) {
    main.innerHTML = `<div class="view">${filterBar('fo')}<div class="grid g2"><section class="panel" style="display:flex;flex-direction:column"><header><h3>Pedidos</h3><span class="sp"></span><span class="muted" id="ocount"></span></header>
      <div class="vhead" style="grid-template-columns:1.3fr 1fr .5fr .5fr .7fr .8fr"><span>Pedido</span><span>Fecha</span><span>Lín.</span><span>Ruta</span><span>Prioridad</span><span>Estado</span></div><div class="vlist" id="olist" style="height:60vh"></div></section>
      <section class="panel"><header><h3>Detalle</h3><span class="sp"></span><button class="btn sm pri" id="oGo" ${S.sel < 0 ? 'disabled' : ''}>${ic('route')}Ver en picking 3D</button></header><div class="body" id="odet"></div></section></div></div>`;
    const draw = () => { const ids = filtrados(); $('#ocount').textContent = fmt(ids.length) + ' pedidos'; const P_ = D.ped;
      S.vo = vlist($('#olist'), ids.length, 32, '1.3fr 1fr .5fr .5fr .7fr .8fr', k => { const i = ids[k]; return `<span class="mono">${pedCode(P_.id[i])}</span><span>${fDate(P_.tPed[i])} ${fTime(P_.tPed[i])}</span><span>${P_.n[i]}</span><span>R${P_.ruta[i]}</span><span>${P_.prio[i] ? 'Urgente' : 'Normal'}</span><span>${ESTADOS[D.estado[i]]}</span>`; }, k => { S.sel = ids[k]; S.route = null; det(); S.vo.draw(); }, () => ids.indexOf(S.sel)); };
    const det = () => {
      const i = S.sel, el = $('#odet'); $('#oGo').disabled = i < 0; if (i < 0) { el.innerHTML = '<p class="muted">Selecciona un pedido.</p>'; return; } const P_ = D.ped;
      el.innerHTML = `<dl class="kv"><dt>Pedido</dt><dd class="mono">${pedCode(P_.id[i])}</dd><dt>Cliente</dt><dd class="mono">${cliCode(P_.cli[i])} · CP ${P_.cp[i]}</dd><dt>Fecha y hora</dt><dd>${fDate(P_.tPed[i])} ${fTime(P_.tPed[i])}</dd><dt>Preparación (sintética)</dt><dd>${fDate(P_.tIni[i])} ${fTime(P_.tIni[i])} → ${fTime(P_.tFin[i])} (${P_.tFin[i] - P_.tIni[i]} min)</dd><dt>Albarán</dt><dd>${fDate(P_.tAlb[i])} ${fTime(P_.tAlb[i])}</dd><dt>Ruta · salida</dt><dd>R${P_.ruta[i]} · ${P_.obj[i] ? '13:00' : '06:00'} · espera ${P_.espera[i]} d</dd><dt>Metros A / B / C / D</dt><dd>${['A', 'B', 'C', 'D'].map(k => fmt(D.res[k][i] / 100, 1)).join(' / ')}</dd></dl>
      <div class="tw" style="margin-top:10px"><table><thead><tr><th>SKU</th><th class="n">Ped.</th><th class="n">Serv.</th><th>Estado</th><th>UB-SIM</th><th>Hueco</th></tr></thead><tbody>${Array.from({ length: P_.n[i] }, (_, j) => { const k = P_.l0[i] + j, s = D.lin.sku[k], u = D.sku.loc0[s]; return `<tr><td class="mono">${D.sku.id[s]}</td><td class="n">${D.lin.ped[k]}</td><td class="n">${D.lin.serv[k]}</td><td>${['Completa', 'Parcial', 'Pendiente'][D.lin.est[k]]}</td><td class="mono">${D.ubic.id[u]}</td><td class="mono">${D.ubic.geo[u]}</td></tr>`; }).join('')}</tbody></table></div>`;
    };
    bindFilters($('#fo'), draw); draw(); det();
    $('#oGo').onclick = () => { const i = S.sel; go('picking'); selectOrder(i); };
  }

  // ------------------------------------------------------------------ Auditoría
  function vAuditoria(main) {
    const A = D.auditoria, g = A.grafo;
    main.innerHTML = `<div class="view">
      <div class="grid g2">
        <section class="panel"><header><h3>Controles de integridad</h3><span class="sp"></span><span class="badge ${A.validaciones.every(v => v.ok) ? 'ok' : 'err'}">${A.validaciones.filter(v => v.ok).length} / ${A.validaciones.length}</span></header><div class="body tw"><table><tbody>${A.validaciones.map(v => `<tr><td style="white-space:normal">${esc(v.control)}</td><td><span class="badge ${v.ok ? 'ok' : 'err'}">${v.ok ? 'OK' : 'Fallo'}</span></td><td class="muted" style="white-space:normal">${esc(v.detalle)}</td></tr>`).join('')}</tbody></table></div></section>
        <section class="panel"><header><h3>Grafo de circulación reconstruido</h3><span class="sp"></span><span class="badge mono">${g.version}</span></header><div class="body"><dl class="kv">
          <dt>Fuente</dt><dd>geometria_extraida_del_html.json (mapa-v1.0)</dd><dt>Rejilla</dt><dd>${g.resolucion_m} m · 8 conexiones · sin cortar esquinas</dd>
          <dt>Nodos / aristas (este motor)</dt><dd>${fmt(g.nodos)} / ${fmt(g.aristas)}</dd><dt>Nodos / aristas (HTML)</dt><dd>${fmt(g.html_nodos)} / ${fmt(g.html_aristas)}</dd>
          <dt>Holgura de estanterías</dt><dd>${g.margen_estanteria_m} m [S]</dd><dt>Zonas no transitables</dt><dd>${g.zonas_no_transitables.join(', ')} [S]</dd><dt>Muro nave–anexo</dt><dd>paso único por ANF (z 9,34–14,43) [S]</dd>
          <dt>Distancia a expedición = HTML</dt><dd>${g.coinciden_distancia_html} / ${g.modulos} módulos</dd><dt>Desviaciones</dt><dd>${g.desviaciones.map(d => `${d.modulo}: ${fmt(d.dist_grafo, 2)} vs ${fmt(d.dist_html, 2)}`).join('<br>')}</dd>
          <dt>Heurística A*</dt><dd>Octil (admisible). Manhattan sobreestima en diagonal.</dd></dl>
          <p class="note" style="margin-top:10px">El HTML de referencia no se ha adjuntado; el grafo se ha reconstruido con los rectángulos de la geometría extraída y se ha calibrado contra la distancia que el propio HTML guarda para cada módulo. El recuento de nodos es algo mayor que el del HTML porque allí existen obstáculos menores que la extracción no conserva.</p></div></section>
      </div>
      <section class="panel"><header><h3>Supuestos y limitaciones</h3></header><div class="body"><ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px;font-size:13px">
        <li>Escenario sintético georreferenciado sobre un modelo académico de la nave inspirado en el plano. No es el inventario real de Darlim.</li>
        <li>Las 720 UB-SIM se asignaron de forma pseudoaleatoria (semilla 20261126) a huecos del HTML; no reflejan la colocación física actual.</li>
        <li>Coordenadas y distancias modeladas; las 26 filas geométricas no equivalen a las 73 estanterías de Forxia, ni los 1.083 huecos a las 1.133 ubicaciones del inventario.</li>
        <li>Niveles HTML 1–5 → operativos 0–4 provisionalmente; la altura de nivel en 3D (1,5 m) es un supuesto. La distancia ignora la altura.</li>
        <li>Capacidad, peso, volumen, stock y compatibilidad química no están disponibles; ninguna reubicación se puede aprobar automáticamente.</li>
        <li>La distancia no incluye búsqueda, lectura, manipulación, esperas ni congestión: menos metros no implica la misma reducción de tiempo.</li>
        <li>Los tiempos de preparación del fichero son sintéticos; un intervalo entre registros no se interpreta como inactividad.</li>
        <li>La memoria cita Manhattan como heurística de A*; en este grafo con diagonales no es admisible y se usa la distancia octil.</li>
        <li>Prototipo sin backend: el motor Python genera los resultados reproducibles y el navegador usa un adaptador JavaScript que los reproduce (prueba de paridad sobre los 16.198 pedidos).</li></ul></div></section>
      <section class="panel"><header><h3>Huella SHA-256 de los originales</h3></header><div class="body tw"><table><tbody>${Object.entries(A.sha256_originales).map(([k, v]) => `<tr><td>${k}</td><td class="mono muted">${v}</td></tr>`).join('')}</tbody></table></div></section></div>`;
  }

  // ------------------------------------------------------------------ Demostración guiada
  function demoOrder() { const P_ = D.ped; let best = 0, bi = 0; for (let i = 0; i < D.nP; i++) { if (P_.n[i] !== 8) continue; const g = D.res.A[i] - D.res.B[i]; if (g > best) { best = g; bi = i; } } return bi; }
  const STEPS = [
    ['El problema operativo', 'Darlim prepara pedidos con tablets y lectores, pero el orden de recogida sigue la lista del SGA y la ubicación de las referencias se revisa a simple vista. Aquí se mide cuántos metros se pueden evitar ordenando mejor y reubicando por rotación.', () => go('centro')],
    ['El almacén digital', 'Nave principal y anexo: 26 filas, 221 módulos y 1.083 huecos modelados a partir del plano. Los colores indican la clase ABC de lo que contiene cada hueco.', () => { go('gemelo'); S.colorMode = 'abc'; paint(); viewer.view('iso'); }],
    ['Procedencia de los datos', '16.198 pedidos sintéticos (julio–octubre de 2026), 1.800 SKU y 720 ubicaciones asignadas con semilla 20261126. Todos los controles de integridad pasan y los originales no se han modificado.', () => go('auditoria')],
    ['Seleccionar un pedido', 'Elegimos un pedido de 8 líneas del histórico. La aplicación mantiene la selección al pasar al visor.', () => { go('picking'); selectOrder(demoOrder(), { calc: false }); }],
    ['Localizar sus referencias', 'Cada línea sigue la cadena SKU → UB-SIM → hueco → módulo → punto de acceso → nodo del grafo. Las ubicaciones del pedido aparecen en verde.', () => { S.colorMode = 'pedido'; paint(); }],
    ['Calcular el recorrido', 'A* con heurística octil calcula los caminos mínimos entre puntos; vecino más cercano construye la secuencia y 2-opt la mejora. Se valida inicio y fin en expedición, aristas existentes y todas las paradas.', () => { calcRuta(S.sel); S.show = 'opt'; renderRouteBar(); drawRoutes(); }],
    ['Comparar base y optimizada', 'En ámbar discontinuo, la regla de referencia (lista por pasillo y altura); en verde, la ruta optimizada. Las cifras se comparan con el motor Python.', () => { S.show = 'ambas'; renderRouteBar(); drawRoutes(); }],
    ['Reproducir la preparación', 'El operario sigue el camino calculado celda a celda, se detiene en cada parada y muestra el artículo y la cantidad.', () => { S.show = 'opt'; renderRouteBar(); drawRoutes(); startAnim('B'); S.anim.speed = 2; renderAnimInfo(); }],
    ['Análisis ABC', 'Clasificación por líneas: A hasta el 80 % acumulado y B hasta el 95 %. Se detectan referencias A lejos de expedición y C en huecos preferentes.', () => { stopAnim(); go('abc'); }],
    ['Simular una reubicación', 'Se emparejan 15 referencias A lejanas con 15 C preferentes. Faltan datos de capacidad, peso y químicos, así que quedan como simuladas y pendientes de validación.', () => { genProposals(15); vABC($('#main')); }],
    ['Recalcular recorridos', 'Se recalculan solo los pedidos que contienen esas referencias, con la misma política de rutas, y se mide la diferencia.', () => simularReubicacion()],
    ['Indicadores', 'Escenarios A, B, C y D con los mismos pedidos y la misma red: metros totales, por pedido y por línea, percentiles, resultados por tamaño y coste de reubicar.', () => go('analitica')],
    ['Limitaciones y resultados', 'Los resultados son simulados sobre un modelo académico. Para hablar de Darlim hace falta validar el mapa en planta y medir una línea base real.', () => go('auditoria')],
  ];
  function demo(k) {
    $('#demo') && $('#demo').remove(); if (k < 0 || k >= STEPS.length) return;
    const [t, txt, act] = STEPS[k]; try { act(); } catch (e) { console.error(e); }
    const el = document.createElement('div'); el.className = 'demo'; el.id = 'demo'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Demostración guiada');
    el.innerHTML = `<header><span class="badge sim">Demostración guiada</span><span class="muted" style="font-size:12px">${k + 1} / ${STEPS.length}</span><span style="flex:1"></span><button class="btn sm" data-x aria-label="Cerrar demostración">Cerrar</button></header>
      <div class="body"><div class="steps">${STEPS.map((_, j) => `<i class="${j <= k ? 'on' : ''}"></i>`).join('')}</div><h4>${t}</h4><p style="margin:0">${txt}</p></div>
      <footer><button class="btn" data-p ${k ? '' : 'disabled'}>Anterior</button><button class="btn vio" data-n>${k === STEPS.length - 1 ? 'Terminar' : 'Siguiente'}</button></footer>`;
    document.body.appendChild(el);
    $('[data-x]', el).onclick = () => el.remove(); $('[data-p]', el).onclick = () => demo(k - 1); $('[data-n]', el).onclick = () => k === STEPS.length - 1 ? el.remove() : demo(k + 1);
  }

  window.__darlim = { S, get D() { return D; }, get M() { return M; }, demo, go, selectOrder, calcRuta };
  window.addEventListener('three-ready', () => { if (viewer && viewer.kind === '2D' && S.host) { const b = $('#v2d', S.host); if (b) { b.disabled = false; b.click(); } } });
  load();
})();
