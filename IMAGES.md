# Guía de imágenes — Prototipo GO Galápagos

Todas las imágenes del prototipo tienen **fallback automático**. Mientras no exista el archivo en
`assets/img/`, el `<img>` dispara `onerror`, carga [`fallback.svg`](assets/img/fallback.svg:1) y
recibe la clase `.is-missing` (patrón de rayas). **El sitio es presentable sin agregar una sola
foto.**

## Reglas de producción

| Regla | Detalle |
|---|---|
| Formato | WebP (principal). AVIF como mejora progresiva opcional con `<picture>`. |
| Peso máximo | Hero ≤ 180 KB · Tarjetas ≤ 90 KB · Highlights ≤ 70 KB · OG ≤ 250 KB |
| Ancho de exportación | Hero 1920 px · Tarjetas 800 px · Highlights 600 px · OG 1200×630 px |
| Nombres | Exactamente los de la tabla. En minúsculas, guiones, sin acentos ni espacios. |
| Carpeta | Todo en `assets/img/`. Sin subcarpetas. |
| `alt` | **Ya está escrito en el HTML**. No cambiar el alt al subir la foto: el texto es parte de la evaluación SEO. |
| Licencia | Solo fotos propias, Unsplash/Pexels con licencia libre, o material del cliente. Nunca capturas de sitios competidores. |

Flujo rápido: generá o descargá la imagen → renombrala según la tabla → dejá el archivo en
`assets/img/` → recargá. El fallback desaparece solo.

---

## 1. Hero

| Archivo | Dónde se usa | Dimensiones |
|---|---|---|
| `hero-8-day-galapagos-cruise.webp` | Hero de [`itineraries/8-day-galapagos-cruise/index.html`](itineraries/8-day-galapagos-cruise/index.html:71) | 1920×1080 |
| `hero-home-galapagos-cruises.webp` | Hero de [`index.html`](index.html:51) | 1920×1080 |
| `hero-galapagos-expedition-cruise.webp` | Hero de [`cruises/index.html`](cruises/index.html:57) | 1920×1080 |
| `hero-galapagos-george-ship.webp` | Hero de [`cruises/galapagos-george/index.html`](cruises/galapagos-george/index.html:55) | 1920×1080 |
| `hero-galapagos-legend-ship.webp` | Hero de [`cruises/galapagos-legend/index.html`](cruises/galapagos-legend/index.html:55) | 1920×1080 |
| `hero-galapagos-itineraries.webp` | Hero de [`itineraries/index.html`](itineraries/index.html:57) | 1920×1080 |

**Prompt base (hero de itinerario y home):**

> Wide cinematic photograph of a small white expedition cruise ship anchored in a turquoise cove
> between stark volcanic islands in the Galapagos. Early golden-hour light, low horizon, calm water
> with a subtle ripple, black basalt cliffs in the background, no people visible. Shot on 35 mm,
> natural colours, soft haze, generous negative space in the upper two thirds for headline overlay.
> Editorial travel photography, not advertising glossy.

**Prompt (hero de página de barco):**

> Three-quarter bow view of a 100-guest expedition cruise vessel with four passenger decks, white
> hull, dark blue accent stripe and rows of balcony suites, anchored in clear Galapagos water.
> Overcast bright light, sharp detail, a single zodiac tender alongside. Documentary realism,
> no logos, no text on the hull.

---

## 2. Itinerario — un día por imagen

Carpeta: `assets/img/`. Usadas por el render dinámico de [`assets/js/itinerary.js`](assets/js/itinerary.js:1).

| Archivo | Día | Sujeto | Dimensiones |
|---|---|---|---|
| `day-01-baltra-santa-cruz.webp` | 1 | Tortuga gigante en pastizal de tierras altas | 960×640 |
| `day-02-isabela-vicente-roca.webp` | 2 | Zodiac bajo acantilados volcánicos | 960×640 |
| `day-03-fernandina-punta-espinosa.webp` | 3 | Iguanas marinas sobre lava negra | 960×640 |
| `day-04-santiago-buccaneer-cove.webp` | 4 | Playa de arena y manglar | 960×640 |
| `day-05-bartolome-pinnacle-rock.webp` | 5 | Pinnacle Rock sobre agua turquesa | 960×640 |
| `day-06-north-seymour-frigatebird.webp` | 6 | Fragata con saco rojo inflado | 960×640 |
| `day-07-espanola-gardner-bay.webp` | 7 | Lobería en playa blanca | 960×640 |
| `day-08-santa-cruz-charles-darwin.webp` | 8 | Tortuga en el centro de cría | 960×640 |

**Prompts, uno por uno:**

**Día 1 — Baltra & Santa Cruz Highlands**

> A single Galapagos giant tortoise walking through lush green highland grass on Santa Cruz Island,
> moss-covered trees and soft morning mist, shallow depth of field, natural light, low camera angle
> at tortoise eye level. Realistic wildlife photography.

**Día 2 — Isabela, Vicente Roca Point**

> A small inflatable zodiac with six passengers in life vests cruising close to dark volcanic sea
> cliffs at Vicente Roca Point, Isabela Island. Sea birds circling above, deep blue water with a
> swell, dramatic overcast light. Documentary expedition photography.

**Día 3 — Fernandina, Punta Espinosa**

> Dense colony of black marine iguanas basking on cracked black lava rock at Punta Espinosa,
> Fernandina Island. A few iguanas stacked on top of each other, stark contrast between black lava
> and pale sky. Wide angle, sharp texture detail, midday light.

**Día 4 — Santiago, Espumilla Beach / Buccaneer Cove**

> Wide golden-sand beach curving into a mangrove lagoon on Santiago Island, Galapagos, shallow
> clear water, heron standing in the shallows, tuff cliffs behind. Soft morning light, serene,
> no people.

**Día 5 — Bartolomé, Pinnacle Rock**

> Classic view of Pinnacle Rock rising from turquoise water at Bartolome Island, Galapagos, with
> a crescent beach and dark volcanic slopes behind. Bright midday light, saturated but natural
> water colour, wide landscape framing.

**Día 6 — North Seymour**

> A great frigatebird perched on a low palo santo branch with its red throat pouch fully inflated,
> North Seymour Island, Galapagos. Blurred dry scrub background, sharp feather detail, wildlife
> telephoto aesthetic.

**Día 7 — Española, Gardner Bay**

> Long white sand beach at Gardner Bay, Espanola Island, with a colony of sea lions resting at the
> waterline, one pup in the foreground. Turquoise water, bright equatorial light, wide shot,
> natural colours.

**Día 8 — Santa Cruz, Charles Darwin Research Station**

> A giant tortoise in a semi-natural enclosure at a Galapagos research and breeding centre, with
> interpretive signage blurred in the background, a caretaker's gloved hand visible at the edge of
> frame. Documentary, respectful, no tourist posing.

---

## 3. Highlights de fauna

| Archivo | Sujeto | Dimensiones |
|---|---|---|
| `highlight-marine-iguana.webp` | Iguana marina sobre lava | 600×600 |
| `highlight-blue-footed-booby.webp` | Piquero patiazul en cortejo | 600×600 |
| `highlight-giant-tortoise.webp` | Tortuga gigante | 600×600 |
| `highlight-waved-albatross.webp` | Pareja de albatros ondulado | 600×600 |

Los prompts coinciden con los de los días 3, 6, 1 y 7 respectivamente. **Encuadre cuadrado,
sujeto centrado, fondo limpio.** Se pueden reutilizar recortes de las fotos de día si el encuadre
cuadrado funciona.

---

## 4. Barcos y tarjetas

| Archivo | Dónde | Dimensiones | Prompt |
|---|---|---|---|
| `ship-galapagos-george.webp` | Tarjetas de home y hub de cruceros | 800×500 | > Expedition cruise ship at anchor photographed from a zodiac at water level, Galapagos, white hull with blue stripe, balconies visible, calm sea, bright overcast light. |
| `ship-galapagos-legend.webp` | Ídem | 800×500 | > Traditional-hull expedition cruise ship at anchor in a Galapagos channel, white hull, three passenger decks, panga alongside, volcanic shoreline behind. |
| `ship-george-deck-upper.webp` | Página del George | 800×500 | > Upper deck corridor of a modern expedition ship with balcony suite doors open onto the sea, teak decking, pool area at the far end, warm morning light, no people. |
| `ship-legend-profile.webp` | Página del George (comparativa) | 800×500 | > Full profile of an expedition cruise vessel underway in open water, slight bow wave, clear sky, sharp detail, documentary marine photography. |

---

## 5. Tarjetas de itinerario

| Archivo | Dimensiones | Prompt |
|---|---|---|
| `itinerary-western-loop.webp` | 800×500 | > Pinnacle Rock at Bartolome with turquoise water, wide landscape framing, bright natural light. |
| `itinerary-eastern-circuit.webp` | 800×500 | > Sea lion colony resting on a white sand beach in the eastern Galapagos, turquoise shallows, wide shot. |
| `itinerary-central-circuit.webp` | 800×500 | > Cracked pahoehoe lava field at Sullivan Bay, Santiago Island, with distant cinder cones, harsh midday light, wide angle. |
| `itinerary-northern-sampler.webp` | 800×500 | > Red-footed boobies nesting in dry palo santo trees on Genovesa Island, soft light, telephoto compression. |
| `legend-itinerary-western.webp` | 800×500 | > Aerial view of the western Galapagos islands with a small ship crossing a narrow channel, deep blue water, volcanic cones. |
| `legend-itinerary-northern.webp` | 800×500 | > Seabird cliffs of Genovesa Island seen from the water, steep tuff walls, boobies flying, overcast light. |
| `featured-8-day-itinerary.webp` | 800×500 | > Pinnacle Rock with a crescent beach and turquoise water, warm afternoon light, wide framing. |

---

## 6. Blog

| Archivo | Dimensiones | Prompt |
|---|---|---|
| `blog-best-time-to-visit.webp` | 1920×1080 hero + 800×500 tarjeta | > Sunset over a calm Galapagos bay, silhouetted rocky islet, seabirds in flight, warm orange and violet sky reflected in still water, no people. |
| `blog-galapagos-cruise-cost.webp` | Ídem | > Interior of an expedition ship cabin with an open balcony door framing the sea, neutral linens, wooden floor, soft daylight. No people. |
| `blog-small-vs-large-ship.webp` | Ídem | > Two vessels seen at distance in separate Galapagos bays: a small expedition ship in the foreground and a larger cruise ship far behind, clear water, documentary framing. |

---

## 7. Open Graph (para compartir en redes y WhatsApp)

| Archivo | Dimensiones | Composición |
|---|---|---|
| `og-8-day-galapagos-cruise.webp` | 1200×630 | Hero de Pinnacle Rock + texto "8-Day Galapagos Cruise Itinerary" en serif, esquina inferior izquierda |
| `og-home-galapagos-cruises.webp` | 1200×630 | Hero general + "Galapagos Cruises" |
| `og-galapagos-expedition-cruise.webp` | 1200×630 | Los dos barcos + "Galapagos Expedition Cruises" |
| `og-galapagos-george.webp` | 1200×630 | Ship hero + "M/V Galapagos George" |
| `og-galapagos-legend.webp` | 1200×630 | Ship hero + "M/V Galapagos Legend" |
| `og-galapagos-itineraries.webp` | 1200×630 | Costa volcánica + "Galapagos Cruise Itineraries" |
| `og-blog-journal.webp` | 1200×630 | Atardecer + "Galapagos Travel Journal" |

Regla de texto sobre imagen: máximo 8 palabras, tipografía serif clara, contraste ratio ≥ 4.5:1,
margen de seguridad de 64 px en todos los lados.

---

## 8. Criterios de verificación

- Ningún archivo conserva el patrón de rayas del fallback en la home
- El hero pesa menos de 200 KB y va en `preload`
- Los `alt` quedan intactos respecto al HTML entregado
- Los 8 días del itinerario tienen su imagen con el nombre exacto
- Los OG están en 1200×630 y abren bien en el validador de Facebook y de X
- Ninguna imagen lleva texto incrustado salvo las OG
- `robots.txt` deja de excluir `fallback.svg` cuando ya no se use
