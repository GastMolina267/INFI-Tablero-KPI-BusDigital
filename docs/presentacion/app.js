/* ==========================================================================
   «El embudo a bordo» — motor de la presentación.
   Estados: portada → maniobra (0..3) → terminal ⇄ lamina → destino.
   Enter siempre completa o avanza; S salta a la Terminal; Esc vuelve a ella.
   Motor portado de PEF Final: tween con promesas, runToken para cancelar,
   ms() en cero con movimiento reducido, cámara por viewBox, sfx con Web Audio.
   ========================================================================== */
(function () {
  'use strict';

  const D = window.INFI_DATOS;
  const MAPA = window.INFI_MAPA;
  const C = window.INFI_CONTENIDO;
  const LAMINAS = C.LAMINAS;
  const { int, dec, pct } = C.fmt;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const html = document.documentElement;
  const body = document.body;
  const svgNS = 'http://www.w3.org/2000/svg';
  const params = new URLSearchParams(location.search);
  if (params.get('lite') === '1') html.classList.add('lite');

  /* ------------------------------------------------------------------------
     Movimiento
     ------------------------------------------------------------------------ */
  const MOTION_KEY = 'infi-force-motion';
  try { if (sessionStorage.getItem(MOTION_KEY) === '1') html.classList.add('force-motion'); } catch (e) { /* sin almacenamiento */ }
  const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionOn = () => !reduceMq.matches || html.classList.contains('force-motion');
  const ms = (x) => (motionOn() ? x : 0);
  const sleep = (t) => new Promise((res) => setTimeout(res, t));
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  let runToken = 0;
  const alive = (tok) => tok === runToken;

  function tween(dur, fn, tok, easing) {
    const e = easing || easeInOut;
    return new Promise((res) => {
      if (!dur) { fn(1); res(); return; }
      const t0 = performance.now();
      const step = (now) => {
        if (tok !== undefined && !alive(tok)) { res(); return; }
        const t = Math.min(1, Math.max(0, (now - t0) / dur));
        fn(e(t));
        if (t < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }

  /* ------------------------------------------------------------------------
     Sonido sintetizado (Web Audio). Arranca apagado salvo que se active (A).
     ------------------------------------------------------------------------ */
  const sfx = (() => {
    /* Diseño sonoro sintetizado (sin archivos): compresor + reverberación generada,
       motor continuo que sigue la velocidad del colectivo y efectos por evento. */
    let ctx = null, master = null, seco = null, rev = null;
    let on = false;
    try { on = sessionStorage.getItem('infi-sound') === '1'; } catch (e) { /* sin almacenamiento */ }
    const init = () => {
      if (ctx) return;
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
        master = ctx.createGain(); master.gain.value = on ? 0.55 : 0;
        master.connect(comp); comp.connect(ctx.destination);
        seco = ctx.createGain(); seco.connect(master);
        // reverberación: respuesta al impulso de ruido con caída exponencial (sala mediana)
        rev = ctx.createConvolver();
        const len = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
        rev.buffer = ir;
        const revGain = ctx.createGain(); revGain.gain.value = 0.32;
        rev.connect(revGain); revGain.connect(master);
      } catch (e) { ctx = null; }
    };
    const ok = () => ctx && on && ctx.state !== 'closed';
    const salida = (g, mojado) => { g.connect(seco); if (mojado) { const s = ctx.createGain(); s.gain.value = mojado; g.connect(s); s.connect(rev); } };
    const tono = (f, dur, { tipo = 'sine', vol = 0.15, f2, ataque = 0.005, mojado = 0, retraso = 0 } = {}) => {
      if (!ok()) return;
      const t = ctx.currentTime + retraso;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); salida(g, mojado); o.start(t); o.stop(t + dur + 0.05);
    };
    let ruidoBuf = null;
    const ruido = (dur, { vol = 0.2, f1 = 1000, f2, q = 1, tipo = 'bandpass', ataque = 0.005, mojado = 0, retraso = 0 } = {}) => {
      if (!ok()) return;
      if (!ruidoBuf) { ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const t = ctx.currentTime + retraso;
      const src = ctx.createBufferSource(); src.buffer = ruidoBuf;
      const fl = ctx.createBiquadFilter(); fl.type = tipo; fl.Q.value = q;
      fl.frequency.setValueAtTime(f1, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(fl); fl.connect(g); salida(g, mojado); src.start(t, Math.random()); src.stop(t + dur + 0.05);
    };

    /* Motor diésel: dos sierras desafinadas + ruido grave, filtrados; sigue la velocidad. */
    let motor = null;
    const motorOn = () => {
      if (!ok() || motor) return;
      const t = ctx.currentTime;
      const g = ctx.createGain(); g.gain.value = 0.0001;
      const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 260; fl.Q.value = 0.8;
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
      o1.type = o2.type = 'sawtooth'; o1.frequency.value = 38; o2.frequency.value = 38.7;
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 9; lg.gain.value = 0.25; // traqueteo
      const am = ctx.createGain(); am.gain.value = 0.75;
      lfo.connect(lg); lg.connect(am.gain);
      o1.connect(fl); o2.connect(fl); fl.connect(am); am.connect(g); salida(g, 0.08);
      [o1, o2, lfo].forEach((o) => o.start(t));
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.6);
      motor = { g, fl, o1, o2, lfo, raf: 0 };
      const seguir = () => {
        if (!motor) return;
        const v = window.__infiVel ? window.__infiVel() : 0;
        const now = ctx.currentTime;
        motor.o1.frequency.setTargetAtTime(36 + v * 34, now, 0.15);
        motor.o2.frequency.setTargetAtTime(36.8 + v * 35, now, 0.15);
        motor.fl.frequency.setTargetAtTime(220 + v * 620, now, 0.2);
        motor.g.gain.setTargetAtTime(0.035 + v * 0.075, now, 0.2);
        motor.raf = requestAnimationFrame(seguir);
      };
      seguir();
    };
    const motorOff = () => {
      if (!motor) return;
      const m = motor; motor = null; cancelAnimationFrame(m.raf);
      const t = ctx.currentTime;
      m.g.gain.setTargetAtTime(0.0001, t, 0.25);
      [m.o1, m.o2, m.lfo].forEach((o) => o.stop(t + 1.2));
    };

    return {
      init,
      get on() { return on; },
      toggle() {
        on = !on;
        try { sessionStorage.setItem('infi-sound', on ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
        if (master) master.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.05);
        if (!on) motorOff();
        return on;
      },
      motorOn, motorOff,
      /* arranque: burro de arranque + el motor toma vuelta */
      engine() { ruido(0.5, { vol: 0.18, f1: 180, f2: 90, q: 2, tipo: 'lowpass' }); tono(55, 0.5, { tipo: 'sawtooth', vol: 0.06, f2: 90 }); motorOn(); },
      frenoAire() { ruido(0.75, { vol: 0.16, f1: 5200, f2: 2400, q: 0.6, tipo: 'highpass', ataque: 0.02, mojado: 0.15 }); },
      timbre() { tono(1318, 0.9, { tipo: 'triangle', vol: 0.12, mojado: 0.5 }); tono(1046, 1.1, { tipo: 'triangle', vol: 0.1, mojado: 0.5, retraso: 0.16 }); },
      bell() { tono(659, 0.25, { vol: 0.05 }); [523, 784, 1047].forEach((f, i) => tono(f, 0.9, { tipo: 'sine', vol: 0.06, mojado: 0.6, retraso: 0.08 * i, f2: f * 1.002 })); },
      wifiOn() { tono(420, 0.7, { vol: 0.07, f2: 1260, mojado: 0.5 }); [0, 1, 2].forEach((i) => tono(1568 + i * 220, 0.12, { vol: 0.05, retraso: 0.5 + i * 0.12, mojado: 0.4 })); },
      beep() { tono(1320 + Math.random() * 120, 0.06, { vol: 0.045, mojado: 0.2 }); },
      pop() { tono(520 + Math.random() * 380, 0.09, { vol: 0.035, f2: 900, mojado: 0.3 }); },
      flap() { ruido(0.025, { vol: 0.12, f1: 2400 + Math.random() * 1200, q: 3 }); },
      rafagaFlap(n) { for (let i = 0; i < (n || 18); i++) ruido(0.02, { vol: 0.08, f1: 2000 + Math.random() * 2400, q: 3, retraso: i * 0.035 + Math.random() * 0.02 }); },
      whoosh() { ruido(0.5, { vol: 0.12, f1: 300, f2: 2600, q: 0.9, mojado: 0.3 }); },
      puerta() { ruido(0.6, { vol: 0.1, f1: 600, f2: 3000, q: 0.8, mojado: 0.4 }); tono(110, 0.3, { vol: 0.12, f2: 70 }); },
      cartel() { tono(120, 0.18, { tipo: 'square', vol: 0.03 }); ruido(0.05, { vol: 0.1, f1: 3000, q: 2 }); tono(880, 0.4, { vol: 0.04, mojado: 0.4, retraso: 0.08 }); },
      hoja() { ruido(0.32, { vol: 0.09, f1: 3800, f2: 900, q: 0.7, ataque: 0.02 }); },
      tick() { tono(2400, 0.02, { tipo: 'square', vol: 0.012 }); },
      chime() { [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.7, { tipo: 'triangle', vol: 0.07, retraso: i * 0.09, mojado: 0.5 })); },
      stamp() { tono(60, 0.35, { vol: 0.5, f2: 38 }); ruido(0.16, { vol: 0.3, f1: 900, f2: 200, mojado: 0.2 }); },
      impresora(seg) {
        if (!ok()) return;
        const d = seg || 1.2;
        tono(190, d, { tipo: 'sawtooth', vol: 0.025, ataque: 0.05 });
        for (let i = 0; i < d / 0.07; i++) ruido(0.015, { vol: 0.06, f1: 4200, q: 4, retraso: i * 0.07 });
      },
      amanecer() { [261.6, 329.6, 392, 493.9, 587.3].forEach((f, i) => tono(f, 4.2, { tipo: 'triangle', vol: 0.035, ataque: 1.4 + i * 0.1, mojado: 0.8, retraso: i * 0.12 })); },
      torre(i) { tono(196 * Math.pow(1.26, i), 0.8, { tipo: 'sine', vol: 0.06, f2: 196 * Math.pow(1.26, i) * 1.5, mojado: 0.5 }); },
      gracias() { [1047, 1319, 1568, 2093, 2637, 3136].forEach((f, i) => tono(f, 0.8, { vol: 0.04, retraso: 0.15 + i * 0.11, mojado: 0.7 })); }
    };
  })();
  ['pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, () => sfx.init(), { once: true }));
  /* pasajeros llegando: pequeños «pops» repartidos en el tiempo */
  const rafagaPops = (dur, n) => { if (!motionOn()) return; for (let i = 0; i < n; i++) setTimeout(() => sfx.pop(), Math.random() * dur); };

  /* ------------------------------------------------------------------------
     Escena 3D (escena.js, Three.js local) y cámara. La cámara se describe
     como una «caja» sobre el mapa (x, y, ancho) más dos opciones: chase
     (persecución detrás del colectivo) y pitch (inclinación fija).
     La escena suaviza el movimiento con inercia.
     ------------------------------------------------------------------------ */
  const scene = $('#gl');
  let X;
  try {
    X = window.INFI_ESCENA.crear({ canvas: scene, mapa: MAPA, datos: D, tween, ms, fmt: C.fmt, lite: html.classList.contains('lite') });
  } catch (err) {
    document.body.insertAdjacentHTML('beforeend', '<p class="sin-webgl" role="alert">Este navegador no pudo iniciar WebGL. La presentación necesita aceleración gráfica: probá con Edge o Chrome actualizados.</p>');
    throw err;
  }
  const VIEWS = Object.assign({}, X.VIEWS, {
    /* Portada: la punta de línea queda a la derecha del bloque de título, en cualquier ancho. */
    portada: () => {
      const cover = $('.cover');
      const right = cover ? Math.max(...Array.from(cover.children).map((c) => c.getBoundingClientRect().right)) : innerWidth * 0.5;
      const fx = Math.min(0.84, Math.max(0.6, (right + 260) / innerWidth));
      return X.VIEWS.portada(fx);
    }
  });
  $('#map-attr').textContent = MAPA.atribucion + ' · ' + MAPA.aclaracion;
  $('#pax-legend').innerHTML = `<i></i> 1 punto = ${X.ESCALA} usuarios · escala aproximada`;

  const cam = { chase: false, pitch: undefined, ...VIEWS.portada() };
  const applyCam = () => X.camara(cam);
  const setCam = (v) => { Object.assign(cam, { chase: false, pitch: undefined }, v); applyCam(); };
  function tweenCam(to, dur, tok, easing) {
    const from = { ...cam };
    cam.chase = !!to.chase;
    cam.pitch = to.pitch;
    return tween(ms(dur), (k) => {
      cam.x = from.x + (to.x - from.x) * k;
      cam.y = from.y + (to.y - from.y) * k;
      cam.w = from.w + (to.w - from.w) * k;
      cam.h = from.h + (to.h - from.h) * k;
      applyCam();
    }, tok, easing);
  }
  /* Cámara de persecución: detrás del colectivo, con inercia. */
  const follow = (w) => () => setCam(VIEWS.bus(w));

  window.__infi = { proyectar: X.proyectar, pick: X.pick }; // ensayos automáticos
  window.__infiVel = () => X.velocidad;
  X.placeBus(0);
  setCam(VIEWS.portada());
  addEventListener('resize', () => {
    X.resize();
    if (body.dataset.state === 'portada') setCam(VIEWS.portada()); else applyCam();
  });

  /* ------------------------------------------------------------------------
     Estado general, pasos y consola
     ------------------------------------------------------------------------ */
  let state = 'portada';
  const LAYERS = ['portada', 'maniobra', 'terminal', 'laminas', 'destino'];
  function setState(s, layer) {
    if (s === 'lamina' || s === 'portada') sfx.motorOff();
    if (s !== 'maniobra' || state !== 'maniobra') soltarInteraccion();
    state = s;
    body.dataset.state = s;
    LAYERS.forEach((id) => { $('#' + id).hidden = id !== (layer || s); });
  }

  const STEP_KEYS = ['salida', 'conexion', 'portal', 'anuncio', 'terminal', 'destino'];
  function setStep(key) {
    const idx = STEP_KEYS.indexOf(key);
    $$('#steps li').forEach((li, i) => {
      li.classList.toggle('on', i === idx);
      li.classList.toggle('done', i < idx);
      if (i === idx) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }

  const consoleEl = $('#console');
  const consoleLines = $('#console-lines');
  function log(text, cls) {
    const p = document.createElement('p');
    p.className = 'c-line ' + (cls || '');
    p.innerHTML = text;
    consoleLines.appendChild(p);
    while (consoleLines.children.length > 6) consoleLines.firstChild.remove();
    sfx.beep();
  }
  async function logs(lines, tok, gap) {
    for (const [t, c] of lines) {
      if (tok !== undefined && !alive(tok)) return;
      log(t, c);
      await sleep(ms(gap || 420));
    }
  }

  /* ------------------------------------------------------------------------
     Maniobras (F2: modo automático; la interacción con mouse llega en F4)
     ------------------------------------------------------------------------ */
  const K = D.kpi;
  const W = D.wifi;
  const S = D.snapshot;
  const fecha = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
  const semana = `${D.semana.inicio.slice(8, 10)}–${fecha(D.semana.fin)}`;

  /* Cada maniobra: tramo del recorrido (desde → hasta), cámara de entrada y
     coreografía automática. F4 suma la interacción con mouse sobre esto. */
  const MANIOBRAS = [
    {
      step: 'salida', titulo: 'Salida', desde: 0, hasta: 0.2, orador: 'G',
      hint: 'Mantené presionado el arranque, o Enter.',
      contadores: [['Tablas', S.tablas], ['Filas validadas', S.filas]],
      texto: 'Medimos con el dump real de producción, no con datos de ejemplo.',
      fuente: 'metadata de .data/dashboard.sqlite · docs/VERIFICACION.md',
      consola: [
        [`Snapshot PRD ${fecha(S.corte.slice(0, 10))} ${S.corte.slice(11, 16)} · ${S.tablas} tablas · ${int(S.filas)} filas validadas`],
        [`Zona horaria: ${S.zona} (${S.tz_coinciden}/${S.tz_dias} días coinciden con la referencia)`, 'c-ok'],
        [`Semana base: ${semana}`, 'c-key']
      ],
      vista: () => VIEWS.bus(1800),
      async auto(tok) {
        sfx.engine();
        await X.driveBus(this.hasta, 3600, tok, follow(1800));
      }
    },
    {
      step: 'conexion', titulo: 'Conexión', desde: 0.2, hasta: 0.45, orador: 'F',
      hint: 'Hacé clic en el router del techo del colectivo, o Enter.',
      contadores: [['Usuarios WiFi', K.wifi_users], ['Sesiones', W.sesiones], ['GB', W.gb], ['Líneas', W.lineas], ['Paradas de subida', W.paradas]],
      texto: `KPI 5: usuarios WiFi semanales · KPI 6: <b>${pct(K.wifi_retention, 2)}</b> vuelve a conectarse la semana siguiente (${int(K.wifi_returning)} / ${int(K.wifi_previous)}).`,
      fuente: 'radacct → wifi_sessions',
      consola: [
        ['router: ON · radacct escuchando', 'c-ok'],
        [`${int(K.wifi_users)} usuarios · ${int(W.sesiones)} sesiones · ${int(W.gb)} GB`],
        [`pico: ${D.pico.dia.toLowerCase()} ${D.pico.hora} h · ${int(D.pico.sesiones)} sesiones`, 'c-key']
      ],
      vista: () => VIEWS.bus(1500),
      async auto(tok) {
        X.wifi(true);
        sfx.wifiOn();
        await sleep(ms(700));
        await X.driveBus(this.hasta, 2600, tok, (p) => {
          const k = (X.busT - this.desde) / (this.hasta - this.desde);
          setCam(VIEWS.bus(1500 + k * 2600));
        });
        if (!alive(tok)) return;
        body.classList.add('pax-on');
        rafagaPops(2200, 18);
        await Promise.all([tweenCam(VIEWS.red(), 1800, tok), X.paxIn(tok, 2200)]);
      }
    },
    {
      step: 'portal', titulo: 'Portal', desde: 0.45, hasta: 0.56, orador: 'G',
      hint: 'Arrastrá a los pasajeros hacia la puerta del portal, o Enter.',
      contadores: [['Usuarios WiFi', K.wifi_users], ['Cuentas con acceso', K.active]],
      texto: `Penetración <b>${pct(K.penetration, 2)}</b> (meta ${pct(D.metas.penetration, 0)}). Retención WiFi ${pct(K.wifi_retention, 2)} contra retención del portal <b>${pct(K.retention, 2)}</b> (${int(K.returning)} / ${int(K.previous_active)}): vuelven al colectivo, pero no vuelven al portal.`,
      fuente: 'user_login_histories + radacct · identidades distintas: no es conversión persona a persona',
      consola: [
        [`portal cautivo: ${int(K.active)} cuentas con acceso`],
        [`penetración ${pct(K.penetration, 2)} · meta ${pct(D.metas.penetration, 0)}`, 'c-warn'],
        [`retención WiFi ${pct(K.wifi_retention, 2)} · retención portal ${pct(K.retention, 2)}`, 'c-key']
      ],
      vista: () => VIEWS.portal(),
      async auto(tok) {
        await X.driveBus(this.hasta, 1400, tok);
        if (!alive(tok)) return;
        sfx.puerta();
        rafagaPops(1900, 14);
        await X.alPortal(tok, 1700);
      }
    },
    {
      step: 'anuncio', titulo: 'Anuncio', desde: 0.56, hasta: 0.84, orador: 'F',
      hint: 'Tocá un cartel para responder al anuncio, o Enter.',
      contadores: [['Impresiones', K.views], ['Cuentas alcanzadas', K.reach], ['Clics', K.clicks]],
      texto: `CTR <b>${pct(K.ctr, 5)}</b>. Por creativo: ${D.creativos.map((c) => `${c.id} ${pct(c.ctr, 2)}`).join(' · ')}. De ${int(K.wifi_users)} conectados a ${int(K.clicks)} clics.`,
      fuente: 'indicators (views y clicks de la plataforma portal)',
      consola: [
        [`${int(K.views)} impresiones · ${int(K.reach)} cuentas alcanzadas`],
        [`${int(K.clicks)} clics · CTR ${pct(K.ctr, 5)}`, 'c-key'],
        ['llegando a la Terminal de control…', 'c-dim']
      ],
      vista: () => VIEWS.carteles(),
      async auto(tok) {
        rafagaPops(1700, 12);
        [0, 1, 2].forEach((i) => setTimeout(() => sfx.cartel(), ms(1700) + i * 160));
        await Promise.all([X.driveBus(this.hasta, 2400, tok), X.anuncios(tok, 1600)]);
        if (!alive(tok)) return;
        sfx.chime();
      }
    }
  ];

  let maniobra = -1;
  let mDone = false;
  let mRunning = false;
  let etapa = 0; // etapa de escena ya aplicada (ver X.estado)

  /* ------------------------------------------------------------------------
     Interacción con mouse (una por maniobra). Cada una recibe una señal que
     se aborta al completar o al salir de la maniobra, y llama a `listo()`.
     Enter completa siempre lo mismo en automático.
     ------------------------------------------------------------------------ */
  let mAbort = null;
  function soltarInteraccion() {
    if (mAbort) { mAbort.abort(); mAbort = null; }
  }
  const sobre = (x, y, sel) => {
    const n = document.elementFromPoint(x, y);
    return !!(n && n.closest && n.closest(sel));
  };

  const INTERACCION = {
    /* M1: mantener presionado el arranque (palanca de un colectivo). */
    salida(sig, listo) {
      const hold = $('#hold');
      const DUR = 1100;
      let raf = 0, t0 = 0, ok = false;
      hold.hidden = false;
      hold.classList.remove('ok', 'pressing');
      hold.style.setProperty('--p', 0);
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / DUR);
        hold.style.setProperty('--p', p.toFixed(3));
        if (p >= 1) {
          ok = true;
          hold.classList.add('ok');
          listo('arranque: palanca a fondo · motor en marcha');
          return;
        }
        raf = requestAnimationFrame(tick);
      };
      const down = (e) => {
        if (ok || e.button > 0) return;
        e.preventDefault();
        hold.setPointerCapture(e.pointerId);
        hold.classList.add('pressing');
        t0 = performance.now();
        sfx.flap();
        raf = requestAnimationFrame(tick);
      };
      const up = () => {
        cancelAnimationFrame(raf);
        hold.classList.remove('pressing');
        if (!ok) hold.style.setProperty('--p', 0);
      };
      hold.addEventListener('pointerdown', down, { signal: sig });
      hold.addEventListener('pointerup', up, { signal: sig });
      hold.addEventListener('pointercancel', up, { signal: sig });
      sig.addEventListener('abort', () => {
        cancelAnimationFrame(raf);
        setTimeout(() => { hold.hidden = true; }, ok ? ms(500) : 0);
      });
    },

    /* M2: clic en el router del techo (el colectivo 3D). */
    conexion(sig, listo) {
      const hover = (e) => { scene.style.cursor = (X.pick(e.clientX, e.clientY) || {}).tipo === 'bus' ? 'pointer' : ''; };
      scene.addEventListener('pointermove', hover, { signal: sig });
      scene.addEventListener('click', (e) => {
        if ((X.pick(e.clientX, e.clientY) || {}).tipo === 'bus') listo('clic en el router del techo');
      }, { signal: sig });
      sig.addEventListener('abort', () => { scene.style.cursor = ''; });
    },

    /* M3: arrastrar a los pasajeros (o al colectivo) hasta la puerta del portal. */
    portal(sig, listo) {
      const ghost = $('#drag-ghost');
      $('span', ghost).textContent = `${int(K.wifi_users)} usuarios WiFi`;
      let drag = false;
      const agarrable = (h) => h && (h.tipo === 'px' || h.tipo === 'bus');
      const enPortal = (e) => (X.pick(e.clientX, e.clientY) || {}).tipo === 'portal';
      const mover = (e) => {
        ghost.style.setProperty('--x', e.clientX + 'px');
        ghost.style.setProperty('--y', e.clientY + 'px');
        ghost.classList.toggle('hot', enPortal(e));
      };
      scene.addEventListener('pointermove', (e) => {
        if (drag) { mover(e); return; }
        scene.style.cursor = agarrable(X.pick(e.clientX, e.clientY)) ? 'grab' : '';
      }, { signal: sig });
      scene.addEventListener('pointerdown', (e) => {
        if (e.button > 0 || !agarrable(X.pick(e.clientX, e.clientY))) return;
        e.preventDefault();
        drag = true;
        scene.setPointerCapture(e.pointerId);
        scene.style.cursor = 'grabbing';
        ghost.classList.remove('in', 'back', 'hot');
        ghost.hidden = false;
        mover(e);
        sfx.flap();
      }, { signal: sig });
      const soltar = (e) => {
        if (!drag) return;
        drag = false;
        scene.style.cursor = '';
        const ok = e.type === 'pointerup' && enPortal(e);
        ghost.classList.add(ok ? 'in' : 'back');
        setTimeout(() => { ghost.hidden = true; }, ms(320) + 20);
        if (ok) listo('pasajeros en la puerta del portal cautivo');
        else log('fuera del portal: siguen viajando conectados sin entrar', 'c-dim');
      };
      scene.addEventListener('pointerup', soltar, { signal: sig });
      scene.addEventListener('pointercancel', soltar, { signal: sig });
      sig.addEventListener('abort', () => { scene.style.cursor = ''; if (drag) ghost.hidden = true; });
    },

    /* M4: tocar un cartel para responder al anuncio. */
    anuncio(sig, listo) {
      scene.addEventListener('pointermove', (e) => { scene.style.cursor = (X.pick(e.clientX, e.clientY) || {}).tipo === 'cartel' ? 'pointer' : ''; }, { signal: sig });
      scene.addEventListener('click', (e) => {
        const h = X.pick(e.clientX, e.clientY);
        if (!h || h.tipo !== 'cartel') return;
        const c = X.carteles[h.i];
        listo(`clic en el creativo ${c.c.id} · CTR ${pct(c.c.ctr, 2)}`);
      }, { signal: sig });
      sig.addEventListener('abort', () => { scene.style.cursor = ''; });
    }
  };

  function armarInteraccion(i) {
    soltarInteraccion();
    mAbort = new AbortController();
    const sig = mAbort.signal;
    const m = MANIOBRAS[i];
    INTERACCION[m.step](sig, (mensaje) => {
      if (sig.aborted || mRunning || mDone || maniobra !== i) return;
      log(mensaje, 'c-ok');
      completarManiobra();
    });
  }

  /* Lleva la escena al estado acumulado de la etapa n, sin animar. */
  function escenaEn(n, t) {
    X.salirDestino();
    body.classList.remove('gracias');
    if (etapa !== n) { X.estado(n); etapa = n; }
    if (Math.abs(X.busT - t) > 1e-6) X.placeBus(t);
    body.classList.toggle('pax-on', n >= 2 && n <= 4);
  }

  function contadores(list) {
    $('#m-counters').innerHTML = list.map(([k]) => `<div class="cnt"><span class="cnt-v">0</span><span class="cnt-k">${k}</span></div>`).join('');
  }
  function contar(list, dur, tok) {
    const vs = $$('#m-counters .cnt-v');
    return tween(ms(dur), (k) => { list.forEach(([, v], i) => { vs[i].textContent = int(v * k); }); }, tok, easeOut);
  }

  function enterManiobra(i) {
    const tok = ++runToken;
    maniobra = i;
    mDone = false;
    mRunning = false;
    const m = MANIOBRAS[i];
    escenaEn(i, m.desde);
    setState('maniobra');
    setStep(m.step);
    consoleEl.classList.add('show');
    $('#m-panel').classList.remove('done');
    $('#m-title').textContent = m.titulo;
    contadores(m.contadores);
    $('#m-text').innerHTML = '';
    $('#m-source').textContent = '';
    $('#m-hint').textContent = m.hint;
    $('#btn-auto').innerHTML = 'Completar <kbd>Enter</kbd>';
    setNotes('m' + i);
    tweenCam(m.vista(), 1300, tok);
    armarInteraccion(i);
    $('#btn-auto').focus({ preventScroll: true });
  }

  async function completarManiobra() {
    if (mRunning || mDone) return;
    mRunning = true;
    soltarInteraccion();
    const tok = ++runToken;
    const m = MANIOBRAS[maniobra];
    $('#m-hint').textContent = '';
    marcarMomento('completar');
    await Promise.all([m.auto(tok), contar(m.contadores, 2400, tok), logs(m.consola, tok, 650)]);
    if (!alive(tok)) return;
    etapa = maniobra === 0 ? 1 : maniobra + 1;
    $('#m-text').innerHTML = m.texto;
    $('#m-source').textContent = 'Fuente: ' + m.fuente;
    $('#m-panel').classList.add('done');
    $('#btn-auto').innerHTML = (maniobra === MANIOBRAS.length - 1 ? 'Entrar a la Terminal' : 'Siguiente maniobra') + ' <kbd>Enter</kbd>';
    mRunning = false;
    mDone = true;
  }

  function avanzar() {
    if (state === 'portada') { enterManiobra(0); return; }
    if (state !== 'maniobra') return;
    if (!mDone) { completarManiobra(); return; }
    if (maniobra < MANIOBRAS.length - 1) enterManiobra(maniobra + 1);
    else showTerminal(true);
  }

  /* ------------------------------------------------------------------------
     Terminal: tablero de partidas con filas split-flap
     ------------------------------------------------------------------------ */
  const seen = new Set();
  let current = -1;
  const FLAP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·';

  function flapText(node, text, delay) {
    const chars = Array.from(text);
    node.setAttribute('aria-label', text);
    node.innerHTML = chars.map((c) => `<span class="fl${c === ' ' ? ' sp' : ''}" aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
    if (!motionOn()) return;
    $$('.fl', node).forEach((s, i) => {
      const final = chars[i];
      if (final === ' ') return;
      let n = 4 + ((i * 7) % 6);
      s.textContent = FLAP[(Math.random() * FLAP.length) | 0];
      s.classList.add('flipping');
      const tick = () => {
        if (!node.isConnected) return;
        if (--n <= 0) { s.textContent = final; s.classList.remove('flipping'); return; }
        s.textContent = FLAP[(Math.random() * FLAP.length) | 0];
        setTimeout(tick, 55);
      };
      setTimeout(tick, delay + i * 18);
    });
  }

  function firstUnseen() {
    for (let i = 0; i < LAMINAS.length; i++) if (!seen.has(i)) return i;
    return -1;
  }

  function renderBoard() {
    const next = firstUnseen();
    const rows = $('#board-rows');
    rows.innerHTML = LAMINAS.map((l, i) => {
      const ln = C.LINEAS[l.linea];
      const estado = seen.has(i) ? 'PARTIÓ' : i === next ? 'EMBARCANDO' : 'A HORARIO';
      const cls = seen.has(i) ? 'is-gone' : i === next ? 'is-next' : '';
      return `<li><button type="button" class="b-row ${cls}" data-i="${i}" style="--lc:${ln.color}">
        <span class="b-anden">${String(i + 1).padStart(2, '0')}</span>
        <span class="b-dest" data-flap="${l.tema.toUpperCase()}"></span>
        <span class="b-linea"><i></i>${ln.nombre}</span>
        <span class="b-estado" data-flap="${estado}"></span>
      </button></li>`;
    }).join('');
    $$('.b-row', rows).forEach((b, i) => {
      b.addEventListener('click', () => entrarAnden(Number(b.dataset.i)));
      flapText($('.b-dest', b), $('.b-dest', b).dataset.flap, ms(80) * i);
      flapText($('.b-estado', b), $('.b-estado', b).dataset.flap, ms(80) * i + ms(200));
    });
    if (motionOn()) sfx.rafagaFlap(26);
    $('#btn-board-next').disabled = next < 0;
  }

  function showTerminal(fromRitual) {
    const desdeLamina = state === 'lamina';
    runToken++;
    closeSlides();
    setState('terminal');
    setStep('terminal');
    consoleEl.classList.remove('show');
    $('#board-week').textContent = `Semana base ${semana} · Córdoba UTC−3`;
    body.classList.remove('pax-on');
    setNotes(null);
    const mostrar = () => {
      body.classList.remove('arriving');
      renderBoard();
      const focusRow = $('.b-row.is-next') || $('.b-row');
      if (focusRow) focusRow.focus({ preventScroll: true });
    };
    if (fromRitual && motionOn()) {
      /* Llegada: el colectivo entra a la Terminal, se encienden los andenes y cae el tablero. */
      const tok = runToken;
      body.classList.add('arriving');
      X.terminal(true);
      etapa = 5;
      Promise.all([X.driveBus(1, 1700, tok), tweenCam(VIEWS.terminal(), 1700, tok)]).then(async () => {
        if (!alive(tok)) return;
        sfx.motorOff(); sfx.frenoAire(); setTimeout(() => sfx.timbre(), 350);
        for (let i = 0; i < X.andenes.length; i++) { X.encenderAnden(i); await sleep(45); }
        X.encenderAnden(-1);
        if (alive(tok)) mostrar();
      });
    } else {
      escenaEn(5, 1);
      X.encenderAnden(-1);
      // Al volver de una lámina, la cámara sale del andén hacia el tablero.
      if (desdeLamina && motionOn()) tweenCam(VIEWS.terminal(), 650, runToken); else setCam(VIEWS.terminal());
      mostrar();
    }
  }

  /* Desde la Terminal, la cámara entra al andén de la lámina y recién ahí se abre. */
  let entrando = false;
  async function entrarAnden(i) {
    if (i < 0 || entrando) return;
    if (state !== 'terminal' || !motionOn()) { openSlide(i, 'up'); return; }
    entrando = true;
    const tok = ++runToken;
    body.classList.add('entrando');
    X.encenderAnden(i);
    sfx.whoosh();
    await tweenCam(X.vistaAnden(i), 650, tok);
    entrando = false;
    body.classList.remove('entrando');
    if (alive(tok)) openSlide(i, 'up');
  }

  /* ------------------------------------------------------------------------
     Láminas
     ------------------------------------------------------------------------ */
  const desk = $('#desk');
  let timers = [];
  let rafs = [];
  const api = {
    ms,
    /* later(fn, ms) o later(ms, fn): acepta los dos órdenes. */
    later(a, b) { const [fn, t] = typeof a === 'function' ? [a, b] : [b, a]; const id = setTimeout(fn, t); timers.push(id); return id; },
    raf(fn) {
      const rec = { on: true };
      const lp = (now) => { if (!rec.on) return; fn(now); requestAnimationFrame(lp); };
      requestAnimationFrame(lp);
      rafs.push(rec);
    },
    goTo(i) { openSlide(i, i > current ? 'right' : 'left'); },
    bindGoto(root) {
      $$('[data-goto]', root).forEach((n) => {
        n.addEventListener('click', () => api.goTo(Number(n.dataset.goto)));
        n.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); api.goTo(Number(n.dataset.goto)); } });
      });
    },
    /* Teclas propias de la lámina (Enter, ↑, ↓…). Devolver true consume la tecla. */
    teclas(fn) { slideKeys = fn; },
    sfx: (n) => { if (sfx[n]) sfx[n](); },
    /* Avisa al guion que pasó algo en la lámina (activa el momento que lo espera). */
    momento: (evento) => marcarMomento(evento)
  };
  let slideKeys = null;
  const chevron = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const CHEVRON_IZQ = chevron('M15 5l-7 7 7 7');
  const CHEVRON_DER = chevron('M9 5l7 7-7 7');
  function limpiar() {
    timers.forEach(clearTimeout); timers = [];
    rafs.forEach((r) => { r.on = false; }); rafs = [];
    slideKeys = null;
  }

  function openSlide(i, dir) {
    if (i < 0 || i >= LAMINAS.length) return;
    runToken++;
    limpiar();
    const l = LAMINAS[i];
    const ln = C.LINEAS[l.linea];
    const prev = desk.querySelector('.sheet:not(.leave-left):not(.leave-right)');
    if (prev) {
      prev.classList.add(dir === 'left' ? 'leave-right' : 'leave-left');
      setTimeout(() => prev.remove(), ms(420) + 20);
    }
    current = i;
    seen.add(i);
    setState('lamina', 'laminas');
    sfx.hoja();
    setStep('terminal');
    const sh = document.createElement('article');
    sh.className = 'sheet enter-' + (dir || 'up');
    sh.style.setProperty('--lc', ln.color);
    sh.setAttribute('aria-labelledby', 'sheet-title-' + i);
    sh.innerHTML = `
      <header class="sheet-head">
        <div class="sheet-badge" title="${ln.nombre}">
          <span class="badge-ico">${C.ICONOS[l.icono]}</span>
          <span class="badge-n">${String(i + 1).padStart(2, '0')}</span>
          <span class="badge-l">${ln.nombre}</span>
        </div>
        <div class="sheet-titles">
          <h2 id="sheet-title-${i}">${l.titulo}</h2>
          <p class="sheet-sub">${l.sub}</p>
        </div>
      </header>
      <div class="sheet-body">${l.html()}</div>
      <footer class="sheet-foot">
        <span class="sheet-ev">Evidencia: <code>${l.evidencia}</code></span>
        <ol class="ruta-lam" aria-label="Paradas del recorrido">
          ${LAMINAS.map((x, j) => `<li><button type="button" class="rl${j === i ? ' on' : ''}${seen.has(j) && j !== i ? ' vista' : ''}" data-goto="${j}" style="--c:${C.LINEAS[x.linea].color}" aria-label="Parada ${String(j + 1).padStart(2, '0')}: ${x.tema}"${j === i ? ' aria-current="step"' : ''} data-tip="<b>${String(j + 1).padStart(2, '0')} · ${x.tema}</b>${x.titulo}"></button></li>`).join('')}
        </ol>
        <span class="sheet-count">${String(i + 1).padStart(2, '0')} / ${LAMINAS.length} <kbd>O</kbd></span>
        <nav class="sheet-nav" aria-label="Láminas">
          <button type="button" class="nav-btn" data-nav="prev" ${i <= 0 ? 'disabled' : ''} aria-label="Lámina anterior" ${i > 0 ? `data-tip="Anterior: ${LAMINAS[i - 1].tema}"` : ''}>${CHEVRON_IZQ}</button>
          <button type="button" class="nav-btn" data-nav="terminal">Terminal <kbd>Esc</kbd></button>
          <button type="button" class="nav-btn nav-next" data-nav="next" data-tip="${i >= LAMINAS.length - 1 ? 'Ir al destino (cierre)' : 'Siguiente: ' + LAMINAS[i + 1].tema}">${i >= LAMINAS.length - 1 ? 'Destino' : 'Siguiente'} ${CHEVRON_DER}</button>
        </nav>
      </footer>`;
    desk.appendChild(sh);
    $$('[data-backup]', sh).forEach((b) => b.addEventListener('click', toggleBackup));
    $$('[data-nav]', sh).forEach((b) => b.addEventListener('click', () => {
      const n = b.dataset.nav;
      if (n === 'prev') api.goTo(current - 1);
      else if (n === 'terminal') showTerminal(false);
      else if (current >= LAMINAS.length - 1) showDestino();
      else api.goTo(current + 1);
    }));
    if (l.init) l.init(sh, api);
    api.bindGoto(sh);
    activarTips(sh);
    activarDeslizar(sh);
    setNotes('p' + i);
  }

  function closeSlides() {
    limpiar();
    desk.innerHTML = '';
    current = -1;
    ocultarTip();
  }

  /* Tooltips de las láminas: cualquier elemento con data-tip (mouse o foco). */
  const tipL = document.createElement('div');
  tipL.className = 'ltip'; tipL.hidden = true; tipL.setAttribute('role', 'tooltip');
  document.body.appendChild(tipL);
  function ocultarTip() { tipL.hidden = true; }
  function mostrarTip(el) {
    tipL.innerHTML = el.dataset.tip;
    tipL.hidden = false;
    const r = el.getBoundingClientRect(), w = tipL.offsetWidth, h = tipL.offsetHeight;
    let x = r.left + r.width / 2 - w / 2, y = r.top - h - 10;
    if (y < 64) y = r.bottom + 10;
    x = Math.max(8, Math.min(innerWidth - w - 8, x));
    tipL.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  function activarTips(root) {
    $$('[data-tip]', root).forEach((el) => {
      if (!el.matches('button, a, [tabindex]')) el.setAttribute('tabindex', '0');
    });
    root.addEventListener('pointerover', (e) => { const el = e.target.closest('[data-tip]'); if (el && root.contains(el)) mostrarTip(el); });
    root.addEventListener('pointerout', (e) => { const el = e.target.closest('[data-tip]'); if (el && !el.contains(e.relatedTarget)) ocultarTip(); });
    root.addEventListener('focusin', (e) => { const el = e.target.closest('[data-tip]'); if (el) mostrarTip(el); });
    root.addEventListener('focusout', ocultarTip);
  }

  /* Deslizar (mouse o táctil) para pasar de lámina, salvo sobre controles. */
  function activarDeslizar(sh) {
    let x0 = null, y0 = 0;
    const body = $('.sheet-body', sh);
    body.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || e.target.closest('button, a, input, .chip, .f-row, [data-goto], [draggable]')) return;
      x0 = e.clientX; y0 = e.clientY;
    });
    body.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) < 90 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
      if (dx < 0) { if (current >= LAMINAS.length - 1) showDestino(); else api.goTo(current + 1); }
      else api.goTo(current - 1);
    });
  }

  /* Vista general (O): las 12 paradas como tarjetas, para saltar a cualquiera. */
  const vista = $('#vista-general');
  function toggleVista() {
    if (!vista.hidden) { vista.hidden = true; return; }
    $('.vg-grid', vista).innerHTML = LAMINAS.map((l, j) => `
      <button type="button" class="vg-card${j === current ? ' on' : ''}${seen.has(j) ? ' vista' : ''}" data-i="${j}" style="--c:${C.LINEAS[l.linea].color}">
        <span class="vg-n">${String(j + 1).padStart(2, '0')}</span>
        <span class="vg-l">${C.LINEAS[l.linea].nombre} · ${l.tema}</span>
        <strong>${l.titulo}</strong>
        <span class="vg-e">${seen.has(j) ? 'Partió' : 'A horario'} · ${l.orador} · ${Math.floor(l.dur / 60)}:${String(l.dur % 60).padStart(2, '0')}</span>
      </button>`).join('');
    $$('.vg-card', vista).forEach((b) => b.addEventListener('click', () => { vista.hidden = true; const j = Number(b.dataset.i); if (state === 'lamina') api.goTo(j); else entrarAnden(j); }));
    vista.hidden = false;
    ($('.vg-card.on', vista) || $('.vg-card', vista)).focus({ preventScroll: true });
  }
  vista.addEventListener('click', (e) => { if (e.target === vista) vista.hidden = true; });

  /* ------------------------------------------------------------------------
     Destino: el colectivo sale de la Terminal hacia la parada final, el
     tribunal marca la nota en el validador y se pica el boleto.
     ------------------------------------------------------------------------ */
  let nota = null;
  let picado = false;
  const pads = $('#grade-pads');
  pads.innerHTML = Array.from({ length: 10 }, (_, i) => `<button type="button" data-n="${i + 1}" aria-pressed="false" aria-label="Nota ${i + 1}">${i + 1}</button>`).join('');
  function elegirNota(n) {
    if (picado) return;
    nota = n;
    const conFoco = pads.contains(document.activeElement);
    $$('button', pads).forEach((x) => {
      const on = Number(x.dataset.n) === n;
      x.classList.toggle('on', on);
      x.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on && conFoco) x.focus({ preventScroll: true }); // Enter pica la nota marcada, no la que tenía foco
    });
    const screen = $('#val-nota');
    screen.textContent = n || '–';
    screen.classList.remove('tick'); void screen.offsetWidth; screen.classList.add('tick');
    $('#btn-validate').disabled = !n;
    if (n) sfx.beep();
  }
  $$('button', pads).forEach((b) => b.addEventListener('click', () => elegirNota(Number(b.dataset.n))));
  const notaParam = Number(params.get('nota'));
  if (notaParam >= 1 && notaParam <= 10) elegirNota(Math.round(notaParam));

  const fechaHora = () => new Date().toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  function prepararDestino() {
    picado = false;
    body.classList.remove('gracias');
    $('.validador').classList.remove('done');
    const t = $('#ticket');
    t.hidden = true;
    t.classList.remove('printed', 'punched');
    $('#fin').hidden = true;
    $('#btn-validate').disabled = !nota;
    $('#btn-validate').innerHTML = 'Picar el boleto <kbd>Enter</kbd>';
  }

  async function showDestino() {
    const tok = ++runToken;
    closeSlides();
    setState('destino');
    setStep('destino');
    consoleEl.classList.remove('show');
    body.classList.remove('pax-on', 'arriving');
    escenaEn(5, 1);
    prepararDestino();
    setNotes('destino');
    if (motionOn()) {
      /* Cierre: sale de la Terminal, amanece sobre Córdoba, la cámara sube y se
         levantan las torres del embudo en su lugar del mapa. */
      body.classList.add('viajando');
      setCam(VIEWS.terminal());
      sfx.engine();
      await Promise.all([X.irAlDestino(tok, 2600), tweenCam(VIEWS.destino(), 2600, tok)]);
      if (!alive(tok)) return;
      sfx.motorOff(); sfx.frenoAire(); setTimeout(() => sfx.timbre(), 350);
      await Promise.all([X.amanecer(tok, 2800), tweenCam(VIEWS.cierre(), 2800, tok)]);
      if (!alive(tok)) return;
      sfx.amanecer();
      [0, 1, 2, 3].forEach((i) => setTimeout(() => sfx.torre(i), ms(260) * i));
      await X.torresEmbudo(tok);
      if (!alive(tok)) return;
      body.classList.remove('viajando');
    } else {
      await X.irAlDestino(tok, 0);
      await X.amanecer(tok, 0);
      await X.torresEmbudo(tok);
      setCam(VIEWS.cierre());
    }
    marcarMomento('llegada');
    const first = $('button.on', pads) || $('button', pads);
    first.focus({ preventScroll: true });
  }

  /* Adelanta la secuencia del cierre (Enter o clic): deja el estado final sin animar. */
  async function adelantarCierre() {
    if (!body.classList.contains('viajando')) return;
    const tok = ++runToken;
    await X.irAlDestino(tok, 0);
    await X.amanecer(tok, 0);
    await X.torresEmbudo(tok, true);
    setCam(VIEWS.cierre());
    body.classList.remove('viajando');
    marcarMomento('llegada');
    ($('button.on', pads) || $('button', pads)).focus({ preventScroll: true });
  }
  $('#gl').addEventListener('click', () => { if (state === 'destino') adelantarCierre(); });
  async function picarBoleto() {
    if (!nota || picado || body.classList.contains('viajando')) return;
    picado = true;
    const tok = ++runToken;
    $('.validador').classList.add('done');
    $('#btn-validate').textContent = 'Boleto picado';
    $('#t-grade').textContent = nota;
    $('#t-when').textContent = fechaHora();
    const max = K.wifi_users;
    $('#t-funnel').innerHTML = [
      [K.wifi_users, 'Usuarios WiFi a bordo'], [K.active, 'Cuentas en el portal'], [K.reach, 'Cuentas alcanzadas'], [K.clicks, 'Clics en anuncios']
    ].map(([v, k], i) => `<li style="--w:${Math.max(0.8, 100 * v / max).toFixed(2)}%;--i:${i}"><span>${k}</span><b>${int(v)}</b><i></i></li>`).join('');
    const t = $('#ticket');
    t.hidden = false;
    t.classList.remove('printed', 'punched');
    void t.offsetWidth;
    t.classList.add('printed');
    if (motionOn()) sfx.impresora(1.2);
    await sleep(ms(1250));
    if (!alive(tok)) return;
    t.classList.add('punched');
    sfx.stamp();
    await sleep(ms(650));
    if (!alive(tok)) return;
    sfx.chime();
    body.classList.add('gracias');
    $('#fin').hidden = false;
    marcarMomento('boleto');
    $('#btn-questions').focus({ preventScroll: true });
    sfx.gracias();
    await X.gracias(tok); // los 264 pasajeros se elevan y forman «GRACIAS»
  }
  $('#btn-validate').addEventListener('click', picarBoleto);
  $('#btn-regrade').addEventListener('click', () => {
    runToken++;
    prepararDestino();
    X.ocultarPax();
    ($('button.on', pads) || $('button', pads)).focus({ preventScroll: true });
  });

  /* ------------------------------------------------------------------------
     Portada
     ------------------------------------------------------------------------ */
  function showPortada() {
    runToken++;
    closeSlides();
    maniobra = -1;
    setState('portada');
    setStep('salida');
    $$('#steps li').forEach((li) => li.classList.remove('on', 'done'));
    consoleEl.classList.remove('show');
    consoleLines.innerHTML = '';
    body.classList.remove('pax-on', 'arriving');
    escenaEn(0, 0);
    tweenCam(VIEWS.portada(), 900, runToken);
    setNotes('portada');
    $('#btn-start').focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------------
     Notas, ayuda, respaldo, cronómetro, sonido, movimiento, pantalla completa
     ------------------------------------------------------------------------ */
  /* Ritmo de ensayo: minuto objetivo de cada bloque, con las duraciones del guion, escalado a ?min=. */
  const PLAN = ['portada', 'm0', 'm1', 'm2', 'm3'].concat(LAMINAS.map((_, i) => 'p' + i), ['destino'])
    .map((k) => [k, window.INFI_GUION.GUION[k].momentos.reduce((s, m) => s + m.seg, 0)]);
  const BLOQUES = {};
  PLAN.reduce((acc, [k, d]) => { BLOQUES[k] = { desde: acc, dur: d }; return acc + d; }, 0);
  const mmss = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.round(s % 60)).padStart(2, '0');
  function pintarRitmo() {
    const out = $('#notes-ritmo');
    const b = BLOQUES[bloque];
    if (!out) return;
    if (!b) { out.textContent = 'Terminal: elegí la próxima partida.'; return; }
    const k = (minutos * 60) / 900; // el guion de referencia dura 15:00
    const objetivo = b.desde * k;
    const trans = minutos * 60 - restante;
    let txt = `Objetivo: empezar en ${mmss(objetivo)} · durar ${mmss(b.dur * k)}`;
    if (trans > 0) {
      const dif = trans - objetivo;
      const cls = dif > 20 ? 'tarde' : dif < -20 ? 'antes' : 'justo';
      txt += ` · van ${mmss(trans)} <b class="${cls}">${dif >= 0 ? '+' : '−'}${mmss(Math.abs(dif))}</b>`;
    }
    out.innerHTML = txt;
  }
  const toggle = (id) => () => { const n = $('#' + id); n.hidden = !n.hidden; };
  const toggleNotes = toggle('notes');
  const toggleHelp = toggle('help');
  const toggleBackup = toggle('backup');
  $('#btn-notes').addEventListener('click', toggleNotes);
  $('#btn-help').addEventListener('click', toggleHelp);
  $$('[data-close]').forEach((b) => b.addEventListener('click', () => { $('#' + b.dataset.close).hidden = true; }));
  $('#help').addEventListener('click', (e) => { if (e.target.id === 'help') toggleHelp(); });

  const minutos = Math.max(1, Math.min(60, Number(params.get('min')) || 15));
  let restante = minutos * 60;
  let timerId = null;
  const timerBtn = $('#btn-timer');
  const pintarTimer = () => {
    const a = Math.abs(restante);
    $('#timer-display').textContent = (restante < 0 ? '−' : '') + String(Math.floor(a / 60)).padStart(2, '0') + ':' + String(a % 60).padStart(2, '0');
    timerBtn.classList.toggle('warn', restante <= 180 && restante > 0);
    timerBtn.classList.toggle('over', restante <= 0);
  };
  const toggleTimer = () => {
    if (timerId) { clearInterval(timerId); timerId = null; timerBtn.classList.remove('running'); return; }
    timerBtn.classList.add('running');
    timerId = setInterval(() => { restante -= 1; pintarTimer(); pintarRitmo(); }, 1000);
  };
  pintarTimer();
  timerBtn.addEventListener('click', toggleTimer);

  /* ------------------------------------------------------------------------
     Guion por momentos (guion.js): quién habla, qué dice y qué toca.
     Un momento se activa por tiempo o por un evento de la presentación
     (completar una maniobra, clasificar las fichas, imprimir otra ficha,
     llegar al destino, picar el boleto). El tiempo no salta un momento que
     espera su evento. Se ve en las notas (N), en la barra superior y en la
     vista del orador (V), que es otra ventana para la pantalla propia.
     ------------------------------------------------------------------------ */
  const { GUION, ORADORES } = window.INFI_GUION;
  const ORDEN = ['portada', 'm0', 'm1', 'm2', 'm3'].concat(LAMINAS.map((_, i) => 'p' + i), ['destino']);
  const escala = () => (minutos * 60) / 900;
  let bloque = 'portada';
  let mBase = 0;
  let mT0 = performance.now();
  let ultimo = '';
  const momentos = () => (bloque && GUION[bloque] ? GUION[bloque].momentos : []);

  function momentoActivo() {
    const lista = momentos();
    if (!lista.length) return -1;
    let i = mBase;
    let t = (performance.now() - mT0) / 1000;
    while (i + 1 < lista.length && !lista[i + 1].evento && t >= lista[i].seg * escala()) { t -= lista[i].seg * escala(); i++; }
    return i;
  }
  function marcarMomento(evento) {
    const act = momentoActivo();
    const j = momentos().findIndex((m, i) => i > act && m.evento === evento);
    if (j < 0) return;
    mBase = j;
    mT0 = performance.now();
    pintarGuion(true);
  }
  function setNotes(clave) {
    bloque = clave;
    mBase = 0;
    mT0 = performance.now();
    pintarRitmo();
    pintarGuion(true);
  }

  function nombreBloque(clave) {
    if (!clave) return 'Terminal de control';
    if (clave === 'portada') return 'Portada';
    if (clave === 'destino') return 'Destino · cierre';
    const i = Number(clave.slice(1));
    if (clave[0] === 'm') return `Maniobra ${i + 1} · ${MANIOBRAS[i].titulo}`;
    return `Parada ${String(i + 1).padStart(2, '0')} · ${LAMINAS[i].titulo}`;
  }
  function siguienteBloque() {
    if (!bloque) { const n = firstUnseen(); return n < 0 ? 'destino' : 'p' + n; }
    return ORDEN[ORDEN.indexOf(bloque) + 1] || null;
  }
  const primerOrador = (clave) => (clave && GUION[clave] ? GUION[clave].momentos[0].quien : null);
  const chipOrador = (q) => `<span class="who who-${q}">${ORADORES[q]}</span>`;
  /* Quién habla ahora; en la Terminal, quién presenta la próxima parada. */
  function voz(act) {
    if (act >= 0) return { q: momentos()[act].quien, lbl: 'Habla' };
    return { q: primerOrador(siguienteBloque()), lbl: 'Sigue' };
  }

  function htmlGuion(act) {
    const g = bloque ? GUION[bloque] : null;
    const sig = siguienteBloque();
    const sigQ = primerOrador(sig);
    let h = `<p class="notes-k">${nombreBloque(bloque)}</p>`;
    if (!g) {
      return h + `<p class="mo-term">La Terminal es una transición: no hace falta decir nada. <kbd>→</kbd> abre la ${nombreBloque(sig)}${sigQ ? `, que presenta ${chipOrador(sigQ)}` : ''}.</p>`;
    }
    h += '<ol class="momentos">' + g.momentos.map((m, i) => `
      <li class="mo${i === act ? ' on' : i < act ? ' hecho' : ''}">
        <p class="mo-h">${chipOrador(m.quien)}<span class="mo-c">${m.cuando}</span><span class="mo-t">~${Math.round(m.seg * escala())} s</span></p>
        <p class="mo-d">«${m.decir}»</p>
        ${m.hacer ? `<p class="mo-x"><b>Hacer:</b> ${m.hacer}</p>` : ''}
      </li>`).join('') + '</ol>';
    if (g.preguntas.length) h += `<details class="mo-q"><summary>Si preguntan (${g.preguntas.length})</summary>${g.preguntas.map(([q, a]) => `<p><b>${q}</b> ${a}</p>`).join('')}</details>`;
    if (sig) {
      const q = momentos()[momentos().length - 1].quien;
      const pase = sigQ && sigQ !== q && q !== 'GF' ? ` <span class="mo-pase">pasa de ${ORADORES[q]} a ${ORADORES[sigQ]}</span>` : '';
      h += `<p class="mo-sig">A continuación: <b>${nombreBloque(sig)}</b>${sigQ ? ' · ' + chipOrador(sigQ) : ''}${pase}</p>`;
    }
    return h;
  }
  /* Reemplaza el guion sin cerrar «Si preguntan» y deja visible el momento activo. */
  function volcar(root, h) {
    if (!root) return;
    const abierto = !!(root.querySelector('.mo-q') || {}).open;
    root.innerHTML = h;
    if (abierto && root.querySelector('.mo-q')) root.querySelector('.mo-q').open = true;
    const on = root.querySelector('.mo.on');
    if (on && root.offsetParent !== null) on.scrollIntoView({ block: 'nearest' });
  }

  function pintarGuion(forzar) {
    const act = momentoActivo();
    const firma = `${bloque}|${act}|${bloque ? '' : firstUnseen()}`;
    if (!forzar && firma === ultimo) return;
    ultimo = firma;
    const h = htmlGuion(act);
    volcar($('#notes-body'), h);
    const { q, lbl } = voz(act);
    const chip = $('#voz');
    if ((q || '') !== chip.dataset.q) {
      chip.classList.remove('cambio');
      void chip.offsetWidth;
      if (chip.dataset.q) chip.classList.add('cambio');
    }
    chip.dataset.q = q || '';
    chip.hidden = !q;
    $('.voz-l', chip).textContent = lbl;
    $('.voz-n', chip).textContent = q ? ORADORES[q] : '';
    if (oradorAbierto()) {
      const d = orador.document;
      d.getElementById('o-bloque').textContent = nombreBloque(bloque);
      d.getElementById('o-voz').innerHTML = q ? `${lbl} ${chipOrador(q)}` : '';
      volcar(d.getElementById('o-guion'), h);
    }
  }

  /* Vista del orador: una ventana aparte (about:blank del mismo origen, así
     funciona también abriendo el archivo con doble clic). Las teclas de esa
     ventana manejan la presentación. */
  let orador = null;
  const oradorAbierto = () => !!(orador && !orador.closed && orador.document.getElementById('o-guion'));
  const CSS_ORADOR = `
    :root { color-scheme: dark; }
    body { margin: 0; padding: 16px 22px 70px; background: #0c1422; color: #ebf1f8; font: 17px/1.55 Inter, "Segoe UI", system-ui, sans-serif; }
    header { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; gap: 18px; margin: -16px -22px 14px; padding: 14px 22px 12px; background: #0c1422; border-bottom: 1px solid #243449; }
    header > div { flex: 1; min-width: 0; }
    #o-bloque { margin: 0; font-size: 20px; font-weight: 700; }
    #o-ritmo { margin: 2px 0 0; font-size: 14px; color: #aab9ca; font-variant-numeric: tabular-nums; }
    #o-ritmo .justo { color: #7bd8b0; } #o-ritmo .tarde { color: #f69e98; } #o-ritmo .antes { color: #48acf5; }
    #o-voz { margin: 0; font-size: 15px; color: #aab9ca; white-space: nowrap; }
    #o-voz .who { font-size: 18px; padding: 3px 14px; }
    #o-reloj { margin: 0; min-width: 92px; text-align: right; font: 600 30px/1 ui-monospace, Consolas, monospace; color: #aab9ca; }
    #o-reloj.running { color: #7bd8b0; } #o-reloj.warn { color: #edc574; } #o-reloj.over { color: #f69e98; }
    .guion-o .mo-d { font-size: 19px; }
    #o-guion > .notes-k { display: none; }
    footer { position: fixed; left: 0; right: 0; bottom: 0; padding: 10px 22px; background: #131e2f; border-top: 1px solid #243449; font-size: 13px; color: #aab9ca; }
    kbd { font: 600 0.85em ui-monospace, Consolas, monospace; padding: 0 5px; border: 1px solid #3d5068; border-radius: 4px; }`;
  function abrirOrador() {
    if (oradorAbierto()) { orador.focus(); return; }
    orador = window.open('', 'infi-orador', 'popup,width=1000,height=780');
    if (!orador) { alert('El navegador bloqueó la vista del orador. Permití las ventanas emergentes para esta página y volvé a tocar V.'); return; }
    const d = orador.document;
    d.open();
    d.write(`<!doctype html><html lang="es-AR"><head><meta charset="utf-8"><title>Vista del orador · El embudo a bordo</title><style>${CSS_ORADOR}</style></head><body>
      <header><div><p id="o-bloque"></p><p id="o-ritmo"></p></div><p id="o-voz"></p><p id="o-reloj"></p></header>
      <main id="o-guion" class="guion-o"></main>
      <footer>Esta ventana maneja la presentación: <kbd>Enter</kbd> <kbd>→</kbd> <kbd>←</kbd> <kbd>Esc</kbd> <kbd>P</kbd> <kbd>O</kbd>, y <kbd>T</kbd> arranca el cronómetro. Llevá la presentación al proyector y dejá esta ventana en tu pantalla.</footer>
    </body></html>`);
    d.close();
    const estilos = d.createElement('style');
    estilos.textContent = $('#css-guion').textContent;
    d.head.appendChild(estilos);
    d.addEventListener('keydown', alTeclado);
    pintarGuion(true);
    pintarRelojOrador();
  }
  function pintarRelojOrador() {
    if (!oradorAbierto()) return;
    const d = orador.document;
    const r = d.getElementById('o-reloj');
    r.textContent = $('#timer-display').textContent;
    r.className = ['running', 'warn', 'over'].filter((c) => timerBtn.classList.contains(c)).join(' ');
    d.getElementById('o-ritmo').innerHTML = $('#notes-ritmo').innerHTML;
  }
  window.addEventListener('pagehide', () => { if (orador && !orador.closed) orador.close(); });
  $('#btn-orador').addEventListener('click', abrirOrador);
  setInterval(() => { pintarGuion(false); pintarRelojOrador(); }, 500);
  if (params.get('voz') === '0') html.classList.add('sin-voz');

  /* Navegación lineal: → y ← (o Av Pág / Re Pág de un control remoto) recorren
     portada → maniobras → Terminal → paradas → destino, en los dos sentidos. */
  function volverManiobra() {
    consoleLines.innerHTML = '';
    if (maniobra > 0) enterManiobra(maniobra - 1); else showPortada();
  }
  function irA(paso) {
    vista.hidden = true;
    const m = STEP_KEYS.indexOf(paso);
    if (m >= 0 && m < MANIOBRAS.length) { closeSlides(); consoleLines.innerHTML = ''; enterManiobra(m); }
    else if (paso === 'terminal') showTerminal(false);
    else if (paso === 'destino') showDestino();
  }
  function volverDesdeDestino() {
    showTerminal(false);
    openSlide(LAMINAS.length - 1, 'left');
  }
  function siguientePartida() {
    const n = firstUnseen();
    if (n < 0) showDestino(); else entrarAnden(n);
  }
  $$('#steps button').forEach((b) => b.addEventListener('click', () => irA(b.closest('li').dataset.step)));

  const pintarSonido = () => {
    $('#btn-sound').classList.toggle('is-off', !sfx.on);
    $('#sound-label').textContent = sfx.on ? 'Sonido' : 'Silencio';
  };
  const toggleSound = () => { sfx.init(); sfx.toggle(); pintarSonido(); };
  $('#btn-sound').addEventListener('click', toggleSound);
  pintarSonido();

  const pintarMotion = () => {
    const off = !motionOn();
    $('#btn-motion').classList.toggle('is-off', off);
    $('#motion-label').textContent = off ? 'Sin animaciones' : 'Animaciones';
  };
  const toggleMotion = () => {
    const forced = html.classList.toggle('force-motion');
    try { sessionStorage.setItem(MOTION_KEY, forced ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
    pintarMotion();
  };
  $('#btn-motion').addEventListener('click', toggleMotion);
  reduceMq.addEventListener('change', pintarMotion);
  pintarMotion();

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else html.requestFullscreen().catch(() => {});
  };
  $('#btn-full').addEventListener('click', toggleFull);

  /* ------------------------------------------------------------------------
     Botones y teclado
     ------------------------------------------------------------------------ */
  $('#btn-start').addEventListener('click', avanzar);
  $('#btn-auto').addEventListener('click', avanzar);
  $('#btn-skip').addEventListener('click', () => showTerminal(false));
  $('#btn-board-next').addEventListener('click', siguientePartida);
  $('#btn-board-dest').addEventListener('click', showDestino);
  $('#btn-questions').addEventListener('click', () => showTerminal(false));
  $('[data-action="portada"]').addEventListener('click', (e) => { e.preventDefault(); showPortada(); });

  function alTeclado(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;

    if (!$('#help').hidden) { if (k === 'h' || k === '?' || k === 'Escape') toggleHelp(); return; }
    if (!$('#backup').hidden && (k === 'Escape' || k === 'b')) { toggleBackup(); return; }
    if (!vista.hidden) { if (k === 'Escape' || k === 'o') vista.hidden = true; return; }
    if (k === 'o' && (state === 'lamina' || state === 'terminal')) { toggleVista(); return; }
    if (k === 'h' || k === '?') { toggleHelp(); return; }
    if (k === 'n') { toggleNotes(); return; }
    if (k === 'v') { abrirOrador(); return; }
    if (k === 't') { toggleTimer(); return; }
    if (k === 'm') { toggleMotion(); return; }
    if (k === 'a') { toggleSound(); return; }
    if (k === 'f') { toggleFull(); return; }
    if (k === 'b' && current === 10) { toggleBackup(); return; }

    if (state === 'portada' || state === 'maniobra') {
      if (k === 'Enter') {
        if (e.target.closest && e.target.closest('button') && !['btn-start', 'btn-auto', 'hold'].includes(e.target.id)) return;
        e.preventDefault(); avanzar();
      } else if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); avanzar(); }
      else if ((k === 'ArrowLeft' || k === 'PageUp') && state === 'maniobra') { e.preventDefault(); volverManiobra(); }
      else if (k === 's') showTerminal(false);
      else if (k === 'p') showDestino();
      return;
    }
    if (state === 'terminal') {
      if (k === 'ArrowRight' || k === ' ' || k === 'PageDown') { e.preventDefault(); siguientePartida(); }
      else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); irA('anuncio'); }
      else if (k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault();
        const rows = $$('.b-row');
        const at = rows.indexOf(document.activeElement);
        const to = Math.max(0, Math.min(rows.length - 1, at + (k === 'ArrowDown' ? 1 : -1)));
        rows[to].focus();
      } else if (k === 'p') showDestino();
      return;
    }
    if (state === 'lamina') {
      if (slideKeys && slideKeys(k, e)) { e.preventDefault(); return; }
      if (k === 'Home') { e.preventDefault(); api.goTo(0); return; }
      if (k === 'End') { e.preventDefault(); api.goTo(LAMINAS.length - 1); return; }
      if (k === 'ArrowRight' || k === ' ' || k === 'PageDown') {
        e.preventDefault();
        if (current >= LAMINAS.length - 1) showDestino(); else api.goTo(current + 1);
      } else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); if (current <= 0) showTerminal(false); else api.goTo(current - 1); }
      else if (k === 'Escape') showTerminal(false);
      else if (k === 'p') showDestino();
      return;
    }
    if (state === 'destino') {
      if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); volverDesdeDestino(); return; }
      if (body.classList.contains('viajando')) { if (k === 'Enter' || k === ' ') { e.preventDefault(); adelantarCierre(); } else if (k === 'r' || k === 'Escape') showTerminal(false); return; }
      if (k >= '1' && k <= '9') elegirNota(Number(k));
      else if (k === '0') elegirNota(10);
      else if (k === 'Enter' && !picado) {
        // Enter sobre una tecla del validador: marca esa nota y pica en el mismo gesto.
        const pad = e.target.closest && e.target.closest('#grade-pads button');
        if (pad) elegirNota(Number(pad.dataset.n));
        if (nota) { e.preventDefault(); picarBoleto(); }
      }
      else if (k === 'r' || k === 'Escape') showTerminal(false);
    }
  }
  document.addEventListener('keydown', alTeclado);

  setNotes('portada');
  setStep('salida');
  $$('#steps li').forEach((li) => li.classList.remove('on', 'done'));
})();
