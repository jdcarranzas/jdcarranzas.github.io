# Tanda 03 · Pestañas, Home vivo y lanzamiento

**Estado:** en curso (2026-12-24). WEB-14 se adelantó. WEB-11, WEB-13 y WEB-12 van en una sola rama y un solo PR, por pedido de Juan. WEB-15
está hecha. WEB-16 va en dos PRs: el primero trae todo menos quitar `noindex`; el último, después de que Juan pruebe el sitio en su teléfono.

**Objetivo de la tanda:** al cerrarla, el sitio está completo, los buscadores lo encuentran y Juan lo puede compartir.

Orden: WEB-11, WEB-12, WEB-13, WEB-14 y WEB-15 no dependen entre sí. WEB-16 va al final.

Aplican los [criterios móviles](README.md#criterios-móviles-de-toda-página) y, de los [comunes de la tanda 02](tanda-02.md#criterios-comunes-a-las-seis-historias), los de datos, notas de límites,
pausa, lectura sin JavaScript y captura móvil aprobada. Cada página entra al menú al fusionar su historia.

---

## WEB-11 · Research

**Como** curioso sin formación en estadística, **quiero** mover mi creencia inicial y ver qué hacen los datos con ella, **para** entender la idea
detrás de la tesis.

**Ruta:** `/research` · **Tablero:** `Research`

**Criterios de aceptación**

*Beta-binomial*
- [x] Cuatro sliders comunes: creencia (5 a 95 %, de 5 en 5), seguridad (2 a 60), visitas (0 a 100) y registros (0 hasta las visitas).
- [x] Bajar las visitas arrastra los registros: nunca hay más registros que visitas, tampoco a mitad del arrastre.
- [x] Las curvas siguen la posición exacta; los textos usan el valor válido.
- [x] Un test compara con la fórmula exacta. Con los valores iniciales (20 %, 10, 20 visitas, 9 registros): media 37 %, intervalo del 95 % de
      21 a 54 %, y la creencia pesa 33 %.
- [x] Con 0 visitas no hay división por cero y el texto lo explica.
- [x] La gráfica tiene un texto alternativo que cambia con los valores.

*Lo demás*
- [x] Semanas hasta estabilizarse (10, 4 y 7), marcadas como aproximadas.
- [x] 100 intervalos. Los que contienen el valor, según la tabla 1 del paper: 35, 92 y 94 en el corto plazo; 90, 98 y 98 en el largo, con 30, 100
      y 300 semanas. Dice que la posición y el largo de cada línea son ilustrativos.
- [x] Enlaza el DOI, arXiv y la ficha de la tesis.

*Móvil*
- [x] La curva y el resultado quedan visibles mientras se mueve cualquiera de los cuatro sliders.
- [x] Los 100 intervalos caben a 360 px y se distinguen los que fallan, también sin depender del color.

**Fuera de alcance:** Poisson-gamma. **Depende de:** WEB-05.

**Notas (2026-12-24)**

- **Lienzo:** versión `1798091361-7def`; al empezar se comprobó que era la vigente. Semanas y conteos coinciden con los de la ficha de la tesis y se
  leen de su archivo.
- **Cálculo exacto** (`lib/beta.ts`): beta incompleta por fracción continua y cuantiles por bisección. Se prueba contra la suma binomial y contra las
  fórmulas cerradas.
- **Textos que cambian frente a la rejilla del tablero:** los valores iniciales, no. De 4,655 combinaciones revisadas, 736 cambian algún extremo del
  intervalo; 674 en un punto y 62 en más. Lo peor, con seguridad de 2 y sin visitas: creencia de 5 %, "0% and 61%" pasa a **"0% and 48%"**;
  de 95 %, "39% and 100%" pasa a **"52% and 100%"**.
- **Textos y arrastre:** el intervalo del texto sale de los valores válidos; en el tablero, de la posición exacta.
- **Los 100 intervalos:** los que fallan llevan un triángulo debajo, con su leyenda, "it misses the truth", que es un texto nuevo. En el teléfono van
  en dos filas de 50. Con 30 semanas, algunos fallidos del tablero eran tan largos que cruzaban el valor verdadero; ahora ninguno lo toca.
- **Una pantalla:** a 360 × 704 se ven a la vez la curva, el texto, los pesos, los botones y los cuatro sliders. En angosto no se ven los rótulos
  "before looking" y "what happened"; un lector de pantalla sí los oye.
- **Aprobado por Juan (2026-12-25):** las capturas y el texto "it misses the truth".

---

## WEB-12 · How I work with AI

**Como** posible empleador, **quiero** ver dónde se detiene un cambio malo, **para** confiar en código escrito con agentes.

**Ruta:** `/how-i-work-with-ai` · **Tablero:** `HowIWork`

**Criterios de aceptación**
- [x] El infinito en 3D, con sus trazos copiados del tablero. No se recalculan ni se usa WebGL.
- [x] Un test comprueba dónde se detiene cada caso:

      | Caso | Se detiene en |
      |---|---|
      | Tests que no pueden fallar · `planted` | reviewer |
      | Un plazo que nadie pidió cambiar · `planted` | harness |
      | Un import prohibido · `planted` | pipeline |
      | Una mejora que no lo era | me |
      | Un buen parche | se fusiona |

- [x] *Play* y *pause*. Se puede tocar cualquier estación: si el cambio no llegó a ella, el texto explica por qué.
- [x] Cada estación dice qué hace y qué se le escapa.
- [x] Al cambiar de texto no salta el resto de la página, y los textos ocultos no los lee un lector de pantalla.
- [x] "Still on paper" se mantiene separado de lo que ya existe.
- [x] Las seis prácticas enlazan a la ficha que las demuestra.

*Móvil*
- [x] El infinito (900 px en el lienzo) se vuelve una línea vertical de seis estaciones, con el mismo recorrido, los mismos cinco casos y el
      regreso cuando un cambio se rechaza.
- [x] El texto de la estación se abre junto a ella, no al final.

**Depende de:** WEB-10, por los enlaces a las fichas.

**Notas (2026-12-24)**

- **Lienzo:** versión `1798091361-7def`. Los trazos, las medidas y los textos se extrajeron de `HowIWork` con un script, que comprobó que cada
  trazo del dibujo es idéntico (`src/drawings/loop.svg`, `src/data/loop.json`, `src/data/how-i-work.json`).
- **Teléfono:** los botones, la línea y el texto se ven a la vez a 360 × 704. Por eso el texto se abre justo debajo de la línea, en un espacio
  reservado, y no entre dos estaciones: ahí movería la línea bajo el dedo. En reposo, ese espacio queda en parte vacío.
- **Estilo de WEB-06b:** tramo recorrido en acento, × donde se detiene, y en punteado lo que no alcanzó. El regreso al builder va al lado. Del
  mapa se reutiliza el aspecto, no el componente: aquel cambia de recorrido y este avanza por uno solo.
- **Cifras:** los aciertos de cada evaluador salen de los datos de Siembra Futuro, y los "32" errores registrados viven ahora en ese archivo.
- **Movimiento reducido:** cada caso aparece ya en su final y no hay *play*.
- **Aprobado por Juan (2026-12-25):** las capturas y la posición del texto, bajo la línea.

---

## WEB-13 · Now y About

**Como** curioso, **quiero** saber en qué anda Juan y cómo es, **para** conocer a la persona detrás de los proyectos.

**Rutas:** `/now` y `/about` · **Tableros:** `Now` y `About`

**Criterios de aceptación**

*Now*
- [x] El contenido vive en un solo archivo Markdown, con su fecha. Actualizarlo cada mes no exige tocar una plantilla.
- [x] La fecha visible sale de ese archivo, no del build.

*About*
- [x] Historia, datos, contacto y enlace al timeline. CV y LinkedIn aparecen solo si existen.
- [x] Grafo de 8 gustos, 6 proyectos y 23 enlaces. Al elegir un nodo se resaltan sus vecinos y aparece su texto con enlaces a las fichas.
- [x] El grafo se recorre con teclado y tiene una versión en lista para lectores de pantalla y sin JavaScript.

*Spotify, en las dos*
- [x] Hasta pulsar el botón hay 0 peticiones a Spotify, y una prueba lo comprueba. Al pulsarlo se abre el reproductor; al cerrarlo se quita.

*Móvil*
- [x] El grafo (680 px en el lienzo, con hover) responde al toque y cabe a 360 px con nodos de 44 px. Si no se lee, se usa la lista: elegir un gusto
      muestra sus proyectos.
- [x] El correo y los enlaces se tocan sin acercar la pantalla.

**Depende de:** WEB-10, por los enlaces a las fichas.

**Notas (2026-12-24)**

- **Lienzo:** versión `1798091361-7def`. Los 8 gustos, 6 proyectos, 23 enlaces y las posiciones se extrajeron del tablero con un script y viven en
  `src/data/likes.json`.
- **Now:** todo el texto está en `content/now.md`. Para actualizarlo se cambian ese archivo y su `updated`; sin fecha válida, el build falla.
- **Grafo en el teléfono:** se lee, así que no se usó la lista. Va en dos columnas con nodos de 44 px. A 360 × 704 se ven a la vez el grafo, el texto
  y los enlaces. En el computador es el dibujo del tablero.
- **Spotify:** antes de cargar, la caja mide lo que ocupan su texto y sus botones. El reproductor se abre debajo de ellos, así que solo se mueve lo que
  está después (Juan, 2026-12-25; antes su espacio estaba reservado).
- **Contacto:** el CV sigue oculto (`cv: null`). LinkedIn aparece porque su dirección ya está en `lib/profile.ts`.
- **Timeline:** el enlace lleva a `/#timeline`; en el tablero, al comienzo del Home.
- **Fuente precargada en todo el sitio** (`Base.astro`): Lighthouse midió 0.87 en `/now`, porque Inter llegaba después del primer pintado y movía los
  párrafos (0.253 de desplazamiento). Con la precarga da 1.
- **Aprobado por Juan (2026-12-25):** las capturas.

---

## WEB-14 · El logo de puntos en el Home

**Como** visitante, **quiero** que el Home responda cuando lo toco, **para** quedarme a mirar.

**Ruta:** `/` · **Tablero:** `Main`

**Criterios de aceptación**
- [x] El logo 05 hecho de puntos que se apartan del puntero y vuelven a su lugar. La `J` y la `C` en el color del texto del panel; el punto, en
      acento.
- [x] En reposo no gasta: sin puntero cerca no hay cuadros de animación.
- [x] Con `prefers-reduced-motion`, o sin JavaScript, queda el logo quieto de WEB-03.
- [x] Al cargar no hay salto: el logo quieto ocupa el mismo lugar y tamaño.
- [x] Cambia bien de modo y al redimensionar.
- [x] Lighthouse sigue en 95 o más con el perfil móvil.

*Móvil*
- [x] Los puntos se apartan del dedo, y la página se desplaza normal aunque el gesto empiece sobre el logo.
- [ ] La cantidad de puntos baja con el tamaño del panel. Fluido en el teléfono de Juan; si no, menos puntos.

**Notas (2026-12-24):**

- **Casilla abierta:** la cantidad ya baja con el tamaño (2.881 puntos en un teléfono de 390 px, 5.257 en escritorio). Falta que Juan confirme en su
  teléfono que se ve fluido. Con la CPU frenada 6 veces, Chromium mantuvo 60 cuadros por segundo a 390 px, también a la velocidad doble.
- **Igual al tablero:** se comparó punto por punto con el código de `Main`, en Chromium y WebKit y en seis tamaños. Posición, opacidad, color y
  movimiento coinciden: diferencia 0.
- **Velocidad: el doble del tablero** (Juan, 2026-12-24). El resorte va a 120 pasos por segundo, igual en todas las pantallas; en el tablero son 60
  en una pantalla de 60 Hz. La cantidad de puntos y la forma del movimiento no cambian.
- Con el puntero quieto donde no hay puntos no se piden cuadros. En el tablero sí.
- Deslizar en vertical sobre el logo desplaza la página; en horizontal, aparta los puntos. Un toque también los aparta.
- Al imprimir sale el logo quieto.

**Depende de:** WEB-03.

---

## WEB-15 · El timeline interactivo

**Como** reclutador, **quiero** recorrer la trayectoria año por año, **para** entender cómo pasó de la economía a la ingeniería de IA.

**Ruta:** `/` · **Tablero:** `Main`

**Criterios de aceptación**
- [x] De 2015 a diciembre de 2026, con 7 hitos y 11 estudios y cursos, leídos del mismo archivo que la lista de WEB-03.
- [x] Si hay un empleo activo, va en el panel principal y el estudio queda en *Studying at the same time*. Un test lo comprueba en 2019, 2020, 2021,
      2024 y 2026.
- [x] Flechas para avanzar un trimestre, Inicio y Fin. Elegir un hito de la lista lleva a su fecha.
- [x] El panel de detalle tiene alto fijo: recorrerlo no mueve la página.
- [x] Ocho logos que toman el color del tema, cada uno con el nombre de la institución en texto. El de Banco de la República baja de 180 KB a 20 KB
      o menos.
- [x] Un curso sin fecha de inicio conocida dice cuándo se completó, como en el tablero.
- [x] Kinesso empieza en **noviembre de 2020** (Juan, 2026-12-24), no en octubre como dice el tablero (`2020.75`). Se corrige en el hito, en la
      lista de empleos y en la barra del gráfico.

*Móvil*
- [x] Se recorre deslizando en horizontal o tocando un hito, y el desplazamiento vertical sigue funcionando.
- [x] El gráfico y el detalle del hito caben juntos en una pantalla. Las etiquetas de los años no se enciman: se muestran menos.
- [x] La indicación dice cómo usarlo con el dedo, no `hover to travel`.

**Depende de:** WEB-03.

**Notas (2026-12-25)**

- **Lienzo:** versión `1798091361-7def`, la vigente al empezar. El gráfico se comparó con el código de `Main` cada trimestre, en oscuro y en claro, con
  Kinesso en noviembre: idéntico en 47 de 48 fechas; en diciembre de 2026 cambian unos 15 píxeles.
- **Datos:** hitos, orden, estudios y textos cuadran con `timeline.json`, salvo dos cosas. El tablero dice 2024 en el año del artículo de la tesis;
  queda **2025**, el de la cita publicada. Y Kinesso, que ya estaba decidido: su fecha vive en un solo número.
- **Fechas:** `timeline.json` no traía dónde empieza y termina cada barra; se copiaron del tablero. En los tres cursos de Bayesian Statistics solo se
  conoce cuándo se completaron: el inicio de su barra es el que dibujó el tablero.
- **La maestría nunca sale en el panel principal** (cambió en WEB-16: al elegirla, sí), igual que en el tablero: siempre hubo un empleo, y ella aparece en *Studying at the same time*. Por
  eso su descripción solo se lee en la lista sin JavaScript.
- **Teléfono:** la lista de hitos es una fila de siete botones entre el gráfico y el detalle, con nombres cortos que son **texto nuevo**: B.Sc., Itaú,
  BanRep, Kinesso, M.Sc., Dentsu y Blend. También son nuevos "swipe or tap to travel" y mostrar un año de cada dos. Los nombres de los cursos no van
  sobre el gráfico, porque el detalle los dice justo debajo.
- **La lista de WEB-03** se ve sin JavaScript y al imprimir.
- **Logos:** los ocho pesan 60 KB en total; el de Banco de la República, 16 KB.

---

## WEB-16 · Lanzamiento

**Como** Juan, **quiero** una revisión completa antes de anunciar el sitio, **para** compartirlo sin disculpas.

**Criterios de aceptación**

*Que lo encuentren*
- [x] Título y descripción propios por página, y una imagen para redes de 1200 × 630 que se lee en miniatura.
- [x] `sitemap`, `robots.txt`, `llms.txt` y datos estructurados de persona, proyectos y artículo.
- [ ] Se quita `noindex`, en el último PR, y SEO entra al gate de Lighthouse con 95 o más.

*Que funcione*
- [ ] Repaso en un iPhone y un Android reales, en vertical y horizontal, en oscuro y en claro. Los hallazgos se corrigen o quedan escritos.
- [ ] Todas las páginas recorridas solo con teclado, y las seis fichas con un lector de pantalla.
- [x] Un chequeo automático de accesibilidad sin fallas en ninguna ruta.
- [ ] Un workflow semanal revisa los enlaces externos y avisa; no frena los PRs, porque un sitio ajeno caído no es un error propio.
- [x] La impresión del Home y de una ficha sale en claro y legible.

*Que sea cierto*
- [ ] Cada cifra visible se compara con su fuente, y la fecha de medición sigue siendo correcta.
- [x] 0 textos pendientes, 0 enlaces vacíos, 0 proyectos en `draft`.
- [x] Los repos enlazados abren sin iniciar sesión.

**Depende de:** todas las anteriores, y de Juan: CV y LinkedIn, o la decisión de lanzar sin ellos.

**Notas (2026-12-29, primer PR)**

- **El timeline termina en el mes del build,** por pedido de Juan. El gráfico llega hasta el final de ese año. Se probó con builds de enero y de diciembre
  de 2027. Sin un build nuevo, el sitio publicado se queda en el mes del último. El empleo actual ya no tiene fecha de fin (`"to": null`).
- **Al elegir "M.Sc." sale la maestría,** con el empleo debajo y el título nuevo *At the same time*. Vale para el botón, para la lista y para su
  cuadro en el gráfico. Al deslizar o con el teclado, la regla no cambia: primero el empleo.
- **La imagen para redes** es `public/social.png`, una para todo el sitio. `just social` la vuelve a dibujar.
- **Teclado:** una prueba recorre cada ruta con Tab en Chromium: llega a todos los controles y ninguno queda tapado. **Falta el lector de pantalla** en
  las seis fichas; por eso la casilla sigue abierta.
- **Accesibilidad:** axe en cada ruta, a 1440 y 390 px, en oscuro y en claro. Única excepción: *care*, *patience* y *breaks*.
- **Enlaces externos:** `links.yml` corre los lunes. Si algo falla, GitHub envía un correo. LinkedIn y la editorial del artículo rechazan a los
  programas (999 y 403), así que esos dos solo se comprueban a mano. La casilla se marca tras su primera corrida, que necesita el sitemap publicado.
- **Impresión:** los gráficos salían sin barras y las cifras con una mancha alrededor. Corregido.
- **Cifras:** la casilla sigue abierta por las diferencias de Journey Analytics y por lo que no se pudo comparar; todo está en el PR.

