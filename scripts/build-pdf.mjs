#!/usr/bin/env node
/**
 * build-pdf.mjs — Genera el PDF de entrega a partir del Markdown.
 *
 * Convierte `ENTREGABLES/02-DOCUMENTO-ENTREGA.md` a HTML con una hoja de
 * estilo pensada para impresión A4 y lo renderiza con Chrome/Edge headless
 * (vía puppeteer-core, sin descargar ningún navegador).
 *
 *   npm run pdf
 *
 * Opciones:
 *   --out <ruta>   Ruta del PDF generado.
 *   --html         Deja también el HTML intermedio para revisar el paginado.
 *
 * Requiere Google Chrome o Microsoft Edge instalado. Se puede forzar la ruta
 * con la variable de entorno PDF_CHROME.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { marked } from 'marked';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const SOURCE = path.join(ROOT, 'ENTREGABLES', '02-DOCUMENTO-ENTREGA.md');
const DEFAULT_OUT_NAME = 'Caso-practico-GO-Galapagos-Desarrollador-Web-SEO.pdf';
const DEFAULT_OUT = path.join(ROOT, 'ENTREGABLES', DEFAULT_OUT_NAME);

/** Rutas habituales de Chrome y Edge por sistema operativo. */
const BROWSER_CANDIDATES = {
  win32: [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    `${process.env.LOCALAPPDATA ?? ''}/Google/Chrome/Application/chrome.exe`,
    `${process.env.LOCALAPPDATA ?? ''}/Microsoft/Edge/Application/msedge.exe`,
  ],
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ],
  linux: [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
  ],
};

/**
 * Devuelve la ruta del navegador a usar, o aborta con un mensaje útil.
 * @returns {string}
 */
function resolveBrowser() {
  const fromEnv = process.env.PDF_CHROME;
  if (fromEnv) {
    if (!existsSync(fromEnv)) {
      throw new Error(`PDF_CHROME apunta a una ruta inexistente: ${fromEnv}`);
    }
    return fromEnv;
  }

  const candidates = BROWSER_CANDIDATES[process.platform] ?? [];
  for (const candidate of candidates) {
    if (candidate && existsSync(candidate)) return candidate;
  }

  throw new Error(
    'No encontré Chrome ni Edge instalado. Indicá la ruta con la variable PDF_CHROME ' +
    '(por ejemplo PDF_CHROME="C:/Program Files/Google/Chrome/Application/chrome.exe").'
  );
}

/**
 * Toma el Markdown completo y deja solo el documento entregable: descarta el
 * bloque de instrucciones de exportación que está arriba de "Página 1".
 * @param {string} markdown
 * @returns {string}
 */
function extractDeliverable(markdown) {
  const start = markdown.indexOf('## Página 1');
  if (start === -1) {
    throw new Error('No encontré el marcador "## Página 1" en el documento de entrega.');
  }
  return markdown.slice(start).trim();
}

/**
 * Renderiza el Markdown a HTML y aplica los retoques de maquetación:
 * los encabezados "Página N — …" pasan a ser separadores de sección con salto
 * de página, salvo el primero.
 * @param {string} markdown
 * @returns {string}
 */
function renderHtml(markdown) {
  const raw = marked.parse(markdown, { gfm: true, breaks: false });

  // "## Página N — Título" abre una sección. Se envuelve cada una en un
  // <section> para poder medir cuánto ocupa antes de paginar.
  const blocks = raw.split(/(?=<h2>Página \d+ —)/);
  const sections = [];

  blocks.forEach((block, index) => {
    const match = block.match(/^<h2>Página (\d+) —\s*([\s\S]*?)<\/h2>/);
    if (!match) return;

    const [, number, title] = match;
    const body = block.replace(match[0], '');
    const isFirst = index === 0;
    const headingTitle = title.trim();

    sections.push(
      `<section data-page="${number}" data-title="${headingTitle}">` +
      `<h2 class="section-mark${isFirst ? ' section-mark--first' : ''}">` +
      `Página ${number} · ${headingTitle}</h2>` +
      body +
      '</section>'
    );
  });

  // El nombre del archivo de origen no aporta nada en el PDF final.
  return sections.join('\n');
}

const PRINT_CSS = `
  :root {
    --ink: #16181c;
    --ink-soft: #4a5158;
    --rule: #d8dde3;
    --accent: #0d5c63;
    --paper: #ffffff;
  }

  * { box-sizing: border-box; }

  html { font-size: 10pt; }

  body {
    margin: 0;
    font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
    font-size: 8.3pt;
    line-height: 1.31;
    color: var(--ink);
    background: var(--paper);
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  h1 {
    margin: 0 0 1.6mm;
    font-size: 15pt;
    line-height: 1.12;
    letter-spacing: -0.2pt;
    font-weight: 650;
    color: var(--accent);
  }

  h2.section-mark {
    break-before: page;
    page-break-before: always;
    margin: 0 0 1.8mm;
    padding: 1.2mm 0 1mm;
    border-top: 0.6pt solid var(--rule);
    font-size: 7.4pt;
    font-weight: 600;
    letter-spacing: 0.6pt;
    text-transform: uppercase;
    color: var(--ink-soft);
  }

  h2.section-mark--first {
    break-before: auto;
    page-break-before: auto;
    border-top: 0;
    padding-top: 0;
  }

  h3 {
    margin: 1.8mm 0 0.75mm;
    font-size: 9.3pt;
    font-weight: 650;
    line-height: 1.17;
    color: var(--ink);
    break-after: avoid;
    page-break-after: avoid;
  }

  h3:first-of-type { margin-top: 1.6mm; }

  p {
    margin: 0 0 1.2mm;
    orphans: 2;
    widows: 2;
  }

  strong { font-weight: 650; }

  em { font-style: italic; }

  a {
    color: var(--accent);
    text-decoration: none;
    word-break: break-word;
  }

  ul, ol {
    margin: 0 0 1.45mm;
    padding-left: 4.2mm;
  }

  li { margin: 0 0 0.42mm; }

  li > p { margin: 0; }

  blockquote {
    margin: 1.5mm 0;
    padding: 1mm 2.2mm;
    border-left: 2pt solid var(--accent);
    background: #f5f8f9;
    font-size: 7.3pt;
    line-height: 1.28;
    color: var(--ink-soft);
    break-inside: avoid;
    page-break-inside: avoid;
  }

  blockquote p { margin: 0 0 0.7mm; }
  blockquote p:last-child { margin-bottom: 0; }

  hr {
    margin: 2mm 0;
    border: 0;
    border-top: 0.5pt solid var(--rule);
  }

  table {
    width: 100%;
    margin: 0.9mm 0 1.5mm;
    border-collapse: collapse;
    font-size: 6.6pt;
    line-height: 1.22;
    table-layout: auto;
  }

  thead { display: table-header-group; }

  tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  th {
    padding: 0.65mm 0.85mm;
    border-bottom: 0.7pt solid #9aa4ae;
    text-align: left;
    font-weight: 650;
    font-size: 6.5pt;
    letter-spacing: 0.1pt;
    background: #eef2f4;
    vertical-align: bottom;
  }

  td {
    padding: 0.45mm 0.85mm;
    border-bottom: 0.4pt solid var(--rule);
    vertical-align: top;
  }

  tbody tr:nth-child(even) td { background: #fafbfc; }

  code {
    padding: 0.2mm 0.7mm;
    border-radius: 1pt;
    background: #eef2f4;
    font-family: "Cascadia Mono", Consolas, "Courier New", monospace;
    font-size: 0.86em;
  }

  pre {
    margin: 1.2mm 0 1.8mm;
    padding: 1.5mm 2.2mm;
    border: 0.5pt solid var(--rule);
    border-radius: 1.2mm;
    background: #f7f9fa;
    overflow-wrap: normal;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  pre code {
    padding: 0;
    background: none;
    font-size: 6.7pt;
    line-height: 1.32;
    white-space: pre;
  }

  /* El bloque de URLs del modelo hub & spoke no debe cortarse nunca. */
  pre + p { break-before: avoid; }
`;

/**
 * Mide la altura real de cada sección, cuántas páginas A4 ocupa y cuánto
 * espacio se pierde cuando un bloque indivisible no entra en el resto de la
 * página. Sirve para decidir con datos, no a ojo, dónde hay que comprimir.
 *
 * Se ejecuta con el viewport puesto al ancho de impresión (186 mm), porque el
 * ancho cambia la cantidad de líneas y, con ella, la altura de todo.
 * @param {import('puppeteer-core').Page} page
 * @returns {Promise<{sections: Array<object>, overflow: Array<{tag: string, excessMm: number}>}>}
 */
async function measureSections(page) {
  return page.evaluate(() => {
    const MM_PER_PX = 25.4 / 96;
    const usableMm = 297 - 15 - 14;
    const printableMm = 210 - 12 - 12;

    // Bloques que, si son más anchos que la caja de impresión, se cortan.
    const overflow = Array.from(document.querySelectorAll('table, pre'))
      .map((element) => ({
        tag: element.tagName.toLowerCase(),
        excessMm: Number(
          ((element.scrollWidth - element.clientWidth) * MM_PER_PX).toFixed(1)
        ),
      }))
      .filter((entry) => entry.excessMm > 0.5);

    /**
     * Simula el paginado de una sección. La altura de la sección ya incluye
     * los márgenes colapsados, así que es la medida fiable: si entra en una
     * página, entra. Cuando no entra, se busca qué bloque indivisible provocó
     * el salto, que es el dato útil para corregir.
     */
    const simulate = (section) => {
      const sectionHeight = section.getBoundingClientRect().height * MM_PER_PX;
      const usedPages = Math.max(1, Math.ceil(sectionHeight / usableMm - 0.02));

      if (usedPages === 1) return { usedPages, wastedMm: 0, culprit: '' };

      let cursor = 0;
      let wastedMm = 0;
      let culprit = '';

      for (const child of section.children) {
        const style = getComputedStyle(child);
        const height = child.getBoundingClientRect().height * MM_PER_PX;
        if (height <= 0) continue;

        const atomic = style.breakInside === 'avoid' || /^(TABLE|PRE|BLOCKQUOTE)$/.test(child.tagName);
        const marginBottom = parseFloat(style.marginBottom) * MM_PER_PX;
        const next = cursor + height;

        if (atomic && next <= usableMm && next + marginBottom > usableMm) {
          wastedMm += usableMm - next;
          culprit = `${child.tagName.toLowerCase()}${child.className ? '.' + child.className : ''}`;
        }

        cursor = next > usableMm ? next - usableMm : next;
      }

      return { usedPages, wastedMm: Math.round(wastedMm), culprit };
    };

    const sections = Array.from(document.querySelectorAll('section')).map((section) => {
      const heightMm = section.getBoundingClientRect().height * MM_PER_PX;
      const simulation = simulate(section);
      return {
        page: section.dataset.page,
        title: section.dataset.title,
        heightMm: Math.round(heightMm),
        ratio: Number((heightMm / usableMm).toFixed(2)),
        usedPages: simulation.usedPages,
        wastedMm: simulation.wastedMm,
        culprit: simulation.culprit,
      };
    });

    return { sections, printableMm, overflow };
  });
}

/**
 * Cuenta páginas leyendo el PDF generado (objetos /Type /Page del árbol).
 * @param {Buffer} buffer
 * @returns {number}
 */
function countPages(buffer) {
  const raw = buffer.toString('latin1');
  const matches = raw.match(/\/Type\s*\/Page[^s]/g);
  return matches ? matches.length : 0;
}

/**
 * Arma el HTML completo con la hoja de estilo embebida.
 * @param {string} bodyHtml
 * @returns {string}
 */
function buildDocument(bodyHtml) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Caso práctico — Desarrollador Web y SEO · GO Galápagos</title>
<style>${PRINT_CSS}</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

/** Lee los argumentos de línea de comandos. */
function parseArgs(argv) {
  const options = { out: DEFAULT_OUT, emitHtml: false, measure: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--out' && argv[i + 1]) {
      options.out = path.resolve(ROOT, argv[i + 1]);
      i += 1;
    } else if (arg === '--html') {
      options.emitHtml = true;
    } else if (arg === '--measure') {
      options.measure = true;
    }
  }
  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  const markdown = await readFile(SOURCE, 'utf8');
  const bodyHtml = renderHtml(extractDeliverable(markdown));
  const documentHtml = buildDocument(bodyHtml);

  if (options.emitHtml) {
    const htmlPath = options.out.replace(/\.pdf$/i, '.html');
    await writeFile(htmlPath, documentHtml, 'utf8');
    console.log(`HTML intermedio: ${path.relative(ROOT, htmlPath)}`);
  }

  const executablePath = resolveBrowser();
  console.log(`Navegador: ${executablePath}`);

  const browser = await puppeteer.launch({
    executablePath,
    headless: 'shell',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(documentHtml, { waitUntil: 'load' });
    // Deja que las fuentes del sistema se asienten antes de paginar.
    await page.evaluate(() => document.fonts?.ready);

    if (options.measure) {
      // Al ancho real de impresión: 210 mm menos los márgenes laterales.
      await page.setViewport({ width: Math.round((210 - 24) * (96 / 25.4)), height: 1000 });
      await page.emulateMediaType('print');

      const { sections, printableMm, overflow } = await measureSections(page);

      console.log('\nOcupación por sección (página útil = 268 mm):');
      for (const section of sections) {
        const flag = section.usedPages > 1 ? '  <-- ocupa 2 páginas' : '';
        const waste =
          section.wastedMm > 0 ? ` · ${section.wastedMm} mm perdidos en ${section.culprit}` : '';
        console.log(
          `  Página ${section.page}: ${String(section.heightMm).padStart(4)} mm ` +
          `(${section.ratio.toFixed(2)} pág.) · ${section.title}${waste}${flag}`
        );
      }
      const totalPages = sections.reduce((sum, section) => sum + section.usedPages, 0);
      console.log(`  Total simulado: ${totalPages} páginas`);

      if (overflow.length === 0) {
        console.log(`  Ancho: ningún bloque excede los ${printableMm} mm de caja.`);
      } else {
        for (const entry of overflow) {
          console.warn(`  ⚠️  ${entry.tag} excede el ancho en ${entry.excessMm} mm.`);
        }
      }
      console.log('');
    }

    await mkdir(path.dirname(options.out), { recursive: true });

    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: false,
      displayHeaderFooter: true,
      margin: { top: '15mm', bottom: '14mm', left: '12mm', right: '12mm' },
      headerTemplate: `
              <div style="width:100%;box-sizing:border-box;padding:0 12mm;font-family:'Segoe UI',Arial,sans-serif;
                          font-size:7px;letter-spacing:0.4px;color:#8a949c;display:flex;justify-content:space-between;">
                <span>CASO PRÁCTICO · DESARROLLADOR WEB Y SEO</span>
                <span>GO GALÁPAGOS</span>
              </div>`,
      footerTemplate: `
              <div style="width:100%;box-sizing:border-box;padding:0 12mm;font-family:'Segoe UI',Arial,sans-serif;
                          font-size:7px;color:#8a949c;display:flex;justify-content:space-between;">
                <span>Maximiliano Correa · info@desarrollados.com.ar</span>
                <span><span class="pageNumber"></span> / <span class="totalPages"></span></span>
              </div>`,
    });

    const buffer = Buffer.from(pdf);
    await writeFile(options.out, buffer);

    const pages = countPages(buffer);
    const kb = (buffer.byteLength / 1024).toFixed(0);
    console.log(`PDF: ${path.relative(ROOT, options.out)} (${kb} KB · ${pages} páginas)`);

    if (pages > 5) {
      console.warn(
        `⚠️  El brief admite 5 páginas y este PDF tiene ${pages}. ` +
        'Ajustá el cuerpo o los tamaños de tabla en PRINT_CSS de scripts/build-pdf.mjs.'
      );
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(`\nError generando el PDF: ${error.message}\n`);
  process.exitCode = 1;
});
