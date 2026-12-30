# Historias de usuario

Se trabajan por **tandas** de 3 a 8. Una historia = una rama `web-NN-<tema>` = un PR. Al cerrar una tanda se revisa el resultado, se ajusta el
`CLAUDE.md` y se detalla la siguiente.

| Tanda | Tema | Historias | Estado |
|---|---|---|---|
| [01](tanda-01.md) | Sitio publicado de punta a punta, con una ficha | WEB-01 a WEB-04 | lista para ejecutar |
| [02](tanda-02.md) | Las otras cinco fichas | WEB-05 a WEB-10, y WEB-06b | cerrada (2026-12-24) |
| [03](tanda-03.md) | Pestañas, Home vivo y lanzamiento | WEB-11 a WEB-16 | en curso: WEB-16, primer PR hecho; falta el último, que quita `noindex` |
| [04](tanda-04.md) | Rediseño: bloques desfasados | WEB-18 a WEB-20 | historias hechas (2026-12-29); falta la revisión de Juan en su teléfono |
| [Después](backlog.md) | Métricas automáticas, Lab, visitas, dominio | WEB-17 en adelante | ideas |

**Fuera de orden:** WEB-14 (tanda 03) se hizo antes de la tanda 02, por decisión de Juan (2026-12-24). Solo dependía de WEB-03.

## Cómo se ejecutan

1. Claude Code se abre **dentro** de `portfolio-ui/`. Lee `CLAUDE.md`, este archivo y la tanda.
2. Hace **una** historia: rama, código, `just check`, PR con evidencia. Marca las casillas que cumplió y anota las que no.
3. **Se detiene.** Juan revisa, fusiona y autoriza la siguiente.
4. Al cerrar la tanda se corrige la siguiente con lo aprendido, antes de empezarla.

Si un criterio resulta imposible o contradice el tablero, se para y se pregunta: no se cambia el criterio para ponerlo en verde.

## Para quién se construye

Se espera que la mayoría llegue **desde el teléfono**, así que las cuatro personas se leen con esa pantalla en mente.

| Persona | Qué busca | Qué la haría irse |
|---|---|---|
| **Reclutador** | Saber en segundos quién es Juan, qué hace y cómo contactarlo | Un botón que no lleva a nada, una página lenta |
| **Colega técnico** | Evidencia: qué se midió, cómo y con qué límites | Una cifra sin origen o que cambia entre páginas |
| **Curioso** | Jugar con algo y entender una idea sin ser del área | Un juguete que no responde al dedo o que se sale de la pantalla |
| **Juan** | Publicar un cambio sin miedo a romper algo | Editar el mismo dato en tres lugares |

## Criterios móviles de toda página

Valen para cada historia con interfaz, además de los suyos. WEB-01 y WEB-02 los convierten en pruebas automáticas.

- [ ] **Cabe:** a 360 y 390 px la página no se desplaza hacia los lados.
- [ ] **Se lee:** el texto corrido mide 16 px o más, y ningún texto baja de 11 px. Los títulos se reducen; no se cortan ni llenan la pantalla.
- [ ] **Se toca:** botones, menú y controles miden al menos 44 × 44 px. Los enlaces dentro de un párrafo son la excepción.
- [ ] **Nada depende del hover:** lo que aparece al pasar el puntero también aparece al tocar.
- [ ] **El juguete se usa con el dedo** y no atrapa el desplazamiento de la página.
- [ ] **El juguete tiene versión angosta:** se reordena en vertical. Encogerlo hasta que no se lea, o esconderlo tras un desplazamiento lateral,
      no cuenta.
- [ ] **Carga rápido:** Lighthouse ≥ 95 con el perfil móvil.
- [ ] **Funciona en Safari y en Chrome:** pruebas en WebKit y Chromium. Juan lo revisa además en su teléfono antes de cerrar la tanda.

### Punto de partida

Medido el 2026-12-24 sobre los tableros a 390 px. Es aproximado: sin las fuentes del sitio y sin ejecutar los juguetes.

| Hallazgo | Medida | Se resuelve en |
|---|---|---|
| Encabezado fijo | 207 px de alto o más, una cuarta parte de una pantalla de 844 px | WEB-02 |
| Título del Home | 60 px de letra, unos 504 px de alto | WEB-02, WEB-03 |
| Título de la tesis | más ancho que su mosaico (272 px en 252) | WEB-02, WEB-04 |
| Márgenes laterales | 40 px por lado, igual que en escritorio | WEB-02 |
| Enlaces del menú | menos de 44 px de alto en los 12 tableros | WEB-02 |
| Mapa del sistema (tres fichas) | 664 px de ancho fijo | WEB-06 |
| Evals de Siembra Futuro | 920 px | WEB-07 |
| Verdad plantada de Journey Analytics | 820 px | WEB-08 |
| Bandeja de IncidentOps | 720 px | WEB-09 |
| Infinito de How I work with AI | 900 px | WEB-12 |
| Grafo de About | 680 px, y sus nodos responden al hover | WEB-13 |

## Formato

**Como / quiero / para**, criterios de aceptación verificables, fuera de alcance y dependencias.
