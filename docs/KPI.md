# Anexo · Objetivos y definiciones de KPI

## Contexto de medición

Sector: marketing digital del portal BusDigital y de su audiencia WiFi a bordo. Tres objetivos, siete KPI. Base histórica: 19–25/10/2026, Córdoba (UTC−3). Plazo: ocho semanas completas, del lunes 02/11 al domingo 27/12/2026. Consulta diaria y evaluación semanal. Herramienta: consultas SQL de la API local, base analítica derivada del dump y dashboard web.

Las metas siguientes son propuestas que requieren validar su factibilidad. La lista de cuentas de prueba a excluir todavía debe acordarse; las cifras de partida son preliminares en ese aspecto. La aplicación permite editar las metas localmente, conservando las fórmulas.

## Objetivo 1: ampliar y fidelizar la audiencia con acceso registrado

Aumentar 10% el acceso semanal y mejorar 2 puntos porcentuales la retención respecto de la base, al 27/12/2026. Responsable propuesto: marketing / producto, sujeto a confirmación organizacional.

### KPI 1: cuentas con acceso semanal

- **Pregunta:** ¿cuántas cuentas distintas están accediendo al portal?
- **Descripción:** cuentas con al menos un inicio de sesión registrado en el intervalo.
- **Indicadores y fórmula:** `COUNT(DISTINCT userId)` sobre `user_login_histories`, con `source = 'portal'` y `loginAt` en el período.
- **Unidad:** cuentas.
- **Frecuencia:** cierre semanal; consulta diaria.
- **Herramienta:** consulta SQL de la API local sobre la tabla derivada `logins`; vistas Resumen y Objetivos y metas del tablero.
- **Base:** 2.114 cuentas.
- **Meta inicial:** al menos 2.326 cuentas, aproximadamente +10%.
- **Decisión:** revisar acciones de captación y detectar caídas de acceso o del flujo de entrada.
- **Límite:** no es el número de sesiones, navegación efectiva ni toda la audiencia WiFi. Una cuenta no equivale necesariamente a una persona.
- **Filtros:** fecha; no cambia al seleccionar un anuncio.

### KPI 2: retención semanal de acceso

- **Pregunta:** ¿qué proporción de las cuentas de la semana anterior vuelve a registrar acceso?
- **Indicadores:** conjunto A de cuentas con acceso en la semana anterior y conjunto B en la actual.
- **Fórmula:** `100 × |A ∩ B| / |A|`.
- **Unidad:** porcentaje.
- **Frecuencia:** semanal, con ambas semanas completas.
- **Herramienta:** consulta SQL de cohortes (intersección de conjuntos) en la API local; vista Objetivos y metas del tablero.
- **Base:** 169 cuentas que regresan / 1.899 cuentas previas = 8,89942%.
- **Meta inicial:** al menos 10,90%; incremento de 2 puntos porcentuales.
- **Decisión:** investigar recurrencia y evaluar cambios en el acceso al portal.
- **Límite:** no representa retención de todas las conexiones WiFi. Si A está vacío no es calculable. Las cohortes que atraviesan cambios de instrumentación deben interpretarse con cautela.
- **Filtros:** fecha; no cambia al seleccionar un anuncio. En intervalos personalizados mide retorno entre períodos de igual duración, no una retención semanal estándar.

## Objetivo 2: ampliar el alcance y mejorar la respuesta publicitaria

Aumentar 10% el alcance identificado y mejorar 15% relativo el CTR al 27/12/2026, manteniendo definiciones y población. Responsable propuesto: marketing comercial, sujeto a confirmación organizacional.

### KPI 3: alcance publicitario identificado

- **Pregunta:** ¿a cuántas cuentas distintas llegan los anuncios?
- **Descripción:** cuentas con al menos una visualización publicitaria del portal.
- **Indicadores y fórmula:** `COUNT(DISTINCT userId)` sobre `indicators`, con `actionType='view'`, `platform='portal'`, anuncio válido y fecha en el intervalo.
- **Unidad:** cuentas identificadas.
- **Frecuencia:** cierre semanal; consulta diaria.
- **Herramienta:** consulta SQL de la API local sobre la tabla derivada `events` (view); vista Publicidad del tablero.
- **Base:** 2.101 cuentas.
- **Meta inicial:** al menos 2.312 cuentas, aproximadamente +10%.
- **Decisión:** distinguir crecimiento de la audiencia expuesta de una mayor repetición sobre las mismas cuentas.
- **Límite:** excluye userId nulo. En las cuatro semanas comparables, el 31,70% de las impresiones del portal carece de cuenta asociada. No sumar alcance diario ni alcance de diferentes anuncios.
- **Filtros:** fecha y anuncio; la meta global se evalúa con todos los anuncios.

### KPI 4: CTR del portal

- **Pregunta:** ¿qué respuesta registrada generan las impresiones de los anuncios?
- **Indicadores:** número de eventos click y número de eventos view con iguales filtros.
- **Fórmula:** `100 × COUNT(click) / COUNT(view)`.
- **Unidad:** porcentaje.
- **Frecuencia:** cierre semanal y desglose por creativo.
- **Herramienta:** consulta SQL de clics e impresiones en la API local; vista Publicidad, con ranking y tabla por creativo.
- **Base:** 227 clics / 82.056 impresiones × 100 = 0,27664%.
- **Meta inicial:** al menos 0,31814%; mejora relativa de 15%.
- **Decisión:** comparar creativos y revisar contenido, rotación y llamadas a la acción.
- **Límite:** con cero impresiones no es calculable. No mide compras ni ingresos. Una view anterior del mismo usuario/anuncio no prueba causalidad ni una relación uno a uno entre cada impresión y clic. No comparar con el historial anterior al cambio del 25/09.
- **Filtros:** fecha y anuncio; incluye impresiones anónimas. La meta global se evalúa con todos los anuncios.

## Objetivo 3: ampliar y fidelizar la audiencia WiFi a bordo, y convertirla en audiencia del portal

Los objetivos 1 y 2 miden el portal. El WiFi de los coches alcanza a una audiencia unas seis veces mayor: en la semana base, 13.215 usuarios se conectaron a bordo y 2.114 cuentas accedieron al portal. Este objetivo mide esa audiencia y cuánto de ella llega al portal, donde están los anuncios.

Aumentar 10% los usuarios WiFi semanales, mejorar 2 puntos porcentuales la retención WiFi y llevar la penetración del portal del 16% al 20% al 27/12/2026. Responsable propuesto: producto / operaciones, sujeto a confirmación organizacional.

Fuente común: `radacct` (sesiones RADIUS de los routers a bordo). Las marcas de tiempo están en UTC y se convierten a Córdoba. El registro de sesiones cambia el 24–25/09/2026 (las sesiones diarias se quintuplican y el consumo medio cae de unos 100 a 30 MB), por lo que las comparaciones comienzan en el tramo estable desde el 25/09. Herramienta: consultas SQL de la API local sobre la tabla derivada `wifi_sessions` y vista "Audiencia a bordo" del dashboard.

### KPI 5: usuarios WiFi semanales

- **Pregunta:** ¿cuántos pasajeros distintos usan el WiFi a bordo?
- **Descripción:** usuarios RADIUS distintos con al menos una sesión iniciada en el período.
- **Indicadores y fórmula:** `COUNT(DISTINCT username)` sobre `radacct`, con `acctstarttime` en el período.
- **Unidad:** usuarios.
- **Frecuencia:** cierre semanal; consulta diaria.
- **Herramienta:** consulta SQL de la API local sobre la tabla derivada `wifi_sessions`; vista Audiencia a bordo del tablero.
- **Base:** 13.215 usuarios (76.463 sesiones, 2.228 GB).
- **Meta inicial:** al menos 14.537 usuarios, aproximadamente +10%.
- **Decisión:** dimensionar la audiencia real a bordo; priorizar líneas, horarios y paradas para la pauta y para la captación hacia el portal.
- **Límite:** un usuario WiFi no equivale necesariamente a una persona ni a una cuenta del portal. Depende de la flota con router operativo.
- **Filtros:** fecha; no cambia al seleccionar un anuncio.

### KPI 6: retención WiFi semanal

- **Pregunta:** ¿qué proporción de los pasajeros conectados la semana anterior vuelve a conectarse?
- **Indicadores:** conjunto A de usuarios WiFi en la semana anterior y conjunto B en la actual.
- **Fórmula:** `100 × |A ∩ B| / |A|`.
- **Unidad:** porcentaje.
- **Frecuencia:** semanal, con ambas semanas completas.
- **Herramienta:** consulta SQL de cohortes sobre `wifi_sessions` en la API local; vista Audiencia a bordo del tablero.
- **Base:** 8.266 usuarios que vuelven / 11.887 usuarios previos = 69,54%.
- **Meta inicial:** al menos 71,54%; incremento de 2 puntos porcentuales.
- **Decisión:** distinguir crecimiento por nuevos usuarios de crecimiento por hábito; detectar líneas o franjas con abandono.
- **Límite:** combina hábito de viaje y de conexión; una caída puede deberse a cambios de recorrido o de flota. No es calculable si el período anterior atraviesa el cambio de registro del 24–25/09.
- **Filtros:** fecha; no cambia al seleccionar un anuncio.

### KPI 7: penetración del portal

- **Pregunta:** ¿cuánto de la audiencia a bordo se convierte en audiencia del portal?
- **Indicadores:** cuentas con acceso al portal (KPI 1) y usuarios WiFi (KPI 5) del mismo período.
- **Fórmula:** `100 × cuentas con acceso al portal / usuarios WiFi`.
- **Unidad:** porcentaje.
- **Frecuencia:** cierre semanal.
- **Herramienta:** cociente de los KPI 1 y 5 calculado por la API local; vistas Objetivos y metas y Audiencia a bordo del tablero.
- **Base:** 2.114 / 13.215 = 16,00%.
- **Meta inicial:** al menos 20,00%.
- **Decisión:** evaluar acciones que lleven a los pasajeros conectados al portal (pantalla de bienvenida, verificación, beneficios), que es donde se exhibe la publicidad.
- **Límite:** compara totales de dos sistemas de identidad distintos (RADIUS y cuentas del portal) que no comparten un identificador completo. No es una conversión persona a persona.
- **Filtros:** fecha; no cambia al seleccionar un anuncio.

### Indicadores de apoyo (no KPI)

La vista "Audiencia a bordo" agrega indicadores descriptivos que explican los KPI 5 a 7, sin metas propias:

- Sesiones por día de la semana y hora (planificación de pauta y capacidad).
- Paradas de subida y bajada (`radacct_locations`; alrededor del 71% de las sesiones tiene parada).
- Usuarios por línea, atribuidos por router → coche → línea vigente según `vehicle_line_history` (alrededor del 68% de las sesiones).
- Usuarios nuevos y recurrentes, y frecuencia de uso (días con conexión por usuario).
- Duración y consumo por sesión, causas de cierre y avisos por límite de tiempo o consumo.
- Usuarios con verificación pendiente (estado al corte del dump).
- Género y edad de las cuentas vinculadas por email. Es una muestra (13% de los usuarios WiFi de la semana base), no el total.

## Interpretación de metas y variaciones

Los cambios de volumen se expresan como porcentajes relativos. Los cambios de retención y CTR se expresan en puntos porcentuales. Los estados de meta se evalúan solo sobre una semana completa. Un intervalo extendido o parcial conserva sus datos observados y se marca sin evaluación de meta semanal.

La aplicación no presenta una predicción: compara resultados observados y metas propuestas. Para incorporar pronósticos, primero debe ampliarse el historial comparable y evaluarse un método de referencia contra semanas posteriores.
