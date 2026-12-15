// Guion de la presentación (docs/presentacion/guion.js): tiempos, oradores, eventos y cifras.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const dir = new URL('../docs/presentacion/', import.meta.url);
const leer = (archivo) => readFileSync(new URL(archivo, dir), 'utf8');
const contexto = { window: {} };
vm.createContext(contexto);
for (const archivo of ['datos.js', 'contenido.js', 'guion.js']) vm.runInContext(leer(archivo), contexto, { filename: archivo });
const { GUION, ORADORES } = contexto.window.INFI_GUION;
const { LAMINAS } = contexto.window.INFI_CONTENIDO;
const D = contexto.window.INFI_DATOS;

const ORDEN = ['portada', 'm0', 'm1', 'm2', 'm3', ...LAMINAS.map((_, i) => `p${i}`), 'destino'];
const DURACION = { portada: 20, m0: 25, m1: 35, m2: 40, m3: 30, destino: 40 };
const segundos = (clave) => GUION[clave].momentos.reduce((s, m) => s + m.seg, 0);
const palabras = (texto) => texto.replace(/<[^>]+>/g, '').split(/\s+/).filter(Boolean).length;
const texto = (clave) => GUION[clave].momentos.map((m) => m.decir).join(' ');

test('cada bloque del recorrido tiene guion y dura lo previsto', () => {
  assert.deepEqual(Object.keys(GUION).sort(), [...ORDEN].sort());
  for (const clave of ORDEN) {
    const esperado = clave.startsWith('p') && clave !== 'portada' ? LAMINAS[Number(clave.slice(1))].dur : DURACION[clave];
    assert.equal(segundos(clave), esperado, clave);
  }
  assert.equal(ORDEN.reduce((s, clave) => s + segundos(clave), 0), 890);
});

test('oradores, eventos y ritmo hablable', () => {
  const app = leer('app.js');
  const contenido = leer('contenido.js');
  LAMINAS.forEach((l, i) => assert.equal(GUION[`p${i}`].momentos[0].quien, l.orador, l.codigo));
  for (const clave of ORDEN) {
    const { momentos, preguntas } = GUION[clave];
    assert.ok(momentos.length > 0, clave);
    assert.ok(Array.isArray(preguntas), clave);
    for (const m of momentos) {
      assert.ok(m.quien in ORADORES, `${clave}: ${m.quien}`);
      assert.ok(m.cuando && m.decir && m.seg > 0, clave);
      if (m.evento) {
        const marca = new RegExp(`(marcarMomento|api\\.momento)\\('${m.evento}'\\)`);
        assert.ok(marca.test(app) || marca.test(contenido), `${clave}: nadie dispara «${m.evento}»`);
      }
    }
    // Hasta unas 2,6 palabras por segundo (≈ 155 por minuto): se puede decir sin correr.
    assert.ok(palabras(texto(clave)) / segundos(clave) <= 2.6, `${clave}: demasiado texto para ${segundos(clave)} s`);
  }
});

test('las cifras dichas coinciden con los datos verificados', () => {
  const int = (n) => Math.round(n).toLocaleString('es-AR');
  const todo = ORDEN.map(texto).join(' ');
  const K = D.kpi;
  for (const cifra of [K.wifi_users, K.active, K.reach, K.clicks, K.views, K.previous_active, K.returning, D.wifi.sesiones, D.snapshot.filas, D.cuatro_semanas.reach, D.cuatro_semanas.suma_semanal_reach, D.filtro_15f898e1.reach]) {
    assert.ok(todo.includes(int(cifra)), `falta ${int(cifra)}`);
  }
  assert.match(texto('m1'), /69,5 %/);
  assert.match(texto('m2'), /16 %.*8,9 %/s);
  assert.match(texto('p5'), /0,277 %.*0,318 %/s);
  assert.match(texto('p9'), /29 de 29/);
});
