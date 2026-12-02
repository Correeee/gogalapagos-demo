#!/usr/bin/env node
/**
 * Reemplaza el dominio placeholder por el dominio real en todo el sitio.
 *
 * El prototipo usa `galapagosgeorge.example.com` en canonical, Open Graph,
 * sitemap, robots.txt y en los identificadores de los bloques JSON-LD.
 * Antes de publicar hay que cambiarlo: si queda el placeholder, los canonical
 * y los @id de los schemas apuntan a un dominio que no existe.
 *
 * Uso:
 *   node scripts/set-domain.mjs https://mi-sitio.vercel.app
 *   npm run domain -- https://mi-sitio.vercel.app
 *
 * Sin argumentos sólo muestra qué archivos serían afectados (modo seco).
 *
 * Acepta la URL con o sin barra final y con o sin protocolo: se normaliza a
 * origen, porque lo que se reemplaza es el host, no la ruta.
 */

import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const PLACEHOLDER = "galapagosgeorge.example.com";

// Sólo se tocan archivos que pueden contener URLs absolutas.
// Los .md quedan fuera a propósito: en README, ROADMAP y ENTREGA el
// placeholder aparece como texto explicativo y no debe reemplazarse.
const EXTENSIONS = new Set([".html", ".xml", ".txt", ".json"]);
const SKIP_DIRS = new Set(["node_modules", ".git", ".vercel", ".netlify", "dist"]);
const SKIP_FILES = new Set(["package-lock.json"]);

function normalizeOrigin(input) {
    let value = String(input).trim();

    if (!/^https?:\/\//i.test(value)) {
        value = "https://" + value;
    }

    let parsed;
    try {
        parsed = new URL(value);
    } catch {
        return null;
    }

    if (!parsed.hostname.includes(".")) {
        return null;
    }

    return parsed.origin;
}

async function walk(dir, collected = []) {
    const entries = await readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
        const full = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            if (SKIP_DIRS.has(entry.name)) {
                continue;
            }
            await walk(full, collected);
            continue;
        }

        if (SKIP_FILES.has(entry.name)) {
            continue;
        }

        if (EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
            collected.push(full);
        }
    }

    return collected;
}

function rel(file) {
    return path.relative(process.cwd(), file).replace(/\\/g, "/");
}

async function main() {
    const target = process.argv.slice(2).find((arg) => !arg.startsWith("--"));
    const origin = target ? normalizeOrigin(target) : null;

    const files = await walk(process.cwd());

    // Se leen todos primero para saber cuántas apariciones hay antes de escribir.
    const matches = [];

    for (const file of files) {
        const content = await readFile(file, "utf8");
        const count = content.split(PLACEHOLDER).length - 1;

        if (count > 0) {
            matches.push({ file, content, count });
        }
    }

    const total = matches.reduce((sum, item) => sum + item.count, 0);

    console.log("");
    console.log("  GO Galápagos · reemplazo de dominio");
    console.log("  ────────────────────────────────────────────────");
    console.log(`  Placeholder:  ${PLACEHOLDER}`);
    console.log(`  Archivos:     ${matches.length}`);
    console.log(`  Apariciones:  ${total}`);

    if (!target) {
        console.log("");
        for (const { file, count } of matches) {
            console.log(`  ${String(count).padStart(3)}  ${rel(file)}`);
        }
        console.log("");
        console.log("  Modo seco: no se escribió nada.");
        console.log("");
        console.log("  Para aplicar:");
        console.log("    npm run domain -- https://tu-dominio.com");
        console.log("");
        return;
    }

    if (!origin) {
        console.error("");
        console.error(`  Dominio inválido: ${target}`);
        console.error("  Esperaba algo como https://mi-sitio.vercel.app");
        console.error("");
        process.exit(1);
    }

    console.log(`  Destino:      ${origin}`);
    console.log("");

    for (const { file, content, count } of matches) {
        const updated = content.split(PLACEHOLDER).join(origin.replace(/^https?:\/\//, ""));
        await writeFile(file, updated, "utf8");
        console.log(`  ok  ${String(count).padStart(3)}  ${rel(file)}`);
    }

    console.log("");
    console.log(`  Listo. ${total} apariciones reemplazadas por ${origin}`);
    console.log("");
    console.log("  Siguiente paso: revisar que el sitemap y el robots.txt");
    console.log("  apunten al dominio nuevo, y volver a correr npm run check.");
    console.log("");
}

main().catch((error) => {
    console.error("");
    console.error("  Falló el reemplazo:", error.message);
    console.error("");
    process.exit(1);
});
