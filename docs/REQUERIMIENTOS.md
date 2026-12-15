# Requerimientos · Tablero estratégico BusDigital

## Propósito y usuarios

Brindar a responsables de marketing, producto y gestión comercial del portal una vista del cumplimiento de objetivos de audiencia y respuesta publicitaria. La interfaz debe permitir identificar cambios, revisar sus datos de origen y distinguir resultados observados de metas propuestas.

Sector elegido: **marketing digital**. El detalle operativo y la calidad respaldan la interpretación de los KPI. La aplicación usa el snapshot real de BusDigital del 27/10/2026; la referencia visual tiene un corte posterior y sus totales no se mezclan.

## Interesados y sus decisiones

Los mismos siete KPI sirven a decisiones distintas. El Resumen incluye un selector "Ver como" que ordena la información según el interesado:

- **Dirección:** ¿vamos hacia las metas? Ve los siete KPI. Decide en qué objetivo poner el esfuerzo. Es la vista inicial.
- **Marketing y producto:** ¿la audiencia entra al portal y vuelve? Destaca acceso, retención de acceso y penetración. Decide entre captar cuentas nuevas y fidelizar las existentes.
- **Comercial:** ¿a cuántas cuentas llegan los anuncios y cuál responde mejor? Destaca alcance y CTR. Decide qué creativo recibe más pauta y cuál conviene rediseñar.
- **Operaciones:** ¿dónde y cuándo se usa el WiFi a bordo? Destaca usuarios WiFi y retención WiFi. Decide en qué líneas y franjas priorizar el control del servicio y la capacidad.

Los roles son propuestos: el dump no incluye un organigrama y deben confirmarse con la organización. El anunciante también es un interesado, pero externo: no tiene un rol en el tablero, porque este muestra metas y datos internos.

## Marco: indicadores, KPI y tablero de control

Un indicador mide cualquier aspecto de la operación. Un KPI mide un objetivo estratégico, responde una pregunta de negocio y tiene meta, plazo y responsable. Los KPI se definen con criterio SMART: específicos, medibles, alcanzables, relevantes y con plazo.

Un tablero de control reúne esos indicadores para la toma de decisiones. Según quién lo usa y con qué horizonte, se distinguen tres niveles:

- **Estratégico:** la dirección sigue los objetivos con sus KPI y metas. Es el nivel de este sistema, con las vistas Resumen y Objetivos y metas.
- **Táctico:** cada área sigue las palancas que mueven sus KPI. En este sistema es la vista Publicidad, con el detalle por creativo.
- **Operativo:** el seguimiento diario, con indicadores de apoyo sin meta propia. En este sistema son las vistas Audiencia a bordo y Calidad de datos.

El enfoque sigue la idea del Balanced Scorecard (Kaplan y Norton, 1992): traducir la estrategia en objetivos, indicadores, metas e iniciativas, y revisarlos con una frecuencia fija.

## Objetivos

1. Ampliar y fidelizar la audiencia con acceso registrado: aumentar 10% el acceso semanal y 2 puntos porcentuales la retención en ocho semanas, del 02/11 al 27/12/2026, sujeto a validar factibilidad y acordar responsables y exclusiones.
2. Ampliar el alcance y mejorar la respuesta publicitaria: aumentar 10% el alcance identificado y 15% relativo el CTR en el mismo horizonte, manteniendo la definición de eventos.
3. Ampliar y fidelizar la audiencia WiFi a bordo, y convertirla en audiencia del portal: aumentar 10% los usuarios WiFi semanales, 2 puntos porcentuales la retención WiFi y llevar la penetración del portal del 16% al 20% en el mismo horizonte.

El objetivo 3 surge del análisis de un tablero operativo previo del autor (maqueta de referencia): sus visualizaciones de audiencia WiFi se recalculan sobre el dump real, sin mezclar los totales de esa otra extracción.

La base histórica es el 19–25/10/2026. El plazo de las metas es de ocho semanas completas, del lunes 02/11 al domingo 27/12/2026; la semana del 26/10 al 01/11 se reserva para acordar responsables y exclusiones. Los siete umbrales iniciales son editables en el navegador; al modificarlos, el texto cuantitativo de los objetivos refleja la configuración vigente. La base histórica y las fórmulas no cambian.

## Requerimientos funcionales

- RF01. Mostrar los siete KPI vinculados a sus tres objetivos, con unidad, meta, estado y variación respecto de un intervalo anterior equivalente.
- RF02. Filtrar por semana predefinida, cuatro semanas completas o fechas personalizadas dentro del tramo disponible.
- RF03. Filtrar publicidad por anuncio sin alterar el universo de acceso y retención; explicitar ese alcance.
- RF04. Mostrar tendencias diarias de audiencia, impresiones o CTR y un ranking de respuesta por creativo.
- RF05. Presentar una tabla ordenable con impresiones, clics, alcance identificado y CTR por anuncio.
- RF06. Exponer la pregunta de negocio, descripción, fórmula, fuente, unidad, frecuencia, herramienta, utilidad y limitaciones de cada KPI.
- RF07. Permitir editar y restablecer las metas propuestas; persistirlas localmente sin modificar los registros históricos.
- RF08. Mostrar calidad, cobertura, integridad, fecha de corte y procedencia del dump.
- RF09. Exportar un CSV de agregados y un informe HTML autónomo con los filtros actuales y gráficos interactivos.
- RF10. Validar fechas y anuncios; ofrecer recuperación ante error. Impedir exportar cifras de una selección anterior mientras se carga una nueva o la consulta falla.
- RF11. Soportar navegación por teclado, temas claro/oscuro y visualización adaptable a móvil y escritorio.
- RF12. Mostrar los tres KPI del objetivo 3 con meta, estado y variación, y una vista "Audiencia a bordo" con sesiones por día y hora, paradas de subida en un mapa sin conexión, usuarios por línea, nuevos y recurrentes, frecuencia de uso, duración y consumo por sesión, límites del servicio y perfil de las cuentas vinculadas.
- RF13. Declarar la cobertura de cada atribución (línea, parada, perfil demográfico) junto al dato y en la vista de calidad.
- RF14. Ofrecer en el Resumen una vista según el interesado (Dirección, Marketing y producto, Comercial, Operaciones) con su pregunta, KPI destacados, lectura del período, decisión y acceso al detalle. El rol cambia el orden y el énfasis; no modifica filtros, fórmulas, metas ni exportaciones, y el resto de los KPI permanece visible.
- RF15. Mostrar el embudo a bordo de la selección: usuarios WiFi, cuentas con acceso, cuentas alcanzadas por anuncios y clics, con el cociente de cada etapa y la advertencia de que las unidades son distintas.
- RF16. Listar alertas del período calculadas con reglas fijas y documentadas (atención, oportunidad, logro y dato), cada una con acceso a la vista que la explica.
- RF17. Mostrar la evolución semanal de los siete KPI en las semanas completas comparables, con la meta como referencia y las semanas no comparables sin valor. No cambia con los filtros.
- RF18. Mantener un plan de acción con iniciativas ligadas a un KPI, responsable propuesto, fecha propuesta y estado (pendiente, en curso, completada). Se puede agregar, editar, quitar y restablecer la propuesta; se guarda en el navegador e integra el informe HTML.

## Reglas de cálculo

- Zona de negocio: Córdoba, UTC−3. Los timestamps sin zona de `indicators` se interpretan como UTC y se convierten a Córdoba; el cotejo reproduce exactamente 29 días compartidos con la referencia.
- Fechas seleccionadas inclusivas. Semanas de lunes a domingo. El corte del 27/10 es parcial.
- Retención: intersección de cuentas con acceso en ambos intervalos, dividida por las cuentas del anterior. Para períodos personalizados se usa igual duración, con etiqueta de retorno entre períodos.
- Las cuentas únicas del período se consultan sobre el conjunto completo. No se suman cuentas únicas diarias ni alcances de distintos anuncios.
- CTR: relación entre eventos click y view con igual filtro de plataforma, fecha y anuncio. Incluye impresiones anónimas.
- Denominador cero: tasa no calculable. Nunca se convierte en 0%.
- Comparaciones que atraviesan el cambio de registro del 25/09 se marcan como no comparables según la fuente y la cohorte correspondiente.
- Sesiones WiFi: `radacct` en UTC convertido a Córdoba. Usuarios únicos por `username`; no se suman usuarios diarios. La retención WiFi y las comparaciones requieren que el período anterior no atraviese el cambio de registro del 24–25/09.
- Atribución a línea: router de la sesión → coche → línea vigente según `vehicle_line_history` al inicio de la sesión. Sin coincidencia, la sesión cuenta en los totales y no en el ranking.
- Penetración del portal: cuentas con acceso al portal / usuarios WiFi del mismo período. Compara totales de dos sistemas de identidad; no vincula personas.
- Embudo: cada cociente compara totales del mismo período (cuentas / usuarios WiFi; cuentas alcanzadas / cuentas con acceso; clics / impresiones). No sigue a las mismas personas entre etapas.
- Alertas: *atención* si un KPI está por debajo del 85% de su meta o cae más de 5% (volumen) o 1 pp (tasas) contra un período anterior comparable; *oportunidad* si la penetración queda estable (±0,5 pp) mientras los usuarios WiFi crecen más de 5%, si la retención WiFi supera en 30 pp o más a la del portal, o si el mejor creativo triplica el CTR del peor; *logro* si un KPI alcanza su meta; *dato* si más del 25% de las impresiones no tiene cuenta o si las metas no se pueden evaluar.
- Evolución semanal: semanas de lunes a domingo desde el primer lunes posterior al 25/09 hasta el último domingo anterior al corte. La retención de una semana no se informa si la semana anterior atraviesa el cambio de registro.
- Metas: evaluar en una semana completa; metas publicitarias globales solo con todos los anuncios. No interpretar un intervalo mayor como una semana.

## Requerimientos técnicos

Interfaz HTML/CSS/JavaScript modular con Chart.js. API local Python y SQLite derivada del dump. Solo se publican agregados en la API. Los usuarios WiFi y los emails de cuentas se convierten en una clave unidireccional (SHA-256 truncado) al leer el dump, y nunca se envían al navegador. Dependencias visuales locales para no requerir servicios externos durante el uso. Preparación reproducible desde el archivo fuente y comprobaciones de regresión contra cifras verificadas.

## Límites de la primera versión

Snapshot histórico, sin actualización en vivo ni gestión transaccional de anuncios. Sin autenticación multiusuario: metas y plan de acción se guardan solo en el navegador de cada usuario y no se comparten. No estima ventas, ingresos, ROI ni resultados futuros. La lista de exclusión de cuentas de prueba y el acuerdo formal de metas/responsables son decisiones pendientes del negocio. Las tablas de campañas, planes, notificaciones y canjes están vacías.

## Criterios de aceptación

- La semana del 19–25/10 reproduce 2.114 cuentas con acceso, 8,89942% de retención, 2.101 cuentas alcanzadas y 0,27664% de CTR.
- Seleccionar el anuncio 15f898e1 conserva acceso y retención; muestra 2.047 cuentas alcanzadas y CTR de 177/30.546 × 100.
- En las cuatro semanas, impresiones=296.545, clics=772, alcance identificado=6.856; el alcance no resulta de sumar las semanas.
- Un período inválido muestra un error, no conserva cifras exportables y permite restablecer filtros.
- El informe descargado contiene los datos y Chart.js y puede abrirse sin el servidor.
- La semana del 19–25/10 reproduce 13.215 usuarios WiFi, retención WiFi de 8.266 / 11.887 = 69,54%, 3.312 usuarios nuevos, 76.463 sesiones y penetración del portal de 2.114 / 13.215 = 16,00%.
- Seleccionar un anuncio no modifica los KPI del objetivo 3.
- Cambiar el rol no modifica el valor de ningún KPI, y los siete siguen visibles en cada rol.
- En la semana base, el embudo muestra 13.215 → 2.114 → 2.101 → 227 clics, y las alertas señalan retención de acceso (82% de la meta) y penetración (80%) como atención.
- La evolución semanal muestra 4 semanas (28/09 a 25/10) y deja sin valor la retención de la semana del 28/09.
- Una iniciativa agregada o editada se conserva al recargar; restablecer la propuesta recupera las cinco iniciativas iniciales.

El anexo de definiciones se encuentra en `docs/KPI.md`.
