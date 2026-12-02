# M/V Galapagos George — Prototipo SEO

Sitio estático de 9 páginas construido para el caso práctico de Desarrollador Web y SEO de GO
Galápagos. HTML, CSS y JS sin dependencias, sin build step y sin framework. Todo el sitio está en
inglés para el mercado de EE. UU.

## Ejecutar en local

```bash
npm install     # sólo la primera vez: instala sharp (imágenes) y marked + puppeteer-core (PDF)
npm run dev     # http://localhost:8000
```

[`scripts/serve.mjs`](scripts/serve.mjs:1) es un servidor de desarrollo sin dependencias que
replica el comportamiento de Vercel: clean URLs (`/cruises/` sirve `cruises/index.html`), 301
cuando falta la barra final, 404 real con [`404.html`](404.html:1) y cache inmutable para
`/assets/`. Con `--port=3000` cambia el puerto.

### Datos de keywords

[`keywords.csv`](keywords.csv:1) tiene las 8 keywords con volumen mensual (EE. UU., inglés), el
índice de dificultad 0–100, la intención y la página asignada. Los números son de un export de
Google Keyword Planner del 2 de diciembre de 2026, período noviembre 2025 – octubre 2026. El
export crudo del planificador no se versiona porque trae datos de la cuenta.

### Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Levanta el servidor en el puerto 8000 |
| `npm run images` | Descarga las fotos que faltan (Pexels → Openverse → Wikimedia) |
| `npm run images:force` | Vuelve a descargar todas, reemplazando las existentes |
| `npm run logo` | Convierte `assets/img/logo.jpg` en `logo.webp`, `logo-192.png`, `favicon-32.png` y `apple-touch-icon.png` |
| `npm run audit -- <url>` | Audita title, meta, canonical, H1, saltos de jerarquía, JSON-LD y `alt` de cualquier URL |
| `npm run meta` | Recorre el `sitemap.xml` publicado y marca el title o la meta description que se truncan |
| `npm run links` | Sigue cada enlace interno del sitemap y reporta los que no devuelven 200 |
| `npm run social` | Comprueba `og:image`, `twitter:card` y `twitter:image` en las 10 páginas |
| `npm run alt` | Revisa que los `alt` sean descriptivos (cuatro palabras o más) y no falte el atributo |
| `npm run domain` | Sólo muestra cuántas veces aparece el dominio placeholder (modo seco) |
| `npm run domain -- <url>` | Reemplaza el placeholder por el dominio real publicando en canonical, OG, sitemap y JSON-LD |
| `npm run pdf` | Genera el PDF de entrega desde `ENTREGABLES/02-DOCUMENTO-ENTREGA.md` |
| `npm run pdf -- --measure` | Además reporta cuánto ocupa cada sección y avisa si alguna se desborda |
| `npm run check` | `node --check` sobre todos los scripts y el JS del sitio |

### PDF de entrega

[`scripts/build-pdf.mjs`](scripts/build-pdf.mjs:1) convierte el Markdown de
[`ENTREGABLES/02-DOCUMENTO-ENTREGA.md`](ENTREGABLES/02-DOCUMENTO-ENTREGA.md:1) en el PDF que se
adjunta al mail, con el nombre que pide el enunciado:

```bash
npm run pdf
# → ENTREGABLES/Caso-practico-GO-Galapagos-Desarrollador-Web-SEO.pdf
```

No descarga ningún navegador: usa el Chrome o Edge ya instalados a través de `puppeteer-core`. En
Windows y macOS los encuentra solo; si está en una ruta rara, se indica con la variable `PDF_CHROME`.
Cada encabezado `## Página N — …` del Markdown abre una página nueva, así que el paginado del PDF
sigue al del documento.

El brief admite **5 páginas** y el script avisa si el resultado se pasa. Con `--measure` imprime la
ocupación real de cada sección a la altura útil de una A4 y el desborde horizontal de tablas y
bloques de código, que es el dato con el que se decide qué comprimir. Con `--html` deja además el
HTML intermedio, útil para revisar el paginado sin abrir el PDF.

### Logo

Dejar el archivo en **`assets/img/logo.jpg`** y correr `npm run logo`. El header lo toma solo: si
`logo.webp` no existe, muestra el monograma `GG`, así que el sitio nunca queda sin marca.

## Despliegue

### Vercel (recomendado)

```bash
npx vercel --prod
```

[`vercel.json`](vercel.json:1) ya configura `cleanUrls`, `trailingSlash: true`, cache de assets y
las redirecciones 301 desde las rutas en español de la versión anterior del PRD.

Hay dos formas de apuntar los canonical al dominio real.

**En local, antes de publicar.** Un comando reescribe los archivos y después se commitea:

```bash
npm run domain -- https://galapagos-george.vercel.app
git add -A && git commit -m "Canonical al dominio de producción" && git push
```

**En el build de Vercel.** Vercel no tiene terminal ni permite invocar scripts, pero sí ejecuta
comandos de build. El script detecta el entorno y toma la URL del proyecto por su cuenta, en este
orden: `SITE_ORIGIN`, `VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_URL`. Para activarlo hay que fijar
el comando de build en el panel del proyecto:

| Ajuste | Valor |
|---|---|
| Framework Preset | `Other` |
| Build Command | `node scripts/set-domain.mjs` |
| Output Directory | *(vacío)* |
| Install Command | *(por defecto)* |

Con `SITE_ORIGIN` definido en *Environment Variables* se controla el dominio explícitamente; sin
esa variable el build usa el dominio que Vercel asignó al proyecto. Si falta todo, el script avisa
pero **no rompe el deploy**: el sitio se publica igual, con el placeholder en los canonical.

El script normaliza la URL a origen y recorre `.html`, `.xml`, `.txt` y `.json`. Salta
`node_modules`, `.git`, `.vercel`, `.netlify` y `dist`, y no toca los `.md` porque ahí el
placeholder aparece como texto explicativo. Sin argumento entra en modo seco.

### Netlify

Sin configuración: arrastrar la carpeta al panel, o `npx netlify deploy --prod --dir .`.
Recordar activar "Pretty URLs" en la configuración del sitio para replicar el comportamiento de
Vercel.

## Estructura de URLs

| URL | Keyword principal | Archivo |
|---|---|---|
| `/` | galapagos cruises | [`index.html`](index.html:1) |
| `/cruises/` | galapagos expedition cruise | [`cruises/index.html`](cruises/index.html:1) |
| `/cruises/galapagos-george/` | luxury galapagos cruise | [`cruises/galapagos-george/index.html`](cruises/galapagos-george/index.html:1) |
| `/cruises/galapagos-legend/` | galapagos legend cruise | [`cruises/galapagos-legend/index.html`](cruises/galapagos-legend/index.html:1) |
| `/itineraries/` | galapagos cruise itineraries | [`itineraries/index.html`](itineraries/index.html:1) |
| `/itineraries/8-day-galapagos-cruise/` | 8 day galapagos cruise | [`itineraries/8-day-galapagos-cruise/index.html`](itineraries/8-day-galapagos-cruise/index.html:1) |
| `/blog/` | — | [`blog/index.html`](blog/index.html:1) |
| `/blog/best-time-to-visit-galapagos/` | best time to visit galapagos | [`blog/best-time-to-visit-galapagos/index.html`](blog/best-time-to-visit-galapagos/index.html:1) |
| `/blog/galapagos-cruise-cost/` | galapagos cruise cost | [`blog/galapagos-cruise-cost/index.html`](blog/galapagos-cruise-cost/index.html:1) |
| `/blog/small-ship-vs-large-ship-galapagos/` | galapagos small ship cruise | [`blog/small-ship-vs-large-ship-galapagos/index.html`](blog/small-ship-vs-large-ship-galapagos/index.html:1) |

## Archivos técnicos

| Archivo | Función |
|---|---|
| [`sitemap.xml`](sitemap.xml:1) | 10 URLs con prioridad y frecuencia |
| [`robots.txt`](robots.txt:1) | Permite CSS/JS, apunta al sitemap |
| [`vercel.json`](vercel.json:1) | Clean URLs, trailing slash, cache, 301 |
| [`404.html`](404.html:1) | Página de error con `noindex, follow` |
| [`favicon-32.png`](favicon-32.png:1) | Favicon principal (generado desde el logo) |
| [`apple-touch-icon.png`](apple-touch-icon.png:1) | Icono iOS |
| [`assets/js/nav.js`](assets/js/nav.js:1) | Menú hamburguesa en mobile |
| [`assets/js/motion.js`](assets/js/motion.js:1) | Revelado al scroll y acordeón animado |

## Imágenes

**El sitio funciona sin imágenes.** Cada `<img>` tiene `data-fallback` y un `onerror` que carga
[`assets/img/fallback.svg`](assets/img/fallback.svg:1). Para agregar las fotos reales, seguir la
tabla de nombres y los prompts de [`IMAGES.md`](IMAGES.md:1).

## Datos estructurados por página

| Página | Schemas |
|---|---|
| Home | `TravelAgency`, `BreadcrumbList` |
| `/cruises/` | `ItemList`, `BreadcrumbList` |
| Páginas de barco | `Product`, `BreadcrumbList` |
| `/itineraries/` | `ItemList`, `BreadcrumbList` |
| Itinerario 8 días | `TouristTrip`, `FAQPage`, `BreadcrumbList` |
| Blog (artículos) | `BlogPosting`, `BreadcrumbList` |

Validar cada página en <https://search.google.com/test/rich-results> y en
<https://validator.schema.org/> antes de entregar.

## Criterios de verificación

Lo que se controla antes de publicar una versión:

- Rich Results Test sin errores en las 10 páginas
- PageSpeed Insights móvil por encima de 90 en home y en el itinerario
- Un único `<h1>` por página, verificado sobre el HTML servido
- `alt` descriptivo en todas las imágenes
- Sitemap enviado a Search Console
- Los 301 de `/cruceros/` y `/itinerarios/` respondiendo
- Ningún enlace roto
- Menú mobile que abre, cierra con Escape y no tapa el contenido a 360 px
- Con `prefers-reduced-motion: reduce` activo no se mueve nada

## Documentación del proyecto

- [`DESIGN.md`](DESIGN.md:1) — arquitectura, tokens, componentes y capa de comportamiento
- [`IMAGES.md`](IMAGES.md:1) — nombres, tamaños y prompts de todas las imágenes
- [`assets/img/CREDITS.md`](assets/img/CREDITS.md:1) — licencias y atribución de las fotos
- [`ENTREGABLES/00-LEEME.md`](ENTREGABLES/00-LEEME.md:1) — qué se envía, en qué orden y qué queda pendiente
