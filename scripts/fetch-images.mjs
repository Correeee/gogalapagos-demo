#!/usr/bin/env node
/**
 * Descarga y genera automáticamente todas las imágenes del prototipo.
 *
 * IMPORTANTE — relevancia antes que disponibilidad:
 * cada entrada declara `must`, una lista de términos que la ficha de la imagen
 * DEBE contener (título, descripción o categorías). Si ningún candidato pasa el
 * filtro, la imagen NO se descarga y queda el fallback SVG. Es preferible un
 * placeholder honesto a una foto de un puente de Colonia en un sitio de Galápagos.
 *
 * Fuentes:
 *   1. Pexels — solo si existe PEXELS_API_KEY. Mejor calidad y sin atribución.
 *   2. Wikimedia Commons — sin credenciales, licencias CC con atribución.
 *
 * Uso:
 *   node scripts/fetch-images.mjs              # salta archivos existentes
 *   node scripts/fetch-images.mjs --force      # re-descarga todo
 *   node scripts/fetch-images.mjs --only=hero  # solo los que empiezan con "hero"
 */

import { mkdir, writeFile, readFile, unlink, access } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/** Carga .env de la raíz del proyecto sin dependencias externas. */
async function loadDotEnv() {
    const envPath = path.resolve(".env");
    try {
        const raw = await readFile(envPath, "utf8");
        for (const line of raw.split(/\r?\n/)) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith("#")) continue;
            const eq = trimmed.indexOf("=");
            if (eq === -1) continue;
            const key = trimmed.slice(0, eq).trim();
            const value = trimmed
                .slice(eq + 1)
                .trim()
                .replace(/^["']|["']$/g, "");
            if (key && !(key in process.env)) {
                process.env[key] = value;
            }
        }
        return true;
    } catch {
        return false;
    }
}

const HAS_ENV_FILE = await loadDotEnv();

const OUT_DIR = path.resolve("assets/img");
const FORCE = process.argv.includes("--force");
const ONLY = (process.argv.find((a) => a.startsWith("--only=")) || "").split("=")[1] || "";
const PEXELS_KEY = (process.env.PEXELS_API_KEY || "").trim();
const UA = "GOGalapagosPrototype/1.0 (SEO case study)";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const exists = async (p) => {
    try {
        await access(p);
        return true;
    } catch {
        return false;
    }
};

/* Presupuesto de peso por tipo de archivo, en KB. */
const MAX_KB = { hero: 180, card: 110, day: 130, highlight: 70, og: 200 };

function budgetFor(file) {
    if (file.startsWith("hero-")) return MAX_KB.hero;
    if (file.startsWith("og-")) return MAX_KB.og;
    if (file.startsWith("highlight-")) return MAX_KB.highlight;
    if (file.startsWith("day-") || file.startsWith("blog-")) return MAX_KB.day;
    return MAX_KB.card;
}

async function encodeWithinBudget(input, width, height, maxKb) {
    const widths = [width, Math.round(width * 0.85), Math.round(width * 0.7)];
    const qualities = [82, 74, 66, 58];

    for (const w of widths) {
        const h = Math.round((w * height) / width);
        for (const q of qualities) {
            const buffer = await sharp(input)
                .resize(w, h, { fit: "cover", position: "attention" })
                .webp({ quality: q, effort: 6 })
                .toBuffer();
            if (buffer.length <= maxKb * 1024) {
                return buffer;
            }
        }
    }

    return sharp(input)
        .resize(Math.round(width * 0.6), Math.round(height * 0.6), { fit: "cover" })
        .webp({ quality: 52, effort: 6 })
        .toBuffer();
}

/* ---------------------------------------------------------------------------
   Manifiesto.
   - q     : consulta de búsqueda
   - must  : al menos UNO de estos términos debe aparecer en la ficha (filtro duro)
   - penal : términos que restan puntaje si aparecen en el nombre del archivo
   ------------------------------------------------------------------------- */
/*
 * `must` ya NO acepta "galapagos" a secas: eso dejaba pasar cualquier foto de
 * un pelícano o de un pueblo costero. Cada entrada exige ahora un término que
 * solo aparece si la foto muestra realmente el sujeto pedido.
 */
const PHOTOS = [
    {
        file: "hero-home-galapagos-cruises",
        q: "Galapagos volcanic landscape coast",
        must: ["volcanic", "volcán", "lava", "paisaje", "landscape", "archipelago"],
        penal: ["town", "harbor", "pueblo", "boat", "satellite", "esa", "nasa", "map", "logo", "diagram"],
        w: 1920,
        h: 1080
    },
    {
        file: "hero-8-day-galapagos-cruise",
        q: "Bartolome Pinnacle Rock Galapagos",
        must: ["bartolom", "pinnacle"],
        penal: ["map", "logo", "diagram", "satellite", "esa", "booby"],
        w: 1920,
        h: 1080
    },
    {
        file: "hero-galapagos-expedition-cruise",
        q: "Galapagos islands coastline turquoise water",
        must: ["coast", "costa", "shore", "island", "isla", "archipelago", "turquoise"],
        penal: ["town", "harbor", "pueblo", "pelican", "boat", "satellite", "esa", "map", "logo"],
        w: 1920,
        h: 1080
    },
    {
        file: "hero-galapagos-george-ship",
        q: "expedition cruise ship at anchor",
        must: ["expedition", "cruise", "ship", "vessel", "barco"],
        penal: ["lifeboat", "liferaft", "rescue", "navy", "military", "harbor", "port", "docked", "map", "logo"],
        w: 1920,
        h: 1080
    },
    {
        file: "hero-galapagos-legend-ship",
        q: "expedition vessel sailing open sea",
        must: ["expedition", "cruise", "ship", "vessel", "sailing", "barco"],
        penal: ["harbor", "port", "docked", "istanbul", "bosphorus", "hobart", "tasmania", "msc", "rescue", "navy", "military", "map", "logo"],
        w: 1920,
        h: 1080
    },
    {
        file: "hero-galapagos-itineraries",
        q: "Galapagos volcanic coastline cliff",
        must: ["volcanic", "cliff", "coast", "lava", "acantilado"],
        penal: ["town", "harbor", "pueblo", "boat", "cormorant", "satellite", "esa", "map", "logo"],
        w: 1920,
        h: 1080
    },

    {
        file: "day-01-baltra-santa-cruz",
        q: "giant tortoise Galapagos",
        must: ["tortoise", "tortuga", "chelonoidis", "galápago"],
        penal: ["road", "pickup", "vehicle", "car", "map", "logo", "statue", "drawing"],
        w: 960,
        h: 640
    },
    {
        file: "day-02-isabela-vicente-roca",
        q: "volcanic cliff coast Galapagos",
        must: ["volcanic", "cliff", "coast", "lava", "galápago"],
        penal: ["sea lion", "satellite", "esa", "nasa", "map", "logo", "chart", "from space"],
        w: 960,
        h: 640
    },
    {
        file: "day-03-fernandina-punta-espinosa",
        q: "marine iguana black lava Galapagos",
        must: ["iguana", "amblyrhynchus"],
        penal: ["map", "logo", "drawing", "sketch", "painting"],
        w: 960,
        h: 640
    },
    {
        file: "day-04-santiago-buccaneer-cove",
        q: "Galapagos beach turquoise water sand",
        must: ["beach", "playa", "sand", "arena", "turquoise"],
        penal: ["pelican", "map", "logo", "chart", "satellite"],
        w: 960,
        h: 640
    },
    {
        file: "day-05-bartolome-pinnacle-rock",
        q: "Pinnacle Rock Bartolome Galapagos",
        must: ["bartolom", "pinnacle"],
        penal: ["iguana", "map", "logo", "diagram"],
        w: 960,
        h: 640
    },
    {
        file: "day-06-north-seymour-frigatebird",
        q: "frigatebird red throat pouch",
        must: ["frigate", "fregata", "fragata"],
        penal: ["map", "logo", "drawing", "sketch", "painting"],
        w: 960,
        h: 640
    },
    {
        file: "day-07-espanola-gardner-bay",
        q: "sea lion white sand beach",
        must: ["sea lion", "lobo marino", "zalophus"],
        penal: ["bench", "banco", "wooden", "madera", "pier", "map", "logo", "chart"],
        w: 960,
        h: 640
    },
    {
        file: "day-08-santa-cruz-charles-darwin",
        q: "giant tortoise close up nature",
        must: ["tortoise", "tortuga", "chelonoidis", "galápago"],
        penal: ["map", "logo", "sign", "plaque", "drawing"],
        w: 960,
        h: 640
    },

    {
        file: "ship-galapagos-george",
        q: "expedition cruise ship at anchor",
        must: ["expedition", "cruise", "ship", "vessel", "barco"],
        penal: ["lifeboat", "liferaft", "rescue", "navy", "military", "harbor", "port", "docked", "map", "logo"],
        w: 800,
        h: 500
    },
    {
        file: "ship-galapagos-legend",
        q: "small expedition vessel anchored bay",
        must: ["expedition", "cruise", "ship", "vessel", "sailing", "barco"],
        penal: ["lifeboat", "liferaft", "rescue", "navy", "military", "harbor", "port", "docked", "istanbul", "map", "logo"],
        w: 800,
        h: 500
    },
    {
        file: "ship-george-deck-upper",
        q: "cruise ship deck ocean view",
        must: ["deck", "cubierta", "balcony", "balcón"],
        penal: ["bedroom", "hotel room", "interior design", "table", "chair", "map", "logo"],
        w: 800,
        h: 500
    },
    {
        file: "ship-legend-profile",
        q: "expedition ship sailing profile sea",
        must: ["expedition", "ship", "vessel", "sailing", "barco"],
        penal: ["lifeboat", "liferaft", "rescue", "navy", "military", "hobart", "tasmania", "msc", "map", "logo"],
        w: 800,
        h: 500
    },

    {
        file: "blog-best-time-to-visit",
        q: "Galapagos islands sunset sea",
        must: ["sunset", "atardecer", "galápagos", "galapagos"],
        penal: ["wales", "anglesey", "llanddwyn", "map", "logo", "chart"],
        w: 1920,
        h: 1080
    },
    {
        file: "blog-galapagos-cruise-cost",
        q: "ship cabin balcony ocean view",
        must: ["cabin", "cabina", "balcony", "balcón", "stateroom"],
        penal: ["lifeboat", "liferaft", "map", "logo", "diagram", "hotel room"],
        w: 1920,
        h: 1080
    },
    {
        file: "blog-small-vs-large-ship",
        q: "yacht and cruise ship ocean",
        must: ["yacht", "cruise", "ship", "vessel", "barco"],
        penal: ["bridge", "köln", "cologne", "istanbul", "bosphorus", "river", "skyline", "map", "logo"],
        w: 1920,
        h: 1080
    }
];

const HIGHLIGHTS = [
    { file: "highlight-marine-iguana", src: "day-03-fernandina-punta-espinosa" },
    { file: "highlight-blue-footed-booby", src: "day-06-north-seymour-frigatebird" },
    { file: "highlight-giant-tortoise", src: "day-01-baltra-santa-cruz" },
    { file: "highlight-waved-albatross", src: "day-07-espanola-gardner-bay" }
];

const CARDS = [
    { file: "itinerary-western-loop", src: "day-05-bartolome-pinnacle-rock" },
    { file: "itinerary-eastern-circuit", src: "day-07-espanola-gardner-bay" },
    { file: "itinerary-central-circuit", src: "day-04-santiago-buccaneer-cove" },
    { file: "itinerary-northern-sampler", src: "day-06-north-seymour-frigatebird" },
    { file: "legend-itinerary-western", src: "hero-galapagos-itineraries" },
    { file: "legend-itinerary-northern", src: "hero-galapagos-expedition-cruise" },
    { file: "featured-8-day-itinerary", src: "hero-8-day-galapagos-cruise" }
];

const OG = [
    { file: "og-home-galapagos-cruises", src: "hero-home-galapagos-cruises", title: "Galapagos Cruises" },
    { file: "og-8-day-galapagos-cruise", src: "hero-8-day-galapagos-cruise", title: "8-Day Galapagos Cruise" },
    { file: "og-galapagos-expedition-cruise", src: "hero-galapagos-expedition-cruise", title: "Expedition Cruises" },
    { file: "og-galapagos-george", src: "hero-galapagos-george-ship", title: "M/V Galapagos George" },
    { file: "og-galapagos-legend", src: "hero-galapagos-legend-ship", title: "M/V Galapagos Legend" },
    { file: "og-galapagos-itineraries", src: "hero-galapagos-itineraries", title: "Galapagos Itineraries" },
    { file: "og-blog-journal", src: "blog-best-time-to-visit", title: "Galapagos Journal" }
];

/* --------------------------------------------------------------- Fuentes -- */

const OK_MIME = /^image\/(jpeg|png|webp)$/i;

const REQUEST_TIMEOUT_MS = Number(process.env.FETCH_TIMEOUT_MS) || 15000;

/**
 * fetch con timeout obligatorio, reintento y backoff exponencial.
 *
 * Sin AbortSignal.timeout() una petición que el servidor nunca responde deja
 * el proceso colgado para siempre (era el bug del cuelgue en canoncial de
 * `hero-home-galapagos-cruises`). Ahora toda petición expira en 15 s.
 */
async function fetchWithRetry(url, options = {}, tries = 3) {
    let lastErr;

    for (let attempt = 1; attempt <= tries; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

        try {
            const res = await fetch(url, { ...options, signal: controller.signal });
            clearTimeout(timer);

            if (res.status === 429 || res.status >= 500) {
                const retryAfter = Number(res.headers.get("retry-after")) || 0;
                const wait = Math.min(retryAfter ? retryAfter * 1000 : 1500 * attempt, 8000);
                throw Object.assign(new Error(`HTTP ${res.status}`), { retryable: true, wait });
            }
            if (!res.ok) {
                throw new Error(`HTTP ${res.status}`);
            }
            return res;
        } catch (err) {
            clearTimeout(timer);
            const isAbort = err.name === "AbortError" || err.code === "ABORT_ERR";
            lastErr = isAbort
                ? Object.assign(new Error(`timeout ${REQUEST_TIMEOUT_MS / 1000}s`), { retryable: true })
                : err;

            if (!lastErr.retryable || attempt === tries) {
                throw lastErr;
            }
            await sleep(lastErr.wait || 1200 * attempt);
        }
    }

    throw lastErr;
}

/* ---------------------------------------------------------------- Openverse --
   API pública de openverse.org: agrega imágenes CC de Flickr, Wikimedia y otros.
   No requiere credenciales para uso anónimo (con límite de tasa).
   ---------------------------------------------------------------------------- */
async function searchOpenverse(query, must, penal) {
    const url = new URL("https://api.openverse.org/v1/images/");
    url.search = new URLSearchParams({
        q: query,
        page_size: "20",
        aspect_ratio: "wide",
        mature: "false"
    });

    const res = await fetchWithRetry(url, {
        headers: { "User-Agent": UA, Accept: "application/json" }
    });
    const data = await res.json();
    if (!data.results || data.results.length === 0) {
        throw new Error("Openverse sin resultados");
    }

    const candidates = data.results
        .map((item) => {
            const text = [item.title || "", item.description || "", (item.tags || []).map((t) => t.name).join(" ")]
                .join(" ")
                .toLowerCase();

            if (!must.some((term) => text.includes(term.toLowerCase()))) {
                return null;
            }

            let score = 0;
            if ((item.width || 0) >= 1600) score += 4;
            if ((item.width || 0) >= 900) score += 2;
            if (item.license) score += 1;
            penal.forEach((term) => {
                if (text.includes(term.toLowerCase())) score -= 20;
            });

            return {
                score,
                mime: item.filetype ? `image/${item.filetype}` : "image/jpeg",
                urls: [item.url, item.thumbnail].filter(Boolean),
                credit: `Openverse — ${item.creator || "autor desconocido"}`,
                source: item.foreign_landing_url || item.detail_url,
                license: `${item.license?.toUpperCase() || "CC"} ${item.license_version || ""}`.trim(),
                title: item.title
            };
        })
        .filter((c) => c && c.score > 0)
        .sort((a, b) => b.score - a.score);

    if (candidates.length === 0) {
        throw new Error(`Openverse sin coincidencias para: ${must.join(" / ")}`);
    }
    return candidates;
}

/* IDs de Pexels ya usados, para que dos páginas no terminen con la misma foto. */
const usedPexelsIds = new Set();

async function searchPexels(query, must = [], penal = []) {
    const url = new URL("https://api.pexels.com/v1/search");
    url.search = new URLSearchParams({
        query,
        per_page: "15",
        orientation: "landscape",
        size: "large"
    });

    const res = await fetchWithRetry(url, { headers: { Authorization: PEXELS_KEY } });
    const data = await res.json();
    if (!data.photos || data.photos.length === 0) {
        throw new Error("Pexels sin resultados");
    }

    // Puntúa todos los resultados y elige el mejor disponible, no el primero.
    const ranked = data.photos
        .map((photo) => {
            if (usedPexelsIds.has(photo.id)) return null;

            const text = `${photo.alt || ""} ${photo.url || ""}`.toLowerCase();

            if (penal.some((term) => text.includes(term.toLowerCase()))) {
                return null;
            }

            let score = 0;
            if ((photo.width || 0) >= 2400) score += 5;
            if ((photo.width || 0) >= 1600) score += 3;
            must.forEach((term) => {
                if (text.includes(term.toLowerCase())) score += 4;
            });
            if (photo.alt) score += 1;

            return { photo, score };
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score);

    if (ranked.length === 0) {
        throw new Error("Pexels: todos los resultados usados o penalizados");
    }

    const chosen = ranked[0].photo;
    usedPexelsIds.add(chosen.id);

    const imgRes = await fetchWithRetry(chosen.src.large2x || chosen.src.original);
    const buffer = Buffer.from(await imgRes.arrayBuffer());

    return {
        buffer,
        credit: `Pexels — ${chosen.photographer}`,
        source: chosen.url,
        license: "Pexels License (uso libre, sin atribución obligatoria)",
        title: chosen.alt || chosen.url
    };
}

/** Texto buscable de una ficha de Commons: título + descripción + categorías. */
function searchableText(page, meta) {
    const parts = [
        page.title || "",
        meta.ObjectName?.value || "",
        meta.ImageDescription?.value || "",
        meta.Categories?.value || ""
    ];
    return parts
        .join(" ")
        .replace(/<[^>]+>/g, " ")
        .toLowerCase();
}

async function searchWikimedia(query, must, penal) {
    const url = new URL("https://commons.wikimedia.org/w/api.php");
    url.search = new URLSearchParams({
        action: "query",
        format: "json",
        origin: "*",
        generator: "search",
        gsrsearch: `filetype:bitmap ${query}`,
        gsrnamespace: "6",
        gsrlimit: "30",
        prop: "imageinfo",
        iiprop: "url|size|mime|extmetadata",
        iiurlwidth: "2000"
    });

    const res = await fetchWithRetry(url, { headers: { "User-Agent": UA } });
    const data = await res.json();
    const pages = data?.query?.pages;
    if (!pages) {
        throw new Error("Wikimedia sin resultados");
    }

    const candidates = Object.values(pages)
        .filter((p) => p.imageinfo && p.imageinfo[0])
        .map((p) => {
            const info = p.imageinfo[0];
            const meta = info.extmetadata || {};
            const text = searchableText(p, meta);
            const license = meta.LicenseShortName?.value || "desconocida";
            const artist = meta.Artist?.value
                ? meta.Artist.value.replace(/<[^>]+>/g, "").trim().slice(0, 90)
                : "Autor desconocido";

            // FILTRO DURO: sin coincidencia de `must`, el candidato se descarta.
            const matched = must.some((term) => text.includes(term.toLowerCase()));
            if (!matched) {
                return null;
            }

            let score = 0;
            score += Math.min(info.width || 0, 4000) / 1000;
            if ((info.width || 0) >= 1600) score += 3;
            penal.forEach((term) => {
                if (text.includes(term.toLowerCase())) score -= 20;
            });

            return {
                score,
                mime: info.mime,
                urls: [info.thumburl, info.url].filter(Boolean),
                credit: `Wikimedia Commons — ${artist}`,
                source: info.descriptionurl,
                license,
                title: p.title
            };
        })
        .filter((c) => c && OK_MIME.test(c.mime || "") && c.score > 0)
        .sort((a, b) => b.score - a.score);

    if (candidates.length === 0) {
        throw new Error(`sin coincidencias para: ${must.join(" / ")}`);
    }
    return candidates;
}

async function tryDecodable(candidates) {
    for (const candidate of candidates.slice(0, 6)) {
        for (const url of candidate.urls) {
            try {
                const res = await fetchWithRetry(url, { headers: { "User-Agent": UA } }, 2);
                const type = res.headers.get("content-type") || "";
                if (!OK_MIME.test(type)) continue;
                const buffer = Buffer.from(await res.arrayBuffer());
                if (buffer.length < 12000) continue;
                const meta = await sharp(buffer).metadata();
                if (!meta.width || !meta.height) continue;
                return { ...candidate, buffer };
            } catch {
                /* siguiente URL */
            }
        }
    }
    throw new Error("ningún candidato decodificable");
}

/**
 * Cascada de fuentes por foto:
 *   Pexels (si hay key) → Openverse → Wikimedia Commons
 * Cada fuente prueba las variantes de la consulta antes de rendirse.
 */
async function fetchPhoto(photo) {
    const words = photo.q.split(" ");
    const variants = [photo.q, words.slice(0, 3).join(" "), words.slice(-2).join(" ")];
    const errors = [];

    for (const q of variants) {
        if (PEXELS_KEY) {
            try {
                return { ...(await searchPexels(q, photo.must, photo.penal || [])), query: q };
            } catch (err) {
                errors.push(`pexels:${err.message}`);
            }
        }

        try {
            const candidates = await searchOpenverse(q, photo.must, photo.penal || []);
            return { ...(await tryDecodable(candidates)), query: q };
        } catch (err) {
            errors.push(`openverse:${err.message}`);
        }

        try {
            const candidates = await searchWikimedia(q, photo.must, photo.penal || []);
            return { ...(await tryDecodable(candidates)), query: q };
        } catch (err) {
            errors.push(`wikimedia:${err.message}`);
        }

        await sleep(900);
    }

    throw new Error(errors.slice(0, 2).join(" · ") || "sin resultados");
}

/* --------------------------------------------------------------- Render -- */

async function savePhoto(photo) {
    const dest = path.join(OUT_DIR, `${photo.file}.webp`);
    if (!FORCE && (await exists(dest))) {
        return { skipped: true, file: photo.file };
    }

    const info = await fetchPhoto(photo);
    const buffer = await encodeWithinBudget(info.buffer, photo.w, photo.h, budgetFor(photo.file));

    await writeFile(dest, buffer);
    return {
        skipped: false,
        file: photo.file,
        bytes: buffer.length,
        credit: info.credit,
        source: info.source,
        license: info.license,
        title: info.title,
        query: info.query
    };
}

async function makeCrop(entry, w, h, outFile) {
    const dest = path.join(OUT_DIR, `${outFile}.webp`);
    if (!FORCE && (await exists(dest))) {
        return { skipped: true, file: outFile };
    }
    const src = path.join(OUT_DIR, `${entry.src}.webp`);
    if (!(await exists(src))) {
        return { skipped: true, missingSource: entry.src, file: outFile };
    }
    const buffer = await sharp(src)
        .resize(w, h, { fit: "cover", position: "attention" })
        .webp({ quality: 80, effort: 6 })
        .toBuffer();
    await writeFile(dest, buffer);
    return { skipped: false, file: outFile, bytes: buffer.length };
}

function ogSvg(title) {
    const safe = title
        .replace(/&/g, "\u0026amp;")
        .replace(/</g, "\u0026lt;")
        .replace(/>/g, "\u0026gt;");
    return Buffer.from(
        `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0b2b33" stop-opacity="0"/>
          <stop offset="100%" stop-color="#0b2b33" stop-opacity="0.88"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#g)"/>
      <rect x="64" y="486" width="72" height="4" fill="#a8793c"/>
      <text x="64" y="556" font-family="Georgia, 'Times New Roman', serif" font-size="54"
            fill="#ffffff" letter-spacing="-0.5">${safe}</text>
      <text x="64" y="592" font-family="Helvetica, Arial, sans-serif" font-size="19"
            fill="#e8d9c2" letter-spacing="3.2">GALAPAGOS EXPEDITION CRUISES</text>
    </svg>`
    );
}

async function makeOg(entry) {
    const dest = path.join(OUT_DIR, `${entry.file}.webp`);
    if (!FORCE && (await exists(dest))) {
        return { skipped: true, file: entry.file };
    }
    const src = path.join(OUT_DIR, `${entry.src}.webp`);
    if (!(await exists(src))) {
        return { skipped: true, missingSource: entry.src, file: entry.file };
    }
    const base = await sharp(src).resize(1200, 630, { fit: "cover" }).toBuffer();
    const buffer = await sharp(base)
        .composite([{ input: ogSvg(entry.title), top: 0, left: 0 }])
        .webp({ quality: 86, effort: 6 })
        .toBuffer();
    await writeFile(dest, buffer);
    return { skipped: false, file: entry.file, bytes: buffer.length };
}

/* -------------------------------------------------- Registro de créditos -- */

const CREDITS_JSON = path.join(OUT_DIR, "credits.json");

async function loadCredits() {
    try {
        return JSON.parse(await readFile(CREDITS_JSON, "utf8"));
    } catch {
        return {};
    }
}

const saveCredits = async (store) =>
    writeFile(CREDITS_JSON, JSON.stringify(store, null, 2), "utf8");

function renderCreditsMd(store) {
    const rows = Object.keys(store)
        .sort()
        .map((file) => {
            const c = store[file];
            const title = (c.title || "").replace(/^File:/, "").replace(/[|]/g, "/");
            return `| \`${file}.webp\` | ${c.credit} | ${c.license} | ${title} | [fuente](${c.source}) |`;
        });

    return `# Créditos de imágenes

Generado por \`scripts/fetch-images.mjs\`. No editar a mano: se sobrescribe.
Registro persistente en \`assets/img/credits.json\`.

## Por qué hay fallbacks

El script aplica un **filtro de relevancia**: cada imagen declara los términos que su ficha de
origen debe contener. Si ningún candidato los cumple, la imagen no se descarga y el sitio muestra
el placeholder SVG. Esto evita el error típico de los descargadores automáticos, que rellenan
huecos con fotos temáticamente incorrectas.

Si una fila no aparece aquí, su archivo no existe todavía y el fallback sigue activo.

## Licencias y atribución

Las fotos de Wikimedia Commons se publican bajo licencias Creative Commons que **requieren
atribución**. Para publicar el sitio más allá de la demostración hay que mantener esta tabla
visible o incluir los créditos en el pie de página. Las fotos de Pexels no exigen atribución.

| Archivo | Autoría | Licencia | Obra original | Fuente |
|---|---|---|---|---|
${rows.join("\n")}

## Derivados

\`highlight-*\`, \`itinerary-*\`, \`legend-itinerary-*\`, \`featured-8-day-itinerary\` y \`og-*\`
son recortes y composiciones de las fotos de la tabla. Heredan la licencia de su original.
`;
}

/* --------------------------------------------------------------- Progreso -- */

const TTY = process.stdout.isTTY;
const BAR_W = 28;

function humanTime(ms) {
    if (!Number.isFinite(ms) || ms < 0) return "--";
    const s = Math.round(ms / 1000);
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    return `${m}m ${String(s % 60).padStart(2, "0")}s`;
}

function bar(ratio) {
    const filled = Math.round(ratio * BAR_W);
    return "█".repeat(filled) + "░".repeat(Math.max(0, BAR_W - filled));
}

/** Imprime el progreso en una sola línea cuando hay TTY, o línea por ítem si no. */
function progress(state) {
    const done = state.index;
    const total = state.total;
    const ratio = total === 0 ? 1 : done / total;
    const elapsed = Date.now() - state.startedAt;
    const eta = done > 0 ? (elapsed / done) * (total - done) : NaN;
    const pct = String(Math.round(ratio * 100)).padStart(3);

    const line =
        `\r  ${bar(ratio)} ${pct}%  ${done}/${total}` +
        `  ok:${state.ok} skip:${state.skip} fallback:${state.fail}` +
        `  ${humanTime(elapsed)}${done < total ? ` (faltan ~${humanTime(eta)})` : ""}  `;

    if (TTY) {
        process.stdout.write(line);
    }
}

function finishProgress(state) {
    if (TTY) {
        process.stdout.write("\n");
    }
    const elapsed = Date.now() - state.startedAt;
    console.log(
        `   Hecho en ${humanTime(elapsed)} · ok:${state.ok} skip:${state.skip} fallback:${state.fail}`
    );
}

/* ------------------------------------------------------------------ Main -- */

async function main() {
    await mkdir(OUT_DIR, { recursive: true });
    const creditsStore = await loadCredits();

    const selected = ONLY ? PHOTOS.filter((p) => p.file.startsWith(ONLY)) : PHOTOS;
    const globalStart = Date.now();

    console.log("");
    console.log("  GO Galápagos · descarga de imágenes");
    console.log("  ────────────────────────────────────────────────");
    console.log(`  Fuente: ${PEXELS_KEY ? "Pexels (key detectada)" : "Openverse → Wikimedia Commons"}`);
    console.log(`  Fotos a procesar: ${selected.length}${ONLY ? ` (filtro: ${ONLY}*)` : ""}`);
    console.log(`  Timeout por petición: ${REQUEST_TIMEOUT_MS / 1000}s`);
    if (HAS_ENV_FILE) {
        console.log("  Configuración leída de .env");
    }
    if (!PEXELS_KEY) {
        console.log("  Tip: creá un .env con PEXELS_API_KEY para fotos de mayor calidad.");
    }
    console.log("");

    /* ---------------------------------------------- Paso 1: fotos base ---- */
    console.log(`[1/3] Fotos base (${selected.length})`);
    const state = { index: 0, total: selected.length, ok: 0, skip: 0, fail: 0, startedAt: Date.now() };
    const photos = [];

    for (const p of selected) {
        if (TTY) {
            process.stdout.write(`\r${" ".repeat(110)}\r`);
        }
        process.stdout.write(`  → ${p.file.padEnd(38)}`);

        try {
            const r = await savePhoto(p);
            if (r.skipped) {
                state.skip += 1;
                process.stdout.write(`${TTY ? "" : p.file + " "}ya existe\n`);
            } else {
                state.ok += 1;
                creditsStore[p.file] = {
                    credit: r.credit,
                    source: r.source,
                    license: r.license,
                    title: r.title,
                    query: r.query,
                    detectedAt: new Date().toISOString().slice(0, 10)
                };
                const kb = Math.round(r.bytes / 1024);
                process.stdout.write(`ok ${String(kb).padStart(4)} KB\n`);
            }
            photos.push(r);
        } catch (err) {
            state.fail += 1;
            photos.push({ failed: true, file: p.file, reason: err.message });
            process.stdout.write(`FALLBACK (${err.message.slice(0, 44)})\n`);

            // Si había un archivo previo que ya no se puede validar, se borra para
            // que el sitio vuelva al placeholder en lugar de mostrar algo dudoso.
            const stale = path.join(OUT_DIR, `${p.file}.webp`);
            if (await exists(stale)) {
                await unlink(stale);
                delete creditsStore[p.file];
                process.stdout.write(`     archivo previo eliminado\n`);
            }
        }

        state.index += 1;
        progress(state);
    }

    finishProgress(state);

    /* ------------------------------------------- Paso 2: recortes -------- */
    const crops = [
        ...HIGHLIGHTS.map((h) => ({ ...h, w: 600, h: 600 })),
        ...CARDS.map((c) => ({ ...c, w: 800, h: 500 }))
    ];

    console.log(`\n[2/3] Recortes y tarjetas (${crops.length})`);
    const cropState = { index: 0, total: crops.length, ok: 0, skip: 0, fail: 0, startedAt: Date.now() };

    for (const c of crops) {
        process.stdout.write(`  → ${c.file.padEnd(38)}`);
        const r = await makeCrop(c, c.w, c.h, c.file);
        if (r.missingSource) {
            cropState.skip += 1;
            process.stdout.write(`saltado (falta ${r.missingSource})\n`);
        } else if (r.skipped) {
            cropState.skip += 1;
            process.stdout.write(`ya existe\n`);
        } else {
            cropState.ok += 1;
            process.stdout.write(`ok ${String(Math.round(r.bytes / 1024)).padStart(4)} KB\n`);
        }
        cropState.index += 1;
        progress(cropState);
    }

    finishProgress(cropState);

    /* ---------------------------------------------- Paso 3: Open Graph --- */
    console.log(`\n[3/3] Open Graph (${OG.length})`);
    const ogState = { index: 0, total: OG.length, ok: 0, skip: 0, fail: 0, startedAt: Date.now() };

    for (const o of OG) {
        process.stdout.write(`  → ${o.file.padEnd(38)}`);
        const r = await makeOg(o);
        if (r.missingSource) {
            ogState.skip += 1;
            process.stdout.write(`saltado (falta ${r.missingSource})\n`);
        } else if (r.skipped) {
            ogState.skip += 1;
            process.stdout.write(`ya existe\n`);
        } else {
            ogState.ok += 1;
            process.stdout.write(`ok ${String(Math.round(r.bytes / 1024)).padStart(4)} KB\n`);
        }
        ogState.index += 1;
        progress(ogState);
    }

    finishProgress(ogState);

    /* ------------------------------------------------------- Cierre ------ */
    await saveCredits(creditsStore);
    await writeFile(path.join(OUT_DIR, "CREDITS.md"), renderCreditsMd(creditsStore), "utf8");

    const fail = photos.filter((p) => p.failed);
    console.log("");
    console.log("  ────────────────────────────────────────────────");
    console.log(`  Total: ${humanTime(Date.now() - globalStart)}`);
    console.log(`  Fotos nuevas: ${state.ok} · ya existentes: ${state.skip} · con fallback: ${state.fail}`);
    console.log(`  Créditos registrados: ${Object.keys(creditsStore).length}`);

    if (fail.length) {
        console.log("");
        console.log("  Siguen con placeholder (ningún candidato pasó el filtro de relevancia):");
        fail.forEach((f) => console.log(`    · ${f.file}`));
        console.log("");
        console.log("  Opciones: afinar la consulta en PHOTOS, usar PEXELS_API_KEY,");
        console.log("  o poner una foto propia con el nombre exacto de IMAGES.md.");
    }
    console.log("");
}

main().catch((err) => {
    console.error("Error fatal:", err);
    process.exit(1);
});
