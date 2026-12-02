// Inspección puntual: quality de los alt, URL absoluta de las imágenes sociales y metadatos
// que se parten en varias líneas. El head se normaliza a una sola línea antes de buscar,
// porque un `<meta>` partido en dos líneas hacía que el regex no encontrara nada.
const base = process.argv[2] || "https://gogalapagos-demo-4at10.vercel.app";

const sitemap = await fetch(`${base}/sitemap.xml`).then((r) => r.text());
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => base + new URL(m[1]).pathname
);

const attr = (html, re) => {
    const match = html.match(re);
    return match ? match[1].trim() : "";
};

console.log("== metadatos sociales ==");
console.log(`${"RUTA".padEnd(44)} og:image   tw:card  tw:image`);
console.log("-".repeat(80));

for (const page of pages) {
    const raw = await fetch(page).then((r) => r.text());
    // Se colapsan saltos de línea y espacios múltiples dentro de las etiquetas.
    const html = raw.replace(/\s+/g, " ");

    const og = attr(html, /property="og:image"\s+content="([^"]*)"/);
    const card = attr(html, /name="twitter:card"\s+content="([^"]*)"/);
    const tw = attr(html, /name="twitter:image"\s+content="([^"]*)"/);

    const estadoOg = og ? (og.startsWith("http") ? "absoluta" : "RELATIVA") : "FALTA";
    const estadoCard = card ? card : "FALTA";
    const estadoTw = tw ? (tw.startsWith("http") ? "absoluta" : "RELATIVA") : "FALTA";

    console.log(
        `${(page.replace(base, "") || "/").padEnd(44)} ${estadoOg.padEnd(10)} ${estadoCard.padEnd(8)} ${estadoTw}`
    );
}

console.log("\n== alt del itinerario ==");
const itin = `${base}/itineraries/8-day-galapagos-cruise/`;
const html = await fetch(itin).then((r) => r.text());
const imgs = [...html.matchAll(/<img[^>]*>/g)].map((m) => m[0].replace(/\s+/g, " "));
console.log(`imágenes: ${imgs.length}`);
for (const tag of imgs) {
    const altMatch = tag.match(/alt="([^"]*)"/);
    const alt =
        altMatch === null ? "SIN ATRIBUTO ALT" : altMatch[1] || "(vacío: decorativa)";
    const src = (tag.match(/src="([^"]*)"/) || [])[1] || "";
    console.log(`${alt.padEnd(68)} ${src.split("/").pop()}`);
}
