/* ==========================================================================
   «El embudo a bordo» — escena 3D (Three.js r149, local, sin conexión).
   Mapa real de Córdoba (calles OSM como líneas de luz), recorrido real de la
   línea 40 como tubo que se enciende, paradas reales como columnas de altura
   ∝ √sesiones, colectivo 3D con router, ondas y arcos de datos, 264
   puntos-pasajero (1 = 50 usuarios), portal, carteles, Terminal y cierre
   al amanecer con las torres del embudo y «GRACIAS» formado por los pasajeros.
   Unidades: 1 unidad de mundo = 10 m. Ejes: x = este, z = sur, y = arriba.
   La API conserva la de la escena 2D: app.js orquesta.
   ========================================================================== */
(function () {
  'use strict';

  const ESCALA = 50; // usuarios por punto-pasajero
  const U = 10;      // metros por unidad de mundo

  function crear({ canvas, mapa: MAPA, datos: D, tween, ms, fmt, lite }) {
    const T = window.THREE;
    const reducido = () => ms(1) === 0;
    const W = (x, y) => new T.Vector3(x / U, 0, y / U); // mapa (m) → mundo

    /* Semilla fija: la escena se ve igual en cada ensayo. */
    let seed = 40;
    const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

    /* ------------------------------------------------------- renderer */
    const renderer = new T.WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance' });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5));
    const scene = new T.Scene();
    const NOCHE = { bg: new T.Color('#060b14'), sky: new T.Color('#2c4668'), ground: new T.Color('#03050a'), sol: new T.Color('#9fb8d8') };
    const ALBA = { bg: new T.Color('#c9825c'), sky: new T.Color('#ffcf9e'), ground: new T.Color('#1a1210'), sol: new T.Color('#ffc27a') };
    scene.background = NOCHE.bg.clone();
    scene.fog = new T.FogExp2(NOCHE.bg.clone(), 0.0015);
    const camera = new T.PerspectiveCamera(38, 16 / 9, 1, 20000);
    const hemi = new T.HemisphereLight(NOCHE.sky.clone(), NOCHE.ground.clone(), 0.45);
    scene.add(hemi);
    const sol = new T.DirectionalLight(NOCHE.sol.clone(), 0.55);
    sol.position.set(-600, 900, -400);
    scene.add(sol);

    /* Cielo: domo con degradé (cenit → horizonte) que sigue a la cámara, estrellas
       que se apagan al amanecer y un sol que asoma por el este. */
    const cieloU = { cenit: { value: new T.Color('#03060c') }, horizonte: { value: NOCHE.bg.clone() } };
    const cielo = new T.Mesh(new T.SphereGeometry(9000, 32, 16), new T.ShaderMaterial({
      uniforms: cieloU, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 cenit; uniform vec3 horizonte; varying vec3 vP; void main(){ float h = clamp(vP.y * 2.2, 0.0, 1.0); gl_FragColor = vec4(mix(horizonte, cenit, pow(h, 0.6)), 1.0); }'
    }));
    cielo.renderOrder = -10;
    scene.add(cielo);
    const estrellasGeo = new T.BufferGeometry();
    const ep = [];
    for (let i = 0; i < 900; i++) {
      const az = rnd() * Math.PI * 2, el = 0.08 + rnd() * 1.35;
      ep.push(Math.cos(az) * Math.cos(el) * 8500, Math.sin(el) * 8500, Math.sin(az) * Math.cos(el) * 8500);
    }
    estrellasGeo.setAttribute('position', new T.Float32BufferAttribute(ep, 3));
    const estrellas = new T.Points(estrellasGeo, new T.PointsMaterial({ color: '#cfe0ff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.75, fog: false, depthWrite: false }));
    cielo.add(estrellas);
    const solDisco = new T.Sprite(new T.SpriteMaterial({
      map: (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.25, 'rgba(255,200,120,0.9)'); gr.addColorStop(1, 'rgba(255,160,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })(),
      transparent: true, depthWrite: false, fog: false, opacity: 0
    }));
    solDisco.scale.set(1400, 1400, 1);
    cielo.add(solDisco);

    /* --------------------------------------------- utilidades de texto */
    function canvasTex(w, h, dibujar) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      dibujar(g, w, h);
      const tex = new T.CanvasTexture(c);
      tex.encoding = T.sRGBEncoding;
      tex.anisotropy = 4;
      tex.userData = { c, g, dibujar };
      return tex;
    }
    const redibujar = (tex, dibujar) => { const { c, g } = tex.userData; g.clearRect(0, 0, c.width, c.height); dibujar(g, c.width, c.height); tex.needsUpdate = true; };
    function etiqueta(texto, { alto = 12, color = '#ebf1f8', fondo = null, peso = 700, fuente = 'Inter, system-ui, sans-serif', borde = null } = {}) {
      const px = 96;
      const meas = document.createElement('canvas').getContext('2d');
      meas.font = `${peso} ${px}px ${fuente}`;
      const tw = Math.ceil(meas.measureText(texto).width);
      const pad = fondo ? px * 0.45 : px * 0.15;
      const w = tw + pad * 2, h = px * 1.45;
      const tex = canvasTex(w, h, (g) => {
        if (fondo) { g.fillStyle = fondo; roundRect(g, 0, 0, w, h, h * 0.22); g.fill(); }
        if (borde) { g.strokeStyle = borde; g.lineWidth = 6; roundRect(g, 3, 3, w - 6, h - 6, h * 0.2); g.stroke(); }
        g.font = `${peso} ${px}px ${fuente}`; g.fillStyle = color; g.textBaseline = 'middle';
        g.fillText(texto, pad, h / 2 + px * 0.04);
      });
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
      sp.scale.set(alto * w / h, alto, 1);
      sp.renderOrder = 10;
      return sp;
    }
    function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

    /* ------------------------------------------------------------ mapa */
    const suelo = new T.Mesh(new T.PlaneGeometry(6000, 6000), new T.MeshStandardMaterial({ color: '#060a12', roughness: 1, metalness: 0 }));
    suelo.rotation.x = -Math.PI / 2; suelo.position.y = -0.2;
    scene.add(suelo);
    const ESTILO = {
      water: '#10304a', river: '#1f5a86', stream: '#1a4566', runway: '#33465e', rail: '#3f526b',
      tertiary: '#1d2e45', secondary: '#27405e', primary: '#33557d', major: '#4a78ad', park: '#173327', forest: '#173327', cemetery: '#1a2a26'
    };
    const faroles = [];
    Object.entries(MAPA.capas).forEach(([clase, ds]) => {
      const pos = [];
      for (const d of ds) {
        const n = d.match(/-?\d+/g).map(Number);
        let x = n[0], y = n[1];
        for (let i = 2; i + 1 < n.length; i += 2) {
          const nx = x + n[i], ny = y + n[i + 1];
          pos.push(x / U, 0, y / U, nx / U, 0, ny / U);
          x = nx; y = ny;
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      const l = new T.LineSegments(geo, new T.LineBasicMaterial({ color: ESTILO[clase] || '#22344d', transparent: true, opacity: clase === 'major' ? 1 : 0.9 }));
      l.position.y = clase === 'major' ? 0.15 : 0.05;
      scene.add(l);
      // Luces de calle sobre avenidas y rutas: un punto cálido cada ~120 m de traza.
      if (clase === 'major' || clase === 'primary') {
        for (let i = 0; i < pos.length; i += 6) {
          const dx = pos[i + 3] - pos[i], dz = pos[i + 5] - pos[i + 2], L = Math.hypot(dx, dz);
          for (let s = 0; s < L; s += 12) faroles.push(pos[i] + dx * s / L, 1.2, pos[i + 2] + dz * s / L);
        }
      }
    });
    const farolesGeo = new T.BufferGeometry();
    farolesGeo.setAttribute('position', new T.Float32BufferAttribute(faroles, 3));
    const brillo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
    const farolesMat = new T.PointsMaterial({ color: '#ffc879', map: brillo, size: 3.2, sizeAttenuation: true, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending });
    scene.add(new T.Points(farolesGeo, farolesMat));

    /* ------------------------------------------------------- recorrido */
    /* Recorrido real de la línea 40 como curva suave: se densifican los puntos cada
       ~80 m y se pasa una Catmull-Rom centrípeta (sin lazos ni picos), así el colectivo
       dobla en las esquinas con un radio chico, sin salirse de las calles. */
    const crudos = MAPA.ruta.puntos.map(([x, y]) => W(x, y));
    const RP = [crudos[0]];
    for (let i = 1; i < crudos.length; i++) {
      const a = crudos[i - 1], b = crudos[i], n = Math.max(1, Math.ceil(a.distanceTo(b) / 8));
      for (let k = 1; k <= n; k++) RP.push(a.clone().lerp(b, k / n));
    }
    const curva = new T.CatmullRomCurve3(RP.map((p) => p.clone().setY(0.9)), false, 'centripetal', 0.5);
    curva.arcLengthDivisions = 4000;
    const LARGO = curva.getLength();
    const _tg = new T.Vector3();
    function enRuta(t) {
      const u = Math.max(0, Math.min(1, t));
      const p = curva.getPointAt(u).setY(0);
      curva.getTangentAt(u, _tg);
      return { p, h: Math.atan2(_tg.z, _tg.x) };
    }
    function rumbo(t) { return enRuta(t).h; }
    const camino = curva;
    const SEG = 1600, RAD = 6;
    const rutaBase = new T.Mesh(new T.TubeGeometry(camino, SEG, 0.55, RAD, false), new T.MeshBasicMaterial({ color: '#5a4a24', transparent: true, opacity: 0.55 }));
    const rutaHecha = new T.Mesh(new T.TubeGeometry(camino, SEG, 1.0, RAD, false), new T.MeshBasicMaterial({ color: '#edc574' }));
    rutaHecha.geometry.setDrawRange(0, 0);
    scene.add(rutaBase, rutaHecha);

    /* --------------------------------------- paradas: columnas de luz */
    const paradas = MAPA.paradas_linea.filter((s) => s.s > 0).sort((a, b) => a.t - b.t);
    const maxS = Math.max(...paradas.map((s) => s.s), 1);
    const colGeo = new T.CylinderGeometry(0.55, 0.55, 1, 8, 1, false); colGeo.translate(0, 0.5, 0);
    const colMat = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending });
    const columnas = new T.InstancedMesh(colGeo, colMat, paradas.length);
    const cTenue = new T.Color('#1d4038'), cViva = new T.Color('#7bd8b0');
    const m4 = new T.Matrix4(), q = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3();
    paradas.forEach((s, i) => {
      const alto = 2 + 30 * Math.sqrt(s.s / maxS);
      s.alto = alto;
      m4.compose(W(s.x, s.y), q.identity(), s3.set(1, alto, 1));
      columnas.setMatrixAt(i, m4);
      columnas.setColorAt(i, cTenue);
    });
    columnas.userData.tipo = 'parada';
    scene.add(columnas);
    let pasadas = 0;

    /* Rótulos de la portada */
    const punta = W(MAPA.punta.x, MAPA.punta.y);
    const rotPunta = etiqueta('PUNTA DE LÍNEA', { alto: 26, color: '#ebf1f8' });
    rotPunta.position.copy(punta).add(new T.Vector3(-115, 30, 0));
    const rotLinea = etiqueta('Línea 40 · ida', { alto: 18, color: '#edc574', peso: 600 });
    rotLinea.position.copy(punta).add(new T.Vector3(-96, 6, 0));
    scene.add(rotPunta, rotLinea);

    /* ------------------------------------------------- Terminal 3D */
    const E = W(MAPA.terminal.x, MAPA.terminal.y);
    const term = new T.Group();
    term.position.set(E.x, 0, E.z - 70);
    const matTecho = new T.MeshStandardMaterial({ color: '#1b273a', roughness: 0.8 });
    const losa = new T.Mesh(new T.BoxGeometry(180, 4, 64), matTecho); losa.position.y = 2; term.add(losa);
    const techo = new T.Mesh(new T.BoxGeometry(186, 2, 70), new T.MeshStandardMaterial({ color: '#2a3a52', roughness: 0.6, transparent: true, opacity: 0.55 }));
    techo.position.y = 30; term.add(techo);
    [-88, 88].forEach((x) => [-30, 30].forEach((z) => { const p = new T.Mesh(new T.BoxGeometry(2.4, 28, 2.4), matTecho); p.position.set(x, 16, z); term.add(p); }));
    const andenes = [];
    const matAnden = () => new T.MeshStandardMaterial({ color: '#3a4f6c', emissive: '#f3c64f', emissiveIntensity: 0, roughness: 0.7 });
    for (let i = 0; i < 12; i++) {
      const a = new T.Mesh(new T.BoxGeometry(9.6, 3, 46), matAnden());
      a.position.set(-77.2 + i * 13.8, 5, 0);
      term.add(a);
      const n = etiqueta(String(i + 1).padStart(2, '0'), { alto: 6, color: '#f3c64f', fuente: 'ui-monospace, Consolas, monospace' });
      n.position.set(-77.2 + i * 13.8, 10, 26);
      term.add(n);
      andenes.push(a);
    }
    const cartelTerm = etiqueta('TERMINAL DE CONTROL', { alto: 14, color: '#f3c64f', fondo: '#0a0d12', borde: '#f3c64f', fuente: 'ui-monospace, Consolas, monospace' });
    cartelTerm.position.set(0, 44, -10);
    term.add(cartelTerm);
    scene.add(term);

    /* ------------------------------------------- Destino (tramo final) */
    const DEST = W(MAPA.terminal.x + 1700, MAPA.terminal.y - 1500);
    const extCurva = new T.CubicBezierCurve3(E.clone().setY(0.9), E.clone().add(new T.Vector3(70, 0.9, 15)), E.clone().add(new T.Vector3(150, 0.9, -50)), DEST.clone().setY(0.9));
    const extBase = new T.Mesh(new T.TubeGeometry(extCurva, 200, 0.5, RAD, false), new T.MeshBasicMaterial({ color: '#5a4a24', transparent: true, opacity: 0.5 }));
    const extHecha = new T.Mesh(new T.TubeGeometry(extCurva, 200, 1.0, RAD, false), new T.MeshBasicMaterial({ color: '#edc574' }));
    extHecha.geometry.setDrawRange(0, 0);
    const destG = new T.Group();
    destG.add(extBase, extHecha);
    const mastil = new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 46, 8), new T.MeshStandardMaterial({ color: '#aab9ca' }));
    mastil.position.copy(DEST).setY(23); destG.add(mastil);
    const banderin = etiqueta('DESTINO', { alto: 14, color: '#f3c64f', fondo: '#0a0d12', borde: '#f3c64f', fuente: 'ui-monospace, Consolas, monospace' });
    banderin.position.copy(DEST).add(new T.Vector3(0, 52, 0)); destG.add(banderin);
    const anillo = new T.Mesh(new T.RingGeometry(9, 11, 48), new T.MeshBasicMaterial({ color: '#edc574', transparent: true, side: T.DoubleSide }));
    anillo.rotation.x = -Math.PI / 2; anillo.position.copy(DEST).setY(0.6); destG.add(anillo);
    destG.visible = false;
    scene.add(destG);

    /* -------------------------------------------------------- Portal 3D */
    const PORTAL = W(300, -1350);
    const portal = new T.Group();
    portal.position.copy(PORTAL);
    const pantallaTex = canvasTex(512, 940, dibujarPortal);
    function dibujarPortal(g, w, h, cuentas) {
      g.fillStyle = '#13233a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#aab9ca'; g.font = '600 34px Inter, sans-serif'; g.fillText('12:47', 40, 60);
      g.strokeStyle = '#48acf5'; g.lineWidth = 5; g.lineCap = 'round';
      [[34, 0.8], [22, 0.8]].forEach(([r]) => { g.beginPath(); g.arc(452, 66, r, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); });
      g.fillStyle = '#48acf5'; g.beginPath(); g.arc(452, 66, 5, 0, 7); g.fill();
      g.fillStyle = '#ebf1f8'; g.font = '700 54px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('Portal BusDigital', w / 2, 180);
      g.fillStyle = '#aab9ca'; g.font = '500 34px Inter, sans-serif'; g.fillText('Ingresá para navegar', w / 2, 236);
      if (cuentas) { g.fillStyle = '#edc574'; g.font = '800 58px Inter, sans-serif'; g.fillText(cuentas, w / 2, h - 60); }
      g.textAlign = 'left';
    }
    const carcasa = new T.Mesh(new T.BoxGeometry(80, 146, 8), new T.MeshStandardMaterial({ color: '#0b1220', roughness: 0.35, metalness: 0.4, emissive: '#48acf5', emissiveIntensity: 0.08 }));
    carcasa.position.y = 73 + 4; portal.add(carcasa);
    const pantalla = new T.Mesh(new T.PlaneGeometry(68, 124), new T.MeshBasicMaterial({ map: pantallaTex, toneMapped: false }));
    pantalla.position.set(0, 77, 4.05); portal.add(pantalla);
    const marco = new T.Mesh(new T.BoxGeometry(44, 62, 1), new T.MeshBasicMaterial({ color: '#edc574' }));
    marco.position.set(0, 60, 4.2); portal.add(marco);
    const bisagra = new T.Group(); bisagra.position.set(-21, 60, 4.8); portal.add(bisagra);
    const puerta = new T.Mesh(new T.BoxGeometry(42, 60, 1.4), new T.MeshStandardMaterial({ color: '#22344d', emissive: '#22344d', emissiveIntensity: 0.4, roughness: 0.6 }));
    puerta.position.set(21, 0, 0.6); bisagra.add(puerta);
    const luzPuerta = new T.Mesh(new T.PlaneGeometry(40, 58), new T.MeshBasicMaterial({ color: '#f3c64f', transparent: true, opacity: 0 }));
    luzPuerta.position.set(0, 60, 4.5); portal.add(luzPuerta);
    const rotIngresar = etiqueta('Ingresar', { alto: 7, color: '#edc574' });
    rotIngresar.position.set(0, 96, 6); portal.add(rotIngresar);
    portal.userData.tipo = 'portal';
    portal.traverse((o) => { o.userData.tipo = 'portal'; });
    scene.add(portal);
    const PUERTA = PORTAL.clone().add(new T.Vector3(0, 60, 14));

    /* ------------------------------------------------------ Carteles 3D */
    const maxCtr = Math.max(...D.creativos.map((c) => c.ctr));
    function dibujarCartel(c, prog, lit) {
      return (g, w, h) => {
        g.fillStyle = lit ? '#141d2b' : '#0f1724'; g.fillRect(0, 0, w, h);
        g.strokeStyle = lit ? '#edc574' : '#3d5068'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
        g.fillStyle = '#ebf1f8'; g.font = '800 96px ui-monospace, Consolas, monospace'; g.fillText(c.id, 56, 140);
        g.fillStyle = '#aab9ca'; g.font = '500 44px Inter, sans-serif'; g.fillText('Creativo · ' + c.nombre, 58, 206);
        g.fillStyle = '#22344d'; roundRect(g, 58, 250, w - 116, 40, 20); g.fill();
        g.fillStyle = '#edc574'; roundRect(g, 58, 250, Math.max(40, (w - 116) * (c.ctr / maxCtr) * prog), 40, 20); g.fill();
        if (prog > 0) { g.fillStyle = '#edc574'; g.font = '800 78px Inter, sans-serif'; g.fillText('CTR ' + fmt.pct(c.ctr, 2), 58, 380); }
      };
    }
    const CARTELES = D.creativos.map((c, i) => {
      const pos = W(2280 - 1150 - i * 1700, -3800);
      const n = new T.Group(); n.position.copy(pos);
      const tex = canvasTex(1024, 430, dibujarCartel(c, 0, false));
      const panel = new T.Mesh(new T.BoxGeometry(150, 63, 3), [0, 1, 2, 3].map(() => new T.MeshStandardMaterial({ color: '#0f1724' })).concat([new T.MeshBasicMaterial({ map: tex, toneMapped: false }), new T.MeshStandardMaterial({ color: '#0f1724' })]));
      panel.position.y = 62; n.add(panel);
      [-45, 45].forEach((x) => { const p = new T.Mesh(new T.CylinderGeometry(1.4, 1.8, 31, 8), new T.MeshStandardMaterial({ color: '#5c6f86' })); p.position.set(x, 15.5, 0); n.add(p); });
      n.traverse((o) => { o.userData.tipo = 'cartel'; o.userData.i = i; });
      scene.add(n);
      return { n, c, pos, tex, prog: 0, lit: false };
    });
    const pintarCartel = (k) => redibujar(k.tex, dibujarCartel(k.c, k.prog, k.lit));

    /* ------------------------------------------------- Colectivo 3D */
    const bus = new T.Group();
    const carro = new T.Group(); bus.add(carro); // carrocería (se inclina en curvas)
    const amarillo = new T.MeshStandardMaterial({ color: '#edc574', roughness: 0.45, metalness: 0.1, emissive: '#6b4a10', emissiveIntensity: 0.45 });
    const vidrio = new T.MeshStandardMaterial({ color: '#16243a', roughness: 0.15, metalness: 0.6, emissive: '#ffcf8a', emissiveIntensity: 0.18 });
    const oscuro = new T.MeshStandardMaterial({ color: '#141922', roughness: 0.8 });
    const forma = new T.Shape();
    const L2 = 6, A2 = 1.3, R = 0.5;
    forma.moveTo(-L2 + R, -A2); forma.lineTo(L2 - 0.9, -A2); forma.quadraticCurveTo(L2, -A2, L2, -A2 + 0.9); forma.lineTo(L2, A2 - 0.9);
    forma.quadraticCurveTo(L2, A2, L2 - 0.9, A2); forma.lineTo(-L2 + R, A2); forma.quadraticCurveTo(-L2, A2, -L2, A2 - R); forma.lineTo(-L2, -A2 + R); forma.quadraticCurveTo(-L2, -A2, -L2 + R, -A2);
    const cuerpo = new T.Mesh(new T.ExtrudeGeometry(forma, { depth: 2.6, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.15, bevelSegments: 3, curveSegments: 8 }), amarillo);
    cuerpo.rotation.x = -Math.PI / 2; cuerpo.position.y = 0.55; carro.add(cuerpo);
    // ventanillas laterales (franja continua), parabrisas y luneta
    [-1, 1].forEach((lado) => {
      const v = new T.Mesh(new T.BoxGeometry(10.2, 1.0, 0.08), vidrio); v.position.set(-0.4, 2.35, lado * 1.36); carro.add(v);
      for (let k = 0; k < 6; k++) { const marco = new T.Mesh(new T.BoxGeometry(0.12, 1.02, 0.1), amarillo); marco.position.set(-5 + k * 1.7, 2.35, lado * 1.37); carro.add(marco); }
      const puertaB = new T.Mesh(new T.BoxGeometry(1.2, 2.1, 0.06), oscuro); puertaB.position.set(4.2, 1.6, lado * 1.37); if (lado > 0) carro.add(puertaB);
    });
    const parabrisas = new T.Mesh(new T.BoxGeometry(0.08, 1.6, 2.3), vidrio); parabrisas.position.set(6.12, 2.2, 0); carro.add(parabrisas);
    const luneta = new T.Mesh(new T.BoxGeometry(0.08, 0.9, 2.0), vidrio); luneta.position.set(-6.12, 2.5, 0); carro.add(luneta);
    // cartel de línea «40» en el frente
    const texLinea = canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#0a0d12'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3c64f'; g.font = '800 70px ui-monospace, Consolas, monospace'; g.textAlign = 'center'; g.fillText('40', w / 2, 74); });
    const cartelLinea = new T.Mesh(new T.PlaneGeometry(1.6, 0.6), new T.MeshBasicMaterial({ map: texLinea, toneMapped: false }));
    cartelLinea.position.set(6.17, 2.85, 0); cartelLinea.rotation.y = Math.PI / 2; carro.add(cartelLinea);
    // techo: aires, escotilla, router con antena y LED
    [-3.6, 2.2].forEach((x) => { const ac = new T.Mesh(new T.BoxGeometry(1.9, 0.38, 1.6), new T.MeshStandardMaterial({ color: '#d9b35f', roughness: 0.6 })); ac.position.set(x, 3.5, 0); carro.add(ac); });
    const router = new T.Mesh(new T.BoxGeometry(1.4, 0.3, 0.9), oscuro); router.position.set(-0.6, 3.45, 0); carro.add(router);
    const antena = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.9, 6), oscuro); antena.position.set(-0.2, 3.9, 0.25); carro.add(antena);
    const led = new T.Mesh(new T.SphereGeometry(0.14, 12, 8), new T.MeshBasicMaterial({ color: '#3a4c63' })); led.position.set(-1.05, 3.65, 0.3); carro.add(led);
    // luces
    [-0.85, 0.85].forEach((z) => {
      const f = new T.Mesh(new T.SphereGeometry(0.2, 10, 8), new T.MeshBasicMaterial({ color: '#fff6d8' })); f.position.set(6.15, 0.95, z); carro.add(f);
      const r = new T.Mesh(new T.BoxGeometry(0.08, 0.5, 0.3), new T.MeshBasicMaterial({ color: '#ff6f66' })); r.position.set(-6.15, 1.1, z * 1.1); carro.add(r);
    });
    // ruedas (giran según la distancia recorrida)
    const ruedas = [];
    const geoRueda = new T.CylinderGeometry(0.55, 0.55, 0.34, 16); geoRueda.rotateX(Math.PI / 2);
    [[-3.9, -1.25], [-3.9, 1.25], [3.6, -1.25], [3.6, 1.25]].forEach(([x, z]) => {
      const w = new T.Mesh(geoRueda, new T.MeshStandardMaterial({ color: '#1a1d22', roughness: 0.9 })); w.position.set(x, 0.55, z); bus.add(w); ruedas.push(w);
    });
    // sombra y haz de los faros
    const sombra = new T.Mesh(new T.PlaneGeometry(13.5, 3.4), new T.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.45, depthWrite: false }));
    sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.04; bus.add(sombra);
    const haz = new T.Mesh(new T.ConeGeometry(4.2, 22, 24, 1, true), new T.MeshBasicMaterial({ color: '#fff1c4', transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
    haz.rotation.z = Math.PI / 2; haz.position.set(17, 0.8, 0); carro.add(haz);
    let foco = null;
    if (!lite) {
      foco = new T.SpotLight('#ffe6b0', 2.2, 160, 0.5, 0.6, 1.2);
      foco.position.set(6.3, 1.2, 0); foco.target.position.set(40, 0, 0);
      carro.add(foco, foco.target);
    }
    const luzBus = new T.PointLight('#ffd590', 1.4, 70, 1.6); luzBus.position.set(0, 9, 0); bus.add(luzBus);
    const busHit = new T.Mesh(new T.SphereGeometry(9, 12, 8), new T.MeshBasicMaterial({ visible: false }));
    busHit.position.y = 2; bus.add(busHit);
    bus.traverse((o) => { o.userData.tipo = 'bus'; });
    bus.scale.setScalar(3.2); // exagerado ×32 respecto del mapa, para leerse en el proyector
    scene.add(bus);

    /* Ondas WiFi y arcos de datos */
    const ondas = [0, 1, 2].map(() => {
      const r = new T.Mesh(new T.RingGeometry(0.92, 1, 64), new T.MeshBasicMaterial({ color: '#48acf5', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
      r.rotation.x = -Math.PI / 2; scene.add(r); return r;
    });
    const arcos = new T.Group(); scene.add(arcos);
    const paquetes = new T.InstancedMesh(new T.SphereGeometry(0.9, 8, 6), new T.MeshBasicMaterial({ color: '#9fd3fb', transparent: true, opacity: 0.95 }), 40);
    paquetes.count = 0; scene.add(paquetes);
    let wifiOn = false, graciasOn = false;

    /* -------------------------------------------- Puntos-pasajero */
    const N = Math.round(D.kpi.wifi_users / ESCALA);
    const NPORTAL = Math.round(D.kpi.active / ESCALA);
    const totalS = paradas.reduce((a, s) => a + s.s, 0);
    const elegir = () => { let r = rnd() * totalS; for (const s of paradas) { r -= s.s; if (r <= 0) return s; } return paradas[paradas.length - 1]; };
    const paxMesh = new T.InstancedMesh(new T.SphereGeometry(2.2, 14, 10), new T.MeshBasicMaterial({ color: '#ffffff' }), N);
    paxMesh.userData.tipo = 'px';
    scene.add(paxMesh);
    const C = { azul: new T.Color('#48acf5'), gris: new T.Color('#3d4c60'), blanco: new T.Color('#ebf1f8'), verde: new T.Color('#7bd8b0'), ambar: new T.Color('#f3c64f') };
    const pax = Array.from({ length: N }, (_, i) => {
      const s = elegir();
      const a = rnd() * Math.PI * 2, d = 6 + rnd() * 14;
      const home = W(s.x, s.y).add(new T.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d)); home.y = s.alto + 3 + rnd() * 6;
      return { i, t: s.t, home, pos: home.clone(), escala: 0, color: C.azul.clone() };
    });
    const orden = pax.map((p, i) => [p.t + rnd() * 0.5, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const alPortalSet = new Set(orden.slice(0, NPORTAL));
    const clicsPor = D.creativos.map((c) => Math.round(c.clicks / ESCALA));
    let paxSucio = true;
    function pintarPax() {
      for (const p of pax) {
        m4.compose(p.pos, q.identity(), s3.setScalar(Math.max(0.0001, p.escala)));
        paxMesh.setMatrixAt(p.i, m4);
        paxMesh.setColorAt(p.i, p.color);
      }
      paxMesh.instanceMatrix.needsUpdate = true;
      if (paxMesh.instanceColor) paxMesh.instanceColor.needsUpdate = true;
      paxSucio = false;
    }
    const marcarPax = () => { paxSucio = true; };
    function volarPax(lista, destino, dur, tok, escalon, alto) {
      return Promise.all(lista.map((p, k) => {
        const desde = p.pos.clone();
        const hasta = typeof destino === 'function' ? destino(p, k) : destino;
        const medio = desde.clone().lerp(hasta, 0.5); medio.y = Math.max(desde.y, hasta.y) + (alto || 60);
        const espera = ms(escalon || 0) * k;
        return new Promise((r) => setTimeout(r, espera)).then(() => tween(ms(dur), (u) => {
          const a = desde.clone().lerp(medio, u), b = medio.clone().lerp(hasta, u);
          p.pos.copy(a.lerp(b, u)); marcarPax();
        }, tok));
      }));
    }

    /* ------------------------------------------- Torres del embudo */
    const torres = new T.Group(); torres.visible = false; scene.add(torres);
    /* Las cuatro etapas del embudo, en fila junto al destino y de mayor a menor. */
    const filaEmbudo = (i) => DEST.clone().add(new T.Vector3(70 + i * 75, 0, 30 + i * 8));
    const EMBUDO = [
      { v: D.kpi.wifi_users, txt: `${fmt.int(D.kpi.wifi_users)} usuarios WiFi`, color: '#48acf5', pos: filaEmbudo(0) },
      { v: D.kpi.active, txt: `${fmt.int(D.kpi.active)} cuentas en el portal`, color: '#ebf1f8', pos: filaEmbudo(1) },
      { v: D.kpi.reach, txt: `${fmt.int(D.kpi.reach)} cuentas alcanzadas`, color: '#edc574', pos: filaEmbudo(2) },
      { v: D.kpi.clicks, txt: `${fmt.int(D.kpi.clicks)} clics`, color: '#7bd8b0', pos: filaEmbudo(3) }
    ].map((e) => {
      const alto = Math.max(3, 78 * e.v / D.kpi.wifi_users);
      const geo = new T.CylinderGeometry(17, 17, 1, 32); geo.translate(0, 0.5, 0);
      const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: e.color, transparent: true, opacity: 0.85 }));
      m.position.copy(e.pos); m.scale.y = 0.001; torres.add(m);
      const r = etiqueta(e.txt, { alto: 8, color: '#0a111d', fondo: e.color, peso: 800 });
      r.position.copy(e.pos).setY(alto + 12); r.material.opacity = 0; torres.add(r);
      return { m, r, alto };
    });

    /* ----------------------------------------------- estado del colectivo */
    let busT = 0, enDestino = false, distancia = 0, rumboPrev = 0, roll = 0, velocidad = 0, ultMov = performance.now();
    function ubicarBus(p, h) {
      const dPrev = bus.position.distanceTo(p);
      distancia += dPrev;
      const ahora = performance.now(); const dtm = Math.max(1, ahora - ultMov); ultMov = ahora;
      velocidad += (Math.min(1, dPrev * U / dtm / 1.2) - velocidad) * 0.2; // 0..1 aprox.
      bus.position.copy(p);
      bus.rotation.y = -h;
      const giro = Math.atan2(Math.sin(h - rumboPrev), Math.cos(h - rumboPrev));
      rumboPrev = h;
      roll += ((Math.max(-0.12, Math.min(0.12, giro * 4))) - roll) * 0.25;
      carro.rotation.x = roll;
      carro.position.y = dPrev > 0.01 && !reducido() ? 0.05 * Math.sin(distancia * 0.9) : 0;
      ruedas.forEach((w) => { w.rotation.z = -distancia / (0.55 * 3.2); });
      ondas.forEach((o) => o.position.set(p.x, p.y + 9, p.z));
    }
    function placeBus(t) {
      busT = Math.max(0, Math.min(1, t));
      const { p } = enRuta(busT);
      ubicarBus(p, rumbo(busT));
      rutaHecha.geometry.setDrawRange(0, Math.floor(busT * SEG) * RAD * 6);
      while (pasadas < paradas.length && paradas[pasadas].t <= busT) columnas.setColorAt(pasadas++, cViva);
      while (pasadas > 0 && paradas[pasadas - 1].t > busT) columnas.setColorAt(--pasadas, cTenue);
      columnas.instanceColor.needsUpdate = true;
      return { x: p.x * U, y: p.z * U };
    }
    const driveBus = (to, dur, tok, onFrame) => {
      const from = busT;
      return tween(ms(dur), (k) => { const p = placeBus(from + (to - from) * k); if (onFrame) onFrame(p); }, tok);
    };
    const busMapa = () => ({ x: bus.position.x * U, y: bus.position.z * U });

    /* ----------------------------------------------------------- cámara */
    const ASP = 9 / 16;
    const at = (x, y, w, fx, fy) => ({ x: x - (fx ?? 0.5) * w, y: y - (fy ?? 0.5) * w * ASP, w, h: w * ASP });
    const VIEWS = {
      portada: (fx) => at(MAPA.punta.x, MAPA.punta.y, 5600, fx ?? 0.66, 0.45),
      bus: (w) => { const b = busMapa(); return Object.assign(at(b.x, b.y, w), { chase: true }); },
      red: () => Object.assign(at(-1800, -2600, 15500), { pitch: 0.95 }),
      portal: () => at((PORTAL.x * U + enRuta(0.56).p.x * U) / 2, (PORTAL.z * U + enRuta(0.56).p.z * U) / 2 - 300, 6200),
      carteles: () => at(300, -3700, 7800),
      terminal: () => at(E.x * U - 200, E.z * U - 500, 5200),
      destino: () => Object.assign(at(DEST.x * U - 1400, DEST.z * U + 900, 9000), { pitch: 0.7 }),
      todo: () => Object.assign(at(-900, -3350, 15200), { pitch: 0.92 }),
      cierre: () => Object.assign(at(DEST.x * U + 1100, DEST.z * U + 700, 6400, 0.5, 0.84), { pitch: 0.3 })
    };
    const ESTADO_PITCH = { portada: 0.72, maniobra: 0.78, terminal: 1.0, lamina: 1.0, destino: 0.8 };
    const cam = { target: new T.Vector3(), dist: 400, pitch: 0.75, yaw: 0, init: false };
    const deseo = { target: new T.Vector3(), dist: 400, pitch: 0.75, yaw: 0, chase: false };
    function camara(c) {
      deseo.target.set((c.x + c.w / 2) / U, 0, (c.y + c.h / 2) / U);
      const vfov = camera.fov * Math.PI / 180;
      const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
      deseo.dist = (c.w / U / 2) / Math.tan(hfov / 2);
      deseo.chase = !!c.chase;
      deseo.pitchFijo = c.pitch;
      if (!cam.init) { cam.target.copy(deseo.target); cam.dist = deseo.dist; cam.init = true; }
    }
    const angDif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

    /* -------------------------------------------------------- raycast */
    const ray = new T.Raycaster();
    const ndc = new T.Vector2();
    const pickables = [busHit, portal, ...CARTELES.map((c) => c.n), paxMesh, columnas];
    function pick(cx, cy) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(pickables, true);
      for (const h of hits) {
        const tipo = h.object.userData.tipo;
        if (!tipo) continue;
        if (tipo === 'px') { const p = pax[h.instanceId]; if (!p || p.escala < 0.5) continue; return { tipo, i: h.instanceId }; }
        if (tipo === 'parada') return { tipo, i: h.instanceId, parada: paradas[h.instanceId] };
        if (tipo === 'cartel') return { tipo, i: h.object.userData.i };
        return { tipo };
      }
      return null;
    }

    /* Tooltip de paradas reales (dato del dump) */
    const tip = document.createElement('div');
    tip.className = 'tip3d'; tip.hidden = true; document.body.appendChild(tip);
    let ultimoMov = null;
    canvas.addEventListener('pointermove', (e) => { ultimoMov = e; });
    canvas.addEventListener('pointerleave', () => { ultimoMov = null; tip.hidden = true; });
    function actualizarTip() {
      const st = document.body.dataset.state;
      if (!ultimoMov || st === 'lamina') { tip.hidden = true; return; }
      const h = pick(ultimoMov.clientX, ultimoMov.clientY);
      if (h && h.tipo === 'parada') {
        tip.innerHTML = `<b>${h.parada.n}</b><span>${fmt.int(h.parada.s)} sesiones · semana base</span>`;
        tip.style.transform = `translate(${ultimoMov.clientX + 16}px, ${ultimoMov.clientY + 16}px)`;
        tip.hidden = false;
      } else tip.hidden = true;
      ultimoMov = null;
    }

    /* ------------------------------------------------------------ loop */
    let ultimo = performance.now(), fotograma = 0;
    function resize() {
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    resize();
    function loop(now) {
      requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - ultimo) / 1000); ultimo = now;
      const st = document.body.dataset.state;
      if (st === 'lamina' && (fotograma++ % 12)) return; // detrás de una lámina basta un cuadro cada tanto
      const snap = reducido() ? 1 : 1 - Math.exp(-dt / 0.22);
      // objetivo de la cámara: en persecución, el colectivo con un poco de adelanto
      const tgt = deseo.chase ? bus.position.clone().add(new T.Vector3(Math.cos(-bus.rotation.y), 0, Math.sin(-bus.rotation.y)).multiplyScalar(deseo.dist * 0.18)) : deseo.target;
      const pitchD = deseo.pitchFijo ?? (deseo.chase ? 0.5 : (ESTADO_PITCH[st] ?? 0.8));
      // en el cierre, la cámara deriva apenas (respira) mientras se ve «GRACIAS»
      const yawD = deseo.chase ? -bus.rotation.y + Math.PI / 2 : (graciasOn && !reducido() ? 0.05 * Math.sin(now / 5200) : 0);
      cam.target.lerp(tgt, snap);
      cam.dist += (deseo.dist - cam.dist) * snap;
      cam.pitch += (pitchD - cam.pitch) * snap;
      cam.yaw += angDif(yawD, cam.yaw) * (reducido() ? 1 : 1 - Math.exp(-dt / 0.5));
      const f = new T.Vector3(Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
      camera.position.copy(cam.target).addScaledVector(f, -cam.dist * Math.cos(cam.pitch)).add(new T.Vector3(0, cam.dist * Math.sin(cam.pitch), 0));
      camera.lookAt(cam.target);
      cielo.position.copy(camera.position);
      scene.fog.density = 0.55 / Math.max(120, cam.dist);
      // vida de la escena
      const t = now / 1000;
      rotPunta.visible = rotLinea.visible = st === 'portada';
      if (wifiOn) {
        led.material.color.set(Math.floor(t * 2.5) % 2 && !reducido() ? '#9fd3fb' : '#48acf5');
        ondas.forEach((o, i) => {
          const k = reducido() ? (i + 1) / 3 : ((t * 0.55 + i / 3) % 1);
          o.scale.setScalar(10 + k * 70); o.material.opacity = 0.55 * (1 - k);
        });
        if (arcos.children.length) {
          let n = 0;
          arcos.children.forEach((a, j) => {
            if (n >= 40) return;
            const u = reducido() ? 0.5 : ((t * 0.7 + j * 0.13) % 1);
            const p = a.userData.curva.getPoint(u);
            m4.compose(p, q.identity(), s3.setScalar(1)); paquetes.setMatrixAt(n++, m4);
          });
          paquetes.count = n; paquetes.instanceMatrix.needsUpdate = true;
        }
      } else { led.material.color.set('#3a4c63'); ondas.forEach((o) => { o.material.opacity = 0; }); paquetes.count = 0; }
      if (!reducido()) anillo.scale.setScalar(1 + 0.25 * Math.sin(t * 3));
      if (performance.now() - ultMov > 120) velocidad *= 0.85;
      if (graciasOn && !reducido()) { pax.forEach((p, i) => { p.escala = 0.62 * (0.82 + 0.18 * Math.sin(t * 2.6 + i * 1.7)); }); paxSucio = true; }
      if (paxSucio) pintarPax();
      if (fotograma++ % 3 === 0) actualizarTip();
      renderer.render(scene, camera);
    }
    requestAnimationFrame(loop);

    /* --------------------------------------------------- arcos de datos */
    function armarArcos() {
      arcos.clear();
      const cerca = paradas.map((s, i) => ({ s, d: Math.abs(s.t - busT) })).sort((a, b) => a.d - b.d).slice(0, 14);
      cerca.forEach(({ s }) => {
        const a = W(s.x, s.y).setY(s.alto);
        const b = bus.position.clone().setY(9);
        const m = a.clone().lerp(b, 0.5); m.y += 30;
        const curva = new T.QuadraticBezierCurve3(a, m, b);
        const linea = new T.Line(new T.BufferGeometry().setFromPoints(curva.getPoints(30)), new T.LineBasicMaterial({ color: '#48acf5', transparent: true, opacity: 0.55 }));
        linea.userData.curva = curva;
        arcos.add(linea);
      });
    }

    /* ---------------------------------------------- cielo: noche ↔ alba */
    let alba = 0;
    function pintarCielo(k) {
      alba = k;
      scene.background.copy(NOCHE.bg).lerp(ALBA.bg, k);
      scene.fog.color.copy(scene.background);
      hemi.color.copy(NOCHE.sky).lerp(ALBA.sky, k);
      hemi.groundColor.copy(NOCHE.ground).lerp(ALBA.ground, k);
      hemi.intensity = 0.45 + 0.2 * k;
      sol.color.copy(NOCHE.sol).lerp(ALBA.sol, k);
      sol.intensity = 0.55 + 0.6 * k;
      sol.position.set(-600 + 1500 * k, 900 - 700 * k, -400);
      suelo.material.color.set('#060a12').lerp(new T.Color('#1d1614'), k);
      cieloU.horizonte.value.copy(scene.background);
      cieloU.cenit.value.set('#03060c').lerp(new T.Color('#3a4a6e'), k);
      estrellas.material.opacity = 0.75 * (1 - k);
      solDisco.material.opacity = k;
      solDisco.position.set(2600, -600 + 1300 * k, -7600);
      farolesMat.opacity = 0.55 * (1 - k * 0.85);
      haz.material.opacity = 0.12 * (1 - k);
      if (foco) foco.intensity = 2.2 * (1 - k);
    }

    /* ======================================================= API pública */
    const api = {
      ESCALA, N, NPORTAL,
      pointAt: (t) => { const { p } = enRuta(t); return { x: p.x * U, y: p.z * U }; },
      placeBus, driveBus, VIEWS, camara, resize, pick,
      get busT() { return busT; },
      get velocidad() { return velocidad; },
      carteles: CARTELES, pax, andenes,

      reset() {
        wifiOn = false; arcos.clear();
        pax.forEach((p) => { p.pos.copy(p.home); p.escala = 0; p.color.copy(C.azul); }); marcarPax();
        CARTELES.forEach((k) => { k.prog = 0; k.lit = false; pintarCartel(k); });
        redibujar(pantallaTex, (g, w, h) => dibujarPortal(g, w, h));
        bisagra.rotation.y = 0; luzPuerta.material.opacity = 0; rotIngresar.visible = true;
        andenes.forEach((a) => { a.material.emissiveIntensity = 0; });
      },
      wifi(on) { wifiOn = on; if (on) armarArcos(); else arcos.clear(); },
      async paxIn(tok, dur) {
        const lista = pax.slice().sort((a, b) => a.t - b.t);
        await tween(ms(dur || 1800), (k) => {
          const n = k * lista.length;
          lista.forEach((p, i) => { p.escala = Math.max(0, Math.min(1, n - i + 1)); });
          marcarPax();
        }, tok, (u) => u);
        lista.forEach((p) => { p.escala = 1; }); marcarPax();
      },
      async alPortal(tok, dur) {
        tween(ms(900), (k) => { bisagra.rotation.y = -1.9 * k; luzPuerta.material.opacity = 0.9 * k; }, tok);
        rotIngresar.visible = false;
        pax.forEach((p, i) => { if (!alPortalSet.has(i)) p.color.copy(C.gris); });
        const van = pax.filter((p, i) => alPortalSet.has(i));
        await volarPax(van, (p, k) => {
          const a = (k / van.length) * Math.PI * 2, r = 9 + (k % 3) * 6;
          return PUERTA.clone().add(new T.Vector3(Math.cos(a) * r, Math.sin(a) * r * 1.3, 4));
        }, dur || 1600, tok, 18, 50);
        van.forEach((p) => { p.color.copy(C.blanco); p.enPortal = true; }); marcarPax();
        redibujar(pantallaTex, (g, w, h) => dibujarPortal(g, w, h, fmt.int(D.kpi.active) + ' cuentas'));
      },
      async anuncios(tok, dur) {
        const van = pax.filter((p) => p.enPortal);
        const porCartel = Math.ceil(van.length / CARTELES.length);
        const destino = (p, k) => {
          const c = CARTELES[Math.min(CARTELES.length - 1, Math.floor(k / porCartel))];
          const j = k % porCartel;
          return c.pos.clone().add(new T.Vector3(-60 + (j % 7) * 20, 8 + Math.floor(j / 7) * 9, 26));
        };
        await volarPax(van, destino, dur || 1500, tok, 14, 70);
        CARTELES.forEach((k, i) => {
          k.lit = true;
          tween(ms(900), (u) => { k.prog = u; pintarCartel(k); }, tok);
          van.slice(i * porCartel, i * porCartel + clicsPor[i]).forEach((p) => { p.color.copy(C.verde); p.escala = 1.35; });
        });
        marcarPax();
      },
      terminal(on) { if (on) api.wifi(false); },
      encenderAnden(i) { andenes.forEach((a, j) => { a.material.emissiveIntensity = j === i ? 1.4 : 0; }); },
      vistaAnden(i) { const x = (term.position.x - 77.2 + i * 13.8) * U, y = (term.position.z) * U; return Object.assign(at(x, y + 250, 1500), { pitch: 0.62 }); },

      /* Estado acumulado hasta la etapa n (0 portada … 5 terminal), sin animar. */
      estado(n) {
        api.reset();
        if (n >= 2) { api.wifi(true); pax.forEach((p) => { p.escala = 1; }); }
        if (n >= 3) {
          bisagra.rotation.y = -1.9; luzPuerta.material.opacity = 0.9; rotIngresar.visible = false;
          let k = 0;
          pax.forEach((p, i) => {
            if (!alPortalSet.has(i)) { p.color.copy(C.gris); return; }
            const a = (k++ / NPORTAL) * Math.PI * 2;
            p.pos.copy(PUERTA).add(new T.Vector3(Math.cos(a) * 12, Math.sin(a) * 15, 4));
            p.color.copy(C.blanco); p.enPortal = true;
          });
          redibujar(pantallaTex, (g, w, h) => dibujarPortal(g, w, h, fmt.int(D.kpi.active) + ' cuentas'));
        }
        if (n >= 4) {
          const van = pax.filter((p) => p.enPortal);
          const porCartel = Math.ceil(van.length / CARTELES.length);
          van.forEach((p, k) => {
            const ci = Math.min(CARTELES.length - 1, Math.floor(k / porCartel)), c = CARTELES[ci], j = k % porCartel;
            p.pos.copy(c.pos).add(new T.Vector3(-60 + (j % 7) * 20, 8 + Math.floor(j / 7) * 9, 26));
            if (j < clicsPor[ci]) { p.color.copy(C.verde); p.escala = 1.35; }
          });
          CARTELES.forEach((k) => { k.lit = true; k.prog = 1; pintarCartel(k); });
        }
        if (n >= 5) api.terminal(true);
        marcarPax();
      },

      /* --------------------------------------------- cierre memorable */
      async irAlDestino(tok, dur) {
        enDestino = true; destG.visible = true;
        pax.forEach((p) => { if (!p.enPortal) p.escala = 0; }); marcarPax();
        await tween(ms(dur ?? 2200), (k) => {
          const p = extCurva.getPointAt(k), a = extCurva.getPointAt(Math.max(0, k - 0.02)), b = extCurva.getPointAt(Math.min(1, k + 0.02));
          ubicarBus(p.clone().setY(0), Math.atan2(b.z - a.z, b.x - a.x));
          extHecha.geometry.setDrawRange(0, Math.ceil(k * 200) * RAD * 6);
        }, tok);
      },
      async amanecer(tok, dur) { await tween(ms(dur ?? 3000), (k) => pintarCielo(k), tok); },
      async torresEmbudo(tok, ya) {
        torres.visible = true;
        for (let i = 0; i < EMBUDO.length; i++) {
          const e = EMBUDO[i];
          if (ya) { e.m.scale.y = e.alto; e.r.material.opacity = 1; continue; }
          tween(ms(1100), (k) => { e.m.scale.y = Math.max(0.001, e.alto * k); e.r.material.opacity = k; }, tok);
          await new Promise((r) => setTimeout(r, ms(260)));
        }
        if (!ya) await new Promise((r) => setTimeout(r, ms(900)));
      },
      /* Los 264 pasajeros se elevan y forman «GRACIAS» frente a la cámara. */
      async gracias(tok) {
        const c = document.createElement('canvas'); c.width = 900; c.height = 220;
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = '800 190px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GRACIAS', 450, 116);
        const datos = g.getImageData(0, 0, 900, 220).data;
        /* Grilla regular dentro de las letras (como un cartel de LED): se busca el paso
           que deja al menos N puntos y se toman N repartidos de forma pareja. */
        const lleno = (x, y) => datos[(Math.round(y) * 900 + Math.round(x)) * 4 + 3] > 128;
        let pts = [];
        for (let paso = 16; paso >= 4; paso -= 0.5) {
          pts = [];
          for (let y = paso / 2; y < 220; y += paso) for (let x = paso / 2; x < 900; x += paso) if (lleno(x, y)) pts.push([x, y]);
          if (pts.length >= N) break;
        }
        const elegidos = Array.from({ length: N }, (_, i) => pts[Math.floor(i * pts.length / N)]);
        // plano frente a la cámara, en el tercio superior de la pantalla
        const fwd = new T.Vector3(); camera.getWorldDirection(fwd);
        const dist = cam.dist * 0.55;
        const vh = 2 * Math.tan(camera.fov * Math.PI / 360) * dist, vw = vh * camera.aspect;
        const right = new T.Vector3().crossVectors(fwd, camera.up).normalize();
        const up = new T.Vector3().crossVectors(right, fwd).normalize();
        const centro = camera.position.clone().addScaledVector(fwd, dist).addScaledVector(up, vh * 0.345);
        banderin.visible = false; cartelTerm.visible = false;
        const ancho = vw * 0.6, escalaPx = ancho / 900;
        pax.forEach((p) => { if (p.escala < 0.5) p.pos.copy(DEST).setY(10); p.escala = 0.6; p.color.copy(C.ambar); });
        marcarPax();
        await volarPax(pax, (p, k) => {
          const [x, y] = elegidos[k];
          return centro.clone().addScaledVector(right, (x - 450) * escalaPx).addScaledVector(up, (110 - y) * escalaPx);
        }, 2200, tok, 4, 40);
        pax.forEach((p) => { p.escala = 0.62; }); marcarPax();
        graciasOn = true;
      },
      /* Posición en pantalla de un objeto 3D (para ensayos automáticos y accesos). */
      proyectar(tipo, i) {
        let p = null;
        if (tipo === 'bus') p = bus.position.clone().setY(8);
        else if (tipo === 'portal') p = PUERTA.clone();
        else if (tipo === 'cartel') p = CARTELES[i || 0].pos.clone().setY(62);
        else if (tipo === 'px') {
          const r = canvas.getBoundingClientRect();
          for (const q2 of pax) {
            if (q2.escala < 0.5) continue;
            const v = q2.pos.clone().project(camera);
            const x = r.left + (v.x + 1) / 2 * r.width, y = r.top + (1 - v.y) / 2 * r.height;
            if (v.z < 1 && x > 40 && x < r.width * 0.72 && y > 110 && y < r.height - 150) { const h = pick(x, y); if (h && h.tipo === 'px') return { x, y }; }
          }
          return null;
        }
        if (!p) return null;
        const r = canvas.getBoundingClientRect();
        const v = p.project(camera);
        return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
      },
      ocultarPax() { graciasOn = false; pax.forEach((p) => { p.escala = 0; }); marcarPax(); banderin.visible = true; },
      salirDestino() {
        if (!enDestino) return;
        enDestino = false; graciasOn = false; destG.visible = false; torres.visible = false; banderin.visible = true; cartelTerm.visible = true;
        EMBUDO.forEach((e) => { e.m.scale.y = 0.001; e.r.material.opacity = 0; });
        extHecha.geometry.setDrawRange(0, 0);
        pintarCielo(0);
        api.estado(5);
        placeBus(busT);
      }
    };
    api.estado(0);
    placeBus(0);
    return api;
  }

  window.INFI_ESCENA = { crear };
})();
