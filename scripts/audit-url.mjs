#!/usr/bin/env node
/**
 * Auditoría SEO de una URL. Sirve para dos cosas:
 *
 *   1. Capturar evidencia de la competencia (Parte 2 del caso práctico):
 *      qué title, meta, H1 y JSON-LD usa hoy Lindblad o Silversea.
 *   2. Verificar las páginas propias antes de publicar: que el title no se
 *      trunque, que haya un solo H1, que los schemas estén presentes.
 *
 * Uso:
 *   node scripts/audit-url.mjs <url> [<url> ...]
 *   node scripts/audit-url.mjs https://www.lindbladexpeditions.com/... 
 *
 * Sin dependencias: usa fetch nativo de Node 22 y expresiones regulares.
 * No ejecuta el JavaScript de la página; analiza el HTML servido, que es lo
 * que ve un crawler en la primera pasada.
 */

const REQUEST_TIMEOUT_MS = 20000;
const USER_AGENT =
    "Mozilla/5.0 (compatible; SEOCaseStudyAudit/1.0; +mailto:audit@example.com)";

function decodeEntities(text) {
    return String(text)
        .replace(/&/g, "&")
        .replace(/</g, "<")
        .replace(/>/g, ">")
        .replace(/"/g, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/'/g, "'")
        .replace(/&nbsp;/g, " ")
        .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
            String.fromCodePoint(parseInt(hex, 16))
        )
        .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)));
}

function stripTags(html) {
    return decodeEntities(String(html).replace(/<[^>]*>/g, " "))
        .replace(/\s+/g, " ")
        .trim();
}

function attr(tag, name) {
    const pattern = new RegExp(
        `\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`,
        "i"
    );
    const match = tag.match(pattern);
    if (!match) {
        return "";
    }
    return decodeEntities(match[2] ?? match[3] ?? match[4] ?? "");
}

/** Extrae los <meta> y <link> relevantes del <head>. */
function readHead(html) {
    const head = html.slice(0, html.search(/<\/head>/i) + 1) || html;
    const metaTags = head.match(/<meta\b[^>]*>/gi) || [];
    const linkTags = head.match(/<link\b[^>]*>/gi) || [];

    const meta = (keyName, keyValue) => {
        const found = metaTags.find(
            (tag) =>
                (attr(tag, keyName) || "").toLowerCase() === keyValue.toLowerCase()
        );
        return found ? attr(found, "content") : "";
    };

    const canonicalTag = linkTags.find(
        (tag) => (attr(tag, "rel") || "").toLowerCase() === "canonical"
    );

    return {
        title: stripTags((html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || ""),
        description: meta("name", "description"),
        robots: meta("name", "robots"),
        ogTitle: meta("property", "og:title"),
        ogImage: meta("property", "og:image"),
        canonical: canonicalTag ? attr(canonicalTag, "href") : "",
        viewport: meta("name", "viewport"),
        lang: (html.match(/<html\b[^>]*\blang\s*=\s*["']([^"']+)["']/i) || [])[1] || ""
    };
}

/** Jerarquía de encabezados, en orden de aparición. */
function readHeadings(html) {
    const body = html.replace(/<script\b[\s\S]*?<\/script>/gi, "");
    const matches = body.match(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi) || [];

    return matches.map((tag) => ({
        level: Number((tag.match(/^<h([1-6])/i) || [])[1]),
        text: stripTags(tag.replace(/^<h[1-6][^>]*>/i, ""))
    }));
}

/** Tipos de schema.org declarados en bloques JSON-LD. */
function readSchemas(html) {
    const blocks =
        html.match(
            /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
        ) || [];

    const types = [];
    let invalid = 0;

    for (const block of blocks) {
        const json = block.replace(/^<script\b[^>]*>/i, "").replace(/<\/script>$/i, "");

        let parsed;
        try {
            parsed = JSON.parse(json);
        } catch {
            invalid += 1;
            continue;
        }

        const collect = (node) => {
            if (Array.isArray(node)) {
                node.forEach(collect);
                return;
            }
            if (!node || typeof node !== "object") {
                return;
            }
            if (typeof node["@type"] === "string") {
                types.push(node["@type"]);
            } else if (Array.isArray(node["@type"])) {
                node["@type"].forEach((t) => types.push(String(t)));
            }
            if (node["@graph"]) {
                collect(node["@graph"]);
            }
        };

        collect(parsed);
    }

    return { blocks: blocks.length, types, invalid };
}

function readImages(html) {
    const tags = html.match(/<img\b[^>]*>/gi) || [];

    // `alt=""` es válido: marca la imagen como decorativa y es lo que se usa
    // en el logo del header. Lo que falta de verdad es el atributo, no el texto.
    const hasAltAttr = (tag) => /\salt\s*=/.test(tag);
    const missingAlt = tags.filter((tag) => !hasAltAttr(tag));
    const missingDims = tags.filter(
        (tag) => !attr(tag, "width") || !attr(tag, "height")
    );

    return {
        total: tags.length,
        missingAlt: missingAlt.length,
        missingDims: missingDims.length
    };
}

function readLinks(html) {
    const tags = html.match(/<a\b[^>]*href\s*=\s*["'][^"']+["'][^>]*>/gi) || [];
    return { total: tags.length };
}

/** Registra si la página trae un enlace al sitemap declarado en robots. */
function readRobotsMeta(html) {
    return (html.match(/<meta\b[^>]*name\s*=\s*["']robots["'][^>]*>/i) || [""])[0];
}

async function fetchWithTimeout(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
        return await fetch(url, {
            redirect: "follow",
            signal: controller.signal,
            headers: {
                "User-Agent": USER_AGENT,
                Accept: "text/html,application/xhtml+xml"
            }
        });
    } finally {
        clearTimeout(timer);
    }
}

function line(label, value) {
    const text = String(value ?? "").replace(/\s+/g, " ").trim();
    const shown = text.length > 96 ? text.slice(0, 93) + "..." : text;
    console.log(`  ${label.padEnd(14)} ${shown || "—"}`);
}

function lengthNote(value, min, max) {
    const n = value.length;
    if (!n) {
        return "vacío";
    }
    if (n < min) {
        return `${n} car · corto (min ${min})`;
    }
    if (n > max) {
        return `${n} car · SE TRUNCA (max ${max})`;
    }
    return `${n} car · ok`;
}

async function audit(url) {
    console.log("");
    console.log("  " + "─".repeat(72));
    line("URL", url);

    let response;
    try {
        response = await fetchWithTimeout(url);
    } catch (error) {
        console.log(`  ERROR          no se pudo descargar (${error.name})`);
        return;
    }

    line("HTTP", `${response.status} ${response.statusText}`);

    if (!response.ok) {
        return;
    }

    const html = await response.text();
    line("Peso HTML", `${Math.round(Buffer.byteLength(html) / 1024)} KB`);

    const head = readHead(html);
    const headings = readHeadings(html);
    const schemas = readSchemas(html);
    const images = readImages(html);
    const links = readLinks(html);

    console.log("");
    line("title", head.title);
    console.log(`  ${"".padEnd(14)} ${lengthNote(head.title, 30, 60)}`);
    line("description", head.description);
    console.log(`  ${"".padEnd(14)} ${lengthNote(head.description, 70, 160)}`);
    line("canonical", head.canonical);
    line("lang", head.lang);
    line("robots", head.robots);

    console.log("");
    const h1s = headings.filter((h) => h.level === 1);
    const h2s = headings.filter((h) => h.level === 2);
    const h3s = headings.filter((h) => h.level === 3);

    line("H1", `${h1s.length} ${h1s.length === 1 ? "· ok" : "· DEBE SER 1"}`);
    h1s.forEach((h) => console.log(`  ${"".padEnd(14)} › ${h.text}`));
    line("H2 / H3", `${h2s.length} / ${h3s.length}`);

    // Saltos de jerarquía: un H3 sin H2 antes, o un H4 sin H3.
    let previous = 0;
    const jumps = [];
    for (const heading of headings) {
        if (previous && heading.level > previous + 1) {
            jumps.push(`H${previous} → H${heading.level}`);
        }
        previous = heading.level;
    }
    line("Saltos", jumps.length ? jumps.join(", ") : "ninguno");

    console.log("");
    line("JSON-LD", `${schemas.blocks} bloque(s), ${schemas.invalid} inválido(s)`);
    line("schema types", schemas.types.length ? schemas.types.join(", ") : "NINGUNO");

    console.log("");
    line("imágenes", `${images.total} · sin alt: ${images.missingAlt} · sin width/height: ${images.missingDims}`);
    line("enlaces", links.total);
    line("og:image", head.ogImage);
}

async function main() {
    const urls = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));

    if (!urls.length) {
        console.error("");
        console.error("  Falta la URL.");
        console.error("");
        console.error("  Uso:  node scripts/audit-url.mjs <url> [<url> ...]");
        console.error("");
        console.error("  Ejemplos:");
        console.error(
            "    node scripts/audit-url.mjs https://www.lindbladexpeditions.com/galapagos"
        );
        console.error("    node scripts/audit-url.mjs http://localhost:8000/itineraries/8-day-galapagos-cruise/");
        console.error("");
        process.exit(1);
    }

    console.log("");
    console.log("  GO Galápagos · auditoría SEO de URL");
    console.log("  Analiza el HTML servido, sin ejecutar JavaScript.");

    for (const url of urls) {
        const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;
        await audit(normalized);
        // Cortesía entre sitios distintos.
        if (urls.length > 1) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
        }
    }

    console.log("");
    console.log("  " + "─".repeat(72));
    console.log("");
}

main().catch((error) => {
    console.error("");
    console.error("  Falló la auditoría:", error.message);
    console.error("");
    process.exit(1);
});
