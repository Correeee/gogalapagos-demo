#!/usr/bin/env node
/**
 * Servidor de desarrollo minimalista, sin dependencias.
 *
 * Reproduce el comportamiento de Vercel que importa para este prototipo:
 *   /cruises/                  → cruises/index.html
 *   /cruises                   → 301 → /cruises/
 *   /assets/css/styles.css     → archivo con cache largo
 *   cualquier otra ruta        → 404.html con status 404
 *
 * Uso:
 *   npm run dev
 *   npm run dev -- --port 3000
 */

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const args = process.argv.slice(2);
const portArg = args.indexOf("--port");
const PORT = Number(portArg !== -1 ? args[portArg + 1] : process.env.PORT) || 8000;

const MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".ico": "image/x-icon",
    ".xml": "application/xml; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".pdf": "application/pdf",
    ".woff2": "font/woff2"
};

async function isFile(p) {
    try {
        const s = await stat(p);
        return s.isFile();
    } catch {
        return false;
    }
}

async function send(res, status, body, headers = {}) {
    res.writeHead(status, headers);
    res.end(body);
}

async function handle(req, res) {
    const url = new URL(req.url, `http://${req.headers.host}`);
    let pathname = decodeURIComponent(url.pathname);

    // Normaliza slash final, igual que `trailingSlash: true` en vercel.json.
    const hasExtension = /\.[a-z0-9]+$/i.test(pathname);
    if (!hasExtension && !pathname.endsWith("/")) {
        res.writeHead(301, { Location: `${pathname}/${url.search}` });
        res.end();
        log(req, 301, `${pathname} → ${pathname}/`);
        return;
    }

    const relative = pathname.replace(/^\/+/, "");
    const asFile = path.join(ROOT, relative);
    const asIndex = path.join(ROOT, relative, "index.html");

    // Evita salir del directorio del proyecto.
    if (!asFile.startsWith(ROOT)) {
        return send(res, 403, "Forbidden", { "Content-Type": "text/plain" });
    }

    let target = null;
    if (relative === "") {
        target = path.join(ROOT, "index.html");
    } else if (pathname.endsWith("/")) {
        target = asIndex;
    } else if (await isFile(asFile)) {
        target = asFile;
    } else if (await isFile(asIndex)) {
        target = asIndex;
    }

    if (!target || !(await isFile(target))) {
        const notFound = path.join(ROOT, "404.html");
        const body = (await isFile(notFound))
            ? await readFile(notFound)
            : Buffer.from("404 — page not found");
        log(req, 404, pathname);
        return send(res, 404, body, { "Content-Type": "text/html; charset=utf-8" });
    }

    const ext = path.extname(target).toLowerCase();
    const isAsset = pathname.startsWith("/assets/");
    const body = await readFile(target);

    log(req, 200, pathname);

    return send(res, 200, body, {
        "Content-Type": MIME[ext] || "application/octet-stream",
        "Cache-Control": isAsset ? "public, max-age=31536000, immutable" : "no-cache",
        "X-Content-Type-Options": "nosniff"
    });
}

const COLORS = {
    200: "\x1b[32m",
    301: "\x1b[36m",
    404: "\x1b[33m"
};

function log(req, status, detail) {
    const color = COLORS[status] || "\x1b[0m";
    const time = new Date().toLocaleTimeString("es-AR", { hour12: false });
    process.stdout.write(`${color}${status}\x1b[0m ${time}  ${req.method} ${detail}\n`);
}

const server = createServer((req, res) => {
    handle(req, res).catch((err) => {
        console.error("Error:", err.message);
        send(res, 500, "Internal Server Error", { "Content-Type": "text/plain" });
    });
});

server.listen(PORT, () => {
    console.log("");
    console.log("  GO Galápagos · servidor de desarrollo");
    console.log("  ────────────────────────────────────────────────");
    console.log(`  Local:      \x1b[36mhttp://localhost:${PORT}/\x1b[0m`);
    console.log(`  Itinerario: \x1b[36mhttp://localhost:${PORT}/itineraries/8-day-galapagos-cruise/\x1b[0m`);
    console.log("  ────────────────────────────────────────────────");
    console.log("  Ctrl+C para detener");
    console.log("");
});

server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
        console.error(`\n  Puerto ${PORT} ocupado. Probá: npm run dev -- --port 3001\n`);
        process.exit(1);
    }
    throw err;
});
