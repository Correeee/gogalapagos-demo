// Recorre las 10 URLs del sitemap y comprueba que cada enlace interno devuelva 200.
// Uso: node scripts/check-links.mjs [origen]
const base = process.argv[2] || "https://gogalapagos-demo-4at10.vercel.app";

const sitemap = await fetch(`${base}/sitemap.xml`).then((r) => r.text());
// En local el sitemap conserva el dominio placeholder; se reescribe al origen pedido.
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => base + new URL(m[1]).pathname
);

const revisados = new Map();

for (const page of pages) {
    const html = await fetch(page).then((r) => r.text());
    // Se conservan los hrefs con `#` porque también son enlaces internos
    // (`#departures`, `#cabins`); el ancla se separa después.
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

    for (const href of hrefs) {
        if (/^(mailto:|tel:|javascript:|data:)/i.test(href)) continue;

        let url;
        try {
            url = new URL(href, page);
        } catch {
            continue;
        }
        // Sólo el propio sitio.
        if (!url.href.startsWith(base)) continue;

        // El fragmento no viaja al servidor: se compara sin él, si no un
        // enlace con ancla se ve como una redirección al mismo documento.
        const destinoBuscado = url.pathname + url.search;
        if (revisados.has(destinoBuscado)) continue;

        // Se siguen las redirecciones: un 308 al vacío se veía igual que un
        // 308 válido y ocultaba enlaces rotos. Lo que importa es el destino.
        const res = await fetch(base + destinoBuscado, { redirect: "follow" });
        const destinoReal = new URL(res.url).pathname + new URL(res.url).search;
        revisados.set(destinoBuscado, { status: res.status, destino: destinoReal });
    }
}

const entradas = [...revisados.entries()];
const rotos = entradas.filter(([, r]) => r.status >= 400);
const desviados = entradas.filter(([pedido, r]) => r.destino !== pedido);

console.log(`Origen: ${base}`);
console.log(`Enlaces internos únicos: ${entradas.length}`);
console.log(`Rotos tras seguir redirecciones: ${rotos.length}\n`);

for (const [url, r] of rotos) {
    console.log(`  ${r.status}  ${url.replace(base, "") || "/"}`);
}

if (desviados.length) {
    console.log(`\nRedirigidos (destino final distinto al href):`);
    for (const [url] of desviados) {
        console.log(`  ${url.replace(base, "") || "/"}`);
    }
}
