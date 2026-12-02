// Agrega twitter:card y twitter:image reutilizando el og:image de cada página.
// Se llama una sola vez; es idempotente porque no toca nada si twitter:image ya existe.
import { readFileSync, writeFileSync } from "node:fs";

const paginas = [
    "index.html",
    "cruises/index.html",
    "cruises/galapagos-george/index.html",
    "cruises/galapagos-legend/index.html",
    "itineraries/index.html",
    "itineraries/8-day-galapagos-cruise/index.html",
    "blog/index.html",
    "blog/best-time-to-visit-galapagos/index.html",
    "blog/galapagos-cruise-cost/index.html",
    "blog/small-ship-vs-large-ship-galapagos/index.html"
];

for (const ruta of paginas) {
    const html = readFileSync(ruta, "utf8");

    // El og:image puede estar partido en dos líneas: se normaliza para leerlo,
    // pero se escribe sobre el texto original para no reformatear el archivo.
    const ogImage = (html.replace(/\s+/g, " ").match(/property="og:image"\s+content="([^"]*)"/) ||
        [])[1];

    if (!ogImage) {
        console.log(`SIN og:image  ${ruta}`);
        continue;
    }

    const tieneCard = /name="twitter:card"/.test(html);
    const tieneImage = /name="twitter:image"/.test(html);

    if (tieneCard && tieneImage) {
        console.log(`ya estaba    ${ruta}`);
        continue;
    }

    const etiquetas = [];
    if (!tieneCard) {
        etiquetas.push('    <meta name="twitter:card" content="summary_large_image">');
    }
    if (!tieneImage) {
        etiquetas.push(`    <meta name="twitter:image" content="${ogImage}">`);
    }

    const nuevo = html.replace("</head>", `${etiquetas.join("\n")}\n</head>`);

    if (nuevo === html) {
        console.log(`NO SE PUDO    ${ruta}`);
        continue;
    }

    writeFileSync(ruta, nuevo, "utf8");
    console.log(`agregado      ${ruta}  (+${etiquetas.length})`);
}
