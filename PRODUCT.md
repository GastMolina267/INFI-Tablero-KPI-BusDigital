# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Usuario primario: el tribunal de Informática Industrial (Ingeniería Informática, UBP; Lic. Gustavo A. Funes) en la defensa del Trabajo Práctico Final «Tablero de Control y KPI». El criterio de evaluación pide completar la consigna en tiempo y forma y un nivel de contenidos y expresión de **consultor corporativo**.

El equipo presentador (Facundo Gómez Geneiro y Gastón Tomás Molina) opera la presentación, pero no es la audiencia de diseño.

## Product Purpose

Presentación HTML interactiva (`docs/presentacion/`) que defiende el tablero estratégico de KPI de BusDigital: un sistema web construido sobre el dump real del 27/10/2026 que mide tres objetivos estratégicos de marketing digital con siete KPI, desde el WiFi a bordo de los colectivos hasta el clic en los anuncios del portal.

Éxito: el tribunal entiende el sector elegido, la pregunta de negocio, la diferencia entre indicador y KPI, los tres objetivos con sus siete KPI y sus fichas (descripción, indicadores, unidad, frecuencia y herramienta), cómo se miden, qué límites tienen los datos y qué recomendaciones se desprenden; ve el sistema funcionando y puede puntuar al cierre.

## Positioning

No es un deck genérico de KPI. Cuenta «el embudo a bordo»: la audiencia real de los colectivos de Córdoba (13.215 usuarios WiFi en la semana base) y cuánto de ella llega al portal y responde a la publicidad, sobre el mapa y las paradas reales del dump. Nadie más tiene esos datos, ese recorrido ni esas cifras verificadas.

## Operating Context

- Defensa presencial o proyectada, 15 minutos por defecto (cronómetro configurable con `?min=`).
- Ritual inicial con 4 maniobras interactivas (el tribunal participa con el mouse; Enter completa cualquier maniobra en automático), terminal con 12 láminas de navegación libre, demo en vivo del tablero y cierre con la nota del tribunal.
- La demo usa el tablero real (`npm run dev`, http://127.0.0.1:8080). Respaldo: capturas en `output/screenshots/` e informe autónomo en `output/`.

## Capabilities and Constraints

- Superficie única: `docs/presentacion/` (HTML/CSS/JS estático, sin build). Debe abrir sin conexión: sin fuentes ni librerías remotas; reutiliza Inter, Chart.js, `brand-symbol.png` y `basemap.json` locales.
- Arquitectura heredada de las presentaciones de PEF: `index.html` (escena y capas), `contenido.js` (láminas), `datos.js` (generado), `app.js` (motor), `styles.css`.
- Cifras atadas (semana base 19–25/10/2026, Córdoba UTC−3): acceso 2.114 cuentas; retención 169/1.899 = 8,89942 %; alcance 2.101 cuentas; CTR 227/82.056 = 0,27664 %; usuarios WiFi 13.215 (76.463 sesiones, 2.228 GB); retención WiFi 8.266/11.887 = 69,54 %; penetración 2.114/13.215 = 16,00 %. Metas: ≥2.326; ≥10,90 %; ≥2.312; ≥0,31814 %; ≥14.537; ≥71,54 %; ≥20,00 %. No se redondean para lucir ni se inventan.
- Los porcentajes de tasas se comparan en puntos porcentuales. La penetración compara dos sistemas de identidad: no es conversión persona a persona.
- Fuera de alcance: rediseñar el tablero o cambiar sus cálculos.

## Brand Commitments

- Producto: BusDigital · Tablero estratégico de KPI. Sector de la consigna: Marketing Digital.
- Institución y materia: Universidad Blas Pascal, Ingeniería Informática, Informática Industrial, Trabajo Práctico Final, 2026.
- Equipo (firmas obligatorias): Facundo Gómez Geneiro y Gastón Tomás Molina.
- Voz: consultor corporativo; español rioplatense formal, preciso y autocrítico. No marketing de startup.

## Evidence on Hand

- Consigna: `TP-FInal-KPI.pdf`. Requerimientos: `docs/REQUERIMIENTOS.md`. Anexo de KPI: `docs/KPI.md`. Verificación: `docs/VERIFICACION.md`.
- Datos: `PRD_BUSDIGITAL_2026-10-27.dump` → `.data/dashboard.sqlite`; `analysis/*.json`; mapa `web/assets/basemap.json`; paradas `maqueta/stops.json`.
- Sistema: `web/`, `server.py`, `dashboard_service.py`, `scripts/`, `tests/`.
- No hay ventas, ingresos, ROI, campañas ni canjes en el dump. Está prohibido inventarlos, igual que testimonios o clientes.

## Product Principles

1. El tribunal es el usuario: cada pantalla se entiende en segundos y responde a un punto de la consigna.
2. Los números son evidencia: cada lámina cita su fuente y ninguna cifra se altera.
3. Cada KPI responde una pregunta de negocio; la metáfora nunca tapa la definición formal.
4. La autocrítica se muestra: límites de los datos, cobertura parcial y metas como propuestas.
5. La demo es infalible: Enter, saltar y respaldos sin conexión siempre disponibles.

## Accessibility & Inclusion

Ruta con `prefers-reduced-motion` y botón para forzar animaciones; navegación completa por teclado; contraste legible en proyector.
