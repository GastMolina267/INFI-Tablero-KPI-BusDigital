// Exporta la presentación (docs/presentacion/index.html) a un PDF para compartir:
// portada, las 4 maniobras del embudo, la Terminal, las 12 paradas y el cierre,
// una página por pantalla (1920 × 1080). Recorre la presentación en Chrome sin
// ventana, igual que una persona con el teclado, y une las capturas.
//
// Uso (desde la raíz del repo):  node scripts/exportar_presentacion.mjs
// Salida: docs/entrega/Presentacion-BusDigital.pdf
// Chrome: se busca en las rutas habituales; si no, definir CHROME=ruta\chrome.exe
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const RAIZ = resolve(import.meta.dirname, '..');
const SALIDA = join(RAIZ, 'docs', 'entrega', 'Presentacion-BusDigital.pdf');
const ANCHO = 1920;
const ALTO = 1080;
const PUERTO = 9420;

const chrome = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].find((r) => r && existsSync(r));
if (!chrome) throw new Error('No encontré Chrome ni Edge. Definí CHROME con la ruta del ejecutable.');

const perfil = mkdtempSync(join(tmpdir(), 'busdigital-pdf-'));
const proceso = spawn(chrome, ['--headless=new', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`,
  '--no-first-run', '--hide-scrollbars', `--window-size=${ANCHO},${ALTO}`, 'about:blank'], { stdio: 'ignore' });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

let destino;
for (let i = 0; i < 50 && !destino; i++) {
  await esperar(300);
  try { destino = (await (await fetch(`http://127.0.0.1:${PUERTO}/json`)).json()).find((t) => t.type === 'page'); } catch { /* todavía arranca */ }
}
if (!destino) throw new Error('Chrome no respondió.');
const ws = new WebSocket(destino.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let id = 0;
const pendientes = {};
const errores = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id) { pendientes[d.id](d); return; }
  if (d.method === 'Runtime.exceptionThrown') errores.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
};
const cdp = (method, params = {}) => new Promise((r) => { pendientes[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const evaluar = async (expr) => (await cdp('Runtime.evaluate', { expression: expr, returnByValue: true })).result.result?.value;
const CODIGOS = { Enter: 13, ArrowRight: 39 };
const tecla = async (k) => {
  const base = { key: k, code: k, windowsVirtualKeyCode: CODIGOS[k] };
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', ...base });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
};

await cdp('Runtime.enable');
await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: ANCHO, height: ALTO, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: pathToFileURL(join(RAIZ, 'docs', 'presentacion', 'index.html')).href + '?voz=0' });
await esperar(4000);
// Fuera del PDF: controles de navegación y de ensayo, que en papel no sirven.
await evaluar(`(() => { const s = document.createElement('style'); s.textContent = \`
  .tools, #voz, .m-actions, #m-hint, #hold, .sheet-nav, .sheet-count kbd, .board-foot, .pool-hint, .f-hint,
  .demo-actions .btn-sec, .demo-actions .lam-note, #btn-start, .angosta, #notes, .validador, .ticket-out { display: none !important; }\`;
  document.head.appendChild(s); })()`);

const paginas = [];
const capturar = async (nombre) => {
  const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
  paginas.push(r.result.data);
  console.log(`${String(paginas.length).padStart(2, '0')} ${nombre}`);
};

await capturar('Portada');
await tecla('Enter'); // a la maniobra 1
for (const nombre of ['Salida', 'Conexión', 'Portal', 'Anuncio']) {
  await esperar(1800);
  await tecla('Enter'); // completar la maniobra
  await esperar(7500);
  await capturar(`Maniobra · ${nombre}`);
  await tecla('Enter'); // siguiente maniobra (después de la última, la Terminal)
}
await esperar(6000);
await capturar('Terminal de control');
const total = await evaluar('window.INFI_CONTENIDO.LAMINAS.length');
for (let i = 0; i < total; i++) {
  await tecla('ArrowRight');
  await esperar(3800);
  const titulo = await evaluar(`document.querySelector('.sheet:last-child h2')?.textContent`);
  if (i === 2) { await tecla('Enter'); await esperar(4000); } // De indicador a KPI: clasifica las fichas
  if (i === 10) { // Demo: el botón abre el tablero local; en el PDF se aclara cómo se ve
    await evaluar(`document.querySelector('.sheet:last-child .btn-demo').outerHTML = '<p style="margin:0;font-size:1.25em;line-height:1.5;color:var(--ink-2)">La demo se hace en vivo durante la defensa, sobre los datos reales: <code>npm run dev</code> y <code>127.0.0.1:8080</code>.</p>'`);
    await esperar(300);
  }
  await capturar(`Parada ${String(i + 1).padStart(2, '0')} · ${titulo}`);
}
await tecla('ArrowRight'); // destino
await esperar(1500);
await tecla('Enter'); // adelanta el viaje hasta las torres del embudo
await esperar(3500);
await capturar('Destino · el embudo completo');

// Une las capturas en un PDF propio (una imagen JPEG por página, 1440 × 810 pt),
// sin depender de la impresión del navegador.
function armarPdf(jpegs, titulo) {
  const partes = [];
  const offsets = [];
  let largo = 0;
  const poner = (x) => { const b = Buffer.isBuffer(x) ? x : Buffer.from(x, 'latin1'); partes.push(b); largo += b.length; };
  const objeto = (n, cuerpo, flujo) => {
    offsets[n] = largo;
    poner(`${n} 0 obj\n${cuerpo}\n`);
    if (flujo) { poner('stream\n'); poner(flujo); poner('\nendstream\n'); }
    poner('endobj\n');
  };
  const W = 1440, H = 810;
  const n = jpegs.length;
  // 1 catálogo, 2 páginas, 3 info; por página: página, contenido, imagen.
  const pag = (i) => 4 + i * 3;
  poner('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  objeto(1, '<< /Type /Catalog /Pages 2 0 R >>');
  objeto(2, `<< /Type /Pages /Count ${n} /Kids [${jpegs.map((_, i) => `${pag(i)} 0 R`).join(' ')}] >>`);
  const texto = (t) => '(' + Buffer.from('\uFEFF' + t, 'utf16le').swap16().toString('latin1').replace(/[\\()]/g, (c) => '\\' + c) + ')';
  objeto(3, `<< /Title ${texto(titulo)} /Author ${texto('Facundo Gómez Geneiro · Gastón Tomás Molina')} /Producer (scripts/exportar_presentacion.mjs) >>`);
  jpegs.forEach((jpg, i) => {
    const contenido = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    objeto(pag(i), `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${pag(i) + 2} 0 R >> >> /Contents ${pag(i) + 1} 0 R >>`);
    objeto(pag(i) + 1, `<< /Length ${contenido.length} >>`, contenido);
    objeto(pag(i) + 2, `<< /Type /XObject /Subtype /Image /Width ${ANCHO} /Height ${ALTO} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
  });
  const total = 4 + n * 3;
  const xref = largo;
  poner(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let k = 1; k < total; k++) poner(`${String(offsets[k]).padStart(10, '0')} 00000 n \n`);
  poner(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return Buffer.concat(partes);
}
writeFileSync(SALIDA, armarPdf(paginas.map((p) => Buffer.from(p, 'base64')), 'El embudo a bordo · BusDigital · TP Final Informática Industrial 2026'));
console.log(`PDF: ${SALIDA} (${paginas.length} páginas)`);
if (errores.length) console.log('Errores en la presentación:', errores);

await cdp('Browser.close').catch(() => {});
proceso.kill();
await esperar(500);
rmSync(perfil, { recursive: true, force: true });
process.exit(errores.length ? 1 : 0);
