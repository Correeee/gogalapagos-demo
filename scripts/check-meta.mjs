// Comprueba longitud de title y meta description de cada URL del sitemap.
// Uso: node scripts/check-meta.mjs [origen]
const base = process.argv[2] || "https://gogalapagos-demo-4at10.vercel.app";

const sitemap = await fetch(`${base}/sitemap.xml`).then((r) => r.text());
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

let problemas = 0;

console.log(`${"RUTA".padEnd(46)} TITLE  DESC`);
console.log("-".repeat(72));

for (const url of urls) {
    const html = await fetch(url).then((r) => r.text());

    const rawTitle = (html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "";
    const title = rawTitle.replace(/&/g, "&").trim();
    const desc = ((html.match(/<meta\s+name="description"\s+content="([^"]*)"/) || [])[1] || "").trim();

    const tLen = title.length;
    const dLen = desc.length;
    const tBad = tLen > 60;
    const dBad = dLen > 160;
    if (tBad) problemas += 1;
    if (dBad) problemas += 1;

    const ruta = url.replace(base, "") || "/";
    console.log(
        `${ruta.padEnd(46)} ${String(tLen).padStart(5)}${tBad ? "*" : " "} ${String(dLen).padStart(4)}${dBad ? "*" : " "}`
    );
}

console.log("-".repeat(72));
console.log(`URLs: ${urls.length} · fuera de límite: ${problemas} (* = se trunca)`);
