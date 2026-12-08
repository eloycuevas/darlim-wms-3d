/* Vista de plano 2D (cenital) en canvas. Misma interfaz que el visor 3D; también es el
 * modo de respaldo si Three.js no carga. Coordenadas MODELADAS en metros (x, z). */
(function (root) {
  'use strict';
  class Plan2D {
    constructor(host, scene) {
      this.kind = '2D'; this.host = host; this.s = scene;
      this.cv = document.createElement('canvas'); this.cv.setAttribute('aria-label', 'Plano 2D de la nave');
      host.appendChild(this.cv); this.ctx = this.cv.getContext('2d');
      this.colors = null; this.dim = null; this.routes = []; this.op = null; this.sel = -1; this.blocked = [];
      this.zoom = 1; this.px = 0; this.pz = 0; this.onPick = null; this.onFloor = null; this.labels = [];
      this._events(); this.resize(); this._loop();
    }
    css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
    resize() {
      const r = this.host.getBoundingClientRect(); const d = window.devicePixelRatio || 1;
      this.w = Math.max(50, r.width); this.h = Math.max(50, r.height);
      this.cv.width = this.w * d; this.cv.height = this.h * d; this.cv.style.width = this.w + 'px'; this.cv.style.height = this.h + 'px';
      this.ctx.setTransform(d, 0, 0, d, 0, 0); this.dirty = true;
    }
    _base() { const W = 87, H = 37; const k = Math.min(this.w / W, this.h / H) * 0.96 * this.zoom; return { k, ox: (this.w - W * k) / 2 + k + this.px, oz: (this.h - H * k) / 2 + k + this.pz }; }
    toS(x, z) { const b = this._base(); return [b.ox + x * b.k, b.oz + z * b.k]; }
    toW(sx, sy) { const b = this._base(); return [(sx - b.ox) / b.k, (sy - b.oz) / b.k]; }
    _events() {
      const cv = this.cv; let drag = null, moved = false;
      cv.addEventListener('wheel', e => { e.preventDefault(); const f = e.deltaY < 0 ? 1.12 : 1 / 1.12; const [wx, wz] = this.toW(e.offsetX, e.offsetY); this.zoom = Math.min(8, Math.max(0.6, this.zoom * f)); const [sx, sy] = this.toS(wx, wz); this.px += e.offsetX - sx; this.pz += e.offsetY - sy; this.dirty = true; }, { passive: false });
      cv.addEventListener('pointerdown', e => { drag = [e.offsetX, e.offsetY, this.px, this.pz]; moved = false; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.offsetX - drag[0], dy = e.offsetY - drag[1]; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; this.px = drag[2] + dx; this.pz = drag[3] + dy; this.dirty = true; });
      cv.addEventListener('pointerup', e => { const d = drag; drag = null; if (!d || moved) return; const [x, z] = this.toW(e.offsetX, e.offsetY); const i = this.hit(x, z); if (this.floorMode && this.onFloor) { this.onFloor(x, z); return; } if (i >= 0 && this.onPick) this.onPick(i); else if (this.onPick) this.onPick(-1); });
      new ResizeObserver(() => this.resize()).observe(this.host);
    }
    hit(x, z) {
      const H = this.s.huecos; let best = -1;
      for (let i = 0; i < H.length; i++) { const h = H[i]; if (x >= h.x0 && x <= h.x1 && z >= h.z0 && z <= h.z1) { if (this.dim && !this.dim[i]) continue; if (best < 0 || h.level === this.levelPick) best = i; if (best >= 0 && H[best].level > h.level) best = i; } }
      return best;
    }
    setColors(c) { this.colors = c; this.dirty = true; }
    setDim(m) { this.dim = m; this.dirty = true; }
    setRoutes(r) { this.routes = r || []; this.dirty = true; }
    setOperator(p) { this.op = p; this.dirty = true; }
    select(i) { this.sel = i; this.dirty = true; }
    setBlocked(b) { this.blocked = b || []; this.dirty = true; }
    view(m) { if (m === 'reset' || m === 'top') { this.zoom = 1; this.px = 0; this.pz = 0; } this.dirty = true; }
    focus(x, z) { this.zoom = Math.max(this.zoom, 2.2); const [sx, sy] = this.toS(x, z); this.px += this.w / 2 - sx; this.pz += this.h / 2 - sy; this.dirty = true; }
    setRoof() {} setTransparent() {}
    _loop() { const f = () => { if (this.dirty) { this.dirty = false; this.draw(); } requestAnimationFrame(f); }; requestAnimationFrame(f); }
    draw() {
      const c = this.ctx, s = this.s, g = s.geo; const k = this._base().k;
      c.fillStyle = this.css('--bg2'); c.fillRect(0, 0, this.w, this.h);
      const R = (x0, z0, x1, z1) => { const [a, b] = this.toS(x0, z0), [d, e] = this.toS(x1, z1); return [a, b, d - a, e - b]; };
      // envolvente
      c.strokeStyle = this.css('--line2'); c.lineWidth = 2; c.strokeRect(...R(0, 0, 61, 34.8)); c.strokeRect(...R(61, 0, 84.15, 34.8));
      for (const z of g.zones) {
        const kind = z.kind; c.fillStyle = kind === 'picking' ? 'rgba(61,139,255,.06)' : kind === 'expedicion' ? 'rgba(61,139,255,.16)' : kind === 'transito' ? 'rgba(34,196,147,.08)' : 'rgba(240,86,90,.10)';
        c.fillRect(...R(z.x0, z.z0, z.x1, z.z1));
        if (k > 6) { c.fillStyle = this.css('--fg3'); c.font = '10px Inter, sans-serif'; const [sx, sy] = this.toS(z.x0 + 0.3, z.z0 + 0.9); c.fillText(z.id, sx, sy); }
      }
      c.fillStyle = this.css('--red'); for (const m of s.muros) c.fillRect(...R(m.x0, m.z0, m.x1, Math.min(m.z1, 34.8)));
      c.fillStyle = 'rgba(240,86,90,.55)'; for (const b of this.blocked) c.fillRect(...R(b.x0, b.z0, b.x1, b.z1));
      // huecos: se dibuja el nivel con color más intenso (máximo) por módulo
      const H = s.huecos;
      const byBay = s.porModulo;
      for (const bi in byBay) {
        const idxs = byBay[bi]; const h0 = H[idxs[0]];
        let col = null, vis = !this.dim;
        for (const i of idxs) { if (this.dim && this.dim[i]) vis = true; const cc = this.colors && this.colors[i]; if (cc && (!this.dim || this.dim[i])) col = cc; }
        c.globalAlpha = vis ? 1 : 0.18; c.fillStyle = col || this.css('--line2');
        const [x, y, w, hh] = R(h0.x0, h0.z0, h0.x1, h0.z1); c.fillRect(x + 0.5, y + 0.5, w - 1, hh - 1);
        if (idxs.includes(this.sel)) { c.globalAlpha = 1; c.strokeStyle = this.css('--blue'); c.lineWidth = 2.5; c.strokeRect(x - 1, y - 1, w + 2, hh + 2); }
      }
      c.globalAlpha = 1;
      if (k > 9) { c.fillStyle = this.css('--fg2'); c.font = '600 10px Inter, sans-serif'; for (const r of g.racks) { const [sx, sy] = this.toS(r.axis === 'X' ? r.x0 - 1 : r.x0, r.axis === 'X' ? (r.z0 + r.z1) / 2 + 0.3 : r.z0 - 0.3); c.fillText(r.id, sx, sy); } }
      // rutas
      for (const rt of this.routes) {
        c.strokeStyle = rt.color; c.lineWidth = rt.width || 3; c.setLineDash(rt.dashed ? [6, 5] : []); c.lineJoin = 'round'; c.beginPath();
        rt.pts.forEach((p, j) => { const [x, y] = this.toS(p[0], p[1]); j ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); c.setLineDash([]);
        for (const st of rt.stops || []) { const [x, y] = this.toS(st.x, st.z); c.fillStyle = rt.color; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.fillStyle = '#04221a'; c.font = '700 10px Inter, sans-serif'; c.textAlign = 'center'; c.fillText(st.n, x, y + 3.5); c.textAlign = 'left'; }
      }
      // expedición
      const [ex, ez] = this.toS(g.origin.x, g.origin.z); c.fillStyle = this.css('--blue'); c.beginPath(); c.arc(ex, ez, 8, 0, 7); c.fill();
      c.fillStyle = this.css('--fg'); c.font = '600 11px Inter, sans-serif'; c.fillText('Expedición', ex + 11, ez + 4);
      if (this.op) { const [x, y] = this.toS(this.op.x, this.op.z); c.fillStyle = '#fff'; c.strokeStyle = this.css('--blue'); c.lineWidth = 3; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.stroke(); }
    }
  }
  root.Plan2D = Plan2D;
})(this);
