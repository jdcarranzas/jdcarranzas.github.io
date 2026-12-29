# Portafolio · jdcarranzas.github.io

Sitio estático en Astro, publicado en GitHub Pages. Concepto: "cuaderno de laboratorio", sobrio y con datos medibles de cada proyecto.

**Estado:** tanda 02 cerrada: las seis fichas están publicadas. De la 03 falta WEB-16, que va después de la 04. En curso, la 04, el rediseño (`docs/historias/tanda-04.md`): WEB-18 (base, Home y Projects) está hecha; siguen WEB-19 (fichas) y WEB-20 (las demás pestañas). Cómo se trabaja: `docs/historias/README.md`.

## Reglas

- **Perfil: tool.** Estándar en `../CLAUDE.md` → `ci-standard/STANDARD.md`.
- **El repo será público.** Ningún archivo, commit ni PR nombra clientes; solo empleadores. La lista de nombres vive en `.privado/`, que no
  se versiona ni se cita.
- **En la tanda 04 la referencia visual es la maqueta** de `.diseno/rediseno/` ([doce páginas](https://claude.ai/artifact/B65sJYWrnjSnafVcqPWJZh)), no el lienzo.
  Las páginas que aún no migran llevan `narrow` en `Base`: conservan el diseño anterior hasta WEB-19 y WEB-20.
- **El diseño es la fuente:** el [lienzo](https://claude.ai/artifact/6xXmhRay7DzTJDaBgTnHfA), un tablero por página. Hay una copia
  local en `.diseno/`, con los logos y su versión en `VERSION.md`; git la ignora. Juan edita el lienzo a mano: al empezar cada tanda se
  confirma con él que la copia está al día. El PR anota la versión usada. Si falta un tablero, se pide; no se reconstruye de memoria.
- **Primero el teléfono.** Se espera que la mayoría de las visitas llegue desde ahí. Cada página se construye a 390 px y luego se amplía; todo lo
  que se puede hacer con puntero se puede hacer con el dedo. El lienzo está dibujado a 1280 px: la versión móvil se decide en cada
  historia, con los criterios de `docs/historias/README.md`.
- **Del lienzo se trasladan** el marcado, el CSS y los cálculos. Se reescribe lo propio del lienzo (`{{huecos}}`, `<sc-for>`, `renderVals()`).
  Solo va la paleta Cobalto.
- **Todo lo que ve el lector va en inglés.** Lo citado de repos en español se traduce y se marca `translated from Spanish`.
- **Una cifra vive en un solo archivo.** Lo aproximado o ilustrativo lo dice en la página. No se inventan datos: si falta uno, el elemento
  no se muestra.
- **Un solo acento, `#2f2bff`, en los dos modos** (Juan, 2026-12-29). Marca datos vivos e interacción, y va también en las formas grandes y en el
  panel de la cifra principal (`.blk`). Sobre fondo oscuro da 2.6:1, así que **ningún texto va en `accent`: usa `--acc-text`**, que en oscuro es
  `ink`. El foco del teclado también lo usa. Única excepción, por pedido de Juan: *care*, *patience* y *breaks* en el título del Home; un test la nombra.
- **Bloques desfasados:** todo el ancho, con márgenes de 40 a 72 px. Un panel del tono contrario (`.inv`) corrido hasta el borde, con **una sola
  esquina redonda**. Sin líneas entre secciones: quedan las de gráficos, cajas, botones y lo seleccionado.
- **Las etiquetas van en Inter y en minúscula.** La letra de código queda dentro de los gráficos.
- **Asociación, no causa.** Única excepción: la ficha de la tesis, con su etiqueta de Granger.
- **Sin JavaScript** cada página se lee completa. Las islas se animan solo en pantalla y respetan `prefers-reduced-motion`.
- **Sliders:** la regla de `../CLAUDE.md`, con un solo componente compartido. Una diferencia: la barra y el control los dibuja `Slider.astro` en vez de
  `accent-color`, porque el navegador aclara el azul al presionar y Juan lo quiere uniforme (2026-12-29).
- **Los juguetes en puntos** son un componente, `DotToy.astro`; los cálculos están en `lib/mini.ts`.
- Una historia = una rama `web-NN-<tema>` = un PR. Nada va directo a `main`: todo entra por PR (Juan, 2026-12-24).
- README, commits y código en inglés; historias, ADRs y documentación interna en español.

## Terminado significa

`just check` en verde en local, CI en verde, los criterios móviles cumplidos, y la página comparada con la maqueta a 1440, 390 y 360 px,
en oscuro y en claro. El PR trae esas capturas. El PR dice qué
cambió, qué no, cómo se validó y qué queda pendiente. Una casilla que no se cumple se deja abierta con una nota.
