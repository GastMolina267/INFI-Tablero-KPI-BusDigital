# BusDigital · Tablero estratégico de KPI

Dashboard administrativo del portal BusDigital, desarrollado a partir del dump real del 27/10/2026 y tomando `maqueta/` como referencia visual. Incluye tres objetivos, siete KPI, una vista de audiencia WiFi a bordo con mapa, filtros, metas locales, gráficos, detalle por creativo y controles de calidad.

## Ejecutar

El [tablero público en GitHub Pages](https://gastmolina267.github.io/INFI-Tablero-KPI-BusDigital/) se abre directamente en el navegador. Usa agregados del corte histórico para las cuatro semanas completas y el período que las reúne. Conserva las vistas, el filtro por anuncio y las exportaciones. Para elegir otros intervalos, usá la versión local.

Requisitos: Node.js 20 o superior y Python 3.11 o superior. No requiere un servidor PostgreSQL ni paquetes de Python adicionales.

```powershell
npm install
npm run dev
```

Abrir **http://127.0.0.1:8080**. La primera ejecución prepara una base analítica local en `.data/` a partir de `PRD_BUSDIGITAL_2026-10-27.dump`; puede tardar unos segundos. Las siguientes ejecuciones reutilizan esa base. Si la base local es de una versión anterior (sin los datos de WiFi a bordo), se reconstruye automáticamente, en menos de un minuto.

El lanzador busca Python en el sistema y también reconoce el runtime local de Codex. Para elegir uno explícitamente en PowerShell:

```powershell
$env:BUSDIGITAL_PYTHON = 'C:\ruta\a\python.exe'
npm run dev
```

Para usar otro puerto:

```powershell
npm run dev -- --port 8081
```

## Qué se puede hacer

- Ver el Resumen según el interesado (**Ver como**: Dirección, Marketing y producto, Comercial u Operaciones), con su pregunta, sus KPI destacados, la lectura del período y la decisión que habilita. Los roles son propuestos y no cambian los cálculos.
- Ver el embudo a bordo (de los usuarios WiFi al clic) y las alertas del período, calculadas con reglas fijas.
- Seguir la evolución semanal de los 7 KPI contra su meta en las semanas comparables.
- Mantener un plan de acción con iniciativas, responsable, fecha y estado, guardado en el navegador.
- Consultar acceso semanal, retención de acceso, alcance identificado y CTR.
- Medir la audiencia WiFi a bordo: usuarios semanales, retención WiFi y penetración del portal; cuándo se conectan (día × hora), dónde suben (mapa de paradas), por qué líneas, con qué frecuencia y con qué límites de servicio.
- Elegir una semana completa, cuatro semanas o un intervalo personalizado.
- Filtrar anuncios y ordenar la tabla por rendimiento. El filtro de anuncio afecta únicamente los KPI publicitarios; acceso y retención conservan todo el portal.
- Consultar fórmulas, fuentes, frecuencia y límites desde cada indicador.
- Editar las metas propuestas, que se guardan en el navegador.
- Alternar tema claro y oscuro.
- Buscar vistas, períodos, anuncios y acciones con la paleta de comandos (**Ctrl K** o **/**). Atajos: **1–5** cambian de vista, **T** alterna el tema y **R** actualiza los datos.
- Descargar un CSV con agregados y un informe HTML autónomo, con gráficos incluidos y utilizable sin conexión.

## Construcción y comprobaciones

```powershell
npm run build
npm start
npm test
```

`build` prepara `dist/` con scripts, estilos, fuente y Chart.js locales. `start` sirve `dist/` si existe; `dev` sirve directamente `web/`. Ambos usan la misma API analítica. El build necesita el servidor Python para consultar datos; el **informe HTML descargado** es el que funciona sin servidor.

Las pruebas verifican, entre otras reglas, cuentas únicas entre días, cohorte de retención, denominadores cero, alcance de filtros, períodos parciales y coincidencia con las bases verificadas del dump. Las pruebas sobre datos reales se omiten si la base todavía no fue importada.

Para reconstruir la base desde el dump original, detener primero el servidor:

```powershell
npm run data:import -- --reimport
npm run dev
```

El importador actual está limitado al archivo y formato comprobados: PostgreSQL custom archive 1.16, compresión zlib, snapshot del 27/10/2026. Otro dump con un corte o esquema diferente requiere actualizar la configuración y verificar nuevamente las bases.

## Base inicial verificada

Semana del **19 al 25/10/2026**, Córdoba (UTC−3), todos los anuncios:

- Acceso: **2.114 cuentas**.
- Retención: **169 / 1.899 = 8,89942%**.
- Alcance identificado: **2.101 cuentas**.
- CTR: **227 / 82.056 × 100 = 0,27664%**.
- Usuarios WiFi: **13.215**; retención WiFi: **8.266 / 11.887 = 69,54%**; penetración del portal: **2.114 / 13.215 = 16,00%**.

La referencia temporal estable comienza el 25/09. El 27/10 es parcial. Las metas semanales no se evalúan sobre intervalos extendidos; las metas publicitarias globales tampoco se evalúan con un solo anuncio seleccionado. La comparación de tasas se expresa en **puntos porcentuales**.

## Datos y alcance

El lector procesa el dump sin ejecutar su SQL. La base derivada conserva solo los campos necesarios y el navegador recibe agregados, sin emails, MAC, contraseñas ni identificadores de usuarios. El servidor se enlaza a `127.0.0.1` y sirve únicamente los archivos web y las rutas de API declaradas; el dump, la base local y la maqueta original no forman parte de sus rutas públicas.

Las cuentas con login registrado no equivalen a toda la audiencia WiFi: por eso el objetivo 3 mide las sesiones RADIUS a bordo. El 68% de las sesiones se atribuye a una línea y el 71% a una parada; el perfil demográfico es una muestra de las cuentas vinculadas por email. El alcance excluye impresiones sin `userId`: durante las cuatro semanas comparables, el 31,70% de las impresiones del portal carece de cuenta asociada. La lista de cuentas de prueba a excluir sigue pendiente de una definición de negocio. Las metas son propuestas, no pronósticos.

No se incorporaron datos de noviembre de la maqueta al dump de octubre. Tampoco se inventaron ventas, ingresos, ROI, campañas o canjes: sus fuentes no ofrecen registros suficientes.

## Estructura

La versión pública se genera localmente con `npm run build:pages`. Usa la misma base analítica que el servidor local y escribe `dist-pages/`. GitHub Pages sirve esos archivos desde la raíz de la rama `gh-pages`. Para actualizar el sitio, reemplazá los archivos de esa rama con el contenido generado y subí el commit. El dump y la base SQLite quedan en el entorno local.

- `web/`: interfaz y módulos JavaScript (`map.js` dibuja el mapa de paradas sobre `assets/basemap.json`, geometría © colaboradores de OpenStreetMap tomada de la maqueta).
- `web/insights.js`: embudo, reglas de alertas, semanas comparables y plan de acción propuesto.
- `web/roles.js`: roles del selector "Ver como" y textos de lectura derivados de la selección.
- `dashboard_service.py`: consultas de KPI y agregados.
- `server.py`: servidor HTTP local y exportación CSV.
- `scripts/prepare_dashboard.py`: preparación de la base derivada.
- `scripts/profile_dump.py`: lector del dump e inventario.
- `scripts/analyze_kpis.py`: análisis reproducible de las bases.
- `analysis/`: perfiles e informe de análisis previo.
- `tests/`: pruebas de cálculo, regresión y formato.
- `docs/REQUERIMIENTOS.md` y `docs/KPI.md`: documentación inicial para la entrega del TP.

## Skills y bibliotecas

Se aplicaron `interface-design`, el flujo local de Sites y la skill `build-dashboard` de `anthropics/knowledge-work-plugins`, instalada localmente como `interactive-dashboard-builder`. Se adaptó su propuesta de informe autónomo a una aplicación con agregación local, por el volumen y las reglas de cuentas únicas. Chart.js y la fuente Inter se incluyen como dependencias locales; sus licencias se copian al build.
