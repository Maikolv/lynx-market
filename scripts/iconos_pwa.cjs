// Íconos de Lynx Market para accesos directos (celular y PC) a partir del logo web/static/favicon.svg.
// Dos colores para distinguir de un vistazo qué abre cada acceso directo:
//   · terminal local (esta PC o la red privada de Tailscale): AZUL → web/static/iconos y launcher/lynx-market-local.ico
//   · GitHub Pages (portada y demo pública): ROJO → sitio/iconos y sitio/terminal/static/iconos
// Genera PNG normales (180 Apple, 192, 512, 32), «maskable» (Android recorta en círculo o gota: el trazo queda en la
// zona segura del 80 %) y favicon.ico (16, 32, 48 y 256 px).
//   node scripts/iconos_pwa.cjs
"use strict";
const { chromium } = require("playwright");
const fs = require("node:fs"), path = require("node:path");

const RAIZ = path.resolve(__dirname, "..");
const TRAZO = '<path d="M6 25h20M8 20l5-6 4 3 7-9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
// Normal: el logo tal cual (esquinas redondeadas). Maskable: fondo a sangre y trazo reducido al 62 % y centrado.
const normal = (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="${c}"/>${TRAZO}</svg>`;
const mask = (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="${c}"/><g transform="translate(16 16.5) scale(0.62) translate(-16 -16.5)">${TRAZO}</g></svg>`;
const VARIANTES = [
  { color: "#2f6fe0", destinos: ["web/static/iconos"], ico: "launcher/lynx-market-local.ico" },
  { color: "#d94848", destinos: ["sitio/iconos", "sitio/terminal/static/iconos"], ico: null },
];
const SALIDAS = [
  ["icon-32.png", normal, 32], ["apple-touch-icon.png", mask, 180], ["icon-192.png", normal, 192], ["icon-512.png", normal, 512],
  ["icon-maskable-192.png", mask, 192], ["icon-maskable-512.png", mask, 512],
];

// ICO con imágenes PNG dentro (válido desde Windows Vista): cabecera + directorio + datos.
function ico(pngs) {
  const cab = Buffer.alloc(6 + 16 * pngs.length);
  cab.writeUInt16LE(0, 0); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(pngs.length, 4);
  let pos = cab.length;
  pngs.forEach(([lado, png], i) => {
    const o = 6 + 16 * i;
    cab.writeUInt8(lado >= 256 ? 0 : lado, o); cab.writeUInt8(lado >= 256 ? 0 : lado, o + 1);
    cab.writeUInt16LE(1, o + 4); cab.writeUInt16LE(32, o + 6);
    cab.writeUInt32LE(png.length, o + 8); cab.writeUInt32LE(pos, o + 12);
    pos += png.length;
  });
  return Buffer.concat([cab, ...pngs.map(([, png]) => png)]);
}

(async () => {
  const b = await chromium.launch({ channel: process.env.CANAL || "msedge", headless: true });
  const p = await b.newPage();
  const pintar = async (svg, lado) => {
    await p.setViewportSize({ width: lado, height: lado });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${lado}" height="${lado}" `)}</body></html>`);
    return p.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: lado, height: lado } });
  };
  for (const v of VARIANTES) {
    const dirs = v.destinos.map((d) => path.join(RAIZ, d));
    for (const d of dirs) fs.mkdirSync(d, { recursive: true });
    for (const [nombre, forma, lado] of SALIDAS) {
      const png = await pintar(forma(v.color), lado);
      for (const d of dirs) fs.writeFileSync(path.join(d, nombre), png);
    }
    const tamanos = [16, 32, 48, 256];
    const icono = ico(await Promise.all([]).then(async () => { const r = []; for (const t of tamanos) r.push([t, await pintar(normal(v.color), t)]); return r; }));
    for (const d of dirs) fs.writeFileSync(path.join(d, "favicon.ico"), icono);
    if (v.ico) fs.writeFileSync(path.join(RAIZ, v.ico), icono);
  }
  await b.close();
  console.log(`${SALIDAS.length} íconos + favicon.ico: local azul (web/static) y GitHub Pages rojo (sitio)`);
})().catch((e) => { console.error(e); process.exit(1); });
