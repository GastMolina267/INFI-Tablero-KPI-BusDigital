"""Arma el documento de entrega (Requerimientos + Anexo de KPI) en HTML imprimible.

Uso: python scripts/generar_documento.py  ->  docs/entrega/Requerimientos-BusDigital.html
Luego se imprime a PDF (Edge/Chrome headless o Ctrl+P). Fuente única: docs/REQUERIMIENTOS.md y docs/KPI.md.
"""
import html
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / 'docs' / 'entrega'


def inline(t: str) -> str:
    t = html.escape(t, quote=False)
    t = re.sub(r'`([^`]+)`', r'<code>\1</code>', t)
    t = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'(?<![\w*])\*([^*]+)\*(?!\w)', r'<em>\1</em>', t)
    return t


def md(texto: str, baja: int = 0, omitir_h1: bool = True) -> str:
    """Markdown mínimo: títulos, párrafos, listas con viñetas y numeradas, negrita, código."""
    out, lista, parrafo = [], None, []

    def cerrar_parrafo():
        if parrafo:
            out.append('<p>' + inline(' '.join(parrafo)) + '</p>')
            parrafo.clear()

    def cerrar_lista():
        nonlocal lista
        if lista:
            out.append(f'</{lista}>')
            lista = None

    for linea in texto.splitlines():
        s = linea.strip()
        m = re.match(r'^(#{1,6})\s+(.*)$', s)
        if m:
            cerrar_parrafo(); cerrar_lista()
            n = len(m.group(1))
            if n == 1 and omitir_h1:
                continue
            out.append(f'<h{min(6, n + baja)}>{inline(m.group(2))}</h{min(6, n + baja)}>')
        elif re.match(r'^[-*]\s+', s):
            cerrar_parrafo()
            if lista != 'ul':
                cerrar_lista(); out.append('<ul>'); lista = 'ul'
            out.append('<li>' + inline(re.sub(r'^[-*]\s+', '', s)) + '</li>')
        elif re.match(r'^\d+\.\s+', s):
            cerrar_parrafo()
            if lista != 'ol':
                cerrar_lista(); out.append('<ol>'); lista = 'ol'
            out.append('<li>' + inline(re.sub(r'^\d+\.\s+', '', s)) + '</li>')
        elif not s:
            cerrar_parrafo(); cerrar_lista()
        else:
            cerrar_lista(); parrafo.append(s)
    cerrar_parrafo(); cerrar_lista()
    return '\n'.join(out)


CSS = """
@page { size: A4; margin: 22mm 20mm 20mm; }
* { box-sizing: border-box; }
body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; color: #17202b; font-size: 10.5pt; line-height: 1.5; margin: 0; }
.portada { height: 245mm; display: flex; flex-direction: column; justify-content: space-between; page-break-after: always; }
.portada .inst { font-size: 10pt; color: #4a5868; line-height: 1.5; }
.portada .inst b { color: #17202b; font-size: 11pt; }
.portada h1 { font-size: 30pt; line-height: 1.1; margin: 0 0 8pt; letter-spacing: -0.5pt; }
.portada .sub { font-size: 14pt; color: #4a5868; margin: 0; }
.portada dl { display: grid; grid-template-columns: 34mm 1fr; gap: 5pt 10pt; margin: 0; font-size: 10.5pt; }
.portada dt { color: #4a5868; }
.portada dd { margin: 0; font-weight: 600; }
.indice { page-break-after: always; }
.indice ol { padding-left: 16pt; }
.indice li { margin: 3pt 0; }
h1.parte { font-size: 20pt; margin: 0 0 4pt; page-break-before: always; }
h1.parte + .nota { color: #4a5868; margin: 0 0 14pt; }
h2 { font-size: 14pt; margin: 18pt 0 6pt; padding-bottom: 3pt; border-bottom: 1px solid #c9d2dc; page-break-after: avoid; }
h3 { font-size: 11.5pt; margin: 14pt 0 4pt; page-break-after: avoid; }
p { margin: 0 0 7pt; }
ul, ol { margin: 0 0 8pt; padding-left: 16pt; }
li { margin: 2pt 0; }
li, p { orphans: 3; widows: 3; }
code { font-family: Consolas, 'Cascadia Mono', monospace; font-size: 9pt; background: #eef2f6; padding: 0 2pt; border-radius: 2pt; }
.pie { margin-top: 18pt; font-size: 9pt; color: #4a5868; }
"""


def main() -> None:
    req = (RAIZ / 'docs' / 'REQUERIMIENTOS.md').read_text(encoding='utf-8')
    kpi = (RAIZ / 'docs' / 'KPI.md').read_text(encoding='utf-8')
    req = req.replace('El anexo de definiciones se encuentra en `docs/KPI.md`.', '')
    titulos = lambda t: [inline(m) for m in re.findall(r'^##\s+(.*)$', t, flags=re.M)]
    indice = ''.join(f'<li>{x}</li>' for x in titulos(req))
    indice_a = ''.join(f'<li>{x}</li>' for x in titulos(kpi))
    doc = f"""<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Requerimientos · Tablero estratégico BusDigital</title><style>{CSS}</style></head>
<body>
<section class="portada">
  <div class="inst"><b>Universidad Blas Pascal</b><br>Ingeniería Informática · Informática Industrial<br>Docente: Lic. Gustavo A. Funes</div>
  <div>
    <h1>Tablero estratégico de KPI BusDigital</h1>
    <p class="sub">Documento de requerimientos y anexo de objetivos y KPI</p>
  </div>
  <dl>
    <dt>Consigna</dt><dd>Trabajo Práctico Final: Tablero de Control y KPI</dd>
    <dt>Sector</dt><dd>Marketing digital</dd>
    <dt>Integrantes</dt><dd>Facundo Gómez Geneiro · Gastón Tomás Molina</dd>
    <dt>Datos</dt><dd>Snapshot real de BusDigital del 27/10/2026 · semana base 19–25/10/2026</dd>
    <dt>Año</dt><dd>2026</dd>
  </dl>
</section>
<section class="indice">
  <h2>Contenido</h2>
  <ol><li>Requerimientos<ol>{indice}</ol></li><li>Anexo A · Objetivos y definiciones de KPI<ol>{indice_a}</ol></li></ol>
</section>
<h1 class="parte" style="page-break-before:auto">1. Requerimientos</h1>
<p class="nota">Tablero estratégico BusDigital</p>
{md(req)}
<h1 class="parte">Anexo A · Objetivos y definiciones de KPI</h1>
<p class="nota">Tres objetivos y siete KPI, con su pregunta, descripción, indicadores, unidad, frecuencia, herramienta, base, meta, decisión y límite.</p>
{md(kpi)}
</body></html>"""
    SALIDA.mkdir(parents=True, exist_ok=True)
    destino = SALIDA / 'Requerimientos-BusDigital.html'
    destino.write_text(doc, encoding='utf-8')
    print(destino)


if __name__ == '__main__':
    main()
