# Planificación de la presentación · «El embudo a bordo»

TP Final de Informática Industrial: Tablero de Control y KPI · BusDigital
Equipo: **Facundo Gómez Geneiro** y **Gastón Tomás Molina** · UBP 2026

Este documento es la guía para construir y ensayar la presentación. El brief de producto que usa la skill **impeccable** está en [`PRODUCT.md`](../../PRODUCT.md), en la raíz del repo. La skill se copió desde PEF a `.agents/skills/impeccable/`, con el mismo `skills-lock.json` y el mismo `buildPath: code`.

---

## 0. Resumen en una línea

Un colectivo de BusDigital sale de una punta de línea real de Córdoba. En el recorrido se ve, con datos reales del dump, cuánta audiencia sube al WiFi, cuánta llega al portal y cuánta responde a los anuncios. Al llegar a la **Terminal**, el tablero de partidas es literalmente el **tablero de control**, y desde ahí se abre cada parte de la defensa.

| Dato | Valor |
|---|---|
| Duración objetivo | **15 minutos** (supuesto: confirmar con la cátedra). Cronómetro configurable con `?min=` |
| Oradores | Facundo Gómez Geneiro (F) y Gastón Tomás Molina (G) |
| Estructura | Portada → 4 maniobras → Terminal con 12 paradas (láminas) → demo en vivo → cierre con nota |
| Carpeta | `docs/presentacion/` (estático, abre con doble clic, sin conexión) |
| Semana base | 19–25/10/2026, Córdoba (UTC−3), snapshot del 27/10/2026 |

---

## 1. Brief (estructura de `shape` de impeccable)

1. **Trabajo y audiencia.** El tribunal (Lic. Gustavo A. Funes) evalúa si cumplimos la consigna A–E y si nos expresamos como **consultores corporativos**. Modo de visitante: *Experience* durante el ritual y *Read* durante las láminas.
2. **Resultado y prueba.** Que el tribunal se lleve tres cosas: (a) la pregunta de negocio y el embudo, (b) los 3 objetivos con sus 7 KPI y sus fichas completas, y (c) que el sistema funciona sobre datos reales, con límites declarados. Prueba: cifras verificadas, evidencia citada en cada lámina y demo en vivo.
3. **Dirección.** La metáfora del colectivo sobre el mapa real. El momento focal es el **embudo a bordo** (maniobras 2 a 4), donde los puntos-pasajero se filtran desde el WiFi hasta el clic. La Terminal, con su tablero de partidas, es el puente entre la metáfora y la consigna.
4. **Alcance y límites.** Una sola superficie: la presentación. No se toca el tablero ni sus cálculos. Anti-objetivos: plantilla genérica de slides, cifras redondeadas «para que luzcan», ventas, ROI o ingresos inventados, y que la metáfora tape la definición formal de los KPI.
5. **Estados.** Portada, maniobras (manual o automática), Terminal (hub), lámina abierta, demo, cierre y destino. Variantes: movimiento reducido y sin sonido.
6. **Interacción.** Mouse para las maniobras. Teclado para todo lo demás: Enter, S, flechas, Esc, N, T, F, H, M, A, P y R (ver §8).
7. **Restricciones y decisiones abiertas.** Ver §11.

---

## 2. Cómo la presentación cubre la consigna

| Consigna / criterio | Dónde se muestra |
|---|---|
| **A.** Sistema de tablero de control estratégico con interfaz web | Parada 09 (herramienta) + Parada 11 (demo en vivo) |
| **B.** Sector elegido, con sus objetivos, KPI y medidas | Parada 01 (Marketing Digital, opción 4 de 14) + Parada 02 (la empresa) |
| **C.** Al menos 2 objetivos con 2 o más KPI | Parada 04 (mapa estratégico: **3 objetivos, 7 KPI**) + Paradas 05, 06 y 07 |
| **D.** Por KPI: descripción, indicadores, unidad, frecuencia y herramienta | **Parada 08 (la ficha)**, la lámina más importante para la nota |
| **E.** Grupo de 2 o 3 personas | Portada y cierre (firmas de los 2) |
| Objetivos de la consigna: KPI vs. indicador, SMART | Parada 03 |
| Entrega 1: requerimientos + anexo KPI | Pie de evidencia: `docs/REQUERIMIENTOS.md`, `docs/KPI.md` |
| Entrega 2: sistema web en ambiente local | Parada 11 (http://127.0.0.1:8080) |
| Criterio: «consultor corporativo» | Parada 10 (calidad y límites) + Parada 12 (recomendaciones) |

---

## 3. La metáfora y lo que representa cada objeto

| Objeto en escena | Representa | Dato real que lo respalda |
|---|---|---|
| Mapa nocturno de Córdoba | El territorio de BusDigital | `web/assets/basemap.json` |
| Parada «PUNTA DE LINEA» (S00002217) | Inicio del recorrido = inicio de la medición | `maqueta/stops.json` |
| El colectivo | La audiencia en movimiento | 101 vehículos, 102 routers en el dump |
| Router en el techo | Fuente `radacct` (sesiones RADIUS) | KPI 5 y 6 |
| Puntos-pasajero | Usuarios WiFi (1 punto = 50 usuarios, escala visible en pantalla) | 13.215 usuarios en la semana |
| Celular con el portal cautivo | El portal, donde se ve la publicidad | KPI 1, 2 y 7 |
| Tres carteles | Los 3 creativos del dump (anunciante: Tienda Coniferal) | KPI 3 y 4 |
| **Terminal: tablero de partidas** | **El tablero de control**; cada andén es una lámina | Las 12 paradas |
| Boleto picado | La nota del tribunal y el cierre | — |

**Advertencia que se dice en voz alta (rigor):** el embudo es ilustrativo. Sus etapas usan unidades distintas: usuarios RADIUS, cuentas del portal y eventos de clic. La penetración compara totales de dos sistemas de identidad y **no** es una conversión persona a persona.

---

## 4. Ritual inicial: portada y 4 maniobras (≈2:30)

Pasos en la barra superior: **Salida · Conexión · Portal · Anuncio · Terminal · Destino**.
En todas las maniobras: el tribunal (o el orador) interactúa con el mouse, **Enter** la completa en automático y **S** salta directo a la Terminal. Una consola abajo a la izquierda narra lo que pasa con datos reales.

### Portada (G · 0:20)
- Mapa oscuro de Córdoba en plano general. El colectivo está detenido en la punta de línea y la ciudad se ve a lo lejos.
- Tarjeta: *UBP 2026 · Informática Industrial · Trabajo Práctico Final* / **«El embudo a bordo»** / «Cuánto de la audiencia que viaja conectada llega a ver, y a responder, la publicidad de BusDigital». Debajo, el recorrido Salida → … → Destino y el botón **«Arrancar el recorrido»** (Enter).
- Firmas: Facundo Gómez Geneiro · Gastón Tomás Molina.

### Maniobra 1: Salida (G · 0:25)
- **Interacción:** arrastrar la palanca o mantener presionado el botón de arranque. El colectivo sale y la cámara lo sigue en perspectiva sobre el mapa (inclinación 3D del plano).
- **Consola:** `Snapshot PRD 27/10/2026 15:36 · 96 tablas · 2.625.008 filas validadas` → `Zona horaria: Córdoba UTC−3 (29/29 días coinciden con la referencia)` → `Semana base: 19–25/10/2026`.
- **Panel:** «Medimos con el dump real de producción, no con datos de ejemplo».
- Fuente: `metadata` de `.data/dashboard.sqlite` · `docs/VERIFICACION.md`.

### Maniobra 2: Conexión (F · 0:35)
- **Interacción:** clic en el router del techo. Salen ondas WiFi y se encienden puntos-pasajero en paradas reales, con más densidad en las paradas con más sesiones («Predio valpareiso», José María Lahora 2426, Avenida General Paz 263, según el dump).
- **Contadores:** **13.215 usuarios WiFi** · 76.463 sesiones · 2.228 GB · 29 líneas · 3.630 paradas de subida.
- **Holograma:** mini mapa de calor día × hora. Se enciende el pico (**viernes 13 h, 1.234 sesiones**).
- **Panel:** «KPI 5: usuarios WiFi semanales · KPI 6: **69,54 %** vuelve a conectarse la semana siguiente (8.266 / 11.887)».
- Fuente: `radacct` → `wifi_sessions`.

### Maniobra 3: Portal (G · 0:40)
- **Interacción:** arrastrar el grupo de puntos hacia la «puerta» del portal cautivo, en el celular. Solo pasa el **16 %**; el resto sigue viajando conectado sin entrar.
- **Contadores:** 13.215 → **2.114 cuentas con acceso** · penetración **16,00 %** (meta 20 %).
- **Hallazgo (pausa dramática):** dos medidores lado a lado: retención WiFi **69,54 %** contra retención del portal **8,90 %** (169 / 1.899). *«Vuelven al colectivo, pero no vuelven al portal».* Es la tesis de consultoría de toda la defensa.
- **Panel:** KPI 1, 2 y 7, con la advertencia de identidades distintas.
- Fuente: `user_login_histories` + `radacct`.

### Maniobra 4: Anuncio (F · 0:30)
- **Interacción:** aparecen 3 carteles sobre la ruta y llueven impresiones. El tribunal hace clic en un cartel para «tocar el anuncio».
- **Contadores:** **82.056 impresiones** · **2.101 cuentas alcanzadas** · **227 clics** · CTR **0,27664 %**.
- **Barras por creativo:** 15f898e1 **0,58 %** · 32f931d1 0,14 % · a2219c73 0,06 %. El mejor tiene un CTR unas 9 veces mayor que el peor.
- **Panel:** KPI 3 y 4. «Este es el embudo completo: de 13.215 conectados a 227 clics».
- Luego el colectivo entra a la Terminal.
- Fuente: `indicators` (views y clicks de la plataforma portal).

---

## 5. La Terminal (hub) y las 12 paradas

**Terminal de control.** Un **tablero de partidas** de terminal de ómnibus, con filas que se voltean en estilo split-flap:
`ANDÉN · DESTINO · LÍNEA · ESTADO`. Por ejemplo: `01 · Consigna y sector · Encuadre · A HORARIO`.
- Clic en una fila (o → para seguir el orden): la cámara hace zoom al andén y se abre la lámina.
- Esc vuelve siempre a la Terminal. P va al cierre. Las filas ya vistas quedan marcadas como «PARTIÓ».
- Las **líneas** del tablero son los objetivos: Encuadre, Objetivo 1, Objetivo 2, Objetivo 3, Medición y Cierre, cada una con su color.

**Formato común de lámina:** encabezado con ícono, código `PARADA 0X · línea · tema`, título y subtítulo. El cuerpo aparece de a un bloque (`.rv` con `--i`), y al pie va `Evidencia: archivo` con el número `0X / 12`. Las notas del orador se abren con N.

### Parada 01: Consigna y sector (F · 0:35)
- **Mensaje:** «Elegimos Marketing Digital porque el negocio de BusDigital es la audiencia y la publicidad».
- **Contenido:** temas y objetivos del TP; checklist A–E; grilla de los 14 sectores donde se ilumina «4. Marketing Digital»; qué entregamos (requerimientos, anexo KPI y sistema web local).
- **Animación:** la checklist A–E se tilda como paradas de un recorrido y el sector elegido late una vez.
- **Evidencia:** `TP-FInal-KPI.pdf` · `docs/REQUERIMIENTOS.md`.
- **Notas:** La consigna pide un tablero de control estratégico web, elegir un sector, definir al menos 2 objetivos con 2 o más KPI, y fichar cada KPI. Elegimos Marketing Digital: BusDigital vive de la audiencia que se conecta a bordo y de la publicidad que ve en su portal. Entregamos requerimientos, el anexo de KPI y el sistema funcionando en local.

### Parada 02: La empresa y la pregunta de negocio (F · 0:50)
- **Mensaje:** «La pregunta: ¿cuánto de la audiencia a bordo llega a ver la publicidad, y responde?».
- **Contenido:** el ecosistema BusDigital (colectivo con router → portal cautivo → anuncios → anunciante) y los responsables propuestos (marketing, producto y comercial). Procedencia del dato: dump PostgreSQL del 27/10/2026, 96 tablas, 2.625.008 filas validadas, leído sin ejecutar su SQL. Lo que **no** hay: ventas, ingresos, ROI, campañas ni canjes (tablas vacías), así que no se inventan.
- **Animación:** el diagrama del ecosistema se dibuja de izquierda a derecha y la pregunta se tipea.
- **Evidencia:** `README.md` · `metadata.validation`.
- **Notas:** BusDigital da WiFi en los colectivos de Córdoba; para navegar, el pasajero pasa por un portal cautivo donde se exhibe publicidad. Trabajamos con el dump real de producción. Una aclaración de consultor: el dump no trae ventas ni ingresos, por eso no medimos ROI. Medimos lo que el negocio puede gestionar hoy, que es audiencia y respuesta.

### Parada 03: De indicador a KPI (G · 0:50)
- **Mensaje:** «Un indicador mide cualquier cosa; un KPI mide un objetivo y responde una pregunta de negocio».
- **Contenido:** definiciones de la consigna; criterios SMART; ejemplos del propio tablero: sesiones por hora, duración media, género y edad = **indicadores de apoyo**; penetración del portal, CTR y retención = **KPI**.
- **Interacción:** fichas arrastrables a dos bandejas, «Indicador» y «KPI» (Enter las clasifica solas). Después, las letras S·M·A·R·T se sellan una por una sobre el KPI 7 (específico: cuentas/usuarios WiFi; medible: fórmula; alcanzable: +4 p.p.; relevante: la publicidad está en el portal; temporal: al 27/12/2026, 8 semanas desde el 02/11).
- **Evidencia:** `TP-FInal-KPI.pdf` (Consideraciones) · `docs/KPI.md` (Indicadores de apoyo).
- **Notas:** Lo que pide la consigna es distinguir. El tablero muestra muchos indicadores, pero solo 7 son KPI: los que responden una pregunta de negocio y tienen meta, plazo y responsable. Los demás explican a los KPI.

### Parada 04: Mapa estratégico, 3 objetivos y 7 KPI (G · 0:35)
- **Mensaje:** «La consigna pedía 2 objetivos con 2 KPI; definimos 3 objetivos y 7 KPI conectados por un embudo».
- **Contenido:** un **mapa de líneas de transporte**: cada objetivo es una línea de color y cada KPI una parada.
  - Línea O1, audiencia registrada: KPI 1 Acceso · KPI 2 Retención.
  - Línea O2, respuesta publicitaria: KPI 3 Alcance · KPI 4 CTR.
  - Línea O3, audiencia a bordo: KPI 5 Usuarios WiFi · KPI 6 Retención WiFi · KPI 7 Penetración.
  - Transbordos: KPI 7 conecta O3 con O1 (usa el KPI 1). Horizonte de 8 semanas, con responsables propuestos.
- **Animación:** las líneas se dibujan (`stroke-dashoffset`) y las paradas aparecen.
- **Evidencia:** `docs/KPI.md` · `docs/REQUERIMIENTOS.md` (Objetivos).

### Parada 05: Objetivo 1, ampliar y fidelizar la audiencia registrada (F · 0:50)
- **KPI 1, cuentas con acceso semanal:** `COUNT(DISTINCT userId)` sobre `user_login_histories` (portal). Base **2.114** → meta **≥ 2.326** (+10 %).
- **KPI 2, retención semanal de acceso:** `100 × |A ∩ B| / |A|`. Base **169 / 1.899 = 8,89942 %** → meta **≥ 10,90 %** (+2 p.p.).
- **Visual:** dos tarjetas con conteo animado, barra de base contra meta con marcador, y un diagrama de Venn de la cohorte (A = 1.899, A ∩ B = 169).
- **Decisión que habilita:** revisar captación y detectar caídas en el flujo de entrada.
- **Límite:** una cuenta no es una persona ni toda la audiencia WiFi.
- **Evidencia:** `docs/KPI.md` · `dashboard_service.py`.

### Parada 06: Objetivo 2, ampliar el alcance y mejorar la respuesta publicitaria (F · 0:50)
- **KPI 3, alcance identificado:** `COUNT(DISTINCT userId)` sobre views del portal. Base **2.101** → meta **≥ 2.312** (+10 %).
- **KPI 4, CTR del portal:** `100 × clics / views`. Base **227 / 82.056 = 0,27664 %** → meta **≥ 0,31814 %** (+15 % relativo).
- **Visual:** carrera de barras de los 3 creativos (CTR, impresiones, alcance). Con el filtro 15f898e1, el acceso y la retención no cambian, el alcance pasa a 2.047 y el CTR a 177 / 30.546.
- **Regla de consultor:** «No se suman alcances de distintos días ni de distintos anuncios». Ejemplo: 4 semanas = **6.856** cuentas, no la suma de las semanas.
- **Límite:** excluye impresiones sin cuenta (**31,70 %** en las 4 semanas comparables). El CTR no mide compras.
- **Evidencia:** `docs/KPI.md` · `docs/REQUERIMIENTOS.md` (Criterios de aceptación).

### Parada 07: Objetivo 3, la audiencia a bordo y su paso al portal (G · 0:55)
- **KPI 5, usuarios WiFi semanales:** `COUNT(DISTINCT username)` sobre `radacct`. Base **13.215** → meta **≥ 14.537**.
- **KPI 6, retención WiFi:** base **8.266 / 11.887 = 69,54 %** → meta **≥ 71,54 %**.
- **KPI 7, penetración del portal:** `100 × cuentas del portal / usuarios WiFi`. Base **2.114 / 13.215 = 16,00 %** → meta **≥ 20,00 %**.
- **Indicadores de apoyo (sin meta):** mapa de calor día × hora (pico viernes 13 h); líneas con más usuarios: **12 (2.060), 42 (1.952), 40 (1.913)**; 3.312 usuarios nuevos; sesión media de 16,3 min y 29,8 MB; 4.578 avisos por límite de tiempo.
- **Visual:** medidor de penetración que sube de 16 a 20 con una aguja; mapa de calor que se llena; mini mapa de paradas.
- **Límite:** cambio de registro del 24–25/09 (sesiones ×5, consumo de ~100 a 30 MB), por lo que las comparaciones se hacen desde el 25/09. Un usuario WiFi no equivale a una persona.
- **Evidencia:** `docs/KPI.md` (Objetivo 3) · tabla `wifi_sessions`.

### Parada 08: La ficha de cada KPI (punto D) (G · 1:10)
- **Mensaje:** «Cada KPI tiene descripción, indicadores, unidad, frecuencia y herramienta: lo que pide el punto D».
- **Contenido:** matriz de 7 KPI × 5 columnas obligatorias (más pregunta, meta y límite).

| KPI | Unidad | Frecuencia | Herramienta |
|---|---|---|---|
| 1 Acceso semanal | cuentas | cierre semanal, consulta diaria | SQL de la API local sobre `logins` + tablero (Resumen) |
| 2 Retención de acceso | % | semanal (2 semanas completas) | SQL de cohortes + tablero |
| 3 Alcance identificado | cuentas | cierre semanal, consulta diaria | SQL sobre `events` (view) + tablero (Publicidad) |
| 4 CTR | % | semanal y por creativo | SQL click/view + tablero (Publicidad) |
| 5 Usuarios WiFi | usuarios | cierre semanal, consulta diaria | SQL sobre `wifi_sessions` + tablero (A bordo) |
| 6 Retención WiFi | % | semanal (2 semanas completas) | SQL de cohortes + tablero (A bordo) |
| 7 Penetración | % | cierre semanal | KPI 1 / KPI 5 + tablero |

- **Interacción:** clic en un KPI y la ficha completa se «imprime» como un boleto (pregunta · descripción · fórmula · unidad · frecuencia · herramienta · base · meta · decisión · límite).
- **Evidencia:** `docs/KPI.md` (anexo completo).
- **Notas:** Si el tribunal se queda con una lámina, que sea esta. Mostrar en vivo una ficha completa, idealmente el CTR o la penetración.

### Parada 09: La herramienta, de dónde sale cada número (F · 0:45)
- **Contenido:** el pipeline `dump PostgreSQL (custom 1.16, zlib)` → lector sin ejecutar SQL (`scripts/prepare_dashboard.py`) → SQLite derivada (`.data/`) → API local Python (`server.py`, 127.0.0.1) → tablero web (HTML/CSS/JS + Chart.js local) → exportes (CSV e informe HTML autónomo).
- **Privacidad:** usuarios y emails pasan a una clave SHA-256 truncada al leer el dump. Al navegador solo llegan agregados. El servidor responde 404 al dump, a la base y a los scripts.
- **Calidad de software:** **43 pruebas automatizadas** (20 Python + 23 JavaScript), con regresión contra las cifras verificadas. Confirmado con `npm test` el 14/12/2026: 43 de 43 en verde. Repetir la noche anterior.
- **Visual:** paquetes que viajan por el pipeline y un candado que se cierra en el paso del hash.
- **Evidencia:** `README.md` · `docs/REQUERIMIENTOS.md` (Requerimientos técnicos) · `tests/`.

### Parada 10: Calidad de datos y límites, la autocrítica (F · 0:50)
- **Mensaje:** «Un buen tablero dice qué no sabe».
- **Contenido** (como señales de tránsito):
  - Zona horaria verificada: con −3 h coinciden 29 de 29 días; sin ajuste, 0 de 29.
  - Cambio de registro WiFi del 24–25/09: la medición es comparable desde el 25/09.
  - **31,70 %** de las impresiones sin cuenta asociada (por eso hablamos de alcance *identificado*).
  - Atribución parcial: línea **68 %**, parada **71 %**; el perfil demográfico es una muestra de ~13 %.
  - Denominador cero = «no calculable», nunca 0 %.
  - Pendientes del negocio: lista de cuentas de prueba y responsables, antes del 02/11. Las metas son **propuestas, no pronósticos**.
- **Visual:** línea de tiempo 26/08 → 25/09 → 19–25/10 → 27/10 (parcial) con el corte marcado, y barras de cobertura.
- **Evidencia:** `docs/VERIFICACION.md` · `analysis/quality-checks.json` · `docs/KPI.md`.

### Parada 11: Demo en vivo del tablero (G · 2:30)
- **Antes de empezar:** `npm run dev` ya corriendo, http://127.0.0.1:8080 abierto en otra pestaña, tema claro y zoom al 100 %.
- **Guion (teclas del tablero 1–5):**
  1. **Resumen:** los 4 KPI de O1 y O2 con su estado frente a la meta.
  2. **Objetivos y metas:** editar una meta en vivo; el texto del objetivo se actualiza. Luego restablecer.
  3. **Publicidad:** filtrar el anuncio 15f898e1; el acceso **no cambia** y el alcance baja a 2.047. Ordenar la tabla.
  4. **Audiencia a bordo:** mapa de paradas sin conexión, mapa de calor y líneas.
  5. **Calidad de datos:** cobertura y procedencia.
  6. **Guardar informe:** HTML autónomo que funciona sin servidor.
- **Lámina:** botón «Abrir el tablero» (nueva pestaña), el guion visible para el orador y el respaldo con las 3 capturas de `output/screenshots/` (tecla B).
- **Evidencia:** `web/` · `output/`.

### Parada 12: Recomendaciones de consultoría (F · 1:00)
Cada recomendación se vincula a un KPI y a una decisión:
1. **Llevar al portal a la audiencia que ya viaja conectada** (KPI 7: 16 → 20 %). Revisar la pantalla de bienvenida, destrabar las verificaciones pendientes y ofrecer beneficios por entrar al portal.
2. **Fidelizar el portal, no solo el WiFi** (KPI 2: 8,90 % contra 69,54 % del WiFi). La recurrencia ya existe en el colectivo y no se traslada al portal.
3. **Reasignar la pauta al creativo con mejor respuesta** (KPI 4: 0,58 % contra 0,06 %) y probar variantes A/B antes de evaluar la meta de +15 %.
4. **Programar la pauta donde está la audiencia**: mediodía de días hábiles y las líneas 12, 42 y 40.
5. **Gobierno del dato**: acordar la lista de cuentas de prueba y los responsables antes del 02/11; reducir las impresiones anónimas. Pronosticar recién cuando haya más historial comparable.
- **Visual:** hoja de ruta de 8 semanas (semana 0, 26/10–01/11: acuerdos; semanas 1–8, 02/11–27/12/2026: seguimiento semanal en el tablero).
- **Evidencia:** `docs/KPI.md` (Decisión de cada KPI).

---

## 6. Cierre: «Destino» (G y F · 0:40)
1. P (o «Ir al destino») hace que el colectivo salga de la Terminal hacia la parada final.
2. **Validar el boleto:** el tribunal elige la nota del 1 al 10 en el validador del colectivo y se «pica» el boleto (animación de impresión con sonido).
3. El boleto impreso muestra: *BusDigital · TP Final INFI 2026 · Recorrido: Salida → Conexión → Portal → Anuncio → Terminal → Destino · Nota: X*, el embudo final (13.215 → 2.114 → 2.101 → 227) y las firmas de Facundo Gómez Geneiro y Gastón Tomás Molina.
4. Pantalla final «Fin del recorrido» con «Gracias». R vuelve a la Terminal para las preguntas.
- Parámetro opcional: `?nota=9` precarga la nota.

---

## 7. Guion y tiempos (15:00)

| Bloque | Orador | Duración | Acumulado |
|---|---|---|---|
| Portada | G | 0:20 | 0:20 |
| M1 Salida | G | 0:25 | 0:45 |
| M2 Conexión | F | 0:35 | 1:20 |
| M3 Portal (hallazgo) | G | 0:40 | 2:00 |
| M4 Anuncio | F | 0:30 | 2:30 |
| P01 Consigna y sector | F | 0:35 | 3:05 |
| P02 Empresa y pregunta | F | 0:50 | 3:55 |
| P03 Indicador vs KPI | G | 0:50 | 4:45 |
| P04 Mapa estratégico | G | 0:35 | 5:20 |
| P05 Objetivo 1 | F | 0:50 | 6:10 |
| P06 Objetivo 2 | F | 0:50 | 7:00 |
| P07 Objetivo 3 | G | 0:55 | 7:55 |
| P08 Ficha de KPI | G | 1:10 | 9:05 |
| P09 Herramienta | F | 0:45 | 9:50 |
| P10 Calidad y límites | F | 0:50 | 10:40 |
| P11 Demo en vivo | G (F maneja la presentación) | 2:30 | 13:10 |
| P12 Recomendaciones | F | 1:00 | 14:10 |
| Cierre y boleto | F y G | 0:40 | 14:50 |

Reparto: Facundo ≈ 7:05, Gastón ≈ 7:45. Es una **propuesta**; ajustar según quién domine cada tema.
Si el tiempo apremia, se pueden recortar P03 y P09 a 0:30 cada una.

---

## 8. Controles

| Tecla | Acción |
|---|---|
| Mouse | Maniobras: arrancar, encender el router, arrastrar pasajeros al portal, tocar anuncios |
| Enter | Empezar / completar la maniobra en automático / siguiente |
| S | Saltar las maniobras e ir a la Terminal |
| → · ← | Siguiente / anterior en todo el recorrido, de la portada al destino (también Av Pág · Re Pág de un control remoto) |
| Espacio | Lámina siguiente |
| Clic en la barra superior | Saltar a Salida, Conexión, Portal, Anuncio, Terminal o Destino |
| Esc | Volver a la Terminal |
| P | Ir al destino (cierre) |
| R | Volver a la Terminal para preguntas |
| N | Notas del orador: el guion de cada momento, quién habla y el ritmo |
| V | Vista del orador en otra ventana (para la pantalla propia), con guion, cronómetro y teclas |
| T | Cronómetro (15:00 por defecto, `?min=`) |
| B | Respaldo con capturas (en la Parada 11) |
| M · A · F · H | Forzar animaciones · sonido · pantalla completa · ayuda |

---

## 9. Dirección visual (la refina `new-work` / `animate` de impeccable)

- **Dos mundos con una sola paleta:** la *escena* es nocturna (mapa de navegación oscuro, con los tokens del tema oscuro del tablero: fondo `#0c1422`, azul `#48acf5`, verde `#7bd8b0`, ámbar `#edc574`, rojo `#f69e98`). Las *láminas* son claras, como un informe ejecutivo (tokens del tema claro: `#f5f7fa`, tinta `#172a3a`, azul `#1689dc`, verde `#15815c`, ámbar `#e3a31f`, rojo `#bd4b48`). Así la presentación y el tablero se ven como un mismo producto.
- **Tipografía:** Inter local (`inter-latin.woff2`) con cifras tabulares. Monoespaciada del sistema (`ui-monospace, Consolas`) para la consola y el tablero de partidas. **Nada de Google Fonts**, para que funcione sin conexión.
- **3D y profundidad:** plano del mapa inclinado con `perspective` + `rotateX` durante el recorrido; cámara que anima el `viewBox` del SVG (como en PEF Final); filas split-flap con `rotateX`; el boleto sale del validador con un efecto de profundidad.
- **Color semántico:** verde = meta cumplida, ámbar = cerca, rojo = debajo de la meta, azul = dato, gris = no calculable. Cada objetivo tiene su color de «línea».
- **Movimiento** (guía `animate.md` de impeccable): un solo momento focal (el embudo, M2–M4); dentro de las láminas, apariciones de 300–500 ms escalonadas; salidas más rápidas que las entradas; curva `cubic-bezier(0.16, 1, 0.3, 1)` (el tablero ya usa `--ease: cubic-bezier(.22,1,.36,1)`).

---

## 10. Arquitectura técnica

```
docs/presentacion/
├── PLANIFICACION.md      ← este documento
├── index.html            ← escena SVG (mapa, colectivo, router, portal, carteles, terminal) y capas
├── styles.css            ← tokens del tablero + escena + láminas + reduced-motion
├── app.js                ← motor: estados, cámara, maniobras, terminal, láminas, cierre, atajos, cronómetro, notas, sonido
├── contenido.js          ← window.INFI_CONTENIDO = { LAMINAS[12], ICONOS }
├── guion.js              ← window.INFI_GUION: lo que se dice en cada momento, quién lo dice y cuánto dura
├── datos.js              ← GENERADO: window.INFI_DATOS (cifras, creativos, día×hora, líneas, paradas top)
├── mapa.js               ← GENERADO: window.INFI_MAPA (basemap simplificado + recorrido + paradas)
└── assets/               ← copias locales: inter-latin.woff2, brand-symbol.png, chart.umd.js (+ licencias)
scripts/generar_presentacion.py   ← lee .data/dashboard.sqlite + analysis/ + basemap/stops → datos.js y mapa.js
```

- **Por qué JS global y no JSON:** abriendo con `file://`, un `fetch` de JSON falla. PEF resolvió esto con `datos.js` y acá se hace igual.
- **Lámina** (mismo contrato que PEF): `{ codigo, linea, tema, titulo, sub, evidencia, html(), init(root, api) }`, con `api = { ms, later, raf, goTo, bindGoto, teclas, sfx, momento }`.
- **Guion por momentos** (`guion.js`): cada bloque (portada, 4 maniobras, 12 paradas, destino) tiene momentos con orador, texto textual, acción y duración. Un momento se activa por tiempo o por un evento (`completar`, `clasificado`, `ficha`, `llegada`, `boleto`), y el tiempo no saltea uno que espera su evento. Se muestra en las notas (N), en «Habla» de la barra superior y en la vista del orador (V), una ventana `about:blank` del mismo origen, así funciona también con `file://`. `tests/guion.test.mjs` controla que las duraciones sumen el plan, que el orador coincida con cada parada, que cada evento exista y que el texto se pueda decir a unas 140 palabras por minuto.
- **Motor portado de PEF Final** (`PEF-Optimizador-de-Inventario/docs/presentation-final/app.js`): `tween()` con promesas + `requestAnimationFrame` · `runToken` para cancelar · `ms()` en cero cuando se pide menos movimiento · cámara por `viewBox` · `sfx` con Web Audio · limpieza de timers al cambiar de lámina · cronómetro, notas y atajos.
- **Datos:** `generar_presentacion.py` solo lee, agrega y escribe totales. **Ningún identificador de persona** entra a `datos.js`, la misma regla que el tablero. Verifica las cifras atadas contra `metadata.target_base` y `metadata.wifi_base`, y falla si no coinciden.
- **Mapa:** `basemap.json` (1,2 MB) se recorta al área del recorrido y se simplifica (Douglas–Peucker; sin calles menores). `mapa.js` pesa 141 KB, en metros locales (x este, y sur). La ruta es el trazado real de la **línea 40** (ida, `maqueta/rutas.json`), que sale de PUNTA DE LINEA, pasa por Av. Colón y General Paz 263 y es una de las 3 líneas con más usuarios (1.913). Incluye 405 paradas reales sobre el recorrido con sus sesiones de la semana base. La Terminal es metafórica: se ubica al final del trazado.

---

## 11. Plan de desarrollo por fases

| Fase | Entregable | Skill / comando impeccable | Criterio de aceptación |
|---|---|---|---|
| **F0** Preparación | Skill copiada, `PRODUCT.md`, este plan | `init` (PRODUCT.md ya escrito), `shape` (este brief) | ✅ Hecho |
| **F1** Datos | `scripts/generar_presentacion.py` → `datos.js` y `mapa.js` | — | ✅ Hecho (24/11): reproduce las 7 cifras + metas + filtro 15f898e1 + 4 semanas; sin identificadores; `mapa.js` 141 KB. Ruta: línea 40 real (`maqueta/rutas.json`), 24,5 km desde PUNTA DE LINEA |
| **F2** Esqueleto y motor | `index.html`, `app.js` (motor), `styles.css` base, estados y atajos | `new-work` (mundo visual de la escena) | ✅ Hecho (24/11): recorrido completo solo con teclado, probado en Edge a 1920×1080 y 1366×768, con y sin movimiento reducido, sin errores de consola. Las maniobras corren en automático (la interacción con mouse queda para F4). El código de parada va en una insignia del color de la línea, no como rótulo sobre el título. Sonido apagado por defecto (A lo activa) |
| **F3** Escena | Mapa, colectivo, ruta, router, portal, carteles, terminal; cámara | `animate` (momento focal) | ✅ Hecho (24/11): escena en `escena.js` (colectivo con router y luces, ondas WiFi, 264 puntos-pasajero = 13.215 / 50, portal, 3 carteles con los clics reales 4 · 1 · 0 y Terminal con 12 andenes); cámara por maniobra; portada que se adapta al ancho (16:9 y 5:4). El mapa base pasó a `<canvas>` con recorte por celdas: de 27 a ~45 fps medidos en Edge sin ventana sobre la GPU Intel integrada (la CPU queda 69 % ociosa; el límite es el dibujado). `?lite=1` apaga la inclinación 3D y los brillos. Sin errores de consola |
| **F4** Maniobras M1–M4 | Interacción con mouse + modo automático + consola | `animate`, `delight` | ✅ Hecho (24/11): M1 mantener presionado el arranque (1,1 s) · M2 clic en el router (anillo que late) · M3 arrastrar pasajeros o el colectivo hasta la puerta del portal (si se suelta afuera, vuelven y la consola lo dice) · M4 tocar un cartel (se marca el creativo elegido). Enter completa en automático en ≤ 6 s; S, Esc y P cortan cualquier gesto. Probado con mouse real vía CDP a 1920×1080 y 1366×768, con y sin movimiento reducido, sin errores |
| **F5** Terminal y 12 paradas | `contenido.js` completo con animaciones internas y notas | `typeset`, `layout`, `clarify` | ✅ Hecho (24/11): 12 láminas con visualización propia (recorrido A–E, ecosistema y pregunta tipeada, bandejas indicador/KPI con sellos SMART, plano de líneas con transbordo, Venn proporcional de la cohorte, carrera de creativos, medidor y mapa de calor, ficha que se imprime como boleto, pipeline con candado, línea de tiempo y cobertura, guion de demo, recomendaciones con hoja de ruta). Tipografía en em que escala con la pantalla; 0 desbordes medidos en 1366×768 y 1920×1080; navegación en el pie de cada lámina. Teclas propias: Enter en la 03; ↑ ↓ y 1–7 en la 08 |
| **F6** Cierre | Validador, boleto impreso, pantalla «Fin del recorrido» | `delight` | ✅ Hecho (24/11): P lleva el colectivo por un tramo final ilustrativo hasta la parada DESTINO; validador con pantalla y teclado (clic, 1–9 y 0 = 10, Enter pica); el boleto sale por la ranura y se perfora, con fecha y hora reales, la nota, el recorrido, el embudo en barras proporcionales (13.215 → 2.114 → 2.101 → 227) y las dos firmas. «Fin del recorrido · Gracias», R para preguntas y «Cambiar la nota». `?nota=8` precarga; probado con y sin movimiento reducido |
| **F7** Pulido y ensayo | Movimiento reducido, contraste en proyector, audit | `audit`, `polish` | ✅ Hecho (24/11), salvo los ensayos, que son de ustedes: regresión completa (teclado, mouse, movimiento reducido, 12 láminas sin desbordes en 1366×768, 1920×1080 y 1280×1024, cierre), revisión final de impeccable (disposición «fix» → 7 correcciones → «ship») y `DESIGN.md` escrito desde lo construido. Mejoras: colectivo con más detalle, portal con estado y puerta «Ingresar», andenes numerados, cámara que entra al andén al abrir cada lámina, ritmo de ensayo en las notas (N) y aviso para pantallas angostas. **Pendiente: dos ensayos cronometrados ≤ 15:00** |

Uso de impeccable: ejecutar `.agents/skills/impeccable/scripts/impeccable context` una vez por sesión (en Windows sin `sh`: `impeccable.cmd`), con la carpeta del repo como directorio actual. Carga `PRODUCT.md` y orienta cada comando.

---

## 12. Checklist del día de la defensa
- [ ] `npm run dev` corriendo; tablero en http://127.0.0.1:8080 probado.
- [ ] Presentación abierta desde `docs/presentacion/index.html`, en pantalla completa (F).
- [ ] Notebook **sin depender de internet** (probar con el WiFi apagado).
- [ ] Resolución del proyector probada; zoom del navegador al 100 %.
- [ ] Sonido: decidir si va activado (A) según el aula.
- [ ] Respaldo: capturas (B) e informe HTML en `output/`.
- [ ] `npm test` en verde la noche anterior; confirmar el número de pruebas de la Parada 09.
- [ ] Ensayo con cronómetro: cada orador conoce sus bloques y quién maneja el teclado durante la demo.

---

## 13. Decisiones abiertas
1. **Duración real** de la defensa (se asumieron 15 min). Ajustar `?min=` y la §7.
2. **Reparto de oradores**: la §7 es una propuesta.
3. Si se muestra el nombre del anunciante (Tienda Coniferal, presente en el dump) o solo los ID de los creativos.
4. Si el tribunal maneja las maniobras o las hace el orador (en ambos casos funciona con Enter).
5. Si el sonido queda activado por defecto.

---

## 14. Versión 3D (24/11/2026)

La escena pasó de SVG con inclinación CSS a **WebGL con Three.js r149** (ssets/three.min.js, local, licencia MIT en ssets/three-LICENSE.txt; r149 es la última que trae un archivo único que carga desde `file://`). escena.js conserva la API que usa pp.js.

- **Mapa:** calles OSM como líneas de luz, recorrido de la línea 40 como tubo que se enciende y paradas reales como columnas de altura ∝ √sesiones. Al pasar el mouse por una columna se ven la dirección y las sesiones.
- **Colectivo:** modelo 3D con carrocería biselada, ventanillas iluminadas, ruedas que giran, inclinación en curvas, router con LED y antena, faros y luz propia. La cámara lo persigue con inercia.
- **Conexiones:** ondas WiFi en anillos, arcos de datos con paquetes y 264 pasajeros como partículas que vuelan al portal (celular de pie con puerta que se abre) y a los carteles 3D.
- **Cierre:** el colectivo sale de la Terminal, amanece, la cámara baja junto al destino y se levantan cuatro torres del embudo (13.215 → 2.114 → 2.101 → 227, alturas proporcionales). Al picar el boleto, los 264 pasajeros forman «GRACIAS» como cartel de LED. Enter o un clic adelanta la secuencia.
- **Medido:** 57 fps (antes 40) en Edge con GPU Intel integrada; también funciona con WebGL por software. Regresión completa en verde (mouse, teclado, movimiento reducido, láminas en 3 tamaños, cierre, 
pm test 30/30).
- **Respaldo:** la versión 2D completa quedó en docs/presentacion/.respaldo-2d/. Para volver, copiar esos cinco archivos sobre los actuales.

### Pulido de la versión 3D (24/11/2026)

- **Escenografía:** cielo en domo con degradé, 900 estrellas que se apagan al amanecer, sol que asoma detrás de las torres y luces de calle cada ~120 m sobre avenidas y rutas.
- **Recorrido:** curva Catmull-Rom centrípeta sobre el trazado densificado cada 80 m (esquinas con radio chico, sin salirse de las calles); suspensión leve al andar.
- **Sonido** (apagado por defecto, A): compresor y reverberación generada; motor diésel continuo que sigue la velocidad del colectivo; freno de aire y timbre al llegar; WiFi, pasajeros, puerta del portal, carteles, tablero split-flap, hoja al cambiar de lámina, impresora del boleto, acorde del amanecer, torres y «GRACIAS».
- **Láminas:** tira de 12 paradas en el pie, vista general (O), Inicio y Fin, deslizar con mouse o táctil, transiciones con profundidad y tooltips con datos reales. Las estaciones de la P04 y las recomendaciones de la P12 llevan a su lámina; la P06 reordena los creativos por CTR, impresiones, clics o alcance.
- **Cierre:** el validador se retira después de picar y «GRACIAS» titila con una deriva lenta de la cámara.
- **Corrección:** la consola, la ayuda flotante y la leyenda dejan pasar el mouse a la escena (tapaban pasajeros arrastrables).
- **Plazo SMART (08/12/2026):** las metas se fijan al 27/12/2026, 8 semanas completas desde el lunes 02/11; la semana 26/10–01/11 queda para acuerdos. Aplicado en documentos, dashboard y láminas P03, P04, P05, P06, P10 y P12.
