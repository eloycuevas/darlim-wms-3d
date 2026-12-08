/* Gemelo digital 3D (Three.js). Solo representa: no calcula rutas.
 * Geometría: rectángulos de estanterías/zonas de geometria_extraida_del_html.json (mapa-v1.0).
 * Alturas de nivel = supuesto académico (ALTURA_NIVEL_M), pendiente de validar en planta. */
(function (root) {
  'use strict';
  const ALTURA_NIVEL_M = 1.5;
  function createViewer3D(THREE, OrbitControls, host, scene) {
    const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    host.appendChild(renderer.domElement); renderer.domElement.setAttribute('aria-label', 'Gemelo digital 3D de la nave');
    const sc = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 600);
    const ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = true; ctl.dampingFactor = 0.12; ctl.maxPolarAngle = Math.PI * 0.495;
    sc.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(30, 60, 20); sc.add(sun);
    const C = 42.5, Cz = 17.4;
    // suelo y zonas
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(84.15, 34.8), new THREE.MeshStandardMaterial({ color: 0x1b2a2f, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(84.15 / 2, 0, 34.8 / 2); sc.add(floor);
    const zoneCol = { picking: 0x3d8bff, expedicion: 0x3d8bff, transito: 0x22c493, servicio: 0xf0565a, reserva: 0xf0565a };
    for (const z of scene.geo.zones) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(z.x1 - z.x0, z.z1 - z.z0), new THREE.MeshBasicMaterial({ color: zoneCol[z.kind] || 0x888888, transparent: true, opacity: z.kind === 'picking' ? 0.07 : z.kind === 'expedicion' ? 0.22 : 0.14, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set((z.x0 + z.x1) / 2, 0.01, (z.z0 + z.z1) / 2); sc.add(m);
    }
    // muros perimetrales y nave–anexo
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x6f8589, transparent: true, opacity: 0.35 });
    const wall = (x0, z0, x1, z1, h, mat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.15, x1 - x0), h, Math.max(0.15, z1 - z0)), mat || wallMat); b.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2); sc.add(b); return b; };
    wall(0, -0.15, 84.15, 0, 3); wall(0, 34.8, 84.15, 34.95, 3); wall(-0.15, 0, 0, 34.8, 3); wall(84.15, 0, 84.3, 34.8, 3);
    const redMat = new THREE.MeshStandardMaterial({ color: 0xf0565a, transparent: true, opacity: 0.55 });
    for (const m of scene.muros) wall(m.x0, Math.max(0, m.z0), m.x1, Math.min(34.8, m.z1), 3, redMat);
    for (const z of scene.geo.zones) if (['CO', 'RE', 'SE'].includes(z.id)) wall(z.x0, z.z0, z.x1, z.z1, 0.6, new THREE.MeshStandardMaterial({ color: 0xf0565a, transparent: true, opacity: 0.18 }));
    // muelles (indicativos sobre zona MU)
    for (let i = 0; i < 4; i++) wall(-0.4, 22 + i * 3.2, 0, 24 + i * 3.2, 2.6, new THREE.MeshStandardMaterial({ color: 0x3d8bff }));
    // estructura de estanterías
    const frameMat = new THREE.LineBasicMaterial({ color: 0x8aa0a4, transparent: true, opacity: 0.55 });
    for (const r of scene.geo.racks) {
      const h = r.levels * ALTURA_NIVEL_M; const g = new THREE.EdgesGeometry(new THREE.BoxGeometry(r.x1 - r.x0, h, r.z1 - r.z0));
      const l = new THREE.LineSegments(g, frameMat); l.position.set((r.x0 + r.x1) / 2, h / 2, (r.z0 + r.z1) / 2); sc.add(l);
    }
    // huecos instanciados
    const H = scene.huecos;
    const hMat = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.05, transparent: true, opacity: 1 });
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), hMat, H.length);
    const M4 = new THREE.Matrix4(), col = new THREE.Color();
    H.forEach((h, i) => { M4.makeScale(Math.max(0.1, h.x1 - h.x0 - 0.12), ALTURA_NIVEL_M * 0.78, Math.max(0.1, h.z1 - h.z0 - 0.12)); M4.setPosition((h.x0 + h.x1) / 2, (h.level - 1) * ALTURA_NIVEL_M + ALTURA_NIVEL_M * 0.45, (h.z0 + h.z1) / 2); inst.setMatrixAt(i, M4); inst.setColorAt(i, col.set(0x3a4f55)); });
    sc.add(inst);
    // cubierta
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(84.15, 34.8), new THREE.MeshStandardMaterial({ color: 0x9fb2b6, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    roof.rotation.x = -Math.PI / 2; roof.position.set(84.15 / 2, 9.5, 34.8 / 2); roof.visible = false; sc.add(roof);
    // expedición
    const exp = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.1, 24), new THREE.MeshBasicMaterial({ color: 0x3d8bff })); exp.position.set(scene.geo.origin.x, 0.06, scene.geo.origin.z); sc.add(exp);
    // operario
    const op = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.25, 16), new THREE.MeshStandardMaterial({ color: 0x3d8bff }));
    body.position.y = 0.62; const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff })); head.position.y = 1.5;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.16), new THREE.MeshStandardMaterial({ color: 0xf2a93b })); nose.position.set(0.3, 1.1, 0);
    op.add(body, head, nose); op.visible = false; sc.add(op);
    const selBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0x3d8bff })); selBox.visible = false; sc.add(selBox);
    let routeObjs = [], blockedObjs = [], labels = [], colors = null, dim = null, mode = 'iso', opState = null;
    const labelLayer = document.createElement('div'); labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:2;overflow:hidden'; host.appendChild(labelLayer);

    function applyColors() {
      const bg = new THREE.Color(0x24343a);
      for (let i = 0; i < H.length; i++) {
        col.set(colors && colors[i] ? colors[i] : '#3a4f55');
        if (dim && !dim[i]) col.lerp(bg, 0.82);
        inst.setColorAt(i, col);
      }
      inst.instanceColor.needsUpdate = true;
    }
    const api = {
      kind: '3D', onPick: null, onFloor: null, floorMode: false,
      setColors(c) { colors = c; applyColors(); }, setDim(m) { dim = m; applyColors(); },
      setRoutes(routes) {
        routeObjs.forEach(o => { sc.remove(o); o.geometry.dispose(); o.material.dispose(); }); routeObjs = [];
        labels.forEach(l => l.el.remove()); labels = [];
        for (const rt of routes || []) {
          const pts = simplify(rt.pts); if (pts.length < 2) continue;
          const y = rt.dashed ? 0.16 : 0.1;
          const path = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(pts[i][0], y, pts[i][1]), new THREE.Vector3(pts[i + 1][0], y, pts[i + 1][1])));
          const m = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(8, pts.length * 4), rt.dashed ? 0.08 : 0.13, 6, false), new THREE.MeshBasicMaterial({ color: new THREE.Color(rt.color), transparent: !!rt.dashed, opacity: rt.dashed ? 0.8 : 1 }));
          sc.add(m); routeObjs.push(m);
          for (const st of rt.stops || []) { const el = document.createElement('div'); el.className = 'label3d' + (rt.dashed ? ' base' : ''); el.textContent = st.n; labelLayer.appendChild(el); labels.push({ el, v: new THREE.Vector3(st.x, 2.2 + (rt.dashed ? 0.9 : 0), st.z), id: st.id }); }
        }
      },
      setOperator(p) { opState = p; if (!p) { op.visible = false; return; } op.visible = true; op.position.set(p.x, 0, p.z); op.rotation.y = -(p.heading || 0); },
      select(i) { if (i < 0 || i == null) { selBox.visible = false; return; } const h = H[i]; selBox.visible = true; selBox.scale.set(h.x1 - h.x0 + 0.1, ALTURA_NIVEL_M * 0.9, h.z1 - h.z0 + 0.1); selBox.position.set((h.x0 + h.x1) / 2, (h.level - 1) * ALTURA_NIVEL_M + ALTURA_NIVEL_M * 0.45, (h.z0 + h.z1) / 2); },
      setBlocked(b) { blockedObjs.forEach(o => sc.remove(o)); blockedObjs = (b || []).map(r => wall(r.x0, r.z0, r.x1, r.z1, 1.2, redMat)); },
      setRoof(v) { roof.visible = v; }, setTransparent(v) { hMat.opacity = v ? 0.35 : 1; hMat.depthWrite = !v; hMat.needsUpdate = true; },
      focus(x, z) { ctl.target.set(x, 1, z); cam.position.set(x - 6, 14, z + 16); mode = 'free'; },
      view(m) {
        mode = m;
        if (m === 'top') { cam.position.set(C, 78, Cz + 0.01); ctl.target.set(C, 0, Cz); }
        else if (m === 'iso' || m === 'reset') { mode = 'iso'; cam.position.set(C - 30, 52, Cz + 62); ctl.target.set(C, 0, Cz); }
        else if (m === 'operator') { const p = opState || { x: scene.geo.origin.x, z: scene.geo.origin.z, heading: 0 }; placeEye(p); }
      },
      resize,
    };
    function placeEye(p) { const h = p.heading || 0; cam.position.set(p.x - Math.cos(h) * 2.2, 1.7, p.z - Math.sin(h) * 2.2); ctl.target.set(p.x + Math.cos(h) * 6, 1.3, p.z + Math.sin(h) * 6); }
    function simplify(pts) { const out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const a = out[out.length - 1], b = pts[i], c = pts[i + 1]; const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(cr) > 1e-9) out.push(b); } out.push(pts[pts.length - 1]); return out; }
    function resize() { const r = host.getBoundingClientRect(); const w = Math.max(50, r.width), h = Math.max(50, r.height); renderer.setSize(w, h, false); renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px'; cam.aspect = w / h; cam.updateProjectionMatrix(); }
    new ResizeObserver(resize).observe(host);
    // selección
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
    renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener('pointerup', e => {
      if (!down || Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]) > 5) return;
      const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam);
      if (api.floorMode) { const hit = ray.intersectObject(floor)[0]; if (hit && api.onFloor) api.onFloor(hit.point.x, hit.point.z); return; }
      const hits = ray.intersectObject(inst); let id = -1; for (const h of hits) { if (!dim || dim[h.instanceId]) { id = h.instanceId; break; } }
      if (api.onPick) api.onPick(id);
    });
    function bgUpdate() { sc.background = new THREE.Color(css('--bg2') || '#111c20'); floor.material.color.set(document.documentElement.dataset.themeResolved === 'light' ? 0xdfe6e8 : 0x1b2a2f); }
    api.refreshTheme = bgUpdate; bgUpdate();
    const v = new THREE.Vector3();
    function loop() {
      if (mode === 'operator' && opState) placeEye(opState);
      ctl.update(); renderer.render(sc, cam);
      const r = renderer.domElement.getBoundingClientRect();
      for (const l of labels) { v.copy(l.v).project(cam); const vis = v.z < 1 && v.x > -1.1 && v.x < 1.1 && v.y > -1.1 && v.y < 1.1; l.el.style.display = vis ? '' : 'none'; if (vis) { l.el.style.left = ((v.x + 1) / 2 * r.width) + 'px'; l.el.style.top = ((1 - v.y) / 2 * r.height) + 'px'; } }
      requestAnimationFrame(loop);
    }
    resize(); api.view('iso'); loop();
    return api;
  }
  root.createViewer3D = createViewer3D;
  root.ALTURA_NIVEL_M = ALTURA_NIVEL_M;
})(this);
