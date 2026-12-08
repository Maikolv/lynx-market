// Una sola imagen con los códigos QR de todos los recursos de la entrega (enlaces en data/medios/enlaces_entrega.json, privado).
//   node scripts/qr_entrega.cjs   → entregables/repentina/QR_Lynx_Market_todos_los_recursos.png
//   HOJA=carta node scripts/qr_entrega.cjs   → …_carta.png: una hoja carta de Word (8.5 × 11 in) a 300 ppp, 2550 × 3300 px
"use strict";
const fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const qrgen = require("qrcode-generator");

const RAIZ = path.resolve(__dirname, "..");
const enlaces = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "medios", "enlaces_entrega.json"), "utf8"));
const svg = (url) => { const q = qrgen(0, "M"); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const grupos = [...new Set(enlaces.map((e) => e.grupo))];
const CARTA = process.env.HOJA === "carta";
// Carta: 816 × 1056 px CSS (96 ppp) × 3.125 = 2550 × 3300 px; el tamaño del QR se ajusta hasta que todo cabe en la hoja.
const estiloCarta = `body { width: 816px; height: 1056px; padding: 34px 38px; box-sizing: border-box; overflow: hidden; }
h1 { font-size: 22px; } .sub { font-size: 11px; margin: 2px 0 6px; } h2 { font-size: 13px; margin: 8px 0 6px; }
.rej { grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; } .c { padding: 4px; } .c svg { width: 100%; height: auto; max-width: var(--qr, 110px); }
.t { font-size: 8.5px; min-height: 22px; } .u { font-size: 5.5px; }`;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body { margin: 0; padding: 28px 30px; background: #fff; font-family: "Century Gothic", Arial, sans-serif; color: #111; width: 1540px; }
h1 { margin: 0; font-size: 30px; } .sub { color: #555; margin: 4px 0 16px; font-size: 15px; } h2 { font-size: 17px; color: #B42626; border-bottom: 2px solid #B42626; margin: 16px 0 10px; padding-bottom: 3px; }
.rej { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; }
.c { border: 1px solid #ccc; border-top: 4px solid #111; padding: 8px; text-align: center; } .c svg { width: 170px; height: 170px; }
.t { font-weight: bold; font-size: 13px; min-height: 34px; } .u { font-size: 9px; color: #666; word-break: break-all; }
${CARTA ? estiloCarta : ""}</style></head><body><h1>Lynx Market · todos los recursos de la entrega</h1>
<div class="sub">Finanzas en la Era de la IA · Repentina del 8 de diciembre de 2026 · Escanea para abrir (solo lectura)</div>
${grupos.map((g) => `<h2>${esc(g)}</h2><div class="rej">${enlaces.filter((e) => e.grupo === g).map((e) => `<div class="c">${svg(e.url)}<div class="t">${esc(e.titulo)}</div><div class="u">${esc(e.url)}</div></div>`).join("")}</div>`).join("")}
</body></html>`;
(async () => {
  const salida = path.join(RAIZ, "entregables", "repentina", `QR_Lynx_Market_todos_los_recursos${CARTA ? "_carta" : ""}.png`);
  const b = await chromium.launch({ channel: process.env.CANAL || "msedge", headless: true });
  const p = await b.newPage(CARTA ? { viewport: { width: 816, height: 1056 }, deviceScaleFactor: 3.125 } : { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5 });
  await p.setContent(html);
  if (CARTA) {
    const qr = await p.evaluate(() => { let q = 110; const b = document.body;
      const fin = () => Math.max(...[...b.children].map((e) => e.getBoundingClientRect().bottom));
      while (q > 60 && fin() > 1056 - 30) { q -= 2; b.style.setProperty("--qr", q + "px"); } return q; });
    if (qr <= 60) throw new Error("los QR no caben en una hoja carta");
    console.log("QR de", qr, "px CSS =", (qr / 96).toFixed(2), "in");
    await p.screenshot({ path: salida, clip: { x: 0, y: 0, width: 816, height: 1056 } });
  } else await p.screenshot({ path: salida, fullPage: true });
  await b.close();
  console.log(salida, enlaces.length, "códigos");
})();
