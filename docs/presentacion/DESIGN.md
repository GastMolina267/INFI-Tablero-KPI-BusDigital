---
name: El embudo a bordo
description: Presentación interactiva del TP Final de Informática Industrial (BusDigital · Tablero estratégico de KPI)
colors:
  night: "#0c1422"
  night-panel: "#131e2f"
  night-line: "#243449"
  night-ink: "#ebf1f8"
  night-ink-muted: "#aab9ca"
  route-amber: "#edc574"
  data-blue: "#48acf5"
  stop-green: "#7bd8b0"
  alert-coral: "#f69e98"
  flap-black: "#0a0d12"
  flap-cell: "#171b22"
  flap-amber: "#f3c64f"
  paper: "#ffffff"
  page: "#f5f7fa"
  ink: "#172a3a"
  ink-muted: "#5e6e7e"
  rule: "#e3e9ef"
  rule-strong: "#cdd6e0"
  line-encuadre: "#8197ac"
  line-o1: "#1689dc"
  line-o2: "#c0602a"
  line-o3: "#15815c"
  line-medicion: "#7a5bc4"
  line-cierre: "#98680b"
  ticket-paper: "#f6f1e4"
  ticket-ink: "#2a2a2a"
  ticket-ink-muted: "#6d6455"
  ticket-rule: "#b9b1a0"
  shadow: "rgba(0, 0, 0, 0.5)"
  validator-body: "#141a23"
  validator-key: "#232b37"
  flap-line: "#262c36"
  flap-muted: "#8a93a3"
  limit-soft: "#fff8e9"
typography:
  display:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "clamp(3.5rem, 8vw, 6rem)"
    fontWeight: 750
    lineHeight: 0.95
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "2em"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1em"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "clamp(13px, min(1.22vw, 2.15vh), 23px)"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "'tnum' 1, 'cv11' 1"
  figure:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "2.5em"
    fontWeight: 750
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  flap:
    fontFamily: "ui-monospace, 'Cascadia Mono', Consolas, monospace"
    fontSize: "1.15rem"
    fontWeight: 700
  ui:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
  ui-small:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
  ui-large:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
rounded:
  hair: "3px"
  tag: "4px"
  control: "8px"
  button: "10px"
  panel: "12px"
  sheet: "14px"
  inner: "0.5em"
  key: "0.55em"
  chip: "0.6em"
  card: "0.7em"
  pill: "999px"
spacing:
  sheet-x: "1.8em"
  sheet-y: "1.1em"
  gap: "0.9em"
components:
  button-go:
    backgroundColor: "{colors.route-amber}"
    textColor: "{colors.night}"
    rounded: "10px"
    height: "44px"
    padding: "0 18px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.night-ink}"
    rounded: "10px"
    height: "44px"
  nav-next:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "0.5em"
    height: "2.5em"
  kpi-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "0.75em 1em"
  flap-cell:
    backgroundColor: "{colors.flap-cell}"
    textColor: "{colors.flap-amber}"
    rounded: "3px"
  validator-key:
    backgroundColor: "#232b37"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.key}"
    height: "2.6em"
  ticket:
    backgroundColor: "{colors.ticket-paper}"
    textColor: "#2a2a2a"
    rounded: "0.3em 0.9em 0.9em 0.3em"
---

# Design System: El embudo a bordo

## Overview

**Creative North Star: "El viaje en colectivo por la Córdoba real"**

La defensa es un recorrido de la línea 40 sobre el mapa real de Córdoba, de noche, y el tablero de partidas de la Terminal es el tablero de control. Hay dos mundos con una sola paleta. La **escena** es un mapa de navegación nocturno donde la ruta ámbar es la protagonista y los datos aparecen en azul y verde. Las **láminas** son hojas claras de informe ejecutivo, con los mismos tokens claros que el tablero web del proyecto, para que presentación y sistema se lean como un mismo producto.

La metáfora nunca tapa la definición formal. Cada objeto de la escena representa una fuente real: el router es `radacct`, el portal es `user_login_histories` y los carteles son los 3 creativos de `indicators`. Cada lámina cita su evidencia al pie. La densidad es de consultor: pocas cifras grandes, cada una con su fórmula y su límite.

**Key Characteristics:**
- Escena 3D real (Three.js r149 local): calles OSM como líneas de luz, recorrido de la línea 40 como tubo que se enciende, paradas como columnas de altura ∝ √sesiones, colectivo modelado con router y faros, y cámara de persecución con inercia.
- Tablero split-flap ámbar sobre negro como bisagra entre la metáfora y la consigna.
- Láminas claras con un color por objetivo (línea de transporte) y tipografía en `em` que escala con la pantalla.
- Cifras con números tabulares y separador de miles es-AR, nunca redondeadas para lucir.
- Un solo momento focal en movimiento (el embudo de las maniobras 2 a 4) y un cierre memorable: amanecer, torres del embudo proporcionales y «GRACIAS» formado por los 264 puntos-pasajero como cartel de LED. Toda la ruta funciona sin animaciones y la secuencia final se adelanta con Enter.

## Colors

Mapa nocturno con un acento ámbar de ruta; hojas claras con seis colores de línea, uno por objetivo.

### Primary
- **Ámbar de ruta** (#edc574): el recorrido hecho, el colectivo, el botón principal y el paso activo del recorrido superior. Marca lo que avanza.
- **Ámbar de pantalla** (#f3c64f): dígitos del tablero de partidas, del validador y de los andenes. Es el mismo ámbar llevado al lenguaje de las pantallas LED.

### Secondary
- **Azul de dato** (#48acf5): todo lo que es un dato medido en la escena (router, ondas WiFi, puntos-pasajero).
- **Verde de parada** (#7bd8b0): paradas reales y clics; en el tablero, el estado «EMBARCANDO».

### Tertiary
- **Coral de alerta** (#f69e98): el corte de registro del 24–25/09 y la Terminal.

### Neutral
- **Noche** (#0c1422) y **Panel nocturno** (#131e2f): fondos de la escena y de sus paneles.
- **Tinta nocturna** (#ebf1f8) y **Tinta nocturna tenue** (#aab9ca): textos sobre la escena.
- **Página** (#f5f7fa), **Papel** (#ffffff), **Tinta** (#172a3a), **Tinta tenue** (#5e6e7e), **Regla** (#e3e9ef): las láminas.
- **Papel de boleto** (#f6f1e4): el boleto de la ficha (P08) y el del cierre.

### Named Rules
**La regla de la línea.** Cada lámina toma el color de su objetivo (`--lc`): Encuadre #8197ac, Objetivo 1 #1689dc, Objetivo 2 #c0602a, Objetivo 3 #15815c, Medición #7a5bc4, Cierre #98680b. El color de línea marca pertenencia (insignia, marcadores, barras), nunca texto de párrafo.

**La regla del límite.** Toda limitación de los datos va en un recuadro ámbar suave (#fff8e9 con texto #5a4108). La autocrítica se ve, no se esconde.

## Typography

**Display Font:** Inter local (`inter-latin.woff2`), con system-ui como respaldo
**Body Font:** Inter
**Label/Mono Font:** ui-monospace / Cascadia Mono / Consolas (del sistema)

**Character:** Inter de trabajo con cifras tabulares, la misma del tablero web. La monoespaciada se reserva para lo que en el mundo real es una pantalla o un código: tablero de partidas, consola, validador, fórmulas SQL y nombres de archivo de evidencia.

### Hierarchy
- **Display** (750, clamp(3.5rem, 8vw, 6rem), 0.95): solo el título de la portada.
- **Headline** (700, 2em, 1.08): título de cada lámina.
- **Figure** (750, 2.5em, 1.05, −0.03em): la cifra principal de cada KPI.
- **Title** (700, 1em): subtítulos dentro de la lámina y nombres de KPI.
- **Body** (400, clamp(13px, min(1.22vw, 2.15vh), 23px), 1.4): el cuerpo de la lámina; todo lo interno se mide en `em` a partir de este valor.
- **Label** (600–700, 0.72–0.8em): fuentes, fórmulas y pies.

### Named Rules
**La regla del lado menor.** El tamaño base de la lámina depende del menor entre ancho y alto de la pantalla, así una lámina entra sin desplazamiento en 16:9 y en 5:4.

**La regla del número honesto.** Cifras con `tnum`, miles con punto y decimales con coma; los porcentajes llevan espacio duro antes del «%». Las tasas se comparan en puntos porcentuales.

## Layout

Escena a sangre con capas fijas: barra de recorrido arriba (56 px), panel de maniobra a la derecha (≤ 460 px), consola abajo a la izquierda. Las láminas ocupan una hoja de hasta 1500 px de ancho con encabezado, cuerpo flexible y pie (evidencia, contador y navegación). El cuerpo nunca se desplaza: el diseño se valida midiendo desbordes en 1366×768, 1920×1080 y 1280×1024. Por debajo de 1024 px de ancho aparece un aviso, porque la superficie es para proyector.

## Elevation & Depth

La profundidad de la escena es real: una cámara en perspectiva con niebla exponencial (densidad ∝ 1/distancia) sobre el plano del mapa, luz hemisférica de noche y una luz propia sobre el colectivo para que el ámbar se lea en el proyector. El cierre interpola el cielo de noche (#060b14) al amanecer (#c9825c). La interfaz encima es plana: paneles sólidos con una sola sombra amplia y neutra, sin borde fino que la acompañe; detrás de las láminas la escena se desenfoca y oscurece.

### Shadow Vocabulary
- **Flotante** (`box-shadow: 0 30px 80px rgba(0, 0, 0, 0.5)`): hojas de lámina, tablero de partidas y paneles del cierre.
- **Panel** (`box-shadow: 0 18px 50px rgba(0, 0, 0, 0.4)`): panel de maniobra.
- **Papel** (`box-shadow: 0 14px 34px rgba(0, 0, 0, 0.16)`): boletos sobre fondo claro.

## Shapes

Esquinas suaves y constantes: 14 px en las hojas, 0.7em en las tarjetas, 0.55em en las teclas, píldora solo en controles chicos (pasos y leyenda). La geometría viene del mundo del transporte: líneas gruesas con extremo redondeado, estaciones como círculos con borde del color de la línea, andenes como barras verticales y el boleto con muescas laterales y perforación.

## Components

### Buttons
- **Shape:** 10 px en la escena, 0.5em en el pie de lámina.
- **Primary (go):** ámbar de ruta con texto noche; muestra su tecla (`<kbd>`).
- **Ghost:** transparente con borde de panel; texto en tinta nocturna.
- **Siguiente (lámina):** tinta sobre papel invertido, con chevron SVG.
- **Focus:** anillo ámbar de 3 px (azul sobre las hojas claras).

### Tablero de partidas (componente firma)
Filas `ANDÉN · DESTINO · LÍNEA · ESTADO`; cada carácter en una celda split-flap (#171b22 con línea media) que gira antes de asentarse. Estados: A HORARIO, EMBARCANDO (verde, late) y PARTIÓ (gris). Al elegir una fila, la cámara entra al andén del mismo número antes de abrir la lámina.

### Tarjeta KPI
Nombre en el color de la línea, cifra en Figure, fórmula en monoespaciada y barra base → meta con marcador de meta en tinta.

### Escena 3D (componente firma)
Colectivo modelado con carrocería extruida y biselada, ventanillas con luz interior, ruedas que giran según la distancia, inclinación en curvas, router con LED y antena, faros con haz y luz propia; escala ×32 respecto del mapa para leerse a distancia. Ondas WiFi como anillos que se expanden y arcos de datos con paquetes desde las paradas cercanas. Portal: un celular de pie con pantalla y una puerta que se abre sobre su bisagra. Carteles 3D con textura dibujada en canvas (id, nombre, barra y CTR). Terminal con 12 andenes numerados que se encienden. La selección es por rayos (colectivo, pasajeros, portal, carteles y paradas) y al pasar el mouse sobre una parada se ve su dirección real y sus sesiones.

### Validador y boleto
Validador oscuro con cabecera ámbar, pantalla split-flap y teclado 5 × 2. El boleto en papel #f6f1e4 sale por la ranura, se perfora y lleva el recorrido, la nota, el embudo en barras proporcionales y las firmas.

## Do's and Don'ts

### Do:
- **Do** atar cada cifra a `datos.js`, generado por `scripts/generar_presentacion.py`, que verifica contra las cifras atadas.
- **Do** citar la evidencia al pie de cada lámina y declarar el límite de cada KPI en el recuadro ámbar.
- **Do** usar el color de línea del objetivo para todo lo que pertenece a ese objetivo.
- **Do** mantener 1 punto-pasajero = 50 usuarios y decirlo en pantalla.
- **Do** respetar `prefers-reduced-motion`: todo el recorrido funciona sin animación.

### Don't:
- **Don't** poner un rótulo sobre un título; el código de parada va en la insignia de color.
- **Don't** usar franjas laterales de color en tarjetas o filas; la selección se marca con un tinte de fondo y el borde del color de línea.
- **Don't** usar flechas o emojis Unicode como íconos; los íconos son SVG de trazo 1.8.
- **Don't** inventar ventas, ingresos, ROI ni campañas: el dump no los tiene.
- **Don't** presentar la penetración como conversión persona a persona.
