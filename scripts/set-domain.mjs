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
 * En Vercel no hay terminal: el script se ejecuta en el build leyendo la URL
 * del propio proyecto desde el entorno. El orden de preferencia es:
 *
 *   1. argumento de la CLI (desarrollo local)
 *   2. SITE_ORIGIN (dominio propio, ej. https://cruceros.midominio.com)
 *   3. VERCEL_PROJECT_PRODUCTION_URL (el dominio de producción del proyecto)
 *   4. VERCEL_URL (el deploy puntual, útil en previews)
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

// De dónde sale el dominio cuando no hay argumento.
function targetFromEnv() {
    const candidates = [
        ["SITE_ORIGIN", process.env.SITE_ORIGIN],
        ["VERCEL_PROJECT_PRODUCTION_URL", process.env.VERCEL_PROJECT_PRODUCTION_URL],
        ["VERCEL_URL", process.env.VERCEL_URL]
    ];

    for (const [name, value] of candidates) {
        if (value && String(value).trim()) {
            return { target: String(value).trim(), source: name };
        }
    }

    return { target: null, source: null };
}

async function main() {
    const fromCli = process.argv.slice(2).find((arg) => !arg.startsWith("--"));
    const fromEnv = fromCli ? { target: null, source: null } : targetFromEnv();
    const target = fromCli || fromEnv.target;
    const origin = target ? normalizeOrigin(target) : null;

    // En el build de Vercel no queremos romper el deploy si falta la variable:
    // se avisa y se sigue con el placeholder.
    const runningOnVercel = Boolean(process.env.VERCEL);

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

        if (runningOnVercel) {
            console.log("  Se está ejecutando en Vercel y no hay URL disponible.");
            console.log("  Definí SITE_ORIGIN en las variables del proyecto.");
            console.log("");
            return;
        }

        console.log("  Para aplicar:");
        console.log("    npm run domain -- https://tu-dominio.com");
        console.log("");
        return;
    }

    if (!origin) {
        // Si el origen viene del entorno y está mal, se avisa pero no se corta
        // el build: el sitio es válido, sólo queda con el placeholder.
        if (fromEnv.source) {
            console.error("");
            console.error(`  ${fromEnv.source} no es un dominio válido: ${target}`);
            console.error("  El build sigue, pero los canonical quedan en el placeholder.");
            console.error("");
            return;
        }

        console.error("");
        console.error(`  Dominio inválido: ${target}`);
        console.error("  Esperaba algo como https://mi-sitio.vercel.app");
        console.error("");
        process.exit(1);
    }

    console.log(`  Destino:      ${origin}`);
    if (fromEnv.source) {
        console.log(`  Origen:       ${fromEnv.source}`);
    }
    console.log("");

    for (const { file, content, count } of matches) {
        const updated = content.split(PLACEHOLDER).join(origin.replace(/^https?:\/\//, ""));
        await writeFile(file, updated, "utf8");
        console.log(`  ok  ${String(count).padStart(3)}  ${rel(file)}`);
    }

    console.log("");
    console.log(`  Listo. ${total} apariciones reemplazadas por ${origin}`);
    console.log("");

    if (!fromEnv.source) {
        console.log("  Siguiente paso: revisar que el sitemap y el robots.txt");
        console.log("  apunten al dominio nuevo, y volver a correr npm run check.");
        console.log("");
    }
}

main().catch((error) => {
    console.error("");
    console.error("  Falló el reemplazo:", error.message);
    console.error("");
    process.exit(1);
});
