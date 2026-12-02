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

Definidos como CSS custom properties en [`assets/css/styles.css`](assets/css/styles.css:7).

### Color

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `--marine` | `#0b2b33` | Hero overlay, CTA band, marca | 14.9:1 con blanco |
| `--ink` | `#10262c` | Títulos | 13.6:1 con blanco |
| `--body` | `#3d4d51` | Texto corrido | 7.6:1 con blanco |
| `--muted` | `#6f7f83` | Metadatos, captions | 4.6:1 con blanco |
| `--teal` | `#1c6b73` | Enlaces | 5.6:1 con blanco |
| `--gold` | `#8f6531` | CTA primario (fondo), acentos, bullets | 5.15:1 con blanco · 4.90:1 sobre surface |
| `--gold-hover` | `#77522a` | Estado hover del CTA | 6.94:1 con blanco |
| `--sand` | `#e8d9c2` | Texto sobre marino, marca del logo | 10.4:1 sobre marino |
| `--surface` | `#fbf9f5` | Secciones alternas | — |
| `--hairline` | `#e4dfd5` | Bordes | — |

Paleta derivada de un análisis de referencia de Airbnb en estructura (una sola tensión cromática
de marca, canvas neutro, hairlines suaves), reemplazada por una gama marina de producto
de expedición en lugar del Rausch de marketplace.

**Regla de contraste.** El dorado se usa en dos direcciones opuestas: como fondo de botón con texto
blanco y como color de texto sobre superficie clara. El tono original `#a8793c` daba 3.84:1 con
blanco y quedaba por debajo del mínimo AA de 4.5:1, así que se oscureció a `#8f6531`, que cumple en
ambos sentidos. Cualquier ajuste futuro del dorado debe verificar los dos pares, no uno solo.

Además, `.btn--gold` declara su color con el selector `a.btn--gold` para no perder contra el
`a:hover` global (especificidad 0,1,1), que pintaba el texto del botón con `--marine`.

### Tipografía

| Rol | Familia | Escala |
|---|---|---|
| Display | `ui-serif` con fallback a Georgia/Palatino | `clamp(2rem, 4.4vw, 3.25rem)` |
| H2 | Ídem | `clamp(1.45rem, 2.4vw, 1.95rem)` |
| H3 / UI | `ui-sans-serif` | 1.0625rem |
| Body | Ídem | 1rem / 1.6 |
| Caption | Ídem | 0.8125rem |
| Eyebrow | Ídem, mayúsculas, `letter-spacing: .16em` | 0.75rem |

### Espaciado y radios

Escala de 4 px: `--sp-1` (4) a `--sp-9` (96). Radios: `--r-sm` 8, `--r-md` 14, `--r-lg` 24,
`--r-full` 999.

## 4. Inventario de componentes

| Componente | Selector | Archivo | Variantes |
|---|---|---|---|
| Topbar | `.topbar` | [`styles.css`](assets/css/styles.css:184) | sticky con backdrop-filter |
| Brand | `.brand` | [`styles.css`](assets/css/styles.css:202) | logo en `.brand__mark` con monograma GG de reserva |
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
- Focus visible con `:focus-visible` y contraste dorado sobre marino.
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

1. **Sin framework.** Un sitio de 9 páginas no justifica un build step; el control del HTML final
   es parte de lo que evalúa la rúbrica.
2. **Sin CSS de terceros.** Evita el bloqueo de render y las purgas inciertas.
3. **Acordeón con `<details>` en lugar de JS.** Menos peso y accesible por defecto.
4. **Fallback en SVG inline como archivo, no como data-URI.** Se cachea y se reutiliza en 20+ `<img>`.
5. **Paleta marina en lugar de marketplace literal.** El análisis de referencia se usó para la
   estructura y la escala, no para el color: el producto es expedición, no marketplace.
