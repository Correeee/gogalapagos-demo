// Revisa la calidad de los alt: se espera "especie + lugar", no una etiqueta corta.
import { readFileSync, readdirSync } from "node:fs";

const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        if (e.isDirectory()) {
            return e.name === "node_modules" || e.name === ".git" ? [] : walk(`${dir}/${e.name}`);
        }
        return e.name.endsWith(".html") ? [`${dir}/${e.name}`] : [];
    });

const archivos = walk(".").filter((f) => !f.includes("404.html"));

let total = 0;
const flojas = [];
const sinAtributo = [];

for (const archivo of archivos) {
    const html = readFileSync(archivo, "utf8");
    const etiquetas = [...html.matchAll(/<img[^>]*>/g)].map((m) => m[0].replace(/\s+/g, " "));

    for (const tag of etiquetas) {
        const m = tag.match(/alt="([^"]*)"/);
        const src = (tag.match(/src="([^"]*)"/) || [])[1] || "";

        if (m === null) {
            sinAtributo.push(`${archivo}  ${src}`);
            continue;
        }

        const alt = m[1].trim();
        // Vacío = decorativa, es correcto y no se evalúa.
        if (alt === "") continue;

        total += 1;
        const palabras = alt.split(/\s+/).length;
        if (palabras < 4) {
            flojas.push(`${archivo}  (${palabras} palabras) "${alt}"`);
        }
    }
}

console.log(`archivos revisados: ${archivos.length}`);
console.log(`imágenes con alt descriptivo: ${total}`);
console.log(`sin atributo alt: ${sinAtributo.length}`);
sinAtributo.forEach((x) => console.log(`   ${x}`));

console.log(`\nalt demasiado cortas (< 4 palabras): ${flojas.length}`);
flojas.forEach((x) => console.log(`   ${x}`));
