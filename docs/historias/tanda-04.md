# Tanda 04 · Rediseño: bloques desfasados

**Estado:** las tres historias están hechas (2026-12-29); falta que Juan la revise en su teléfono. Va **antes** de WEB-16, para que el repaso final se haga sobre el diseño definitivo.

**Objetivo de la tanda:** las doce páginas tienen el diseño de la maqueta, en escritorio y en teléfono, sin perder nada de lo que ya funciona.

| Historia | Qué | PR |
|---|---|---|
| WEB-18 | Base del diseño, Home y Projects | 1 |
| WEB-19 | Las seis fichas | 2 |
| WEB-20 | Research, How I work with AI, Now y About | 3 |

Van en ese orden y de a una. Entre un PR y otro el sitio publicado mezcla los dos diseños; se acepta porque sigue con `noindex`.

## La fuente

- **La maqueta:** [doce páginas navegables](https://claude.ai/artifact/B65sJYWrnjSnafVcqPWJZh), con copia en `.diseno/rediseno/` (su versión está en `VERSION.md`). En esta tanda
  reemplaza al lienzo como referencia visual.
- **El parche:** `.diseno/rediseno-bloques.patch` se aplica sobre `77641c6`, pero es **anterior** a los comentarios de Juan. Le faltan los juguetes
  en puntos, los íconos, el azul único, el infinito vertical, los juguetes compactos, "Beat the filter" y las cifras nuevas de Journey Analytics.
  Sirve para arrancar; donde difiera, manda la maqueta.
- **Se copia el resultado, no el CSS compilado.** La maqueta corrige encima de los estilos del sitio. Aquí se cambia la regla de origen y se borra la que
  quede sin uso, en vez de sumar una capa que la anule.

## Qué cambia en las reglas

WEB-18 lo pasa a `CLAUDE.md`, y ajusta las pruebas que hoy exigen lo anterior.

| Regla de hoy | Regla nueva |
|---|---|
| El acento marca solo datos vivos; un mosaico en `accent` por bento | También va en las formas grandes y en el panel de la cifra principal |
| `accent` es `#2f2bff` en claro y `#8b88ff` en oscuro | `#2f2bff` en los dos modos (Juan, 2026-12-29) |
| Columna centrada de 1200 px | Todo el ancho, con márgenes de unos 50 px y paneles pegados al borde |
| Bordes rectos | Una sola esquina redonda por panel, como la J |
| Líneas entre secciones y en el encabezado y el pie | Ninguna. Quedan las de gráficos, cajas, botones y lo seleccionado |
| Etiquetas en mayúsculas tipo código | Etiquetas en minúscula, en Inter |
| Slider con el aspecto del navegador y `accent-color` (`../CLAUDE.md`) | El mismo `<input type="range">`, pero la barra y el control los dibuja la página: el navegador aclara el azul al presionar, y Juan lo quiere uniforme (2026-12-29). El comportamiento no cambia |

**El azul sobre fondo oscuro** da 2.6:1 de contraste; el mínimo es 4.5:1, o 3:1 en texto grande. Por eso:

- Sobre fondo oscuro ningún texto va en `accent`: usa `ink`, con un token propio (`--acc-text` en la maqueta).
- **Única excepción:** *care*, *patience* y *breaks* en el título del Home, por pedido de Juan. La prueba de contraste la nombra; no se baja el umbral
  para lo demás.
- La maqueta todavía pinta en azul la cita de *Technical decision*. En oscuro va en `ink`.
- Si por la excepción Lighthouse baja de 95 en accesibilidad, se para y se pregunta.

**Zonas de toque.** Siguen en 44 × 44 px, con dos excepciones, para que cada juguete quepa en una pantalla, como pidió Juan. La prueba las nombra una
por una y les exige al menos 24 × 24 px:

1. Las estaciones, *break* y *pause* del mapa del sistema (36 a 38 px de alto en la maqueta).
2. Los cuadritos del corte del filtro de AI News Agent. El slider hace lo mismo con una zona más grande.

Los íconos del menú no son excepción: sin la casita, a 360 px caben los cinco y el del modo a 44 px. En la maqueta todavía miden 42.

## Criterios comunes

- [x] **Nada se pierde:** textos, cifras, enlaces y juguetes son los de hoy, salvo lo que la historia diga. El timeline y el logo de puntos se comportan
      igual.
- [x] Los [criterios móviles](README.md#criterios-móviles-de-toda-página) se cumplen, con las excepciones de arriba.
- [x] Comparada con la maqueta a 1440, 390 y 360 px, en claro y en oscuro. El PR trae esas capturas.
- [x] También se ve bien a 1025 y a 1920 px, que la maqueta no cubre: nada se corta ni se encima.
- [x] Cada página se revisa también a 768 × 1024 (tableta) y a 844 × 390 (teléfono acostado).
- [x] Ningún estilo de un juguete le cae a otro. Las clases genéricas (`.lane`, `.right`) se acotan a su componente.
- [x] Sin JavaScript, al imprimir y con `prefers-reduced-motion`, cada página se lee completa.
- [x] `just check` y Lighthouse en verde.

Revisados en las doce páginas con WEB-20 (2026-12-29):
- De los criterios móviles queda uno que no depende de una prueba: que Juan revise las páginas en su teléfono.
- axe solo marca *care*, *patience* y *breaks* en el Home, en oscuro: la excepción acordada.
- Sin JavaScript, los cuatro valores del simulador de Research salían sin su nombre. Venía de antes; quedó corregido, con su prueba.

---

## WEB-18 · La base, el Home y Projects

**Como** reclutador, **quiero** un sitio que se reconozca a la primera, **para** recordar de quién era.

**Rutas:** `/`, `/projects` y `404` · **Maqueta:** `home.html` y `projects.html`

**Criterios de aceptación**

*Base*
- [x] Panel del tono contrario al de la página, corrido de la cuadrícula hasta el borde, con una sola esquina redonda. En claro es oscuro y al revés.
- [x] Formas grandes en acento sacadas del logo, decorativas y ocultas para lectores de pantalla.
- [x] Los colores siguen todos en `tokens.css`, también los del panel invertido, y el cambio de modo sigue siendo suave.
- [x] Los sliders conservan el mismo azul al presionarlos, en Chrome y en Safari.
- [x] `404` usa la misma base.

*Menú*
- [x] En el teléfono, el botón de menú se reemplaza por cinco íconos siempre visibles: maletín, microscopio, robot, regalo e información.
      En escritorio siguen los nombres, con "← Home".
- [x] En el teléfono no hay ícono de Home: el logo JC lleva al inicio, mide al menos 44 × 44 px y un lector de pantalla lo anuncia como "Home".
- [x] El modo es un sol o una luna, en las dos vistas. La primera visita abre en oscuro, sin importar cómo esté el teléfono, y después se respeta lo que
      elija cada persona (ya funciona así; que no cambie).
- [x] Cada ícono tiene su nombre para lectores de pantalla, y la página actual se marca con una barra azul y `aria-current`. El robot es un dibujo propio.

*Juguetes en puntos*
- [x] El panel azul dibuja con puntos una miniatura animada del juguete de cada proyecto. Los cálculos salen de `a/mini.js`.
- [x] Los puntos de fondo llenan todo el panel; la figura empieza justo debajo del texto y no queda bajo el panel de encima.
- [x] Solo se anima en pantalla. Con movimiento reducido queda una figura fija; sin JavaScript, los puntos de fondo.
- [x] Es un componente que reutiliza WEB-19.

*Home*
- [x] Presentación a todo el ancho, con los tres pilares como filas a la izquierda.
- [x] Trabajo destacado: en escritorio, la lista de seis proyectos; al señalar uno o enfocarlo con teclado cambian la cifra y el dibujo, y se quedan en el
      último. En el teléfono, un proyecto a la vez con flechas y la cifra del siguiente.
- [x] A 360 px, el bloque azul no toca las flechas ni la cifra siguiente.

*La cifra de Journey Analytics (Home, Projects y el cierre de las fichas)*
- [x] Pasa de `0 · diffs vs verifiers` a **4.5%**, con su intervalo del 95 %: 4.1 a 5.0 %.
- [x] La etiqueta dice que los datos son sintéticos, por ejemplo "synthetic registration rate, 95% interval 4.1–5.0%". La maqueta no lo aclara
      fuera de la ficha.
- [x] La cifra y el intervalo salen de `network.observed` en `src/data/journey-analytics.json`, no de una copia; o un test comprueba que coinciden.

*Projects*
- [x] En escritorio, las ocho filas empiezan en la misma columna. El bloque azul sigue la fila señalada.
- [x] En el teléfono, un proyecto a la vez con flechas, que respetan el filtro. Los dos proyectos anteriores muestran solo los puntos de fondo.
- [x] Con un filtro que deja un solo proyecto no hay flechas.

**Decisiones de Juan al empezar** (2026-12-29), donde la maqueta chocaba con un criterio o una prueba:
- **Projects en el teléfono:** el bloque azul queda de 460 px, como en la maqueta. El nombre del primer proyecto ya no cabe en la primera pantalla; la
  prueba de WEB-03 exige ahora los filtros, el conteo y las flechas.
- **La ruta junto al logo** (`projects / …`, de WEB-02) se quita en todas las vistas.
- **Textos del Home que no están en la maqueta** salen: la línea `// statistician → …`, "Three pillars", los nombres de los pilares, la etiqueta y el año
  de cada proyecto, la numeración de las secciones y `swipe or tap to travel`.
- **Etiquetas:** manda la regla y no la maqueta: Inter y minúscula en los filtros, los datos de cada fila y los rótulos del timeline.

**Notas**
- El tono de `surface` en el panel oscuro es `#5c6456` y no el `#70786a` de la maqueta, que da 3.8:1 con su texto. Aún no se usa.
- Al señalar un proyecto anterior en escritorio, el bloque azul queda solo con los puntos de fondo, igual que en el teléfono. La maqueta dejaba el
  juguete del último.
- Las páginas de WEB-19 y WEB-20 llevan `narrow` en `Base` y conservan su columna de 1200 px; ya tienen el encabezado, el pie, el azul único y los
  sliders nuevos.

**Depende de:** WEB-15.

---

## WEB-19 · Las seis fichas

**Como** colega técnico, **quiero** usar cada juguete sin perder de vista lo que cambia, **para** entender la evidencia desde el teléfono.

**Rutas:** `/projects/*` · **Maqueta:** los seis archivos con el nombre de cada ficha

**Criterios de aceptación**

*Todas*
- [x] La cifra principal va en el panel azul, con su juguete en puntos; los juguetes grandes, en paneles que alternan de lado.
- [x] La etiqueta de cada cifra se lee en claro y en oscuro.
- [x] "Keep looking around" usa el mismo componente del Home, con los otros cinco proyectos en el orden de siempre. Reemplaza el sorteo de tres.

*En el teléfono*
- [x] **Mapa del sistema** (tres fichas): recorrido, línea y relato caben en una pantalla de 390 × 844. El porqué de una pieza se abre sobre las últimas
      estaciones y se cierra con ×; las piezas fuera del recorrido se deslizan de lado.
- [x] **Siembra Futuro, las ocho reglas:** edades, texto, las diez filas y el slider caben en una pantalla de 390 × 844. No hay hueco entre las edades y
      el texto.
- [x] **AI News Agent, el corte:** el slider está siempre visible, cada puntaje ocupa una sola fila y el titular elegido sale debajo.
- [x] **IncidentOps, la bandeja:** los reportes son cuadritos, dos por fila. Los códigos `TRIAGE-01` a `10` solo se ven en escritorio.

*Journey Analytics*
- [x] El panel azul muestra **4.5%**, "Registration rate · synthetic data" y el intervalo del 95 %, en vez de `98 / 100`.
- [x] "Regression" pasa de `0` a **4 / 4**, "journeys match the independent verifiers".
- [x] El `98 of 100 runs green` se sigue leyendo en la ficha (hoy está en *Results*) y en la habilidad CI/CD de Projects.

*Beat the filter (AI News Agent)*
- [x] Reemplaza "Survival, illustrated", que se borra con su prueba. El corte del filtro sigue donde está, siempre visible.
- [x] Ocho titulares, uno a la vez: se elige *Leave it out* o *Let it in* y se ve qué hizo el filtro, con qué puntaje, y quién acertó.
- [x] Títulos, etiquetas y puntajes se leen de los datos del eval; solo se escriben las ocho notas. Un test comprueba que el filtro acierta 7 de estos 8 y
      29 de los 30.
- [x] Al final dice quién ganó y ofrece jugar otra vez o ver los 30.
- [x] El marcador no se sale de la pantalla con ninguna combinación de aciertos, y distingue el error sin depender del color.
- [x] Se juega con teclado, y un lector de pantalla oye el resultado de cada respuesta. Sin JavaScript no se muestra.

*Error del sitio publicado*
- [x] En IncidentOps, en escritorio, P0 a P3 quedan alineados arriba. Hoy P1 a P3 salen a media altura, porque `src/styles/cutoff.css` define `.lane`
      sin acotar y le cae a `.triage .lane`. Una prueba compara la posición de los cuatro encabezados.

**Decisiones de Juan al empezar** (2026-12-29), donde la maqueta chocaba con una prueba o con lo que ya había:
- **El índice "On this page"** se quita en escritorio, con sus enlaces de volver: los títulos van a la izquierda y el texto a la derecha. En el teléfono
  sigue plegado. Su prueba es ahora solo de teléfono, y exige que en escritorio no esté.
- **La numeración 01 a 06** de las secciones se quita, también del índice.

**Notas**
- Los [criterios comunes](#criterios-comunes) se cumplen en estas seis rutas; sus casillas se marcaron con WEB-20.
- **El porqué de una pieza** ocupa siempre el mismo alto, el del más largo, y no se desplaza por dentro como en la maqueta. Tapa las últimas estaciones
  y el relato, pero no las piezas fuera del recorrido. La prueba que exigía que tomara el lugar del relato cambia con el criterio.
- **Entre 960 y 1200 px** los paneles de los juguetes ocupan todo el ancho, porque corridos no les cabe el dibujo ancho.
- **Las dos fallas del PR #18** quedan resueltas: `small` del mapa ya no se atenúa y `dl.totals` está bien formado. axe no marca nada en las seis fichas.
- **La cita de *Technical decision*** va en `--acc-text`.

**Depende de:** WEB-18.

---

## WEB-20 · Research, How I work with AI, Now y About

**Como** curioso, **quiero** ver cada idea completa en una pantalla, **para** jugar con ella sin subir y bajar.

**Rutas:** `/research`, `/how-i-work-with-ai`, `/now` y `/about` · **Maqueta:** `research.html`, `how-i-work.html`, `now.html` y `about.html`

**Criterios de aceptación**
- [x] **Research, en el teléfono:** la curva, el texto "You guessed…", los pesos, los botones y los cuatro sliders caben a 360 × 704. No hay hueco encima de
      "You guessed".
- [x] **Research a 844 px:** en la maqueta los botones se enciman con el título del simulador. Ahí no se copia: no se tocan.
- [x] **How I work with AI, en el teléfono:** la línea se reemplaza por el infinito en vertical, con los mismos cinco casos y el regreso cuando un cambio se
      rechaza. Los botones van en dos filas de tres. Los botones, el infinito y el relato caben juntos a 360 × 704.
- [x] Las pruebas de dónde se detiene cada caso siguen pasando sin cambios.
- [x] **Now** se sigue editando en `content/now.md`.
- [x] **About:** el grafo y sus textos no cambian. Spotify sigue sin hacer peticiones hasta pulsar el botón.

**Notas**
- **El infinito en vertical** se dibuja con los cálculos de `src/lib/ring.ts`; dónde se detiene cada caso sigue en `src/lib/flow.ts`.
- **Entre 960 y 1200 px** el panel del infinito ocupa todo el ancho, como los de las fichas.
- **Las barras de *Weeks until sessions settle*** son un poco más cortas que en la maqueta, para que la más larga y su cifra quepan a 360 px. La escala entre
  ellas no cambia.
- **Etiquetas en Inter** también donde la maqueta conserva la letra de código: notas, enlaces y datos de About. Manda la regla.
- **La maqueta deja un hueco** encima de "You guessed" también en escritorio; aquí no está.
- **`narrow`** y sus estilos se borraron: ninguna página conserva el diseño anterior.
- **De WEB-19:** en el teléfono, las dos cifras de cada ficha (331 y 89% en IncidentOps) empiezan a la misma altura, con prueba en las seis.

**Depende de:** WEB-19.
