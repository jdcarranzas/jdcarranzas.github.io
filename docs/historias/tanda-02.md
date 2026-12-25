# Tanda 02 · Las otras cinco fichas

**Estado:** WEB-05 a WEB-10 y WEB-06b terminadas (2026-12-24). Falta cerrarla: revisar el resultado y ajustar la tanda 03.

**Objetivo de la tanda:** al cerrarla, los seis proyectos tienen su ficha publicada y las cards del Home enlazan todas.

Orden: WEB-05 → WEB-06 → WEB-07 → WEB-08 → WEB-09 → WEB-06b → WEB-10. Las piezas compartidas nacen en WEB-05 y WEB-06; de ahí en adelante se reutilizan.

## Criterios comunes a las seis historias

Se suman a los [criterios móviles](README.md#criterios-móviles-de-toda-página).

- [ ] Usa la plantilla de WEB-04 sin copiarla. Si la ficha necesita algo distinto, la plantilla gana una opción.
- [ ] Los datos están en `src/data/<slug>.json`, con repo, commit y fecha de medición. Los textos salen del tablero, sin reescribirlos.
- [ ] Las notas de límites del tablero se conservan: qué es ilustrativo, qué se grabó una sola vez, qué se tradujo.
- [ ] Lo que se mueve solo tiene un botón de pausa, se detiene fuera de la pantalla y no corre a la vez que otro juguete de la página.
- [ ] Sin JavaScript se lee completa, con el estado final de cada juguete.
- [ ] Al fusionar, el proyecto sale de `draft`: su card enlaza y entra al sorteo de "Keep looking around".
- [ ] Juan aprueba la captura móvil del juguete antes de fusionar, porque el lienzo no la dibuja.

## Decisiones

| # | Decisión | Estado |
|---|---|---|
| D12 | **Enlace al repo:** lo llevan Keycloak, Siembra Futuro, Journey Analytics y AI News Agent, que son públicos. IncidentOps no todavía: su `main` sigue en la versión de la entrega del curso. La tesis tampoco: su repo no tiene README | se aplica salvo que Juan diga otra cosa |
| D13 | **Teclado de los sliders:** manda la regla de `../CLAUDE.md`, una flecha es un valor válido. En el tablero de Siembra Futuro la flecha avanza 15 días; en el sitio, uno, y Re Pág y Av Pág avanzan un año | propuesta técnica |

---

## WEB-05 · Keycloak, y las piezas que comparten las fichas

**Como** colega técnico, **quiero** reproducir una falla real y ver cómo reaccionó el sistema, **para** creer en sus alertas.

**Ruta:** `/projects/keycloak-e2e` · **Tablero:** `KeycloakE2E`

**Criterios de aceptación**

*Slider común del sitio*
- [x] Un solo componente, con la regla de `../CLAUDE.md`: al arrastrar sigue al dedo sin saltos y al soltar se acomoda en el valor válido más
      cercano en 180 ms, con salida cúbica. Los botones que cambian el valor usan la misma transición.
- [x] Teclado: flechas, Re Pág, Av Pág, Inicio y Fin. `aria-valuetext` dice el valor válido, no el decimal.
- [x] Con `prefers-reduced-motion` salta directo al valor.
- [x] Tests del acomodo, del teclado y de los límites, sin navegador.
- [x] En el teléfono, arrastrar el slider no desplaza la página y desplazar la página no mueve el slider.

*Mosaicos comunes*
- [x] Pipeline, distribución de duraciones, stack, gates y contrato, como componentes que solo reciben datos. La tesis no los usa, así que
      nacen aquí.
- [x] Las barras del pipeline dicen que incluyen la espera del runner. Un valor atípico que no se dibuja se menciona (aquí, 37:46).

*Juguete "Break it"*
- [x] Tres corridas grabadas: réplica, base de datos y saturación, a 30×. La de réplica va a 4× durante los primeros 8 segundos de la falla.
- [x] `recover` salta al momento en que se quitó la falla. El slider recorre la grabación en pasos de 15 s.
- [x] Un test compara estas cifras con los datos:

      | Corrida | Primera alerta | Se quita la falla | Recuperado |
      |

**Notas (2026-12-24):**

- **Publicada:** Juan aprobó §02 y §06; la ficha va con `draft: false`. Falta que apruebe la captura móvil del juguete en el PR.
- **Lienzo:** versión `1798091361-7def`; al empezar se comprobó que era la vigente.
- **Slider:** el control mide 28 px de alto, como pide la regla, y su zona táctil 44 px. `lib/slider.ts` tiene el comportamiento y `Slider.astro`,
  el aspecto. *recover*, *replay* y el cambio de falla usan la misma transición antes de reproducir.
- **Dedo:** arrastrar y desplazar se probaron con gestos reales en Chromium. En WebKit solo se comprobó la regla de CSS.
- **Dibujo:** es SVG y HTML, no canvas, para que se vea sin JavaScript. En angosto, los rótulos de las curvas ocupan dos filas.
- **Piezas para las fichas siguientes:** `Controls`, `Slider`, `Pipeline`, `Durations`, `Stack`, `Gates`, `Contract` y `Table`. La tesis ya usa
  `Controls` y `Stack`.

---|---|---|---|
      | Réplica | 94 s | 180 s | 187 s |
      | Base de datos | 92 s | 300 s | 307 s |
      | Saturación | 190 s | 360 s | 362 s |

- [ ] En réplica, la gráfica muestra cada login en escala logarítmica: exactamente 6 pasan de 250 ms y ninguno falla.
- [ ] En saturación, la línea "vista por Keycloak" se queda en 0. Es la idea central y el texto la explica.
- [ ] La página dice que es una reproducción, una corrida por falla y en una sola máquina, y que los puntos en movimiento son ilustrativos.

*Móvil*
- [ ] Orden: botones de falla, relato, curvas, slider, lecturas y topología. Las curvas y el slider caben juntos en una pantalla de 844 px.
- [ ] Las tablas de fallas y de liveness frente a readiness pasan a bloques, uno por fila.

**Fuera de alcance:** datos nuevos de Grafana. **Depende de:** WEB-04 y la lectura de Juan de §02 y §06.
**Aviso:** los tiempos por login vienen dentro del tablero, pero su `logins.csv` no está versionado en `keycloak-e2e`. Conviene subirlo allá para
que la cifra se pueda rastrear; no frena esta historia.

---

## WEB-06 · Siembra Futuro: el mapa del sistema

**Como** curioso, **quiero** mandar una petición por el sistema y dañar una pieza, **para** entender por qué está construido así.

**Ruta:** `/projects/siembra-futuro` · **Tablero:** `SiembraFuturo` (todo menos evals y reglas por edad)

**Criterios de aceptación**

*Mapa, componente de tres fichas*
- [x] Recibe piezas, recorridos, fallas y razones como datos. No contiene nada propio de Siembra Futuro.
- [x] Un punto recorre las piezas en el orden del código, a velocidad constante. Al entrar en una, esa pieza se enciende.
- [x] Mientras nadie lo toca, rota por los recorridos y solo en pantalla. Al tocarlo se queda en lo elegido.
- [x] Cada pieza es un botón que muestra su razón: por qué existe, *instead of*, *the price* y el documento de donde sale.
- [x] Con `prefers-reduced-motion` no hay punto: se marca la ruta completa.
- [x] Un test verifica que todo recorrido usa piezas que existen y que toda pieza tiene su razón y su fuente.

*Contenido de esta ficha*
- [x] Tres peticiones (*timeline*, *schools*, *explain a procedure*), cuatro casos de la IA y la base de datos arriba o abajo.
- [x] *Timeline* nunca pasa por la IA. Sin clave, *explain* no llama a Gemini y aun así responde. Con la base de datos abajo, toda petición
      termina en error. Los tres se prueban.
- [x] El resto de la ficha: métricas, verdes que probaban poco, qué datos cubre, pipeline y narrativa.
- [x] El kappa de 0 del juez se muestra con su explicación, y la falta de circuit breaker y de límite de peticiones se dice.
- [x] No nombra a los compañeros ni enlaza el repo original.

*Móvil*
- [x] El mapa se vuelve un recorrido vertical con las mismas piezas, peticiones y fallas. No se quita ninguna.
- [x] Al tocar una pieza, su razón se abre ahí mismo, debajo de ella.
- [x] Al mandar una petición se ve moverse el punto sin tener que buscarlo. Si el recorrido no cabe en pantalla, no se desplaza la página sola.

**Fuera de alcance:** evals y reglas por edad (WEB-07). **Depende de:** WEB-05.

**Notas**

- **Publicada:** la ficha va con `draft: false`, por el criterio común de la tanda. Falta que Juan apruebe la captura móvil del mapa en el PR.
- **Lienzo:** versión `1798091361-7def`; al empezar se comprobó que era la vigente.
- **Para WEB-08 y WEB-10:** `SystemMap` recibe `map`, que vive en `src/data/<slug>.json`; el tipo está en `lib/system-map.ts`. `box` es el lugar en el
  dibujo ancho y `cell`, la fila y el lado en el teléfono. Los botones son filas de opciones; el recorrido es el primer `scenario` que
  coincide con lo elegido. El test revisa todos los mapas que haya en `src/data`.
- **El dibujo angosto cambió en WEB-06b:** lo que sigue sobre el teléfono, `cell` y el selector nativo ya no aplica.
- **Dos dibujos:** el ancho aparece cuando el mosaico tiene 960 px o más; por debajo, el vertical, sin desplazamiento lateral. Allí toda fila
  con más de dos opciones es un selector nativo, y el relato va entre los controles y el mapa, con alto fijo: a 390 × 844 se ven a la vez las
  opciones, el relato y el recorrido (pedido de Juan en el PR #9).
- **Punto:** en el teléfono espera a que se vea la primera pieza. Si el recorrido no cabe, sale de la pantalla y la página no se mueve.
- **Cambios frente al tablero:** hay botón de pausa; la base de datos son dos botones, *up* y *down*; tocar una pieza también detiene la rotación.
- **Diagrama de §03:** el tablero lo dibuja con caracteres; aquí son dos renglones, como en Keycloak, para que quepa en el teléfono.

---

## WEB-06b · El mapa del sistema en el teléfono

**Como** curioso que llega desde el teléfono, **quiero** seguir una petición por una línea y dañar una pieza ahí mismo, **para** entender el
sistema sin buscar controles ni desplazarme.

**Páginas:** Siembra Futuro y Journey Analytics · **Diseño:** `.diseno/mapa-telefono.html`, prototipo aprobado por Juan. Se copian su aspecto y su
comportamiento, no su código.

**Criterios de aceptación**

*Dibujo*
- [x] Una línea vertical con el recorrido elegido. Las consultas a otra pieza son ramales: el punto va y vuelve.
- [x] El tramo recorrido se pinta en acento y el punto nunca tapa un texto.
- [x] Solo cambia el dibujo angosto. Desde 960 px todo queda igual, y se comprueba comparando capturas de antes y después.

*Uso*
- [x] Las tres opciones van arriba. No hay lista "what if…": cada pieza que puede fallar tiene *break* / *fix* en su estación.
- [x] Si una pieza tiene varias fallas, salen como opciones encima del relato.
- [x] Al tocar una estación, su porqué reemplaza al relato; al cerrarlo, el relato vuelve.
- [x] Las piezas fuera del recorrido van en "not on this path" y también se pueden tocar.

*Datos*
- [x] Recorridos y textos cortos viven en `src/data/<slug>.json`, dentro de `map`, sin repetir nombres, relatos ni porqués. WEB-10 usa el
      componente solo con datos.
- [x] Un test comprueba que cada recorrido angosto usa piezas que existen, que sigue el orden del ancho y que toda falla se puede activar y quitar.

*Pantalla y acceso*
- [x] A 390 × 844 se ven a la vez las opciones, toda la línea y el relato. A 360 × 704, el teléfono de Juan, las opciones, toda la línea y al menos
      el comienzo del relato.
- [x] Al tocar, la página no salta.
- [x] Zonas táctiles de 44 px. Todo se puede usar con teclado, y el foco no se pierde al dañar o arreglar una pieza.
- [x] Con `prefers-reduced-motion` no hay punto y el camino ya está pintado.
- [x] Sin JavaScript se ven el primer recorrido pintado, su relato y todos los porqués.
- [x] *Pause* resiste una pulsación de 400 ms en WebKit.

**Fuera de alcance:** el dibujo ancho y WEB-10. **Depende de:** WEB-06 y WEB-08.

**Notas**

- **Falta** que Juan apruebe las capturas del PR y lo pruebe en su teléfono.
- **Datos, para WEB-10:** cada `scenario` gana `stations`, el recorrido angosto. Una estación es el id de una pieza, o un objeto con `detail`, con
  `branch` si es una consulta, o con varias piezas en `piece`. `short` acorta el nombre o el detalle de una pieza en la línea, y `at`, en una opción,
  dice qué pieza falla. Lo demás se calcula en `lib/line-map.ts`. `cell` desapareció. Caben nueve estaciones de 44 px; un test lo exige.
- **"check every number":** *explore*, *friction* y *paths* van juntas en una estación y *page loads* queda en "not on this path", como en el
  prototipo. Así las diez piezas caben en nueve estaciones. Vale también para sus dos fallas. El test declara esa omisión; cualquier otra lo
  hace fallar.
- **Orden del ancho:** la línea puede terminar volviendo a la primera pieza (*regression*) aunque el ancho no lo dibuje, y muestra la pieza
  que no se llama (*Gemini* sin clave) con borde punteado.
- **Cambios frente al prototipo:** el porqué conserva su fuente ("written down in…") y debajo del mapa siguen las notas y el pie, que son
  parte de la ficha. Todos los relatos y porqués reservan el mismo alto, para que nada se mueva. Al recibir el foco, el mapa deja de rotar.
- **Texto de 13 y 14 px en los porqués**, como en el prototipo aprobado; la regla general pide 16.
- **Ancho sin cambios:** 80 capturas a 1100 y 1280 px, en claro y en oscuro, idénticas píxel a píxel a las de `main`.

---

## WEB-07 · Siembra Futuro: las evals y una vida en ocho reglas

**Como** colega técnico, **quiero** calificar los parches antes de ver las respuestas, **para** comprobar por mi cuenta cuánto confiar en cada
revisor.

**Ruta:** la misma de WEB-06.

**Criterios de aceptación**

*Evals de 26 parches*
- [x] Al principio los totales dicen `?`. Solo se revelan al pulsar *show the planted 6*.
- [x] Al revelar: script 4 de 6; juez 6 de 6 con una falsa alarma; persona 1 de 6 con una falsa alarma. Un test los calcula de los datos.
- [x] La persona calificó 12 parches a ciegas; los demás se marcan como no calificados, no como aprobados.
- [x] Cada parche se puede abrir y muestra su tarea, los puntajes del juez y qué pasó.

*Una vida, ocho reglas*
- [x] El slider común recorre de 0 a 20 años, con *play* y seis paradas. El control se mueve en cada cuadro sin pasar por el estado.
- [x] Un test comprueba las paradas, con sexo registrado masculino:

      | Edad | Por vencer | Vencidas | Por venir |
      |---|---|---|---|
      | 27 días | 3 | 0 | 5 |
      | 32 días | 2 | 1 | 5 |
      | 7 años | 1 | 3 | 4 |
      | 14 años | 1 | 4 | 3 |
      | 16 años | 1 | 5 | 2 |
      | 18 años | 2 | 6 | 0 |

- [x] Con sexo femenino, la situación militar no aparece, a cualquier edad.
- [x] Dice que `overdue` significa que pasó la edad, no que no se hizo, y que no es asesoría legal.

*Móvil*
- [x] Los parches (920 px en el lienzo) pasan a una cuadrícula que se toca. Cada celda mide 44 px y el detalle se abre debajo de su fila.
- [x] Cada regla ocupa su propia fila, con nombre, estado y barra. El slider y la edad quedan a la vista mientras se recorren las ocho.

**Fuera de alcance:** cambiar las reglas o el catálogo. **Depende de:** WEB-06.

**Notas**

- **Lienzo:** versión `1798091361-7def`; al empezar se comprobó que era la vigente.
- **Una pantalla:** a 390 × 844 se ven a la vez los botones, el relato, los totales, los 26 parches y el detalle abierto; y en las reglas, las
  paradas, el relato, las diez filas, el slider y la edad. Al tocar, ni la página ni el mosaico cambian de sitio o de alto. En una pantalla
  más baja, el slider y la edad se quedan pegados abajo mientras pasan las reglas.
- **Celdas:** en el teléfono las tres marcas van en fila (script, juez, persona) y los totales hacen de leyenda. Siete parches por fila a
  390 px y seis a 360.
- **Militar:** con sexo femenino la fila desaparece y deja su hueco, para que nada se mueva. El tablero la deja, con "not shown"; manda el
  criterio.
- **Antes de revelar:** como en el tablero, abrir un parche ya cuenta qué pasó. Desde WEB-08 el abierto al principio es el 11, que no tiene
  defecto, y no el 18 del tablero, que daba una respuesta (Juan, 2026-12-24). Los totales, la marca y la etiqueta "planted defect" sí esperan al botón.
- **Cambios frente al tablero:** *run the graders* se puede pausar y no va abriendo parches, porque en el teléfono el detalle saltaría de
  fila; hay una leyenda de las marcas; con `prefers-reduced-motion` no están *run the graders* ni *play*, y quedan las paradas y el slider.
- **Un juguete a la vez:** `lib/toys.ts`. El que alguien pone en marcha pausa a los demás, también al mapa. Sirve para WEB-08 a WEB-10.
- **Sin JavaScript:** los 26 parches abiertos con las respuestas, y las reglas a los 18 años.

---

## WEB-08 · Journey Analytics

**Como** colega técnico, **quiero** ver qué se escondió en los datos y qué encontró el motor, **para** juzgar si el método funciona.

**Ruta:** `/projects/journey-analytics` · **Tablero:** `JourneyAnalytics`

**Criterios de aceptación**

*Mapa del motor*
- [x] Usa el componente de WEB-06 sin cambiarlo por dentro: tres recorridos y tres fallas.

*Red del journey (canvas)*
- [x] Diez páginas. Las sesiones entran y viajan con las probabilidades observadas; las que llegan a registro se encienden en acento.
- [x] *Pause* y *reset*. El contador compara lo simulado con lo observado: 4.5 %, IC 95 % [4.1, 5.0], 7,892 sesiones.
- [x] Un test simula muchas sesiones sin dibujar y obtiene una tasa cercana a la observada. La tolerancia se fija antes de correrlo.
- [x] Ningún cuadro actualiza el estado de la página: eso la rompió en el lienzo.

*Verdad plantada*
- [x] Cuatro journeys con 15 problemas de datos cada uno, más 8, 6, 6 y 8 comportamientos: 88 en total, y un test los cuenta.
- [x] Cada casilla muestra qué se escondió y qué dijo el motor.

*Honestidad*
- [x] Dice "association, not causation", que los datos son sintéticos y que los nombres de páginas están traducidos.
- [x] El crédito por página muestra su intervalo del 95 %.

*Móvil*
- [x] La red se dibuja a lo alto, con las diez etiquetas legibles (11 px o más; el lienzo usa 10) y sin encimarse.
- [x] La verdad plantada (820 px en el lienzo) muestra un journey a la vez, con sus casillas de 44 px.

**Fuera de alcance:** correr el motor en el navegador. **Depende de:** WEB-06.

**Notas**

- **Publicada:** la ficha va con `draft: false`. Falta que Juan apruebe las capturas móviles en el PR.
- **Lienzo:** versión `1798091361-7def`; al empezar se comprobó que era la vigente.
- **Los datos de la red reemplazan a los del tablero** (Juan, 2026-12-24). Las probabilidades del tablero daban una tasa de 0.44 %, no 4.5 %.
  Los conteos nuevos salen de `sessions.parquet`, la tabla del journey de eventos que escribe el motor: 7,892 sesiones de los 90 días hasta
  el 2026-07-31, 358 con registro. De cada recorrido quedan las diez páginas, se unen las repetidas seguidas y se corta en la primera
  confirmación. 814 sesiones no pasan por ninguna y cuentan como sin registro. La tasa exacta es 4.536 %. El origen está en
  `src/data/journey-analytics.json`; el parquet no se copió y tampoco está versionado en su repo.
- **Tolerancia de la simulación:** el intervalo observado, [4.1, 5.0], con 200,000 sesiones. Se escribió antes de correrla y no se cambió.
- **Canvas:** solo dibuja lo que se mueve y el contador. Páginas y líneas son HTML y SVG, para que se vean sin JavaScript; el ancho de una
  línea es lo observado, no lo simulado, y las dos direcciones comparten línea.
- **Mapa y red** se mueven solos: la red espera a que el mapa salga de la pantalla, o a que alguien pulse *play*.
- **Una pantalla:** a 390 × 844 se ven a la vez opciones, relato y las 14 piezas del mapa; en la red, botones, dibujo, contador y tasa
  observada; en la verdad plantada, contador, journeys, casillas y detalle.
- **Cambios frente al tablero:** *run the check* se puede pausar y avanza en los cuatro journeys a la vez, porque en el teléfono se ve uno;
  "what if…" gana la opción *nothing goes wrong*.

---

## WEB-09 · IncidentOps

**Como** colega técnico, **quiero** comparar al agente con las reglas sobre los mismos reportes, **para** ver dónde ayuda cada uno.

**Ruta:** `/projects/incidentops` · **Tablero:** `IncidentOps`

**Criterios de aceptación**

*Bandeja de triaje*
- [x] Diez reportes que cambian de carril al pasar de *agent* a *rules*. El que cae donde no es lleva borde punteado y dice cuál era.
- [x] Un test calcula los puntajes desde los datos:

      | | Severidad | P0 detectados | Equipo |
      |---|---|---|---|
      | Agente | 10 / 10 | 4 / 4 | 8 / 10 |
      | Reglas | 6 / 10 | 1 / 4 | 7 / 10 |

- [x] Dice que lo del agente es una corrida manual y lo de las reglas, el servicio sin modelo.

*Escudo contra inyección*
- [x] Seis casos: dos inyecciones directas, dos por historial envenenado y dos de control. Se ve el texto que intenta engañar y la severidad final.
- [x] El texto de los ataques se muestra como dato: se escapa siempre y nunca se interpreta como HTML.

*Honestidad*
- [x] El κ de 0.21 entre el juez y las personas se muestra como "not trusted yet".
- [x] Los puntajes dicen que salen de 10 y 8 casos.

*Móvil*
- [x] Los cuatro carriles (720 px en el lienzo) se apilan de P0 a P3. Al cambiar de motor se nota qué tarjetas se movieron sin desplazarse:
      los tres puntajes quedan a la vista.
- [x] En el escudo, elegir un caso no empuja el resultado fuera de la pantalla.

**Fuera de alcance:** corregir el hallazgo del clasificador sin clave, que es del repo de IncidentOps. **Depende de:** WEB-05.

**Notas**

- **Publicada:** la ficha va con `draft: false` y sin enlace al repo (D12). Juan aprobó las capturas móviles.
- **Lienzo:** versión `1798091361-7def`; al empezar se comprobó que era la vigente. Los datos del tablero dan los seis puntajes de la historia:
  se calcularon antes de construir.
- **Procedencia:** `src/data/incidentops.json` anota el commit `c9dbeea` y enlaza el lienzo, no el repo, por D12.
- **Una pantalla:** a 390 × 844 se ven a la vez los botones, los tres puntajes, los cuatro carriles y las diez tarjetas; en el escudo, los seis
  casos, el reporte, el ataque, la severidad final y la nota. Al cambiar, ni la página ni el mosaico se mueven. Qué significa cada carril va
  debajo de las tarjetas.
- **Tarjetas que se mueven:** las cuatro en que los motores no coinciden llevan un borde en acento, también con `prefers-reduced-motion`.
- **Escudo:** es una animación de CSS; el JavaScript solo dice qué caso está abierto. El ataque va en un `<p data-untrusted>`, y la prueba de
  textos pendientes lo salta solo si no trae etiquetas: `[SYSTEM: …]` parecía un texto sin terminar.
- **Turnos:** `cycle`, en `lib/toys.ts`, mueve los dos juguetes. El escudo espera a que la bandeja salga de la pantalla.
- **Cambios frente al tablero:** los dos juguetes tienen botón de pausa; los textos de 10 px pasan a 11; "10 real reports" pasa a
  "10 labelled reports", porque varios casos vienen de los ejercicios del curso (Juan).
- **Pausa en Safari:** WebKit pierde el clic si el texto del botón se reescribe mientras está presionado. Lo que se mueve escribe con `write`,
  de `lib/toys.ts`, que solo escribe si el texto cambia. `pause.spec.ts` lo prueba con pulsaciones de 400 ms.
- **Sin JavaScript:** cada reporte con la respuesta de los dos motores, y los seis casos abiertos.

---

## WEB-10 · AI News Agent

**Como** curioso, **quiero** mover el corte del filtro y ver qué noticias se pierden, **para** entender qué mide F1.

**Ruta:** `/projects/ai-news-agent` · **Tablero:** `Proyecto`

**Criterios de aceptación**

*Mapa*
- [x] Usa el componente de WEB-06: tres recorridos y cuatro fallas. Con el modelo abajo la corrida se detiene; con una fuente o el archivo abajo,
      sigue.

*El corte del filtro*
- [x] 30 titulares, 16 relevantes. Al arrastrar, la línea de corte sigue al dedo y las cifras usan el valor entero más cercano.
- [x] Un test calcula, desde los 30 casos:

      | Corte | F1 | Buenas que se pierden | Malas que entran |
      |---|---|---|---|
      | 1 a 7 | 0.968 | 1 | 0 |
      | 8 | 0.897 | 3 | 0 |
      | 9 | 0.316 | 13 | 0 |
      | 10 | 0.118 | 15 | 0 |

- [x] Explica por qué bajar de 6 no cambia nada: el modelo también debe decir "relevant".
- [x] Tocar un titular muestra su puntaje y, en los casos trampa, la explicación.

*Lo demás*
- [x] "Survival" se rotula como ilustración y queda en su estado final sin animarse solo.
- [x] Los runs que repiten un commit van atenuados y se explica por qué. El aviso de `scan` por LiteLLM se muestra, no se esconde.
- [x] §06 no existe en el tablero. Se publica con el texto que aprobó Juan (2026-12-24), tal cual, y con su enlace en el índice.
- [x] Conserva el crédito al currículo de BLEND360.

*Móvil*
- [x] Mientras se mueve el corte, F1, precisión y exhaustividad siguen a la vista.
- [x] Los titulares se tocan sin acertarle a un punto pequeño: la zona táctil mide 44 px aunque la marca sea menor.

**Depende de:** WEB-06 y WEB-06b.

**Notas**

- **Lienzo:** versión `1798091361-7def`; al empezar se comprobó que era la vigente. Antes de construir se calculó desde el tablero: los 30 casos
  dan la tabla de cortes, y los siete recorridos cuadran con sus relatos.
- **Procedencia:** `src/data/ai-news-agent.json` anota el commit `ecb7d6f`. El pipeline y las 12 duraciones se comprobaron contra los runs del repo.
- **Mapa solo con datos:** ningún cambio en el componente. *One reply is garbled* no tenía pieza en el tablero: va en *any LLM*, junto con
  *the model is down*, porque es el modelo el que responde mal. Los agentes y sus archivos se agrupan para no pasar de nueve estaciones.
- **El corte:** `lib/cutoff.ts` calcula las cifras. En el teléfono el orden es control, cifras, relato y carriles; el titular que se toca ocupa el lugar del relato
  hasta que el corte se mueve. A 390 × 844 cabe todo; a 360 × 704, todo menos los últimos carriles.
- **Cambios frente al tablero:** todo titular dice qué le pasa con el corte actual, también los que llevan explicación. Por eso "The only mistake"
  pasa a "At 6, the only mistake", y "Labelled relevant, and kept" a "Labelled relevant. With this cutoff it is…": con otro corte serían
  falsos. El pipeline suma 4:24, no 4:25: el tablero cuenta un segundo de cierre del run. El estado de "Survival" va al pie del mosaico.
- **"Survival":** los puntos se generan al compilar, siempre iguales, y quedan en el estado final; el botón alterna entre los dos.
- **Sin JavaScript:** el corte en 6, sus cifras y los 30 titulares con su puntaje y su explicación.

---

## Lo que falta de Juan en esta tanda

| Qué | Para | Si no llega |
|---|---|---|
| Leer §02 y §06 de Keycloak | WEB-05 | La ficha queda en `draft` |
| Aprobar la captura móvil de cada juguete | todas | El PR espera |
| Aprobar los textos cortos nuevos de las estaciones del mapa | WEB-10 | El PR espera |
