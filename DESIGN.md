# DESIGN — Prototipo GO Galápagos

Arquitectura, sistema de diseño y patrones del prototipo estático del caso práctico.
Sitio de 9 páginas en inglés para el mercado de EE. UU., sin build step ni framework.

## 1. Principios de arquitectura

| Principio | Implementación |
|---|---|
| HTML semántico primero | `<main>`, `<article>`, `<section>`, `<figure>`/`<figcaption>`, `<table>` con `<caption>` y `<th scope>` |
| Sin dependencias | 0 KB de JS de terceros. Un único script propio, 9,8 KB. |
| Funciona sin JS | El itinerario tiene versión `<noscript>` en tabla y el JSON-LD replica el contenido completo |
| Degradación visual | Toda imagen tiene fallback SVG vía `onerror` + `data-fallback` |
| Un H1 por página | Verificado en las 9 páginas |
| Trailing slash consistente | `vercel.json` con `trailingSlash: true` |

## 2. Jerarquía de contenido (Hub & Spoke)

```text
/                                  hub raíz        → galapagos cruises
/cruises/                          hub de flota    → galapagos expedition cruise
/cruises/galapagos-george/         spoke producto  → luxury galapagos cruise + marca
/cruises/galapagos-legend/         spoke producto  → galapagos legend cruise
/itineraries/                      hub de rutas    → galapagos cruise itineraries
/itineraries/8-day-galapagos-cruise/  spoke ruta   → 8 day galapagos cruise
/blog/                             hub editorial
/blog/best-time-to-visit-galapagos/     spoke TOFU
/blog/galapagos-cruise-cost/            spoke MOFU
/blog/small-ship-vs-large-ship-galapagos/  spoke MOFU comparativo
```

**Regla estructural:** los itinerarios viven fuera de las páginas de barco. Un itinerario se
publica una vez y las dos páginas de barco lo enlazan. Esto es lo que evita el canibalismo que
plantea la pregunta 1 del caso.

## 3. Design tokens

Definidos como CSS custom properties en [`assets/css/styles.css`](assets/css/styles.css:17).

El sistema vigente es **"programme"**: la guía de programa de un festival de cine. Tinta negra
sobre papel blanco, escalera de grises, filete de 1 px como único recurso de separación y
fotografía cinematográfica como contenido. **No hay color de acento**: la jerarquía se resuelve
con tamaño, peso, tracking y espacio en blanco.

### Color

No hay paleta cromática: hay una escalera tonal.

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `--canvas` | `#ffffff` | Lienzo base | — |
| `--paper` | `#fafafa` | Secciones alternas | — |
| `--surface-strong` | `#f2f3f5` | Trama del fallback | — |
| `--hairline` | `#e7eaf0` | Filete de 1 px | — |
| `--hairline-strong` | `#c9ccd1` | Filete en hover / subrayado de enlace | — |
| `--ink` | `#030303` | Titulares, CTA primario, marcas | 20.4:1 con blanco |
| `--ink-soft` | `#1a1a1a` | Enlaces, texto de nav | 17.4:1 con blanco |
| `--graphite` / `--body` | `#404040` | Texto corrido | 10.4:1 con blanco |
| `--slate` / `--muted` | `#676f7b` | Texto secundario | 5.4:1 con blanco |
| `--stone` / `--ash` | `#6f7278` | Metadatos, eyebrows, captions | 4.83:1 con blanco · 4.6:1 sobre paper |
| `--scrim` | `#101010` | Velo del hero | — |
| `--footer` | `#030303` | Footer y CTA band | — |
| `--on-dark-muted` | `#b9bec6` | Texto secundario sobre negro | 9.1:1 sobre `--footer` |

**Tokens de compatibilidad.** El markup de las 10 páginas sigue escribiendo `class="btn btn--gold"`
y consumiendo `--marine`, `--teal` y `--sand`. Esas cuatro variables ahora **apuntan a la tinta**:

```css
--gold: var(--ink);
--gold-hover: var(--graphite);
--sand: var(--on-dark-muted);
--teal: var(--ink);
--marine: var(--scrim);
```

Se conservan los nombres para no reescribir el HTML de 10 páginas por un cambio de color. Antes de
agregar un componente nuevo, usar directamente `--ink`; no introducir nombres de la paleta vieja.

**Regla de contraste.** El gris de metadatos original (`#939393`) daba 3.1:1 sobre blanco y
`#999999` quedaba igual de corto: ninguno llegaba al mínimo AA de 4.5:1. Ambos se colapsaron en un
solo escalón `#6f7278`, que da 4.83:1 sobre canvas y 4.6:1 sobre paper. Cualquier gris nuevo debe
verificar los dos fondos, no uno solo.

Además, `.btn--gold` declara su color con el selector `a.btn--gold` para no perder contra el
`a:hover` global (especificidad 0,1,1). El mismo problema apareció en `.skip-link`, que quedaba a
1.0:1 en hover: se corrigió con una regla `.skip-link:hover` explícita.

### Tipografía

Una sola voz: la pila del sistema, con Inter por delante si está disponible. El tracking cerrado
hace el trabajo del display, y **nunca se usa bold** en titulares.

| Rol | Familia | Escala | Regla |
|---|---|---|---|
| Display (H1) | `--font-display` | `clamp(2.5rem, 5.2vw, 3.5rem)` | peso 400, tracking negativo, interlineado cerrado |
| H2 | Ídem | `clamp(1.75rem, 3vw, 2.25rem)` | mismo gesto |
| H3 / UI | Ídem | 1.0625rem | peso 500 |
| Body | `--font-body` | 1rem / 1.5 | tracking 0 |
| Small | Ídem | 0.9375rem | — |
| Caption | Ídem | 0.8125rem | — |
| Eyebrow | Ídem, mayúsculas, `letter-spacing: .14em` | 0.6875rem | piso de 11 px: es texto con contenido, no adorno |

El piso de 11 px se aplicó también a `.brand__sub` y `.feature__num`, que estaban en 10 px.

### Espaciado y radios

Escala de 8 px: `--sp-1` (4) a `--sp-9` (96). Radios: `--r-none` 0, `--r-xs` 4, `--r-sm` 6,
`--r-md` 8, `--r-lg` 16, `--r-full` 999.

**Regla de radios.** 0 en celdas, filas y campos; píldora completa **sólo** en controles (`.btn`,
`.skip-link`, `.nav__toggle`).

## 4. Inventario de componentes

| Componente | Selector | Archivo | Variantes |
|---|---|---|---|
| Topbar | `.topbar` | [`styles.css`](assets/css/styles.css:246) | sticky con backdrop-filter; filete transparente hasta el scroll |
| Brand | `.brand` | [`styles.css`](assets/css/styles.css:265) | emblema desnudo en `.brand__mark` (34×34); reserva `.brand__initials` con monograma GG cuando falta `logo.webp` |
| Nav | `.nav` | [`styles.css`](assets/css/styles.css:261) | con `aria-current="page"`; el CTA vive dentro de `.nav__links` |
| Menú mobile | `.nav__toggle` | [`styles.css`](assets/css/styles.css:351) | hamburguesa animada, panel desplegable bajo el topbar con el CTA a ancho completo |
| Botón | `.btn` | [`styles.css`](assets/css/styles.css:270) | `--gold`, `--ghost`, `--outline`, `--sm` |
| Hero | `.hero` | [`styles.css`](assets/css/styles.css:349) | altura normal / compacta por inline style |
| Eyebrow | `.eyebrow` | [`styles.css`](assets/css/styles.css:417) | variante con color de tinta |
| Breadcrumbs | `.breadcrumbs` | [`styles.css`](assets/css/styles.css:437) | — |
| Specs card | `.specs` | [`styles.css`](assets/css/styles.css:561) | montada 48 px sobre el hero; se anula bajo breadcrumbs |
| Sección | `.section` | [`styles.css`](assets/css/styles.css:531) | `--surface` |
| Day card | `.day` | [`styles.css`](assets/css/styles.css:571) | render dinámico, responsive a 1 columna |
| Highlight | `.highlight` | [`styles.css`](assets/css/styles.css:694) | 4 col → 2 → 1 |
| Tabla departures | `.departures` | [`styles.css`](assets/css/styles.css:756) | dentro de `.table-wrap` con scroll |
| Badge status | `.badge-status` | [`styles.css`](assets/css/styles.css:809) | `--open`, `--low` |
| FAQ | `.faq` + `<details>` | [`styles.css`](assets/css/styles.css:900) | acordeón nativo, apertura animada opcional |
| CTA band | `.cta-band` | [`styles.css`](assets/css/styles.css:884) | — |
| Card | `.card` | [`styles.css`](assets/css/styles.css:911) | grid 2 col → 1 |
| Feature | `.feature` | [`styles.css`](assets/css/styles.css:970) | 3 col → 1 |
| Footer | `.footer` | [`styles.css`](assets/css/styles.css:996) | — |
| Fallback | `.is-missing` | [`styles.css`](assets/css/styles.css:1123) | patrón de rayas |
| Skip link | `.skip-link` | [`styles.css`](assets/css/styles.css:159) | visible solo en foco |
| Reveal | `.js-reveal` / `.is-in` | [`styles.css`](assets/css/styles.css:1133) | revelado al scroll, sólo opacity + transform |

## 5. Componente: itinerario dinámico

[`assets/js/itinerary.js`](assets/js/itinerary.js:1) es la única lógica de negocio del sitio.
[`assets/js/nav.js`](assets/js/nav.js:1) y [`assets/js/motion.js`](assets/js/motion.js:1) son
progresivos: sin ellos el sitio se ve y se navega completo.

| Aspecto | Decisión |
|---|---|
| Fuente de datos | Array literal de 8 objetos con `day`, `title`, `islands`, `text`, `activities`, `img`, `alt` |
| Render | `innerHTML` a partir de plantillas de string, escapando el contenido con `escapeHtml()` |
| `alt` | Se genera por día, describiendo especie + lugar. Es contenido SEO, no decorativo. |
| Imágenes | `width`/`height` explícitos (anti-CLS), `loading="lazy"`, `decoding="async"` |
| Fallback | `data-fallback` + `onerror` que carga `fallback.svg` y agrega `.is-missing` |
| Sin JS | Bloque `<noscript>` con la tabla completa de los 8 días |
| Duplicación con JSON-LD | Intencional: el `TouristTrip` replica el contenido para que el crawler no dependa del JS |

### Capa de comportamiento

| Archivo | Responsabilidad | Sin JS |
|---|---|---|
| [`nav.js`](assets/js/nav.js:1) | Abre y cierra el panel mobile, sincroniza `aria-expanded`, cierra con Escape o clic afuera | El panel queda oculto en mobile; los enlaces siguen en el footer y el contenido |
| [`motion.js`](assets/js/motion.js:1) | Revelado al scroll con `IntersectionObserver` y animación de `<details>` | Todo el contenido visible; el acordeón abre de forma nativa instantánea |

Ambos respetan `prefers-reduced-motion: reduce`: con esa preferencia activa no se registra
ninguna animación ni se agrega la clase `.js-reveal`.

## 6. Datos estructurados

| Página | Schemas |
|---|---|
| Home | `TravelAgency`, `BreadcrumbList` |
| `/cruises/` | `ItemList`, `BreadcrumbList` |
| Barco (x2) | `Product` con `Offer`, `BreadcrumbList` |
| `/itineraries/` | `ItemList`, `BreadcrumbList` |
| Itinerario 8 días | `TouristTrip` + `ItemList` de 8 `TouristAttraction`, `FAQPage` (6 preguntas), `BreadcrumbList` |
| Blog (x3) | `BlogPosting`, `BreadcrumbList` |
| `/blog/` | `Blog`, `BreadcrumbList` |

Regla: ningún `ListItem` apunta a una URL que no existe. Las rutas sin página propia se omiten
del `ItemList` en lugar de duplicar URLs, como se corrigió en [`itineraries/index.html`](itineraries/index.html:1).

## 7. Accesibilidad

- Skip link en las 9 páginas.
- `aria-current="page"` en el ítem de navegación activo.
- `aria-label` en `<nav>` para distinguir primaria de breadcrumbs.
- FAQ con `<details>`/`<summary>` nativo: teclado y lectores de pantalla funcionan sin JS.
- Focus visible con `:focus-visible` (outline de 2 px en `--ink`) y contraste verificado en ambos
  fondos de metadatos.
- `prefers-reduced-motion` desactiva transiciones y scroll suave.
- Tablas con `<caption>` y `<th scope="col">`.

## 8. Rendimiento

| Medida | Implementación |
|---|---|
| CSS | Un archivo, 20,8 KB sin minificar |
| JS | Un archivo, 9,8 KB, con `defer` |
| Hero | `fetchpriority="high"` y `<link rel="preload">` |
| Resto de imágenes | `loading="lazy"` |
| CLS | `width`/`height` en todas las imágenes y `aspect-ratio` en contenedores |
| Fuentes | Solo fuentes del sistema: cero requests de fuentes |
| Cache | `vercel.json`: `immutable` un año en `/assets/*` |

## 9. Decisiones registradas

1. **Sin framework.** Un sitio de 10 páginas no justifica un build step; el control del HTML final
   es parte de lo que evalúa la rúbrica.
2. **Sin CSS de terceros.** Evita el bloqueo de render y las purgas inciertas.
3. **Acordeón con `<details>` en lugar de JS.** Menos peso y accesible por defecto.
4. **Fallback en SVG inline como archivo, no como data-URI.** Se cachea y se reutiliza en 20+ `<img>`.
5. **Cero color de acento.** La versión anterior usaba una paleta marina con dorado `#8f6531`. Se
   reemplazó por tinta sobre papel porque el dorado obligaba a verificar dos contrastes opuestos en
   cada uso y no aportaba jerarquía que el tamaño y el tracking no dieran. El análisis de referencia
   de [`DESIGN-airbnb.md`](DESIGN-airbnb.md:1) se usó para estructura y escala, no para color.
6. **El emblema va desnudo, sin caja.** `.brand__mark` tenía `background: var(--ink)` y el logo es
   tinta oscura sobre alfa: el resultado era negro sobre negro (1.0:1). Ahora el fondo es transparente
   cuando hay `<img>` y solo la reserva del monograma GG conserva la caja de tinta.
7. **El logo se separa por detección de bandas, no por recorte fijo.** [`scripts/process-logo.mjs`](scripts/process-logo.mjs:1)
   analiza las filas de tinta del archivo original y separa emblema / wordmark / tagline. Así el
   header usa solo el emblema y el PDF o la prensa usan `logo-lockup.webp`, sin depender de que el
   diseñador entregue dos archivos.
