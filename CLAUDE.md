# Portafolio · jdcarranzas.github.io

Sitio estático en Astro, publicado en GitHub Pages. Concepto: "cuaderno de laboratorio", sobrio y con datos medibles de cada proyecto.

**Estado:** tanda 02 cerrada: las seis fichas están publicadas. En curso, la 03 (`docs/historias/tanda-03.md`); WEB-14, el logo de puntos, se adelantó; las pestañas (WEB-11 a WEB-13) y el timeline (WEB-15) están hechos y falta WEB-16. Cómo se trabaja: `docs/historias/README.md`.

## Reglas

- **Perfil: tool.** Estándar en `../CLAUDE.md` → `ci-standard/STANDARD.md`.
- **El repo será público.** Ningún archivo, commit ni PR nombra clientes; solo empleadores. La lista de nombres vive en `.privado/`, que no
  se versiona ni se cita.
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
- **El acento marca datos vivos e interacción.** Como máximo un mosaico en `accent` y uno en `surface` por bento.
- **Asociación, no causa.** Única excepción: la ficha de la tesis, con su etiqueta de Granger.
- **Sin JavaScript** cada página se lee completa. Las islas se animan solo en pantalla y respetan `prefers-reduced-motion`.
- **Sliders:** la regla de `../CLAUDE.md`, con un solo componente compartido.
- Una historia = una rama `web-NN-<tema>` = un PR. Nada va directo a `main`: todo entra por PR (Juan, 2026-12-24).
- README, commits y código en inglés; historias, ADRs y documentación interna en español.

## Terminado significa

`just check` en verde en local, CI en verde, los criterios móviles cumplidos, y la página comparada con su tablero a 1280 px,
en oscuro y en claro. El PR trae capturas a 390 px. El PR dice qué
cambió, qué no, cómo se validó y qué queda pendiente. Una casilla que no se cumple se deja abierta con una nota.
