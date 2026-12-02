// Verifica metadatos sociales leyendo los archivos locales, sin depender del servidor.
import { readFileSync } from "node:fs";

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

const attr = (html, re) => {
    const m = html.match(re);
    return m ? m[1].trim() : "";
};

let faltantes = 0;

console.log(`${"ARCHIVO".padEnd(48)} og:img    tw:card               tw:img`);
console.log("-".repeat(92));

for (const ruta of paginas) {
    const html = readFileSync(ruta, "utf8").replace(/\s+/g, " ");

    const og = attr(html, /property="og:image"\s+content="([^"]*)"/);
    const card = attr(html, /name="twitter:card"\s+content="([^"]*)"/);
    const tw = attr(html, /name="twitter:image"\s+content="([^"]*)"/);

    const eOg = og ? (og.startsWith("http") ? "absoluta" : "RELATIVA") : "FALTA";
    const eCard = card || "FALTA";
    const eTw = tw ? (tw.startsWith("http") ? "absoluta" : "RELATIVA") : "FALTA";

    if (eOg !== "absoluta") faltantes += 1;
    if (eCard === "FALTA") faltantes += 1;
    if (eTw !== "absoluta") faltantes += 1;

    // La imagen social debe coincidir con la de Open Graph.
    const coincide = tw && tw === og ? "=" : (tw ? "distinta" : "-");

    console.log(
        `${ruta.padEnd(48)} ${eOg.padEnd(10)} ${eCard.padEnd(21)} ${eTw} ${coincide}`
    );
}

console.log("-".repeat(92));
console.log(`problemas: ${faltantes}`);
