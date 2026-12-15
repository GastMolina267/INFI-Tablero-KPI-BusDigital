import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pages = process.argv.includes('--pages');
const dist = join(root, pages ? 'dist-pages' : 'dist');
await mkdir(dist, { recursive: true });
await cp(join(root, 'web'), dist, { recursive: true });
await mkdir(join(dist, 'vendor'), { recursive: true });
await cp(join(root, 'node_modules/chart.js/dist/chart.umd.js'), join(dist, 'vendor/chart.umd.js'));
await cp(join(root, 'node_modules/chart.js/LICENSE.md'), join(dist, 'vendor/Chart.js-LICENSE.md'));
await mkdir(join(dist, 'assets'), { recursive: true });
await cp(join(root, 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'), join(dist, 'assets/inter-latin.woff2'));
await cp(join(root, 'node_modules/@fontsource-variable/inter/LICENSE'), join(dist, 'assets/Inter-LICENSE.txt'));
if (pages) {
  const index = join(dist, 'index.html');
  const html = await readFile(index, 'utf8');
  await writeFile(index, html.replace('</head>', '  <meta name="busdigital-mode" content="pages">\n</head>'));
  await writeFile(join(dist, '.nojekyll'), '');
} else {
  await writeFile(join(dist, 'build.json'), JSON.stringify({ name: 'BusDigital KPI', builtAt: new Date().toISOString() }));
  console.log('Dashboard preparado en dist/. Ejecutá npm start y abrí http://127.0.0.1:8080.');
}
