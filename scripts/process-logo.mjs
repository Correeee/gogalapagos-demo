#!/usr/bin/env node
/**
 * Procesa el logo de marca: assets/img/logo.jpg → logo.webp + favicons.
 *
 * Uso:
 *   npm run logo
 *
 * Entrada:  assets/img/logo.jpg   (cualquier tamaño, ideal 512×512 o mayor)
 * Salidas:  assets/img/logo.webp       380×380, para el header
 *           assets/img/logo-192.png    192×192, PWA / og
 *           favicon-32.png              32×32
 *           apple-touch-icon.png       180×180
 *
 * El header ya está preparado: si logo.webp no existe, la página muestra
 * el monograma "GG" en su lugar. No hace falta tocar HTML.
 */

import { access, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const IMG_DIR = path.resolve("assets/img");
const SRC = path.join(IMG_DIR, "logo.jpg");
const ROOT = process.cwd();

const exists = async (p) => {
    try {
        await access(p);
        return true;
    } catch {
        return false;
    }
};

async function main() {
    if (!(await exists(SRC))) {
        console.error("");
        console.error("  No encontré assets/img/logo.jpg");
        console.error("");
        console.error("  Dejá tu logo en esa ruta y volvé a correr: npm run logo");
        console.error("");
        process.exit(1);
    }

    const meta = await sharp(SRC).metadata();
    console.log("");
    console.log("  GO Galápagos · procesamiento de logo");
    console.log("  ────────────────────────────────────────────────");
    console.log(`  Entrada: logo.jpg  ${meta.width}×${meta.height}  ${meta.format}`);
    console.log(`  Con canal alfa: ${meta.hasAlpha ? "sí" : "no"}`);
    console.log("");

    // El logo del header va sobre fondo marino oscuro y el del header es claro.
    // Se recorta al centro y se escala sin deformar.
    const targets = [
        { file: path.join(IMG_DIR, "logo.webp"), w: 380, h: 380, quality: 90, label: "logo.webp       380×380" },
        { file: path.join(IMG_DIR, "logo-192.png"), w: 192, h: 192, quality: null, label: "logo-192.png    192×192" },
        { file: path.join(ROOT, "favicon-32.png"), w: 32, h: 32, quality: null, label: "favicon-32.png     32×32" },
        { file: path.join(ROOT, "apple-touch-icon.png"), w: 180, h: 180, quality: null, label: "apple-touch-icon.png 180×180" }
    ];

    for (const t of targets) {
        const pipeline = sharp(SRC).resize(t.w, t.h, {
            fit: "contain",
            background: { r: 11, g: 43, b: 51, alpha: 0 }
        });

        const buffer =
            t.quality === null
                ? await pipeline.png({ compressionLevel: 9 }).toBuffer()
                : await pipeline.webp({ quality: t.quality, effort: 6 }).toBuffer();

        await writeFile(t.file, buffer);
        console.log(`  ok  ${t.label.padEnd(26)} ${Math.round(buffer.length / 1024)} KB`);
    }

    console.log("");
    console.log("  Listo. Recargá el navegador: el monograma GG fue reemplazado por tu logo.");
    console.log("");
}

main().catch((err) => {
    console.error("Error:", err.message);
    process.exit(1);
});
