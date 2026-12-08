// Una sola imagen con los códigos QR de todos los recursos de la entrega (enlaces en data/medios/enlaces_entrega.json, privado).
//   node scripts/qr_entrega.cjs   → entregables/repentina/QR_Lynx_Market_todos_los_recursos.png
"use strict";
const fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const qrgen = require("qrcode-generator");

const RAIZ = path.resolve(__dirname, "..");
const enlaces = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "medios", "enlaces_entrega.json"), "utf8"));
const svg = (url) => { const q = qrgen(0, "M"); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const grupos = [...new Set(enlaces.map((e) => e.grupo))];
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body { margin: 0; padding: 28px 30px; background: #fff; font-family: "Century Gothic", Arial, sans-serif; color: #111; width: 1540px; }
h1 { margin: 0; font-size: 30px; } .sub { color: #555; margin: 4px 0 16px; font-size: 15px; } h2 { font-size: 17px; color: #B42626; border-bottom: 2px solid #B42626; margin: 16px 0 10px; padding-bottom: 3px; }
.rej { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; }
.c { border: 1px solid #ccc; border-top: 4px solid #111; padding: 8px; text-align: center; } .c svg { width: 170px; height: 170px; }
.t { font-weight: bold; font-size: 13px; min-height: 34px; } .u { font-size: 9px; color: #666; word-break: break-all; }
</style></head><body><h1>Lynx Market · todos los recursos de la entrega</h1>
<div class="sub">Finanzas en la Era de la IA · Repentina del 8 de diciembre de 2026 · Escanea para abrir (solo lectura)</div>
${grupos.map((g) => `<h2>${esc(g)}</h2><div class="rej">${enlaces.filter((e) => e.grupo === g).map((e) => `<div class="c">${svg(e.url)}<div class="t">${esc(e.titulo)}</div><div class="u">${esc(e.url)}</div></div>`).join("")}</div>`).join("")}
</body></html>`;
(async () => {
  const salida = path.join(RAIZ, "entregables", "repentina", "QR_Lynx_Market_todos_los_recursos.png");
  const b = await chromium.launch({ channel: process.env.CANAL || "msedge", headless: true });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5 });
  await p.setContent(html);
  await p.screenshot({ path: salida, fullPage: true });
  await b.close();
  console.log(salida, enlaces.length, "códigos");
})();
