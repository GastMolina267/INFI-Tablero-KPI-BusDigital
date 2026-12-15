import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const candidates = [];
if (process.env.BUSDIGITAL_PYTHON) candidates.push([process.env.BUSDIGITAL_PYTHON, []]);
if (process.platform === 'win32') candidates.push(['py', ['-3']]);
candidates.push(['python3', []], ['python', []]);
// Codex includes a Python runtime. Keep its version out of project configuration.
if (process.platform === 'win32') {
  const appRoot = join(process.env.ProgramFiles || 'C:\\Program Files', 'WindowsApps');
  try {
    for (const name of readdirSync(appRoot).filter(n => n.startsWith('OpenAI.CodexPrimaryRuntime.')).reverse()) {
      const executable = join(appRoot, name, 'dependencies', 'python', 'python.exe');
      if (existsSync(executable)) candidates.push([executable, []]);
    }
  } catch { /* A normal Python installation can be selected above. */ }
}
const python = candidates.find(([command, args]) => {
  const result = spawnSync(command, [...args, '-c', 'import sys; assert sys.version_info >= (3, 11)'], {
    windowsHide: true, timeout: 8000, stdio: 'ignore', cwd: root,
  });
  return result.status === 0;
});
if (!python) {
  console.error('Se necesita Python 3.11 o superior. Instalalo o definí BUSDIGITAL_PYTHON con la ruta de su ejecutable.');
  process.exit(1);
}
const [command, args] = python;
const parameters = process.argv.slice(2);
const isTest = parameters.includes('--test');
const isPagesExport = parameters.includes('--export-pages');
const processArgs = isTest
  ? [...args, '-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_*.py', '-v']
  : isPagesExport ? [...args, '-u', '-m', 'scripts.export_pages']
  : [...args, '-u', 'server.py', ...parameters];
const child = spawn(command, processArgs, { cwd: root, stdio: 'inherit', windowsHide: true,
  env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' } });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
