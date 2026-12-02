#!/usr/bin/env node
/**
 * Procesa el logo de marca y genera todos los derivados del sitio.
 *
 * Uso:
 *   npm run logo                      → usa assets/img/logo.jpg
 *   node scripts/process-logo.mjs "ruta/al/logo.jpg"
 *
 * Qué hace, en orden:
 *   1. Analiza el JPG/PNG: detecta las bandas de tinta (emblema, wordmark,
 *      tagline) para separar el emblema del lockup completo.
 *   2. Convierte el arte a tinta #1a1a1a sobre alfa real —el fondo del archivo
 *      original desaparece, así el logo se apoya sobre cualquier superficie.
 *   3. Emite los derivados del sistema "programme" (papel + tinta).
 *
 * Salidas:
 *   assets/img/logo.webp          emblema 380×380, alfa   → header
 *   assets/img/logo-lockup.webp   lockup 1200px de ancho  → PDF, prensa, og
 *   assets/img/logo-192.png       emblema 192×192, papel  → PWA / icon link
 *   favicon-32.png                emblema 32×32, papel    → pestaña
 *   apple-touch-icon.png          emblema 180×180, papel  → iOS
 *
 * El header está preparado: si logo.webp falta, muestra el monograma GG.
 */

import { access, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const IMG_DIR = path.resolve("assets/img");
const ROOT = process.cwd();
const DEFAULT_SRC = path.join(IMG_DIR, "logo.jpg");
const SRC = path.resolve(process.argv[2] || DEFAULT_SRC);

/* Tinta del sistema y papel del sistema: los dos únicos valores que usa
   el logo. Cualquier cambio acá tiene que coincidir con styles.css. */
const INK = { r: 0x1a, g: 0x1a, b: 0x1a };
const PAPER = { r: 0xfa, g: 0xfa, b: 0xfa };

/* Umbral de "este píxel es tinta". 120 deja afuera el ruido de compresión
   del JPG y conserva los bordes suavizados. */
const DARK = 120;
/* Alto mínimo de una banda para no confundir ruido con contenido. */
const MIN_BAND = 4;

const exists = async (p) => {
    try {
        await access(p);
        return true;
    } catch {
        return false;
    }
};

const kb = (buffer) => `${Math.round(buffer.length / 1024)} KB`;

/**
 * Devuelve el mapa de tinta de la imagen: qué filas tienen contenido y,
 * a partir de ellas, las bandas verticales (emblema / wordmark / tagline).
 */
async function analyze(src) {
    const { data, info } = await sharp(src).greyscale().raw().toBuffer({ resolveWithObject: true });
    const { width, height } = info;

    const rowHasInk = new Uint8Array(height);
    for (let y = 0; y < height; y += 1) {
        const base = y * width;
        for (let x = 0; x < width; x += 1) {
            if (data[base + x] < DARK) {
                rowHasInk[y] = 1;
                break;
            }
        }
    }

    const bands = [];
    let start = -1;
    for (let y = 0; y < height; y += 1) {
        if (rowHasInk[y] && start === -1) start = y;
        if (!rowHasInk[y] && start !== -1) {
            bands.push({ top: start, bottom: y - 1 });
            start = -1;
        }
    }
    if (start !== -1) bands.push({ top: start, bottom: height - 1 });

    return { width, height, bands: bands.filter((b) => b.bottom - b.top + 1 >= MIN_BAND), data };
}

/** Caja horizontal (izquierda/derecha) de una banda vertical. */
function colExtent(data, width, top, bottom) {
    let left = width;
    let right = -1;
    for (let y = top; y <= bottom; y += 1) {
        const base = y * width;
        for (let x = 0; x < width; x += 1) {
            if (data[base + x] < DARK) {
                if (x < left) left = x;
                if (x > right) right = x;
            }
        }
    }
    return { left, right };
}

/**
 * Recorta una región y la devuelve como RGBA: color tinta constante y
 * alfa derivado de la luminancia. El fondo del archivo original
 * (casi blanco, no puro) queda transparente.
 */
async function inkRGBA(src, region) {
    const { data, info } = await sharp(src)
        .extract(region)
        .greyscale()
        .raw()
        .toBuffer({ resolveWithObject: true });
    const { width, height } = info;

    let max = 0;
    for (let i = 0; i < data.length; i += 1) {
        if (data[i] > max) max = data[i];
    }
    // El fondo se toma del píxel más claro: si el archivo ya viniera sobre
    // blanco puro, 255; si viene sobre papel, ~246. Nunca por debajo de 235.
    const bg = Math.max(max, 235);

    const rgba = Buffer.alloc(width * height * 4);
    for (let i = 0; i < data.length; i += 1) {
        const v = data[i];
        const alpha = Math.max(0, Math.min(255, Math.round(((bg - v) * 255) / bg)));
        const o = i * 4;
        rgba[o] = INK.r;
        rgba[o + 1] = INK.g;
        rgba[o + 2] = INK.b;
        rgba[o + 3] = alpha;
    }
    return { rgba, width, height };
}

/** Escala a un cuadro fijo sin deformar y sin recortar el arte. */
function fit(rgba, width, height, size, padding = 0) {
    const inner = Math.round(size * (1 - padding * 2));
    const left = Math.round((size - inner) / 2);
    return sharp(rgba, { raw: { width, height, channels: 4 } })
        .resize({ width: inner, height: inner, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .extend({
            top: left,
            bottom: size - inner - left,
            left,
            right: size - inner - left,
            background: { r: 0, g: 0, b: 0, alpha: 0 },
        });
}

async function main() {
    if (!(await exists(SRC))) {
        console.error("");
        console.error(`  No encontré ${path.relative(ROOT, SRC)}`);
        console.error("");
        console.error("  Pasá la ruta del logo como argumento o dejalo en assets/img/logo.jpg:");
        console.error('    node scripts/process-logo.mjs "logo-rediseño.jpg"');
        console.error("");
        process.exit(1);
    }

    const meta = await sharp(SRC).metadata();
    const { width, height, bands, data } = await analyze(SRC);

    console.log("");
    console.log("  GO Galápagos · procesamiento de logo");
    console.log("  ────────────────────────────────────────────────────────");
    console.log(`  Entrada: ${path.basename(SRC)}  ${meta.width}×${meta.height}  ${meta.format}`);
    console.log(`  Bandas de tinta detectadas: ${bands.length}`);

    if (bands.length === 0) {
        console.error("");
        console.error("  No encontré tinta en la imagen. ¿El logo es claro sobre oscuro?");
        console.error("  Este script asume arte oscuro sobre fondo claro.");
        console.error("");
        process.exit(1);
    }

    bands.forEach((b, i) => {
        const cols = colExtent(data, width, b.top, b.bottom);
        console.log(
            `    ${i + 1}. y ${b.top}–${b.bottom}  x ${cols.left}–${cols.right}  ` +
            `(${b.bottom - b.top + 1}×${cols.right - cols.left + 1} px)`
        );
    });
    console.log("");

    // ── Emblema: la primera banda es el símbolo, sin wordmark ──────────────
    const emblem = bands[0];
    const emblemCols = colExtent(data, width, emblem.top, emblem.bottom);
    const mark = await inkRGBA(SRC, {
        left: emblemCols.left,
        top: emblem.top,
        width: emblemCols.right - emblemCols.left + 1,
        height: emblem.bottom - emblem.top + 1,
    });

    // ── Lockup: todas las bandas, con su caja combinada ────────────────────
    const lockTop = bands[0].top;
    const lockBottom = bands[bands.length - 1].bottom;
    let lockLeft = width;
    let lockRight = -1;
    for (const b of bands) {
        const c = colExtent(data, width, b.top, b.bottom);
        if (c.left < lockLeft) lockLeft = c.left;
        if (c.right > lockRight) lockRight = c.right;
    }
    const lockup = await inkRGBA(SRC, {
        left: lockLeft,
        top: lockTop,
        width: lockRight - lockLeft + 1,
        height: lockBottom - lockTop + 1,
    });

    // ── Salidas ────────────────────────────────────────────────────────────
    const jobs = [];

    jobs.push({
        file: path.join(IMG_DIR, "logo.webp"),
        label: "logo.webp            emblema 380×380, alfa",
        buffer: await fit(mark.rgba, mark.width, mark.height, 380).webp({ quality: 92, effort: 6 }).toBuffer(),
    });

    const lockW = 1200;
    jobs.push({
        file: path.join(IMG_DIR, "logo-lockup.webp"),
        label: `logo-lockup.webp     lockup ${lockW}×${Math.round((lockW * lockup.height) / lockup.width)}`,
        buffer: await sharp(lockup.rgba, { raw: { width: lockup.width, height: lockup.height, channels: 4 } })
            .resize({ width: lockW })
            .webp({ quality: 92, effort: 6 })
            .toBuffer(),
    });

    jobs.push({
        file: path.join(IMG_DIR, "logo-192.png"),
        label: "logo-192.png         emblema 192×192, papel",
        buffer: await fit(mark.rgba, mark.width, mark.height, 192)
            .flatten({ background: PAPER })
            .png({ compressionLevel: 9 })
            .toBuffer(),
    });

    jobs.push({
        file: path.join(ROOT, "favicon-32.png"),
        label: "favicon-32.png       emblema 32×32, papel",
        buffer: await fit(mark.rgba, mark.width, mark.height, 32, 0.06)
            .flatten({ background: PAPER })
            .png({ compressionLevel: 9 })
            .toBuffer(),
    });

    jobs.push({
        file: path.join(ROOT, "apple-touch-icon.png"),
        label: "apple-touch-icon.png emblema 180×180, papel",
        buffer: await fit(mark.rgba, mark.width, mark.height, 180, 0.12)
            .flatten({ background: PAPER })
            .png({ compressionLevel: 9 })
            .toBuffer(),
    });

    for (const job of jobs) {
        await writeFile(job.file, job.buffer);
        console.log(`  ok  ${job.label.padEnd(44)} ${kb(job.buffer)}`);
    }

    console.log("");
    console.log("  Proporción del emblema:", `${mark.width}×${mark.height}`.padEnd(12), "(recortado a la tinta, sin aire)");
    console.log("  Listo. Recargá el navegador con Ctrl+F5 para saltar el cache.");
    console.log("");
}

main().catch((err) => {
    console.error("Error:", err.message);
    process.exit(1);
});
