/* ==========================================================================
   Guion hablado de «El embudo a bordo», momento por momento.
   Cada bloque (portada, maniobras m0–m3, paradas p0–p11, destino) tiene:
     momentos: [{ quien, cuando, seg, decir, hacer?, evento? }]
       quien  'G' (Gastón), 'F' (Facundo) o 'GF' (los dos)
       cuando qué está pasando en pantalla en ese momento
       seg    duración aproximada, para el ritmo (se escala con ?min=)
       decir  lo que se dice, textual
       hacer  qué tocar mientras se habla
       evento nombre del evento de la presentación que activa el momento
              (si no tiene, se activa por tiempo)
     preguntas: [[pregunta probable, respuesta corta]]
   La suma de seg de cada bloque coincide con su duración en el plan (15:00).
   Las cifras son las verificadas en docs/VERIFICACION.md (semana 19–25/10).
   ========================================================================== */
(function () {
  'use strict';

  const ORADORES = {
    G: 'Gastón',
    F: 'Facundo',
    GF: 'Gastón y Facundo'
  };

  const GUION = {
    /* ------------------------------------------------------------ Portada */
    portada: {
      momentos: [
        {
          quien: 'G', cuando: 'Portada, antes de arrancar', seg: 20,
          decir: 'Buenas tardes. Somos Gastón Molina y Facundo Gómez Geneiro. Les presentamos <i>El embudo a bordo</i>, el tablero de control estratégico que diseñamos para BusDigital. La pregunta es una sola: ¿cuánto de la audiencia que viaja conectada llega a ver la publicidad, y cuánto responde? Para contestarla, vamos a viajar en colectivo.',
          hacer: 'Al terminar la frase, <kbd>Enter</kbd> arranca el recorrido.'
        }
      ],
      preguntas: [['¿Por qué un colectivo 3D?', 'Es una metáfora del negocio: el embudo ocurre literalmente a bordo. La defensa formal está en las 12 paradas de la Terminal.']]
    },

    /* ---------------------------------------------------------- Maniobras */
    m0: {
      momentos: [
        {
          quien: 'G', cuando: 'Al entrar: el colectivo en la punta de línea', seg: 8,
          decir: 'Salimos de la punta de línea de la 40, sobre su recorrido real.',
          hacer: 'Mantener presionado «Arranque», o <kbd>Enter</kbd>.'
        },
        {
          quien: 'G', cuando: 'El colectivo arranca y suben los contadores', seg: 17, evento: 'completar',
          decir: 'Todo lo que van a ver sale del dump de producción de BusDigital del 27 de octubre: 96 tablas y más de 2,6 millones de filas validadas. No hay ningún dato inventado ni simulado. Facundo, prendé el WiFi.',
          hacer: '<kbd>Enter</kbd> pasa a la maniobra siguiente.'
        }
      ],
      preguntas: [['¿Por qué una sola semana de base?', 'Es la más reciente y completa. Las comparaciones solo valen desde el 25/09 por el cambio de registro (parada 10).']]
    },
    m1: {
      momentos: [
        {
          quien: 'F', cuando: 'Al entrar: el router apagado', seg: 7,
          decir: 'Prendo el router del techo… y el colectivo se conecta.',
          hacer: 'Clic en el router del techo, o <kbd>Enter</kbd>.'
        },
        {
          quien: 'F', cuando: 'Suben los pasajeros y los contadores', seg: 28, evento: 'completar',
          decir: 'Este es el tope del embudo. En la semana base, del 19 al 25 de octubre, se conectaron 13.215 usuarios distintos, en 76.463 sesiones. Y es una audiencia fiel: de los que se conectaron la semana anterior, volvió el 69,5 %, casi 7 de cada 10. El pico de uso es el viernes a las 13. Gastón, ¿cuántos de ellos llegan al portal?',
          hacer: '<kbd>Enter</kbd> pasa a la maniobra siguiente.'
        }
      ],
      preguntas: [['¿Cuánto dura una sesión?', 'En promedio 16,3 minutos y 29,8 MB. Hubo 3.312 usuarios nuevos en la semana.']]
    },
    m2: {
      momentos: [
        {
          quien: 'G', cuando: 'Al entrar: la puerta del portal', seg: 10,
          decir: 'Para ver la publicidad, el pasajero tiene que entrar al portal con su cuenta. Llevo a los pasajeros hasta la puerta…',
          hacer: 'Arrastrar pasajeros hasta la puerta del portal, o <kbd>Enter</kbd>.'
        },
        {
          quien: 'G', cuando: 'Entran al portal y aparecen las cifras', seg: 30, evento: 'completar',
          decir: '…y acá está el hallazgo central del trabajo. Entraron solo 2.114 cuentas: el 16 % de los usuarios WiFi. Y mientras el 69,5 % vuelve al WiFi, apenas el 8,9 % vuelve al portal. La gente vuelve al colectivo, pero no vuelve al portal, que es donde está el negocio. Una aclaración honesta: son dos sistemas de identidad distintos, así que no es una conversión persona a persona. Facundo, ¿y los anuncios?',
          hacer: '<kbd>Enter</kbd> pasa a la maniobra siguiente.'
        }
      ],
      preguntas: [['¿Por qué entra tan poca gente?', 'Los datos no dicen la causa y no la inventamos. El tablero la mide, y la recomendación 1 propone probar acciones (bienvenida, verificación, beneficios) y ver si el KPI 7 se mueve.']]
    },
    m3: {
      momentos: [
        {
          quien: 'F', cuando: 'Al entrar: los carteles del portal', seg: 7,
          decir: 'Dentro del portal están los anuncios. Toco un cartel…',
          hacer: 'Tocar un cartel, o <kbd>Enter</kbd>.'
        },
        {
          quien: 'F', cuando: 'Se encienden los carteles y los clics', seg: 23, evento: 'completar',
          decir: '…y se completa el embudo. De 13.215 conectados, 2.114 cuentas entran al portal, 2.101 ven al menos un anuncio, y hay 227 clics sobre 82.056 impresiones. Cada tramo es un KPI de nuestro tablero. Ahora bajamos en la Terminal, donde está la defensa formal.',
          hacer: '<kbd>Enter</kbd> entra a la Terminal; después <kbd>→</kbd> abre la parada 01.'
        }
      ],
      preguntas: [['¿227 son personas?', 'No, son eventos de clic. El alcance (2.101) sí cuenta cuentas distintas.']]
    },

    /* ------------------------------------------------------------ Paradas */
    p0: {
      momentos: [
        {
          quien: 'F', cuando: 'Se marcan los puntos A a E', seg: 22,
          decir: 'La consigna pide cinco cosas. A: un tablero estratégico web, en las paradas 9 y 11. B: elegir un sector con sus objetivos y KPI. C: al menos dos objetivos con dos KPI; definimos tres objetivos y siete KPI. D: la ficha de cada KPI, en la parada 8. Y E: el grupo; somos dos.',
          hacer: 'Señalar cada punto de la ruta A–E mientras se nombra.'
        },
        {
          quien: 'F', cuando: 'Se resalta el sector elegido', seg: 13,
          decir: 'Elegimos Marketing Digital, la opción 4 de 14, porque el negocio de BusDigital es su audiencia y la publicidad. Entregamos requerimientos, el anexo de KPI y el sistema funcionando.'
        }
      ],
      preguntas: [['¿Por qué no Ventas?', 'El dump no tiene ventas ni ingresos. Elegimos el sector que los datos permiten medir bien.']]
    },
    p1: {
      momentos: [
        {
          quien: 'F', cuando: 'Se escribe la pregunta de negocio', seg: 10,
          decir: 'BusDigital da WiFi gratis en los colectivos de Córdoba. Para navegar, el pasajero pasa por un portal cautivo, y ahí se exhibe la publicidad.'
        },
        {
          quien: 'F', cuando: 'El ecosistema: router, portal, anuncios, anunciante', seg: 20,
          decir: 'El ecosistema tiene cuatro piezas: el router, que genera las sesiones WiFi; el portal, donde están las cuentas; los anuncios, con sus impresiones y clics; y el anunciante, que paga la pauta. Cada pieza tiene su tabla en la base y un responsable propuesto.',
          hacer: 'Pasar el mouse por cada pieza del ecosistema.'
        },
        {
          quien: 'F', cuando: 'De dónde sale el dato y lo que el dump no tiene', seg: 20,
          decir: 'Trabajamos con el dump de producción: 2.625.008 filas en 96 tablas. Y una aclaración de consultores: no hay ventas, ingresos, ROI, campañas ni canjes, y no los inventamos. Medimos lo que hoy se puede gestionar: audiencia y respuesta. Gastón explica cómo pasamos de los datos a los KPI.'
        }
      ],
      preguntas: [['¿Quién es el anunciante?', 'En la semana base, los 3 creativos son de un mismo anunciante, «Tienda Coniferal».']]
    },
    p2: {
      momentos: [
        {
          quien: 'G', cuando: 'Las fichas sin clasificar', seg: 25,
          decir: 'Lo primero que pide la materia es distinguir. Un indicador mide cualquier cosa; un KPI mide un objetivo: responde una pregunta de negocio y tiene meta, plazo y responsable. Las sesiones por hora son un indicador: explican, pero nadie se pone una meta de sesiones a las tres de la tarde. La penetración del portal, en cambio, sí es un KPI.',
          hacer: 'Arrastrar dos o tres fichas a su bandeja; después <kbd>Enter</kbd> clasifica el resto.'
        },
        {
          quien: 'G', cuando: 'Aparecen los tres niveles y el sello SMART', seg: 25, evento: 'clasificado',
          decir: 'Lo verificamos con SMART: es específico, medible con una fórmula, alcanzable —del 16 al 20 %—, relevante porque la publicidad está en el portal, y tiene plazo: el 27 de diciembre. Y un tablero tiene tres niveles: estratégico, táctico y operativo. El nuestro es estratégico, como propone el Balanced Scorecard de Kaplan y Norton, y se apoya en vistas tácticas y operativas.'
        }
      ],
      preguntas: [['¿Qué perspectivas del BSC cubren?', 'Sobre todo clientes (audiencia y fidelidad) y procesos (llegada al portal y respuesta). La financiera no, porque no hay datos de ingresos.']]
    },
    p3: {
      momentos: [
        {
          quien: 'G', cuando: 'Se dibujan las tres líneas', seg: 20,
          decir: 'La consigna pedía dos objetivos con dos KPI; definimos tres objetivos y siete KPI, y los dibujamos como líneas de colectivo. Arriba, el objetivo 3: la audiencia a bordo. En el medio, el objetivo 1: la audiencia registrada. Abajo, el objetivo 2: la respuesta publicitaria.'
        },
        {
          quien: 'G', cuando: 'El transbordo del KPI 7', seg: 15,
          decir: 'El KPI 7, la penetración, es el transbordo: usa el KPI 1 sobre el KPI 5 y une el colectivo con el portal. Las metas son propuestas a validar con el negocio, no pronósticos. Facundo presenta los objetivos del portal.',
          hacer: '<kbd>→</kbd> a la parada 05 (o clic en una estación para saltar a su objetivo).'
        }
      ],
      preguntas: [['¿Los responsables son reales?', 'Son propuestos: el dump no tiene organigrama. Confirmarlos es parte de la semana 0.']]
    },
    p4: {
      momentos: [
        {
          quien: 'F', cuando: 'KPI 1 · cuentas con acceso', seg: 16,
          decir: 'El objetivo 1 es ampliar y fidelizar la audiencia registrada. El KPI 1 cuenta las cuentas distintas con acceso en la semana: 2.114. La meta es 2.326, un 10 % más.'
        },
        {
          quien: 'F', cuando: 'KPI 2 · retención y el diagrama', seg: 22,
          decir: 'El KPI 2 es la retención: de las 1.899 cuentas de la semana anterior, volvieron 169, un 8,9 %. La meta es sumar 2 puntos, llegar a 10,9 %. El diagrama es proporcional al tamaño real: esa intersección chiquita es el problema.',
          hacer: 'Pasar el mouse por los círculos del diagrama.'
        },
        {
          quien: 'F', cuando: 'Decisión y límite', seg: 12,
          decir: 'La decisión que habilita: revisar la captación y detectar caídas en el flujo de entrada. Y su límite: una cuenta no es una persona, ni representa a toda la audiencia WiFi.'
        }
      ],
      preguntas: [
        ['¿De dónde sale 2.326?', '2.114 × 1,10 = 2.325,4, redondeado hacia arriba.'],
        ['¿Y si la semana anterior no tiene cuentas?', 'La retención es «no calculable», nunca 0 %.']
      ]
    },
    p5: {
      momentos: [
        {
          quien: 'F', cuando: 'KPI 3 y KPI 4', seg: 16,
          decir: 'El objetivo 2 es ampliar el alcance y mejorar la respuesta. KPI 3, alcance: 2.101 cuentas vieron al menos un anuncio; la meta es 2.312. KPI 4, el CTR: 227 clics sobre 82.056 impresiones, un 0,277 %; la meta es 0,318 %, un 15 % más.'
        },
        {
          quien: 'F', cuando: 'La carrera de creativos', seg: 20,
          decir: 'Al abrirlo por creativo aparece la decisión: el 15f898e1 tiene un CTR de 0,58 % y se lleva 177 de los 227 clics. El a2219c73 tiene 0,06 %, unas nueve veces menos, aunque llega a más cuentas.',
          hacer: 'Botón «Alcance» para mostrar que el peor creativo es el que más cuentas alcanza; volver a «CTR».'
        },
        {
          quien: 'F', cuando: 'La regla de consultor', seg: 14,
          decir: 'Una regla importante: los alcances no se suman. Sumando las cuatro semanas da 7.628, pero las cuentas distintas son 6.856, porque se repiten. Gastón cierra con el objetivo que conecta todo.'
        }
      ],
      preguntas: [
        ['¿Por qué el alcance total no es la suma de los creativos?', 'Porque es la misma gente: 2.047 + 2.008 + 2.089 = 6.144, pero las cuentas distintas son 2.101.'],
        ['¿Y las impresiones sin cuenta?', 'Son el 31,7 % en 4 semanas: entran en el CTR, pero no en el alcance.']
      ]
    },
    p6: {
      momentos: [
        {
          quien: 'G', cuando: 'KPI 5, 6 y el medidor del KPI 7', seg: 28,
          decir: 'El objetivo 3 mide el tope del embudo: la audiencia a bordo, unas seis veces más grande que la del portal. KPI 5: 13.215 usuarios WiFi, con meta de 14.537. KPI 6: vuelve el 69,5 %, con meta de 71,5 %. Y el KPI 7, la penetración: solo el 16 % llega al portal, y la meta es 20 %. Ahí está la oportunidad: la audiencia ya está arriba del colectivo; falta llevarla al portal.'
        },
        {
          quien: 'G', cuando: 'Mapa de calor y líneas (apoyo)', seg: 27,
          decir: 'Abajo hay indicadores de apoyo, sin meta. El mapa de calor muestra que el uso se concentra al mediodía de los días hábiles, con pico el viernes a las 13. Y las líneas con más usuarios son la 12, la 42 y la 40. Sirven para decidir dónde y cuándo pautar.',
          hacer: 'Pasar el mouse por el mapa de calor (día, hora y sesiones) y por las líneas.'
        }
      ],
      preguntas: [['Si se cumplen justo las metas de los KPI 1 y 5, ¿la penetración llega al 20 %?', 'No: 2.326 / 14.537 sigue en 16 %. Para el 20 % con 14.537 usuarios hacen falta unas 2.908 cuentas. Es la meta más ambiciosa, y por eso es la recomendación 1.']]
    },
    p7: {
      momentos: [
        {
          quien: 'G', cuando: 'Se imprime la primera ficha', seg: 15,
          decir: 'Si se quedan con una sola lámina, que sea esta. El punto D pide, para cada KPI, descripción, indicadores, unidad, frecuencia y herramienta. Nuestras fichas tienen eso, y además pregunta, base, meta, decisión y límite.'
        },
        {
          quien: 'G', cuando: 'La ficha del CTR', seg: 40,
          decir: 'Recorramos la del CTR. Pregunta: ¿qué respuesta generan las impresiones de los anuncios? Descripción: clics sobre impresiones, con los mismos filtros. Fórmula: cien por clics sobre impresiones. Unidad: porcentaje. Frecuencia: cierre semanal, con desglose por creativo. Herramienta: una consulta SQL en la API local, que se ve en la vista Publicidad. Base: 0,277 %. Meta: 0,318 %. Decisión: comparar creativos y revisar contenido, rotación y llamados a la acción. Y su límite: no mide compras.'
        },
        {
          quien: 'G', cuando: 'Otra ficha impresa', seg: 15, evento: 'ficha',
          decir: 'Las otras seis tienen la misma estructura. Por ejemplo, la penetración: cuentas con acceso sobre usuarios WiFi, cada semana, con meta del 20 %. Facundo muestra de dónde sale cada número.',
          hacer: '<kbd>7</kbd> (o <kbd>↓</kbd>) imprime la ficha de la penetración.'
        }
      ],
      preguntas: [['¿Por qué semanal y no diaria?', 'La retención necesita semanas completas, y el día a día tiene mucho ruido (hábiles contra fin de semana). Se consulta a diario, pero la meta se evalúa por semana.']]
    },
    p8: {
      momentos: [
        {
          quien: 'F', cuando: 'El recorrido del dato: dump → lector → SQLite → API', seg: 25,
          decir: 'Así se construye cada número. Partimos del dump de PostgreSQL. Un lector propio lo recorre sin ejecutar su SQL, y en ese mismo paso convierte usuarios y emails en una clave anónima con SHA-256: ese es el candado. Con eso armamos una base SQLite de solo lectura, y una API local calcula los KPI.',
          hacer: 'Pasar el mouse por cada paso del recorrido.'
        },
        {
          quien: 'F', cuando: 'Privacidad y pruebas', seg: 20,
          decir: 'Al navegador solo llegan agregados, nunca datos personales. El tablero exporta un CSV o un informe que funciona sin servidor. Y hay 43 pruebas automáticas: si un cambio altera un KPI verificado, la prueba falla.'
        }
      ],
      preguntas: [
        ['¿Por qué no ejecutar el dump?', 'Un dump puede traer instrucciones; leer solo los datos es más seguro y no requiere instalar PostgreSQL.'],
        ['¿Por qué SQLite?', 'Es un único archivo, sin servidor, y rápido para estas consultas.']
      ]
    },
    p9: {
      momentos: [
        {
          quien: 'F', cuando: 'La línea de tiempo de los datos', seg: 26,
          decir: 'Esta es la lámina de autocrítica: un buen tablero dice qué no sabe. El portal tiene historial desde el 26 de agosto. El 24 y 25 de septiembre cambia el registro WiFi: las sesiones se quintuplican y el consumo medio cae de unos 100 a 30 MB. Por eso solo comparamos desde el 25/09. Y el último día, el 27 de octubre, está incompleto.',
          hacer: 'Pasar el mouse por los hitos de la línea de tiempo.'
        },
        {
          quien: 'F', cuando: 'La cobertura de los datos', seg: 24,
          decir: 'Además declaramos la cobertura: el 68 % de las impresiones tiene cuenta; el 68 % de las sesiones tiene línea y el 71 %, parada; y solo el 13 % de los usuarios tiene perfil: es una muestra. La zona horaria la verificamos: con el ajuste de 3 horas coinciden 29 de 29 días. Gastón lo muestra funcionando.'
        }
      ],
      preguntas: [['¿Qué son las cuentas de prueba?', 'Cuentas internas o de testeo que inflarían los KPI. Hay que acordar con el negocio cuáles excluir; por eso las cifras son preliminares en ese aspecto.']]
    },
    p10: {
      momentos: [
        {
          quien: 'G', cuando: 'Antes de abrir el tablero', seg: 10,
          decir: 'Todo lo que vieron hasta acá está funcionando. Abro el tablero sobre los datos reales, en esta computadora, sin internet.',
          hacer: 'Botón «Abrir el tablero» (se abre en otra pestaña). Si no responde: <kbd>B</kbd> abre las capturas.'
        },
        {
          quien: 'G', cuando: 'Demo · Resumen', seg: 30,
          decir: 'Cada KPI con su base, su meta y su variación. Las alertas dicen qué mirar primero: la retención y la penetración están por debajo del 85 % de su meta. Y el embudo muestra el hallazgo: de 13.215 conectados, 2.114 llegan al portal. La ficha de cada KPI está en este botón.',
          hacer: 'Tarjetas → alertas → embudo; abrir el botón ⓘ de un KPI.'
        },
        {
          quien: 'G', cuando: 'Demo · Ver como', seg: 20,
          decir: 'El mismo dato sirve a decisiones distintas. Dirección mira qué meta está más lejos; Comercial, qué creativo recibe la pauta. Cambia el énfasis, no los cálculos.',
          hacer: 'Pasar de «Dirección» a «Comercial» y volver.'
        },
        {
          quien: 'G', cuando: 'Demo · Objetivos y metas', seg: 30,
          decir: 'Cada meta se sigue semana a semana: la penetración quedó en 16 % las cuatro semanas. Y el plan de acción completa el Balanced Scorecard: objetivo, KPI, meta e iniciativa, con responsable y fecha.',
          hacer: '<kbd>2</kbd>, bajar a «Evolución semanal» y «Plan de acción»; pasar una iniciativa a «En curso».'
        },
        {
          quien: 'G', cuando: 'Demo · Publicidad', seg: 20,
          decir: 'Filtro el mejor creativo. El acceso sigue en 2.114, porque no depende del anuncio; el alcance baja a 2.047 y el CTR sube a 0,58 %. El filtro afecta solo a la publicidad.',
          hacer: '<kbd>3</kbd>, filtrar el anuncio 15f898e1 y ordenar la tabla por CTR.'
        },
        {
          quien: 'G', cuando: 'Demo · Audiencia a bordo', seg: 15,
          decir: 'Los indicadores de apoyo del objetivo 3 dicen dónde y cuándo pautar, y cada atribución declara su cobertura.',
          hacer: '<kbd>4</kbd>: mapa de paradas, mapa de calor y ranking de líneas.'
        },
        {
          quien: 'G', cuando: 'Demo · Calidad de datos', seg: 15,
          decir: 'Y sabemos qué no sabemos: el cambio de registro del 24 y 25 de septiembre y las impresiones sin cuenta.',
          hacer: '<kbd>5</kbd>: cobertura y procedencia del dump.'
        },
        {
          quien: 'G', cuando: 'Demo · Guardar informe', seg: 10,
          decir: 'Por último, el informe: un HTML autónomo con los filtros actuales, que funciona sin servidor. Facundo cierra con lo que recomendamos.',
          hacer: '«Guardar informe»; volver a la pestaña de la presentación y <kbd>→</kbd>.'
        }
      ],
      preguntas: [['¿Las metas editadas y el plan se comparten?', 'No: se guardan en el navegador de cada usuario. Compartirlos requeriría usuarios y un servidor, fuera del alcance de esta versión.']]
    },
    p11: {
      momentos: [
        {
          quien: 'F', cuando: 'Las cinco recomendaciones', seg: 38,
          decir: 'Como consultores, cerramos con cinco recomendaciones, cada una atada a un KPI. Uno: llevar al portal a la audiencia que ya viaja conectada, para pasar la penetración del 16 al 20 %. Dos: fidelizar el portal, no solo el WiFi: vuelve el 69,5 % al colectivo y el 8,9 % al portal. Tres: pasar la pauta al creativo que mejor responde y probar variantes A/B. Cuatro: pautar donde está la audiencia, al mediodía hábil y en las líneas 12, 42 y 40. Y cinco: gobierno del dato, acordar las cuentas de prueba y los responsables.'
        },
        {
          quien: 'F', cuando: 'La hoja de ruta', seg: 22,
          decir: 'La hoja de ruta tiene una semana 0 de acuerdos, del 26 de octubre al 1 de noviembre, y ocho semanas de seguimiento en el tablero, hasta el 27 de diciembre, cuando se evalúa cada meta. Recién con más historial tendría sentido pronosticar.',
          hacer: '<kbd>→</kbd> va al destino (cierre).'
        }
      ],
      preguntas: [['¿Por qué no pronostican?', 'Hay pocas semanas comparables (desde el 25/09). Un pronóstico con tan poco historial no sería confiable.']]
    },

    /* ------------------------------------------------------------ Destino */
    destino: {
      momentos: [
        {
          quien: 'G', cuando: 'El colectivo viaja al destino', seg: 10,
          decir: 'Llegamos al destino. Este es el embudo completo en torres: 13.215 conectados, 2.114 en el portal, 2.101 que ven anuncios y 227 clics.',
          hacer: '<kbd>Enter</kbd> o clic adelanta el viaje si hace falta.'
        },
        {
          quien: 'F', cuando: 'Las torres del embudo, de día', seg: 12, evento: 'llegada',
          decir: 'La audiencia ya está a bordo. El tablero mide cuánto de ella llega a la publicidad, y dice qué decisión tomar en cada tramo.'
        },
        {
          quien: 'G', cuando: 'El validador', seg: 10,
          decir: 'Los invitamos a marcar la nota en el validador y a picar el boleto.',
          hacer: 'Nota con <kbd>1</kbd>–<kbd>9</kbd> (<kbd>0</kbd> = 10) y <kbd>Enter</kbd> pica el boleto.'
        },
        {
          quien: 'GF', cuando: 'Sale el boleto picado', seg: 8, evento: 'boleto',
          decir: 'Muchas gracias. ¿Preguntas?',
          hacer: '<kbd>R</kbd> vuelve a la Terminal para responder con la parada que corresponda.'
        }
      ],
      preguntas: []
    }
  };

  window.INFI_GUION = { GUION, ORADORES };
})();
