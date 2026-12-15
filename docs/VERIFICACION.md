# Verificación del sistema

Última verificación: 14/12/2026, sobre la versión con tres objetivos, siete KPI, vista según interesado, embudo, alertas, evolución semanal y plan de acción. Las cifras de la API y las comprobaciones del servidor son del 08/12/2026; ese código no cambió. Fuente: snapshot BusDigital del 27/10/2026 (`PRD_BUSDIGITAL_2026-10-27.dump`). Las comprobaciones de navegador marcadas «23/11» se hicieron sobre la primera versión y no cambiaron desde entonces.

## Construcción y pruebas

- `npm run build`: correcto. Prepara `dist/` con fuente y Chart.js locales y sus licencias.
- `npm test`: 43 pruebas, todas correctas. Son 23 de JavaScript (formato de cifras, roles del Resumen, embudo, alertas, semanas comparables, plan y guion de la presentación) y 20 de Python, incluidas regresiones contra el dump real: cuentas únicas entre días, cohortes de retención, denominadores cero, alcance de filtros, períodos parciales y bases verificadas de los siete KPI.

## Cifras de la API (08/12/2026)

Semana base 19–25/10, Córdoba (UTC−3), todos los anuncios:

| Objetivo | KPI | Resultado | Meta inicial |
|---|---|---|---|
| 1 | Cuentas con acceso | 2.114 cuentas | ≥ 2.326 |
| 1 | Retención de acceso | 169 / 1.899 = 8,89942 % | ≥ 10,90 % |
| 2 | Alcance identificado | 2.101 cuentas | ≥ 2.312 |
| 2 | CTR del portal | 227 / 82.056 = 0,27664 % | ≥ 0,31814 % |
| 3 | Usuarios WiFi a bordo | 13.215 usuarios (76.463 sesiones, 2.228 GB) | ≥ 14.537 |
| 3 | Retención WiFi | 8.266 / 11.887 = 69,54 % | ≥ 71,54 % |
| 3 | Penetración del portal | 2.114 / 13.215 = 16,00 % | ≥ 20,00 % |

- **Filtro por el anuncio `15f898e1`:** acceso y retención no cambian (2.114 y 169/1.899) y los tres KPI del objetivo 3 tampoco. El alcance pasa a 2.047 cuentas y el CTR a 177 / 30.546.
- **Cuatro semanas (28/09–25/10):** 296.545 impresiones, 772 clics, 6.856 cuentas alcanzadas y 93.996 impresiones sin cuenta. Las cuentas se consultan como un conjunto del período completo, no como suma de semanas.
- **Cuatro semanas, retención WiFi:** queda sin calcular, porque el período anterior atraviesa el cambio de registro del 24–25/09.
- **Audiencia a bordo:** 3.312 usuarios nuevos. Cobertura de atribución: 68,2 % de las sesiones con línea, 70,6 % con parada y 13,4 % de los usuarios con perfil vinculado.
- **CSV exportado:** respuesta 200. Incluye la fuente, el período, el anuncio, el corte, el alcance del filtro y los siete KPI.

## Servidor (08/12/2026)

- **Fechas invertidas:** HTTP 400.
- **Pedidos del dump, de la base SQLite o de los scripts del proyecto:** HTTP 404.
- **Puerto:** local y exclusivo en Windows, para que dos procesos no atiendan la misma dirección con versiones diferentes.

## Navegador

- **14/12/2026, presentación (guion por momentos y navegación):** probada en Chrome abriendo `docs/presentacion/index.html` con doble clic (`file://`), sin errores de consola. «Habla» muestra a Gastón o a Facundo según el momento y cambia con los eventos: al completar cada maniobra, al clasificar las fichas de la parada 03, al imprimir otra ficha en la parada 08, al llegar al destino y al picar el boleto. → y ← recorren portada, maniobras, Terminal, paradas y destino en los dos sentidos; la barra superior salta a cada etapa. La vista del orador (V) abre en otra ventana, muestra el mismo guion y sus teclas manejan la presentación. La barra superior entra sin desbordar a 1.024, 1.280 y 1.440 píxeles.
- **14/12/2026, embudo, alertas, evolución y plan:** probados en Chrome en la versión local y en la estática de GitHub Pages (generada con `npm run build:pages`), sin errores de consola. Semana base: embudo 13.215 → 2.114 → 2.101 → 227; seis alertas (dos de atención: retención de acceso y penetración). Evolución semanal: cuentas con acceso 1.684, 1.957, 1.899 y 2.114; penetración 16,46 %, 16,54 %, 15,98 % y 16,00 %; retenciones de la semana del 28/09 sin valor. Plan: agregar, editar, cambiar estado, quitar, validar campos vacíos, conservar al recargar y restablecer. El informe HTML incluye alertas, embudo y plan, sin recursos externos. Sin desborde horizontal a 390, 320 y 1.100 píxeles (se corrigió un desborde de los textos para lectores de pantalla dentro de tablas con desplazamiento, que también afectaba al mapa de calor).
- **14/12/2026:** selector "Ver como" del Resumen en Chrome, sin errores de consola. Los cuatro roles conservan los siete KPI con los mismos valores; se revisaron temas claro y oscuro, anchos de 1.440, 1.100, 390 y 320 píxeles sin desborde horizontal, filtro por anuncio, período extendido (metas sin evaluar y retención no calculable), enlace directo con `?rol=` y foco de teclado.
- **08/12/2026:** la ficha de cada KPI (botón de información) muestra la pregunta de negocio, la descripción, la fórmula, la unidad, la fuente, la frecuencia, la herramienta, el alcance del filtro, la decisión y el límite. Se revisaron CTR y penetración, sin errores de consola.
- **23/11:**
  - Escritorio en los temas claro y oscuro.
  - Marcos responsive de 390 y 320 píxeles, sin desborde horizontal de la página; las tablas tienen desplazamiento propio.
  - Filtro por anuncio y selector de cuatro semanas.
  - Metas: edición, guardado local y restablecimiento.
  - Cambio del gráfico entre audiencia y CTR; orden de la tabla.
  - Fechas invertidas: error visible, sin cifras exportables anteriores y con recuperación al restablecer los filtros.
  - Informe HTML descargado: incluye los datos y Chart.js, sin scripts externos.

## Límites vigentes

- Los datos son históricos, sin actualización en vivo.
- Las metas son propuestas sujetas al acuerdo del negocio.
- No hay una lista definitiva de cuentas de prueba a excluir.
- El alcance es parcial: el 31,70 % de las impresiones de cuatro semanas no tiene cuenta.
- La atribución por línea, parada y perfil es parcial y declara su cobertura.
- La referencia visual de noviembre no aporta registros a este corte de octubre.
