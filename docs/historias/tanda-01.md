# Tanda 01 · Sitio publicado de punta a punta, con una ficha

**Estado:** lista para ejecutar (2026-12-24).

**Objetivo de la tanda:** al cerrarla, `https://jdcarranzas.github.io` muestra el Home, la lista de proyectos y la ficha de la tesis, y cada
cambio en `main` se publica solo si pasa los gates. Las demás fichas repiten un camino ya probado.

Orden obligatorio: WEB-01 → WEB-02 → WEB-03 → WEB-04.

**Toda página cumple los [criterios móviles](README.md#criterios-móviles-de-toda-página)**, además de los de su historia.

**Diseño de referencia:** versión `1798091361-7def` del lienzo (2026-12-24). Tableros: `Main`, `Projects`, `BayesianPanels` y `PageEnd`.

## Decisiones

| # | Decisión | Estado |
|---|---|---|
| D1 | **La carpeta es `portfolio-ui`; el repo de GitHub, `jdcarranzas.github.io`.** Con ese nombre exacto el sitio queda en la raíz. Si el repo se llamara `portfolio-ui`, la dirección sería `/portfolio-ui/` y todos los enlaces llevarían ese prefijo | decidido (Juan, 2026-12-24) |
| D2 | **Oscuro por defecto y claro con el interruptor.** No se sigue la preferencia del sistema; al imprimir, siempre claro | se aplica salvo que Juan diga otra cosa antes de WEB-02 |
| D3 | **Menú en el teléfono:** un botón `menu` que despliega la lista, con `<details>` nativo. En el lienzo el menú se parte en renglones y el encabezado ocupa 207 px a 390 px de ancho | propuesta técnica |
| D4 | **Las cifras de las cards son las de las fichas** (tabla de WEB-03). Tres del Home no coinciden hoy | se aplica salvo que Juan diga otra cosa antes de WEB-03 |
| D5 | **El sitio se despliega desde WEB-01, con `noindex` hasta el lanzamiento (WEB-16).** Quien tenga la dirección lo ve; los buscadores no lo listan | decidido (Juan, 2026-12-24) |
| D6 | **CI con `infra.yml@v1`, perfil tool.** No existe `node.yml` y no hace falta: los gates son recetas del `justfile`, como en Siembra Futuro. Costo: `infra.yml` exige un `Dockerfile` | propuesta técnica |
| D7 | **El despliegue es un job del mismo `ci.yml`, con `needs` sobre los gates.** Un workflow aparte publicaría aunque el CI fallara | propuesta técnica |
| D8 | **Los nombres privados se buscan en un job propio.** `infra.yml` no pasa secrets a las recetas, así que ese chequeo no puede vivir en `just regression` | propuesta técnica |
| D9 | **Islas en TypeScript sin framework.** Los juguetes del lienzo son canvas y SVG; no hace falta cargar una librería | propuesta técnica |
| D10 | **Primero el teléfono** (Juan, 2026-12-24): se espera que la mayoría de las visitas llegue desde ahí. Se construye a 390 px y se amplía; en móvil el diseño no copia el lienzo, lo adapta | decidido |
| D11 | **AI News Agent se publica como las demás fichas** (Juan, 2026-12-24) | decidido |

---

## WEB-01 · Una página mínima, publicada y con gates

**Como** Juan, **quiero** que cada cambio en `main` se publique solo si pasa los chequeos, **para** descubrir los problemas de despliegue el
primer día y no el último.

**Criterios de aceptación**

*Repo*
- [x] Repo público según D1, creado desde esta carpeta. `README.md` en inglés con las cinco secciones del estándar.
- [x] Astro con TypeScript estricto y pnpm. Lockfile versionado, Node LTS y las imágenes de Docker fijadas por digest.
- [x] `astro.config.mjs` con `site: 'https://jdcarranzas.github.io'` y sin `base`.
- [x] La página mínima lleva nombre, una línea y enlace a GitHub, sin enlaces vacíos.

*Gates*
- [x] `just check` corre las seis etapas, igual en Windows (Git Bash) y en Linux, y solo pide `bash`, `git`, `docker` y `just`:

      | Receta | Corre |
      |---|---|
      | `hygiene` | gitleaks y los scripts de `ci-standard@v1` |
      | `format` | Prettier |
      | `lint` | ESLint |
      | `types` | `astro check` |
      | `test` | Vitest, con JUnit en `reports/junit.xml` |
      | `regression` | build, enlaces internos, contenido prohibido, pruebas móviles y Lighthouse |

- [x] **Contenido prohibido:** falla si el HTML publicado tiene `href="#"` o un texto pendiente como `[STATUS]`. El patrón es corchete seguido
      de mayúsculas: no debe marcar intervalos como `[4.1, 5.0]`, y un test lo prueba.
- [x] **Pruebas móviles** con Playwright en WebKit y Chromium, a 360 y 390 px, sobre todas las rutas: sin desplazamiento lateral, zonas táctiles de
      44 px y textos de 11 px o más. Una página nueva entra sola a la prueba.
- [x] **Lighthouse ≥ 95 con el perfil móvil** en rendimiento, accesibilidad y buenas prácticas, con la mediana de tres corridas.
      SEO entra en WEB-16, porque `noindex` lo baja a propósito.
- [x] El `Dockerfile` es multi-stage, sin root, y sirve `dist/`. `regression` prueba contra ese mismo servidor.

*CI y despliegue*
- [x] `ci.yml` llama a `infra.yml@v1` con `profile: tool`, y agrega dos jobs: `private-names` y `deploy`.
- [x] `private-names` busca en archivos y commits los nombres de un secret. Si encuentra uno, dice el archivo o el commit pero **nunca el
      nombre**, porque el log es público. Si el secret falta en `main`, falla. En local usa `.privado/`.
- [x] `deploy` corre solo en `main`, después de `ci` y `private-names`, con los permisos `pages: write` e `id-token: write` solo en ese job.
      Acciones fijadas por SHA.
- [x] Prueba del freno: un PR con un `href="#"` y otro con un bloque de 600 px de ancho fijo dejan
      `regression` en rojo y no se publica nada. Quedan enlazados en la evidencia.
- [x] `https://jdcarranzas.github.io` responde 200 y lleva `noindex`.

**Evidencia (2026-12-24):**

- CI y despliegue en verde: [run](https://github.com/jdcarranzas/jdcarranzas.github.io/actions/runs/51620592394).
- Freno: [PR #1](https://github.com/jdcarranzas/jdcarranzas.github.io/pull/1) (`href="#"`) y [PR #2](https://github.com/jdcarranzas/jdcarranzas.github.io/pull/2) (bloque de 600 px) quedaron con `regression` en rojo y sin
  despliegue. No se fusionan.
- El primer despliegue falló: `deploy-pages` no encontró el artefacto recién subido en su mismo job. Por eso el sitio se empaqueta en un job
  aparte, `package`, y los permisos de Pages siguen solo en `deploy`.

**Pasos de Juan:** aprobar la creación del repo público, Settings → Pages → Source: *GitHub Actions*, y crear el secret con los nombres.

**Fuera de alcance:** diseño, dominio propio. **Depende de:** —.

---

## WEB-02 · El sistema visual en todas las páginas

**Como** visitante que abre el sitio en el teléfono, **quiero** leerlo sin hacer zoom ni perder media pantalla en el menú, **para** concentrarme en
el contenido.

**Criterios de aceptación**

*Tokens y tipografía*
- [x] Los diez colores del lienzo viven solo en `tokens.css`, registrados con `@property`. Ningún otro archivo escribe un color.

      | Token | Oscuro | Claro |
      |---|---|---|
      | `bg` | `#141414` | `#ECE9E3` |
      | `ink` | `#ECE9E3` | `#1A1A1A` |
      | `muted` | `#A3A69C` | `#55594F` |
      | `surface` | `#3B3B46` | `#5C6456` |
      | `on` | `#ECE9E3` | `#F2F0EA` |
      | `accent` | `#8B88FF` | `#2F2BFF` |
      | `line` | `#2E2E2C` | `#D6D2C9` |
      | `card` | `#1C1C1B` | `#F6F4EF` |
      | `shadow` | `#8B88FF` | `#1A1A1A` |
      | `onacc` | `#141414` | `#FFFFFF` |

- [x] Un test comprueba contraste ≥ 4.5:1 en los pares de texto. Calculado hoy sobre `ink`, `muted`, `accent`, `on` y `onacc`, el más bajo es
      5.4:1 (`on` sobre `surface`, en claro).
- [x] Newsreader, Inter y JetBrains Mono salen del propio sitio: 0 peticiones a Google Fonts.
- [x] Los títulos se ajustan al ancho con `clamp()`: en escritorio miden lo del lienzo (60 y 54 px). A 390 px, el título del Home no pasa de 240 px
      de alto y ninguna palabra se sale de su caja.
- [x] Márgenes laterales de 20 px en el teléfono y 40 px en escritorio.

*Tema*
- [x] Cambia en 0.45 s, o de inmediato con `prefers-reduced-motion`. La elección se recuerda al volver.
- [x] **El modo es uno solo para todo el sitio:** al cambiarlo en una página, las demás abren en ese modo, y las que ya estén abiertas en otra
      pestaña cambian también. En el lienzo cada tablero guardaba el suyo. Una prueba lo cambia en una ruta y lo comprueba en todas.
- [x] Al recargar en claro no hay un destello oscuro.
- [x] La impresión sale en claro aunque la pantalla esté en oscuro.

*Piezas comunes*
- [x] Encabezado fijo con logo, ruta actual, menú e interruptor. La página actual lleva `aria-current`.
- [x] El menú solo muestra páginas que existen. **Lab** no aparece.
- [x] A 390 px el encabezado mide 72 px o menos, con logo, ruta e interruptor a la vista y el menú según D3. Se abre y se cierra con el dedo y con
      teclado, y se cierra al elegir una página.
- [x] Con la pantalla en horizontal el encabezado deja de ser fijo, porque ahí el alto es lo que falta.
- [x] Botón, card y mosaico, con hover de sombra dura y el mismo efecto con foco de teclado. Al tocar hay respuesta
      visible, y el hover no se queda pegado.
- [x] Pie con el SHA corto y la fecha, escritos por el build.
- [x] Favicon del logo, legible a 16 px, y una página 404 sobria con encabezado y pie.

**Notas (2026-12-24):**

- El menú del Home está vacío, y por eso no se muestra, hasta que exista `/projects` (WEB-03). Hoy se ve en la 404, con `← Home`, como en los
  tableros de las otras páginas.
- El menú pasa a botón por debajo de 960 px: con las cinco páginas, el nombre de una ficha y el interruptor no caben en menos.
- Card y mosaico aún no se usan en ninguna página: las pruebas los insertan en la 404 con los estilos reales.
- La imagen de nginx pasó a `mainline-alpine-slim`: la estable seguía con las 5 vulnerabilidades críticas y esta tiene 0.
- Los colores van con valores directos por tema, sin `light-dark()`: donde no existe (iOS anterior a 17.5, Chrome anterior a 123), los tokens
  registrados caían a `transparent`. Una prueba falla si el CSS publicado lo usa.
- Las rutas del menú se comparan con las de las historias en una prueba.

**Fuera de alcance:** las otras tres paletas del lienzo, el logo de puntos. **Depende de:** WEB-01, D2.

---

## WEB-03 · Encontrar un proyecto y creerle a su cifra

**Como** reclutador, **quiero** ver qué ha construido Juan y filtrar por lo que me interesa, **para** abrir el proyecto correcto sin leerlos
todos.

**Criterios de aceptación**

*Una sola fuente*
- [x] Un archivo por proyecto en `content/projects/`, con esquema validado: título, pilar, perfil, año, descripción, cifra, etiqueta de la
      cifra, repo, orden y `draft`. Un campo faltante rompe el build y nombra el archivo.
- [x] Home, `/projects` y el cierre leen de ahí. Un test falla si una cifra de card aparece escrita en una plantilla.
- [x] Cifras (D4):

      | Proyecto | Hoy en el Home | Queda |
      |---|---|---|
      | Siembra Futuro | 20 · AI failures logged | **36/36** · broken rules caught |
      | IncidentOps | 6/6 · injection cases held | igual |
      | AI News Agent | 0.968 · filter F1 | igual |
      | Keycloak | 4 · CI workflows | **0/180** · failed logins, one replica down |
      | Journey Analytics | 0 · diffs vs verifiers | igual |
      | Tesis | 97.9% · coverage for Π | **98%** · long-run coverage, 100+ weeks |

- [x] Un proyecto en `draft` no genera página. Su card se ve sin enlace y con la nota `page in progress`.

*Projects*
- [x] Los seis proyectos y los dos anteriores (RunForestRun y lyrics_generator), en el orden del tablero.
- [x] Se filtra por pilar o por habilidad. Al elegir una habilidad, cada fila muestra su evidencia y el conteo se anuncia a lectores de
      pantalla. Una habilidad sin proyecto visible no aparece.
- [x] En el teléfono los filtros no empujan la lista fuera de la vista: los pilares quedan visibles y las 14 habilidades, en un selector nativo.
- [x] El filtro queda en la URL, para poder compartirlo.
- [x] Sin JavaScript se ven todos los proyectos y no se muestran los filtros.

*Home*
- [x] Hero, tres pilares, seis cards y timeline, con los textos del tablero. El logo del hero va quieto.
- [x] A 390 × 844 se ven, sin desplazarse, el título, la frase de presentación y el primer botón. El logo va después del texto.
- [x] Las indicaciones que hablan de hover, como `hover a card`, no salen en pantallas táctiles.
- [x] El timeline es una lista con sus hitos, estudios y cursos. WEB-15 le agrega el movimiento, y esta lista queda como versión sin JavaScript.
- [x] CV, LinkedIn y `[STATUS]` aparecen solo si existe el dato. GitHub enlaza a `https://github.com/jdcarranzas`.

**Notas (2026-12-24):**

- El cierre ("Keep looking around") llegó en WEB-04, con el mismo `ProjectCard`.
- Los seis proyectos están en `draft`, así que ninguna card enlaza todavía. Al pasar uno a `draft: false` sin su página, la prueba de enlaces falla.
- Cada proyecto guarda dos textos, los de los tableros `Main` (card) y `Projects` (lista), porque no son iguales. La cifra es una sola.
- Lo que un proyecto no tiene se escribe `null`; omitirlo rompe el build. Los dos anteriores no llevan cifra ni perfil.
- `hover a card` y `hover to travel` no salen en ninguna pantalla: aún no hay nada que reaccione. Vuelven, solo con puntero, en WEB-04 y WEB-15.
- El timeline muestra 7 hitos y 9 cursos. Los dos títulos universitarios ya son hitos y no se repiten; el archivo guarda los 11 estudios.
- El CV no sale porque falta; se agrega en `src/lib/profile.ts`. LinkedIn y el estado entraron con WEB-04.

**Fuera de alcance:** logo de puntos y timeline interactivo. **Depende de:** WEB-02, D4.

---

## WEB-04 · La ficha de la tesis, plantilla de las demás

**Como** colega técnico, **quiero** ver la evidencia de un proyecto antes que su relato, y poder mover algo, **para** decidir si le creo.

Va primero la tesis porque su juguete tiene los problemas de canvas ya conocidos: si la plantilla lo resuelve, resuelve los otros.

**Criterios de aceptación**

*Plantilla*
- [x] `/projects/bayesian-cointegrated-panels` con bento, índice lateral fijo, seis secciones y cierre. La plantilla no contiene nada propio de
      la tesis.
- [x] El índice marca la sección visible. En el teléfono es una lista plegada sobre la narrativa, no una columna fija.
- [x] En el teléfono el bento va en una columna; las métricas cortas, de a dos. El orden de lectura es el mismo que en escritorio.
- [x] "Keep looking around" muestra tres proyectos al azar, nunca el actual ni repetidos, sin salto visible. Sin JavaScript quedan tres fijos.
      Mientras haya menos de tres fichas publicadas, muestra las que haya.
- [x] Los datos de la ficha están en `src/data/<slug>.json`, con su origen y fecha de medición; las siguientes fichas siguen ese formato.
- [ ] La card de la tesis en el Home ya enlaza.

*Juguete "la correa del equilibrio"*
- [x] Un test comprueba que, tras un *shock spend*, sessions llega al 90 % en **10, 4 y 7 semanas** (canales 1, 2 y 3).
- [x] En el teléfono, los botones van juntos y al alcance del pulgar, la simulación debajo y el FEVD después. Al pulsar *shock spend* se ve la
      reacción sin tener que desplazarse.
- [x] Las etiquetas de los canvas se leen a 390 px: 11 px o más, sin encimarse.
- [x] Cambiar de canal reinicia la simulación y actualiza el FEVD.
- [x] Los dos canvas quedan con los colores correctos después de cambiar de modo, redimensionar o volver a la pestaña. En el lienzo fallaba.
- [x] Se anima solo en pantalla. Con `prefers-reduced-motion` muestra el estado final. Los botones funcionan con teclado.
- [x] Cada canvas tiene un texto alternativo con el dato, no solo con el nombre del gráfico.

*Honestidad de los datos*
- [x] Se conservan las tres notas: simulación ilustrativa y no datos del cliente; FEVD aproximado, leído de las figuras 3 a 5; y precedencia de
      Granger, no un experimento controlado.
- [x] La fila de la tabla 1 con RMSE menor que MAE no se usa.
- [x] El botón al paper abre el DOI y dice que el acceso es del editor.

**Notas (2026-12-24):**

- **Casilla abierta:** la card enlazará cuando Juan apruebe §02, §04 y §06 y el proyecto pase a `draft: false`. Es el único cambio que falta.
- **Fichas en `draft`:** el sitio publicado no las tiene. `just serve drafts` las muestra en local, y `just regression` prueba las dos versiones,
  así que una ficha pasa todos los gates antes de publicarse.
- **SVG en vez de canvas.** Los colores salen del CSS: el cambio de modo, el tamaño, la impresión y la vuelta a la pestaña no piden repintar. Las
  etiquetas son texto HTML, no se encogen, y sin JavaScript el juguete se ve ya asentado.
- **Una ficha nueva** es `src/sheets/<slug>.astro`, con los mosaicos y las secciones, más `src/data/<slug>.json`. La plantilla es
  `src/layouts/Sheet.astro`.
- Hoy no hay otra ficha publicada, así que "Keep looking around" no se muestra. Se probó con cuatro fichas de mentira.
- Las notas del juguete dicen `simulation` y `forecast error` donde el tablero dice `left` y `right`, porque en el teléfono van una sobre otra.
- La fecha de medición es el año del artículo: no consta cuándo se leyó el FEVD de las figuras.

**Fuera de alcance:** reemplazar el FEVD aproximado por las salidas de R. **Depende de:** WEB-03 y la lectura de Juan de §02, §04 y §06.

---

## Lo que falta de Juan en esta tanda

| Qué | Para | Si no llega |
|---|---|---|
| Decir si cambia D2 o D4 | WEB-02, WEB-03 | Se aplican como están |
| Pages en *GitHub Actions* y el secret | WEB-01 | No se publica |
| CV en PDF | WEB-03 | Se publica sin él |
| Abrir el sitio en su teléfono | Cierre de la tanda | La tanda queda abierta |
| Leer §02, §04 y §06 de la tesis | WEB-04 | La ficha queda en `draft` |
