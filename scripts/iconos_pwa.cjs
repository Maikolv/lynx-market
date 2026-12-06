// Íconos de Lynx Market para accesos directos (celular y PC) a partir del logo web/static/favicon.svg.
// Genera PNG normales (180 Apple, 192, 512, 32) y «maskable» (Android recorta en círculo o gota: el trazo queda en la
// zona segura del 80 %), y los copia a la terminal local, a la portada de GitHub Pages y a la demo.
//   node scripts/iconos_pwa.cjs
"use strict";
const { chromium } = require("playwright");
const fs = require("node:fs"), path = require("node:path");

const RAIZ = path.resolve(__dirname, "..");
const ROJO = "#d94848";
const TRAZO = '<path d="M6 25h20M8 20l5-6 4 3 7-9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
// Normal: el logo tal cual (esquinas redondeadas). Maskable: fondo a sangre y trazo reducido al 62 % y centrado.
const NORMAL = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="${ROJO}"/>${TRAZO}</svg>`;
const MASK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="${ROJO}"/><g transform="translate(16 16.5) scale(0.62) translate(-16 -16.5)">${TRAZO}</g></svg>`;
const SALIDAS = [
  ["icon-32.png", NORMAL, 32], ["apple-touch-icon.png", MASK, 180], ["icon-192.png", NORMAL, 192], ["icon-512.png", NORMAL, 512],
  ["icon-maskable-192.png", MASK, 192], ["icon-maskable-512.png", MASK, 512],
];
const DESTINOS = ["web/static/iconos", "sitio/iconos", "sitio/terminal/static/iconos"].map((d) => path.join(RAIZ, d));

(async () => {
  const b = await chromium.launch({ channel: process.env.CANAL || "msedge", headless: true });
  const p = await b.newPage();
  for (const d of DESTINOS) fs.mkdirSync(d, { recursive: true });
  for (const [nombre, svg, lado] of SALIDAS) {
    await p.setViewportSize({ width: lado, height: lado });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${lado}" height="${lado}" `)}</body></html>`);
    const png = await p.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: lado, height: lado } });
    for (const d of DESTINOS) fs.writeFileSync(path.join(d, nombre), png);
  }
  for (const d of DESTINOS) fs.copyFileSync(path.join(RAIZ, "launcher", "lynx-market.ico"), path.join(d, "favicon.ico"));
  await b.close();
  console.log(`${SALIDAS.length} íconos + favicon.ico en ${DESTINOS.length} carpetas`);
})().catch((e) => { console.error(e); process.exit(1); });
